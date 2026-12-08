import React, { useEffect, useMemo, useState } from 'react';
import { Heart, LogOut, MapPin, Package, Plus, Trash2, User } from 'lucide-react';
import {
  getColorVariant,
  pickText,
  sortCitiesForLocale,
  type ColorKey,
  type CustomerPublicProfile,
  type DeliverySettings,
  type Locale,
  type OrderRecord,
  type ProductConfig,
} from '../shared/commerce';
import type { Translations } from '../shared/i18n';

interface CustomerAccountViewProps {
  locale: Locale;
  t: Translations;
  product: ProductConfig;
  delivery: DeliverySettings;
  customerToken: string | null;
  customer: CustomerPublicProfile | null;
  wishlist: ColorKey[];
  initialTab?: 'profile' | 'addresses' | 'orders' | 'wishlist';
  onAuthSuccess: (token: string, customer: CustomerPublicProfile) => void;
  onCustomerUpdated: (customer: CustomerPublicProfile) => void;
  onLogout: () => void;
  onToggleWishlist: (colorKey: ColorKey) => void;
  onOpenProduct: (colorKey: ColorKey) => void;
  onTrackOrder: (orderNumber: string, token: string) => void;
}

type AuthMode = 'login' | 'register' | 'recover';
type PortalTab = 'profile' | 'addresses' | 'orders' | 'wishlist';

export const CustomerAccountView: React.FC<CustomerAccountViewProps> = ({
  locale,
  t,
  product,
  delivery,
  customerToken,
  customer,
  wishlist,
  initialTab = 'profile',
  onAuthSuccess,
  onCustomerUpdated,
  onLogout,
  onToggleWishlist,
  onOpenProduct,
  onTrackOrder,
}) => {
  const [authMode, setAuthMode] = useState<AuthMode>('login');
  const [portalTab, setPortalTab] = useState<PortalTab>(initialTab);

  // Auth inputs
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [fullName, setFullName] = useState('');
  const [phone, setPhone] = useState('');
  const [authError, setAuthError] = useState('');
  const [authNotice, setAuthNotice] = useState('');
  const [busy, setBusy] = useState(false);

  // Password recovery state
  const [resetToken, setResetToken] = useState('');
  const [newPassword, setNewPassword] = useState('');

  // Account portal state
  const [orders, setOrders] = useState<OrderRecord[]>([]);
  const [profileName, setProfileName] = useState(customer?.fullName || '');
  const [profilePhone, setProfilePhone] = useState(customer?.phone || '');
  const [profileSaved, setProfileSaved] = useState(false);
  const [portalError, setPortalError] = useState('');

  // Address form
  const [addrLabel, setAddrLabel] = useState('');
  const [addrCityId, setAddrCityId] = useState(
    delivery.cities.some((c) => c.id === 'casablanca')
      ? 'casablanca'
      : delivery.cities[0]?.id || 'casablanca',
  );
  const [addrPhone, setAddrPhone] = useState(customer?.phone || '');
  const [addrStreet, setAddrStreet] = useState('');

  const sortedCities = useMemo(
    () => sortCitiesForLocale(delivery.cities, locale),
    [delivery.cities, locale],
  );

  useEffect(() => {
    setPortalTab(initialTab);
  }, [initialTab]);

  useEffect(() => {
    if (customer) {
      setProfileName(customer.fullName);
      setProfilePhone(customer.phone);
      setAddrPhone((prev) => prev || customer.phone);
    }
  }, [customer]);

  const loadAccountData = async (token: string) => {
    try {
      const res = await fetch('/api/account/me', {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (res.status === 401) {
        onLogout();
        return;
      }
      if (!res.ok) return;
      const data = await res.json();
      if (data?.customer) onCustomerUpdated(data.customer as CustomerPublicProfile);
      if (Array.isArray(data?.orders)) setOrders(data.orders as OrderRecord[]);
    } catch {
      // Ignore transient load error
    }
  };

  useEffect(() => {
    if (customerToken) {
      loadAccountData(customerToken);
    }
  }, [customerToken]);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError('');
    setAuthNotice('');
    setBusy(true);
    try {
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password }),
      });
      const data = await res.json();
      if (!res.ok || !data?.token) {
        setAuthError(t.checkout.errors.generic);
        return;
      }
      setPassword('');
      onAuthSuccess(data.token as string, data.customer as CustomerPublicProfile);
    } catch {
      setAuthError(t.checkout.errors.generic);
    } finally {
      setBusy(false);
    }
  };

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError('');
    setAuthNotice('');
    setBusy(true);
    try {
      const res = await fetch('/api/auth/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ fullName, email, phone, password }),
      });
      const data = await res.json();
      if (!res.ok || !data?.token) {
        setAuthError(data?.error || t.checkout.errors.generic);
        return;
      }
      setPassword('');
      onAuthSuccess(data.token as string, data.customer as CustomerPublicProfile);
    } catch {
      setAuthError(t.checkout.errors.generic);
    } finally {
      setBusy(false);
    }
  };

  const handleRecoverVerify = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError('');
    setAuthNotice('');
    setBusy(true);
    try {
      const res = await fetch('/api/auth/recover-verify', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, phone }),
      });
      const data = await res.json();
      if (!res.ok || !data?.resetToken) {
        setAuthError(t.checkout.errors.generic);
        return;
      }
      setResetToken(data.resetToken as string);
    } catch {
      setAuthError(t.checkout.errors.generic);
    } finally {
      setBusy(false);
    }
  };

  const handleRecoverReset = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError('');
    setBusy(true);
    try {
      const res = await fetch('/api/auth/reset-password', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ resetToken, newPassword }),
      });
      if (!res.ok) {
        setAuthError(t.checkout.errors.generic);
        return;
      }
      setResetToken('');
      setNewPassword('');
      setAuthNotice(t.account.profileSaved);
      setAuthMode('login');
    } catch {
      setAuthError(t.checkout.errors.generic);
    } finally {
      setBusy(false);
    }
  };

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!customerToken) return;
    setPortalError('');
    setProfileSaved(false);
    const res = await fetch('/api/account/profile', {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${customerToken}`,
      },
      body: JSON.stringify({ fullName: profileName, phone: profilePhone }),
    });
    if (!res.ok) {
      setPortalError(t.checkout.errors.generic);
      return;
    }
    const data = await res.json();
    if (data?.customer) {
      onCustomerUpdated(data.customer as CustomerPublicProfile);
      setProfileSaved(true);
      window.setTimeout(() => setProfileSaved(false), 2500);
    }
  };

  const handleAddAddress = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!customerToken) return;
    setPortalError('');
    const res = await fetch('/api/account/addresses', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${customerToken}`,
      },
      body: JSON.stringify({
        label: addrLabel,
        cityId: addrCityId,
        address: addrStreet,
        phone: addrPhone,
      }),
    });
    if (!res.ok) {
      setPortalError(t.checkout.errors.generic);
      return;
    }
    const data = await res.json();
    if (data?.customer) {
      onCustomerUpdated(data.customer as CustomerPublicProfile);
      setAddrLabel('');
      setAddrStreet('');
    }
  };

  const handleDeleteAddress = async (id: string) => {
    if (!customerToken) return;
    const res = await fetch(`/api/account/addresses/${encodeURIComponent(id)}`, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${customerToken}` },
    });
    if (res.ok) {
      const data = await res.json();
      if (data?.customer) onCustomerUpdated(data.customer as CustomerPublicProfile);
    }
  };

  const handleCancelPendingOrder = async (orderNumber: string) => {
    if (!customerToken) return;
    const res = await fetch(`/api/orders/${encodeURIComponent(orderNumber)}/cancel`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${customerToken}`,
      },
      body: JSON.stringify({}),
    });
    if (res.ok) {
      await loadAccountData(customerToken);
    }
  };

  // Signed-out Auth Screen
  if (!customerToken || !customer) {
    return (
      <section className="py-10 sm:py-16 px-4 max-w-md mx-auto space-y-6">
        <div className="text-center space-y-1.5">
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#111111]">
            {t.account.title}
          </h1>
          <p className="text-sm text-[#5C574F]">{t.account.subtitle}</p>
        </div>

        <div className="bg-white border border-[#EAE2D6] rounded-lg p-5 sm:p-7 space-y-5">
          <div className="grid grid-cols-3 gap-1 p-1 bg-[#F7F4EF] border border-[#EAE2D6] rounded-md">
            {(['login', 'register', 'recover'] as AuthMode[]).map((mode) => (
              <button
                key={mode}
                type="button"
                onClick={() => {
                  setAuthMode(mode);
                  setAuthError('');
                }}
                className={`py-2 px-2 text-xs font-semibold rounded transition-colors cursor-pointer ${
                  authMode === mode
                    ? 'bg-white text-[#111111] shadow-xs'
                    : 'text-[#5C574F] hover:text-[#111111]'
                }`}
              >
                {mode === 'login'
                  ? t.account.loginTab
                  : mode === 'register'
                    ? t.account.registerTab
                    : t.account.recoverTab}
              </button>
            ))}
          </div>

          {authNotice && (
            <div role="status" className="p-3 bg-[#F7F4EF] border border-[#111111] text-xs font-semibold rounded-md">
              {authNotice}
            </div>
          )}

          {authError && (
            <div role="alert" className="p-3 bg-red-50 border border-red-200 text-xs font-medium text-red-800 rounded-md">
              {authError}
            </div>
          )}

          {authMode === 'login' && (
            <form onSubmit={handleLogin} className="space-y-4">
              <div>
                <label htmlFor="acc-login-email" className="block text-xs font-semibold mb-1">
                  {t.account.email}
                </label>
                <input
                  id="acc-login-email"
                  type="email"
                  dir="ltr"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full px-3.5 py-2.5 text-sm border border-[#DED4C4] rounded-md"
                />
              </div>
              <div>
                <label htmlFor="acc-login-password" className="block text-xs font-semibold mb-1">
                  {t.account.password}
                </label>
                <input
                  id="acc-login-password"
                  type="password"
                  required
                  minLength={6}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full px-3.5 py-2.5 text-sm border border-[#DED4C4] rounded-md"
                />
              </div>
              <button
                type="submit"
                disabled={busy}
                className="w-full py-3 bg-[#111111] text-white text-sm font-semibold rounded-md hover:bg-[#2A2825] cursor-pointer"
              >
                {t.account.loginButton}
              </button>
            </form>
          )}

          {authMode === 'register' && (
            <form onSubmit={handleRegister} className="space-y-4">
              <div>
                <label htmlFor="acc-reg-name" className="block text-xs font-semibold mb-1">
                  {t.account.fullName}
                </label>
                <input
                  id="acc-reg-name"
                  type="text"
                  required
                  minLength={2}
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  className="w-full px-3.5 py-2.5 text-sm border border-[#DED4C4] rounded-md"
                />
              </div>
              <div>
                <label htmlFor="acc-reg-email" className="block text-xs font-semibold mb-1">
                  {t.account.email}
                </label>
                <input
                  id="acc-reg-email"
                  type="email"
                  dir="ltr"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full px-3.5 py-2.5 text-sm border border-[#DED4C4] rounded-md"
                />
              </div>
              <div>
                <label htmlFor="acc-reg-phone" className="block text-xs font-semibold mb-1">
                  {t.account.phone}
                </label>
                <input
                  id="acc-reg-phone"
                  type="tel"
                  dir="ltr"
                  required
                  placeholder="06XXXXXXXX"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  className="w-full px-3.5 py-2.5 text-sm border border-[#DED4C4] rounded-md font-mono-num"
                />
              </div>
              <div>
                <label htmlFor="acc-reg-password" className="block text-xs font-semibold mb-1">
                  {t.account.password}
                </label>
                <input
                  id="acc-reg-password"
                  type="password"
                  required
                  minLength={6}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full px-3.5 py-2.5 text-sm border border-[#DED4C4] rounded-md"
                />
              </div>
              <button
                type="submit"
                disabled={busy}
                className="w-full py-3 bg-[#111111] text-white text-sm font-semibold rounded-md hover:bg-[#2A2825] cursor-pointer"
              >
                {t.account.registerButton}
              </button>
            </form>
          )}

          {authMode === 'recover' && (
            <div className="space-y-4">
              <p className="text-xs text-[#5C574F]">{t.account.recoverHint}</p>
              {!resetToken ? (
                <form onSubmit={handleRecoverVerify} className="space-y-4">
                  <div>
                    <label htmlFor="acc-rec-email" className="block text-xs font-semibold mb-1">
                      {t.account.email}
                    </label>
                    <input
                      id="acc-rec-email"
                      type="email"
                      dir="ltr"
                      required
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      className="w-full px-3.5 py-2.5 text-sm border border-[#DED4C4] rounded-md"
                    />
                  </div>
                  <div>
                    <label htmlFor="acc-rec-phone" className="block text-xs font-semibold mb-1">
                      {t.account.phone}
                    </label>
                    <input
                      id="acc-rec-phone"
                      type="tel"
                      dir="ltr"
                      required
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      className="w-full px-3.5 py-2.5 text-sm border border-[#DED4C4] rounded-md font-mono-num"
                    />
                  </div>
                  <button
                    type="submit"
                    disabled={busy}
                    className="w-full py-3 bg-[#111111] text-white text-sm font-semibold rounded-md cursor-pointer"
                  >
                    {t.account.recoverVerifyButton}
                  </button>
                </form>
              ) : (
                <form onSubmit={handleRecoverReset} className="space-y-4">
                  <div>
                    <label htmlFor="acc-rec-newpw" className="block text-xs font-semibold mb-1">
                      {t.account.newPassword}
                    </label>
                    <input
                      id="acc-rec-newpw"
                      type="password"
                      required
                      minLength={6}
                      value={newPassword}
                      onChange={(e) => setNewPassword(e.target.value)}
                      className="w-full px-3.5 py-2.5 text-sm border border-[#DED4C4] rounded-md"
                    />
                  </div>
                  <button
                    type="submit"
                    disabled={busy}
                    className="w-full py-3 bg-[#111111] text-white text-sm font-semibold rounded-md cursor-pointer"
                  >
                    {t.account.recoverResetButton}
                  </button>
                </form>
              )}
            </div>
          )}
        </div>
      </section>
    );
  }

  return (
    <section className="py-8 sm:py-12 px-4 sm:px-6 max-w-6xl mx-auto space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-5 border-b border-[#EAE2D6]">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#111111]">
            {customer.fullName}
          </h1>
          <p className="text-sm text-[#5C574F] mt-0.5">
            <span dir="ltr" className="inline-block">{customer.email}</span>
          </p>
        </div>

        <button
          type="button"
          onClick={onLogout}
          className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold border border-[#DED4C4] rounded-md hover:border-[#111111] self-start cursor-pointer"
        >
          <LogOut className="w-4 h-4" />
          <span>{t.account.logout}</span>
        </button>
      </div>

      {/* Portal Navigation Tabs */}
      <div className="flex flex-wrap gap-1.5 p-1 bg-[#F7F4EF] border border-[#EAE2D6] rounded-lg">
        {(
          [
            { key: 'profile', icon: User, label: t.account.tabs.profile },
            { key: 'addresses', icon: MapPin, label: `${t.account.tabs.addresses} (${customer.addresses.length})` },
            { key: 'orders', icon: Package, label: `${t.account.tabs.orders} (${orders.length})` },
            { key: 'wishlist', icon: Heart, label: `${t.account.tabs.wishlist} (${wishlist.length})` },
          ] as Array<{ key: PortalTab; icon: typeof User; label: string }>
        ).map((tab) => {
          const Icon = tab.icon;
          return (
            <button
              key={tab.key}
              type="button"
              onClick={() => setPortalTab(tab.key)}
              className={`inline-flex items-center gap-2 px-3.5 py-2 text-xs font-semibold rounded-md transition-colors cursor-pointer ${
                portalTab === tab.key
                  ? 'bg-white text-[#111111] shadow-xs'
                  : 'text-[#5C574F] hover:text-[#111111]'
              }`}
            >
              <Icon className="w-3.5 h-3.5" />
              <span>{tab.label}</span>
            </button>
          );
        })}
      </div>

      {portalError && (
        <div role="alert" className="p-3 bg-red-50 border border-red-200 text-xs font-medium text-red-800 rounded-md">
          {portalError}
        </div>
      )}

      {/* TAB: Profile */}
      {portalTab === 'profile' && (
        <form
          onSubmit={handleSaveProfile}
          className="max-w-lg bg-white border border-[#EAE2D6] rounded-lg p-5 sm:p-6 space-y-4"
        >
          <div>
            <label className="block text-xs font-semibold mb-1">{t.account.fullName}</label>
            <input
              type="text"
              required
              minLength={2}
              value={profileName}
              onChange={(e) => setProfileName(e.target.value)}
              className="w-full px-3.5 py-2.5 text-sm border border-[#DED4C4] rounded-md"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold mb-1">{t.account.phone}</label>
            <input
              type="tel"
              dir="ltr"
              required
              value={profilePhone}
              onChange={(e) => setProfilePhone(e.target.value)}
              className="w-full px-3.5 py-2.5 text-sm border border-[#DED4C4] rounded-md font-mono-num"
            />
          </div>
          {profileSaved && (
            <p role="status" className="text-xs font-semibold text-[#111111]">
              {t.account.profileSaved}
            </p>
          )}
          <button
            type="submit"
            className="px-5 py-2.5 bg-[#111111] text-white text-xs font-semibold rounded-md cursor-pointer"
          >
            {t.account.saveProfile}
          </button>
        </form>
      )}

      {/* TAB: Addresses */}
      {portalTab === 'addresses' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <div className="lg:col-span-7 space-y-3">
            {customer.addresses.length === 0 ? (
              <div className="p-8 bg-[#F7F4EF] border border-[#EAE2D6] rounded-lg text-sm text-[#5C574F] text-center">
                {t.account.noAddresses}
              </div>
            ) : (
              customer.addresses.map((addr) => {
                const cityObj = delivery.cities.find((c) => c.id === addr.cityId);
                return (
                  <div
                    key={addr.id}
                    className="p-4 bg-white border border-[#EAE2D6] rounded-lg flex items-start justify-between gap-4"
                  >
                    <div className="space-y-1 text-sm">
                      <p className="font-bold text-[#111111]">{addr.label}</p>
                      <p className="text-[#5C574F]">
                        {cityObj ? pickText(cityObj.city, locale) : addr.cityId} — {addr.address}
                      </p>
                      <p className="text-xs font-mono-num text-[#6E655A]">
                        <span dir="ltr" className="inline-block">{addr.phone}</span>
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleDeleteAddress(addr.id)}
                      aria-label={t.account.deleteAddress}
                      className="p-2 text-[#8A8277] hover:text-red-700 cursor-pointer"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                );
              })
            )}
          </div>

          <form
            onSubmit={handleAddAddress}
            className="lg:col-span-5 bg-[#F7F4EF] border border-[#EAE2D6] rounded-lg p-5 space-y-3"
          >
            <h2 className="text-sm font-bold text-[#111111]">{t.account.addAddress}</h2>
            <div>
              <label className="block text-xs font-semibold mb-1">{t.account.addressLabel}</label>
              <input
                type="text"
                required
                value={addrLabel}
                onChange={(e) => setAddrLabel(e.target.value)}
                className="w-full px-3 py-2 text-sm bg-white border border-[#DED4C4] rounded-md"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">{t.checkout.city}</label>
              <select
                value={addrCityId}
                onChange={(e) => setAddrCityId(e.target.value)}
                className="w-full px-3 py-2 text-sm bg-white border border-[#DED4C4] rounded-md"
              >
                {sortedCities.map((c) => (
                  <option key={c.id} value={c.id}>
                    {pickText(c.city, locale)}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">{t.account.phone}</label>
              <input
                type="tel"
                dir="ltr"
                required
                value={addrPhone}
                onChange={(e) => setAddrPhone(e.target.value)}
                className="w-full px-3 py-2 text-sm bg-white border border-[#DED4C4] rounded-md font-mono-num"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">{t.account.addressStreet}</label>
              <textarea
                required
                rows={2}
                value={addrStreet}
                onChange={(e) => setAddrStreet(e.target.value)}
                className="w-full px-3 py-2 text-sm bg-white border border-[#DED4C4] rounded-md"
              />
            </div>
            <button
              type="submit"
              className="w-full inline-flex items-center justify-center gap-1.5 py-2.5 bg-[#111111] text-white text-xs font-semibold rounded-md cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>{t.account.addAddress}</span>
            </button>
          </form>
        </div>
      )}

      {/* TAB: Order History */}
      {portalTab === 'orders' && (
        <div className="space-y-4">
          {orders.length === 0 ? (
            <div className="p-10 bg-[#F7F4EF] border border-[#EAE2D6] rounded-lg text-center text-sm text-[#5C574F]">
              {t.account.noOrders}
            </div>
          ) : (
            orders.map((order) => (
              <div
                key={order.orderNumber}
                className="bg-white border border-[#EAE2D6] rounded-lg p-4 sm:p-5 space-y-3"
              >
                <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-[#F0EAE0]">
                  <div className="flex items-center gap-3">
                    <span className="font-mono-num text-sm font-bold text-[#111111]">
                      <span dir="ltr" className="inline-block">{order.orderNumber}</span>
                    </span>
                    <span className="text-xs font-semibold px-2.5 py-1 bg-[#F7F4EF] border border-[#EAE2D6] rounded">
                      {t.track.statusNames[order.status]}
                    </span>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => onTrackOrder(order.orderNumber, order.trackingToken)}
                      className="px-3 py-1.5 text-xs font-semibold bg-[#111111] text-white rounded-md cursor-pointer"
                    >
                      {t.nav.track}
                    </button>
                    {order.status === 'pending' && (
                      <button
                        type="button"
                        onClick={() => handleCancelPendingOrder(order.orderNumber)}
                        className="px-3 py-1.5 text-xs font-semibold border border-red-300 text-red-700 rounded-md hover:bg-red-50 cursor-pointer"
                      >
                        {t.thankYou.cancelOrder}
                      </button>
                    )}
                  </div>
                </div>
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs sm:text-sm text-[#5C574F]">
                  <span>
                    {order.items
                      .map((it) => `${pickText(it.colorName, locale)} (${it.size}) × ${it.quantity}`)
                      .join(', ')}
                  </span>
                  <span className="font-bold text-[#111111] tabular-nums">
                    {order.totalMad} {t.catalog.mad}
                  </span>
                </div>
              </div>
            ))
          )}
        </div>
      )}

      {/* TAB: Wishlist */}
      {portalTab === 'wishlist' && (
        <div>
          {wishlist.length === 0 ? (
            <div className="p-10 bg-[#F7F4EF] border border-[#EAE2D6] rounded-lg text-center text-sm text-[#5C574F]">
              {t.account.noWishlist}
            </div>
          ) : (
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              {wishlist.map((key) => {
                const color = getColorVariant(product, key);
                if (!color) return null;
                return (
                  <div
                    key={key}
                    className="bg-white border border-[#EAE2D6] rounded-lg overflow-hidden flex flex-col"
                  >
                    <button
                      type="button"
                      onClick={() => onOpenProduct(color.key)}
                      className="aspect-[4/3] bg-[#F7F4EF] overflow-hidden cursor-pointer"
                    >
                      <img
                        src={color.images[0]?.url}
                        alt={pickText(color.name, locale)}
                        referrerPolicy="no-referrer"
                        className="w-full h-full object-cover"
                      />
                    </button>
                    <div className="p-3.5 space-y-2">
                      <p className="text-sm font-semibold text-[#111111]">
                        {pickText(color.name, locale)}
                      </p>
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-bold tabular-nums">
                          {product.priceMad} {t.catalog.mad}
                        </span>
                        <button
                          type="button"
                          onClick={() => onToggleWishlist(color.key)}
                          className="text-xs text-[#6E655A] hover:text-red-700 cursor-pointer"
                        >
                          {t.cart.remove}
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}
    </section>
  );
};
