import React from 'react';
import { Medicine } from '../types';
import { 
  X, 
  ShieldCheck, 
  AlertTriangle, 
  CheckCircle2, 
  FileText, 
  Snowflake, 
  Clock, 
  Database, 
  ShoppingBag,
  HelpCircle
} from 'lucide-react';

interface MedicineDetailModalProps {
  medicine: Medicine | null;
  onClose: () => void;
  onAddToCart: (medicine: Medicine) => void;
  cartQuantity: number;
}

export const MedicineDetailModal: React.FC<MedicineDetailModalProps> = ({
  medicine,
  onClose,
  onAddToCart,
  cartQuantity,
}) => {
  if (!medicine) return null;

  const isColdChain = medicine.storage_condition.toLowerCase().includes('cold') || 
                      medicine.storage_condition.toLowerCase().includes('refrigerator');

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/70 backdrop-blur-xs overflow-y-auto">
      <div className="relative w-full max-w-3xl bg-white rounded-3xl shadow-2xl border border-slate-200 overflow-hidden my-8 max-h-[90vh] flex flex-col">
        {/* Header with image preview */}
        <div className="relative bg-slate-900 text-white p-6 pb-8 shrink-0">
          <button
            onClick={onClose}
            className="absolute top-4 right-4 text-slate-300 hover:text-white p-1 rounded-full bg-slate-800/80 hover:bg-slate-700 transition cursor-pointer z-10"
          >
            <X className="w-5 h-5" />
          </button>

          <div className="flex flex-col sm:flex-row gap-5 items-start">
            <img
              src={medicine.image_url}
              alt={medicine.name}
              className="w-24 h-24 sm:w-28 sm:h-28 rounded-2xl object-cover border-2 border-slate-700 shadow-md shrink-0"
            />
            <div className="flex-1">
              <div className="flex flex-wrap gap-2 mb-2">
                <span className="bg-teal-500/20 text-teal-300 border border-teal-500/30 text-xs font-semibold px-2 py-0.5 rounded-md">
                  {medicine.category}
                </span>
                <span className="bg-slate-800 text-slate-300 text-xs font-semibold px-2 py-0.5 rounded-md">
                  {medicine.dosage_form} &bull; {medicine.strength}
                </span>
                {medicine.requires_prescription && (
                  <span className="bg-amber-500 text-slate-950 text-xs font-bold px-2 py-0.5 rounded-md flex items-center gap-1">
                    <FileText className="w-3 h-3" />
                    <span>Prescription Required</span>
                  </span>
                )}
              </div>

              <h2 className="text-2xl font-extrabold text-white">
                {medicine.name}
              </h2>
              <div className="text-sm text-slate-400 mt-0.5">
                Manufactured by <strong className="text-slate-200">{medicine.manufacturer}</strong>
              </div>

              {/* Salt Box */}
              <div className="mt-3 inline-flex items-center gap-2 px-3 py-1.5 rounded-xl bg-slate-800/90 border border-slate-700 text-xs">
                <ShieldCheck className="w-4 h-4 text-emerald-400 shrink-0" />
                <span>
                  <span className="text-slate-400 font-medium">Active Chemical: </span>
                  <span className="font-bold text-teal-300">{medicine.generic_name}</span>
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* Scrollable Clinical Sheet Body */}
        <div className="p-6 overflow-y-auto space-y-6 text-sm text-slate-700">
          {/* Storage Alert if Cold Chain */}
          {isColdChain && (
            <div className="p-3.5 rounded-2xl bg-cyan-50 border border-cyan-200 flex items-center gap-3 text-cyan-950">
              <Snowflake className="w-5 h-5 text-cyan-600 shrink-0" />
              <div>
                <strong className="text-xs font-bold uppercase tracking-wider block text-cyan-900">
                  Temperature-Sensitive Biologic / Insulin
                </strong>
                <span className="text-xs">
                  {medicine.storage_condition} — Dispatched in temperature-validated cold-chain insulated packaging.
                </span>
              </div>
            </div>
          )}

          {/* Description */}
          <div>
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-400 mb-1.5">
              Clinical Overview
            </h3>
            <p className="text-slate-800 leading-relaxed bg-slate-50 p-3.5 rounded-xl border border-slate-200/80">
              {medicine.description}
            </p>
          </div>

          {/* Uses & Side Effects Grid */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="p-4 rounded-2xl bg-emerald-50/60 border border-emerald-200/60">
              <h4 className="text-xs font-bold uppercase tracking-wider text-emerald-900 mb-2 flex items-center gap-1.5">
                <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                <span>Therapeutic Indications</span>
              </h4>
              <ul className="space-y-1.5 text-xs text-emerald-950">
                {medicine.uses.map((use, idx) => (
                  <li key={idx} className="flex items-start gap-2">
                    <span className="text-emerald-600 font-bold">•</span>
                    <span>{use}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div className="p-4 rounded-2xl bg-rose-50/60 border border-rose-200/60">
              <h4 className="text-xs font-bold uppercase tracking-wider text-rose-900 mb-2 flex items-center gap-1.5">
                <AlertTriangle className="w-4 h-4 text-rose-600" />
                <span>Reported Side Effects</span>
              </h4>
              <ul className="space-y-1.5 text-xs text-rose-950">
                {medicine.side_effects.map((effect, idx) => (
                  <li key={idx} className="flex items-start gap-2">
                    <span className="text-rose-600 font-bold">•</span>
                    <span>{effect}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>

          {/* Dosage & Contraindications */}
          <div className="space-y-3">
            <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200">
              <h4 className="text-xs font-bold uppercase tracking-wider text-slate-500 mb-1">
                Dosage & Administration
              </h4>
              <p className="text-xs text-slate-800">{medicine.dosage_instructions}</p>
            </div>

            <div className="p-3.5 rounded-xl bg-amber-50/70 border border-amber-200">
              <h4 className="text-xs font-bold uppercase tracking-wider text-amber-900 mb-1">
                Contraindications & Warnings
              </h4>
              <ul className="text-xs text-amber-950 list-disc list-inside space-y-1">
                {medicine.contraindications.map((c, i) => (
                  <li key={i}>{c}</li>
                ))}
              </ul>
            </div>
          </div>

          {/* ADBMS Batch & Shard Metadata */}
          <div className="p-4 rounded-2xl bg-slate-900 text-slate-300 text-xs font-mono">
            <div className="text-[11px] font-bold text-teal-400 uppercase tracking-wider mb-2 flex items-center gap-1.5">
              <Database className="w-3.5 h-3.5" />
              <span>ADBMS Relational Metadata & Shard Partition</span>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-[11px]">
              <div>
                <span className="text-slate-500 block">Batch Number:</span>
                <span className="text-white font-bold">{medicine.batch_no}</span>
              </div>
              <div>
                <span className="text-slate-500 block">Mfg Date:</span>
                <span className="text-slate-200">{medicine.mfg_date}</span>
              </div>
              <div>
                <span className="text-slate-500 block">Exp Date:</span>
                <span className="text-emerald-400 font-bold">{medicine.exp_date}</span>
              </div>
              <div>
                <span className="text-slate-500 block">Data Shard:</span>
                <span className="text-cyan-400">{medicine.shard_region}</span>
              </div>
            </div>
          </div>
        </div>

        {/* Footer with Price and Add to Cart */}
        <div className="p-4 sm:px-6 bg-slate-50 border-t border-slate-200 flex items-center justify-between shrink-0">
          <div>
            <span className="text-xs text-slate-500 block">Price per pack</span>
            <div className="flex items-baseline gap-2">
              <span className="text-2xl font-black text-slate-900">₹{medicine.price}</span>
              {medicine.mrp > medicine.price && (
                <span className="text-sm text-slate-400 line-through">₹{medicine.mrp}</span>
              )}
              {medicine.discount_percent > 0 && (
                <span className="text-xs font-bold text-emerald-700 bg-emerald-100 px-2 py-0.5 rounded">
                  {medicine.discount_percent}% OFF
                </span>
              )}
            </div>
          </div>

          <button
            onClick={() => onAddToCart(medicine)}
            disabled={!medicine.in_stock}
            className={`py-3 px-6 rounded-xl font-bold text-sm shadow-md transition flex items-center gap-2 cursor-pointer ${
              medicine.in_stock
                ? 'bg-teal-600 hover:bg-teal-700 text-white shadow-teal-600/20'
                : 'bg-slate-300 text-slate-500 cursor-not-allowed'
            }`}
          >
            <ShoppingBag className="w-4 h-4" />
            <span>{cartQuantity > 0 ? `In Cart (${cartQuantity}) - Add More` : 'Add to Cart'}</span>
          </button>
        </div>
      </div>
    </div>
  );
};
