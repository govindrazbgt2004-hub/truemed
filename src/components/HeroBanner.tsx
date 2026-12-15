import React from 'react';
import {
  FileText,
  ArrowRight,
  Database,
  CheckCircle2,
  TrendingDown,
  Clock,
  MapPin,
  HeartPulse,
  Calendar,
  Sparkles,
  UploadCloud,
  ShieldCheck,
  BookOpen,
} from 'lucide-react';

interface HeroBannerProps {
  onOpenPrescription: () => void;
  onOpenGenericFinder: () => void;
  onOpenAdbms: () => void;
  onOpenSyllabusLab?: () => void;
  onQuickSearch: (query: string) => void;
  onOpenOrders?: () => void;
  ordersCount?: number;
  recentOrder?: {
    id: string;
    order_status: string;
    delivery_address: string;
    shard_id: string;
  } | null;
  activeShardName?: string;
}

export const HeroBanner: React.FC<HeroBannerProps> = ({
  onOpenPrescription,
  onOpenGenericFinder,
  onOpenAdbms,
  onOpenSyllabusLab,
  onQuickSearch,
  onOpenOrders,
  ordersCount = 0,
  recentOrder = null,
  activeShardName = 'Mumbai DC-01',
}) => {
  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-4 pb-6">
      {/* Quick Salt Search Pills Row */}
      <div className="flex flex-wrap items-center justify-between gap-2 mb-4 px-1 text-xs text-slate-500">
        <div className="flex flex-wrap items-center gap-2">
          <span className="font-semibold text-slate-700 uppercase tracking-wider text-[11px]">
            Popular Active Salts:
          </span>
          {['Paracetamol', 'Metformin', 'Amoxicillin', 'Telmisartan', 'Montelukast'].map(salt => (
            <button
              key={salt}
              onClick={() => onQuickSearch(salt)}
              className="px-3 py-1 rounded-full bg-white hover:bg-teal-50 hover:text-teal-700 border border-slate-200 text-slate-700 transition cursor-pointer font-medium text-xs shadow-2xs"
            >
              {salt}
            </button>
          ))}
        </div>
        <div className="hidden sm:flex items-center gap-1.5 text-xs text-teal-700 font-medium">
          <ShieldCheck className="w-4 h-4 text-teal-600" />
          <span>100% Genuine Pharmacy Certified Batches</span>
        </div>
      </div>

      {/* Bento Grid Container */}
      <div className="grid grid-cols-1 md:grid-cols-12 gap-4">
        {/* Bento Tile 1: Hero Prescription Upload (Span 8 on desktop) */}
        <div className="col-span-12 md:col-span-8 bg-teal-900 rounded-[2rem] p-6 sm:p-8 text-white relative overflow-hidden flex flex-col justify-between shadow-xs border border-teal-800 min-h-[300px]">
          <div className="relative z-10 max-w-lg">
            <span className="inline-block bg-teal-500/20 border border-teal-400/30 px-3 py-1 rounded-full text-xs font-medium uppercase tracking-widest text-teal-300">
              Fast Track Service
            </span>
            <h2 className="text-3xl sm:text-4xl lg:text-5xl font-bold mt-4 leading-tight">
              Upload your<br />
              Prescription.
            </h2>
            <p className="text-teal-100/70 mt-3 text-xs sm:text-sm max-w-sm leading-relaxed">
              Our AI-powered ADBMS engine analyzes your script and stocks it instantly across 500+ local pharmacies with distributed 2PC verification.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3 mt-6 relative z-10">
            <button
              onClick={onOpenPrescription}
              className="bg-white text-teal-900 px-6 sm:px-8 py-3 rounded-xl font-bold hover:bg-teal-50 transition cursor-pointer text-xs sm:text-sm shadow-xs flex items-center gap-2"
            >
              <UploadCloud className="w-4 h-4 text-teal-700" />
              <span>Get Started</span>
            </button>
            <button
              onClick={onOpenAdbms}
              className="bg-teal-800/80 text-teal-100 border border-teal-700 px-6 sm:px-8 py-3 rounded-xl font-semibold hover:bg-teal-700 transition cursor-pointer text-xs sm:text-sm flex items-center gap-2"
            >
              <Database className="w-4 h-4 text-teal-300" />
              <span>How it works</span>
            </button>
            {onOpenSyllabusLab && (
              <button
                onClick={onOpenSyllabusLab}
                className="bg-amber-400 text-slate-950 px-5 sm:px-6 py-3 rounded-xl font-bold hover:bg-amber-300 transition cursor-pointer text-xs sm:text-sm flex items-center gap-2 shadow-xs"
              >
                <BookOpen className="w-4 h-4 text-slate-950" />
                <span>Phase 1–4 Lab Hub</span>
              </button>
            )}
          </div>

          {/* Decorative Right-hand Script Drop Zone */}
          <div
            onClick={onOpenPrescription}
            className="absolute right-4 bottom-4 top-4 w-44 lg:w-52 border-4 border-dashed border-teal-500/30 rounded-2xl hidden lg:flex flex-col items-center justify-center text-teal-300/60 p-4 text-center cursor-pointer hover:border-teal-400/50 hover:bg-teal-800/30 transition group"
          >
            <div className="w-12 h-12 rounded-xl bg-teal-800/50 flex items-center justify-center text-teal-300 group-hover:scale-110 transition mb-2">
              <FileText className="w-6 h-6" />
            </div>
            <p className="text-xs font-semibold text-teal-200">Drop Rx Script</p>
            <p className="text-[10px] text-teal-300/60 mt-0.5">JPG, PNG or PDF format</p>
          </div>
        </div>

        {/* Bento Tile 2: Active Order / 2PC Dispatch Status (Span 4 on desktop) */}
        <div
          onClick={onOpenOrders}
          className="col-span-12 md:col-span-4 bg-white rounded-[2rem] border border-slate-200 p-6 flex flex-col justify-between shadow-xs hover:border-teal-300 hover:shadow-md transition cursor-pointer"
        >
          <div className="flex items-center justify-between">
            <h3 className="font-bold text-slate-800 uppercase text-xs tracking-widest">
              Active Order
            </h3>
            <span className="text-teal-600 font-mono text-xs font-bold bg-teal-50 px-2 py-0.5 rounded-md border border-teal-100">
              ID: #{recentOrder?.id || 'TM-9921'}
            </span>
          </div>

          <div className="mt-4">
            <p className="text-2xl font-bold text-slate-900">
              {recentOrder ? recentOrder.order_status : 'Out for Delivery'}
            </p>
            <p className="text-slate-500 text-xs mt-0.5">
              Arriving in <span className="text-teal-600 font-semibold">12 mins</span> &bull; 2PC Committed
            </p>
          </div>

          <div className="h-2 bg-slate-100 rounded-full mt-4 overflow-hidden">
            <div className="h-full bg-teal-500 w-3/4 rounded-full animate-pulse" />
          </div>

          <div className="mt-4 flex items-center gap-3 pt-2 border-t border-slate-100">
            <div className="w-8 h-8 rounded-full bg-slate-100 flex items-center justify-center text-slate-600 shrink-0">
              <MapPin className="w-4 h-4 text-teal-600" />
            </div>
            <div className="text-xs truncate">
              <p className="font-semibold text-slate-800 truncate">
                {recentOrder?.delivery_address || 'Sanctuary Hills Apt, Block C'}
              </p>
              <p className="text-slate-400 text-[11px] truncate">
                {recentOrder ? `Node: ${recentOrder.shard_id}` : 'Delivering by Rider Suresh K.'}
              </p>
            </div>
          </div>
        </div>

        {/* Bento Tile 3: Emergency Instant SOS Refill (Span 6 on mobile, Span 2 on desktop) */}
        <div
          onClick={() => onQuickSearch('Pain Relief')}
          className="col-span-6 sm:col-span-3 md:col-span-2 bg-rose-50 border border-rose-100 rounded-[2rem] p-5 sm:p-6 flex flex-col items-center justify-center text-center shadow-xs hover:border-rose-300 hover:shadow-md transition cursor-pointer group"
        >
          <div className="w-12 h-12 bg-rose-500 rounded-2xl mb-3 flex items-center justify-center text-white shadow-lg shadow-rose-200 group-hover:scale-105 transition">
            <HeartPulse className="w-6 h-6" />
          </div>
          <p className="font-bold text-rose-900 text-sm">Emergency</p>
          <p className="text-[11px] text-rose-600/80 mt-0.5">Instant SOS Refill</p>
        </div>

        {/* Bento Tile 4: Monthly Schedule Refills (Span 6 on mobile, Span 2 on desktop) */}
        <div
          onClick={onOpenPrescription}
          className="col-span-6 sm:col-span-3 md:col-span-2 bg-blue-50 border border-blue-100 rounded-[2rem] p-5 sm:p-6 flex flex-col items-center justify-center text-center shadow-xs hover:border-blue-300 hover:shadow-md transition cursor-pointer group"
        >
          <div className="w-12 h-12 bg-blue-500 rounded-2xl mb-3 flex items-center justify-center text-white shadow-lg shadow-blue-200 group-hover:scale-105 transition">
            <Calendar className="w-6 h-6" />
          </div>
          <p className="font-bold text-blue-900 text-sm">Schedule</p>
          <p className="text-[11px] text-blue-600/80 mt-0.5">Monthly Refills</p>
        </div>

        {/* Bento Tile 5: Generic Substitute Bioequivalence Finder (Span 12 on mobile, Span 4 on desktop) */}
        <div
          onClick={onOpenGenericFinder}
          className="col-span-12 sm:col-span-6 md:col-span-4 bg-emerald-50/70 border border-emerald-200/80 rounded-[2rem] p-5 sm:p-6 flex flex-col justify-between shadow-xs hover:border-emerald-300 hover:shadow-md transition cursor-pointer group"
        >
          <div className="flex items-center justify-between mb-2">
            <h3 className="font-bold text-emerald-950 uppercase text-xs tracking-widest">
              Generic Substitutes
            </h3>
            <span className="bg-emerald-600 text-white text-[10px] font-bold px-2 py-0.5 rounded-full shadow-2xs">
              Save Up To 70%
            </span>
          </div>

          <div className="my-1">
            <p className="text-sm font-bold text-emerald-900">
              Bioequivalent Chemical Salt Matcher
            </p>
            <p className="text-xs text-emerald-700/80 mt-0.5 leading-relaxed">
              Same active therapeutic compound at a fraction of brand costs.
            </p>
          </div>

          <div className="flex items-center justify-between text-xs font-bold text-emerald-700 group-hover:text-emerald-800 pt-2">
            <span className="flex items-center gap-1.5">
              <Sparkles className="w-4 h-4 text-emerald-600" />
              Compare Alternatives
            </span>
            <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition" />
          </div>
        </div>

        {/* Bento Tile 6: Database Sync & Consistency Protocol (Span 12 on mobile, Span 4 on desktop) */}
        <div
          onClick={onOpenAdbms}
          className="col-span-12 sm:col-span-6 md:col-span-4 bg-slate-900 rounded-[2rem] p-5 sm:p-6 flex items-center justify-between text-white border border-slate-800 shadow-xs hover:border-teal-500/50 hover:shadow-md transition cursor-pointer group"
        >
          <div>
            <p className="text-[10px] text-teal-400 font-mono uppercase tracking-widest font-semibold">
              Database Sync
            </p>
            <p className="text-sm font-semibold text-white mt-0.5">
              Strict 2PL &bull; 2PC Protocol Active
            </p>
            <p className="text-xs text-slate-400 mt-0.5">
              Active Cluster: {activeShardName}
            </p>
          </div>

          <div className="flex items-center gap-2">
            <div className="flex -space-x-2">
              <div className="w-6 h-6 rounded-full bg-teal-400 border-2 border-slate-900 shadow-2xs" />
              <div className="w-6 h-6 rounded-full bg-teal-500 border-2 border-slate-900 shadow-2xs" />
              <div className="w-6 h-6 rounded-full bg-teal-600 border-2 border-slate-900 shadow-2xs" />
            </div>
            <ArrowRight className="w-4 h-4 text-teal-400 group-hover:translate-x-1 transition" />
          </div>
        </div>
      </div>
    </div>
  );
};

