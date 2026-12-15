import { User, ShardRegion } from '../types';
import { adbms } from './adbmsEngine';

const STORAGE_KEY_USER = 'truemed_active_user';
const STORAGE_KEY_ALL_USERS = 'truemed_users_registry';

export const INITIAL_DEMO_USERS: User[] = [
  {
    id: 'USR-GOVIND-01',
    name: 'Govind Kumar',
    email: 'govindrazbgt2004@gmail.com',
    phone: '+91 98765 43210',
    address: 'Flat 402, Green Valley Apartments, Outer Ring Road, Bengaluru',
    pincode: '560001',
    assigned_shard: 'South-Shard-02',
    created_at: 'Jan 15, 2024',
    health_tags: ['Diabetes Type 2', 'Hypertension'],
    role: 'patient',
  },
  {
    id: 'USR-DR-PRIYA-02',
    name: 'Dr. Priya Patel (MD)',
    email: 'priya.patel@truemed.in',
    phone: '+91 98200 11223',
    address: 'Suite 12, Lifecare Medical Hub, Bandra West, Mumbai',
    pincode: '400050',
    assigned_shard: 'West-Shard-03',
    created_at: 'Mar 10, 2023',
    health_tags: ['Certified Pharmacist', 'Rx Verifier'],
    role: 'pharmacist',
  },
  {
    id: 'USR-AARAV-03',
    name: 'Aarav Sharma',
    email: 'aarav.sharma@example.com',
    phone: '+91 98111 22334',
    address: 'House 88, Sector 15, Connaught Place, New Delhi',
    pincode: '110001',
    assigned_shard: 'North-Shard-01',
    created_at: 'Jul 22, 2024',
    health_tags: ['Seasonal Allergies', 'Asthma Care'],
    role: 'patient',
  },
];

class AuthService {
  private users: User[] = [];
  private currentUser: User | null = null;

  constructor() {
    this.init();
  }

  private init() {
    try {
      const storedUsers = localStorage.getItem(STORAGE_KEY_ALL_USERS);
      if (storedUsers) {
        this.users = JSON.parse(storedUsers);
      } else {
        this.users = [...INITIAL_DEMO_USERS];
        localStorage.setItem(STORAGE_KEY_ALL_USERS, JSON.stringify(this.users));
      }

      const activeUser = localStorage.getItem(STORAGE_KEY_USER);
      if (activeUser) {
        this.currentUser = JSON.parse(activeUser);
      } else {
        // Default to logged-in demo user Govind Kumar
        this.currentUser = this.users[0];
        localStorage.setItem(STORAGE_KEY_USER, JSON.stringify(this.currentUser));
      }
    } catch {
      this.users = [...INITIAL_DEMO_USERS];
      this.currentUser = this.users[0];
    }
  }

  public getCurrentUser(): User | null {
    return this.currentUser;
  }

  public getAllUsers(): User[] {
    return this.users;
  }

  public login(emailOrPhone: string, _password?: string): { success: boolean; user?: User; error?: string } {
    const term = emailOrPhone.trim().toLowerCase();
    const found = this.users.find(
      u => u.email.toLowerCase() === term || u.phone.replace(/\s+/g, '') === term.replace(/\s+/g, '')
    );

    if (found) {
      this.currentUser = found;
      localStorage.setItem(STORAGE_KEY_USER, JSON.stringify(found));
      return { success: true, user: found };
    }

    // Auto-create friendly fallback user if not found
    const isEmail = term.includes('@');
    const namePart = isEmail ? term.split('@')[0] : 'User ' + term.slice(-4);
    const formattedName = namePart.charAt(0).toUpperCase() + namePart.slice(1);
    
    const newUser: User = {
      id: `USR-${Date.now()}`,
      name: formattedName,
      email: isEmail ? term : `${namePart}@truemed.in`,
      phone: isEmail ? '+91 98000 00000' : term,
      address: '24 Pharmacy Boulevard, Tech City',
      pincode: '560001',
      assigned_shard: 'South-Shard-02',
      created_at: new Date().toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }),
      health_tags: ['General Wellness'],
      role: 'patient',
    };

    this.users.push(newUser);
    this.currentUser = newUser;
    localStorage.setItem(STORAGE_KEY_ALL_USERS, JSON.stringify(this.users));
    localStorage.setItem(STORAGE_KEY_USER, JSON.stringify(newUser));

    return { success: true, user: newUser };
  }

  public signup(payload: {
    name: string;
    email: string;
    phone: string;
    address: string;
    pincode: string;
    health_tags?: string[];
  }): { success: boolean; user?: User; error?: string } {
    const existing = this.users.find(
      u => u.email.toLowerCase() === payload.email.trim().toLowerCase()
    );

    if (existing) {
      return { success: false, error: 'An account with this email address already exists. Please log in.' };
    }

    const { shard } = adbms.routePincodeToShard(payload.pincode);

    const newUser: User = {
      id: `USR-${Math.floor(10000 + Math.random() * 90000)}`,
      name: payload.name.trim(),
      email: payload.email.trim().toLowerCase(),
      phone: payload.phone.trim(),
      address: payload.address.trim(),
      pincode: payload.pincode.trim(),
      assigned_shard: shard.id,
      created_at: new Date().toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }),
      health_tags: payload.health_tags && payload.health_tags.length > 0 ? payload.health_tags : ['General Care'],
      role: 'patient',
    };

    this.users.push(newUser);
    this.currentUser = newUser;
    localStorage.setItem(STORAGE_KEY_ALL_USERS, JSON.stringify(this.users));
    localStorage.setItem(STORAGE_KEY_USER, JSON.stringify(newUser));

    return { success: true, user: newUser };
  }

  public logout(): void {
    this.currentUser = null;
    localStorage.removeItem(STORAGE_KEY_USER);
  }

  public updateProfile(updated: Partial<User>): User | null {
    if (!this.currentUser) return null;

    if (updated.pincode && updated.pincode !== this.currentUser.pincode) {
      const { shard } = adbms.routePincodeToShard(updated.pincode);
      updated.assigned_shard = shard.id;
    }

    this.currentUser = {
      ...this.currentUser,
      ...updated,
    };

    this.users = this.users.map(u => (u.id === this.currentUser!.id ? this.currentUser! : u));

    localStorage.setItem(STORAGE_KEY_ALL_USERS, JSON.stringify(this.users));
    localStorage.setItem(STORAGE_KEY_USER, JSON.stringify(this.currentUser));

    return this.currentUser;
  }
}

export const authService = new AuthService();
