import React, { useState, useMemo, useEffect, useRef } from 'react';
import { 
  Medicine, 
  MedicineCategory, 
  CartItem, 
  Prescription, 
  ShardRegion, 
  Order,
  User
} from './types';
import { INITIAL_MEDICINES, INITIAL_SHARD_NODES } from './data/medicinesData';
import { adbms } from './services/adbmsEngine';
import { authService } from './services/authService';
import { mysqlService } from './services/mysqlService';

// Components
import { Header } from './components/Header';
import { HeroBanner } from './components/HeroBanner';
import { CategoryFilter } from './components/CategoryFilter';
import { MedicineCard } from './components/MedicineCard';
import { MedicineDetailModal } from './components/MedicineDetailModal';
import { GenericSubstituteModal } from './components/GenericSubstituteModal';
import { GenericFinderModal } from './components/GenericFinderModal';
import { PrescriptionUploadModal } from './components/PrescriptionUploadModal';
import { CartDrawer } from './components/CartDrawer';
import { CheckoutModal } from './components/CheckoutModal';
import { OrderHistoryModal } from './components/OrderHistoryModal';
import { AdbmsInspectorModal } from './components/AdbmsInspectorModal';
import { AuthModal } from './components/AuthModal';
import { ProjectPhasesModal } from './components/ProjectPhasesModal';
import { CopyrightModal } from './components/CopyrightModal';
import { Toast, ToastMessage } from './components/Toast';

import { 
  ShieldCheck, 
  Sparkles, 
  Database, 
  Search, 
  FileText, 
  Filter, 
  CheckCircle2, 
  HeartHandshake,
  Layers,
  ArrowRight,
  TrendingDown,
  Info
} from 'lucide-react';

export default function App() {
  // Global States
  const [medicines, setMedicines] = useState<Medicine[]>(adbms.getMedicines());
  const [shards, setShards] = useState(adbms.getShardNodes());
  const [selectedShard, setSelectedShard] = useState<ShardRegion>('North-Shard-01');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<MedicineCategory>('All');
  const [filterRxOnly, setFilterRxOnly] = useState(false);
  const [filterGenericsOnly, setFilterGenericsOnly] = useState(false);

  // Cart & Prescription State
  const [cart, setCart] = useState<CartItem[]>([]);
  const [activePrescription, setActivePrescription] = useState<Prescription | null>(null);
  const [orders, setOrders] = useState<Order[]>([]);

  // User Authentication State
  const [currentUser, setCurrentUser] = useState<User | null>(() => authService.getCurrentUser());
  const [isAuthModalOpen, setIsAuthModalOpen] = useState(false);
  const [authInitialMode, setAuthInitialMode] = useState<'login' | 'signup' | 'profile'>('login');

  // Modals
  const [isCartOpen, setIsCartOpen] = useState(false);
  const [isCheckoutOpen, setIsCheckoutOpen] = useState(false);
  const [isPrescriptionModalOpen, setIsPrescriptionModalOpen] = useState(false);
  const [isAdbmsModalOpen, setIsAdbmsModalOpen] = useState(false);
  const [isOrdersModalOpen, setIsOrdersModalOpen] = useState(false);
  const [isGenericFinderOpen, setIsGenericFinderOpen] = useState(false);
  const [isSyllabusLabOpen, setIsSyllabusLabOpen] = useState(false);
  const [isCopyrightModalOpen, setIsCopyrightModalOpen] = useState(false);

  const [selectedDetailMed, setSelectedDetailMed] = useState<Medicine | null>(null);
  const [genericCompareState, setGenericCompareState] = useState<{
    branded: Medicine | null;
    generic: Medicine | null;
  }>({ branded: null, generic: null });

  // Live MySQL Connection State
  const [isMySqlConnected, setIsMySqlConnected] = useState(false);
  const catalogLoadedFromDb = useRef(false);

  const loadDatabaseMedicines = async () => {
    const rows = await mysqlService.getMedicines();
    if (!rows) return;

    const categoryFor = (value: string): MedicineCategory => {
      const category = value.toLowerCase();
      if (category.includes('antibiotic')) return 'Antibiotics';
      if (category.includes('cardio')) return 'Cardiovascular';
      if (category.includes('diabet') || category.includes('antidiabetic')) return 'Diabetes';
      if (category.includes('gastro')) return 'Gastrointestinal';
      if (category.includes('respir')) return 'Respiratory';
      if (category.includes('vitamin') || category.includes('mineral')) return 'Vitamins & Minerals';
      if (category.includes('dermat')) return 'Dermatology';
      return 'Pain Relief & Fever';
    };

    setMedicines(rows.map((row, index) => {
      const template = INITIAL_MEDICINES.find(medicine =>
        medicine.name.trim().toLowerCase() === String(row.name).trim().toLowerCase()
      );
      const stock = Number(row.total_stock) || 0;
      const price = Number(row.price);
      const mrp = Number(row.mrp);
      const saltKey = String(row.active_salt || '').trim().toLowerCase();
      const hasCheaperEquivalent = rows.some(
        other =>
          other.medicine_id !== row.medicine_id &&
          String(other.active_salt || '').trim().toLowerCase() === saltKey &&
          Number(other.price) < price
      );
      const rawDosageForm = String(row.dosage_form || 'Tablet');
      const normalizedDosageForm = rawDosageForm === 'Injectable' ? 'Injection' : rawDosageForm;

      return {
        ...(template || INITIAL_MEDICINES[index % INITIAL_MEDICINES.length]),
        id: String(row.medicine_id),
        name: row.name,
        generic_name: row.active_salt,
        brand_name: row.brand_company,
        manufacturer: row.brand_company,
        category: categoryFor(row.category),
        dosage_form: normalizedDosageForm as Medicine['dosage_form'],
        strength: row.strength,
        price,
        mrp,
        discount_percent: mrp > 0 ? Math.round((1 - price / mrp) * 100) : 0,
        requires_prescription: Boolean(row.requires_rx),
        in_stock: stock > 0,
        stock_quantity: stock,
        storage_condition: row.storage_condition,
        batch_no: row.batch_no,
        exp_date: row.exp_date ? String(row.exp_date).slice(0, 10) : '',
        shard_region: row.shard_node,
        generic_savings_available: Boolean(row.is_generic) || hasCheaperEquivalent,
      } as Medicine;
    }));
    catalogLoadedFromDb.current = true;
  };

  useEffect(() => {
    const checkDatabase = async () => {
      const status = await mysqlService.getStatus();
      setIsMySqlConnected(status.connected);
      if (status.connected && !catalogLoadedFromDb.current) {
        await loadDatabaseMedicines();
      }
    };

    void checkDatabase();

    // Periodic ping every 10 seconds
    const interval = setInterval(() => {
      void checkDatabase();
    }, 10000);

    const refreshCatalog = () => {
      catalogLoadedFromDb.current = false;
      void loadDatabaseMedicines();
    };
    window.addEventListener('truemed:database-changed', refreshCatalog);

    return () => {
      clearInterval(interval);
      window.removeEventListener('truemed:database-changed', refreshCatalog);
    };
  }, []);

  // Notifications
  const [toasts, setToasts] = useState<ToastMessage[]>([]);

  const addToast = (type: ToastMessage['type'], title: string, message: string) => {
    const id = `toast-${Date.now()}-${Math.random()}`;
    setToasts(prev => [...prev, { id, type, title, message }]);
    setTimeout(() => {
      setToasts(prev => prev.filter(t => t.id !== id));
    }, 4000);
  };

  const removeToast = (id: string) => {
    setToasts(prev => prev.filter(t => t.id !== id));
  };

  const handleOpenAuth = (mode: 'login' | 'signup' | 'profile' = 'login') => {
    setAuthInitialMode(mode);
    setIsAuthModalOpen(true);
  };

  const handleAuthSuccess = (user: User) => {
    setCurrentUser(user);
    if (user.assigned_shard && user.assigned_shard !== selectedShard) {
      setSelectedShard(user.assigned_shard);
    }
    addToast('success', 'Authentication Successful', `Welcome, ${user.name}! Connected to ${user.assigned_shard}.`);
  };

  const handleLogout = () => {
    setCurrentUser(null);
    addToast('info', 'Logged Out', 'You have been safely signed out of TrueMed.');
  };

  // Cart Management
  const handleAddToCart = (medicine: Medicine) => {
    setCart(prev => {
      const existing = prev.find(i => i.medicine.id === medicine.id);
      if (existing) {
        return prev.map(i =>
          i.medicine.id === medicine.id ? { ...i, quantity: i.quantity + 1 } : i
        );
      }
      return [...prev, { medicine, quantity: 1, batch_no: medicine.batch_no }];
    });
    addToast('success', 'Added to Cart', `${medicine.name} added to your basket.`);
  };

  const handleUpdateCartQuantity = (medicineId: string, delta: number) => {
    setCart(prev => {
      return prev
        .map(i => {
          if (i.medicine.id === medicineId) {
            const newQty = i.quantity + delta;
            return newQty > 0 ? { ...i, quantity: newQty } : null;
          }
          return i;
        })
        .filter((i): i is CartItem => i !== null);
    });
  };

  const handleRemoveFromCart = (medicineId: string) => {
    setCart(prev => prev.filter(i => i.medicine.id !== medicineId));
    addToast('info', 'Item Removed', 'Medicine removed from your cart.');
  };

  const handleAddPrescribedToCart = (prescribedMeds: Medicine[]) => {
    setCart(prev => {
      const updated = [...prev];
      for (const med of prescribedMeds) {
        const idx = updated.findIndex(i => i.medicine.id === med.id);
        if (idx >= 0) {
          updated[idx].quantity += 1;
        } else {
          updated.push({ medicine: med, quantity: 1, batch_no: med.batch_no });
        }
      }
      return updated;
    });
    addToast(
      'success',
      'Prescription Transcribed',
      `${prescribedMeds.length} verified medications added to cart.`
    );
  };

  // Generic Substitution Trigger
  const handleOpenGenericCompare = (brandedMed: Medicine) => {
    // Find generic with the same generic_name
    const generic = medicines.find(
      m => m.generic_name === brandedMed.generic_name && m.id !== brandedMed.id
    ) || null;

    setGenericCompareState({
      branded: brandedMed,
      generic,
    });
  };

  const handleSelectGenericFromCompare = (generic: Medicine) => {
    handleAddToCart(generic);
    setGenericCompareState({ branded: null, generic: null });
    addToast(
      'success',
      'Generic Alternative Selected',
      `Switched to ${generic.name}. High cost savings applied!`
    );
  };

  // Order Placement Callback
  const handleOrderSuccess = (newOrder: Order) => {
    setOrders(prev => [newOrder, ...prev]);
    setCart([]);
    if (isMySqlConnected) {
      catalogLoadedFromDb.current = false;
      void loadDatabaseMedicines();
    } else {
      setMedicines([...adbms.getMedicines()]);
    }
    addToast(
      'success',
      'Order Committed (2PC)',
      `Order ${newOrder.id} successfully placed with Distributed 2PC.`
    );
  };

  // Filtered Medicines
  const filteredMedicines = useMemo(() => {
    return medicines.filter(med => {
      // Category filter
      if (selectedCategory !== 'All' && med.category !== selectedCategory) {
        return false;
      }

      // Rx filter
      if (filterRxOnly && !med.requires_prescription) {
        return false;
      }

      // Generic savings filter
      if (filterGenericsOnly && !med.generic_savings_available) {
        return false;
      }

      // Search Query
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase().trim();
        const matchesName = med.name.toLowerCase().includes(q);
        const matchesGeneric = med.generic_name.toLowerCase().includes(q);
        const matchesBrand = med.brand_name.toLowerCase().includes(q);
        const matchesMfr = med.manufacturer.toLowerCase().includes(q);
        const matchesUses = med.uses.some(u => u.toLowerCase().includes(q));
        if (!matchesName && !matchesGeneric && !matchesBrand && !matchesMfr && !matchesUses) {
          return false;
        }
      }

      return true;
    });
  }, [medicines, selectedCategory, filterRxOnly, filterGenericsOnly, searchQuery]);

  // Category counts
  const categoryCounts = useMemo(() => {
    const counts: Record<MedicineCategory, number> = {
      All: medicines.length,
      'Pain Relief & Fever': 0,
      Antibiotics: 0,
      Diabetes: 0,
      Cardiovascular: 0,
      Gastrointestinal: 0,
      Respiratory: 0,
      'Vitamins & Minerals': 0,
      Dermatology: 0,
    };

    medicines.forEach(m => {
      if (counts[m.category] !== undefined) {
        counts[m.category]++;
      }
    });

    return counts;
  }, [medicines]);

  const totalCartCount = cart.reduce((sum, item) => sum + item.quantity, 0);
  const cartSubtotal = cart.reduce((sum, item) => sum + item.medicine.price * item.quantity, 0);

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 font-sans flex flex-col selection:bg-teal-500 selection:text-white">
      {/* Header */}
      <Header
        searchQuery={searchQuery}
        onSearchChange={setSearchQuery}
        cartCount={totalCartCount}
        onOpenCart={() => setIsCartOpen(true)}
        onOpenPrescription={() => setIsPrescriptionModalOpen(true)}
        onOpenAdbms={() => setIsAdbmsModalOpen(true)}
        onOpenOrders={() => setIsOrdersModalOpen(true)}
        onOpenSyllabusLab={() => setIsSyllabusLabOpen(true)}
        shards={shards}
        selectedShard={selectedShard}
        onSelectShard={shardId => {
          setSelectedShard(shardId);
          addToast('info', 'Active Shard Routed', `Routed to ${shardId} datacenter cluster.`);
        }}
        ordersCount={orders.length}
        currentUser={currentUser}
        onOpenAuth={handleOpenAuth}
        isMySqlConnected={isMySqlConnected}
      />

      {/* Main Front Page Content */}
      <main className="flex-1">
        {/* Bento Grid Showcase Banner */}
        <HeroBanner
          onOpenPrescription={() => setIsPrescriptionModalOpen(true)}
          onOpenGenericFinder={() => setIsGenericFinderOpen(true)}
          onOpenAdbms={() => setIsAdbmsModalOpen(true)}
          onOpenSyllabusLab={() => setIsSyllabusLabOpen(true)}
          onQuickSearch={salt => setSearchQuery(salt)}
          onOpenOrders={() => setIsOrdersModalOpen(true)}
          ordersCount={orders.length}
          recentOrder={
            orders.length > 0
              ? {
                  id: orders[0].id,
                  order_status: orders[0].order_status,
                  delivery_address: orders[0].customer_address,
                  shard_id: orders[0].assigned_shard,
                }
              : null
          }
          activeShardName={selectedShard}
        />

        {/* Prescription Attached Banner if user uploaded one */}
        {activePrescription && (
          <div className="bg-emerald-500/10 border-y border-emerald-500/20 px-4 py-2.5 my-2">
            <div className="max-w-7xl mx-auto flex items-center justify-between text-xs text-emerald-950">
              <div className="flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                <span>
                  Active Prescription Attached: <strong>{activePrescription.id}</strong> (Patient: {activePrescription.patient_name} &bull; Dr. {activePrescription.doctor_name})
                </span>
              </div>
              <button
                onClick={() => setActivePrescription(null)}
                className="text-emerald-700 hover:text-rose-700 font-semibold underline cursor-pointer"
              >
                Detach Rx
              </button>
            </div>
          </div>
        )}

        {/* Category Filter Pills */}
        <CategoryFilter
          selectedCategory={selectedCategory}
          onSelectCategory={setSelectedCategory}
          categoryCounts={categoryCounts}
        />

        {/* Catalog Section */}
        <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
          {/* Section Controls Bar matching Bento Theme */}
          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 mb-6">
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-xl sm:text-2xl font-bold text-slate-900 tracking-tight">
                  Popular Products
                </h2>
                <span className="text-[11px] bg-slate-200/80 text-slate-700 font-mono px-2.5 py-0.5 rounded-full font-bold">
                  {filteredMedicines.length} in stock
                </span>
              </div>
              <p className="text-xs text-slate-500 mt-0.5">
                Real-time batch tracking &amp; active chemical composition verified by pharmaceutical standards.
              </p>
            </div>

            {/* Filter Toggle Badges */}
            <div className="flex flex-wrap items-center gap-2 text-xs">
              <button
                onClick={() => setFilterRxOnly(prev => !prev)}
                className={`px-3 py-1.5 rounded-full font-semibold border transition cursor-pointer flex items-center gap-1.5 ${
                  filterRxOnly
                    ? 'bg-amber-500 text-slate-950 border-amber-600 shadow-xs'
                    : 'bg-white text-slate-700 border-slate-300 hover:bg-slate-100'
                }`}
              >
                <FileText className="w-3.5 h-3.5" />
                <span>Rx Only</span>
              </button>

              <button
                onClick={() => setFilterGenericsOnly(prev => !prev)}
                className={`px-3 py-1.5 rounded-full font-semibold border transition cursor-pointer flex items-center gap-1.5 ${
                  filterGenericsOnly
                    ? 'bg-emerald-600 text-white border-emerald-600 shadow-xs'
                    : 'bg-white text-slate-700 border-slate-300 hover:bg-slate-100'
                }`}
              >
                <TrendingDown className="w-3.5 h-3.5" />
                <span>Save 50%+ Available</span>
              </button>

              {(searchQuery || selectedCategory !== 'All' || filterRxOnly || filterGenericsOnly) && (
                <button
                  onClick={() => {
                    setSearchQuery('');
                    setSelectedCategory('All');
                    setFilterRxOnly(false);
                    setFilterGenericsOnly(false);
                  }}
                  className="px-2.5 py-1.5 rounded-full font-medium text-slate-500 hover:text-slate-800 text-xs cursor-pointer underline"
                >
                  Reset Filters
                </button>
              )}
            </div>
          </div>

          {/* Medicine Product Grid */}
          {filteredMedicines.length === 0 ? (
            <div className="text-center py-20 bg-white rounded-3xl border border-slate-200 p-8 space-y-3">
              <div className="w-14 h-14 rounded-full bg-slate-100 text-slate-400 flex items-center justify-center mx-auto">
                <Search className="w-7 h-7" />
              </div>
              <h3 className="text-base font-bold text-slate-800">No matching medicines found</h3>
              <p className="text-xs text-slate-500 max-w-md mx-auto">
                We couldn't find any medications matching "{searchQuery}". Try searching by generic salt (e.g. Paracetamol, Metformin) or browse all categories.
              </p>
              <button
                onClick={() => {
                  setSearchQuery('');
                  setSelectedCategory('All');
                  setFilterRxOnly(false);
                  setFilterGenericsOnly(false);
                }}
                className="mt-2 px-4 py-2 bg-teal-600 hover:bg-teal-700 text-white rounded-xl text-xs font-bold transition cursor-pointer"
              >
                View Full Catalog
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-5">
              {filteredMedicines.map(med => {
                const inCartItem = cart.find(i => i.medicine.id === med.id);
                const quantity = inCartItem ? inCartItem.quantity : 0;

                return (
                  <MedicineCard
                    key={med.id}
                    medicine={med}
                    cartQuantity={quantity}
                    onAddToCart={handleAddToCart}
                    onUpdateCartQuantity={handleUpdateCartQuantity}
                    onOpenDetails={m => setSelectedDetailMed(m)}
                    onOpenGenericCompare={handleOpenGenericCompare}
                  />
                );
              })}
            </div>
          )}
        </section>

        {/* Feature Highlight Banner: Distributed DBMS Architecture Showcase Bento Block */}
        <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
          <div className="bg-slate-900 text-white rounded-[2rem] border border-slate-800 p-6 sm:p-8 lg:p-10 shadow-lg">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
              <div className="lg:col-span-8 space-y-4">
                <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-teal-500/20 text-teal-300 text-xs font-semibold border border-teal-500/30 uppercase tracking-wider">
                  <Database className="w-3.5 h-3.5 text-teal-400" />
                  <span>ADBMS Architecture Specification</span>
                </div>
                <h2 className="text-2xl sm:text-3xl font-bold tracking-tight">
                  Engineered for Advanced Database Management Systems (ADBMS)
                </h2>
                <p className="text-xs sm:text-sm text-slate-300 leading-relaxed max-w-2xl">
                  TrueMed showcases the foundational pillars of distributed enterprise DBMS:
                  Horizontal Fragmentation across 3 regional cluster shards, strict <strong>Two-Phase Locking (2PL)</strong> concurrency control to guarantee serializability, 
                  an automated <strong>Wait-For-Graph</strong> cycle detector for deadlock resolution, and atomic <strong>Two-Phase Commit (2PC)</strong> distributed transactions.
                </p>

                <div className="flex flex-wrap gap-3 pt-2">
                  <button
                    id="footer-open-adbms-btn"
                    onClick={() => setIsAdbmsModalOpen(true)}
                    className="py-2.5 px-6 rounded-xl bg-teal-500 hover:bg-teal-400 text-slate-950 font-bold text-xs sm:text-sm transition flex items-center gap-2 cursor-pointer shadow-xs"
                  >
                    <Database className="w-4 h-4" />
                    <span>Launch ADBMS Console</span>
                  </button>

                  <button
                    onClick={() => setIsGenericFinderOpen(true)}
                    className="py-2.5 px-6 rounded-xl bg-slate-800 hover:bg-slate-700 text-teal-300 border border-slate-700 font-semibold text-xs sm:text-sm transition flex items-center gap-2 cursor-pointer"
                  >
                    <TrendingDown className="w-4 h-4 text-emerald-400" />
                    <span>Explore Generic Substitutes</span>
                  </button>
                </div>
              </div>

              <div className="lg:col-span-4 bg-slate-950 p-5 rounded-2xl border border-slate-800/90 space-y-3 font-mono text-xs">
                <div className="text-slate-400 font-bold uppercase tracking-widest text-[10px] flex items-center justify-between pb-2 border-b border-slate-900">
                  <span>Cluster Health</span>
                  <span className="text-emerald-400 flex items-center gap-1">
                    <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-ping" />
                    HEALTHY
                  </span>
                </div>
                <div className="space-y-2 text-slate-300">
                  <div className="flex justify-between border-b border-slate-900/60 pb-1.5">
                    <span className="text-slate-500">Active Shards:</span>
                    <span className="text-teal-300">3 Online (N, S, W)</span>
                  </div>
                  <div className="flex justify-between border-b border-slate-900/60 pb-1.5">
                    <span className="text-slate-500">Concurrency:</span>
                    <span className="text-white">Strict 2PL (S/X Locks)</span>
                  </div>
                  <div className="flex justify-between border-b border-slate-900/60 pb-1.5">
                    <span className="text-slate-500">Commit Protocol:</span>
                    <span className="text-emerald-400">2-Phase Commit (2PC)</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-500">Storage Engine:</span>
                    <span className="text-white">WAL Checkpoints</span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>
      </main>

      {/* Footer */}
      <footer className="bg-slate-950 text-slate-400 text-xs pt-12 pb-8 px-4 sm:px-6 border-t border-slate-800/80">
        <div className="max-w-7xl mx-auto space-y-8">
          {/* Top Section */}
          <div className="grid grid-cols-1 md:grid-cols-4 gap-8 pb-8 border-b border-slate-800/60">
            {/* Col 1: Project Identity & Primary Copyright */}
            <div className="space-y-3 md:col-span-1">
              <div className="flex items-center gap-2">
                <span className="font-black text-white text-lg tracking-tight">
                  True<span className="text-teal-400">Med</span>
                </span>
                <span className="px-2 py-0.5 rounded text-[10px] font-mono font-bold bg-teal-950 text-teal-300 border border-teal-800">
                  ADBMS
                </span>
              </div>
              <p className="text-slate-400 text-xs leading-relaxed">
                Distributed Pharmaceutical Management System engineered with MySQL 8.0 range partitioning, Strict 2PL concurrency locks, and Two-Phase Commit coordinator.
              </p>
              <div className="pt-1">
                <span className="text-[11px] font-bold text-slate-300 block">
                  Author & Developer: Govind Kumar
                </span>
                <a 
                  href="mailto:govindrazbgt2004@gmail.com" 
                  className="text-[11px] text-teal-400 hover:underline font-mono"
                >
                  govindrazbgt2004@gmail.com
                </a>
              </div>
            </div>

            {/* Col 2: Academic Curriculum Mapping */}
            <div className="space-y-2">
              <h4 className="text-xs font-bold text-slate-200 uppercase tracking-wider">
                26MCD1L211 Practical Phases
              </h4>
              <ul className="space-y-1.5 text-xs text-slate-400">
                <li>
                  <button 
                    onClick={() => setIsSyllabusLabOpen(true)}
                    className="hover:text-teal-300 transition text-left cursor-pointer flex items-center gap-1.5"
                  >
                    <span className="text-teal-500 font-mono text-[10px]">P1:</span>
                    <span>Relational Modeling & 3NF Schema</span>
                  </button>
                </li>
                <li>
                  <button 
                    onClick={() => setIsSyllabusLabOpen(true)}
                    className="hover:text-teal-300 transition text-left cursor-pointer flex items-center gap-1.5"
                  >
                    <span className="text-teal-500 font-mono text-[10px]">P2:</span>
                    <span>Range Partitioning & Sharding</span>
                  </button>
                </li>
                <li>
                  <button 
                    onClick={() => setIsSyllabusLabOpen(true)}
                    className="hover:text-teal-300 transition text-left cursor-pointer flex items-center gap-1.5"
                  >
                    <span className="text-teal-500 font-mono text-[10px]">P3:</span>
                    <span>Analytical Joins & SQL Views</span>
                  </button>
                </li>
                <li>
                  <button 
                    onClick={() => setIsSyllabusLabOpen(true)}
                    className="hover:text-teal-300 transition text-left cursor-pointer flex items-center gap-1.5"
                  >
                    <span className="text-teal-500 font-mono text-[10px]">P4:</span>
                    <span>Strict 2PL & 2-Phase Commit (2PC)</span>
                  </button>
                </li>
                <li>
                  <button 
                    onClick={() => setIsSyllabusLabOpen(true)}
                    className="text-amber-400 hover:text-amber-300 transition text-left cursor-pointer flex items-center gap-1.5 font-medium"
                  >
                    <span className="font-mono text-[10px]">SA:</span>
                    <span>Viva-Voce Question Bank (5M)</span>
                  </button>
                </li>
              </ul>
            </div>

            {/* Col 3: Database & Engine Tools */}
            <div className="space-y-2">
              <h4 className="text-xs font-bold text-slate-200 uppercase tracking-wider">
                System Diagnostics & Consoles
              </h4>
              <ul className="space-y-1.5 text-xs text-slate-400">
                <li>
                  <button onClick={() => setIsAdbmsModalOpen(true)} className="hover:text-teal-400 transition cursor-pointer">
                    Distributed DB Topology & Shards
                  </button>
                </li>
                <li>
                  <button onClick={() => setIsAdbmsModalOpen(true)} className="hover:text-teal-400 transition cursor-pointer">
                    Strict 2PL Concurrency Inspector
                  </button>
                </li>
                <li>
                  <button onClick={() => setIsOrdersModalOpen(true)} className="hover:text-teal-400 transition cursor-pointer">
                    Two-Phase Commit (2PC) WAL Logs
                  </button>
                </li>
                <li>
                  <button onClick={() => setIsGenericFinderOpen(true)} className="hover:text-teal-400 transition cursor-pointer">
                    Generic Salt & Substitution Engine
                  </button>
                </li>
                <li>
                  <button onClick={() => setIsPrescriptionModalOpen(true)} className="hover:text-teal-400 transition cursor-pointer">
                    Schedule H/X Digital Rx Audit
                  </button>
                </li>
              </ul>
            </div>

            {/* Col 4: Copyright & Academic License */}
            <div className="space-y-2.5">
              <h4 className="text-xs font-bold text-slate-200 uppercase tracking-wider">
                Copyright & Governance
              </h4>
              <p className="text-[11px] text-slate-400 leading-relaxed">
                Architected and developed by 
                <strong className="text-slate-200"> Govind Kumar</strong> for MCA Semester-1 Mini Project (Advanced Database Management Systems).
              </p>
              <div className="pt-1 flex flex-col gap-2">
                <button
                  onClick={() => setIsCopyrightModalOpen(true)}
                  className="px-3 py-1.5 bg-slate-900 hover:bg-slate-800 text-teal-300 hover:text-teal-200 border border-slate-700/80 rounded-xl text-xs font-semibold transition cursor-pointer text-center flex items-center justify-center gap-1.5"
                >
                  <span>&copy; Ownership &amp; Attribution</span>
                </button>
                <button
                  onClick={() => setIsSyllabusLabOpen(true)}
                  className="px-3 py-1.5 bg-teal-950/60 hover:bg-teal-900/60 text-teal-300 border border-teal-800/80 rounded-xl text-xs font-semibold transition cursor-pointer text-center flex items-center justify-center gap-1.5"
                >
                  <span>Phases 1–4 Architecture &amp; DB</span>
                </button>
              </div>
            </div>
          </div>

          {/* Bottom Bar */}
          <div className="flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-slate-400">
            <div className="flex flex-col sm:flex-row items-center gap-2 text-center sm:text-left">
              <span className="font-semibold text-slate-300">
                &copy; {new Date().getFullYear()} TrueMed ADBMS Project.
              </span>
              <span className="hidden sm:inline text-slate-600">&bull;</span>
              <span>Govind Kumar (MCA Sem-1)</span>
              <span className="hidden sm:inline text-slate-600">&bull;</span>
              <a href="mailto:govindrazbgt2004@gmail.com" className="text-teal-400 hover:underline font-mono">
                govindrazbgt2004@gmail.com
              </a>
            </div>

            <div className="flex items-center gap-3">
              <button 
                onClick={() => setIsCopyrightModalOpen(true)} 
                className="hover:text-teal-300 transition cursor-pointer underline text-[11px]"
              >
                Project Ownership &amp; License
              </button>
              <span className="text-slate-700">|</span>
              <button 
                onClick={() => handleOpenAuth(currentUser ? 'profile' : 'login')} 
                className="hover:text-teal-400 transition cursor-pointer font-semibold text-teal-300"
              >
                {currentUser ? `Account (${currentUser.name.split(' ')[0]})` : 'Sign In'}
              </button>
            </div>
          </div>
        </div>
      </footer>

      {/* Slide-Over Cart Drawer */}
      <CartDrawer
        isOpen={isCartOpen}
        onClose={() => setIsCartOpen(false)}
        items={cart}
        onUpdateQuantity={handleUpdateCartQuantity}
        onRemoveItem={handleRemoveFromCart}
        onClearCart={() => setCart([])}
        prescription={activePrescription}
        onOpenPrescriptionModal={() => {
          setIsCartOpen(false);
          setIsPrescriptionModalOpen(true);
        }}
        onProceedToCheckout={() => {
          setIsCartOpen(false);
          setIsCheckoutOpen(true);
        }}
      />

      {/* Checkout with 2PC Coordinator */}
      <CheckoutModal
        isOpen={isCheckoutOpen}
        onClose={() => setIsCheckoutOpen(false)}
        items={cart}
        total={cartSubtotal > 400 ? cartSubtotal : cartSubtotal + 40}
        prescription={activePrescription}
        onOrderSuccess={handleOrderSuccess}
        currentUser={currentUser}
        onOpenAuth={handleOpenAuth}
      />

      {/* Prescription Upload / OCR Modal */}
      {isPrescriptionModalOpen && (
        <PrescriptionUploadModal
          onClose={() => setIsPrescriptionModalOpen(false)}
          onPrescriptionVerified={rx => {
            setActivePrescription(rx);
            addToast('success', 'Prescription Verified', `Verified Rx: ${rx.id}`);
          }}
          availableMedicines={medicines}
          onAddPrescribedToCart={handleAddPrescribedToCart}
        />
      )}

      {/* ADBMS Engine Inspector Modal */}
      {isAdbmsModalOpen && (
        <AdbmsInspectorModal
          onClose={() => setIsAdbmsModalOpen(false)}
          shards={shards}
          onOpenSyllabusLab={() => setIsSyllabusLabOpen(true)}
        />
      )}

      {/* Project Architecture & Phase Breakdown (Phases 1-4) Modal */}
      <ProjectPhasesModal
        isOpen={isSyllabusLabOpen}
        onClose={() => setIsSyllabusLabOpen(false)}
        onOpenAdbmsConsole={() => {
          setIsSyllabusLabOpen(false);
          setIsAdbmsModalOpen(true);
        }}
      />

      {/* Copyright & Academic Ownership Modal */}
      <CopyrightModal
        isOpen={isCopyrightModalOpen}
        onClose={() => setIsCopyrightModalOpen(false)}
        onOpenSyllabusLab={() => setIsSyllabusLabOpen(true)}
      />

      {/* Order History & 2PC Logs Modal */}
      {isOrdersModalOpen && (
        <OrderHistoryModal
          orders={orders}
          onClose={() => setIsOrdersModalOpen(false)}
        />
      )}

      {/* Medicine Clinical Details Sheet Modal */}
      {selectedDetailMed && (
        <MedicineDetailModal
          medicine={selectedDetailMed}
          onClose={() => setSelectedDetailMed(null)}
          onAddToCart={handleAddToCart}
          cartQuantity={cart.find(i => i.medicine.id === selectedDetailMed.id)?.quantity || 0}
        />
      )}

      {/* Branded vs Generic Comparison Modal */}
      {genericCompareState.branded && (
        <GenericSubstituteModal
          brandedMedicine={genericCompareState.branded}
          genericMedicine={genericCompareState.generic}
          onClose={() => setGenericCompareState({ branded: null, generic: null })}
          onSelectGeneric={handleSelectGenericFromCompare}
          onKeepBranded={branded => {
            handleAddToCart(branded);
            setGenericCompareState({ branded: null, generic: null });
          }}
        />
      )}

      {/* Entire Catalog Generic Finder Modal */}
      {isGenericFinderOpen && (
        <GenericFinderModal
          onClose={() => setIsGenericFinderOpen(false)}
          medicines={medicines}
          onAddToCart={med => {
            handleAddToCart(med);
            setIsGenericFinderOpen(false);
          }}
        />
      )}

      {/* User Login / Sign Up / Profile Modal */}
      <AuthModal
        isOpen={isAuthModalOpen}
        onClose={() => setIsAuthModalOpen(false)}
        currentUser={currentUser}
        onAuthSuccess={handleAuthSuccess}
        onLogout={handleLogout}
        initialMode={authInitialMode}
      />

      {/* Floating Notifications */}
      <Toast toasts={toasts} onDismiss={removeToast} />
    </div>
  );
}
