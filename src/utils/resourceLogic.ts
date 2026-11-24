import {
  CategoryDef,
  NeedSituation,
  RawResourceItem,
  ResourceItem,
  ResourceSignals,
  SignalFilterKey,
  SortMode,
} from '../types/resource';

export const GOALS_PRIMARY_COUNTIES = [
  'King County',
  'Pierce County',
  'Snohomish County',
  'Whatcom County',
  'Skagit County',
  'Grant County',
];

const PUGET_SOUND_COUNTIES = new Set([
  'king county',
  'pierce county',
  'snohomish county',
  'kitsap county',
  'thurston county',
  'island county',
  'skagit county',
  'whatcom county',
  'mason county',
  'san juan county',
  'clallam county',
  'jefferson county',
]);

const EASTERN_WA_COUNTIES = new Set([
  'spokane county',
  'yakima county',
  'grant county',
  'benton county',
  'franklin county',
  'chelan county',
  'douglas county',
  'okanogan county',
  'walla walla county',
  'whitman county',
  'kittitas county',
  'stevens county',
  'pend oreille county',
  'ferry county',
  'lincoln county',
  'adams county',
  'asotin county',
  'columbia county',
  'garfield county',
  'klickitat county',
]);

const SOUTHWEST_WA_COUNTIES = new Set([
  'clark county',
  'cowlitz county',
  'lewis county',
  'pacific county',
  'wahkiakum county',
  'skamania county',
  'grays harbor county',
]);

export const NEED_SITUATIONS: NeedSituation[] = [
  {
    id: 'shelter-now',
    label: 'Safe shelter or place to stay tonight',
    shortLabel: 'Shelter tonight',
    description: 'Overnight shelters, day drop-in centers, safe parking, and emergency crisis access.',
    categories: ['shelters', 'day-centers', 'safe-parking', 'crisis'],
    urgent: true,
  },
  {
    id: 'rent-eviction',
    label: 'Behind on rent, utilities, or facing eviction',
    shortLabel: 'Rent & eviction',
    description: 'Move-in funds, rental assistance, eviction defense, tenant rights, and utility relief.',
    categories: ['rent', 'eviction', 'utilities', 'housing'],
    urgent: true,
  },
  {
    id: 'food-meals',
    label: 'Groceries, hot meals, or food benefits',
    shortLabel: 'Food & meals',
    description: 'Food banks, free community meals, SNAP/Basic Food, and WIC nutrition support.',
    categories: ['food', 'meals', 'food-benefits'],
  },
  {
    id: 'jobs-work',
    label: 'Finding work, training, or career support',
    shortLabel: 'Jobs & training',
    description: 'Supported employment, job centers, vocational training, GED, and workwear.',
    categories: ['jobs', 'training', 'adult-education', 'college'],
  },
  {
    id: 'health-care',
    label: 'Medical, dental, mental health, or recovery',
    shortLabel: 'Health & care',
    description: 'Free clinics, counseling, crisis care, substance recovery, prescriptions, and Apple Health.',
    categories: ['medical', 'mental-health', 'recovery', 'dental', 'prescriptions', 'insurance'],
  },
  {
    id: 'family-kids',
    label: 'Diapers, childcare, or family essentials',
    shortLabel: 'Family & kids',
    description: 'Diaper banks, baby supplies, childcare subsidies, youth programs, and parenting help.',
    categories: ['diapers', 'baby-supplies', 'baby-food', 'childcare', 'youth', 'parenting'],
  },
  {
    id: 'id-legal-benefits',
    label: 'IDs, legal aid, benefits, or reentry',
    shortLabel: 'ID, legal & benefits',
    description: 'Birth certificates, WA ID vouchers, legal clinics, immigration, cash benefits, and reentry.',
    categories: ['documents', 'legal', 'benefits', 'cash-benefits', 'reentry', 'immigration'],
  },
  {
    id: 'transit-tech',
    label: 'Transit passes, rides, phone, or internet',
    shortLabel: 'Transit & phone',
    description: 'ORCA LIFT, medical rides, free Lifeline phones, low-cost internet, and laptops.',
    categories: ['transit', 'medical-rides', 'bikes', 'phone', 'internet', 'computers'],
  },
];

export const SIGNAL_FILTER_OPTIONS: { key: SignalFilterKey; label: string; hint: string }[] = [
  { key: 'hasPhone', label: 'Direct phone number', hint: 'Can call directly' },
  { key: 'freeOrNoCost', label: 'Free / no-cost', hint: 'Mentioned in program details' },
  { key: 'walkIn', label: 'Walk-in / drop-in', hint: 'No appointment required' },
  { key: 'section8', label: 'Section 8 / vouchers', hint: 'Voucher-friendly housing' },
  { key: 'medicaidOrSnap', label: 'Apple Health / SNAP', hint: 'Medicaid, SNAP, or SSI aligned' },
  { key: 'multilingual', label: 'Multilingual / Spanish', hint: 'Language access noted' },
];

const SYNONYM_MAP: Record<string, string[]> = {
  evicted: ['eviction', 'tenant', 'rent', 'landlord', 'legal'],
  homeless: ['shelter', 'housing', 'day center', 'safe parking', 'coordinated entry'],
  groceries: ['food', 'pantry', 'food bank', 'snap', 'ebt'],
  hungry: ['food', 'meals', 'pantry', 'food bank'],
  bus: ['orca', 'transit', 'ride', 'transportation'],
  therapy: ['mental health', 'counseling', 'behavioral'],
  addiction: ['recovery', 'substance', 'detox', 'narcan'],
  medicaid: ['apple health', 'fcs', 'insurance'],
  bill: ['utilities', 'liheap', 'electric', 'rent', 'financial'],
  electric: ['utilities', 'liheap', 'pse', 'energy'],
  id: ['identification', 'birth certificate', 'documents', 'license'],
  dv: ['domestic violence', 'survivor', 'shelter', 'hotline'],
  dog: ['pet', 'vet', 'pet food', 'boarding'],
  cat: ['pet', 'vet', 'pet food', 'boarding'],
};

export function normalizeText(value: string): string {
  return String(value ?? '')
    .normalize('NFKC')
    .replace(/[’‘]/g, "'")
    .replace(/[“”]/g, '"')
    .trim()
    .toLowerCase();
}

/**
 * Bounded Damerau-Levenshtein distance for fast typo tolerance (returns maxDist + 1 if exceeded).
 */
function boundedEditDistance(a: string, b: string, maxDist: number): number {
  const m = a.length;
  const n = b.length;
  if (Math.abs(m - n) > maxDist) return maxDist + 1;
  if (a === b) return 0;

  let prev = new Array<number>(n + 1);
  let curr = new Array<number>(n + 1);
  for (let j = 0; j <= n; j++) prev[j] = j;

  for (let i = 1; i <= m; i++) {
    curr[0] = i;
    let rowMin = curr[0];
    for (let j = 1; j <= n; j++) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      let val = Math.min(prev[j] + 1, curr[j - 1] + 1, prev[j - 1] + cost);
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) {
        val = Math.min(val, prev[j - 2] + cost);
      }
      curr[j] = val;
      if (val < rowMin) rowMin = val;
    }
    if (rowMin > maxDist) return maxDist + 1;
    const tmp = prev;
    prev = curr;
    curr = tmp;
  }
  return prev[n];
}

function phoneticStem(word: string): string {
  return word
    .replace(/shun$/g, 'tion')
    .replace(/ph/g, 'f')
    .replace(/(.)\1+/g, '$1');
}

function fuzzyContainsWord(haystack: string, token: string): boolean {
  if (token.length < 3) return false;
  const normToken = phoneticStem(token);
  const maxDist = normToken.length >= 6 ? 2 : 1;
  const words = haystack.split(/[^a-z0-9]+/);
  for (const w of words) {
    if (w.length < 3) continue;
    const normW = phoneticStem(w);
    if (normW === normToken) return true;
    if (Math.abs(normW.length - normToken.length) > maxDist) continue;
    if (boundedEditDistance(normW, normToken, maxDist) <= maxDist) return true;
  }
  return false;
}

export function normalizeCountyLabel(raw: string): string {
  const cleaned = String(raw || '').trim();
  if (!cleaned) return 'Area not listed';
  if (normalizeText(cleaned) === 'tacoma county') return 'Pierce County';
  const bare = cleaned.toLowerCase().replace(/\s+county$/, '');
  const known = [...PUGET_SOUND_COUNTIES, ...EASTERN_WA_COUNTIES, ...SOUTHWEST_WA_COUNTIES].find((entry) => entry === bare + ' county');
  if (known) return known.replace(/\b\w/g, (letter) => letter.toUpperCase());
  return bare === 'statewide' ? 'Statewide' : cleaned;
}

export function extractDialablePhone(phone: string): string | null {
  if (!phone) return null;
  const match = phone.match(
    /(?:\+?1[ .-]?)?(?:\(\d{3}\)|\d{3})[ .-]?\d{3}[ .-]?\d{4}|\b(?:211|988|911)\b/
  );
  if (!match) return null;
  return match[0].replace(/[^+0-9]/g, '');
}

export function extractMapsQuery(address: string, city: string, county: string): string | null {
  const addr = String(address || '').trim();
  if (!addr || addr.length < 6) return null;
  const lower = addr.toLowerCase();
  // Exclude non-physical intake instructions
  if (
    /^(call|online|website|statewide|varies|multiple|confidential|n\/a|none|phone|email|apply online|by appointment|mobile)/i.test(
      lower
    ) ||
    !/\d/.test(addr)
  ) {
    return null;
  }
  const hasState = /\bWA\b|\bWashington\b/i.test(addr);
  const parts = [addr];
  if (!hasState) {
    if (city && city !== 'Multiple Cities' && !lower.includes(city.toLowerCase())) {
      parts.push(city);
    }
    if (county && county !== 'Statewide' && county !== 'Multiple Counties') {
      parts.push('WA');
    }
  }
  return parts.join(', ');
}

export function extractSignals(raw: RawResourceItem): ResourceSignals {
  const blob = [raw.name, raw.details, raw.address].join('. ').toLowerCase();
  const costText = blob.replace(/(?:toll|smoke|drug|pet|barrier|tax)[ -]free|free (?:parking|wi-?fi|newsletter|consultation only)|(?:not|never) (?:a )?free|no free|free of (?:smoke|drugs)/g, '');
  const visitText = blob.replace(/(?:no|not accepting|does not (?:accept|offer)) (?:walk|drop)[ -]?ins?|(?:walk|drop)[ -]?ins? (?:are )?not (?:accepted|available|allowed)/g, '');
  return {
    freeOrNoCost: /\bfree\b|no cost|no-cost|at no charge|complimentary|free of charge/.test(costText),
    walkIn: /walk-in|walk in|drop-in|drop in|no appointment (?:is )?(?:needed|required)|no appointment necessary/.test(visitText),
    multilingual: /spanish|español|bilingual|multilingual|interpreter|translation|languages/.test(
      blob
    ),
    section8: /section 8|housing choice voucher|vouchers? accepted|sha\b|kcha\b|tha\b/.test(blob),
    medicaidOrSnap: /apple health|medicaid|snap\b|basic food|ebt\b|ssi\/ssdi|ssi\b|wic\b|orca lift/.test(
      blob
    ),
    crisis247: /24\/7|24 hours|open 24 hours|around the clock/.test(blob),
    dialablePhone: extractDialablePhone(raw.phone),
    mapsQuery: extractMapsQuery(raw.address, raw.city, raw.county),
  };
}

export function hydrateResources(rawList: RawResourceItem[]): ResourceItem[] {
  return rawList.map((raw) => {
    const county = normalizeCountyLabel(raw.county);
    const cleaned = { ...raw, county };
    return {
      ...cleaned,
      signals: extractSignals(cleaned),
    };
  });
}

/**
 * Smart geographic matching:
 * Selecting "King County" also surfaces "King & Snohomish Counties",
 * "Puget Sound Region", "Western Washington", and optionally "Statewide" / "Multiple Counties".
 */
export function matchesCountyFilter(
  resourceCounty: string,
  selectedCounty: string,
  includeStatewide: boolean
): boolean {
  if (!selectedCounty) return true;

  const resNorm = normalizeText(resourceCounty);
  const selNorm = normalizeText(selectedCounty);

  if (resNorm === selNorm) return true;

  if (resNorm === 'statewide') return includeStatewide;
  // An unspecified service area does not establish that this county is covered.
  if (['multiple counties', 'participating rural counties', 'area not listed'].includes(resNorm)) return false;

  const bareSelected = selNorm.replace(/\s+county$/, '');
  if (resNorm.endsWith('counties') && resNorm.split(/\s*(?:&|,|\band\b)\s*/).some(
    (part) => part.replace(/\s+count(?:y|ies)$/, '') === bareSelected
  )) return true;

  if (!includeStatewide) return false;
  // Regional overlays
  if (resNorm === 'puget sound region' && PUGET_SOUND_COUNTIES.has(selNorm)) {
    return true;
  }
  if (
    resNorm === 'western washington' &&
    (PUGET_SOUND_COUNTIES.has(selNorm) || SOUTHWEST_WA_COUNTIES.has(selNorm))
  ) {
    return true;
  }
  if (resNorm === 'southwest washington' && SOUTHWEST_WA_COUNTIES.has(selNorm)) {
    return true;
  }
  if (
    (resNorm === 'eastern washington' || resNorm === 'inland northwest') &&
    EASTERN_WA_COUNTIES.has(selNorm)
  ) {
    return true;
  }
  if (
    resNorm === 'central washington' &&
    ['grant county', 'yakima county', 'kittitas county', 'chelan county', 'douglas county', 'okanogan county'].includes(
      selNorm
    )
  ) {
    return true;
  }

  return false;
}

export function getCleanCountyOptions(resources: ResourceItem[]): {
  primary: string[];
  otherCounties: string[];
  regional: string[];
} {
  const counts = new Map<string, number>();
  for (const r of resources) {
    counts.set(r.county, (counts.get(r.county) || 0) + 1);
  }

  const primarySet = new Set(GOALS_PRIMARY_COUNTIES);
  const primary = GOALS_PRIMARY_COUNTIES.filter((c) => counts.has(c));

  const otherCounties: string[] = [];
  const regional: string[] = [];

  for (const county of counts.keys()) {
    if (primarySet.has(county)) continue;
    if (/County$/i.test(county)) {
      otherCounties.push(county);
    } else {
      regional.push(county);
    }
  }

  otherCounties.sort((a, b) => a.localeCompare(b));
  regional.sort((a, b) => a.localeCompare(b));

  return { primary, otherCounties, regional };
}

export function computeSearchScore(
  resource: ResourceItem,
  query: string,
  catMap: Map<string, CategoryDef>
): number {
  const q = normalizeText(query);
  if (!q) return 1;

  // Quoted terms search the listing itself. All quoted terms must be present.
  if (/^(?:"[^"]+"\s*)+$/.test(q)) {
    const fold = (text: string) => normalizeText(text).replace(/[-‐‑–]/g, ' ');
    const phrases = [...q.matchAll(/"([^"]+)"/g)].map(match => fold(match[1]));
    const name = fold(resource.name);
    const fields = [name, ...[resource.details, resource.rawCategory, resource.address, resource.city, resource.county].map(fold)];
    if (!phrases.every(phrase => fields.some(field => field.includes(phrase)))) return 0;
    return phrases.every(phrase => name.includes(phrase)) ? 80 : 40;
  }

  const tokens = q.split(/\s+/).filter(Boolean);
  const nameNorm = normalizeText(resource.name);
  const cityNorm = normalizeText(resource.city);
  const countyNorm = normalizeText(resource.county);
  const detailsNorm = normalizeText(resource.details);
  const addressNorm = normalizeText(resource.address);
  const catText = resource.tags
    .map((id) => {
      const c = catMap.get(id);
      return c ? `${c.label} ${c.group} ${c.description}` : id;
    })
    .join(' ')
    .toLowerCase();

  let totalScore = 0;

  // Full phrase bonus
  if (nameNorm.includes(q)) totalScore += 60;
  else if (cityNorm.includes(q) || countyNorm.includes(q)) totalScore += 35;
  else if (catText.includes(q)) totalScore += 28;
  else if (detailsNorm.includes(q)) totalScore += 16;

  for (const token of tokens) {
    const expanded = [token, ...(SYNONYM_MAP[token] || [])];
    let tokenHit = 0;

    for (let i = 0; i < expanded.length; i++) {
      const term = expanded[i];
      const weight = i === 0 ? 1 : 0.65;
      if (nameNorm.includes(term)) tokenHit = Math.max(tokenHit, 25 * weight);
      else if (cityNorm.includes(term) || countyNorm.includes(term))
        tokenHit = Math.max(tokenHit, 18 * weight);
      else if (catText.includes(term)) tokenHit = Math.max(tokenHit, 14 * weight);
      else if (detailsNorm.includes(term) || addressNorm.includes(term))
        tokenHit = Math.max(tokenHit, 8 * weight);
      else if (i === 0 && term.length >= 3) {
        if (fuzzyContainsWord(nameNorm, term)) tokenHit = Math.max(tokenHit, 20);
        else if (fuzzyContainsWord(`${cityNorm} ${countyNorm}`, term))
          tokenHit = Math.max(tokenHit, 15);
        else if (fuzzyContainsWord(catText, term)) tokenHit = Math.max(tokenHit, 12);
        else if (fuzzyContainsWord(detailsNorm, term)) tokenHit = Math.max(tokenHit, 6);
      }
    }

    if (tokenHit === 0) return 0; // All tokens (or their synonyms) must match
    totalScore += tokenHit;
  }

  return totalScore;
}

export function matchesSignals(
  resource: ResourceItem,
  activeSignals: Set<SignalFilterKey>
): boolean {
  for (const sig of activeSignals) {
    if (sig === 'hasPhone' && !resource.signals.dialablePhone) return false;
    if (sig === 'freeOrNoCost' && !resource.signals.freeOrNoCost) return false;
    if (sig === 'walkIn' && !resource.signals.walkIn) return false;
    if (sig === 'multilingual' && !resource.signals.multilingual) return false;
    if (sig === 'section8' && !resource.signals.section8) return false;
    if (sig === 'medicaidOrSnap' && !resource.signals.medicaidOrSnap) return false;
  }
  return true;
}

export function sortResources(
  scored: { item: ResourceItem; score: number }[],
  sortMode: SortMode,
  hasSearchQuery: boolean
): ResourceItem[] {
  const copy = [...scored];
  copy.sort((a, b) => {
    if (sortMode === 'relevance' && hasSearchQuery) {
      if (b.score !== a.score) return b.score - a.score;
      return a.item.name.localeCompare(b.item.name);
    }
    if (sortMode === 'za') return b.item.name.localeCompare(a.item.name);
    if (sortMode === 'county') {
      const cmp = a.item.county.localeCompare(b.item.county);
      return cmp !== 0 ? cmp : a.item.name.localeCompare(b.item.name);
    }
    return a.item.name.localeCompare(b.item.name);
  });
  return copy.map((x) => x.item);
}

export function formatPacketAsPlainText(
  items: ResourceItem[],
  note: string,
  catMap: Map<string, CategoryDef>
): string {
  const lines: string[] = [
    'GOALS Community Resource Packet (Washington State)',
    'Prepared via GOALS Resource Guide — goalsupport.org | (425) 382-9347',
    '',
  ];
  if (note.trim()) {
    lines.push(`Note: ${note.trim()}`, '');
  }
  items.forEach((item, index) => {
    const primaryLabel = catMap.get(item.primary)?.label || item.rawCategory;
    const area =
      item.city && item.city !== 'Multiple Cities'
        ? `${item.city}, ${item.county}`
        : item.county;
    lines.push(`${index + 1}. ${item.name} (${primaryLabel} · ${area})`);
    if (item.phone) lines.push(`   Phone: ${item.phone}`);
    if (item.address) lines.push(`   Address / Intake: ${item.address}`);
    if (item.website) lines.push(`   Website: ${item.website}`);
    if (item.details) {
      const shortDetail =
        item.details.length > 220 ? item.details.slice(0, 220).replace(/\s+\S*$/, '') + '…' : item.details;
      lines.push(`   Info: ${shortDetail}`);
    }
    lines.push('');
  });
  lines.push('Need 24/7 help? Call or text 988 (Crisis Lifeline) or call 211 (Washington 211).');
  return lines.join('\n');
}
