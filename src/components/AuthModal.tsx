import React, { useState, useEffect } from 'react';
import { User, ShardRegion } from '../types';
import { authService, INITIAL_DEMO_USERS } from '../services/authService';
import { adbms } from '../services/adbmsEngine';
import { mysqlService } from '../services/mysqlService';
import {
  X,
  User as UserIcon,
  Mail,
  Lock,
  Phone,
  MapPin,
  ShieldCheck,
  CheckCircle2,
  AlertCircle,
  Eye,
  EyeOff,
  Sparkles,
  Server,
  ArrowRight,
  LogOut,
  HeartPulse,
  BadgeCheck,
  Building2,
  KeyRound
} from 'lucide-react';

interface AuthModalProps {
  isOpen: boolean;
  onClose: () => void;
  currentUser: User | null;
  onAuthSuccess: (user: User) => void;
  onLogout: () => void;
  initialMode?: 'login' | 'signup' | 'profile';
}

const AVAILABLE_HEALTH_TAGS = [
  'General Wellness',
  'Diabetes Type 2',
  'Hypertension',
  'Asthma & Allergy',
  'Cardiac Care',
  'Thyroid Care',
  'Senior Citizen Care'
];

export const AuthModal: React.FC<AuthModalProps> = ({
  isOpen,
  onClose,
  currentUser,
  onAuthSuccess,
  onLogout,
  initialMode = 'login',
}) => {
  const [mode, setMode] = useState<'login' | 'signup' | 'profile'>(
    currentUser && initialMode === 'profile' ? 'profile' : initialMode
  );

  // Login Form States
  const [loginIdentifier, setLoginIdentifier] = useState(currentUser?.email || '');
  const [loginPassword, setLoginPassword] = useState('truemed@2025');
  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(true);

  // Signup Form States
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [address, setAddress] = useState('');
  const [pincode, setPincode] = useState('560001');
  const [selectedTags, setSelectedTags] = useState<string[]>(['General Wellness']);
  
  // Real-time Shard Routing feedback for signup pincode
  const [shardRouteInfo, setShardRouteInfo] = useState(adbms.routePincodeToShard('560001'));

  // Edit profile state
  const [isEditingProfile, setIsEditingProfile] = useState(false);
  const [editName, setEditName] = useState(currentUser?.name || '');
  const [editPhone, setEditPhone] = useState(currentUser?.phone || '');
  const [editAddress, setEditAddress] = useState(currentUser?.address || '');
  const [editPincode, setEditPincode] = useState(currentUser?.pincode || '');

  // Error and Loading states
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  useEffect(() => {
    if (currentUser) {
      setLoginIdentifier(currentUser.email);
      setEditName(currentUser.name);
      setEditPhone(currentUser.phone);
      setEditAddress(currentUser.address);
      setEditPincode(currentUser.pincode);
    }
  }, [currentUser]);

  useEffect(() => {
    if (pincode.length >= 3) {
      setShardRouteInfo(adbms.routePincodeToShard(pincode));
    }
  }, [pincode]);

  useEffect(() => {
    setError(null);
    setSuccessMessage(null);
  }, [mode]);

  if (!isOpen) return null;

  const handleLogin = (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!loginIdentifier.trim()) {
      setError('Please enter your email or registered mobile number');
      return;
    }

    setLoading(true);
    setTimeout(() => {
      const result = authService.login(loginIdentifier, loginPassword);
      setLoading(false);

      if (result.success && result.user) {
        setSuccessMessage(`Welcome back, ${result.user.name}!`);
        onAuthSuccess(result.user);
        setTimeout(() => {
          onClose();
        }, 800);
      } else {
        setError(result.error || 'Authentication failed. Please check credentials.');
      }
    }, 500);
  };

  const handleQuickDemoLogin = (user: User) => {
    setLoading(true);
    setTimeout(() => {
      const result = authService.login(user.email);
      setLoading(false);
      if (result.success && result.user) {
        onAuthSuccess(result.user);
        setSuccessMessage(`Logged in as ${result.user.name}`);
        setTimeout(() => {
          onClose();
        }, 600);
      }
    }, 300);
  };

  const handleSignup = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!name.trim()) {
      setError('Please enter your full legal name');
      return;
    }
    if (!email.trim() || !email.includes('@')) {
      setError('Please enter a valid email address');
      return;
    }
    if (!phone.trim()) {
      setError('Please enter your mobile phone number');
      return;
    }
    if (!address.trim()) {
      setError('Please enter your delivery street address');
      return;
    }
    if (!pincode.trim() || pincode.length < 5) {
      setError('Please enter a valid 6-digit postal pincode');
      return;
    }

    setLoading(true);
    try {
      const payload = {
        name,
        email,
        phone,
        address,
        pincode,
        health_tags: selectedTags,
      };
      const shard = adbms.routePincodeToShard(pincode).shard.id;
      const status = await mysqlService.getStatus();
      if (status.connected) {
        const saved = await mysqlService.syncUser({ ...payload, assigned_shard: shard, role: 'patient' });
        if (!saved.success) throw new Error(saved.error || 'Could not save the account to MySQL');
      }

      const result = authService.signup(payload);

      if (result.success && result.user) {
        setSuccessMessage(`Account registered and routed to ${result.user.assigned_shard}!`);
        onAuthSuccess(result.user);
        setTimeout(() => {
          onClose();
        }, 1000);
      } else {
        setError(result.error || 'Failed to create account');
      }
    } catch (error: any) {
      setError(error.message || 'Failed to create account');
    } finally {
      setLoading(false);
    }
  };

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    if (currentUser) {
      const shard = adbms.routePincodeToShard(editPincode).shard.id;
      const status = await mysqlService.getStatus();
      if (status.connected) {
        const saved = await mysqlService.syncUser({
          name: editName,
          email: currentUser.email,
          phone: editPhone,
          address: editAddress,
          pincode: editPincode,
          assigned_shard: shard,
          role: currentUser.role || 'patient',
        });
        if (!saved.success) {
          setError(saved.error || 'Could not save profile changes to MySQL');
          return;
        }
      }
    }
    const updated = authService.updateProfile({
      name: editName,
      phone: editPhone,
      address: editAddress,
      pincode: editPincode,
    });
    if (updated) {
      onAuthSuccess(updated);
      setIsEditingProfile(false);
      setSuccessMessage('Profile updated successfully!');
      setTimeout(() => setSuccessMessage(null), 3000);
    }
  };

  const toggleHealthTag = (tag: string) => {
    setSelectedTags(prev =>
      prev.includes(tag) ? prev.filter(t => t !== tag) : [...prev, tag]
    );
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/70 backdrop-blur-sm overflow-y-auto animate-in fade-in duration-200">
      <div 
        className="relative w-full max-w-xl bg-white rounded-[2rem] border border-slate-200 shadow-2xl overflow-hidden my-6"
        onClick={e => e.stopPropagation()}
      >
        {/* Header Bar */}
        <div className="bg-slate-900 text-white p-6 sm:p-7 relative">
          <button
            onClick={onClose}
            className="absolute top-5 right-5 p-2 rounded-full bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white transition cursor-pointer"
            aria-label="Close"
          >
            <X className="w-5 h-5" />
          </button>

          <div className="flex items-center gap-3 mb-2">
            <div className="w-10 h-10 rounded-xl bg-teal-600 flex items-center justify-center text-white font-bold text-xl shadow-xs">
              T
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-xl font-bold tracking-tight text-white">
                  True<span className="text-teal-400">Med</span> Accounts
                </h2>
                <span className="bg-teal-500/20 text-teal-300 border border-teal-400/30 text-[10px] font-semibold uppercase tracking-wider px-2 py-0.5 rounded-full">
                  Distributed Auth
                </span>
              </div>
              <p className="text-xs text-slate-400">
                Synchronized across ADBMS Shard Nodes with Strict 2PL
              </p>
            </div>
          </div>

          {/* Tab Navigation (Login vs Signup vs Profile) */}
          <div className="flex items-center gap-2 mt-5 bg-slate-800/80 p-1 rounded-xl border border-slate-700/60">
            {currentUser && (
              <button
                type="button"
                onClick={() => setMode('profile')}
                className={`flex-1 py-2 rounded-lg text-xs font-semibold transition cursor-pointer flex items-center justify-center gap-1.5 ${
                  mode === 'profile'
                    ? 'bg-teal-500 text-slate-950 shadow-xs'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                <UserIcon className="w-3.5 h-3.5" />
                <span>My Profile</span>
              </button>
            )}
            <button
              type="button"
              onClick={() => setMode('login')}
              className={`flex-1 py-2 rounded-lg text-xs font-semibold transition cursor-pointer flex items-center justify-center gap-1.5 ${
                mode === 'login'
                  ? 'bg-teal-500 text-slate-950 shadow-xs'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              <KeyRound className="w-3.5 h-3.5" />
              <span>Sign In</span>
            </button>
            <button
              type="button"
              onClick={() => setMode('signup')}
              className={`flex-1 py-2 rounded-lg text-xs font-semibold transition cursor-pointer flex items-center justify-center gap-1.5 ${
                mode === 'signup'
                  ? 'bg-teal-500 text-slate-950 shadow-xs'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              <BadgeCheck className="w-3.5 h-3.5" />
              <span>Create Account</span>
            </button>
          </div>
        </div>

        {/* Feedback Alerts */}
        {error && (
          <div className="mx-6 mt-4 p-3.5 bg-rose-50 border border-rose-200 rounded-xl flex items-center gap-2.5 text-xs text-rose-800">
            <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        {successMessage && (
          <div className="mx-6 mt-4 p-3.5 bg-emerald-50 border border-emerald-200 rounded-xl flex items-center gap-2.5 text-xs text-emerald-800">
            <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
            <span>{successMessage}</span>
          </div>
        )}

        {/* Modal Body */}
        <div className="p-6 sm:p-7 max-h-[75vh] overflow-y-auto">
          {/* TAB 1: LOGIN */}
          {mode === 'login' && (
            <div className="space-y-6">
              {/* Quick Demo Logins Bento Section */}
              <div className="bg-slate-50 border border-slate-200/80 rounded-2xl p-4">
                <div className="flex items-center justify-between mb-2.5">
                  <span className="text-[11px] font-bold text-slate-500 uppercase tracking-wider flex items-center gap-1.5">
                    <Sparkles className="w-3.5 h-3.5 text-teal-600" />
                    Quick 1-Click Demo Profiles:
                  </span>
                  <span className="text-[10px] text-slate-400 font-mono">Simulated RBAC</span>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                  {INITIAL_DEMO_USERS.map(demo => (
                    <button
                      key={demo.id}
                      type="button"
                      onClick={() => handleQuickDemoLogin(demo)}
                      className="p-2.5 bg-white hover:bg-teal-50/70 border border-slate-200 hover:border-teal-300 rounded-xl text-left transition cursor-pointer shadow-2xs group"
                    >
                      <p className="text-xs font-bold text-slate-800 group-hover:text-teal-700 truncate">
                        {demo.name.split(' ')[0]} {demo.name.split(' ')[1] || ''}
                      </p>
                      <p className="text-[10px] text-slate-500 capitalize">
                        {demo.role} &bull; {demo.assigned_shard.split('-')[0]}
                      </p>
                    </button>
                  ))}
                </div>
              </div>

              {/* Login Form */}
              <form onSubmit={handleLogin} className="space-y-4">
                <div>
                  <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                    Email Address or Mobile Number
                  </label>
                  <div className="relative">
                    <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-400">
                      <Mail className="w-4 h-4" />
                    </div>
                    <input
                      id="login-email-input"
                      type="text"
                      value={loginIdentifier}
                      onChange={e => setLoginIdentifier(e.target.value)}
                      placeholder="e.g. govindrazbgt2004@gmail.com or 9876543210"
                      className="w-full pl-10 pr-4 py-2.5 bg-slate-50 focus:bg-white border border-slate-300 focus:border-teal-500 rounded-xl text-sm text-slate-900 focus:outline-hidden focus:ring-2 focus:ring-teal-500/20 transition"
                      required
                    />
                  </div>
                </div>

                <div>
                  <div className="flex items-center justify-between mb-1.5">
                    <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider">
                      Password
                    </label>
                    <button
                      type="button"
                      onClick={() => alert('Demo Password is: truemed@2025')}
                      className="text-xs text-teal-600 hover:text-teal-700 cursor-pointer font-medium"
                    >
                      Forgot password?
                    </button>
                  </div>
                  <div className="relative">
                    <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-400">
                      <Lock className="w-4 h-4" />
                    </div>
                    <input
                      id="login-password-input"
                      type={showPassword ? 'text' : 'password'}
                      value={loginPassword}
                      onChange={e => setLoginPassword(e.target.value)}
                      placeholder="••••••••"
                      className="w-full pl-10 pr-10 py-2.5 bg-slate-50 focus:bg-white border border-slate-300 focus:border-teal-500 rounded-xl text-sm text-slate-900 focus:outline-hidden focus:ring-2 focus:ring-teal-500/20 transition"
                      required
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword(!showPassword)}
                      className="absolute inset-y-0 right-0 pr-3 flex items-center text-slate-400 hover:text-slate-600"
                    >
                      {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>
                </div>

                <div className="flex items-center justify-between text-xs text-slate-600 pt-1">
                  <label className="flex items-center gap-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={rememberMe}
                      onChange={e => setRememberMe(e.target.checked)}
                      className="w-4 h-4 rounded text-teal-600 focus:ring-teal-500 border-slate-300"
                    />
                    <span>Remember my session on this device</span>
                  </label>
                </div>

                <button
                  id="submit-login-btn"
                  type="submit"
                  disabled={loading}
                  className="w-full py-3 px-4 bg-teal-600 hover:bg-teal-700 text-white rounded-xl font-bold text-sm shadow-xs hover:shadow transition flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60"
                >
                  {loading ? (
                    <span className="inline-flex items-center gap-2">
                      <span className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                      Authenticating with Shard Node...
                    </span>
                  ) : (
                    <>
                      <span>Sign In to TrueMed</span>
                      <ArrowRight className="w-4 h-4" />
                    </>
                  )}
                </button>
              </form>

              <div className="pt-2 border-t border-slate-100 text-center">
                <p className="text-xs text-slate-500">
                  New to TrueMed pharmacy network?{' '}
                  <button
                    type="button"
                    onClick={() => setMode('signup')}
                    className="text-teal-600 font-bold hover:underline cursor-pointer"
                  >
                    Register new patient account
                  </button>
                </p>
              </div>
            </div>
          )}

          {/* TAB 2: SIGN UP / REGISTER */}
          {mode === 'signup' && (
            <form onSubmit={handleSignup} className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                    Full Legal Name *
                  </label>
                  <div className="relative">
                    <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-400">
                      <UserIcon className="w-4 h-4" />
                    </div>
                    <input
                      id="signup-name-input"
                      type="text"
                      value={name}
                      onChange={e => setName(e.target.value)}
                      placeholder="e.g. Govind Kumar"
                      className="w-full pl-10 pr-3 py-2.5 bg-slate-50 focus:bg-white border border-slate-300 focus:border-teal-500 rounded-xl text-sm text-slate-900 focus:outline-hidden focus:ring-2 focus:ring-teal-500/20 transition"
                      required
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                    Email Address *
                  </label>
                  <div className="relative">
                    <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-400">
                      <Mail className="w-4 h-4" />
                    </div>
                    <input
                      id="signup-email-input"
                      type="email"
                      value={email}
                      onChange={e => setEmail(e.target.value)}
                      placeholder="govindrazbgt2004@gmail.com"
                      className="w-full pl-10 pr-3 py-2.5 bg-slate-50 focus:bg-white border border-slate-300 focus:border-teal-500 rounded-xl text-sm text-slate-900 focus:outline-hidden focus:ring-2 focus:ring-teal-500/20 transition"
                      required
                    />
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                    Mobile Phone (+91) *
                  </label>
                  <div className="relative">
                    <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-400">
                      <Phone className="w-4 h-4" />
                    </div>
                    <input
                      id="signup-phone-input"
                      type="tel"
                      value={phone}
                      onChange={e => setPhone(e.target.value)}
                      placeholder="+91 98765 43210"
                      className="w-full pl-10 pr-3 py-2.5 bg-slate-50 focus:bg-white border border-slate-300 focus:border-teal-500 rounded-xl text-sm text-slate-900 focus:outline-hidden focus:ring-2 focus:ring-teal-500/20 transition"
                      required
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                    Postal Pincode (6-digit) *
                  </label>
                  <div className="relative">
                    <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-400">
                      <MapPin className="w-4 h-4" />
                    </div>
                    <input
                      id="signup-pincode-input"
                      type="text"
                      maxLength={6}
                      value={pincode}
                      onChange={e => setPincode(e.target.value.replace(/\D/g, ''))}
                      placeholder="560001"
                      className="w-full pl-10 pr-3 py-2.5 bg-slate-50 focus:bg-white border border-slate-300 focus:border-teal-500 rounded-xl text-sm text-slate-900 font-mono focus:outline-hidden focus:ring-2 focus:ring-teal-500/20 transition"
                      required
                    />
                  </div>
                </div>
              </div>

              {/* Dynamic ADBMS Shard Router Preview */}
              <div className="bg-teal-50/70 border border-teal-200/80 rounded-2xl p-3.5 text-xs">
                <div className="flex items-center justify-between mb-1">
                  <span className="font-bold text-teal-900 flex items-center gap-1.5">
                    <Server className="w-3.5 h-3.5 text-teal-600" />
                    Automated ADBMS Shard Assignment:
                  </span>
                  <span className="font-mono text-[10px] font-bold text-teal-800 bg-teal-100 px-2 py-0.5 rounded">
                    {shardRouteInfo.shard.id}
                  </span>
                </div>
                <p className="text-slate-600 text-[11px] leading-relaxed">
                  {shardRouteInfo.rule} &bull; Datacenter: <strong>{shardRouteInfo.shard.location}</strong> ({shardRouteInfo.shard.latency_ms}ms latency)
                </p>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                  Delivery Address *
                </label>
                <textarea
                  id="signup-address-input"
                  rows={2}
                  value={address}
                  onChange={e => setAddress(e.target.value)}
                  placeholder="Flat/House number, Apartment/Building, Street, Landmark"
                  className="w-full p-3 bg-slate-50 focus:bg-white border border-slate-300 focus:border-teal-500 rounded-xl text-sm text-slate-900 focus:outline-hidden focus:ring-2 focus:ring-teal-500/20 transition"
                  required
                />
              </div>

              {/* Chronic Care Health Tags */}
              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5 flex items-center gap-1.5">
                  <HeartPulse className="w-3.5 h-3.5 text-rose-500" />
                  Chronic Care / Health Profile (Optional)
                </label>
                <div className="flex flex-wrap gap-1.5">
                  {AVAILABLE_HEALTH_TAGS.map(tag => {
                    const isSelected = selectedTags.includes(tag);
                    return (
                      <button
                        key={tag}
                        type="button"
                        onClick={() => toggleHealthTag(tag)}
                        className={`px-3 py-1 rounded-full text-xs font-medium border transition cursor-pointer ${
                          isSelected
                            ? 'bg-teal-600 text-white border-teal-600 shadow-2xs'
                            : 'bg-slate-50 text-slate-600 border-slate-200 hover:border-slate-300'
                        }`}
                      >
                        {tag}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Regulatory Assurance */}
              <div className="flex items-start gap-2 text-[11px] text-slate-500 bg-slate-50 p-2.5 rounded-xl border border-slate-200/60">
                <ShieldCheck className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                <span>
                  All patient records are encrypted and protected under Pharmacy Practice Regulations. 
                  Prescriptions are verified by registered pharmacists prior to 2PC dispatch.
                </span>
              </div>

              <button
                id="submit-signup-btn"
                type="submit"
                disabled={loading}
                className="w-full py-3 px-4 bg-teal-600 hover:bg-teal-700 text-white rounded-xl font-bold text-sm shadow-xs hover:shadow transition flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60"
              >
                {loading ? (
                  <span className="inline-flex items-center gap-2">
                    <span className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                    Registering & Initializing Shard Replica...
                  </span>
                ) : (
                  <>
                    <span>Complete Registration</span>
                    <ArrowRight className="w-4 h-4" />
                  </>
                )}
              </button>

              <div className="text-center pt-2">
                <p className="text-xs text-slate-500">
                  Already have an account?{' '}
                  <button
                    type="button"
                    onClick={() => setMode('login')}
                    className="text-teal-600 font-bold hover:underline cursor-pointer"
                  >
                    Sign In instead
                  </button>
                </p>
              </div>
            </form>
          )}

          {/* TAB 3: LOGGED IN USER PROFILE */}
          {mode === 'profile' && currentUser && (
            <div className="space-y-6">
              {!isEditingProfile ? (
                <>
                  {/* User Profile Card */}
                  <div className="p-5 bg-gradient-to-br from-teal-50 via-slate-50 to-emerald-50 rounded-2xl border border-teal-100 flex items-start gap-4">
                    <div className="w-14 h-14 rounded-2xl bg-teal-600 text-white flex items-center justify-center font-bold text-2xl shadow-sm shrink-0">
                      {currentUser.name.charAt(0)}
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2">
                        <h3 className="text-lg font-bold text-slate-900 truncate">
                          {currentUser.name}
                        </h3>
                        <span className="bg-teal-100 text-teal-800 text-[10px] font-bold uppercase px-2 py-0.5 rounded-full">
                          {currentUser.role || 'Patient'}
                        </span>
                      </div>
                      <p className="text-xs text-slate-500 mt-0.5">{currentUser.email}</p>
                      <p className="text-xs text-slate-600 mt-1 flex items-center gap-1">
                        <Phone className="w-3.5 h-3.5 text-slate-400" />
                        <span>{currentUser.phone}</span>
                      </p>
                    </div>
                  </div>

                  {/* Shard & Delivery Details */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div className="p-3.5 bg-slate-50 rounded-xl border border-slate-200">
                      <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">
                        Assigned Shard Node
                      </span>
                      <p className="text-xs font-mono font-bold text-teal-700 mt-1">
                        {currentUser.assigned_shard}
                      </p>
                      <p className="text-[11px] text-slate-500 mt-0.5">
                        Pincode: {currentUser.pincode}
                      </p>
                    </div>

                    <div className="p-3.5 bg-slate-50 rounded-xl border border-slate-200">
                      <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">
                        Member Since
                      </span>
                      <p className="text-xs font-semibold text-slate-800 mt-1">
                        {currentUser.created_at}
                      </p>
                      <p className="text-[11px] text-emerald-600 mt-0.5 font-medium flex items-center gap-1">
                        <BadgeCheck className="w-3.5 h-3.5" />
                        Verified Patient
                      </p>
                    </div>
                  </div>

                  {/* Delivery Address */}
                  <div className="p-3.5 bg-slate-50 rounded-xl border border-slate-200">
                    <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block mb-1">
                      Default Delivery Address
                    </span>
                    <p className="text-xs text-slate-700 leading-relaxed">
                      {currentUser.address} (PIN: {currentUser.pincode})
                    </p>
                  </div>

                  {/* Health Tags */}
                  {currentUser.health_tags && currentUser.health_tags.length > 0 && (
                    <div>
                      <span className="text-xs font-bold text-slate-700 uppercase tracking-wider block mb-2">
                        Health Tags & Chronic Monitoring:
                      </span>
                      <div className="flex flex-wrap gap-1.5">
                        {currentUser.health_tags.map(t => (
                          <span
                            key={t}
                            className="bg-teal-50 text-teal-800 border border-teal-200 text-xs px-3 py-1 rounded-full font-medium"
                          >
                            {t}
                          </span>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Actions: Edit or Sign Out */}
                  <div className="flex items-center gap-3 pt-2">
                    <button
                      type="button"
                      onClick={() => setIsEditingProfile(true)}
                      className="flex-1 py-2.5 px-4 bg-slate-100 hover:bg-slate-200 text-slate-800 rounded-xl text-xs font-bold transition cursor-pointer"
                    >
                      Edit Profile
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        authService.logout();
                        onLogout();
                        setMode('login');
                      }}
                      className="flex-1 py-2.5 px-4 bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 rounded-xl text-xs font-bold transition cursor-pointer flex items-center justify-center gap-1.5"
                    >
                      <LogOut className="w-3.5 h-3.5" />
                      <span>Sign Out</span>
                    </button>
                  </div>
                </>
              ) : (
                /* Edit Profile Form */
                <form onSubmit={handleSaveProfile} className="space-y-4">
                  <h4 className="text-sm font-bold text-slate-900">Edit Patient Profile</h4>
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      Full Name
                    </label>
                    <input
                      type="text"
                      value={editName}
                      onChange={e => setEditName(e.target.value)}
                      className="w-full p-2.5 bg-slate-50 border border-slate-300 rounded-xl text-xs"
                      required
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      Phone Number
                    </label>
                    <input
                      type="text"
                      value={editPhone}
                      onChange={e => setEditPhone(e.target.value)}
                      className="w-full p-2.5 bg-slate-50 border border-slate-300 rounded-xl text-xs"
                      required
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      Delivery Address
                    </label>
                    <textarea
                      rows={2}
                      value={editAddress}
                      onChange={e => setEditAddress(e.target.value)}
                      className="w-full p-2.5 bg-slate-50 border border-slate-300 rounded-xl text-xs"
                      required
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      Pincode
                    </label>
                    <input
                      type="text"
                      maxLength={6}
                      value={editPincode}
                      onChange={e => setEditPincode(e.target.value)}
                      className="w-full p-2.5 bg-slate-50 border border-slate-300 rounded-xl text-xs font-mono"
                      required
                    />
                  </div>

                  <div className="flex items-center gap-2 pt-2">
                    <button
                      type="button"
                      onClick={() => setIsEditingProfile(false)}
                      className="flex-1 py-2 rounded-xl bg-slate-100 text-slate-700 text-xs font-semibold"
                    >
                      Cancel
                    </button>
                    <button
                      type="submit"
                      className="flex-1 py-2 rounded-xl bg-teal-600 text-white text-xs font-bold"
                    >
                      Save Changes
                    </button>
                  </div>
                </form>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
