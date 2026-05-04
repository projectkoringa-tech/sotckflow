import { Timestamp } from 'firebase/firestore';

export enum OrderStatus {
  PENDING = 'PENDING',
  DELIVERED = 'DELIVERED',
  CANCELLED = 'CANCELLED'
}

export enum MovementType {
  ENTRY = 'ENTRY',
  EXIT = 'EXIT'
}

export enum NotificationType {
  LOW_STOCK = 'LOW_STOCK',
  UPCOMING_DELIVERY = 'UPCOMING_DELIVERY',
  LATE_ORDER = 'LATE_ORDER'
}

export interface Product {
  id: string;
  name: string;
  price: number;
  stock: number;
  description?: string;
  lowStockThreshold?: number;
  category?: string;
  createdAt: Timestamp;
  updatedAt: Timestamp;
}

export interface StockHistory {
  id: string;
  productId: string;
  type: MovementType;
  quantity: number;
  reason: string;
  date: Timestamp;
}

export interface Customer {
  id: string;
  name: string;
  contact?: string;
  email?: string;
  notes?: string;
  createdAt: Timestamp;
}

export interface OrderItem {
  productId: string;
  productName: string;
  quantity: number;
  price: number;
}

export interface Order {
  id: string;
  customerId: string;
  customerName: string;
  items: OrderItem[];
  totalAmount: number;
  status: OrderStatus;
  orderDate: Timestamp;
  deliveryDate?: Timestamp;
  updatedAt: Timestamp;
}

export interface AppNotification {
  id: string;
  title: string;
  message: string;
  type: NotificationType;
  relatedId?: string;
  read: boolean;
  createdAt: Timestamp;
}
