import type { CategoryDef, ResourceItem, SignalFilterKey } from '../types/resource';
import { computeSearchScore, GOALS_PRIMARY_COUNTIES, matchesCountyFilter, matchesSignals, normalizeText } from './resourceLogic';

export interface DirectoryFilters {
  county: string;
  includeStatewide: boolean;
  categoryIds: string[];
  signals: SignalFilterKey[];
  searchKeywords: string;
}
export interface ChatContext extends DirectoryFilters {
  city: string;
  seen: number[];
  lastShown: number[];
  language: 'en' | 'es';
}
export interface IntentHint {
  county?: string;
  categoryIds?: string[];
  phrase?: string;
  language?: string;
}
export interface ChatReply {
  text: string;
  context: ChatContext;
  ids: number[];
  total: number;
  suggestions: string[];
  urgent: boolean;
  tryInterpreter: boolean;
}
export function newChat(county: string, includeStatewide: boolean): ChatContext {
  return { county, includeStatewide, categoryIds: [], signals: [], searchKeywords: '', city: '', seen: [], lastShown: [], language: 'en' };
}

const clean = (s: string) => normalizeText(s).normalize('NFD').replace(/\p{M}/gu, '').replace(/[^a-z0-9]+/g, ' ').trim();
const hasPhrase = (text: string, phrase: string) => (' ' + text + ' ').includes(' ' + phrase + ' ');

// Common requests work on a static site as well as on the AI Studio server.
const topics: [string, RegExp][] = [
  ['documents', /\b(birth cert\w*|birth record|pirth cert\w*|identification|state id|photo id|id card|documents?|acta de nacimiento|certificado de nacimiento|identificacion)\b/],
  ['eviction', /\b(evic\w*|landlord|desalojo|kicked out)\b/],
  ['rent', /\b(rent|rental assistance|back rent|alquiler|renta)\b/],
  ['shelters', /\b(shelters?|shleter|homeless|nowhere to (stay|sleep)|place to (stay|sleep)|refugio|albergue|sin hogar)\b/],
  ['housing', /\b(housing|apartments?|vivienda|section 8)\b/],
  ['utilities', /\b(utilit\w*|liheap|electric\w*|power bill|water bill|heating bill|luz|electricidad)\b/],
  ['diapers', /\b(diapers?|diaprs|panales)\b/],
  ['baby-food', /\b(baby formula|formula|baby food|leche para bebe)\b/],
  ['childcare', /\b(child ?care|daycare|guarderia|cuidado infantil)\b/],
  ['food', /\b(food|food ?banks?|fod bnk|pantr\w*|grocer\w*|hungry|comida|alimentos|despensa)\b/],
  ['meals', /\b(meals?|soup kitchen|comedor)\b/],
  ['food-benefits', /\b(snap|ebt|food stamps|wic)\b/],
  ['jobs', /\b(jobs?|employment|work|empleo|trabajo)\b/],
  ['training', /\b(training|apprentice\w*|formacion|capacitacion)\b/],
  ['transit', /\b(bus|orca|transit|rides?|transportation|transporte|autobus)\b/],
  ['dental', /\b(dental|dentists?|denstist|tooth|dentista)\b/],
  ['mental-health', /\b(mental health|mentl helth|therapy|counseling|salud mental)\b/],
  ['medical', /\b(medical care|medical clinic|health clinic|doctor|clinica)\b/],
  ['recovery', /\b(recovery|sobriety|detox|addiction|adiccion)\b/],
  ['hearing', /\b(hearing|audifonos|audicion)\b/],
  ['vision', /\b(eyeglasses|vision|eye exam|lentes)\b/],
  ['legal', /\b(legal|lawyer|attorney|abogado)\b/],
  ['laundry', /\b(laundry|laundromat|lavanderia)\b/],
  ['haircuts', /\b(haircuts?|barber|corte de pelo)\b/],
  ['computers', /\b(computers?|laptops?|computadora)\b/],
  ['phone', /\b(lifeline|cell ?phones?|phone service)\b/],
  ['internet', /\b(wifi|broadband|internet)\b/],
  ['clothing', /\b(clothing|clothes|ropa)\b/],
  ['survivors', /\b(domestic violence|domestic abuse|violencia domestica)\b/],
  ['financial', /\b(financial help|financial assistance|emergency fund|ayuda financiera)\b/],
];
const signalWords: [SignalFilterKey, RegExp][] = [
  ['freeOrNoCost', /\b(free|no cost|sin costo|gratis|gratuit\w*)\b/],
  ['walkIn', /\b(walk ins?|drop ins?|sin cita|no appointment)\b/],
  ['multilingual', /\b(spanish speaking|in spanish|en espanol|bilingual|interpreter|interprete)\b/],
  ['section8', /\b(section 8|housing vouchers?)\b/],
  ['medicaidOrSnap', /\b(apple health|medicaid|snap|basic food|ebt)\b/],
  ['hasPhone', /\b(with (a )?phone|can (i )?call|con telefono)\b/],
];

export function chatPlaces(resources: Iterable<ResourceItem>) {
  const counties = new Set(GOALS_PRIMARY_COUNTIES);
  const cities = new Map<string, string>();
  for (const r of resources) {
    if (!/ County$/.test(r.county)) continue;
    counties.add(r.county);
    for (const raw of r.city.split(/\s+(?:&|and)\s+|\s*\/\s*|;/)) {
      const city = clean(raw);
      if (city.length < 3 || city.length > 28 || /\b(multiple|various|county|statewide|region|online|mobile|wide|area|counties|cities)\b/.test(city)) continue;
      if (!cities.has(city)) cities.set(city, r.county);
      else if (cities.get(city) !== r.county) cities.set(city, '');
    }
  }
  return { counties, cities };
}

type Places = ReturnType<typeof chatPlaces>;

function location(q: string, places: Places) {
  const corrected = q.replace(/\bcnty\b/g, 'county').replace(/\bkng\b/g, 'king').replace(/\b(peirce|pierc)\b/g, 'pierce').replace(/\b(snomish|snohomsh)\b/g, 'snohomish')
    .replace(/\b(tacma)\b/g, 'tacoma').replace(/\b(evret)\b/g, 'everett').replace(/\b(seatle)\b/g, 'seattle');
  for (const county of places.counties) {
    const bare = clean(county).replace(/ county$/, '');
    if (corrected === bare || hasPhrase(corrected, bare + ' county') || hasPhrase(corrected, 'condado de ' + bare)
      || ['in', 'near', 'around', 'to', 'en', 'de'].some(prep => hasPhrase(corrected, prep + ' ' + bare))) {
      return { county, city: '', term: bare };
    }
  }
  if (/\b(statewide only|across washington|en todo el estado)\b/.test(q) || q === 'statewide') return { county: 'Statewide', city: '', term: 'statewide' };
  const city = [...places.cities.keys()].filter(c => places.cities.get(c) && hasPhrase(corrected, c)).sort((a, b) => b.length - a.length)[0];
  return city ? { county: places.cities.get(city)!, city, term: city } : null;
}

function specificTerms(q: string): string[] {
  if (/\b((birth|pirth) (cert\w*|records?)|acta de nacimiento|certificado de nacimiento)\b/.test(q)) return ['birth certificate'];
  if (/\b(hearing (tests?|exams?|screenings?)|examen de audicion)\b/.test(q)) {
    const kind = /screening/.test(q) ? 'screening' : /test/.test(q) ? 'test' : 'exam';
    return ['hearing', kind];
  }
  if (/\bbackground checks?\b/.test(q)) return ['background check'];
  if (/\b(section 8)\b/.test(q)) return ['section 8'];
  return [];
}

function detailKind(q: string) {
  if (/\b(phone number|their phone|call them|numero de telefono)\b/.test(q)) return 'phone';
  if (/\b(how (do|can|should) (i|we) (apply|contact|sign up|get started)|intake process|como (solicito|aplico|me inscribo))\b/.test(q)) return 'intake';
  if (/\b(their address|where (are they|is it|is the first)|direccion)\b/.test(q)) return 'address';
  if (/\b(bring|paperwork|what documents|que (llevar|documentos)|necesito llevar)\b/.test(q)) return 'documents';
  if (/\b(hours|when (can|are)|open (now|today)|horario\w*|abierto)\b/.test(q)) return 'hours';
  if (/\b(eligible|qualify|eligibility|requirements?|who can apply|requisitos|califico)\b/.test(q)) return 'eligibility';
  if (/\b(how much|any fees|does it cost|which (one|ones|of these) (is|are) free|is (it|the first one) free|cuanto cuesta|cual es gratis)\b/.test(q)) return 'cost';
  if (/\b(which (one|ones|of these).*walk ins?|can i walk in|puedo ir sin cita)\b/.test(q)) return 'visit';
  return '';
}
const evidencePatterns: Record<string, RegExp> = {
  visit: /\b(walk[ -]?ins?|drop[ -]?ins?|appointment|sin cita)\b/i,
  documents: /\b(bring|must present|must provide|proof of|required documents|photo id is required|no id required)\b/i,
  hours: /\b(hours|monday|tuesday|wednesday|thursday|friday|saturday|sunday|open (?:daily|weekdays|weekends)|24\/7|\d{1,2}(:\d{2})?\s?[ap]\.?m\.?)\b/i,
  eligibility: /\b(eligible|eligibility|qualif\w*|must|requires?|restricted|open to|ages? \d|residents of)\b/i,
  cost: /\b(free|no.cost|fees?|costs?|sliding.scale|at no charge)\b/i,
};
function reportDetail(r: ResourceItem, kind: string, es: boolean) {
  if (kind === 'intake') {
    const intake = [r.address, r.phone, r.website].filter(Boolean).join(' · ');
    return intake || (es ? 'La ficha no incluye instrucciones para solicitar ayuda.' : 'The listing gives no intake or contact information.');
  }
  if (kind === 'phone') return r.phone || (es ? 'No se indica un teléfono.' : 'No phone number is listed.');
  if (kind === 'address') return r.address || (es ? 'No se indica la dirección.' : 'No address or intake instructions are listed.');
  const sentences = [r.details, r.address].flatMap(s => s.split(/(?<=[.!?])\s+|\n/));
  return sentences.filter(s => evidencePatterns[kind]?.test(s)).slice(0, 2).join(' ')
    || (es ? 'La ficha no especifica ese dato. Confírmalo con el programa.' : 'The listing doesn’t specify. Contact the program to confirm.');
}

const filler = new Set(('i im am m actually now located based staying currently switch change could would like instead meant move moved city area location washington state cnty condado estoy vivo cerca living located right here thanks thank a an the me my for of to with is are any there need help please looking look find get getting want some show where what can in near around live county programs program services service resources resource only ones or do you have hi hello hey and from about that it on them those en el la de para necesito busco quiero ayuda con por favor hay donde hola').split(' '));
const otherStates = ('alabama|alaska|arizona|arkansas|california|colorado|connecticut|delaware|florida|georgia|hawaii|idaho|illinois|indiana|iowa|kansas|kentucky|louisiana|maine|maryland|massachusetts|michigan|minnesota|mississippi|missouri|montana|nebraska|nevada|new hampshire|new jersey|new mexico|new york|north carolina|north dakota|ohio|oklahoma|oregon|pennsylvania|rhode island|south carolina|south dakota|tennessee|texas|utah|vermont|virginia|west virginia|wisconsin|wyoming|puerto rico|district of columbia').split('|').sort((a,b) => b.length - a.length);

function searchWords(q: string, placeTerm: string) {
  return q.replace(placeTerm ? ' ' + placeTerm + ' ' : /$^/, ' ').split(' ')
    .filter(w => w.length > 1 && !filler.has(w) && !placeTerm.split(' ').includes(w)).slice(0, 6).join(' ');
}

export function answerChat(message: string, previous: ChatContext, items: Map<number, ResourceItem>, cats: Map<string, CategoryDef>, places: Places, hint?: IntentHint): ChatReply {
  const q = clean(message);
  const spanish = /\b(necesito|alimentos|panales|condado|ayuda|comida|donde|cuanto|hola|espanol|gratis|alquiler|vivienda|tienen|horarios|mas opciones|documentos|trabajo|capacitacion)\b/.test(q);
  const english = /\b(i|need|looking|what|which|please|show|help|free)\b/.test(q);
  const es = spanish || (!english && (hint?.language === 'es' || previous.language === 'es'));
  const context: ChatContext = { ...previous, language: es ? 'es' : 'en' };
  const urgent = /\b(immediate danger|unsafe (now|tonight)|in danger|suicid\w*|kill myself|hurt myself|domestic violence|nowhere (safe )?to sleep|peligro|quitarme la vida|violencia domestica)\b/.test(q);
  let tryInterpreter = false;
  const reply = (text: string, ids: number[] = [], total = 0, suggestions: string[] = []): ChatReply => ({ text, ids, total, context, urgent, suggestions, tryInterpreter });
  const place = location(q, places);
  if (place) { context.county = place.county; context.city = place.city; }
  else if (hint?.county && places.counties.has(hint.county)) { context.county = hint.county; context.city = ''; }
  const localOnly = /\b(local only|only local|no statewide|exclude statewide|county only|solo local\w*)\b/.test(q);
  const wider = /\b(include statewide|including statewide|incluir estatales)\b/.test(q);
  if (localOnly || wider) context.includeStatewide = wider;
  const more = /^(?:(?:show(?: me)?|any|see|hay) )?(?:more(?: results| options| resources| listings)?|anything else|mas(?: opciones| resultados)?|otros recursos)(?: please)?$/.test(q);

  const named = [...items.values()]
    .filter(r => (!context.county || matchesCountyFilter(r.county, context.county, context.includeStatewide)) && clean(r.name).length >= 5 && hasPhrase(q, clean(r.name)))
    .sort((a, b) => b.name.length - a.name.length || Number(b.county === context.county) - Number(a.county === context.county))[0];
  const kind = detailKind(q);
  if (kind && (named || (previous.lastShown.length && (!place || place.county === previous.county)))) {
    let relevant = previous.lastShown.map(id => items.get(id)).filter((r): r is ResourceItem => !!r);
    const ordinal = /\b(first|second|third|fourth|primero|segundo|tercero|cuarto)\b/.exec(q)?.[0];
    if (named) relevant = [named];
    else if (ordinal) {
      const ix = ['first primero', 'second segundo', 'third tercero', 'fourth cuarto'].findIndex(s => s.split(' ').includes(ordinal));
      relevant = relevant.slice(ix, ix + 1);
    }
    const facts = relevant.map(r => r.name + ' — ' + reportDetail(r, kind, es)).join('\n\n');
    const now = kind === 'hours' && /\b(now|today|ahora|hoy)\b/.test(q);
    const note = now ? (es ? 'Confirma con el programa si está abierto ahora.' : 'Contact the provider to confirm it is open now.') : '';
    return reply([facts, note].filter(Boolean).join('\n\n')
      || (es ? 'La ficha ya no está disponible. Busca de nuevo.' : 'That listing is no longer available. Search again.'));
  }

  const explicit = new Set(topics.filter(([, pattern]) => pattern.test(q)).map(([id]) => id));
  for (const cat of cats.values()) {
    if (clean(cat.label).length >= 3 && hasPhrase(q, clean(cat.label))) explicit.add(cat.id);
  }
  if (!explicit.size && hint?.categoryIds) {
    for (const id of hint.categoryIds) if (cats.has(id)) explicit.add(id);
  }
  const signals = signalWords.filter(([, pattern]) => pattern.test(q)).map(([id]) => id);
  if (explicit.has('baby-food') || explicit.has('pet-food') || /\bfood stamps\b/.test(q)) explicit.delete('food');
  const precise = specificTerms(q);
  const birthRequest = precise.includes('birth certificate') || previous.searchKeywords.includes('"birth certificate"');
  const origin = birthRequest ? otherStates.find(state => hasPhrase(q, state)) : undefined;
  if (origin) precise.splice(0, precise.length, 'birth certificate', origin);
  const hintPhrase = typeof hint?.phrase === 'string' ? hint.phrase.trim().slice(0, 90) : '';
  const queryOnly = !explicit.size && !named && !precise.length && !signals.length && !place && !localOnly && !wider && !more;
  const words = searchWords(q, place?.term || '');
  const newTopic = !!(named || precise.length || explicit.size || hintPhrase || (words && (queryOnly || (place && !signals.length))));
  if (!more && newTopic) {
    // Specific documents and named programs can be filed under several categories.
    tryInterpreter = !named && !precise.length && !explicit.size && !hintPhrase && !!words;
    const terms = named ? [named.name] : precise.length ? precise : hintPhrase ? [hintPhrase] : [];
    context.categoryIds = terms.length ? [] : [...explicit];
    const keywords = terms.length ? terms : explicit.size ? [] : words.split(' ');
    context.searchKeywords = keywords.map(w => '"' + w.replace(/"/g, ' ').trim() + '"').join(' ');
    context.signals = signals;
  } else if (!more && signals.length) {
    context.signals = [...new Set([...previous.signals, ...signals])];
  }
  if (!context.county && !named) {
    context.seen = []; context.lastShown = [];
    return reply(es ? '¿En qué ciudad o condado de Washington necesitas ayuda?' : 'Which Washington city or county should I look in?',
      [], 0, GOALS_PRIMARY_COUNTIES.slice(0, 3));
  }
  if (!context.categoryIds.length && !context.searchKeywords) {
    context.seen = []; context.lastShown = [];
    return reply(es ? '¿Qué tipo de ayuda buscas?' : 'What kind of help do you need?',
      [], 0, es ? ['Alimentos', 'Alquiler', 'Pañales'] : ['Food banks', 'Rent assistance', 'Diapers']);
  }

  const scored: { r: ResourceItem; score: number }[] = [];
  const requiredSignals = new Set(context.signals);
  for (const r of items.values()) {
    if (!matchesCountyFilter(r.county, context.county, context.includeStatewide) || !matchesSignals(r, requiredSignals)) continue;
    if (context.categoryIds.length && !r.tags.some(tag => context.categoryIds.includes(tag))) continue;
    const score = computeSearchScore(r, context.searchKeywords, cats);
    if (!score) continue;
    const geographic = context.city && hasPhrase(clean(r.city), context.city) ? 50 : r.county === context.county ? 25 : 0;
    scored.push({ r, score: score + geographic + (context.categoryIds.includes(r.primary) ? 15 : 0) });
  }
  scored.sort((a, b) => b.score - a.score || a.r.name.localeCompare(b.r.name) || a.r.id - b.r.id);
  const sameSearch = context.county === previous.county && context.city === previous.city
    && context.includeStatewide === previous.includeStatewide && context.searchKeywords === previous.searchKeywords
    && context.categoryIds.join() === previous.categoryIds.join() && context.signals.join() === previous.signals.join();
  const already = new Set(more && sameSearch ? previous.seen : []);
  const available = scored.filter(({ r }) => !already.has(r.id));
  const selected = new Set<number>();
  if (context.categoryIds.length > 1) {
    for (const id of context.categoryIds) {
      const best = available.find(({ r }) => r.primary === id);
      if (best && selected.size < 4) selected.add(best.r.id);
    }
  }
  for (const { r } of available) {
    if (selected.size >= 4) break;
    selected.add(r.id);
  }
  const ids = [...selected];
  context.lastShown = ids.length || !more ? ids : previous.lastShown;
  context.seen = [...already, ...ids];
  const where = context.county ? ' (' + context.county + ')' : '';
  if (!scored.length && context.searchKeywords.startsWith('"birth certificate" "')) {
    const state = context.searchKeywords.split('"')[3].replace(/\b\w/g, c => c.toUpperCase());
    return reply(es ? 'No encontré una ficha que mencione expresamente certificados de nacimiento de ' + state + where + '.'
      : 'I couldn’t find a listing' + where + ' that specifically mentions birth certificates from ' + state + '.',
      [], 0, [es ? 'Certificado de nacimiento' : 'Search birth certificate listings']);
  }
  if (!scored.length) return reply(es ? 'No encontré fichas que coincidan' + where + '. Prueba otro servicio o condado.' : 'I couldn’t find a listing matching those details' + where + '. Try another service or county.');
  if (!ids.length) return reply(es ? 'Ya viste todas las fichas que coinciden.' : 'You’ve seen all the matching listings.');
  const summary = es ? 'Encontré ' + scored.length + ' ficha' + (scored.length === 1 ? '' : 's') + where + '.'
    : 'I found ' + scored.length + ' matching listing' + (scored.length === 1 ? '' : 's') + where + '.';
  const near = context.city && !es ? ' Listings in ' + context.city.replace(/\b\w/g, c => c.toUpperCase()) + ' appear first when available.' : '';
  const suggestions = context.seen.length < scored.length ? [es ? 'Más opciones' : 'Show more'] : [];
  suggestions.push(es ? '¿Qué necesito llevar?' : 'What should I bring?');
  return reply(summary + near, ids, scored.length, suggestions);
}
