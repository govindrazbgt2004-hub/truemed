import React, { useState, useEffect } from 'react';
import { 
  X, 
  Database, 
  Layers, 
  Terminal, 
  Activity, 
  GitCommit, 
  ShieldCheck, 
  FileCode, 
  Table, 
  Play, 
  CheckCircle2, 
  AlertCircle, 
  RefreshCw, 
  Server, 
  ArrowRight,
  Copy,
  Check,
  Cpu,
  Sparkles,
  Search,
  ExternalLink
} from 'lucide-react';
import { adbms } from '../services/adbmsEngine';
import { mysqlService, MySqlStatus } from '../services/mysqlService';
import { SQLQueryResult } from '../types';

interface ProjectPhasesModalProps {
  isOpen: boolean;
  onClose: () => void;
  onOpenAdbmsConsole?: () => void;
}

type TabType = 'overview' | 'phase1' | 'phase2' | 'phase3' | 'phase4' | 'mysql';

export const ProjectPhasesModal: React.FC<ProjectPhasesModalProps> = ({ isOpen, onClose, onOpenAdbmsConsole }) => {
  const [activeTab, setActiveTab] = useState<TabType>('overview');

  // MySQL Connection Status State
  const [dbStatus, setDbStatus] = useState<MySqlStatus | null>(null);
  const [isCheckingDb, setIsCheckingDb] = useState(false);
  const [dbConfigInput, setDbConfigInput] = useState({
    host: '127.0.0.1',
    port: 3306,
    user: 'root',
    password: '',
    database: 'truemed_adbms',
  });
  const [connectMessage, setConnectMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  // Live Query Execution State
  const [activeSql, setActiveSql] = useState(`SELECT category, COUNT(*) AS total_medicines, MIN(price) AS min_price, MAX(price) AS max_price, ROUND(AVG(price), 2) AS avg_price FROM medicines GROUP BY category ORDER BY total_medicines DESC;`);
  const [queryResult, setQueryResult] = useState<SQLQueryResult | null>(null);
  const [isRunningQuery, setIsRunningQuery] = useState(false);
  const [copiedScript, setCopiedScript] = useState(false);

  // Pincode Partition Demo
  const [testPincode, setTestPincode] = useState('110001');

  // Phase 4 Savepoint Simulation State
  const [savepointStep, setSavepointStep] = useState<number>(0);
  const [savepointLog, setSavepointLog] = useState<string[]>([
    'Transaction ready. Click "Execute Savepoint Scenario" to begin demonstration.'
  ]);

  // Fetch live DB status on mount or when switching to MySQL tab
  useEffect(() => {
    if (isOpen) {
      checkDatabaseStatus();
    }
  }, [isOpen]);

  const checkDatabaseStatus = async () => {
    setIsCheckingDb(true);
    try {
      const status = await mysqlService.getStatus();
      setDbStatus(status);
      setDbConfigInput({
        host: status.host || '127.0.0.1',
        port: status.port || 3306,
        user: status.user || 'root',
        password: '',
        database: status.database || 'truemed_adbms',
      });
    } catch {
      // Ignored
    } finally {
      setIsCheckingDb(false);
    }
  };

  const handleConnectDb = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsCheckingDb(true);
    setConnectMessage(null);
    try {
      const res = await mysqlService.connect(dbConfigInput);
      if (res.success) {
        setConnectMessage({ type: 'success', text: `Connected! ${res.message} (Version: ${res.version || '8.x'})` });
        await checkDatabaseStatus();
      } else {
        setConnectMessage({ type: 'error', text: res.message });
      }
    } catch (err: any) {
      setConnectMessage({ type: 'error', text: err.message || 'Connection attempt failed' });
    } finally {
      setIsCheckingDb(false);
    }
  };

  const handleExecuteSql = async (sqlToRun: string = activeSql) => {
    setIsRunningQuery(true);
    try {
      const res = await mysqlService.runQuery(sqlToRun);
      setQueryResult(res);
    } catch {
      const res = adbms.executeSqlQuery(sqlToRun);
      setQueryResult(res);
    } finally {
      setIsRunningQuery(false);
    }
  };

  const handleCopyCliCommand = () => {
    navigator.clipboard.writeText(`mysql -u ${dbConfigInput.user} -p -e "USE ${dbConfigInput.database}; ${activeSql}"`);
    setCopiedScript(true);
    setTimeout(() => setCopiedScript(false), 2000);
  };

  const runSavepointSimulation = () => {
    setSavepointStep(1);
    setSavepointLog([
      '[T0: 0.00ms] START TRANSACTION;',
      '[T1: 1.20ms] INSERT INTO orders (order_code, total, status) VALUES ("TM-ORD-SP1", 450.00, "PENDING");',
      '[T2: 2.10ms] SAVEPOINT sp_order_created; -- Savepoint snapshot established'
    ]);

    setTimeout(() => {
      setSavepointStep(2);
      setSavepointLog(prev => [
        ...prev,
        '[T3: 3.40ms] UPDATE inventory_batches SET stock_qty = stock_qty - 5 WHERE batch_id = 1;',
        '[T4: 4.80ms] SIMULATED ANOMALY: Payment gateway timeout / insufficient patient wallet funds.'
      ]);
    }, 800);

    setTimeout(() => {
      setSavepointStep(3);
      setSavepointLog(prev => [
        ...prev,
        '[T5: 6.10ms] ROLLBACK TO SAVEPOINT sp_order_created; -- Stock decrement undone cleanly!',
        '[T6: 7.20ms] UPDATE orders SET order_status = "CANCELLED", payment_status = "FAILED" WHERE order_code = "TM-ORD-SP1";',
        '[T7: 8.50ms] COMMIT; -- Transaction committed cleanly. Zero orphan locks or corrupted stock!'
      ]);
    }, 1800);
  };

  if (!isOpen) return null;

  // Resolved shard for pincode demo
  const resolvedShard = adbms.routePincodeToShard(testPincode);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-2 sm:p-4 bg-slate-950/85 backdrop-blur-sm overflow-y-auto">
      <div 
        className="relative w-full max-w-6xl bg-slate-900 text-slate-100 rounded-2xl sm:rounded-3xl shadow-2xl border border-slate-700/80 overflow-hidden my-4 max-h-[94vh] flex flex-col font-sans"
        onClick={e => e.stopPropagation()}
      >
        {/* Top Header */}
        <div className="bg-slate-950 px-5 py-4 border-b border-slate-800 flex items-center justify-between shrink-0">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-teal-500/15 text-teal-400 flex items-center justify-center border border-teal-500/30">
              <Database className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-base sm:text-lg font-bold text-white tracking-tight">
                  TrueMed Distributed Pharmacy System
                </h2>
                <span className="bg-teal-950 text-teal-300 border border-teal-800 text-[10px] font-mono px-2 py-0.5 rounded font-semibold">
                  MCA Sem-1 Project
                </span>
                <span className="hidden md:inline-flex items-center gap-1 text-[11px] font-mono text-emerald-400 bg-emerald-950/60 border border-emerald-800 px-2 py-0.5 rounded">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
                  {dbStatus?.connected ? 'MySQL Live Connected' : 'MySQL Connector Ready'}
                </span>
              </div>
              <p className="text-xs text-slate-400">
                Phase-by-Phase Technical Engineering Dossier &bull; Developed by <span className="text-teal-300 font-semibold">Govind Kumar</span> (govindrazbgt2004@gmail.com)
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={() => setActiveTab('mysql')}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold border transition cursor-pointer ${
                dbStatus?.connected
                  ? 'bg-emerald-950/80 text-emerald-300 border-emerald-700/80'
                  : 'bg-slate-800 hover:bg-slate-700 text-slate-300 border-slate-600'
              }`}
            >
              <Server className="w-3.5 h-3.5 text-teal-400" />
              <span className="hidden sm:inline">MySQL DB:</span>
              <span className={dbStatus?.connected ? 'text-emerald-400 font-bold' : 'text-amber-400'}>
                {dbStatus?.connected ? 'Connected' : 'Connect DB'}
              </span>
            </button>

            <button
              onClick={onClose}
              className="p-1.5 text-slate-400 hover:text-white rounded-lg hover:bg-slate-800 transition cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Phase Navigation Tabs */}
        <div className="flex items-center gap-1 px-4 bg-slate-950/70 border-b border-slate-800 overflow-x-auto no-scrollbar shrink-0 text-xs">
          <button
            onClick={() => setActiveTab('overview')}
            className={`py-3 px-3 sm:px-4 font-semibold border-b-2 transition flex items-center gap-1.5 whitespace-nowrap cursor-pointer ${
              activeTab === 'overview'
                ? 'border-teal-400 text-teal-300 bg-teal-950/40'
                : 'border-transparent text-slate-400 hover:text-slate-200'
            }`}
          >
            <Sparkles className="w-3.5 h-3.5" />
            <span>Project Overview</span>
          </button>

          <button
            onClick={() => setActiveTab('phase1')}
            className={`py-3 px-3 sm:px-4 font-semibold border-b-2 transition flex items-center gap-1.5 whitespace-nowrap cursor-pointer ${
              activeTab === 'phase1'
                ? 'border-teal-400 text-teal-300 bg-teal-950/40'
                : 'border-transparent text-slate-400 hover:text-slate-200'
            }`}
          >
            <span className="w-4 h-4 rounded-full bg-teal-900 border border-teal-500 text-[10px] flex items-center justify-center text-teal-300 font-bold">1</span>
            <span>Phase 1: Relational Schema & 3NF</span>
          </button>

          <button
            onClick={() => setActiveTab('phase2')}
            className={`py-3 px-3 sm:px-4 font-semibold border-b-2 transition flex items-center gap-1.5 whitespace-nowrap cursor-pointer ${
              activeTab === 'phase2'
                ? 'border-teal-400 text-teal-300 bg-teal-950/40'
                : 'border-transparent text-slate-400 hover:text-slate-200'
            }`}
          >
            <span className="w-4 h-4 rounded-full bg-teal-900 border border-teal-500 text-[10px] flex items-center justify-center text-teal-300 font-bold">2</span>
            <span>Phase 2: Sharding & Range Partitioning</span>
          </button>

          <button
            onClick={() => setActiveTab('phase3')}
            className={`py-3 px-3 sm:px-4 font-semibold border-b-2 transition flex items-center gap-1.5 whitespace-nowrap cursor-pointer ${
              activeTab === 'phase3'
                ? 'border-teal-400 text-teal-300 bg-teal-950/40'
                : 'border-transparent text-slate-400 hover:text-slate-200'
            }`}
          >
            <span className="w-4 h-4 rounded-full bg-teal-900 border border-teal-500 text-[10px] flex items-center justify-center text-teal-300 font-bold">3</span>
            <span>Phase 3: SQL Analytics & Views</span>
          </button>

          <button
            onClick={() => setActiveTab('phase4')}
            className={`py-3 px-3 sm:px-4 font-semibold border-b-2 transition flex items-center gap-1.5 whitespace-nowrap cursor-pointer ${
              activeTab === 'phase4'
                ? 'border-teal-400 text-teal-300 bg-teal-950/40'
                : 'border-transparent text-slate-400 hover:text-slate-200'
            }`}
          >
            <span className="w-4 h-4 rounded-full bg-teal-900 border border-teal-500 text-[10px] flex items-center justify-center text-teal-300 font-bold">4</span>
            <span>Phase 4: ACID, 2PL & 2PC</span>
          </button>

          <button
            onClick={() => setActiveTab('mysql')}
            className={`py-3 px-3 sm:px-4 font-semibold border-b-2 transition flex items-center gap-1.5 whitespace-nowrap cursor-pointer ${
              activeTab === 'mysql'
                ? 'border-teal-400 text-teal-300 bg-teal-950/40'
                : 'border-transparent text-slate-400 hover:text-slate-200'
            }`}
          >
            <Terminal className="w-3.5 h-3.5 text-teal-400" />
            <span>MySQL Live Database Console</span>
          </button>
        </div>

        {/* Tab Body */}
        <div className="p-4 sm:p-6 overflow-y-auto space-y-6 flex-1 text-sm text-slate-300">

          {/* ============================================================== */}
          {/* TAB: OVERVIEW */}
          {/* ============================================================== */}
          {activeTab === 'overview' && (
            <div className="space-y-6">
              <div className="p-5 rounded-2xl bg-gradient-to-r from-teal-950/50 via-slate-900 to-indigo-950/40 border border-teal-700/40">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <div>
                    <span className="text-[11px] font-bold uppercase tracking-wider text-teal-400 block mb-1">
                      MCA Semester-1 Mini Project Presentation
                    </span>
                    <h3 className="text-xl font-bold text-white">
                      TrueMed: Distributed Pharmaceutical Database Management Engine
                    </h3>
                    <p className="text-xs text-slate-300 mt-1 max-w-2xl leading-relaxed">
                      A real-world distributed medicine procurement application implementing advanced database concepts:
                      3NF normalization, horizontal range partitioning, multi-node sharding, strict Two-Phase Locking (2PL),
                      and atomic Two-Phase Commit (2PC) transactions with Write-Ahead Logging (WAL).
                    </p>
                  </div>
                  <div className="p-3 bg-slate-950/80 rounded-xl border border-slate-800 text-xs shrink-0 space-y-1">
                    <div className="text-slate-400">Student &amp; Developer:</div>
                    <div className="text-white font-bold text-sm">Govind Kumar</div>
                    <div className="text-teal-400 font-mono text-[11px]">govindrazbgt2004@gmail.com</div>
                  </div>
                </div>
              </div>

              {/* Four Core Engineering Pillars */}
              <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                <div className="p-4 bg-slate-950 rounded-xl border border-slate-800 hover:border-teal-500/40 transition">
                  <div className="w-8 h-8 rounded-lg bg-teal-500/10 text-teal-400 flex items-center justify-center font-bold mb-3 border border-teal-500/20">
                    P1
                  </div>
                  <h4 className="font-bold text-white text-sm mb-1">Relational Modeling</h4>
                  <p className="text-xs text-slate-400 leading-relaxed">
                    Strict 3NF schemas across medicines, inventory batches, orders, and users with zero transitive anomalies.
                  </p>
                </div>

                <div className="p-4 bg-slate-950 rounded-xl border border-slate-800 hover:border-teal-500/40 transition">
                  <div className="w-8 h-8 rounded-lg bg-teal-500/10 text-teal-400 flex items-center justify-center font-bold mb-3 border border-teal-500/20">
                    P2
                  </div>
                  <h4 className="font-bold text-white text-sm mb-1">Distributed Sharding</h4>
                  <p className="text-xs text-slate-400 leading-relaxed">
                    Range partitioning on pincode prefix routing orders to North, South, or West regional nodes with partition pruning.
                  </p>
                </div>

                <div className="p-4 bg-slate-950 rounded-xl border border-slate-800 hover:border-teal-500/40 transition">
                  <div className="w-8 h-8 rounded-lg bg-teal-500/10 text-teal-400 flex items-center justify-center font-bold mb-3 border border-teal-500/20">
                    P3
                  </div>
                  <h4 className="font-bold text-white text-sm mb-1">Analytical Views</h4>
                  <p className="text-xs text-slate-400 leading-relaxed">
                    Optimized analytical SQL queries, indexed views, generic substitution matching, and stored subtotal procedures.
                  </p>
                </div>

                <div className="p-4 bg-slate-950 rounded-xl border border-slate-800 hover:border-teal-500/40 transition">
                  <div className="w-8 h-8 rounded-lg bg-teal-500/10 text-teal-400 flex items-center justify-center font-bold mb-3 border border-teal-500/20">
                    P4
                  </div>
                  <h4 className="font-bold text-white text-sm mb-1">ACID &amp; 2PC Protocol</h4>
                  <p className="text-xs text-slate-400 leading-relaxed">
                    Strict 2PL concurrency locks, distributed 2-Phase Commit coordinator, and Savepoint rollback under faults.
                  </p>
                </div>
              </div>

              {/* Project Tech Stack */}
              <div className="p-4 rounded-xl bg-slate-950 border border-slate-800">
                <h4 className="text-xs font-bold uppercase tracking-wider text-slate-300 mb-3 flex items-center gap-2">
                  <Cpu className="w-4 h-4 text-teal-400" />
                  System Technology Stack &amp; Architecture
                </h4>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
                  <div className="p-3 bg-slate-900 rounded-lg border border-slate-800">
                    <span className="text-slate-400 block text-[10px] uppercase font-bold">Database Engine</span>
                    <span className="text-white font-semibold">MySQL 8.0+ / InnoDB</span>
                  </div>
                  <div className="p-3 bg-slate-900 rounded-lg border border-slate-800">
                    <span className="text-slate-400 block text-[10px] uppercase font-bold">Backend Server</span>
                    <span className="text-white font-semibold">Node.js + Express + mysql2</span>
                  </div>
                  <div className="p-3 bg-slate-900 rounded-lg border border-slate-800">
                    <span className="text-slate-400 block text-[10px] uppercase font-bold">Client Layer</span>
                    <span className="text-white font-semibold">React 19 + TypeScript + Vite</span>
                  </div>
                  <div className="p-3 bg-slate-900 rounded-lg border border-slate-800">
                    <span className="text-slate-400 block text-[10px] uppercase font-bold">Concurrency</span>
                    <span className="text-white font-semibold">Strict 2PL + WAL Logging</span>
                  </div>
                </div>
              </div>

              {/* Quick Jump Buttons */}
              <div className="flex flex-wrap items-center gap-3">
                <button
                  onClick={() => setActiveTab('mysql')}
                  className="px-4 py-2 bg-teal-600 hover:bg-teal-500 text-white rounded-xl text-xs font-bold transition flex items-center gap-2 shadow-sm cursor-pointer"
                >
                  <Server className="w-4 h-4" />
                  <span>Configure / Connect Existing MySQL Database</span>
                </button>
                <button
                  onClick={() => setActiveTab('phase1')}
                  className="px-4 py-2 bg-slate-800 hover:bg-slate-700 text-slate-200 rounded-xl text-xs font-medium transition flex items-center gap-2 cursor-pointer"
                >
                  <span>Explore Phase 1 Schema</span>
                  <ArrowRight className="w-4 h-4 text-teal-400" />
                </button>
              </div>
            </div>
          )}

          {/* ============================================================== */}
          {/* TAB: PHASE 1 - RELATIONAL SCHEMA & 3NF */}
          {/* ============================================================== */}
          {activeTab === 'phase1' && (
            <div className="space-y-6">
              <div className="border-b border-slate-800 pb-3">
                <span className="text-teal-400 text-xs font-bold uppercase tracking-wider">Phase 1 &bull; Data Modeling</span>
                <h3 className="text-lg font-bold text-white mt-1">
                  Relational Schema Design &amp; Third Normal Form (3NF) Normalization
                </h3>
                <p className="text-xs text-slate-400 mt-1">
                  Decoupling clinical master catalog from regional batch tracking to achieve complete functional dependency.
                </p>
              </div>

              {/* Normalization Proof Grid */}
              <div className="grid grid-cols-1 md:grid-cols-3 gap-3 text-xs">
                <div className="p-4 bg-slate-950 rounded-xl border border-slate-800">
                  <div className="flex items-center gap-2 text-emerald-400 font-bold mb-2">
                    <CheckCircle2 className="w-4 h-4" />
                    <span>First Normal Form (1NF)</span>
                  </div>
                  <p className="text-slate-400 text-[11px] leading-relaxed">
                    All attributes are atomic. Active salts, strengths, and pricing fields are stored as discrete scalar data types with primary keys defined for all entities.
                  </p>
                </div>

                <div className="p-4 bg-slate-950 rounded-xl border border-slate-800">
                  <div className="flex items-center gap-2 text-emerald-400 font-bold mb-2">
                    <CheckCircle2 className="w-4 h-4" />
                    <span>Second Normal Form (2NF)</span>
                  </div>
                  <p className="text-slate-400 text-[11px] leading-relaxed">
                    Elimination of partial functional dependencies. Non-key attributes in composite primary key tables (e.g. <code className="text-teal-300 font-mono">inventory_batches</code> on batch_id + pincode_prefix) depend fully on the complete key.
                  </p>
                </div>

                <div className="p-4 bg-slate-950 rounded-xl border border-slate-800">
                  <div className="flex items-center gap-2 text-emerald-400 font-bold mb-2">
                    <CheckCircle2 className="w-4 h-4" />
                    <span>Third Normal Form (3NF)</span>
                  </div>
                  <p className="text-slate-400 text-[11px] leading-relaxed">
                    Elimination of transitive dependencies. Branded medicine details (name, active salt, therapeutic class) are stored in <code className="text-teal-300 font-mono">medicines</code>, while order transactions reference foreign keys without duplicating drug attributes.
                  </p>
                </div>
              </div>

              {/* Core Entities Schema Visualizer */}
              <div className="space-y-3">
                <h4 className="text-xs font-bold uppercase tracking-wider text-slate-300 flex items-center gap-2">
                  <Table className="w-4 h-4 text-teal-400" />
                  Primary Normalized Relational Tables (InnoDB)
                </h4>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {/* medicines table */}
                  <div className="p-4 bg-slate-950 rounded-xl border border-slate-800 font-mono text-xs">
                    <div className="flex items-center justify-between pb-2 border-b border-slate-800 text-teal-300 font-bold">
                      <span>TABLE: medicines</span>
                      <span className="text-[10px] text-slate-400">Master Catalog</span>
                    </div>
                    <div className="pt-2 space-y-1 text-slate-300 text-[11px]">
                      <div className="text-amber-400 font-bold">&bull; medicine_id INT AUTO_INCREMENT [PK]</div>
                      <div>&bull; name VARCHAR(150) NOT NULL</div>
                      <div>&bull; brand_company VARCHAR(120)</div>
                      <div>&bull; active_salt VARCHAR(200) NOT NULL [INDEX]</div>
                      <div>&bull; category VARCHAR(60) [INDEX]</div>
                      <div>&bull; dosage_form VARCHAR(50)</div>
                      <div>&bull; price DECIMAL(10,2) NOT NULL</div>
                      <div>&bull; mrp DECIMAL(10,2) NOT NULL</div>
                      <div>&bull; is_generic BOOLEAN DEFAULT FALSE</div>
                      <div>&bull; requires_rx BOOLEAN DEFAULT FALSE</div>
                    </div>
                  </div>

                  {/* inventory_batches table */}
                  <div className="p-4 bg-slate-950 rounded-xl border border-slate-800 font-mono text-xs">
                    <div className="flex items-center justify-between pb-2 border-b border-slate-800 text-teal-300 font-bold">
                      <span>TABLE: inventory_batches</span>
                      <span className="text-[10px] text-slate-400">Partitioned Stock</span>
                    </div>
                    <div className="pt-2 space-y-1 text-slate-300 text-[11px]">
                      <div className="text-amber-400 font-bold">&bull; batch_id INT [Composite PK 1]</div>
                      <div className="text-amber-400 font-bold">&bull; pincode_prefix INT [Composite PK 2 / Partition Key]</div>
                      <div className="text-cyan-400">&bull; medicine_id INT [FK &rarr; medicines.medicine_id]</div>
                      <div>&bull; batch_no VARCHAR(50) NOT NULL</div>
                      <div>&bull; shard_node ENUM('North', 'South', 'West')</div>
                      <div>&bull; stock_qty INT NOT NULL [INDEX]</div>
                      <div>&bull; exp_date DATE NOT NULL</div>
                      <div>&bull; storage_temp VARCHAR(30)</div>
                    </div>
                  </div>

                  {/* orders table */}
                  <div className="p-4 bg-slate-950 rounded-xl border border-slate-800 font-mono text-xs">
                    <div className="flex items-center justify-between pb-2 border-b border-slate-800 text-teal-300 font-bold">
                      <span>TABLE: orders</span>
                      <span className="text-[10px] text-slate-400">Order Header</span>
                    </div>
                    <div className="pt-2 space-y-1 text-slate-300 text-[11px]">
                      <div className="text-amber-400 font-bold">&bull; order_id INT AUTO_INCREMENT [PK]</div>
                      <div>&bull; order_code VARCHAR(50) UNIQUE NOT NULL</div>
                      <div className="text-cyan-400">&bull; user_id INT [FK &rarr; users.user_id]</div>
                      <div>&bull; order_status ENUM('CONFIRMED', 'CANCELLED')</div>
                      <div>&bull; total_amount DECIMAL(10,2) NOT NULL</div>
                      <div>&bull; shard_assigned ENUM('North', 'South', 'West')</div>
                      <div>&bull; delivery_pincode INT NOT NULL</div>
                      <div>&bull; created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP</div>
                    </div>
                  </div>

                  {/* order_items table */}
                  <div className="p-4 bg-slate-950 rounded-xl border border-slate-800 font-mono text-xs">
                    <div className="flex items-center justify-between pb-2 border-b border-slate-800 text-teal-300 font-bold">
                      <span>TABLE: order_items</span>
                      <span className="text-[10px] text-slate-400">Line Items</span>
                    </div>
                    <div className="pt-2 space-y-1 text-slate-300 text-[11px]">
                      <div className="text-amber-400 font-bold">&bull; item_id INT AUTO_INCREMENT [PK]</div>
                      <div className="text-cyan-400">&bull; order_id INT [FK &rarr; orders.order_id]</div>
                      <div className="text-cyan-400">&bull; medicine_id INT [FK &rarr; medicines.medicine_id]</div>
                      <div>&bull; batch_no VARCHAR(50) NOT NULL</div>
                      <div>&bull; quantity INT NOT NULL CHECK (quantity &gt; 0)</div>
                      <div>&bull; unit_price DECIMAL(10,2) NOT NULL</div>
                      <div>&bull; subtotal DECIMAL(10,2) NOT NULL</div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* ============================================================== */}
          {/* TAB: PHASE 2 - SHARDING & RANGE PARTITIONING */}
          {/* ============================================================== */}
          {activeTab === 'phase2' && (
            <div className="space-y-6">
              <div className="border-b border-slate-800 pb-3">
                <span className="text-teal-400 text-xs font-bold uppercase tracking-wider">Phase 2 &bull; Distributed Architecture</span>
                <h3 className="text-lg font-bold text-white mt-1">
                  Horizontal Fragmentation &amp; Native MySQL Range Partitioning
                </h3>
                <p className="text-xs text-slate-400 mt-1">
                  Distributing pharmaceutical inventory across geographic nodes with hardware isolation and partition pruning.
                </p>
              </div>

              {/* Shard Topology Display */}
              <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                <div className="p-4 rounded-xl bg-slate-950 border border-teal-500/30">
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-xs font-mono font-bold text-teal-300">North-Shard-01</span>
                    <span className="text-[10px] bg-teal-950 text-teal-400 px-1.5 py-0.5 rounded border border-teal-800">12ms</span>
                  </div>
                  <div className="text-sm font-bold text-white">Delhi NCR &amp; Northern Region</div>
                  <p className="text-xs text-slate-400 mt-1">Pincode prefix range: 110000 &ndash; 299999</p>
                  <div className="mt-3 text-[11px] font-mono text-slate-400 bg-slate-900 p-2 rounded border border-slate-800">
                    PARTITION p_north VALUES LESS THAN (30)
                  </div>
                </div>

                <div className="p-4 rounded-xl bg-slate-950 border border-teal-500/30">
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-xs font-mono font-bold text-teal-300">South-Shard-02</span>
                    <span className="text-[10px] bg-teal-950 text-teal-400 px-1.5 py-0.5 rounded border border-teal-800">24ms</span>
                  </div>
                  <div className="text-sm font-bold text-white">Bengaluru &amp; Southern Region</div>
                  <p className="text-xs text-slate-400 mt-1">Pincode prefix range: 500000 &ndash; 699999</p>
                  <div className="mt-3 text-[11px] font-mono text-slate-400 bg-slate-900 p-2 rounded border border-slate-800">
                    PARTITION p_south VALUES LESS THAN (70)
                  </div>
                </div>

                <div className="p-4 rounded-xl bg-slate-950 border border-teal-500/30">
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-xs font-mono font-bold text-teal-300">West-Shard-03</span>
                    <span className="text-[10px] bg-teal-950 text-teal-400 px-1.5 py-0.5 rounded border border-teal-800">18ms</span>
                  </div>
                  <div className="text-sm font-bold text-white">Mumbai &amp; Western Region</div>
                  <p className="text-xs text-slate-400 mt-1">Pincode prefix range: 300000 &ndash; 499999</p>
                  <div className="mt-3 text-[11px] font-mono text-slate-400 bg-slate-900 p-2 rounded border border-slate-800">
                    PARTITION p_west VALUES LESS THAN (50)
                  </div>
                </div>
              </div>

              {/* Interactive Pincode Router Demo */}
              <div className="p-4 rounded-xl bg-slate-950 border border-slate-800">
                <h4 className="text-xs font-bold uppercase tracking-wider text-slate-300 mb-3 flex items-center gap-2">
                  <Activity className="w-4 h-4 text-teal-400" />
                  Live Pincode Routing &amp; Partition Pruning Resolver
                </h4>
                <div className="flex flex-col sm:flex-row items-center gap-3">
                  <div className="w-full sm:w-64">
                    <label className="text-[11px] text-slate-400 block mb-1">Enter 6-Digit Delivery Pincode:</label>
                    <input
                      type="text"
                      maxLength={6}
                      value={testPincode}
                      onChange={e => setTestPincode(e.target.value.replace(/\D/g, ''))}
                      className="w-full bg-slate-900 border border-slate-700 rounded-lg px-3 py-2 text-white font-mono text-sm focus:border-teal-400 focus:outline-hidden"
                      placeholder="e.g. 110001, 560001, 400001"
                    />
                  </div>
                  <div className="p-3 bg-slate-900 rounded-lg border border-slate-800 flex-1 w-full flex items-center justify-between">
                    <div>
                      <span className="text-[10px] uppercase font-bold text-slate-400 block">Routed Shard Node</span>
                      <span className="text-teal-300 font-bold font-mono text-sm">{resolvedShard.shard.name} ({resolvedShard.shard.id})</span>
                    </div>
                    <div className="text-right">
                      <span className="text-[10px] uppercase font-bold text-slate-400 block">Partition Pruned</span>
                      <span className="text-emerald-400 font-mono text-xs font-bold">
                        {resolvedShard.shard.id.startsWith('North') ? 'PARTITIONS (p_north)' : resolvedShard.shard.id.startsWith('South') ? 'PARTITIONS (p_south)' : 'PARTITIONS (p_west)'}
                      </span>
                    </div>
                  </div>
                </div>
              </div>

              {/* DDL Code Snippet */}
              <div className="p-4 rounded-xl bg-slate-950 border border-slate-800 font-mono text-xs">
                <div className="text-slate-400 mb-2 font-sans font-bold text-xs uppercase tracking-wider">
                  MySQL 8.0 DDL: Partitioned Table Implementation
                </div>
                <pre className="text-teal-300 overflow-x-auto p-3 bg-slate-900 rounded-lg text-[11px] leading-relaxed">
{`CREATE TABLE inventory_batches (
    batch_id INT AUTO_INCREMENT,
    medicine_id INT NOT NULL,
    batch_no VARCHAR(50) NOT NULL,
    pincode_prefix INT NOT NULL, -- Range Partition Key
    shard_node ENUM('North-Shard-01', 'South-Shard-02', 'West-Shard-03') NOT NULL,
    stock_qty INT NOT NULL DEFAULT 0,
    exp_date DATE NOT NULL,
    PRIMARY KEY (batch_id, pincode_prefix)
) ENGINE=InnoDB
PARTITION BY RANGE (pincode_prefix) (
    PARTITION p_north VALUES LESS THAN (30),   -- 11xxxx to 29xxxx (Delhi NCR)
    PARTITION p_west  VALUES LESS THAN (50),   -- 30xxxx to 49xxxx (Mumbai, Pune)
    PARTITION p_south VALUES LESS THAN (70),   -- 50xxxx to 69xxxx (Bengaluru, Chennai)
    PARTITION p_east  VALUES LESS THAN MAXVALUE -- Remaining regions
);`}
                </pre>
              </div>
            </div>
          )}

          {/* ============================================================== */}
          {/* TAB: PHASE 3 - SQL ANALYTICS & COMPLEX VIEWS */}
          {/* ============================================================== */}
          {activeTab === 'phase3' && (
            <div className="space-y-6">
              <div className="border-b border-slate-800 pb-3">
                <span className="text-teal-400 text-xs font-bold uppercase tracking-wider">Phase 3 &bull; SQL Views &amp; Analytics</span>
                <h3 className="text-lg font-bold text-white mt-1">
                  Analytical SQL Views &amp; Multi-Table Aggregation
                </h3>
                <p className="text-xs text-slate-400 mt-1">
                  Pre-compiled views and indexed queries for automated inventory reordering, turnover analysis, and generic substitution.
                </p>
              </div>

              {/* View Selector Buttons */}
              <div className="flex flex-wrap gap-2">
                <button
                  onClick={() => {
                    const q = `SELECT category, COUNT(*) AS total_medicines, MIN(price) AS min_price, MAX(price) AS max_price, ROUND(AVG(price), 2) AS avg_price FROM medicines GROUP BY category ORDER BY total_medicines DESC;`;
                    setActiveSql(q);
                    handleExecuteSql(q);
                  }}
                  className="px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-teal-300 text-xs font-mono font-medium border border-slate-700 transition cursor-pointer"
                >
                  vw_category_summary
                </button>
                <button
                  onClick={() => {
                    const q = `SELECT active_salt, COUNT(*) AS alternative_count, MIN(price) AS lowest_price, MAX(price) AS highest_price, ROUND(((MAX(price) - MIN(price)) / MAX(price)) * 100, 1) AS max_savings_pct FROM medicines GROUP BY active_salt HAVING alternative_count > 1 ORDER BY max_savings_pct DESC;`;
                    setActiveSql(q);
                    handleExecuteSql(q);
                  }}
                  className="px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-teal-300 text-xs font-mono font-medium border border-slate-700 transition cursor-pointer"
                >
                  vw_generic_savings
                </button>
                <button
                  onClick={() => {
                    const q = `SELECT m.name, m.brand_company, b.batch_no, b.stock_qty, b.shard_node, b.exp_date FROM medicines m JOIN inventory_batches b ON m.medicine_id = b.medicine_id WHERE b.stock_qty < 50 ORDER BY b.stock_qty ASC;`;
                    setActiveSql(q);
                    handleExecuteSql(q);
                  }}
                  className="px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-teal-300 text-xs font-mono font-medium border border-slate-700 transition cursor-pointer"
                >
                  vw_low_stock_reorder
                </button>
              </div>

              {/* SQL Query Editor & Run Controls */}
              <div className="p-4 bg-slate-950 rounded-xl border border-slate-800 space-y-3">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-bold text-slate-300 flex items-center gap-1.5">
                    <Terminal className="w-4 h-4 text-teal-400" />
                    SQL Query Statement (Executes live on MySQL if connected, or virtual engine)
                  </span>
                  <button
                    onClick={handleCopyCliCommand}
                    className="flex items-center gap-1 text-[11px] text-slate-400 hover:text-white transition cursor-pointer"
                  >
                    {copiedScript ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                    <span>{copiedScript ? 'Copied CLI Command' : 'Copy CLI Command'}</span>
                  </button>
                </div>

                <textarea
                  value={activeSql}
                  onChange={e => setActiveSql(e.target.value)}
                  rows={3}
                  className="w-full bg-slate-900 border border-slate-700 rounded-lg p-3 text-teal-300 font-mono text-xs focus:border-teal-400 focus:outline-hidden"
                />

                <div className="flex items-center justify-between">
                  <div className="text-[11px] text-slate-400">
                    Engine Target: <span className="text-teal-300 font-mono">{dbStatus?.connected ? 'MySQL 8.0 (Live 3306)' : 'In-Memory ADBMS Simulator'}</span>
                  </div>
                  <button
                    onClick={() => handleExecuteSql(activeSql)}
                    disabled={isRunningQuery}
                    className="px-4 py-1.5 bg-teal-600 hover:bg-teal-500 disabled:opacity-50 text-white rounded-lg text-xs font-bold transition flex items-center gap-1.5 cursor-pointer"
                  >
                    <Play className="w-3.5 h-3.5 fill-current" />
                    <span>{isRunningQuery ? 'Executing...' : 'Run Query'}</span>
                  </button>
                </div>
              </div>

              {/* Query Results Table */}
              {queryResult && (
                <div className="p-4 bg-slate-950 rounded-xl border border-slate-800 space-y-2">
                  <div className="flex items-center justify-between text-xs text-slate-400">
                    <span>Query Result: {queryResult.rowCount} rows</span>
                    <span className="font-mono text-teal-400">{queryResult.executionTimeMs}ms execution time</span>
                  </div>

                  <div className="overflow-x-auto max-h-56">
                    <table className="w-full text-left text-xs font-mono border-collapse">
                      <thead>
                        <tr className="bg-slate-900 border-b border-slate-800 text-teal-300">
                          {queryResult.columns.map(col => (
                            <th key={col} className="p-2 font-bold whitespace-nowrap">{col}</th>
                          ))}
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-800/60">
                        {queryResult.rows.map((row, idx) => (
                          <tr key={idx} className="hover:bg-slate-900/40">
                            {queryResult.columns.map(col => (
                              <td key={col} className="p-2 text-slate-300 whitespace-nowrap">{String(row[col] ?? 'NULL')}</td>
                            ))}
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* ============================================================== */}
          {/* TAB: PHASE 4 - ACID, 2PL & 2PC */}
          {/* ============================================================== */}
          {activeTab === 'phase4' && (
            <div className="space-y-6">
              <div className="border-b border-slate-800 pb-3">
                <span className="text-teal-400 text-xs font-bold uppercase tracking-wider">Phase 4 &bull; Concurrency &amp; Reliability</span>
                <h3 className="text-lg font-bold text-white mt-1">
                  ACID Guarantees, Strict 2-Phase Locking (2PL) &amp; 2-Phase Commit (2PC)
                </h3>
                <p className="text-xs text-slate-400 mt-1">
                  Ensuring atomic distributed commits across medicine inventory, payment gateways, and prescription audit ledgers.
                </p>
              </div>

              {/* 2PC Protocol Step Cards */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="p-4 bg-slate-950 rounded-xl border border-slate-800 space-y-2">
                  <div className="flex items-center gap-2 text-teal-300 font-bold text-sm">
                    <GitCommit className="w-4 h-4 text-teal-400" />
                    <span>Phase 1 of 2PC: PREPARE (Voting)</span>
                  </div>
                  <p className="text-xs text-slate-400 leading-relaxed">
                    The Coordinator sends <code className="text-teal-300 font-mono">PREPARE</code> to regional shard nodes. Nodes acquire Exclusive Row Locks (<code className="text-teal-300 font-mono">SELECT ... FOR UPDATE</code>) on stock rows and append a <code className="text-teal-300 font-mono">PREPARE_COMMIT</code> record to WAL logs before returning vote.
                  </p>
                </div>

                <div className="p-4 bg-slate-950 rounded-xl border border-slate-800 space-y-2">
                  <div className="flex items-center gap-2 text-emerald-300 font-bold text-sm">
                    <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                    <span>Phase 2 of 2PC: GLOBAL COMMIT</span>
                  </div>
                  <p className="text-xs text-slate-400 leading-relaxed">
                    If all participants voted affirmative, coordinator writes <code className="text-emerald-400 font-mono">GLOBAL_COMMIT</code> to disk and orders participants to apply state permanently and release all locks. If any node fails or times out, <code className="text-rose-400 font-mono">GLOBAL_ABORT</code> is broadcast.
                  </p>
                </div>
              </div>

              {/* Interactive Savepoint Simulation Demonstration */}
              <div className="p-4 rounded-xl bg-slate-950 border border-slate-800 space-y-3">
                <div className="flex items-center justify-between">
                  <h4 className="text-xs font-bold uppercase tracking-wider text-slate-300 flex items-center gap-2">
                    <Activity className="w-4 h-4 text-teal-400" />
                    Live Fault Injection: Savepoint &amp; Partial Rollback Simulator
                  </h4>
                  <button
                    onClick={runSavepointSimulation}
                    className="px-3 py-1.5 bg-gradient-to-r from-teal-700 to-emerald-700 hover:from-teal-600 hover:to-emerald-600 text-white rounded-lg text-xs font-bold transition flex items-center gap-1.5 cursor-pointer shadow-xs"
                  >
                    <Play className="w-3.5 h-3.5 fill-current" />
                    <span>Execute Savepoint Scenario</span>
                  </button>
                </div>

                <div className="p-3 bg-slate-900 rounded-lg border border-slate-800 font-mono text-xs space-y-1.5 max-h-48 overflow-y-auto">
                  {savepointLog.map((line, idx) => (
                    <div 
                      key={idx}
                      className={
                        line.includes('ROLLBACK') || line.includes('ANOMALY')
                          ? 'text-amber-400'
                          : line.includes('COMMIT')
                          ? 'text-emerald-400 font-bold'
                          : 'text-slate-300'
                      }
                    >
                      {line}
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* ============================================================== */}
          {/* TAB: MYSQL LIVE DATABASE CONNECTOR & CONSOLE */}
          {/* ============================================================== */}
          {activeTab === 'mysql' && (
            <div className="space-y-6">
              <div className="border-b border-slate-800 pb-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <div>
                  <span className="text-teal-400 text-xs font-bold uppercase tracking-wider">Local Storage &amp; Database Connection</span>
                  <h3 className="text-lg font-bold text-white mt-1">
                    Connect Existing Local MySQL Database
                  </h3>
                  <p className="text-xs text-slate-400 mt-0.5">
                    Connects directly to your local MySQL 8.x installation using the <code className="text-teal-300 font-mono">mysql2/promise</code> driver pool.
                  </p>
                </div>

                <button
                  onClick={checkDatabaseStatus}
                  disabled={isCheckingDb}
                  className="self-start sm:self-auto flex items-center gap-1.5 px-3 py-1.5 bg-slate-800 hover:bg-slate-700 text-slate-200 rounded-xl text-xs font-medium transition cursor-pointer border border-slate-700"
                >
                  <RefreshCw className={`w-3.5 h-3.5 ${isCheckingDb ? 'animate-spin text-teal-400' : ''}`} />
                  <span>Check Status</span>
                </button>
              </div>

              {/* Connection Status Banner */}
              <div className={`p-4 rounded-xl border flex items-start gap-3 ${
                dbStatus?.connected
                  ? 'bg-emerald-950/40 border-emerald-700/60 text-emerald-200'
                  : 'bg-amber-950/30 border-amber-800/60 text-amber-200'
              }`}>
                {dbStatus?.connected ? (
                  <CheckCircle2 className="w-5 h-5 text-emerald-400 shrink-0 mt-0.5" />
                ) : (
                  <AlertCircle className="w-5 h-5 text-amber-400 shrink-0 mt-0.5" />
                )}
                <div className="flex-1 text-xs space-y-1">
                  <div className="font-bold text-sm text-white flex items-center gap-2">
                    {dbStatus?.connected ? 'MySQL Database Connected' : 'MySQL Database Standby / Ready to Connect'}
                    <span className="font-mono text-xs px-2 py-0.5 rounded bg-slate-900 border border-slate-700 text-teal-300">
                      {dbConfigInput.host}:{dbConfigInput.port} / {dbConfigInput.database}
                    </span>
                  </div>
                  <p className="text-slate-300 leading-relaxed">
                    {dbStatus?.connected
                      ? `Successfully connected to MySQL engine (${dbStatus.version || '8.x'}). Ping latency: ${dbStatus.pingMs || 1}ms. Found ${dbStatus.tables?.length || 0} tables in \`${dbStatus.database}\`.`
                      : 'The project includes a full-stack connector. Enter your local MySQL credentials below and click "Connect Database" to link your existing database.'}
                  </p>
                  {dbStatus?.error && (
                    <div className="text-[11px] font-mono text-amber-400 bg-slate-950/80 p-2 rounded border border-amber-900/50 mt-1">
                      {dbStatus.error}
                    </div>
                  )}
                </div>
              </div>

              {/* Connect Form */}
              <form onSubmit={handleConnectDb} className="p-4 sm:p-5 bg-slate-950 rounded-xl border border-slate-800 space-y-4">
                <h4 className="text-xs font-bold uppercase tracking-wider text-slate-300 flex items-center gap-2">
                  <Server className="w-4 h-4 text-teal-400" />
                  MySQL Connection Parameters
                </h4>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
                  <div>
                    <label className="text-slate-400 block mb-1">Host:</label>
                    <input
                      type="text"
                      value={dbConfigInput.host}
                      onChange={e => setDbConfigInput(prev => ({ ...prev, host: e.target.value }))}
                      className="w-full bg-slate-900 border border-slate-700 rounded-lg px-3 py-2 text-white font-mono focus:border-teal-400 focus:outline-hidden"
                      placeholder="127.0.0.1 or localhost"
                      required
                    />
                  </div>

                  <div>
                    <label className="text-slate-400 block mb-1">Port:</label>
                    <input
                      type="number"
                      value={dbConfigInput.port}
                      onChange={e => setDbConfigInput(prev => ({ ...prev, port: parseInt(e.target.value, 10) || 3306 }))}
                      className="w-full bg-slate-900 border border-slate-700 rounded-lg px-3 py-2 text-white font-mono focus:border-teal-400 focus:outline-hidden"
                      placeholder="3306"
                      required
                    />
                  </div>

                  <div>
                    <label className="text-slate-400 block mb-1">Database Name:</label>
                    <input
                      type="text"
                      value={dbConfigInput.database}
                      onChange={e => setDbConfigInput(prev => ({ ...prev, database: e.target.value }))}
                      className="w-full bg-slate-900 border border-slate-700 rounded-lg px-3 py-2 text-white font-mono focus:border-teal-400 focus:outline-hidden"
                      placeholder="truemed_adbms"
                      required
                    />
                  </div>

                  <div>
                    <label className="text-slate-400 block mb-1">MySQL Username:</label>
                    <input
                      type="text"
                      value={dbConfigInput.user}
                      onChange={e => setDbConfigInput(prev => ({ ...prev, user: e.target.value }))}
                      className="w-full bg-slate-900 border border-slate-700 rounded-lg px-3 py-2 text-white font-mono focus:border-teal-400 focus:outline-hidden"
                      placeholder="root"
                      required
                    />
                  </div>

                  <div>
                    <label className="text-slate-400 block mb-1">MySQL Password:</label>
                    <input
                      type="password"
                      value={dbConfigInput.password}
                      onChange={e => setDbConfigInput(prev => ({ ...prev, password: e.target.value }))}
                      className="w-full bg-slate-900 border border-slate-700 rounded-lg px-3 py-2 text-white font-mono focus:border-teal-400 focus:outline-hidden"
                      placeholder="Leave empty if no password"
                    />
                  </div>

                  <div className="flex items-end">
                    <button
                      type="submit"
                      disabled={isCheckingDb}
                      className="w-full px-4 py-2 bg-teal-600 hover:bg-teal-500 disabled:opacity-50 text-white font-bold rounded-lg transition flex items-center justify-center gap-2 cursor-pointer shadow-xs"
                    >
                      <RefreshCw className={`w-3.5 h-3.5 ${isCheckingDb ? 'animate-spin' : ''}`} />
                      <span>{isCheckingDb ? 'Connecting...' : 'Test & Connect Database'}</span>
                    </button>
                  </div>
                </div>

                {connectMessage && (
                  <div className={`p-3 rounded-lg text-xs font-mono ${
                    connectMessage.type === 'success'
                      ? 'bg-emerald-950/80 border border-emerald-800 text-emerald-300'
                      : 'bg-rose-950/80 border border-rose-800 text-rose-300'
                  }`}>
                    {connectMessage.text}
                  </div>
                )}
              </form>

              {/* Detected Tables in Database */}
              {dbStatus?.tables && dbStatus.tables.length > 0 && (
                <div className="p-4 bg-slate-950 rounded-xl border border-slate-800 space-y-3">
                  <h4 className="text-xs font-bold uppercase tracking-wider text-slate-300 flex items-center justify-between">
                    <span className="flex items-center gap-2">
                      <Table className="w-4 h-4 text-teal-400" />
                      Detected Tables in Database ({dbStatus.tables.length})
                    </span>
                    <span className="text-[11px] text-teal-400 font-mono font-normal">Active Pool Ready</span>
                  </h4>

                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                    {dbStatus.tables.map(tbl => (
                      <div key={tbl} className="p-2.5 bg-slate-900 rounded-lg border border-slate-800 text-xs font-mono flex items-center justify-between">
                        <span className="text-slate-300">{tbl}</span>
                        <span className="text-[10px] text-teal-400 bg-slate-950 px-1.5 py-0.5 rounded border border-slate-800 font-bold">
                          {dbStatus.tableCounts?.[tbl] !== undefined ? `${dbStatus.tableCounts[tbl]} rows` : 'Active'}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Instructions for Running in VS Code Locally */}
              <div className="p-4 bg-slate-950 rounded-xl border border-slate-800 space-y-2 text-xs">
                <h4 className="font-bold text-white text-xs flex items-center gap-2">
                  <Terminal className="w-4 h-4 text-teal-400" />
                  How to run locally in VS Code with your MySQL Database:
                </h4>
                <ol className="list-decimal list-inside space-y-1 text-slate-300 text-[11px] leading-relaxed">
                  <li>Open project in VS Code terminal: <code className="text-teal-300 font-mono">npm install</code></li>
                  <li>Import database schema in MySQL CLI: <code className="text-teal-300 font-mono">mysql -u root -p &lt; truemed_adbms.sql</code></li>
                  <li>Configure <code className="text-teal-300 font-mono">.env</code> with your MySQL password: <code className="text-teal-300 font-mono">DB_PASSWORD=your_password</code></li>
                  <li>Start the full-stack server: <code className="text-teal-300 font-mono">npm run dev</code></li>
                  <li>Open <code className="text-teal-300 font-mono">http://localhost:3000</code> in your browser!</li>
                </ol>
              </div>
            </div>
          )}

        </div>

        {/* Modal Footer */}
        <div className="bg-slate-950 px-5 py-3 border-t border-slate-800 flex flex-wrap items-center justify-between gap-3 text-xs shrink-0">
          <div className="text-slate-400 flex items-center gap-2">
            <span className="text-slate-500 font-medium">TrueMed ADBMS v2.4</span>
            <span className="text-slate-700">&bull;</span>
            <span className="text-slate-400">Master of Computer Applications (MCA Sem-1)</span>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={onClose}
              className="px-4 py-1.5 bg-slate-800 hover:bg-slate-700 text-slate-200 rounded-xl text-xs font-semibold transition cursor-pointer"
            >
              Close
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
