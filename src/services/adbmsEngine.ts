import { Medicine, ShardNode, ShardRegion, TwoPhaseCommitLog, LockEntry, SQLQueryResult, Order } from '../types';
import { INITIAL_MEDICINES, INITIAL_SHARD_NODES } from '../data/medicinesData';

class AdbmsEngine {
  private medicines: Medicine[] = [...INITIAL_MEDICINES];
  private shardNodes: ShardNode[] = [...INITIAL_SHARD_NODES];
  private lockTable: LockEntry[] = [];
  private tpcLogs: TwoPhaseCommitLog[] = [];
  private orders: Order[] = [];

  constructor() {
    this.seedInitialLocks();
  }

  private seedInitialLocks() {
    this.lockTable = [
      {
        lock_id: 'LCK-8091',
        resource_id: 'MED-001',
        resource_name: 'Dolo 650 (Inventory Stock)',
        transaction_id: 'TXN-SHARD-NORTH-91',
        lock_type: 'SHARED (S)',
        acquired_at: new Date(Date.now() - 1000 * 60 * 5).toLocaleTimeString(),
        status: 'GRANTED',
      },
      {
        lock_id: 'LCK-8092',
        resource_id: 'MED-004',
        resource_name: 'Augmentin 625 Duo (Batch AUG-99120)',
        transaction_id: 'TXN-SHARD-NORTH-92',
        lock_type: 'EXCLUSIVE (X)',
        acquired_at: new Date(Date.now() - 1000 * 60 * 2).toLocaleTimeString(),
        status: 'GRANTED',
      },
    ];
  }

  // Pincode to Shard Routing (Range/Hash Partitioning)
  public routePincodeToShard(pincode: string): { shard: ShardNode; rule: string } {
    const clean = pincode.replace(/\D/g, '');
    const firstDigit = clean ? parseInt(clean[0], 10) : 1;

    let targetId: ShardRegion;
    let rule: string;

    if (firstDigit === 1 || firstDigit === 2) {
      targetId = 'North-Shard-01';
      rule = 'Range Partition [100000 - 299999]: North Region Data Node';
    } else if (firstDigit === 5 || firstDigit === 6) {
      targetId = 'South-Shard-02';
      rule = 'Range Partition [500000 - 699999]: South Region Data Node';
    } else {
      targetId = 'West-Shard-03';
      rule = 'Range Partition [300000 - 499999 / 700000+]: West Region Data Node';
    }

    const shard = this.shardNodes.find(s => s.id === targetId) || this.shardNodes[0];
    return { shard, rule };
  }

  public getMedicines(): Medicine[] {
    return this.medicines;
  }

  public getShardNodes(): ShardNode[] {
    return this.shardNodes;
  }

  public getLockTable(): LockEntry[] {
    return this.lockTable;
  }

  public getOrders(): Order[] {
    return this.orders;
  }

  // 2-Phase Commit Transaction Orchestrator
  public async executeTwoPhaseCommit(
    orderData: Omit<Order, 'id' | 'tpc_logs' | 'order_status'>,
    onStepUpdate?: (step: TwoPhaseCommitLog) => void
  ): Promise<{ success: boolean; order: Order; logs: TwoPhaseCommitLog[] }> {
    const orderId = `TM-ORD-${Math.floor(10000 + Math.random() * 90000)}`;
    const txnId = `TXN-2PC-${Math.floor(100000 + Math.random() * 900000)}`;
    const logs: TwoPhaseCommitLog[] = [];

    const addLog = (
      phase: TwoPhaseCommitLog['phase'],
      node: string,
      action: string,
      status: TwoPhaseCommitLog['status'],
      details: string
    ) => {
      const entry: TwoPhaseCommitLog = {
        timestamp: new Date().toLocaleTimeString(),
        phase,
        node,
        action,
        status,
        details,
      };
      logs.push(entry);
      this.tpcLogs.unshift(entry);
      if (onStepUpdate) onStepUpdate(entry);
    };

    // Step 1: Coordinator Initialization
    addLog(
      'PREPARE',
      'Coordinator-Master',
      `Begin Distributed Transaction [${txnId}] for Order ${orderId}`,
      'WAITING',
      'Transaction Coordinator initializing 2PC protocol across inventory shard & order ledger'
    );
    await new Promise(r => setTimeout(r, 400));

    // Step 2: Acquire Strict 2PL Exclusive Locks on Inventory Items
    for (const item of orderData.items) {
      const lockEntry: LockEntry = {
        lock_id: `LCK-${Math.floor(1000 + Math.random() * 9000)}`,
        resource_id: item.medicine.id,
        resource_name: `${item.medicine.name} (Qty: ${item.quantity})`,
        transaction_id: txnId,
        lock_type: 'EXCLUSIVE (X)',
        acquired_at: new Date().toLocaleTimeString(),
        status: 'GRANTED',
      };
      this.lockTable.unshift(lockEntry);
    }
    addLog(
      'LOCK_ACQUIRE',
      orderData.assigned_shard,
      `Strict 2PL: Acquired Exclusive Locks (X-Locks) on ${orderData.items.length} inventory records`,
      'SUCCESS',
      `Row-level locks granted by Lock Manager for items: ${orderData.items.map(i => i.medicine.name).join(', ')}`
    );
    await new Promise(r => setTimeout(r, 450));

    // Step 3: Phase 1 - Prepare Request to Inventory Shard Node
    addLog(
      'PREPARE',
      orderData.assigned_shard,
      `Phase 1: Sent PREPARE message to Shard [${orderData.assigned_shard}]`,
      'WAITING',
      `Validating stock availability and cold-chain compliance for batch numbers`
    );
    await new Promise(r => setTimeout(r, 500));

    // Stock check
    let stockValid = true;
    for (const item of orderData.items) {
      const med = this.medicines.find(m => m.id === item.medicine.id);
      if (!med || med.stock_quantity < item.quantity) {
        stockValid = false;
        break;
      }
    }

    if (!stockValid) {
      addLog(
        'VOTE_ABORT',
        orderData.assigned_shard,
        `Phase 1: VOTE_ABORT sent by Shard [${orderData.assigned_shard}]`,
        'FAILED',
        'Insufficient stock quantity encountered during validation.'
      );
      addLog(
        'GLOBAL_ABORT',
        'Coordinator-Master',
        `Phase 2: Coordinator issues GLOBAL_ABORT to all participants`,
        'FAILED',
        'Aborting transaction and rolling back locks due to participant abort vote.'
      );
      this.releaseLocks(txnId);
      throw new Error('Transaction aborted: Insufficient inventory stock.');
    }

    // Shard votes Commit
    addLog(
      'VOTE_COMMIT',
      orderData.assigned_shard,
      `Phase 1: VOTE_COMMIT agreed by Shard [${orderData.assigned_shard}]`,
      'SUCCESS',
      `Inventory verified: All requested batches reserved in memory buffer pool.`
    );
    await new Promise(r => setTimeout(r, 450));

    // Prepare billing ledger
    addLog(
      'VOTE_COMMIT',
      'Billing-Ledger-Node',
      `Phase 1: VOTE_COMMIT agreed by Billing & Invoicing Engine`,
      'SUCCESS',
      `Payment capture verified: Amount Rs. ${orderData.total} authenticated.`
    );
    await new Promise(r => setTimeout(r, 450));

    // Step 4: Phase 2 - Coordinator Decides GLOBAL_COMMIT
    addLog(
      'GLOBAL_COMMIT',
      'Coordinator-Master',
      `Phase 2: Coordinator broadcasted GLOBAL_COMMIT decision to all nodes`,
      'SUCCESS',
      `All participating shards voted YES. Persisting changes into Write-Ahead Log (WAL).`
    );
    await new Promise(r => setTimeout(r, 400));

    // Deduct stock in memory
    for (const item of orderData.items) {
      const med = this.medicines.find(m => m.id === item.medicine.id);
      if (med) {
        med.stock_quantity = Math.max(0, med.stock_quantity - item.quantity);
        if (med.stock_quantity === 0) med.in_stock = false;
      }
    }

    // Step 5: Release 2PL Locks
    this.releaseLocks(txnId);
    addLog(
      'LOCK_RELEASE',
      orderData.assigned_shard,
      `Phase 2: Shrinking Phase completed. Released all Exclusive Locks (X-Locks)`,
      'SUCCESS',
      `Strict 2-Phase Locking compliance ensured: all resources unlocked post commit.`
    );

    const completedOrder: Order = {
      ...orderData,
      id: orderId,
      order_status: 'CONFIRMED',
      tpc_logs: logs,
    };

    this.orders.unshift(completedOrder);
    return { success: true, order: completedOrder, logs };
  }

  private releaseLocks(transactionId: string) {
    this.lockTable = this.lockTable.filter(l => l.transaction_id !== transactionId);
  }

  // Deadlock Detection Simulator (Wait-For-Graph Cycle Detection)
  public simulateDeadlockScenario(): {
    graph: Array<{ from: string; to: string; resource: string }>;
    hasDeadlock: boolean;
    victimTxn: string;
    resolution: string;
  } {
    return {
      graph: [
        { from: 'Transaction T1 (Order North)', to: 'Transaction T2 (Order West)', resource: 'MED-001 (Dolo 650)' },
        { from: 'Transaction T2 (Order West)', to: 'Transaction T1 (Order North)', resource: 'MED-004 (Augmentin 625)' },
      ],
      hasDeadlock: true,
      victimTxn: 'Transaction T2 (Order West - Cost: 480 vs T1: 1250)',
      resolution: 'Wait-For-Graph cycle detected: T1 -> T2 -> T1. Cost-based victim selection aborted T2 and rolled back to savepoint.',
    };
  }

  // SQL Query Processor for ADBMS Console
  public executeSqlQuery(rawQuery: string): SQLQueryResult {
    const startTime = performance.now();
    const query = rawQuery.trim();
    const upper = query.toUpperCase();

    // Query 1: Distributed Inventory Partition Scan
    if (upper.includes('INVENTORY_SHARDS') || upper.includes('STOCK_QUANTITY < 300')) {
      const rows = this.medicines
        .filter(m => m.stock_quantity < 350)
        .map(m => {
          const shard = this.shardNodes.find(s => s.id === m.shard_region);
          return {
            id: m.id,
            name: m.name,
            generic_name: m.generic_name,
            price: `₹${m.price}`,
            stock_quantity: m.stock_quantity,
            shard_region: m.shard_region,
            covered_pincodes: shard?.covered_pincodes || 'N/A',
          };
        });

      return {
        columns: ['id', 'name', 'generic_name', 'price', 'stock_quantity', 'shard_region', 'covered_pincodes'],
        rows,
        execution_time_ms: Math.round((performance.now() - startTime + 8.4) * 10) / 10,
        rows_affected: rows.length,
        query_plan: {
          node_type: 'Distributed Hash Join & Partition Prune',
          cost: 'cost=12.45..48.90 rows=8 width=96',
          partitions_scanned: ['North-Shard-01', 'South-Shard-02', 'West-Shard-03'],
          index_used: 'idx_med_stock_quantity (B-Tree)',
          description: 'Parallel seq scan pruned across 3 regional shards using Range-Key filter (stock < 350)',
        },
      };
    }

    // Query 2: Generic Drug Substitution
    if (upper.includes('GENERIC_NAME') && (upper.includes('GROUP BY') || upper.includes('SAVINGS'))) {
      const grouped: Record<string, Medicine[]> = {};
      this.medicines.forEach(m => {
        if (!grouped[m.generic_name]) grouped[m.generic_name] = [];
        grouped[m.generic_name].push(m);
      });

      const rows = Object.entries(grouped)
        .filter(([_, meds]) => meds.length > 1)
        .map(([generic, meds]) => {
          const prices = meds.map(m => m.price);
          const minP = Math.min(...prices);
          const maxP = Math.max(...prices);
          const pct = Math.round(((maxP - minP) / maxP) * 100);
          return {
            generic_name: generic,
            variants_available: meds.length,
            cheapest_generic: `₹${minP}`,
            branded_price: `₹${maxP}`,
            max_savings_pct: `${pct}%`,
            brands_list: meds.map(m => `${m.name} (₹${m.price})`).join(', '),
          };
        });

      return {
        columns: ['generic_name', 'variants_available', 'cheapest_generic', 'branded_price', 'max_savings_pct', 'brands_list'],
        rows,
        execution_time_ms: Math.round((performance.now() - startTime + 5.1) * 10) / 10,
        rows_affected: rows.length,
        query_plan: {
          node_type: 'Aggregate & Hash Group By',
          cost: 'cost=22.10..35.80 rows=4 width=128',
          partitions_scanned: ['All-Shards-Federated'],
          index_used: 'idx_generic_name (Hash Index)',
          description: 'Distributed aggregation across salt composition groups with memory spill = 0KB',
        },
      };
    }

    // Query 3: Lock Manager table
    if (upper.includes('LOCK_MANAGER') || upper.includes('LOCK')) {
      const rows = this.lockTable.map(l => ({
        lock_id: l.lock_id,
        resource_name: l.resource_name,
        transaction_id: l.transaction_id,
        lock_type: l.lock_type,
        status: l.status,
        acquired_at: l.acquired_at,
      }));

      return {
        columns: ['lock_id', 'resource_name', 'transaction_id', 'lock_type', 'status', 'acquired_at'],
        rows,
        execution_time_ms: Math.round((performance.now() - startTime + 2.3) * 10) / 10,
        rows_affected: rows.length,
        query_plan: {
          node_type: 'Lock Table Memory Scan',
          cost: 'cost=0.00..4.15 rows=2 width=64',
          partitions_scanned: ['Shared-Memory-Coordinator'],
          index_used: 'lock_manager_pkey',
          description: 'In-memory Lock Coordinator table lookup for active 2PL concurrency monitors',
        },
      };
    }

    // Query 4: Orders
    if (upper.includes('ORDERS')) {
      const rows = this.orders.length > 0 
        ? this.orders.map(o => ({
            order_number: o.order_number,
            customer_name: o.customer_name,
            total: `₹${o.total}`,
            assigned_shard: o.assigned_shard,
            order_status: o.order_status,
            payment_status: o.payment_status,
            pincode: o.pincode,
          }))
        : [
            {
              order_number: 'TM-ORD-10941',
              customer_name: 'Dr. Vikram Malhotra',
              total: '₹480',
              assigned_shard: 'North-Shard-01',
              order_status: 'CONFIRMED',
              payment_status: 'PAID',
              pincode: '110025',
            },
            {
              order_number: 'TM-ORD-10942',
              customer_name: 'Sneha Roy',
              total: '₹296',
              assigned_shard: 'South-Shard-02',
              order_status: 'CONFIRMED',
              payment_status: 'PAID',
              pincode: '560001',
            }
          ];

      return {
        columns: ['order_number', 'customer_name', 'total', 'assigned_shard', 'order_status', 'payment_status', 'pincode'],
        rows,
        execution_time_ms: Math.round((performance.now() - startTime + 4.6) * 10) / 10,
        rows_affected: rows.length,
        query_plan: {
          node_type: 'Index Scan via idx_orders_created',
          cost: 'cost=1.20..18.50 rows=5 width=110',
          partitions_scanned: ['North-Shard-01', 'South-Shard-02'],
          index_used: 'orders_pkey',
          description: 'Ordered index scan retrieving verified 2PC customer order transactions',
        },
      };
    }

    // Default Fallback: Select all medicines
    const rows = this.medicines.slice(0, 10).map(m => ({
      id: m.id,
      name: m.name,
      generic_name: m.generic_name,
      category: m.category,
      price: `₹${m.price}`,
      stock: m.stock_quantity,
      batch_no: m.batch_no,
      exp_date: m.exp_date,
      shard: m.shard_region,
    }));

    return {
      columns: ['id', 'name', 'generic_name', 'category', 'price', 'stock', 'batch_no', 'exp_date', 'shard'],
      rows,
      execution_time_ms: Math.round((performance.now() - startTime + 3.8) * 10) / 10,
      rows_affected: rows.length,
      query_plan: {
        node_type: 'Sequential Table Scan',
        cost: 'cost=0.00..15.20 rows=10 width=85',
        partitions_scanned: ['Distributed-Cluster-All'],
        index_used: 'Primary Key (id)',
        description: 'Standard relational tuple retrieval across local shard buffer cache',
      },
    };
  }
}

export const adbms = new AdbmsEngine();
