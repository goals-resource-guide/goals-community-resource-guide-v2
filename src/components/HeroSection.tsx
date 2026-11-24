import React, { useState } from 'react';
import {
  ArrowRight,
  Compass,
  MapPin,
  MessageSquare,
  PhoneCall,
  Search,
  X,
} from 'lucide-react';
import { NEED_SITUATIONS } from '../utils/resourceLogic';

interface HeroSectionProps {
  search: string;
  onSearchChange: (value: string) => void;
  county: string;
  onCountyChange: (value: string) => void;
  includeStatewide: boolean;
  onIncludeStatewideChange: (checked: boolean) => void;
  countyOptions: {
    primary: string[];
    otherCounties: string[];
    regional: string[];
  };
  totalResourceCount: number;
  activeSituationId: string | null;
  onSelectSituation: (situationId: string) => void;
  onOpenChat: () => void;
  onOpenGuidedMatch: () => void;
  onOpenCrisis: () => void;
}

import HERO_IMAGE_PATH from '../assets/images/pnw_community_center_1795499215839.jpg';

export const HeroSection: React.FC<HeroSectionProps> = ({
  search,
  onSearchChange,
  county,
  onCountyChange,
  includeStatewide,
  onIncludeStatewideChange,
  countyOptions,
  totalResourceCount,
  activeSituationId,
  onSelectSituation,
  onOpenChat,
  onOpenGuidedMatch,
  onOpenCrisis,
}) => {
  const [imgFailed, setImgFailed] = useState(false);

  return (
    <section
      aria-label="Community resource search and immediate help"
      className="no-print border-b border-[#E4DDD4] bg-[#FAF8F5]"
    >
      <div className="max-w-[1320px] mx-auto px-4 sm:px-6 lg:px-8 pt-8 pb-9 lg:pt-11 lg:pb-12">
        {/* 2-Column Balanced Institutional Split */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-stretch">
          {/* Left Column: Primary Search & Editorial Framing */}
          <div className="lg:col-span-7 flex flex-col justify-between">
            <div>
              <p className="text-xs font-medium tracking-wide text-[#5C5466] mb-3">
                Golden Opportunities and Local Support · Washington State
              </p>

              <h1 className="font-editorial text-[clamp(2rem,3.6vw,3.15rem)] leading-[1.12] font-medium tracking-tight text-[#1F1A24] max-w-2xl">
                Find local housing, food, care, and everyday support.
              </h1>

              <p className="mt-3.5 text-base text-[#5C5466] leading-relaxed max-w-xl">
                Search{' '}
                <span className="font-mono tabular-nums font-medium text-[#1F1A24]">
                  {totalResourceCount.toLocaleString()}
                </span>{' '}
                Washington listings by need, city, or county, or build a printable referral
                packet in seconds.
              </p>

              {/* Unified Search & Smart County Bar */}
              <div className="mt-6 bg-white border border-[#E4DDD4] rounded-xl p-4 sm:p-5">
                <div className="grid grid-cols-1 sm:grid-cols-12 gap-3.5">
                  <div className="sm:col-span-7">
                    <label
                      htmlFor="hero-search-input"
                      className="block text-xs font-semibold text-[#1F1A24] mb-1.5"
                    >
                      Search a service, program, or city
                    </label>
                    <div className="relative">
                      <Search
                        className="w-4 h-4 text-[#5C5466] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
                        aria-hidden="true"
                      />
                      <input
                        id="hero-search-input"
                        type="search"
                        value={search}
                        onChange={(e) => onSearchChange(e.target.value)}
                        placeholder="Try “eviction”, “Tacoma food bank”, “ORCA”, “Section 8”"
                        autoComplete="off"
                        className="w-full h-11 pl-10 pr-9 text-sm bg-[#FAF8F5] border border-[#DDD5CA] rounded-lg text-[#1F1A24] placeholder:text-[#766D80] focus:bg-white transition-colors"
                      />
                      {search && (
                        <button
                          type="button"
                          onClick={() => onSearchChange('')}
                          aria-label="Clear search"
                          className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-[#5C5466] hover:text-[#1F1A24] cursor-pointer"
                        >
                          <X className="w-4 h-4" aria-hidden="true" />
                        </button>
                      )}
                    </div>
                  </div>

                  <div className="sm:col-span-5">
                    <label
                      htmlFor="hero-county-select"
                      className="block text-xs font-semibold text-[#1F1A24] mb-1.5"
                    >
                      County or service area
                    </label>
                    <div className="relative">
                      <MapPin
                        className="w-4 h-4 text-[#5C5466] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
                        aria-hidden="true"
                      />
                      <select
                        id="hero-county-select"
                        value={county}
                        onChange={(e) => onCountyChange(e.target.value)}
                        className="w-full h-11 pl-9 pr-3 text-sm bg-[#FAF8F5] border border-[#DDD5CA] rounded-lg text-[#1F1A24] focus:bg-white transition-colors cursor-pointer"
                      >
                        <option value="">All Washington areas</option>
                        <optgroup label="GOALS Primary Counties">
                          {countyOptions.primary.map((c) => (
                            <option key={c} value={c}>
                              {c}
                            </option>
                          ))}
                        </optgroup>
                        <optgroup label="Other Washington Counties">
                          {countyOptions.otherCounties.map((c) => (
                            <option key={c} value={c}>
                              {c}
                            </option>
                          ))}
                        </optgroup>
                        <optgroup label="Statewide & Regional">
                          {countyOptions.regional.map((c) => (
                            <option key={c} value={c}>
                              {c}
                            </option>
                          ))}
                        </optgroup>
                      </select>
                    </div>
                  </div>
                </div>

                {/* Below Search Controls: Smart Statewide + Guided Matcher Trigger */}
                <div className="mt-3.5 pt-3.5 border-t border-[#EFEAE2] flex flex-wrap items-center justify-between gap-3">
                  <div className="flex items-center gap-4 flex-wrap">
                    {county && county !== 'Statewide' ? (
                      <label className="inline-flex items-center gap-2 text-xs text-[#5C5466] cursor-pointer select-none">
                        <input
                          type="checkbox"
                          checked={includeStatewide}
                          onChange={(e) => onIncludeStatewideChange(e.target.checked)}
                          className="w-4 h-4 accent-[#462269] rounded"
                        />
                        <span>Include statewide &amp; regional programs</span>
                      </label>
                    ) : (
                      <span className="text-xs text-[#5C5466]">
                        Need help choosing a category?
                      </span>
                    )}
                  </div>

                  <div className="flex items-center gap-4 flex-wrap">
                    <button
                      type="button"
                      onClick={onOpenChat}
                      className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#462269] hover:text-[#331650] hover:underline underline-offset-4 whitespace-nowrap shrink-0 cursor-pointer"
                    >
                      <MessageSquare className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>Ask the resource assistant</span>
                    </button>

                    <span className="text-[#D4CBC0]" aria-hidden="true">
                      ·
                    </span>

                    <button
                      type="button"
                      onClick={onOpenGuidedMatch}
                      className="inline-flex items-center gap-1.5 text-xs font-medium text-[#5C5466] hover:text-[#1F1A24] hover:underline underline-offset-4 whitespace-nowrap shrink-0 cursor-pointer"
                    >
                      <Compass className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>2-Step Matcher</span>
                      <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                    </button>
                  </div>
                </div>
              </div>
            </div>

            {/* Plain-English Quick-Start Situation Strip */}
            <div className="mt-5">
              <p className="text-xs font-medium text-[#5C5466] mb-2.5">
                Start with a common situation:
              </p>
              <div
                role="group"
                aria-label="Quick start by situation"
                className="flex flex-wrap gap-2"
              >
                {NEED_SITUATIONS.slice(0, 6).map((sit) => {
                  const active = activeSituationId === sit.id;
                  return (
                    <button
                      key={sit.id}
                      type="button"
                      onClick={() => onSelectSituation(sit.id)}
                      aria-pressed={active}
                      className={`px-3.5 py-2 text-xs font-medium rounded-lg border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                        active
                          ? 'bg-[#462269] text-white border-[#462269]'
                          : 'bg-white text-[#1F1A24] border-[#DDD5CA] hover:border-[#462269]/50 hover:bg-[#F3EDF8]/50'
                      }`}
                    >
                      {sit.shortLabel}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Right Column: Editorial Pacific Northwest Photo + Immediate Urgent Help Triage */}
          <div className="lg:col-span-5 flex flex-col">
            <div className="relative rounded-xl overflow-hidden border border-[#E4DDD4] bg-[#241B2D] min-h-[300px] lg:h-full flex flex-col justify-end">
              {!imgFailed ? (
                <img
                  src={HERO_IMAGE_PATH}
                  alt="Sunlit Pacific Northwest neighborhood library and community resource center surrounded by evergreens"
                  referrerPolicy="no-referrer"
                  onError={() => setImgFailed(true)}
                  className="absolute inset-0 w-full h-full object-cover"
                />
              ) : (
                <div className="absolute inset-0 bg-gradient-to-br from-[#3B2154] via-[#2A1B38] to-[#1D1824]" />
              )}

              {/* Measured Dark Contrast Scrim (>= 4.5:1 text legibility) */}
              <div
                aria-hidden="true"
                className="absolute inset-0 bg-gradient-to-t from-[#16101D]/95 via-[#16101D]/65 to-[#16101D]/15"
              />

              {/* Immediate Help Card Content */}
              <div className="relative z-10 p-5 sm:p-6 text-white">
                <p className="text-xs font-medium text-[#F4E19A] tracking-wide mb-1.5">
                  Immediate 24/7 Support
                </p>
                <h2 className="font-editorial text-xl sm:text-2xl font-medium text-white leading-snug">
                  Need urgent help right now?
                </h2>
                <p className="mt-1.5 text-sm text-white/85 leading-relaxed">
                  Free, confidential help is available across Washington right now—no eligibility
                  forms required.
                </p>

                <div className="mt-4 pt-4 border-t border-white/15 grid grid-cols-2 gap-2.5">
                  <a
                    href="tel:988"
                    className="flex items-center justify-between gap-2 px-3 py-2.5 rounded-lg bg-white/12 hover:bg-white/20 backdrop-blur-xs border border-white/15 transition-colors"
                  >
                    <div className="min-w-0">
                      <span className="block font-mono tabular-nums text-sm font-semibold text-white">
                        Call 988
                      </span>
                      <span className="block text-[11px] text-white/80 truncate">
                        Crisis Lifeline
                      </span>
                    </div>
                    <PhoneCall className="w-4 h-4 text-[#F4E19A] shrink-0" aria-hidden="true" />
                  </a>

                  <a
                    href="tel:211"
                    className="flex items-center justify-between gap-2 px-3 py-2.5 rounded-lg bg-white/12 hover:bg-white/20 backdrop-blur-xs border border-white/15 transition-colors"
                  >
                    <div className="min-w-0">
                      <span className="block font-mono tabular-nums text-sm font-semibold text-white">
                        Call 211
                      </span>
                      <span className="block text-[11px] text-white/80 truncate">
                        WA 211 Intake
                      </span>
                    </div>
                    <PhoneCall className="w-4 h-4 text-[#F4E19A] shrink-0" aria-hidden="true" />
                  </a>
                </div>

                <div className="mt-3 flex items-center justify-between gap-3 text-xs">
                  <button
                    type="button"
                    onClick={onOpenCrisis}
                    className="text-white/95 hover:text-[#F4E19A] underline underline-offset-4 font-medium transition-colors cursor-pointer"
                  >
                    View all regional crisis &amp; DV lines
                  </button>
                  <a
                    href="tel:4253829347"
                    className="font-mono tabular-nums text-white/85 hover:text-white whitespace-nowrap"
                  >
                    GOALS (425) 382-9347
                  </a>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};
