import 'dotenv/config';
import express, { Request, Response } from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import mysql from 'mysql2/promise';
import { createServer as createViteServer } from 'vite';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = parseInt(process.env.PORT || '3000', 10);

app.use(express.json());

// Dynamic MySQL Configuration State
let dbConfig = {
  host: process.env.DB_HOST || process.env.MYSQL_HOST || '127.0.0.1',
  port: parseInt(process.env.DB_PORT || process.env.MYSQL_PORT || '3306', 10),
  user: process.env.DB_USER || process.env.MYSQL_USER || 'root',
  password: process.env.DB_PASSWORD || process.env.MYSQL_PASSWORD || '',
  database: process.env.DB_NAME || process.env.MYSQL_DATABASE || 'truemed_adbms',
  waitForConnections: true,
  connectionLimit: 10,
  queueLimit: 0,
  connectTimeout: 4000,
};

let pool: mysql.Pool | null = null;
let lastDbError: string | null = null;

function createDbPool(config: typeof dbConfig) {
  try {
    if (pool) {
      pool.end().catch(() => {});
    }
    pool = mysql.createPool(config);
    return pool;
  } catch (err: any) {
    lastDbError = err?.message || 'Failed to initialize MySQL pool';
    pool = null;
    return null;
  }
}

// Initial pool creation
createDbPool(dbConfig);

// -------------------------------------------------------------
// API: Database Status & Diagnostic
// -------------------------------------------------------------
app.get('/api/db/status', async (_req: Request, res: Response) => {
  const startTime = Date.now();
  if (!pool) {
    return res.json({
      connected: false,
      host: dbConfig.host,
      port: dbConfig.port,
      user: dbConfig.user,
      database: dbConfig.database,
      error: lastDbError || 'MySQL Pool not initialized',
      instruction: 'Run MySQL locally and verify credentials in Database settings.',
    });
  }

  try {
    const [rows]: any = await pool.query('SELECT VERSION() as version, DATABASE() as current_db');
    const version = rows[0]?.version || 'Unknown';
    const currentDb = rows[0]?.current_db || dbConfig.database;

    // Fetch existing tables
    const [tableRows]: any = await pool.query('SHOW TABLES');
    const tables: string[] = tableRows.map((r: any) => Object.values(r)[0] as string);

    // Get count for key tables if they exist
    const tableCounts: Record<string, number> = {};
    for (const tbl of tables) {
      try {
        const [c]: any = await pool.query(`SELECT COUNT(*) as cnt FROM \`${tbl}\``);
        tableCounts[tbl] = c[0]?.cnt || 0;
      } catch {
        tableCounts[tbl] = 0;
      }
    }

    const pingMs = Date.now() - startTime;
    return res.json({
      connected: true,
      host: dbConfig.host,
      port: dbConfig.port,
      user: dbConfig.user,
      database: currentDb,
      version,
      tables,
      tableCounts,
      pingMs,
    });
  } catch (err: any) {
    return res.json({
      connected: false,
      host: dbConfig.host,
      port: dbConfig.port,
      user: dbConfig.user,
      database: dbConfig.database,
      error: err.message || 'Cannot reach MySQL server',
      code: err.code,
      instruction: 'Please ensure MySQL service is running locally on your computer and the database `truemed_adbms` is created.',
    });
  }
});

// -------------------------------------------------------------
// API: Test / Update Database Connection
// -------------------------------------------------------------
app.post('/api/db/connect', async (req: Request, res: Response) => {
  const { host, port, user, password, database } = req.body;

  const newConfig = {
    ...dbConfig,
    host: host !== undefined ? String(host).trim() : dbConfig.host,
    port: port ? parseInt(String(port), 10) : dbConfig.port,
    user: user !== undefined ? String(user).trim() : dbConfig.user,
    password: password !== undefined ? String(password) : dbConfig.password,
    database: database !== undefined ? String(database).trim() : dbConfig.database,
  };

  const testPool = mysql.createPool(newConfig);
  const startTime = Date.now();

  try {
    const [rows]: any = await testPool.query('SELECT VERSION() as version');
    const version = rows[0]?.version || 'MySQL 8.x';

    // Success! Update current active pool
    dbConfig = newConfig;
    pool = testPool;
    lastDbError = null;

    // Check tables
    const [tableRows]: any = await pool.query('SHOW TABLES');
    const tables: string[] = tableRows.map((r: any) => Object.values(r)[0] as string);

    return res.json({
      success: true,
      message: 'Successfully connected to MySQL database!',
      version,
      database: newConfig.database,
      tables,
      pingMs: Date.now() - startTime,
    });
  } catch (err: any) {
    await testPool.end().catch(() => {});
    return res.status(400).json({
      success: false,
      message: err.message || 'Connection failed',
      code: err.code,
    });
  }
});

// -------------------------------------------------------------
// API: Live SQL Query Execution (For Teacher Presentation)
// -------------------------------------------------------------
app.post('/api/db/query', async (req: Request, res: Response) => {
  const { sql } = req.body;

  if (!sql || typeof sql !== 'string') {
    return res.status(400).json({ error: 'SQL query string required' });
  }

  const trimmed = sql.trim();
  const startTime = Date.now();

  if (!pool) {
    return res.status(503).json({
      error: 'MySQL is not currently connected. Use the fallback in-browser ADBMS engine.',
      connected: false,
    });
  }

  try {
    const [rows, fields]: any = await pool.query(trimmed);
    const executionTimeMs = Date.now() - startTime;

    if (Array.isArray(rows)) {
      const columns = fields ? fields.map((f: any) => f.name) : (rows.length > 0 ? Object.keys(rows[0]) : []);
      return res.json({
        success: true,
        columns,
        rows,
        rowCount: rows.length,
        executionTimeMs,
      });
    } else {
      // DDL or INSERT/UPDATE result
      return res.json({
        success: true,
        affectedRows: rows.affectedRows ?? 0,
        insertId: rows.insertId ?? null,
        executionTimeMs,
      });
    }
  } catch (err: any) {
    return res.status(400).json({
      success: false,
      error: err.message,
      sqlState: err.sqlState,
      errno: err.errno,
    });
  }
});

// -------------------------------------------------------------
// API: Medicines List (MySQL backed with graceful fallback)
// -------------------------------------------------------------
app.get('/api/medicines', async (_req: Request, res: Response) => {
  if (!pool) {
    return res.json({ source: 'fallback', data: [] });
  }

  try {
    const [rows]: any = await pool.query(`
      SELECT m.medicine_id, m.name, m.brand_company, m.active_salt, m.category,
        m.dosage_form, m.strength, m.price, m.mrp, m.is_generic, m.requires_rx,
        m.cold_chain, m.storage_condition,
        COALESCE(SUM(b.stock_qty), 0) AS total_stock,
        COALESCE(MAX(b.batch_no), '') AS batch_no,
        COALESCE(MAX(b.shard_node), 'North-Shard-01') AS shard_node,
        COALESCE(MAX(b.exp_date), '') AS exp_date
      FROM medicines m
      LEFT JOIN inventory_batches b ON m.medicine_id = b.medicine_id
      GROUP BY m.medicine_id, m.name, m.brand_company, m.active_salt, m.category,
        m.dosage_form, m.strength, m.price, m.mrp, m.is_generic, m.requires_rx,
        m.cold_chain, m.storage_condition
      ORDER BY m.name ASC
    `);

    return res.json({
      source: 'mysql',
      count: rows.length,
      data: rows,
    });
  } catch (err: any) {
    return res.json({
      source: 'fallback',
      error: err.message,
      data: [],
    });
  }
});

// -------------------------------------------------------------
// API: Create or update a patient record
// -------------------------------------------------------------
app.post('/api/users/sync', async (req: Request, res: Response) => {
  if (!pool) return res.status(503).json({ success: false, error: 'MySQL is not connected' });
  const { name, email, phone, address, pincode, assigned_shard, role } = req.body;
  const normalizedEmail = String(email || '').trim().toLowerCase();
  const numericPincode = Number.parseInt(String(pincode || ''), 10);
  const shard = ['North-Shard-01', 'South-Shard-02', 'West-Shard-03'].includes(assigned_shard)
    ? assigned_shard
    : 'North-Shard-01';

  if (!name || !normalizedEmail.includes('@') || !phone || !address || !Number.isInteger(numericPincode)) {
    return res.status(400).json({ success: false, error: 'Valid name, email, phone, address, and pincode are required' });
  }

  try {
    await pool.query(
      `INSERT INTO users (name, email, phone, address, pincode, assigned_shard, role)
       VALUES (?, ?, ?, ?, ?, ?, ?)
       ON DUPLICATE KEY UPDATE name = VALUES(name), phone = VALUES(phone), address = VALUES(address),
         pincode = VALUES(pincode), assigned_shard = VALUES(assigned_shard), role = VALUES(role)`,
      [name.trim(), normalizedEmail, phone.trim(), address.trim(), numericPincode, shard, role || 'patient']
    );
    return res.json({ success: true, message: 'User record synchronized with MySQL' });
  } catch (err: any) {
    return res.status(500).json({ success: false, error: err.message || 'Failed to save user record' });
  }
});

// -------------------------------------------------------------
// API: ACID Transactional Order Creation (Phase 4 2PC)
// -------------------------------------------------------------
app.post('/api/orders/create', async (req: Request, res: Response) => {
  const { items, total, customer_name, customer_email, customer_phone, customer_address, pincode, assigned_shard } = req.body;

  if (!items || !Array.isArray(items) || items.length === 0) {
    return res.status(400).json({ error: 'Order must contain at least one item' });
  }

  const orderCode = `TM-${Date.now().toString(36).toUpperCase()}-${Math.floor(Math.random() * 1000)}`;

  if (!pool) {
    return res.json({
      mode: 'simulated',
      orderCode,
      message: 'Order simulated via local ADBMS engine (MySQL not connected).',
    });
  }

  let connection: mysql.PoolConnection | null = null;
  try {
    connection = await pool.getConnection();
    await connection.beginTransaction();

    const email = String(customer_email || '').trim().toLowerCase();
    if (!email.includes('@')) throw new Error('A valid customer email is required for a database order');
    const pincodeNumber = Number.parseInt(String(pincode || ''), 10);
    if (!Number.isInteger(pincodeNumber)) throw new Error('A valid pincode is required for a database order');
    const shard = ['North-Shard-01', 'South-Shard-02', 'West-Shard-03'].includes(assigned_shard)
      ? assigned_shard
      : 'North-Shard-01';

    await connection.query(
      `INSERT INTO users (name, email, phone, address, pincode, assigned_shard, role)
       VALUES (?, ?, ?, ?, ?, ?, 'patient')
       ON DUPLICATE KEY UPDATE name = VALUES(name), phone = VALUES(phone), address = VALUES(address),
         pincode = VALUES(pincode), assigned_shard = VALUES(assigned_shard)`,
      [customer_name, email, customer_phone, customer_address, pincodeNumber, shard]
    );
    const [userRows]: any = await connection.query('SELECT user_id FROM users WHERE email = ?', [email]);
    const userId = userRows[0]?.user_id;
    if (!userId) throw new Error('Could not resolve the customer database record');

    const txnId = `TXN-${Date.now()}-${Math.floor(Math.random() * 10000)}`;
    await connection.query(
      `INSERT INTO two_phase_commit_log (txn_id, order_code, phase, participant_node, status, log_details)
       VALUES (?, ?, 'PREPARE', 'Coordinator-Master', 'SUCCESS', 'Order and inventory transaction started')`,
      [txnId, orderCode]
    );

    // Insert the order using the schema from truemed_adbms.sql.
    const [orderResult]: any = await connection.query(
      `INSERT INTO orders (order_code, user_id, total_amount, target_shard, pincode, delivery_address, order_status, payment_method)
       VALUES (?, ?, ?, ?, ?, ?, 'COMMITTED', ?)`,
      [orderCode, userId, total || 0, shard, pincodeNumber, customer_address, req.body.payment_method || 'UPI']
    );

    const generatedOrderId = orderResult.insertId;
    const prefix = Number(String(pincodeNumber).slice(0, 2));

    for (const item of items) {
      let medId = Number(item.medicine_id || item.id);
      const qty = Number(item.quantity || 1);
      if (!Number.isInteger(qty) || qty < 1) throw new Error('Invalid order item quantity');

      if (!Number.isInteger(medId) && item.name) {
        const [medByName]: any = await connection.query(
          'SELECT medicine_id FROM medicines WHERE LOWER(name) = LOWER(?) LIMIT 1',
          [String(item.name).trim()]
        );
        if (medByName.length > 0) {
          medId = Number(medByName[0].medicine_id);
        }
      }
      if (!Number.isInteger(medId)) throw new Error('Invalid order item medicine ID');

      let [batchRows]: any = await connection.query(
        `SELECT batch_id, stock_qty FROM inventory_batches
         WHERE medicine_id = ? AND pincode_prefix = ? AND stock_qty >= ?
         ORDER BY exp_date ASC LIMIT 1 FOR UPDATE`,
        [medId, prefix, qty]
      );
      if (!batchRows.length) {
        [batchRows] = await connection.query(
          `SELECT batch_id, stock_qty FROM inventory_batches
           WHERE medicine_id = ? AND shard_node = ? AND stock_qty >= ?
           ORDER BY exp_date ASC LIMIT 1 FOR UPDATE`,
          [medId, shard, qty]
        );
      }
      if (!batchRows.length) throw new Error(`Insufficient stock for medicine ${medId} in ${shard}`);
      const batch = batchRows[0];
      const [priceRows]: any = await connection.query('SELECT price FROM medicines WHERE medicine_id = ?', [medId]);
      if (!priceRows.length) throw new Error(`Medicine ${medId} does not exist`);
      const unitPrice = Number(priceRows[0].price);

      await connection.query(
        `INSERT INTO order_items (order_id, medicine_id, quantity, unit_price) VALUES (?, ?, ?, ?)`,
        [generatedOrderId, medId, qty, unitPrice]
      );

      await connection.query(
        `UPDATE inventory_batches 
         SET stock_qty = stock_qty - ? WHERE batch_id = ?`,
        [qty, batch.batch_id]
      );
    }

    await connection.query(
      `INSERT INTO two_phase_commit_log (txn_id, order_code, phase, participant_node, status, log_details)
       VALUES (?, ?, 'GLOBAL_COMMIT', ?, 'SUCCESS', ?)`,
      [txnId, orderCode, shard, JSON.stringify({ orderId: generatedOrderId, total, itemCount: items.length })]
    );

    await connection.commit();

    return res.json({
      success: true,
      mode: 'mysql_live_acid',
      orderId: generatedOrderId,
      orderCode,
      message: 'Order, line items, and inventory changes committed in MySQL.',
    });
  } catch (err: any) {
    if (connection) {
      await connection.rollback().catch(() => {});
    }
    return res.status(500).json({
      success: false,
      error: err.message,
      message: 'Transaction aborted and cleanly rolled back.',
    });
  } finally {
    if (connection) {
      connection.release();
    }
  }
});

// -------------------------------------------------------------
// Vite Middleware / Static Serving
// -------------------------------------------------------------
async function setupVite() {
  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    app.use(express.static(path.resolve(__dirname, 'dist')));
    app.get('*', (_req: Request, res: Response) => {
      res.sendFile(path.resolve(__dirname, 'dist', 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`TrueMed Server & Dev Engine running at http://0.0.0.0:${PORT}`);
  });
}

setupVite().catch(err => {
  console.error('Failed to start server:', err);
});
