export interface Medicine {
  id: string;
  name: string;
  generic_name: string; // Active salt/composition
  brand_name: string;
  category: MedicineCategory;
  dosage_form: 'Tablet' | 'Capsule' | 'Syrup' | 'Injection' | 'Inhaler' | 'Ointment' | 'Drops';
  strength: string;
  price: number;
  mrp: number;
  discount_percent: number;
  requires_prescription: boolean;
  manufacturer: string;
  in_stock: boolean;
  stock_quantity: number;
  storage_condition: string;
  batch_no: string;
  mfg_date: string;
  exp_date: string;
  shard_region: ShardRegion;
  rating: number;
  reviews_count: number;
  image_url: string;
  description: string;
  uses: string[];
  side_effects: string[];
  dosage_instructions: string;
  contraindications: string[];
  generic_savings_available?: boolean;
}

export type MedicineCategory = 
  | 'All'
  | 'Antibiotics'
  | 'Cardiovascular'
  | 'Diabetes'
  | 'Pain Relief & Fever'
  | 'Gastrointestinal'
  | 'Respiratory'
  | 'Vitamins & Minerals'
  | 'Dermatology';

export type ShardRegion = 'North-Shard-01' | 'South-Shard-02' | 'West-Shard-03';

export interface User {
  id: string;
  name: string;
  email: string;
  phone: string;
  address: string;
  pincode: string;
  assigned_shard: ShardRegion;
  avatar_url?: string;
  created_at: string;
  health_tags?: string[];
  role?: 'patient' | 'pharmacist' | 'admin';
}

export interface ShardNode {
  id: ShardRegion;
  name: string;
  location: string;
  covered_pincodes: string;
  status: 'ONLINE' | 'SYNCING' | 'DEGRADED';
  latency_ms: number;
  total_inventory_items: number;
  active_locks: number;
  replication_node: string;
}

export interface CartItem {
  medicine: Medicine;
  quantity: number;
  batch_no: string;
}

export interface Prescription {
  id: string;
  patient_name: string;
  doctor_name: string;
  doctor_reg_no: string;
  file_name: string;
  uploaded_at: string;
  status: 'VERIFIED' | 'PENDING' | 'REJECTED';
  extracted_medicines: string[];
  notes?: string;
}

export interface TwoPhaseCommitLog {
  timestamp: string;
  phase: 'PREPARE' | 'VOTE_COMMIT' | 'VOTE_ABORT' | 'GLOBAL_COMMIT' | 'GLOBAL_ABORT' | 'LOCK_ACQUIRE' | 'LOCK_RELEASE';
  node: string;
  action: string;
  status: 'SUCCESS' | 'WAITING' | 'FAILED';
  details: string;
}

export interface Order {
  id: string;
  order_number: string;
  items: CartItem[];
  subtotal: number;
  discount: number;
  delivery_fee: number;
  total: number;
  customer_name: string;
  customer_phone: string;
  customer_address: string;
  pincode: string;
  assigned_shard: ShardRegion;
  prescription_id?: string;
  payment_method: 'UPI' | 'Card' | 'Cash on Delivery' | 'NetBanking';
  payment_status: 'PAID' | 'PENDING';
  order_status: 'PROCESSING' | 'CONFIRMED' | 'PACKED' | 'OUT_FOR_DELIVERY' | 'DELIVERED';
  created_at: string;
  estimated_delivery: string;
  tpc_logs: TwoPhaseCommitLog[];
}

export interface LockEntry {
  lock_id: string;
  resource_id: string; // Medicine ID or Order ID
  resource_name: string;
  transaction_id: string;
  lock_type: 'SHARED (S)' | 'EXCLUSIVE (X)';
  acquired_at: string;
  status: 'GRANTED' | 'WAITING';
}

export interface SQLQueryResult {
  columns: string[];
  rows: Record<string, any>[];
  execution_time_ms: number;
  rows_affected: number;
  query_plan?: {
    node_type: string;
    cost: string;
    partitions_scanned: string[];
    index_used: string;
    description: string;
  };
}
