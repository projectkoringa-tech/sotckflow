import { 
  collection, 
  doc, 
  getDocs, 
  getDoc, 
  setDoc, 
  addDoc, 
  updateDoc, 
  deleteDoc, 
  query, 
  where, 
  orderBy, 
  onSnapshot, 
  serverTimestamp,
  Timestamp,
  runTransaction
} from 'firebase/firestore';
import { db, auth } from '../lib/firebase';
import { 
  Product, 
  StockHistory, 
  Customer, 
  Order, 
  OrderStatus, 
  MovementType, 
  AppNotification 
} from '../types';

enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    userId?: string | null;
    email?: string | null;
    emailVerified?: boolean | null;
    isAnonymous?: boolean | null;
    tenantId?: string | null;
    providerInfo?: {
      providerId?: string | null;
      email?: string | null;
    }[];
  }
}

function handleFirestoreError(error: unknown, operationType: OperationType, path: string | null) {
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: auth.currentUser?.uid,
      email: auth.currentUser?.email,
      emailVerified: auth.currentUser?.emailVerified,
      isAnonymous: auth.currentUser?.isAnonymous,
      tenantId: auth.currentUser?.tenantId,
      providerInfo: auth.currentUser?.providerData?.map(provider => ({
        providerId: provider.providerId,
        email: provider.email,
      })) || []
    },
    operationType,
    path
  }
  console.error('Firestore Error: ', JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}

// Collections
const PRODUCTS = 'products';
const STOCK_HISTORY = 'stockHistory';
const CUSTOMERS = 'customers';
const ORDERS = 'orders';
const NOTIFICATIONS = 'notifications';

export const storeService = {
  // PRODUCTS
  async getProducts(): Promise<Product[]> {
    try {
      const q = query(collection(db, PRODUCTS), orderBy('name'));
      const snapshot = await getDocs(q);
      return snapshot.docs.map(d => ({ id: d.id, ...d.data() } as Product));
    } catch (e) {
      handleFirestoreError(e, OperationType.LIST, PRODUCTS);
      return [];
    }
  },

  async addProduct(data: Omit<Product, 'id' | 'createdAt' | 'updatedAt'>) {
    try {
      const docRef = doc(collection(db, PRODUCTS));
      await setDoc(docRef, {
        ...data,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp()
      });
      return docRef.id;
    } catch (e) {
      handleFirestoreError(e, OperationType.WRITE, PRODUCTS);
    }
  },

  async updateProduct(id: string, data: Partial<Product>) {
    try {
      const docRef = doc(db, PRODUCTS, id);
      await updateDoc(docRef, {
        ...data,
        updatedAt: serverTimestamp()
      });
    } catch (e) {
      handleFirestoreError(e, OperationType.UPDATE, `${PRODUCTS}/${id}`);
    }
  },

  // STOCK MANAGEMENT
  async moveStock(productId: string, quantity: number, type: MovementType, reason: string) {
    try {
      await runTransaction(db, async (transaction) => {
        const productRef = doc(db, PRODUCTS, productId);
        const productDoc = await transaction.get(productRef);
        
        if (!productDoc.exists()) throw new Error("Product not found");
        
        const currentStock = productDoc.data().stock;
        const newStock = type === MovementType.ENTRY ? currentStock + quantity : currentStock - quantity;
        
        if (newStock < 0) throw new Error("Insufficient stock");

        // Update product stock
        transaction.update(productRef, { 
          stock: newStock,
          updatedAt: serverTimestamp()
        });

        // Add history entry
        const historyRef = doc(collection(db, STOCK_HISTORY));
        transaction.set(historyRef, {
          productId,
          type,
          quantity,
          reason,
          date: serverTimestamp()
        });
      });
    } catch (e: any) {
      if (e.message === "Insufficient stock") {
        throw new Error("Stock insuficiente para realizar esta saída.");
      }
      handleFirestoreError(e, OperationType.WRITE, 'stock-transaction');
    }
  },

  // CUSTOMERS
  async getCustomers(): Promise<Customer[]> {
    try {
      const q = query(collection(db, CUSTOMERS), orderBy('name'));
      const snapshot = await getDocs(q);
      return snapshot.docs.map(d => ({ id: d.id, ...d.data() } as Customer));
    } catch (e) {
      handleFirestoreError(e, OperationType.LIST, CUSTOMERS);
      return [];
    }
  },

  async addCustomer(data: Omit<Customer, 'id' | 'createdAt'>) {
    try {
      const docRef = doc(collection(db, CUSTOMERS));
      await setDoc(docRef, {
        ...data,
        createdAt: serverTimestamp()
      });
      return docRef.id;
    } catch (e) {
      handleFirestoreError(e, OperationType.WRITE, CUSTOMERS);
    }
  },

  // ORDERS
  async getOrders(): Promise<Order[]> {
    try {
      const q = query(collection(db, ORDERS), orderBy('orderDate', 'desc'));
      const snapshot = await getDocs(q);
      return snapshot.docs.map(d => ({ id: d.id, ...d.data() } as Order));
    } catch (e) {
      handleFirestoreError(e, OperationType.LIST, ORDERS);
      return [];
    }
  },

  async createOrder(orderData: Omit<Order, 'id' | 'updatedAt' | 'orderDate'>) {
    try {
      return await runTransaction(db, async (transaction) => {
        // 1. Process stock exits for each item
        for (const item of orderData.items) {
          const productRef = doc(db, PRODUCTS, item.productId);
          const productDoc = await transaction.get(productRef);
          if (!productDoc.exists()) throw new Error(`Product ${item.productName} not found`);
          
          const currentStock = productDoc.data().stock;
          if (currentStock < item.quantity) throw new Error(`Insufficient stock for ${item.productName}`);

          transaction.update(productRef, {
            stock: currentStock - item.quantity,
            updatedAt: serverTimestamp()
          });

          // Add history entry
          const historyRef = doc(collection(db, STOCK_HISTORY));
          transaction.set(historyRef, {
            productId: item.productId,
            type: MovementType.EXIT,
            quantity: item.quantity,
            reason: 'Order Created',
            date: serverTimestamp()
          });
        }

        // 2. Create the order
        const orderRef = doc(collection(db, ORDERS));
        transaction.set(orderRef, {
          ...orderData,
          orderDate: serverTimestamp(),
          updatedAt: serverTimestamp()
        });

        return orderRef.id;
      });
    } catch (e) {
      handleFirestoreError(e, OperationType.WRITE, ORDERS);
    }
  },

  async updateOrderStatus(orderId: string, status: OrderStatus) {
    try {
      const docRef = doc(db, ORDERS, orderId);
      await updateDoc(docRef, {
        status,
        updatedAt: serverTimestamp()
      });
    } catch (e) {
      handleFirestoreError(e, OperationType.UPDATE, `${ORDERS}/${orderId}`);
    }
  },

  // NOTIFICATIONS
  subscribeNotifications(callback: (notifications: AppNotification[]) => void) {
    const q = query(
      collection(db, NOTIFICATIONS), 
      where('read', '==', false),
      orderBy('createdAt', 'desc')
    );
    return onSnapshot(q, (snapshot) => {
      callback(snapshot.docs.map(d => ({ id: d.id, ...d.data() } as AppNotification)));
    }, (e) => {
      handleFirestoreError(e, OperationType.GET, NOTIFICATIONS);
    });
  },

  // DELETE METHODS
  async deleteProduct(id: string) {
    try {
      await deleteDoc(doc(db, PRODUCTS, id));
    } catch (e) {
      handleFirestoreError(e, OperationType.DELETE, `${PRODUCTS}/${id}`);
    }
  },

  async deleteCustomer(id: string) {
    try {
      await deleteDoc(doc(db, CUSTOMERS, id));
    } catch (e) {
      handleFirestoreError(e, OperationType.DELETE, `${CUSTOMERS}/${id}`);
    }
  },

  async deleteOrder(id: string) {
    try {
      await deleteDoc(doc(db, ORDERS, id));
    } catch (e) {
      handleFirestoreError(e, OperationType.DELETE, `${ORDERS}/${id}`);
    }
  }
};
