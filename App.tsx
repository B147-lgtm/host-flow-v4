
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
  X, 
  Briefcase, 
  Leaf, 
  Bell,
  CheckCircle2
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
import { Booking, Transaction, Guest, StaffLog, PropertyConfig, InventoryItem, User, StayPackage } from './types';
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

const STORAGE_KEY_SESSION = 'hf_session_v22';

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
  const [userEmail, setUserEmail] = useState<string | null>(null);
  const [userPassword, setUserPassword] = useState<string | null>(null);
  const [isInitialLoading, setIsInitialLoading] = useState(true);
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
          const remoteData = await cloudSync.login(email, password);
          if (remoteData?.currentUser) {
            setUserEmail(email);
            setUserPassword(password);
            rehydrateState(remoteData);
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

  const handleLogin = (user: User, email: string, password: string, remoteData: any | null) => {
    setUserEmail(email);
    setUserPassword(password);
    setCurrentUser(user);
    localStorage.setItem(STORAGE_KEY_SESSION, JSON.stringify({ email, password }));
    if (remoteData) {
      rehydrateState(remoteData);
    }
  };

  useEffect(() => { 
    if (userEmail && currentUser && !isInitialLoading) {
      if (syncTimeoutRef.current) window.clearTimeout(syncTimeoutRef.current);
      syncTimeoutRef.current = window.setTimeout(async () => {
        const stateToPersist = {
          currentUser, properties, activePropertyId, allBookings, 
          allTransactions, allGuests, allStaffLogs, allInventory, stayPackages
        };
        await cloudSync.saveData(userEmail, stateToPersist);
      }, 3000);
    }
  }, [properties, activePropertyId, allBookings, allTransactions, allGuests, allStaffLogs, allInventory, stayPackages, userEmail, currentUser, isInitialLoading]);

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
    if (window.confirm("Are you sure you want to log out?")) { 
      localStorage.removeItem(STORAGE_KEY_SESSION);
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
        <p className="text-emerald-600 font-black text-[10px] uppercase tracking-[0.4em] animate-pulse">Initializing Portal...</p>
      </div>
    );
  }

  if (!currentUser) return <Auth onLogin={handleLogin} />;
  
  if (properties.length === 0) {
    return <Onboarding onComplete={(config) => setProperties([config])} defaultManager={{ name: currentUser.name, email: currentUser.email, phone: currentUser.phone }} />;
  }

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col md:flex-row overflow-hidden font-inter text-slate-900">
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
          </nav>

          <div className="mt-auto pt-6 border-t border-slate-50">
            <button onClick={handleLogout} className="w-full flex items-center gap-4 px-4 py-3 text-slate-400 hover:text-rose-600 transition-colors"><LogOut className="w-5 h-5" /><span className="font-black text-sm uppercase tracking-tight">Log Out</span></button>
          </div>
        </div>
      </aside>

      <main className="flex-1 flex flex-col min-h-0 overflow-auto bg-[#f8fafc]">
        <header className="h-24 bg-white/80 backdrop-blur-md border-b border-slate-100 px-6 md:px-12 flex items-center justify-between sticky top-0 z-30">
          <div className="flex items-center gap-4">
            <button className="md:hidden p-3 bg-slate-50 rounded-xl text-slate-500" onClick={() => setIsSidebarOpen(true)}><Menu className="w-6 h-6" /></button>
            <div className="hidden sm:flex items-center bg-slate-50 border border-slate-100 rounded-2xl px-5 py-3 w-80 shadow-inner"><Search className="w-4 h-4 text-slate-400 mr-3" /><input type="text" placeholder="Search..." className="bg-transparent text-xs font-bold uppercase outline-none w-full" /></div>
          </div>
          
          <div className="flex items-center gap-6">
            <div className="flex items-center gap-3 px-4 py-2 bg-slate-50 rounded-2xl border border-slate-100">
               <div className="w-8 h-8 rounded-xl bg-indigo-500 flex items-center justify-center text-white font-black text-xs uppercase">{currentUser.name.charAt(0)}</div>
               <div className="hidden sm:block">
                  <p className="text-[10px] font-black leading-none mb-1">{currentUser.name}</p>
                  <p className="text-[8px] text-slate-400 font-bold uppercase tracking-widest leading-none">Account Profile</p>
               </div>
            </div>
            <button className="p-3 bg-slate-50 rounded-2xl text-slate-400 relative">
               <Bell className="w-5 h-5" />
               <span className="absolute top-3 right-3 w-2 h-2 bg-rose-500 rounded-full border-2 border-white"></span>
            </button>
          </div>
        </header>
        <div className="p-6 md:p-12 max-w-7xl mx-auto w-full">{renderView()}</div>
      </main>
    </div>
  );
};

export default App;
