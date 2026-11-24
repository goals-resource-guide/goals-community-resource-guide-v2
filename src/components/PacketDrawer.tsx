import React, { useEffect, useState } from 'react';
import {
  ArrowUpRight,
  Bookmark,
  Check,
  Copy,
  Link2,
  Phone,
  Printer,
  Trash2,
  X,
} from 'lucide-react';
import { CategoryDef, ResourceItem } from '../types/resource';
import { formatPacketAsPlainText } from '../utils/resourceLogic';

interface PacketDrawerProps {
  open: boolean;
  onClose: () => void;
  items: ResourceItem[];
  catMap: Map<string, CategoryDef>;
  packetNote: string;
  onPacketNoteChange: (note: string) => void;
  onRemoveItem: (id: number) => void;
  onClearAll: () => void;
  onOpenDetail: (resource: ResourceItem) => void;
}

export const PacketDrawer: React.FC<PacketDrawerProps> = ({
  open,
  onClose,
  items,
  catMap,
  packetNote,
  onPacketNoteChange,
  onRemoveItem,
  onClearAll,
  onOpenDetail,
}) => {
  const [copiedMode, setCopiedMode] = useState<'text' | 'link' | null>(null);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  const handleCopyText = async () => {
    const formatted = formatPacketAsPlainText(items, packetNote, catMap);
    try {
      await navigator.clipboard.writeText(formatted);
      setCopiedMode('text');
      setTimeout(() => setCopiedMode(null), 2000);
    } catch {
      // Clipboard API unavailable
    }
  };

  const handleCopyShareLink = async () => {
    const url = new URL(window.location.href);
    url.searchParams.set('packet', items.map((i) => i.id).join(','));
    try {
      await navigator.clipboard.writeText(url.toString());
      setCopiedMode('link');
      setTimeout(() => setCopiedMode(null), 2000);
    } catch {
      // Clipboard API unavailable
    }
  };

  const handlePrint = () => {
    window.print();
  };

  return (
    <>
      {open && (
        <div
          className="no-print fixed inset-0 z-50 flex justify-end"
          role="dialog"
          aria-modal="true"
          aria-labelledby="packet-drawer-title"
        >
          <div
            className="fixed inset-0 bg-[#1F1A24]/45 backdrop-blur-[1px]"
            onClick={onClose}
          />

          <div className="relative z-10 w-full max-w-lg bg-white h-full flex flex-col shadow-2xl border-l border-[#E4DDD4]">
            {/* Header */}
            <div className="px-6 py-4 border-b border-[#E4DDD4] bg-[#FAF8F5] flex items-center justify-between gap-4">
              <div>
                <h2
                  id="packet-drawer-title"
                  className="font-editorial text-xl font-medium text-[#1F1A24]"
                >
                  My Resource Packet
                </h2>
                <p className="text-xs text-[#5C5466] mt-0.5">
                  Save programs to text, share, or print as a clean handout.
                </p>
              </div>
              <button
                type="button"
                onClick={onClose}
                aria-label="Close resource packet"
                className="p-1.5 text-[#5C5466] hover:text-[#1F1A24] rounded-lg cursor-pointer"
              >
                <X className="w-5 h-5" aria-hidden="true" />
              </button>
            </div>

            {/* Body */}
            <div className="flex-1 overflow-y-auto px-6 py-5 space-y-5">
              {items.length === 0 ? (
                <div className="py-12 text-center">
                  <Bookmark
                    className="w-8 h-8 text-[#968DA1] mx-auto mb-3"
                    aria-hidden="true"
                  />
                  <h3 className="font-editorial text-lg font-medium text-[#1F1A24]">
                    No saved resources yet
                  </h3>
                  <p className="mt-2 text-sm text-[#5C5466] max-w-xs mx-auto leading-relaxed">
                    Click <strong className="font-semibold text-[#1F1A24]">Save</strong> on any
                    program card to build a referral sheet for yourself or a client.
                  </p>
                </div>
              ) : (
                <>
                  {/* Optional Case Manager / Client Note */}
                  <div>
                    <label
                      htmlFor="packet-note-input"
                      className="block text-xs font-semibold text-[#1F1A24] mb-1.5"
                    >
                      Optional note or next steps (included when copying or printing)
                    </label>
                    <textarea
                      id="packet-note-input"
                      rows={2}
                      value={packetNote}
                      onChange={(e) => onPacketNoteChange(e.target.value)}
                      placeholder="Example: Call King County Housing Authority Monday at 9 AM; bring photo ID and income verification."
                      className="w-full text-sm bg-[#FAF8F5] border border-[#DDD5CA] rounded-lg p-3 text-[#1F1A24] placeholder:text-[#766D80] focus:bg-white resize-none"
                    />
                  </div>

                  {/* Saved List */}
                  <div className="space-y-3">
                    <div className="flex items-center justify-between text-xs text-[#5C5466]">
                      <span className="font-mono tabular-nums font-medium">
                        {items.length} saved {items.length === 1 ? 'program' : 'programs'}
                      </span>
                      <button
                        type="button"
                        onClick={onClearAll}
                        className="text-[#9F1239] hover:underline font-medium cursor-pointer"
                      >
                        Clear packet
                      </button>
                    </div>

                    <ul className="divide-y divide-[#EFEAE2] border border-[#E4DDD4] rounded-xl overflow-hidden bg-white">
                      {items.map((item, idx) => {
                        const catLabel = catMap.get(item.primary)?.label || item.rawCategory;
                        return (
                          <li key={item.id} className="p-4 flex items-start justify-between gap-3">
                            <div className="min-w-0 flex-1">
                              <p className="text-[11px] text-[#5C5466] font-medium">
                                <span className="font-mono tabular-nums mr-1.5">
                                  {String(idx + 1).padStart(2, '0')}.
                                </span>
                                <span className="text-[#462269]">{catLabel}</span>
                                <span className="mx-1.5" aria-hidden="true">
                                  ·
                                </span>
                                <span>{item.county}</span>
                              </p>
                              <button
                                type="button"
                                onClick={() => {
                                  onClose();
                                  onOpenDetail(item);
                                }}
                                className="mt-1 text-left font-semibold text-sm text-[#1F1A24] hover:text-[#462269] transition-colors cursor-pointer"
                              >
                                {item.name}
                              </button>
                              <div className="mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-[#5C5466]">
                                {item.phone && (
                                  <span className="inline-flex items-center gap-1 font-mono tabular-nums">
                                    <Phone className="w-3 h-3" aria-hidden="true" />
                                    {item.phone}
                                  </span>
                                )}
                                {/^https?:\/\//i.test(item.website) && (
                                  <a
                                    href={item.website}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="inline-flex items-center gap-0.5 text-[#462269] hover:underline"
                                  >
                                    <span>Website</span>
                                    <ArrowUpRight className="w-3 h-3" aria-hidden="true" />
                                  </a>
                                )}
                              </div>
                            </div>
                            <button
                              type="button"
                              onClick={() => onRemoveItem(item.id)}
                              aria-label={`Remove ${item.name} from packet`}
                              className="p-1.5 text-[#766D80] hover:text-[#9F1239] rounded-md shrink-0 cursor-pointer"
                            >
                              <Trash2 className="w-4 h-4" aria-hidden="true" />
                            </button>
                          </li>
                        );
                      })}
                    </ul>
                  </div>
                </>
              )}
            </div>

            {/* Export / Share Action Footer */}
            {items.length > 0 && (
              <div className="px-6 py-4 border-t border-[#E4DDD4] bg-[#FAF8F5] space-y-2.5">
                <div className="grid grid-cols-2 gap-2.5">
                  <button
                    type="button"
                    onClick={handleCopyText}
                    className="inline-flex items-center justify-center gap-2 px-3.5 py-2.5 text-xs font-semibold text-white bg-[#462269] hover:bg-[#331650] rounded-lg transition-colors whitespace-nowrap cursor-pointer"
                  >
                    {copiedMode === 'text' ? (
                      <>
                        <Check className="w-4 h-4" aria-hidden="true" />
                        <span>Copied for SMS</span>
                      </>
                    ) : (
                      <>
                        <Copy className="w-4 h-4" aria-hidden="true" />
                        <span>Copy as SMS / Text</span>
                      </>
                    )}
                  </button>

                  <button
                    type="button"
                    onClick={handlePrint}
                    className="inline-flex items-center justify-center gap-2 px-3.5 py-2.5 text-xs font-semibold text-[#1F1A24] bg-white hover:bg-[#F2EDE6] border border-[#DDD5CA] rounded-lg transition-colors whitespace-nowrap cursor-pointer"
                  >
                    <Printer className="w-4 h-4" aria-hidden="true" />
                    <span>Print / Save PDF</span>
                  </button>
                </div>

                <button
                  type="button"
                  onClick={handleCopyShareLink}
                  className="w-full inline-flex items-center justify-center gap-2 px-3.5 py-2 text-xs font-medium text-[#462269] hover:bg-[#F3EDF8] rounded-lg transition-colors cursor-pointer"
                >
                  {copiedMode === 'link' ? (
                    <>
                      <Check className="w-3.5 h-3.5 text-[#2F5A44]" aria-hidden="true" />
                      <span className="text-[#2F5A44]">Shareable packet link copied</span>
                    </>
                  ) : (
                    <>
                      <Link2 className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>Copy shareable link to this packet</span>
                    </>
                  )}
                </button>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Dedicated Clean Print Referral Handout (Visible ONLY when printing / saving PDF) */}
      <div className="print-only p-8 max-w-4xl mx-auto text-[#111111]">
        <div className="border-b-2 border-[#462269] pb-4 mb-6 flex items-end justify-between">
          <div>
            <p className="text-xs uppercase tracking-widest text-[#5C5466]">
              Golden Opportunities and Local Support · Washington State
            </p>
            <h1 className="font-editorial text-2xl font-semibold text-[#462269] mt-1">
              GOALS Community Resource Referral Packet
            </h1>
          </div>
          <div className="text-right text-xs text-[#5C5466]">
            <p>goalsupport.org</p>
            <p className="font-mono">(425) 382-9347 · Mon–Fri 9 AM–5 PM</p>
            <p>Prepared {new Date().toLocaleDateString('en-US', { dateStyle: 'long' })}</p>
          </div>
        </div>

        {packetNote.trim() && (
          <div className="mb-6 p-4 border border-[#CFC7BC] bg-[#FAF8F5] rounded">
            <p className="text-xs font-semibold uppercase tracking-wide text-[#462269] mb-1">
              Next Steps / Notes
            </p>
            <p className="text-sm whitespace-pre-line">{packetNote.trim()}</p>
          </div>
        )}

        <div className="space-y-5">
          {items.map((item, idx) => {
            const catLabel = catMap.get(item.primary)?.label || item.rawCategory;
            return (
              <div
                key={item.id}
                className="print-break-avoid border-b border-[#E4DDD4] pb-4"
              >
                <p className="text-xs text-[#5C5466]">
                  {idx + 1}. {catLabel} · {item.county}
                  {item.city && item.city !== 'Multiple Cities' ? ` (${item.city})` : ''}
                </p>
                <h2 className="font-editorial text-lg font-semibold text-[#111111] mt-0.5">
                  {item.name}
                </h2>
                <div className="mt-1.5 text-xs space-y-0.5">
                  {item.phone && (
                    <p>
                      <strong>Phone:</strong> <span className="font-mono">{item.phone}</span>
                    </p>
                  )}
                  {item.address && (
                    <p>
                      <strong>Address / Intake:</strong> {item.address}
                    </p>
                  )}
                  {item.website && (
                    <p>
                      <strong>Website:</strong> {item.website}
                    </p>
                  )}
                </div>
                {item.details && (
                  <p className="mt-2 text-xs leading-relaxed text-[#2D2833]">{item.details}</p>
                )}
              </div>
            );
          })}
        </div>

        <div className="mt-8 pt-4 border-t border-[#CFC7BC] text-xs text-[#5C5466] flex justify-between">
          <span>24/7 Crisis Support: Call or text 988 · Washington 211: Call 211</span>
          <span>Contact providers directly to verify current availability.</span>
        </div>
      </div>
    </>
  );
};
