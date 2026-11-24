import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Check,
  ChevronLeft,
  ChevronRight,
  Link2,
  RefreshCw,
  SlidersHorizontal,
  Type,
  X,
} from 'lucide-react';
import { useCatalog, snapshot as SNAPSHOT } from './utils/useCatalog';
import { catalogTaxonomy } from './utils/catalog';
import {
  ResourceItem,
  SignalFilterKey,
  SortMode,
} from './types/resource';
import {
  computeSearchScore,
  getCleanCountyOptions,
  matchesCountyFilter,
  matchesSignals,
  NEED_SITUATIONS,
  SIGNAL_FILTER_OPTIONS,
  sortResources,
} from './utils/resourceLogic';
import { Header } from './components/Header';
import { HeroSection } from './components/HeroSection';
import { FilterSidebar } from './components/FilterSidebar';
import { ResourceCard } from './components/ResourceCard';
import { ResourceDetailDrawer } from './components/ResourceDetailDrawer';
import { PacketDrawer } from './components/PacketDrawer';
import { GuidedMatchModal } from './components/GuidedMatchModal';
import { CrisisDrawer } from './components/CrisisDrawer';
import { ImprovementsSection } from './components/ImprovementsSection';
import { AiChatDrawer, AiDetectedFilters } from './components/AiChatDrawer';

const PAGE_SIZE = 18;
const PACKET_STORAGE_KEY = 'goals_demo_packet_ids_v1';
const NOTE_STORAGE_KEY = 'goals_demo_packet_note_v1';

function readInitialUrlState() {
  const params = new URLSearchParams(window.location.search);
  const q = params.get('q') || '';
  const county = params.get('county') || '';
  const statewide = params.get('statewide') !== '0';
  const catsRaw = params.get('cats') || '';
  const cats = new Set(catsRaw.split(',').map((s) => s.trim()).filter(Boolean));
  const packetRaw = params.get('packet') || '';
  const packetFromUrl = packetRaw
    .split(',')
    .map((n) => Number(n))
    .filter((n) => Number.isFinite(n) && n > 0);
  const resourceId = Number(params.get('resource') || '0') || null;
  return { q, county, statewide, cats, packetFromUrl, resourceId };
}

export default function App() {
  const initialUrl = useMemo(() => readInitialUrlState(), []);

  const { resources, status: syncStatus, label: lastSyncedLabel, refresh: syncLiveSheet } = useCatalog();

  // Filter & view state
  const [search, setSearch] = useState(initialUrl.q);
  const [county, setCounty] = useState(initialUrl.county);
  const [includeStatewide, setIncludeStatewide] = useState(initialUrl.statewide);
  const [selectedCategories, setSelectedCategories] = useState<Set<string>>(initialUrl.cats);
  const [activeSignals, setActiveSignals] = useState<Set<SignalFilterKey>>(() => new Set());
  const [activeSituationId, setActiveSituationId] = useState<string | null>(null);
  const [sortMode, setSortMode] = useState<SortMode>(initialUrl.q ? 'relevance' : 'az');
  const [page, setPage] = useState(0);
  const [largeText, setLargeText] = useState(false);

  // Saved Resource Packet state
  const [packetIds, setPacketIds] = useState<number[]>(() => {
    if (initialUrl.packetFromUrl.length > 0) return initialUrl.packetFromUrl;
    try {
      const saved = JSON.parse(localStorage.getItem(PACKET_STORAGE_KEY) || '[]');
      if (Array.isArray(saved)) return saved.filter((n) => typeof n === 'number');
    } catch {
      // Ignore storage errors
    }
    return [];
  });

  const [packetNote, setPacketNote] = useState<string>(() => {
    try {
      return localStorage.getItem(NOTE_STORAGE_KEY) || '';
    } catch {
      return '';
    }
  });

  // Drawers & Modals
  const [detailId, setDetailId] = useState<number | null>(initialUrl.resourceId);
  const [packetOpen, setPacketOpen] = useState(initialUrl.packetFromUrl.length > 0);
  const [chatOpen, setChatOpen] = useState(false);
  const [guidedOpen, setGuidedOpen] = useState(false);
  const [crisisOpen, setCrisisOpen] = useState(false);
  const [mobileFiltersOpen, setMobileFiltersOpen] = useState(false);
  const [copiedViewLink, setCopiedViewLink] = useState(false);

  const directoryRef = useRef<HTMLDivElement | null>(null);

  const { catMap, groups } = useMemo(() => catalogTaxonomy(SNAPSHOT, resources), [resources]);

  const resourceById = useMemo(() => {
    const map = new Map<number, ResourceItem>();
    resources.forEach((r) => map.set(r.id, r));
    return map;
  }, [resources]);

  const activeDetail = detailId === null ? null : resourceById.get(detailId) ?? null;
  const countyOptions = useMemo(() => getCleanCountyOptions(resources), [resources]);

  // Persist packet locally
  useEffect(() => {
    try {
      localStorage.setItem(PACKET_STORAGE_KEY, JSON.stringify(packetIds));
    } catch {
      // Ignore
    }
  }, [packetIds]);

  useEffect(() => {
    try {
      localStorage.setItem(NOTE_STORAGE_KEY, packetNote);
    } catch {
      // Ignore
    }
  }, [packetNote]);

  // Sync active filters to URL cleanly so staff can bookmark & share filtered views
  useEffect(() => {
    const url = new URL(window.location.href);
    if (search.trim()) url.searchParams.set('q', search.trim());
    else url.searchParams.delete('q');

    if (county) url.searchParams.set('county', county);
    else url.searchParams.delete('county');

    if (!includeStatewide && county) url.searchParams.set('statewide', '0');
    else url.searchParams.delete('statewide');

    if (selectedCategories.size > 0) {
      url.searchParams.set('cats', [...selectedCategories].join(','));
    } else {
      url.searchParams.delete('cats');
    }

    if (detailId) url.searchParams.set('resource', String(detailId));
    else url.searchParams.delete('resource');

    window.history.replaceState({}, '', url.toString());
  }, [search, county, includeStatewide, selectedCategories, detailId]);

  // Auto switch to relevance when user types a search query
  const handleSearchChange = (value: string) => {
    setSearch(value);
    setPage(0);
    if (value.trim() && sortMode === 'az') {
      setSortMode('relevance');
    } else if (!value.trim() && sortMode === 'relevance') {
      setSortMode('az');
    }
  };

  // Base matches (search + county + signals) used to compute live category counts
  const baseScoredMatches = useMemo(() => {
    const out: { item: ResourceItem; score: number }[] = [];
    for (const r of resources) {
      if (!matchesCountyFilter(r.county, county, includeStatewide)) continue;
      if (!matchesSignals(r, activeSignals)) continue;
      const score = computeSearchScore(r, search, catMap);
      if (score <= 0) continue;
      out.push({ item: r, score });
    }
    return out;
  }, [resources, county, includeStatewide, activeSignals, search, catMap]);

  // Category counts based on current search + county + signal filters
  const categoryCounts = useMemo(() => {
    const counts: Record<string, number> = {};
    for (const { item } of baseScoredMatches) {
      for (const tag of item.tags) {
        counts[tag] = (counts[tag] || 0) + 1;
      }
    }
    return counts;
  }, [baseScoredMatches]);

  // Signal counts based on current search + county + selected categories
  const signalCounts = useMemo(() => {
    const counts: Record<SignalFilterKey, number> = {
      hasPhone: 0,
      freeOrNoCost: 0,
      walkIn: 0,
      multilingual: 0,
      section8: 0,
      medicaidOrSnap: 0,
    };
    for (const r of resources) {
      if (!matchesCountyFilter(r.county, county, includeStatewide)) continue;
      if (selectedCategories.size > 0 && !r.tags.some((t) => selectedCategories.has(t))) {
        continue;
      }
      if (computeSearchScore(r, search, catMap) <= 0) continue;

      if (r.signals.dialablePhone) counts.hasPhone++;
      if (r.signals.freeOrNoCost) counts.freeOrNoCost++;
      if (r.signals.walkIn) counts.walkIn++;
      if (r.signals.multilingual) counts.multilingual++;
      if (r.signals.section8) counts.section8++;
      if (r.signals.medicaidOrSnap) counts.medicaidOrSnap++;
    }
    return counts;
  }, [resources, county, includeStatewide, selectedCategories, search, catMap]);

  // Final filtered & sorted results
  const filteredResources = useMemo(() => {
    const afterCats =
      selectedCategories.size === 0
        ? baseScoredMatches
        : baseScoredMatches.filter(({ item }) =>
            item.tags.some((t) => selectedCategories.has(t))
          );
    return sortResources(afterCats, sortMode, search.trim().length > 0);
  }, [baseScoredMatches, selectedCategories, sortMode, search]);

  const totalPages = Math.max(1, Math.ceil(filteredResources.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages - 1);
  const pageItems = filteredResources.slice(
    safePage * PAGE_SIZE,
    safePage * PAGE_SIZE + PAGE_SIZE
  );

  const packetItems = useMemo(() => {
    const byId = new Map<number, ResourceItem>();
    resources.forEach((r) => byId.set(r.id, r));
    return packetIds
      .map((id) => byId.get(id))
      .filter((item): item is ResourceItem => Boolean(item));
  }, [packetIds, resources]);

  const packetIdSet = useMemo(() => new Set(packetIds), [packetIds]);

  const toggleSavePacket = (id: number) => {
    setPacketIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const toggleCategory = (id: string) => {
    setActiveSituationId(null);
    setSelectedCategories((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
    setPage(0);
  };

  const toggleSignal = (sig: SignalFilterKey) => {
    setActiveSignals((prev) => {
      const next = new Set(prev);
      if (next.has(sig)) next.delete(sig);
      else next.add(sig);
      return next;
    });
    setPage(0);
  };

  const handleSelectSituation = (sitId: string) => {
    if (activeSituationId === sitId) {
      setActiveSituationId(null);
      setSelectedCategories(new Set());
      setPage(0);
      return;
    }
    const sit = NEED_SITUATIONS.find((s) => s.id === sitId);
    if (!sit) return;
    setActiveSituationId(sitId);
    setSelectedCategories(new Set(sit.categories));
    setPage(0);
    directoryRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const handleClearAll = () => {
    setSearch('');
    setCounty('');
    setIncludeStatewide(true);
    setSelectedCategories(new Set());
    setActiveSignals(new Set());
    setActiveSituationId(null);
    setSortMode('az');
    setPage(0);
  };

  const jumpToSection = (sectionId: string) => {
    const el = document.getElementById(sectionId);
    if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const handleCopyFilteredLink = async () => {
    try {
      await navigator.clipboard.writeText(window.location.href);
      setCopiedViewLink(true);
      setTimeout(() => setCopiedViewLink(false), 1800);
    } catch {
      // Clipboard unavailable
    }
  };

  const handleApplyAiFilters = useCallback((detected: AiDetectedFilters) => {
    setCounty(detected.county);
    setIncludeStatewide(detected.includeStatewide);
    setSelectedCategories(new Set(detected.categoryIds));
    setActiveSignals(new Set(detected.signals));
    setSearch(detected.searchKeywords);
    setActiveSituationId(null);
    setSortMode(detected.searchKeywords ? 'relevance' : 'az');
    setPage(0);
  }, []);

  const hasAnyActiveFilter =
    Boolean(search.trim()) ||
    Boolean(county) ||
    selectedCategories.size > 0 ||
    activeSignals.size > 0;

  return (
    <div className={`min-h-screen flex flex-col bg-[#FAF8F5] text-[#1F1A24] ${largeText ? 'reading-large' : ''}`}>
      {/* Top Bar (Strict 3-Zone Contract) */}
      <Header
        packetCount={packetItems.length}
        onOpenPacket={() => setPacketOpen(true)}
        onOpenChat={() => setChatOpen(true)}
        onOpenGuidedMatch={() => setGuidedOpen(true)}
        onOpenCrisis={() => setCrisisOpen(true)}
        onJumpToSection={jumpToSection}
      />

      {/* Editorial Hero with Unified Search + Immediate 24/7 Crisis Triage */}
      <HeroSection
        search={search}
        onSearchChange={handleSearchChange}
        county={county}
        onCountyChange={(val) => {
          setCounty(val);
          setPage(0);
        }}
        includeStatewide={includeStatewide}
        onIncludeStatewideChange={(checked) => {
          setIncludeStatewide(checked);
          setPage(0);
        }}
        countyOptions={countyOptions}
        totalResourceCount={resources.length}
        activeSituationId={activeSituationId}
        onSelectSituation={handleSelectSituation}
        onOpenChat={() => setChatOpen(true)}
        onOpenGuidedMatch={() => setGuidedOpen(true)}
        onOpenCrisis={() => setCrisisOpen(true)}
      />

      {/* Operational Utility Ribbon (Pattern A — Institutional Reference) */}
      <div className="no-print border-b border-[#E4DDD4] bg-white">
        <div className="max-w-[1320px] mx-auto px-4 sm:px-6 lg:px-8 py-2.5 flex flex-wrap items-center justify-between gap-3 text-xs text-[#5C5466]">
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
            <span>
              <strong className="font-mono tabular-nums text-[#1F1A24]">
                {resources.length.toLocaleString()}
              </strong>{' '}
              Washington listings
            </span>
            <span aria-hidden="true">·</span>
            <span role="status">{lastSyncedLabel}</span>
            <span aria-hidden="true" className="hidden sm:inline">
              ·
            </span>
            <button
              type="button"
              onClick={syncLiveSheet}
              disabled={syncStatus === 'syncing'}
              className="inline-flex items-center gap-1 font-medium text-[#462269] hover:underline underline-offset-2 disabled:opacity-60 cursor-pointer"
            >
              <RefreshCw
                className={`w-3.5 h-3.5 ${syncStatus === 'syncing' ? 'animate-spin' : ''}`}
                aria-hidden="true"
              />
              <span>
                {syncStatus === 'syncing' ? 'Syncing Google Sheet…' : 'Refresh listings'}
              </span>
            </button>
          </div>

          <div className="flex items-center gap-4">
            <button
              type="button"
              onClick={() => setLargeText((v) => !v)}
              aria-pressed={largeText}
              className={`inline-flex items-center gap-1.5 font-medium transition-colors cursor-pointer whitespace-nowrap ${
                largeText ? 'text-[#462269] underline underline-offset-4' : 'hover:text-[#1F1A24]'
              }`}
            >
              <Type className="w-3.5 h-3.5" aria-hidden="true" />
              <span>{largeText ? 'Large text: On' : 'Large text'}</span>
            </button>

            <button
              type="button"
              onClick={handleCopyFilteredLink}
              className="inline-flex items-center gap-1.5 font-medium hover:text-[#1F1A24] transition-colors cursor-pointer whitespace-nowrap"
            >
              {copiedViewLink ? (
                <>
                  <Check className="w-3.5 h-3.5 text-[#2F5A44]" aria-hidden="true" />
                  <span className="text-[#2F5A44]">View link copied</span>
                </>
              ) : (
                <>
                  <Link2 className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Copy link to view</span>
                </>
              )}
            </button>
          </div>
        </div>
      </div>

      {/* Main Directory Workspace */}
      <main
        id="directory"
        ref={directoryRef}
        className="no-print flex-1 max-w-[1320px] w-full mx-auto px-4 sm:px-6 lg:px-8 py-8 lg:py-10"
      >
        <div className="grid grid-cols-1 lg:grid-cols-[276px_minmax(0,1fr)] gap-8 items-start">
          {/* Left Filter Sidebar */}
          <FilterSidebar
            groups={groups}
            catMap={catMap}
            selectedCategories={selectedCategories}
            onToggleCategory={toggleCategory}
            onClearCategories={() => {
              setSelectedCategories(new Set());
              setActiveSituationId(null);
              setPage(0);
            }}
            activeSignals={activeSignals}
            onToggleSignal={toggleSignal}
            categoryCounts={categoryCounts}
            signalCounts={signalCounts}
            totalBaseCount={baseScoredMatches.length}
            mobileOpen={mobileFiltersOpen}
            onCloseMobile={() => setMobileFiltersOpen(false)}
            filteredTotalCount={filteredResources.length}
          />

          {/* Right Results Stream */}
          <section aria-label="Matching community resources" className="min-w-0">
            {/* Results Header Bar */}
            <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-[#E4DDD4]">
              <div className="flex items-center gap-3 flex-wrap">
                <button
                  type="button"
                  onClick={() => setMobileFiltersOpen(true)}
                  className="lg:hidden inline-flex items-center gap-2 px-3.5 py-2 text-xs font-semibold bg-white border border-[#DDD5CA] rounded-lg text-[#1F1A24] cursor-pointer"
                >
                  <SlidersHorizontal className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>
                    Filters
                    {selectedCategories.size + activeSignals.size > 0
                      ? ` (${selectedCategories.size + activeSignals.size})`
                      : ''}
                  </span>
                </button>

                <h2
                  aria-live="polite"
                  aria-atomic="true"
                  className="font-editorial text-xl font-medium text-[#1F1A24]"
                >
                  <span className="font-mono tabular-nums">
                    {filteredResources.length.toLocaleString()}
                  </span>{' '}
                  {filteredResources.length === 1 ? 'resource' : 'resources'}
                  {county ? ` in ${county}` : ' across Washington'}
                </h2>
              </div>

              <div className="flex items-center gap-3">
                <label htmlFor="sort-select" className="text-xs text-[#5C5466] flex items-center gap-2">
                  <span>Sort</span>
                  <select
                    id="sort-select"
                    value={sortMode}
                    onChange={(e) => {
                      setSortMode(e.target.value as SortMode);
                      setPage(0);
                    }}
                    className="h-9 px-2.5 text-xs font-medium bg-white border border-[#DDD5CA] rounded-lg text-[#1F1A24] cursor-pointer"
                  >
                    {search.trim() && <option value="relevance">Best match</option>}
                    <option value="az">Name A–Z</option>
                    <option value="za">Name Z–A</option>
                    <option value="county">County / area</option>
                  </select>
                </label>
              </div>
            </div>

            {/* Active Filter Summary Row (Functional Removable Controls) */}
            {hasAnyActiveFilter && (
              <div className="py-3.5 border-b border-[#EFEAE2] flex flex-wrap items-center gap-2">
                {county && (
                  <button
                    type="button"
                    onClick={() => {
                      setCounty('');
                      setPage(0);
                    }}
                    className="inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-medium bg-[#F3EDF8] text-[#462269] rounded-md hover:bg-[#E7DBF3] transition-colors cursor-pointer"
                  >
                    <span>Area: {county}</span>
                    <X className="w-3 h-3" aria-hidden="true" />
                  </button>
                )}

                {[...selectedCategories].map((id) => (
                  <button
                    key={id}
                    type="button"
                    onClick={() => toggleCategory(id)}
                    className="inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-medium bg-[#F3EDF8] text-[#462269] rounded-md hover:bg-[#E7DBF3] transition-colors cursor-pointer"
                  >
                    <span>{catMap.get(id)?.label || id}</span>
                    <X className="w-3 h-3" aria-hidden="true" />
                  </button>
                ))}

                {[...activeSignals].map((sig) => {
                  const label =
                    SIGNAL_FILTER_OPTIONS.find((s) => s.key === sig)?.label || sig;
                  return (
                    <button
                      key={sig}
                      type="button"
                      onClick={() => toggleSignal(sig)}
                      className="inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-medium bg-[#EAF3EE] text-[#2F5A44] rounded-md hover:bg-[#DCECE3] transition-colors cursor-pointer"
                    >
                      <span>{label}</span>
                      <X className="w-3 h-3" aria-hidden="true" />
                    </button>
                  );
                })}

                <button
                  type="button"
                  onClick={handleClearAll}
                  className="ml-1 text-xs font-semibold text-[#5C5466] hover:text-[#462269] underline underline-offset-4 cursor-pointer"
                >
                  Clear all
                </button>
              </div>
            )}

            {/* Resource Cards List */}
            {pageItems.length > 0 ? (
              <div className="mt-5 space-y-3.5">
                {pageItems.map((item) => (
                  <ResourceCard
                    key={item.id}
                    resource={item}
                    catMap={catMap}
                    isSaved={packetIdSet.has(item.id)}
                    onToggleSave={toggleSavePacket}
                    onOpenDetail={(r) => setDetailId(r.id)}
                    onSelectCategory={(catId) => {
                      setSelectedCategories(new Set([catId]));
                      setActiveSituationId(null);
                      setPage(0);
                    }}
                    largeText={largeText}
                  />
                ))}
              </div>
            ) : (
              <div className="mt-6 bg-white border border-[#E4DDD4] rounded-xl p-10 text-center">
                <h3 className="font-editorial text-xl font-medium text-[#1F1A24]">
                  No resources match those exact filters
                </h3>
                <p className="mt-2 text-sm text-[#5C5466] max-w-md mx-auto leading-relaxed">
                  Try turning on statewide programs, removing an access filter, or using the 2-step
                  guided matcher.
                </p>
                <div className="mt-5 flex flex-wrap items-center justify-center gap-3">
                  <button
                    type="button"
                    onClick={handleClearAll}
                    className="px-4 py-2 text-xs font-semibold text-white bg-[#462269] hover:bg-[#331650] rounded-lg transition-colors cursor-pointer"
                  >
                    Reset all filters
                  </button>
                  <button
                    type="button"
                    onClick={() => setGuidedOpen(true)}
                    className="px-4 py-2 text-xs font-semibold text-[#462269] bg-[#F3EDF8] hover:bg-[#E7DBF3] rounded-lg transition-colors cursor-pointer"
                  >
                    Open Guided Matcher
                  </button>
                </div>
              </div>
            )}

            {/* Pagination */}
            {filteredResources.length > PAGE_SIZE && (
              <nav
                aria-label="Pagination"
                className="mt-6 pt-5 border-t border-[#E4DDD4] flex items-center justify-between gap-4"
              >
                <p className="font-mono tabular-nums text-xs text-[#5C5466]">
                  Showing {safePage * PAGE_SIZE + 1}–
                  {Math.min((safePage + 1) * PAGE_SIZE, filteredResources.length)} of{' '}
                  {filteredResources.length.toLocaleString()}
                </p>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    disabled={safePage === 0}
                    onClick={() => {
                      setPage((p) => Math.max(0, p - 1));
                      directoryRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
                    }}
                    className="inline-flex items-center gap-1 px-3.5 py-2 text-xs font-semibold bg-white border border-[#DDD5CA] rounded-lg text-[#1F1A24] hover:border-[#462269]/50 disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
                  >
                    <ChevronLeft className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Previous</span>
                  </button>

                  <span className="font-mono tabular-nums text-xs text-[#5C5466] px-2">
                    {safePage + 1} / {totalPages}
                  </span>

                  <button
                    type="button"
                    disabled={safePage >= totalPages - 1}
                    onClick={() => {
                      setPage((p) => Math.min(totalPages - 1, p + 1));
                      directoryRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
                    }}
                    className="inline-flex items-center gap-1 px-3.5 py-2 text-xs font-semibold bg-white border border-[#DDD5CA] rounded-lg text-[#1F1A24] hover:border-[#462269]/50 disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
                  >
                    <span>Next</span>
                    <ChevronRight className="w-3.5 h-3.5" aria-hidden="true" />
                  </button>
                </div>
              </nav>
            )}
          </section>
        </div>
      </main>

      {/* Redesign Breakdown Section (Answers "What would you do to make it better?") */}
      <ImprovementsSection
        onTryGuidedMatch={() => setGuidedOpen(true)}
        onTryCrisisDrawer={() => setCrisisOpen(true)}
        onTrySamplePacket={() => {
          const sample = resources
            .filter(
              (r) =>
                (r.primary === 'housing' || r.primary === 'food' || r.primary === 'rent') &&
                r.phone
            )
            .slice(0, 3)
            .map((r) => r.id);
          setPacketIds((prev) => (prev.length > 0 ? prev : sample));
          if (!packetNote) {
            setPacketNote(
              'Bring photo ID if available. Call ahead to confirm intake hours and current funding availability.'
            );
          }
          setPacketOpen(true);
        }}
        onTrySmartCounty={() => {
          handleClearAll();
          setCounty('King County');
          setIncludeStatewide(false);
          directoryRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
        }}
        onTryEligibilitySignals={() => {
          handleClearAll();
          setActiveSignals(new Set<SignalFilterKey>(['section8', 'freeOrNoCost']));
          directoryRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
        }}
        onTrySynonymSearch={() => {
          handleClearAll();
          setSearch('evicted');
          setSortMode('relevance');
          directoryRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
        }}
      />

      {/* Clean Institutional Footer */}
      <footer className="no-print border-t border-[#E4DDD4] bg-[#FAF8F5]">
        <div className="max-w-[1320px] mx-auto px-4 sm:px-6 lg:px-8 py-8 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 text-xs text-[#5C5466]">
          <div>
            <p className="font-editorial text-sm font-semibold text-[#462269]">
              GOALS · Golden Opportunities and Local Support
            </p>
            <p className="mt-1">
              Washington Foundational Community Supports (FCS) · Supportive Housing &amp; Supported
              Employment · (425) 382-9347
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-x-5 gap-y-2">
            <a
              href="https://www.goalsupport.org"
              target="_blank"
              rel="noopener noreferrer"
              className="hover:text-[#462269] hover:underline underline-offset-4"
            >
              goalsupport.org
            </a>
            <button
              type="button"
              onClick={() => setCrisisOpen(true)}
              className="hover:text-[#9F1239] hover:underline underline-offset-4 cursor-pointer"
            >
              24/7 Crisis Lines
            </button>
            <button
              type="button"
              onClick={() => setPacketOpen(true)}
              className="hover:text-[#462269] hover:underline underline-offset-4 cursor-pointer"
            >
              Print Referral Packet
            </button>
          </div>
        </div>
        <div className="max-w-[1320px] mx-auto px-4 sm:px-6 lg:px-8 pb-6">
          <details className="text-sm text-[#453D4F]">
            <summary className="w-fit cursor-pointer font-semibold text-[#462269]">How staff can update listings</summary>
            <ol className="mt-3 ml-5 max-w-2xl list-decimal space-y-1.5">
              <li>Open <strong>GOALS Community Resources</strong> in Google Drive with an account that can edit it.</li>
              <li>Add one row per county on the published tab. Enter the program name, one category, county, city, address or intake instructions, phone, website, and details.</li>
              <li>Set <strong>Active</strong> to <strong>TRUE</strong> to show it, or <strong>FALSE</strong> to hide it.</li>
              <li>After Google publishes the edit, select <strong>Refresh listings</strong> on this page and search for the program name. Chat uses the same list.</li>
            </ol>
          </details>
        </div>
      </footer>

      {/* Slide-Over Detail Drawer */}
      <ResourceDetailDrawer
        resource={activeDetail}
        catMap={catMap}
        isSaved={activeDetail ? packetIdSet.has(activeDetail.id) : false}
        onToggleSave={toggleSavePacket}
        onClose={() => setDetailId(null)}
        onFilterByCategory={(catId) => {
          setSelectedCategories(new Set([catId]));
          setActiveSituationId(null);
          setPage(0);
        }}
        onFilterByCounty={(c) => {
          setCounty(c);
          setPage(0);
        }}
      />

      {/* Case Manager & Client Packet Drawer + Print Handout */}
      <PacketDrawer
        open={packetOpen}
        onClose={() => setPacketOpen(false)}
        items={packetItems}
        catMap={catMap}
        packetNote={packetNote}
        onPacketNoteChange={setPacketNote}
        onRemoveItem={(id) => setPacketIds((prev) => prev.filter((x) => x !== id))}
        onClearAll={() => {
          setPacketIds([]);
          setPacketNote('');
        }}
        onOpenDetail={(r) => setDetailId(r.id)}
      />

      {/* 2-Step Guided Matcher Modal */}
      <GuidedMatchModal
        open={guidedOpen}
        onClose={() => setGuidedOpen(false)}
        initialCounty={county}
        countyOptions={countyOptions}
        onApplyMatch={(cats, chosenCounty, statewide, sitId) => {
          setSelectedCategories(new Set(cats));
          setCounty(chosenCounty);
          setIncludeStatewide(statewide);
          setActiveSituationId(sitId);
          setPage(0);
          directoryRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
        }}
      />

      {/* Immediate 24/7 Crisis Helplines Drawer */}
      <CrisisDrawer
        open={crisisOpen}
        onClose={() => setCrisisOpen(false)}
        onFilterCrisisResources={() => {
          setSelectedCategories(new Set(['shelters', 'day-centers', 'crisis']));
          setActiveSituationId('shelter-now');
          setPage(0);
          directoryRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
        }}
      />

      {/* Multi-Turn Conversational AI Resource Chatbot */}
      <AiChatDrawer
        open={chatOpen}
        onClose={() => setChatOpen(false)}
        onOpen={() => setChatOpen(true)}
        resourceById={resourceById}
        catMap={catMap}
        currentCounty={county}
        currentIncludeStatewide={includeStatewide}
        packetIdSet={packetIdSet}
        onToggleSave={toggleSavePacket}
        onOpenDetail={(r) => setDetailId(r.id)}
        onApplyDetectedFilters={(detected) => {
          handleApplyAiFilters(detected);
          directoryRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
        }}
        onOpenCrisis={() => setCrisisOpen(true)}
      />
    </div>
  );
}
