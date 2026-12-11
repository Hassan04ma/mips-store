import React, { useEffect, useState } from 'react';
import { Pause, Play } from 'lucide-react';
import {
  pickText,
  type ColorKey,
  type Locale,
  type ProductConfig,
  type VideoSettings,
} from '../shared/commerce';
import type { Translations } from '../shared/i18n';

interface CraftVideoSectionProps {
  video: VideoSettings;
  product: ProductConfig;
  locale: Locale;
  t: Translations;
  onOpenProduct: (colorKey: ColorKey) => void;
}

export const CraftVideoSection: React.FC<CraftVideoSectionProps> = ({
  video,
  product,
  locale,
  t,
  onOpenProduct,
}) => {
  const [isPlaying, setIsPlaying] = useState(true);
  const [frameIndex, setFrameIndex] = useState(0);
  const [selectedClipIdx, setSelectedClipIdx] = useState(0);
  const frames = product.colors.filter((c) => c.enabled);

  const realClips: Array<{
    id: string;
    url: string;
    poster: string;
    label: { ar: string; fr: string; en: string };
  }> = [
    ...(video.videoUrl
      ? [
          {
            id: 'main-video',
            url: video.videoUrl,
            poster: video.posterUrl || '/assets/real-studio/beige-sides.webp',
            label: { ar: 'التشكيلة كاملة', fr: 'Collection complète', en: 'Full Lineup' },
          },
        ]
      : []),
    {
      id: 'clip-beige',
      url: '/assets/aistudio/WhatsApp_Video_2026-12-06_at_16.25.02_e61db693.mp4',
      poster: '/assets/real-studio/beige-sides.webp',
      label: { ar: 'بيج 360°', fr: 'Beige 360°', en: 'Beige 360°' },
    },
    {
      id: 'clip-grey',
      url: '/assets/aistudio/WhatsApp_Video_2026-12-06_at_16.24.50_a268192f.mp4',
      poster: '/assets/real-studio/grey-sides.webp',
      label: { ar: 'رمادي 360°', fr: 'Gris 360°', en: 'Grey 360°' },
    },
    {
      id: 'clip-olive-brown',
      url: '/assets/aistudio/WhatsApp_Video_2026-12-06_at_16.24.57_5ff5ab36.mp4',
      poster: '/assets/real-studio/olive-sides.webp',
      label: { ar: 'زيتوني وبني', fr: 'Olive & Marron', en: 'Olive & Brown' },
    },
    {
      id: 'clip-hands',
      url: '/assets/aistudio/WhatsApp_Video_2026-12-06_at_16.24.52_8066d7db.mp4',
      poster: '/assets/real-studio/brown-sides.webp',
      label: { ar: 'فحص عن قرب', fr: 'Vue réelle', en: 'Close-Up' },
    },
  ];

  const activeClip = realClips[selectedClipIdx % Math.max(1, realClips.length)];

  useEffect(() => {
    if (video.videoUrl || !isPlaying || frames.length <= 1) return;
    const timer = window.setInterval(() => {
      setFrameIndex((prev) => (prev + 1) % frames.length);
    }, 2800);
    return () => window.clearInterval(timer);
  }, [video.videoUrl, isPlaying, frames.length]);

  if (!video.enabled) return null;

  const activeColor = frames[frameIndex % Math.max(1, frames.length)] || product.colors[0];

  return (
    <section
      id="video-section"
      className="border-y py-14 sm:py-20 px-4 sm:px-6"
      style={{ backgroundColor: 'var(--theme-surface)', borderColor: 'var(--theme-border)' }}
    >
      <div className="max-w-7xl mx-auto grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-center">
        {/* Video / Interactive Showcase Stage */}
        <div className="lg:col-span-7 space-y-3">
          <div className="relative aspect-video w-full rounded-2xl overflow-hidden bg-[#141413] border border-[#D8CEBA]">
            {video.videoUrl && activeClip ? (
              <video
                key={activeClip.url}
                src={activeClip.url}
                poster={activeClip.poster}
                controls
                playsInline
                preload="metadata"
                className="w-full h-full object-contain bg-[#141413]"
              />
            ) : (
              <>
                <img
              loading="lazy"
              decoding="async"
                  src={activeColor.images[0]?.url || video.posterUrl}
                  alt={pickText(activeColor.name, locale)}
                  referrerPolicy="no-referrer"
                  className={`w-full h-full object-cover transition-all duration-1000 ${
                    isPlaying ? 'scale-105' : 'scale-100'
                  }`}
                />
                <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/15 to-transparent" />

                <div className="absolute bottom-4 inset-x-4 sm:bottom-6 sm:inset-x-6 flex items-end justify-between gap-4 text-white">
                  <div>
                    <p className="text-xs text-[#EAE2D6] mb-1">
                      MIPS STORE · {pickText(activeColor.name, locale)}
                    </p>
                    <p className="text-sm sm:text-base font-semibold">
                      {t.pdp.stitchingBadge}
                    </p>
                  </div>

                  <button
                    type="button"
                    onClick={() => setIsPlaying((p) => !p)}
                    aria-label={isPlaying ? t.video.pause : t.video.play}
                    className="inline-flex items-center gap-2 px-3.5 py-2 rounded-md bg-white text-[#111111] text-xs font-semibold hover:bg-[#EAE2D6] transition-colors shrink-0 cursor-pointer"
                  >
                    {isPlaying ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
                    <span>{isPlaying ? t.video.pause : t.video.play}</span>
                  </button>
                </div>

                {/* Color Reel Progress Bar */}
                <div className="absolute top-3 inset-x-4 flex gap-1.5">
                  {frames.map((c, idx) => (
                    <button
                      key={c.key}
                      type="button"
                      aria-label={pickText(c.name, locale)}
                      onClick={() => setFrameIndex(idx)}
                      className={`h-1 flex-1 rounded-full transition-colors cursor-pointer ${
                        idx === frameIndex % frames.length ? 'bg-white' : 'bg-white/35'
                      }`}
                    />
                  ))}
                </div>
              </>
            )}
          </div>

          {video.videoUrl && (
            <div className="flex flex-wrap items-center gap-2">
              {realClips.map((clip, idx) => {
                const selected = idx === selectedClipIdx % realClips.length;
                return (
                  <button
                    key={clip.id}
                    type="button"
                    onClick={() => setSelectedClipIdx(idx)}
                    className={`px-3 py-1.5 rounded-full text-xs font-semibold border transition-colors cursor-pointer ${
                      selected
                        ? 'bg-[#141413] text-white border-[#141413]'
                        : 'bg-white text-[#141413] border-[#D8CEBA] hover:border-[#141413]'
                    }`}
                  >
                    {pickText(clip.label, locale)}
                  </button>
                );
              })}
            </div>
          )}
        </div>

        {/* Craftsmanship Highlights */}
        <div className="lg:col-span-5 space-y-6">
          <div>
            <p className="text-[11px] font-bold tracking-widest uppercase text-[#6E655A] mb-2">
              {t.video.kicker}
            </p>
            <h2 className="font-condensed text-3xl sm:text-4xl font-extrabold uppercase text-[#141413] [text-wrap:balance]">
              {pickText(video.title, locale)}
            </h2>
            <p className="text-sm text-[#4A453E] mt-2 leading-relaxed">
              {pickText(video.subtitle, locale)}
            </p>
          </div>

          <div className="space-y-4 pt-2 border-t border-[#DED4C4]">
            <div>
              <h3 className="text-sm font-semibold text-[#141413]">{t.video.highlight1Title}</h3>
              <p className="text-xs sm:text-sm text-[#5C574F] mt-0.5">{t.video.highlight1Desc}</p>
            </div>
            <div>
              <h3 className="text-sm font-semibold text-[#141413]">{t.video.highlight2Title}</h3>
              <p className="text-xs sm:text-sm text-[#5C574F] mt-0.5">{t.video.highlight2Desc}</p>
            </div>
            <div>
              <h3 className="text-sm font-semibold text-[#141413]">{t.video.highlight3Title}</h3>
              <p className="text-xs sm:text-sm text-[#5C574F] mt-0.5">{t.video.highlight3Desc}</p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => onOpenProduct(activeColor.key)}
            style={{ backgroundColor: 'var(--theme-ink)' }}
            className="px-7 py-3.5 text-[#FAF8F1] text-xs font-bold uppercase tracking-wider theme-cta-radius hover:opacity-90 transition-opacity cursor-pointer"
          >
            {t.catalog.selectColorSize}
          </button>
        </div>
      </div>
    </section>
  );
};
