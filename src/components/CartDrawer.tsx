import React, { useState } from 'react';
import { CartItem, Prescription } from '../types';
import { 
  X, 
  Trash2, 
  Plus, 
  Minus, 
  ShoppingBag, 
  FileText, 
  ShieldAlert, 
  Tag, 
  ArrowRight, 
  Snowflake,
  CheckCircle2
} from 'lucide-react';

interface CartDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  items: CartItem[];
  onUpdateQuantity: (medicineId: string, delta: number) => void;
  onRemoveItem: (medicineId: string) => void;
  onClearCart: () => void;
  prescription: Prescription | null;
  onOpenPrescriptionModal: () => void;
  onProceedToCheckout: () => void;
}

export const CartDrawer: React.FC<CartDrawerProps> = ({
  isOpen,
  onClose,
  items,
  onUpdateQuantity,
  onRemoveItem,
  onClearCart,
  prescription,
  onOpenPrescriptionModal,
  onProceedToCheckout,
}) => {
  const [couponCode, setCouponCode] = useState('');
  const [appliedCoupon, setAppliedCoupon] = useState<{ code: string; discount: number } | null>(null);
  const [couponError, setCouponError] = useState('');

  if (!isOpen) return null;

  const subtotal = items.reduce((sum, item) => sum + item.medicine.price * item.quantity, 0);
  const mrpTotal = items.reduce((sum, item) => sum + item.medicine.mrp * item.quantity, 0);
  const catalogDiscount = Math.max(0, mrpTotal - subtotal);
  const couponDiscount = appliedCoupon ? appliedCoupon.discount : 0;
  const hasColdChain = items.some(i => i.medicine.storage_condition.toLowerCase().includes('cold') || i.medicine.storage_condition.toLowerCase().includes('refrigerator'));
  const deliveryFee = subtotal > 400 || subtotal === 0 ? 0 : 40;
  const total = Math.max(0, subtotal - couponDiscount + deliveryFee);

  // Check if any items require prescription
  const prescriptionNeededItems = items.filter(i => i.medicine.requires_prescription);
  const hasRxBlock = prescriptionNeededItems.length > 0 && !prescription;

  const handleApplyCoupon = (e: React.FormEvent) => {
    e.preventDefault();
    setCouponError('');
    const code = couponCode.trim().toUpperCase();
    if (code === 'TRUEMED50') {
      setAppliedCoupon({ code: 'TRUEMED50', discount: 50 });
      setCouponCode('');
    } else if (code === 'ADBMSFIRST') {
      setAppliedCoupon({ code: 'ADBMSFIRST', discount: 100 });
      setCouponCode('');
    } else {
      setCouponError('Invalid coupon code. Try TRUEMED50 or ADBMSFIRST');
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-slate-950/60 backdrop-blur-xs">
      <div className="w-full max-w-md bg-white h-full shadow-2xl flex flex-col justify-between overflow-hidden animate-in slide-in-from-right duration-200">
        {/* Drawer Header */}
        <div className="p-4 sm:p-5 border-b border-slate-200 flex items-center justify-between bg-slate-50">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-teal-100 text-teal-700 flex items-center justify-center">
              <ShoppingBag className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base font-bold text-slate-900">Your Medicine Cart</h2>
              <p className="text-xs text-slate-500">{items.length} unique medicines added</p>
            </div>
          </div>

          <button
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-200 transition cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Drawer Scrollable Content */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-5 space-y-4">
          {items.length === 0 ? (
            <div className="text-center py-16 space-y-3">
              <div className="w-16 h-16 rounded-full bg-slate-100 text-slate-400 flex items-center justify-center mx-auto">
                <ShoppingBag className="w-8 h-8" />
              </div>
              <h3 className="text-base font-bold text-slate-700">Your cart is empty</h3>
              <p className="text-xs text-slate-400 max-w-xs mx-auto">
                Browse our verified pharmacy catalog or search for medicine salts to add items.
              </p>
            </div>
          ) : (
            <>
              {/* Prescription Warning / Status Banner */}
              {prescriptionNeededItems.length > 0 && (
                <div
                  className={`p-3.5 rounded-2xl border text-xs ${
                    prescription
                      ? 'bg-emerald-50 border-emerald-300 text-emerald-900'
                      : 'bg-amber-50 border-amber-300 text-amber-900'
                  }`}
                >
                  <div className="flex items-start gap-2.5">
                    {prescription ? (
                      <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                    ) : (
                      <ShieldAlert className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
                    )}
                    <div className="flex-1">
                      <div className="font-bold flex items-center justify-between">
                        <span>
                          {prescription
                            ? `Rx Verified: ${prescription.id}`
                            : 'Prescription (Rx) Required'}
                        </span>
                        {!prescription && (
                          <button
                            onClick={onOpenPrescriptionModal}
                            className="text-teal-700 underline font-bold cursor-pointer hover:text-teal-900"
                          >
                            Attach Rx
                          </button>
                        )}
                      </div>
                      <p className="mt-0.5 text-[11px]">
                        {prescription
                          ? `Valid prescription attached by ${prescription.doctor_name}.`
                          : `${prescriptionNeededItems.length} item(s) in your cart require doctor verification.`}
                      </p>
                    </div>
                  </div>
                </div>
              )}

              {/* Cold Chain Notice */}
              {hasColdChain && (
                <div className="p-3 rounded-xl bg-cyan-50 border border-cyan-200 text-cyan-950 text-xs flex items-center gap-2">
                  <Snowflake className="w-4 h-4 text-cyan-600 shrink-0" />
                  <span>Insulated cold-chain container will be packed automatically.</span>
                </div>
              )}

              {/* Cart Items List */}
              <div className="space-y-3">
                {items.map(item => (
                  <div
                    key={item.medicine.id}
                    className="p-3 bg-slate-50/70 rounded-2xl border border-slate-200 flex items-center justify-between gap-3"
                  >
                    <img
                      src={item.medicine.image_url}
                      alt={item.medicine.name}
                      className="w-12 h-12 rounded-xl object-cover shrink-0 border border-slate-200"
                    />

                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-1.5">
                        <h4 className="text-xs font-bold text-slate-900 truncate">
                          {item.medicine.name}
                        </h4>
                        {item.medicine.requires_prescription && (
                          <span className="text-[9px] bg-amber-200 text-amber-900 px-1 py-0.2 rounded font-bold">
                            Rx
                          </span>
                        )}
                      </div>
                      <div className="text-[11px] text-slate-500 truncate">
                        {item.medicine.generic_name}
                      </div>
                      <div className="text-xs font-extrabold text-slate-900 mt-1">
                        ₹{item.medicine.price * item.quantity}
                        <span className="text-[10px] text-slate-400 font-normal ml-1">
                          (₹{item.medicine.price} / unit)
                        </span>
                      </div>
                    </div>

                    {/* Quantity controls */}
                    <div className="flex items-center gap-1.5">
                      <div className="flex items-center bg-white border border-slate-300 rounded-lg p-0.5">
                        <button
                          onClick={() => onUpdateQuantity(item.medicine.id, -1)}
                          className="w-6 h-6 flex items-center justify-center text-slate-600 hover:text-teal-600 hover:bg-slate-100 rounded"
                        >
                          <Minus className="w-3 h-3" />
                        </button>
                        <span className="text-xs font-bold px-2 text-slate-900">
                          {item.quantity}
                        </span>
                        <button
                          onClick={() => onUpdateQuantity(item.medicine.id, 1)}
                          className="w-6 h-6 flex items-center justify-center text-slate-600 hover:text-teal-600 hover:bg-slate-100 rounded"
                        >
                          <Plus className="w-3 h-3" />
                        </button>
                      </div>

                      <button
                        onClick={() => onRemoveItem(item.medicine.id)}
                        className="p-1.5 text-slate-400 hover:text-rose-600 rounded-lg hover:bg-rose-50 transition"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>

              {/* Coupon Form */}
              <div className="pt-2">
                <form onSubmit={handleApplyCoupon} className="flex gap-2">
                  <div className="relative flex-1">
                    <Tag className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                    <input
                      type="text"
                      value={couponCode}
                      onChange={e => setCouponCode(e.target.value)}
                      placeholder="Coupon (e.g. TRUEMED50)"
                      className="w-full pl-8 pr-3 py-2 text-xs uppercase rounded-xl border border-slate-300 focus:outline-hidden focus:ring-1 focus:ring-teal-500"
                    />
                  </div>
                  <button
                    type="submit"
                    className="px-3.5 py-2 bg-slate-800 hover:bg-slate-900 text-white rounded-xl text-xs font-bold transition cursor-pointer"
                  >
                    Apply
                  </button>
                </form>
                {couponError && <p className="text-[11px] text-rose-600 mt-1">{couponError}</p>}
                {appliedCoupon && (
                  <div className="mt-1.5 flex items-center justify-between text-xs text-emerald-700 bg-emerald-50 px-2.5 py-1 rounded-lg border border-emerald-200">
                    <span>Coupon <strong>{appliedCoupon.code}</strong> applied (-₹{appliedCoupon.discount})</span>
                    <button
                      onClick={() => setAppliedCoupon(null)}
                      className="text-slate-400 hover:text-rose-600 ml-2"
                    >
                      ✕
                    </button>
                  </div>
                )}
              </div>
            </>
          )}
        </div>

        {/* Drawer Footer / Price Breakdown */}
        {items.length > 0 && (
          <div className="p-4 sm:p-5 border-t border-slate-200 bg-slate-50 space-y-3 shrink-0">
            <div className="space-y-1.5 text-xs text-slate-600">
              <div className="flex justify-between">
                <span>Items Subtotal</span>
                <span className="font-semibold text-slate-900">₹{subtotal}</span>
              </div>
              {catalogDiscount > 0 && (
                <div className="flex justify-between text-emerald-700 font-medium">
                  <span>Catalog Savings</span>
                  <span>-₹{catalogDiscount}</span>
                </div>
              )}
              {appliedCoupon && (
                <div className="flex justify-between text-emerald-700 font-medium">
                  <span>Coupon Discount</span>
                  <span>-₹{appliedCoupon.discount}</span>
                </div>
              )}
              <div className="flex justify-between">
                <span>Shipping & Cold-Chain Logistics</span>
                <span className="font-semibold text-slate-900">
                  {deliveryFee === 0 ? <span className="text-emerald-600">FREE</span> : `₹${deliveryFee}`}
                </span>
              </div>
              <div className="border-t border-slate-200 pt-2 flex justify-between text-sm font-extrabold text-slate-900">
                <span>Total Amount</span>
                <span className="text-base text-teal-700">₹{total}</span>
              </div>
            </div>

            {/* Checkout Action */}
            <button
              id="cart-proceed-checkout-btn"
              onClick={onProceedToCheckout}
              disabled={hasRxBlock}
              className={`w-full py-3 px-4 rounded-xl font-bold text-sm shadow-md transition flex items-center justify-center gap-2 cursor-pointer ${
                hasRxBlock
                  ? 'bg-slate-300 text-slate-500 cursor-not-allowed shadow-none'
                  : 'bg-teal-600 hover:bg-teal-700 text-white shadow-teal-600/20'
              }`}
            >
              <span>{hasRxBlock ? 'Attach Prescription to Proceed' : 'Proceed to Checkout (2PC)'}</span>
              <ArrowRight className="w-4 h-4" />
            </button>
            {hasRxBlock && (
              <p className="text-[10px] text-amber-700 text-center">
                Prescription medications cannot be checked out without an uploaded doctor prescription.
              </p>
            )}
          </div>
        )}
      </div>
    </div>
  );
};
