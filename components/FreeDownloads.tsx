import React from 'react';
import { Download, FileText, MessageCircle, Share2 } from 'lucide-react';
import { FREE_DOWNLOADS, freeDownloadsByIds, type FreeDownload } from '../utils/freeDownloads.ts';
import { whatsappUrl } from '../utils/socialLinks.ts';
import { trackEvent } from '../services/analytics.ts';

interface FreeDownloadsProps {
  /** Which downloads to show. Defaults to all three. */
  ids?: FreeDownload['id'][];
  heading?: string;
}

/**
 * Free PDF downloads — no login, no form (trust-first).
 * Soft CTA beside downloads: share with a fellow PE teacher / book free pilot.
 */
export const FreeDownloads: React.FC<FreeDownloadsProps> = ({
  ids,
  heading = 'Free Downloads for PE Teachers'
}) => {
  const downloads = ids ? freeDownloadsByIds(ids) : FREE_DOWNLOADS;

  const handleDownload = (d: FreeDownload) => {
    trackEvent('resource_downloaded', {
      resource_name: d.title,
      resource_type: 'Free PDF Download',
      format: 'pdf',
      page_location: typeof window !== 'undefined' ? window.location.pathname : ''
    });
  };

  return (
    <section
      aria-label={heading}
      className="bg-white border-2 border-[#D4A017] rounded-2xl p-6 sm:p-8 space-y-5 print:hidden"
    >
      <div className="space-y-1">
        <p className="text-xs font-extrabold uppercase tracking-wider text-[#0D2B52]/70">
          Free · No login needed · Print &amp; use
        </p>
        <h2 className="text-xl sm:text-2xl font-black text-[#0D2B52] font-display">{heading}</h2>
        <p className="text-sm text-slate-600 leading-relaxed">
          Download, print and use on the ground. Share with a fellow PE teacher — that helps us reach more schools.
        </p>
      </div>

      <div className={`grid grid-cols-1 ${downloads.length > 1 ? 'md:grid-cols-3' : ''} gap-4`}>
        {downloads.map((d) => (
          <article
            key={d.id}
            className="bg-[#F5F7FA] border border-slate-200 rounded-xl p-5 flex flex-col gap-3"
          >
            <div className="flex items-start gap-2.5">
              <FileText size={22} className="text-[#0D2B52] shrink-0 mt-0.5" />
              <h3 className="text-sm sm:text-base font-black text-[#0D2B52] leading-snug">{d.title}</h3>
            </div>
            <p className="text-xs sm:text-sm text-slate-600 leading-relaxed flex-1">{d.description}</p>
            <p className="text-xs font-bold text-slate-500">{d.meta}</p>
            <div className="flex flex-wrap gap-2">
              <a
                href={d.href}
                download
                onClick={() => handleDownload(d)}
                className="min-h-[44px] px-4 py-2.5 bg-[#0D2B52] hover:bg-[#164077] text-white font-bold text-xs sm:text-sm rounded-xl inline-flex items-center justify-center gap-2 transition-colors"
              >
                <Download size={16} className="text-[#D4A017]" />
                <span>Download Free PDF</span>
              </a>
              <a
                href={`https://wa.me/?text=${encodeURIComponent(
                  `Free for PE teachers: ${d.title} - download from https://smartpeindia.app${d.href}`
                )}`}
                target="_blank"
                rel="noopener noreferrer"
                aria-label={`Share ${d.title} on WhatsApp`}
                className="min-h-[44px] px-3.5 py-2.5 bg-white hover:bg-slate-100 text-[#0D2B52] border border-slate-300 font-bold text-xs sm:text-sm rounded-xl inline-flex items-center justify-center gap-2 transition-colors"
              >
                <Share2 size={15} className="text-[#D4A017]" />
                <span>Share</span>
              </a>
            </div>
          </article>
        ))}
      </div>

      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-1 border-t border-slate-200">
        <p className="text-xs sm:text-sm text-slate-600 font-medium">
          Want this for your whole PE department? Schools get a <strong>free 1-term pilot</strong>, no card needed.
        </p>
        <a
          href={whatsappUrl('Hello SmartPE India, I downloaded a free PDF. I want to know about the free 1-term school pilot.')}
          target="_blank"
          rel="noopener noreferrer"
          className="min-h-[44px] px-4 py-2.5 bg-[#D4A017] hover:bg-[#b98d14] text-[#0D2B52] font-extrabold text-xs sm:text-sm rounded-xl inline-flex items-center justify-center gap-2 transition-colors shrink-0"
        >
          <MessageCircle size={15} />
          <span>Book Free Pilot on WhatsApp</span>
        </a>
      </div>
    </section>
  );
};

export default FreeDownloads;
