import React, { useState, useEffect } from 'react';
import { 
  ShoppingCart, 
  Plus, 
  Search, 
  Clock, 
  CheckCircle2, 
  XCircle, 
  X, 
  Trash2, 
  ChevronRight,
  Package,
  User,
  DollarSign
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { cn } from '../lib/utils';
import { storeService } from '../services/storeService';
import { Order, OrderStatus, Product, Customer, OrderItem } from '../types';

export default function Orders() {
  const [orders, setOrders] = useState<Order[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [loading, setLoading] = useState(true);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [orderError, setOrderError] = useState<string | null>(null);
  
  const [selectedCustomerId, setSelectedCustomerId] = useState('');
  const [selectedItems, setSelectedItems] = useState<OrderItem[]>([]);
  const [searchTerm, setSearchTerm] = useState('');

  const [isDeletingId, setIsDeletingId] = useState<string | null>(null);

  const handleDelete = async (id: string) => {
    try {
      await storeService.deleteOrder(id);
      setIsDeletingId(null);
      loadData();
    } catch (err: any) {
      alert(err.message || "Erro ao eliminar encomenda.");
      setIsDeletingId(null);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  async function loadData() {
    const [o, p, c] = await Promise.all([
      storeService.getOrders(),
      storeService.getProducts(),
      storeService.getCustomers()
    ]);
    setOrders(o);
    setProducts(p.filter(prod => prod.stock > 0));
    setCustomers(c);
    setLoading(false);
  }

  const handleCreateOrder = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedCustomerId || selectedItems.length === 0) return;
    setOrderError(null);

    const customer = customers.find(c => c.id === selectedCustomerId);
    const totalAmount = selectedItems.reduce((sum, item) => sum + (item.price * item.quantity), 0);

    try {
      await storeService.createOrder({
        customerId: selectedCustomerId,
        customerName: customer?.name || 'Cliente Desconhecido',
        items: selectedItems,
        totalAmount,
        status: OrderStatus.PENDING
      });

      setIsModalOpen(false);
      resetForm();
      loadData();
    } catch (err: any) {
      setOrderError(err.message || "Erro ao criar encomenda. Verifique o stock.");
    }
  };

  const addItem = (product: Product) => {
    const existing = selectedItems.find(i => i.productId === product.id);
    if (existing) {
      if (existing.quantity >= product.stock) return;
      setSelectedItems(selectedItems.map(i => 
        i.productId === product.id ? { ...i, quantity: i.quantity + 1 } : i
      ));
    } else {
      setSelectedItems([...selectedItems, {
        productId: product.id,
        productName: product.name,
        quantity: 1,
        price: product.price
      }]);
    }
  };

  const removeItem = (productId: string) => {
    setSelectedItems(selectedItems.filter(i => i.productId !== productId));
  };

  const resetForm = () => {
    setSelectedCustomerId('');
    setSelectedItems([]);
    setOrderError(null);
  };

  const updateStatus = async (id: string, status: OrderStatus) => {
    await storeService.updateOrderStatus(id, status);
    loadData();
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row gap-4 items-center justify-between">
        <div className="relative w-full md:w-96">
          <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400" />
          <input 
            type="text" 
            placeholder="Pesquisar encomendas por cliente..." 
            className="w-full pl-12 pr-4 py-3 bg-white border border-gray-100 rounded-2xl shadow-sm focus:outline-none focus:ring-2 focus:ring-emerald-500"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
          />
        </div>
        <button 
          onClick={() => setIsModalOpen(true)}
          className="w-full md:w-auto px-6 py-3 bg-emerald-600 text-white rounded-2xl shadow-sm hover:bg-emerald-700 flex items-center justify-center gap-2 font-semibold"
        >
          <Plus className="w-5 h-5" />
          Nova Encomenda
        </button>
      </div>

      <div className="grid grid-cols-1 gap-4">
        {orders.map((o) => (
          <div key={o.id} className="bg-white p-6 rounded-3xl border border-gray-100 shadow-sm hover:shadow-md transition-all">
            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6">
              <div className="flex items-start gap-4">
                <div className={cn(
                  "w-12 h-12 rounded-2xl flex items-center justify-center",
                  o.status === OrderStatus.PENDING ? "bg-amber-100 text-amber-600" :
                  o.status === OrderStatus.DELIVERED ? "bg-emerald-100 text-emerald-600" :
                  "bg-red-100 text-red-600"
                )}>
                  <ShoppingCart className="w-6 h-6" />
                </div>
                <div>
                  <h3 className="font-bold text-lg">{o.customerName}</h3>
                  <div className="flex items-center gap-3 text-sm text-gray-400 mt-1">
                    <span className="flex items-center gap-1">
                      <Clock className="w-4 h-4" />
                      {new Date(o.orderDate.toDate()).toLocaleDateString()}
                    </span>
                    <span>•</span>
                    <span>{o.items.length} itens</span>
                    <span>•</span>
                    <span className="font-bold text-gray-900">{o.totalAmount.toFixed(2)} KZ</span>
                  </div>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2 lg:justify-end">
                {o.status === OrderStatus.PENDING && (
                  <>
                    <button 
                      onClick={() => updateStatus(o.id, OrderStatus.DELIVERED)}
                      className="px-4 py-2 bg-emerald-50 text-emerald-600 rounded-xl hover:bg-emerald-100 flex items-center gap-2 text-sm font-bold"
                    >
                      <CheckCircle2 className="w-4 h-4" />
                      Marcar como Entregue
                    </button>
                    <button 
                      onClick={() => updateStatus(o.id, OrderStatus.CANCELLED)}
                      className="px-4 py-2 bg-red-50 text-red-600 rounded-xl hover:bg-red-100 flex items-center gap-2 text-sm font-bold"
                    >
                      <XCircle className="w-4 h-4" />
                      Cancelar
                    </button>
                  </>
                )}
                {o.status !== OrderStatus.PENDING && (
                  <span className={cn(
                    "px-4 py-2 rounded-xl text-sm font-bold",
                    o.status === OrderStatus.DELIVERED ? "bg-emerald-100 text-emerald-600" : "bg-red-100 text-red-600"
                  )}>
                    {o.status === OrderStatus.DELIVERED ? 'Entregue' : 'Cancelada'}
                  </span>
                )}
                {isDeletingId === o.id ? (
                  <div className="flex items-center gap-2">
                    <button 
                      onClick={() => handleDelete(o.id)}
                      className="px-3 py-1 bg-red-600 text-white rounded-lg text-xs font-bold"
                    >
                      Apagar
                    </button>
                    <button 
                      onClick={() => setIsDeletingId(null)}
                      className="px-3 py-1 bg-gray-200 text-gray-700 rounded-lg text-xs font-bold"
                    >
                      X
                    </button>
                  </div>
                ) : (
                  <button 
                    onClick={() => setIsDeletingId(o.id)}
                    className="p-2 text-gray-400 hover:text-red-500 hover:bg-red-50 rounded-lg transition-colors border border-transparent hover:border-red-100"
                    title="Eliminar Encomenda"
                  >
                    <Trash2 className="w-5 h-5" />
                  </button>
                )}
              </div>
            </div>
            
            {/* Items display */}
            <div className="mt-6 pt-6 border-t border-gray-50 flex flex-wrap gap-2">
              {o.items.map((item, i) => (
                <span key={i} className="px-3 py-1 bg-gray-50 text-gray-500 rounded-lg text-xs font-medium">
                  {item.quantity}x {item.productName}
                </span>
              ))}
            </div>
          </div>
        ))}
      </div>

      <AnimatePresence>
        {isModalOpen && (
          <div className="fixed inset-0 z-[60] flex items-center justify-center p-4">
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setIsModalOpen(false)}
              className="absolute inset-0 bg-black/40 backdrop-blur-sm"
            />
            <motion.div 
              initial={{ scale: 0.9, opacity: 0, y: 20 }}
              animate={{ scale: 1, opacity: 1, y: 0 }}
              exit={{ scale: 0.9, opacity: 0, y: 20 }}
              className="relative w-full max-w-4xl bg-white rounded-3xl shadow-2xl overflow-hidden flex flex-col md:flex-row h-[80vh]"
            >
              <div className="flex-1 p-8 border-r border-gray-100 overflow-y-auto">
                <div className="flex items-center justify-between mb-8">
                  <h2 className="text-2xl font-bold">Nova Encomenda</h2>
                  <button onClick={() => setIsModalOpen(false)} className="md:hidden p-2 hover:bg-gray-100 rounded-full">
                    <X className="w-6 h-6" />
                  </button>
                </div>

                <div className="space-y-6">
                  <div className="space-y-2">
                    <label className="text-sm font-semibold text-gray-600">Selecionar Cliente</label>
                    <select 
                      className="w-full px-4 py-3 bg-gray-50 border-none rounded-xl focus:ring-2 focus:ring-emerald-500"
                      value={selectedCustomerId}
                      onChange={(e) => setSelectedCustomerId(e.target.value)}
                    >
                      <option value="">Escolha um cliente...</option>
                      {customers.map(c => (
                        <option key={c.id} value={c.id}>{c.name}</option>
                      ))}
                    </select>
                  </div>

                  <div className="space-y-2">
                    <label className="text-sm font-semibold text-gray-600">Adicionar Produtos</label>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      {products.map(p => (
                        <button
                          key={p.id}
                          onClick={() => addItem(p)}
                          className="flex items-center gap-3 p-3 bg-gray-50 rounded-xl hover:bg-emerald-50 border border-transparent hover:border-emerald-200 transition-all text-left"
                        >
                          <div className="w-10 h-10 bg-white rounded-lg flex items-center justify-center flex-shrink-0">
                            <Package className="w-5 h-5 text-gray-400" />
                          </div>
                          <div className="flex-1 min-w-0">
                            <p className="text-sm font-bold truncate">{p.name}</p>
                            <p className="text-xs text-gray-400">{p.price} KZ • {p.stock} un</p>
                          </div>
                          <Plus className="w-4 h-4 text-emerald-600" />
                        </button>
                      ))}
                    </div>
                  </div>
                </div>
              </div>

              <div className="w-full md:w-80 bg-gray-50 p-8 flex flex-col">
                <h3 className="font-bold text-lg mb-6 flex items-center gap-2">
                  <ShoppingCart className="w-5 h-5" />
                  Carrinho
                </h3>

                <div className="flex-1 overflow-y-auto space-y-3 mb-6">
                  {selectedItems.length === 0 ? (
                    <div className="text-center py-10">
                      <Package className="w-10 h-10 text-gray-200 mx-auto mb-2" />
                      <p className="text-xs text-gray-400">Nenhum item selecionado</p>
                    </div>
                  ) : (
                    selectedItems.map((item, idx) => (
                      <div key={idx} className="bg-white p-3 rounded-xl flex items-center justify-between gap-3 shadow-sm">
                        <div className="flex-1 min-w-0">
                          <p className="text-sm font-bold truncate">{item.productName}</p>
                          <p className="text-xs text-emerald-600 font-medium">{item.quantity}x {item.price} KZ</p>
                        </div>
                        <button 
                          onClick={() => removeItem(item.productId)}
                          className="p-1.5 text-red-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    ))
                  )}
                </div>

                <div className="space-y-4">
                  <AnimatePresence>
                    {orderError && (
                      <motion.div 
                        initial={{ opacity: 0, height: 0 }}
                        animate={{ opacity: 1, height: 'auto' }}
                        exit={{ opacity: 0, height: 0 }}
                        className="p-3 bg-red-50 border border-red-100 text-red-600 text-xs rounded-xl"
                      >
                        {orderError}
                      </motion.div>
                    )}
                  </AnimatePresence>
                  
                  <div className="flex items-center justify-between py-4 border-y border-gray-200">
                    <span className="font-semibold text-gray-500 uppercase tracking-wider text-xs">Total</span>
                    <span className="text-2xl font-bold">{selectedItems.reduce((s, i) => s + (i.price * i.quantity), 0).toFixed(2)} KZ</span>
                  </div>
                  <button 
                    onClick={handleCreateOrder}
                    disabled={!selectedCustomerId || selectedItems.length === 0}
                    className="w-full py-4 bg-emerald-600 text-white rounded-xl font-bold shadow-xl shadow-emerald-100 hover:bg-emerald-700 disabled:opacity-50 disabled:shadow-none transition-all"
                  >
                    Finalizar Encomenda
                  </button>
                </div>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}
