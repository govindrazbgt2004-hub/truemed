import React, { useState } from 'react';
import { ShardNode, LockEntry, SQLQueryResult } from '../types';
import { adbms } from '../services/adbmsEngine';
import { SAMPLE_SQL_QUERIES } from '../data/medicinesData';
import { 
  X, 
  Database, 
  Server, 
  Lock, 
  Activity, 
  Terminal, 
  Play, 
  RefreshCw, 
  ShieldCheck, 
  AlertTriangle, 
  Layers, 
  GitCommit, 
  Cpu, 
  FileCode,
  ArrowRight,
  Sparkles,
  BookOpen
} from 'lucide-react';

interface AdbmsInspectorModalProps {
  onClose: () => void;
  shards: ShardNode[];
  onOpenSyllabusLab?: () => void;
}

type InspectorTab = 'sharding' | '2pc' | 'concurrency' | 'sql' | 'schema';

export const AdbmsInspectorModal: React.FC<AdbmsInspectorModalProps> = ({ onClose, shards, onOpenSyllabusLab }) => {
  const [activeTab, setActiveTab] = useState<InspectorTab>('sharding');

  // SQL Studio State
  const [selectedQueryPreset, setSelectedQueryPreset] = useState(0);
  const [sqlInput, setSqlInput] = useState(SAMPLE_SQL_QUERIES[0].query);
  const [queryResult, setQueryResult] = useState<SQLQueryResult | null>(null);
  const [isExecutingSql, setIsExecutingSql] = useState(false);

  // Deadlock Simulation State
  const [deadlockState, setDeadlockState] = useState<{
    running: boolean;
    result: ReturnType<typeof adbms.simulateDeadlockScenario> | null;
  }>({ running: false, result: null });

  // Pincode Tester State
  const [testPincode, setTestPincode] = useState('110001');
  const [testedShard, setTestedShard] = useState(adbms.routePincodeToShard('110001'));

  const handleRunSql = () => {
    setIsExecutingSql(true);
    setTimeout(() => {
      const result = adbms.executeSqlQuery(sqlInput);
      setQueryResult(result);
      setIsExecutingSql(false);
    }, 250);
  };

  const handleSelectPreset = (index: number) => {
    setSelectedQueryPreset(index);
    setSqlInput(SAMPLE_SQL_QUERIES[index].query);
  };

  const handleSimulateDeadlock = () => {
    setDeadlockState({ running: true, result: null });
    setTimeout(() => {
      const res = adbms.simulateDeadlockScenario();
      setDeadlockState({ running: false, result: res });
    }, 600);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-slate-950/80 backdrop-blur-xs overflow-y-auto">
      <div className="relative w-full max-w-5xl bg-slate-900 text-slate-100 rounded-3xl shadow-2xl border border-slate-700 overflow-hidden my-6 max-h-[92vh] flex flex-col font-sans">
        {/* Modal Header */}
        <div className="bg-slate-950 p-4 sm:p-5 border-b border-slate-800 flex items-center justify-between shrink-0">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-teal-500/20 text-teal-400 flex items-center justify-center border border-teal-500/30">
              <Database className="w-6 h-6" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-lg font-bold text-white tracking-tight">
                  TrueMed ADBMS Architectural Console
                </h2>
                <span className="bg-teal-950 text-teal-300 border border-teal-700 text-[10px] font-mono px-2 py-0.5 rounded">
                  Distributed v2.4
                </span>
              </div>
              <p className="text-xs text-slate-400">
                Advanced Database Management System: Distributed Sharding, 2PC, Concurrency Locks & Query Optimizer
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {onOpenSyllabusLab && (
              <button
                onClick={() => {
                  onClose();
                  onOpenSyllabusLab();
                }}
                className="flex items-center gap-1.5 px-3 py-1.5 bg-gradient-to-r from-teal-800 to-emerald-800 hover:from-teal-700 hover:to-emerald-700 text-teal-100 border border-teal-600/50 rounded-xl text-xs font-bold transition cursor-pointer shadow-xs"
              >
                <BookOpen className="w-3.5 h-3.5 text-amber-300" />
                <span className="hidden sm:inline">Phases 1–4 Architecture</span>
                <span className="sm:hidden">Phases</span>
              </button>
            )}

            <button
              onClick={onClose}
              className="p-1.5 rounded-lg text-slate-400 hover:text-white bg-slate-800/80 hover:bg-slate-700 transition cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Tab Navigation Bar */}
        <div className="flex items-center gap-1 sm:gap-2 px-4 bg-slate-950/70 border-b border-slate-800 overflow-x-auto no-scrollbar shrink-0 text-xs">
          <button
            onClick={() => setActiveTab('sharding')}
            className={`py-3 px-3 sm:px-4 font-semibold border-b-2 transition flex items-center gap-1.5 whitespace-nowrap cursor-pointer ${
              activeTab === 'sharding'
                ? 'border-teal-400 text-teal-300 bg-teal-950/40'
                : 'border-transparent text-slate-400 hover:text-slate-200'
            }`}
          >
            <Server className="w-3.5 h-3.5" />
            <span>1. Distributed Sharding</span>
          </button>

          <button
            onClick={() => setActiveTab('2pc')}
            className={`py-3 px-3 sm:px-4 font-semibold border-b-2 transition flex items-center gap-1.5 whitespace-nowrap cursor-pointer ${
              activeTab === '2pc'
                ? 'border-teal-400 text-teal-300 bg-teal-950/40'
                : 'border-transparent text-slate-400 hover:text-slate-200'
            }`}
          >
            <GitCommit className="w-3.5 h-3.5" />
            <span>2. 2-Phase Commit (2PC)</span>
          </button>

          <button
            onClick={() => setActiveTab('concurrency')}
            className={`py-3 px-3 sm:px-4 font-semibold border-b-2 transition flex items-center gap-1.5 whitespace-nowrap cursor-pointer ${
              activeTab === 'concurrency'
                ? 'border-teal-400 text-teal-300 bg-teal-950/40'
                : 'border-transparent text-slate-400 hover:text-slate-200'
            }`}
          >
            <Lock className="w-3.5 h-3.5" />
            <span>3. Concurrency & Deadlocks (2PL)</span>
          </button>

          <button
            onClick={() => {
              setActiveTab('sql');
              if (!queryResult) handleRunSql();
            }}
            className={`py-3 px-3 sm:px-4 font-semibold border-b-2 transition flex items-center gap-1.5 whitespace-nowrap cursor-pointer ${
              activeTab === 'sql'
                ? 'border-teal-400 text-teal-300 bg-teal-950/40'
                : 'border-transparent text-slate-400 hover:text-slate-200'
            }`}
          >
            <Terminal className="w-3.5 h-3.5" />
            <span>4. SQL Studio & EXPLAIN Plan</span>
          </button>

          <button
            onClick={() => setActiveTab('schema')}
            className={`py-3 px-3 sm:px-4 font-semibold border-b-2 transition flex items-center gap-1.5 whitespace-nowrap cursor-pointer ${
              activeTab === 'schema'
                ? 'border-teal-400 text-teal-300 bg-teal-950/40'
                : 'border-transparent text-slate-400 hover:text-slate-200'
            }`}
          >
            <FileCode className="w-3.5 h-3.5" />
            <span>5. ER Schema & Constraints</span>
          </button>
        </div>

        {/* Tab 1: Distributed Shards & Partitioning */}
        {activeTab === 'sharding' && (
          <div className="flex-1 overflow-y-auto p-6 space-y-6">
            <div className="p-4 rounded-2xl bg-teal-950/40 border border-teal-800/60 text-xs text-teal-200 flex items-start gap-3">
              <Server className="w-5 h-5 text-teal-400 shrink-0 mt-0.5" />
              <div>
                <strong className="block font-bold text-sm text-teal-100">
                  Horizontal Fragmentation & Range-Based Sharding
                </strong>
                TrueMed partitions patient medicine orders and stock repositories horizontally across 3 regional 
                master clusters to minimize multi-region round-trip network latencies and isolate physical warehouse failures.
              </div>
            </div>

            {/* Shard Nodes Grid */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {shards.map(shard => (
                <div
                  key={shard.id}
                  className="p-5 rounded-2xl bg-slate-950 border border-slate-800 space-y-3 relative overflow-hidden"
                >
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-mono font-bold text-teal-400 bg-teal-950/80 px-2 py-0.5 rounded border border-teal-800">
                      {shard.id}
                    </span>
                    <span className="flex items-center gap-1.5 text-[11px] text-emerald-400 font-semibold">
                      <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
                      {shard.status}
                    </span>
                  </div>

                  <div>
                    <h3 className="text-sm font-bold text-white">{shard.name}</h3>
                    <p className="text-xs text-slate-400 mt-0.5">{shard.location}</p>
                  </div>

                  <div className="space-y-1.5 text-xs text-slate-300 pt-2 border-t border-slate-800/80 font-mono">
                    <div className="flex justify-between">
                      <span className="text-slate-500">Pincode Range:</span>
                      <span className="text-slate-200">{shard.covered_pincodes}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-slate-500">Query Latency:</span>
                      <span className="text-teal-300 font-bold">{shard.latency_ms} ms</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-slate-500">Partition Size:</span>
                      <span className="text-slate-200">{shard.total_inventory_items} SKUs</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-slate-500">Replication Node:</span>
                      <span className="text-cyan-400">{shard.replication_node}</span>
                    </div>
                  </div>
                </div>
              ))}
            </div>

            {/* Interactive Shard Router Tester */}
            <div className="p-5 rounded-2xl bg-slate-950 border border-slate-800 space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-white uppercase tracking-wider flex items-center gap-2">
                  <Cpu className="w-4 h-4 text-teal-400" />
                  <span>Interactive Shard Routing Simulator</span>
                </span>
                <span className="text-[11px] text-slate-400 font-mono">Function: HashPartition(Pincode)</span>
              </div>

              <div className="flex flex-col sm:flex-row gap-3 items-center">
                <div className="w-full sm:w-64">
                  <input
                    type="text"
                    value={testPincode}
                    onChange={e => {
                      setTestPincode(e.target.value);
                      setTestedShard(adbms.routePincodeToShard(e.target.value));
                    }}
                    placeholder="Enter 6-digit Pincode..."
                    className="w-full px-3.5 py-2 rounded-xl bg-slate-900 border border-slate-700 text-sm font-mono text-white focus:outline-hidden focus:ring-1 focus:ring-teal-400"
                  />
                </div>

                <div className="flex-1 w-full p-3 rounded-xl bg-slate-900 border border-teal-900/60 text-xs font-mono text-slate-300 flex items-center justify-between">
                  <div>
                    <span className="text-slate-500 block text-[10px]">Assigned Shard:</span>
                    <strong className="text-teal-300">{testedShard.shard.name} ({testedShard.shard.id})</strong>
                  </div>
                  <div className="text-right">
                    <span className="text-slate-500 block text-[10px]">Rule Trigger:</span>
                    <span className="text-emerald-400 text-[11px]">{testedShard.rule}</span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Tab 2: 2-Phase Commit (2PC) Visualizer */}
        {activeTab === '2pc' && (
          <div className="flex-1 overflow-y-auto p-6 space-y-6">
            <div className="p-4 rounded-2xl bg-teal-950/40 border border-teal-800/60 text-xs text-teal-200">
              <strong className="block font-bold text-sm text-teal-100 mb-1">
                Distributed 2-Phase Commit (2PC) Protocol & ACID Guarantees
              </strong>
              In an e-pharmacy ordering system, dispensing medicine requires simultaneous updates across the regional inventory 
              warehouse database and the financial ledger. 2PC prevents partial commits: either both commit, or both abort cleanly.
            </div>

            {/* 2PC Workflow Diagram */}
            <div className="p-6 rounded-2xl bg-slate-950 border border-slate-800 space-y-6">
              <div className="text-xs font-bold text-slate-300 uppercase tracking-wider">
                Two-Phase Commit Protocol Lifecycle
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                {/* Phase 1 */}
                <div className="p-4 rounded-xl bg-slate-900 border border-slate-800 space-y-3">
                  <div className="flex items-center gap-2 text-teal-400 font-bold text-sm">
                    <span className="w-6 h-6 rounded-full bg-teal-500/20 text-teal-300 flex items-center justify-center text-xs">
                      1
                    </span>
                    <span>Phase 1: Prepare Phase (Voting)</span>
                  </div>
                  <ul className="space-y-2 text-xs text-slate-400 font-mono">
                    <li className="flex items-start gap-2">
                      <span className="text-teal-400">•</span>
                      <span>Coordinator sends <code className="text-teal-300">PREPARE</code> request to Inventory Shard Node.</span>
                    </li>
                    <li className="flex items-start gap-2">
                      <span className="text-teal-400">•</span>
                      <span>Shard verifies stock availability and locks row with Strict 2PL X-Lock.</span>
                    </li>
                    <li className="flex items-start gap-2">
                      <span className="text-teal-400">•</span>
                      <span>Participant votes <code className="text-emerald-400">VOTE_COMMIT</code> or <code className="text-rose-400">VOTE_ABORT</code>.</span>
                    </li>
                  </ul>
                </div>

                {/* Phase 2 */}
                <div className="p-4 rounded-xl bg-slate-900 border border-slate-800 space-y-3">
                  <div className="flex items-center gap-2 text-emerald-400 font-bold text-sm">
                    <span className="w-6 h-6 rounded-full bg-emerald-500/20 text-emerald-300 flex items-center justify-center text-xs">
                      2
                    </span>
                    <span>Phase 2: Commit / Rollback Phase</span>
                  </div>
                  <ul className="space-y-2 text-xs text-slate-400 font-mono">
                    <li className="flex items-start gap-2">
                      <span className="text-emerald-400">•</span>
                      <span>If ALL participants voted YES: Coordinator broadcasts <code className="text-emerald-300">GLOBAL_COMMIT</code>.</span>
                    </li>
                    <li className="flex items-start gap-2">
                      <span className="text-emerald-400">•</span>
                      <span>Write-Ahead Log (WAL) records durable checkpoint on disk.</span>
                    </li>
                    <li className="flex items-start gap-2">
                      <span className="text-emerald-400">•</span>
                      <span>Shrinking Phase: All Strict 2PL Exclusive Locks released to maintain Serializability.</span>
                    </li>
                  </ul>
                </div>
              </div>

              {/* ACID Mapping in TrueMed */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-2 text-xs font-mono">
                <div className="p-3 rounded-xl bg-slate-900 border border-slate-800">
                  <span className="text-teal-400 font-bold block">A - Atomicity</span>
                  <span className="text-[11px] text-slate-400">All inventory & billing updates complete, or none do.</span>
                </div>
                <div className="p-3 rounded-xl bg-slate-900 border border-slate-800">
                  <span className="text-teal-400 font-bold block">C - Consistency</span>
                  <span className="text-[11px] text-slate-400">Stock never drops below zero (CHECK stock &gt;= 0).</span>
                </div>
                <div className="p-3 rounded-xl bg-slate-900 border border-slate-800">
                  <span className="text-teal-400 font-bold block">I - Isolation</span>
                  <span className="text-[11px] text-slate-400">Strict 2PL prevents Dirty Reads and Lost Updates.</span>
                </div>
                <div className="p-3 rounded-xl bg-slate-900 border border-slate-800">
                  <span className="text-teal-400 font-bold block">D - Durability</span>
                  <span className="text-[11px] text-slate-400">WAL logs survive power & network container crashes.</span>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Tab 3: Concurrency & Deadlocks */}
        {activeTab === 'concurrency' && (
          <div className="flex-1 overflow-y-auto p-6 space-y-6">
            <div className="p-4 rounded-2xl bg-teal-950/40 border border-teal-800/60 text-xs text-teal-200 flex items-start gap-3">
              <Lock className="w-5 h-5 text-teal-400 shrink-0 mt-0.5" />
              <div>
                <strong className="block font-bold text-sm text-teal-100">
                  Concurrency Control via Strict 2-Phase Locking (Rigorous 2PL)
                </strong>
                To guarantee serializable execution schedules without cascading aborts, transactions acquire Shared 
                (S) locks for reading customer profiles and Exclusive (X) locks for mutating inventory batch numbers.
              </div>
            </div>

            {/* Active Lock Table */}
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <h3 className="text-xs font-bold text-white uppercase tracking-wider">
                  Live In-Memory Lock Table (Lock Manager)
                </h3>
                <span className="text-[11px] text-slate-400 font-mono">
                  Active Locks: {adbms.getLockTable().length}
                </span>
              </div>

              <div className="overflow-x-auto rounded-xl border border-slate-800 bg-slate-950">
                <table className="w-full text-left text-xs font-mono">
                  <thead className="bg-slate-900 text-slate-400 border-b border-slate-800">
                    <tr>
                      <th className="p-3">Lock ID</th>
                      <th className="p-3">Resource</th>
                      <th className="p-3">Holding Txn</th>
                      <th className="p-3">Lock Type</th>
                      <th className="p-3">Status</th>
                      <th className="p-3">Acquired At</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-800/60 text-slate-300">
                    {adbms.getLockTable().map(lock => (
                      <tr key={lock.lock_id} className="hover:bg-slate-900/50">
                        <td className="p-3 text-teal-400 font-bold">{lock.lock_id}</td>
                        <td className="p-3 text-white font-medium">{lock.resource_name}</td>
                        <td className="p-3 text-slate-400">{lock.transaction_id}</td>
                        <td className="p-3">
                          <span
                            className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                              lock.lock_type.includes('EXCLUSIVE')
                                ? 'bg-amber-500/20 text-amber-300 border border-amber-500/30'
                                : 'bg-cyan-500/20 text-cyan-300 border border-cyan-500/30'
                            }`}
                          >
                            {lock.lock_type}
                          </span>
                        </td>
                        <td className="p-3 text-emerald-400">{lock.status}</td>
                        <td className="p-3 text-slate-500">{lock.acquired_at}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            {/* Deadlock Detection Simulator */}
            <div className="p-5 rounded-2xl bg-slate-950 border border-slate-800 space-y-4">
              <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
                <div>
                  <h3 className="text-sm font-bold text-white flex items-center gap-2">
                    <AlertTriangle className="w-4 h-4 text-amber-400" />
                    <span>Wait-For Graph (WFG) & Deadlock Cycle Resolution</span>
                  </h3>
                  <p className="text-xs text-slate-400 mt-0.5">
                    Simulate 2 concurrent transactions requesting opposite resources to test cycle detection.
                  </p>
                </div>

                <button
                  onClick={handleSimulateDeadlock}
                  disabled={deadlockState.running}
                  className="py-2 px-4 rounded-xl bg-amber-600 hover:bg-amber-700 text-slate-950 font-bold text-xs transition flex items-center gap-1.5 cursor-pointer shadow-xs disabled:opacity-50"
                >
                  <RefreshCw className={`w-3.5 h-3.5 ${deadlockState.running ? 'animate-spin' : ''}`} />
                  <span>Run Deadlock Simulator</span>
                </button>
              </div>

              {deadlockState.result && (
                <div className="p-4 rounded-xl bg-slate-900 border border-amber-500/40 space-y-3 font-mono text-xs">
                  <div className="flex items-center justify-between text-amber-300 font-bold">
                    <span>⚠️ Deadlock Cycle Detected in Wait-For Graph:</span>
                    <span className="text-rose-400 text-[11px]">Cycle: T1 ➔ T2 ➔ T1</span>
                  </div>

                  <div className="space-y-1 text-slate-300 text-[11px]">
                    {deadlockState.result.graph.map((edge, i) => (
                      <div key={i} className="flex items-center gap-2">
                        <span className="text-slate-400">{edge.from}</span>
                        <ArrowRight className="w-3 h-3 text-amber-400" />
                        <span className="text-slate-200">{edge.to}</span>
                        <span className="text-slate-500 text-[10px]">(Waiting for {edge.resource})</span>
                      </div>
                    ))}
                  </div>

                  <div className="p-3 rounded-lg bg-slate-950 border border-slate-800 text-[11px] text-emerald-400">
                    <strong>Resolution (Deadlock Preemption): </strong>
                    {deadlockState.result.resolution}
                  </div>
                </div>
              )}
            </div>
          </div>
        )}

        {/* Tab 4: SQL Query Studio & EXPLAIN Plan */}
        {activeTab === 'sql' && (
          <div className="flex-1 overflow-y-auto p-6 space-y-6">
            {/* Presets */}
            <div className="space-y-2">
              <span className="text-xs font-bold text-slate-400 uppercase tracking-wider block">
                Select Pre-Configured ADBMS Query:
              </span>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {SAMPLE_SQL_QUERIES.map((q, idx) => (
                  <button
                    key={idx}
                    onClick={() => handleSelectPreset(idx)}
                    className={`p-3 text-left rounded-xl border transition cursor-pointer text-xs ${
                      selectedQueryPreset === idx
                        ? 'bg-teal-950/60 border-teal-500 text-teal-200'
                        : 'bg-slate-950 border-slate-800 text-slate-400 hover:text-slate-200 hover:border-slate-700'
                    }`}
                  >
                    <div className="font-bold text-white flex items-center justify-between">
                      <span>{q.title}</span>
                      {selectedQueryPreset === idx && <Sparkles className="w-3 h-3 text-teal-400" />}
                    </div>
                    <div className="text-[11px] text-slate-400 mt-1 line-clamp-1">{q.description}</div>
                  </button>
                ))}
              </div>
            </div>

            {/* SQL Input Editor */}
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-xs font-mono text-slate-400">Query Console:</span>
                <button
                  onClick={handleRunSql}
                  disabled={isExecutingSql}
                  className="py-1.5 px-3.5 rounded-xl bg-teal-600 hover:bg-teal-700 text-white font-bold text-xs transition flex items-center gap-1.5 cursor-pointer shadow-xs disabled:opacity-50"
                >
                  <Play className="w-3 h-3" />
                  <span>{isExecutingSql ? 'Executing...' : 'Execute Query'}</span>
                </button>
              </div>

              <textarea
                value={sqlInput}
                onChange={e => setSqlInput(e.target.value)}
                rows={4}
                className="w-full p-3 rounded-xl bg-slate-950 border border-slate-800 text-teal-300 font-mono text-xs focus:ring-1 focus:ring-teal-400 focus:outline-hidden"
              />
            </div>

            {/* Query Results & Execution Plan */}
            {queryResult && (
              <div className="space-y-4">
                {/* Metrics header */}
                <div className="flex items-center justify-between text-xs font-mono text-slate-400 px-1">
                  <span>Execution Time: <strong className="text-emerald-400">{queryResult.execution_time_ms} ms</strong></span>
                  <span>Tuples Returned: <strong className="text-white">{queryResult.rows_affected}</strong></span>
                </div>

                {/* Table */}
                <div className="overflow-x-auto rounded-xl border border-slate-800 bg-slate-950 max-h-60">
                  <table className="w-full text-left text-xs font-mono">
                    <thead className="bg-slate-900 text-slate-400 border-b border-slate-800 sticky top-0">
                      <tr>
                        {queryResult.columns.map(col => (
                          <th key={col} className="p-2.5 capitalize">{col.replace(/_/g, ' ')}</th>
                        ))}
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-800/60 text-slate-300">
                      {queryResult.rows.map((row, i) => (
                        <tr key={i} className="hover:bg-slate-900/50">
                          {queryResult.columns.map(col => (
                            <td key={col} className="p-2.5 text-slate-200">
                              {String(row[col] ?? 'NULL')}
                            </td>
                          ))}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>

                {/* EXPLAIN Plan Tree */}
                {queryResult.query_plan && (
                  <div className="p-4 rounded-xl bg-slate-950 border border-teal-900/60 font-mono text-xs space-y-2">
                    <div className="flex items-center justify-between text-teal-400 font-bold border-b border-slate-800 pb-1.5">
                      <span>EXPLAIN ANALYZE Execution Plan Tree:</span>
                      <span className="text-[10px] text-slate-500">{queryResult.query_plan.cost}</span>
                    </div>
                    <div className="text-slate-300 text-[11px] space-y-1">
                      <div>↳ Node Type: <strong className="text-emerald-400">{queryResult.query_plan.node_type}</strong></div>
                      <div>↳ Pruned Partitions: <span className="text-teal-300">{queryResult.query_plan.partitions_scanned.join(', ')}</span></div>
                      <div>↳ Optimizer Index: <span className="text-cyan-400">{queryResult.query_plan.index_used}</span></div>
                      <div className="text-slate-500 text-[10px] pt-1">Optimizer Note: {queryResult.query_plan.description}</div>
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>
        )}

        {/* Tab 5: ER Diagram & Schema */}
        {activeTab === 'schema' && (
          <div className="flex-1 overflow-y-auto p-6 space-y-6">
            <div className="text-xs text-slate-400">
              Relational Database Entities, Primary Keys (PK), Foreign Keys (FK), and Integrity Constraints for TrueMed.
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 text-xs font-mono">
              {/* Table 1: medicines */}
              <div className="p-4 rounded-2xl bg-slate-950 border border-slate-800 space-y-2">
                <div className="font-bold text-teal-400 border-b border-slate-800 pb-1 flex items-center justify-between">
                  <span>medicines</span>
                  <span className="text-[10px] text-slate-500">Relational Table</span>
                </div>
                <div className="space-y-1 text-slate-300 text-[11px]">
                  <div><strong className="text-amber-400">id</strong> VARCHAR(32) [PK]</div>
                  <div>name VARCHAR(255)</div>
                  <div><span className="text-cyan-400">generic_name</span> VARCHAR(255) [IDX]</div>
                  <div>category VARCHAR(64)</div>
                  <div>price DECIMAL(10,2)</div>
                  <div>stock_quantity INT [CHECK &gt;= 0]</div>
                  <div>batch_no VARCHAR(64)</div>
                  <div>exp_date DATE</div>
                  <div>shard_region VARCHAR(32) [FK]</div>
                </div>
              </div>

              {/* Table 2: inventory_shards */}
              <div className="p-4 rounded-2xl bg-slate-950 border border-slate-800 space-y-2">
                <div className="font-bold text-teal-400 border-b border-slate-800 pb-1 flex items-center justify-between">
                  <span>inventory_shards</span>
                  <span className="text-[10px] text-slate-500">Partition Hub</span>
                </div>
                <div className="space-y-1 text-slate-300 text-[11px]">
                  <div><strong className="text-amber-400">id</strong> VARCHAR(32) [PK]</div>
                  <div>name VARCHAR(128)</div>
                  <div>datacenter_region VARCHAR(64)</div>
                  <div>pincode_start INT</div>
                  <div>pincode_end INT</div>
                  <div>replication_replica VARCHAR(64)</div>
                </div>
              </div>

              {/* Table 3: orders */}
              <div className="p-4 rounded-2xl bg-slate-950 border border-slate-800 space-y-2">
                <div className="font-bold text-teal-400 border-b border-slate-800 pb-1 flex items-center justify-between">
                  <span>orders</span>
                  <span className="text-[10px] text-slate-500">Transaction Table</span>
                </div>
                <div className="space-y-1 text-slate-300 text-[11px]">
                  <div><strong className="text-amber-400">id</strong> VARCHAR(32) [PK]</div>
                  <div>customer_name VARCHAR(128)</div>
                  <div>total_amount DECIMAL(10,2)</div>
                  <div>assigned_shard VARCHAR(32) [FK]</div>
                  <div>prescription_id VARCHAR(32) [FK, NULLABLE]</div>
                  <div>order_status VARCHAR(32)</div>
                  <div>created_at TIMESTAMP</div>
                </div>
              </div>

              {/* Table 4: order_items */}
              <div className="p-4 rounded-2xl bg-slate-950 border border-slate-800 space-y-2">
                <div className="font-bold text-teal-400 border-b border-slate-800 pb-1 flex items-center justify-between">
                  <span>order_items</span>
                  <span className="text-[10px] text-slate-500">Bridge Table</span>
                </div>
                <div className="space-y-1 text-slate-300 text-[11px]">
                  <div><strong className="text-amber-400">order_id</strong> VARCHAR(32) [PK, FK]</div>
                  <div><strong className="text-amber-400">medicine_id</strong> VARCHAR(32) [PK, FK]</div>
                  <div>quantity INT [CHECK &gt; 0]</div>
                  <div>unit_price DECIMAL(10,2)</div>
                  <div>batch_no VARCHAR(64)</div>
                </div>
              </div>

              {/* Table 5: prescriptions */}
              <div className="p-4 rounded-2xl bg-slate-950 border border-slate-800 space-y-2">
                <div className="font-bold text-teal-400 border-b border-slate-800 pb-1 flex items-center justify-between">
                  <span>prescriptions</span>
                  <span className="text-[10px] text-slate-500">Compliance</span>
                </div>
                <div className="space-y-1 text-slate-300 text-[11px]">
                  <div><strong className="text-amber-400">id</strong> VARCHAR(32) [PK]</div>
                  <div>patient_name VARCHAR(128)</div>
                  <div>doctor_reg_no VARCHAR(64)</div>
                  <div>verification_status VARCHAR(32)</div>
                  <div>verified_at TIMESTAMP</div>
                </div>
              </div>

              {/* Table 6: lock_manager */}
              <div className="p-4 rounded-2xl bg-slate-950 border border-slate-800 space-y-2">
                <div className="font-bold text-teal-400 border-b border-slate-800 pb-1 flex items-center justify-between">
                  <span>lock_manager</span>
                  <span className="text-[10px] text-slate-500">Concurrency Control</span>
                </div>
                <div className="space-y-1 text-slate-300 text-[11px]">
                  <div><strong className="text-amber-400">lock_id</strong> VARCHAR(32) [PK]</div>
                  <div>resource_id VARCHAR(32)</div>
                  <div>transaction_id VARCHAR(32)</div>
                  <div>lock_type VARCHAR(16) [S or X]</div>
                  <div>granted_at TIMESTAMP</div>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Modal Footer */}
        <div className="p-3 bg-slate-950 border-t border-slate-800 flex items-center justify-between text-xs text-slate-400 shrink-0">
          <div className="flex items-center gap-2">
            <span className="w-2 h-2 rounded-full bg-teal-400 animate-pulse" />
            <span className="text-[11px] sm:text-xs">
              &copy; 2026 <strong className="text-slate-200">Govind Kumar</strong> (<a href="mailto:govindrazbgt2004@gmail.com" className="text-teal-400 hover:underline">govindrazbgt2004@gmail.com</a>) &bull; Course: 26MCD1L211
            </span>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={onClose}
              className="px-4 py-1 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 transition cursor-pointer font-semibold text-xs"
            >
              Close
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
