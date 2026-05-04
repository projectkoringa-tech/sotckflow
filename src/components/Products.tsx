import React, { useState, useEffect } from 'react';
import { 
  Plus, 
  Search, 
  Filter, 
  Package, 
  MoreVertical, 
  ArrowDownLeft, 
  ArrowUpRight,
  Edit2,
  Trash2,
  X,
  History,
  AlertTriangle
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { cn } from '../lib/utils';
import { storeService } from '../services/storeService';
import { Product, MovementType } from '../types';

export default function Products() {
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isHistoryOpen, setIsHistoryOpen] = useState(false);
  const [selectedProduct, setSelectedProduct] = useState<Product | null>(null);
  const [movementModalOpen, setMovementModalOpen] = useState(false);
  const [movementType, setMovementType] = useState<MovementType>(MovementType.ENTRY);
  const [searchTerm, setSearchTerm] = useState('');

  const [formData, setFormData] = useState({
    name: '',
    price: '',
    stock: '',
    description: '',
    lowStockThreshold: '5',
    category: ''
  });

  const [movementData, setMovementData] = useState({
    quantity: '',
    reason: ''
  });
  const [movementError, setMovementError] = useState<string | null>(null);

  useEffect(() => {
    loadProducts();
  }, []);

  async function loadProducts() {
    const data = await storeService.getProducts();
    setProducts(data);
    setLoading(false);
  }

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    const data = {
      name: formData.name,
      price: Number(formData.price),
      stock: Number(formData.stock),
      description: formData.description,
      lowStockThreshold: Number(formData.lowStockThreshold),
      category: formData.category
    };

    if (selectedProduct) {
      await storeService.updateProduct(selectedProduct.id, data as any);
    } else {
      await storeService.addProduct(data as any);
    }
    
    setIsModalOpen(false);
    loadProducts();
    resetForm();
  };

  const handleMovement = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedProduct) return;
    setMovementError(null);

    const qty = Number(movementData.quantity);
    if (movementType === MovementType.EXIT && qty > selectedProduct.stock) {
      setMovementError("Não pode retirar mais stock do que o disponível.");
      return;
    }

    try {
      await storeService.moveStock(
        selectedProduct.id, 
        qty, 
        movementType, 
        movementData.reason
      );

      setMovementModalOpen(false);
      loadProducts();
      setMovementData({ quantity: '', reason: '' });
    } catch (err: any) {
      setMovementError(err.message || "Erro ao processar movimentação.");
    }
  };

  const resetForm = () => {
    setFormData({ name: '', price: '', stock: '', description: '', lowStockThreshold: '5', category: '' });
    setSelectedProduct(null);
    setMovementError(null);
  };

  const [isDeletingId, setIsDeletingId] = useState<string | null>(null);

  const handleDelete = async (id: string) => {
    try {
      await storeService.deleteProduct(id);
      setIsDeletingId(null);
      loadProducts();
    } catch (err: any) {
      alert(err.message || "Erro ao eliminar produto.");
      setIsDeletingId(null);
    }
  };

  const filteredProducts = products.filter(p => 
    p.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
    p.category?.toLowerCase().includes(searchTerm.toLowerCase())
  );

  return (
    <div className="space-y-6">
      {/* Actions Header */}
      <div className="flex flex-col md:flex-row gap-4 items-center justify-between">
        <div className="relative w-full md:w-96">
          <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400" />
          <input 
            type="text" 
            placeholder="Pesquisar produtos ou categorias..." 
            className="w-full pl-12 pr-4 py-3 bg-white border border-gray-100 rounded-2xl shadow-sm focus:outline-none focus:ring-2 focus:ring-emerald-500 transition-all"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
          />
        </div>
        <div className="flex items-center gap-3 w-full md:w-auto">
          <button className="flex-1 md:flex-none p-3 bg-white border border-gray-100 rounded-2xl shadow-sm hover:bg-gray-50 flex items-center justify-center gap-2">
            <Filter className="w-5 h-5 text-gray-600" />
            <span className="text-sm font-medium">Filtros</span>
          </button>
          <button 
            onClick={() => { resetForm(); setIsModalOpen(true); }}
            className="flex-1 md:flex-none px-6 py-3 bg-emerald-600 text-white rounded-2xl shadow-sm hover:bg-emerald-700 flex items-center justify-center gap-2 font-semibold"
          >
            <Plus className="w-5 h-5" />
            Novo Produto
          </button>
        </div>
      </div>

      {/* Products Table/Grid */}
      <div className="bg-white rounded-3xl shadow-sm border border-gray-100 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left">
            <thead>
              <tr className="bg-gray-50/50">
                <th className="px-8 py-5 text-xs font-bold text-gray-400 uppercase tracking-wider">Produto</th>
                <th className="px-8 py-5 text-xs font-bold text-gray-400 uppercase tracking-wider">Stock</th>
                <th className="px-8 py-5 text-xs font-bold text-gray-400 uppercase tracking-wider">Preço (KZ)</th>
                <th className="px-8 py-5 text-xs font-bold text-gray-400 uppercase tracking-wider">Categoria</th>
                <th className="px-8 py-5 text-xs font-bold text-gray-400 uppercase tracking-wider text-right">Ações</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {filteredProducts.map((p) => (
                <tr key={p.id} className="group hover:bg-emerald-50/10 transition-colors">
                  <td className="px-8 py-6">
                    <div className="flex items-center gap-3">
                      <div className="w-12 h-12 bg-gray-100 rounded-xl flex items-center justify-center text-gray-400 group-hover:bg-emerald-100 group-hover:text-emerald-600 transition-colors">
                        <Package className="w-6 h-6" />
                      </div>
                      <div>
                        <p className="font-bold text-gray-900">{p.name}</p>
                        <p className="text-xs text-gray-400 mt-0.5 truncate max-w-[200px]">{p.description || 'Sem descrição'}</p>
                      </div>
                    </div>
                  </td>
                  <td className="px-8 py-6">
                    <div className="flex items-center gap-2">
                       <span className={cn(
                         "px-3 py-1 rounded-full text-sm font-bold",
                         p.stock <= (p.lowStockThreshold || 5) 
                          ? 'bg-red-100 text-red-600' 
                          : 'bg-emerald-100 text-emerald-600'
                       )}>
                         {p.stock} un
                       </span>
                       {p.stock <= (p.lowStockThreshold || 5) && (
                         <AlertTriangle className="w-4 h-4 text-red-500 animate-pulse" />
                       )}
                    </div>
                  </td>
                  <td className="px-8 py-6">
                    <p className="font-bold text-gray-900">{p.price.toFixed(2)} KZ</p>
                  </td>
                  <td className="px-8 py-6">
                    <span className="px-3 py-1 bg-gray-100 text-gray-600 rounded-full text-xs font-medium">
                      {p.category || 'Geral'}
                    </span>
                  </td>
                  <td className="px-8 py-6 text-right">
                    <div className="flex items-center justify-end gap-2">
                      <button 
                        onClick={() => { resetForm(); setSelectedProduct(p); setMovementType(MovementType.ENTRY); setMovementModalOpen(true); }}
                        className="p-2 text-emerald-600 hover:bg-emerald-100 rounded-lg transition-colors"
                        title="Adicionar Stock"
                      >
                        <ArrowDownLeft className="w-5 h-5" />
                      </button>
                      <button 
                        onClick={() => { resetForm(); setSelectedProduct(p); setMovementType(MovementType.EXIT); setMovementModalOpen(true); }}
                        className="p-2 text-amber-600 hover:bg-amber-100 rounded-lg transition-colors"
                        title="Remover Stock"
                      >
                        <ArrowUpRight className="w-5 h-5" />
                      </button>
                      <button 
                        onClick={() => { setSelectedProduct(p); setFormData({
                          name: p.name,
                          price: p.price.toString(),
                          stock: p.stock.toString(),
                          description: p.description || '',
                          lowStockThreshold: (p.lowStockThreshold || 5).toString(),
                          category: p.category || ''
                        }); setIsModalOpen(true); }}
                        className="p-2 text-blue-600 hover:bg-blue-100 rounded-lg transition-colors"
                      >
                        <Edit2 className="w-5 h-5" />
                      </button>
                      {isDeletingId === p.id ? (
                        <div className="flex items-center gap-1">
                          <button 
                            onClick={() => handleDelete(p.id)}
                            className="p-2 bg-red-600 text-white rounded-lg text-xs font-bold"
                          >
                            Sim
                          </button>
                          <button 
                            onClick={() => setIsDeletingId(null)}
                            className="p-2 bg-gray-200 text-gray-600 rounded-lg text-xs font-bold"
                          >
                            Não
                          </button>
                        </div>
                      ) : (
                        <button 
                          onClick={() => setIsDeletingId(p.id)}
                          className="p-2 text-red-600 hover:bg-red-100 rounded-lg transition-colors"
                          title="Eliminar Produto"
                        >
                          <Trash2 className="w-5 h-5" />
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Add/Edit Modal */}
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
              className="relative w-full max-w-xl bg-white rounded-3xl shadow-2xl p-8"
            >
              <div className="flex items-center justify-between mb-8">
                <h2 className="text-2xl font-bold">{selectedProduct ? 'Editar Produto' : 'Novo Produto'}</h2>
                <button onClick={() => setIsModalOpen(false)} className="p-2 hover:bg-gray-100 rounded-full">
                  <X className="w-6 h-6" />
                </button>
              </div>

              <form onSubmit={handleSave} className="space-y-6">
                <div className="space-y-2">
                  <label className="text-sm font-semibold text-gray-600">Nome do Produto</label>
                  <input 
                    required
                    type="text" 
                    className="w-full px-4 py-3 bg-gray-50 border-none rounded-xl focus:ring-2 focus:ring-emerald-500"
                    placeholder="Ex: Teclado Mecânico RGB"
                    value={formData.name}
                    onChange={(e) => setFormData({...formData, name: e.target.value})}
                  />
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <label className="text-sm font-semibold text-gray-600">Preço (KZ)</label>
                    <input 
                      required
                      type="number" 
                      step="0.01"
                      className="w-full px-4 py-3 bg-gray-50 border-none rounded-xl focus:ring-2 focus:ring-emerald-500"
                      placeholder="0.00"
                      value={formData.price}
                      onChange={(e) => setFormData({...formData, price: e.target.value})}
                    />
                  </div>
                  <div className="space-y-2">
                    <label className="text-sm font-semibold text-gray-600">Stock Inicial</label>
                    <input 
                      required
                      disabled={!!selectedProduct}
                      type="number" 
                      className="w-full px-4 py-3 bg-gray-50 border-none rounded-xl focus:ring-2 focus:ring-emerald-500 disabled:opacity-50"
                      placeholder="0"
                      value={formData.stock}
                      onChange={(e) => setFormData({...formData, stock: e.target.value})}
                    />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <label className="text-sm font-semibold text-gray-600">Categoria</label>
                    <input 
                      type="text" 
                      className="w-full px-4 py-3 bg-gray-50 border-none rounded-xl focus:ring-2 focus:ring-emerald-500"
                      placeholder="Ex: Periféricos"
                      value={formData.category}
                      onChange={(e) => setFormData({...formData, category: e.target.value})}
                    />
                  </div>
                  <div className="space-y-2">
                    <label className="text-sm font-semibold text-gray-600">Limite Stock Baixo</label>
                    <input 
                      type="number" 
                      className="w-full px-4 py-3 bg-gray-50 border-none rounded-xl focus:ring-2 focus:ring-emerald-500"
                      value={formData.lowStockThreshold}
                      onChange={(e) => setFormData({...formData, lowStockThreshold: e.target.value})}
                    />
                  </div>
                </div>

                <div className="space-y-2">
                  <label className="text-sm font-semibold text-gray-600">Descrição</label>
                  <textarea 
                    rows={3}
                    className="w-full px-4 py-3 bg-gray-50 border-none rounded-xl focus:ring-2 focus:ring-emerald-500"
                    placeholder="Detalhes opcionais..."
                    value={formData.description}
                    onChange={(e) => setFormData({...formData, description: e.target.value})}
                  />
                </div>

                <button 
                  type="submit"
                  className="w-full py-4 bg-emerald-600 text-white rounded-xl font-bold shadow-lg shadow-emerald-200 hover:bg-emerald-700 transition-all flex items-center justify-center gap-2"
                >
                  {selectedProduct ? <Edit2 className="w-5 h-5" /> : <Plus className="w-5 h-5" />}
                  {selectedProduct ? 'Atualizar Produto' : 'Adicionar Produto'}
                </button>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Stock Movement Modal */}
      <AnimatePresence>
        {movementModalOpen && (
          <div className="fixed inset-0 z-[60] flex items-center justify-center p-4">
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setMovementModalOpen(false)}
              className="absolute inset-0 bg-black/40 backdrop-blur-sm"
            />
            <motion.div 
              initial={{ scale: 0.9, opacity: 0, y: 20 }}
              animate={{ scale: 1, opacity: 1, y: 0 }}
              exit={{ scale: 0.9, opacity: 0, y: 20 }}
              className="relative w-full max-w-md bg-white rounded-3xl shadow-2xl p-8"
            >
              <div className="flex items-center justify-between mb-6">
                <div>
                  <h2 className="text-2xl font-bold">
                    {movementType === MovementType.ENTRY ? 'Nova Entrada' : 'Nova Saída'}
                  </h2>
                  <p className="text-sm text-gray-500">{selectedProduct?.name}</p>
                </div>
                <button onClick={() => setMovementModalOpen(false)} className="p-2 hover:bg-gray-100 rounded-full">
                  <X className="w-6 h-6" />
                </button>
              </div>

              <AnimatePresence>
                {movementError && (
                  <motion.div 
                    initial={{ opacity: 0, height: 0 }}
                    animate={{ opacity: 1, height: 'auto' }}
                    exit={{ opacity: 0, height: 0 }}
                    className="mb-4 p-3 bg-red-50 border border-red-100 text-red-600 text-sm rounded-xl flex items-center gap-2"
                  >
                    <AlertTriangle className="w-4 h-4 flex-shrink-0" />
                    {movementError}
                  </motion.div>
                )}
              </AnimatePresence>

              <form onSubmit={handleMovement} className="space-y-4">
                <div className="space-y-2">
                  <label className="text-sm font-semibold text-gray-600">Quantidade</label>
                  <input 
                    required
                    type="number" 
                    min="1"
                    max={movementType === MovementType.EXIT ? selectedProduct?.stock : undefined}
                    className="w-full px-4 py-3 bg-gray-50 border-none rounded-xl focus:ring-2 focus:ring-emerald-500"
                    placeholder="0"
                    value={movementData.quantity}
                    onChange={(e) => setMovementData({...movementData, quantity: e.target.value})}
                  />
                </div>
                <div className="space-y-2">
                  <label className="text-sm font-semibold text-gray-600">Motivo</label>
                  <input 
                    required
                    type="text" 
                    className="w-full px-4 py-3 bg-gray-50 border-none rounded-xl focus:ring-2 focus:ring-emerald-500"
                    placeholder={movementType === MovementType.ENTRY ? "Ex: Reposição de Stock" : "Ex: Venda Direta"}
                    value={movementData.reason}
                    onChange={(e) => setMovementData({...movementData, reason: e.target.value})}
                  />
                </div>

                <div className={cn(
                  "p-4 rounded-xl flex items-center gap-3",
                  movementType === MovementType.ENTRY ? "bg-emerald-50 text-emerald-700" : "bg-amber-50 text-amber-700"
                )}>
                  {movementType === MovementType.ENTRY ? <ArrowDownLeft className="w-5 h-5" /> : <ArrowUpRight className="w-5 h-5" />}
                  <div className="text-sm font-medium">
                    O stock passará de <span className="font-bold">{selectedProduct?.stock}</span> para <span className="font-bold">
                      {movementType === MovementType.ENTRY 
                        ? (selectedProduct?.stock || 0) + Number(movementData.quantity || 0)
                        : (selectedProduct?.stock || 0) - Number(movementData.quantity || 0)
                      }
                    </span>
                  </div>
                </div>

                <button 
                  type="submit"
                  className={cn(
                    "w-full py-4 text-white rounded-xl font-bold shadow-lg transition-all",
                    movementType === MovementType.ENTRY 
                      ? "bg-emerald-600 shadow-emerald-200 hover:bg-emerald-700" 
                      : "bg-amber-600 shadow-amber-200 hover:bg-amber-700"
                  )}
                >
                  Confirmar Movimentação
                </button>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}
