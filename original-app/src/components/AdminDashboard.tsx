import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowDown,
  ArrowUp,
  BarChart3,
  Check,
  Cloud,
  Copy,
  Database,
  Download,
  ExternalLink,
  Globe,
  KeyRound,
  LogOut,
  MessageCircle,
  Palette,
  Phone,
  Plus,
  RotateCcw,
  Save,
  Search,
  Shield,
  Trash2,
  Upload,
} from 'lucide-react';
import type { User } from 'firebase/auth';
import firebaseConfig from '../../firebase-applet-config.json';
import {
  BOOTSTRAPPED_ADMIN_EMAIL,
  checkIsFirebaseAdmin,
  deleteFirestoreOrder,
  saveFirestoreStorefront,
  signInAdminWithGoogle,
  signOutAdminFirebase,
  subscribeFirebaseAuth,
  subscribeFirestoreOrders,
  updateFirestoreOrderStatus,
} from '../lib/firebase';
import {
  buildCustomerTelHref,
  buildOrderWhatsappConfirmLink,
  exportOrdersToCsv,
} from '../lib/ordersTools';
import {
  computeAnalyticsSummary,
  normalizeHomeSections,
  pickText,
  sortCitiesForLocale,
  type AnalyticsSummary,
  type ButtonRadiusMode,
  type CategoryItem,
  type ColorKey,
  type ContactInfo,
  type CouponRule,
  type CustomerPublicProfile,
  type DeliverySettings,
  type FaqItemConfig,
  type GeneralStoreSettings,
  type HeroSlide,
  type HomeSectionId,
  type Locale,
  type MediaAsset,
  type OrderRecord,
  type OrderStatus,
  type PolicyPage,
  type PolicySlug,
  type ProductConfig,
  type ReviewItem,
  type SeoSettings,
  type StaffPermission,
  type StaffPublicRecord,
  type StaffRole,
  type StoreDesignConfig,
  type StoreThemeConfig,
  type VideoSettings,
} from '../shared/commerce';
import type { Translations } from '../shared/i18n';

interface StorefrontFallback {
  product: ProductConfig;
  categories: CategoryItem[];
  slides: HeroSlide[];
  video: VideoSettings;
  delivery: DeliverySettings;
  contact: ContactInfo;
  policies: PolicyPage[];
  seo: SeoSettings;
  general: GeneralStoreSettings;
  design?: StoreDesignConfig;
  reviews: ReviewItem[];
}

interface AdminDashboardProps {
  locale: Locale;
  t: Translations;
  adminToken: string | null;
  onSetAdminToken: (token: string | null) => void;
  onStorefrontUpdated: () => Promise<void>;
  onPreviewStore?: () => void;
  fallbackStorefront?: StorefrontFallback | null;
}

type AdminTab =
  | 'orders'
  | 'analytics'
  | 'design'
  | 'inventory'
  | 'shipping'
  | 'coupons'
  | 'media'
  | 'reviews'
  | 'policies'
  | 'seo'
  | 'staff'
  | 'settings'
  | 'domain';

interface AdminActor {
  name: string;
  role: StaffRole;
  permissions: StaffPermission[];
}

interface AdminWorkspacePayload {
  actor: AdminActor;
  analytics: AnalyticsSummary;
  product: ProductConfig;
  categories: CategoryItem[];
  slides: HeroSlide[];
  video: VideoSettings;
  mediaLibrary: MediaAsset[];
  delivery: DeliverySettings;
  contact: ContactInfo;
  coupons: CouponRule[];
  reviews: ReviewItem[];
  policies: PolicyPage[];
  seo: SeoSettings;
  general: GeneralStoreSettings;
  design: StoreDesignConfig;
  orders: OrderRecord[];
  customers: CustomerPublicProfile[];
  staff: StaffPublicRecord[];
  backups: Array<{ filename: string; createdAt: string; bytes: number }>;
}

const TAB_PERMISSION_MAP: Record<AdminTab, StaffPermission> = {
  orders: 'orders',
  analytics: 'analytics',
  design: 'settings',
  inventory: 'catalog',
  shipping: 'shipping',
  coupons: 'marketing',
  media: 'marketing',
  reviews: 'marketing',
  policies: 'policies',
  seo: 'seo',
  staff: 'staff',
  settings: 'settings',
  domain: 'settings',
};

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

const THEME_PRESETS: Array<{
  id: string;
  labels: Record<Locale, string>;
  theme: StoreThemeConfig;
}> = [
  {
    id: 'sand-editorial',
    labels: {
      ar: 'رملي دافئ (الأصلي)',
      fr: 'Sable Éditorial (Original)',
      en: 'Sand Editorial (Original)',
    },
    theme: {
      presetId: 'sand-editorial',
      canvasBg: '#FAF8F1',
      surfaceBg: '#F3EFE2',
      inkColor: '#141413',
      darkBg: '#141413',
      borderColor: '#EAE2D6',
      accentColor: '#C9B28B',
      buttonRadius: 'pill',
    },
  },
  {
    id: 'pure-white',
    labels: {
      ar: 'أبيض معرض نقي',
      fr: 'Galerie Blanc Pur',
      en: 'Pure White Gallery',
    },
    theme: {
      presetId: 'pure-white',
      canvasBg: '#FFFFFF',
      surfaceBg: '#F5F5F4',
      inkColor: '#111111',
      darkBg: '#141413',
      borderColor: '#E5E5E3',
      accentColor: '#C9B28B',
      buttonRadius: 'rounded',
    },
  },
  {
    id: 'sage-botanical',
    labels: {
      ar: 'زيتوني هادئ',
      fr: 'Sauge Botanique',
      en: 'Sage Botanical',
    },
    theme: {
      presetId: 'sage-botanical',
      canvasBg: '#F6F7F2',
      surfaceBg: '#EAEDE1',
      inkColor: '#1F2418',
      darkBg: '#1C2117',
      borderColor: '#DCE1D0',
      accentColor: '#8B9A6D',
      buttonRadius: 'pill',
    },
  },
  {
    id: 'cocoa-warmth',
    labels: {
      ar: 'كاكاو دافئ',
      fr: 'Cacao Chaleureux',
      en: 'Cocoa Warmth',
    },
    theme: {
      presetId: 'cocoa-warmth',
      canvasBg: '#FAF6F2',
      surfaceBg: '#EFE5DA',
      inkColor: '#2A1E17',
      darkBg: '#221812',
      borderColor: '#E4D7C8',
      accentColor: '#C89E70',
      buttonRadius: 'rounded',
    },
  },
];

function createEmptyLocalized(val = ''): { ar: string; fr: string; en: string } {
  return { ar: val, fr: val, en: val };
}

export const AdminDashboard: React.FC<AdminDashboardProps> = ({
  locale,
  t,
  adminToken,
  onSetAdminToken,
  onStorefrontUpdated,
  onPreviewStore,
  fallbackStorefront,
}) => {
  const [authStatus, setAuthStatus] = useState<{
    loading: boolean;
    needsInitialSetup: boolean;
  }>({ loading: true, needsInitialSetup: false });

  const [firebaseAuth, setFirebaseAuth] = useState<{
    ready: boolean;
    user: User | null;
    isAdmin: boolean;
  }>({ ready: false, user: null, isAdmin: false });
  const [cloudOrders, setCloudOrders] = useState<OrderRecord[]>([]);
  const [orderSearch, setOrderSearch] = useState('');
  const [orderStatusFilter, setOrderStatusFilter] = useState<'all' | OrderStatus>('all');
  const [copiedKey, setCopiedKey] = useState('');

  const [loginMode, setLoginMode] = useState<'owner' | 'staff'>('owner');
  const [staffEmail, setStaffEmail] = useState('');
  const [passcode, setPasscode] = useState('');
  const [authError, setAuthError] = useState('');

  const [activeTab, setActiveTab] = useState<AdminTab>('orders');
  const [workspace, setWorkspace] = useState<AdminWorkspacePayload | null>(null);

  // Editable drafts
  const [designDraft, setDesignDraft] = useState<StoreDesignConfig | null>(null);
  const [productDraft, setProductDraft] = useState<ProductConfig | null>(null);
  const [categoriesDraft, setCategoriesDraft] = useState<CategoryItem[]>([]);
  const [slidesDraft, setSlidesDraft] = useState<HeroSlide[]>([]);
  const [videoDraft, setVideoDraft] = useState<VideoSettings | null>(null);
  const [mediaLibraryDraft, setMediaLibraryDraft] = useState<MediaAsset[]>([]);
  const [deliveryDraft, setDeliveryDraft] = useState<DeliverySettings | null>(null);
  const [couponsDraft, setCouponsDraft] = useState<CouponRule[]>([]);
  const [policiesDraft, setPoliciesDraft] = useState<PolicyPage[]>([]);
  const [selectedPolicySlug, setSelectedPolicySlug] = useState<PolicySlug>('privacy');
  const [seoDraft, setSeoDraft] = useState<SeoSettings | null>(null);
  const [contactDraft, setContactDraft] = useState<ContactInfo | null>(null);
  const [generalDraft, setGeneralDraft] = useState<GeneralStoreSettings | null>(null);
  const [cityQuery, setCityQuery] = useState('');

  // New staff form
  const [newStaffName, setNewStaffName] = useState('');
  const [newStaffEmail, setNewStaffEmail] = useState('');
  const [newStaffPasscode, setNewStaffPasscode] = useState('');
  const [newStaffRole, setNewStaffRole] = useState<'manager' | 'support'>('manager');
  const [newStaffPerms, setNewStaffPerms] = useState<StaffPermission[]>(['orders', 'catalog']);

  // New media asset form
  const [newMediaLabel, setNewMediaLabel] = useState('');
  const [newMediaUrl, setNewMediaUrl] = useState('');

  // Upload & Passcode UI state
  const [uploadingKey, setUploadingKey] = useState<string | null>(null);
  const [nextOwnerPasscode, setNextOwnerPasscode] = useState('');

  const [savingMsg, setSavingMsg] = useState('');
  const [errorMsg, setErrorMsg] = useState('');

  useEffect(() => {
    let active = true;
    fetch('/api/admin/auth-status')
      .then(async (r) => {
        const ctype = r.headers.get('content-type') || '';
        if (!r.ok || !ctype.includes('application/json')) return null;
        return r.json();
      })
      .then((data) => {
        if (active) {
          setAuthStatus({
            loading: false,
            needsInitialSetup: Boolean(data?.needsInitialSetup),
          });
        }
      })
      .catch(() => {
        if (active) setAuthStatus({ loading: false, needsInitialSetup: false });
      });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    let mounted = true;
    const unsubscribe = subscribeFirebaseAuth(async ({ ready, user }) => {
      let isAdmin = false;
      if (user) {
        try {
          isAdmin = await checkIsFirebaseAdmin(user);
        } catch {
          isAdmin = false;
        }
      }
      if (mounted) {
        setFirebaseAuth({ ready, user, isAdmin });
      }
    });
    return () => {
      mounted = false;
      unsubscribe();
    };
  }, []);

  useEffect(() => {
    if (!firebaseAuth.ready || !firebaseAuth.isAdmin) {
      setCloudOrders([]);
      return;
    }
    const unsubscribe = subscribeFirestoreOrders(
      (ordersList) => {
        setCloudOrders(ordersList);
      },
      (err) => {
        setErrorMsg(err.message);
      },
    );
    return unsubscribe;
  }, [firebaseAuth.ready, firebaseAuth.isAdmin]);

  const loadWorkspace = async (token: string) => {
    try {
      const res = await fetch('/api/admin/state', {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (res.status === 401) {
        onSetAdminToken(null);
        return;
      }
      const data = (await res.json()) as AdminWorkspacePayload;
      setWorkspace(data);
      setDesignDraft({
        ...data.design,
        sections: normalizeHomeSections(data.design?.sections),
      });
      setProductDraft(data.product);
      setCategoriesDraft(data.categories || []);
      setSlidesDraft(data.slides);
      setVideoDraft(data.video);
      setMediaLibraryDraft(data.mediaLibrary || []);
      setDeliveryDraft(data.delivery);
      setCouponsDraft(data.coupons || []);
      setPoliciesDraft(data.policies || []);
      setSeoDraft(data.seo);
      setContactDraft(data.contact);
      setGeneralDraft(data.general);

      if (data.actor && data.actor.role !== 'owner') {
        const firstAllowed = (Object.keys(TAB_PERMISSION_MAP) as AdminTab[]).find((tab) =>
          data.actor.permissions.includes(TAB_PERMISSION_MAP[tab]),
        );
        if (firstAllowed) {
          setActiveTab((curr) =>
            data.actor.permissions.includes(TAB_PERMISSION_MAP[curr]) ? curr : firstAllowed,
          );
        }
      }
    } catch {
      setErrorMsg('Failed to load workspace.');
    }
  };

  useEffect(() => {
    if (adminToken) {
      loadWorkspace(adminToken);
    } else if (firebaseAuth.isAdmin && fallbackStorefront && !workspace) {
      const defDesign: StoreDesignConfig = fallbackStorefront.design || {
        logo: {
          emblemUrl: '/assets/logo-emblem-transparent.png',
          fullLightUrl: '/assets/logo-full-transparent.png',
          fullDarkUrl: '/assets/logo-full-dark-transparent.png',
          headerHeightPx: 40,
          showWordmarkInHeader: true,
          tagline: 'Step Into Your Style',
        },
        theme: THEME_PRESETS[0].theme,
        sections: normalizeHomeSections(),
        copy: {},
      };
      setWorkspace({
        actor: {
          name: firebaseAuth.user?.displayName || firebaseAuth.user?.email || 'Owner',
          role: 'owner',
          permissions: ALL_PERMISSIONS,
        },
        analytics: computeAnalyticsSummary(cloudOrders, fallbackStorefront.product),
        product: fallbackStorefront.product,
        categories: fallbackStorefront.categories,
        slides: fallbackStorefront.slides,
        video: fallbackStorefront.video,
        mediaLibrary: [],
        delivery: fallbackStorefront.delivery,
        contact: fallbackStorefront.contact,
        coupons: [],
        reviews: fallbackStorefront.reviews,
        policies: fallbackStorefront.policies,
        seo: fallbackStorefront.seo,
        general: fallbackStorefront.general,
        design: defDesign,
        orders: cloudOrders,
        customers: [],
        staff: [],
        backups: [],
      });
      setDesignDraft({ ...defDesign, sections: normalizeHomeSections(defDesign.sections) });
      setProductDraft(fallbackStorefront.product);
      setCategoriesDraft(fallbackStorefront.categories || []);
      setSlidesDraft(fallbackStorefront.slides);
      setVideoDraft(fallbackStorefront.video);
      setDeliveryDraft(fallbackStorefront.delivery);
      setPoliciesDraft(fallbackStorefront.policies || []);
      setSeoDraft(fallbackStorefront.seo);
      setContactDraft(fallbackStorefront.contact);
      setGeneralDraft(fallbackStorefront.general);
    }
  }, [adminToken, firebaseAuth.isAdmin, fallbackStorefront]);

  const handleAuthSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError('');
    const endpoint = authStatus.needsInitialSetup
      ? '/api/admin/claim'
      : loginMode === 'staff'
        ? '/api/admin/staff-login'
        : '/api/admin/login';

    try {
      const res = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(
          loginMode === 'staff' && !authStatus.needsInitialSetup
            ? { email: staffEmail, passcode }
            : { passcode },
        ),
      });
      const data = await res.json();
      if (!res.ok || !data?.token) {
        setAuthError(data?.error || 'Invalid credentials');
        return;
      }
      setPasscode('');
      setAuthStatus({ loading: false, needsInitialSetup: false });
      onSetAdminToken(data.token as string);
    } catch {
      setAuthError('Authentication failed');
    }
  };

  const notify = (msg = t.admin.savedSuccess) => {
    setSavingMsg(msg);
    window.setTimeout(() => setSavingMsg(''), 3200);
  };

  const syncCurrentDraftsToFirestore = async () => {
    if (!firebaseAuth.isAdmin || !productDraft || !generalDraft || !deliveryDraft || !contactDraft) {
      return;
    }
    const payload: Record<string, unknown> = {
      product: productDraft,
      categories: categoriesDraft,
      slides: slidesDraft,
      video: videoDraft,
      delivery: deliveryDraft,
      contact: contactDraft,
      policies: policiesDraft,
      seo: seoDraft,
      general: generalDraft,
      design: designDraft,
      reviews: (workspace?.reviews || []).filter((r) => r.approved),
    };
    await saveFirestoreStorefront(
      generalDraft.storeName,
      productDraft.priceMad,
      productDraft.compareAtMad,
      payload,
    );
  };

  const apiCall = async (url: string, method: string, body?: unknown, customNotice?: string) => {
    setErrorMsg('');
    if (adminToken) {
      const res = await fetch(url, {
        method,
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${adminToken}`,
        },
        body: body !== undefined ? JSON.stringify(body) : undefined,
      });
      if (!res.ok) {
        const errData = await res.json().catch(() => ({}));
        setErrorMsg(errData?.error || 'Action failed');
        return false;
      }
      if (firebaseAuth.isAdmin && method === 'PUT') {
        await syncCurrentDraftsToFirestore().catch(() => {});
      }
      await onStorefrontUpdated();
      await loadWorkspace(adminToken);
      notify(customNotice);
      return true;
    }

    if (firebaseAuth.isAdmin) {
      try {
        await syncCurrentDraftsToFirestore();
        await onStorefrontUpdated();
        notify(customNotice);
        return true;
      } catch (err) {
        setErrorMsg(err instanceof Error ? err.message : 'Cloud sync failed');
        return false;
      }
    }
    return false;
  };

  const uploadFileToServer = async (
    file: File,
    label: string,
    slotKey: string,
  ): Promise<string | null> => {
    if (!adminToken) return null;
    if (!['image/png', 'image/jpeg', 'image/webp'].includes(file.type)) {
      setErrorMsg('PNG, JPG, or WEBP only.');
      return null;
    }
    if (file.size > 5 * 1024 * 1024) {
      setErrorMsg('Max file size is 5MB.');
      return null;
    }

    setErrorMsg('');
    setUploadingKey(slotKey);
    try {
      const dataUrl = await new Promise<string>((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(String(reader.result || ''));
        reader.onerror = () => reject(new Error('READ_FAILED'));
        reader.readAsDataURL(file);
      });

      const res = await fetch('/api/admin/upload', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${adminToken}`,
        },
        body: JSON.stringify({
          mimeType: file.type,
          dataBase64: dataUrl,
          label: label || file.name,
        }),
      });
      const payload = await res.json().catch(() => ({}));
      if (!res.ok || !payload?.url) {
        setErrorMsg(payload?.error || 'Upload failed');
        return null;
      }
      if (Array.isArray(payload.mediaLibrary)) {
        setMediaLibraryDraft(payload.mediaLibrary as MediaAsset[]);
      }
      notify(t.admin.savedSuccess);
      return String(payload.url);
    } catch {
      setErrorMsg('Upload failed');
      return null;
    } finally {
      setUploadingKey(null);
    }
  };

  const isAuthed = Boolean(adminToken || firebaseAuth.isAdmin);

  const handleGoogleAdminSignIn = async () => {
    setAuthError('');
    try {
      const user = await signInAdminWithGoogle();
      const allowed = await checkIsFirebaseAdmin(user);
      if (!allowed) {
        await signOutAdminFirebase();
        setAuthError(
          locale === 'fr'
            ? `Compte non autorisé (${user.email}). Connectez-vous avec ${BOOTSTRAPPED_ADMIN_EMAIL}.`
            : `هذا الحساب (${user.email}) غير مخوّل. يرجى الدخول بحساب ${BOOTSTRAPPED_ADMIN_EMAIL}.`,
        );
      }
    } catch (err) {
      setAuthError(err instanceof Error ? err.message : 'Google Sign-In failed');
    }
  };

  const mergedOrders = useMemo(() => {
    const byId = new Map<string, OrderRecord>();
    for (const o of workspace?.orders || []) {
      byId.set(o.orderNumber, o);
    }
    for (const co of cloudOrders) {
      const existingOrder = byId.get(co.orderNumber);
      if (!existingOrder) {
        byId.set(co.orderNumber, co);
      } else {
        const cloudNewer = new Date(co.updatedAt).getTime() >= new Date(existingOrder.updatedAt).getTime();
        byId.set(co.orderNumber, cloudNewer ? { ...existingOrder, ...co } : existingOrder);
      }
    }
    return Array.from(byId.values()).sort(
      (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime(),
    );
  }, [workspace?.orders, cloudOrders]);

  const filteredOrders = useMemo(() => {
    const q = orderSearch.trim().toLowerCase();
    return mergedOrders.filter((o) => {
      if (orderStatusFilter !== 'all' && o.status !== orderStatusFilter) return false;
      if (!q) return true;
      return (
        o.orderNumber.toLowerCase().includes(q) ||
        o.customer.fullName.toLowerCase().includes(q) ||
        o.customer.phone.toLowerCase().includes(q) ||
        pickText(o.customer.cityName, locale).toLowerCase().includes(q)
      );
    });
  }, [mergedOrders, orderSearch, orderStatusFilter, locale]);

  const liveAnalytics = useMemo(() => {
    if (!workspace?.product) return workspace?.analytics;
    return computeAnalyticsSummary(mergedOrders, workspace.product);
  }, [mergedOrders, workspace?.product, workspace?.analytics]);

  if (!isAuthed) {
    return (
      <section className="py-12 sm:py-16 px-4 max-w-md mx-auto">
        <div className="bg-white border border-[#EAE2D6] rounded-lg p-6 sm:p-7 space-y-5">
          <div className="flex items-center gap-3.5">
            <img
              src="/assets/logo-emblem-transparent.png"
              alt="MIPS STORE"
              className="h-12 w-auto object-contain shrink-0"
            />
            <div>
              <h1 className="font-display text-2xl font-bold text-[#111111]">
                {authStatus.needsInitialSetup ? t.admin.claimTitle : t.admin.loginTitle}
              </h1>
              <p className="text-sm text-[#5C574F] mt-0.5">
                {authStatus.needsInitialSetup ? t.admin.claimDesc : t.admin.loginDesc}
              </p>
            </div>
          </div>

          {/* Free Cloud Google Sign-In (Works on Cloudflare Pages & AI Studio) */}
          <div className="p-4 bg-[#F7F4EF] border border-[#EAE2D6] rounded-lg space-y-2.5">
            <div className="flex items-center gap-2 text-xs font-bold text-[#111111]">
              <Cloud className="w-4 h-4" />
              <span>
                {locale === 'fr'
                  ? 'Connexion Cloud gratuite (Google + Cloudflare)'
                  : locale === 'en'
                    ? 'Free Cloud Admin Sign-In (Google)'
                    : 'الدخول السحابي المجاني للطلبات (Google)'}
              </span>
            </div>
            <button
              type="button"
              onClick={handleGoogleAdminSignIn}
              className="w-full py-2.5 px-4 bg-[#141413] text-white text-xs sm:text-sm font-semibold rounded-md hover:bg-[#2A2825] transition-colors cursor-pointer"
            >
              {locale === 'fr'
                ? 'Se connecter avec Google'
                : locale === 'en'
                  ? 'Sign in with Google'
                  : 'الدخول بحساب Google (السحابي المجاني)'}
            </button>
            <p className="text-[11px] text-[#5C574F]" dir="ltr">
              Admin: {BOOTSTRAPPED_ADMIN_EMAIL}
            </p>
          </div>

          <div className="relative flex items-center justify-center">
            <span className="h-px bg-[#EAE2D6] w-full" />
            <span className="px-2 bg-white text-[11px] text-[#7A7165] whitespace-nowrap">
              {locale === 'fr' ? 'ou par code local' : locale === 'en' ? 'or local passcode' : 'أو عبر رمز الدخول المحلي'}
            </span>
            <span className="h-px bg-[#EAE2D6] w-full" />
          </div>

          {!authStatus.needsInitialSetup && (
            <div className="grid grid-cols-2 gap-1 p-1 bg-[#F7F4EF] border border-[#EAE2D6] rounded-md">
              <button
                type="button"
                onClick={() => {
                  setLoginMode('owner');
                  setAuthError('');
                }}
                className={`py-2 text-xs font-semibold rounded transition-colors cursor-pointer ${
                  loginMode === 'owner' ? 'bg-white text-[#111111] shadow-xs' : 'text-[#5C574F]'
                }`}
              >
                {t.admin.ownerMode}
              </button>
              <button
                type="button"
                onClick={() => {
                  setLoginMode('staff');
                  setAuthError('');
                }}
                className={`py-2 text-xs font-semibold rounded transition-colors cursor-pointer ${
                  loginMode === 'staff' ? 'bg-white text-[#111111] shadow-xs' : 'text-[#5C574F]'
                }`}
              >
                {t.admin.staffMode}
              </button>
            </div>
          )}

          <form onSubmit={handleAuthSubmit} className="space-y-4">
            {loginMode === 'staff' && !authStatus.needsInitialSetup && (
              <div>
                <label htmlFor="admin-staff-email" className="block text-xs font-semibold text-[#111111] mb-1.5">
                  {t.admin.staffEmailLabel}
                </label>
                <input
                  id="admin-staff-email"
                  type="email"
                  dir="ltr"
                  required
                  value={staffEmail}
                  onChange={(e) => setStaffEmail(e.target.value)}
                  className="w-full px-3.5 py-2.5 text-sm border border-[#DED4C4] rounded-md"
                />
              </div>
            )}

            <div>
              <label htmlFor="admin-passcode" className="block text-xs font-semibold text-[#111111] mb-1.5">
                {t.admin.passcodeLabel}
              </label>
              <input
                id="admin-passcode"
                type="password"
                required
                minLength={4}
                value={passcode}
                onChange={(e) => setPasscode(e.target.value)}
                className="w-full px-3.5 py-2.5 text-sm border border-[#DED4C4] rounded-md"
              />
            </div>

            {authError && (
              <p role="alert" className="text-xs text-red-700 font-medium">
                {authError}
              </p>
            )}

            <button
              type="submit"
              className="w-full py-3 bg-[#111111] text-white text-sm font-semibold rounded-md hover:bg-[#2A2825] cursor-pointer"
            >
              {authStatus.needsInitialSetup ? t.admin.claimButton : t.admin.loginButton}
            </button>
          </form>
        </div>
      </section>
    );
  }

  const hasPermission = (tab: AdminTab): boolean => {
    if (!workspace?.actor) return true;
    if (workspace.actor.role === 'owner') return true;
    return workspace.actor.permissions.includes(TAB_PERMISSION_MAP[tab]);
  };

  const visibleTabs = (Object.keys(TAB_PERMISSION_MAP) as AdminTab[]).filter(hasPermission);
  const selectedPolicy =
    policiesDraft.find((p) => p.slug === selectedPolicySlug) || policiesDraft[0];

  const moveHomeSection = (index: number, delta: -1 | 1) => {
    if (!designDraft) return;
    const list = normalizeHomeSections(designDraft.sections);
    const target = index + delta;
    if (target < 0 || target >= list.length) return;
    const next = [...list];
    const [removed] = next.splice(index, 1);
    next.splice(target, 0, removed);
    setDesignDraft({ ...designDraft, sections: next });
  };

  const toggleHomeSection = (id: HomeSectionId, enabled: boolean) => {
    if (!designDraft) return;
    const list = normalizeHomeSections(designDraft.sections).map((sec) =>
      sec.id === id ? { ...sec, enabled } : sec,
    );
    setDesignDraft({ ...designDraft, sections: list });
  };

  const renderUploadButton = (
    slotKey: string,
    label: string,
    onUploaded: (url: string) => void,
  ) => (
    <label className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold bg-[#F7F4EF] border border-[#DED4C4] hover:border-[#111111] rounded-md cursor-pointer shrink-0">
      <Upload className="w-3.5 h-3.5" />
      <span>{uploadingKey === slotKey ? t.admin.uploading : t.admin.uploadImage}</span>
      <input
        type="file"
        accept="image/png,image/jpeg,image/webp"
        className="hidden"
        disabled={uploadingKey === slotKey}
        onChange={async (e) => {
          const file = e.target.files?.[0];
          e.target.value = '';
          if (!file) return;
          const url = await uploadFileToServer(file, label, slotKey);
          if (url) onUploaded(url);
        }}
      />
    </label>
  );

  const handleOrderStatusChange = async (orderNumber: string, status: OrderStatus) => {
    setErrorMsg('');
    try {
      if (adminToken) {
        const res = await fetch(`/api/admin/orders/${encodeURIComponent(orderNumber)}/status`, {
          method: 'PATCH',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${adminToken}`,
          },
          body: JSON.stringify({ status }),
        });
        if (res.ok) {
          await loadWorkspace(adminToken);
          await onStorefrontUpdated();
        }
      }
      if (firebaseAuth.isAdmin) {
        await updateFirestoreOrderStatus(orderNumber, status);
      }
      notify(t.admin.savedSuccess);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Status update failed');
    }
  };

  const copyText = (key: string, val: string) => {
    navigator.clipboard?.writeText(val).catch(() => {});
    setCopiedKey(key);
    window.setTimeout(() => setCopiedKey(''), 1800);
  };

  const orderedSections = designDraft ? normalizeHomeSections(designDraft.sections) : [];

  return (
    <section className="py-8 sm:py-12 px-4 sm:px-6 max-w-7xl mx-auto space-y-6 bg-white">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-5 border-b border-[#EAE2D6]">
        <div className="flex items-center gap-3.5">
          <img
            src={designDraft?.logo.emblemUrl || '/assets/logo-emblem-transparent.png'}
            alt="MIPS STORE"
            className="h-11 w-auto object-contain shrink-0 hidden sm:block"
          />
          <div>
            <div className="flex flex-wrap items-center gap-2 text-xs font-semibold text-[#6E655A] mb-1">
              <Shield className="w-3.5 h-3.5" />
              <span>
                {workspace?.actor?.name || firebaseAuth.user?.email || 'Owner'} ({workspace?.actor?.role || 'owner'})
              </span>
              {firebaseAuth.isAdmin ? (
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-emerald-50 border border-emerald-200 text-emerald-800 text-[11px]">
                  <Cloud className="w-3 h-3" />
                  <span>{locale === 'fr' ? 'Cloud Live (Gratuit)' : 'سحابة فورية مجانية'}</span>
                </span>
              ) : (
                <button
                  type="button"
                  onClick={handleGoogleAdminSignIn}
                  className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-[#F7F4EF] border border-[#DED4C4] hover:border-[#111111] text-[#111111] text-[11px] cursor-pointer"
                >
                  <Cloud className="w-3 h-3" />
                  <span>{locale === 'fr' ? 'Activer Cloud Google' : 'تفعيل المزامنة السحابية (Google)'}</span>
                </button>
              )}
            </div>
            <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#111111]">
              {t.admin.title}
            </h1>
            <p className="text-sm text-[#5C574F] mt-1">{t.admin.subtitle}</p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 self-start">
          {onPreviewStore && (
            <button
              type="button"
              onClick={onPreviewStore}
              className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold bg-[#111111] text-white rounded-md hover:bg-[#2A2825] cursor-pointer"
            >
              <ExternalLink className="w-3.5 h-3.5" />
              <span>{t.admin.previewStore}</span>
            </button>
          )}
          <button
            type="button"
            onClick={() => {
              onSetAdminToken(null);
              if (firebaseAuth.user) {
                void signOutAdminFirebase();
              }
            }}
            className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold border border-[#DED4C4] rounded-md hover:border-[#111111] cursor-pointer"
          >
            <LogOut className="w-4 h-4" />
            <span>{t.admin.logout}</span>
          </button>
        </div>
      </div>

      {/* Navigation Tabs */}
      <div className="flex flex-wrap gap-1.5 p-1.5 bg-[#F7F4EF] border border-[#EAE2D6] rounded-lg">
        {visibleTabs.map((tab) => (
          <button
            key={tab}
            type="button"
            onClick={() => setActiveTab(tab)}
            className={`px-3 py-2 text-xs font-semibold rounded-md transition-colors whitespace-nowrap cursor-pointer ${
              activeTab === tab
                ? 'bg-white text-[#111111] shadow-xs'
                : 'text-[#5C574F] hover:text-[#111111]'
            }`}
          >
            {t.admin.tabs[tab]}
            {tab === 'orders' ? ` (${mergedOrders.length})` : ''}
            {tab === 'reviews' && workspace ? ` (${workspace.reviews.length})` : ''}
          </button>
        ))}
      </div>

      {savingMsg && (
        <div role="status" className="p-3 bg-[#F7F4EF] border border-[#111111] text-xs font-semibold text-[#111111] rounded-md">
          {savingMsg}
        </div>
      )}
      {errorMsg && (
        <div role="alert" className="p-3 bg-red-50 border border-red-200 text-xs font-semibold text-red-800 rounded-md">
          {errorMsg}
        </div>
      )}

      {/* TAB: Sales Analytics */}
      {activeTab === 'analytics' && workspace && (
        <div className="space-y-6">
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4">
            {[
              { label: t.admin.revenueMad, val: `${workspace.analytics.grossRevenueMad} ${t.catalog.mad}` },
              { label: t.admin.activeOrders, val: String(workspace.analytics.activeOrders) },
              { label: t.admin.pendingOrders, val: String(workspace.analytics.pendingOrders) },
              { label: t.admin.deliveredOrders, val: String(workspace.analytics.deliveredOrders) },
              { label: t.admin.avgOrder, val: `${workspace.analytics.averageOrderValueMad} ${t.catalog.mad}` },
              { label: t.admin.stockUnits, val: String(workspace.analytics.totalStockUnits) },
            ].map((kpi) => (
              <div key={kpi.label} className="p-4 bg-white border border-[#EAE2D6] rounded-lg">
                <p className="text-xs text-[#6E655A]">{kpi.label}</p>
                <p className="text-xl font-bold font-mono-num text-[#111111] mt-1">{kpi.val}</p>
              </div>
            ))}
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <div className="p-5 bg-white border border-[#EAE2D6] rounded-lg space-y-3">
              <div className="flex items-center gap-2 text-sm font-bold text-[#111111]">
                <BarChart3 className="w-4 h-4" />
                <span>{t.admin.ordersTitle}</span>
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-5 gap-2 text-center">
                {(['pending', 'confirmed', 'shipped', 'delivered', 'cancelled'] as OrderStatus[]).map((st) => {
                  const count =
                    st === 'pending'
                      ? workspace.analytics.pendingOrders
                      : st === 'confirmed'
                        ? workspace.analytics.confirmedOrders
                        : st === 'shipped'
                          ? workspace.analytics.shippedOrders
                          : st === 'delivered'
                            ? workspace.analytics.deliveredOrders
                            : workspace.analytics.cancelledOrders;
                  return (
                    <div key={st} className="p-3 bg-[#F7F4EF] border border-[#EAE2D6] rounded-md">
                      <p className="text-lg font-bold font-mono-num text-[#111111]">{count}</p>
                      <p className="text-[11px] text-[#5C574F]">{t.track.statusNames[st]}</p>
                    </div>
                  );
                })}
              </div>
            </div>

            <div className="p-5 bg-white border border-[#EAE2D6] rounded-lg space-y-3">
              <h2 className="text-sm font-bold text-[#111111]">{t.admin.salesByColor}</h2>
              {workspace.analytics.topColors.length === 0 ? (
                <p className="text-xs text-[#6E655A]">{t.admin.noSalesYet}</p>
              ) : (
                <div className="space-y-2">
                  {workspace.analytics.topColors.map((entry) => {
                    const color = workspace.product.colors.find((c) => c.key === entry.colorKey);
                    return (
                      <div
                        key={entry.colorKey}
                        className="flex items-center justify-between text-xs p-2.5 bg-[#F7F4EF] rounded-md"
                      >
                        <span className="font-semibold text-[#111111]">
                          {color ? pickText(color.name, locale) : entry.colorKey}
                        </span>
                        <span className="font-mono-num text-[#5C574F]">
                          {entry.units} · {entry.revenueMad} {t.catalog.mad}
                        </span>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* TAB: Store Builder & Theme Control */}
      {activeTab === 'design' && designDraft && (
        <div className="space-y-6 bg-white border border-[#EAE2D6] rounded-lg p-5 sm:p-6">
          {/* 1. Theme Presets */}
          <div className="space-y-3">
            <div className="flex items-center gap-2 text-sm font-bold text-[#111111]">
              <Palette className="w-4 h-4" />
              <h2>{t.admin.designBuilder.presetsTitle}</h2>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
              {THEME_PRESETS.map((preset) => {
                const isSelected = designDraft.theme.presetId === preset.id;
                return (
                  <button
                    key={preset.id}
                    type="button"
                    onClick={() =>
                      setDesignDraft({
                        ...designDraft,
                        theme: { ...preset.theme },
                      })
                    }
                    className={`p-3.5 rounded-lg border text-start transition-all cursor-pointer ${
                      isSelected
                        ? 'border-[#111111] bg-[#F7F4EF] ring-1 ring-[#111111]'
                        : 'border-[#EAE2D6] bg-white hover:border-[#111111]/40'
                    }`}
                  >
                    <div className="flex items-center gap-1.5 mb-2">
                      {[
                        preset.theme.canvasBg,
                        preset.theme.surfaceBg,
                        preset.theme.inkColor,
                        preset.theme.accentColor,
                      ].map((hex, i) => (
                        <span
                          key={i}
                          className="w-5 h-5 rounded-full border border-black/15"
                          style={{ backgroundColor: hex }}
                        />
                      ))}
                    </div>
                    <p className="text-xs font-bold text-[#111111]">{preset.labels[locale]}</p>
                  </button>
                );
              })}
            </div>
          </div>

          {/* 2. Brand Identity & Transparent Logo */}
          <div className="pt-5 border-t border-[#EAE2D6] space-y-4">
            <h2 className="text-sm font-bold text-[#111111]">
              {t.admin.designBuilder.logoSectionTitle}
            </h2>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
              {/* Emblem */}
              <div className="p-4 bg-[#F7F4EF] border border-[#EAE2D6] rounded-md space-y-2.5">
                <p className="text-xs font-semibold text-[#111111]">
                  {t.admin.designBuilder.emblemUrlLabel}
                </p>
                <div className="h-20 rounded border border-[#DED4C4] bg-white flex items-center justify-center p-2">
                  <img
                    src={designDraft.logo.emblemUrl}
                    alt="Header emblem"
                    className="max-h-full w-auto object-contain"
                  />
                </div>
                <input
                  type="text"
                  dir="ltr"
                  value={designDraft.logo.emblemUrl}
                  onChange={(e) =>
                    setDesignDraft({
                      ...designDraft,
                      logo: { ...designDraft.logo, emblemUrl: e.target.value },
                    })
                  }
                  className="w-full px-2.5 py-1.5 text-xs bg-white border border-[#DED4C4] rounded font-mono-num"
                />
                {renderUploadButton('logo-emblem', 'Logo Emblem', (url) =>
                  setDesignDraft((d) =>
                    d ? { ...d, logo: { ...d.logo, emblemUrl: url } } : d,
                  ),
                )}
              </div>

              {/* Full Light Logo (Dark Bg Footer) */}
              <div className="p-4 bg-[#F7F4EF] border border-[#EAE2D6] rounded-md space-y-2.5">
                <p className="text-xs font-semibold text-[#111111]">
                  {t.admin.designBuilder.fullLightLogoLabel}
                </p>
                <div
                  className="h-20 rounded border border-[#DED4C4] flex items-center justify-center p-2"
                  style={{ backgroundColor: designDraft.theme.darkBg }}
                >
                  <img
                    src={designDraft.logo.fullLightUrl}
                    alt="Footer light logo"
                    className="max-h-full w-auto object-contain"
                  />
                </div>
                <input
                  type="text"
                  dir="ltr"
                  value={designDraft.logo.fullLightUrl}
                  onChange={(e) =>
                    setDesignDraft({
                      ...designDraft,
                      logo: { ...designDraft.logo, fullLightUrl: e.target.value },
                    })
                  }
                  className="w-full px-2.5 py-1.5 text-xs bg-white border border-[#DED4C4] rounded font-mono-num"
                />
                {renderUploadButton('logo-full-light', 'Full Logo Light', (url) =>
                  setDesignDraft((d) =>
                    d ? { ...d, logo: { ...d.logo, fullLightUrl: url } } : d,
                  ),
                )}
              </div>

              {/* Full Dark Logo (Light Bg) */}
              <div className="p-4 bg-[#F7F4EF] border border-[#EAE2D6] rounded-md space-y-2.5">
                <p className="text-xs font-semibold text-[#111111]">
                  {t.admin.designBuilder.fullDarkLogoLabel}
                </p>
                <div className="h-20 rounded border border-[#DED4C4] bg-white flex items-center justify-center p-2">
                  <img
                    src={designDraft.logo.fullDarkUrl}
                    alt="Full dark logo"
                    className="max-h-full w-auto object-contain"
                  />
                </div>
                <input
                  type="text"
                  dir="ltr"
                  value={designDraft.logo.fullDarkUrl}
                  onChange={(e) =>
                    setDesignDraft({
                      ...designDraft,
                      logo: { ...designDraft.logo, fullDarkUrl: e.target.value },
                    })
                  }
                  className="w-full px-2.5 py-1.5 text-xs bg-white border border-[#DED4C4] rounded font-mono-num"
                />
                {renderUploadButton('logo-full-dark', 'Full Logo Dark', (url) =>
                  setDesignDraft((d) =>
                    d ? { ...d, logo: { ...d.logo, fullDarkUrl: url } } : d,
                  ),
                )}
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 items-center">
              <div>
                <label className="block text-xs font-semibold mb-1">
                  {t.admin.designBuilder.taglineLabel}
                </label>
                <input
                  type="text"
                  dir="ltr"
                  value={designDraft.logo.tagline}
                  onChange={(e) =>
                    setDesignDraft({
                      ...designDraft,
                      logo: { ...designDraft.logo, tagline: e.target.value },
                    })
                  }
                  className="w-full px-3 py-2 text-xs border border-[#DED4C4] rounded-md"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1">
                  {t.admin.designBuilder.logoHeightLabel} ({designDraft.logo.headerHeightPx}px)
                </label>
                <input
                  type="range"
                  min={28}
                  max={60}
                  value={designDraft.logo.headerHeightPx}
                  onChange={(e) =>
                    setDesignDraft({
                      ...designDraft,
                      logo: { ...designDraft.logo, headerHeightPx: Number(e.target.value) },
                    })
                  }
                  className="w-full accent-[#111111]"
                />
              </div>
              <label className="inline-flex items-center gap-2 text-xs font-semibold pt-4 cursor-pointer">
                <input
                  type="checkbox"
                  checked={designDraft.logo.showWordmarkInHeader}
                  onChange={(e) =>
                    setDesignDraft({
                      ...designDraft,
                      logo: { ...designDraft.logo, showWordmarkInHeader: e.target.checked },
                    })
                  }
                />
                <span>{t.admin.designBuilder.showWordmarkLabel}</span>
              </label>
            </div>
          </div>

          {/* 3. Theme Colors & Button Shape */}
          <div className="pt-5 border-t border-[#EAE2D6] space-y-4">
            <h2 className="text-sm font-bold text-[#111111]">
              {t.admin.designBuilder.themeColorsTitle}
            </h2>
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
              {(
                [
                  ['canvasBg', t.admin.designBuilder.canvasBgLabel],
                  ['surfaceBg', t.admin.designBuilder.surfaceBgLabel],
                  ['inkColor', t.admin.designBuilder.inkColorLabel],
                  ['darkBg', t.admin.designBuilder.darkBgLabel],
                  ['borderColor', t.admin.designBuilder.borderColorLabel],
                  ['accentColor', t.admin.designBuilder.accentColorLabel],
                ] as const
              ).map(([field, label]) => (
                <div key={field} className="p-2.5 bg-[#F7F4EF] border border-[#EAE2D6] rounded-md space-y-1.5">
                  <label className="block text-[11px] font-semibold text-[#111111]">{label}</label>
                  <div className="flex items-center gap-2">
                    <input
                      type="color"
                      value={designDraft.theme[field]}
                      onChange={(e) =>
                        setDesignDraft({
                          ...designDraft,
                          theme: { ...designDraft.theme, presetId: 'custom', [field]: e.target.value },
                        })
                      }
                      className="w-8 h-8 rounded border border-[#DED4C4] cursor-pointer shrink-0 bg-transparent"
                    />
                    <input
                      type="text"
                      dir="ltr"
                      value={designDraft.theme[field]}
                      onChange={(e) =>
                        setDesignDraft({
                          ...designDraft,
                          theme: { ...designDraft.theme, presetId: 'custom', [field]: e.target.value },
                        })
                      }
                      className="w-full px-2 py-1 text-xs bg-white border border-[#DED4C4] rounded font-mono-num"
                    />
                  </div>
                </div>
              ))}
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <span className="text-xs font-semibold text-[#111111]">
                {t.admin.designBuilder.buttonRadiusLabel}:
              </span>
              {(
                [
                  ['pill', t.admin.designBuilder.radiusPill],
                  ['rounded', t.admin.designBuilder.radiusRounded],
                  ['square', t.admin.designBuilder.radiusSquare],
                ] as Array<[ButtonRadiusMode, string]>
              ).map(([mode, label]) => (
                <button
                  key={mode}
                  type="button"
                  onClick={() =>
                    setDesignDraft({
                      ...designDraft,
                      theme: { ...designDraft.theme, buttonRadius: mode },
                    })
                  }
                  className={`px-3.5 py-1.5 text-xs font-semibold border cursor-pointer ${
                    mode === 'pill' ? 'rounded-full' : mode === 'rounded' ? 'rounded-xl' : 'rounded-sm'
                  } ${
                    designDraft.theme.buttonRadius === mode
                      ? 'bg-[#111111] text-white border-[#111111]'
                      : 'bg-white text-[#111111] border-[#DED4C4]'
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>
          </div>

          {/* 4. Homepage Sections Order & Visibility */}
          <div className="pt-5 border-t border-[#EAE2D6] space-y-3">
            <div>
              <h2 className="text-sm font-bold text-[#111111]">
                {t.admin.designBuilder.sectionsOrderTitle}
              </h2>
              <p className="text-xs text-[#6E655A]">{t.admin.designBuilder.sectionsOrderHint}</p>
            </div>
            <div className="space-y-2">
              {orderedSections.map((sec, idx) => (
                <div
                  key={sec.id}
                  className="flex flex-wrap items-center justify-between gap-3 px-3.5 py-2.5 bg-[#F7F4EF] border border-[#EAE2D6] rounded-md"
                >
                  <div className="flex items-center gap-3">
                    <span className="text-xs font-mono-num text-[#6E655A] w-5">
                      {idx + 1}.
                    </span>
                    <span className="text-xs font-bold text-[#111111]">
                      {t.admin.designBuilder.sectionNames[sec.id]}
                    </span>
                  </div>
                  <div className="flex items-center gap-2">
                    <label className="inline-flex items-center gap-1.5 text-xs font-medium cursor-pointer me-2">
                      <input
                        type="checkbox"
                        checked={sec.enabled}
                        onChange={(e) => toggleHomeSection(sec.id, e.target.checked)}
                      />
                      <span>{t.admin.designBuilder.visible}</span>
                    </label>
                    <button
                      type="button"
                      disabled={idx === 0}
                      onClick={() => moveHomeSection(idx, -1)}
                      aria-label={t.admin.designBuilder.moveUp}
                      className="p-1.5 bg-white border border-[#DED4C4] rounded disabled:opacity-35 cursor-pointer"
                    >
                      <ArrowUp className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      disabled={idx === orderedSections.length - 1}
                      onClick={() => moveHomeSection(idx, 1)}
                      aria-label={t.admin.designBuilder.moveDown}
                      className="p-1.5 bg-white border border-[#DED4C4] rounded disabled:opacity-35 cursor-pointer"
                    >
                      <ArrowDown className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* 5. Custom Homepage Editorial Copy & FAQ */}
          <div className="pt-5 border-t border-[#EAE2D6] space-y-4">
            <h2 className="text-sm font-bold text-[#111111]">
              {t.admin.designBuilder.copyOverridesTitle}
            </h2>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {/* Quick Configure Heading & Desc */}
              <div className="p-4 bg-[#F7F4EF] border border-[#EAE2D6] rounded-md space-y-2.5">
                <label className="block text-xs font-bold text-[#111111]">
                  {t.admin.designBuilder.quickHeadingLabel}
                </label>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                  {(['ar', 'fr', 'en'] as const).map((lang) => (
                    <input
                      key={lang}
                      type="text"
                      placeholder={`${lang.toUpperCase()} ...`}
                      value={designDraft.copy.quickHeading?.[lang] ?? ''}
                      onChange={(e) =>
                        setDesignDraft({
                          ...designDraft,
                          copy: {
                            ...designDraft.copy,
                            quickHeading: {
                              ...(designDraft.copy.quickHeading || createEmptyLocalized()),
                              [lang]: e.target.value,
                            },
                          },
                        })
                      }
                      className="px-2.5 py-1.5 text-xs bg-white border border-[#DED4C4] rounded"
                    />
                  ))}
                </div>
                <label className="block text-xs font-bold text-[#111111] pt-1">
                  {t.admin.designBuilder.quickDescLabel}
                </label>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                  {(['ar', 'fr', 'en'] as const).map((lang) => (
                    <input
                      key={lang}
                      type="text"
                      placeholder={`${lang.toUpperCase()} ...`}
                      value={designDraft.copy.quickDesc?.[lang] ?? ''}
                      onChange={(e) =>
                        setDesignDraft({
                          ...designDraft,
                          copy: {
                            ...designDraft.copy,
                            quickDesc: {
                              ...(designDraft.copy.quickDesc || createEmptyLocalized()),
                              [lang]: e.target.value,
                            },
                          },
                        })
                      }
                      className="px-2.5 py-1.5 text-xs bg-white border border-[#DED4C4] rounded"
                    />
                  ))}
                </div>
              </div>

              {/* Mid Banner & Details Split */}
              <div className="p-4 bg-[#F7F4EF] border border-[#EAE2D6] rounded-md space-y-2.5">
                <label className="block text-xs font-bold text-[#111111]">
                  {t.admin.designBuilder.midBannerImgLabel}
                </label>
                <div className="flex items-center gap-2">
                  <input
                    type="text"
                    dir="ltr"
                    placeholder="/assets/aistudio/..."
                    value={designDraft.copy.midBannerImage ?? ''}
                    onChange={(e) =>
                      setDesignDraft({
                        ...designDraft,
                        copy: { ...designDraft.copy, midBannerImage: e.target.value },
                      })
                    }
                    className="w-full px-2.5 py-1.5 text-xs bg-white border border-[#DED4C4] rounded font-mono-num"
                  />
                  {renderUploadButton('mid-banner', 'Mid Banner', (url) =>
                    setDesignDraft((d) =>
                      d ? { ...d, copy: { ...d.copy, midBannerImage: url } } : d,
                    ),
                  )}
                </div>

                <label className="block text-xs font-bold text-[#111111] pt-1">
                  {t.admin.designBuilder.midBannerTitleLabel}
                </label>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                  {(['ar', 'fr', 'en'] as const).map((lang) => (
                    <input
                      key={lang}
                      type="text"
                      placeholder={`${lang.toUpperCase()} ...`}
                      value={designDraft.copy.midBannerTitle?.[lang] ?? ''}
                      onChange={(e) =>
                        setDesignDraft({
                          ...designDraft,
                          copy: {
                            ...designDraft.copy,
                            midBannerTitle: {
                              ...(designDraft.copy.midBannerTitle || createEmptyLocalized()),
                              [lang]: e.target.value,
                            },
                          },
                        })
                      }
                      className="px-2.5 py-1.5 text-xs bg-white border border-[#DED4C4] rounded"
                    />
                  ))}
                </div>

                <label className="block text-xs font-bold text-[#111111] pt-1">
                  {t.admin.designBuilder.detailsTitleLabel}
                </label>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                  {(['ar', 'fr', 'en'] as const).map((lang) => (
                    <input
                      key={lang}
                      type="text"
                      placeholder={`${lang.toUpperCase()} ...`}
                      value={designDraft.copy.detailsTitle?.[lang] ?? ''}
                      onChange={(e) =>
                        setDesignDraft({
                          ...designDraft,
                          copy: {
                            ...designDraft.copy,
                            detailsTitle: {
                              ...(designDraft.copy.detailsTitle || createEmptyLocalized()),
                              [lang]: e.target.value,
                            },
                          },
                        })
                      }
                      className="px-2.5 py-1.5 text-xs bg-white border border-[#DED4C4] rounded"
                    />
                  ))}
                </div>
              </div>
            </div>

            {/* FAQ Editor */}
            <div className="space-y-3 pt-2">
              <div className="flex items-center justify-between">
                <h3 className="text-xs font-bold text-[#111111]">
                  {t.admin.designBuilder.faqEditorTitle}
                </h3>
                <button
                  type="button"
                  onClick={() => {
                    const current = designDraft.copy.faqItems || [];
                    const newFaq: FaqItemConfig = {
                      id: `faq-${Date.now()}`,
                      q: { ar: 'سؤال جديد', fr: 'Nouvelle question', en: 'New question' },
                      a: { ar: 'الإجابة هنا', fr: 'Réponse ici', en: 'Answer here' },
                    };
                    setDesignDraft({
                      ...designDraft,
                      copy: { ...designDraft.copy, faqItems: [...current, newFaq] },
                    });
                  }}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold bg-[#F7F4EF] border border-[#DED4C4] rounded-md cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>{t.admin.designBuilder.addFaq}</span>
                </button>
              </div>
              {(designDraft.copy.faqItems || []).map((faq, fIdx) => (
                <div
                  key={faq.id}
                  className="p-3.5 bg-[#F7F4EF] border border-[#EAE2D6] rounded-md space-y-2"
                >
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold font-mono-num">#{fIdx + 1}</span>
                    <button
                      type="button"
                      onClick={() =>
                        setDesignDraft({
                          ...designDraft,
                          copy: {
                            ...designDraft.copy,
                            faqItems: (designDraft.copy.faqItems || []).filter((_, i) => i !== fIdx),
                          },
                        })
                      }
                      className="text-red-700 cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-2">
                    {(['ar', 'fr', 'en'] as const).map((lang) => (
                      <div key={lang} className="space-y-1.5">
                        <input
                          type="text"
                          placeholder={`Q (${lang.toUpperCase()})`}
                          value={faq.q[lang]}
                          onChange={(e) => {
                            const next = [...(designDraft.copy.faqItems || [])];
                            next[fIdx] = { ...faq, q: { ...faq.q, [lang]: e.target.value } };
                            setDesignDraft({
                              ...designDraft,
                              copy: { ...designDraft.copy, faqItems: next },
                            });
                          }}
                          className="w-full px-2.5 py-1.5 text-xs bg-white border border-[#DED4C4] rounded"
                        />
                        <textarea
                          rows={2}
                          placeholder={`A (${lang.toUpperCase()})`}
                          value={faq.a[lang]}
                          onChange={(e) => {
                            const next = [...(designDraft.copy.faqItems || [])];
                            next[fIdx] = { ...faq, a: { ...faq.a, [lang]: e.target.value } };
                            setDesignDraft({
                              ...designDraft,
                              copy: { ...designDraft.copy, faqItems: next },
                            });
                          }}
                          className="w-full px-2.5 py-1.5 text-xs bg-white border border-[#DED4C4] rounded"
                        />
                      </div>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          </div>

          <button
            type="button"
            onClick={() => apiCall('/api/admin/design', 'PUT', designDraft)}
            className="inline-flex items-center gap-2 px-5 py-2.5 bg-[#111111] text-white text-sm font-semibold rounded-md hover:bg-[#2A2825] cursor-pointer"
          >
            <Save className="w-4 h-4" />
            <span>{t.admin.saveChanges}</span>
          </button>
        </div>
      )}

      {/* TAB: Products, Categories & Inventory */}
      {activeTab === 'inventory' && productDraft && (
        <div className="space-y-6 bg-white border border-[#EAE2D6] rounded-lg p-5 sm:p-6">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label htmlFor="admin-price" className="block text-xs font-semibold mb-1">
                {t.admin.basePrice}
              </label>
              <input
                id="admin-price"
                type="number"
                min={1}
                value={productDraft.priceMad}
                onChange={(e) =>
                  setProductDraft({ ...productDraft, priceMad: Number(e.target.value) })
                }
                className="w-full px-3 py-2 text-sm border border-[#DED4C4] rounded-md font-mono-num"
              />
            </div>
            <div>
              <label htmlFor="admin-compare" className="block text-xs font-semibold mb-1">
                {t.admin.comparePrice}
              </label>
              <input
                id="admin-compare"
                type="number"
                min={1}
                value={productDraft.compareAtMad}
                onChange={(e) =>
                  setProductDraft({ ...productDraft, compareAtMad: Number(e.target.value) })
                }
                className="w-full px-3 py-2 text-sm border border-[#DED4C4] rounded-md font-mono-num"
              />
            </div>
            <div>
              <label htmlFor="admin-max-qty" className="block text-xs font-semibold mb-1">
                {t.admin.maxOrderQty}
              </label>
              <input
                id="admin-max-qty"
                type="number"
                min={1}
                max={50}
                value={productDraft.maxOrderQty}
                onChange={(e) =>
                  setProductDraft({ ...productDraft, maxOrderQty: Number(e.target.value) })
                }
                className="w-full px-3 py-2 text-sm border border-[#DED4C4] rounded-md font-mono-num"
              />
            </div>
          </div>

          {/* Trilingual Product Details */}
          <div className="pt-4 border-t border-[#EAE2D6] space-y-3">
            <h2 className="text-sm font-bold text-[#111111]">{t.admin.productInfoTitle}</h2>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {(['ar', 'fr', 'en'] as const).map((lang) => (
                <div key={lang} className="p-3.5 bg-[#F7F4EF] border border-[#EAE2D6] rounded-md space-y-2">
                  <span className="inline-block text-[11px] font-bold uppercase text-[#6E655A]">
                    {lang}
                  </span>
                  <div>
                    <label className="block text-[11px] font-semibold mb-0.5">
                      {t.admin.productTitleLabel}
                    </label>
                    <input
                      type="text"
                      value={productDraft.title[lang]}
                      onChange={(e) =>
                        setProductDraft({
                          ...productDraft,
                          title: { ...productDraft.title, [lang]: e.target.value },
                        })
                      }
                      className="w-full px-2.5 py-1.5 text-xs bg-white border border-[#DED4C4] rounded"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-semibold mb-0.5">
                      {t.admin.productSubtitleLabel}
                    </label>
                    <input
                      type="text"
                      value={productDraft.subtitle[lang]}
                      onChange={(e) =>
                        setProductDraft({
                          ...productDraft,
                          subtitle: { ...productDraft.subtitle, [lang]: e.target.value },
                        })
                      }
                      className="w-full px-2.5 py-1.5 text-xs bg-white border border-[#DED4C4] rounded"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-semibold mb-0.5">
                      {t.admin.productDescLabel}
                    </label>
                    <textarea
                      rows={3}
                      value={productDraft.description[lang]}
                      onChange={(e) =>
                        setProductDraft({
                          ...productDraft,
                          description: { ...productDraft.description, [lang]: e.target.value },
                        })
                      }
                      className="w-full px-2.5 py-1.5 text-xs bg-white border border-[#DED4C4] rounded"
                    />
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Size Guide Editor */}
          <div className="pt-4 border-t border-[#EAE2D6] space-y-3">
            <h2 className="text-sm font-bold text-[#111111]">{t.admin.sizeGuideEditorTitle}</h2>
            <div className="grid grid-cols-2 sm:grid-cols-5 gap-2.5">
              {productDraft.sizeGuide.map((row, rIdx) => (
                <div key={row.eu} className="p-2.5 bg-[#F7F4EF] border border-[#EAE2D6] rounded-md space-y-1">
                  <span className="text-xs font-bold font-mono-num">EU {row.eu}</span>
                  <input
                    type="text"
                    dir="ltr"
                    value={row.cm}
                    onChange={(e) => {
                      const next = [...productDraft.sizeGuide];
                      next[rIdx] = { ...row, cm: e.target.value };
                      setProductDraft({ ...productDraft, sizeGuide: next });
                    }}
                    className="w-full px-2 py-1 text-xs bg-white border border-[#DED4C4] rounded font-mono-num"
                  />
                </div>
              ))}
            </div>
          </div>

          {/* Categories */}
          <div className="pt-4 border-t border-[#EAE2D6] space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-bold text-[#111111]">{t.admin.categoriesTitle}</h2>
              <button
                type="button"
                onClick={() =>
                  setCategoriesDraft([
                    ...categoriesDraft,
                    {
                      id: `cat-${Date.now()}`,
                      slug: `collection-${categoriesDraft.length + 1}`,
                      name: { ar: 'تصنيف جديد', fr: 'Nouvelle catégorie', en: 'New Category' },
                      description: createEmptyLocalized(),
                      enabled: true,
                    },
                  ])
                }
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold bg-[#F7F4EF] border border-[#DED4C4] rounded-md cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>{t.admin.addCategory}</span>
              </button>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
              {categoriesDraft.map((cat, idx) => (
                <div key={cat.id} className="p-3 bg-[#F7F4EF] border border-[#EAE2D6] rounded-md space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-bold uppercase font-mono-num">{cat.slug}</span>
                    <div className="flex items-center gap-2">
                      <label className="inline-flex items-center gap-1 text-xs cursor-pointer">
                        <input
                          type="checkbox"
                          checked={cat.enabled}
                          onChange={(e) => {
                            const next = [...categoriesDraft];
                            next[idx] = { ...cat, enabled: e.target.checked };
                            setCategoriesDraft(next);
                          }}
                        />
                        <span>{t.admin.colorEnabled}</span>
                      </label>
                      {categoriesDraft.length > 1 && (
                        <button
                          type="button"
                          onClick={() =>
                            setCategoriesDraft(categoriesDraft.filter((_, i) => i !== idx))
                          }
                          className="text-red-700 cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
                  </div>
                  <div className="grid grid-cols-3 gap-1.5">
                    {(['ar', 'fr', 'en'] as const).map((lang) => (
                      <input
                        key={lang}
                        type="text"
                        value={cat.name[lang]}
                        onChange={(e) => {
                          const next = [...categoriesDraft];
                          next[idx] = {
                            ...cat,
                            name: { ...cat.name, [lang]: e.target.value },
                          };
                          setCategoriesDraft(next);
                        }}
                        className="w-full px-2 py-1 text-xs bg-white border border-[#DED4C4] rounded"
                      />
                    ))}
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Colors, Multi-Angle Images & Stock Matrix */}
          <div className="space-y-4 pt-4 border-t border-[#EAE2D6]">
            <h2 className="text-sm font-bold text-[#111111]">{t.admin.stockMatrixTitle}</h2>
            <div className="space-y-4">
              {productDraft.colors.map((color, cIdx) => (
                <div
                  key={color.key}
                  className="p-4 bg-[#F7F4EF] border border-[#EAE2D6] rounded-md space-y-3"
                >
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div className="flex items-center gap-2.5">
                      <input
                        type="color"
                        value={color.hex}
                        onChange={(e) => {
                          const next = [...productDraft.colors];
                          next[cIdx] = { ...color, hex: e.target.value };
                          setProductDraft({ ...productDraft, colors: next });
                        }}
                        className="w-7 h-7 rounded-full border border-black/20 cursor-pointer bg-transparent"
                      />
                      <span className="text-sm font-bold text-[#111111]">
                        {pickText(color.name, locale)} ({color.key})
                      </span>
                    </div>

                    <div className="flex flex-wrap items-center gap-3">
                      <select
                        value={color.collectionTag}
                        onChange={(e) => {
                          const next = [...productDraft.colors];
                          next[cIdx] = {
                            ...color,
                            collectionTag: e.target.value as 'new-arrival' | 'featured' | 'signature',
                          };
                          setProductDraft({ ...productDraft, colors: next });
                        }}
                        className="px-2.5 py-1 text-xs bg-white border border-[#DED4C4] rounded"
                      >
                        <option value="featured">{t.filters.featured}</option>
                        <option value="new-arrival">{t.filters.newArrivals}</option>
                        <option value="signature">{t.catalog.signatureTag}</option>
                      </select>

                      <select
                        value={color.category}
                        onChange={(e) => {
                          const next = [...productDraft.colors];
                          next[cIdx] = {
                            ...color,
                            category: e.target.value as 'classic' | 'earth' | 'neutral',
                          };
                          setProductDraft({ ...productDraft, colors: next });
                        }}
                        className="px-2.5 py-1 text-xs bg-white border border-[#DED4C4] rounded"
                      >
                        <option value="classic">{t.filters.classic}</option>
                        <option value="earth">{t.filters.earth}</option>
                        <option value="neutral">{t.filters.neutral}</option>
                      </select>

                      <label className="inline-flex items-center gap-2 text-xs font-medium cursor-pointer">
                        <input
                          type="checkbox"
                          checked={color.enabled}
                          onChange={(e) => {
                            const next = [...productDraft.colors];
                            next[cIdx] = { ...color, enabled: e.target.checked };
                            setProductDraft({ ...productDraft, colors: next });
                          }}
                        />
                        <span>{t.admin.colorEnabled}</span>
                      </label>
                    </div>
                  </div>

                  {/* Trilingual Color Names */}
                  <div className="grid grid-cols-3 gap-2">
                    {(['ar', 'fr', 'en'] as const).map((lang) => (
                      <input
                        key={lang}
                        type="text"
                        value={color.name[lang]}
                        onChange={(e) => {
                          const next = [...productDraft.colors];
                          next[cIdx] = {
                            ...color,
                            name: { ...color.name, [lang]: e.target.value },
                          };
                          setProductDraft({ ...productDraft, colors: next });
                        }}
                        className="px-2.5 py-1 text-xs bg-white border border-[#DED4C4] rounded"
                      />
                    ))}
                  </div>

                  {/* Angle Photos Editor */}
                  <div className="space-y-2.5 pt-1">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-semibold text-[#5C574F]">
                        {t.admin.colorAnglesTitle}
                      </span>
                      <button
                        type="button"
                        onClick={() => {
                          const next = [...productDraft.colors];
                          const fallbackUrl =
                            color.images[0]?.url ||
                            mediaLibraryDraft[0]?.url ||
                            '/assets/aistudio/Sabot_beige_en_studio_avec_d_tails_en_li_ge-5_45593b2b.png';
                          next[cIdx] = {
                            ...color,
                            images: [
                              ...color.images,
                              {
                                url: fallbackUrl,
                                label: { ar: 'زاوية إضافية', fr: 'Angle supplémentaire', en: 'Extra angle' },
                                cropPreset: 'full',
                              },
                            ],
                          };
                          setProductDraft({ ...productDraft, colors: next });
                        }}
                        className="inline-flex items-center gap-1 px-2.5 py-1 text-[11px] font-semibold bg-white border border-[#DED4C4] rounded hover:border-[#111111] cursor-pointer"
                      >
                        <Plus className="w-3 h-3" />
                        <span>{t.admin.addAngleBtn}</span>
                      </button>
                    </div>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
                      {color.images.map((img, iIdx) => (
                        <div
                          key={`${color.key}-img-${iIdx}`}
                          className="p-2.5 bg-white border border-[#EAE2D6] rounded flex items-start gap-2.5"
                        >
                          <img
                            src={img.url}
                            alt={pickText(img.label, locale)}
                            className="w-12 h-12 rounded object-cover border border-[#EAE2D6] bg-[#F3EFE2] shrink-0"
                          />
                          <div className="flex-1 min-w-0 space-y-1.5">
                            <div className="flex items-center gap-1.5">
                              <input
                                type="text"
                                value={img.label[locale]}
                                onChange={(e) => {
                                  const next = [...productDraft.colors];
                                  const nextImgs = [...color.images];
                                  nextImgs[iIdx] = {
                                    ...img,
                                    label: { ...img.label, [locale]: e.target.value },
                                  };
                                  next[cIdx] = { ...color, images: nextImgs };
                                  setProductDraft({ ...productDraft, colors: next });
                                }}
                                className="flex-1 min-w-0 px-2 py-1 text-[11px] border border-[#DED4C4] rounded"
                              />
                              <select
                                value={img.cropPreset || 'full'}
                                onChange={(e) => {
                                  const next = [...productDraft.colors];
                                  const nextImgs = [...color.images];
                                  nextImgs[iIdx] = {
                                    ...img,
                                    cropPreset: e.target.value as
                                      | 'full'
                                      | 'stitching'
                                      | 'buckle'
                                      | 'cork'
                                      | 'mirror',
                                  };
                                  next[cIdx] = { ...color, images: nextImgs };
                                  setProductDraft({ ...productDraft, colors: next });
                                }}
                                className="px-1.5 py-1 text-[11px] border border-[#DED4C4] rounded"
                              >
                                <option value="full">full</option>
                                <option value="mirror">mirror</option>
                                <option value="stitching">stitching</option>
                                <option value="buckle">buckle</option>
                                <option value="cork">cork</option>
                              </select>
                              {color.images.length > 1 && (
                                <button
                                  type="button"
                                  aria-label={t.admin.removeSlide}
                                  onClick={() => {
                                    const next = [...productDraft.colors];
                                    next[cIdx] = {
                                      ...color,
                                      images: color.images.filter((_, idx) => idx !== iIdx),
                                    };
                                    setProductDraft({ ...productDraft, colors: next });
                                  }}
                                  className="p-1 text-red-700 hover:bg-red-50 rounded cursor-pointer"
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                </button>
                              )}
                            </div>
                            <div className="flex items-center gap-1.5">
                              <input
                                type="text"
                                dir="ltr"
                                value={img.url}
                                onChange={(e) => {
                                  const next = [...productDraft.colors];
                                  const nextImgs = [...color.images];
                                  nextImgs[iIdx] = { ...img, url: e.target.value };
                                  next[cIdx] = { ...color, images: nextImgs };
                                  setProductDraft({ ...productDraft, colors: next });
                                }}
                                className="flex-1 min-w-0 px-2 py-1 text-[11px] border border-[#DED4C4] rounded font-mono-num"
                              />
                              {renderUploadButton(`color-${color.key}-${iIdx}`, `${color.key}-${iIdx}`, (url) => {
                                setProductDraft((prev) => {
                                  if (!prev) return prev;
                                  const next = [...prev.colors];
                                  const target = next[cIdx];
                                  if (!target) return prev;
                                  const nextImgs = [...target.images];
                                  nextImgs[iIdx] = { ...nextImgs[iIdx], url };
                                  next[cIdx] = { ...target, images: nextImgs };
                                  return { ...prev, colors: next };
                                });
                              })}
                            </div>
                            {mediaLibraryDraft.length > 0 && (
                              <select
                                value=""
                                onChange={(e) => {
                                  if (!e.target.value) return;
                                  const next = [...productDraft.colors];
                                  const nextImgs = [...color.images];
                                  nextImgs[iIdx] = { ...img, url: e.target.value };
                                  next[cIdx] = { ...color, images: nextImgs };
                                  setProductDraft({ ...productDraft, colors: next });
                                }}
                                className="w-full px-2 py-1 text-[11px] bg-[#FAF8F1] border border-[#DED4C4] rounded text-[#4A453E] cursor-pointer"
                              >
                                <option value="">{t.admin.pickFromLibrary}</option>
                                {mediaLibraryDraft.map((asset) => (
                                  <option key={asset.id} value={asset.url}>
                                    {asset.label}
                                  </option>
                                ))}
                              </select>
                            )}
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* Stock per size */}
                  <div className="grid grid-cols-5 gap-2">
                    {productDraft.sizes.map((size) => (
                      <div key={size}>
                        <label className="block text-[11px] font-semibold text-[#5C574F] mb-1">
                          {t.cart.size} {size}
                        </label>
                        <input
                          type="number"
                          min={0}
                          value={color.stockBySize[size] ?? 0}
                          onChange={(e) => {
                            const next = [...productDraft.colors];
                            next[cIdx] = {
                              ...color,
                              stockBySize: {
                                ...color.stockBySize,
                                [size]: Math.max(0, Number(e.target.value)),
                              },
                            };
                            setProductDraft({ ...productDraft, colors: next });
                          }}
                          className="w-full px-2 py-1.5 text-xs bg-white border border-[#DED4C4] rounded-md font-mono-num"
                        />
                      </div>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          </div>

          <button
            type="button"
            onClick={() => apiCall('/api/admin/product', 'PUT', { ...productDraft, categories: categoriesDraft })}
            className="inline-flex items-center gap-2 px-5 py-2.5 bg-[#111111] text-white text-sm font-semibold rounded-md hover:bg-[#2A2825] cursor-pointer"
          >
            <Save className="w-4 h-4" />
            <span>{t.admin.saveChanges}</span>
          </button>
        </div>
      )}

      {/* TAB: Orders & Customers */}
      {activeTab === 'orders' && workspace && (
        <div className="space-y-6">
          {/* Quick Order KPIs */}
          {liveAnalytics && (
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              <div className="p-4 bg-[#F7F4EF] border border-[#EAE2D6] rounded-lg">
                <p className="text-xs text-[#6E655A]">{t.admin.ordersTitle}</p>
                <p className="text-2xl font-bold font-mono-num text-[#111111] mt-1">{mergedOrders.length}</p>
              </div>
              <div className="p-4 bg-amber-50 border border-amber-200 rounded-lg">
                <p className="text-xs text-amber-800">{t.admin.pendingOrders}</p>
                <p className="text-2xl font-bold font-mono-num text-amber-950 mt-1">{liveAnalytics.pendingOrders}</p>
              </div>
              <div className="p-4 bg-emerald-50 border border-emerald-200 rounded-lg">
                <p className="text-xs text-emerald-800">{t.admin.deliveredOrders}</p>
                <p className="text-2xl font-bold font-mono-num text-emerald-950 mt-1">{liveAnalytics.deliveredOrders}</p>
              </div>
              <div className="p-4 bg-white border border-[#EAE2D6] rounded-lg">
                <p className="text-xs text-[#6E655A]">{t.admin.revenueMad}</p>
                <p className="text-2xl font-bold font-mono-num text-[#111111] mt-1">
                  {liveAnalytics.grossRevenueMad} {t.catalog.mad}
                </p>
              </div>
            </div>
          )}

          {/* Search, Status Filter & CSV Export */}
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 bg-[#F7F4EF] border border-[#EAE2D6] rounded-lg p-3.5">
            <div className="flex flex-wrap items-center gap-1.5">
              {(['all', 'pending', 'confirmed', 'shipped', 'delivered', 'cancelled'] as const).map((st) => (
                <button
                  key={st}
                  type="button"
                  onClick={() => setOrderStatusFilter(st)}
                  className={`px-3 py-1.5 rounded-full text-xs font-semibold border transition-colors cursor-pointer ${
                    orderStatusFilter === st
                      ? 'bg-[#141413] text-white border-[#141413]'
                      : 'bg-white text-[#141413] border-[#D8CEBA] hover:border-[#141413]'
                  }`}
                >
                  {st === 'all'
                    ? locale === 'fr'
                      ? 'Toutes'
                      : locale === 'en'
                        ? 'All'
                        : 'الكل'
                    : t.track.statusNames[st]}
                </button>
              ))}
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <div className="relative">
                <Search className="w-3.5 h-3.5 text-[#7A7165] absolute top-1/2 -translate-y-1/2 start-2.5 pointer-events-none" />
                <input
                  type="search"
                  value={orderSearch}
                  onChange={(e) => setOrderSearch(e.target.value)}
                  placeholder={
                    locale === 'fr'
                      ? 'N°, nom, téléphone, ville...'
                      : locale === 'en'
                        ? 'Search order #, phone, city...'
                        : 'بحث برقم الطلب، الهاتف، المدينة...'
                  }
                  className="w-56 sm:w-64 ps-8 pe-3 py-1.5 text-xs bg-white border border-[#DED4C4] rounded-md"
                />
              </div>

              <button
                type="button"
                disabled={filteredOrders.length === 0}
                onClick={() => exportOrdersToCsv(filteredOrders, locale)}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-white border border-[#DED4C4] hover:border-[#111111] disabled:opacity-50 text-xs font-semibold rounded-md cursor-pointer"
              >
                <Download className="w-3.5 h-3.5" />
                <span>{locale === 'fr' ? 'Exporter CSV' : 'تصدير CSV'}</span>
              </button>
            </div>
          </div>

          <div className="space-y-4">
            <h2 className="text-base font-bold text-[#111111]">
              {t.admin.ordersTitle} ({filteredOrders.length})
            </h2>
            {filteredOrders.length === 0 ? (
              <div className="p-10 text-center bg-[#F7F4EF] border border-[#EAE2D6] rounded-lg text-sm text-[#5C574F]">
                {t.admin.ordersEmpty}
              </div>
            ) : (
              filteredOrders.map((order) => (
                <div
                  key={order.orderNumber}
                  className="bg-white border border-[#EAE2D6] rounded-lg p-4 sm:p-5 space-y-3"
                >
                  <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-[#F0EAE0]">
                    <div className="flex flex-wrap items-center gap-2.5">
                      <span className="text-sm font-bold font-mono-num text-[#111111]" dir="ltr">
                        {order.orderNumber}
                      </span>
                      <span className="px-2 py-0.5 rounded-full text-[11px] font-semibold bg-[#F7F4EF] border border-[#DED4C4] text-[#111111]">
                        {t.track.statusNames[order.status]}
                      </span>
                      <span className="text-xs text-[#6E655A]">
                        {new Date(order.createdAt).toLocaleString()}
                      </span>
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                      <a
                        href={buildOrderWhatsappConfirmLink(order, locale)}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-[#25D366] text-white text-xs font-semibold hover:opacity-90"
                      >
                        <MessageCircle className="w-3.5 h-3.5" />
                        <span>{locale === 'fr' ? 'Confirmer WhatsApp' : 'تأكيد واتساب'}</span>
                      </a>

                      <a
                        href={buildCustomerTelHref(order.customer.phone)}
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-md bg-[#F7F4EF] border border-[#DED4C4] text-[#111111] text-xs font-semibold hover:border-[#111111]"
                      >
                        <Phone className="w-3.5 h-3.5" />
                        <span>{locale === 'fr' ? 'Appeler' : 'اتصال'}</span>
                      </a>

                      <label htmlFor={`status-${order.orderNumber}`} className="text-xs text-[#5C574F] sr-only">
                        {t.admin.orderStatusLabel}:
                      </label>
                      <select
                        id={`status-${order.orderNumber}`}
                        value={order.status}
                        onChange={(e) =>
                          handleOrderStatusChange(order.orderNumber, e.target.value as OrderStatus)
                        }
                        className="text-xs font-semibold bg-[#F7F4EF] border border-[#DED4C4] rounded-md px-2.5 py-1.5 cursor-pointer"
                      >
                        {(['pending', 'confirmed', 'shipped', 'delivered', 'cancelled'] as OrderStatus[]).map(
                          (st) => (
                            <option key={st} value={st}>
                              {t.track.statusNames[st]}
                            </option>
                          ),
                        )}
                      </select>

                      {firebaseAuth.isAdmin && (
                        <button
                          type="button"
                          title={locale === 'fr' ? 'Supprimer' : 'حذف'}
                          onClick={async () => {
                            await deleteFirestoreOrder(order.orderNumber);
                            notify(t.admin.savedSuccess);
                          }}
                          className="p-1.5 text-[#8A8277] hover:text-red-700 cursor-pointer"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      )}
                    </div>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs sm:text-sm">
                    <div className="space-y-1 text-[#5C574F]">
                      <p className="font-semibold text-[#111111]">{order.customer.fullName}</p>
                      <p className="font-mono-num">
                        <span dir="ltr" className="inline-block">{order.customer.phone}</span>
                      </p>
                      <p>
                        {pickText(order.customer.cityName, locale)} — {order.customer.address}
                      </p>
                      {order.customer.note && (
                        <p className="text-xs text-[#6E655A] bg-[#FAF8F1] px-2.5 py-1.5 rounded border border-[#EAE2D6]">
                          {order.customer.note}
                        </p>
                      )}
                    </div>

                    <div className="space-y-1.5">
                      {order.items.map((item, idx) => (
                        <div key={idx} className="flex items-center gap-2.5 text-[#111111]">
                          <img
                            src={item.image || '/assets/real-studio/beige-sides.jpg'}
                            alt={pickText(item.colorName, locale)}
                            referrerPolicy="no-referrer"
                            className="w-9 h-9 rounded object-cover border border-[#DED4C4] shrink-0"
                          />
                          <span>
                            {pickText(item.colorName, locale)} · {item.size} × {item.quantity} (
                            {item.lineTotalMad} {t.catalog.mad})
                          </span>
                        </div>
                      ))}
                      {order.discountMad > 0 && (
                        <p className="text-xs text-[#5C574F]">
                          {t.checkout.discountLabel} ({order.couponCode}): -{order.discountMad} {t.catalog.mad}
                        </p>
                      )}
                      <p className="text-xs text-[#5C574F]">
                        {t.checkout.shipping}:{' '}
                        {order.isFreeShipping ? t.checkout.free : `${order.shippingFeeMad} ${t.catalog.mad}`}
                      </p>
                      <p className="font-bold text-[#111111] pt-1 tabular-nums">
                        {t.checkout.total}: {order.totalMad} {t.catalog.mad} (COD)
                      </p>
                    </div>
                  </div>
                </div>
              ))
            )}
          </div>

          <div className="space-y-3 pt-6 border-t border-[#EAE2D6]">
            <h2 className="text-base font-bold text-[#111111]">
              {t.admin.customersTitle} ({workspace.customers.length})
            </h2>
            {workspace.customers.length === 0 ? (
              <p className="text-xs text-[#6E655A]">{t.admin.noCustomers}</p>
            ) : (
              <div className="overflow-x-auto border border-[#EAE2D6] rounded-lg">
                <table className="w-full text-xs text-start">
                  <thead className="bg-[#F7F4EF]">
                    <tr>
                      <th className="py-2.5 px-3 text-start">{t.account.fullName}</th>
                      <th className="py-2.5 px-3 text-start">{t.account.email}</th>
                      <th className="py-2.5 px-3 text-start">{t.account.phone}</th>
                      <th className="py-2.5 px-3 text-start">{t.account.tabs.addresses}</th>
                      <th className="py-2.5 px-3 text-start">{t.account.tabs.wishlist}</th>
                    </tr>
                  </thead>
                  <tbody>
                    {workspace.customers.map((c) => (
                      <tr key={c.id} className="border-t border-[#EAE2D6]">
                        <td className="py-2.5 px-3 font-semibold">{c.fullName}</td>
                        <td className="py-2.5 px-3 font-mono-num" dir="ltr">{c.email}</td>
                        <td className="py-2.5 px-3 font-mono-num" dir="ltr">{c.phone}</td>
                        <td className="py-2.5 px-3 font-mono-num">{c.addresses.length}</td>
                        <td className="py-2.5 px-3 font-mono-num">{c.wishlist.length}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      )}

      {/* TAB: Shipping Zones */}
      {activeTab === 'shipping' && deliveryDraft && (
        <div className="space-y-6 bg-white border border-[#EAE2D6] rounded-lg p-5 sm:p-6">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold mb-1">{t.admin.defaultFeeLabel}</label>
              <input
                type="number"
                min={0}
                value={deliveryDraft.defaultFeeMad}
                onChange={(e) =>
                  setDeliveryDraft({ ...deliveryDraft, defaultFeeMad: Number(e.target.value) })
                }
                className="w-full px-3 py-2 text-sm border border-[#DED4C4] rounded-md font-mono-num"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">{t.admin.freeThresholdLabel}</label>
              <input
                type="number"
                min={0}
                value={deliveryDraft.freeThresholdMad}
                onChange={(e) =>
                  setDeliveryDraft({
                    ...deliveryDraft,
                    freeThresholdMad: Number(e.target.value),
                  })
                }
                className="w-full px-3 py-2 text-sm border border-[#DED4C4] rounded-md font-mono-num"
              />
            </div>
          </div>

          <div className="space-y-3 pt-4 border-t border-[#EAE2D6]">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2">
                <h2 className="text-sm font-bold text-[#111111]">{t.admin.tabs.shipping}</h2>
                <span className="px-2 py-0.5 text-[11px] font-mono-num font-semibold bg-[#F7F4EF] border border-[#DED4C4] rounded">
                  {deliveryDraft.cities.length}
                </span>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <div className="relative">
                  <Search className="w-3.5 h-3.5 text-[#7A7165] absolute top-1/2 -translate-y-1/2 start-2.5 pointer-events-none" />
                  <input
                    type="search"
                    value={cityQuery}
                    onChange={(e) => setCityQuery(e.target.value)}
                    placeholder={pickText(
                      { ar: 'ابحث عن مدينة...', fr: 'Rechercher une ville...', en: 'Search city...' },
                      locale,
                    )}
                    className="w-48 sm:w-60 ps-8 pe-3 py-1.5 text-xs bg-white border border-[#DED4C4] rounded-md"
                  />
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setCityQuery('');
                    setDeliveryDraft({
                      ...deliveryDraft,
                      cities: [
                        {
                          id: `city-${Date.now()}`,
                          city: { ar: 'مدينة جديدة', fr: 'Nouvelle ville', en: 'New City' },
                          feeMad: deliveryDraft.defaultFeeMad,
                          freeDelivery: false,
                          estimatedDays: 'Configurable in Admin',
                        },
                        ...deliveryDraft.cities,
                      ],
                    });
                  }}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold bg-[#F7F4EF] border border-[#DED4C4] rounded-md cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>{t.admin.addCity}</span>
                </button>
              </div>
            </div>

            <div className="max-h-[540px] overflow-y-auto space-y-2.5 pe-1">
              {sortCitiesForLocale(deliveryDraft.cities, locale)
                .filter((city) => {
                  const q = cityQuery.trim().toLowerCase();
                  if (!q) return true;
                  return (
                    city.id.toLowerCase().includes(q) ||
                    city.city.ar.toLowerCase().includes(q) ||
                    city.city.fr.toLowerCase().includes(q) ||
                    city.city.en.toLowerCase().includes(q)
                  );
                })
                .map((city) => (
                  <div
                    key={city.id}
                    className="grid grid-cols-1 sm:grid-cols-12 gap-3 items-center p-3 bg-[#F7F4EF] border border-[#EAE2D6] rounded-md"
                  >
                    <div className="sm:col-span-5 grid grid-cols-3 gap-1.5">
                      {(['ar', 'fr', 'en'] as const).map((lang) => (
                        <input
                          key={lang}
                          type="text"
                          value={city.city[lang]}
                          onChange={(e) => {
                            const val = e.target.value;
                            setDeliveryDraft({
                              ...deliveryDraft,
                              cities: deliveryDraft.cities.map((c) =>
                                c.id === city.id ? { ...c, city: { ...c.city, [lang]: val } } : c,
                              ),
                            });
                          }}
                          className="px-2 py-1.5 text-xs bg-white border border-[#DED4C4] rounded"
                        />
                      ))}
                    </div>
                    <div className="sm:col-span-2">
                      <label className="block text-[11px] text-[#5C574F] mb-0.5">
                        {t.admin.cityFeeLabel}
                      </label>
                      <input
                        type="number"
                        min={0}
                        value={city.feeMad}
                        onChange={(e) => {
                          const fee = Math.max(0, Number(e.target.value));
                          setDeliveryDraft({
                            ...deliveryDraft,
                            cities: deliveryDraft.cities.map((c) =>
                              c.id === city.id ? { ...c, feeMad: fee } : c,
                            ),
                          });
                        }}
                        className="w-full px-2.5 py-1.5 text-xs bg-white border border-[#DED4C4] rounded-md font-mono-num"
                      />
                    </div>
                    <div className="sm:col-span-2">
                      <label className="block text-[11px] text-[#5C574F] mb-0.5">{t.checkout.shipping}</label>
                      <input
                        type="text"
                        value={city.estimatedDays}
                        onChange={(e) => {
                          const days = e.target.value;
                          setDeliveryDraft({
                            ...deliveryDraft,
                            cities: deliveryDraft.cities.map((c) =>
                              c.id === city.id ? { ...c, estimatedDays: days } : c,
                            ),
                          });
                        }}
                        className="w-full px-2.5 py-1.5 text-xs bg-white border border-[#DED4C4] rounded-md"
                      />
                    </div>
                    <div className="sm:col-span-2">
                      <label className="inline-flex items-center gap-2 text-xs font-medium cursor-pointer">
                        <input
                          type="checkbox"
                          checked={city.freeDelivery}
                          onChange={(e) => {
                            const free = e.target.checked;
                            setDeliveryDraft({
                              ...deliveryDraft,
                              cities: deliveryDraft.cities.map((c) =>
                                c.id === city.id ? { ...c, freeDelivery: free } : c,
                              ),
                            });
                          }}
                        />
                        <span>{t.admin.cityFreeToggle}</span>
                      </label>
                    </div>
                    <div className="sm:col-span-1 flex justify-end">
                      {deliveryDraft.cities.length > 1 && (
                        <button
                          type="button"
                          onClick={() =>
                            setDeliveryDraft({
                              ...deliveryDraft,
                              cities: deliveryDraft.cities.filter((c) => c.id !== city.id),
                            })
                          }
                          className="p-1.5 text-red-700 cursor-pointer"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      )}
                    </div>
                  </div>
                ))}
            </div>
          </div>

          <button
            type="button"
            onClick={() => apiCall('/api/admin/delivery', 'PUT', deliveryDraft)}
            className="inline-flex items-center gap-2 px-5 py-2.5 bg-[#111111] text-white text-sm font-semibold rounded-md hover:bg-[#2A2825] cursor-pointer"
          >
            <Save className="w-4 h-4" />
            <span>{t.admin.saveChanges}</span>
          </button>
        </div>
      )}

      {/* TAB: Coupons & Promotions */}
      {activeTab === 'coupons' && (
        <div className="space-y-5 bg-white border border-[#EAE2D6] rounded-lg p-5 sm:p-6">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-bold text-[#111111]">{t.admin.tabs.coupons}</h2>
            <button
              type="button"
              onClick={() =>
                setCouponsDraft([
                  ...couponsDraft,
                  {
                    id: `coupon-${Date.now()}`,
                    code: `PROMO${couponsDraft.length + 1}`,
                    type: 'percent',
                    value: 10,
                    minOrderMad: 200,
                    active: true,
                  },
                ])
              }
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold bg-[#F7F4EF] border border-[#DED4C4] rounded-md cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>{t.admin.addCoupon}</span>
            </button>
          </div>

          <div className="space-y-3">
            {couponsDraft.map((c, idx) => (
              <div
                key={c.id}
                className="grid grid-cols-1 sm:grid-cols-12 gap-3 items-end p-3.5 bg-[#F7F4EF] border border-[#EAE2D6] rounded-md"
              >
                <div className="sm:col-span-3">
                  <label className="block text-[11px] font-semibold mb-1">{t.admin.couponCode}</label>
                  <input
                    type="text"
                    dir="ltr"
                    value={c.code}
                    onChange={(e) => {
                      const next = [...couponsDraft];
                      next[idx] = { ...c, code: e.target.value.toUpperCase() };
                      setCouponsDraft(next);
                    }}
                    className="w-full px-2.5 py-1.5 text-xs bg-white border border-[#DED4C4] rounded font-mono-num"
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className="block text-[11px] font-semibold mb-1">%</label>
                  <select
                    value={c.type}
                    onChange={(e) => {
                      const next = [...couponsDraft];
                      next[idx] = { ...c, type: e.target.value as 'percent' | 'fixed' };
                      setCouponsDraft(next);
                    }}
                    className="w-full px-2.5 py-1.5 text-xs bg-white border border-[#DED4C4] rounded"
                  >
                    <option value="percent">%</option>
                    <option value="fixed">{t.catalog.mad}</option>
                  </select>
                </div>
                <div className="sm:col-span-2">
                  <label className="block text-[11px] font-semibold mb-1">{t.checkout.discountLabel}</label>
                  <input
                    type="number"
                    min={1}
                    value={c.value}
                    onChange={(e) => {
                      const next = [...couponsDraft];
                      next[idx] = { ...c, value: Number(e.target.value) };
                      setCouponsDraft(next);
                    }}
                    className="w-full px-2.5 py-1.5 text-xs bg-white border border-[#DED4C4] rounded font-mono-num"
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className="block text-[11px] font-semibold mb-1">{t.admin.couponMinOrder}</label>
                  <input
                    type="number"
                    min={0}
                    value={c.minOrderMad}
                    onChange={(e) => {
                      const next = [...couponsDraft];
                      next[idx] = { ...c, minOrderMad: Number(e.target.value) };
                      setCouponsDraft(next);
                    }}
                    className="w-full px-2.5 py-1.5 text-xs bg-white border border-[#DED4C4] rounded font-mono-num"
                  />
                </div>
                <div className="sm:col-span-2 flex items-center gap-2 pb-1.5">
                  <label className="inline-flex items-center gap-1.5 text-xs font-medium cursor-pointer">
                    <input
                      type="checkbox"
                      checked={c.active}
                      onChange={(e) => {
                        const next = [...couponsDraft];
                        next[idx] = { ...c, active: e.target.checked };
                        setCouponsDraft(next);
                      }}
                    />
                    <span>{t.admin.couponActive}</span>
                  </label>
                </div>
                <div className="sm:col-span-1 flex justify-end pb-1">
                  <button
                    type="button"
                    onClick={() => setCouponsDraft(couponsDraft.filter((_, i) => i !== idx))}
                    className="p-1.5 text-red-700 cursor-pointer"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>

          <button
            type="button"
            onClick={() => apiCall('/api/admin/coupons', 'PUT', { coupons: couponsDraft })}
            className="inline-flex items-center gap-2 px-5 py-2.5 bg-[#111111] text-white text-sm font-semibold rounded-md cursor-pointer"
          >
            <Save className="w-4 h-4" />
            <span>{t.admin.saveChanges}</span>
          </button>
        </div>
      )}

      {/* TAB: Banners, Video & Media Library */}
      {activeTab === 'media' && videoDraft && (
        <div className="space-y-6 bg-white border border-[#EAE2D6] rounded-lg p-5 sm:p-6">
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-bold text-[#111111]">{t.admin.slidesTitle}</h2>
              <button
                type="button"
                onClick={() =>
                  setSlidesDraft([
                    ...slidesDraft,
                    {
                      id: `slide-${Date.now()}`,
                      image: '/assets/editorial/hero-duo-architectural.jpg',
                      title: { ar: 'عنوان جديد', fr: 'Nouveau titre', en: 'New Headline' },
                      subtitle: { ar: 'وصف قصير', fr: 'Sous-titre', en: 'Subtitle' },
                      ctaLabel: { ar: 'تسوق الآن', fr: 'Découvrir', en: 'Shop Now' },
                      targetColor: 'beige',
                    },
                  ])
                }
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold bg-[#F7F4EF] border border-[#DED4C4] rounded-md cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>{t.admin.addSlide}</span>
              </button>
            </div>

            {slidesDraft.map((slide, idx) => (
              <div key={slide.id} className="p-4 bg-[#F7F4EF] border border-[#EAE2D6] rounded-md space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold">#{idx + 1}</span>
                  {slidesDraft.length > 1 && (
                    <button
                      type="button"
                      onClick={() => setSlidesDraft(slidesDraft.filter((_, sIdx) => sIdx !== idx))}
                      className="inline-flex items-center gap-1 text-xs text-red-700 cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      <span>{t.admin.removeSlide}</span>
                    </button>
                  )}
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-medium mb-1">{t.admin.imageUrlLabel}</label>
                    <div className="flex items-center gap-2">
                      <input
                        type="text"
                        dir="ltr"
                        value={slide.image}
                        onChange={(e) => {
                          const next = [...slidesDraft];
                          next[idx] = { ...slide, image: e.target.value };
                          setSlidesDraft(next);
                        }}
                        className="w-full px-3 py-1.5 text-xs bg-white border border-[#DED4C4] rounded-md font-mono-num"
                      />
                      {renderUploadButton(`slide-${slide.id}`, `Slide ${idx + 1}`, (url) =>
                        setSlidesDraft((prev) =>
                          prev.map((s, i) => (i === idx ? { ...s, image: url } : s)),
                        ),
                      )}
                    </div>
                  </div>
                  <div>
                    <label className="block text-xs font-medium mb-1">{t.cart.color}</label>
                    <select
                      value={slide.targetColor || 'beige'}
                      onChange={(e) => {
                        const next = [...slidesDraft];
                        next[idx] = { ...slide, targetColor: e.target.value as ColorKey };
                        setSlidesDraft(next);
                      }}
                      className="w-full px-3 py-1.5 text-xs bg-white border border-[#DED4C4] rounded-md"
                    >
                      {(['beige', 'black', 'brown', 'grey', 'olive'] as ColorKey[]).map((ck) => {
                        const col = productDraft?.colors.find((c) => c.key === ck);
                        return (
                          <option key={ck} value={ck}>
                            {col ? pickText(col.name, locale) : ck}
                          </option>
                        );
                      })}
                    </select>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  {(['ar', 'fr', 'en'] as const).map((lang) => (
                    <div key={lang} className="space-y-1.5">
                      <label className="block text-[11px] font-semibold uppercase">
                        {lang}
                      </label>
                      <input
                        type="text"
                        value={slide.title[lang]}
                        onChange={(e) => {
                          const next = [...slidesDraft];
                          next[idx] = {
                            ...slide,
                            title: { ...slide.title, [lang]: e.target.value },
                          };
                          setSlidesDraft(next);
                        }}
                        className="w-full px-2.5 py-1.5 text-xs bg-white border border-[#DED4C4] rounded-md"
                      />
                      <input
                        type="text"
                        value={slide.subtitle[lang]}
                        onChange={(e) => {
                          const next = [...slidesDraft];
                          next[idx] = {
                            ...slide,
                            subtitle: { ...slide.subtitle, [lang]: e.target.value },
                          };
                          setSlidesDraft(next);
                        }}
                        className="w-full px-2.5 py-1.5 text-xs bg-white border border-[#DED4C4] rounded-md"
                      />
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>

          <div className="pt-4 border-t border-[#EAE2D6] space-y-3">
            <h2 className="text-sm font-bold text-[#111111]">{t.admin.videoTitle}</h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium mb-1">{t.admin.videoUrlLabel}</label>
                <input
                  type="text"
                  dir="ltr"
                  placeholder="https://.../mips-video.mp4"
                  value={videoDraft.videoUrl}
                  onChange={(e) => setVideoDraft({ ...videoDraft, videoUrl: e.target.value })}
                  className="w-full px-3 py-2 text-xs border border-[#DED4C4] rounded-md font-mono-num"
                />
              </div>
              <div>
                <label className="block text-xs font-medium mb-1">{t.admin.productTitleLabel} ({locale})</label>
                <input
                  type="text"
                  value={videoDraft.title[locale]}
                  onChange={(e) =>
                    setVideoDraft({
                      ...videoDraft,
                      title: { ...videoDraft.title, [locale]: e.target.value },
                    })
                  }
                  className="w-full px-3 py-2 text-xs border border-[#DED4C4] rounded-md"
                />
              </div>
            </div>
          </div>

          {/* Media Library */}
          <div className="pt-4 border-t border-[#EAE2D6] space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-sm font-bold text-[#111111]">{t.admin.mediaLibraryTitle}</h2>
              {renderUploadButton('media-lib-direct', newMediaLabel || 'Media Upload', () => {
                // Already prepended to mediaLibraryDraft inside uploadFileToServer
              })}
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-4 md:grid-cols-6 gap-3">
              {mediaLibraryDraft.map((asset) => (
                <div key={asset.id} className="border border-[#EAE2D6] rounded-md overflow-hidden bg-[#F7F4EF]">
                  <img
                    src={asset.url}
                    alt={asset.label}
                    referrerPolicy="no-referrer"
                    className="w-full aspect-[4/3] object-cover"
                  />
                  <div className="p-2 flex items-center justify-between gap-1 text-[11px]">
                    <span className="truncate font-medium" title={asset.url}>{asset.label}</span>
                    <button
                      type="button"
                      onClick={() =>
                        setMediaLibraryDraft(mediaLibraryDraft.filter((m) => m.id !== asset.id))
                      }
                      className="text-red-700 shrink-0 cursor-pointer"
                    >
                      <Trash2 className="w-3 h-3" />
                    </button>
                  </div>
                </div>
              ))}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-12 gap-2 pt-2">
              <input
                type="text"
                placeholder="Label"
                value={newMediaLabel}
                onChange={(e) => setNewMediaLabel(e.target.value)}
                className="sm:col-span-4 px-3 py-1.5 text-xs border border-[#DED4C4] rounded-md"
              />
              <input
                type="text"
                dir="ltr"
                placeholder="/assets/aistudio/... or https://..."
                value={newMediaUrl}
                onChange={(e) => setNewMediaUrl(e.target.value)}
                className="sm:col-span-6 px-3 py-1.5 text-xs border border-[#DED4C4] rounded-md font-mono-num"
              />
              <button
                type="button"
                onClick={() => {
                  if (!newMediaLabel.trim() || !newMediaUrl.trim()) return;
                  setMediaLibraryDraft([
                    ...mediaLibraryDraft,
                    { id: `media-${Date.now()}`, label: newMediaLabel.trim(), url: newMediaUrl.trim() },
                  ]);
                  setNewMediaLabel('');
                  setNewMediaUrl('');
                }}
                className="sm:col-span-2 px-3 py-1.5 text-xs font-semibold bg-[#F7F4EF] border border-[#DED4C4] rounded-md cursor-pointer"
              >
                {t.admin.addMediaBtn}
              </button>
            </div>
          </div>

          <button
            type="button"
            onClick={() =>
              apiCall('/api/admin/media', 'PUT', {
                slides: slidesDraft,
                video: videoDraft,
                mediaLibrary: mediaLibraryDraft,
              })
            }
            className="inline-flex items-center gap-2 px-5 py-2.5 bg-[#111111] text-white text-sm font-semibold rounded-md cursor-pointer"
          >
            <Save className="w-4 h-4" />
            <span>{t.admin.saveChanges}</span>
          </button>
        </div>
      )}

      {/* TAB: Customer Reviews */}
      {activeTab === 'reviews' && workspace && (
        <div className="space-y-4 bg-white border border-[#EAE2D6] rounded-lg p-5 sm:p-6">
          <h2 className="text-sm font-bold text-[#111111]">{t.admin.tabs.reviews}</h2>
          {workspace.reviews.length === 0 ? (
            <p className="text-xs text-[#6E655A]">{t.reviews.noReviews}</p>
          ) : (
            <div className="space-y-3">
              {workspace.reviews.map((rev) => (
                <div
                  key={rev.id}
                  className="p-4 bg-[#F7F4EF] border border-[#EAE2D6] rounded-md flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                >
                  <div className="space-y-1">
                    <div className="flex items-center gap-2 text-xs">
                      <span className="font-bold text-[#111111]">{rev.authorName}</span>
                      <span className="font-mono-num">({rev.rating}/5)</span>
                      <span className="text-[#6E655A]">· {rev.colorKey}</span>
                    </div>
                    <p className="text-sm text-[#33302B]">{rev.comment}</p>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() =>
                        apiCall(`/api/admin/reviews/${encodeURIComponent(rev.id)}`, 'PATCH', {
                          approved: !rev.approved,
                        })
                      }
                      className={`px-3 py-1.5 text-xs font-semibold rounded-md border cursor-pointer ${
                        rev.approved
                          ? 'bg-[#111111] text-white border-[#111111]'
                          : 'bg-white text-[#111111] border-[#DED4C4]'
                      }`}
                    >
                      {rev.approved ? t.admin.approveBtn : t.admin.hideBtn}
                    </button>
                    <button
                      type="button"
                      onClick={() => apiCall(`/api/admin/reviews/${encodeURIComponent(rev.id)}`, 'DELETE')}
                      className="p-1.5 text-red-700 cursor-pointer"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* TAB: Policy Management */}
      {activeTab === 'policies' && selectedPolicy && (
        <div className="bg-white border border-[#EAE2D6] rounded-lg p-5 sm:p-6 space-y-5">
          <div className="flex flex-wrap gap-1.5">
            {policiesDraft.map((p) => (
              <button
                key={p.slug}
                type="button"
                onClick={() => setSelectedPolicySlug(p.slug)}
                className={`px-3 py-1.5 text-xs font-semibold rounded-md border cursor-pointer ${
                  selectedPolicy.slug === p.slug
                    ? 'bg-[#111111] text-white border-[#111111]'
                    : 'bg-[#F7F4EF] text-[#111111] border-[#EAE2D6]'
                }`}
              >
                {t.policies.slugs[p.slug]}
              </button>
            ))}
          </div>

          <div className="p-4 bg-[#F7F4EF] border border-[#EAE2D6] rounded-md space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <span className="text-sm font-bold text-[#111111]">
                {t.policies.slugs[selectedPolicy.slug]}
              </span>
              <label className="inline-flex items-center gap-2 text-xs font-semibold text-[#5C431C] cursor-pointer">
                <input
                  type="checkbox"
                  checked={selectedPolicy.requiresLegalReview}
                  onChange={(e) =>
                    setPoliciesDraft(
                      policiesDraft.map((p) =>
                        p.slug === selectedPolicy.slug
                          ? { ...p, requiresLegalReview: e.target.checked }
                          : p,
                      ),
                    )
                  }
                />
                <AlertTriangle className="w-3.5 h-3.5" />
                <span>{t.admin.legalDraftCheckbox}</span>
              </label>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
              {(['ar', 'fr', 'en'] as const).map((lang) => (
                <div key={lang} className="space-y-2">
                  <label className="block text-[11px] font-bold uppercase">{lang}</label>
                  <input
                    type="text"
                    value={selectedPolicy.title[lang]}
                    onChange={(e) =>
                      setPoliciesDraft(
                        policiesDraft.map((p) =>
                          p.slug === selectedPolicy.slug
                            ? { ...p, title: { ...p.title, [lang]: e.target.value } }
                            : p,
                        ),
                      )
                    }
                    className="w-full px-3 py-1.5 text-xs bg-white border border-[#DED4C4] rounded"
                  />
                  <textarea
                    rows={6}
                    value={selectedPolicy.content[lang]}
                    onChange={(e) =>
                      setPoliciesDraft(
                        policiesDraft.map((p) =>
                          p.slug === selectedPolicy.slug
                            ? { ...p, content: { ...p.content, [lang]: e.target.value } }
                            : p,
                        ),
                      )
                    }
                    className="w-full px-3 py-2 text-xs bg-white border border-[#DED4C4] rounded"
                  />
                </div>
              ))}
            </div>
          </div>

          <button
            type="button"
            onClick={() => apiCall('/api/admin/policies', 'PUT', { policies: policiesDraft })}
            className="inline-flex items-center gap-2 px-5 py-2.5 bg-[#111111] text-white text-sm font-semibold rounded-md cursor-pointer"
          >
            <Save className="w-4 h-4" />
            <span>{t.admin.saveChanges}</span>
          </button>
        </div>
      )}

      {/* TAB: SEO Settings */}
      {activeTab === 'seo' && seoDraft && (
        <div className="bg-white border border-[#EAE2D6] rounded-lg p-5 sm:p-6 space-y-5">
          <h2 className="text-sm font-bold text-[#111111]">{t.admin.tabs.seo}</h2>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {(['ar', 'fr', 'en'] as const).map((lang) => (
              <div key={lang} className="space-y-2 p-3.5 bg-[#F7F4EF] border border-[#EAE2D6] rounded-md">
                <label className="block text-[11px] font-bold uppercase">
                  {t.admin.seoTitleLabel} ({lang})
                </label>
                <input
                  type="text"
                  value={seoDraft.metaTitle[lang]}
                  onChange={(e) =>
                    setSeoDraft({
                      ...seoDraft,
                      metaTitle: { ...seoDraft.metaTitle, [lang]: e.target.value },
                    })
                  }
                  className="w-full px-3 py-1.5 text-xs bg-white border border-[#DED4C4] rounded"
                />
                <label className="block text-[11px] font-bold uppercase">
                  {t.admin.seoDescLabel} ({lang})
                </label>
                <textarea
                  rows={3}
                  value={seoDraft.metaDescription[lang]}
                  onChange={(e) =>
                    setSeoDraft({
                      ...seoDraft,
                      metaDescription: { ...seoDraft.metaDescription, [lang]: e.target.value },
                    })
                  }
                  className="w-full px-3 py-1.5 text-xs bg-white border border-[#DED4C4] rounded"
                />
              </div>
            ))}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold mb-1">{t.admin.seoKeywordsLabel}</label>
              <input
                type="text"
                value={seoDraft.keywords}
                onChange={(e) => setSeoDraft({ ...seoDraft, keywords: e.target.value })}
                className="w-full px-3 py-2 text-xs border border-[#DED4C4] rounded-md"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">{t.admin.seoOgLabel}</label>
              <input
                type="text"
                dir="ltr"
                value={seoDraft.ogImage}
                onChange={(e) => setSeoDraft({ ...seoDraft, ogImage: e.target.value })}
                className="w-full px-3 py-2 text-xs border border-[#DED4C4] rounded-md font-mono-num"
              />
            </div>
          </div>

          <button
            type="button"
            onClick={() => apiCall('/api/admin/seo', 'PUT', seoDraft)}
            className="inline-flex items-center gap-2 px-5 py-2.5 bg-[#111111] text-white text-sm font-semibold rounded-md cursor-pointer"
          >
            <Save className="w-4 h-4" />
            <span>{t.admin.saveChanges}</span>
          </button>
        </div>
      )}

      {/* TAB: Staff & Permissions */}
      {activeTab === 'staff' && workspace && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <div className="lg:col-span-7 bg-white border border-[#EAE2D6] rounded-lg p-5 space-y-3">
            <h2 className="text-sm font-bold text-[#111111]">{t.admin.staffListTitle}</h2>
            {workspace.staff.length === 0 ? (
              <p className="text-xs text-[#6E655A]">{t.admin.noCustomers}</p>
            ) : (
              workspace.staff.map((member) => (
                <div
                  key={member.id}
                  className="p-3.5 bg-[#F7F4EF] border border-[#EAE2D6] rounded-md space-y-2"
                >
                  <div className="flex items-center justify-between gap-2">
                    <div>
                      <p className="text-sm font-bold text-[#111111]">
                        {member.name} ({member.role})
                      </p>
                      <p className="text-xs font-mono-num text-[#5C574F]" dir="ltr">
                        {member.email}
                      </p>
                    </div>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() =>
                          apiCall(`/api/admin/staff/${encodeURIComponent(member.id)}`, 'PATCH', {
                            active: !member.active,
                          })
                        }
                        className={`px-2.5 py-1 text-xs font-semibold rounded border cursor-pointer ${
                          member.active
                            ? 'bg-[#111111] text-white border-[#111111]'
                            : 'bg-white text-[#5C574F] border-[#DED4C4]'
                        }`}
                      >
                        {member.active ? t.admin.activeLabel : t.admin.inactiveLabel}
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          apiCall(`/api/admin/staff/${encodeURIComponent(member.id)}`, 'DELETE')
                        }
                        className="p-1.5 text-red-700 cursor-pointer"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                  <p className="text-[11px] text-[#5C574F]">
                    {member.permissions.map((p) => t.admin.permissionLabels[p]).join(', ')}
                  </p>
                </div>
              ))
            )}
          </div>

          <form
            onSubmit={async (e) => {
              e.preventDefault();
              const ok = await apiCall('/api/admin/staff', 'POST', {
                name: newStaffName,
                email: newStaffEmail,
                passcode: newStaffPasscode,
                role: newStaffRole,
                permissions: newStaffPerms,
              });
              if (ok) {
                setNewStaffName('');
                setNewStaffEmail('');
                setNewStaffPasscode('');
              }
            }}
            className="lg:col-span-5 bg-[#F7F4EF] border border-[#EAE2D6] rounded-lg p-5 space-y-3"
          >
            <h3 className="text-sm font-bold text-[#111111]">{t.admin.addStaffTitle}</h3>
            <div>
              <label className="block text-xs font-semibold mb-1">{t.account.fullName}</label>
              <input
                type="text"
                required
                minLength={2}
                value={newStaffName}
                onChange={(e) => setNewStaffName(e.target.value)}
                className="w-full px-3 py-2 text-xs bg-white border border-[#DED4C4] rounded-md"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">{t.admin.staffEmailLabel}</label>
              <input
                type="email"
                dir="ltr"
                required
                value={newStaffEmail}
                onChange={(e) => setNewStaffEmail(e.target.value)}
                className="w-full px-3 py-2 text-xs bg-white border border-[#DED4C4] rounded-md"
              />
            </div>
            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="block text-xs font-semibold mb-1">{t.admin.passcodeLabel}</label>
                <input
                  type="password"
                  required
                  minLength={4}
                  value={newStaffPasscode}
                  onChange={(e) => setNewStaffPasscode(e.target.value)}
                  className="w-full px-3 py-2 text-xs bg-white border border-[#DED4C4] rounded-md"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1">{t.admin.staffMode}</label>
                <select
                  value={newStaffRole}
                  onChange={(e) => setNewStaffRole(e.target.value as 'manager' | 'support')}
                  className="w-full px-3 py-2 text-xs bg-white border border-[#DED4C4] rounded-md"
                >
                  <option value="manager">Manager</option>
                  <option value="support">Support</option>
                </select>
              </div>
            </div>

            <div className="space-y-1.5 pt-1">
              <div className="grid grid-cols-2 gap-1.5">
                {ALL_PERMISSIONS.map((perm) => {
                  const checked = newStaffPerms.includes(perm);
                  return (
                    <label key={perm} className="inline-flex items-center gap-1.5 text-[11px] cursor-pointer">
                      <input
                        type="checkbox"
                        checked={checked}
                        onChange={(e) => {
                          if (e.target.checked) setNewStaffPerms([...newStaffPerms, perm]);
                          else setNewStaffPerms(newStaffPerms.filter((p) => p !== perm));
                        }}
                      />
                      <span>{t.admin.permissionLabels[perm]}</span>
                    </label>
                  );
                })}
              </div>
            </div>

            <button
              type="submit"
              className="w-full py-2.5 bg-[#111111] text-white text-xs font-semibold rounded-md cursor-pointer"
            >
              {t.admin.addStaffTitle}
            </button>
          </form>
        </div>
      )}

      {/* TAB: General Settings, Contact Info, Security & Backups */}
      {activeTab === 'settings' && contactDraft && generalDraft && workspace && (
        <div className="space-y-6">
          <div className="bg-white border border-[#EAE2D6] rounded-lg p-5 sm:p-6 space-y-5">
            <h2 className="text-sm font-bold text-[#111111]">{t.admin.contactTitle}</h2>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div>
                <label className="block text-xs font-semibold mb-1">{t.admin.whatsappLabel}</label>
                <input
                  type="text"
                  dir="ltr"
                  value={contactDraft.whatsapp}
                  onChange={(e) => setContactDraft({ ...contactDraft, whatsapp: e.target.value })}
                  className="w-full px-3 py-2 text-sm border border-[#DED4C4] rounded-md font-mono-num"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1">{t.admin.phoneLabel}</label>
                <input
                  type="text"
                  dir="ltr"
                  value={contactDraft.phone}
                  onChange={(e) => setContactDraft({ ...contactDraft, phone: e.target.value })}
                  className="w-full px-3 py-2 text-sm border border-[#DED4C4] rounded-md font-mono-num"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1">{t.admin.emailLabel}</label>
                <input
                  type="email"
                  dir="ltr"
                  value={contactDraft.email}
                  onChange={(e) => setContactDraft({ ...contactDraft, email: e.target.value })}
                  className="w-full px-3 py-2 text-sm border border-[#DED4C4] rounded-md"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold mb-1">{t.admin.instagramLabel}</label>
                <input
                  type="url"
                  dir="ltr"
                  value={contactDraft.instagram}
                  onChange={(e) => setContactDraft({ ...contactDraft, instagram: e.target.value })}
                  className="w-full px-3 py-2 text-xs border border-[#DED4C4] rounded-md font-mono-num"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1">{t.admin.tiktokLabel}</label>
                <input
                  type="url"
                  dir="ltr"
                  value={contactDraft.tiktok}
                  onChange={(e) => setContactDraft({ ...contactDraft, tiktok: e.target.value })}
                  className="w-full px-3 py-2 text-xs border border-[#DED4C4] rounded-md font-mono-num"
                />
              </div>
            </div>

            {/* Announcement Bar Lines */}
            <div className="space-y-2 pt-2 border-t border-[#EAE2D6]">
              <p className="text-xs font-bold text-[#111111]">{t.admin.announcementLabel}</p>
              {contactDraft.announcements.map((ann, aIdx) => (
                <div key={aIdx} className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                  {(['ar', 'fr', 'en'] as const).map((lang) => (
                    <input
                      key={lang}
                      type="text"
                      value={ann[lang]}
                      onChange={(e) => {
                        const next = [...contactDraft.announcements];
                        next[aIdx] = { ...ann, [lang]: e.target.value };
                        setContactDraft({ ...contactDraft, announcements: next });
                      }}
                      className="px-2.5 py-1.5 text-xs border border-[#DED4C4] rounded"
                    />
                  ))}
                </div>
              ))}
            </div>

            <button
              type="button"
              onClick={() => apiCall('/api/admin/contact', 'PUT', contactDraft)}
              className="inline-flex items-center gap-2 px-5 py-2.5 bg-[#111111] text-white text-sm font-semibold rounded-md cursor-pointer"
            >
              <Save className="w-4 h-4" />
              <span>{t.admin.saveChanges}</span>
            </button>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* General Store Settings + Owner Passcode */}
            <div className="space-y-6">
              <div className="bg-white border border-[#EAE2D6] rounded-lg p-5 space-y-4">
                <h3 className="text-sm font-bold text-[#111111]">{t.admin.generalTitle}</h3>
                <div className="space-y-2.5 text-xs font-medium">
                  {(
                    [
                      ['codEnabled', t.admin.codEnabled],
                      ['guestCheckoutEnabled', t.admin.guestCheckout],
                      ['reviewsAutoApprove', t.admin.autoApproveReviews],
                      ['floatingWhatsappEnabled', t.admin.floatingWhatsapp],
                    ] as const
                  ).map(([k, label]) => (
                    <label key={k} className="flex items-center gap-2 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={Boolean(generalDraft[k])}
                        onChange={(e) =>
                          setGeneralDraft({ ...generalDraft, [k]: e.target.checked })
                        }
                      />
                      <span>{label}</span>
                    </label>
                  ))}
                </div>
                <button
                  type="button"
                  onClick={() => apiCall('/api/admin/general', 'PUT', generalDraft)}
                  className="inline-flex items-center gap-2 px-4 py-2 bg-[#111111] text-white text-xs font-semibold rounded-md cursor-pointer"
                >
                  <Check className="w-3.5 h-3.5" />
                  <span>{t.admin.saveChanges}</span>
                </button>
              </div>

              {workspace.actor.role === 'owner' && (
                <form
                  onSubmit={async (e) => {
                    e.preventDefault();
                    const ok = await apiCall('/api/admin/change-passcode', 'POST', {
                      nextPasscode: nextOwnerPasscode,
                    });
                    if (ok) setNextOwnerPasscode('');
                  }}
                  className="bg-white border border-[#EAE2D6] rounded-lg p-5 space-y-3"
                >
                  <div className="flex items-center gap-2 text-sm font-bold text-[#111111]">
                    <KeyRound className="w-4 h-4" />
                    <h3>{t.admin.changePasscodeTitle}</h3>
                  </div>
                  <div className="flex items-center gap-2">
                    <input
                      type="password"
                      required
                      minLength={4}
                      maxLength={64}
                      placeholder={t.admin.newPasscodePlaceholder}
                      value={nextOwnerPasscode}
                      onChange={(e) => setNextOwnerPasscode(e.target.value)}
                      className="flex-1 px-3 py-2 text-xs border border-[#DED4C4] rounded-md"
                    />
                    <button
                      type="submit"
                      className="px-4 py-2 bg-[#111111] text-white text-xs font-semibold rounded-md cursor-pointer shrink-0"
                    >
                      {t.admin.changePasscodeBtn}
                    </button>
                  </div>
                </form>
              )}
            </div>

            {/* Server Backups + One-Click Restore */}
            <div className="bg-white border border-[#EAE2D6] rounded-lg p-5 space-y-4">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2 text-sm font-bold text-[#111111]">
                  <Database className="w-4 h-4" />
                  <span>{t.admin.backupsTitle}</span>
                </div>
                <button
                  type="button"
                  onClick={() =>
                    apiCall('/api/admin/backups', 'POST', undefined, t.admin.backupCreated)
                  }
                  className="px-3 py-1.5 bg-[#111111] text-white text-xs font-semibold rounded-md cursor-pointer"
                >
                  {t.admin.createBackup}
                </button>
              </div>
              {workspace.backups.length === 0 ? (
                <p className="text-xs text-[#6E655A]">{t.admin.noBackups}</p>
              ) : (
                <div className="space-y-1.5 max-h-64 overflow-y-auto">
                  {workspace.backups.map((b) => (
                    <div
                      key={b.filename}
                      className="flex items-center justify-between gap-2 text-xs font-mono-num text-[#5C574F] px-2.5 py-1.5 bg-[#F7F4EF] border border-[#EAE2D6] rounded"
                    >
                      <span dir="ltr" className="truncate">{b.filename}</span>
                      <div className="flex items-center gap-2 shrink-0">
                        <span className="text-[11px]">{Math.round(b.bytes / 1024)} KB</span>
                        <button
                          type="button"
                          onClick={() =>
                            apiCall('/api/admin/backups/restore', 'POST', {
                              filename: b.filename,
                            })
                          }
                          className="inline-flex items-center gap-1 px-2 py-1 text-[11px] font-sans font-semibold bg-white border border-[#DED4C4] hover:border-[#111111] rounded text-[#111111] cursor-pointer"
                        >
                          <RotateCcw className="w-3 h-3" />
                          <span>{t.admin.restoreBackup}</span>
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* TAB: Free Hosting & Cloudflare Custom Domain Guide */}
      {activeTab === 'domain' && (
        <div className="space-y-6">
          <div className="bg-white border border-[#EAE2D6] rounded-lg p-5 sm:p-6 space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-[#EAE2D6]">
              <div className="flex items-center gap-2.5">
                <Globe className="w-5 h-5 text-[#111111]" />
                <div>
                  <h2 className="text-base font-bold text-[#111111]">
                    {locale === 'fr'
                      ? 'Hébergement Gratuit + Domaine Cloudflare'
                      : 'ربط الدومين في Cloudflare وتشغيل المتجر والأدمن بالمجان (0 درهم)'}
                  </h2>
                  <p className="text-xs text-[#5C574F] mt-0.5">
                    Cloudflare Pages (Gratuit illimité) + Firebase Firestore Spark (0 MAD / mois)
                  </p>
                </div>
              </div>

              {firebaseAuth.isAdmin ? (
                <button
                  type="button"
                  onClick={async () => {
                    await syncCurrentDraftsToFirestore();
                    notify(t.admin.savedSuccess);
                  }}
                  className="inline-flex items-center gap-2 px-4 py-2 bg-[#141413] text-white text-xs font-semibold rounded-md cursor-pointer"
                >
                  <Cloud className="w-4 h-4" />
                  <span>{locale === 'fr' ? 'Publier la boutique vers le Cloud' : 'نشر نسخة المتجر للسحابة الآن'}</span>
                </button>
              ) : (
                <button
                  type="button"
                  onClick={handleGoogleAdminSignIn}
                  className="inline-flex items-center gap-2 px-4 py-2 bg-[#141413] text-white text-xs font-semibold rounded-md cursor-pointer"
                >
                  <Cloud className="w-4 h-4" />
                  <span>{locale === 'fr' ? 'Connecter Google Cloud' : 'ربط حساب Google الآن'}</span>
                </button>
              )}
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div className="p-4 bg-[#F7F4EF] border border-[#EAE2D6] rounded-lg space-y-2">
                <p className="text-xs font-bold text-[#111111]">1. {locale === 'fr' ? 'Build Cloudflare Pages' : 'إعدادات النشر المجاني (Cloudflare Pages)'}</p>
                <div className="space-y-1.5 text-xs">
                  <div className="flex items-center justify-between gap-2 bg-white px-2.5 py-1.5 rounded border border-[#DED4C4]">
                    <span dir="ltr" className="font-mono-num">npm run build</span>
                    <button
                      type="button"
                      onClick={() => copyText('build', 'npm run build')}
                      className="text-[#5C574F] hover:text-[#111111] cursor-pointer"
                    >
                      {copiedKey === 'build' ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                    </button>
                  </div>
                  <div className="flex items-center justify-between gap-2 bg-white px-2.5 py-1.5 rounded border border-[#DED4C4]">
                    <span dir="ltr" className="font-mono-num">dist</span>
                    <button
                      type="button"
                      onClick={() => copyText('dist', 'dist')}
                      className="text-[#5C574F] hover:text-[#111111] cursor-pointer"
                    >
                      {copiedKey === 'dist' ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                    </button>
                  </div>
                </div>
              </div>

              <div className="p-4 bg-[#F7F4EF] border border-[#EAE2D6] rounded-lg space-y-2">
                <p className="text-xs font-bold text-[#111111]">2. {locale === 'fr' ? 'Connecter votre domaine' : 'ربط الدومين المشتَرى في Cloudflare'}</p>
                <p className="text-xs text-[#5C574F] leading-relaxed">
                  {locale === 'fr'
                    ? 'Dans Cloudflare Dashboard → Workers & Pages → votre projet Pages → Custom domains → Set up a custom domain, entrez votre domaine. Le DNS et SSL HTTPS sont activés automatiquement.'
                    : 'داخل حسابك في Cloudflare افتح Workers & Pages ← ثم مشروع Pages ← ثم Custom domains ← أضف الدومين الذي اشتريته. سيتم ربط DNS وشهادة الأمان HTTPS تلقائياً وبالمجان.'}
                </p>
              </div>

              <div className="p-4 bg-[#F7F4EF] border border-[#EAE2D6] rounded-lg space-y-2">
                <p className="text-xs font-bold text-[#111111]">3. {locale === 'fr' ? 'Autoriser le domaine dans Firebase' : 'تفعيل الدخول السحابي على الدومين'}</p>
                <p className="text-xs text-[#5C574F] leading-relaxed">
                  {locale === 'fr'
                    ? `Dans Firebase Console (${firebaseConfig.projectId}) → Authentication → Settings → Authorized domains, ajoutez votre domaine personnalisé pour que Google Sign-In fonctionne.`
                    : `داخل لوحة Firebase الخاصة بك (${firebaseConfig.projectId}) انتقل إلى Authentication ← Settings ← Authorized domains وأضف الدومين الخاص بك ليعمل دخول الأدمن بحساب ${BOOTSTRAPPED_ADMIN_EMAIL}.`}
                </p>
                <div className="flex items-center justify-between gap-2 bg-white px-2.5 py-1.5 rounded border border-[#DED4C4] text-xs">
                  <span dir="ltr" className="font-mono-num truncate">{firebaseConfig.projectId}</span>
                  <button
                    type="button"
                    onClick={() => copyText('proj', firebaseConfig.projectId)}
                    className="text-[#5C574F] hover:text-[#111111] cursor-pointer"
                  >
                    {copiedKey === 'proj' ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </section>
  );
};
