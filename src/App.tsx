import React, { useState, useEffect } from 'react';
import { auth, signIn, signOut } from './lib/firebase';
import { onAuthStateChanged, User } from 'firebase/auth';
import { 
  BarChart3, 
  Package, 
  Users, 
  ShoppingCart, 
  Bell, 
  LogOut, 
  Plus, 
  TrendingUp, 
  TrendingDown,
  Clock,
  CheckCircle2,
  AlertCircle,
  Menu,
  X,
  History,
  DollarSign,
  Search,
  Filter,
  WifiOff
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { cn } from './lib/utils';

// Components
import Dashboard from './components/Dashboard';
import Products from './components/Products';
import Customers from './components/Customers';
import Orders from './components/Orders';

type View = 'dashboard' | 'products' | 'customers' | 'orders';

export default function App() {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const [isLoggingIn, setIsLoggingIn] = useState(false);
  const [loginError, setLoginError] = useState<string | null>(null);
  const [activeView, setActiveView] = useState<View>('dashboard');
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [isOnline, setIsOnline] = useState(navigator.onLine);

  useEffect(() => {
    const handleOnline = () => setIsOnline(true);
    const handleOffline = () => setIsOnline(false);

    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);

    const unsubscribe = onAuthStateChanged(auth, (u) => {
      setUser(u);
      setLoading(false);
      if (u) {
        setIsLoggingIn(false);
        setLoginError(null);
      }
    });
    return () => unsubscribe();
  }, []);

  const handleLogin = async () => {
    try {
      setIsLoggingIn(true);
      setLoginError(null);
      await signIn();
    } catch (error: any) {
      setLoginError(error.message || 'Erro ao entrar. Tente novamente.');
      setIsLoggingIn(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-[#F5F5F0] flex items-center justify-center">
        <div className="w-12 h-12 border-4 border-emerald-600 border-t-transparent rounded-full animate-spin"></div>
      </div>
    );
  }

  if (!user) {
    return (
      <div className="min-h-screen bg-[#F5F5F0] flex flex-col items-center justify-center p-4">
        <motion.div 
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="bg-white p-8 rounded-3xl shadow-xl max-w-md w-full text-center"
        >
          <div className="w-20 h-20 bg-emerald-100 rounded-2xl flex items-center justify-center mx-auto mb-6">
            <BarChart3 className="w-10 h-10 text-emerald-600" />
          </div>
          <h1 className="text-3xl font-bold text-gray-900 mb-2">StockFlow</h1>
          <p className="text-gray-500 mb-8">Gestão inteligente para o seu negócio.</p>
          
          <AnimatePresence>
            {loginError && (
              <motion.div 
                initial={{ opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: 'auto' }}
                exit={{ opacity: 0, height: 0 }}
                className="mb-6 p-4 bg-red-50 text-red-600 text-sm rounded-xl border border-red-100"
              >
                {loginError}
              </motion.div>
            )}
          </AnimatePresence>

          <button 
            onClick={handleLogin}
            disabled={isLoggingIn}
            className="w-full bg-emerald-600 text-white py-4 rounded-xl font-semibold hover:bg-emerald-700 transition-colors flex items-center justify-center gap-3 disabled:opacity-50"
          >
            {isLoggingIn ? (
              <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
            ) : (
              <Users className="w-5 h-5" />
            )}
            {isLoggingIn ? 'A entrar...' : 'Entrar com Google'}
          </button>

          {loginError && loginError.includes('novo separador') && (
            <p className="mt-4 text-xs text-gray-400">
              Dica: Clique no botão no canto superior direito para abrir em nova janela.
            </p>
          )}
        </motion.div>
      </div>
    );
  }

  const navItems = [
    { id: 'dashboard', label: 'Monitor', icon: BarChart3 },
    { id: 'products', label: 'Stock', icon: Package },
    { id: 'orders', label: 'Encomendas', icon: ShoppingCart },
    { id: 'customers', label: 'Clientes', icon: Users },
  ];

  return (
    <div className="min-h-screen bg-[#F5F5F0] text-gray-900 font-sans">
      {/* Sidebar Mobile Overlay */}
      <AnimatePresence>
        {sidebarOpen && (
          <motion.div 
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setSidebarOpen(false)}
            className="fixed inset-0 bg-black/50 backdrop-blur-sm z-50 lg:hidden"
          />
        )}
      </AnimatePresence>

      {/* Sidebar (Tablet/Desktop) */}
      <aside className={cn(
        "fixed inset-y-0 left-0 w-72 bg-white border-r border-gray-200 z-[60] transition-transform duration-300 transform lg:translate-x-0",
        sidebarOpen ? "translate-x-0" : "-translate-x-full"
      )}>
        <div className="p-8">
          <div className="flex items-center gap-3 mb-10">
            <div className="w-10 h-10 bg-emerald-600 rounded-xl flex items-center justify-center">
              <BarChart3 className="w-6 h-6 text-white" />
            </div>
            <span className="text-xl font-bold tracking-tight">StockFlow</span>
          </div>

          <nav className="space-y-2">
            {navItems.map((item) => (
              <button
                key={item.id}
                onClick={() => {
                  setActiveView(item.id as View);
                  setSidebarOpen(false);
                }}
                className={cn(
                  "w-full flex items-center gap-3 px-4 py-3 rounded-xl transition-all duration-200 group",
                  activeView === item.id 
                    ? "bg-emerald-50 text-emerald-700 font-semibold shadow-sm" 
                    : "text-gray-500 hover:bg-gray-50 hover:text-gray-700"
                )}
              >
                <item.icon className={cn(
                  "w-5 h-5",
                  activeView === item.id ? "text-emerald-600" : "text-gray-400 group-hover:text-gray-600"
                )} />
                {item.label}
              </button>
            ))}
          </nav>
        </div>

        <div className="absolute bottom-0 left-0 right-0 p-8">
          {!isOnline && (
            <div className="mb-4 p-3 bg-amber-50 text-amber-600 text-xs font-bold rounded-xl flex items-center justify-center gap-2 border border-amber-100 animate-pulse">
              <WifiOff className="w-4 h-4" />
              MODO OFFLINE
            </div>
          )}
          <div className="flex items-center gap-3 p-3 bg-gray-50 rounded-2xl mb-4">
            <img 
              src={user.photoURL || `https://ui-avatars.com/api/?name=${user.displayName}`} 
              className="w-10 h-10 rounded-full border-2 border-white shadow-sm"
              alt="Avatar"
              referrerPolicy="no-referrer"
            />
            <div className="flex-1 min-w-0">
              <p className="text-sm font-semibold truncate">{user.displayName}</p>
              <p className="text-xs text-gray-500 truncate">{user.email}</p>
            </div>
          </div>
          <button 
            onClick={signOut}
            className="w-full flex items-center gap-3 px-4 py-3 text-red-500 hover:bg-red-50 rounded-xl transition-colors"
          >
            <LogOut className="w-5 h-5" />
            Sair
          </button>
        </div>
      </aside>

      {/* Main Content */}
      <main className="lg:ml-72 min-h-screen pb-24 lg:pb-10 p-4 lg:p-10">
        <header className="flex items-center justify-between mb-8 sticky top-0 bg-[#F5F5F0]/80 backdrop-blur-md z-30 pt-2 pb-4">
          <div className="flex items-center gap-4">
            <button 
              onClick={() => setSidebarOpen(true)}
              className="lg:hidden p-2 bg-white rounded-xl shadow-sm text-gray-600 active:scale-95 transition-transform"
            >
              <Menu className="w-6 h-6" />
            </button>
            <div>
              <h1 className="text-2xl font-bold text-gray-900 tracking-tight">
                {navItems.find(i => i.id === activeView)?.label}
              </h1>
              <p className="text-xs font-medium text-gray-400 uppercase tracking-widest">
                {new Date().toLocaleDateString('pt-PT', { weekday: 'short', day: 'numeric', month: 'short' })}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3">
            {!isOnline && (
              <span className="flex items-center gap-2 px-3 py-1 bg-amber-100 text-amber-700 text-[10px] font-bold rounded-full uppercase tracking-tighter">
                <WifiOff className="w-3 h-3" />
                Offline
              </span>
            )}
            <div className="relative">
              <button className="p-3 bg-white hover:bg-gray-50 rounded-xl shadow-sm relative group active:scale-95 transition-transform">
                <Bell className="w-5 h-5 text-gray-600 group-hover:text-emerald-600" />
                <span className="absolute top-2 right-2 w-2 h-2 bg-red-500 rounded-full border-2 border-white"></span>
              </button>
            </div>
          </div>
        </header>

        <section className="relative">
          <AnimatePresence mode="wait">
            <motion.div
              key={activeView}
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -20 }}
              transition={{ duration: 0.2, ease: "easeOut" }}
            >
              {activeView === 'dashboard' && <Dashboard />}
              {activeView === 'products' && <Products />}
              {activeView === 'customers' && <Customers />}
              {activeView === 'orders' && <Orders />}
            </motion.div>
          </AnimatePresence>
        </section>
      </main>

      {/* Bottom Navigation (Mobile Only) */}
      <nav className="lg:hidden fixed bottom-0 left-0 right-0 bg-white border-t border-gray-100 px-6 py-3 pb-8 z-40 flex items-center justify-between shadow-[0_-5px_15px_rgba(0,0,0,0.03)] backdrop-blur-lg bg-white/90">
        {navItems.map((item) => (
          <button
            key={item.id}
            onClick={() => setActiveView(item.id as View)}
            className={cn(
              "flex flex-col items-center gap-1 transition-all duration-300 relative",
              activeView === item.id ? "text-emerald-600 scale-110" : "text-gray-400"
            )}
          >
            <item.icon className={cn(
              "w-6 h-6",
              activeView === item.id ? "fill-emerald-50" : ""
            )} />
            <span className="text-[10px] font-bold uppercase tracking-tighter">{item.label}</span>
            {activeView === item.id && (
              <motion.div 
                layoutId="navTab"
                className="absolute -top-3 left-1/2 -translate-x-1/2 w-1 h-1 bg-emerald-600 rounded-full"
              />
            )}
          </button>
        ))}
      </nav>
    </div>
  );
}
