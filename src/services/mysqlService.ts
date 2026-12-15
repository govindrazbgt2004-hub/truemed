import { adbms } from './adbmsEngine';
import { SQLQueryResult } from '../types';

export interface MySqlStatus {
  connected: boolean;
  host: string;
  port: number;
  user: string;
  database: string;
  version?: string;
  tables?: string[];
  tableCounts?: Record<string, number>;
  pingMs?: number;
  error?: string;
  instruction?: string;
}

export interface MySqlConnectParams {
  host?: string;
  port?: number;
  user?: string;
  password?: string;
  database?: string;
}

class MySqlService {
  private lastStatus: MySqlStatus = {
    connected: false,
    host: '127.0.0.1',
    port: 3306,
    user: 'root',
    database: 'truemed_adbms',
  };

  async getStatus(): Promise<MySqlStatus> {
    try {
      const res = await fetch('/api/db/status');
      if (!res.ok) {
        throw new Error(`HTTP error ${res.status}`);
      }
      const data: MySqlStatus = await res.json();
      this.lastStatus = data;
      return data;
    } catch {
      // In static preview or when server is starting, return last known status
      return {
        ...this.lastStatus,
        connected: false,
        error: 'Backend API starting or local MySQL server unreachable at port 3306.',
        instruction: 'Run your local MySQL server (XAMPP / MySQL Workbench / Docker / brew services start mysql) and import truemed_adbms.sql.',
      };
    }
  }

  async getMedicines(): Promise<Record<string, any>[] | null> {
    try {
      const res = await fetch('/api/medicines');
      if (!res.ok) return null;
      const result = await res.json();
      return result.source === 'mysql' && Array.isArray(result.data) ? result.data : null;
    } catch {
      return null;
    }
  }

  async syncUser(user: {
    name: string;
    email: string;
    phone: string;
    address: string;
    pincode: string;
    assigned_shard: string;
    role?: string;
  }): Promise<{ success: boolean; error?: string }> {
    try {
      const res = await fetch('/api/users/sync', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(user),
      });
      const data = await res.json();
      return { success: res.ok && data.success, error: data.error };
    } catch (error: any) {
      return { success: false, error: error.message || 'Could not reach the database API' };
    }
  }

  async connect(params: MySqlConnectParams): Promise<{ success: boolean; message: string; version?: string; tables?: string[] }> {
    try {
      const res = await fetch('/api/db/connect', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(params),
      });
      const data = await res.json();
      if (data.success) {
        this.lastStatus.connected = true;
        this.lastStatus.database = params.database || this.lastStatus.database;
        this.lastStatus.host = params.host || this.lastStatus.host;
        this.lastStatus.port = params.port || this.lastStatus.port;
      }
      return data;
    } catch (err: any) {
      return {
        success: false,
        message: err.message || 'Failed to communicate with MySQL backend connector',
      };
    }
  }

  async runQuery(sql: string): Promise<SQLQueryResult> {
    try {
      const res = await fetch('/api/db/query', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ sql }),
      });

      if (res.ok) {
        const data = await res.json();
        if (/^(INSERT|UPDATE|DELETE|REPLACE|ALTER|CREATE|DROP|TRUNCATE)\b/i.test(sql.trim())) {
          window.dispatchEvent(new Event('truemed:database-changed'));
        }
        return {
          columns: data.columns || [],
          rows: data.rows || [],
          execution_time_ms: data.executionTimeMs || 1,
          rows_affected: data.rowCount || (data.rows ? data.rows.length : data.affectedRows || 0),
        };
      }
    } catch {
      // Fallback to in-browser ADBMS engine seamlessly
    }

    // Seamless in-memory fallback
    return adbms.executeSqlQuery(sql);
  }

  async placeOrder(orderData: any) {
    try {
      const res = await fetch('/api/orders/create', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(orderData),
      });

      const data = await res.json().catch(() => null);
      if (data) {
        return data;
      }
      if (!res.ok) {
        return { success: false, error: `HTTP error ${res.status}` };
      }
    } catch (err: any) {
      return { success: false, error: err?.message || 'Failed to reach order API' };
    }

    return null;
  }
}

export const mysqlService = new MySqlService();
