import React from 'react';
import { toSafeSocialHref, toWhatsAppHref, type ContactInfo } from '../shared/commerce';
import type { Translations } from '../shared/i18n';

export const WhatsAppIcon: React.FC<{ className?: string }> = ({ className = 'w-4 h-4' }) => (
  <svg
    viewBox="0 0 24 24"
    fill="currentColor"
    aria-hidden="true"
    className={className}
  >
    <path d="M12.04 2C6.51 2 2 6.46 2 11.96c0 1.96.57 3.86 1.65 5.5L2.5 21.8l4.48-1.16a10.02 10.02 0 0 0 5.06 1.36h.01c5.52 0 9.95-4.46 9.95-9.96C22 6.53 17.56 2 12.04 2Zm5.8 14.13c-.24.69-1.42 1.32-1.97 1.4-.5.08-1.15.11-1.85-.11-.43-.14-.98-.32-1.69-.63-2.98-1.29-4.92-4.3-5.07-4.5-.15-.2-1.21-1.6-1.21-3.05 0-1.46.76-2.17 1.03-2.47.27-.3.59-.37.79-.37.2 0 .39 0 .56.01.18.01.42-.07.66.5.24.58.83 2.02.9 2.16.07.15.12.32.02.52-.1.2-.15.32-.3.5-.15.17-.31.38-.45.51-.15.15-.3.31-.13.6.17.3.77 1.27 1.65 2.06 1.13 1.01 2.09 1.32 2.39 1.47.3.15.47.13.65-.07.17-.2.74-.86.94-1.16.2-.3.4-.25.67-.15.27.1 1.72.81 2.02.96.3.15.49.22.56.35.08.13.08.73-.17 1.42Z" />
  </svg>
);

export const InstagramIcon: React.FC<{ className?: string }> = ({ className = 'w-4 h-4' }) => (
  <svg
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth={2}
    strokeLinecap="round"
    strokeLinejoin="round"
    aria-hidden="true"
    className={className}
  >
    <rect width="20" height="20" x="2" y="2" rx="5" ry="5" />
    <path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z" />
    <line x1="17.5" x2="17.51" y1="6.5" y2="6.5" />
  </svg>
);

export const TikTokIcon: React.FC<{ className?: string }> = ({ className = 'w-4 h-4' }) => (
  <svg
    viewBox="0 0 24 24"
    fill="none"
    aria-hidden="true"
    className={className}
  >
    <path
      d="M19.59 6.69a4.83 4.83 0 0 1-3.77-4.25V2h-3.45v13.67a2.89 2.89 0 0 1-2.88 2.5 2.89 2.89 0 0 1 0-5.78c.3 0 .59.05.87.13V9.01a6.34 6.34 0 0 0-.87-.06 6.34 6.34 0 0 0 0 12.68 6.34 6.34 0 0 0 6.34-6.34V8.42a8.2 8.2 0 0 0 4.78 1.53V6.5a4.85 4.85 0 0 1-1.02.19Z"
      fill="#25F4EE"
      transform="translate(-0.7, -0.5)"
    />
    <path
      d="M19.59 6.69a4.83 4.83 0 0 1-3.77-4.25V2h-3.45v13.67a2.89 2.89 0 0 1-2.88 2.5 2.89 2.89 0 0 1 0-5.78c.3 0 .59.05.87.13V9.01a6.34 6.34 0 0 0-.87-.06 6.34 6.34 0 0 0 0 12.68 6.34 6.34 0 0 0 6.34-6.34V8.42a8.2 8.2 0 0 0 4.78 1.53V6.5a4.85 4.85 0 0 1-1.02.19Z"
      fill="#FE2C55"
      transform="translate(0.7, 0.5)"
    />
    <path
      d="M19.59 6.69a4.83 4.83 0 0 1-3.77-4.25V2h-3.45v13.67a2.89 2.89 0 0 1-2.88 2.5 2.89 2.89 0 0 1 0-5.78c.3 0 .59.05.87.13V9.01a6.34 6.34 0 0 0-.87-.06 6.34 6.34 0 0 0 0 12.68 6.34 6.34 0 0 0 6.34-6.34V8.42a8.2 8.2 0 0 0 4.78 1.53V6.5a4.85 4.85 0 0 1-1.02.19Z"
      fill="#FFFFFF"
    />
  </svg>
);

interface SocialBrandButtonsProps {
  contact: ContactInfo;
  t: Translations;
  size?: 'sm' | 'md';
  includeWhatsApp?: boolean;
}

export const SocialBrandButtons: React.FC<SocialBrandButtonsProps> = ({
  contact,
  t,
  size = 'sm',
  includeWhatsApp = true,
}) => {
  const whatsappUrl = includeWhatsApp ? toWhatsAppHref(contact.whatsapp) : '';
  const instagramUrl = toSafeSocialHref(contact.instagram);
  const tiktokUrl = toSafeSocialHref(contact.tiktok);

  if (!whatsappUrl && !instagramUrl && !tiktokUrl) return null;

  const btnSizing =
    size === 'md'
      ? 'px-4 py-2.5 text-xs sm:text-sm gap-2 rounded-xl'
      : 'px-3.5 py-2 text-xs gap-1.5 rounded-lg';

  const iconSizing = size === 'md' ? 'w-4 h-4' : 'w-3.5 h-3.5';

  return (
    <div className="flex flex-wrap items-center gap-2.5">
      {whatsappUrl && (
        <a
          href={whatsappUrl}
          target="_blank"
          rel="noopener noreferrer"
          aria-label={t.admin.whatsappLabel}
          className={`inline-flex items-center justify-center font-bold text-white bg-[#25D366] hover:bg-[#1EBE5D] shadow-xs transition-all hover:-translate-y-0.5 ${btnSizing}`}
        >
          <WhatsAppIcon className={`${iconSizing} shrink-0`} />
          <span>{t.admin.whatsappLabel}</span>
        </a>
      )}

      {instagramUrl && (
        <a
          href={instagramUrl}
          target="_blank"
          rel="noopener noreferrer"
          aria-label={t.admin.instagramLabel}
          className={`inline-flex items-center justify-center font-bold text-white bg-linear-to-tr from-[#F58529] via-[#DD2A7B] to-[#8134AF] hover:opacity-95 shadow-xs transition-all hover:-translate-y-0.5 ${btnSizing}`}
        >
          <InstagramIcon className={`${iconSizing} shrink-0`} />
          <span>{t.admin.instagramLabel}</span>
        </a>
      )}

      {tiktokUrl && (
        <a
          href={tiktokUrl}
          target="_blank"
          rel="noopener noreferrer"
          aria-label={t.admin.tiktokLabel}
          className={`inline-flex items-center justify-center font-bold text-white bg-[#010101] hover:bg-[#1A1A1A] border border-white/25 shadow-xs transition-all hover:-translate-y-0.5 ${btnSizing}`}
        >
          <TikTokIcon className={`${iconSizing} shrink-0`} />
          <span>{t.admin.tiktokLabel}</span>
        </a>
      )}
    </div>
  );
};
