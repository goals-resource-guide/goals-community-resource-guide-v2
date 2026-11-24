import React, { useEffect } from 'react';
import { PhoneCall, ShieldAlert, X } from 'lucide-react';

interface CrisisDrawerProps {
  open: boolean;
  onClose: () => void;
  onFilterCrisisResources: () => void;
}

const CRISIS_LINES = [
  {
    name: '988 Suicide & Crisis Lifeline',
    number: '988',
    dial: '988',
    availability: '24/7 · Call or Text · Free & Confidential · English & Spanish',
    description:
      'Immediate emotional support, mental health crisis de-escalation, and local mobile crisis dispatch anywhere in Washington.',
  },
  {
    name: 'Washington 211 Community Helpline',
    number: '211',
    dial: '211',
    availability: 'Statewide · Free · Interpreter Services Available',
    description:
      'Connects you to emergency shelter intake, Coordinated Entry housing assessments, rent relief, and food banks across every WA county.',
  },
  {
    name: 'National Domestic Violence Hotline',
    number: '1-800-799-7233',
    dial: '18007997233',
    availability: '24/7 · Text “START” to 88788 · 200+ Languages',
    description:
      'Confidential safety planning, emergency shelter referrals, and survivor advocacy.',
  },
  {
    name: 'Crisis Connections (King County 24-Hour Crisis Line)',
    number: '(866) 427-4747',
    dial: '8664274747',
    availability: '24/7 · King County',
    description:
      'Immediate phone crisis intervention and connection to King County behavioral health services.',
  },
  {
    name: 'Pierce County Crisis Line',
    number: '(800) 576-7764',
    dial: '8005767764',
    availability: '24/7 · Pierce County',
    description:
      '24-hour mental health crisis line and mobile outreach referrals for Tacoma and Pierce County.',
  },
  {
    name: 'Volunteers of America Care Crisis Line (Snohomish, Skagit, Whatcom)',
    number: '(800) 584-3578',
    dial: '8005843578',
    availability: '24/7 · North Sound Region',
    description:
      'Immediate behavioral health crisis support across Snohomish, Skagit, Whatcom, Island, and San Juan counties.',
  },
  {
    name: 'GOALS — Foundational Community Supports (FCS)',
    number: '(425) 382-9347',
    dial: '4253829347',
    availability: 'Mon–Fri, 9:00 AM – 5:00 PM · info@goalsupport.org',
    description:
      'Supportive Housing and Supported Employment services for Apple Health Medicaid members in King, Pierce, Snohomish, Whatcom, Skagit, and Grant counties.',
  },
];

export const CrisisDrawer: React.FC<CrisisDrawerProps> = ({
  open,
  onClose,
  onFilterCrisisResources,
}) => {
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      className="no-print fixed inset-0 z-50 flex justify-end"
      role="dialog"
      aria-modal="true"
      aria-labelledby="crisis-drawer-title"
    >
      <div
        className="fixed inset-0 bg-[#1F1A24]/50 backdrop-blur-[1px]"
        onClick={onClose}
      />

      <div className="relative z-10 w-full max-w-lg bg-white h-full flex flex-col shadow-2xl border-l border-[#E4DDD4]">
        <div className="px-6 py-4 border-b border-[#F2D5DC] bg-[#FFF5F7] flex items-center justify-between gap-4">
          <div className="flex items-start gap-3">
            <ShieldAlert className="w-5 h-5 text-[#9F1239] mt-0.5 shrink-0" aria-hidden="true" />
            <div>
              <h2
                id="crisis-drawer-title"
                className="font-editorial text-xl font-medium text-[#1F1A24]"
              >
                Immediate Crisis &amp; Urgent Helplines
              </h2>
              <p className="text-xs text-[#7A1F38] mt-0.5">
                If you are in immediate physical danger, call <strong>911</strong>.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close crisis helplines"
            className="p-1.5 text-[#5C5466] hover:text-[#1F1A24] rounded-lg cursor-pointer"
          >
            <X className="w-5 h-5" aria-hidden="true" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto px-6 py-5 divide-y divide-[#EFEAE2]">
          {CRISIS_LINES.map((line) => (
            <div key={line.name} className="py-4 first:pt-0">
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <h3 className="text-sm font-semibold text-[#1F1A24]">{line.name}</h3>
                  <p className="text-xs text-[#5C5466] mt-0.5">{line.availability}</p>
                </div>
                <a
                  href={`tel:${line.dial}`}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#462269] hover:bg-[#331650] text-white font-mono tabular-nums text-xs font-semibold whitespace-nowrap shrink-0 transition-colors"
                >
                  <PhoneCall className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>{line.number}</span>
                </a>
              </div>
              <p className="mt-2 text-xs text-[#453D4F] leading-relaxed">{line.description}</p>
            </div>
          ))}
        </div>

        <div className="px-6 py-4 border-t border-[#E4DDD4] bg-[#FAF8F5]">
          <button
            type="button"
            onClick={() => {
              onFilterCrisisResources();
              onClose();
            }}
            className="w-full py-2.5 px-4 text-xs font-semibold text-[#462269] bg-white hover:bg-[#F3EDF8] border border-[#462269]/30 rounded-lg transition-colors cursor-pointer"
          >
            Filter full directory to Shelter, Day Centers &amp; Crisis Programs →
          </button>
        </div>
      </div>
    </div>
  );
};
