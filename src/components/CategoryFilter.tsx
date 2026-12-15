import React from 'react';
import { MedicineCategory } from '../types';
import { 
  Layers, 
  Flame, 
  ShieldAlert, 
  Activity, 
  Heart, 
  Sparkles, 
  Wind, 
  Apple, 
  HandMetal 
} from 'lucide-react';

interface CategoryFilterProps {
  selectedCategory: MedicineCategory;
  onSelectCategory: (category: MedicineCategory) => void;
  categoryCounts: Record<MedicineCategory, number>;
}

const CATEGORIES: Array<{ name: MedicineCategory; icon: React.ComponentType<{ className?: string }> }> = [
  { name: 'All', icon: Layers },
  { name: 'Pain Relief & Fever', icon: Flame },
  { name: 'Antibiotics', icon: ShieldAlert },
  { name: 'Diabetes', icon: Activity },
  { name: 'Cardiovascular', icon: Heart },
  { name: 'Gastrointestinal', icon: Sparkles },
  { name: 'Respiratory', icon: Wind },
  { name: 'Vitamins & Minerals', icon: Apple },
  { name: 'Dermatology', icon: HandMetal },
];

export const CategoryFilter: React.FC<CategoryFilterProps> = ({
  selectedCategory,
  onSelectCategory,
  categoryCounts,
}) => {
  return (
    <div className="py-2.5 sticky top-[69px] z-30 px-4 sm:px-6 lg:px-8">
      <div className="max-w-7xl mx-auto bg-white/95 backdrop-blur rounded-2xl sm:rounded-full border border-slate-200 shadow-xs px-3 py-2 flex items-center gap-2 overflow-x-auto no-scrollbar">
        <span className="hidden sm:inline-block text-[11px] font-bold text-slate-400 uppercase tracking-widest pl-2 pr-1 shrink-0">
          Categories:
        </span>
        {CATEGORIES.map(cat => {
          const Icon = cat.icon;
          const isSelected = selectedCategory === cat.name;
          const count = categoryCounts[cat.name] || 0;

          return (
            <button
              key={cat.name}
              id={`cat-btn-${cat.name.toLowerCase().replace(/[^a-z0-9]/g, '-')}`}
              onClick={() => onSelectCategory(cat.name)}
              className={`flex items-center gap-2 px-3.5 py-1.5 rounded-full text-xs font-semibold whitespace-nowrap transition cursor-pointer border ${
                isSelected
                  ? 'bg-teal-600 text-white border-teal-600 shadow-xs'
                  : 'bg-slate-50 hover:bg-slate-100 text-slate-700 border-slate-200 hover:border-slate-300'
              }`}
            >
              <Icon className={`w-3.5 h-3.5 ${isSelected ? 'text-white' : 'text-teal-600'}`} />
              <span>{cat.name}</span>
              <span
                className={`text-[10px] px-1.5 py-0.2 rounded-full font-mono font-medium ${
                  isSelected ? 'bg-teal-700 text-teal-100' : 'bg-slate-200/80 text-slate-600'
                }`}
              >
                {count}
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
};
