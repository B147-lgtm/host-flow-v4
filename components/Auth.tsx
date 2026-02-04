
import React, { useState } from 'react';
import { User, UserRole } from '../types';
import { 
  Loader2, 
  Lock, 
  Mail, 
  AlertCircle,
  Leaf,
  ArrowRight,
  UserPlus,
  LogIn,
  ShieldCheck
} from 'lucide-react';
import { cloudSync } from '../services/cloudService';

interface AuthProps {
  onLogin: (user: User, email: string, password: string, remoteData: any | null) => void;
}

type AuthState = 'LOGIN' | 'SIGNUP';

const Auth: React.FC<AuthProps> = ({ onLogin }) => {
  const [state, setState] = useState<AuthState>('LOGIN');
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

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setIsLoading(true);
    
    try {
      const remoteData = await cloudSync.login(email, password);
      setIsLoading(false);
      
      if (remoteData?.currentUser) {
        onLogin(remoteData.currentUser, email, password, remoteData);
      } else {
        setError("Invalid credentials. Please verify your email and password.");
      }
    } catch (err) {
      setIsLoading(false);
      setError("Network error. Please check your connection.");
    }
  };

  const handleSignup = async (e: React.FormEvent) => {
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

    const success = await cloudSync.createAccount(email, password, initialData);
    
    if (success) {
      setTimeout(() => {
        setIsLoading(false);
        onLogin(newUser, email, password, initialData);
      }, 1000);
    } else {
      setIsLoading(false);
      setError("Registration failed. Email may already be in use.");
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
          <p className="text-[11px] text-emerald-600 font-black uppercase tracking-[0.6em] mt-2">Hospitality Excellence</p>
        </div>

        <div className="bg-white border border-slate-100 rounded-[3.5rem] shadow-2xl overflow-hidden min-h-[600px] flex flex-col p-12 relative">
          <div className="absolute top-0 left-0 w-full h-2 bg-emerald-500"></div>
          
          <div className="flex-1 flex flex-col justify-center">
            {state === 'LOGIN' ? (
              <form onSubmit={handleLogin} className="space-y-6 animate-in fade-in duration-500">
                <div className="text-center mb-8">
                  <h2 className="text-3xl font-black text-slate-900 tracking-tight">Login</h2>
                  <p className="text-sm text-slate-500 font-medium mt-2">Manage your properties from any device</p>
                </div>
                {error && <div className="p-4 bg-rose-50 border border-rose-100 rounded-2xl text-rose-600 text-xs font-bold flex items-center gap-3"><AlertCircle className="w-4 h-4 shrink-0" /> {error}</div>}
                <div className="space-y-4">
                  <div className="relative">
                    <Mail className="absolute left-6 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-400" />
                    <input required type="email" placeholder="Email Address" className="w-full pl-14 pr-6 py-5 bg-slate-50 border border-slate-200 rounded-2xl outline-none focus:ring-4 focus:ring-emerald-500/10 font-bold transition-all" value={email} onChange={e => setEmail(e.target.value)} />
                  </div>
                  <div className="relative">
                    <Lock className="absolute left-6 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-400" />
                    <input required type="password" placeholder="Password" className="w-full pl-14 pr-6 py-5 bg-slate-50 border border-slate-200 rounded-2xl outline-none focus:ring-4 focus:ring-emerald-500/10 font-bold transition-all" value={password} onChange={e => setPassword(e.target.value)} />
                  </div>
                </div>
                <div className="space-y-4 pt-4">
                  <button type="submit" disabled={isLoading} className="w-full py-5 bg-emerald-600 text-white rounded-[1.5rem] font-black uppercase tracking-widest hover:bg-emerald-700 transition-all shadow-xl shadow-emerald-100 flex items-center justify-center gap-3 active:scale-[0.98]">
                    {isLoading ? <Loader2 className="w-6 h-6 animate-spin" /> : <>Login <ArrowRight className="w-5 h-5" /></>}
                  </button>
                  <div className="pt-2 text-center">
                    <button type="button" onClick={() => setState('SIGNUP')} className="text-[10px] font-black uppercase tracking-[0.2em] text-emerald-600 hover:text-emerald-700 transition-colors">Register for an account</button>
                  </div>
                </div>
              </form>
            ) : (
              <form onSubmit={handleSignup} className="space-y-6 animate-in slide-in-from-bottom-6 duration-500">
                <div className="text-center mb-8">
                  <h2 className="text-3xl font-black text-slate-900 tracking-tight">Create Account</h2>
                  <p className="text-[10px] text-emerald-600 font-black uppercase tracking-[0.2em] mt-2">Join HostFlow Today</p>
                </div>
                {error && <div className="p-4 bg-rose-50 border border-rose-100 rounded-2xl text-rose-600 text-xs font-bold">{error}</div>}
                <div className="grid grid-cols-2 gap-4">
                  <input required placeholder="First Name" className="w-full px-6 py-4 bg-slate-50 border border-slate-200 rounded-2xl font-bold outline-none" value={regData.firstName} onChange={e => setRegData({...regData, firstName: e.target.value})} />
                  <input required placeholder="Last Name" className="w-full px-6 py-4 bg-slate-50 border border-slate-200 rounded-2xl font-bold outline-none" value={regData.lastName} onChange={e => setRegData({...regData, lastName: e.target.value})} />
                </div>
                <input required type="tel" placeholder="Phone Number" className="w-full px-6 py-4 bg-slate-50 border border-slate-200 rounded-2xl font-bold outline-none" value={regData.phone} onChange={e => setRegData({...regData, phone: e.target.value})} />
                <input required type="email" placeholder="Email Address" className="w-full px-6 py-4 bg-slate-50 border border-slate-200 rounded-2xl font-bold outline-none" value={email} onChange={e => setEmail(e.target.value)} />
                <div className="grid grid-cols-1 gap-4">
                  <input required type="password" placeholder="Password (6+ chars)" className="w-full px-6 py-4 bg-slate-50 border border-slate-200 rounded-2xl font-bold outline-none" value={password} onChange={e => setPassword(e.target.value)} />
                  <input required type="password" placeholder="Confirm Password" className="w-full px-6 py-4 bg-slate-50 border border-slate-200 rounded-2xl font-bold outline-none" value={confirmPassword} onChange={e => setConfirmPassword(e.target.value)} />
                </div>
                <div className="flex flex-col gap-6 pt-4">
                  <button type="submit" disabled={isLoading} className="w-full py-5 bg-slate-900 text-white rounded-[1.5rem] font-black uppercase tracking-widest shadow-xl flex items-center justify-center gap-3 active:scale-95 transition-all">
                    {isLoading ? <Loader2 className="w-6 h-6 animate-spin" /> : <><UserPlus className="w-4 h-4" /> Create Account</>}
                  </button>
                  <div className="text-center">
                    <button type="button" onClick={() => setState('LOGIN')} className="inline-flex items-center gap-2 text-[10px] font-black uppercase tracking-[0.2em] text-emerald-600 hover:text-emerald-700">
                      <LogIn className="w-3 h-3" /> Back to Login
                    </button>
                  </div>
                </div>
              </form>
            )}
          </div>
          
          <div className="mt-14 flex items-center justify-between text-[9px] text-slate-300 font-black uppercase tracking-[0.3em] border-t border-slate-50 pt-8">
            <span className="flex items-center gap-2"><ShieldCheck className="w-3.5 h-3.5" /> SECURE LOGIN</span>
            <span>V2.0</span>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Auth;
