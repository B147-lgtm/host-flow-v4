
import React, { useState } from 'react';
import { User, UserRole } from '../types';
import { 
  Loader2, 
  Lock, 
  Mail, 
  User as UserIcon, 
  CheckCircle2, 
  AlertCircle,
  Leaf,
  ShieldCheck,
  RefreshCw,
  ServerOff,
  ChevronRight,
  ArrowRight,
  UserPlus,
  WifiOff,
  Key
} from 'lucide-react';
import { cloudSync } from '../services/cloudService';

interface AuthProps {
  onLogin: (user: User, email: string, password: string, remoteData: any | null) => void;
}

type AuthState = 'IDENTIFY' | 'PASSWORD' | 'SIGN_UP' | 'CONFIRMING' | 'ERROR';

const Auth: React.FC<AuthProps> = ({ onLogin }) => {
  const [state, setState] = useState<AuthState>('IDENTIFY');
  const [isLoading, setIsLoading] = useState(false);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  
  const [regData, setRegData] = useState({
    firstName: '',
    lastName: '',
    phone: '',
    role: UserRole.AIRBNB_HOST
  });

  const handleIdentify = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email) return;
    setError(null);
    setIsLoading(true);
    
    try {
      const exists = await cloudSync.checkEmailExists(email);
      setIsLoading(false);
      if (exists) {
        setState('PASSWORD');
      } else {
        setState('SIGN_UP');
      }
    } catch (err) {
      setIsLoading(false);
      setState('SIGN_UP');
    }
  };

  const handlePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setIsLoading(true);
    
    try {
      const remoteData = await cloudSync.pull(email, password);
      setIsLoading(false);
      
      if (remoteData?.currentUser) {
        onLogin(remoteData.currentUser, email, password, remoteData);
      } else {
        setError("Invalid vault key. Access denied.");
      }
    } catch (err) {
      setIsLoading(false);
      setError("Network handshake timeout.");
    }
  };

  const handleFinalSignup = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (password !== confirmPassword) {
      setError("Passwords do not match.");
      return;
    }
    if (password.length < 6) {
      setError("Password must be at least 6 characters.");
      return;
    }

    setState('CONFIRMING');
    setIsLoading(true);

    const newUser: User = {
      id: `u-${Date.now()}`,
      name: `${regData.firstName} ${regData.lastName}`,
      email: email.trim().toLowerCase(),
      phone: regData.phone,
      photoURL: `https://api.dicebear.com/7.x/initials/svg?seed=${regData.firstName}`,
      provider: 'email',
      isVerified: true, 
      role: regData.role,
      createdAt: new Date().toISOString()
    };

    const initialData = { 
      currentUser: newUser, 
      properties: [],
      allBookings: [],
      allTransactions: [],
      allGuests: [],
      allStaffLogs: [],
      allInventory: []
    };

    try {
      // V18 Resilience: Optimistic Push
      await cloudSync.push(email, password, initialData);
      await cloudSync.registerEmail(email);
      
      // Artificial delay for high-end "system feeling"
      setTimeout(() => {
        setIsLoading(false);
        onLogin(newUser, email, password, initialData);
      }, 1500);
    } catch (err) {
      setIsLoading(false);
      onLogin(newUser, email, password, initialData);
    }
  };

  const renderContent = () => {
    switch (state) {
      case 'IDENTIFY':
        return (
          <div className="animate-in fade-in slide-in-from-bottom-6 duration-500">
            <form onSubmit={handleIdentify} className="space-y-6">
              <div className="text-center mb-10">
                <h2 className="text-4xl font-black text-slate-900 tracking-tight">Sign In</h2>
                <p className="text-sm text-slate-500 font-medium mt-2">Access your dashboard</p>
              </div>
              <div className="relative">
                <Mail className="absolute left-6 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-400" />
                <input required type="email" placeholder="Email Address" className="w-full pl-14 pr-6 py-6 bg-slate-50 border border-slate-200 rounded-3xl outline-none focus:ring-4 focus:ring-emerald-500/10 font-bold text-lg transition-all" value={email} onChange={e => setEmail(e.target.value)} />
              </div>
              <div className="space-y-4">
                <button type="submit" disabled={isLoading} className="w-full py-6 bg-emerald-600 text-white rounded-[2rem] font-black uppercase tracking-widest hover:bg-emerald-700 transition-all shadow-xl shadow-emerald-100 flex items-center justify-center gap-3 active:scale-[0.98]">
                  {isLoading ? <Loader2 className="w-6 h-6 animate-spin" /> : <>Continue <ArrowRight className="w-5 h-5" /></>}
                </button>
                <div className="pt-2 text-center">
                   <button type="button" onClick={() => setState('SIGN_UP')} className="text-[10px] font-black uppercase tracking-[0.2em] text-emerald-600 hover:text-emerald-700 transition-colors">Create new account</button>
                </div>
              </div>
            </form>
          </div>
        );

      case 'PASSWORD':
        return (
          <form onSubmit={handlePassword} className="space-y-6 animate-in slide-in-from-right-6 duration-500">
            <div className="text-center mb-10">
              <div className="inline-flex items-center gap-2 px-4 py-2 bg-emerald-50 text-emerald-700 rounded-full mb-4 border border-emerald-100">
                <UserIcon className="w-4 h-4" />
                <span className="text-xs font-black truncate max-w-[150px]">{email}</span>
              </div>
              <h2 className="text-4xl font-black text-slate-900 tracking-tight">Enter Key</h2>
              <p className="text-sm text-slate-500 font-medium mt-2">Verified identity. Unlock your vault.</p>
            </div>
            {error && <div className="p-4 bg-rose-50 border border-rose-100 rounded-2xl text-rose-600 text-xs font-bold flex items-center gap-3"><AlertCircle className="w-4 h-4 shrink-0" /> {error}</div>}
            <div className="relative">
              <Lock className="absolute left-6 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-400" />
              <input required autoFocus type="password" placeholder="Key Password" className="w-full pl-14 pr-6 py-6 bg-slate-50 border border-slate-200 rounded-3xl outline-none focus:ring-4 focus:ring-emerald-500/10 font-bold text-lg transition-all" value={password} onChange={e => setPassword(e.target.value)} />
            </div>
            <div className="flex items-center gap-4 pt-4">
              <button type="button" onClick={() => setState('IDENTIFY')} className="flex-1 py-5 bg-slate-100 text-slate-500 rounded-2xl font-black uppercase tracking-widest text-[10px]">Back</button>
              <button type="submit" disabled={isLoading} className="flex-[2] py-5 bg-emerald-600 text-white rounded-2xl font-black uppercase tracking-widest shadow-xl shadow-emerald-100">
                {isLoading ? <Loader2 className="w-6 h-6 animate-spin" /> : 'Decrypt & Enter'}
              </button>
            </div>
          </form>
        );

      case 'SIGN_UP':
        return (
          <form onSubmit={handleFinalSignup} className="space-y-6 animate-in slide-in-from-bottom-6 duration-500">
            <div className="text-center mb-10">
              <h2 className="text-3xl font-black text-slate-900 uppercase tracking-tight">Create Account</h2>
              <p className="text-[10px] text-emerald-600 font-black uppercase tracking-[0.2em] mt-2">Initialize Secure Profile</p>
            </div>
            {error && <div className="p-4 bg-rose-50 border border-rose-100 rounded-2xl text-rose-600 text-xs font-bold">{error}</div>}
            <div className="grid grid-cols-2 gap-4">
              <input required placeholder="First Name" className="w-full px-6 py-5 bg-slate-50 border border-slate-200 rounded-2xl font-bold outline-none" value={regData.firstName} onChange={e => setRegData({...regData, firstName: e.target.value})} />
              <input required placeholder="Last Name" className="w-full px-6 py-5 bg-slate-50 border border-slate-200 rounded-2xl font-bold outline-none" value={regData.lastName} onChange={e => setRegData({...regData, lastName: e.target.value})} />
            </div>
            <input required type="tel" placeholder="Phone Number" className="w-full px-6 py-5 bg-slate-50 border border-slate-200 rounded-2xl font-bold outline-none" value={regData.phone} onChange={e => setRegData({...regData, phone: e.target.value})} />
            
            <div className="bg-emerald-50/40 p-6 rounded-[2.5rem] border border-emerald-100 space-y-4">
               <p className="text-[9px] font-black text-emerald-700 uppercase tracking-widest flex items-center gap-2"><Key className="w-3 h-3" /> Secret Key Setup</p>
               <input required type="password" placeholder="Create Secret (6+ chars)" className="w-full px-6 py-4 bg-white border border-emerald-100 rounded-xl font-bold outline-none" value={password} onChange={e => setPassword(e.target.value)} />
               <input required type="password" placeholder="Confirm Secret" className="w-full px-6 py-4 bg-white border border-emerald-100 rounded-xl font-bold outline-none" value={confirmPassword} onChange={e => setConfirmPassword(e.target.value)} />
            </div>

            <div className="flex items-center gap-4 pt-4">
              <button type="button" onClick={() => setState('IDENTIFY')} className="flex-1 py-5 bg-slate-50 text-slate-400 rounded-2xl font-black uppercase tracking-widest text-[10px]">Cancel</button>
              <button type="submit" className="flex-[2] py-5 bg-slate-900 text-white rounded-2xl font-black uppercase tracking-widest shadow-xl flex items-center justify-center gap-3 active:scale-95 transition-all">
                <UserPlus className="w-4 h-4" /> Create Account
              </button>
            </div>
          </form>
        );

      case 'CONFIRMING':
        return (
          <div className="py-20 text-center space-y-10 animate-in zoom-in-95 duration-700">
             <div className="w-28 h-28 bg-emerald-600 text-white rounded-full flex items-center justify-center mx-auto shadow-2xl shadow-emerald-200 relative">
                <div className="absolute inset-0 bg-emerald-400 rounded-full animate-ping opacity-20"></div>
                <CheckCircle2 className="w-14 h-14 relative z-10" />
             </div>
             <div>
                <h2 className="text-3xl font-black text-slate-900 uppercase tracking-tight">Creating Account</h2>
                <p className="text-[10px] text-emerald-600 font-black uppercase tracking-[0.3em] mt-2 animate-pulse">Initializing Private CRM Partition...</p>
             </div>
             <div className="flex justify-center pt-4">
                <Loader2 className="w-10 h-10 text-emerald-600 animate-spin" />
             </div>
          </div>
        );

      case 'ERROR':
        return (
          <div className="py-12 text-center space-y-10 animate-in zoom-in-95">
             <div className="w-24 h-24 bg-rose-50 text-rose-600 rounded-[2rem] flex items-center justify-center mx-auto shadow-inner">
                <ServerOff className="w-12 h-12" />
             </div>
             <div>
                <h2 className="text-3xl font-black text-slate-900 tracking-tight">Sync Offline</h2>
                <p className="text-sm text-slate-500 font-medium mt-3 leading-relaxed px-4">
                  The cloud synchronization engine is temporarily unreachable.
                </p>
             </div>
             <div className="space-y-4 px-4">
                <button onClick={() => setState('SIGN_UP')} className="w-full py-6 bg-emerald-600 text-white rounded-[2rem] font-black uppercase tracking-widest shadow-xl flex items-center justify-center gap-3 active:scale-95">
                  <RefreshCw className="w-5 h-5" /> Retry Handshake
                </button>
                <button onClick={() => window.location.reload()} className="w-full py-4 text-slate-400 font-bold uppercase text-[9px] tracking-[0.3em] mt-4">Reset Node</button>
             </div>
          </div>
        );
    }
  };

  return (
    <div className="min-h-screen bg-[#f8fafc] flex items-center justify-center p-6 font-inter text-slate-900">
      <div className="max-w-md w-full">
        <div className="text-center mb-10 flex flex-col items-center gap-1">
          <div className="flex items-center justify-center gap-4 mb-2">
             <div className="w-12 h-12 bg-emerald-600 rounded-2xl flex items-center justify-center text-white shadow-xl shadow-emerald-100/50"><Leaf className="w-7 h-7" /></div>
             <span className="text-4xl font-black text-slate-900 tracking-tighter uppercase">HostFlow</span>
          </div>
          <p className="text-[11px] text-emerald-600 font-black uppercase tracking-[0.6em] mt-2">Sophisticated Hospitality</p>
        </div>

        <div className="bg-white border border-slate-100 rounded-[3.5rem] shadow-2xl overflow-hidden min-h-[620px] flex flex-col p-12 md:p-14 relative">
          <div className="absolute top-0 left-0 w-full h-3 bg-gradient-to-r from-emerald-500 via-indigo-500 to-emerald-500 bg-[length:200%_auto] animate-[gradient_3s_linear_infinite]"></div>
          <style>{`
            @keyframes gradient {
              0% { background-position: 0% 50%; }
              50% { background-position: 100% 50%; }
              100% { background-position: 0% 50%; }
            }
          `}</style>
          <div className="flex-1 flex flex-col justify-center">
            {renderContent()}
          </div>
          <div className="mt-14 flex items-center justify-between text-[9px] text-slate-300 font-black uppercase tracking-[0.3em] border-t border-slate-50 pt-10">
            <span className="flex items-center gap-2"><ShieldCheck className="w-3.5 h-3.5" /> TLS SECURE</span>
            <span>v18.0 STABLE</span>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Auth;
