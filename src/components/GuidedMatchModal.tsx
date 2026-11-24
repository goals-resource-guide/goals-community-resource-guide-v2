import React, { useEffect, useState } from 'react';
import { ArrowLeft, ArrowRight, Check, MapPin, X } from 'lucide-react';
import { GOALS_PRIMARY_COUNTIES, NEED_SITUATIONS } from '../utils/resourceLogic';

interface GuidedMatchModalProps {
  open: boolean;
  onClose: () => void;
  initialCounty: string;
  countyOptions: {
    primary: string[];
    otherCounties: string[];
    regional: string[];
  };
  onApplyMatch: (categories: string[], county: string, includeStatewide: boolean, situationId: string | null) => void;
}

export const GuidedMatchModal: React.FC<GuidedMatchModalProps> = ({
  open,
  onClose,
  initialCounty,
  countyOptions,
  onApplyMatch,
}) => {
  const [step, setStep] = useState<1 | 2>(1);
  const [selectedSituations, setSelectedSituations] = useState<Set<string>>(() => new Set());
  const [chosenCounty, setChosenCounty] = useState(initialCounty);
  const [includeStatewide, setIncludeStatewide] = useState(true);

  useEffect(() => {
    if (open) {
      setStep(1);
      setChosenCounty(initialCounty);
    }
  }, [open, initialCounty]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  if (!open) return null;

  const toggleSituation = (id: string) => {
    setSelectedSituations((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const handleFinish = () => {
    const categories = new Set<string>();
    NEED_SITUATIONS.forEach((s) => {
      if (selectedSituations.has(s.id)) {
        s.categories.forEach((c) => categories.add(c));
      }
    });
    const singleSit = selectedSituations.size === 1 ? [...selectedSituations][0] : null;
    onApplyMatch([...categories], chosenCounty, includeStatewide, singleSit);
    onClose();
  };

  return (
    <div
      className="no-print fixed inset-0 z-50 flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="guided-match-title"
    >
      <div
        className="fixed inset-0 bg-[#1F1A24]/50 backdrop-blur-[1px]"
        onClick={onClose}
      />

      <div className="relative z-10 w-full max-w-2xl bg-white border border-[#E4DDD4] rounded-2xl shadow-2xl overflow-hidden flex flex-col max-h-[90vh]">
        {/* Header */}
        <div className="px-6 py-4 border-b border-[#E4DDD4] bg-[#FAF8F5] flex items-center justify-between gap-4">
          <div>
            <p className="text-xs font-mono text-[#462269] font-medium">
              Step {step} of 2 · Guided Resource Matcher
            </p>
            <h2
              id="guided-match-title"
              className="font-editorial text-xl sm:text-2xl font-medium text-[#1F1A24] mt-0.5"
            >
              {step === 1
                ? 'What kind of support would help most today?'
                : 'Where in Washington are you looking?'}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close guided matcher"
            className="p-1.5 text-[#5C5466] hover:text-[#1F1A24] rounded-lg cursor-pointer"
          >
            <X className="w-5 h-5" aria-hidden="true" />
          </button>
        </div>

        {/* Body */}
        <div className="p-6 overflow-y-auto flex-1">
          {step === 1 ? (
            <div>
              <p className="text-sm text-[#5C5466] mb-4">
                Choose the services you need. You can select more than one.
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {NEED_SITUATIONS.map((sit) => {
                  const selected = selectedSituations.has(sit.id);
                  return (
                    <button
                      key={sit.id}
                      type="button"
                      onClick={() => toggleSituation(sit.id)}
                      aria-pressed={selected}
                      className={`text-left p-4 rounded-xl border transition-colors cursor-pointer ${
                        selected
                          ? 'bg-[#F3EDF8] border-[#462269]'
                          : 'bg-white border-[#E4DDD4] hover:border-[#462269]/45 hover:bg-[#FAF8F5]'
                      }`}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <span className="text-sm font-semibold text-[#1F1A24] leading-snug">
                          {sit.label}
                        </span>
                        <span
                          className={`w-5 h-5 rounded-md border flex items-center justify-center shrink-0 mt-0.5 ${
                            selected
                              ? 'bg-[#462269] border-[#462269] text-white'
                              : 'border-[#CFC7BC] bg-white'
                          }`}
                        >
                          {selected && <Check className="w-3.5 h-3.5" aria-hidden="true" />}
                        </span>
                      </div>
                      <p className="mt-1.5 text-xs text-[#5C5466] leading-relaxed">
                        {sit.description}
                      </p>
                    </button>
                  );
                })}
              </div>
            </div>
          ) : (
            <div className="space-y-5">
              <p className="text-sm text-[#5C5466]">
                Choose a GOALS service county or any Washington county. Regional programs (like
                Puget Sound or King &amp; Snohomish) are included automatically.
              </p>

              {/* Quick Pick Primary GOALS Counties */}
              <div>
                <p className="text-xs font-semibold text-[#1F1A24] mb-2.5">
                  GOALS FCS primary service counties:
                </p>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
                  {GOALS_PRIMARY_COUNTIES.map((c) => {
                    const active = chosenCounty === c;
                    return (
                      <button
                        key={c}
                        type="button"
                        onClick={() => setChosenCounty(active ? '' : c)}
                        aria-pressed={active}
                        className={`px-3.5 py-2.5 rounded-lg border text-sm font-medium text-left flex items-center justify-between gap-2 transition-colors cursor-pointer ${
                          active
                            ? 'bg-[#462269] text-white border-[#462269]'
                            : 'bg-[#FAF8F5] text-[#1F1A24] border-[#DDD5CA] hover:border-[#462269]/50'
                        }`}
                      >
                        <span className="truncate">{c.replace(' County', '')}</span>
                        <MapPin className="w-3.5 h-3.5 shrink-0 opacity-75" aria-hidden="true" />
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Full WA County Dropdown */}
              <div>
                <label
                  htmlFor="guided-county-select"
                  className="block text-xs font-semibold text-[#1F1A24] mb-1.5"
                >
                  Or select any Washington county / service area
                </label>
                <select
                  id="guided-county-select"
                  value={chosenCounty}
                  onChange={(e) => setChosenCounty(e.target.value)}
                  className="w-full h-11 px-3 text-sm bg-[#FAF8F5] border border-[#DDD5CA] rounded-lg text-[#1F1A24]"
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

              <label className="flex items-center gap-2.5 text-sm text-[#3A3242] cursor-pointer">
                <input
                  type="checkbox"
                  checked={includeStatewide}
                  onChange={(e) => setIncludeStatewide(e.target.checked)}
                  className="w-4 h-4 accent-[#462269]"
                />
                <span>Also include Washington statewide programs</span>
              </label>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="px-6 py-4 border-t border-[#E4DDD4] bg-[#FAF8F5] flex items-center justify-between gap-3">
          {step === 1 ? (
            <>
              <span className="text-xs text-[#5C5466]">
                {selectedSituations.size === 0
                  ? 'Select any needs, or skip to choose a county'
                  : `${selectedSituations.size} ${selectedSituations.size === 1 ? 'area' : 'areas'} selected`}
              </span>
              <button
                type="button"
                onClick={() => setStep(2)}
                className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold text-white bg-[#462269] hover:bg-[#331650] rounded-lg transition-colors whitespace-nowrap cursor-pointer"
              >
                <span>Next: Choose Area</span>
                <ArrowRight className="w-4 h-4" aria-hidden="true" />
              </button>
            </>
          ) : (
            <>
              <button
                type="button"
                onClick={() => setStep(1)}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 text-sm font-medium text-[#5C5466] hover:text-[#1F1A24] cursor-pointer"
              >
                <ArrowLeft className="w-4 h-4" aria-hidden="true" />
                <span>Back</span>
              </button>
              <button
                type="button"
                onClick={handleFinish}
                className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold text-white bg-[#462269] hover:bg-[#331650] rounded-lg transition-colors whitespace-nowrap cursor-pointer"
              >
                <span>Show Matching Resources</span>
                <ArrowRight className="w-4 h-4" aria-hidden="true" />
              </button>
            </>
          )}
        </div>
      </div>
    </div>
  );
};
