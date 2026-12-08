import { initializeApp } from 'firebase/app';
import {
  getAuth,
  GoogleAuthProvider,
  onAuthStateChanged,
  signInWithPopup,
  signOut,
  type User,
} from 'firebase/auth';
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocFromServer,
  getFirestore,
  limit,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  Timestamp,
  updateDoc,
} from 'firebase/firestore';
import firebaseConfig from '../../firebase-applet-config.json';
import {
  pickText,
  type OrderItem,
  type OrderRecord,
  type OrderStatus,
} from '../shared/commerce';

export const BOOTSTRAPPED_ADMIN_EMAIL = 'elhassaneelmouden@gmail.com';

const app = initializeApp(firebaseConfig);
export const db = getFirestore(app, firebaseConfig.firestoreDatabaseId);
export const auth = getAuth(app);

// Validate connection to Firestore on boot
async function testConnection(): Promise<void> {
  try {
    await getDocFromServer(doc(db, 'test', 'connection'));
  } catch (error) {
    if (error instanceof Error && error.message.includes('the client is offline')) {
      console.error('Please check your Firebase configuration.');
    }
  }
}
void testConnection();

export enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

export interface FirestoreErrorInfo {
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
  };
}

export function handleFirestoreError(
  error: unknown,
  operationType: OperationType,
  path: string | null,
): never {
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: auth.currentUser?.uid,
      email: auth.currentUser?.email,
      emailVerified: auth.currentUser?.emailVerified,
      isAnonymous: auth.currentUser?.isAnonymous,
      tenantId: auth.currentUser?.tenantId,
      providerInfo:
        auth.currentUser?.providerData?.map((provider) => ({
          providerId: provider.providerId,
          email: provider.email,
        })) || [],
    },
    operationType,
    path,
  };
  console.error('Firestore Error: ', JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}

export function subscribeFirebaseAuth(
  callback: (state: { ready: boolean; user: User | null }) => void,
): () => void {
  return onAuthStateChanged(auth, (user) => {
    callback({ ready: true, user });
  });
}

export async function signInAdminWithGoogle(): Promise<User> {
  const provider = new GoogleAuthProvider();
  provider.setCustomParameters({ prompt: 'select_account' });
  const cred = await signInWithPopup(auth, provider);
  return cred.user;
}

export async function signOutAdminFirebase(): Promise<void> {
  await signOut(auth);
}

export async function checkIsFirebaseAdmin(user: User | null): Promise<boolean> {
  if (!user || !user.emailVerified) return false;
  if (user.email?.toLowerCase() === BOOTSTRAPPED_ADMIN_EMAIL.toLowerCase()) {
    return true;
  }
  const path = `admins/${user.uid}`;
  try {
    const snap = await getDoc(doc(db, 'admins', user.uid));
    return snap.exists();
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }
}

function sanitizeRuleId(raw: string, fallbackPrefix: string): string {
  const cleaned = raw.replace(/[^a-zA-Z0-9_-]/g, '-').slice(0, 120);
  return cleaned.length >= 4 ? cleaned : `${fallbackPrefix}-${Date.now()}`;
}

function toIsoString(ts: unknown): string {
  if (ts instanceof Timestamp) {
    return ts.toDate().toISOString();
  }
  if (typeof ts === 'string' && ts) {
    return ts;
  }
  return new Date().toISOString();
}

export async function createFirestoreOrder(order: OrderRecord): Promise<void> {
  const orderId = sanitizeRuleId(order.orderNumber, 'MIPS');
  const docPath = `orders/${orderId}`;
  const cleanItems = order.items.slice(0, 20).map((it) => ({
    colorKey: String(it.colorKey).slice(0, 32),
    colorName: {
      ar: String(it.colorName?.ar || '').slice(0, 60),
      fr: String(it.colorName?.fr || '').slice(0, 60),
      en: String(it.colorName?.en || '').slice(0, 60),
    },
    size: String(it.size).slice(0, 16),
    quantity: Math.max(1, Math.round(Number(it.quantity || 1))),
    unitPriceMad: Math.max(1, Math.round(Number(it.unitPriceMad || 0))),
    lineTotalMad: Math.max(1, Math.round(Number(it.lineTotalMad || 0))),
    image: String(it.image || '').slice(0, 300),
  }));

  if (cleanItems.length === 0) return;

  const payload: Record<string, unknown> = {
    orderNumber: orderId.slice(0, 40),
    trackingToken: sanitizeRuleId(order.trackingToken, 'tok').slice(0, 80),
    clientOrderKey: sanitizeRuleId(order.clientOrderKey, 'key').slice(0, 80),
    status: 'pending',
    paymentMethod: 'COD',
    currency: 'MAD',
    items: cleanItems,
    subtotalMad: Math.max(1, Math.min(500000, Math.round(order.subtotalMad))),
    discountMad: Math.max(0, Math.min(500000, Math.round(order.discountMad || 0))),
    shippingFeeMad: Math.max(0, Math.min(10000, Math.round(order.shippingFeeMad || 0))),
    isFreeShipping: Boolean(order.isFreeShipping),
    totalMad: Math.max(1, Math.min(500000, Math.round(order.totalMad))),
    customerName: order.customer.fullName.trim().slice(0, 120),
    customerPhone: order.customer.phone.trim().slice(0, 24),
    cityId: order.customer.cityId.trim().slice(0, 64),
    cityLabel: pickText(order.customer.cityName, 'ar').slice(0, 120),
    address: order.customer.address.trim().slice(0, 260),
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };

  if (order.couponCode && order.couponCode.trim()) {
    payload.couponCode = order.couponCode.trim().slice(0, 40);
  }
  if (order.customer.email && order.customer.email.trim()) {
    payload.customerEmail = order.customer.email.trim().slice(0, 120);
  }
  if (order.customer.note && order.customer.note.trim()) {
    payload.note = order.customer.note.trim().slice(0, 300);
  }

  try {
    await setDoc(doc(db, 'orders', orderId), payload);
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, docPath);
  }
}

export function mapFirestoreOrderDoc(
  id: string,
  data: Record<string, unknown>,
): OrderRecord {
  const rawItems = Array.isArray(data.items) ? data.items : [];
  const items: OrderItem[] = rawItems.map((entry) => {
    const it = entry as Record<string, unknown>;
    const cn = (it.colorName || {}) as Record<string, unknown>;
    return {
      colorKey: String(it.colorKey || 'beige') as OrderItem['colorKey'],
      colorName: {
        ar: String(cn.ar || it.colorKey || ''),
        fr: String(cn.fr || it.colorKey || ''),
        en: String(cn.en || it.colorKey || ''),
      },
      size: String(it.size || '40'),
      quantity: Number(it.quantity || 1),
      unitPriceMad: Number(it.unitPriceMad || 0),
      lineTotalMad: Number(it.lineTotalMad || 0),
      image: String(it.image || '/assets/real-studio/beige-sides.jpg'),
    };
  });

  const cityLabel = String(data.cityLabel || data.cityId || '');
  return {
    orderNumber: String(data.orderNumber || id),
    trackingToken: String(data.trackingToken || ''),
    clientOrderKey: String(data.clientOrderKey || id),
    status: (data.status as OrderStatus) || 'pending',
    paymentMethod: 'COD',
    currency: 'MAD',
    items,
    subtotalMad: Number(data.subtotalMad || 0),
    discountMad: Number(data.discountMad || 0),
    couponCode: typeof data.couponCode === 'string' ? data.couponCode : undefined,
    shippingFeeMad: Number(data.shippingFeeMad || 0),
    isFreeShipping: Boolean(data.isFreeShipping),
    totalMad: Number(data.totalMad || 0),
    customer: {
      fullName: String(data.customerName || ''),
      phone: String(data.customerPhone || ''),
      email: typeof data.customerEmail === 'string' ? data.customerEmail : undefined,
      cityId: String(data.cityId || ''),
      cityName: { ar: cityLabel, fr: cityLabel, en: cityLabel },
      address: String(data.address || ''),
      note: typeof data.note === 'string' ? data.note : undefined,
    },
    createdAt: toIsoString(data.createdAt),
    updatedAt: toIsoString(data.updatedAt),
  };
}

export function subscribeFirestoreOrders(
  onOrders: (orders: OrderRecord[]) => void,
  onError?: (err: Error) => void,
): () => void {
  const path = 'orders';
  const q = query(collection(db, path), orderBy('createdAt', 'desc'), limit(100));
  return onSnapshot(
    q,
    (snapshot) => {
      const list = snapshot.docs.map((d) =>
        mapFirestoreOrderDoc(d.id, d.data() as Record<string, unknown>),
      );
      onOrders(list);
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.LIST, path);
      } catch (wrapped) {
        if (onError && wrapped instanceof Error) {
          onError(wrapped);
        }
      }
    },
  );
}

export async function updateFirestoreOrderStatus(
  orderNumber: string,
  status: OrderStatus,
  note?: string,
): Promise<void> {
  const orderId = sanitizeRuleId(orderNumber, 'MIPS');
  const docPath = `orders/${orderId}`;
  try {
    const patch: Record<string, unknown> = {
      status,
      updatedAt: serverTimestamp(),
    };
    if (note !== undefined) {
      patch.note = note.trim().slice(0, 300);
    }
    await updateDoc(doc(db, 'orders', orderId), patch);
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, docPath);
  }
}

export async function deleteFirestoreOrder(orderNumber: string): Promise<void> {
  const orderId = sanitizeRuleId(orderNumber, 'MIPS');
  const docPath = `orders/${orderId}`;
  try {
    await deleteDoc(doc(db, 'orders', orderId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, docPath);
  }
}

export async function fetchFirestoreStorefront<T>(): Promise<T | null> {
  const docPath = 'storefront/public';
  try {
    const snap = await getDoc(doc(db, 'storefront', 'public'));
    if (!snap.exists()) return null;
    const data = snap.data() as { payload?: T };
    return data?.payload || null;
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, docPath);
  }
}

export async function saveFirestoreStorefront(
  storeName: string,
  priceMad: number,
  compareAtMad: number,
  payload: Record<string, unknown>,
): Promise<void> {
  const docPath = 'storefront/public';
  try {
    await setDoc(doc(db, 'storefront', 'public'), {
      storeName: (storeName || 'MIPS STORE').trim().slice(0, 80),
      priceMad: Math.max(1, Math.min(50000, Math.round(priceMad))),
      compareAtMad: Math.max(1, Math.min(50000, Math.round(compareAtMad))),
      payload,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, docPath);
  }
}
