import React from 'react';
import { Pill, Search, ShoppingBag, FileText, Database, MapPin, Clock, CheckCircle2, User as UserIcon, BookOpen, Server, Layers } from 'lucide-react';
import { ShardRegion, ShardNode, User } from '../types';

interface HeaderProps {
  searchQuery: string;
  onSearchChange: (query: string) => void;
  cartCount: number;
  onOpenCart: () => void;
  onOpenPrescription: () => void;
  onOpenAdbms: () => void;
  onOpenOrders: () => void;
  onOpenSyllabusLab?: () => void;
  shards: ShardNode[];
  selectedShard: ShardRegion;
  onSelectShard: (shardId: ShardRegion) => void;
  ordersCount: number;
  currentUser: User | null;
  onOpenAuth: (mode?: 'login' | 'signup' | 'profile') => void;
  isMySqlConnected?: boolean;
}

export const Header: React.FC<HeaderProps> = ({
  searchQuery,
  onSearchChange,
  cartCount,
  onOpenCart,
  onOpenPrescription,
  onOpenAdbms,
  onOpenOrders,
  onOpenSyllabusLab,
  shards,
  selectedShard,
  onSelectShard,
  ordersCount,
  currentUser,
  onOpenAuth,
  isMySqlConnected = false,
}) => {
  const currentShard = shards.find(s => s.id === selectedShard) || shards[0];

  return (
    <header className="sticky top-0 z-40 bg-white/95 backdrop-blur border-b border-slate-200 shadow-xs">
      {/* Top Banner: ADBMS Status & Node Health */}
      <div className="bg-slate-900 text-slate-300 text-xs py-1.5 px-4">
        <div className="max-w-7xl mx-auto flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-3">
            <span className="inline-flex items-center gap-1.5 text-emerald-400 font-medium">
              <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
              ADBMS Distributed Architecture Active
            </span>
            <span className="hidden sm:inline text-slate-500">|</span>
            <span className="hidden md:inline text-slate-400">
              Strict 2PL Concurrency Control • 2-Phase Commit (2PC) • Multi-Master Sharding
            </span>
          </div>

          <div className="flex items-center gap-3">
            {/* MySQL Connection Indicator */}
            <button
              onClick={onOpenSyllabusLab}
              className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded text-xs transition cursor-pointer border ${
                isMySqlConnected
                  ? 'bg-emerald-950 text-emerald-300 border-emerald-700 hover:bg-emerald-900'
                  : 'bg-slate-800 text-amber-300 border-slate-700 hover:bg-slate-700'
              }`}
              title="Click to manage local MySQL database connection and credentials"
            >
              <Server className="w-3 h-3 text-teal-400" />
              <span>{isMySqlConnected ? 'MySQL: Live' : 'MySQL: Standby / Connect'}</span>
            </button>

            {/* Shard Node Switcher */}
            <div className="flex items-center gap-1.5">
              <MapPin className="w-3.5 h-3.5 text-teal-400" />
              <span className="text-slate-400 text-xs hidden sm:inline">Active Shard:</span>
              <select
                id="header-shard-selector"
                value={selectedShard}
                onChange={e => onSelectShard(e.target.value as ShardRegion)}
                className="bg-slate-800 text-teal-300 border border-slate-700 rounded-md px-2 py-0.5 text-xs font-mono focus:outline-hidden focus:ring-1 focus:ring-teal-400 cursor-pointer"
              >
                {shards.map(s => (
                  <option key={s.id} value={s.id}>
                    {s.name} ({s.latency_ms}ms)
                  </option>
                ))}
              </select>
            </div>

            <button
              id="header-adbms-btn-top"
              onClick={onOpenAdbms}
              className="inline-flex items-center gap-1 text-teal-300 hover:text-teal-200 bg-teal-950/80 border border-teal-800/80 px-2 py-0.5 rounded text-xs transition cursor-pointer"
            >
              <Database className="w-3 h-3 text-teal-400" />
              <span>DB Inspector</span>
            </button>
          </div>
        </div>
      </div>

      {/* Main Navigation Bar */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-3.5 flex items-center justify-between gap-4">
        {/* Brand Logo matching Bento Theme */}
        <div className="flex items-center gap-3 shrink-0">
          <div className="w-10 h-10 bg-teal-600 rounded-xl flex items-center justify-center text-white font-bold text-xl shadow-sm shadow-teal-700/20">
            T
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-2xl font-bold tracking-tight text-teal-900">
                True<span className="text-teal-600">Med</span>
              </h1>
              <span className="bg-teal-50 text-teal-700 border border-teal-100 text-[10px] font-semibold uppercase tracking-wider px-2 py-0.5 rounded-full">
                ADBMS v2.4
              </span>
            </div>
            <p className="text-[11px] text-slate-500 font-medium tracking-tight">
              Verified Medicine Ordering &amp; Distributed Engine
            </p>
          </div>
        </div>

        {/* Global Search Bar with Bento pill container */}
        <div className="flex-1 max-w-lg mx-2 relative hidden md:block">
          <div className="relative">
            <input
              id="main-medicine-search"
              type="text"
              value={searchQuery}
              onChange={e => onSearchChange(e.target.value)}
              placeholder="Search medicines, prescriptions, or generic salts..."
              className="w-full bg-white border border-slate-200 rounded-full pl-5 pr-10 py-2.5 text-sm text-slate-900 placeholder-slate-400 focus:outline-hidden focus:ring-2 focus:ring-teal-500/20 focus:border-teal-400 shadow-xs transition"
            />
            <div className="absolute right-3.5 top-1/2 -translate-y-1/2 flex items-center gap-1.5 text-slate-400">
              {searchQuery ? (
                <button
                  onClick={() => onSearchChange('')}
                  className="w-5 h-5 rounded-full bg-slate-100 hover:bg-slate-200 text-slate-500 flex items-center justify-center text-xs"
                >
                  ✕
                </button>
              ) : (
                <Search className="w-4 h-4" />
              )}
            </div>
          </div>
        </div>

        {/* Action Buttons & Shard Status Pill */}
        <div className="flex items-center gap-2.5 sm:gap-3">
          {/* Bento Shard Status Pill */}
          <div className="hidden lg:flex items-center gap-1.5 bg-teal-50 text-teal-700 px-3.5 py-1.5 rounded-full text-xs font-semibold border border-teal-100 uppercase tracking-wider">
            <span className="w-2 h-2 rounded-full bg-teal-500 animate-pulse" />
            <span>Node: {currentShard.id.replace('-Shard', '')}</span>
          </div>

          {/* Prescription Upload Button */}
          <button
            id="nav-prescription-btn"
            onClick={onOpenPrescription}
            className="flex items-center gap-1.5 px-3.5 py-2 text-slate-700 hover:text-teal-700 hover:bg-teal-50/80 rounded-xl text-xs sm:text-sm font-medium border border-slate-200 hover:border-teal-200 transition cursor-pointer"
          >
            <FileText className="w-4 h-4 text-teal-600" />
            <span className="hidden sm:inline">Rx Script</span>
            <span className="sm:hidden">Rx</span>
          </button>

          {/* User Profile or Login/Sign Up Button */}
          {currentUser ? (
            <button
              id="nav-user-account-btn"
              onClick={() => onOpenAuth('profile')}
              className="flex items-center gap-2 px-2.5 sm:px-3 py-1.5 text-slate-700 hover:text-teal-700 hover:bg-teal-50/80 rounded-xl text-xs sm:text-sm font-semibold border border-slate-200 hover:border-teal-300 transition cursor-pointer"
              title={`Logged in as ${currentUser.name}`}
            >
              <div className="w-6 h-6 rounded-full bg-teal-600 text-white font-bold text-xs flex items-center justify-center shrink-0 shadow-2xs">
                {currentUser.name.charAt(0)}
              </div>
              <div className="hidden sm:block text-left">
                <span className="block text-xs font-bold text-slate-800 truncate max-w-[85px]">
                  {currentUser.name.split(' ')[0]}
                </span>
              </div>
            </button>
          ) : (
            <button
              id="nav-login-btn"
              onClick={() => onOpenAuth('login')}
              className="flex items-center gap-1.5 px-3 py-2 text-teal-700 bg-teal-50 hover:bg-teal-100/80 rounded-xl text-xs sm:text-sm font-semibold border border-teal-200 transition cursor-pointer"
            >
              <UserIcon className="w-4 h-4 text-teal-600" />
              <span className="hidden sm:inline">Sign In</span>
              <span className="sm:hidden">Login</span>
            </button>
          )}

          {/* Orders Tracking */}
          <button
            id="nav-orders-btn"
            onClick={onOpenOrders}
            className="relative flex items-center gap-1.5 px-3.5 py-2 text-slate-700 hover:text-teal-700 hover:bg-teal-50/80 rounded-xl text-xs sm:text-sm font-medium border border-slate-200 hover:border-teal-200 transition cursor-pointer"
          >
            <Clock className="w-4 h-4 text-teal-600" />
            <span className="hidden sm:inline">Orders</span>
            {ordersCount > 0 && (
              <span className="w-5 h-5 bg-teal-100 text-teal-800 text-[11px] font-bold rounded-full flex items-center justify-center">
                {ordersCount}
              </span>
            )}
          </button>

          {/* Project Architecture & Phase Breakdown (P1-P4) Trigger */}
          {onOpenSyllabusLab && (
            <button
              id="nav-project-phases-btn"
              onClick={onOpenSyllabusLab}
              className="flex items-center gap-1.5 px-3 py-2 bg-gradient-to-r from-teal-700 to-emerald-700 hover:from-teal-600 hover:to-emerald-600 text-white rounded-xl text-xs sm:text-sm font-bold shadow-xs hover:shadow transition cursor-pointer border border-teal-500/40"
              title="MCA Sem-1 Project Architecture & Phase Breakdown (Phases 1-4)"
            >
              <Layers className="w-4 h-4 text-amber-300" />
              <span className="hidden md:inline">Phases 1–4</span>
              <span className="md:hidden">Phases</span>
            </button>
          )}

          {/* ADBMS Engine Modal Trigger */}
          <button
            id="nav-adbms-modal-btn"
            onClick={onOpenAdbms}
            className="flex items-center gap-1.5 px-3.5 py-2 bg-slate-900 hover:bg-slate-800 text-white rounded-xl text-xs sm:text-sm font-semibold shadow-xs hover:shadow transition cursor-pointer border border-slate-700"
          >
            <Database className="w-4 h-4 text-teal-400" />
            <span className="hidden xl:inline">ADBMS Console</span>
            <span className="xl:hidden">DB</span>
          </button>

          {/* Shopping Cart Drawer Trigger */}
          <button
            id="nav-cart-btn"
            onClick={onOpenCart}
            className="relative flex items-center justify-center p-2.5 bg-teal-600 hover:bg-teal-700 text-white rounded-xl shadow-xs hover:shadow transition cursor-pointer"
            aria-label="View Cart"
          >
            <ShoppingBag className="w-5 h-5" />
            {cartCount > 0 && (
              <span className="absolute -top-1.5 -right-1.5 bg-amber-500 text-slate-950 text-[11px] font-extrabold w-5 h-5 rounded-full flex items-center justify-center border-2 border-white shadow-xs">
                {cartCount}
              </span>
            )}
          </button>
        </div>
      </div>

      {/* Mobile Search Bar */}
      <div className="px-4 pb-3 md:hidden">
        <div className="relative">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            id="mobile-medicine-search"
            type="text"
            value={searchQuery}
            onChange={e => onSearchChange(e.target.value)}
            placeholder="Search medicine or active salt..."
            className="w-full pl-9 pr-3 py-2 bg-slate-100 rounded-lg text-sm text-slate-900 focus:bg-white focus:outline-hidden focus:ring-1 focus:ring-teal-500 border border-slate-200"
          />
        </div>
      </div>
    </header>
  );
};
