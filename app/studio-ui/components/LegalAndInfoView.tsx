import React from 'react';
import { AlertTriangle, Clock, Mail, MapPin, Ruler } from 'lucide-react';
import {
  pickText,
  toWhatsAppHref,
  type ContactInfo,
  type Locale,
  type PolicyPage,
  type PolicySlug,
  type ProductConfig,
} from '../shared/commerce';
import type { Translations } from '../shared/i18n';
import type { AppRoute } from './Header';
import { SocialBrandButtons, WhatsAppIcon } from './SocialBrandButtons';

interface LegalAndInfoViewProps {
  mode: 'policy' | 'size-guide' | 'contact';
  activeSlug?: PolicySlug;
  policies: PolicyPage[];
  product: ProductConfig;
  contact: ContactInfo;
  locale: Locale;
  t: Translations;
  onNavigate: (route: AppRoute, hash?: string) => void;
  onOpenProduct: () => void;
}

const ALL_SLUGS: PolicySlug[] = [
  'privacy',
  'terms',
  'shipping',
  'returns',
  'payment',
  'cookies',
  'about',
  'faq',
];

export const LegalAndInfoView: React.FC<LegalAndInfoViewProps> = ({
  mode,
  activeSlug = 'privacy',
  policies,
  product,
  contact,
  locale,
  t,
  onNavigate,
  onOpenProduct,
}) => {
  const activePolicy =
    policies.find((p) => p.slug === activeSlug) || policies[0];

  const whatsappHref = toWhatsAppHref(contact.whatsapp);

  return (
    <section className="py-10 sm:py-14 px-4 sm:px-6 max-w-6xl mx-auto">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Sidebar Navigation */}
        <aside className="lg:col-span-4 bg-[#F7F4EF] border border-[#EAE2D6] rounded-lg p-4 sm:p-5 space-y-2">
          <p className="text-xs font-bold text-[#6E655A] px-2 pb-1">{t.policies.title}</p>
          <div className="space-y-1">
            {ALL_SLUGS.map((slug) => {
              const selected = mode === 'policy' && activePolicy?.slug === slug;
              return (
                <button
                  key={slug}
                  type="button"
                  onClick={() => onNavigate('policy', `/policies/${slug}`)}
                  className={`w-full text-start px-3 py-2 text-xs sm:text-sm font-medium rounded-md transition-colors cursor-pointer ${
                    selected
                      ? 'bg-[#111111] text-white'
                      : 'text-[#111111] hover:bg-[#EAE2D6]/60'
                  }`}
                >
                  {t.policies.slugs[slug]}
                </button>
              );
            })}
            <button
              type="button"
              onClick={() => onNavigate('size-guide', '/size-guide')}
              className={`w-full text-start px-3 py-2 text-xs sm:text-sm font-medium rounded-md transition-colors cursor-pointer ${
                mode === 'size-guide'
                  ? 'bg-[#111111] text-white'
                  : 'text-[#111111] hover:bg-[#EAE2D6]/60'
              }`}
            >
              {t.policies.sizeGuidePageTitle}
            </button>
            <button
              type="button"
              onClick={() => onNavigate('contact', '/contact')}
              className={`w-full text-start px-3 py-2 text-xs sm:text-sm font-medium rounded-md transition-colors cursor-pointer ${
                mode === 'contact'
                  ? 'bg-[#111111] text-white'
                  : 'text-[#111111] hover:bg-[#EAE2D6]/60'
              }`}
            >
              {t.policies.contactPageTitle}
            </button>
          </div>
        </aside>

        {/* Main Content */}
        <div className="lg:col-span-8 bg-white border border-[#EAE2D6] rounded-lg p-6 sm:p-8 space-y-6">
          {mode === 'policy' && activePolicy && (
            <>
              <div className="space-y-3 pb-5 border-b border-[#EAE2D6]">
                <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#111111]">
                  {pickText(activePolicy.title, locale)}
                </h1>
                <p className="text-xs text-[#6E655A]">
                  {t.policies.lastUpdated}{' '}
                  <span dir="ltr" className="inline-block font-mono-num">
                    {new Date(activePolicy.updatedAt).toLocaleDateString()}
                  </span>
                </p>

                {activePolicy.requiresLegalReview && (
                  <div
                    role="note"
                    className="p-3.5 bg-[#FAF6EE] border border-[#D4B483] rounded-md flex items-start gap-2.5 text-xs text-[#5C431C]"
                  >
                    <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
                    <span className="font-medium">{t.policies.draftNotice}</span>
                  </div>
                )}
              </div>

              <div className="space-y-4 text-sm sm:text-base text-[#33302B] leading-relaxed whitespace-pre-line">
                {pickText(activePolicy.content, locale)}
              </div>
            </>
          )}

          {mode === 'size-guide' && (
            <>
              <div className="space-y-2 pb-5 border-b border-[#EAE2D6]">
                <div className="inline-flex items-center gap-2 text-xs font-semibold text-[#6E655A]">
                  <Ruler className="w-4 h-4" />
                  <span>{contact.brandName}</span>
                </div>
                <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#111111]">
                  {t.policies.sizeGuidePageTitle}
                </h1>
                <p className="text-sm text-[#5C574F]">{t.pdp.sizeGuideNote}</p>
              </div>

              <table className="w-full text-sm border border-[#EAE2D6]">
                <thead className="bg-[#F7F4EF]">
                  <tr>
                    <th className="py-3 px-4 text-start font-semibold text-[#111111]">
                      {t.pdp.sizeGuideEu}
                    </th>
                    <th className="py-3 px-4 text-start font-semibold text-[#111111]">
                      {t.pdp.sizeGuideCm}
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {product.sizeGuide.map((row) => (
                    <tr key={row.eu} className="border-t border-[#EAE2D6]">
                      <td className="py-3 px-4 font-bold font-mono-num text-[#111111]">{row.eu}</td>
                      <td className="py-3 px-4 font-mono-num text-[#4A453E]">
                        <span dir="ltr" className="inline-block">{row.cm} cm</span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>

              <div>
                <button
                  type="button"
                  onClick={onOpenProduct}
                  className="px-5 py-3 bg-[#111111] text-white text-sm font-semibold rounded-md hover:bg-[#2A2825] cursor-pointer"
                >
                  {t.catalog.selectColorSize}
                </button>
              </div>
            </>
          )}

          {mode === 'contact' && (
            <>
              <div className="space-y-2 pb-5 border-b border-[#EAE2D6]">
                <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#111111]">
                  {t.policies.contactPageTitle}
                </h1>
                <p className="text-sm text-[#5C574F]">{t.footer.tagline}</p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <a
                  href={whatsappHref || '#'}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="p-4 bg-[#F7F4EF] border border-[#EAE2D6] rounded-lg space-y-1.5 hover:border-[#25D366] transition-colors"
                >
                  <div className="flex items-center gap-2 text-xs font-semibold text-[#111111]">
                    <span className="w-6 h-6 rounded-full bg-[#25D366] text-white inline-flex items-center justify-center shrink-0">
                      <WhatsAppIcon className="w-3.5 h-3.5" />
                    </span>
                    <span>{t.admin.whatsappLabel}</span>
                  </div>
                  <p className="text-sm font-bold font-mono-num text-[#111111]">
                    <span dir="ltr" className="inline-block">{contact.whatsapp}</span>
                  </p>
                </a>

                <a
                  href={`mailto:${contact.email}`}
                  className="p-4 bg-[#F7F4EF] border border-[#EAE2D6] rounded-lg space-y-1.5 hover:border-[#111111] transition-colors"
                >
                  <div className="flex items-center gap-2 text-xs font-semibold text-[#6E655A]">
                    <Mail className="w-4 h-4 text-[#111111]" />
                    <span>{t.admin.emailLabel}</span>
                  </div>
                  <p className="text-sm font-bold text-[#111111]">
                    <span dir="ltr" className="inline-block">{contact.email}</span>
                  </p>
                </a>

                <div className="p-4 bg-[#F7F4EF] border border-[#EAE2D6] rounded-lg space-y-1.5">
                  <div className="flex items-center gap-2 text-xs font-semibold text-[#6E655A]">
                    <MapPin className="w-4 h-4 text-[#111111]" />
                    <span>{contact.brandName}</span>
                  </div>
                  <p className="text-sm font-medium text-[#111111]">
                    {pickText(contact.address, locale)}
                  </p>
                </div>

                <div className="p-4 bg-[#F7F4EF] border border-[#EAE2D6] rounded-lg space-y-1.5">
                  <div className="flex items-center gap-2 text-xs font-semibold text-[#6E655A]">
                    <Clock className="w-4 h-4 text-[#111111]" />
                    <span>{t.footer.supportLinks}</span>
                  </div>
                  <p className="text-sm font-medium text-[#111111]">
                    {pickText(contact.hours, locale)}
                  </p>
                  <a href={`tel:${contact.phone}`} dir="ltr" className="inline-block text-sm font-semibold underline-offset-4 hover:underline">
                    {contact.phone}
                  </a>
                </div>
              </div>

              <div className="pt-2">
                <SocialBrandButtons contact={contact} t={t} size="md" includeWhatsApp />
              </div>
            </>
          )}
        </div>
      </div>
    </section>
  );
};
