import React from 'react';
import {
  pickText,
  type ContactInfo,
  type Locale,
  type PolicySlug,
  type StoreDesignConfig,
} from '../shared/commerce';
import type { Translations } from '../shared/i18n';
import type { AppRoute } from './Header';
import { SocialBrandButtons } from './SocialBrandButtons';

interface FooterProps {
  contact: ContactInfo;
  design?: StoreDesignConfig;
  locale: Locale;
  t: Translations;
  onNavigate: (route: AppRoute, hash?: string) => void;
}

const LEGAL_SLUGS: PolicySlug[] = ['privacy', 'terms', 'shipping', 'returns', 'payment', 'cookies'];

export const Footer: React.FC<FooterProps> = ({ contact, design, locale, t, onNavigate }) => {
  return (
    <footer
      className="text-[#FAF8F1] pt-14 pb-24 md:pb-12 px-4 sm:px-6"
      style={{ backgroundColor: 'var(--theme-dark)' }}
    >
      <div className="max-w-7xl mx-auto">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-10 pb-12 border-b border-white/10">
          {/* Brand Column with True Transparent MIPS STORE Logo */}
          <div className="lg:col-span-1 space-y-4">
            <div className="space-y-2">
              <img
                src={design?.logo.fullLightUrl || '/assets/logo-full-transparent.png'}
                alt={contact.brandName || 'MIPS STORE'}
                className="h-28 w-auto object-contain shrink-0"
              />
              {design?.logo.tagline &&
                design.logo.tagline.trim().toLowerCase() !== 'step into your style' && (
                  <p className="text-[11px] tracking-widest uppercase text-[#D9C7A8] leading-snug">
                    {design.logo.tagline}
                  </p>
                )}
            </div>
            <p className="text-sm text-[#CFC9BE] leading-relaxed">{t.footer.tagline}</p>
            <p className="text-[11px] font-medium uppercase tracking-wider text-[#9A948A]">
              {t.footer.currencyNote}
            </p>
          </div>

          {/* Shop Links */}
          <div>
            <h3 className="text-xs font-bold uppercase tracking-wider text-white mb-4">
              {t.footer.shopLinks}
            </h3>
            <ul className="space-y-2.5 text-sm text-[#CFC9BE]">
              <li>
                <button
                  type="button"
                  onClick={() => onNavigate('home', '/')}
                  className="hover:text-white transition-colors cursor-pointer"
                >
                  {t.nav.catalog}
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => onNavigate('product')}
                  className="hover:text-white transition-colors cursor-pointer"
                >
                  {t.nav.product}
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => onNavigate('size-guide', '/size-guide')}
                  className="hover:text-white transition-colors cursor-pointer"
                >
                  {t.nav.sizeGuide}
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => onNavigate('account', '/account')}
                  className="hover:text-white transition-colors cursor-pointer"
                >
                  {t.nav.account}
                </button>
              </li>
            </ul>
          </div>

          {/* Legal Policies */}
          <div>
            <h3 className="text-xs font-bold uppercase tracking-wider text-white mb-4">
              {t.footer.legalLinks}
            </h3>
            <ul className="space-y-2.5 text-sm text-[#CFC9BE]">
              {LEGAL_SLUGS.map((slug) => (
                <li key={slug}>
                  <button
                    type="button"
                    onClick={() => onNavigate('policy', `/policies/${slug}`)}
                    className="hover:text-white transition-colors text-start cursor-pointer"
                  >
                    {t.policies.slugs[slug]}
                  </button>
                </li>
              ))}
            </ul>
          </div>

          {/* Support & Info */}
          <div>
            <h3 className="text-xs font-bold uppercase tracking-wider text-white mb-4">
              {t.footer.supportLinks}
            </h3>
            <ul className="space-y-2.5 text-sm text-[#CFC9BE]">
              <li>
                <button
                  type="button"
                  onClick={() => onNavigate('policy', '/policies/about')}
                  className="hover:text-white transition-colors cursor-pointer"
                >
                  {t.policies.slugs.about}
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => onNavigate('policy', '/policies/faq')}
                  className="hover:text-white transition-colors cursor-pointer"
                >
                  {t.policies.slugs.faq}
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => onNavigate('contact', '/contact')}
                  className="hover:text-white transition-colors cursor-pointer"
                >
                  {t.policies.contactPageTitle}
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => onNavigate('track', '/track')}
                  className="hover:text-white transition-colors cursor-pointer"
                >
                  {t.nav.track}
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => onNavigate('admin', '/admin')}
                  className="hover:text-white transition-colors cursor-pointer"
                >
                  {t.nav.admin}
                </button>
              </li>
            </ul>
          </div>

          {/* Contact Info */}
          <div>
            <h3 className="text-xs font-bold uppercase tracking-wider text-white mb-4">
              {t.footer.contactHeading}
            </h3>
            <ul className="space-y-2.5 text-sm text-[#CFC9BE]">
              <li className="font-mono-num">
                <span dir="ltr" className="inline-block">
                  {contact.whatsapp}
                </span>
              </li>
              <li>{contact.email}</li>
              <li>{pickText(contact.address, locale)}</li>
              <li className="pt-2">
                <SocialBrandButtons contact={contact} t={t} size="sm" includeWhatsApp />
              </li>
            </ul>
          </div>
        </div>

        <div className="pt-6 flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-[#9A948A]">
          <p>{t.footer.rights}</p>
          <p>{contact.brandName}</p>
        </div>
      </div>
    </footer>
  );
};
