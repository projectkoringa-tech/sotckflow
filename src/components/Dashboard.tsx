import React, { useState, useEffect } from 'react';
import { 
  TrendingUp, 
  Package, 
  ShoppingCart, 
  Users, 
  AlertCircle,
  ArrowUpRight,
  ArrowDownRight,
  Clock,
  CheckCircle2
} from 'lucide-react';
import { 
  BarChart, 
  Bar, 
  XAxis, 
  YAxis, 
  CartesianGrid, 
  Tooltip, 
  ResponsiveContainer,
  AreaChart,
  Area
} from 'recharts';
import { storeService } from '../services/storeService';
import { Product, Order, OrderStatus } from '../types';

export default function Dashboard() {
  const [products, setProducts] = useState<Product[]>([]);
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function loadData() {
      const [p, o] = await Promise.all([
        storeService.getProducts(),
        storeService.getOrders()
      ]);
      setProducts(p);
      setOrders(o);
      setLoading(false);
    }
    loadData();
  }, []);

  if (loading) return null;

  const lowStock = products.filter(p => p.stock <= (p.lowStockThreshold || 5));
  const pendingOrders = orders.filter(o => o.status === OrderStatus.PENDING);
  const totalRevenue = orders
    .filter(o => o.status === OrderStatus.DELIVERED)
    .reduce((sum, o) => sum + o.totalAmount, 0);

  const stats = [
    { 
      label: 'Volume de Stock', 
      value: products.reduce((sum, p) => sum + p.stock, 0), 
      icon: Package, 
      color: 'bg-blue-500',
      trend: '+12%',
      isPositive: true
    },
    { 
      label: 'Encomendas Pendentes', 
      value: pendingOrders.length, 
      icon: Clock, 
      color: 'bg-amber-500',
      trend: '-2',
      isPositive: true
    },
    { 
      label: 'Produtos em Baixa', 
      value: lowStock.length, 
      icon: AlertCircle, 
      color: 'bg-red-500',
      trend: '+1',
      isPositive: false
    },
    { 
      label: 'Receita Total', 
      value: `${totalRevenue.toLocaleString()} KZ`, 
      icon: TrendingUp, 
      color: 'bg-emerald-500',
      trend: '+8.4%',
      isPositive: true
    },
  ];

  // Process data for charts
  const salesData = orders
    .filter(o => o.status === OrderStatus.DELIVERED)
    .slice(0, 7)
    .reverse()
    .map(o => ({
      name: new Date(o.orderDate.toDate()).toLocaleDateString('pt-PT', { day: 'numeric', month: 'short' }),
      value: o.totalAmount
    }));

  return (
    <div className="space-y-8">
      {/* Stats Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        {stats.map((stat, i) => (
          <div key={i} className="bg-white p-6 rounded-3xl shadow-sm border border-gray-100 hover:shadow-md transition-shadow">
            <div className="flex items-start justify-between mb-4">
              <div className={`${stat.color} p-3 rounded-2xl text-white`}>
                <stat.icon className="w-6 h-6" />
              </div>
              <div className={`flex items-center gap-1 text-sm font-medium ${stat.isPositive ? 'text-emerald-600' : 'text-red-600'}`}>
                {stat.trend}
                {stat.isPositive ? <ArrowUpRight className="w-4 h-4" /> : <ArrowDownRight className="w-4 h-4" />}
              </div>
            </div>
            <p className="text-sm font-medium text-gray-500 mb-1">{stat.label}</p>
            <h3 className="text-2xl font-bold">{stat.value}</h3>
          </div>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Sales Chart */}
        <div className="lg:col-span-2 bg-white p-8 rounded-3xl shadow-sm border border-gray-100">
          <div className="flex items-center justify-between mb-8">
            <div>
              <h3 className="text-xl font-bold">Fluxo de Vendas</h3>
              <p className="text-sm text-gray-500">Desempenho das últimas entregas</p>
            </div>
          </div>
          <div className="h-[300px]">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={salesData}>
                <defs>
                  <linearGradient id="colorValue" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#10b981" stopOpacity={0.1}/>
                    <stop offset="95%" stopColor="#10b981" stopOpacity={0}/>
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f0f0f0" />
                <XAxis 
                  dataKey="name" 
                  axisLine={false} 
                  tickLine={false} 
                  tick={{ fontSize: 12, fill: '#94a3b8' }} 
                />
                <YAxis 
                  axisLine={false} 
                  tickLine={false} 
                  tick={{ fontSize: 12, fill: '#94a3b8' }}
                  tickFormatter={(val) => `${val} KZ`}
                />
                <Tooltip 
                  contentStyle={{ 
                    borderRadius: '16px', 
                    border: 'none', 
                    boxShadow: '0 10px 15px -3px rgb(0 0 0 / 0.1)' 
                  }} 
                />
                <Area 
                  type="monotone" 
                  dataKey="value" 
                  stroke="#10b981" 
                  strokeWidth={3}
                  fillOpacity={1} 
                  fill="url(#colorValue)" 
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Alerts & Low Stock */}
        <div className="bg-white p-8 rounded-3xl shadow-sm border border-gray-100 overflow-hidden">
          <div className="mb-6">
            <h3 className="text-xl font-bold">Alertas de Stock</h3>
            <p className="text-sm text-gray-500">Produtos abaixo do limite</p>
          </div>
          
          <div className="space-y-4">
            {lowStock.length > 0 ? (
              lowStock.map((p) => (
                <div key={p.id} className="flex items-center gap-4 p-4 bg-red-50 rounded-2xl border border-red-100">
                  <div className="w-10 h-10 bg-red-100 rounded-xl flex items-center justify-center flex-shrink-0">
                    <Package className="w-5 h-5 text-red-600" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-semibold text-red-900 truncate">{p.name}</p>
                    <p className="text-xs text-red-600">Restam apenas {p.stock} unidades</p>
                  </div>
                </div>
              ))
            ) : (
              <div className="text-center py-8">
                <CheckCircle2 className="w-12 h-12 text-emerald-100 mx-auto mb-3" />
                <p className="text-sm text-gray-500">Tudo em ordem com o stock!</p>
              </div>
            )}
          </div>

          <div className="mt-8 pt-8 border-top border-gray-100">
            <h3 className="font-bold mb-4">Próximas Entregas</h3>
            <div className="space-y-3">
              {pendingOrders.slice(0, 3).map(o => (
                <div key={o.id} className="flex items-center gap-3">
                  <div className="w-2 h-2 rounded-full bg-amber-500"></div>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium truncate">{o.customerName}</p>
                    <p className="text-xs text-gray-400">Pagas {o.totalAmount} KZ</p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
