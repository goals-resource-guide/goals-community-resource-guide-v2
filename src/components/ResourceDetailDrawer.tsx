import React, { useEffect, useState } from 'react';
import {
  ArrowUpRight,
  Bookmark,
  BookmarkCheck,
  Check,
  Copy,
  MapPin,
  Navigation,
  Phone,
  Share2,
  X,
} from 'lucide-react';
import { CategoryDef, ResourceItem } from '../types/resource';

interface ResourceDetailDrawerProps {
  resource: ResourceItem | null;
  catMap: Map<string, CategoryDef>;
  isSaved: boolean;
  onToggleSave: (id: number) => void;
  onClose: () => void;
  onFilterByCategory: (catId: string) => void;
  onFilterByCounty: (county: string) => void;
}

export const ResourceDetailDrawer: React.FC<ResourceDetailDrawerProps> = ({
  resource,
  catMap,
  isSaved,
  onToggleSave,
  onClose,
  onFilterByCategory,
  onFilterByCounty,
}) => {
  const [copiedField, setCopiedField] = useState<'phone' | 'address' | 'share' | null>(null);

  useEffect(() => {
    if (!resource) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [resource, onClose]);

  if (!resource) return null;

  const primaryLabel = catMap.get(resource.primary)?.label || resource.rawCategory;

  const copyValue = async (text: string, field: 'phone' | 'address' | 'share') => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedField(field);
      setTimeout(() => setCopiedField(null), 1800);
    } catch {
      // Clipboard unavailable
    }
  };

  const handleCopyShareLink = () => {
    const url = new URL(window.location.href);
    url.searchParams.set('resource', String(resource.id));
    copyValue(url.toString(), 'share');
  };

  const extractedHighlights: string[] = [];
  if (resource.signals.crisis247) extractedHighlights.push('24/7 or crisis access mentioned');
  if (resource.signals.freeOrNoCost) extractedHighlights.push('Listing mentions a free or no-cost service');
  if (resource.signals.walkIn) extractedHighlights.push('Listing mentions walk-in or drop-in access');
  if (resource.signals.section8) extractedHighlights.push('Section 8 / voucher-related');
  if (resource.signals.medicaidOrSnap) extractedHighlights.push('Apple Health / SNAP / SSI aligned');
  if (resource.signals.multilingual) extractedHighlights.push('Spanish or multilingual access');

  return (
    <div
      className="no-print fixed inset-0 z-50 flex justify-end"
      role="dialog"
      aria-modal="true"
      aria-labelledby="detail-drawer-title"
    >
      <div
        className="fixed inset-0 bg-[#1F1A24]/45 backdrop-blur-[1px]"
        onClick={onClose}
      />

      <div className="relative z-10 w-full max-w-xl bg-white h-full flex flex-col shadow-2xl border-l border-[#E4DDD4]">
        {/* Top Bar */}
        <div className="px-6 py-4 border-b border-[#E4DDD4] flex items-center justify-between gap-4 bg-[#FAF8F5]">
          <div className="text-xs font-medium text-[#5C5466] truncate">
            <span className="text-[#462269] font-semibold">{primaryLabel}</span>
            <span className="mx-2" aria-hidden="true">
              ·
            </span>
            <span>{resource.county}</span>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close resource details"
            className="p-1.5 text-[#5C5466] hover:text-[#1F1A24] rounded-lg cursor-pointer"
          >
            <X className="w-5 h-5" aria-hidden="true" />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto px-6 py-6 space-y-6">
          <div>
            <h2
              id="detail-drawer-title"
              className="font-editorial text-2xl sm:text-[1.7rem] font-medium text-[#1F1A24] leading-snug"
            >
              {resource.name}
            </h2>

            {/* Primary Actions */}
            <div className="mt-4 flex flex-wrap gap-2.5">
              <button
                type="button"
                onClick={() => onToggleSave(resource.id)}
                className={`inline-flex items-center gap-2 px-4 py-2 text-sm font-semibold rounded-lg border transition-colors cursor-pointer ${
                  isSaved
                    ? 'bg-[#462269] text-white border-[#462269] hover:bg-[#331650]'
                    : 'bg-[#FAF8F5] text-[#1F1A24] border-[#DDD5CA] hover:border-[#462269]'
                }`}
              >
                {isSaved ? (
                  <>
                    <BookmarkCheck className="w-4 h-4" aria-hidden="true" />
                    <span>Saved in Packet</span>
                  </>
                ) : (
                  <>
                    <Bookmark className="w-4 h-4" aria-hidden="true" />
                    <span>Add to Resource Packet</span>
                  </>
                )}
              </button>

              {/^https?:\/\//i.test(resource.website) && (
                <a
                  href={resource.website}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 px-4 py-2 text-sm font-semibold text-[#462269] bg-[#F3EDF8] hover:bg-[#E7DBF3] rounded-lg transition-colors"
                >
                  <span>Visit Website</span>
                  <ArrowUpRight className="w-4 h-4" aria-hidden="true" />
                </a>
              )}

              <button
                type="button"
                onClick={handleCopyShareLink}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 text-sm font-medium text-[#5C5466] hover:text-[#1F1A24] border border-[#DDD5CA] rounded-lg transition-colors cursor-pointer"
              >
                {copiedField === 'share' ? (
                  <>
                    <Check className="w-4 h-4 text-[#2F5A44]" aria-hidden="true" />
                    <span className="text-[#2F5A44]">Link Copied</span>
                  </>
                ) : (
                  <>
                    <Share2 className="w-4 h-4" aria-hidden="true" />
                    <span>Share</span>
                  </>
                )}
              </button>
            </div>
          </div>

          {/* Full Program Description */}
          <div className="pt-5 border-t border-[#EFEAE2]">
            <h3 className="text-xs font-semibold text-[#5C5466] tracking-wide mb-2">
              How to get help &amp; eligibility
            </h3>
            <p className="text-[15px] text-[#2B2433] leading-relaxed whitespace-pre-line">
              {resource.details ||
                'Contact this provider directly to confirm current program eligibility, hours, and intake instructions.'}
            </p>
          </div>

          {/* Extracted Access Highlights */}
          {extractedHighlights.length > 0 && (
            <div className="pt-5 border-t border-[#EFEAE2]">
              <h3 className="text-xs font-semibold text-[#5C5466] tracking-wide mb-2">
                Key signals detected from listing
              </h3>
              <ul className="space-y-1.5 text-sm text-[#2F5A44]">
                {extractedHighlights.map((item) => (
                  <li key={item} className="flex items-center gap-2">
                    <Check className="w-4 h-4 shrink-0" aria-hidden="true" />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}

          {/* Structured Definition List (Institutional Reference Pattern) */}
          <dl className="pt-5 border-t border-[#EFEAE2] divide-y divide-[#EFEAE2] text-sm">
            {resource.phone && (
              <div className="py-3 flex items-start justify-between gap-4">
                <dt className="text-xs font-semibold text-[#5C5466] w-32 shrink-0 pt-0.5">
                  Phone
                </dt>
                <dd className="flex-1 flex items-center justify-between gap-2 min-w-0">
                  {resource.signals.dialablePhone ? (
                    <a
                      href={`tel:${resource.signals.dialablePhone}`}
                      className="font-mono tabular-nums font-medium text-[#462269] hover:underline flex items-center gap-1.5"
                    >
                      <Phone className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                      <span>{resource.phone}</span>
                    </a>
                  ) : (
                    <span className="font-mono text-[#1F1A24]">{resource.phone}</span>
                  )}
                  <button
                    type="button"
                    onClick={() => copyValue(resource.phone, 'phone')}
                    className="text-xs text-[#5C5466] hover:text-[#462269] inline-flex items-center gap-1 shrink-0 cursor-pointer"
                  >
                    {copiedField === 'phone' ? (
                      <>
                        <Check className="w-3.5 h-3.5 text-[#2F5A44]" />
                        <span>Copied</span>
                      </>
                    ) : (
                      <>
                        <Copy className="w-3.5 h-3.5" />
                        <span>Copy</span>
                      </>
                    )}
                  </button>
                </dd>
              </div>
            )}

            {resource.address && (
              <div className="py-3 flex items-start justify-between gap-4">
                <dt className="text-xs font-semibold text-[#5C5466] w-32 shrink-0 pt-0.5">
                  Address / Intake
                </dt>
                <dd className="flex-1 space-y-2 min-w-0">
                  <p className="text-[#1F1A24]">{resource.address}</p>
                  <div className="flex items-center gap-4 text-xs">
                    {resource.signals.mapsQuery && (
                      <a
                        href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(
                          resource.signals.mapsQuery
                        )}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 font-semibold text-[#462269] hover:underline"
                      >
                        <Navigation className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>Open in Google Maps</span>
                      </a>
                    )}
                    <button
                      type="button"
                      onClick={() => copyValue(resource.address, 'address')}
                      className="inline-flex items-center gap-1 text-[#5C5466] hover:text-[#1F1A24] cursor-pointer"
                    >
                      {copiedField === 'address' ? (
                        <>
                          <Check className="w-3.5 h-3.5 text-[#2F5A44]" />
                          <span>Copied</span>
                        </>
                      ) : (
                        <>
                          <Copy className="w-3.5 h-3.5" />
                          <span>Copy address</span>
                        </>
                      )}
                    </button>
                  </div>
                </dd>
              </div>
            )}

            <div className="py-3 flex items-start justify-between gap-4">
              <dt className="text-xs font-semibold text-[#5C5466] w-32 shrink-0 pt-0.5">
                Service Area
              </dt>
              <dd className="flex-1 flex flex-wrap items-center gap-x-2 gap-y-1">
                <button
                  type="button"
                  onClick={() => {
                    onFilterByCounty(resource.county);
                    onClose();
                  }}
                  className="inline-flex items-center gap-1 text-[#462269] font-medium hover:underline cursor-pointer"
                >
                  <MapPin className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>{resource.county}</span>
                </button>
                {resource.city && resource.city !== 'Multiple Cities' && (
                  <span className="text-[#5C5466]">({resource.city})</span>
                )}
              </dd>
            </div>

            <div className="py-3 flex items-start justify-between gap-4">
              <dt className="text-xs font-semibold text-[#5C5466] w-32 shrink-0 pt-0.5">
                Categories
              </dt>
              <dd className="flex-1 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs">
                {resource.tags.map((id, i) => {
                  const label = catMap.get(id)?.label || id;
                  return (
                    <React.Fragment key={id}>
                      {i > 0 && (
                        <span className="text-[#968DA1]" aria-hidden="true">
                          ·
                        </span>
                      )}
                      <button
                        type="button"
                        onClick={() => {
                          onFilterByCategory(id);
                          onClose();
                        }}
                        className="text-[#462269] hover:underline font-medium cursor-pointer"
                      >
                        {label}
                      </button>
                    </React.Fragment>
                  );
                })}
              </dd>
            </div>
          </dl>
        </div>

        {/* Footer */}
        <div className="px-6 py-3.5 border-t border-[#E4DDD4] bg-[#FAF8F5] text-xs text-[#5C5466]">
          Please contact providers directly to confirm current eligibility, hours, and funding
          availability.
        </div>
      </div>
    </div>
  );
};
