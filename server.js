// server.ts
import "dotenv/config";
import crypto from "node:crypto";
import fs2 from "node:fs";
import path2 from "node:path";
import express from "express";
import { createServer as createViteServer } from "vite";

// src/shared/commerce.ts
var ALL_HOME_SECTION_IDS = [
  "hero",
  "trustStrip",
  "quickConfigure",
  "midBanner",
  "detailsSplit",
  "anglesGallery",
  "catalog",
  "video",
  "stepsGuide",
  "faq",
  "reviews"
];
function getColorVariant(product, colorKey) {
  return product.colors.find((c) => c.key === colorKey);
}
function getVariantStock(product, colorKey, size) {
  const variant = getColorVariant(product, colorKey);
  if (!variant || !variant.enabled) return 0;
  const raw = variant.stockBySize[size];
  return typeof raw === "number" && Number.isFinite(raw) ? Math.max(0, Math.floor(raw)) : 0;
}
function getColorTotalStock(variant) {
  if (!variant.enabled) return 0;
  return Object.values(variant.stockBySize).reduce((sum, count) => {
    return sum + (typeof count === "number" && count > 0 ? Math.floor(count) : 0);
  }, 0);
}
function applyCouponDiscount(subtotalMad, rawCode, coupons, nowIso) {
  const code = (rawCode || "").trim().toUpperCase();
  if (!code) return { valid: false, discountMad: 0, reason: "EMPTY" };
  const coupon = coupons.find((c) => c.code.trim().toUpperCase() === code);
  if (!coupon) return { valid: false, discountMad: 0, reason: "NOT_FOUND" };
  if (!coupon.active) return { valid: false, discountMad: 0, reason: "INACTIVE" };
  if (coupon.expiresAt) {
    const now = nowIso ? new Date(nowIso).getTime() : Date.now();
    const exp = new Date(coupon.expiresAt).getTime();
    if (Number.isFinite(exp) && exp < now) {
      return { valid: false, discountMad: 0, reason: "EXPIRED" };
    }
  }
  const cleanSubtotal = Math.max(0, subtotalMad);
  if (cleanSubtotal < Math.max(0, coupon.minOrderMad)) {
    return { valid: false, discountMad: 0, reason: "MIN_ORDER" };
  }
  let discount = 0;
  if (coupon.type === "percent") {
    const pct = Math.min(90, Math.max(0, coupon.value));
    discount = Math.round(cleanSubtotal * pct / 100);
  } else {
    discount = Math.min(cleanSubtotal, Math.max(0, Math.round(coupon.value)));
  }
  return {
    valid: true,
    discountMad: Math.max(0, Math.min(cleanSubtotal, discount)),
    appliedCode: coupon.code.trim().toUpperCase()
  };
}
function computeDeliveryFee(subtotalAfterDiscountMad, cityId, settings) {
  const cleanSubtotal = Math.max(0, subtotalAfterDiscountMad);
  const cityRule = settings.cities.find((c) => c.id === cityId);
  if (cityRule && cityRule.freeDelivery) {
    return { feeMad: 0, isFree: true, reason: "city" };
  }
  if (settings.freeThresholdMad > 0 && cleanSubtotal >= settings.freeThresholdMad) {
    return { feeMad: 0, isFree: true, reason: "threshold" };
  }
  const fee = cityRule ? Math.max(0, cityRule.feeMad) : Math.max(0, settings.defaultFeeMad);
  return {
    feeMad: fee,
    isFree: fee === 0,
    reason: fee === 0 ? "city" : "standard"
  };
}
function computeOrderTotals(items, product, cityId, settings, couponCode, coupons = []) {
  const unitPrice = Math.max(1, Math.round(product.priceMad));
  const totalQty = items.reduce((sum, item) => sum + Math.max(0, Math.floor(item.quantity)), 0);
  const subtotalMad = totalQty * unitPrice;
  const couponRes = applyCouponDiscount(subtotalMad, couponCode, coupons);
  const discountedSubtotal = Math.max(0, subtotalMad - couponRes.discountMad);
  const shipping = computeDeliveryFee(discountedSubtotal, cityId, settings);
  return {
    subtotalMad,
    discountMad: couponRes.discountMad,
    appliedCoupon: couponRes.appliedCode,
    shippingFeeMad: shipping.feeMad,
    isFreeShipping: shipping.isFree,
    shippingReason: shipping.reason,
    totalMad: discountedSubtotal + shipping.feeMad,
    totalQty
  };
}
function normalizeMoroccanPhone(raw) {
  return raw.replace(/[\s\-().]/g, "");
}
function validateMoroccanPhone(raw) {
  const normalized = normalizeMoroccanPhone(raw);
  return /^(?:\+212|00212|0)[5-7]\d{8}$/.test(normalized);
}
function validateEmail(raw) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(raw.trim());
}
function applyStockDecrement(product, items) {
  if (!items.length) {
    return { ok: false, errorCode: "EMPTY_ITEMS" };
  }
  const requestedTotals = /* @__PURE__ */ new Map();
  let grandTotalQty = 0;
  for (const item of items) {
    if (!Number.isInteger(item.quantity) || item.quantity < 1) {
      return { ok: false, errorCode: "INVALID_VARIANT", colorKey: item.colorKey, size: item.size };
    }
    const variant = getColorVariant(product, item.colorKey);
    if (!variant || !variant.enabled || !product.sizes.includes(item.size)) {
      return { ok: false, errorCode: "INVALID_VARIANT", colorKey: item.colorKey, size: item.size };
    }
    const key = `${item.colorKey}::${item.size}`;
    const prev = requestedTotals.get(key);
    requestedTotals.set(key, {
      colorKey: item.colorKey,
      size: item.size,
      quantity: (prev?.quantity || 0) + item.quantity
    });
    grandTotalQty += item.quantity;
  }
  const maxOrderQty = Math.max(1, Math.floor(product.maxOrderQty));
  for (const entry of requestedTotals.values()) {
    if (entry.quantity > maxOrderQty) {
      return {
        ok: false,
        errorCode: "EXCEEDS_MAX_QTY",
        colorKey: entry.colorKey,
        size: entry.size,
        maxAllowed: maxOrderQty
      };
    }
    const available = getVariantStock(product, entry.colorKey, entry.size);
    if (entry.quantity > available) {
      return {
        ok: false,
        errorCode: "OUT_OF_STOCK",
        colorKey: entry.colorKey,
        size: entry.size,
        available
      };
    }
  }
  if (grandTotalQty <= 0) {
    return { ok: false, errorCode: "EMPTY_ITEMS" };
  }
  const nextColors = product.colors.map((color) => {
    const nextStock = { ...color.stockBySize };
    for (const entry of requestedTotals.values()) {
      if (entry.colorKey === color.key) {
        nextStock[entry.size] = Math.max(0, (nextStock[entry.size] || 0) - entry.quantity);
      }
    }
    return {
      ...color,
      stockBySize: nextStock
    };
  });
  return {
    ok: true,
    nextProduct: {
      ...product,
      colors: nextColors
    }
  };
}
function computeAnalyticsSummary(orders, product) {
  let pendingOrders = 0;
  let confirmedOrders = 0;
  let shippedOrders = 0;
  let deliveredOrders = 0;
  let cancelledOrders = 0;
  let grossRevenueMad = 0;
  let unitsSold = 0;
  const colorMap = /* @__PURE__ */ new Map();
  for (const order of orders) {
    if (order.status === "pending") pendingOrders += 1;
    else if (order.status === "confirmed") confirmedOrders += 1;
    else if (order.status === "shipped") shippedOrders += 1;
    else if (order.status === "delivered") deliveredOrders += 1;
    else if (order.status === "cancelled") cancelledOrders += 1;
    if (order.status !== "cancelled") {
      grossRevenueMad += order.totalMad;
      for (const item of order.items) {
        unitsSold += item.quantity;
        const prev = colorMap.get(item.colorKey) || { units: 0, revenueMad: 0 };
        colorMap.set(item.colorKey, {
          units: prev.units + item.quantity,
          revenueMad: prev.revenueMad + item.lineTotalMad
        });
      }
    }
  }
  const activeOrders = orders.length - cancelledOrders;
  const averageOrderValueMad = activeOrders > 0 ? Math.round(grossRevenueMad / activeOrders) : 0;
  const topColors = Array.from(colorMap.entries()).map(([colorKey, stats]) => ({ colorKey, ...stats })).sort((a, b) => b.units - a.units);
  const totalStockUnits = product.colors.reduce((sum, c) => sum + getColorTotalStock(c), 0);
  return {
    totalOrders: orders.length,
    activeOrders,
    pendingOrders,
    confirmedOrders,
    shippedOrders,
    deliveredOrders,
    cancelledOrders,
    grossRevenueMad,
    averageOrderValueMad,
    unitsSold,
    topColors,
    totalStockUnits
  };
}
function normalizeHexColor(raw, fallback) {
  if (typeof raw !== "string") return fallback;
  const trimmed = raw.trim();
  if (/^#[0-9A-Fa-f]{6}$/.test(trimmed)) return trimmed.toUpperCase();
  if (/^#[0-9A-Fa-f]{3}$/.test(trimmed)) {
    const [, r, g, b] = trimmed.split("");
    return `#${r}${r}${g}${g}${b}${b}`.toUpperCase();
  }
  return fallback;
}
function normalizeHomeSections(incoming) {
  const seen = /* @__PURE__ */ new Set();
  const result = [];
  if (Array.isArray(incoming)) {
    for (const item of incoming) {
      if (item && ALL_HOME_SECTION_IDS.includes(item.id) && !seen.has(item.id)) {
        seen.add(item.id);
        result.push({ id: item.id, enabled: Boolean(item.enabled) });
      }
    }
  }
  for (const id of ALL_HOME_SECTION_IDS) {
    if (!seen.has(id)) {
      seen.add(id);
      result.push({ id, enabled: true });
    }
  }
  return result;
}
var MOROCCO_CITIES = [
  // Casablanca-Settat
  { id: "casablanca", city: { ar: "\u0627\u0644\u062F\u0627\u0631 \u0627\u0644\u0628\u064A\u0636\u0627\u0621", fr: "Casablanca", en: "Casablanca" } },
  { id: "mohammedia", city: { ar: "\u0627\u0644\u0645\u062D\u0645\u062F\u064A\u0629", fr: "Mohamm\xE9dia", en: "Mohammedia" } },
  { id: "el-jadida", city: { ar: "\u0627\u0644\u062C\u062F\u064A\u062F\u0629", fr: "El Jadida", en: "El Jadida" } },
  { id: "settat", city: { ar: "\u0633\u0637\u0627\u062A", fr: "Settat", en: "Settat" } },
  { id: "berrechid", city: { ar: "\u0628\u0631\u0634\u064A\u062F", fr: "Berrechid", en: "Berrechid" } },
  { id: "benslimane", city: { ar: "\u0628\u0646\u0633\u0644\u064A\u0645\u0627\u0646", fr: "Benslimane", en: "Benslimane" } },
  { id: "bouznika", city: { ar: "\u0628\u0648\u0632\u0646\u064A\u0642\u0629", fr: "Bouznika", en: "Bouznika" } },
  { id: "azemmour", city: { ar: "\u0623\u0632\u0645\u0648\u0631", fr: "Azemmour", en: "Azemmour" } },
  { id: "sidi-bennour", city: { ar: "\u0633\u064A\u062F\u064A \u0628\u0646\u0648\u0631", fr: "Sidi Bennour", en: "Sidi Bennour" } },
  { id: "bouskoura", city: { ar: "\u0628\u0648\u0633\u0643\u0648\u0631\u0629", fr: "Bouskoura", en: "Bouskoura" } },
  { id: "dar-bouazza", city: { ar: "\u062F\u0627\u0631 \u0628\u0648\u0639\u0632\u0629", fr: "Dar Bouazza", en: "Dar Bouazza" } },
  { id: "had-soualem", city: { ar: "\u062D\u062F \u0627\u0644\u0633\u0648\u0627\u0644\u0645", fr: "Had Soualem", en: "Had Soualem" } },
  { id: "zemamra", city: { ar: "\u0627\u0644\u0632\u0645\u0627\u0645\u0631\u0629", fr: "Zemamra", en: "Zemamra" } },
  { id: "ben-ahmed", city: { ar: "\u0628\u0646 \u0623\u062D\u0645\u062F", fr: "Ben Ahmed", en: "Ben Ahmed" } },
  // Rabat-Salé-Kénitra
  { id: "rabat", city: { ar: "\u0627\u0644\u0631\u0628\u0627\u0637", fr: "Rabat", en: "Rabat" } },
  { id: "sale", city: { ar: "\u0633\u0644\u0627", fr: "Sal\xE9", en: "Sale" } },
  { id: "temara", city: { ar: "\u062A\u0645\u0627\u0631\u0629", fr: "T\xE9mara", en: "Temara" } },
  { id: "skhirat", city: { ar: "\u0627\u0644\u0635\u062E\u064A\u0631\u0627\u062A", fr: "Skhirat", en: "Skhirat" } },
  { id: "kenitra", city: { ar: "\u0627\u0644\u0642\u0646\u064A\u0637\u0631\u0629", fr: "K\xE9nitra", en: "Kenitra" } },
  { id: "khemisset", city: { ar: "\u0627\u0644\u062E\u0645\u064A\u0633\u0627\u062A", fr: "Kh\xE9misset", en: "Khemisset" } },
  { id: "tiflet", city: { ar: "\u062A\u064A\u0641\u0644\u062A", fr: "Tiflet", en: "Tiflet" } },
  { id: "sidi-kacem", city: { ar: "\u0633\u064A\u062F\u064A \u0642\u0627\u0633\u0645", fr: "Sidi Kacem", en: "Sidi Kacem" } },
  { id: "sidi-slimane", city: { ar: "\u0633\u064A\u062F\u064A \u0633\u0644\u064A\u0645\u0627\u0646", fr: "Sidi Slimane", en: "Sidi Slimane" } },
  { id: "rommani", city: { ar: "\u0627\u0644\u0631\u0645\u0627\u0646\u064A", fr: "Rommani", en: "Rommani" } },
  { id: "souk-el-arbaa", city: { ar: "\u0633\u0648\u0642 \u0627\u0644\u0623\u0631\u0628\u0639\u0627\u0621 \u0627\u0644\u063A\u0631\u0628", fr: "Souk El Arbaa", en: "Souk El Arbaa" } },
  { id: "mehdia", city: { ar: "\u0627\u0644\u0645\u0647\u062F\u064A\u0629", fr: "Mehdia", en: "Mehdia" } },
  // Tanger-Tétouan-Al Hoceïma
  { id: "tanger", city: { ar: "\u0637\u0646\u062C\u0629", fr: "Tanger", en: "Tangier" } },
  { id: "tetouan", city: { ar: "\u062A\u0637\u0648\u0627\u0646", fr: "T\xE9touan", en: "Tetouan" } },
  { id: "al-hoceima", city: { ar: "\u0627\u0644\u062D\u0633\u064A\u0645\u0629", fr: "Al Hoce\xEFma", en: "Al Hoceima" } },
  { id: "larache", city: { ar: "\u0627\u0644\u0639\u0631\u0627\u0626\u0634", fr: "Larache", en: "Larache" } },
  { id: "ksar-el-kebir", city: { ar: "\u0627\u0644\u0642\u0635\u0631 \u0627\u0644\u0643\u0628\u064A\u0631", fr: "Ksar El K\xE9bir", en: "Ksar El Kebir" } },
  { id: "chefchaouen", city: { ar: "\u0634\u0641\u0634\u0627\u0648\u0646", fr: "Chefchaouen", en: "Chefchaouen" } },
  { id: "asilah", city: { ar: "\u0623\u0635\u064A\u0644\u0629", fr: "Asilah", en: "Asilah" } },
  { id: "martil", city: { ar: "\u0645\u0631\u062A\u064A\u0644", fr: "Martil", en: "Martil" } },
  { id: "mdiq", city: { ar: "\u0627\u0644\u0645\u0636\u064A\u0642", fr: "M'diq", en: "M'diq" } },
  { id: "fnideq", city: { ar: "\u0627\u0644\u0641\u0646\u064A\u062F\u0642", fr: "Fnideq", en: "Fnideq" } },
  { id: "ouazzane", city: { ar: "\u0648\u0632\u0627\u0646", fr: "Ouazzane", en: "Ouazzane" } },
  { id: "imzouren", city: { ar: "\u0625\u0645\u0632\u0648\u0631\u0646", fr: "Imzouren", en: "Imzouren" } },
  { id: "targuist", city: { ar: "\u062A\u0627\u0631\u062C\u064A\u0633\u062A", fr: "Targuist", en: "Targuist" } },
  // Marrakech-Safi
  { id: "marrakech", city: { ar: "\u0645\u0631\u0627\u0643\u0634", fr: "Marrakech", en: "Marrakech" } },
  { id: "safi", city: { ar: "\u0622\u0633\u0641\u064A", fr: "Safi", en: "Safi" } },
  { id: "essaouira", city: { ar: "\u0627\u0644\u0635\u0648\u064A\u0631\u0629", fr: "Essaouira", en: "Essaouira" } },
  {
    id: "el-kelaa-des-sraghna",
    city: { ar: "\u0642\u0644\u0639\u0629 \u0627\u0644\u0633\u0631\u0627\u063A\u0646\u0629", fr: "El Kel\xE2a des Sraghna", en: "El Kelaa des Sraghna" }
  },
  { id: "benguerir", city: { ar: "\u0628\u0646 \u062C\u0631\u064A\u0631", fr: "Bengu\xE9rir", en: "Benguerir" } },
  { id: "youssoufia", city: { ar: "\u0627\u0644\u064A\u0648\u0633\u0641\u064A\u0629", fr: "Youssoufia", en: "Youssoufia" } },
  { id: "chichaoua", city: { ar: "\u0634\u064A\u0634\u0627\u0648\u0629", fr: "Chichaoua", en: "Chichaoua" } },
  { id: "ait-ourir", city: { ar: "\u0623\u064A\u062A \u0623\u0648\u0631\u064A\u0631", fr: "A\xEFt Ourir", en: "Ait Ourir" } },
  { id: "tahannaout", city: { ar: "\u062A\u062D\u0646\u0627\u0648\u062A", fr: "Tahannaout", en: "Tahannaout" } },
  { id: "imintanoute", city: { ar: "\u0625\u0645\u0646\u062A\u0627\u0646\u0648\u062A", fr: "Imintanoute", en: "Imintanoute" } },
  // Fès-Meknès
  { id: "fes", city: { ar: "\u0641\u0627\u0633", fr: "F\xE8s", en: "Fes" } },
  { id: "meknes", city: { ar: "\u0645\u0643\u0646\u0627\u0633", fr: "Mekn\xE8s", en: "Meknes" } },
  { id: "taza", city: { ar: "\u062A\u0627\u0632\u0629", fr: "Taza", en: "Taza" } },
  { id: "sefrou", city: { ar: "\u0635\u0641\u0631\u0648", fr: "Sefrou", en: "Sefrou" } },
  { id: "ifrane", city: { ar: "\u0625\u0641\u0631\u0627\u0646", fr: "Ifrane", en: "Ifrane" } },
  { id: "azrou", city: { ar: "\u0623\u0632\u0631\u0648", fr: "Azrou", en: "Azrou" } },
  { id: "el-hajeb", city: { ar: "\u0627\u0644\u062D\u0627\u062C\u0628", fr: "El Hajeb", en: "El Hajeb" } },
  { id: "taounate", city: { ar: "\u062A\u0627\u0648\u0646\u0627\u062A", fr: "Taounate", en: "Taounate" } },
  { id: "boulemane", city: { ar: "\u0628\u0648\u0644\u0645\u0627\u0646", fr: "Boulemane", en: "Boulemane" } },
  { id: "missour", city: { ar: "\u0645\u064A\u0633\u0648\u0631", fr: "Missour", en: "Missour" } },
  { id: "moulay-yacoub", city: { ar: "\u0645\u0648\u0644\u0627\u064A \u064A\u0639\u0642\u0648\u0628", fr: "Moulay Yacoub", en: "Moulay Yacoub" } },
  {
    id: "imouzzer-kandar",
    city: { ar: "\u0625\u064A\u0645\u0648\u0632\u0627\u0631 \u0643\u0646\u062F\u0631", fr: "Imouzzer Kandar", en: "Imouzzer Kandar" }
  },
  // Souss-Massa
  { id: "agadir", city: { ar: "\u0623\u0643\u0627\u062F\u064A\u0631", fr: "Agadir", en: "Agadir" } },
  { id: "inezgane", city: { ar: "\u0625\u0646\u0632\u0643\u0627\u0646", fr: "Inezgane", en: "Inezgane" } },
  { id: "ait-melloul", city: { ar: "\u0623\u064A\u062A \u0645\u0644\u0648\u0644", fr: "A\xEFt Melloul", en: "Ait Melloul" } },
  {
    id: "dcheira-el-jihadia",
    city: { ar: "\u0627\u0644\u062F\u0634\u064A\u0631\u0629 \u0627\u0644\u062C\u0647\u0627\u062F\u064A\u0629", fr: "Dcheira El Jihadia", en: "Dcheira El Jihadia" }
  },
  { id: "taroudant", city: { ar: "\u062A\u0627\u0631\u0648\u062F\u0627\u0646\u062A", fr: "Taroudant", en: "Taroudant" } },
  { id: "tiznit", city: { ar: "\u062A\u0632\u0646\u064A\u062A", fr: "Tiznit", en: "Tiznit" } },
  { id: "oulad-teima", city: { ar: "\u0623\u0648\u0644\u0627\u062F \u062A\u0627\u064A\u0645\u0629", fr: "Oulad Te\xEFma", en: "Oulad Teima" } },
  { id: "biougra", city: { ar: "\u0628\u064A\u0648\u0643\u0631\u0649", fr: "Biougra", en: "Biougra" } },
  { id: "tata", city: { ar: "\u0637\u0627\u0637\u0627", fr: "Tata", en: "Tata" } },
  { id: "tafraout", city: { ar: "\u062A\u0627\u0641\u0631\u0627\u0648\u062A", fr: "Tafraout", en: "Tafraout" } },
  // Oriental
  { id: "oujda", city: { ar: "\u0648\u062C\u062F\u0629", fr: "Oujda", en: "Oujda" } },
  { id: "nador", city: { ar: "\u0627\u0644\u0646\u0627\u0638\u0648\u0631", fr: "Nador", en: "Nador" } },
  { id: "berkane", city: { ar: "\u0628\u0631\u0643\u0627\u0646", fr: "Berkane", en: "Berkane" } },
  { id: "taourirt", city: { ar: "\u062A\u0627\u0648\u0631\u064A\u0631\u062A", fr: "Taourirt", en: "Taourirt" } },
  { id: "guercif", city: { ar: "\u062C\u0631\u0633\u064A\u0641", fr: "Guercif", en: "Guercif" } },
  { id: "jerada", city: { ar: "\u062C\u0631\u0627\u062F\u0629", fr: "Jerada", en: "Jerada" } },
  { id: "driouch", city: { ar: "\u0627\u0644\u062F\u0631\u064A\u0648\u0634", fr: "Driouch", en: "Driouch" } },
  { id: "figuig", city: { ar: "\u0641\u062C\u064A\u062C", fr: "Figuig", en: "Figuig" } },
  { id: "bouarfa", city: { ar: "\u0628\u0648\u0639\u0631\u0641\u0629", fr: "Bouarfa", en: "Bouarfa" } },
  { id: "zaio", city: { ar: "\u0632\u0627\u064A\u0648", fr: "Za\xEFo", en: "Zaio" } },
  { id: "midar", city: { ar: "\u0645\u064A\u0636\u0627\u0631", fr: "Midar", en: "Midar" } },
  { id: "saidia", city: { ar: "\u0627\u0644\u0633\u0639\u064A\u062F\u064A\u0629", fr: "Sa\xEFdia", en: "Saidia" } },
  { id: "ahfir", city: { ar: "\u0623\u062D\u0641\u064A\u0631", fr: "Ahfir", en: "Ahfir" } },
  // Béni Mellal-Khénifra
  { id: "beni-mellal", city: { ar: "\u0628\u0646\u064A \u0645\u0644\u0627\u0644", fr: "B\xE9ni Mellal", en: "Beni Mellal" } },
  { id: "khouribga", city: { ar: "\u062E\u0631\u064A\u0628\u0643\u0629", fr: "Khouribga", en: "Khouribga" } },
  { id: "khenifra", city: { ar: "\u062E\u0646\u064A\u0641\u0631\u0629", fr: "Kh\xE9nifra", en: "Khenifra" } },
  {
    id: "fquih-ben-salah",
    city: { ar: "\u0627\u0644\u0641\u0642\u064A\u0647 \u0628\u0646 \u0635\u0627\u0644\u062D", fr: "Fquih Ben Salah", en: "Fquih Ben Salah" }
  },
  { id: "azilal", city: { ar: "\u0623\u0632\u064A\u0644\u0627\u0644", fr: "Azilal", en: "Azilal" } },
  { id: "oued-zem", city: { ar: "\u0648\u0627\u062F\u064A \u0632\u0645", fr: "Oued Zem", en: "Oued Zem" } },
  { id: "bejaad", city: { ar: "\u0623\u0628\u064A \u0627\u0644\u062C\u0639\u062F", fr: "Beja\xE2d", en: "Bejaad" } },
  { id: "kasba-tadla", city: { ar: "\u0642\u0635\u0628\u0629 \u062A\u0627\u062F\u0644\u0629", fr: "Kasba Tadla", en: "Kasba Tadla" } },
  {
    id: "souk-sebt-ouled-nemma",
    city: {
      ar: "\u0633\u0648\u0642 \u0627\u0644\u0633\u0628\u062A \u0623\u0648\u0644\u0627\u062F \u0627\u0644\u0646\u0645\u0629",
      fr: "Souk Sebt Ouled Nemma",
      en: "Souk Sebt Ouled Nemma"
    }
  },
  { id: "demnate", city: { ar: "\u062F\u0645\u0646\u0627\u062A", fr: "Demnate", en: "Demnate" } },
  // Drâa-Tafilalet
  { id: "errachidia", city: { ar: "\u0627\u0644\u0631\u0634\u064A\u062F\u064A\u0629", fr: "Errachidia", en: "Errachidia" } },
  { id: "ouarzazate", city: { ar: "\u0648\u0631\u0632\u0627\u0632\u0627\u062A", fr: "Ouarzazate", en: "Ouarzazate" } },
  { id: "tinghir", city: { ar: "\u062A\u0646\u063A\u064A\u0631", fr: "Tinghir", en: "Tinghir" } },
  { id: "zagora", city: { ar: "\u0632\u0627\u0643\u0648\u0631\u0629", fr: "Zagora", en: "Zagora" } },
  { id: "midelt", city: { ar: "\u0645\u064A\u062F\u0644\u062A", fr: "Midelt", en: "Midelt" } },
  { id: "erfoud", city: { ar: "\u0623\u0631\u0641\u0648\u062F", fr: "Erfoud", en: "Erfoud" } },
  { id: "rissani", city: { ar: "\u0627\u0644\u0631\u064A\u0635\u0627\u0646\u064A", fr: "Rissani", en: "Rissani" } },
  { id: "kelaat-mgouna", city: { ar: "\u0642\u0644\u0639\u0629 \u0645\u0643\u0648\u0646\u0629", fr: "Kel\xE2at M'Gouna", en: "Kelaat M'Gouna" } },
  // Guelmim-Oued Noun
  { id: "guelmim", city: { ar: "\u0643\u0644\u0645\u064A\u0645", fr: "Guelmim", en: "Guelmim" } },
  { id: "tan-tan", city: { ar: "\u0637\u0627\u0646\u0637\u0627\u0646", fr: "Tan-Tan", en: "Tan-Tan" } },
  { id: "sidi-ifni", city: { ar: "\u0633\u064A\u062F\u064A \u0625\u0641\u0646\u064A", fr: "Sidi Ifni", en: "Sidi Ifni" } },
  { id: "assa", city: { ar: "\u0623\u0633\u0627", fr: "Assa", en: "Assa" } },
  // Laâyoune-Sakia El Hamra
  { id: "laayoune", city: { ar: "\u0627\u0644\u0639\u064A\u0648\u0646", fr: "La\xE2youne", en: "Laayoune" } },
  { id: "boujdour", city: { ar: "\u0628\u0648\u062C\u062F\u0648\u0631", fr: "Boujdour", en: "Boujdour" } },
  { id: "es-semara", city: { ar: "\u0627\u0644\u0633\u0645\u0627\u0631\u0629", fr: "Es-Semara", en: "Es-Semara" } },
  { id: "tarfaya", city: { ar: "\u0637\u0631\u0641\u0627\u064A\u0629", fr: "Tarfaya", en: "Tarfaya" } },
  // Dakhla-Oued Ed-Dahab
  { id: "dakhla", city: { ar: "\u0627\u0644\u062F\u0627\u062E\u0644\u0629", fr: "Dakhla", en: "Dakhla" } },
  { id: "aousserd", city: { ar: "\u0623\u0648\u0633\u0631\u062F", fr: "Aousserd", en: "Aousserd" } },
  // Fallback for rural communes
  {
    id: "other",
    city: {
      ar: "\u0645\u062F\u064A\u0646\u0629 \u0623\u0648 \u062C\u0645\u0627\u0639\u0629 \u0623\u062E\u0631\u0649 \u0628\u0627\u0644\u0645\u063A\u0631\u0628",
      fr: "Autre ville / commune du Maroc",
      en: "Other Moroccan city / town"
    }
  }
];
function createMoroccanCityRules(defaultFeeMad = 0) {
  const cleanFee = Math.max(0, Math.round(defaultFeeMad));
  return MOROCCO_CITIES.map((entry) => ({
    id: entry.id,
    city: { ...entry.city },
    feeMad: cleanFee,
    freeDelivery: false,
    estimatedDays: "Configurable in Admin"
  }));
}
function mergeMoroccanCities(existingCities, defaultFeeMad = 0) {
  if (!Array.isArray(existingCities) || existingCities.length === 0) {
    return { cities: createMoroccanCityRules(defaultFeeMad), changed: true };
  }
  const cleanFee = Math.max(0, Math.round(defaultFeeMad));
  let changed = false;
  const seenIds = /* @__PURE__ */ new Set();
  const hadSaleAlready = existingCities.some((c) => c.id === "sale");
  const normalizedExisting = existingCities.map((c) => {
    seenIds.add(c.id);
    if (!hadSaleAlready && c.id === "rabat" && c.city?.fr === "Rabat / Sal\xE9") {
      changed = true;
      return { ...c, city: { ar: "\u0627\u0644\u0631\u0628\u0627\u0637", fr: "Rabat", en: "Rabat" } };
    }
    if (!hadSaleAlready && c.id === "fes" && c.city?.fr === "F\xE8s / Mekn\xE8s") {
      changed = true;
      return { ...c, city: { ar: "\u0641\u0627\u0633", fr: "F\xE8s", en: "Fes" } };
    }
    return c;
  });
  const merged = [...normalizedExisting];
  for (const def of MOROCCO_CITIES) {
    if (!seenIds.has(def.id)) {
      seenIds.add(def.id);
      merged.push({
        id: def.id,
        city: { ...def.city },
        feeMad: cleanFee,
        freeDelivery: false,
        estimatedDays: "Configurable in Admin"
      });
      changed = true;
    }
  }
  return { cities: merged, changed };
}

// server/store.ts
import fs from "node:fs";
import path from "node:path";
var DATA_DIR = path.resolve(process.cwd(), "data");
var BACKUP_DIR = path.join(DATA_DIR, "backups");
var STORE_FILE = path.join(DATA_DIR, "store.json");
var ADMIN_AUTH_FILE = path.join(DATA_DIR, "admin-auth.json");
function createDefaultCategories() {
  return [
    {
      id: "cat-classic",
      slug: "classic",
      name: { ar: "\u0643\u0644\u0627\u0633\u064A\u0643\u064A", fr: "Classique", en: "Classic" },
      description: {
        ar: "\u0623\u0644\u0648\u0627\u0646 \u0623\u0633\u0627\u0633\u064A\u0629 \u0623\u0646\u064A\u0642\u0629 \u0644\u0643\u0644 \u064A\u0648\u0645",
        fr: "Coloris essentiels pour le quotidien",
        en: "Essential everyday tones"
      },
      enabled: true
    },
    {
      id: "cat-earth",
      slug: "earth",
      name: { ar: "\u062A\u0631\u0627\u0628\u064A", fr: "Terre", en: "Earth" },
      description: {
        ar: "\u062F\u0631\u062C\u0627\u062A \u0627\u0644\u0628\u0646\u064A \u0648\u0627\u0644\u0632\u064A\u062A\u0648\u0646\u064A \u0627\u0644\u062F\u0627\u0641\u0626\u0629",
        fr: "Teintes naturelles marron et olive",
        en: "Warm chestnut and olive tones"
      },
      enabled: true
    },
    {
      id: "cat-neutral",
      slug: "neutral",
      name: { ar: "\u0645\u062D\u0627\u064A\u062F", fr: "Neutre", en: "Neutral" },
      description: {
        ar: "\u062F\u0631\u062C\u0627\u062A \u0627\u0644\u0628\u064A\u062C \u0648\u0627\u0644\u0631\u0645\u0627\u062F\u064A \u0627\u0644\u0647\u0627\u062F\u0626\u0629",
        fr: "Nuances douces sable et gris",
        en: "Soft sand and stone shades"
      },
      enabled: true
    }
  ];
}
function createDefaultMediaLibrary() {
  return [
    {
      id: "media-logo-emblem",
      label: "MIPS Logo \u2014 Transparent Emblem",
      url: "/assets/logo-emblem-transparent.png"
    },
    {
      id: "media-logo-full-light",
      label: "MIPS Logo \u2014 Full Transparent (Light Text)",
      url: "/assets/logo-full-transparent.png"
    },
    {
      id: "media-logo-full-dark",
      label: "MIPS Logo \u2014 Full Transparent (Dark Text)",
      url: "/assets/logo-full-dark-transparent.png"
    },
    {
      id: "media-editorial-hero-duo",
      label: "Hero Banner \u2014 Sunlit Stone Duo",
      url: "/assets/editorial/hero-duo-architectural.jpg"
    },
    {
      id: "media-editorial-wearing-beige",
      label: "Lookbook \u2014 Wearing Beige",
      url: "/assets/editorial/slider-wearing-beige.jpg"
    },
    {
      id: "media-editorial-wearing-black",
      label: "Lookbook \u2014 Wearing Matte Black",
      url: "/assets/editorial/slider-wearing-black.jpg"
    },
    {
      id: "media-editorial-wearing-olive",
      label: "Lookbook \u2014 Wearing Olive",
      url: "/assets/editorial/slider-wearing-olive.jpg"
    },
    {
      id: "media-editorial-stitch-closeup",
      label: "Craft Macro \u2014 360\xB0 Stitching & Stud",
      url: "/assets/editorial/editorial-stitch-closeup.jpg"
    },
    {
      id: "media-real-studio-beige",
      label: "Real Product Pair (Left & Right) \u2014 Beige",
      url: "/assets/real-studio/beige-sides.jpg"
    },
    {
      id: "media-real-studio-black",
      label: "Real Product Pair (Left & Right) \u2014 Black",
      url: "/assets/real-studio/black-sides.jpg"
    },
    {
      id: "media-real-studio-olive",
      label: "Real Product Pair (Left & Right) \u2014 Olive",
      url: "/assets/real-studio/olive-sides.jpg"
    },
    {
      id: "media-real-studio-grey",
      label: "Real Product Pair (Left & Right) \u2014 Grey",
      url: "/assets/real-studio/grey-sides.jpg"
    },
    {
      id: "media-real-studio-brown",
      label: "Real Product Pair (Left & Right) \u2014 Brown",
      url: "/assets/real-studio/brown-sides.jpg"
    },
    {
      id: "media-buckle-macro",
      label: "Buckle Detail Macro \u2014 Sand Beige Suede",
      url: "/assets/aistudio/detail-buckle_d6b3badc.webp"
    },
    {
      id: "media-real-hand-beige-stud",
      label: "Real In-Hand Photo \u2014 Beige Stud Side",
      url: "/assets/aistudio/WhatsApp_Image_45-12-06_at_15.29.59_4cf3770e.jpeg"
    },
    {
      id: "media-real-hand-olive-stud",
      label: "Real In-Hand Photo \u2014 Olive Stud & Footbed",
      url: "/assets/aistudio/h_29e63c1b.jpeg"
    },
    {
      id: "media-real-hand-beige-buckle",
      label: "Real In-Hand Photo \u2014 Beige Buckle Side",
      url: "/assets/aistudio/WhatsApp_Image_2026-12-06_at_15.29.581_189b2c9b.jpeg"
    },
    {
      id: "media-real-hand-olive-buckle",
      label: "Real In-Hand Photo \u2014 Olive Buckle Side",
      url: "/assets/aistudio/2_b5233ee3.jpeg"
    },
    {
      id: "media-real-hand-olive-footbed",
      label: "Real In-Hand Photo \u2014 Olive Cork Footbed",
      url: "/assets/aistudio/g_b64ad6c3.jpeg"
    },
    {
      id: "media-real-hand-brown-buckle",
      label: "Real In-Hand Photo \u2014 Brown Buckle Front",
      url: "/assets/aistudio/WhatsApp_Image_2026-12-06_at_15.29.58_c681a336.jpeg"
    },
    {
      id: "media-real-hand-grey-stud",
      label: "Real In-Hand Photo \u2014 Grey Stud & Cork Side",
      url: "/assets/aistudio/u_603a9db3.jpeg"
    },
    {
      id: "media-real-hand-grey-buckle",
      label: "Real In-Hand Photo \u2014 Grey Buckle Front",
      url: "/assets/aistudio/i_1d0bc1ac.jpeg"
    },
    {
      id: "media-real-video-all",
      label: "Real Product Video \u2014 Full Lineup",
      url: "/assets/aistudio/WhatsApp_Video_2026-12-06_at_16.25.00_52228903.mp4"
    },
    {
      id: "media-real-video-beige",
      label: "Real Product Video \u2014 Sand Beige 360\xB0",
      url: "/assets/aistudio/WhatsApp_Video_2026-12-06_at_16.25.02_e61db693.mp4"
    },
    {
      id: "media-real-video-grey",
      label: "Real Product Video \u2014 Slate Grey 360\xB0",
      url: "/assets/aistudio/WhatsApp_Video_2026-12-06_at_16.24.50_a268192f.mp4"
    },
    {
      id: "media-studio-beige",
      label: "Studio Sunlit \u2014 Beige (-5)",
      url: "/assets/aistudio/Sabot_beige_en_studio_avec_d_tails_en_li_ge-5_45593b2b.png"
    },
    {
      id: "media-studio-black",
      label: "Studio Sunlit \u2014 Black (-1)",
      url: "/assets/aistudio/Sabot_noir_en_su_de__d_tails_en_li_ge-1_35ca87ac.png"
    },
    {
      id: "media-studio-brown",
      label: "Studio Sunlit \u2014 Brown (-4)",
      url: "/assets/aistudio/Sabot_en_daim_brun__vue_rapproch_e-4_8ac58671.png"
    },
    {
      id: "media-studio-grey",
      label: "Studio Sunlit \u2014 Grey (-3)",
      url: "/assets/aistudio/Sabot_Birkenstock_en_daim_gris-3_bd16f0d6.png"
    },
    {
      id: "media-studio-olive",
      label: "Studio Sunlit \u2014 Olive (-2)",
      url: "/assets/aistudio/Sabot_en_daim_vert_olive__vue_studio-2_e52202d7.png"
    },
    {
      id: "media-real-black-hand",
      label: "Real Handheld Photo \u2014 Matte Black",
      url: "/assets/aistudio/Matte_black_suede_clog_close-up_f56a4168.png"
    },
    {
      id: "media-textured-beige",
      label: "Textured Detail \u2014 Beige Brass Clasp",
      url: "/assets/aistudio/Sabot_mule_en_daim_beige_textur__aa9dc41b.png"
    },
    {
      id: "media-white-black-buckle",
      label: "Studio White \u2014 Black Buckle Variant",
      url: "/assets/aistudio/Sabot_noir_en_daim___boucle_m_tallis_e_38677ec7.png"
    },
    {
      id: "media-white-brown-buckle",
      label: "Studio White \u2014 Brown Buckle Variant",
      url: "/assets/aistudio/Sabot_en_daim_brun___semelle_li_ge_30ee8a19.png"
    },
    {
      id: "media-white-grey-buckle",
      label: "Studio White \u2014 Grey Buckle Variant",
      url: "/assets/aistudio/Sabot_gris_en_su_de_Birkenstock_dda4a0a4.png"
    },
    {
      id: "media-white-olive-buckle",
      label: "Studio White \u2014 Olive Buckle Variant",
      url: "/assets/aistudio/Sabot_olive_en_su_de_Buckle_en_laiton_antique_9d11eb45.png"
    }
  ];
}
function createDefaultSlides() {
  return [
    {
      id: "slide-lifestyle-1",
      image: "/assets/editorial/hero-duo-architectural.jpg",
      title: {
        ar: "\u0631\u0627\u062D\u0629 \u0627\u0644\u062C\u0644\u062F \u0648\u0627\u0644\u0641\u0644\u064A\u0646 \u0628\u062A\u0635\u0645\u064A\u0645 \u0639\u0635\u0631\u064A",
        fr: "L\u2019ic\xF4ne en su\xE8de & li\xE8ge \u2014 Collection 2026",
        en: "Architectural Suede & Cork Icons"
      },
      subtitle: {
        ar: "\u0635\u0627\u0628\u0648 MIPS \u0628\u0627\u0644\u062C\u0644\u062F \u0627\u0644\u0637\u0628\u064A\u0639\u064A \u0648\u0646\u0639\u0644 \u0627\u0644\u0641\u0644\u064A\u0646 \u0648\u062E\u064A\u0627\u0637\u0629 360\xB0 \xB7 220 \u062F\u0631\u0647\u0645 \u0648\u0627\u0644\u062F\u0641\u0639 \u0639\u0646\u062F \u0627\u0644\u0627\u0633\u062A\u0644\u0627\u0645",
        fr: "Su\xE8de v\xE9ritable, semelle anatomique en li\xE8ge et couture 360\xB0 \xB7 220 MAD \xE0 la livraison",
        en: "Genuine suede, ergonomic natural cork & 360\xB0 stitching \xB7 220 MAD COD"
      },
      ctaLabel: {
        ar: "\u0627\u0643\u062A\u0634\u0641 \u0627\u0644\u062A\u0634\u0643\u064A\u0644\u0629",
        fr: "D\xE9couvrir les couleurs",
        en: "Shop the Collection"
      },
      targetColor: "beige"
    },
    {
      id: "slide-lifestyle-2",
      image: "/assets/editorial/slider-wearing-beige.jpg",
      title: {
        ar: "\u0625\u0637\u0644\u0627\u0644\u0629 \u0627\u0644\u0628\u064A\u062C \u0627\u0644\u064A\u0648\u0645\u064A\u0629 \u0628\u0643\u0644 \u062E\u0641\u0629",
        fr: "Beige Sable \u2014 Port\xE9 avec l\xE9g\xE8ret\xE9",
        en: "Sand Beige \u2014 Effortless Daily Wear"
      },
      subtitle: {
        ar: "\u0645\u0631\u064A\u062D \u0637\u0648\u0627\u0644 \u0627\u0644\u064A\u0648\u0645 \u0641\u064A \u0627\u0644\u0645\u0634\u064A \u0648\u0627\u0644\u0639\u0645\u0644 \u0645\u0639 \u0632\u0631 \u0646\u062D\u0627\u0633\u064A \u0648\u062E\u064A\u0627\u0637\u0629 \u0628\u064A\u0636\u0627\u0621 \u0645\u062A\u0642\u0646\u0629",
        fr: "Confort absolu de marche gr\xE2ce \xE0 la semelle anatomique en li\xE8ge",
        en: "Styled with natural linen \u2014 brass clasp & breathable suede upper"
      },
      ctaLabel: {
        ar: "\u0627\u0637\u0644\u0628 \u0627\u0644\u0628\u064A\u062C \u0627\u0644\u0622\u0646",
        fr: "Commander le Beige",
        en: "Shop Beige"
      },
      targetColor: "beige"
    },
    {
      id: "slide-lifestyle-3",
      image: "/assets/editorial/slider-wearing-black.jpg",
      title: {
        ar: "\u0627\u0644\u0643\u062D\u0644 \u0627\u0644\u0623\u0635\u0644\u064A \u0628\u0625\u0637\u0644\u0627\u0644\u0629 \u0623\u0646\u064A\u0642\u0629",
        fr: "Noir Mat \u2014 Allure urbaine au quotidien",
        en: "Matte Black \u2014 Sunlit Terrace Style"
      },
      subtitle: {
        ar: "\u062C\u0644\u062F \u0633\u0648\u064A\u062F \u0641\u0627\u062E\u0631 \u0628\u0644\u0648\u0646 \u0623\u0633\u0648\u062F \u0639\u0645\u064A\u0642 \u0648\u0645\u0642\u0627\u0633\u0627\u062A \u0645\u0646 40 \u0625\u0644\u0649 44 \u0644\u062C\u0645\u064A\u0639 \u0645\u062F\u0646 \u0627\u0644\u0645\u063A\u0631\u0628",
        fr: "Su\xE8de noir profond, pointures 40 \xE0 44 et livraison partout au Maroc",
        en: "Rich matte black suede paired with contrast white perimeter stitching"
      },
      ctaLabel: {
        ar: "\u0627\u0637\u0644\u0628 \u0627\u0644\u0643\u062D\u0644 \u0627\u0644\u0622\u0646",
        fr: "D\xE9couvrir le Noir",
        en: "Shop Matte Black"
      },
      targetColor: "black"
    },
    {
      id: "slide-lifestyle-4",
      image: "/assets/editorial/slider-wearing-olive.jpg",
      title: {
        ar: "\u0627\u0644\u0632\u064A\u062A\u0648\u0646\u064A \u0627\u0644\u062A\u0631\u0627\u0628\u064A \u0628\u062E\u0641\u0629 \u0637\u0628\u064A\u0639\u064A\u0629",
        fr: "Olive \u2014 Teinte nature & confort durable",
        en: "Earthy Olive \u2014 Tailored Outdoor Fit"
      },
      subtitle: {
        ar: "\u0644\u0648\u0646 \u0645\u0633\u062A\u0648\u062D\u0649 \u0645\u0646 \u0627\u0644\u0637\u0628\u064A\u0639\u0629 \u0645\u0639 \u0625\u0628\u0632\u064A\u0645 \u0646\u062D\u0627\u0633\u064A \u0648\u0646\u0639\u0644 \u0645\u0631\u0646 \u0645\u0636\u0627\u062F \u0644\u0644\u0627\u0646\u0632\u0644\u0627\u0642",
        fr: "Boucle laiton antique et semelle EVA l\xE9g\xE8re pour chaque pas",
        en: "Natural olive suede crafted for warm Mediterranean mornings"
      },
      ctaLabel: {
        ar: "\u0634\u0627\u0647\u062F \u0627\u0644\u0644\u0648\u0646 \u0627\u0644\u0632\u064A\u062A\u0648\u0646\u064A",
        fr: "Voir l\u2019Olive",
        en: "Explore Olive"
      },
      targetColor: "olive"
    },
    {
      id: "slide-lifestyle-5",
      image: "/assets/aistudio/Sabot_en_daim_brun__vue_rapproch_e-4_8ac58671.png",
      title: {
        ar: "\u0627\u0644\u0628\u0646\u064A \u0627\u0644\u062F\u0627\u0641\u0626 \u0628\u062C\u0648\u062F\u0629 \u0639\u0627\u0644\u064A\u0629",
        fr: "Marron Tabac \u2014 Su\xE8de velout\xE9",
        en: "Tobacco Brown \u2014 Warm Suede Finish"
      },
      subtitle: {
        ar: "5 \u0623\u0644\u0648\u0627\u0646 \u062D\u0642\u064A\u0642\u064A\u0629 \u0645\u0646 MIPS STORE \u0645\u062A\u0648\u0641\u0631\u0629 \u0627\u0644\u0622\u0646 \u0648\u0627\u0644\u062F\u0641\u0639 \u0639\u0646\u062F \u0627\u0644\u0627\u0633\u062A\u0644\u0627\u0645 \u0628\u0627\u0644\u062F\u0631\u0647\u0645 \u0627\u0644\u0645\u063A\u0631\u0628\u064A",
        fr: "5 coloris authentiques MIPS STORE \xB7 Paiement \xE0 la livraison en MAD",
        en: "Five authentic MIPS STORE shades \xB7 Cash on Delivery in MAD"
      },
      ctaLabel: {
        ar: "\u0627\u0637\u0644\u0628 \u0627\u0644\u0628\u0646\u064A \u0627\u0644\u0622\u0646",
        fr: "Voir le Marron",
        en: "Shop Brown"
      },
      targetColor: "brown"
    }
  ];
}
function createDefaultPolicies() {
  const now = (/* @__PURE__ */ new Date()).toISOString();
  return [
    {
      slug: "privacy",
      kind: "legal",
      requiresLegalReview: false,
      updatedAt: now,
      title: {
        ar: "\u0633\u064A\u0627\u0633\u0629 \u0627\u0644\u062E\u0635\u0648\u0635\u064A\u0629 \u0648\u062D\u0645\u0627\u064A\u0629 \u0627\u0644\u0645\u0639\u0637\u064A\u0627\u062A \u0627\u0644\u0634\u062E\u0635\u064A\u0629",
        fr: "Politique de confidentialit\xE9 et protection des donn\xE9es",
        en: "Privacy Policy & Personal Data Protection"
      },
      content: {
        ar: `\u062A\u0644\u062A\u0632\u0645 \u0639\u0644\u0627\u0645\u0629 MIPS STORE (\u0627\u0644\u0643\u0627\u0626\u0646 \u0645\u0642\u0631\u0647\u0627 \u0628\u0627\u0644\u062F\u0627\u0631 \u0627\u0644\u0628\u064A\u0636\u0627\u0621\u060C \u0627\u0644\u0645\u063A\u0631\u0628) \u0628\u062D\u0645\u0627\u064A\u0629 \u0627\u0644\u0645\u0639\u0637\u064A\u0627\u062A \u0627\u0644\u0634\u062E\u0635\u064A\u0629 \u0644\u0632\u0648\u0627\u0631\u0647\u0627 \u0648\u0632\u0628\u0646\u0627\u0626\u0647\u0627 \u0648\u0641\u0642 \u0645\u0642\u062A\u0636\u064A\u0627\u062A \u0627\u0644\u0642\u0627\u0646\u0648\u0646 \u0627\u0644\u0645\u063A\u0631\u0628\u064A \u0631\u0642\u0645 09-08 \u0627\u0644\u0635\u0627\u062F\u0631 \u0628\u0638\u0647\u064A\u0631 \u0634\u0631\u064A\u0641 \u0631\u0642\u0645 1-09-15 \u0627\u0644\u0645\u062A\u0639\u0644\u0642 \u0628\u062D\u0645\u0627\u064A\u0629 \u0627\u0644\u0623\u0634\u062E\u0627\u0635 \u0627\u0644\u0630\u0627\u062A\u064A\u064A\u0646 \u062A\u062C\u0627\u0647 \u0645\u0639\u0627\u0644\u062C\u0629 \u0627\u0644\u0645\u0639\u0637\u064A\u0627\u062A \u0630\u0627\u062A \u0627\u0644\u0637\u0627\u0628\u0639 \u0627\u0644\u0634\u062E\u0635\u064A \u0648\u062A\u0648\u062C\u064A\u0647\u0627\u062A \u0627\u0644\u0644\u062C\u0646\u0629 \u0627\u0644\u0648\u0637\u0646\u064A\u0629 \u0644\u0645\u0631\u0627\u0642\u0628\u0629 \u062D\u0645\u0627\u064A\u0629 \u0627\u0644\u0645\u0639\u0637\u064A\u0627\u062A \u0630\u0627\u062A \u0627\u0644\u0637\u0627\u0628\u0639 \u0627\u0644\u0634\u062E\u0635\u064A (CNDP).

1. \u0627\u0644\u0645\u0633\u0624\u0648\u0644 \u0639\u0646 \u0627\u0644\u0645\u0639\u0627\u0644\u062C\u0629:
\u0645\u062A\u062C\u0631 MIPS STORE \u2014 \u0627\u0644\u062F\u0627\u0631 \u0627\u0644\u0628\u064A\u0636\u0627\u0621\u060C \u0627\u0644\u0645\u063A\u0631\u0628
\u0627\u0644\u0628\u0631\u064A\u062F \u0627\u0644\u0625\u0644\u0643\u062A\u0631\u0648\u0646\u064A: mipsstore.ma@gmail.com | \u0627\u0644\u0647\u0627\u062A\u0641 \u0648\u0648\u0627\u062A\u0633\u0627\u0628: +212663368805

2. \u0627\u0644\u0645\u0639\u0637\u064A\u0627\u062A \u0627\u0644\u062A\u064A \u064A\u062A\u0645 \u062C\u0645\u0639\u0647\u0627 \u0648\u063A\u0627\u064A\u0627\u062A\u0647\u0627:
\u0644\u0627 \u0646\u062C\u0645\u0639 \u0633\u0648\u0649 \u0627\u0644\u0645\u0639\u0637\u064A\u0627\u062A \u0627\u0644\u0636\u0631\u0648\u0631\u064A\u0629 \u0644\u062A\u0646\u0641\u064A\u0630 \u0639\u0642\u062F \u0627\u0644\u0628\u064A\u0639 \u0639\u0646 \u0628\u0639\u062F \u0648\u062A\u0648\u0635\u064A\u0644 \u0627\u0644\u0637\u0644\u0628\u0627\u062A\u060C \u0648\u0647\u064A: \u0627\u0644\u0627\u0633\u0645 \u0627\u0644\u0643\u0627\u0645\u0644\u060C \u0631\u0642\u0645 \u0627\u0644\u0647\u0627\u062A\u0641 \u0627\u0644\u0645\u063A\u0631\u0628\u064A\u060C \u0627\u0644\u0645\u062F\u064A\u0646\u0629\u060C \u0639\u0646\u0648\u0627\u0646 \u0627\u0644\u062A\u0648\u0635\u064A\u0644\u060C \u0648\u0627\u0644\u0628\u0631\u064A\u062F \u0627\u0644\u0625\u0644\u0643\u062A\u0631\u0648\u0646\u064A \u0639\u0646\u062F \u0627\u0644\u062A\u0633\u062C\u064A\u0644 \u0623\u0648 \u0627\u0644\u0645\u062A\u0627\u0628\u0639\u0629. \u062A\u064F\u0633\u062A\u0639\u0645\u0644 \u0647\u0630\u0647 \u0627\u0644\u0645\u0639\u0637\u064A\u0627\u062A \u062D\u0635\u0631\u064A\u0627\u064B \u0644\u062A\u0623\u0643\u064A\u062F \u0627\u0644\u0637\u0644\u0628\u060C \u0634\u062D\u0646\u0647 \u0639\u0628\u0631 \u0627\u0644\u0645\u0648\u0632\u0639\u064A\u0646 \u0627\u0644\u0645\u0639\u062A\u0645\u062F\u064A\u0646\u060C \u0645\u0639\u0627\u0644\u062C\u0629 \u0637\u0644\u0628\u0627\u062A \u0627\u0644\u0627\u0633\u062A\u0628\u062F\u0627\u0644 \u0623\u0648 \u0627\u0644\u0625\u0631\u062C\u0627\u0639\u060C \u0648\u0625\u062F\u0627\u0631\u0629 \u062D\u0633\u0627\u0628 \u0627\u0644\u0632\u0628\u0648\u0646.

3. \u0639\u062F\u0645 \u0627\u0644\u062A\u0641\u0648\u064A\u062A \u0644\u0623\u063A\u0631\u0627\u0636 \u0625\u0639\u0644\u0627\u0646\u064A\u0629:
\u0644\u0627 \u064A\u062A\u0645 \u0628\u064A\u0639 \u0645\u0639\u0637\u064A\u0627\u062A\u0643\u0645 \u0623\u0648 \u062A\u0623\u062C\u064A\u0631\u0647\u0627 \u0623\u0648 \u0645\u0634\u0627\u0631\u0643\u062A\u0647\u0627 \u0645\u0639 \u0623\u064A \u0637\u0631\u0641 \u062B\u0627\u0644\u062B \u0644\u0623\u063A\u0631\u0627\u0636 \u062A\u0633\u0648\u064A\u0642\u064A\u0629. \u062A\u0642\u062A\u0635\u0631 \u0627\u0644\u0645\u0634\u0627\u0631\u0643\u0629 \u0639\u0644\u0649 \u0634\u0631\u0643\u0629 \u0627\u0644\u062A\u0648\u0635\u064A\u0644 \u062F\u0627\u062E\u0644 \u0627\u0644\u0645\u063A\u0631\u0628 \u0641\u064A \u062D\u062F\u0648\u062F \u0627\u0644\u0645\u0639\u0644\u0648\u0645\u0627\u062A \u0627\u0644\u0644\u0627\u0632\u0645\u0629 \u0644\u062A\u0633\u0644\u064A\u0645 \u0627\u0644\u0637\u0631\u062F.

4. \u0645\u062F\u0629 \u0627\u0644\u0627\u062D\u062A\u0641\u0627\u0638 \u0648\u0627\u0644\u0623\u0645\u0627\u0646:
\u0646\u062D\u062A\u0641\u0638 \u0628\u0627\u0644\u0645\u0639\u0637\u064A\u0627\u062A \u0641\u0642\u0637 \u0644\u0644\u0645\u062F\u0629 \u0627\u0644\u0644\u0627\u0632\u0645\u0629 \u0644\u0625\u062A\u0645\u0627\u0645 \u0627\u0644\u062E\u062F\u0645\u0629 \u0648\u0627\u0644\u0627\u0644\u062A\u0632\u0627\u0645\u0627\u062A \u0627\u0644\u0642\u0627\u0646\u0648\u0646\u064A\u0629 \u0648\u0627\u0644\u0645\u062D\u0627\u0633\u0628\u064A\u0629 \u0627\u0644\u0645\u0639\u0645\u0648\u0644 \u0628\u0647\u0627 \u0641\u064A \u0627\u0644\u0645\u063A\u0631\u0628\u060C \u0645\u0639 \u0627\u0639\u062A\u0645\u0627\u062F \u0625\u062C\u0631\u0627\u0621\u0627\u062A \u062A\u0642\u0646\u064A\u0629 \u0644\u062D\u0645\u0627\u064A\u0629 \u0627\u0644\u062D\u0633\u0627\u0628\u0627\u062A \u0648\u0643\u0644\u0645\u0627\u062A \u0627\u0644\u0645\u0631\u0648\u0631.

5. \u062D\u0642\u0648\u0642\u0643\u0645 \u0648\u0641\u0642 \u0627\u0644\u0642\u0627\u0646\u0648\u0646 09-08:
\u064A\u062D\u0642 \u0644\u0643\u0644 \u0632\u0628\u0648\u0646 \u0637\u0628\u0642\u0627 \u0644\u0644\u0645\u0648\u0627\u062F 7 \u06488 \u06489 \u0645\u0646 \u0627\u0644\u0642\u0627\u0646\u0648\u0646 09-08 \u0637\u0644\u0628 \u0627\u0644\u0648\u0644\u0648\u062C \u0625\u0644\u0649 \u0645\u0639\u0637\u064A\u0627\u062A\u0647 \u0627\u0644\u0634\u062E\u0635\u064A\u0629\u060C \u062A\u0635\u062D\u064A\u062D\u0647\u0627\u060C \u062A\u062D\u064A\u064A\u0646\u0647\u0627\u060C \u0623\u0648 \u0627\u0644\u062A\u0639\u0631\u0636 \u0639\u0644\u0649 \u0645\u0639\u0627\u0644\u062C\u062A\u0647\u0627 \u0644\u0623\u0633\u0628\u0627\u0628 \u0645\u0634\u0631\u0648\u0639\u0629 \u0639\u0628\u0631 \u0645\u0631\u0627\u0633\u0644\u062A\u0646\u0627 \u0639\u0644\u0649 \u0627\u0644\u0628\u0631\u064A\u062F \u0627\u0644\u0625\u0644\u0643\u062A\u0631\u0648\u0646\u064A: mipsstore.ma@gmail.com \u0623\u0648 \u0639\u0628\u0631 \u0648\u0627\u062A\u0633\u0627\u0628 +212663368805.`,
        fr: `MIPS STORE (bas\xE9 \xE0 Casablanca, Maroc) s\u2019engage \xE0 prot\xE9ger les donn\xE9es personnelles de ses clients conform\xE9ment \xE0 la loi marocaine n\xB0 09-08 promulgu\xE9e par le Dahir n\xB0 1-09-15 du 18 f\xE9vrier 2009 relative \xE0 la protection des personnes physiques \xE0 l\u2019\xE9gard du traitement des donn\xE9es \xE0 caract\xE8re personnel, et sous le contr\xF4le de la CNDP.

1. Responsable du traitement :
MIPS STORE \u2014 Casablanca, Maroc
E-mail : mipsstore.ma@gmail.com | T\xE9l\xE9phone & WhatsApp : +212663368805

2. Donn\xE9es collect\xE9es et finalit\xE9s :
Nous collectons uniquement les donn\xE9es indispensables \xE0 la pr\xE9paration, la confirmation et la livraison de vos commandes : nom complet, num\xE9ro de t\xE9l\xE9phone marocain, ville, adresse de livraison et adresse e-mail le cas \xE9ch\xE9ant. Elles sont utilis\xE9es exclusivement pour le traitement de votre commande, le service apr\xE8s-vente et la gestion de votre compte client.

3. Partage strictement limit\xE9 :
Vos donn\xE9es ne sont jamais vendues ni c\xE9d\xE9es \xE0 des tiers \xE0 des fins publicitaires. Seules les informations n\xE9cessaires \xE0 l\u2019acheminement du colis sont transmises au livreur au Maroc.

4. Conservation et s\xE9curit\xE9 :
Les donn\xE9es sont conserv\xE9es pendant la dur\xE9e n\xE9cessaire au suivi commercial et aux obligations l\xE9gales marocaines applicables, avec s\xE9curisation des acc\xE8s clients.

5. Vos droits (Loi 09-08) :
Conform\xE9ment aux articles 7, 8 et 9 de la loi 09-08, vous disposez d\u2019un droit d\u2019acc\xE8s, de rectification et d\u2019opposition pour motifs l\xE9gitimes en nous \xE9crivant \xE0 mipsstore.ma@gmail.com ou sur WhatsApp au +212663368805.`,
        en: `MIPS STORE (Casablanca, Morocco) processes customer personal data in strict compliance with Moroccan Law No. 09-08 enacted by Dahir No. 1-09-15 on the protection of individuals with regard to the processing of personal data, overseen by Morocco's CNDP.

1. Data Controller:
MIPS STORE \u2014 Casablanca, Morocco
Email: mipsstore.ma@gmail.com | Phone & WhatsApp: +212663368805

2. Data Collected & Purpose:
We collect only the information strictly necessary to process, confirm, and deliver your orders: full name, Moroccan phone number, city, delivery address, and optional email for account management. Data is used solely for order fulfillment, customer support, and returns handling.

3. Strict Confidentiality:
Personal information is never sold or rented for third-party advertising. Delivery details are shared solely with courier partners inside Morocco to complete your delivery.

4. Your Rights Under Law 09-08:
You hold the statutory right to access, correct, update, or object on legitimate grounds to your personal data by contacting mipsstore.ma@gmail.com or WhatsApp +212663368805.`
      }
    },
    {
      slug: "terms",
      kind: "legal",
      requiresLegalReview: false,
      updatedAt: now,
      title: {
        ar: "\u0627\u0644\u0634\u0631\u0648\u0637 \u0648\u0627\u0644\u0623\u062D\u0643\u0627\u0645 \u0627\u0644\u0639\u0627\u0645\u0629 \u0644\u0644\u0628\u064A\u0639",
        fr: "Conditions g\xE9n\xE9rales de vente",
        en: "Terms & Conditions of Sale"
      },
      content: {
        ar: `\u062A\u062D\u0643\u0645 \u0647\u0630\u0647 \u0627\u0644\u0634\u0631\u0648\u0637 \u0648\u0627\u0644\u0623\u062D\u0643\u0627\u0645 \u062C\u0645\u064A\u0639 \u0639\u0645\u0644\u064A\u0627\u062A \u0627\u0644\u0634\u0631\u0627\u0621 \u0627\u0644\u0645\u0646\u062C\u0632\u0629 \u0639\u0628\u0631 \u0645\u062A\u062C\u0631 MIPS STORE \u0637\u0628\u0642\u0627\u064B \u0644\u0623\u062D\u0643\u0627\u0645 \u0627\u0644\u0642\u0627\u0646\u0648\u0646 \u0627\u0644\u0645\u063A\u0631\u0628\u064A \u0631\u0642\u0645 31-08 \u0627\u0644\u0642\u0627\u0636\u064A \u0628\u062A\u062D\u062F\u064A\u062F \u062A\u062F\u0627\u0628\u064A\u0631 \u0644\u062D\u0645\u0627\u064A\u0629 \u0627\u0644\u0645\u0633\u062A\u0647\u0644\u0643\u060C \u0648\u0627\u0644\u0642\u0627\u0646\u0648\u0646 \u0631\u0642\u0645 53-05 \u0627\u0644\u0645\u062A\u0639\u0644\u0642 \u0628\u0627\u0644\u062A\u0628\u0627\u062F\u0644 \u0627\u0644\u0625\u0644\u0643\u062A\u0631\u0648\u0646\u064A \u0644\u0644\u0645\u0639\u0637\u064A\u0627\u062A \u0627\u0644\u0642\u0627\u0646\u0648\u0646\u064A\u0629.

1. \u0647\u0648\u064A\u0629 \u0627\u0644\u062A\u0627\u062C\u0631 \u0648\u0627\u0644\u0645\u0642\u0631:
MIPS STORE \u2014 \u0627\u0644\u062F\u0627\u0631 \u0627\u0644\u0628\u064A\u0636\u0627\u0621\u060C \u0627\u0644\u0645\u063A\u0631\u0628
\u0627\u0644\u0647\u0627\u062A\u0641 \u0648\u0648\u0627\u062A\u0633\u0627\u0628: +212663368805 | \u0627\u0644\u0628\u0631\u064A\u062F \u0627\u0644\u0625\u0644\u0643\u062A\u0631\u0648\u0646\u064A: mipsstore.ma@gmail.com
(\u064A\u0645\u0643\u0646 \u0644\u0625\u062F\u0627\u0631\u0629 \u0627\u0644\u0645\u062A\u062C\u0631 \u0625\u0636\u0627\u0641\u0629 \u0623\u0631\u0642\u0627\u0645 \u0627\u0644\u0633\u062C\u0644 \u0627\u0644\u062A\u062C\u0627\u0631\u064A RC \u0648\u0627\u0644\u0640 ICE \u0639\u0646\u062F \u0627\u0644\u062A\u0648\u0641\u0631 \u0645\u0646 \u0644\u0648\u062D\u0629 \u0627\u0644\u0625\u062F\u0627\u0631\u0629).

2. \u0627\u0644\u0645\u0646\u062A\u0648\u062C\u0627\u062A \u0648\u062A\u0648\u0641\u0631 \u0627\u0644\u0645\u062E\u0632\u0648\u0646:
\u062A\u064F\u0639\u0631\u0636 \u0627\u0644\u0645\u0646\u062A\u0648\u062C\u0627\u062A \u0628\u0627\u0644\u0635\u0648\u0631 \u0648\u0627\u0644\u062E\u0635\u0627\u0626\u0635 \u0627\u0644\u062D\u0642\u064A\u0642\u064A\u0629 \u0644\u0644\u062C\u0644\u062F \u0648\u0627\u0644\u0641\u0644\u064A\u0646 \u0648\u0627\u0644\u062E\u064A\u0627\u0637\u0629 \u0645\u0639 \u0627\u0644\u0645\u0642\u0627\u0633\u0627\u062A \u0645\u0646 40 \u0625\u0644\u0649 44. \u062A\u062E\u0636\u0639 \u062C\u0645\u064A\u0639 \u0627\u0644\u0637\u0644\u0628\u0627\u062A \u0644\u062A\u0648\u0641\u0631 \u0627\u0644\u0645\u062E\u0632\u0648\u0646 \u0627\u0644\u0641\u0639\u0644\u064A \u0644\u0643\u0644 \u0644\u0648\u0646 \u0648\u0645\u0642\u0627\u0633 \u0639\u0646\u062F \u0648\u0642\u062A \u0627\u0644\u062A\u0623\u0643\u064A\u062F.

3. \u0627\u0644\u0623\u062B\u0645\u0646\u0629 \u0648\u0625\u062A\u0645\u0627\u0645 \u0627\u0644\u0639\u0642\u062F \u0627\u0644\u0625\u0644\u0643\u062A\u0631\u0648\u0646\u064A (\u0627\u0644\u0642\u0627\u0646\u0648\u0646 53-05 \u0648\u0627\u0644\u0642\u0627\u0646\u0648\u0646 31-08):
\u062A\u064F\u0639\u0631\u0636 \u062C\u0645\u064A\u0639 \u0627\u0644\u0623\u062B\u0645\u0646\u0629 \u0628\u0627\u0644\u062F\u0631\u0647\u0645 \u0627\u0644\u0645\u063A\u0631\u0628\u064A (MAD) \u0645\u0639 \u062A\u0648\u0636\u064A\u062D \u062B\u0645\u0646 \u0627\u0644\u0645\u0646\u062A\u0648\u062C \u0648\u0623\u064A \u062A\u062E\u0641\u064A\u0636 \u0648\u0645\u0635\u0627\u0631\u064A\u0641 \u0627\u0644\u062A\u0648\u0635\u064A\u0644 \u062D\u0633\u0628 \u0627\u0644\u0645\u062F\u064A\u0646\u0629 \u0642\u0628\u0644 \u0627\u0644\u062A\u0623\u0643\u064A\u062F \u0627\u0644\u0646\u0647\u0627\u0626\u064A. \u0628\u0645\u062C\u0631\u062F \u0645\u0631\u0627\u062C\u0639\u0629 \u0645\u0644\u062E\u0635 \u0627\u0644\u0637\u0644\u0628 \u0648\u0627\u0644\u0646\u0642\u0631 \u0639\u0644\u0649 \u062A\u0623\u0643\u064A\u062F \u0627\u0644\u0637\u0644\u0628\u060C \u064A\u062A\u0648\u0635\u0644 \u0627\u0644\u0632\u0628\u0648\u0646 \u0628\u0631\u0642\u0645 \u062A\u062A\u0628\u0639 \u062E\u0627\u0635 \u0648\u062A\u062A\u0645 \u0645\u0631\u0627\u062C\u0639\u0629 \u0627\u0644\u0637\u0644\u0628 \u0642\u0628\u0644 \u0627\u0644\u0625\u0631\u0633\u0627\u0644.

4. \u062D\u0642 \u0627\u0644\u062A\u0631\u0627\u062C\u0639 \u0648\u0625\u0644\u063A\u0627\u0621 \u0627\u0644\u0637\u0644\u0628:
\u0648\u0641\u0642 \u0627\u0644\u0645\u0627\u062F\u0629 36 \u0645\u0646 \u0627\u0644\u0642\u0627\u0646\u0648\u0646 31-08\u060C \u064A\u062D\u0642 \u0644\u0644\u0645\u0633\u062A\u0647\u0644\u0643 \u0627\u0644\u062A\u0631\u0627\u062C\u0639 \u0623\u0648 \u0637\u0644\u0628 \u0627\u0644\u062A\u0628\u062F\u064A\u0644 \u062F\u0627\u062E\u0644 \u0623\u062C\u0644 7 \u0623\u064A\u0627\u0645 \u0645\u0646 \u062A\u0627\u0631\u064A\u062E \u0627\u0644\u0627\u0633\u062A\u0644\u0627\u0645 \u0627\u0644\u0641\u0639\u0644\u064A \u0644\u0644\u0645\u0646\u062A\u062C \u0648\u0641\u0642 \u0634\u0631\u0648\u0637 \u0633\u064A\u0627\u0633\u0629 \u0627\u0644\u0625\u0631\u062C\u0627\u0639. \u0643\u0645\u0627 \u064A\u0645\u0643\u0646 \u0625\u0644\u063A\u0627\u0621 \u0627\u0644\u0637\u0644\u0628 \u0642\u0628\u0644 \u0627\u0644\u0634\u062D\u0646 \u0645\u0628\u0627\u0634\u0631\u0629 \u0639\u0628\u0631 \u0635\u0641\u062D\u0629 \u062A\u062A\u0628\u0639 \u0627\u0644\u0637\u0644\u0628.

5. \u0627\u0644\u0642\u0627\u0646\u0648\u0646 \u0627\u0644\u0648\u0627\u062C\u0628 \u0627\u0644\u062A\u0637\u0628\u064A\u0642 \u0648\u0627\u0644\u0627\u062E\u062A\u0635\u0627\u0635 \u0627\u0644\u0642\u0636\u0627\u0626\u064A:
\u062A\u062E\u0636\u0639 \u0647\u0630\u0647 \u0627\u0644\u0634\u0631\u0648\u0637 \u0644\u0644\u0642\u0627\u0646\u0648\u0646 \u0627\u0644\u0645\u063A\u0631\u0628\u064A. \u0641\u064A \u062D\u0627\u0644\u0629 \u0623\u064A \u0646\u0632\u0627\u0639\u060C \u062A\u064F\u0639\u0637\u0649 \u0627\u0644\u0623\u0648\u0644\u0648\u064A\u0629 \u0644\u0644\u062D\u0644 \u0627\u0644\u062D\u0628\u064A \u0639\u0628\u0631 \u062E\u062F\u0645\u0629 \u0627\u0644\u0632\u0628\u0646\u0627\u0621\u060C \u0648\u0641\u064A \u062D\u0627\u0644\u0629 \u062A\u0639\u0630\u0631\u0647 \u064A\u062E\u062A\u0635 \u0627\u0644\u0642\u0636\u0627\u0621 \u0627\u0644\u0645\u063A\u0631\u0628\u064A \u0628\u0627\u0644\u062F\u0627\u0631 \u0627\u0644\u0628\u064A\u0636\u0627\u0621 \u0628\u0627\u0644\u0646\u0638\u0631 \u0641\u064A\u0647.`,
        fr: `Les pr\xE9sentes conditions g\xE9n\xE9rales r\xE9gissent les ventes conclues via la boutique en ligne MIPS STORE conform\xE9ment \xE0 la loi marocaine n\xB0 31-08 \xE9dictant des mesures de protection du consommateur et \xE0 la loi n\xB0 53-05 relative \xE0 l\u2019\xE9change \xE9lectronique de donn\xE9es juridiques.

1. Identification du vendeur :
MIPS STORE \u2014 Casablanca, Maroc
T\xE9l\xE9phone & WhatsApp : +212663368805 | E-mail : mipsstore.ma@gmail.com
(Les identifiants fiscaux RC / ICE peuvent \xEAtre ajout\xE9s par le g\xE9rant depuis l\u2019administration).

2. Produits et disponibilit\xE9 :
Chaque fiche pr\xE9sente les photos r\xE9elles, coloris disponibles, pointures (40 \xE0 44) et mati\xE8res. Toute commande est accept\xE9e dans la limite des stocks disponibles par couleur et pointure.

3. Prix et conclusion du contrat (Loi 53-05 & Loi 31-08) :
Les prix sont indiqu\xE9s en Dirhams marocains (MAD). Avant la validation finale, le r\xE9capitulatif affiche clairement le sous-total, la remise \xE9ventuelle et les frais de livraison configur\xE9s par ville. L\u2019acheteur re\xE7oit imm\xE9diatement un num\xE9ro de suivi.

4. Droit de r\xE9tractation et annulation :
Conform\xE9ment \xE0 l\u2019article 36 de la loi 31-08, le client dispose d\u2019un d\xE9lai l\xE9gal de 7 jours \xE0 compter de la r\xE9ception pour exercer son droit de r\xE9tractation ou d\u2019\xE9change sur produit non port\xE9. Toute commande non encore exp\xE9di\xE9e peut aussi \xEAtre annul\xE9e via la page de suivi.

5. Droit applicable et litiges :
Les pr\xE9sentes conditions sont soumises au droit marocain. En l\u2019absence d\u2019accord amiable, les tribunaux comp\xE9tents de Casablanca sont seuls comp\xE9tents.`,
        en: `These Terms & Conditions govern all purchases on MIPS STORE under Moroccan Consumer Protection Law No. 31-08 and Moroccan Electronic Legal Data Exchange Law No. 53-05.

1. Seller Identification:
MIPS STORE \u2014 Casablanca, Morocco
Phone & WhatsApp: +212663368805 | Email: mipsstore.ma@gmail.com

2. Product Availability & Pricing:
All products are priced in Moroccan Dirhams (MAD). Real stock availability per color and EU size (40\u201344) is enforced, and exact city shipping fees are shown before confirmation.

3. Order Formation & Cancellation (Laws 53-05 & 31-08):
Orders are confirmed after reviewing the complete itemized summary and receive a unique tracking code. Orders not yet dispatched may be cancelled via Order Tracking.

4. Statutory Withdrawal & Jurisdiction:
In accordance with Article 36 of Law 31-08, customers retain a 7-day statutory withdrawal period from receipt of unworn items. Governing law is Moroccan law, with Casablanca courts holding jurisdiction if amicable resolution fails.`
      }
    },
    {
      slug: "shipping",
      kind: "legal",
      requiresLegalReview: false,
      updatedAt: now,
      title: {
        ar: "\u0633\u064A\u0627\u0633\u0629 \u0627\u0644\u0634\u062D\u0646 \u0648\u0627\u0644\u062A\u0648\u0635\u064A\u0644",
        fr: "Politique de livraison",
        en: "Shipping & Delivery Policy"
      },
      content: {
        ar: `\u062A\u0646\u0638\u0645 \u0647\u0630\u0647 \u0627\u0644\u0633\u064A\u0627\u0633\u0629 \u0639\u0645\u0644\u064A\u0629 \u0625\u0631\u0633\u0627\u0644 \u0648\u062A\u0648\u0635\u064A\u0644 \u0627\u0644\u0637\u0644\u0628\u0627\u062A \u062F\u0627\u062E\u0644 \u0627\u0644\u0645\u0645\u0644\u0643\u0629 \u0627\u0644\u0645\u063A\u0631\u0628\u064A\u0629 \u0648\u0641\u0642 \u0645\u0642\u062A\u0636\u064A\u0627\u062A \u0627\u0644\u0642\u0627\u0646\u0648\u0646 \u0627\u0644\u0645\u063A\u0631\u0628\u064A \u0631\u0642\u0645 31-08 \u0644\u062D\u0645\u0627\u064A\u0629 \u0627\u0644\u0645\u0633\u062A\u0647\u0644\u0643:

1. \u0627\u0644\u062A\u063A\u0637\u064A\u0629 \u0627\u0644\u062C\u063A\u0631\u0627\u0641\u064A\u0629:
\u0646\u0648\u0635\u0644 \u0627\u0646\u0637\u0644\u0627\u0642\u0627\u064B \u0645\u0646 \u0627\u0644\u062F\u0627\u0631 \u0627\u0644\u0628\u064A\u0636\u0627\u0621 \u0625\u0644\u0649 \u0645\u062E\u062A\u0644\u0641 \u0627\u0644\u0645\u062F\u0646 \u0648\u0627\u0644\u062C\u0647\u0627\u062A \u0627\u0644\u0645\u063A\u0631\u0628\u064A\u0629 \u0627\u0644\u0645\u0639\u062A\u0645\u062F\u0629 \u0641\u064A \u0644\u0627\u0626\u062D\u0629 \u0627\u0644\u062A\u0648\u0635\u064A\u0644 \u0639\u0646\u062F \u0625\u062A\u0645\u0627\u0645 \u0627\u0644\u0637\u0644\u0628.

2. \u0645\u0635\u0627\u0631\u064A\u0641 \u0627\u0644\u062A\u0648\u0635\u064A\u0644 \u0648\u0645\u0647\u0644 \u0627\u0644\u062A\u0633\u0644\u064A\u0645:
\u062A\u064F\u062D\u062F\u062F \u062A\u0639\u0631\u064A\u0641\u0629 \u0627\u0644\u0634\u062D\u0646\u060C \u0639\u062A\u0628\u0629 \u0627\u0644\u062A\u0648\u0635\u064A\u0644 \u0627\u0644\u0645\u062C\u0627\u0646\u064A\u060C \u0648\u0627\u0644\u0645\u062F\u0629 \u0627\u0644\u062A\u0642\u062F\u064A\u0631\u064A\u0629 \u0644\u0644\u062A\u0633\u0644\u064A\u0645 \u0628\u062F\u0642\u0629 \u0644\u0643\u0644 \u0645\u062F\u064A\u0646\u0629 \u062D\u0633\u0628 \u0627\u0644\u0625\u0639\u062F\u0627\u062F\u0627\u062A \u0627\u0644\u0638\u0627\u0647\u0631\u0629 \u0641\u064A \u0635\u0641\u062D\u0629 \u0625\u062A\u0645\u0627\u0645 \u0627\u0644\u0637\u0644\u0628 (Checkout) \u0642\u0628\u0644 \u062A\u0623\u0643\u064A\u062F \u0627\u0644\u0634\u0631\u0627\u0621\u060C \u0628\u062F\u0648\u0646 \u0623\u064A \u0645\u0635\u0627\u0631\u064A\u0641 \u0625\u0636\u0627\u0641\u064A\u0629 \u063A\u064A\u0631 \u0645\u0639\u0644\u0646\u0629.

3. \u0625\u062C\u0631\u0627\u0621\u0627\u062A \u0627\u0644\u062A\u0633\u0644\u064A\u0645 \u0648\u0627\u0644\u062A\u0648\u0627\u0635\u0644:
\u064A\u062A\u0635\u0644 \u0627\u0644\u0645\u0648\u0632\u0639 \u0628\u0627\u0644\u0632\u0628\u0648\u0646 \u0647\u0627\u062A\u0641\u064A\u0627\u064B \u0644\u062A\u0646\u0633\u064A\u0642 \u0633\u0627\u0639\u0629 \u0627\u0644\u062A\u0633\u0644\u064A\u0645 \u0641\u064A \u0627\u0644\u0639\u0646\u0648\u0627\u0646 \u0627\u0644\u0645\u062D\u062F\u062F. \u064A\u064F\u0631\u062C\u0649 \u0627\u0644\u062A\u0623\u0643\u062F \u0645\u0646 \u0635\u062D\u0629 \u0631\u0642\u0645 \u0627\u0644\u0647\u0627\u062A\u0641 \u0648\u0627\u0644\u0639\u0646\u0648\u0627\u0646 \u0644\u062A\u0641\u0627\u062F\u064A \u062A\u0623\u062E\u0631 \u0627\u0644\u062A\u0633\u0644\u064A\u0645.

4. \u062A\u0623\u062E\u0631 \u0627\u0644\u0634\u062D\u0646 \u0623\u0648 \u0627\u0644\u0625\u0644\u063A\u0627\u0621 \u0642\u0628\u0644 \u0627\u0644\u0625\u0631\u0633\u0627\u0644:
\u0637\u0628\u0642\u0627 \u0644\u0644\u0642\u0627\u0646\u0648\u0646 31-08\u060C \u064A\u062D\u0642 \u0644\u0644\u0632\u0628\u0648\u0646 \u062A\u062A\u0628\u0639 \u062D\u0627\u0644\u0629 \u0637\u0644\u0628\u0647 \u0648\u0625\u0644\u063A\u0627\u0624\u0647 \u0642\u0628\u0644 \u0634\u062D\u0646\u0647 \u0639\u0628\u0631 \u0635\u0641\u062D\u0629 "\u062A\u062A\u0628\u0639 \u0627\u0644\u0637\u0644\u0628"\u060C \u0643\u0645\u0627 \u064A\u062A\u0645 \u0625\u062E\u0637\u0627\u0631\u0647 \u0641\u0648\u0631\u0627\u064B \u0641\u064A \u062D\u0627\u0644 \u0623\u064A \u0637\u0627\u0631\u0626 \u064A\u0624\u062B\u0631 \u0639\u0644\u0649 \u0645\u0648\u0639\u062F \u0627\u0644\u062A\u0633\u0644\u064A\u0645.`,
        fr: `La pr\xE9sente politique r\xE9git l\u2019exp\xE9dition des commandes \xE0 travers le Royaume du Maroc conform\xE9ment \xE0 la loi n\xB0 31-08 :

1. Zone de couverture :
Les exp\xE9ditions sont assur\xE9es depuis Casablanca vers toutes les villes et r\xE9gions du Maroc figurant lors du passage de commande.

2. Frais et d\xE9lais de livraison :
Les tarifs de livraison, les seuils \xE9ventuels de gratuit\xE9 et les d\xE9lais estimatifs sont affich\xE9s de mani\xE8re transparente avant la confirmation finale, exclusivement selon la grille configur\xE9e pour chaque ville.

3. Modalit\xE9s de remise du colis :
Le livreur contacte le client par t\xE9l\xE9phone avant la livraison \xE0 l\u2019adresse indiqu\xE9e. V\xE9rifiez l\u2019exactitude de votre num\xE9ro et adresse pour faciliter la remise.

4. Suivi et annulation avant exp\xE9dition :
Vous pouvez suivre votre commande et l\u2019annuler avant son exp\xE9dition depuis la page \xAB Suivre une commande \xBB. En cas de retard exceptionnel, le client est inform\xE9 sans d\xE9lai.`,
        en: `This policy governs order dispatch across the Kingdom of Morocco in accordance with Moroccan Law No. 31-08:

1. Coverage Across Morocco:
Orders ship from Casablanca across Moroccan cities and regions listed in checkout.

2. Transparent Fees & Timeframes:
Delivery fees, free-shipping thresholds, and estimated windows are displayed explicitly at checkout based on each city's active shipping configuration\u2014with zero hidden charges.

3. Courier Delivery Coordination:
The courier contacts you by phone prior to delivery at your stated address. Orders not yet dispatched can be cancelled directly through the Track Order page.`
      }
    },
    {
      slug: "returns",
      kind: "legal",
      requiresLegalReview: false,
      updatedAt: now,
      title: {
        ar: "\u0633\u064A\u0627\u0633\u0629 \u0627\u0644\u0625\u0631\u062C\u0627\u0639 \u0648\u0627\u0644\u0627\u0633\u062A\u0628\u062F\u0627\u0644 \u0648\u0627\u0633\u062A\u0631\u062F\u0627\u062F \u0627\u0644\u0645\u0628\u0644\u063A",
        fr: "Politique de retour, \xE9change et remboursement",
        en: "Return, Exchange & Refund Policy"
      },
      content: {
        ar: `\u0637\u0628\u0642\u0627\u064B \u0644\u0623\u062D\u0643\u0627\u0645 \u0627\u0644\u0645\u0648\u0627\u062F 36 \u0625\u0644\u0649 40 \u0645\u0646 \u0627\u0644\u0642\u0627\u0646\u0648\u0646 \u0627\u0644\u0645\u063A\u0631\u0628\u064A \u0631\u0642\u0645 31-08 \u0627\u0644\u0645\u062A\u0639\u0644\u0642 \u0628\u062D\u0645\u0627\u064A\u0629 \u0627\u0644\u0645\u0633\u062A\u0647\u0644\u0643:

1. \u0645\u0647\u0644\u0629 \u0627\u0644\u062A\u0631\u0627\u062C\u0639 \u0627\u0644\u0642\u0627\u0646\u0648\u0646\u064A\u0629 (7 \u0623\u064A\u0627\u0645):
\u064A\u062A\u0645\u062A\u0639 \u0627\u0644\u0645\u0633\u062A\u0647\u0644\u0643 \u0628\u062D\u0642 \u0627\u0644\u062A\u0631\u0627\u062C\u0639 \u0623\u0648 \u0637\u0644\u0628 \u062A\u0628\u062F\u064A\u0644 \u0627\u0644\u0645\u0642\u0627\u0633 \u0623\u0648 \u0627\u0644\u0644\u0648\u0646 \u062F\u0627\u062E\u0644 \u0623\u062C\u0644 7 \u0623\u064A\u0627\u0645 \u0643\u0627\u0645\u0644\u0629 \u062A\u0628\u062A\u062F\u0626 \u0645\u0646 \u062A\u0627\u0631\u064A\u062E \u062A\u0633\u0644\u0645 \u0627\u0644\u0637\u0631\u062F \u0627\u0644\u0641\u0639\u0644\u064A.

2. \u0634\u0631\u0648\u0637 \u0642\u0628\u0648\u0644 \u0627\u0644\u0625\u0631\u062C\u0627\u0639 \u0623\u0648 \u0627\u0644\u062A\u0628\u062F\u064A\u0644:
\u0644\u0636\u0645\u0627\u0646 \u0627\u0644\u0646\u0638\u0627\u0641\u0629 \u0648\u0625\u0639\u0627\u062F\u0629 \u0627\u0644\u0639\u0631\u0636\u060C \u064A\u062C\u0628 \u0623\u0646 \u064A\u0643\u0648\u0646 \u0627\u0644\u0635\u0627\u0628\u0648 \u062C\u062F\u064A\u062F\u0627\u064B \u063A\u064A\u0631 \u0645\u0633\u062A\u0639\u0645\u0644 \u062E\u0627\u0631\u062C\u064A\u0627\u064B\u060C \u0648\u0646\u0638\u064A\u0641 \u0627\u0644\u0646\u0639\u0644\u060C \u0648\u0645\u062D\u0641\u0648\u0638\u0627\u064B \u0628\u062D\u0627\u0644\u062A\u0647 \u0627\u0644\u0623\u0635\u0644\u064A\u0629 \u0645\u0639 \u0627\u0644\u062A\u063A\u0644\u064A\u0641 \u0648\u0627\u0644\u0628\u0637\u0627\u0642\u0629 \u0627\u0644\u0645\u0631\u0641\u0642\u0629.

3. \u0639\u064A\u0628 \u0641\u064A \u0627\u0644\u062A\u0635\u0646\u064A\u0639 \u0623\u0648 \u062E\u0637\u0623 \u0641\u064A \u0627\u0644\u0637\u0644\u0628:
\u0625\u0630\u0627 \u0648\u0635\u0644\u0643\u0645 \u0645\u0642\u0627\u0633 \u0623\u0648 \u0644\u0648\u0646 \u063A\u064A\u0631 \u0627\u0644\u0645\u0637\u0644\u0648\u0628 \u0623\u0648 \u0645\u0646\u062A\u062C \u0628\u0647 \u0639\u064A\u0628 \u0638\u0627\u0647\u0631\u060C \u064A\u062A\u062D\u0645\u0644 \u0645\u062A\u062C\u0631 MIPS STORE \u0643\u0627\u0645\u0644 \u0645\u0635\u0627\u0631\u064A\u0641 \u0627\u0644\u0627\u0633\u062A\u0628\u062F\u0627\u0644 \u0623\u0648 \u0627\u0644\u0625\u0631\u062C\u0627\u0639 \u062F\u0648\u0646 \u0623\u064A \u062A\u0643\u0644\u0641\u0629 \u0639\u0644\u0649 \u0627\u0644\u0632\u0628\u0648\u0646. \u0623\u0645\u0627 \u0641\u064A \u062D\u0627\u0644\u0629 \u0627\u0644\u062A\u0628\u062F\u064A\u0644 \u0623\u0648 \u0627\u0644\u062A\u0631\u0627\u062C\u0639 \u0644\u0627\u062E\u062A\u064A\u0627\u0631 \u0634\u062E\u0635\u064A \u0645\u0639 \u0633\u0644\u0627\u0645\u0629 \u0627\u0644\u0645\u0646\u062A\u062C\u060C \u0641\u062A\u064F\u0637\u0628\u0642 \u062A\u0639\u0631\u064A\u0641\u0629 \u0627\u0644\u0625\u0631\u062C\u0627\u0639 \u0627\u0644\u0627\u0639\u062A\u064A\u0627\u062F\u064A\u0629 \u0627\u0644\u0645\u0639\u0644\u0646\u0629 \u0639\u0646\u062F \u0627\u0644\u062A\u0646\u0633\u064A\u0642.

4. \u0645\u0633\u0637\u0631\u0629 \u0627\u0644\u0637\u0644\u0628 \u0648\u0622\u062C\u0627\u0644 \u0627\u0644\u0627\u0633\u062A\u0631\u062F\u0627\u062F (\u0627\u0644\u0645\u0627\u062F\u0629 40):
\u0644\u0628\u062F\u0621 \u0637\u0644\u0628 \u0627\u0644\u0625\u0631\u062C\u0627\u0639 \u0623\u0648 \u0627\u0644\u062A\u0628\u062F\u064A\u0644\u060C \u064A\u064F\u0631\u062C\u0649 \u0645\u0631\u0627\u0633\u0644\u062A\u0646\u0627 \u0639\u0628\u0631 \u0648\u0627\u062A\u0633\u0627\u0628 (+212663368805) \u0623\u0648 \u0627\u0644\u0628\u0631\u064A\u062F \u0627\u0644\u0625\u0644\u0643\u062A\u0631\u0648\u0646\u064A (mipsstore.ma@gmail.com) \u0645\u0639 \u0631\u0642\u0645 \u0627\u0644\u0637\u0644\u0628 (MIPS-...). \u0639\u0646\u062F \u0627\u0644\u0645\u0648\u0627\u0641\u0642\u0629 \u0648\u0627\u0633\u062A\u0644\u0627\u0645 \u0627\u0644\u0645\u0646\u062A\u062C \u0648\u0641\u062D\u0635\u0647\u060C \u064A\u062A\u0645 \u0627\u0644\u0627\u0633\u062A\u0628\u062F\u0627\u0644 \u0641\u0648\u0631\u0627\u064B \u0623\u0648 \u0627\u0633\u062A\u0631\u062F\u0627\u062F \u0627\u0644\u0645\u0628\u0644\u063A \u0639\u0628\u0631 \u062A\u062D\u0648\u064A\u0644 \u0628\u0646\u0643\u064A \u0623\u0648 \u0648\u0633\u064A\u0644\u0629 \u0645\u062A\u0641\u0642 \u0639\u0644\u064A\u0647\u0627 \u062F\u0627\u062E\u0644 \u0627\u0644\u0623\u062C\u0644 \u0627\u0644\u0642\u0627\u0646\u0648\u0646\u064A \u0627\u0644\u0623\u0642\u0635\u0649 \u0627\u0644\u0645\u062D\u062F\u062F \u0641\u064A 15 \u064A\u0648\u0645\u0627\u064B.`,
        fr: `Conform\xE9ment aux articles 36 \xE0 40 de la loi marocaine n\xB0 31-08 relative \xE0 la protection du consommateur :

1. D\xE9lai l\xE9gal de r\xE9tractation (7 jours) :
Vous disposez d\u2019un d\xE9lai de 7 jours calendaires \xE0 compter de la date de r\xE9ception effective de votre commande pour demander un \xE9change de pointure/coloris ou un retour avec remboursement.

2. \xC9tat du produit retourn\xE9 :
Pour des raisons d\u2019hygi\xE8ne et de remise en stock, le sabot doit \xEAtre neuf, non port\xE9 \xE0 l\u2019ext\xE9rieur, sans trace d\u2019usure sur la semelle ni sur le su\xE8de, dans son emballage d\u2019origine.

3. D\xE9faut ou erreur de pr\xE9paration :
En cas de d\xE9faut de fabrication ou d\u2019erreur de r\xE9f\xE9rence/pointure imputable \xE0 MIPS STORE, les frais de retour et de r\xE9exp\xE9dition sont int\xE9gralement pris en charge par la boutique.

4. Proc\xE9dure et d\xE9lai de remboursement (Article 40) :
Contactez notre service client sur WhatsApp (+212663368805) ou par e-mail (mipsstore.ma@gmail.com) en indiquant votre num\xE9ro de commande. Apr\xE8s r\xE9ception et v\xE9rification du produit, l\u2019\xE9change ou le remboursement est effectu\xE9 dans le d\xE9lai l\xE9gal maximum de 15 jours.`,
        en: `In compliance with Articles 36\u201340 of Moroccan Consumer Protection Law No. 31-08:

1. Statutory 7-Day Withdrawal Right:
You have 7 calendar days from the date of delivery to request a size/color exchange or a return for refund.

2. Item Condition:
Returned clogs must be unworn outdoors, clean on both suede upper and sole, and returned in original packaging condition.

3. Defective or Incorrect Items:
If an item arrives damaged or differs from what you ordered, MIPS STORE covers all return/exchange delivery costs.

4. Refund Timing (Article 40):
Contact WhatsApp (+212663368805) or mipsstore.ma@gmail.com with your order number. Once inspected upon return, exchanges or refunds are completed within the statutory maximum of 15 days.`
      }
    },
    {
      slug: "payment",
      kind: "legal",
      requiresLegalReview: false,
      updatedAt: now,
      title: {
        ar: "\u0633\u064A\u0627\u0633\u0629 \u0627\u0644\u062F\u0641\u0639",
        fr: "Politique de paiement",
        en: "Payment Policy"
      },
      content: {
        ar: `1. \u0627\u0644\u0639\u0645\u0644\u0629 \u0627\u0644\u0645\u0639\u062A\u0645\u062F\u0629:
\u062A\u064F\u0639\u0631\u0636 \u0648\u062A\u064F\u0624\u062F\u0649 \u062C\u0645\u064A\u0639 \u0627\u0644\u0637\u0644\u0628\u0627\u062A \u0628\u0627\u0644\u062F\u0631\u0647\u0645 \u0627\u0644\u0645\u063A\u0631\u0628\u064A (MAD) \u0637\u0628\u0642\u0627\u064B \u0644\u0644\u0623\u0646\u0638\u0645\u0629 \u0627\u0644\u062A\u062C\u0627\u0631\u064A\u0629 \u0627\u0644\u0645\u0639\u0645\u0648\u0644 \u0628\u0647\u0627 \u0641\u064A \u0627\u0644\u0645\u063A\u0631\u0628.

2. \u0648\u0633\u064A\u0644\u0629 \u0627\u0644\u062F\u0641\u0639: \u0627\u0644\u062F\u0641\u0639 \u0646\u0642\u062F\u0627\u064B \u0639\u0646\u062F \u0627\u0644\u0627\u0633\u062A\u0644\u0627\u0645 (COD):
\u064A\u0639\u062A\u0645\u062F \u0645\u062A\u062C\u0631 MIPS STORE \u0646\u0638\u0627\u0645 \u0627\u0644\u062F\u0641\u0639 \u0646\u0642\u062F\u0627\u064B \u0639\u0646\u062F \u0627\u0644\u0627\u0633\u062A\u0644\u0627\u0645 \u0645\u0628\u0627\u0634\u0631\u0629 \u0644\u0644\u0645\u0648\u0632\u0639 \u0639\u0646\u062F \u062A\u0648\u0635\u064A\u0644 \u0637\u0644\u0628\u0643\u0645 \u0625\u0644\u0649 \u0639\u0646\u0648\u0627\u0646\u0643\u0645\u060C \u062F\u0648\u0646 \u0627\u0644\u062D\u0627\u062C\u0629 \u0644\u0625\u062F\u062E\u0627\u0644 \u0623\u064A \u0628\u064A\u0627\u0646\u0627\u062A \u0628\u0637\u0627\u0642\u0629 \u0628\u0646\u0643\u064A\u0629 \u0639\u0628\u0631 \u0627\u0644\u0625\u0646\u062A\u0631\u0646\u062A.

3. \u0634\u0641\u0627\u0641\u064A\u0629 \u0627\u0644\u0641\u0627\u062A\u0648\u0631\u0629:
\u064A\u0634\u0645\u0644 \u0627\u0644\u0645\u0628\u0644\u063A \u0627\u0644\u0625\u062C\u0645\u0627\u0644\u064A \u0627\u0644\u0646\u0647\u0627\u0626\u064A \u062B\u0645\u0646 \u0627\u0644\u0645\u0646\u062A\u0648\u062C (\u0628\u0639\u062F \u062E\u0635\u0645 \u0623\u064A \u0643\u0648\u062F \u062A\u062E\u0641\u064A\u0636 \u0645\u0641\u0639\u0644) \u0645\u0636\u0627\u0641\u0627\u064B \u0625\u0644\u064A\u0647 \u0648\u0627\u062C\u0628 \u0627\u0644\u062A\u0648\u0635\u064A\u0644 \u0627\u0644\u062E\u0627\u0635 \u0628\u0645\u062F\u064A\u0646\u062A\u0643\u0645 \u0643\u0645\u0627 \u064A\u0638\u0647\u0631 \u0628\u0648\u0636\u0648\u062D \u0641\u064A \u0645\u0644\u062E\u0635 \u0627\u0644\u0637\u0644\u0628 \u0642\u0628\u0644 \u0627\u0644\u062A\u0623\u0643\u064A\u062F \u0627\u0644\u0646\u0647\u0627\u0626\u064A\u060C \u0645\u0639 \u062A\u0632\u0648\u064A\u062F\u0643\u0645 \u0628\u0648\u0635\u0644 \u0648\u062A\u062A\u0628\u0639 \u0625\u0644\u0643\u062A\u0631\u0648\u0646\u064A \u0644\u0637\u0644\u0628\u0643\u0645 \u0648\u0641\u0642 \u0627\u0644\u0642\u0627\u0646\u0648\u0646 53-05.`,
        fr: `1. Devise officielle :
Tous les prix et paiements sont libell\xE9s en Dirhams marocains (MAD).

2. Paiement \xE0 la livraison (Cash on Delivery) :
MIPS STORE applique exclusivement le paiement en esp\xE8ces \xE0 la livraison (COD). Aucune donn\xE9e de carte bancaire n\u2019est demand\xE9e ni enregistr\xE9e sur le site : vous r\xE9glez le montant exact directement au livreur lors de la r\xE9ception du colis.

3. Transparence du montant :
Le total affich\xE9 avant validation inclut le prix des articles (apr\xE8s d\xE9duction d\u2019un \xE9ventuel code promo) et les frais de livraison configur\xE9s pour votre ville, sans frais cach\xE9s.`,
        en: `1. Official Currency:
All prices and transactions are denominated strictly in Moroccan Dirhams (MAD).

2. Cash on Delivery (COD):
MIPS STORE operates via Cash on Delivery\u2014no online bank card information is required or stored. Customers pay the exact confirmed total directly in cash upon delivery.

3. Complete Cost Transparency:
Your final total (product subtotal minus any valid promo code plus configured city shipping) is displayed clearly prior to confirmation.`
      }
    },
    {
      slug: "cookies",
      kind: "legal",
      requiresLegalReview: false,
      updatedAt: now,
      title: {
        ar: "\u0633\u064A\u0627\u0633\u0629 \u0645\u0644\u0641\u0627\u062A \u062A\u0639\u0631\u064A\u0641 \u0627\u0644\u0627\u0631\u062A\u0628\u0627\u0637",
        fr: "Politique de cookies",
        en: "Cookie & Local Storage Policy"
      },
      content: {
        ar: `\u064A\u0648\u0636\u062D \u0647\u0630\u0627 \u0627\u0644\u0625\u0634\u0639\u0627\u0631 \u0643\u064A\u0641\u064A\u0629 \u0627\u0633\u062A\u062E\u062F\u0627\u0645 \u0645\u062A\u062C\u0631 MIPS STORE \u0644\u062A\u0642\u0646\u064A\u0627\u062A \u0627\u0644\u062A\u062E\u0632\u064A\u0646 \u0641\u064A \u0627\u0644\u0645\u062A\u0635\u0641\u062D \u0637\u0628\u0642\u0627\u064B \u0644\u0645\u0642\u062A\u0636\u064A\u0627\u062A \u0627\u0644\u0642\u0627\u0646\u0648\u0646 \u0627\u0644\u0645\u063A\u0631\u0628\u064A \u0631\u0642\u0645 09-08 \u0627\u0644\u0645\u062A\u0639\u0644\u0642 \u0628\u062D\u0645\u0627\u064A\u0629 \u0627\u0644\u0645\u0639\u0637\u064A\u0627\u062A \u0627\u0644\u0634\u062E\u0635\u064A\u0629:

1. \u0627\u0644\u062A\u062E\u0632\u064A\u0646 \u0627\u0644\u062A\u0642\u0646\u064A \u0627\u0644\u0636\u0631\u0648\u0631\u064A \u0641\u0642\u0637:
\u064A\u0633\u062A\u062E\u062F\u0645 \u0627\u0644\u0645\u0648\u0642\u0639 \u0627\u0644\u062D\u062F \u0627\u0644\u0623\u062F\u0646\u0649 \u0645\u0646 \u0627\u0644\u062A\u062E\u0632\u064A\u0646 \u0627\u0644\u0636\u0631\u0648\u0631\u064A \u0641\u064A \u0645\u062A\u0635\u0641\u062D\u0643\u0645 (Session / Browser State) \u062D\u0635\u0631\u064A\u0627\u064B \u0644\u062D\u0641\u0638 \u0633\u0644\u0629 \u0627\u0644\u0645\u0634\u062A\u0631\u064A\u0627\u062A\u060C \u0642\u0627\u0626\u0645\u0629 \u0627\u0644\u0645\u0641\u0636\u0644\u0629\u060C \u0648\u062A\u0641\u0636\u064A\u0644 \u0627\u0644\u0644\u063A\u0629 \u0627\u0644\u0645\u062E\u062A\u0627\u0631\u0629 (\u0627\u0644\u0639\u0631\u0628\u064A\u0629 / \u0627\u0644\u0641\u0631\u0646\u0633\u064A\u0629 / \u0627\u0644\u0625\u0646\u062C\u0644\u064A\u0632\u064A\u0629) \u0623\u062B\u0646\u0627\u0621 \u062A\u0635\u0641\u062D\u0643\u0645.

2. \u0627\u0646\u0639\u062F\u0627\u0645 \u0645\u0644\u0641\u0627\u062A \u0627\u0644\u062A\u062A\u0628\u0639 \u0627\u0644\u0625\u0639\u0644\u0627\u0646\u064A:
\u0644\u0627 \u0646\u0633\u062A\u062E\u062F\u0645 \u0623\u064A \u0645\u0644\u0641\u0627\u062A \u062A\u0639\u0631\u064A\u0641 \u0627\u0631\u062A\u0628\u0627\u0637 \u0625\u0639\u0644\u0627\u0646\u064A\u0629 \u0623\u0648 \u0628\u0631\u0627\u0645\u062C \u062A\u062A\u0628\u0639 \u0644\u0637\u0631\u0641 \u062B\u0627\u0644\u062B \u0644\u0628\u064A\u0639 \u0623\u0648 \u062A\u062D\u0644\u064A\u0644 \u0628\u064A\u0627\u0646\u0627\u062A \u0627\u0644\u062A\u0635\u0641\u062D \u062E\u0627\u0631\u062C \u0646\u0637\u0627\u0642 \u0627\u0644\u0645\u062A\u062C\u0631 \u062F\u0648\u0646 \u0645\u0648\u0627\u0641\u0642\u062A\u0643\u0645 \u0627\u0644\u0635\u0631\u064A\u062D\u0629.

3. \u0627\u0644\u062A\u062D\u0643\u0645 \u0641\u064A \u0627\u0644\u0625\u0639\u062F\u0627\u062F\u0627\u062A:
\u064A\u0645\u0643\u0646\u0643\u0645 \u0641\u064A \u0623\u064A \u0648\u0642\u062A \u0645\u0633\u062D \u0628\u064A\u0627\u0646\u0627\u062A \u0627\u0644\u062A\u0635\u0641\u062D \u0623\u0648 \u062A\u0639\u0637\u064A\u0644 \u0645\u0644\u0641\u0627\u062A \u0627\u0644\u0627\u0631\u062A\u0628\u0627\u0637 \u0645\u0646 \u0625\u0639\u062F\u0627\u062F\u0627\u062A \u0645\u062A\u0635\u0641\u062D\u0643\u0645\u060C \u0645\u0639 \u0627\u0644\u0639\u0644\u0645 \u0623\u0646 \u0630\u0644\u0643 \u0642\u062F \u064A\u0639\u064A\u062F \u0636\u0628\u0637 \u0633\u0644\u0629 \u0627\u0644\u0645\u0634\u062A\u0631\u064A\u0627\u062A \u0623\u0648 \u0627\u0644\u0644\u063A\u0629 \u0627\u0644\u0645\u062E\u062A\u0627\u0631\u0629.`,
        fr: `La pr\xE9sente politique explique l\u2019utilisation des traceurs et du stockage navigateur sur MIPS STORE conform\xE9ment \xE0 la loi marocaine n\xB0 09-08 :

1. Stockage strictement essentiel :
La boutique utilise uniquement des donn\xE9es techniques n\xE9cessaires au bon fonctionnement du site : conservation de votre panier, liste d\u2019envies et langue choisie (AR / FR / EN) pendant votre session.

2. Aucun suivi publicitaire tiers :
Aucun cookie publicitaire ni traceur commercial tiers n\u2019est d\xE9pos\xE9 sans votre consentement pr\xE9alable.

3. Gestion par l\u2019utilisateur :
Vous pouvez \xE0 tout moment supprimer ou bloquer les cookies depuis les param\xE8tres de votre navigateur (ce qui peut r\xE9initialiser votre panier en cours).`,
        en: `This notice describes how MIPS STORE uses browser storage under Moroccan Law No. 09-08:

1. Strictly Essential Storage Only:
We use minimal technical browser storage solely to preserve your active shopping bag, wishlist items, and chosen language (AR / FR / EN) during navigation.

2. Zero Third-Party Ad Tracking:
No third-party advertising trackers or cross-site profiling cookies are active without explicit user consent.

3. User Control:
You may clear or restrict browser storage anytime in browser settings, though clearing session data will reset your active bag.`
      }
    },
    {
      slug: "about",
      kind: "info",
      requiresLegalReview: false,
      updatedAt: now,
      title: {
        ar: "\u0639\u0646 \u0645\u062A\u062C\u0631 MIPS STORE",
        fr: "\xC0 propos de MIPS STORE",
        en: "About MIPS STORE"
      },
      content: {
        ar: "MIPS STORE \u0639\u0644\u0627\u0645\u0629 \u0645\u062A\u062E\u0635\u0635\u0629 \u0641\u064A \u0627\u0644\u0623\u062D\u0630\u064A\u0629 \u0648\u0627\u0644\u0635\u0627\u0628\u0648 \u0627\u0644\u0645\u0631\u064A\u062D \u0628\u0627\u0644\u0645\u063A\u0631\u0628\u060C \u062A\u062C\u0645\u0639 \u0628\u064A\u0646 \u062C\u0644\u062F \u0627\u0644\u0633\u0648\u064A\u062F \u0627\u0644\u0637\u0628\u064A\u0639\u064A\u060C \u0646\u0639\u0644 \u0627\u0644\u0641\u0644\u064A\u0646 \u0627\u0644\u0645\u0631\u064A\u062D\u060C \u0648\u0627\u0644\u062E\u064A\u0627\u0637\u0629 \u0627\u0644\u0645\u062A\u0642\u0646\u0629 \u0639\u0644\u0649 \u0643\u0627\u0645\u0644 \u0627\u0644\u0645\u062D\u064A\u0637.",
        fr: "MIPS STORE est une marque marocaine d\xE9di\xE9e aux sabots de confort, alliant cuir su\xE8de souple, semelle en li\xE8ge anatomique et couture p\xE9rim\xE9trique soign\xE9e.",
        en: "MIPS STORE is a Moroccan footwear brand dedicated to everyday comfort clogs crafted with genuine suede, ergonomic natural cork, and full perimeter stitching."
      }
    },
    {
      slug: "faq",
      kind: "info",
      requiresLegalReview: false,
      updatedAt: now,
      title: {
        ar: "\u0627\u0644\u0623\u0633\u0626\u0644\u0629 \u0627\u0644\u0634\u0627\u0626\u0639\u0629",
        fr: "Questions fr\xE9quentes",
        en: "Frequently Asked Questions"
      },
      content: {
        ar: "\u2022 \u0647\u0644 \u0627\u0644\u0635\u0627\u0628\u0648 \u0645\u062E\u064A\u0637 \u0623\u0645 \u0645\u0644\u0635\u0642 \u0641\u0642\u0637\u061F \u0627\u0644\u0635\u0627\u0628\u0648 \u0645\u062E\u064A\u0637 \u0628\u0627\u0644\u0643\u0627\u0645\u0644 \u062D\u0648\u0644 \u0627\u0644\u0646\u0639\u0644.\n\u2022 \u0643\u064A\u0641 \u0623\u0624\u062F\u064A \u062B\u0645\u0646 \u0627\u0644\u0637\u0644\u0628\u061F \u0627\u0644\u062F\u0641\u0639 \u0639\u0646\u062F \u0627\u0644\u0627\u0633\u062A\u0644\u0627\u0645 \u0628\u0627\u0644\u062F\u0631\u0647\u0645 \u0627\u0644\u0645\u063A\u0631\u0628\u064A.\n\u2022 \u0643\u064A\u0641 \u0623\u062E\u062A\u0627\u0631 \u0627\u0644\u0645\u0642\u0627\u0633\u061F \u0631\u0627\u062C\u0639 \u062F\u0644\u064A\u0644 \u0627\u0644\u0645\u0642\u0627\u0633\u0627\u062A \u0623\u0648 \u062A\u0648\u0627\u0635\u0644 \u0645\u0639\u0646\u0627 \u0639\u0628\u0631 \u0648\u0627\u062A\u0633\u0627\u0628.",
        fr: "\u2022 Le sabot est-il cousu ? Oui, la semelle b\xE9n\xE9ficie d\u2019une couture int\xE9grale sur tout le pourtour.\n\u2022 Comment payer ? Paiement en esp\xE8ces \xE0 la livraison en MAD.\n\u2022 Comment choisir la pointure ? Consultez notre guide des pointures ou contactez-nous sur WhatsApp.",
        en: "\u2022 Is the sole stitched or only glued? Every pair features 360-degree stitched construction.\n\u2022 How do I pay? Cash on Delivery in Moroccan Dirhams (MAD).\n\u2022 Need help sizing? Check our Size Guide or message us on WhatsApp."
      }
    }
  ];
}
function createDefaultCoupons() {
  return [
    {
      id: "coupon-welcome",
      code: "MIPS10",
      type: "percent",
      value: 10,
      minOrderMad: 220,
      active: true
    }
  ];
}
function createDefaultReviews() {
  return [
    {
      id: "rev-1",
      colorKey: "beige",
      authorName: "\u0633\u0644\u0645\u0649 \u0628.",
      rating: 5,
      comment: "\u0645\u0631\u064A\u062D \u062C\u062F\u0627\u064B \u0641\u0627\u0644\u0644\u0628\u0633\u0629 \u0648\u0627\u0644\u062E\u064A\u0627\u0637\u0629 \u062F\u064A\u0627\u0644\u0648 \u0646\u0642\u064A\u0629 \u0648\u0645\u062A\u064A\u0646\u0629. \u0627\u0644\u0644\u0648\u0646 \u0627\u0644\u0628\u064A\u062C \u062C\u0627 \u0632\u0648\u064A\u0646 \u0628\u0632\u0627\u0641.",
      approved: true,
      createdAt: "2026-12-01T14:20:00.000Z"
    },
    {
      id: "rev-2",
      colorKey: "black",
      authorName: "Karim M.",
      rating: 5,
      comment: "Tr\xE8s bonne qualit\xE9 de su\xE8de et semelle en li\xE8ge confortable pour travailler toute la journ\xE9e.",
      approved: true,
      createdAt: "2026-12-03T10:15:00.000Z"
    },
    {
      id: "rev-3",
      colorKey: "olive",
      authorName: "Yasmine E.",
      rating: 5,
      comment: "Love the earthy olive color and stitched sole. Sizing 40 fit accurately.",
      approved: true,
      createdAt: "2026-12-05T16:40:00.000Z"
    }
  ];
}
function createDefaultContact() {
  return {
    brandName: "MIPS STORE",
    phone: "+212 6 63 36 88 05",
    whatsapp: "+212663368805",
    email: "mipsstore.ma@gmail.com",
    instagram: "https://www.instagram.com/mipsstore/",
    tiktok: "https://www.tiktok.com/@mipsstore.ma",
    address: {
      ar: "\u0627\u0644\u062F\u0627\u0631 \u0627\u0644\u0628\u064A\u0636\u0627\u0621\u060C \u0627\u0644\u0645\u063A\u0631\u0628",
      fr: "Casablanca, Maroc",
      en: "Casablanca, Morocco"
    },
    hours: {
      ar: "\u0627\u0644\u0625\u062B\u0646\u064A\u0646 - \u0627\u0644\u0633\u0628\u062A: 09:30 \u0625\u0644\u0649 20:00",
      fr: "Lun - Sam : 09h30 - 20h00",
      en: "Mon - Sat: 09:30 - 20:00"
    },
    announcements: [
      {
        ar: "\u0627\u0644\u062F\u0641\u0639 \u0639\u0646\u062F \u0627\u0644\u0627\u0633\u062A\u0644\u0627\u0645 \u0628\u0627\u0644\u062F\u0631\u0647\u0645 \u0627\u0644\u0645\u063A\u0631\u0628\u064A \xB7 \u062E\u064A\u0627\u0637\u0629 \u0645\u062A\u0642\u0646\u0629 360\xB0",
        fr: "Paiement \xE0 la livraison en MAD \xB7 Couture p\xE9rim\xE9trique 360\xB0",
        en: "Cash on Delivery in MAD \xB7 360\xB0 Perimeter Stitched Suede Clogs"
      },
      {
        ar: "\u0643\u0648\u062F \u0627\u0644\u062E\u0635\u0645 MIPS10 \u064A\u0645\u0646\u062D\u0643 \u062A\u062E\u0641\u064A\u0636 10% \xB7 \u062A\u0648\u0627\u0635\u0644 \u0645\u0639\u0646\u0627 \u0639\u0628\u0631 \u0648\u0627\u062A\u0633\u0627\u0628 +212663368805",
        fr: "Code promo MIPS10 : -10% sur votre commande \xB7 WhatsApp +212663368805",
        en: "Use code MIPS10 for 10% off \xB7 WhatsApp support +212663368805"
      }
    ]
  };
}
function createDefaultSeo() {
  return {
    metaTitle: {
      ar: "MIPS STORE \u2014 \u0635\u0627\u0628\u0648 \u0637\u0628\u064A\u0639\u064A \u0648\u0645\u0631\u064A\u062D | \u0627\u0644\u062F\u0641\u0639 \u0639\u0646\u062F \u0627\u0644\u0627\u0633\u062A\u0644\u0627\u0645 \u0628\u0627\u0644\u0645\u063A\u0631\u0628",
      fr: "MIPS STORE \u2014 Sabots en Su\xE8de & Li\xE8ge au Maroc | Paiement \xE0 la livraison",
      en: "MIPS STORE \u2014 Genuine Suede & Cork Clogs in Morocco | Cash on Delivery"
    },
    metaDescription: {
      ar: "\u0627\u0643\u062A\u0634\u0641 \u062A\u0634\u0643\u064A\u0644\u0629 \u0635\u0627\u0628\u0648 MIPS STORE \u0628\u0627\u0644\u062C\u0644\u062F \u0627\u0644\u0637\u0628\u064A\u0639\u064A \u0648\u0627\u0644\u0641\u0644\u064A\u0646 \u0648\u062E\u064A\u0627\u0637\u0629 360\xB0. \u062A\u0648\u0635\u064A\u0644 \u0644\u062C\u0645\u064A\u0639 \u0645\u062F\u0646 \u0627\u0644\u0645\u063A\u0631\u0628 \u0648\u0627\u0644\u062F\u0641\u0639 \u0639\u0646\u062F \u0627\u0644\u0627\u0633\u062A\u0644\u0627\u0645 \u0628\u0627\u0644\u062F\u0631\u0647\u0645 \u0627\u0644\u0645\u063A\u0631\u0628\u064A.",
      fr: "D\xE9couvrez les sabots MIPS STORE en su\xE8de v\xE9ritable et li\xE8ge anatomique. 5 coloris signature, livraison au Maroc et paiement \xE0 la livraison en MAD.",
      en: "Shop MIPS STORE genuine suede & cork clogs with full perimeter stitching. Five signature shades with Cash on Delivery across Morocco."
    },
    keywords: "MIPS STORE, sabot maroc, sabot suede, clogs morocco, \u0635\u0627\u0628\u0648 \u0637\u0628\u064A, \u0635\u0627\u0628\u0648 \u062C\u0644\u062F",
    ogImage: "/assets/editorial/hero-duo-architectural.jpg"
  };
}
function createDefaultGeneral() {
  return {
    storeName: "MIPS STORE",
    currency: "MAD",
    codEnabled: true,
    guestCheckoutEnabled: true,
    reviewsAutoApprove: true,
    floatingWhatsappEnabled: true
  };
}
function createDefaultDesign() {
  return {
    logo: {
      emblemUrl: "/assets/logo-emblem-transparent.png",
      fullLightUrl: "/assets/logo-full-transparent.png",
      fullDarkUrl: "/assets/logo-full-dark-transparent.png",
      headerHeightPx: 40,
      showWordmarkInHeader: true,
      tagline: "Step Into Your Style"
    },
    theme: {
      presetId: "sand-editorial",
      canvasBg: "#FAF8F1",
      surfaceBg: "#F3EFE2",
      inkColor: "#141413",
      darkBg: "#141413",
      borderColor: "#E6DFCE",
      accentColor: "#D9C7A8",
      buttonRadius: "pill"
    },
    sections: ALL_HOME_SECTION_IDS.map((id) => ({ id, enabled: true })),
    copy: {}
  };
}
function createInitialStoreState() {
  return {
    product: {
      id: "mips-sabo-classic",
      slug: "mips-suede-cork-clog",
      title: {
        ar: "\u0635\u0627\u0628\u0648 MIPS \u0628\u0627\u0644\u062C\u0644\u062F \u0627\u0644\u0637\u0628\u064A\u0639\u064A \u0648\u0627\u0644\u0641\u0644\u064A\u0646",
        fr: "Sabot MIPS en Su\xE8de & Li\xE8ge",
        en: "MIPS Genuine Suede & Cork Clog"
      },
      subtitle: {
        ar: "\u0645\u062E\u064A\u0637 \u0645\u0646 \u0627\u0644\u062C\u0646\u0627\u0628 \u0628\u0627\u0644\u0643\u0627\u0645\u0644 \xB7 \u0631\u0627\u062D\u0629 \u0637\u0628\u064A\u0629 \u064A\u0648\u0645\u064A\u0629",
        fr: "Cousu tout autour \xB7 Confort ergonomique au quotidien",
        en: "360\xB0 Perimeter Stitched \xB7 Everyday Cork Comfort"
      },
      description: {
        ar: "\u0635\u0627\u0628\u0648 MIPS STORE \u0645\u0635\u0646\u0648\u0639 \u0645\u0646 \u062C\u0644\u062F \u0627\u0644\u0633\u0648\u064A\u062F \u0627\u0644\u0637\u0628\u064A\u0639\u064A \u0627\u0644\u0646\u0627\u0639\u0645 \u0645\u0639 \u0646\u0639\u0644 \u0641\u0644\u064A\u0646 \u0637\u0628\u064A\u0639\u064A \u064A\u0623\u062E\u0630 \u0634\u0643\u0644 \u0627\u0644\u0642\u062F\u0645 \u0648\u0625\u0628\u0632\u064A\u0645 \u0645\u0639\u062F\u0646\u064A \u0642\u0627\u0628\u0644 \u0644\u0644\u062A\u0639\u062F\u064A\u0644. \u0645\u062E\u064A\u0637 \u0628\u062F\u0642\u0629 \u0639\u0644\u0649 \u0643\u0627\u0645\u0644 \u0627\u0644\u0645\u062D\u064A\u0637 \u0644\u0636\u0645\u0627\u0646 \u0645\u062A\u0627\u0646\u0629 \u0639\u0627\u0644\u064A\u0629 \u0641\u064A \u0627\u0644\u0627\u0633\u062A\u0639\u0645\u0627\u0644 \u0627\u0644\u064A\u0648\u0645\u064A.",
        fr: "Le sabot MIPS STORE associe un cuir su\xE8de souple, une semelle anatomique en li\xE8ge naturel et une boucle m\xE9tallique r\xE9glable. Sa couture int\xE9grale autour de la semelle garantit une tenue durable jour apr\xE8s jour.",
        en: "The MIPS STORE clog pairs supple genuine suede with an ergonomic natural cork footbed and brushed metal buckle. Finished with full 360-degree perimeter stitching for dependable daily durability."
      },
      priceMad: 220,
      compareAtMad: 280,
      maxOrderQty: 5,
      sizes: ["40", "41", "42", "43", "44"],
      sizeGuide: [
        { eu: "40", cm: "25.5" },
        { eu: "41", cm: "26.2" },
        { eu: "42", cm: "26.8" },
        { eu: "43", cm: "27.5" },
        { eu: "44", cm: "28.2" }
      ],
      colors: [
        {
          key: "beige",
          hex: "#CBB89D",
          name: { ar: "\u0628\u064A\u062C", fr: "Beige", en: "Beige" },
          category: "neutral",
          collectionTag: "featured",
          enabled: true,
          images: [
            {
              url: "/assets/real-studio/beige-sides.jpg",
              label: {
                ar: "\u0648\u0627\u062C\u0647\u0629 \u0627\u0644\u0632\u0648\u062C (\u064A\u0645\u064A\u0646 \u0648\u064A\u0633\u0627\u0631)",
                fr: "Vue paire (Gauche & Droite)",
                en: "Pair view (Left & Right sides)"
              },
              cropPreset: "full"
            },
            {
              url: "/assets/aistudio/Sabot_beige_en_studio_avec_d_tails_en_li_ge-5_45593b2b.png",
              label: { ar: "\u0627\u0644\u062C\u0627\u0646\u0628 \u0627\u0644\u0623\u064A\u0645\u0646 \u2014 \u0627\u0644\u0632\u0631 \u0627\u0644\u0646\u062D\u0627\u0633\u064A", fr: "C\xF4t\xE9 droit \u2014 Bouton laiton", en: "Right side \u2014 Brass stud" },
              cropPreset: "full"
            },
            {
              url: "/assets/aistudio/detail-buckle_d6b3badc.webp",
              label: { ar: "\u062A\u0641\u0627\u0635\u064A\u0644 \u0627\u0644\u0625\u0628\u0632\u064A\u0645 \u0648\u0627\u0644\u062C\u0644\u062F", fr: "D\xE9tail boucle & su\xE8de", en: "Buckle & suede macro" },
              cropPreset: "full"
            },
            {
              url: "/assets/aistudio/Sabot_beige_en_studio_avec_d_tails_en_li_ge-5_45593b2b.png",
              label: { ar: "\u0627\u0644\u062C\u0627\u0646\u0628 \u0627\u0644\u0623\u064A\u0633\u0631 (\u0645\u0639\u0643\u0648\u0633)", fr: "Profil gauche (miroir)", en: "Left facing profile (mirrored)" },
              cropPreset: "mirror"
            },
            {
              url: "/assets/aistudio/WhatsApp_Image_45-12-06_at_15.29.59_4cf3770e.jpeg",
              label: { ar: "\u0635\u0648\u0631\u0629 \u062D\u0642\u064A\u0642\u064A\u0629 \u0628\u0627\u0644\u064A\u062F", fr: "Photo r\xE9elle en main", en: "Authentic in-hand photo" },
              cropPreset: "full"
            }
          ],
          stockBySize: { "40": 8, "41": 12, "42": 9, "43": 7, "44": 5 }
        },
        {
          key: "black",
          hex: "#161616",
          name: { ar: "\u0643\u062D\u0644", fr: "Noir", en: "Black" },
          category: "classic",
          collectionTag: "new-arrival",
          enabled: true,
          images: [
            {
              url: "/assets/real-studio/black-sides.jpg",
              label: {
                ar: "\u0648\u0627\u062C\u0647\u0629 \u0627\u0644\u0632\u0648\u062C (\u064A\u0645\u064A\u0646 \u0648\u064A\u0633\u0627\u0631)",
                fr: "Vue paire (Gauche & Droite)",
                en: "Pair view (Left & Right sides)"
              },
              cropPreset: "full"
            },
            {
              url: "/assets/aistudio/Sabot_noir_en_su_de__d_tails_en_li_ge-1_35ca87ac.png",
              label: { ar: "\u0627\u0644\u062C\u0627\u0646\u0628 \u0627\u0644\u0623\u064A\u0645\u0646 \u2014 \u0627\u0644\u0632\u0631 \u0627\u0644\u0646\u062D\u0627\u0633\u064A", fr: "C\xF4t\xE9 droit \u2014 Stud & couture", en: "Right side \u2014 Brass stud" },
              cropPreset: "full"
            },
            {
              url: "/assets/aistudio/Sabot_noir_en_daim___boucle_m_tallis_e_38677ec7.png",
              label: { ar: "\u0627\u0644\u062C\u0627\u0646\u0628 \u0627\u0644\u0623\u064A\u0633\u0631 \u2014 \u0627\u0644\u0625\u0628\u0632\u064A\u0645", fr: "C\xF4t\xE9 gauche \u2014 Boucle m\xE9tal", en: "Left side \u2014 Metal buckle" },
              cropPreset: "full"
            },
            {
              url: "/assets/aistudio/Sabot_noir_en_su_de__d_tails_en_li_ge-1_35ca87ac.png",
              label: { ar: "\u0627\u0644\u062C\u0627\u0646\u0628 \u0627\u0644\u0623\u064A\u0633\u0631 (\u0645\u0639\u0643\u0648\u0633)", fr: "Profil gauche (miroir)", en: "Left facing profile (mirrored)" },
              cropPreset: "mirror"
            },
            {
              url: "/assets/aistudio/Matte_black_suede_clog_close-up_f56a4168.png",
              label: { ar: "\u0635\u0648\u0631\u0629 \u062D\u0642\u064A\u0642\u064A\u0629 \u0628\u0627\u0644\u064A\u062F", fr: "Photo r\xE9elle en main", en: "Authentic in-hand photo" },
              cropPreset: "full"
            }
          ],
          stockBySize: { "40": 7, "41": 10, "42": 9, "43": 6, "44": 4 }
        },
        {
          key: "brown",
          hex: "#7A4928",
          name: { ar: "\u0628\u0646\u064A", fr: "Marron", en: "Brown" },
          category: "earth",
          collectionTag: "signature",
          enabled: true,
          images: [
            {
              url: "/assets/real-studio/brown-sides.jpg",
              label: {
                ar: "\u0648\u0627\u062C\u0647\u0629 \u0627\u0644\u0632\u0648\u062C (\u064A\u0645\u064A\u0646 \u0648\u064A\u0633\u0627\u0631)",
                fr: "Vue paire (Gauche & Droite)",
                en: "Pair view (Left & Right sides)"
              },
              cropPreset: "full"
            },
            {
              url: "/assets/aistudio/Sabot_en_daim_brun__vue_rapproch_e-4_8ac58671.png",
              label: { ar: "\u0627\u0644\u062C\u0627\u0646\u0628 \u0627\u0644\u0623\u064A\u0645\u0646 \u2014 \u0627\u0644\u0633\u062A\u0648\u062F\u064A\u0648", fr: "C\xF4t\xE9 droit \u2014 Vue studio", en: "Right side \u2014 Studio view" },
              cropPreset: "full"
            },
            {
              url: "/assets/aistudio/Sabot_en_daim_brun___semelle_li_ge_30ee8a19.png",
              label: { ar: "\u0627\u0644\u062C\u0627\u0646\u0628 \u0627\u0644\u0623\u064A\u0633\u0631 \u2014 \u0627\u0644\u0625\u0628\u0632\u064A\u0645", fr: "C\xF4t\xE9 gauche \u2014 Boucle", en: "Left side \u2014 Buckle detail" },
              cropPreset: "full"
            },
            {
              url: "/assets/aistudio/Sabot_en_daim_brun__vue_rapproch_e-4_8ac58671.png",
              label: { ar: "\u0627\u0644\u062C\u0627\u0646\u0628 \u0627\u0644\u0623\u064A\u0633\u0631 (\u0645\u0639\u0643\u0648\u0633)", fr: "Profil gauche (miroir)", en: "Left facing profile (mirrored)" },
              cropPreset: "mirror"
            },
            {
              url: "/assets/aistudio/WhatsApp_Image_2026-12-06_at_15.29.58_c681a336.jpeg",
              label: { ar: "\u0635\u0648\u0631\u0629 \u062D\u0642\u064A\u0642\u064A\u0629 \u0628\u0627\u0644\u064A\u062F", fr: "Photo r\xE9elle en main", en: "Authentic in-hand photo" },
              cropPreset: "full"
            }
          ],
          stockBySize: { "40": 5, "41": 8, "42": 7, "43": 4, "44": 0 }
        },
        {
          key: "grey",
          hex: "#8C8B87",
          name: { ar: "\u0631\u0645\u0627\u062F\u064A", fr: "Gris", en: "Grey" },
          category: "neutral",
          collectionTag: "signature",
          enabled: true,
          images: [
            {
              url: "/assets/real-studio/grey-sides.jpg",
              label: {
                ar: "\u0648\u0627\u062C\u0647\u0629 \u0627\u0644\u0632\u0648\u062C (\u064A\u0645\u064A\u0646 \u0648\u064A\u0633\u0627\u0631)",
                fr: "Vue paire (Gauche & Droite)",
                en: "Pair view (Left & Right sides)"
              },
              cropPreset: "full"
            },
            {
              url: "/assets/aistudio/Sabot_Birkenstock_en_daim_gris-3_bd16f0d6.png",
              label: { ar: "\u0627\u0644\u062C\u0627\u0646\u0628 \u0627\u0644\u0623\u064A\u0645\u0646 \u2014 \u0627\u0644\u0633\u062A\u0648\u062F\u064A\u0648", fr: "C\xF4t\xE9 droit \u2014 Vue studio", en: "Right side \u2014 Studio view" },
              cropPreset: "full"
            },
            {
              url: "/assets/aistudio/Sabot_gris_en_su_de_Birkenstock_dda4a0a4.png",
              label: { ar: "\u0627\u0644\u062C\u0627\u0646\u0628 \u0627\u0644\u0623\u064A\u0633\u0631 \u2014 \u0627\u0644\u0625\u0628\u0632\u064A\u0645", fr: "C\xF4t\xE9 gauche \u2014 Boucle", en: "Left side \u2014 Buckle detail" },
              cropPreset: "full"
            },
            {
              url: "/assets/aistudio/Sabot_Birkenstock_en_daim_gris-3_bd16f0d6.png",
              label: { ar: "\u0627\u0644\u062C\u0627\u0646\u0628 \u0627\u0644\u0623\u064A\u0633\u0631 (\u0645\u0639\u0643\u0648\u0633)", fr: "Profil gauche (miroir)", en: "Left facing profile (mirrored)" },
              cropPreset: "mirror"
            },
            {
              url: "/assets/aistudio/u_603a9db3.jpeg",
              label: { ar: "\u0635\u0648\u0631\u0629 \u062D\u0642\u064A\u0642\u064A\u0629 \u0628\u0627\u0644\u064A\u062F", fr: "Photo r\xE9elle en main", en: "Authentic in-hand photo" },
              cropPreset: "full"
            }
          ],
          stockBySize: { "40": 0, "41": 6, "42": 8, "43": 5, "44": 3 }
        },
        {
          key: "olive",
          hex: "#596139",
          name: { ar: "\u0632\u064A\u062A\u0648\u0646\u064A", fr: "Olive", en: "Olive" },
          category: "earth",
          collectionTag: "new-arrival",
          enabled: true,
          images: [
            {
              url: "/assets/real-studio/olive-sides.jpg",
              label: {
                ar: "\u0648\u0627\u062C\u0647\u0629 \u0627\u0644\u0632\u0648\u062C (\u064A\u0645\u064A\u0646 \u0648\u064A\u0633\u0627\u0631)",
                fr: "Vue paire (Gauche & Droite)",
                en: "Pair view (Left & Right sides)"
              },
              cropPreset: "full"
            },
            {
              url: "/assets/aistudio/Sabot_en_daim_vert_olive__vue_studio-2_e52202d7.png",
              label: { ar: "\u0627\u0644\u062C\u0627\u0646\u0628 \u0627\u0644\u0623\u064A\u0645\u0646 \u2014 \u0627\u0644\u0633\u062A\u0648\u062F\u064A\u0648", fr: "C\xF4t\xE9 droit \u2014 Vue studio", en: "Right side \u2014 Studio view" },
              cropPreset: "full"
            },
            {
              url: "/assets/aistudio/Sabot_olive_en_su_de_Buckle_en_laiton_antique_9d11eb45.png",
              label: { ar: "\u0627\u0644\u062C\u0627\u0646\u0628 \u0627\u0644\u0623\u064A\u0633\u0631 \u2014 \u0627\u0644\u0625\u0628\u0632\u064A\u0645", fr: "C\xF4t\xE9 gauche \u2014 Boucle laiton", en: "Left side \u2014 Brass buckle" },
              cropPreset: "full"
            },
            {
              url: "/assets/aistudio/Sabot_en_daim_vert_olive__vue_studio-2_e52202d7.png",
              label: { ar: "\u0627\u0644\u062C\u0627\u0646\u0628 \u0627\u0644\u0623\u064A\u0633\u0631 (\u0645\u0639\u0643\u0648\u0633)", fr: "Profil gauche (miroir)", en: "Left facing profile (mirrored)" },
              cropPreset: "mirror"
            },
            {
              url: "/assets/aistudio/2_b5233ee3.jpeg",
              label: { ar: "\u0635\u0648\u0631\u0629 \u062D\u0642\u064A\u0642\u064A\u0629 \u0628\u0627\u0644\u064A\u062F", fr: "Photo r\xE9elle en main", en: "Authentic in-hand photo" },
              cropPreset: "full"
            }
          ],
          stockBySize: { "40": 3, "41": 7, "42": 5, "43": 0, "44": 4 }
        }
      ]
    },
    categories: createDefaultCategories(),
    slides: createDefaultSlides(),
    video: {
      enabled: true,
      title: {
        ar: "\u0634\u0627\u0647\u062F \u0627\u0644\u0635\u0627\u0628\u0648 \u0627\u0644\u062D\u0642\u064A\u0642\u064A \u0648\u062A\u0641\u0627\u0635\u064A\u0644 \u0627\u0644\u062E\u064A\u0627\u0637\u0629 \u0641\u064A \u0627\u0644\u0641\u064A\u062F\u064A\u0648",
        fr: "D\xE9couvrez nos vrais sabots film\xE9s sous tous les angles",
        en: "Watch Our Real Clogs & 360\xB0 Stitching Up Close"
      },
      subtitle: {
        ar: "\u0645\u0642\u0627\u0637\u0639 \u062D\u0642\u064A\u0642\u064A\u0629 \u0628\u0627\u0644\u064A\u062F \u062A\u0638\u0647\u0631 \u0645\u0631\u0648\u0646\u0629 \u062C\u0644\u062F \u0627\u0644\u0633\u0648\u064A\u062F\u060C \u0627\u0644\u0625\u0628\u0632\u064A\u0645 \u0627\u0644\u0645\u0639\u062F\u0646\u064A\u060C \u0646\u0639\u0644 \u0627\u0644\u0641\u0644\u064A\u0646\u060C \u0648\u0627\u0644\u062E\u064A\u0627\u0637\u0629 \u0627\u0644\u0645\u062A\u064A\u0646\u0629 \u0644\u0644\u0623\u0644\u0648\u0627\u0646 \u0627\u0644\u062E\u0645\u0633\u0629.",
        fr: "Vid\xE9os r\xE9elles en main montrant la souplesse du su\xE8de, la boucle, la semelle en li\xE8ge et la couture des 5 coloris.",
        en: "Real handheld inspection clips highlighting genuine suede grain, brass hardware, natural cork, and 360-degree stitching."
      },
      videoUrl: "/assets/aistudio/WhatsApp_Video_2026-12-06_at_16.25.00_52228903.mp4",
      posterUrl: "/assets/real-studio/beige-sides.jpg"
    },
    mediaLibrary: createDefaultMediaLibrary(),
    delivery: {
      defaultFeeMad: 0,
      freeThresholdMad: 0,
      cities: createMoroccanCityRules(0)
    },
    contact: createDefaultContact(),
    coupons: createDefaultCoupons(),
    reviews: createDefaultReviews(),
    policies: createDefaultPolicies(),
    seo: createDefaultSeo(),
    general: createDefaultGeneral(),
    design: createDefaultDesign(),
    orders: [],
    customers: [],
    staff: []
  };
}
function ensureDataDir() {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
  if (!fs.existsSync(BACKUP_DIR)) {
    fs.mkdirSync(BACKUP_DIR, { recursive: true });
  }
}
function createBackupSnapshot(reason = "manual") {
  ensureDataDir();
  if (!fs.existsSync(STORE_FILE)) {
    return "";
  }
  const stamp = (/* @__PURE__ */ new Date()).toISOString().replace(/[:.]/g, "-");
  const filename = `backup-${reason}-${stamp}.json`;
  const target = path.join(BACKUP_DIR, filename);
  fs.copyFileSync(STORE_FILE, target);
  return filename;
}
function listBackupSnapshots() {
  ensureDataDir();
  return fs.readdirSync(BACKUP_DIR).filter((f) => f.endsWith(".json")).map((filename) => {
    const stat = fs.statSync(path.join(BACKUP_DIR, filename));
    return {
      filename,
      createdAt: stat.mtime.toISOString(),
      bytes: stat.size
    };
  }).sort((a, b) => b.createdAt.localeCompare(a.createdAt));
}
function restoreBackupSnapshot(rawFilename) {
  ensureDataDir();
  const safeBase = path.basename(rawFilename);
  if (!safeBase.endsWith(".json")) return null;
  const resolved = path.resolve(BACKUP_DIR, safeBase);
  if (!resolved.startsWith(BACKUP_DIR + path.sep) || !fs.existsSync(resolved)) {
    return null;
  }
  try {
    const raw = fs.readFileSync(resolved, "utf8");
    const parsed = JSON.parse(raw);
    const { state } = migrateLegacyStore(parsed);
    createBackupSnapshot("pre-restore");
    writeStoreState(state);
    return state;
  } catch {
    return null;
  }
}
function migrateLegacyStore(rawState) {
  const defaults = createInitialStoreState();
  let migrated = false;
  const isLegacyImg = (url) => Boolean(url && url.startsWith("/src/assets/images/"));
  const product = rawState.product ? { ...defaults.product, ...rawState.product } : defaults.product;
  if (!product.sizeGuide || product.sizeGuide.length === 0) {
    product.sizeGuide = defaults.product.sizeGuide;
    migrated = true;
  }
  product.colors = (product.colors || defaults.product.colors).map((c, idx) => {
    const def = defaults.product.colors.find((d) => d.key === c.key) || defaults.product.colors[idx] || defaults.product.colors[0];
    const hasCustomUpload = Boolean(c.images?.some((img) => img.url.startsWith("/uploads/")));
    const hasWrongBeigeHandPhoto = c.key === "beige" && Boolean(c.images?.some((img) => img.url === "/assets/aistudio/h_29e63c1b.jpeg"));
    const needsRealStudioUpgrade = !hasCustomUpload && (!c.images?.length || c.images.some((img) => isLegacyImg(img.url)) || !c.images.some((img) => img.url.startsWith("/assets/real-studio/")) || hasWrongBeigeHandPhoto);
    if (needsRealStudioUpgrade) {
      migrated = true;
    }
    return {
      ...def,
      ...c,
      images: needsRealStudioUpgrade ? def.images : c.images,
      collectionTag: c.collectionTag || def.collectionTag
    };
  });
  if (!rawState.categories || !rawState.policies || !rawState.seo || !rawState.coupons) {
    migrated = true;
  }
  const hasUntouchedSquareSlides = Boolean(
    rawState.slides?.length && rawState.slides.every(
      (s) => s.id.startsWith("slide-lifestyle") && s.image.startsWith("/assets/aistudio/")
    )
  );
  const hasLegacySlides = !rawState.slides?.length || !rawState.slides.some((s) => s.id.startsWith("slide-lifestyle")) || rawState.slides.some((s) => isLegacyImg(s.image)) || hasUntouchedSquareSlides;
  if (hasLegacySlides) migrated = true;
  const hasLegacyDelivery = !rawState.delivery || rawState.delivery.cities.some((c) => c.estimatedDays === "24h" || c.estimatedDays === "24-48h");
  if (hasLegacyDelivery) migrated = true;
  const needsMoroccoCityExpansion = !hasLegacyDelivery && Boolean(rawState.delivery) && (!rawState.delivery.cities?.length || !rawState.delivery.cities.some((c) => c.id === "dakhla") && rawState.delivery.cities.length < 20);
  let mergedDelivery = hasLegacyDelivery ? defaults.delivery : rawState.delivery;
  if (needsMoroccoCityExpansion) {
    const expansion = mergeMoroccanCities(mergedDelivery.cities, mergedDelivery.defaultFeeMad);
    if (expansion.changed) {
      mergedDelivery = {
        ...mergedDelivery,
        cities: expansion.cities
      };
      migrated = true;
    }
  }
  const rawContact = rawState.contact;
  const hasPlaceholderContact = !rawContact || rawContact.whatsapp === "+212600000000" || rawContact.email === "contact@mipsstore.ma";
  if (hasPlaceholderContact) migrated = true;
  const mergedContact = hasPlaceholderContact ? defaults.contact : {
    ...defaults.contact,
    ...rawContact,
    announcements: rawContact?.announcements?.length ? rawContact.announcements : defaults.contact.announcements
  };
  const rawDesign = rawState.design;
  if (!rawDesign) migrated = true;
  const rawCopy = { ...rawDesign?.copy || {} };
  if (isLegacyImg(rawCopy.midBannerImage)) {
    delete rawCopy.midBannerImage;
    migrated = true;
  }
  const mergedDesign = {
    logo: {
      ...defaults.design.logo,
      ...rawDesign?.logo || {}
    },
    theme: {
      ...defaults.design.theme,
      ...rawDesign?.theme || {}
    },
    sections: normalizeHomeSections(rawDesign?.sections),
    copy: rawCopy
  };
  const rawVideo = rawState.video;
  const hasLegacyVideo = !rawVideo || !rawVideo.posterUrl || isLegacyImg(rawVideo.posterUrl) || !rawVideo.videoUrl;
  if (hasLegacyVideo) migrated = true;
  const mergedVideo = rawVideo ? {
    ...defaults.video,
    ...rawVideo,
    videoUrl: rawVideo.videoUrl || defaults.video.videoUrl,
    posterUrl: !rawVideo.posterUrl || isLegacyImg(rawVideo.posterUrl) || rawVideo.posterUrl === "/assets/aistudio/Sabot_beige_en_studio_avec_d_tails_en_li_ge-5_45593b2b.png" ? defaults.video.posterUrl : rawVideo.posterUrl
  } : defaults.video;
  const hasLegacyMedia = !rawState.mediaLibrary?.length || rawState.mediaLibrary.some((m) => isLegacyImg(m.url));
  const missingEditorialOrRealMedia = defaults.mediaLibrary.filter(
    (def) => (def.url.startsWith("/assets/editorial/") || def.url.startsWith("/assets/real-studio/") || def.url === "/assets/aistudio/WhatsApp_Image_45-12-06_at_15.29.59_4cf3770e.jpeg") && !(rawState.mediaLibrary || []).some((m) => m.url === def.url)
  );
  if (hasLegacyMedia || missingEditorialOrRealMedia.length > 0) migrated = true;
  const customUploads = (rawState.mediaLibrary || []).filter(
    (m) => m.url && !isLegacyImg(m.url) && m.url.startsWith("/uploads/")
  );
  const mergedMediaLibrary = hasLegacyMedia ? [...customUploads, ...defaults.mediaLibrary] : missingEditorialOrRealMedia.length > 0 ? [
    ...customUploads,
    ...defaults.mediaLibrary,
    ...(rawState.mediaLibrary || []).filter(
      (m) => m.url && !m.url.startsWith("/uploads/") && !defaults.mediaLibrary.some((d) => d.url === m.url)
    )
  ] : rawState.mediaLibrary;
  const rawSeo = rawState.seo;
  const hasLegacyOg = !rawSeo || !rawSeo.ogImage || isLegacyImg(rawSeo.ogImage) || rawSeo.ogImage === "/assets/aistudio/Sabot_beige_en_studio_avec_d_tails_en_li_ge-5_45593b2b.png";
  if (hasLegacyOg) migrated = true;
  const mergedSeo = rawSeo ? {
    ...rawSeo,
    ogImage: hasLegacyOg ? defaults.seo.ogImage : rawSeo.ogImage
  } : defaults.seo;
  const legalStubSlugs = /* @__PURE__ */ new Set(["privacy", "terms", "shipping", "returns", "payment", "cookies"]);
  const mergedPolicies = !rawState.policies?.length ? defaults.policies : rawState.policies.map((p) => {
    const isOldStub = legalStubSlugs.has(p.slug) && (p.title?.ar?.includes("(\u0645\u0633\u0648\u062F\u0629)") || p.content?.ar?.includes("\u0645\u0633\u0648\u062F\u0629 \u0642\u0627\u0628\u0644\u0629 \u0644\u0644\u062A\u0639\u062F\u064A\u0644") || p.content?.fr?.includes("Brouillon modifiable"));
    if (isOldStub) {
      migrated = true;
      return defaults.policies.find((d) => d.slug === p.slug) || p;
    }
    return p;
  });
  const state = {
    product,
    categories: rawState.categories?.length ? rawState.categories : defaults.categories,
    slides: hasLegacySlides ? defaults.slides : rawState.slides,
    video: mergedVideo,
    mediaLibrary: mergedMediaLibrary,
    delivery: mergedDelivery,
    contact: mergedContact,
    coupons: rawState.coupons || defaults.coupons,
    reviews: rawState.reviews || defaults.reviews,
    policies: mergedPolicies,
    seo: mergedSeo,
    general: rawState.general || defaults.general,
    design: mergedDesign,
    orders: (rawState.orders || []).map((o) => ({
      ...o,
      discountMad: typeof o.discountMad === "number" ? o.discountMad : 0
    })),
    customers: rawState.customers || [],
    staff: rawState.staff || []
  };
  return { state, migrated };
}
function readStoreState() {
  ensureDataDir();
  if (!fs.existsSync(STORE_FILE)) {
    const initial = createInitialStoreState();
    writeStoreState(initial);
    return initial;
  }
  try {
    const raw = fs.readFileSync(STORE_FILE, "utf8");
    const parsed = JSON.parse(raw);
    const { state, migrated } = migrateLegacyStore(parsed);
    if (migrated) {
      createBackupSnapshot("pre-upgrade");
      writeStoreState(state);
    }
    return state;
  } catch {
    createBackupSnapshot("recovery");
    const fallback = createInitialStoreState();
    writeStoreState(fallback);
    return fallback;
  }
}
function writeStoreState(state) {
  ensureDataDir();
  const tmpFile = `${STORE_FILE}.${process.pid}.tmp`;
  fs.writeFileSync(tmpFile, JSON.stringify(state, null, 2), "utf8");
  fs.renameSync(tmpFile, STORE_FILE);
}
function readAdminAuth() {
  ensureDataDir();
  if (!fs.existsSync(ADMIN_AUTH_FILE)) return null;
  try {
    const raw = fs.readFileSync(ADMIN_AUTH_FILE, "utf8");
    return JSON.parse(raw);
  } catch {
    return null;
  }
}
function writeAdminAuth(record) {
  ensureDataDir();
  const tmpFile = `${ADMIN_AUTH_FILE}.${process.pid}.tmp`;
  fs.writeFileSync(tmpFile, JSON.stringify(record, null, 2), "utf8");
  fs.renameSync(tmpFile, ADMIN_AUTH_FILE);
}

// server.ts
var PORT = Number(process.env.PORT || 3e3);
var IS_PROD = process.env.NODE_ENV === "production";
var SESSION_SECRET = process.env.SESSION_SECRET && process.env.SESSION_SECRET.length >= 16 ? process.env.SESSION_SECRET : crypto.randomBytes(32).toString("hex");
var ALL_PERMISSIONS = [
  "analytics",
  "catalog",
  "orders",
  "shipping",
  "marketing",
  "policies",
  "seo",
  "staff",
  "settings"
];
var recoveryTokens = /* @__PURE__ */ new Map();
function getConfiguredEnvPasscode() {
  return (process.env.ADMIN_PASSCODE || "").trim();
}
function hashSecret(secret, salt) {
  return crypto.scryptSync(secret, salt, 64).toString("hex");
}
function safeEqualHex(a, b) {
  if (a.length !== b.length) return false;
  return crypto.timingSafeEqual(Buffer.from(a, "utf8"), Buffer.from(b, "utf8"));
}
function signToken(payloadObj) {
  const payload = Buffer.from(JSON.stringify(payloadObj)).toString("base64url");
  const sig = crypto.createHmac("sha256", SESSION_SECRET).update(payload).digest("base64url");
  return `${payload}.${sig}`;
}
function verifyToken(token) {
  if (!token) return null;
  const parts = token.split(".");
  if (parts.length !== 2) return null;
  const [payload, sig] = parts;
  const expectedSig = crypto.createHmac("sha256", SESSION_SECRET).update(payload).digest("base64url");
  if (!safeEqualHex(sig, expectedSig)) return null;
  try {
    const parsed = JSON.parse(Buffer.from(payload, "base64url").toString("utf8"));
    if (typeof parsed.exp !== "number" || parsed.exp <= Date.now()) return null;
    return parsed;
  } catch {
    return null;
  }
}
function issueAdminToken(actorName, role, permissions) {
  return signToken({
    kind: "admin",
    actorName,
    role,
    permissions,
    exp: Date.now() + 1e3 * 60 * 60 * 12,
    nonce: crypto.randomBytes(8).toString("hex")
  });
}
function issueCustomerToken(customerId) {
  return signToken({
    kind: "customer",
    customerId,
    exp: Date.now() + 1e3 * 60 * 60 * 24 * 7,
    nonce: crypto.randomBytes(8).toString("hex")
  });
}
function requireAdmin(permission) {
  return (req, res, next) => {
    const auth = req.headers.authorization || "";
    const token = auth.startsWith("Bearer ") ? auth.slice(7).trim() : "";
    const payload = verifyToken(token);
    if (!payload || payload.kind !== "admin") {
      res.status(401).json({ error: "UNAUTHORIZED" });
      return;
    }
    if (permission && payload.role !== "owner" && !payload.permissions.includes(permission)) {
      res.status(403).json({ error: "FORBIDDEN_PERMISSION" });
      return;
    }
    req.admin = payload;
    next();
  };
}
function optionalCustomer(req, _res, next) {
  const auth = req.headers.authorization || "";
  const token = auth.startsWith("Bearer ") ? auth.slice(7).trim() : "";
  const payload = verifyToken(token);
  if (payload && payload.kind === "customer") {
    req.customerId = payload.customerId;
  }
  next();
}
function requireCustomer(req, res, next) {
  const auth = req.headers.authorization || "";
  const token = auth.startsWith("Bearer ") ? auth.slice(7).trim() : "";
  const payload = verifyToken(token);
  if (!payload || payload.kind !== "customer") {
    res.status(401).json({ error: "UNAUTHORIZED" });
    return;
  }
  req.customerId = payload.customerId;
  next();
}
function toPublicCustomer(c) {
  return {
    id: c.id,
    fullName: c.fullName,
    email: c.email,
    phone: c.phone,
    addresses: c.addresses,
    wishlist: c.wishlist,
    createdAt: c.createdAt
  };
}
function toPublicStaff(s) {
  return {
    id: s.id,
    name: s.name,
    email: s.email,
    role: s.role,
    permissions: s.permissions,
    active: s.active,
    createdAt: s.createdAt
  };
}
function sanitizeImageUrl(url, fallback = "") {
  if (typeof url !== "string") return fallback;
  const trimmed = url.trim();
  if (!trimmed) return fallback;
  if (trimmed.startsWith("/src/assets/") || trimmed.startsWith("/assets/") || trimmed.startsWith("/uploads/")) {
    return trimmed;
  }
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol === "https:" || parsed.protocol === "http:") {
      return parsed.toString();
    }
  } catch {
    return fallback;
  }
  return fallback;
}
var VALID_STATUSES = [
  "pending",
  "confirmed",
  "shipped",
  "delivered",
  "cancelled"
];
var UPLOADS_DIR = path2.resolve(process.cwd(), "public", "uploads");
function ensureUploadsDir() {
  if (!fs2.existsSync(UPLOADS_DIR)) {
    fs2.mkdirSync(UPLOADS_DIR, { recursive: true });
  }
}
function verifyImageMagicBytes(buf, mimeType) {
  if (buf.length < 12) return false;
  if (mimeType === "image/png") {
    return buf[0] === 137 && buf[1] === 80 && buf[2] === 78 && buf[3] === 71;
  }
  if (mimeType === "image/jpeg") {
    return buf[0] === 255 && buf[1] === 216 && buf[2] === 255;
  }
  if (mimeType === "image/webp") {
    return buf.subarray(0, 4).toString("ascii") === "RIFF" && buf.subarray(8, 12).toString("ascii") === "WEBP";
  }
  return false;
}
async function startServer() {
  const app = express();
  ensureUploadsDir();
  app.use("/uploads", express.static(UPLOADS_DIR));
  app.post(
    "/api/admin/upload",
    requireAdmin(),
    express.json({ limit: "8mb" }),
    (req, res) => {
      const actor = req.admin;
      const canUpload = actor.role === "owner" || actor.permissions.includes("catalog") || actor.permissions.includes("marketing") || actor.permissions.includes("settings");
      if (!canUpload) {
        res.status(403).json({ error: "FORBIDDEN_PERMISSION" });
        return;
      }
      const mimeType = typeof req.body?.mimeType === "string" ? req.body.mimeType.trim() : "";
      const rawBase64 = typeof req.body?.dataBase64 === "string" ? req.body.dataBase64.trim() : "";
      const label = typeof req.body?.label === "string" && req.body.label.trim() ? req.body.label.trim().slice(0, 80) : "Uploaded Image";
      const extMap = {
        "image/png": "png",
        "image/jpeg": "jpg",
        "image/webp": "webp"
      };
      const ext = extMap[mimeType];
      if (!ext || !rawBase64) {
        res.status(400).json({ error: "UNSUPPORTED_IMAGE_TYPE" });
        return;
      }
      const cleanBase64 = rawBase64.replace(/^data:image\/[a-z]+;base64,/i, "");
      const buf = Buffer.from(cleanBase64, "base64");
      if (buf.length === 0 || buf.length > 5 * 1024 * 1024 || !verifyImageMagicBytes(buf, mimeType)) {
        res.status(400).json({ error: "INVALID_IMAGE_FILE" });
        return;
      }
      const filename = `mips-${Date.now()}-${crypto.randomUUID().slice(0, 8)}.${ext}`;
      const targetPath = path2.resolve(UPLOADS_DIR, filename);
      if (!targetPath.startsWith(UPLOADS_DIR + path2.sep)) {
        res.status(400).json({ error: "INVALID_PATH" });
        return;
      }
      fs2.writeFileSync(targetPath, buf);
      const url = `/uploads/${filename}`;
      const state = readStoreState();
      const asset = {
        id: `media-${Date.now()}-${crypto.randomBytes(2).toString("hex")}`,
        label,
        url
      };
      const nextMediaLibrary = [asset, ...state.mediaLibrary];
      writeStoreState({ ...state, mediaLibrary: nextMediaLibrary });
      res.status(201).json({ url, asset, mediaLibrary: nextMediaLibrary });
    }
  );
  app.use(express.json({ limit: "2mb" }));
  readStoreState();
  app.get("/api/storefront", (_req, res) => {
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
      reviews: state.reviews.filter((r) => r.approved)
    });
  });
  app.post("/api/coupons/validate", (req, res) => {
    const code = typeof req.body?.code === "string" ? req.body.code : "";
    const subtotalMad = Number(req.body?.subtotalMad || 0);
    const state = readStoreState();
    const result = applyCouponDiscount(subtotalMad, code, state.coupons);
    res.json(result);
  });
  app.post("/api/reviews", (req, res) => {
    const authorName = typeof req.body?.authorName === "string" ? req.body.authorName.trim().slice(0, 60) : "";
    const comment = typeof req.body?.comment === "string" ? req.body.comment.trim().slice(0, 500) : "";
    const colorKey = String(req.body?.colorKey || "beige");
    const ratingRaw = Number(req.body?.rating || 5);
    const rating = Math.min(5, Math.max(1, Math.round(ratingRaw)));
    if (authorName.length < 2 || comment.length < 4) {
      res.status(400).json({ error: "INVALID_REVIEW" });
      return;
    }
    const state = readStoreState();
    if (!getColorVariant(state.product, colorKey)) {
      res.status(400).json({ error: "INVALID_COLOR" });
      return;
    }
    const review = {
      id: `rev-${Date.now()}-${crypto.randomBytes(3).toString("hex")}`,
      colorKey,
      authorName,
      rating,
      comment,
      approved: state.general.reviewsAutoApprove,
      createdAt: (/* @__PURE__ */ new Date()).toISOString()
    };
    writeStoreState({
      ...state,
      reviews: [review, ...state.reviews]
    });
    res.status(201).json({ review });
  });
  app.post("/api/auth/register", (req, res) => {
    const fullName = typeof req.body?.fullName === "string" ? req.body.fullName.trim() : "";
    const email = typeof req.body?.email === "string" ? req.body.email.trim().toLowerCase() : "";
    const phone = typeof req.body?.phone === "string" ? req.body.phone.trim() : "";
    const password = typeof req.body?.password === "string" ? req.body.password : "";
    if (fullName.length < 2 || fullName.length > 100) {
      res.status(400).json({ error: "INVALID_NAME" });
      return;
    }
    if (!validateEmail(email)) {
      res.status(400).json({ error: "INVALID_EMAIL" });
      return;
    }
    if (!validateMoroccanPhone(phone)) {
      res.status(400).json({ error: "INVALID_PHONE" });
      return;
    }
    if (password.length < 6 || password.length > 100) {
      res.status(400).json({ error: "INVALID_PASSWORD" });
      return;
    }
    const state = readStoreState();
    if (state.customers.some((c) => c.email.toLowerCase() === email)) {
      res.status(409).json({ error: "EMAIL_EXISTS" });
      return;
    }
    const salt = crypto.randomBytes(16).toString("hex");
    const hash = hashSecret(password, salt);
    const customer = {
      id: `cust-${crypto.randomUUID()}`,
      fullName,
      email,
      phone,
      addresses: [],
      wishlist: [],
      passwordSalt: salt,
      passwordHash: hash,
      createdAt: (/* @__PURE__ */ new Date()).toISOString()
    };
    writeStoreState({
      ...state,
      customers: [customer, ...state.customers]
    });
    res.status(201).json({
      token: issueCustomerToken(customer.id),
      customer: toPublicCustomer(customer)
    });
  });
  app.post("/api/auth/login", (req, res) => {
    const email = typeof req.body?.email === "string" ? req.body.email.trim().toLowerCase() : "";
    const password = typeof req.body?.password === "string" ? req.body.password : "";
    const state = readStoreState();
    const customer = state.customers.find((c) => c.email.toLowerCase() === email);
    if (!customer) {
      res.status(401).json({ error: "INVALID_CREDENTIALS" });
      return;
    }
    const candidate = hashSecret(password, customer.passwordSalt);
    if (!safeEqualHex(candidate, customer.passwordHash)) {
      res.status(401).json({ error: "INVALID_CREDENTIALS" });
      return;
    }
    res.json({
      token: issueCustomerToken(customer.id),
      customer: toPublicCustomer(customer)
    });
  });
  app.post("/api/auth/recover-verify", (req, res) => {
    const email = typeof req.body?.email === "string" ? req.body.email.trim().toLowerCase() : "";
    const phone = typeof req.body?.phone === "string" ? req.body.phone.trim() : "";
    const state = readStoreState();
    const customer = state.customers.find((c) => c.email.toLowerCase() === email);
    if (!customer || normalizeMoroccanPhone(customer.phone) !== normalizeMoroccanPhone(phone)) {
      res.status(404).json({ error: "ACCOUNT_NOT_MATCHED" });
      return;
    }
    const resetToken = crypto.randomBytes(16).toString("hex");
    recoveryTokens.set(resetToken, {
      customerId: customer.id,
      exp: Date.now() + 1e3 * 60 * 10
    });
    res.json({ resetToken });
  });
  app.post("/api/auth/reset-password", (req, res) => {
    const resetToken = typeof req.body?.resetToken === "string" ? req.body.resetToken.trim() : "";
    const newPassword = typeof req.body?.newPassword === "string" ? req.body.newPassword : "";
    if (newPassword.length < 6 || newPassword.length > 100) {
      res.status(400).json({ error: "INVALID_PASSWORD" });
      return;
    }
    const entry = recoveryTokens.get(resetToken);
    if (!entry || entry.exp <= Date.now()) {
      res.status(400).json({ error: "INVALID_OR_EXPIRED_TOKEN" });
      return;
    }
    recoveryTokens.delete(resetToken);
    const state = readStoreState();
    const idx = state.customers.findIndex((c) => c.id === entry.customerId);
    if (idx === -1) {
      res.status(404).json({ error: "CUSTOMER_NOT_FOUND" });
      return;
    }
    const salt = crypto.randomBytes(16).toString("hex");
    const hash = hashSecret(newPassword, salt);
    const nextCustomers = [...state.customers];
    nextCustomers[idx] = { ...nextCustomers[idx], passwordSalt: salt, passwordHash: hash };
    writeStoreState({ ...state, customers: nextCustomers });
    res.json({ ok: true });
  });
  app.get("/api/account/me", requireCustomer, (req, res) => {
    const state = readStoreState();
    const customer = state.customers.find((c) => c.id === req.customerId);
    if (!customer) {
      res.status(404).json({ error: "NOT_FOUND" });
      return;
    }
    const orders = state.orders.filter((o) => o.customer.customerId === customer.id);
    res.json({ customer: toPublicCustomer(customer), orders });
  });
  app.put("/api/account/profile", requireCustomer, (req, res) => {
    const fullName = typeof req.body?.fullName === "string" ? req.body.fullName.trim() : "";
    const phone = typeof req.body?.phone === "string" ? req.body.phone.trim() : "";
    if (fullName.length < 2 || !validateMoroccanPhone(phone)) {
      res.status(400).json({ error: "INVALID_PROFILE" });
      return;
    }
    const state = readStoreState();
    const idx = state.customers.findIndex((c) => c.id === req.customerId);
    if (idx === -1) {
      res.status(404).json({ error: "NOT_FOUND" });
      return;
    }
    const nextCustomers = [...state.customers];
    nextCustomers[idx] = { ...nextCustomers[idx], fullName, phone };
    writeStoreState({ ...state, customers: nextCustomers });
    res.json({ customer: toPublicCustomer(nextCustomers[idx]) });
  });
  app.post("/api/account/addresses", requireCustomer, (req, res) => {
    const label = typeof req.body?.label === "string" ? req.body.label.trim().slice(0, 40) : "";
    const cityId = typeof req.body?.cityId === "string" ? req.body.cityId.trim() : "";
    const address = typeof req.body?.address === "string" ? req.body.address.trim().slice(0, 260) : "";
    const phone = typeof req.body?.phone === "string" ? req.body.phone.trim() : "";
    if (!label || !cityId || address.length < 5 || !validateMoroccanPhone(phone)) {
      res.status(400).json({ error: "INVALID_ADDRESS" });
      return;
    }
    const state = readStoreState();
    const idx = state.customers.findIndex((c) => c.id === req.customerId);
    if (idx === -1) {
      res.status(404).json({ error: "NOT_FOUND" });
      return;
    }
    const newAddress = {
      id: `addr-${crypto.randomBytes(4).toString("hex")}`,
      label,
      cityId,
      address,
      phone
    };
    const nextCustomers = [...state.customers];
    nextCustomers[idx] = {
      ...nextCustomers[idx],
      addresses: [newAddress, ...nextCustomers[idx].addresses]
    };
    writeStoreState({ ...state, customers: nextCustomers });
    res.status(201).json({ customer: toPublicCustomer(nextCustomers[idx]) });
  });
  app.delete("/api/account/addresses/:id", requireCustomer, (req, res) => {
    const addrId = String(req.params.id || "");
    const state = readStoreState();
    const idx = state.customers.findIndex((c) => c.id === req.customerId);
    if (idx === -1) {
      res.status(404).json({ error: "NOT_FOUND" });
      return;
    }
    const nextCustomers = [...state.customers];
    nextCustomers[idx] = {
      ...nextCustomers[idx],
      addresses: nextCustomers[idx].addresses.filter((a) => a.id !== addrId)
    };
    writeStoreState({ ...state, customers: nextCustomers });
    res.json({ customer: toPublicCustomer(nextCustomers[idx]) });
  });
  app.put("/api/account/wishlist", requireCustomer, (req, res) => {
    const rawList = Array.isArray(req.body?.wishlist) ? req.body.wishlist : [];
    const state = readStoreState();
    const validColors = new Set(state.product.colors.map((c) => c.key));
    const cleaned = Array.from(
      new Set(
        rawList.map(String).filter((k) => validColors.has(k))
      )
    );
    const idx = state.customers.findIndex((c) => c.id === req.customerId);
    if (idx === -1) {
      res.status(404).json({ error: "NOT_FOUND" });
      return;
    }
    const nextCustomers = [...state.customers];
    nextCustomers[idx] = { ...nextCustomers[idx], wishlist: cleaned };
    writeStoreState({ ...state, customers: nextCustomers });
    res.json({ customer: toPublicCustomer(nextCustomers[idx]) });
  });
  app.post("/api/orders", optionalCustomer, (req, res) => {
    const body = req.body;
    const fullName = typeof body.customer?.fullName === "string" ? body.customer.fullName.trim() : "";
    const rawPhone = typeof body.customer?.phone === "string" ? body.customer.phone.trim() : "";
    const email = typeof body.customer?.email === "string" ? body.customer.email.trim() : "";
    const cityId = typeof body.customer?.cityId === "string" ? body.customer.cityId.trim() : "";
    const address = typeof body.customer?.address === "string" ? body.customer.address.trim() : "";
    const note = typeof body.customer?.note === "string" ? body.customer.note.trim().slice(0, 300) : "";
    const couponCode = typeof body.couponCode === "string" ? body.couponCode.trim() : "";
    const clientOrderKey = typeof body.clientOrderKey === "string" && body.clientOrderKey.trim().length >= 8 ? body.clientOrderKey.trim().slice(0, 80) : crypto.randomUUID();
    if (fullName.length < 3 || fullName.length > 120) {
      res.status(400).json({ errorCode: "INVALID_NAME" });
      return;
    }
    if (!validateMoroccanPhone(rawPhone)) {
      res.status(400).json({ errorCode: "INVALID_PHONE" });
      return;
    }
    if (!cityId) {
      res.status(400).json({ errorCode: "INVALID_CITY" });
      return;
    }
    if (address.length < 5 || address.length > 260) {
      res.status(400).json({ errorCode: "INVALID_ADDRESS" });
      return;
    }
    const rawItems = Array.isArray(body.items) ? body.items : [];
    const items = rawItems.map((entry) => ({
      colorKey: String(entry?.colorKey || ""),
      size: String(entry?.size || ""),
      quantity: Number(entry?.quantity || 0)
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
        o.items.map((it) => ({ colorKey: it.colorKey, size: it.size, quantity: it.quantity }))
      );
      return age < 15e3 && normalizeMoroccanPhone(o.customer.phone) === normalizedPhone && oSig === signature;
    });
    if (recentDup) {
      res.status(200).json({ order: recentDup, deduplicated: true });
      return;
    }
    const cityRule = state.delivery.cities.find((c) => c.id === cityId);
    if (!cityRule) {
      res.status(400).json({ errorCode: "INVALID_CITY" });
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
      state.coupons
    );
    const unitPriceMad = Math.max(1, Math.round(state.product.priceMad));
    const orderItems = items.map((item) => {
      const color = getColorVariant(state.product, item.colorKey);
      return {
        colorKey: item.colorKey,
        colorName: color.name,
        size: item.size,
        quantity: item.quantity,
        unitPriceMad,
        lineTotalMad: item.quantity * unitPriceMad,
        image: color.images[0]?.url || "/src/assets/images/clog_beige_1796672438374.jpg"
      };
    });
    const seq = 1001 + state.orders.length;
    const orderNumber = `MIPS-${seq}`;
    const trackingToken = crypto.randomBytes(12).toString("hex");
    const timestamp = (/* @__PURE__ */ new Date()).toISOString();
    const newOrder = {
      orderNumber,
      trackingToken,
      clientOrderKey,
      status: "pending",
      paymentMethod: "COD",
      currency: "MAD",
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
        email: email || void 0,
        cityId,
        cityName: cityRule.city,
        address,
        note: note || void 0
      },
      createdAt: timestamp,
      updatedAt: timestamp
    };
    writeStoreState({
      ...state,
      product: stockResult.nextProduct,
      orders: [newOrder, ...state.orders]
    });
    res.status(201).json({ order: newOrder, deduplicated: false });
  });
  app.get("/api/orders/:orderNumber", (req, res) => {
    const orderNumber = String(req.params.orderNumber || "").trim().toUpperCase();
    const token = typeof req.query.token === "string" ? req.query.token.trim() : "";
    if (!orderNumber || !token) {
      res.status(400).json({ error: "MISSING_TOKEN" });
      return;
    }
    const state = readStoreState();
    const found = state.orders.find((o) => o.orderNumber.toUpperCase() === orderNumber);
    if (!found || !safeEqualHex(found.trackingToken, token)) {
      res.status(404).json({ error: "ORDER_NOT_FOUND" });
      return;
    }
    res.json({ order: found });
  });
  app.post("/api/orders/:orderNumber/cancel", optionalCustomer, (req, res) => {
    const orderNumber = String(req.params.orderNumber || "").trim().toUpperCase();
    const token = typeof req.body?.token === "string" ? req.body.token.trim() : "";
    const state = readStoreState();
    const idx = state.orders.findIndex((o) => o.orderNumber.toUpperCase() === orderNumber);
    if (idx === -1) {
      res.status(404).json({ error: "ORDER_NOT_FOUND" });
      return;
    }
    const order = state.orders[idx];
    const authorizedByToken = token && safeEqualHex(order.trackingToken, token);
    const authorizedByCustomer = req.customerId && order.customer.customerId && req.customerId === order.customer.customerId;
    if (!authorizedByToken && !authorizedByCustomer) {
      res.status(403).json({ error: "FORBIDDEN" });
      return;
    }
    if (order.status !== "pending") {
      res.status(409).json({ error: "CANNOT_CANCEL_NON_PENDING" });
      return;
    }
    const nextProduct = {
      ...state.product,
      colors: state.product.colors.map((color) => {
        const nextStock = { ...color.stockBySize };
        for (const item of order.items) {
          if (item.colorKey === color.key) {
            nextStock[item.size] = (nextStock[item.size] || 0) + item.quantity;
          }
        }
        return { ...color, stockBySize: nextStock };
      })
    };
    const updatedOrder = {
      ...order,
      status: "cancelled",
      updatedAt: (/* @__PURE__ */ new Date()).toISOString()
    };
    const nextOrders = [...state.orders];
    nextOrders[idx] = updatedOrder;
    writeStoreState({ ...state, product: nextProduct, orders: nextOrders });
    res.json({ order: updatedOrder });
  });
  app.get("/api/admin/auth-status", (_req, res) => {
    const envPasscode = getConfiguredEnvPasscode();
    const claimed = Boolean(readAdminAuth());
    res.json({
      needsInitialSetup: !envPasscode && !claimed,
      envConfigured: Boolean(envPasscode)
    });
  });
  app.post("/api/admin/claim", (req, res) => {
    const envPasscode = getConfiguredEnvPasscode();
    const existing = readAdminAuth();
    if (envPasscode || existing) {
      res.status(403).json({ error: "ALREADY_CLAIMED" });
      return;
    }
    const passcode = typeof req.body?.passcode === "string" ? req.body.passcode.trim() : "";
    if (passcode.length < 4 || passcode.length > 64) {
      res.status(400).json({ error: "INVALID_PASSCODE_LENGTH" });
      return;
    }
    const salt = crypto.randomBytes(16).toString("hex");
    const hash = hashSecret(passcode, salt);
    writeAdminAuth({ salt, hash, claimedAt: (/* @__PURE__ */ new Date()).toISOString() });
    res.json({
      token: issueAdminToken("Owner", "owner", ALL_PERMISSIONS),
      actor: { name: "Owner", role: "owner", permissions: ALL_PERMISSIONS }
    });
  });
  app.post("/api/admin/login", (req, res) => {
    const passcode = typeof req.body?.passcode === "string" ? req.body.passcode.trim() : "";
    if (!passcode) {
      res.status(400).json({ error: "MISSING_PASSCODE" });
      return;
    }
    const envPasscode = getConfiguredEnvPasscode();
    if (envPasscode) {
      const a = crypto.createHash("sha256").update(passcode).digest("hex");
      const b = crypto.createHash("sha256").update(envPasscode).digest("hex");
      if (!safeEqualHex(a, b)) {
        res.status(401).json({ error: "INVALID_PASSCODE" });
        return;
      }
      res.json({
        token: issueAdminToken("Owner", "owner", ALL_PERMISSIONS),
        actor: { name: "Owner", role: "owner", permissions: ALL_PERMISSIONS }
      });
      return;
    }
    const record = readAdminAuth();
    if (!record) {
      res.status(403).json({ error: "SETUP_REQUIRED" });
      return;
    }
    const candidateHash = hashSecret(passcode, record.salt);
    if (!safeEqualHex(candidateHash, record.hash)) {
      res.status(401).json({ error: "INVALID_PASSCODE" });
      return;
    }
    res.json({
      token: issueAdminToken("Owner", "owner", ALL_PERMISSIONS),
      actor: { name: "Owner", role: "owner", permissions: ALL_PERMISSIONS }
    });
  });
  app.post("/api/admin/staff-login", (req, res) => {
    const email = typeof req.body?.email === "string" ? req.body.email.trim().toLowerCase() : "";
    const passcode = typeof req.body?.passcode === "string" ? req.body.passcode.trim() : "";
    const state = readStoreState();
    const staffMember = state.staff.find(
      (s) => s.active && s.email.toLowerCase() === email
    );
    if (!staffMember) {
      res.status(401).json({ error: "INVALID_CREDENTIALS" });
      return;
    }
    const candidateHash = hashSecret(passcode, staffMember.passcodeSalt);
    if (!safeEqualHex(candidateHash, staffMember.passcodeHash)) {
      res.status(401).json({ error: "INVALID_CREDENTIALS" });
      return;
    }
    res.json({
      token: issueAdminToken(staffMember.name, staffMember.role, staffMember.permissions),
      actor: {
        name: staffMember.name,
        role: staffMember.role,
        permissions: staffMember.permissions
      }
    });
  });
  app.get("/api/admin/state", requireAdmin(), (req, res) => {
    const state = readStoreState();
    res.json({
      actor: {
        name: req.admin.actorName,
        role: req.admin.role,
        permissions: req.admin.permissions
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
      backups: listBackupSnapshots()
    });
  });
  app.put("/api/admin/product", requireAdmin("catalog"), (req, res) => {
    const incoming = req.body;
    const state = readStoreState();
    const priceMad = Number(incoming.priceMad);
    const compareAtMad = Number(incoming.compareAtMad);
    const maxOrderQty = Number(incoming.maxOrderQty);
    if (!Number.isFinite(priceMad) || priceMad < 1 || priceMad > 5e4) {
      res.status(400).json({ error: "INVALID_PRICE" });
      return;
    }
    if (!Number.isFinite(maxOrderQty) || maxOrderQty < 1 || maxOrderQty > 50) {
      res.status(400).json({ error: "INVALID_MAX_QTY" });
      return;
    }
    const sizesList = Array.isArray(incoming.sizes) && incoming.sizes.length ? incoming.sizes.map((s) => String(s).trim()).filter(Boolean) : state.product.sizes;
    const nextColors = Array.isArray(incoming.colors) ? incoming.colors.map((c, idx) => {
      const fallback = state.product.colors[idx] || state.product.colors[0];
      const cleanStock = {};
      for (const size of sizesList) {
        const rawQty = Number(c.stockBySize?.[size] ?? 0);
        cleanStock[size] = Number.isFinite(rawQty) ? Math.max(0, Math.floor(rawQty)) : 0;
      }
      const cleanImages = Array.isArray(c.images) && c.images.length ? c.images.map((img, iIdx) => ({
        url: sanitizeImageUrl(img.url, fallback.images[0]?.url || ""),
        label: img.label || fallback.images[iIdx]?.label || { ar: "\u0635\u0648\u0631\u0629", fr: "Vue", en: "View" },
        cropPreset: img.cropPreset || "full"
      })) : fallback.images;
      return {
        ...fallback,
        ...c,
        enabled: Boolean(c.enabled),
        images: cleanImages,
        stockBySize: cleanStock
      };
    }) : state.product.colors;
    const nextProduct = {
      ...state.product,
      title: incoming.title || state.product.title,
      subtitle: incoming.subtitle || state.product.subtitle,
      description: incoming.description || state.product.description,
      priceMad: Math.round(priceMad),
      compareAtMad: Number.isFinite(compareAtMad) && compareAtMad >= priceMad ? Math.round(compareAtMad) : Math.round(priceMad),
      maxOrderQty: Math.floor(maxOrderQty),
      sizes: sizesList,
      sizeGuide: Array.isArray(incoming.sizeGuide) ? incoming.sizeGuide : state.product.sizeGuide,
      colors: nextColors
    };
    const nextCategories = Array.isArray(incoming.categories) ? incoming.categories : state.categories;
    writeStoreState({ ...state, product: nextProduct, categories: nextCategories });
    res.json({ product: nextProduct, categories: nextCategories });
  });
  app.put("/api/admin/media", requireAdmin("marketing"), (req, res) => {
    const body = req.body;
    const state = readStoreState();
    const nextSlides = Array.isArray(body.slides) && body.slides.length > 0 ? body.slides.map((s, idx) => ({
      id: s.id || `slide-${idx + 1}`,
      image: sanitizeImageUrl(s.image, "/src/assets/images/hero_lifestyle_sand_1796673383771.jpg"),
      title: s.title,
      subtitle: s.subtitle,
      ctaLabel: s.ctaLabel,
      targetColor: s.targetColor
    })) : state.slides;
    const nextVideo = body.video ? {
      enabled: Boolean(body.video.enabled),
      title: body.video.title || state.video.title,
      subtitle: body.video.subtitle || state.video.subtitle,
      videoUrl: sanitizeImageUrl(body.video.videoUrl, ""),
      posterUrl: sanitizeImageUrl(body.video.posterUrl, state.video.posterUrl)
    } : state.video;
    const nextMediaLibrary = Array.isArray(body.mediaLibrary) ? body.mediaLibrary.map((m) => ({
      id: String(m.id || `media-${Date.now()}`),
      label: String(m.label || "Media"),
      url: sanitizeImageUrl(m.url, "/src/assets/images/clog_beige_1796672438374.jpg")
    })) : state.mediaLibrary;
    writeStoreState({
      ...state,
      slides: nextSlides,
      video: nextVideo,
      mediaLibrary: nextMediaLibrary
    });
    res.json({ slides: nextSlides, video: nextVideo, mediaLibrary: nextMediaLibrary });
  });
  app.put("/api/admin/delivery", requireAdmin("shipping"), (req, res) => {
    const body = req.body;
    const state = readStoreState();
    const defaultFeeMad = Math.max(
      0,
      Math.round(Number(body.defaultFeeMad ?? state.delivery.defaultFeeMad))
    );
    const freeThresholdMad = Math.max(
      0,
      Math.round(Number(body.freeThresholdMad ?? state.delivery.freeThresholdMad))
    );
    const cities = Array.isArray(body.cities) && body.cities.length > 0 ? body.cities.map((c) => ({
      id: String(c.id).trim(),
      city: c.city,
      feeMad: Math.max(0, Math.round(Number(c.feeMad ?? 0))),
      freeDelivery: Boolean(c.freeDelivery),
      estimatedDays: String(c.estimatedDays || "Configurable")
    })) : state.delivery.cities;
    const nextDelivery = { defaultFeeMad, freeThresholdMad, cities };
    writeStoreState({ ...state, delivery: nextDelivery });
    res.json({ delivery: nextDelivery });
  });
  app.put("/api/admin/coupons", requireAdmin("marketing"), (req, res) => {
    const incoming = Array.isArray(req.body?.coupons) ? req.body.coupons : [];
    const state = readStoreState();
    const nextCoupons = incoming.filter((c) => c.code && c.code.trim().length >= 2).map((c) => ({
      id: String(c.id || `coupon-${Date.now()}`),
      code: c.code.trim().toUpperCase(),
      type: c.type === "fixed" ? "fixed" : "percent",
      value: Math.max(1, Math.round(Number(c.value || 0))),
      minOrderMad: Math.max(0, Math.round(Number(c.minOrderMad || 0))),
      active: Boolean(c.active),
      expiresAt: c.expiresAt || void 0
    }));
    writeStoreState({ ...state, coupons: nextCoupons });
    res.json({ coupons: nextCoupons });
  });
  app.patch("/api/admin/reviews/:id", requireAdmin("marketing"), (req, res) => {
    const id = String(req.params.id || "");
    const approved = Boolean(req.body?.approved);
    const state = readStoreState();
    const nextReviews = state.reviews.map((r) => r.id === id ? { ...r, approved } : r);
    writeStoreState({ ...state, reviews: nextReviews });
    res.json({ reviews: nextReviews });
  });
  app.delete("/api/admin/reviews/:id", requireAdmin("marketing"), (req, res) => {
    const id = String(req.params.id || "");
    const state = readStoreState();
    const nextReviews = state.reviews.filter((r) => r.id !== id);
    writeStoreState({ ...state, reviews: nextReviews });
    res.json({ reviews: nextReviews });
  });
  app.put("/api/admin/policies", requireAdmin("policies"), (req, res) => {
    const incoming = Array.isArray(req.body?.policies) ? req.body.policies : [];
    const state = readStoreState();
    const nextPolicies = incoming.map((p) => ({
      ...p,
      requiresLegalReview: Boolean(p.requiresLegalReview),
      updatedAt: (/* @__PURE__ */ new Date()).toISOString()
    }));
    writeStoreState({ ...state, policies: nextPolicies });
    res.json({ policies: nextPolicies });
  });
  app.put("/api/admin/seo", requireAdmin("seo"), (req, res) => {
    const incoming = req.body;
    const state = readStoreState();
    const nextSeo = {
      metaTitle: incoming.metaTitle || state.seo.metaTitle,
      metaDescription: incoming.metaDescription || state.seo.metaDescription,
      keywords: typeof incoming.keywords === "string" ? incoming.keywords.trim() : state.seo.keywords,
      ogImage: sanitizeImageUrl(incoming.ogImage, state.seo.ogImage)
    };
    writeStoreState({ ...state, seo: nextSeo });
    res.json({ seo: nextSeo });
  });
  app.put("/api/admin/contact", requireAdmin("settings"), (req, res) => {
    const body = req.body;
    const state = readStoreState();
    const nextContact = {
      brandName: typeof body.brandName === "string" && body.brandName.trim() ? body.brandName.trim() : state.contact.brandName,
      phone: typeof body.phone === "string" ? body.phone.trim() : state.contact.phone,
      whatsapp: typeof body.whatsapp === "string" ? body.whatsapp.trim() : state.contact.whatsapp,
      email: typeof body.email === "string" ? body.email.trim() : state.contact.email,
      instagram: sanitizeImageUrl(body.instagram, state.contact.instagram) || state.contact.instagram,
      tiktok: sanitizeImageUrl(body.tiktok, state.contact.tiktok) || state.contact.tiktok,
      address: body.address || state.contact.address,
      hours: body.hours || state.contact.hours,
      announcements: Array.isArray(body.announcements) && body.announcements.length > 0 ? body.announcements : state.contact.announcements
    };
    writeStoreState({ ...state, contact: nextContact });
    res.json({ contact: nextContact });
  });
  app.put("/api/admin/general", requireAdmin("settings"), (req, res) => {
    const body = req.body;
    const state = readStoreState();
    const nextGeneral = {
      storeName: typeof body.storeName === "string" && body.storeName.trim() ? body.storeName.trim() : state.general.storeName,
      currency: "MAD",
      codEnabled: Boolean(body.codEnabled),
      guestCheckoutEnabled: Boolean(body.guestCheckoutEnabled),
      reviewsAutoApprove: Boolean(body.reviewsAutoApprove),
      floatingWhatsappEnabled: Boolean(body.floatingWhatsappEnabled)
    };
    writeStoreState({ ...state, general: nextGeneral });
    res.json({ general: nextGeneral });
  });
  app.post("/api/admin/staff", requireAdmin("staff"), (req, res) => {
    const name = typeof req.body?.name === "string" ? req.body.name.trim() : "";
    const email = typeof req.body?.email === "string" ? req.body.email.trim().toLowerCase() : "";
    const passcode = typeof req.body?.passcode === "string" ? req.body.passcode.trim() : "";
    const role = req.body?.role === "manager" ? "manager" : "support";
    const permissions = Array.isArray(req.body?.permissions) ? req.body.permissions.filter(
      (p) => ALL_PERMISSIONS.includes(p)
    ) : ["orders"];
    if (name.length < 2 || !validateEmail(email) || passcode.length < 4) {
      res.status(400).json({ error: "INVALID_STAFF_INPUT" });
      return;
    }
    const state = readStoreState();
    if (state.staff.some((s) => s.email.toLowerCase() === email)) {
      res.status(409).json({ error: "STAFF_EMAIL_EXISTS" });
      return;
    }
    const salt = crypto.randomBytes(16).toString("hex");
    const hash = hashSecret(passcode, salt);
    const newStaff = {
      id: `staff-${crypto.randomBytes(4).toString("hex")}`,
      name,
      email,
      role,
      permissions,
      active: true,
      passcodeSalt: salt,
      passcodeHash: hash,
      createdAt: (/* @__PURE__ */ new Date()).toISOString()
    };
    writeStoreState({ ...state, staff: [newStaff, ...state.staff] });
    res.status(201).json({ staff: [newStaff, ...state.staff].map(toPublicStaff) });
  });
  app.patch("/api/admin/staff/:id", requireAdmin("staff"), (req, res) => {
    const id = String(req.params.id || "");
    const state = readStoreState();
    const nextStaff = state.staff.map((s) => {
      if (s.id !== id) return s;
      return {
        ...s,
        active: typeof req.body?.active === "boolean" ? req.body.active : s.active,
        permissions: Array.isArray(req.body?.permissions) ? req.body.permissions.filter(
          (p) => ALL_PERMISSIONS.includes(p)
        ) : s.permissions
      };
    });
    writeStoreState({ ...state, staff: nextStaff });
    res.json({ staff: nextStaff.map(toPublicStaff) });
  });
  app.delete("/api/admin/staff/:id", requireAdmin("staff"), (req, res) => {
    const id = String(req.params.id || "");
    const state = readStoreState();
    const nextStaff = state.staff.filter((s) => s.id !== id);
    writeStoreState({ ...state, staff: nextStaff });
    res.json({ staff: nextStaff.map(toPublicStaff) });
  });
  app.put("/api/admin/design", requireAdmin("settings"), (req, res) => {
    const body = req.body;
    const state = readStoreState();
    const cur = state.design;
    const nextLogo = {
      emblemUrl: sanitizeImageUrl(body.logo?.emblemUrl, cur.logo.emblemUrl),
      fullLightUrl: sanitizeImageUrl(body.logo?.fullLightUrl, cur.logo.fullLightUrl),
      fullDarkUrl: sanitizeImageUrl(body.logo?.fullDarkUrl, cur.logo.fullDarkUrl),
      headerHeightPx: Math.min(
        64,
        Math.max(24, Math.round(Number(body.logo?.headerHeightPx ?? cur.logo.headerHeightPx)))
      ),
      showWordmarkInHeader: typeof body.logo?.showWordmarkInHeader === "boolean" ? body.logo.showWordmarkInHeader : cur.logo.showWordmarkInHeader,
      tagline: typeof body.logo?.tagline === "string" ? body.logo.tagline.trim().slice(0, 80) : cur.logo.tagline
    };
    const rawRadius = body.theme?.buttonRadius;
    const buttonRadius = rawRadius === "rounded" || rawRadius === "square" || rawRadius === "pill" ? rawRadius : cur.theme.buttonRadius;
    const nextTheme = {
      presetId: typeof body.theme?.presetId === "string" && body.theme.presetId.trim() ? body.theme.presetId.trim().slice(0, 40) : cur.theme.presetId,
      canvasBg: normalizeHexColor(body.theme?.canvasBg, cur.theme.canvasBg),
      surfaceBg: normalizeHexColor(body.theme?.surfaceBg, cur.theme.surfaceBg),
      inkColor: normalizeHexColor(body.theme?.inkColor, cur.theme.inkColor),
      darkBg: normalizeHexColor(body.theme?.darkBg, cur.theme.darkBg),
      borderColor: normalizeHexColor(body.theme?.borderColor, cur.theme.borderColor),
      accentColor: normalizeHexColor(body.theme?.accentColor, cur.theme.accentColor),
      buttonRadius
    };
    const nextSections = body.sections ? normalizeHomeSections(body.sections) : cur.sections;
    const nextCopy = {
      ...cur.copy,
      ...body.copy || {},
      midBannerImage: body.copy?.midBannerImage ? sanitizeImageUrl(body.copy.midBannerImage, "/src/assets/images/hero_mips_clogs_1796672435332.jpg") : body.copy?.midBannerImage === "" ? void 0 : cur.copy.midBannerImage
    };
    const nextDesign = {
      logo: nextLogo,
      theme: nextTheme,
      sections: nextSections,
      copy: nextCopy
    };
    writeStoreState({ ...state, design: nextDesign });
    res.json({ design: nextDesign });
  });
  app.post("/api/admin/change-passcode", requireAdmin(), (req, res) => {
    if (req.admin?.role !== "owner") {
      res.status(403).json({ error: "OWNER_ONLY" });
      return;
    }
    if (getConfiguredEnvPasscode()) {
      res.status(409).json({ error: "ENV_PASSCODE_OVERRIDES" });
      return;
    }
    const nextPasscode = typeof req.body?.nextPasscode === "string" ? req.body.nextPasscode.trim() : "";
    if (nextPasscode.length < 4 || nextPasscode.length > 64) {
      res.status(400).json({ error: "INVALID_PASSCODE_LENGTH" });
      return;
    }
    const salt = crypto.randomBytes(16).toString("hex");
    const hash = hashSecret(nextPasscode, salt);
    writeAdminAuth({ salt, hash, claimedAt: (/* @__PURE__ */ new Date()).toISOString() });
    res.json({ ok: true });
  });
  app.post("/api/admin/backups", requireAdmin("settings"), (_req, res) => {
    const filename = createBackupSnapshot("admin");
    res.status(201).json({ filename, backups: listBackupSnapshots() });
  });
  app.post("/api/admin/backups/restore", requireAdmin("settings"), (req, res) => {
    const filename = typeof req.body?.filename === "string" ? req.body.filename.trim() : "";
    const restored = restoreBackupSnapshot(filename);
    if (!restored) {
      res.status(404).json({ error: "BACKUP_NOT_FOUND" });
      return;
    }
    res.json({ ok: true, backups: listBackupSnapshots() });
  });
  app.patch("/api/admin/orders/:orderNumber/status", requireAdmin("orders"), (req, res) => {
    const orderNumber = String(req.params.orderNumber || "").trim().toUpperCase();
    const status = String(req.body?.status || "");
    if (!VALID_STATUSES.includes(status)) {
      res.status(400).json({ error: "INVALID_STATUS" });
      return;
    }
    const state = readStoreState();
    const idx = state.orders.findIndex((o) => o.orderNumber.toUpperCase() === orderNumber);
    if (idx === -1) {
      res.status(404).json({ error: "ORDER_NOT_FOUND" });
      return;
    }
    const prevOrder = state.orders[idx];
    let nextProduct = state.product;
    if (prevOrder.status !== "cancelled" && status === "cancelled") {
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
        })
      };
    }
    const updatedOrder = {
      ...prevOrder,
      status,
      updatedAt: (/* @__PURE__ */ new Date()).toISOString()
    };
    const nextOrders = [...state.orders];
    nextOrders[idx] = updatedOrder;
    writeStoreState({ ...state, product: nextProduct, orders: nextOrders });
    res.json({ order: updatedOrder, product: nextProduct });
  });
  if (!IS_PROD) {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa"
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path2.resolve(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.get("*", (_req, res) => {
      res.sendFile(path2.join(distPath, "index.html"));
    });
  }
  app.listen(PORT, "0.0.0.0", () => {
    console.log(`MIPS STORE server running on http://localhost:${PORT}`);
  });
}
startServer().catch((err) => {
  console.error("Failed to start MIPS STORE server:", err);
  process.exit(1);
});
