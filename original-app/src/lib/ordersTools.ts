import { pickText, type Locale, type OrderRecord } from '../shared/commerce';

export function exportOrdersToCsv(orders: OrderRecord[], locale: Locale): void {
  const headers = [
    'OrderNumber',
    'Status',
    'CreatedAt',
    'CustomerName',
    'Phone',
    'City',
    'Address',
    'Items',
    'SubtotalMAD',
    'DiscountMAD',
    'ShippingMAD',
    'TotalMAD',
    'Note',
  ];

  const escapeCsv = (val: unknown): string => {
    const str = String(val ?? '').replace(/\r?\n/g, ' ');
    if (str.includes(',') || str.includes('"')) {
      return `"${str.replace(/"/g, '""')}"`;
    }
    return str;
  };

  const rows = orders.map((o) => {
    const itemsText = o.items
      .map((it) => `${pickText(it.colorName, locale)} (${it.size}) x${it.quantity}`)
      .join(' | ');
    return [
      o.orderNumber,
      o.status,
      new Date(o.createdAt).toLocaleString(),
      o.customer.fullName,
      o.customer.phone,
      pickText(o.customer.cityName, locale),
      o.customer.address,
      itemsText,
      o.subtotalMad,
      o.discountMad,
      o.shippingFeeMad,
      o.totalMad,
      o.customer.note || '',
    ]
      .map(escapeCsv)
      .join(',');
  });

  const csvContent = `\uFEFF${[headers.join(','), ...rows].join('\n')}`;
  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = `mips-store-orders-${new Date().toISOString().slice(0, 10)}.csv`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

export function buildOrderWhatsappConfirmLink(order: OrderRecord, locale: Locale): string {
  const rawDigits = order.customer.phone.replace(/[^\d+]/g, '');
  let waPhone = rawDigits.replace(/^\+/, '');
  if (waPhone.startsWith('0') && waPhone.length === 10) {
    waPhone = `212${waPhone.slice(1)}`;
  } else if (!waPhone.startsWith('212') && waPhone.length === 9) {
    waPhone = `212${waPhone}`;
  }

  const itemsList = order.items
    .map((it) => `${pickText(it.colorName, locale)} (${it.size}) × ${it.quantity}`)
    .join('، ');

  const text =
    locale === 'fr'
      ? `Bonjour ${order.customer.fullName}, nous sommes MIPS STORE. Votre commande ${order.orderNumber} (${itemsList}) d'un total de ${order.totalMad} MAD vers ${pickText(order.customer.cityName, 'fr')} est bien reçue. Merci de confirmer votre adresse : ${order.customer.address}.`
      : locale === 'en'
        ? `Hello ${order.customer.fullName}, this is MIPS STORE. Your COD order ${order.orderNumber} (${itemsList}) totaling ${order.totalMad} MAD to ${pickText(order.customer.cityName, 'en')} is received. Please confirm delivery address: ${order.customer.address}.`
        : `مرحباً ${order.customer.fullName}، معك متجر MIPS STORE. توصلنا بطلبك رقم ${order.orderNumber} (${itemsList}) بمجموع ${order.totalMad} درهم إلى ${pickText(order.customer.cityName, 'ar')}. المرجو تأكيد العنوان لتجهيز الإرسال: ${order.customer.address}.`;

  return `https://wa.me/${waPhone}?text=${encodeURIComponent(text)}`;
}

export function buildCustomerTelHref(phone: string): string {
  return `tel:${phone.replace(/[^\d+]/g, '')}`;
}
