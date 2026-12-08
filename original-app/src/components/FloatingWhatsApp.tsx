import React from 'react';
import { toWhatsAppHref, type ContactInfo } from '../shared/commerce';
import type { Translations } from '../shared/i18n';
import { WhatsAppIcon } from './SocialBrandButtons';

interface FloatingWhatsAppProps {
  contact: ContactInfo;
  enabled: boolean;
  t: Translations;
  liftAboveStickyBar?: boolean;
}

export const FloatingWhatsApp: React.FC<FloatingWhatsAppProps> = ({
  contact,
  enabled,
  t,
  liftAboveStickyBar,
}) => {
  const href = toWhatsAppHref(contact.whatsapp);
  if (!enabled || !href) return null;

  return (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      aria-label={t.footer.whatsappCta}
      title={t.footer.whatsappCta}
      className={`fixed end-4 sm:end-6 z-30 w-12 h-12 sm:w-13 sm:h-13 rounded-full bg-[#25D366] hover:bg-[#1EBE5D] text-white shadow-lg border border-white/25 flex items-center justify-center transition-all hover:scale-105 ${
        liftAboveStickyBar ? 'bottom-18 md:bottom-6' : 'bottom-5 sm:bottom-6'
      }`}
    >
      <WhatsAppIcon className="w-6 h-6 shrink-0" />
    </a>
  );
};

