import React from 'react';
import { Medicine } from '../types';
import { 
  FileText, 
  Snowflake, 
  Plus, 
  Minus, 
  ShoppingBag, 
  Sparkles, 
  Info, 
  Star, 
  ShieldCheck, 
  Layers 
} from 'lucide-react';

interface MedicineCardProps {
  medicine: Medicine;
  cartQuantity: number;
  onAddToCart: (medicine: Medicine) => void;
  onUpdateCartQuantity: (medicineId: string, delta: number) => void;
  onOpenDetails: (medicine: Medicine) => void;
  onOpenGenericCompare: (medicine: Medicine) => void;
}

export const MedicineCard: React.FC<MedicineCardProps> = ({
  medicine,
  cartQuantity,
  onAddToCart,
  onUpdateCartQuantity,
  onOpenDetails,
  onOpenGenericCompare,
}) => {
  const isColdChain = medicine.storage_condition.toLowerCase().includes('cold') || 
                      medicine.storage_condition.toLowerCase().includes('refrigerator');

  return (
    <div className="group bg-white rounded-[2rem] border border-slate-200 hover:border-teal-400/60 shadow-xs hover:shadow-lg transition-all duration-300 flex flex-col justify-between p-3">
      {/* Product Image Tile with mathematically nested radius */}
      <div className="relative h-44 w-full bg-slate-100 rounded-2xl overflow-hidden cursor-pointer" onClick={() => onOpenDetails(medicine)}>
        <img
          src={medicine.image_url}
          alt={medicine.name}
          className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
          loading="lazy"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-slate-950/60 via-transparent to-transparent opacity-60" />

        {/* Dosage Form & Rating Badge */}
        <div className="absolute top-2.5 left-2.5 flex flex-wrap gap-1.5 z-10">
          <span className="bg-slate-900/80 backdrop-blur-xs text-white text-[11px] font-semibold px-2.5 py-0.5 rounded-full shadow-xs">
            {medicine.dosage_form}
          </span>
          {medicine.requires_prescription && (
            <span className="bg-amber-500/90 backdrop-blur-xs text-slate-950 text-[11px] font-bold px-2 py-0.5 rounded-full shadow-xs flex items-center gap-1">
              <FileText className="w-3 h-3" />
              <span>Rx</span>
            </span>
          )}
        </div>

        {/* Cold Chain Badge */}
        {isColdChain && (
          <div className="absolute top-2.5 right-2.5 bg-cyan-500/90 backdrop-blur-xs text-slate-950 text-[10px] font-bold px-2 py-0.5 rounded-full shadow-xs flex items-center gap-1">
            <Snowflake className="w-3 h-3 text-slate-950" />
            <span>Cold-Chain</span>
          </div>
        )}

        {/* Bottom Overlay Info */}
        <div className="absolute bottom-2 left-2.5 right-2.5 flex items-center justify-between text-white text-[11px]">
          <span className="font-mono text-slate-300 text-[10px] bg-slate-900/70 px-2 py-0.5 rounded-full">
            Batch: {medicine.batch_no}
          </span>
          <span className="text-[10px] text-emerald-300 bg-slate-900/70 px-2 py-0.5 rounded-full">
            Exp: {medicine.exp_date}
          </span>
        </div>
      </div>

      {/* Card Content */}
      <div className="p-2 pt-3 flex-1 flex flex-col justify-between">
        <div>
          {/* Category & Rating */}
          <div className="flex items-center justify-between gap-2 text-xs text-slate-500 mb-1">
            <span className="font-semibold text-teal-700 bg-teal-50 border border-teal-100 px-2.5 py-0.5 rounded-full text-[10px] uppercase tracking-wider">
              {medicine.category}
            </span>
            <div className="flex items-center gap-1 text-slate-600 font-semibold text-xs">
              <Star className="w-3.5 h-3.5 text-amber-400 fill-amber-400" />
              <span>{medicine.rating}</span>
              <span className="text-slate-400 text-[10px]">({medicine.reviews_count})</span>
            </div>
          </div>

          {/* Medicine Title */}
          <h3 
            onClick={() => onOpenDetails(medicine)}
            className="text-base font-bold text-slate-900 hover:text-teal-600 transition cursor-pointer line-clamp-1 mt-1.5"
          >
            {medicine.name}
          </h3>

          {/* Strength & Manufacturer */}
          <div className="text-xs text-slate-500 mt-0.5 flex items-center gap-2">
            <span className="font-semibold text-slate-700">{medicine.strength}</span>
            <span>&bull;</span>
            <span className="truncate">{medicine.manufacturer}</span>
          </div>

          {/* Generic Salt / Active Composition (Key ADBMS entity) */}
          <div className="mt-2.5 p-2 bg-slate-50 rounded-xl border border-slate-100">
            <div className="text-[9px] uppercase font-bold tracking-widest text-slate-400">
              Active Salt / Composition:
            </div>
            <div className="text-xs font-semibold text-slate-800 line-clamp-1 mt-0.5">
              {medicine.generic_name}
            </div>
          </div>

          {/* Shard Location Node */}
          <div className="mt-2 flex items-center justify-between text-[10px] text-slate-500">
            <span className="flex items-center gap-1 font-mono text-slate-400">
              <Layers className="w-3 h-3 text-teal-500" />
              <span>Shard: {medicine.shard_region}</span>
            </span>
            <span className={`font-semibold ${medicine.stock_quantity > 100 ? 'text-emerald-600' : 'text-amber-600'}`}>
              Stock: {medicine.stock_quantity} units
            </span>
          </div>
        </div>

        {/* Pricing & Actions */}
        <div className="mt-3 pt-3 border-t border-slate-100">
          <div className="flex items-baseline justify-between mb-3">
            <div className="flex items-baseline gap-2">
              <span className="text-xl font-bold text-slate-900">
                ₹{medicine.price}
              </span>
              {medicine.mrp > medicine.price && (
                <span className="text-xs text-slate-400 line-through">
                  ₹{medicine.mrp}
                </span>
              )}
            </div>
            {medicine.discount_percent > 0 && (
              <span className="text-[11px] font-bold text-emerald-700 bg-emerald-50 border border-emerald-200/60 px-2 py-0.5 rounded-full">
                {medicine.discount_percent}% OFF
              </span>
            )}
          </div>

          {/* Action Row */}
          <div className="flex items-center gap-2">
            {/* Generic Alternative Option if available */}
            {medicine.generic_savings_available ? (
              <button
                id={`btn-compare-${medicine.id}`}
                onClick={() => onOpenGenericCompare(medicine)}
                className="flex-1 px-2.5 py-2 text-xs font-semibold text-emerald-700 bg-emerald-50 hover:bg-emerald-100/80 border border-emerald-200 rounded-xl transition cursor-pointer flex items-center justify-center gap-1"
                title="View bioequivalent generic alternative with huge savings"
              >
                <Sparkles className="w-3.5 h-3.5 text-emerald-600" />
                <span>Save 50%+</span>
              </button>
            ) : (
              <button
                id={`btn-info-${medicine.id}`}
                onClick={() => onOpenDetails(medicine)}
                className="px-3 py-2 text-xs font-medium text-slate-600 hover:text-slate-900 bg-slate-100 hover:bg-slate-200 rounded-xl transition cursor-pointer flex items-center justify-center gap-1"
                title="Clinical drug details & contraindications"
              >
                <Info className="w-3.5 h-3.5" />
                <span>Details</span>
              </button>
            )}

            {/* Add to Cart / Quantity Selector */}
            {cartQuantity === 0 ? (
              <button
                id={`btn-add-cart-${medicine.id}`}
                onClick={() => onAddToCart(medicine)}
                disabled={!medicine.in_stock}
                className={`flex-1 py-2 px-3 rounded-xl text-xs font-bold transition flex items-center justify-center gap-1.5 cursor-pointer shadow-xs ${
                  medicine.in_stock
                    ? 'bg-teal-600 hover:bg-teal-700 text-white shadow-teal-600/20'
                    : 'bg-slate-200 text-slate-400 cursor-not-allowed'
                }`}
              >
                <ShoppingBag className="w-3.5 h-3.5" />
                <span>{medicine.in_stock ? 'Add' : 'Out'}</span>
              </button>
            ) : (
              <div className="flex-1 flex items-center justify-between bg-teal-50 border border-teal-300 rounded-xl p-1">
                <button
                  id={`btn-cart-dec-${medicine.id}`}
                  onClick={() => onUpdateCartQuantity(medicine.id, -1)}
                  className="w-7 h-7 rounded-lg bg-white text-teal-700 hover:bg-teal-600 hover:text-white flex items-center justify-center font-bold text-xs shadow-xs transition cursor-pointer"
                >
                  <Minus className="w-3 h-3" />
                </button>
                <span className="text-xs font-bold text-teal-900 px-2">
                  {cartQuantity}
                </span>
                <button
                  id={`btn-cart-inc-${medicine.id}`}
                  onClick={() => onUpdateCartQuantity(medicine.id, 1)}
                  className="w-7 h-7 rounded-lg bg-white text-teal-700 hover:bg-teal-600 hover:text-white flex items-center justify-center font-bold text-xs shadow-xs transition cursor-pointer"
                >
                  <Plus className="w-3 h-3" />
                </button>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
