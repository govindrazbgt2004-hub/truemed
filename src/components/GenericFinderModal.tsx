import React, { useState } from 'react';
import { Medicine } from '../types';
import { 
  X, 
  Sparkles, 
  Search, 
  ShieldCheck, 
  TrendingDown, 
  ShoppingBag, 
  ArrowRight,
  HelpCircle
} from 'lucide-react';

interface GenericFinderModalProps {
  onClose: () => void;
  medicines: Medicine[];
  onAddToCart: (medicine: Medicine) => void;
}

export const GenericFinderModal: React.FC<GenericFinderModalProps> = ({
  onClose,
  medicines,
  onAddToCart,
}) => {
  const [search, setSearch] = useState('');

  // Group medicines by generic_name
  const groupedGenerics = React.useMemo(() => {
    const map = new Map<string, Medicine[]>();
    medicines.forEach(m => {
      const existing = map.get(m.generic_name) || [];
      existing.push(m);
      map.set(m.generic_name, existing);
    });

    // Filter to those with multiple variants or matching search query
    const results: Array<{
      genericName: string;
      medicines: Medicine[];
      branded: Medicine;
      generic: Medicine | null;
      savingsPct: number;
      savingsAmount: number;
    }> = [];

    map.forEach((meds, saltName) => {
      if (search) {
        const matchesGeneric = saltName.toLowerCase().includes(search.toLowerCase());
        const matchesBrand = meds.some(m => m.name.toLowerCase().includes(search.toLowerCase()));
        if (!matchesGeneric && !matchesBrand) return;
      }

      // Sort by price descending (first is most expensive branded, last is cheapest generic)
      const sorted = [...meds].sort((a, b) => b.price - a.price);
      const branded = sorted[0];
      const genericMed = sorted.length > 1 ? sorted[sorted.length - 1] : null;

      const savingsAmount = genericMed ? Math.max(0, branded.price - genericMed.price) : 0;
      const savingsPct = genericMed && branded.price > 0 
        ? Math.round((savingsAmount / branded.price) * 100) 
        : 0;

      results.push({
        genericName: saltName,
        medicines: sorted,
        branded,
        generic: genericMed,
        savingsPct,
        savingsAmount,
      });
    });

    return results;
  }, [medicines, search]);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/75 backdrop-blur-xs overflow-y-auto">
      <div className="relative w-full max-w-3xl bg-white rounded-3xl shadow-2xl border border-slate-200 overflow-hidden my-8 max-h-[90vh] flex flex-col">
        {/* Header */}
        <div className="bg-gradient-to-r from-emerald-900 via-teal-900 to-slate-900 p-6 text-white shrink-0 relative">
          <button
            onClick={onClose}
            className="absolute top-4 right-4 text-slate-300 hover:text-white p-1 rounded-full bg-slate-800/80 hover:bg-slate-700 transition cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-500/20 text-emerald-300 text-xs font-semibold mb-2 border border-emerald-500/30">
            <Sparkles className="w-3.5 h-3.5" />
            <span>Smart Generic Drug Substitution Calculator</span>
          </div>
          <h2 className="text-2xl font-bold tracking-tight">
            Find Equivalent Generic Medicines & Cut Costs
          </h2>
          <p className="text-xs sm:text-sm text-emerald-100 mt-1 max-w-xl">
            Compare active pharmacological salts to replace high-cost branded patents with bioequivalent generics.
          </p>

          {/* Search Box */}
          <div className="mt-4 relative max-w-md">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={e => setSearch(e.target.value)}
              placeholder="Search by salt or brand (e.g. Paracetamol, Metformin, Augmentin)..."
              className="w-full pl-9 pr-4 py-2 bg-slate-800/90 border border-teal-700/60 rounded-xl text-xs sm:text-sm text-white placeholder-slate-400 focus:outline-hidden focus:ring-2 focus:ring-emerald-400"
            />
          </div>
        </div>

        {/* Comparison List */}
        <div className="p-6 overflow-y-auto space-y-4 flex-1">
          {groupedGenerics.length === 0 ? (
            <div className="text-center py-12 text-slate-400 text-sm">
              No matching medicine salts found. Try searching for "Paracetamol" or "Amoxicillin".
            </div>
          ) : (
            groupedGenerics.map(item => (
              <div
                key={item.genericName}
                className="p-4 rounded-2xl border border-slate-200 bg-slate-50/70 space-y-3"
              >
                <div className="flex items-center justify-between flex-wrap gap-2">
                  <div className="flex items-center gap-2">
                    <ShieldCheck className="w-4 h-4 text-emerald-600" />
                    <span className="text-xs font-extrabold text-slate-900">
                      {item.genericName}
                    </span>
                    <span className="text-[10px] bg-slate-200 text-slate-700 px-2 py-0.5 rounded font-mono">
                      {item.medicines.length} Options Available
                    </span>
                  </div>

                  {item.savingsPct > 0 && (
                    <span className="bg-emerald-600 text-white text-xs font-bold px-2.5 py-0.5 rounded-full flex items-center gap-1 shadow-xs">
                      <TrendingDown className="w-3.5 h-3.5" />
                      <span>Save up to {item.savingsPct}% (₹{item.savingsAmount}/pack)</span>
                    </span>
                  )}
                </div>

                {/* Grid Comparison */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
                  {/* Branded */}
                  <div className="p-3 bg-white rounded-xl border border-slate-200 flex items-center justify-between">
                    <div>
                      <span className="text-[9px] uppercase font-bold text-slate-400 block">Branded Patent</span>
                      <h4 className="text-xs font-bold text-slate-800">{item.branded.name}</h4>
                      <span className="text-[10px] text-slate-500">{item.branded.manufacturer}</span>
                    </div>
                    <div className="text-right">
                      <span className="text-sm font-extrabold text-slate-900 block">₹{item.branded.price}</span>
                      <button
                        onClick={() => onAddToCart(item.branded)}
                        className="text-[10px] font-bold text-slate-600 hover:text-teal-700 underline mt-0.5 cursor-pointer"
                      >
                        + Add to Cart
                      </button>
                    </div>
                  </div>

                  {/* Generic Alternative */}
                  {item.generic && item.generic.id !== item.branded.id ? (
                    <div className="p-3 bg-emerald-50 rounded-xl border border-emerald-300 flex items-center justify-between">
                      <div>
                        <span className="text-[9px] uppercase font-bold text-emerald-800 block">
                          Certified Generic Alternative
                        </span>
                        <h4 className="text-xs font-bold text-emerald-950">{item.generic.name}</h4>
                        <span className="text-[10px] text-emerald-800">{item.generic.manufacturer}</span>
                      </div>
                      <div className="text-right">
                        <span className="text-base font-black text-emerald-700 block">₹{item.generic.price}</span>
                        <button
                          onClick={() => onAddToCart(item.generic!)}
                          className="px-2.5 py-1 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg text-[10px] font-bold transition shadow-xs cursor-pointer flex items-center gap-1"
                        >
                          <ShoppingBag className="w-3 h-3" />
                          <span>Switch & Save</span>
                        </button>
                      </div>
                    </div>
                  ) : (
                    <div className="p-3 bg-slate-100 rounded-xl border border-slate-200 text-center flex items-center justify-center text-xs text-slate-400">
                      Standard pricing across generic suppliers
                    </div>
                  )}
                </div>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
};
