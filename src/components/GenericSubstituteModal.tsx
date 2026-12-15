import React from 'react';
import { Medicine } from '../types';
import { 
  Sparkles, 
  CheckCircle2, 
  ArrowRight, 
  X, 
  ShieldCheck, 
  TrendingDown, 
  ShoppingBag,
  HelpCircle
} from 'lucide-react';

interface GenericSubstituteModalProps {
  brandedMedicine: Medicine | null;
  genericMedicine: Medicine | null;
  onClose: () => void;
  onSelectGeneric: (generic: Medicine) => void;
  onKeepBranded: (branded: Medicine) => void;
}

export const GenericSubstituteModal: React.FC<GenericSubstituteModalProps> = ({
  brandedMedicine,
  genericMedicine,
  onClose,
  onSelectGeneric,
  onKeepBranded,
}) => {
  if (!brandedMedicine) return null;

  const savingsAmount = genericMedicine ? Math.max(0, brandedMedicine.price - genericMedicine.price) : 0;
  const savingsPct = genericMedicine && brandedMedicine.price > 0 
    ? Math.round((savingsAmount / brandedMedicine.price) * 100) 
    : 0;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/70 backdrop-blur-xs overflow-y-auto">
      <div className="relative w-full max-w-2xl bg-white rounded-3xl shadow-2xl border border-slate-200 overflow-hidden my-8">
        {/* Modal Header */}
        <div className="bg-gradient-to-r from-emerald-800 via-teal-900 to-slate-900 p-6 text-white relative">
          <button
            onClick={onClose}
            className="absolute top-4 right-4 text-slate-300 hover:text-white p-1 rounded-full bg-slate-800/60 hover:bg-slate-700 transition"
          >
            <X className="w-5 h-5" />
          </button>
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-500/20 text-emerald-300 text-xs font-semibold mb-2 border border-emerald-500/30">
            <Sparkles className="w-3.5 h-3.5" />
            <span>ADBMS Active Salt Equivalence Engine</span>
          </div>
          <h2 className="text-xl sm:text-2xl font-bold tracking-tight">
            Bioequivalent Generic Alternative
          </h2>
          <p className="text-xs sm:text-sm text-emerald-100/80 mt-1 max-w-lg">
            Save money with chemically identical active salts approved by certified drug regulatory authorities.
          </p>
        </div>

        {/* Salt Identifier Box */}
        <div className="p-4 bg-teal-50 border-b border-teal-100 flex items-center justify-between gap-3 flex-wrap">
          <div>
            <span className="text-[11px] font-bold text-teal-800 uppercase tracking-wider">
              Identical Active Pharmaceutical Ingredient (API):
            </span>
            <div className="text-sm font-extrabold text-teal-950 flex items-center gap-1.5 mt-0.5">
              <ShieldCheck className="w-4 h-4 text-emerald-600" />
              <span>{brandedMedicine.generic_name}</span>
            </div>
          </div>
          {savingsPct > 0 && (
            <div className="bg-emerald-600 text-white font-extrabold text-xs px-3 py-1 rounded-full shadow-xs flex items-center gap-1">
              <TrendingDown className="w-3.5 h-3.5" />
              <span>Save {savingsPct}% per unit</span>
            </div>
          )}
        </div>

        {/* Comparison Grid */}
        <div className="p-6">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {/* Branded Drug Card */}
            <div className="p-4 rounded-2xl border border-slate-200 bg-slate-50 flex flex-col justify-between">
              <div>
                <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500 bg-slate-200 px-2 py-0.5 rounded">
                  Prescribed / Branded Patent
                </span>
                <h3 className="text-base font-bold text-slate-900 mt-2">
                  {brandedMedicine.name}
                </h3>
                <div className="text-xs text-slate-500 mt-0.5">
                  Mfr: {brandedMedicine.manufacturer}
                </div>
                <div className="text-xs text-slate-600 mt-2 font-medium">
                  Strength: {brandedMedicine.strength}
                </div>

                <div className="mt-4 pt-3 border-t border-slate-200">
                  <div className="text-xs text-slate-400">Price per unit</div>
                  <div className="text-xl font-extrabold text-slate-900">
                    ₹{brandedMedicine.price}
                  </div>
                </div>
              </div>

              <button
                onClick={() => onKeepBranded(brandedMedicine)}
                className="mt-5 w-full py-2.5 px-4 rounded-xl border border-slate-300 text-slate-700 hover:bg-slate-200/80 font-semibold text-xs transition cursor-pointer"
              >
                Keep Branded (₹{brandedMedicine.price})
              </button>
            </div>

            {/* Generic Alternative Card */}
            {genericMedicine ? (
              <div className="p-4 rounded-2xl border-2 border-emerald-500 bg-emerald-50/40 flex flex-col justify-between shadow-xs relative">
                <div className="absolute -top-3 right-4 bg-emerald-600 text-white text-[10px] font-extrabold px-2.5 py-0.5 rounded-full shadow-xs">
                  RECOMMENDED
                </div>

                <div>
                  <span className="text-[10px] font-bold uppercase tracking-wider text-emerald-800 bg-emerald-100 px-2 py-0.5 rounded">
                    Certified Generic Substitute
                  </span>
                  <h3 className="text-base font-bold text-emerald-950 mt-2">
                    {genericMedicine.name}
                  </h3>
                  <div className="text-xs text-slate-600 mt-0.5">
                    Mfr: {genericMedicine.manufacturer}
                  </div>
                  <div className="text-xs text-slate-700 mt-2 font-medium">
                    Strength: {genericMedicine.strength}
                  </div>

                  <div className="mt-4 pt-3 border-t border-emerald-200">
                    <div className="text-xs text-emerald-800">Generic Price per unit</div>
                    <div className="text-2xl font-black text-emerald-700 flex items-baseline gap-2">
                      ₹{genericMedicine.price}
                      <span className="text-xs font-semibold text-slate-400 line-through">
                        ₹{brandedMedicine.price}
                      </span>
                    </div>
                  </div>
                </div>

                <button
                  onClick={() => onSelectGeneric(genericMedicine)}
                  className="mt-5 w-full py-2.5 px-4 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs shadow-md shadow-emerald-600/20 transition cursor-pointer flex items-center justify-center gap-1.5"
                >
                  <ShoppingBag className="w-4 h-4" />
                  <span>Switch to Generic (Save ₹{savingsAmount})</span>
                </button>
              </div>
            ) : (
              <div className="p-6 rounded-2xl border border-slate-200 bg-slate-50 flex items-center justify-center text-center">
                <p className="text-xs text-slate-500">
                  No bioequivalent generic registered for this specific formulation yet.
                </p>
              </div>
            )}
          </div>

          {/* Pharmacological Equivalence Notice */}
          <div className="mt-5 p-3.5 rounded-xl bg-slate-100 border border-slate-200 text-xs text-slate-600 flex items-start gap-2.5">
            <HelpCircle className="w-4 h-4 text-teal-600 shrink-0 mt-0.5" />
            <p className="leading-relaxed">
              <strong>Medical Fact:</strong> Certified generic medicines have the identical active pharmaceutical ingredient (API), 
              dosage form, route of administration, and clinical bioequivalence as their branded counterparts, regulated strictly 
              under national pharmacopeia standards.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};
