import React from 'react';
import { ArrowUpRight } from 'lucide-react';

interface ImprovementsSectionProps {
  onTryGuidedMatch: () => void;
  onTryCrisisDrawer: () => void;
  onTrySamplePacket: () => void;
  onTrySmartCounty: () => void;
  onTryEligibilitySignals: () => void;
  onTrySynonymSearch: () => void;
}

export const ImprovementsSection: React.FC<ImprovementsSectionProps> = ({
  onTryGuidedMatch,
  onTryCrisisDrawer,
  onTrySamplePacket,
  onTrySmartCounty,
  onTryEligibilitySignals,
  onTrySynonymSearch,
}) => {
  const upgrades = [
    {
      index: '01',
      title: 'Immediate Crisis & Urgent Need Triage',
      before:
        'Visitors in urgent need land on an alphabetical A–Z list starting with “13th and Fir Family Housing”, with 988 and 211 buried inside 78 sidebar filters.',
      after:
        'Dedicated 24/7 crisis & urgent intake panel in the hero + quick-start plain-English needs (“Shelter tonight”, “Rent & eviction”) so urgent help is 1 tap away.',
      actionLabel: 'Open Crisis Helplines',
      onAction: onTryCrisisDrawer,
    },
    {
      index: '02',
      title: 'Case Manager & Client “Resource Packet” Builder',
      before:
        'No way to save multiple programs, share a shortlist with a client, copy a text-message summary, or print a clean referral handout.',
      after:
        'Every card has a 1-click Save toggle feeding a Printable / SMS-ready Resource Packet with custom client notes and shareable packet URLs.',
      actionLabel: 'Load Sample Packet',
      onAction: onTrySamplePacket,
    },
    {
      index: '03',
      title: '2-Step Guided Matcher (No 78-Category Overwhelm)',
      before:
        'First-time users must expand 10 accordions and guess among 78 fine-grained checkboxes.',
      after:
        'Optional 2-question intake maps everyday situations directly to multi-category bundles and GOALS primary service counties.',
      actionLabel: 'Launch Guided Matcher',
      onAction: onTryGuidedMatch,
    },
    {
      index: '04',
      title: 'Smart County Normalization & Composite Matching',
      before:
        'Exact-string matching misses “King & Snohomish Counties” and “Puget Sound Region” when selecting King County—and the live sheet contains a “Tacoma County” typo.',
      after:
        'Automatically normalizes “Tacoma County” to Pierce County and includes overlapping regional & multi-county programs whenever a county is selected.',
      actionLabel: 'Test King County Smart Match',
      onAction: onTrySmartCounty,
    },
    {
      index: '05',
      title: 'Automatic Eligibility Signals & 1-Tap Maps Directions',
      before:
        'Key details like Free/No-Cost, Walk-In, Section 8, Apple Health, and multilingual support are buried in collapsed prose, with no Google Maps directions.',
      after:
        'Automatically parses eligibility & access signals directly from the existing Google Sheet text—requiring zero manual spreadsheet edits—and adds 1-click Maps directions.',
      actionLabel: 'Filter Section 8 + Free',
      onAction: onTryEligibilitySignals,
    },
    {
      index: '06',
      title: 'Relevance Search, URL Persistence & Instant Snapshot + Live Sync',
      before:
        'Only sorts A–Z/Z–A, loses filter state on refresh, and displays an empty error screen if Google Sheets fails or stalls.',
      after:
        'Opens with a saved copy of the directory and checks the GOALS Google Sheet for updates. Search results and chat use the same listings.',
      actionLabel: 'Try “evicted” Relevance Search',
      onAction: onTrySynonymSearch,
    },
  ];

  return (
    <section
      id="improvements"
      aria-labelledby="improvements-heading"
      className="no-print border-t border-[#E4DDD4] bg-[#F4F0EA]"
    >
      <div className="max-w-[1320px] mx-auto px-4 sm:px-6 lg:px-8 py-14 lg:py-16">
        <div className="max-w-2xl">
          <p className="text-xs font-medium text-[#462269] tracking-wide mb-2">
            Redesign Breakdown · Built on the Live GOALS Dataset
          </p>
          <h2
            id="improvements-heading"
            className="font-editorial text-2xl sm:text-3xl font-medium text-[#1F1A24]"
          >
            Six upgrades over the current GitHub Pages guide
          </h2>
          <p className="mt-2.5 text-sm sm:text-base text-[#5C5466] leading-relaxed">
            This demo connects to the exact same published Google Sheet used on{' '}
            <span className="font-mono text-xs text-[#1F1A24]">
              goalsupport.org/goals-resource-guide
            </span>
            —no backend migration required for GOALS staff. Click any upgrade below to test it live.
          </p>
        </div>

        <div className="mt-8 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {upgrades.map((item) => (
            <div
              key={item.index}
              className="bg-white border border-[#E4DDD4] rounded-xl p-6 flex flex-col justify-between"
            >
              <div>
                <p className="font-mono tabular-nums text-xs text-[#462269] font-medium">
                  {item.index}.
                </p>
                <h3 className="mt-1.5 font-editorial text-lg font-medium text-[#1F1A24] leading-snug">
                  {item.title}
                </h3>

                <dl className="mt-4 space-y-3 text-xs leading-relaxed">
                  <div>
                    <dt className="font-semibold text-[#7A7084]">Before</dt>
                    <dd className="mt-0.5 text-[#5C5466]">{item.before}</dd>
                  </div>
                  <div className="pt-2.5 border-t border-[#EFEAE2]">
                    <dt className="font-semibold text-[#2F5A44]">Improved</dt>
                    <dd className="mt-0.5 text-[#1F1A24]">{item.after}</dd>
                  </div>
                </dl>
              </div>

              <div className="mt-5 pt-3.5 border-t border-[#EFEAE2]">
                <button
                  type="button"
                  onClick={item.onAction}
                  className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#462269] hover:text-[#331650] hover:underline underline-offset-4 cursor-pointer"
                >
                  <span>{item.actionLabel}</span>
                  <ArrowUpRight className="w-3.5 h-3.5" aria-hidden="true" />
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
};
