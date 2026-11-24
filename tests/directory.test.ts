import test from 'node:test';
import assert from 'node:assert/strict';
import type { ResourceItem, SnapshotPayload } from '../src/types/resource';
import { parseCatalog, catalogTaxonomy } from '../src/utils/catalog';
import { answerChat, chatPlaces, newChat } from '../src/utils/chat';

const snapshot: SnapshotPayload = {
  sourceSheetUrl: '', generatedAt: '', groups: [], resources: [],
  categories: ['food', 'diapers', 'documents'].map((id, i) => ({
    id, label: ['Food banks', 'Diapers', 'IDs & documents'][i], group: 'Services', icon: '', description: '',
  })),
};
const header = 'Name,Category,County,City,Address,Phone,Website,Details,Active';
const aliases = 'Program,Category,County,City,Address/Intake,Phone,URL,Description,Verified';
function csvLine(cells: string[]) {
  return cells.map(cell => '"' + cell.replaceAll('"', '""') + '"').join(',');
}
function row(name: string, category: string, county: string, city: string, detail: string, active = 'TRUE') {
  return csvLine([name, category, county, city, 'Call for intake', '', '', detail, active]);
}
function setup(lines: string[], headings = header, base = snapshot) {
  const resources = parseCatalog([headings, ...lines].join('\r\n'), base);
  const map = new Map(resources.map(r => [r.id, r] as const));
  const { catMap } = catalogTaxonomy(base, resources);
  const places = chatPlaces(resources);
  return { resources, map, catMap, ask: (q: string, context = newChat('', true)) => answerChat(q, context, map, catMap, places) };
}
const diaper = row('Example Diaper Closet', 'Diapers', 'Pierce', 'Tacoma', 'Free diapers. Bring proof of address.');
const food = row('Example Food Pantry', 'Food banks', 'King County', 'Seattle', 'Call first.');
const twin = row('Example Diaper Closet', 'Diapers', 'King County', 'Seattle', 'Appointments only.');
const hidden = row('Inactive Pantry', 'Food banks', 'Pierce', 'Tacoma', '', 'FALSE');

test('both header formats accept quoted fields, small sheets, and visibility flags', () => {
  for (const heading of [header, aliases]) {
    const detail = 'Free groceries, including produce.\nAsk for the "intake" desk.';
    const { resources } = setup([row('Pantry', 'Food banks', 'Pierce', 'Tacoma', detail), hidden, row('Draft', 'Diapers', 'Pierce', 'Tacoma', '', '')], '\uFEFF' + heading);
    assert.equal(resources.length, 1); assert.equal(resources[0].details, detail);
    assert.equal(resources[0].primary, 'food'); assert.equal(resources[0].county, 'Pierce County');
    assert.equal(setup([hidden], heading).resources.length, 0);
    assert.equal(setup([], heading).resources.length, 0);
  }
  assert.throws(() => parseCatalog('<html>Sign in</html>', snapshot));
  assert.throws(() => parseCatalog(header + '\n"unfinished', snapshot));
  assert.equal(setup([diaper + ',FALSE'], header + ',Verified').resources.length, 0);
});

test('new rows and county copies have repeatable IDs when moved or edited', () => {
  const a = setup([diaper, twin, food]).resources;
  const b = setup([food, twin, diaper.replace('Bring proof of address.', 'New details.')]).resources;
  assert.equal(new Set(a.map(r => r.id)).size, 3);
  assert.deepEqual(a.map(r => r.id), [b[2].id, b[1].id, b[0].id]);
  const branch = diaper.replace('Call for intake', 'Other branch address');
  const lone = setup([diaper]).resources[0];
  const branches = setup([branch, diaper]).resources;
  assert.notEqual(branches[0].id, branches[1].id); assert.equal(lone.id, branches[1].id);
  const old = { ...a[0], id: 17 };
  assert.equal(setup([diaper.replace('Diapers', 'Food banks')], header, { ...snapshot, resources: [old] }).resources[0].id, 17);
  const change = setup([row('Directory Branch', 'Tool lending', 'Skagit', 'Mount Vernon', '')]);
  assert.equal(change.catMap.get(change.resources[0].primary)?.label, 'Tool lending');
  const idA = setup([diaper + ',a2'], header + ',Listing ID').resources[0].id;
  assert.equal(setup([twin + ',a2'], header + ',Listing ID').resources[0].id, idA);
});

test('directory records power chat, clarifying turns, strict filters and follow-up details', () => {
  const dir = setup([diaper, twin, food, hidden]);
  const start = dir.ask('I need diapers');
  assert.equal(start.total, 0); assert.match(start.text, /county/i);
  const pierce = dir.ask('I am in Pierce County', start.context);
  assert.deepEqual(pierce.ids, [dir.resources[0].id]);
  assert.match(dir.ask('What should I bring?', pierce.context).text, /Bring proof of address/);
  assert.match(dir.ask('Is the first one free?', pierce.context).text, /Free diapers/);
  const king = dir.ask('Switch to King County', pierce.context);
  assert.deepEqual(king.ids, [dir.resources[1].id]);
  assert.equal(dir.ask('Only free options', king.context).total, 0);
  assert.equal(dir.ask('Only walk-in', king.context).total, 0);
  assert.deepEqual(dir.ask('I need food in Seattle', king.context).ids, [dir.resources[2].id]);
  const es = dir.ask('Necesito pañales en Tacoma');
  assert.equal(es.context.language, 'es'); assert.deepEqual(es.ids, pierce.ids);
});

test('restricts uncertain coverage and distinguishes birthplace from the service county', () => {
  const docs = row('WA Records', 'IDs & documents', 'Statewide', 'Online', 'Washington birth certificates.');
  const unknown = row('Area Unspecified', 'Diapers', 'Multiple Counties', '', 'Diapers.');
  const dir = setup([diaper, docs, unknown]);
  assert.deepEqual(dir.ask('Diapers in Pierce County').ids, [dir.resources[0].id]);
  const docsReply = dir.ask('birth certificate in Pierce County');
  assert.equal(docsReply.total, 1);
  assert.equal(dir.ask('local only', docsReply.context).total, 0);
  const away = dir.ask('He was born in Missouri', docsReply.context);
  assert.equal(away.total, 0); assert.match(away.text, /Missouri/); assert.equal(away.context.county, 'Pierce County');
});

test('show more returns further records and preserves the previous cards for questions', () => {
  const dir = setup(Array.from({ length: 6 }, (_, i) => row('Pantry ' + i, 'Food banks', 'Pierce', 'Tacoma', 'Free groceries.')));
  const page1 = dir.ask('Food in Tacoma'), page2 = dir.ask('Show more', page1.context), last = dir.ask('Anything else?', page2.context);
  assert.equal(page1.total, 6); assert.equal(page1.ids.length, 4); assert.equal(page2.ids.length, 2);
  assert.equal(new Set([...page1.ids, ...page2.ids]).size, 6);
  assert.equal(last.ids.length, 0); assert.deepEqual(last.context.lastShown, page2.ids);
});

test('handles a missing field or denied access signal without inventing details', () => {
  const dir = setup([row('Supply Pantry', 'Diapers', 'Pierce', 'Tacoma', 'Not free. No walk-ins. Toll-free information line.')]);
  const result = dir.ask('diapers in Tacoma');
  const item: ResourceItem = dir.resources[0];
  assert.equal(item.signals.freeOrNoCost, false); assert.equal(item.signals.walkIn, false);
  assert.match(dir.ask('What should I bring?', result.context).text, /doesn’t specify/);
  assert.match(dir.ask('What is their phone number?', result.context).text, /No phone number/);
});
