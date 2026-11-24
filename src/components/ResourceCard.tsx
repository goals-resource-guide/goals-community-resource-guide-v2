import React, { useState } from 'react';
import {
  ArrowUpRight,
  Bookmark,
  BookmarkCheck,
  Check,
  Copy,
  MapPin,
  Navigation,
  Phone,
} from 'lucide-react';
import { CategoryDef, ResourceItem } from '../types/resource';

interface ResourceCardProps {
  resource: ResourceItem;
  catMap: Map<string, CategoryDef>;
  isSaved: boolean;
  onToggleSave: (id: number) => void;
  onOpenDetail: (resource: ResourceItem) => void;
  onSelectCategory: (catId: string) => void;
  largeText: boolean;
}

export const ResourceCard: React.FC<ResourceCardProps> = ({
  resource,
  catMap,
  isSaved,
  onToggleSave,
  onOpenDetail,
  onSelectCategory,
  largeText,
}) => {
  const [copiedPhone, setCopiedPhone] = useState(false);

  const primaryLabel = catMap.get(resource.primary)?.label || resource.rawCategory || 'Resource';
  const areaLabel =
    resource.city && resource.city !== 'Multiple Cities'
      ? `${resource.city}, ${resource.county}`
      : resource.county;

  // Build concise, unboxed eligibility/access metadata parts (zero pill soup)
  const signalTextParts: string[] = [];
  if (resource.signals.crisis247) signalTextParts.push('24-hour service mentioned');
  if (resource.signals.freeOrNoCost) signalTextParts.push('Free service mentioned');
  if (resource.signals.walkIn) signalTextParts.push('Walk-in mentioned');
  if (resource.signals.section8) signalTextParts.push('Section 8 / Vouchers');
  if (resource.signals.medicaidOrSnap) signalTextParts.push('Apple Health / SNAP');
  if (resource.signals.multilingual) signalTextParts.push('Multilingual');

  const excerpt =
    resource.details.length > 210
      ? resource.details.slice(0, 210).replace(/\s+\S*$/, '') + '…'
      : resource.details;

  const secondaryCategories = resource.tags
    .filter((t) => t !== resource.primary)
    .map((t) => ({ id: t, label: catMap.get(t)?.label }))
    .filter((x): x is { id: string; label: string } => Boolean(x.label))
    .slice(0, 3);

  const handleCopyPhone = async (e: React.MouseEvent) => {
    e.stopPropagation();
    if (!resource.phone) return;
    try {
      await navigator.clipboard.writeText(resource.phone);
      setCopiedPhone(true);
      setTimeout(() => setCopiedPhone(false), 1800);
    } catch {
      // Clipboard API unavailable
    }
  };

  return (
    <article
      className={`bg-white border rounded-xl p-5 sm:p-6 transition-colors duration-150 ${
        isSaved ? 'border-[#462269]/45 bg-[#FCFAFE]' : 'border-[#E4DDD4] hover:border-[#C8BFB2]'
      }`}
    >
      {/* Top Unboxed Metadata Line (Zero Pill Discipline) */}
      <div className="flex items-start justify-between gap-4">
        <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-[#5C5466]">
          <button
            type="button"
            onClick={() => onSelectCategory(resource.primary)}
            className="font-semibold text-[#462269] hover:underline underline-offset-2 cursor-pointer"
          >
            {primaryLabel}
          </button>
          <span aria-hidden="true">·</span>
          <span className="inline-flex items-center gap-1">
            <MapPin className="w-3.5 h-3.5 text-[#7A7084] shrink-0" aria-hidden="true" />
            <span>{areaLabel}</span>
          </span>
          {signalTextParts.slice(0, 2).map((sig) => (
            <React.Fragment key={sig}>
              <span aria-hidden="true">·</span>
              <span className="text-[#2F5A44] font-medium">{sig}</span>
            </React.Fragment>
          ))}
        </div>

        {/* Save to Referral Packet Button */}
        <button
          type="button"
          onClick={() => onToggleSave(resource.id)}
          aria-pressed={isSaved}
          className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
            isSaved
              ? 'bg-[#462269] text-white border-[#462269] hover:bg-[#331650]'
              : 'bg-[#FAF8F5] text-[#1F1A24] border-[#DDD5CA] hover:border-[#462269]/50 hover:text-[#462269]'
          }`}
        >
          {isSaved ? (
            <>
              <BookmarkCheck className="w-3.5 h-3.5" aria-hidden="true" />
              <span>In Packet</span>
            </>
          ) : (
            <>
              <Bookmark className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Save</span>
            </>
          )}
        </button>
      </div>

      {/* Title */}
      <h3
        className={`mt-2 font-editorial font-medium text-[#1F1A24] leading-snug ${
          largeText ? 'text-xl sm:text-2xl' : 'text-lg sm:text-[1.22rem]'
        }`}
      >
        <button
          type="button"
          onClick={() => onOpenDetail(resource)}
          className="text-left hover:text-[#462269] transition-colors cursor-pointer"
        >
          {resource.name}
        </button>
      </h3>

      {/* Scannable Summary */}
      {excerpt && (
        <p
          className={`mt-2 text-[#453D4F] leading-relaxed max-w-3xl ${
            largeText ? 'text-base' : 'text-sm'
          }`}
        >
          {excerpt}
        </p>
      )}

      {/* Secondary Cross-Categories as Quiet Inline Text */}
      {secondaryCategories.length > 0 && (
        <div className="mt-2.5 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-[#6A6175]">
          <span>Also covers:</span>
          {secondaryCategories.map((cat, idx) => (
            <React.Fragment key={cat.id}>
              {idx > 0 && <span aria-hidden="true">/</span>}
              <button
                type="button"
                onClick={() => onSelectCategory(cat.id)}
                className="hover:text-[#462269] hover:underline underline-offset-2 cursor-pointer"
              >
                {cat.label}
              </button>
            </React.Fragment>
          ))}
        </div>
      )}

      {/* Direct Action Bar */}
      <div className="mt-4 pt-3.5 border-t border-[#EFEAE2] flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-x-4 gap-y-2 text-xs sm:text-sm">
          {resource.signals.dialablePhone ? (
            <div className="inline-flex items-center gap-1.5">
              <a
                href={`tel:${resource.signals.dialablePhone}`}
                className="inline-flex items-center gap-1.5 font-mono tabular-nums font-medium text-[#1F1A24] hover:text-[#462269] whitespace-nowrap"
              >
                <Phone className="w-3.5 h-3.5 text-[#462269] shrink-0" aria-hidden="true" />
                <span>{resource.phone}</span>
              </a>
              <button
                type="button"
                onClick={handleCopyPhone}
                aria-label={`Copy phone number ${resource.phone}`}
                title="Copy phone number"
                className="p-1 text-[#766D80] hover:text-[#462269] rounded cursor-pointer"
              >
                {copiedPhone ? (
                  <Check className="w-3.5 h-3.5 text-[#2F5A44]" aria-hidden="true" />
                ) : (
                  <Copy className="w-3.5 h-3.5" aria-hidden="true" />
                )}
              </button>
            </div>
          ) : resource.phone ? (
            <span className="font-mono text-xs text-[#5C5466]">{resource.phone}</span>
          ) : null}

          {/^https?:\/\//i.test(resource.website) && (
            <a
              href={resource.website}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 font-medium text-[#462269] hover:underline underline-offset-4 whitespace-nowrap"
            >
              <span>Website</span>
              <ArrowUpRight className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
            </a>
          )}

          {resource.signals.mapsQuery && (
            <a
              href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(
                resource.signals.mapsQuery
              )}`}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 font-medium text-[#5C5466] hover:text-[#1F1A24] hover:underline underline-offset-4 whitespace-nowrap"
            >
              <Navigation className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              <span>Directions</span>
            </a>
          )}
        </div>

        <button
          type="button"
          onClick={() => onOpenDetail(resource)}
          className="text-xs font-semibold text-[#462269] hover:text-[#331650] hover:underline underline-offset-4 whitespace-nowrap shrink-0 cursor-pointer"
        >
          Details &amp; eligibility →
        </button>
      </div>
    </article>
  );
};
