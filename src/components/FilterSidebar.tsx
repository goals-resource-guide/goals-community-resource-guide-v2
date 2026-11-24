import React, { useMemo, useState } from 'react';
import {
  Baby,
  Briefcase,
  Bus,
  ChevronDown,
  HeartPulse,
  Home,
  MonitorSmartphone,
  PawPrint,
  Scale,
  Search,
  ShoppingBasket,
  Wallet,
  X,
} from 'lucide-react';
import { CategoryDef, CategoryGroup, SignalFilterKey } from '../types/resource';
import { SIGNAL_FILTER_OPTIONS } from '../utils/resourceLogic';

interface FilterSidebarProps {
  groups: CategoryGroup[];
  catMap: Map<string, CategoryDef>;
  selectedCategories: Set<string>;
  onToggleCategory: (id: string) => void;
  onClearCategories: () => void;
  activeSignals: Set<SignalFilterKey>;
  onToggleSignal: (signal: SignalFilterKey) => void;
  categoryCounts: Record<string, number>;
  signalCounts: Record<SignalFilterKey, number>;
  totalBaseCount: number;
  mobileOpen: boolean;
  onCloseMobile: () => void;
  filteredTotalCount: number;
}

const GROUP_ICONS: Record<string, React.FC<{ className?: string }>> = {
  house: Home,
  'briefcase-business': Briefcase,
  'shopping-basket': ShoppingBasket,
  baby: Baby,
  'heart-pulse': HeartPulse,
  wallet: Wallet,
  scale: Scale,
  bus: Bus,
  'monitor-smartphone': MonitorSmartphone,
  'paw-print': PawPrint,
};

export const FilterSidebar: React.FC<FilterSidebarProps> = ({
  groups,
  catMap,
  selectedCategories,
  onToggleCategory,
  onClearCategories,
  activeSignals,
  onToggleSignal,
  categoryCounts,
  signalCounts,
  totalBaseCount,
  mobileOpen,
  onCloseMobile,
  filteredTotalCount,
}) => {
  const [openGroups, setOpenGroups] = useState<Set<string>>(
    () => new Set(['A place to live', 'Food & daily essentials'])
  );
  const [catQuery, setCatQuery] = useState('');

  const toggleGroup = (name: string) => {
    setOpenGroups((prev) => {
      const next = new Set(prev);
      if (next.has(name)) next.delete(name);
      else next.add(name);
      return next;
    });
  };

  const normalizedQuery = catQuery.trim().toLowerCase();

  const visibleGroups = useMemo(() => {
    return groups
      .map((group) => {
        const cats = group.categories.filter((id) => {
          const def = catMap.get(id);
          if (!def) return false;
          if (!normalizedQuery) return true;
          return (
            def.label.toLowerCase().includes(normalizedQuery) ||
            def.description.toLowerCase().includes(normalizedQuery) ||
            group.name.toLowerCase().includes(normalizedQuery)
          );
        });
        const groupCount = cats.reduce((sum, id) => sum + (categoryCounts[id] || 0), 0);
        return { group, cats, groupCount };
      })
      .filter((entry) => entry.cats.length > 0);
  }, [groups, catMap, normalizedQuery, categoryCounts]);

  const sidebarContent = (
    <div className="space-y-6">
      {/* Access & Eligibility Signals (New Feature) */}
      <div>
        <div className="flex items-center justify-between mb-2.5">
          <h3 className="text-xs font-semibold text-[#1F1A24] tracking-wide">
            Access &amp; eligibility
          </h3>
          {activeSignals.size > 0 && (
            <span className="font-mono tabular-nums text-[11px] text-[#462269] font-medium">
              {activeSignals.size} active
            </span>
          )}
        </div>
        <div className="space-y-1">
          {SIGNAL_FILTER_OPTIONS.map((opt) => {
            const checked = activeSignals.has(opt.key);
            const count = signalCounts[opt.key] || 0;
            return (
              <label
                key={opt.key}
                className={`flex items-center justify-between gap-2 px-2.5 py-2 rounded-lg text-xs cursor-pointer transition-colors ${
                  checked
                    ? 'bg-[#F3EDF8] text-[#462269] font-medium'
                    : 'text-[#3A3242] hover:bg-[#F2EDE6]/70'
                }`}
              >
                <span className="flex items-center gap-2.5 min-w-0">
                  <input
                    type="checkbox"
                    checked={checked}
                    onChange={() => onToggleSignal(opt.key)}
                    className="w-3.5 h-3.5 accent-[#462269] shrink-0"
                  />
                  <span className="truncate">{opt.label}</span>
                </span>
                <span className="font-mono tabular-nums text-[11px] text-[#6A6175] shrink-0">
                  {count}
                </span>
              </label>
            );
          })}
        </div>
      </div>

      {/* Hairline Divider */}
      <div className="border-t border-[#E4DDD4]" />

      {/* 78 Categories Across 10 Life Domains */}
      <div>
        <div className="flex items-center justify-between mb-2.5">
          <h3 className="text-xs font-semibold text-[#1F1A24] tracking-wide">
            Service categories
          </h3>
          <span className="font-mono tabular-nums text-[11px] text-[#5C5466]">
            {catMap.size} types
          </span>
        </div>

        {/* Category Filter Search */}
        <div className="relative mb-2.5">
          <Search
            className="w-3.5 h-3.5 text-[#5C5466] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
            aria-hidden="true"
          />
          <input
            type="search"
            value={catQuery}
            onChange={(e) => setCatQuery(e.target.value)}
            placeholder="Find a category…"
            aria-label="Filter category list"
            className="w-full h-9 pl-8 pr-3 text-xs bg-[#FAF8F5] border border-[#DDD5CA] rounded-lg text-[#1F1A24] placeholder:text-[#766D80] focus:bg-white"
          />
        </div>

        {/* All Resources Reset Row */}
        <button
          type="button"
          onClick={onClearCategories}
          aria-pressed={selectedCategories.size === 0}
          className={`w-full flex items-center justify-between gap-2 px-2.5 py-2 mb-1.5 rounded-lg text-xs transition-colors cursor-pointer ${
            selectedCategories.size === 0
              ? 'bg-[#F3EDF8] text-[#462269] font-semibold'
              : 'text-[#1F1A24] hover:bg-[#F2EDE6]/70 font-medium'
          }`}
        >
          <span>All service categories</span>
          <span className="font-mono tabular-nums text-[11px] opacity-80">
            {totalBaseCount.toLocaleString()}
          </span>
        </button>

        {/* Accordion Groups */}
        <div className="divide-y divide-[#EFEAE2]">
          {visibleGroups.map(({ group, cats }) => {
            const IconComp = GROUP_ICONS[group.icon] || Home;
            const selectedInGroup = cats.filter((id) => selectedCategories.has(id)).length;
            const isOpen =
              normalizedQuery.length > 0 || openGroups.has(group.name) || selectedInGroup > 0;

            return (
              <div key={group.name} className="py-1">
                <button
                  type="button"
                  onClick={() => toggleGroup(group.name)}
                  aria-expanded={isOpen}
                  className="w-full flex items-center justify-between gap-2 py-2 px-1 text-left text-xs font-semibold text-[#1F1A24] hover:text-[#462269] transition-colors cursor-pointer"
                >
                  <span className="flex items-center gap-2 min-w-0">
                    <IconComp
                      className="w-3.5 h-3.5 text-[#5C5466] shrink-0"
                      aria-hidden="true"
                    />
                    <span className="truncate">{group.name}</span>
                    {selectedInGroup > 0 && (
                      <span className="font-mono tabular-nums text-[11px] text-[#462269]">
                        ({selectedInGroup})
                      </span>
                    )}
                  </span>
                  <ChevronDown
                    className={`w-3.5 h-3.5 text-[#5C5466] shrink-0 transition-transform duration-150 ${
                      isOpen ? 'rotate-180' : ''
                    }`}
                    aria-hidden="true"
                  />
                </button>

                {isOpen && (
                  <div className="pl-4 pb-2 space-y-0.5">
                    {cats.map((id) => {
                      const def = catMap.get(id);
                      if (!def) return null;
                      const checked = selectedCategories.has(id);
                      const count = categoryCounts[id] || 0;
                      return (
                        <label
                          key={id}
                          className={`flex items-center justify-between gap-2 px-2 py-1.5 rounded-md text-xs cursor-pointer transition-colors ${
                            checked
                              ? 'bg-[#F3EDF8] text-[#462269] font-medium'
                              : count === 0
                                ? 'text-[#968DA1]'
                                : 'text-[#3A3242] hover:bg-[#F2EDE6]/70'
                          }`}
                        >
                          <span className="flex items-center gap-2 min-w-0">
                            <input
                              type="checkbox"
                              checked={checked}
                              onChange={() => onToggleCategory(id)}
                              className="w-3.5 h-3.5 accent-[#462269] shrink-0"
                            />
                            <span className="truncate">{def.label}</span>
                          </span>
                          <span className="font-mono tabular-nums text-[11px] text-[#6A6175] shrink-0">
                            {count}
                          </span>
                        </label>
                      );
                    })}
                  </div>
                )}
              </div>
            );
          })}

          {visibleGroups.length === 0 && (
            <p className="py-4 text-xs text-[#5C5466]">No categories match “{catQuery}”.</p>
          )}
        </div>
      </div>
    </div>
  );

  return (
    <>
      {/* Desktop Sticky Sidebar */}
      <aside
        aria-label="Filter resources"
        className="hidden lg:block bg-white border border-[#E4DDD4] rounded-xl p-5 sticky top-20 max-h-[calc(100vh-6.5rem)] overflow-y-auto"
      >
        {sidebarContent}
      </aside>

      {/* Mobile Slide-Over Filter Drawer */}
      {mobileOpen && (
        <div
          className="lg:hidden fixed inset-0 z-50 flex"
          role="dialog"
          aria-modal="true"
          aria-label="Filter resources"
        >
          <div
            className="fixed inset-0 bg-[#1F1A24]/45 backdrop-blur-[1px]"
            onClick={onCloseMobile}
          />
          <div className="relative z-10 w-full max-w-xs bg-white h-full flex flex-col shadow-xl">
            <div className="flex items-center justify-between px-5 py-4 border-b border-[#E4DDD4]">
              <h2 className="font-editorial text-lg font-medium text-[#1F1A24]">
                Filters
              </h2>
              <button
                type="button"
                onClick={onCloseMobile}
                aria-label="Close filters"
                className="p-2 text-[#5C5466] hover:text-[#1F1A24] cursor-pointer"
              >
                <X className="w-5 h-5" aria-hidden="true" />
              </button>
            </div>
            <div className="flex-1 overflow-y-auto p-5">{sidebarContent}</div>
            <div className="p-4 border-t border-[#E4DDD4] bg-[#FAF8F5]">
              <button
                type="button"
                onClick={onCloseMobile}
                className="w-full py-2.5 px-4 text-sm font-semibold text-white bg-[#462269] hover:bg-[#331650] rounded-lg transition-colors cursor-pointer"
              >
                Show {filteredTotalCount.toLocaleString()} matching resources
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
};
