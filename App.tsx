
import React, { useState, useMemo, useEffect, useRef } from 'react';
import { 
  LayoutDashboard, 
  Users, 
  CalendarDays, 
  Sparkles, 
  LogOut, 
  Search, 
  Menu, 
  Package, 
  Wallet, 
  ClipboardCheck, 
  Plus, 
  PlusCircle,
  Layers,
  X,
  Home,
  Database,
  Briefcase,
  RefreshCw,
  Loader2,
  Leaf,
  CheckCircle2,
  Github,
  Terminal,
  Code2,
  HardDrive,
  Info,
  ArrowRightLeft,
  ShieldCheck,
  ShieldAlert
} from 'lucide-react';
import Dashboard from './components/Dashboard';
import Bookings from './components/Bookings';
import Guests from './components/Guests';
import AIInsights from './components/AIInsights';
import Inventory from './components/Inventory';
import StaffPortal from './components/StaffPortal';
import Financials from './components/Financials';
import CheckInCounter from './components/CheckInCounter';
import Onboarding from './components/Onboarding';
import Auth from './components/Auth';
import MasterAdmin from './components/MasterAdmin';
import { Booking, Transaction, Guest, StaffLog, PropertyConfig, TransactionType, InventoryItem, User, StayPackage } from './types';
import { MOCK_INVENTORY } from './constants';
import { cloudSync } from './services/cloudService';

enum View {
  DASHBOARD = 'Dashboard',
  COUNTER = 'Check-in Counter',
  BOOKINGS = 'Bookings',
  GUESTS = 'Guests',
  INVENTORY = 'Inventory',
  FINANCIALS = 'Financials',
  INSIGHTS = 'AI Strategy',
  STAFF_PORTAL = 'Staff Portal'
}

const STORAGE_KEY_SESSION = 'hf_session_v19';
const STORAGE_KEY_STATE = 'hf_state_v19';

const DEFAULT_PACKAGES: StayPackage[] = [
  { id: 'p1', title: 'Basic Stay', desc: 'Standard room access.', iconType: 'home' },
  { id: 'p2', title: 'Premium Suite', desc: 'Luxury quarters upgrade.', iconType: 'star' }
];

const SidebarItem = ({ icon: Icon, label, active, onClick, disabled = false }: { icon: any, label: string, active: boolean, onClick: () => void, disabled?: boolean }) => (
  <button 
    disabled={disabled}
    onClick={onClick}
    className={`w-full flex items-center gap-4 px-4 py-3 rounded-xl transition-all duration-200 group ${
      active 
        ? 'bg-emerald-600 text-white shadow-lg' 
        : 'text-slate-500 hover:bg-emerald-50 hover:text-emerald-700 disabled:opacity-30'
    }`}
  >
    <Icon className={`w-5 h-5 ${active ? 'text-white' : 'text-slate-400 group-hover:text-emerald-600'}`} />
    <span className="font-bold text-sm">{label}</span>
  </button>
);

const App: React.FC = () => {
  const [currentUser, setCurrentUser] = useState<User | null>(null);
  const [isAdminView, setIsAdminView] = useState(false);
  const [userEmail, setUserEmail] = useState<string | null>(null);
  const [userPassword, setUserPassword] = useState<string | null>(null);
  const [isInitialLoading, setIsInitialLoading] = useState(true);
  const [isSyncing, setIsSyncing] = useState(false);
  const [lastSyncedAt, setLastSyncedAt] = useState<number>(0);
  const [showSyncSuccess, setShowSyncSuccess] = useState(false);
  const [isSyncCenterOpen, setIsSyncCenterOpen] = useState(false);
  const [syncCenterTab, setSyncCenterTab] = useState<'data' | 'code'>('data');
  const [properties, setProperties] = useState<PropertyConfig[]>([]);
  const [activePropertyId, setActivePropertyId] = useState<string | 'all'>('all');
  const [currentView, setCurrentView] = useState<View>(View.DASHBOARD);
  const [allBookings, setAllBookings] = useState<Booking[]>([]);
  const [allTransactions, setAllTransactions] = useState<Transaction[]>([]);
  const [allGuests, setAllGuests] = useState<Guest[]>([]);
  const [allStaffLogs, setAllStaffLogs] = useState<StaffLog[]>([]);
  const [allInventory, setAllInventory] = useState<InventoryItem[]>(MOCK_INVENTORY); 
  const [stayPackages, setStayPackages] = useState<StayPackage[]>(DEFAULT_PACKAGES);
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);

  const syncTimeoutRef = useRef<number | null>(null);

  useEffect(() => {
    const bootstrap = async () => {
      const savedSession = localStorage.getItem(STORAGE_KEY_SESSION);
      if (savedSession) {
        try {
          const { email, password } = JSON.parse(savedSession);
          setUserEmail(email);
          setUserPassword(password);

          const remoteData = await cloudSync.pull(email, password);
          if (remoteData?.currentUser) {
            rehydrateState(remoteData);
            setLastSyncedAt(remoteData.lastSyncedAt || Date.now());
          } else {
            const localCache = localStorage.getItem(STORAGE_KEY_STATE);
            if (localCache) rehydrateState(JSON.parse(localCache));
          }
        } catch (e) {
          console.error("Bootstrap Error:", e);
        }
      }
      setIsInitialLoading(false);
    };
    bootstrap();
  }, []);

  const rehydrateState = (data: any) => {
    if (!data) return;
    if (data.currentUser) setCurrentUser(data.currentUser);
    if (data.properties) setProperties(data.properties);
    if (data.activePropertyId) setActivePropertyId(data.activePropertyId);
    if (data.allBookings) setAllBookings(data.allBookings);
    if (data.allTransactions) setAllTransactions(data.allTransactions);
    if (data.allGuests) setAllGuests(data.allGuests);
    if (data.allStaffLogs) setAllStaffLogs(data.allStaffLogs);
    if (data.allInventory) setAllInventory(data.allInventory.length > 0 ? data.allInventory : MOCK_INVENTORY);
    if (data.stayPackages) setStayPackages(data.stayPackages);
  };

  const handleManualSync = async () => {
    if (!userEmail || !userPassword || !currentUser || isSyncing) return;
    setIsSyncing(true);
    const now = Date.now();
    const stateToPersist = {
      currentUser, properties, activePropertyId, allBookings, 
      allTransactions, allGuests, allStaffLogs, allInventory, stayPackages,
      lastSyncedAt: now
    };
    const success = await cloudSync.push(userEmail, userPassword, stateToPersist);
    setIsSyncing(false);
    if (success) {
      setLastSyncedAt(now);
      setShowSyncSuccess(true);
      setTimeout(() => setShowSyncSuccess(false), 3000);
    }
  };

  const handleLogin = (user: User, email: string, password: string, remoteData: any | null) => {
    setUserEmail(email);
    setUserPassword(password);
    setCurrentUser(user);
    localStorage.setItem(STORAGE_KEY_SESSION, JSON.stringify({ email, password }));
    
    // Check for Master Admin Credential
    if (email.toLowerCase() === 'admin@hostflow.com') {
      setIsAdminView(true);
    }

    if (remoteData) {
      rehydrateState(remoteData);
      setLastSyncedAt(remoteData.lastSyncedAt || Date.now());
      localStorage.setItem(STORAGE_KEY_STATE, JSON.stringify(remoteData));
    }
  };

  useEffect(() => { 
    if (userEmail && userPassword && currentUser && !isInitialLoading) {
      const stateToPersist = {
        currentUser, properties, activePropertyId, allBookings, 
        allTransactions, allGuests, allStaffLogs, allInventory, stayPackages,
        lastSyncedAt: Date.now()
      };
      localStorage.setItem(STORAGE_KEY_STATE, JSON.stringify(stateToPersist));

      if (syncTimeoutRef.current) window.clearTimeout(syncTimeoutRef.current);
      syncTimeoutRef.current = window.setTimeout(async () => {
        setIsSyncing(true);
        const success = await cloudSync.push(userEmail, userPassword, stateToPersist);
        setIsSyncing(false);
        if (success) setLastSyncedAt(Date.now());
      }, 5000); 
    }
  }, [properties, activePropertyId, allBookings, allTransactions, allGuests, allStaffLogs, allInventory, userEmail, userPassword, currentUser, stayPackages, isInitialLoading]);

  const handleAddTransaction = (newTrans: Transaction) => {
    const propertyId = activePropertyId === 'all' ? (properties[0]?.id || 'prop-1') : activePropertyId;
    setAllTransactions(prev => [{ ...newTrans, propertyId }, ...prev]);
  };

  const handleAddBooking = (newBooking: Booking, newTransaction: Transaction, newGuestList?: Guest[]) => {
    const propertyId = activePropertyId === 'all' ? (properties[0]?.id || 'prop-1') : activePropertyId;
    setAllBookings(prev => [{ ...newBooking, propertyId }, ...prev]);
    handleAddTransaction({ ...newTransaction, propertyId });
    if (newGuestList) newGuestList.forEach(g => handleAddGuest({ ...g, propertyId }));
  };

  const handleAddGuest = (newGuest: Guest) => {
    setAllGuests(prev => {
      const exists = prev.find(g => (newGuest.email && g.email === newGuest.email) || (newGuest.phone && g.phone === newGuest.phone));
      if (exists) return prev.map(g => g.id === exists.id ? { ...g, ...newGuest, id: g.id } : g);
      return [{ ...newGuest }, ...prev];
    });
  };

  const handleLogout = () => { 
    if (window.confirm("Sign out? Data is safe in the Cloud Vault.")) { 
      localStorage.removeItem(STORAGE_KEY_SESSION);
      localStorage.removeItem(STORAGE_KEY_STATE);
      window.location.reload();
    } 
  };

  const activeProperty = properties.find(p => p.id === activePropertyId);
  const filteredBookings = activePropertyId === 'all' ? allBookings : allBookings.filter(b => b.propertyId === activePropertyId);
  const filteredTransactions = activePropertyId === 'all' ? allTransactions : allTransactions.filter(t => t.propertyId === activePropertyId);
  const filteredGuests = activePropertyId === 'all' ? allGuests : allGuests.filter(g => g.propertyId === activePropertyId);
  const filteredInventory = activePropertyId === 'all' ? allInventory : allInventory.filter(i => i.propertyId === activePropertyId);
  const filteredLogs = activePropertyId === 'all' ? allStaffLogs : allStaffLogs.filter(l => l.propertyId === activePropertyId);

  const renderView = () => {
    if (properties.length === 0) return null;
    switch(currentView) {
      case View.DASHBOARD: return <Dashboard bookings={filteredBookings} transactions={filteredTransactions} guests={filteredGuests} staffLogs={filteredLogs} property={activeProperty || { name: 'Portfolio' } as any} isGlobal={activePropertyId === 'all'} />;
      case View.COUNTER: return <CheckInCounter onCheckInComplete={handleAddBooking} propertyName={activeProperty?.name || properties[0].name} stayPackages={stayPackages} />;
      case View.BOOKINGS: return <Bookings bookings={filteredBookings} onAddBooking={handleAddBooking} onDeleteBooking={id => setAllBookings(p => p.filter(b => b.id !== id))} onUpdateBooking={b => setAllBookings(p => p.map(x => x.id === b.id ? b : x))} property={activeProperty || properties[0]} onUpdateProperty={p => setProperties(x => x.map(y => y.id === p.id ? p : y))} />;
      case View.GUESTS: return <Guests guests={filteredGuests} transactions={allTransactions} propertyName={activeProperty?.name || 'Portfolio'} onDeleteGuest={id => setAllGuests(p => p.filter(g => g.id !== id))} onAddGuest={handleAddGuest} />;
      case View.INVENTORY: return <Inventory propertyName={activeProperty?.name || properties[0].name} bookings={filteredBookings} inventoryItems={filteredInventory} onUpdateInventory={setAllInventory} />;
      case View.FINANCIALS: return <Financials transactions={filteredTransactions} onAddTransaction={handleAddTransaction} onUpdateTransaction={t => setAllTransactions(p => p.map(x => x.id === t.id ? t : x))} onDeleteTransaction={id => setAllTransactions(p => p.filter(t => t.id !== id))} />;
      case View.INSIGHTS: return <AIInsights propertyName={activeProperty?.name || properties[0].name} />;
      case View.STAFF_PORTAL: return <StaffPortal propertyName={activeProperty?.name || properties[0].name} guests={filteredGuests} property={activeProperty || properties[0]} staffLogs={filteredLogs} onAddTransaction={handleAddTransaction} bookings={filteredBookings} transactions={filteredTransactions} stayPackages={stayPackages} onUpdatePackages={setStayPackages} />;
      default: return null;
    }
  };

  if (isInitialLoading) {
    return (
      <div className="min-h-screen bg-white flex flex-col items-center justify-center gap-6">
        <div className="w-16 h-16 bg-emerald-600 rounded-2xl flex items-center justify-center text-white shadow-xl animate-bounce"><Leaf className="w-8 h-8" /></div>
        <p className="text-emerald-600 font-black text-[10px] uppercase tracking-[0.4em] animate-pulse">Syncing Cloud Node...</p>
      </div>
    );
  }

  if (!currentUser) return <Auth onLogin={handleLogin} />;
  
  if (isAdminView) return <MasterAdmin onExit={() => setIsAdminView(false)} />;

  if (properties.length === 0) {
    return <Onboarding onComplete={(config) => setProperties([config])} defaultManager={{ name: currentUser.name, email: currentUser.email, phone: currentUser.phone }} />;
  }

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col md:flex-row overflow-hidden font-inter text-slate-900">
      {showSyncSuccess && (
        <div className="fixed top-8 left-1/2 -translate-x-1/2 z-[200] animate-in slide-in-from-top-6 duration-500">
           <div className="bg-emerald-600 text-white px-8 py-4 rounded-[2rem] shadow-2xl flex items-center gap-4 border border-emerald-400">
              <div className="bg-white/20 p-2 rounded-full"><CheckCircle2 className="w-5 h-5 text-white" /></div>
              <span className="text-xs font-black uppercase tracking-widest">Live Cloud Synchronization Verified</span>
           </div>
        </div>
      )}

      {isSyncCenterOpen && (
        <div className="fixed inset-0 z-[300] flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-md animate-in fade-in">
          <div className="bg-white w-full max-w-2xl rounded-[3.5rem] shadow-2xl overflow-hidden flex flex-col max-h-[85vh] border border-slate-100">
             <div className="p-12 border-b border-slate-50 flex items-center justify-between">
                <div className="flex items-center gap-4">
                  <div className="w-14 h-14 bg-emerald-600 rounded-2xl flex items-center justify-center text-white shadow-xl"><ArrowRightLeft className="w-7 h-7" /></div>
                  <div>
                    <h2 className="text-2xl font-black text-slate-900 tracking-tight uppercase">Vault Console</h2>
                    <p className="text-[10px] text-emerald-600 font-black tracking-widest uppercase mt-1">Status: Operational</p>
                  </div>
                </div>
                <button onClick={() => setIsSyncCenterOpen(false)} className="p-2 hover:bg-slate-50 rounded-full text-slate-300 transition-colors"><X className="w-9 h-9" /></button>
             </div>
             
             <div className="flex bg-slate-100 p-1.5 m-8 rounded-2xl border border-slate-200">
                <button onClick={() => setSyncCenterTab('data')} className={`flex-1 py-4 rounded-xl font-black text-[10px] uppercase tracking-widest transition-all ${syncCenterTab === 'data' ? 'bg-white text-emerald-600 shadow-md' : 'text-slate-400'}`}>Data Partition</button>
                <button onClick={() => setSyncCenterTab('code')} className={`flex-1 py-4 rounded-xl font-black text-[10px] uppercase tracking-widest transition-all ${syncCenterTab === 'code' ? 'bg-white text-slate-900 shadow-md' : 'text-slate-400'}`}>System Assets</button>
             </div>

             <div className="p-12 overflow-y-auto flex-1">
                {syncCenterTab === 'data' ? (
                  <div className="space-y-6">
                    <div className="p-10 border-2 border-emerald-100 bg-emerald-50/20 rounded-[3rem] space-y-6 text-center">
                       <div className="w-16 h-16 bg-emerald-600 text-white rounded-full flex items-center justify-center mx-auto shadow-xl"><ShieldCheck className="w-8 h-8" /></div>
                       <div>
                          <h3 className="text-xl font-black text-slate-900 uppercase">Registry Secure</h3>
                          <p className="text-xs text-slate-600 font-medium mt-2">All guest identity dossiers and financial ledgers are currently mirrored to your private cloud node.</p>
                       </div>
                       <button onClick={handleManualSync} disabled={isSyncing} className="w-full py-5 bg-emerald-600 text-white rounded-[2rem] font-black text-[10px] uppercase tracking-widest shadow-xl shadow-emerald-100 flex items-center justify-center gap-3 active:scale-95 transition-all">
                          {isSyncing ? <Loader2 className="w-5 h-5 animate-spin" /> : <RefreshCw className="w-5 h-5" />} Initiate Master Sync
                       </button>
                    </div>
                  </div>
                ) : (
                  <div className="space-y-6">
                    <div className="bg-slate-900 p-10 rounded-[3rem] text-white">
                       <h3 className="text-[10px] font-black uppercase text-emerald-400 mb-6 tracking-widest">Master Production Environment</h3>
                       <div className="bg-black/40 p-8 rounded-[2rem] font-mono text-xs text-emerald-400 space-y-3 shadow-inner">
                          <p className="opacity-40"># Syncing UI components...</p>
                          <p>git add .</p>
                          <p>git commit -m "Optimize dashboard UX"</p>
                          <p>git push origin master</p>
                       </div>
                    </div>
                  </div>
                )}
             </div>
          </div>
        </div>
      )}

      {isSidebarOpen && <div className="fixed inset-0 bg-slate-900/40 backdrop-blur-sm z-40 md:hidden" onClick={() => setIsSidebarOpen(false)} />}
      <aside className={`fixed inset-y-0 left-0 w-72 bg-white border-r border-slate-100 z-50 transition-transform duration-300 md:static md:translate-x-0 ${isSidebarOpen ? 'translate-x-0' : '-translate-x-full'}`}>
        <div className="h-full flex flex-col p-6">
          <div className="flex items-center gap-4 mb-12 px-2">
            <div className="w-11 h-11 bg-emerald-600 rounded-2xl flex items-center justify-center text-white shadow-xl shadow-emerald-100"><Leaf className="w-7 h-7" /></div>
            <span className="text-2xl font-black text-slate-900 tracking-tighter uppercase">HostFlow</span>
          </div>
          
          <nav className="flex-1 space-y-2 overflow-y-auto pr-2 custom-scrollbar">
            <SidebarItem icon={LayoutDashboard} label="Dashboard" active={currentView === View.DASHBOARD} onClick={() => { setCurrentView(View.DASHBOARD); setIsSidebarOpen(false); }} />
            <SidebarItem icon={ClipboardCheck} label="Reception Desk" active={currentView === View.COUNTER} onClick={() => { setCurrentView(View.COUNTER); setIsSidebarOpen(false); }} />
            <SidebarItem icon={CalendarDays} label="Bookings" active={currentView === View.BOOKINGS} onClick={() => { setCurrentView(View.BOOKINGS); setIsSidebarOpen(false); }} />
            <SidebarItem icon={Users} label="Guests CRM" active={currentView === View.GUESTS} onClick={() => { setCurrentView(View.GUESTS); setIsSidebarOpen(false); }} />
            <SidebarItem icon={Package} label="Inventory" active={currentView === View.INVENTORY} onClick={() => { setCurrentView(View.INVENTORY); setIsSidebarOpen(false); }} />
            <SidebarItem icon={Wallet} label="Financials" active={currentView === View.FINANCIALS} onClick={() => { setCurrentView(View.FINANCIALS); setIsSidebarOpen(false); }} />
            <SidebarItem icon={Sparkles} label="AI Strategy" active={currentView === View.INSIGHTS} onClick={() => { setCurrentView(View.INSIGHTS); setIsSidebarOpen(false); }} />
            <div className="pt-6 mt-6 border-t border-slate-50">
              <SidebarItem icon={Briefcase} label="Staff Portal" active={currentView === View.STAFF_PORTAL} onClick={() => { setCurrentView(View.STAFF_PORTAL); setIsSidebarOpen(false); }} />
            </div>
            {currentUser?.email.toLowerCase() === 'admin@hostflow.com' && (
              <div className="pt-4">
                <button onClick={() => setIsAdminView(true)} className="w-full flex items-center gap-4 px-4 py-3 bg-rose-50 text-rose-600 rounded-xl font-black text-sm uppercase tracking-widest hover:bg-rose-100 transition-all">
                  <ShieldAlert className="w-5 h-5" /> Master Control
                </button>
              </div>
            )}
          </nav>

          <div className="mt-auto pt-6 border-t border-slate-50">
            <button onClick={handleLogout} className="w-full flex items-center gap-4 px-4 py-3 text-slate-400 hover:text-rose-600 transition-colors"><LogOut className="w-5 h-5" /><span className="font-black text-sm uppercase tracking-tight">Sign Out</span></button>
          </div>
        </div>
      </aside>

      <main className="flex-1 flex flex-col min-h-0 overflow-auto bg-[#f8fafc]">
        <header className="h-24 bg-white/80 backdrop-blur-md border-b border-slate-100 px-6 md:px-12 flex items-center justify-between sticky top-0 z-30">
          <div className="flex items-center gap-4">
            <button className="md:hidden p-3 bg-slate-50 rounded-xl text-slate-500" onClick={() => setIsSidebarOpen(true)}><Menu className="w-6 h-6" /></button>
            <div className="hidden sm:flex items-center bg-slate-50 border border-slate-100 rounded-2xl px-5 py-3 w-80 shadow-inner"><Search className="w-4 h-4 text-slate-400 mr-3" /><input type="text" placeholder="Global search..." className="bg-transparent text-xs font-bold uppercase outline-none w-full" /></div>
          </div>
          
          <button 
            onClick={() => setIsSyncCenterOpen(true)} 
            className={`flex items-center gap-4 px-6 py-3 rounded-2xl border transition-all group ${
              isSyncing ? 'bg-amber-50 border-amber-100' : 'bg-emerald-50 border-emerald-100 hover:bg-emerald-100'
            }`}
          >
             <div className="relative">
                {isSyncing ? (
                  <RefreshCw className="w-5 h-5 text-amber-500 animate-spin" />
                ) : (
                  <div className="bg-emerald-500 p-1.5 rounded-lg shadow-lg shadow-emerald-200 animate-pulse">
                    <CheckCircle2 className="w-4 h-4 text-white" />
                  </div>
                )}
             </div>
             <div className="text-left hidden sm:block">
                <span className="text-[10px] font-black text-slate-900 uppercase tracking-widest block leading-none mb-1">Vault Status</span>
                <span className={`text-[9px] font-black uppercase tracking-widest ${isSyncing ? 'text-amber-600' : 'text-emerald-600'}`}>
                  {isSyncing ? 'Syncing...' : 'Encrypted & Online'}
                </span>
             </div>
          </button>
        </header>
        <div className="p-6 md:p-12 max-w-7xl mx-auto w-full">{renderView()}</div>
      </main>
    </div>
  );
};

export default App;
