import type { CategoryDef, RawResourceItem, ResourceItem, SnapshotPayload } from '../types/resource';
import { hydrateResources, normalizeCountyLabel, normalizeText } from './resourceLogic';

const columns = {
  name: ['name', 'program', 'program name', 'resource name'],
  rawCategory: ['category'],
  county: ['county'],
  city: ['city'],
  address: ['address', 'address intake', 'address or intake', 'intake'],
  phone: ['phone', 'phone number'],
  website: ['website', 'url', 'website url', 'website link'],
  details: ['details', 'description', 'program description'],
};

const broadCategories: Record<string, string> = {
  'housing shelter': 'housing', 'food essentials': 'food', 'food daily essentials': 'food',
  'financial help benefits': 'financial', 'emergency assistance': 'financial',
  'health wellness': 'medical', 'medical dental': 'medical', 'legal id general': 'legal',
  'legal id general resources': 'legal', 'family youth child care': 'parenting',
  'employment jobs': 'jobs', 'jobs training': 'jobs', 'baby toddler essentials': 'baby-supplies',
  'phone technology': 'tech-help', 'phone technology assistance': 'tech-help',
  'transportation mobility': 'transit', 'pet support': 'pet-supplies',
  'food nutrition assistance': 'food-benefits', 'furniture household goods': 'furniture',
  'youth services': 'youth',
};

// A broad staff category can contain several services. A clear program name
// can identify the relevant subcategory while the original spreadsheet label is retained.
const specificInName: [string, string[], RegExp][] = [
  ['diapers', ['food', 'baby-supplies', 'parenting'], /\bdiapers?\b/i],
  ['baby-food', ['food', 'baby-supplies', 'parenting'], /\bformula\b/i],
  ['laundry', ['food', 'housing'], /\b(laundry|laundromat)\b/i],
  ['hygiene', ['food', 'medical'], /\b(hygiene|menstrual)\b/i],
  ['meals', ['food'], /\b(meals?|community kitchen)\b/i],
  ['clothing', ['food', 'parenting'], /\b(clothing|clothes|workwear)\b/i],
  ['rent', ['housing', 'financial'], /\b(rent|rental) (assistance|help|relief)\b/i],
  ['shelters', ['housing'], /\b(shelters?|overnight lodging)\b/i],
  ['eviction', ['housing', 'legal', 'financial'], /\beviction\b/i],
  ['utilities', ['financial', 'housing'], /\b(utility|energy|heating|electric)\b/i],
  ['documents', ['legal', 'financial'], /\b(birth certificate|id voucher|identification)\b/i],
  ['dental', ['medical'], /\bdental\b/i], ['hearing', ['medical'], /\bhearing\b/i],
  ['mental-health', ['medical'], /\b(mental health|counseling)\b/i],
  ['training', ['jobs'], /\b(training|apprenticeship)\b/i],
  ['childcare', ['parenting'], /\b(child ?care|daycare)\b/i],
  ['computers', ['tech-help'], /\b(laptops?|computers?)\b/i],
];

function labelKey(value: string) {
  return normalizeText(value).replace(/[^\p{L}\p{N}]+/gu, ' ').trim();
}

function csvRows(text: string): string[][] {
  const rows: string[][] = [];
  let row: string[] = [], cell = '', quoted = false;
  const source = text.replace(/^\uFEFF/, '');
  for (let i = 0; i < source.length; i++) {
    const ch = source[i];
    if (ch === '"') {
      if (quoted && source[i + 1] === '"') { cell += '"'; i++; }
      else if (quoted || !cell) quoted = !quoted;
      else cell += ch;
    } else if (ch === ',' && !quoted) {
      row.push(cell.trim()); cell = '';
    } else if ((ch === '\n' || ch === '\r') && !quoted) {
      if (ch === '\r' && source[i + 1] === '\n') i++;
      row.push(cell.trim()); rows.push(row); row = []; cell = '';
    } else cell += ch;
  }
  if (quoted) throw new Error('Incomplete CSV');
  if (cell || row.length) { row.push(cell.trim()); rows.push(row); }
  return rows;
}

type ListingFields = Pick<RawResourceItem, keyof typeof columns>;
function placeKey(item: ListingFields) {
  return JSON.stringify([item.name, normalizeCountyLabel(item.county), item.city].map(normalizeText));
}

function contactKey(r: ListingFields) {
  if (!r.website || !r.address || !r.details) return '';
  return JSON.stringify([r.county, r.city, r.address, r.website, r.details, r.rawCategory].map(normalizeText));
}

// A 48-bit numeric ID preserves the format used by existing packet and detail links.
function stableId(value: string) {
  let hash = 0xcbf29ce484222325n;
  for (const char of value) hash = BigInt.asUintN(64, (hash ^ BigInt(char.codePointAt(0)!)) * 0x100000001b3n);
  return Number(hash & 0xffffffffffffn) + 1_000_000;
}

export function parseCatalog(text: string, snapshot: SnapshotPayload): ResourceItem[] {
  const [head = [], ...lines] = csvRows(text);
  const headers = head.map(labelKey);
  const index = (aliases: string[]) => headers.findIndex(h => aliases.includes(h));
  const ix = Object.fromEntries(Object.entries(columns).map(([k, a]) => [k, index(a)])) as Record<keyof ListingFields, number>;
  const statuses = ['active', 'verified'].map(k => headers.indexOf(k)).filter(i => i >= 0);
  if (Object.values(ix).some(i => i < 0) || !statuses.length) throw new Error('Unrecognized resource sheet headers');
  const idColumn = index(['listing id', 'resource id']);
  const active = /^(true|yes|1|y|checked)$/i;
  const rows = lines.filter(cells => cells[ix.name] && statuses.every(i => active.test(cells[i] || '')))
    .map(cells => {
      const fields = Object.fromEntries(Object.entries(ix).map(([k, i]) => [k, cells[i] || ''])) as ListingFields;
      fields.county = normalizeCountyLabel(fields.county);
      return { fields, staffId: cells[idColumn] || '', key: placeKey(fields) };
    });

  const oldByPlace = new Map<string, RawResourceItem[]>();
  const byContact = new Map<string, RawResourceItem | null>();
  for (const item of snapshot.resources) {
    const contact = contactKey(item);
    if (contact) byContact.set(contact, byContact.has(contact) ? null : item);
    const key = placeKey(item);
    const existing = oldByPlace.get(key);
    if (existing) existing.push(item); else oldByPlace.set(key, [item]);
  }
  const placeCounts = new Map<string, number>();
  const naturalKey = (key: string, r: ListingFields) => JSON.stringify([key, labelKey(r.rawCategory), normalizeText(r.address)]);
  const variants = new Map<string, Set<string>>();
  for (const { key, fields, staffId } of rows) {
    placeCounts.set(key, (placeCounts.get(key) || 0) + 1);
    if (staffId) continue;
    const natural = naturalKey(key, fields);
    const versions = variants.get(natural) || new Set<string>();
    versions.add(JSON.stringify([fields.website, fields.phone, fields.details]));
    variants.set(natural, versions);
  }
  const taxonomy = new Map<string, string>();
  for (const cat of snapshot.categories) {
    taxonomy.set(labelKey(cat.label), cat.id);
    taxonomy.set(labelKey(cat.id), cat.id);
  }
  const usedIds = new Set<number>();
  const imported: RawResourceItem[] = [];
  for (const { fields, staffId, key } of rows) {
    const catKey = labelKey(fields.rawCategory);
    const matches = (oldByPlace.get(key) || []).filter(r => !usedIds.has(r.id));
    const renamed = byContact.get(contactKey(fields));
    const old = matches.find(r => labelKey(r.rawCategory) === catKey && r.details === fields.details)
      ?? matches.find(r => labelKey(r.rawCategory) === catKey)
      ?? (matches.length === 1 && placeCounts.get(key) === 1 ? matches[0] : undefined)
      ?? (renamed && !placeCounts.has(placeKey(renamed)) && !usedIds.has(renamed.id) ? renamed : undefined);
    const sameCategory = old && labelKey(old.rawCategory) === catKey;
    const broad = Object.hasOwn(broadCategories, catKey) ? broadCategories[catKey] : undefined;
    const subcategory = broad && specificInName.find(([, parents, pattern]) => parents.includes(broad) && pattern.test(fields.name))?.[0];
    const primary = taxonomy.get(catKey) ?? (sameCategory ? old.primary : undefined)
      ?? subcategory ?? broad ?? (catKey ? 'sheet-' + catKey.replace(/ /g, '-') : 'sheet-uncategorized');
    const tags = sameCategory && primary === old.primary ? old.tags : [primary];
    const natural = naturalKey(key, fields);
    const variant = (variants.get(natural)?.size ?? 0) > 1 ? [fields.website, fields.phone, fields.details] : [];
    const identity = staffId ? ['staff', normalizeText(staffId)] : [natural, ...variant];
    const id = old?.id ?? stableId(JSON.stringify(identity));
    if (usedIds.has(id)) continue;
    usedIds.add(id);
    imported.push({ ...fields, id, primary, tags });
  }
  return hydrateResources(imported);
}

export function catalogTaxonomy(snapshot: SnapshotPayload, items: ResourceItem[]) {
  const catMap = new Map<string, CategoryDef>(snapshot.categories.map(cat => [cat.id, cat]));
  const extra: string[] = [];
  for (const item of items) {
    if (catMap.has(item.primary)) continue;
    catMap.set(item.primary, { id: item.primary, label: item.rawCategory || 'Uncategorized', group: 'Other services', description: '', icon: '' });
    extra.push(item.primary);
  }
  const groups = extra.length ? [...snapshot.groups, { name: 'Other services', icon: '', categories: extra }] : snapshot.groups;
  return { catMap, groups };
}
