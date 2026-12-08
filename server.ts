import 'dotenv/config';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import express, { type NextFunction, type Request, type Response } from 'express';
import { createServer as createViteServer } from 'vite';
import {
  applyCouponDiscount,
  applyStockDecrement,
  computeAnalyticsSummary,
  computeOrderTotals,
  getColorVariant,
  normalizeHexColor,
  normalizeHomeSections,
  normalizeMoroccanPhone,
  validateEmail,
  validateMoroccanPhone,
  type CartItemInput,
  type CategoryItem,
  type ColorKey,
  type ContactInfo,
  type CouponRule,
  type CustomerPublicProfile,
  type CustomerRecord,
  type DeliverySettings,
  type GeneralStoreSettings,
  type HeroSlide,
  type OrderItem,
  type OrderRecord,
  type OrderStatus,
  type PolicyPage,
  type ProductConfig,
  type ReviewItem,
  type SavedAddress,
  type SeoSettings,
  type StaffPermission,
  type StaffPublicRecord,
  type StaffRecord,
  type StaffRole,
  type StoreDesignConfig,
  type StoreState,
  type VideoSettings,
} from './src/shared/commerce.ts';
import {
  createBackupSnapshot,
  listBackupSnapshots,
  readAdminAuth,
  readStoreState,
  restoreBackupSnapshot,
  writeAdminAuth,
  writeStoreState,
} from './server/store.ts';

const PORT = Number(process.env.PORT || 3000);
const IS_PROD = process.env.NODE_ENV === 'production';

const SESSION_SECRET =
  process.env.SESSION_SECRET && process.env.SESSION_SECRET.length >= 16
    ? process.env.SESSION_SECRET
    : crypto.randomBytes(32).toString('hex');

const ALL_PERMISSIONS: StaffPermission[] = [
  'analytics',
  'catalog',
  'orders',
  'shipping',
  'marketing',
  'policies',
  'seo',
  'staff',
  'settings',
];

// In-memory short-lived password recovery tokens (never persisted in plain files)
const recoveryTokens = new Map<string, { customerId: string; exp: number }>();

function getConfiguredEnvPasscode(): string {
  return (process.env.ADMIN_PASSCODE || '').trim();
}

function hashSecret(secret: string, salt: string): string {
  return crypto.scryptSync(secret, salt, 64).toString('hex');
}

function safeEqualHex(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  return crypto.timingSafeEqual(Buffer.from(a, 'utf8'), Buffer.from(b, 'utf8'));
}

function signToken(payloadObj: Record<string, unknown>): string {
  const payload = Buffer.from(JSON.stringify(payloadObj)).toString('base64url');
  const sig = crypto
    .createHmac('sha256', SESSION_SECRET)
    .update(payload)
    .digest('base64url');
  return `${payload}.${sig}`;
}

function verifyToken<T extends { exp?: number }>(token: string | undefined): T | null {
  if (!token) return null;
  const parts = token.split('.');
  if (parts.length !== 2) return null;
  const [payload, sig] = parts;
  const expectedSig = crypto
    .createHmac('sha256', SESSION_SECRET)
    .update(payload)
    .digest('base64url');
  if (!safeEqualHex(sig, expectedSig)) return null;
  try {
    const parsed = JSON.parse(Buffer.from(payload, 'base64url').toString('utf8')) as T;
    if (typeof parsed.exp !== 'number' || parsed.exp <= Date.now()) return null;
    return parsed;
  } catch {
    return null;
  }
}

interface AdminTokenPayload {
  kind: 'admin';
  actorName: string;
  role: StaffRole;
  permissions: StaffPermission[];
  exp: number;
}

interface CustomerTokenPayload {
  kind: 'customer';
  customerId: string;
  exp: number;
}

function issueAdminToken(actorName: string, role: StaffRole, permissions: StaffPermission[]): string {
  return signToken({
    kind: 'admin',
    actorName,
    role,
    permissions,
    exp: Date.now() + 1000 * 60 * 60 * 12,
    nonce: crypto.randomBytes(8).toString('hex'),
  });
}

function issueCustomerToken(customerId: string): string {
  return signToken({
    kind: 'customer',
    customerId,
    exp: Date.now() + 1000 * 60 * 60 * 24 * 7,
    nonce: crypto.randomBytes(8).toString('hex'),
  });
}

interface AuthedRequest extends Request {
  admin?: AdminTokenPayload;
  customerId?: string;
}

function requireAdmin(permission?: StaffPermission) {
  return (req: AuthedRequest, res: Response, next: NextFunction): void => {
    const auth = req.headers.authorization || '';
    const token = auth.startsWith('Bearer ') ? auth.slice(7).trim() : '';
    const payload = verifyToken<AdminTokenPayload>(token);
    if (!payload || payload.kind !== 'admin') {
      res.status(401).json({ error: 'UNAUTHORIZED' });
      return;
    }
    if (permission && payload.role !== 'owner' && !payload.permissions.includes(permission)) {
      res.status(403).json({ error: 'FORBIDDEN_PERMISSION' });
      return;
    }
    req.admin = payload;
    next();
  };
}

function optionalCustomer(req: AuthedRequest, _res: Response, next: NextFunction): void {
  const auth = req.headers.authorization || '';
  const token = auth.startsWith('Bearer ') ? auth.slice(7).trim() : '';
  const payload = verifyToken<CustomerTokenPayload>(token);
  if (payload && payload.kind === 'customer') {
    req.customerId = payload.customerId;
  }
  next();
}

function requireCustomer(req: AuthedRequest, res: Response, next: NextFunction): void {
  const auth = req.headers.authorization || '';
  const token = auth.startsWith('Bearer ') ? auth.slice(7).trim() : '';
  const payload = verifyToken<CustomerTokenPayload>(token);
  if (!payload || payload.kind !== 'customer') {
    res.status(401).json({ error: 'UNAUTHORIZED' });
    return;
  }
  req.customerId = payload.customerId;
  next();
}

function toPublicCustomer(c: CustomerRecord): CustomerPublicProfile {
  return {
    id: c.id,
    fullName: c.fullName,
    email: c.email,
    phone: c.phone,
    addresses: c.addresses,
    wishlist: c.wishlist,
    createdAt: c.createdAt,
  };
}

function toPublicStaff(s: StaffRecord): StaffPublicRecord {
  return {
    id: s.id,
    name: s.name,
    email: s.email,
    role: s.role,
    permissions: s.permissions,
    active: s.active,
    createdAt: s.createdAt,
  };
}

function sanitizeImageUrl(url: unknown, fallback = ''): string {
  if (typeof url !== 'string') return fallback;
  const trimmed = url.trim();
  if (!trimmed) return fallback;
  if (
    trimmed.startsWith('/src/assets/') ||
    trimmed.startsWith('/assets/') ||
    trimmed.startsWith('/uploads/')
  ) {
    return trimmed;
  }
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol === 'https:' || parsed.protocol === 'http:') {
      return parsed.toString();
    }
  } catch {
    return fallback;
  }
  return fallback;
}

const VALID_STATUSES: OrderStatus[] = [
  'pending',
  'confirmed',
  'shipped',
  'delivered',
  'cancelled',
];

const UPLOADS_DIR = path.resolve(process.cwd(), 'public', 'uploads');

function ensureUploadsDir(): void {
  if (!fs.existsSync(UPLOADS_DIR)) {
    fs.mkdirSync(UPLOADS_DIR, { recursive: true });
  }
}

function verifyImageMagicBytes(buf: Buffer, mimeType: string): boolean {
  if (buf.length < 12) return false;
  if (mimeType === 'image/png') {
    return buf[0] === 0x89 && buf[1] === 0x50 && buf[2] === 0x4e && buf[3] === 0x47;
  }
  if (mimeType === 'image/jpeg') {
    return buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff;
  }
  if (mimeType === 'image/webp') {
    return (
      buf.subarray(0, 4).toString('ascii') === 'RIFF' &&
      buf.subarray(8, 12).toString('ascii') === 'WEBP'
    );
  }
  return false;
}

async function startServer() {
  const app = express();
  ensureUploadsDir();
  app.use('/uploads', express.static(UPLOADS_DIR));

  // Route-scoped higher limit specifically for verified image uploads
  app.post(
    '/api/admin/upload',
    requireAdmin(),
    express.json({ limit: '8mb' }),
    (req: AuthedRequest, res) => {
      const actor = req.admin!;
      const canUpload =
        actor.role === 'owner' ||
        actor.permissions.includes('catalog') ||
        actor.permissions.includes('marketing') ||
        actor.permissions.includes('settings');
      if (!canUpload) {
        res.status(403).json({ error: 'FORBIDDEN_PERMISSION' });
        return;
      }

      const mimeType = typeof req.body?.mimeType === 'string' ? req.body.mimeType.trim() : '';
      const rawBase64 = typeof req.body?.dataBase64 === 'string' ? req.body.dataBase64.trim() : '';
      const label =
        typeof req.body?.label === 'string' && req.body.label.trim()
          ? req.body.label.trim().slice(0, 80)
          : 'Uploaded Image';

      const extMap: Record<string, string> = {
        'image/png': 'png',
        'image/jpeg': 'jpg',
        'image/webp': 'webp',
      };
      const ext = extMap[mimeType];
      if (!ext || !rawBase64) {
        res.status(400).json({ error: 'UNSUPPORTED_IMAGE_TYPE' });
        return;
      }

      const cleanBase64 = rawBase64.replace(/^data:image\/[a-z]+;base64,/i, '');
      const buf = Buffer.from(cleanBase64, 'base64');
      if (buf.length === 0 || buf.length > 5 * 1024 * 1024 || !verifyImageMagicBytes(buf, mimeType)) {
        res.status(400).json({ error: 'INVALID_IMAGE_FILE' });
        return;
      }

      const filename = `mips-${Date.now()}-${crypto.randomUUID().slice(0, 8)}.${ext}`;
      const targetPath = path.resolve(UPLOADS_DIR, filename);
      if (!targetPath.startsWith(UPLOADS_DIR + path.sep)) {
        res.status(400).json({ error: 'INVALID_PATH' });
        return;
      }

      fs.writeFileSync(targetPath, buf);
      const url = `/uploads/${filename}`;
      const state = readStoreState();
      const asset = {
        id: `media-${Date.now()}-${crypto.randomBytes(2).toString('hex')}`,
        label,
        url,
      };
      const nextMediaLibrary = [asset, ...state.mediaLibrary];
      writeStoreState({ ...state, mediaLibrary: nextMediaLibrary });
      res.status(201).json({ url, asset, mediaLibrary: nextMediaLibrary });
    },
  );

  app.use(express.json({ limit: '2mb' }));

  // Ensure initial store state & any legacy migration backup are ready on boot
  readStoreState();

  // ================= PUBLIC STOREFRONT =================
  app.get('/api/storefront', (_req, res) => {
    const state = readStoreState();
    res.json({
      product: state.product,
      categories: state.categories,
      slides: state.slides,
      video: state.video,
      delivery: state.delivery,
      contact: state.contact,
      policies: state.policies,
      seo: state.seo,
      general: state.general,
      design: state.design,
      reviews: state.reviews.filter((r) => r.approved),
    });
  });

  // Validate coupon preview
  app.post('/api/coupons/validate', (req, res) => {
    const code = typeof req.body?.code === 'string' ? req.body.code : '';
    const subtotalMad = Number(req.body?.subtotalMad || 0);
    const state = readStoreState();
    const result = applyCouponDiscount(subtotalMad, code, state.coupons);
    res.json(result);
  });

  // Public customer review submission
  app.post('/api/reviews', (req, res) => {
    const authorName = typeof req.body?.authorName === 'string' ? req.body.authorName.trim().slice(0, 60) : '';
    const comment = typeof req.body?.comment === 'string' ? req.body.comment.trim().slice(0, 500) : '';
    const colorKey = String(req.body?.colorKey || 'beige') as ColorKey;
    const ratingRaw = Number(req.body?.rating || 5);
    const rating = Math.min(5, Math.max(1, Math.round(ratingRaw)));

    if (authorName.length < 2 || comment.length < 4) {
      res.status(400).json({ error: 'INVALID_REVIEW' });
      return;
    }

    const state = readStoreState();
    if (!getColorVariant(state.product, colorKey)) {
      res.status(400).json({ error: 'INVALID_COLOR' });
      return;
    }

    const review: ReviewItem = {
      id: `rev-${Date.now()}-${crypto.randomBytes(3).toString('hex')}`,
      colorKey,
      authorName,
      rating,
      comment,
      approved: state.general.reviewsAutoApprove,
      createdAt: new Date().toISOString(),
    };

    writeStoreState({
      ...state,
      reviews: [review, ...state.reviews],
    });
    res.status(201).json({ review });
  });

  // ================= CUSTOMER AUTH & PORTAL =================
  app.post('/api/auth/register', (req, res) => {
    const fullName = typeof req.body?.fullName === 'string' ? req.body.fullName.trim() : '';
    const email = typeof req.body?.email === 'string' ? req.body.email.trim().toLowerCase() : '';
    const phone = typeof req.body?.phone === 'string' ? req.body.phone.trim() : '';
    const password = typeof req.body?.password === 'string' ? req.body.password : '';

    if (fullName.length < 2 || fullName.length > 100) {
      res.status(400).json({ error: 'INVALID_NAME' });
      return;
    }
    if (!validateEmail(email)) {
      res.status(400).json({ error: 'INVALID_EMAIL' });
      return;
    }
    if (!validateMoroccanPhone(phone)) {
      res.status(400).json({ error: 'INVALID_PHONE' });
      return;
    }
    if (password.length < 6 || password.length > 100) {
      res.status(400).json({ error: 'INVALID_PASSWORD' });
      return;
    }

    const state = readStoreState();
    if (state.customers.some((c) => c.email.toLowerCase() === email)) {
      res.status(409).json({ error: 'EMAIL_EXISTS' });
      return;
    }

    const salt = crypto.randomBytes(16).toString('hex');
    const hash = hashSecret(password, salt);
    const customer: CustomerRecord = {
      id: `cust-${crypto.randomUUID()}`,
      fullName,
      email,
      phone,
      addresses: [],
      wishlist: [],
      passwordSalt: salt,
      passwordHash: hash,
      createdAt: new Date().toISOString(),
    };

    writeStoreState({
      ...state,
      customers: [customer, ...state.customers],
    });

    res.status(201).json({
      token: issueCustomerToken(customer.id),
      customer: toPublicCustomer(customer),
    });
  });

  app.post('/api/auth/login', (req, res) => {
    const email = typeof req.body?.email === 'string' ? req.body.email.trim().toLowerCase() : '';
    const password = typeof req.body?.password === 'string' ? req.body.password : '';

    const state = readStoreState();
    const customer = state.customers.find((c) => c.email.toLowerCase() === email);
    if (!customer) {
      res.status(401).json({ error: 'INVALID_CREDENTIALS' });
      return;
    }

    const candidate = hashSecret(password, customer.passwordSalt);
    if (!safeEqualHex(candidate, customer.passwordHash)) {
      res.status(401).json({ error: 'INVALID_CREDENTIALS' });
      return;
    }

    res.json({
      token: issueCustomerToken(customer.id),
      customer: toPublicCustomer(customer),
    });
  });

  // Preview-safe password recovery: verify registered email + phone before issuing single-use reset token
  app.post('/api/auth/recover-verify', (req, res) => {
    const email = typeof req.body?.email === 'string' ? req.body.email.trim().toLowerCase() : '';
    const phone = typeof req.body?.phone === 'string' ? req.body.phone.trim() : '';

    const state = readStoreState();
    const customer = state.customers.find((c) => c.email.toLowerCase() === email);
    if (!customer || normalizeMoroccanPhone(customer.phone) !== normalizeMoroccanPhone(phone)) {
      res.status(404).json({ error: 'ACCOUNT_NOT_MATCHED' });
      return;
    }

    const resetToken = crypto.randomBytes(16).toString('hex');
    recoveryTokens.set(resetToken, {
      customerId: customer.id,
      exp: Date.now() + 1000 * 60 * 10,
    });

    res.json({ resetToken });
  });

  app.post('/api/auth/reset-password', (req, res) => {
    const resetToken = typeof req.body?.resetToken === 'string' ? req.body.resetToken.trim() : '';
    const newPassword = typeof req.body?.newPassword === 'string' ? req.body.newPassword : '';
    if (newPassword.length < 6 || newPassword.length > 100) {
      res.status(400).json({ error: 'INVALID_PASSWORD' });
      return;
    }

    const entry = recoveryTokens.get(resetToken);
    if (!entry || entry.exp <= Date.now()) {
      res.status(400).json({ error: 'INVALID_OR_EXPIRED_TOKEN' });
      return;
    }
    recoveryTokens.delete(resetToken);

    const state = readStoreState();
    const idx = state.customers.findIndex((c) => c.id === entry.customerId);
    if (idx === -1) {
      res.status(404).json({ error: 'CUSTOMER_NOT_FOUND' });
      return;
    }

    const salt = crypto.randomBytes(16).toString('hex');
    const hash = hashSecret(newPassword, salt);
    const nextCustomers = [...state.customers];
    nextCustomers[idx] = { ...nextCustomers[idx], passwordSalt: salt, passwordHash: hash };
    writeStoreState({ ...state, customers: nextCustomers });

    res.json({ ok: true });
  });

  app.get('/api/account/me', requireCustomer, (req: AuthedRequest, res) => {
    const state = readStoreState();
    const customer = state.customers.find((c) => c.id === req.customerId);
    if (!customer) {
      res.status(404).json({ error: 'NOT_FOUND' });
      return;
    }
    const orders = state.orders.filter((o) => o.customer.customerId === customer.id);
    res.json({ customer: toPublicCustomer(customer), orders });
  });

  app.put('/api/account/profile', requireCustomer, (req: AuthedRequest, res) => {
    const fullName = typeof req.body?.fullName === 'string' ? req.body.fullName.trim() : '';
    const phone = typeof req.body?.phone === 'string' ? req.body.phone.trim() : '';
    if (fullName.length < 2 || !validateMoroccanPhone(phone)) {
      res.status(400).json({ error: 'INVALID_PROFILE' });
      return;
    }
    const state = readStoreState();
    const idx = state.customers.findIndex((c) => c.id === req.customerId);
    if (idx === -1) {
      res.status(404).json({ error: 'NOT_FOUND' });
      return;
    }
    const nextCustomers = [...state.customers];
    nextCustomers[idx] = { ...nextCustomers[idx], fullName, phone };
    writeStoreState({ ...state, customers: nextCustomers });
    res.json({ customer: toPublicCustomer(nextCustomers[idx]) });
  });

  app.post('/api/account/addresses', requireCustomer, (req: AuthedRequest, res) => {
    const label = typeof req.body?.label === 'string' ? req.body.label.trim().slice(0, 40) : '';
    const cityId = typeof req.body?.cityId === 'string' ? req.body.cityId.trim() : '';
    const address = typeof req.body?.address === 'string' ? req.body.address.trim().slice(0, 260) : '';
    const phone = typeof req.body?.phone === 'string' ? req.body.phone.trim() : '';
    if (!label || !cityId || address.length < 5 || !validateMoroccanPhone(phone)) {
      res.status(400).json({ error: 'INVALID_ADDRESS' });
      return;
    }
    const state = readStoreState();
    const idx = state.customers.findIndex((c) => c.id === req.customerId);
    if (idx === -1) {
      res.status(404).json({ error: 'NOT_FOUND' });
      return;
    }
    const newAddress: SavedAddress = {
      id: `addr-${crypto.randomBytes(4).toString('hex')}`,
      label,
      cityId,
      address,
      phone,
    };
    const nextCustomers = [...state.customers];
    nextCustomers[idx] = {
      ...nextCustomers[idx],
      addresses: [newAddress, ...nextCustomers[idx].addresses],
    };
    writeStoreState({ ...state, customers: nextCustomers });
    res.status(201).json({ customer: toPublicCustomer(nextCustomers[idx]) });
  });

  app.delete('/api/account/addresses/:id', requireCustomer, (req: AuthedRequest, res) => {
    const addrId = String(req.params.id || '');
    const state = readStoreState();
    const idx = state.customers.findIndex((c) => c.id === req.customerId);
    if (idx === -1) {
      res.status(404).json({ error: 'NOT_FOUND' });
      return;
    }
    const nextCustomers = [...state.customers];
    nextCustomers[idx] = {
      ...nextCustomers[idx],
      addresses: nextCustomers[idx].addresses.filter((a) => a.id !== addrId),
    };
    writeStoreState({ ...state, customers: nextCustomers });
    res.json({ customer: toPublicCustomer(nextCustomers[idx]) });
  });

  app.put('/api/account/wishlist', requireCustomer, (req: AuthedRequest, res) => {
    const rawList = Array.isArray(req.body?.wishlist) ? req.body.wishlist : [];
    const state = readStoreState();
    const validColors = new Set(state.product.colors.map((c) => c.key));
    const cleaned: ColorKey[] = Array.from(
      new Set<ColorKey>(
        rawList.map(String).filter((k: string): k is ColorKey => validColors.has(k as ColorKey)),
      ),
    );
    const idx = state.customers.findIndex((c) => c.id === req.customerId);
    if (idx === -1) {
      res.status(404).json({ error: 'NOT_FOUND' });
      return;
    }
    const nextCustomers = [...state.customers];
    nextCustomers[idx] = { ...nextCustomers[idx], wishlist: cleaned };
    writeStoreState({ ...state, customers: nextCustomers });
    res.json({ customer: toPublicCustomer(nextCustomers[idx]) });
  });

  // ================= ORDERS (GUEST + AUTHENTICATED) =================
  app.post('/api/orders', optionalCustomer, (req: AuthedRequest, res) => {
    const body = req.body as {
      clientOrderKey?: unknown;
      couponCode?: unknown;
      customer?: {
        fullName?: unknown;
        phone?: unknown;
        email?: unknown;
        cityId?: unknown;
        address?: unknown;
        note?: unknown;
      };
      items?: Array<{ colorKey?: unknown; size?: unknown; quantity?: unknown }>;
    };

    const fullName = typeof body.customer?.fullName === 'string' ? body.customer.fullName.trim() : '';
    const rawPhone = typeof body.customer?.phone === 'string' ? body.customer.phone.trim() : '';
    const email = typeof body.customer?.email === 'string' ? body.customer.email.trim() : '';
    const cityId = typeof body.customer?.cityId === 'string' ? body.customer.cityId.trim() : '';
    const address = typeof body.customer?.address === 'string' ? body.customer.address.trim() : '';
    const note = typeof body.customer?.note === 'string' ? body.customer.note.trim().slice(0, 300) : '';
    const couponCode = typeof body.couponCode === 'string' ? body.couponCode.trim() : '';
    const clientOrderKey =
      typeof body.clientOrderKey === 'string' && body.clientOrderKey.trim().length >= 8
        ? body.clientOrderKey.trim().slice(0, 80)
        : crypto.randomUUID();

    if (fullName.length < 3 || fullName.length > 120) {
      res.status(400).json({ errorCode: 'INVALID_NAME' });
      return;
    }
    if (!validateMoroccanPhone(rawPhone)) {
      res.status(400).json({ errorCode: 'INVALID_PHONE' });
      return;
    }
    if (!cityId) {
      res.status(400).json({ errorCode: 'INVALID_CITY' });
      return;
    }
    if (address.length < 5 || address.length > 260) {
      res.status(400).json({ errorCode: 'INVALID_ADDRESS' });
      return;
    }

    const rawItems = Array.isArray(body.items) ? body.items : [];
    const items: CartItemInput[] = rawItems.map((entry) => ({
      colorKey: String(entry?.colorKey || '') as ColorKey,
      size: String(entry?.size || ''),
      quantity: Number(entry?.quantity || 0),
    }));

    const state = readStoreState();

    const existingByKey = state.orders.find((o) => o.clientOrderKey === clientOrderKey);
    if (existingByKey) {
      res.status(200).json({ order: existingByKey, deduplicated: true });
      return;
    }

    const normalizedPhone = normalizeMoroccanPhone(rawPhone);
    const nowMs = Date.now();
    const signature = JSON.stringify(items);
    const recentDup = state.orders.find((o) => {
      const age = nowMs - new Date(o.createdAt).getTime();
      const oSig = JSON.stringify(
        o.items.map((it) => ({ colorKey: it.colorKey, size: it.size, quantity: it.quantity })),
      );
      return (
        age < 15000 &&
        normalizeMoroccanPhone(o.customer.phone) === normalizedPhone &&
        oSig === signature
      );
    });
    if (recentDup) {
      res.status(200).json({ order: recentDup, deduplicated: true });
      return;
    }

    const cityRule = state.delivery.cities.find((c) => c.id === cityId);
    if (!cityRule) {
      res.status(400).json({ errorCode: 'INVALID_CITY' });
      return;
    }

    const stockResult = applyStockDecrement(state.product, items);
    if (!stockResult.ok) {
      res.status(409).json(stockResult);
      return;
    }

    const totals = computeOrderTotals(
      items,
      state.product,
      cityId,
      state.delivery,
      couponCode,
      state.coupons,
    );
    const unitPriceMad = Math.max(1, Math.round(state.product.priceMad));

    const orderItems: OrderItem[] = items.map((item) => {
      const color = getColorVariant(state.product, item.colorKey)!;
      return {
        colorKey: item.colorKey,
        colorName: color.name,
        size: item.size,
        quantity: item.quantity,
        unitPriceMad,
        lineTotalMad: item.quantity * unitPriceMad,
        image: color.images[0]?.url || '/src/assets/images/clog_beige_1796672438374.jpg',
      };
    });

    const seq = 1001 + state.orders.length;
    const orderNumber = `MIPS-${seq}`;
    const trackingToken = crypto.randomBytes(12).toString('hex');
    const timestamp = new Date().toISOString();

    const newOrder: OrderRecord = {
      orderNumber,
      trackingToken,
      clientOrderKey,
      status: 'pending',
      paymentMethod: 'COD',
      currency: 'MAD',
      items: orderItems,
      subtotalMad: totals.subtotalMad,
      discountMad: totals.discountMad,
      couponCode: totals.appliedCoupon,
      shippingFeeMad: totals.shippingFeeMad,
      isFreeShipping: totals.isFreeShipping,
      totalMad: totals.totalMad,
      customer: {
        customerId: req.customerId,
        fullName,
        phone: rawPhone,
        email: email || undefined,
        cityId,
        cityName: cityRule.city,
        address,
        note: note || undefined,
      },
      createdAt: timestamp,
      updatedAt: timestamp,
    };

    writeStoreState({
      ...state,
      product: stockResult.nextProduct,
      orders: [newOrder, ...state.orders],
    });
    res.status(201).json({ order: newOrder, deduplicated: false });
  });

  app.get('/api/orders/:orderNumber', (req, res) => {
    const orderNumber = String(req.params.orderNumber || '').trim().toUpperCase();
    const token = typeof req.query.token === 'string' ? req.query.token.trim() : '';
    if (!orderNumber || !token) {
      res.status(400).json({ error: 'MISSING_TOKEN' });
      return;
    }

    const state = readStoreState();
    const found = state.orders.find((o) => o.orderNumber.toUpperCase() === orderNumber);
    if (!found || !safeEqualHex(found.trackingToken, token)) {
      res.status(404).json({ error: 'ORDER_NOT_FOUND' });
      return;
    }
    res.json({ order: found });
  });

  app.post('/api/orders/:orderNumber/cancel', optionalCustomer, (req: AuthedRequest, res) => {
    const orderNumber = String(req.params.orderNumber || '').trim().toUpperCase();
    const token = typeof req.body?.token === 'string' ? req.body.token.trim() : '';
    const state = readStoreState();
    const idx = state.orders.findIndex((o) => o.orderNumber.toUpperCase() === orderNumber);
    if (idx === -1) {
      res.status(404).json({ error: 'ORDER_NOT_FOUND' });
      return;
    }
    const order = state.orders[idx];
    const authorizedByToken = token && safeEqualHex(order.trackingToken, token);
    const authorizedByCustomer =
      req.customerId && order.customer.customerId && req.customerId === order.customer.customerId;

    if (!authorizedByToken && !authorizedByCustomer) {
      res.status(403).json({ error: 'FORBIDDEN' });
      return;
    }
    if (order.status !== 'pending') {
      res.status(409).json({ error: 'CANNOT_CANCEL_NON_PENDING' });
      return;
    }

    const nextProduct: ProductConfig = {
      ...state.product,
      colors: state.product.colors.map((color) => {
        const nextStock = { ...color.stockBySize };
        for (const item of order.items) {
          if (item.colorKey === color.key) {
            nextStock[item.size] = (nextStock[item.size] || 0) + item.quantity;
          }
        }
        return { ...color, stockBySize: nextStock };
      }),
    };

    const updatedOrder: OrderRecord = {
      ...order,
      status: 'cancelled',
      updatedAt: new Date().toISOString(),
    };
    const nextOrders = [...state.orders];
    nextOrders[idx] = updatedOrder;
    writeStoreState({ ...state, product: nextProduct, orders: nextOrders });
    res.json({ order: updatedOrder });
  });

  // ================= ADMIN & STAFF AUTH =================
  app.get('/api/admin/auth-status', (_req, res) => {
    const envPasscode = getConfiguredEnvPasscode();
    const claimed = Boolean(readAdminAuth());
    res.json({
      needsInitialSetup: !envPasscode && !claimed,
      envConfigured: Boolean(envPasscode),
    });
  });

  app.post('/api/admin/claim', (req, res) => {
    const envPasscode = getConfiguredEnvPasscode();
    const existing = readAdminAuth();
    if (envPasscode || existing) {
      res.status(403).json({ error: 'ALREADY_CLAIMED' });
      return;
    }
    const passcode = typeof req.body?.passcode === 'string' ? req.body.passcode.trim() : '';
    if (passcode.length < 4 || passcode.length > 64) {
      res.status(400).json({ error: 'INVALID_PASSCODE_LENGTH' });
      return;
    }
    const salt = crypto.randomBytes(16).toString('hex');
    const hash = hashSecret(passcode, salt);
    writeAdminAuth({ salt, hash, claimedAt: new Date().toISOString() });
    res.json({
      token: issueAdminToken('Owner', 'owner', ALL_PERMISSIONS),
      actor: { name: 'Owner', role: 'owner', permissions: ALL_PERMISSIONS },
    });
  });

  app.post('/api/admin/login', (req, res) => {
    const passcode = typeof req.body?.passcode === 'string' ? req.body.passcode.trim() : '';
    if (!passcode) {
      res.status(400).json({ error: 'MISSING_PASSCODE' });
      return;
    }

    const envPasscode = getConfiguredEnvPasscode();
    if (envPasscode) {
      const a = crypto.createHash('sha256').update(passcode).digest('hex');
      const b = crypto.createHash('sha256').update(envPasscode).digest('hex');
      if (!safeEqualHex(a, b)) {
        res.status(401).json({ error: 'INVALID_PASSCODE' });
        return;
      }
      res.json({
        token: issueAdminToken('Owner', 'owner', ALL_PERMISSIONS),
        actor: { name: 'Owner', role: 'owner', permissions: ALL_PERMISSIONS },
      });
      return;
    }

    const record = readAdminAuth();
    if (!record) {
      res.status(403).json({ error: 'SETUP_REQUIRED' });
      return;
    }

    const candidateHash = hashSecret(passcode, record.salt);
    if (!safeEqualHex(candidateHash, record.hash)) {
      res.status(401).json({ error: 'INVALID_PASSCODE' });
      return;
    }
    res.json({
      token: issueAdminToken('Owner', 'owner', ALL_PERMISSIONS),
      actor: { name: 'Owner', role: 'owner', permissions: ALL_PERMISSIONS },
    });
  });

  app.post('/api/admin/staff-login', (req, res) => {
    const email = typeof req.body?.email === 'string' ? req.body.email.trim().toLowerCase() : '';
    const passcode = typeof req.body?.passcode === 'string' ? req.body.passcode.trim() : '';
    const state = readStoreState();
    const staffMember = state.staff.find(
      (s) => s.active && s.email.toLowerCase() === email,
    );
    if (!staffMember) {
      res.status(401).json({ error: 'INVALID_CREDENTIALS' });
      return;
    }
    const candidateHash = hashSecret(passcode, staffMember.passcodeSalt);
    if (!safeEqualHex(candidateHash, staffMember.passcodeHash)) {
      res.status(401).json({ error: 'INVALID_CREDENTIALS' });
      return;
    }
    res.json({
      token: issueAdminToken(staffMember.name, staffMember.role, staffMember.permissions),
      actor: {
        name: staffMember.name,
        role: staffMember.role,
        permissions: staffMember.permissions,
      },
    });
  });

  // ================= PROTECTED ADMIN WORKSPACE =================
  app.get('/api/admin/state', requireAdmin(), (req: AuthedRequest, res) => {
    const state = readStoreState();
    res.json({
      actor: {
        name: req.admin!.actorName,
        role: req.admin!.role,
        permissions: req.admin!.permissions,
      },
      analytics: computeAnalyticsSummary(state.orders, state.product),
      product: state.product,
      categories: state.categories,
      slides: state.slides,
      video: state.video,
      mediaLibrary: state.mediaLibrary,
      delivery: state.delivery,
      contact: state.contact,
      coupons: state.coupons,
      reviews: state.reviews,
      policies: state.policies,
      seo: state.seo,
      general: state.general,
      design: state.design,
      orders: state.orders,
      customers: state.customers.map(toPublicCustomer),
      staff: state.staff.map(toPublicStaff),
      backups: listBackupSnapshots(),
    });
  });

  app.put('/api/admin/product', requireAdmin('catalog'), (req, res) => {
    const incoming = req.body as Partial<ProductConfig> & { categories?: CategoryItem[] };
    const state = readStoreState();
    const priceMad = Number(incoming.priceMad);
    const compareAtMad = Number(incoming.compareAtMad);
    const maxOrderQty = Number(incoming.maxOrderQty);

    if (!Number.isFinite(priceMad) || priceMad < 1 || priceMad > 50000) {
      res.status(400).json({ error: 'INVALID_PRICE' });
      return;
    }
    if (!Number.isFinite(maxOrderQty) || maxOrderQty < 1 || maxOrderQty > 50) {
      res.status(400).json({ error: 'INVALID_MAX_QTY' });
      return;
    }

    const sizesList =
      Array.isArray(incoming.sizes) && incoming.sizes.length
        ? incoming.sizes.map((s) => String(s).trim()).filter(Boolean)
        : state.product.sizes;

    const nextColors = Array.isArray(incoming.colors)
      ? incoming.colors.map((c, idx) => {
          const fallback = state.product.colors[idx] || state.product.colors[0];
          const cleanStock: Record<string, number> = {};
          for (const size of sizesList) {
            const rawQty = Number(c.stockBySize?.[size] ?? 0);
            cleanStock[size] = Number.isFinite(rawQty) ? Math.max(0, Math.floor(rawQty)) : 0;
          }
          const cleanImages =
            Array.isArray(c.images) && c.images.length
              ? c.images.map((img, iIdx) => ({
                  url: sanitizeImageUrl(img.url, fallback.images[0]?.url || ''),
                  label:
                    img.label ||
                    fallback.images[iIdx]?.label || { ar: 'صورة', fr: 'Vue', en: 'View' },
                  cropPreset: img.cropPreset || 'full',
                }))
              : fallback.images;

          return {
            ...fallback,
            ...c,
            enabled: Boolean(c.enabled),
            images: cleanImages,
            stockBySize: cleanStock,
          };
        })
      : state.product.colors;

    const nextProduct: ProductConfig = {
      ...state.product,
      title: incoming.title || state.product.title,
      subtitle: incoming.subtitle || state.product.subtitle,
      description: incoming.description || state.product.description,
      priceMad: Math.round(priceMad),
      compareAtMad:
        Number.isFinite(compareAtMad) && compareAtMad >= priceMad
          ? Math.round(compareAtMad)
          : Math.round(priceMad),
      maxOrderQty: Math.floor(maxOrderQty),
      sizes: sizesList,
      sizeGuide: Array.isArray(incoming.sizeGuide)
        ? incoming.sizeGuide
        : state.product.sizeGuide,
      colors: nextColors,
    };

    const nextCategories = Array.isArray(incoming.categories)
      ? incoming.categories
      : state.categories;

    writeStoreState({ ...state, product: nextProduct, categories: nextCategories });
    res.json({ product: nextProduct, categories: nextCategories });
  });

  app.put('/api/admin/media', requireAdmin('marketing'), (req, res) => {
    const body = req.body as {
      slides?: HeroSlide[];
      video?: VideoSettings;
      mediaLibrary?: StoreState['mediaLibrary'];
    };
    const state = readStoreState();

    const nextSlides =
      Array.isArray(body.slides) && body.slides.length > 0
        ? body.slides.map((s, idx) => ({
            id: s.id || `slide-${idx + 1}`,
            image: sanitizeImageUrl(s.image, '/src/assets/images/hero_lifestyle_sand_1796673383771.jpg'),
            title: s.title,
            subtitle: s.subtitle,
            ctaLabel: s.ctaLabel,
            targetColor: s.targetColor,
          }))
        : state.slides;

    const nextVideo: VideoSettings = body.video
      ? {
          enabled: Boolean(body.video.enabled),
          title: body.video.title || state.video.title,
          subtitle: body.video.subtitle || state.video.subtitle,
          videoUrl: sanitizeImageUrl(body.video.videoUrl, ''),
          posterUrl: sanitizeImageUrl(body.video.posterUrl, state.video.posterUrl),
        }
      : state.video;

    const nextMediaLibrary = Array.isArray(body.mediaLibrary)
      ? body.mediaLibrary.map((m) => ({
          id: String(m.id || `media-${Date.now()}`),
          label: String(m.label || 'Media'),
          url: sanitizeImageUrl(m.url, '/src/assets/images/clog_beige_1796672438374.jpg'),
        }))
      : state.mediaLibrary;

    writeStoreState({
      ...state,
      slides: nextSlides,
      video: nextVideo,
      mediaLibrary: nextMediaLibrary,
    });
    res.json({ slides: nextSlides, video: nextVideo, mediaLibrary: nextMediaLibrary });
  });

  app.put('/api/admin/delivery', requireAdmin('shipping'), (req, res) => {
    const body = req.body as DeliverySettings;
    const state = readStoreState();
    const defaultFeeMad = Math.max(
      0,
      Math.round(Number(body.defaultFeeMad ?? state.delivery.defaultFeeMad)),
    );
    const freeThresholdMad = Math.max(
      0,
      Math.round(Number(body.freeThresholdMad ?? state.delivery.freeThresholdMad)),
    );
    const cities =
      Array.isArray(body.cities) && body.cities.length > 0
        ? body.cities.map((c) => ({
            id: String(c.id).trim(),
            city: c.city,
            feeMad: Math.max(0, Math.round(Number(c.feeMad ?? 0))),
            freeDelivery: Boolean(c.freeDelivery),
            estimatedDays: String(c.estimatedDays || 'Configurable'),
          }))
        : state.delivery.cities;

    const nextDelivery: DeliverySettings = { defaultFeeMad, freeThresholdMad, cities };
    writeStoreState({ ...state, delivery: nextDelivery });
    res.json({ delivery: nextDelivery });
  });

  app.put('/api/admin/coupons', requireAdmin('marketing'), (req, res) => {
    const incoming = Array.isArray(req.body?.coupons) ? (req.body.coupons as CouponRule[]) : [];
    const state = readStoreState();
    const nextCoupons: CouponRule[] = incoming
      .filter((c) => c.code && c.code.trim().length >= 2)
      .map((c) => ({
        id: String(c.id || `coupon-${Date.now()}`),
        code: c.code.trim().toUpperCase(),
        type: c.type === 'fixed' ? 'fixed' : 'percent',
        value: Math.max(1, Math.round(Number(c.value || 0))),
        minOrderMad: Math.max(0, Math.round(Number(c.minOrderMad || 0))),
        active: Boolean(c.active),
        expiresAt: c.expiresAt || undefined,
      }));
    writeStoreState({ ...state, coupons: nextCoupons });
    res.json({ coupons: nextCoupons });
  });

  app.patch('/api/admin/reviews/:id', requireAdmin('marketing'), (req, res) => {
    const id = String(req.params.id || '');
    const approved = Boolean(req.body?.approved);
    const state = readStoreState();
    const nextReviews = state.reviews.map((r) => (r.id === id ? { ...r, approved } : r));
    writeStoreState({ ...state, reviews: nextReviews });
    res.json({ reviews: nextReviews });
  });

  app.delete('/api/admin/reviews/:id', requireAdmin('marketing'), (req, res) => {
    const id = String(req.params.id || '');
    const state = readStoreState();
    const nextReviews = state.reviews.filter((r) => r.id !== id);
    writeStoreState({ ...state, reviews: nextReviews });
    res.json({ reviews: nextReviews });
  });

  app.put('/api/admin/policies', requireAdmin('policies'), (req, res) => {
    const incoming = Array.isArray(req.body?.policies) ? (req.body.policies as PolicyPage[]) : [];
    const state = readStoreState();
    const nextPolicies = incoming.map((p) => ({
      ...p,
      requiresLegalReview: Boolean(p.requiresLegalReview),
      updatedAt: new Date().toISOString(),
    }));
    writeStoreState({ ...state, policies: nextPolicies });
    res.json({ policies: nextPolicies });
  });

  app.put('/api/admin/seo', requireAdmin('seo'), (req, res) => {
    const incoming = req.body as SeoSettings;
    const state = readStoreState();
    const nextSeo: SeoSettings = {
      metaTitle: incoming.metaTitle || state.seo.metaTitle,
      metaDescription: incoming.metaDescription || state.seo.metaDescription,
      keywords: typeof incoming.keywords === 'string' ? incoming.keywords.trim() : state.seo.keywords,
      ogImage: sanitizeImageUrl(incoming.ogImage, state.seo.ogImage),
    };
    writeStoreState({ ...state, seo: nextSeo });
    res.json({ seo: nextSeo });
  });

  app.put('/api/admin/contact', requireAdmin('settings'), (req, res) => {
    const body = req.body as ContactInfo;
    const state = readStoreState();
    const nextContact: ContactInfo = {
      brandName:
        typeof body.brandName === 'string' && body.brandName.trim()
          ? body.brandName.trim()
          : state.contact.brandName,
      phone: typeof body.phone === 'string' ? body.phone.trim() : state.contact.phone,
      whatsapp: typeof body.whatsapp === 'string' ? body.whatsapp.trim() : state.contact.whatsapp,
      email: typeof body.email === 'string' ? body.email.trim() : state.contact.email,
      instagram:
        sanitizeImageUrl(body.instagram, state.contact.instagram) || state.contact.instagram,
      tiktok: sanitizeImageUrl(body.tiktok, state.contact.tiktok) || state.contact.tiktok,
      address: body.address || state.contact.address,
      hours: body.hours || state.contact.hours,
      announcements:
        Array.isArray(body.announcements) && body.announcements.length > 0
          ? body.announcements
          : state.contact.announcements,
    };
    writeStoreState({ ...state, contact: nextContact });
    res.json({ contact: nextContact });
  });

  app.put('/api/admin/general', requireAdmin('settings'), (req, res) => {
    const body = req.body as GeneralStoreSettings;
    const state = readStoreState();
    const nextGeneral: GeneralStoreSettings = {
      storeName: typeof body.storeName === 'string' && body.storeName.trim() ? body.storeName.trim() : state.general.storeName,
      currency: 'MAD',
      codEnabled: Boolean(body.codEnabled),
      guestCheckoutEnabled: Boolean(body.guestCheckoutEnabled),
      reviewsAutoApprove: Boolean(body.reviewsAutoApprove),
      floatingWhatsappEnabled: Boolean(body.floatingWhatsappEnabled),
    };
    writeStoreState({ ...state, general: nextGeneral });
    res.json({ general: nextGeneral });
  });

  app.post('/api/admin/staff', requireAdmin('staff'), (req, res) => {
    const name = typeof req.body?.name === 'string' ? req.body.name.trim() : '';
    const email = typeof req.body?.email === 'string' ? req.body.email.trim().toLowerCase() : '';
    const passcode = typeof req.body?.passcode === 'string' ? req.body.passcode.trim() : '';
    const role = (req.body?.role === 'manager' ? 'manager' : 'support') as StaffRole;
    const permissions = Array.isArray(req.body?.permissions)
      ? (req.body.permissions.filter((p: unknown) =>
          ALL_PERMISSIONS.includes(p as StaffPermission),
        ) as StaffPermission[])
      : (['orders'] as StaffPermission[]);

    if (name.length < 2 || !validateEmail(email) || passcode.length < 4) {
      res.status(400).json({ error: 'INVALID_STAFF_INPUT' });
      return;
    }

    const state = readStoreState();
    if (state.staff.some((s) => s.email.toLowerCase() === email)) {
      res.status(409).json({ error: 'STAFF_EMAIL_EXISTS' });
      return;
    }

    const salt = crypto.randomBytes(16).toString('hex');
    const hash = hashSecret(passcode, salt);
    const newStaff: StaffRecord = {
      id: `staff-${crypto.randomBytes(4).toString('hex')}`,
      name,
      email,
      role,
      permissions,
      active: true,
      passcodeSalt: salt,
      passcodeHash: hash,
      createdAt: new Date().toISOString(),
    };

    writeStoreState({ ...state, staff: [newStaff, ...state.staff] });
    res.status(201).json({ staff: [newStaff, ...state.staff].map(toPublicStaff) });
  });

  app.patch('/api/admin/staff/:id', requireAdmin('staff'), (req, res) => {
    const id = String(req.params.id || '');
    const state = readStoreState();
    const nextStaff = state.staff.map((s) => {
      if (s.id !== id) return s;
      return {
        ...s,
        active: typeof req.body?.active === 'boolean' ? req.body.active : s.active,
        permissions: Array.isArray(req.body?.permissions)
          ? (req.body.permissions.filter((p: unknown) =>
              ALL_PERMISSIONS.includes(p as StaffPermission),
            ) as StaffPermission[])
          : s.permissions,
      };
    });
    writeStoreState({ ...state, staff: nextStaff });
    res.json({ staff: nextStaff.map(toPublicStaff) });
  });

  app.delete('/api/admin/staff/:id', requireAdmin('staff'), (req, res) => {
    const id = String(req.params.id || '');
    const state = readStoreState();
    const nextStaff = state.staff.filter((s) => s.id !== id);
    writeStoreState({ ...state, staff: nextStaff });
    res.json({ staff: nextStaff.map(toPublicStaff) });
  });

  app.put('/api/admin/design', requireAdmin('settings'), (req, res) => {
    const body = req.body as Partial<StoreDesignConfig>;
    const state = readStoreState();
    const cur = state.design;

    const nextLogo = {
      emblemUrl: sanitizeImageUrl(body.logo?.emblemUrl, cur.logo.emblemUrl),
      fullLightUrl: sanitizeImageUrl(body.logo?.fullLightUrl, cur.logo.fullLightUrl),
      fullDarkUrl: sanitizeImageUrl(body.logo?.fullDarkUrl, cur.logo.fullDarkUrl),
      headerHeightPx: Math.min(
        64,
        Math.max(24, Math.round(Number(body.logo?.headerHeightPx ?? cur.logo.headerHeightPx))),
      ),
      showWordmarkInHeader:
        typeof body.logo?.showWordmarkInHeader === 'boolean'
          ? body.logo.showWordmarkInHeader
          : cur.logo.showWordmarkInHeader,
      tagline:
        typeof body.logo?.tagline === 'string'
          ? body.logo.tagline.trim().slice(0, 80)
          : cur.logo.tagline,
    };

    const rawRadius = body.theme?.buttonRadius;
    const buttonRadius =
      rawRadius === 'rounded' || rawRadius === 'square' || rawRadius === 'pill'
        ? rawRadius
        : cur.theme.buttonRadius;

    const nextTheme = {
      presetId:
        typeof body.theme?.presetId === 'string' && body.theme.presetId.trim()
          ? body.theme.presetId.trim().slice(0, 40)
          : cur.theme.presetId,
      canvasBg: normalizeHexColor(body.theme?.canvasBg, cur.theme.canvasBg),
      surfaceBg: normalizeHexColor(body.theme?.surfaceBg, cur.theme.surfaceBg),
      inkColor: normalizeHexColor(body.theme?.inkColor, cur.theme.inkColor),
      darkBg: normalizeHexColor(body.theme?.darkBg, cur.theme.darkBg),
      borderColor: normalizeHexColor(body.theme?.borderColor, cur.theme.borderColor),
      accentColor: normalizeHexColor(body.theme?.accentColor, cur.theme.accentColor),
      buttonRadius,
    };

    const nextSections = body.sections
      ? normalizeHomeSections(body.sections)
      : cur.sections;

    const nextCopy = {
      ...cur.copy,
      ...(body.copy || {}),
      midBannerImage: body.copy?.midBannerImage
        ? sanitizeImageUrl(body.copy.midBannerImage, '/src/assets/images/hero_mips_clogs_1796672435332.jpg')
        : body.copy?.midBannerImage === ''
          ? undefined
          : cur.copy.midBannerImage,
    };

    const nextDesign: StoreDesignConfig = {
      logo: nextLogo,
      theme: nextTheme,
      sections: nextSections,
      copy: nextCopy,
    };

    writeStoreState({ ...state, design: nextDesign });
    res.json({ design: nextDesign });
  });

  app.post('/api/admin/change-passcode', requireAdmin(), (req: AuthedRequest, res) => {
    if (req.admin?.role !== 'owner') {
      res.status(403).json({ error: 'OWNER_ONLY' });
      return;
    }
    if (getConfiguredEnvPasscode()) {
      res.status(409).json({ error: 'ENV_PASSCODE_OVERRIDES' });
      return;
    }
    const nextPasscode = typeof req.body?.nextPasscode === 'string' ? req.body.nextPasscode.trim() : '';
    if (nextPasscode.length < 4 || nextPasscode.length > 64) {
      res.status(400).json({ error: 'INVALID_PASSCODE_LENGTH' });
      return;
    }
    const salt = crypto.randomBytes(16).toString('hex');
    const hash = hashSecret(nextPasscode, salt);
    writeAdminAuth({ salt, hash, claimedAt: new Date().toISOString() });
    res.json({ ok: true });
  });

  app.post('/api/admin/backups', requireAdmin('settings'), (_req, res) => {
    const filename = createBackupSnapshot('admin');
    res.status(201).json({ filename, backups: listBackupSnapshots() });
  });

  app.post('/api/admin/backups/restore', requireAdmin('settings'), (req, res) => {
    const filename = typeof req.body?.filename === 'string' ? req.body.filename.trim() : '';
    const restored = restoreBackupSnapshot(filename);
    if (!restored) {
      res.status(404).json({ error: 'BACKUP_NOT_FOUND' });
      return;
    }
    res.json({ ok: true, backups: listBackupSnapshots() });
  });

  app.patch('/api/admin/orders/:orderNumber/status', requireAdmin('orders'), (req, res) => {
    const orderNumber = String(req.params.orderNumber || '').trim().toUpperCase();
    const status = String(req.body?.status || '') as OrderStatus;
    if (!VALID_STATUSES.includes(status)) {
      res.status(400).json({ error: 'INVALID_STATUS' });
      return;
    }

    const state = readStoreState();
    const idx = state.orders.findIndex((o) => o.orderNumber.toUpperCase() === orderNumber);
    if (idx === -1) {
      res.status(404).json({ error: 'ORDER_NOT_FOUND' });
      return;
    }

    const prevOrder = state.orders[idx];
    let nextProduct = state.product;

    if (prevOrder.status !== 'cancelled' && status === 'cancelled') {
      nextProduct = {
        ...state.product,
        colors: state.product.colors.map((color) => {
          const nextStock = { ...color.stockBySize };
          for (const item of prevOrder.items) {
            if (item.colorKey === color.key) {
              nextStock[item.size] = (nextStock[item.size] || 0) + item.quantity;
            }
          }
          return { ...color, stockBySize: nextStock };
        }),
      };
    }

    const updatedOrder: OrderRecord = {
      ...prevOrder,
      status,
      updatedAt: new Date().toISOString(),
    };

    const nextOrders = [...state.orders];
    nextOrders[idx] = updatedOrder;

    writeStoreState({ ...state, product: nextProduct, orders: nextOrders });
    res.json({ order: updatedOrder, product: nextProduct });
  });

  if (!IS_PROD) {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`MIPS STORE server running on http://localhost:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start MIPS STORE server:', err);
  process.exit(1);
});
