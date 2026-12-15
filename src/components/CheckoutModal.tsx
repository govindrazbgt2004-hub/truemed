import React, { useState, useEffect } from 'react';
import { CartItem, Prescription, ShardRegion, Order, TwoPhaseCommitLog, User } from '../types';
import { adbms } from '../services/adbmsEngine';
import { mysqlService } from '../services/mysqlService';
import confetti from 'canvas-confetti';
import { 
  X, 
  MapPin, 
  CreditCard, 
  ShieldCheck, 
  Lock, 
  CheckCircle2, 
  Clock, 
  Database, 
  Zap,
  Server,
  Layers,
  ArrowRight,
  User as UserIcon,
  LogIn
} from 'lucide-react';

interface CheckoutModalProps {
  isOpen: boolean;
  onClose: () => void;
  items: CartItem[];
  total: number;
  prescription: Prescription | null;
  onOrderSuccess: (order: Order) => void;
  currentUser?: User | null;
  onOpenAuth?: (mode?: 'login' | 'signup') => void;
}

export const CheckoutModal: React.FC<CheckoutModalProps> = ({
  isOpen,
  onClose,
  items,
  total,
  prescription,
  onOrderSuccess,
  currentUser = null,
  onOpenAuth,
}) => {
  const [customerName, setCustomerName] = useState(currentUser?.name || 'Govind Kumar');
  const [customerEmail, setCustomerEmail] = useState(currentUser?.email || '');
  const [customerPhone, setCustomerPhone] = useState(currentUser?.phone || '+91 98765 43210');
  const [customerAddress, setCustomerAddress] = useState(currentUser?.address || 'Flat 402, Green Valley Apartments, Outer Ring Road');
  const [pincode, setPincode] = useState(currentUser?.pincode || '560001');
  const [paymentMethod, setPaymentMethod] = useState<'UPI' | 'Card' | 'Cash on Delivery' | 'NetBanking'>('UPI');
  
  // Real-time Shard Routing
  const [routingResult, setRoutingResult] = useState(adbms.routePincodeToShard(currentUser?.pincode || '560001'));

  // 2PC Execution States
  const [isCommitting, setIsCommitting] = useState(false);
  const [liveLogs, setLiveLogs] = useState<TwoPhaseCommitLog[]>([]);
  const [commitSuccess, setCommitSuccess] = useState(false);
  const [confirmedOrder, setConfirmedOrder] = useState<Order | null>(null);
  const [checkoutError, setCheckoutError] = useState<string | null>(null);

  useEffect(() => {
    if (isOpen) {
      setCommitSuccess(false);
      setConfirmedOrder(null);
      setLiveLogs([]);
      setCheckoutError(null);
      setIsCommitting(false);
    }
  }, [isOpen]);

  useEffect(() => {
    if (currentUser) {
      setCustomerName(currentUser.name);
      setCustomerEmail(currentUser.email);
      setCustomerPhone(currentUser.phone);
      setCustomerAddress(currentUser.address);
      setPincode(currentUser.pincode);
    }
  }, [currentUser]);

  useEffect(() => {
    setRoutingResult(adbms.routePincodeToShard(pincode));
  }, [pincode]);

  if (!isOpen) return null;

  const handleExecute2PC = async (e: React.FormEvent) => {
    e.preventDefault();
    setCheckoutError(null);
    setIsCommitting(true);
    setLiveLogs([]);

    try {
      const resolvedEmail = (customerEmail || currentUser?.email || '').trim();
      const orderPayload = {
        order_number: `TM-ORD-${Math.floor(10000 + Math.random() * 90000)}`,
        items: [...items],
        subtotal: items.reduce((s, i) => s + i.medicine.price * i.quantity, 0),
        discount: 50,
        delivery_fee: total > 400 ? 0 : 40,
        total,
        customer_name: customerName,
        customer_email: resolvedEmail,
        customer_phone: customerPhone,
        customer_address: customerAddress,
        pincode,
        assigned_shard: routingResult.shard.id,
        prescription_id: prescription?.id,
        payment_method: paymentMethod,
        payment_status: paymentMethod === 'Cash on Delivery' ? ('PENDING' as const) : ('PAID' as const),
        created_at: new Date().toLocaleTimeString() + ', ' + new Date().toLocaleDateString(),
        estimated_delivery: 'Tomorrow by 4:00 PM',
      };

      const dbStatus = await mysqlService.getStatus();
      let committedOrder: Order;
      if (dbStatus.connected) {
        const savedOrder = await mysqlService.placeOrder({
          ...orderPayload,
          items: items.map(item => ({
            medicine_id: item.medicine.id,
            name: item.medicine.name,
            quantity: item.quantity,
          })),
        });
        if (!savedOrder?.success) {
          throw new Error(savedOrder?.error || savedOrder?.message || 'Could not save this order to MySQL');
        }
        const timestamp = new Date().toLocaleTimeString();
        const dbLogs: TwoPhaseCommitLog[] = [
          {
            timestamp,
            phase: 'PREPARE',
            node: 'Coordinator-Master',
            action: 'MySQL transaction prepared',
            status: 'SUCCESS',
            details: 'Customer, order, and inventory rows locked for commit.',
          },
          {
            timestamp,
            phase: 'GLOBAL_COMMIT',
            node: routingResult.shard.id,
            action: 'MySQL transaction committed',
            status: 'SUCCESS',
            details: 'Order items and stock changes were committed atomically.',
          },
        ];
        setLiveLogs(dbLogs);
        committedOrder = {
          ...orderPayload,
          id: String(savedOrder.orderId),
          order_number: savedOrder.orderCode,
          order_status: 'CONFIRMED',
          tpc_logs: dbLogs,
        };
      } else {
        const result = await adbms.executeTwoPhaseCommit(orderPayload, stepLog => {
          setLiveLogs(prev => [...prev, stepLog]);
        });
        committedOrder = result.order;
      }

      setConfirmedOrder(committedOrder);
      setCommitSuccess(true);
      setIsCommitting(false);

      // Trigger Celebration Confetti
      try {
        confetti({
          particleCount: 80,
          spread: 70,
          origin: { y: 0.6 },
          colors: ['#0d9488', '#10b981', '#0284c7', '#f59e0b'],
        });
      } catch (err) {
        // Confetti fallback
      }

      onOrderSuccess(committedOrder);
    } catch (err: any) {
      setIsCommitting(false);
      setCheckoutError(err?.message || 'Transaction failed due to inventory or distributed network abort.');
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/75 backdrop-blur-xs overflow-y-auto">
      <div className="relative w-full max-w-2xl bg-white rounded-3xl shadow-2xl border border-slate-200 overflow-hidden my-8">
        {/* Modal Header */}
        <div className="bg-gradient-to-r from-slate-900 via-teal-950 to-slate-900 p-6 text-white relative">
          {!isCommitting && (
            <button
              onClick={onClose}
              className="absolute top-4 right-4 text-slate-400 hover:text-white p-1 rounded-full bg-slate-800/80 hover:bg-slate-700 transition cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          )}

          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-teal-500/20 text-teal-300 text-xs font-semibold mb-2 border border-teal-500/30 font-mono">
            <Zap className="w-3.5 h-3.5 text-teal-400" />
            <span>Distributed 2-Phase Commit (2PC) Checkout</span>
          </div>

          <h2 className="text-2xl font-bold tracking-tight">
            {commitSuccess ? 'Transaction Successfully Committed!' : 'Secure Medicine Dispatch & Order'}
          </h2>
          <p className="text-xs text-slate-300 mt-1">
            Order amount: <strong className="text-emerald-400">₹{total}</strong> &bull; {items.length} medicines
          </p>
        </div>

        {/* Live 2PC Committing Animation Screen */}
        {isCommitting ? (
          <div className="p-8 space-y-6 bg-slate-950 text-white min-h-[420px] flex flex-col justify-between font-mono">
            <div>
              <div className="flex items-center justify-between border-b border-slate-800 pb-4">
                <div className="flex items-center gap-2">
                  <span className="w-3 h-3 rounded-full bg-teal-400 animate-ping" />
                  <span className="text-sm font-bold text-teal-300">
                    Executing 2-Phase Commit Coordinator (2PC)...
                  </span>
                </div>
                <span className="text-xs text-slate-400">ACID Protocol Active</span>
              </div>

              {/* Real-time step log stream */}
              <div className="mt-4 space-y-2.5 max-h-64 overflow-y-auto text-xs pr-2">
                {liveLogs.map((log, i) => (
                  <div
                    key={i}
                    className="p-2.5 rounded-lg bg-slate-900 border border-slate-800 flex items-start gap-2.5 animate-in fade-in duration-200"
                  >
                    <span
                      className={`text-[10px] font-bold px-1.5 py-0.5 rounded shrink-0 ${
                        log.phase === 'GLOBAL_COMMIT'
                          ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/40'
                          : log.phase === 'LOCK_ACQUIRE' || log.phase === 'LOCK_RELEASE'
                          ? 'bg-amber-500/20 text-amber-300 border border-amber-500/40'
                          : 'bg-teal-500/20 text-teal-300 border border-teal-500/40'
                      }`}
                    >
                      {log.phase}
                    </span>
                    <div className="flex-1">
                      <div className="font-semibold text-slate-200">{log.action}</div>
                      <div className="text-[11px] text-slate-400 mt-0.5">{log.details}</div>
                      <div className="text-[10px] text-slate-500 mt-1 flex items-center gap-2">
                        <span>Node: {log.node}</span>
                        <span>•</span>
                        <span>{log.timestamp}</span>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div className="p-3 rounded-xl bg-slate-900/90 border border-teal-500/30 text-center text-xs text-teal-400 flex items-center justify-center gap-2">
              <Server className="w-4 h-4 animate-spin-slow" />
              <span>Coordinating with Shard Node [{routingResult.shard.id}] & Billing Engine...</span>
            </div>
          </div>
        ) : commitSuccess && confirmedOrder ? (
          /* Order Confirmed Screen */
          <div className="p-8 space-y-6 text-center">
            <div className="w-16 h-16 rounded-full bg-emerald-100 text-emerald-600 flex items-center justify-center mx-auto shadow-inner">
              <CheckCircle2 className="w-10 h-10" />
            </div>

            <div>
              <span className="text-xs font-mono font-bold text-emerald-800 bg-emerald-100 px-3 py-1 rounded-full">
                Order ID: {confirmedOrder.id}
              </span>
              <h3 className="text-xl font-bold text-slate-900 mt-3">
                Medicine Order Dispatched via {confirmedOrder.assigned_shard}
              </h3>
              <p className="text-xs text-slate-500 max-w-md mx-auto mt-1">
                Your order is confirmed with strict database integrity. Stock successfully deducted across distributed nodes.
              </p>
            </div>

            {/* Quick Summary Card */}
            <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 text-left text-xs space-y-2 max-w-md mx-auto">
              <div className="flex justify-between">
                <span className="text-slate-500">Delivery Address:</span>
                <span className="font-semibold text-slate-800 text-right">{confirmedOrder.customer_address}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Pincode Shard Partition:</span>
                <span className="font-mono font-bold text-teal-700">{confirmedOrder.assigned_shard}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Estimated Delivery:</span>
                <span className="font-bold text-slate-900">{confirmedOrder.estimated_delivery}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Payment Status:</span>
                <span className="font-bold text-emerald-700">{confirmedOrder.payment_status} ({confirmedOrder.payment_method})</span>
              </div>
            </div>

            <button
              onClick={onClose}
              className="py-3 px-8 rounded-xl bg-teal-600 hover:bg-teal-700 text-white font-bold text-sm shadow-md shadow-teal-600/20 transition cursor-pointer"
            >
              Continue Shopping & Audit DB
            </button>
          </div>
        ) : (
          /* Checkout Form */
          <form onSubmit={handleExecute2PC} className="p-6 space-y-6">
            {/* User Account / Auto-Fill Sync Banner */}
            {currentUser ? (
              <div className="p-3 bg-emerald-50 border border-emerald-200 rounded-2xl flex items-center justify-between text-xs text-emerald-950">
                <div className="flex items-center gap-2">
                  <div className="w-6 h-6 rounded-full bg-emerald-600 text-white font-bold text-xs flex items-center justify-center shrink-0">
                    {currentUser.name.charAt(0)}
                  </div>
                  <div>
                    <span className="font-bold text-emerald-900">Ordering as {currentUser.name}</span>
                    <span className="text-[11px] text-emerald-700 block">{currentUser.email} &bull; Verified Patient</span>
                  </div>
                </div>
                {onOpenAuth && (
                  <button
                    type="button"
                    onClick={() => onOpenAuth('profile')}
                    className="text-xs font-semibold text-emerald-800 hover:text-emerald-950 underline cursor-pointer"
                  >
                    Switch Profile
                  </button>
                )}
              </div>
            ) : (
              <div className="p-3 bg-slate-50 border border-slate-200 rounded-2xl flex items-center justify-between text-xs text-slate-700">
                <div className="flex items-center gap-2">
                  <UserIcon className="w-4 h-4 text-teal-600 shrink-0" />
                  <span>Have a TrueMed account?</span>
                </div>
                {onOpenAuth && (
                  <button
                    type="button"
                    onClick={() => onOpenAuth('login')}
                    className="text-xs font-bold text-teal-700 hover:underline flex items-center gap-1 cursor-pointer"
                  >
                    <LogIn className="w-3.5 h-3.5" />
                    <span>Sign In for 1-Click Fill</span>
                  </button>
                )}
              </div>
            )}

            {/* Dynamic Shard Partition Alert */}
            <div className="p-4 rounded-2xl bg-teal-50 border border-teal-200 flex items-start gap-3">
              <Server className="w-5 h-5 text-teal-600 shrink-0 mt-0.5" />
              <div className="flex-1 text-xs text-teal-950">
                <div className="font-bold text-teal-900 flex items-center justify-between">
                  <span>Target Distributed Shard: {routingResult.shard.name} ({routingResult.shard.id})</span>
                  <span className="bg-teal-200 text-teal-900 font-mono px-2 py-0.5 rounded text-[10px]">
                    {routingResult.shard.latency_ms}ms Latency
                  </span>
                </div>
                <div className="text-[11px] text-teal-800 mt-0.5">
                  Routing Rule: <span className="font-mono">{routingResult.rule}</span>
                </div>
              </div>
            </div>

            {checkoutError && (
              <div className="p-3.5 rounded-2xl bg-rose-50 border border-rose-200 text-xs text-rose-800 font-medium">
                <strong>2PC Transaction Aborted:</strong> {checkoutError}
              </div>
            )}

            {/* Customer Details Inputs */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="text-xs font-bold text-slate-700 uppercase tracking-wider block mb-1">
                  Recipient Full Name
                </label>
                <input
                  type="text"
                  required
                  value={customerName}
                  onChange={e => setCustomerName(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-xs focus:ring-2 focus:ring-teal-500"
                />
              </div>

              <div>
                <label className="text-xs font-bold text-slate-700 uppercase tracking-wider block mb-1">
                  Contact Phone
                </label>
                <input
                  type="text"
                  required
                  value={customerPhone}
                  onChange={e => setCustomerPhone(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-xs focus:ring-2 focus:ring-teal-500"
                />
              </div>

              <div className="sm:col-span-2">
                <label className="text-xs font-bold text-slate-700 uppercase tracking-wider block mb-1">
                  Contact Email
                </label>
                <input
                  type="email"
                  required
                  placeholder="patient@example.com"
                  value={customerEmail}
                  onChange={e => setCustomerEmail(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-xs focus:ring-2 focus:ring-teal-500"
                />
              </div>

              <div className="sm:col-span-2">
                <label className="text-xs font-bold text-slate-700 uppercase tracking-wider block mb-1">
                  Delivery Street Address
                </label>
                <input
                  type="text"
                  required
                  value={customerAddress}
                  onChange={e => setCustomerAddress(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-xs focus:ring-2 focus:ring-teal-500"
                />
              </div>

              <div>
                <label className="text-xs font-bold text-slate-700 uppercase tracking-wider block mb-1">
                  Delivery Pincode (Triggers Shard Routing)
                </label>
                <input
                  type="text"
                  required
                  maxLength={6}
                  value={pincode}
                  onChange={e => setPincode(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-xs font-mono font-bold text-slate-900 focus:ring-2 focus:ring-teal-500"
                />
                <span className="text-[10px] text-slate-400 mt-1 block">
                  Try '110001' (North), '560001' (South), or '400001' (West)
                </span>
              </div>

              <div>
                <label className="text-xs font-bold text-slate-700 uppercase tracking-wider block mb-1">
                  Payment Method
                </label>
                <select
                  value={paymentMethod}
                  onChange={e => setPaymentMethod(e.target.value as any)}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-xs focus:ring-2 focus:ring-teal-500 bg-white"
                >
                  <option value="UPI">UPI Instant (Google Pay, PhonePe, Paytm)</option>
                  <option value="Card">Credit / Debit Card</option>
                  <option value="NetBanking">Net Banking</option>
                  <option value="Cash on Delivery">Cash on Delivery (COD)</option>
                </select>
              </div>
            </div>

            {/* Submit Button */}
            <div className="pt-3 border-t border-slate-200">
              <button
                type="submit"
                className="w-full py-3.5 px-4 rounded-xl bg-teal-600 hover:bg-teal-700 text-white font-bold text-sm shadow-md shadow-teal-600/20 transition cursor-pointer flex items-center justify-center gap-2"
              >
                <Lock className="w-4 h-4" />
                <span>Place Order with 2-Phase Commit (₹{total})</span>
              </button>
              <p className="text-[11px] text-slate-400 text-center mt-2">
                Clicking executes live distributed transaction coordinator & Strict 2PL locks.
              </p>
            </div>
          </form>
        )}
      </div>
    </div>
  );
};
