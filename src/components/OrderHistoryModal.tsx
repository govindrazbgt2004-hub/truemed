import React, { useState } from 'react';
import { Order, TwoPhaseCommitLog } from '../types';
import { 
  X, 
  Clock, 
  CheckCircle2, 
  Truck, 
  Package, 
  Database, 
  MapPin, 
  ChevronRight,
  ShieldCheck,
  FileText
} from 'lucide-react';

interface OrderHistoryModalProps {
  orders: Order[];
  onClose: () => void;
}

export const OrderHistoryModal: React.FC<OrderHistoryModalProps> = ({ orders, onClose }) => {
  const [selectedOrder, setSelectedOrder] = useState<Order | null>(orders[0] || null);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/70 backdrop-blur-xs overflow-y-auto">
      <div className="relative w-full max-w-4xl bg-white rounded-3xl shadow-2xl border border-slate-200 overflow-hidden my-8 max-h-[90vh] flex flex-col">
        {/* Header */}
        <div className="bg-gradient-to-r from-slate-900 to-teal-950 p-6 text-white flex items-center justify-between shrink-0">
          <div>
            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-teal-500/20 text-teal-300 text-xs font-semibold mb-1 border border-teal-500/30">
              <Clock className="w-3.5 h-3.5" />
              <span>Orders & Distributed 2PC Audit</span>
            </div>
            <h2 className="text-xl font-bold tracking-tight">Medicine Order Dispatch History</h2>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-full text-slate-400 hover:text-white bg-slate-800 hover:bg-slate-700 transition"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Body Content */}
        <div className="flex-1 overflow-hidden grid grid-cols-1 md:grid-cols-12">
          {/* Orders List Sidebar */}
          <div className="md:col-span-5 border-r border-slate-200 overflow-y-auto p-4 space-y-3 bg-slate-50">
            <span className="text-xs font-bold uppercase tracking-wider text-slate-400 block px-1">
              Active Orders ({orders.length})
            </span>

            {orders.length === 0 ? (
              <div className="text-center py-12 text-slate-400 text-xs">
                No orders placed yet. Place an order to see live distributed 2PC logs.
              </div>
            ) : (
              orders.map(order => (
                <div
                  key={order.id}
                  onClick={() => setSelectedOrder(order)}
                  className={`p-3.5 rounded-2xl border transition cursor-pointer ${
                    selectedOrder?.id === order.id
                      ? 'bg-white border-teal-500 shadow-sm ring-1 ring-teal-500'
                      : 'bg-white/80 border-slate-200 hover:border-slate-300'
                  }`}
                >
                  <div className="flex items-center justify-between text-xs mb-1">
                    <span className="font-mono font-bold text-slate-900">{order.id}</span>
                    <span className="text-[10px] font-bold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-full">
                      {order.order_status}
                    </span>
                  </div>
                  <div className="text-xs text-slate-600 font-medium">
                    {order.customer_name} &bull; ₹{order.total}
                  </div>
                  <div className="text-[11px] text-slate-400 mt-1 flex items-center justify-between">
                    <span>{order.assigned_shard}</span>
                    <span>{order.items.length} meds</span>
                  </div>
                </div>
              ))
            )}
          </div>

          {/* Order Detail & 2PC Log Visualizer */}
          <div className="md:col-span-7 overflow-y-auto p-6 space-y-6">
            {selectedOrder ? (
              <>
                {/* Order Summary */}
                <div className="p-4 rounded-2xl bg-teal-50/70 border border-teal-200 flex items-start justify-between">
                  <div>
                    <span className="text-[11px] font-mono font-bold text-teal-800 bg-teal-200/80 px-2 py-0.5 rounded">
                      {selectedOrder.id}
                    </span>
                    <h3 className="text-base font-bold text-teal-950 mt-1">
                      {selectedOrder.customer_name}
                    </h3>
                    <p className="text-xs text-teal-800 mt-0.5">
                      {selectedOrder.customer_address}, Pincode: {selectedOrder.pincode}
                    </p>
                    <div className="text-xs font-semibold text-slate-700 mt-2">
                      Fulfillment Shard: <span className="font-mono text-teal-700">{selectedOrder.assigned_shard}</span>
                    </div>
                  </div>

                  <div className="text-right">
                    <span className="text-xs text-slate-500 block">Total Paid</span>
                    <span className="text-xl font-black text-slate-900">₹{selectedOrder.total}</span>
                    <span className="text-[10px] text-slate-500 block mt-1">{selectedOrder.payment_method}</span>
                  </div>
                </div>

                {/* Delivery Progress Bar */}
                <div>
                  <h4 className="text-xs font-bold uppercase tracking-wider text-slate-400 mb-3">
                    Live Dispatch Timeline
                  </h4>
                  <div className="grid grid-cols-4 gap-2 text-center text-xs">
                    <div className="p-2 rounded-xl bg-emerald-100 text-emerald-800 font-bold border border-emerald-300">
                      <CheckCircle2 className="w-4 h-4 mx-auto mb-1 text-emerald-600" />
                      <span>2PC Committed</span>
                    </div>
                    <div className="p-2 rounded-xl bg-emerald-100 text-emerald-800 font-bold border border-emerald-300">
                      <Package className="w-4 h-4 mx-auto mb-1 text-emerald-600" />
                      <span>Pharmacy Packed</span>
                    </div>
                    <div className="p-2 rounded-xl bg-teal-100 text-teal-800 font-bold border border-teal-300">
                      <Truck className="w-4 h-4 mx-auto mb-1 text-teal-600 animate-pulse" />
                      <span>Out for Delivery</span>
                    </div>
                    <div className="p-2 rounded-xl bg-slate-100 text-slate-400">
                      <Clock className="w-4 h-4 mx-auto mb-1" />
                      <span>Delivered</span>
                    </div>
                  </div>
                </div>

                {/* Ordered Medicines Table */}
                <div>
                  <h4 className="text-xs font-bold uppercase tracking-wider text-slate-400 mb-2">
                    Medication Items Dispensed
                  </h4>
                  <div className="space-y-2">
                    {selectedOrder.items.map(item => (
                      <div
                        key={item.medicine.id}
                        className="p-3 bg-slate-50 rounded-xl border border-slate-200 flex items-center justify-between text-xs"
                      >
                        <div>
                          <div className="font-bold text-slate-900">{item.medicine.name} (x{item.quantity})</div>
                          <div className="text-[11px] text-slate-500">{item.medicine.generic_name}</div>
                        </div>
                        <div className="text-right">
                          <span className="font-mono font-semibold text-slate-800">
                            ₹{item.medicine.price * item.quantity}
                          </span>
                          <span className="text-[10px] text-slate-400 block">
                            Batch: {item.medicine.batch_no}
                          </span>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                {/* 2-Phase Commit Audit Log */}
                <div className="p-4 rounded-2xl bg-slate-950 text-white font-mono text-xs space-y-2">
                  <div className="flex items-center justify-between border-b border-slate-800 pb-2">
                    <span className="text-teal-400 font-bold flex items-center gap-1.5 text-xs">
                      <Database className="w-3.5 h-3.5" />
                      <span>2PC Distributed Audit Trail</span>
                    </span>
                    <span className="text-[10px] text-slate-400">ACID WAL Logs</span>
                  </div>

                  <div className="space-y-2 max-h-48 overflow-y-auto text-[11px] pr-1">
                    {selectedOrder.tpc_logs && selectedOrder.tpc_logs.length > 0 ? (
                      selectedOrder.tpc_logs.map((log, idx) => (
                        <div key={idx} className="p-2 bg-slate-900 rounded border border-slate-800">
                          <div className="flex items-center justify-between text-teal-300 font-semibold">
                            <span>[{log.phase}] {log.action}</span>
                            <span className="text-slate-500 text-[10px]">{log.timestamp}</span>
                          </div>
                          <div className="text-slate-400 text-[10px] mt-0.5">{log.details}</div>
                          <div className="text-slate-600 text-[9px] mt-0.5">Node: {log.node}</div>
                        </div>
                      ))
                    ) : (
                      <div className="text-slate-500 py-4 text-center text-xs">
                        Audit records synchronized into immutable block.
                      </div>
                    )}
                  </div>
                </div>
              </>
            ) : (
              <div className="text-center py-24 text-slate-400 text-xs">
                Select an order on the left to review items and distributed transaction logs.
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
