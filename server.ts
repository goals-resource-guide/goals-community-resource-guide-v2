import { config as loadEnv } from 'dotenv';
import express from 'express';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { GoogleGenAI, Type } from '@google/genai';
import type { SnapshotPayload } from './src/types/resource';

// Respect host-injected secrets, then .env.local, then .env.
loadEnv({ path: ['.env.local', '.env'], quiet: true });
const snapshot = JSON.parse(readFileSync(new URL('./src/data/goalsSnapshot.json', import.meta.url), 'utf8')) as SnapshotPayload;
const sheetUrl = process.env.VITE_RESOURCE_CSV_URL || snapshot.sourceSheetUrl;
const categories = snapshot.categories.map(c => c.id + ' (' + c.label + ')').join(', ');
const counties = [...new Set(snapshot.resources.map(r => r.county).filter(c => c.endsWith(' County')))];
const key = process.env.GEMINI_API_KEY;
const ai = key && key !== 'MY_GEMINI_API_KEY' ? new GoogleGenAI({ apiKey: key }) : null;
const model = process.env.GEMINI_MODEL || 'gemini-3.1-flash-lite';

const app = express();
app.disable('x-powered-by');
app.use(express.json({ limit: '12kb' }));

// Both static hosts and the Node app use the same public spreadsheet. This endpoint
// is a fallback for browsers that cannot read Google's cross-origin redirect.
let lastFeed = { csv: '', at: 0 };
let feedRequest: Promise<string> | undefined;
async function fetchFeed() {
  const rsp = await fetch(sheetUrl, { signal: AbortSignal.timeout(12000) });
  if (!rsp.ok || (rsp.headers.get('content-type') || '').includes('text/html')) throw new Error('Sheet unavailable');
  const csv = await rsp.text();
  lastFeed = { csv, at: Date.now() };
  return csv;
}
app.get('/api/resources.csv', async (_req, res) => {
  try {
    if (Date.now() - lastFeed.at > 60_000) {
      feedRequest ??= fetchFeed().finally(() => { feedRequest = undefined; });
      await feedRequest;
    }
    res.set('Cache-Control', 'no-store').type('text/csv').send(lastFeed.csv);
  } catch {
    res.status(503).end();
  }
});

// The model can interpret a service request. Program records, contact details and
// answers about a listing always come from the browser's current catalog.
app.get('/api/chat-status', (_req, res) => { res.set('Cache-Control', 'no-store').json({ available: Boolean(ai) }); });
app.post('/api/ai-chat', async (req, res) => {
  res.set('Cache-Control', 'no-store');
  const message = req.body?.message;
  if (typeof message !== 'string' || !message.trim() || message.length > 700) {
    return res.status(400).json({ hint: null });
  }
  if (!ai) return res.json({ hint: null });
  try {
    const result = await ai.models.generateContent({
      model, contents: message,
      config: {
        abortSignal: AbortSignal.timeout(5500),
        systemInstruction: 'Interpret this single message as a Washington resource directory search. Return only search criteria. '
          + 'Use the closest specific service category IDs. For a named program or a narrower service use a short literal English phrase likely to be in a directory listing. '
          + 'Otherwise leave phrase empty. Only include a county if the message names it or an unambiguous Washington city. For anything unrelated return empty criteria. '
          + 'Allowed categories: ' + categories + '. Allowed counties: ' + counties.join(', ') + '.',
        responseMimeType: 'application/json',
        responseSchema: {
          type: Type.OBJECT, properties: {
            categoryIds: { type: Type.ARRAY, items: { type: Type.STRING } },
            county: { type: Type.STRING }, phrase: { type: Type.STRING },
            language: { type: Type.STRING, enum: ['en', 'es'] },
          }, required: ['categoryIds', 'county', 'phrase', 'language'],
        },
      },
    });
    const obj = JSON.parse(result.text || 'null');
    if (!obj || !Array.isArray(obj.categoryIds)) return res.json({ hint: null });
    res.json({ hint: {
      categoryIds: snapshot.categories.filter(c => obj.categoryIds.includes(c.id)).map(c => c.id).slice(0, 4),
      county: counties.includes(obj.county) ? obj.county : '',
      phrase: typeof obj.phrase === 'string' ? obj.phrase.trim().slice(0, 90) : '',
      language: obj.language === 'es' ? 'es' : 'en',
    } });
  } catch {
    res.json({ hint: null });
  }
});

const production = process.argv.includes('--production') || process.env.NODE_ENV === 'production';
if (production) {
  const dist = fileURLToPath(new URL('./dist/', import.meta.url));
  app.use(express.static(dist));
  app.get('*', (_req, res) => res.sendFile('index.html', { root: dist }));
} else {
  const { createServer } = await import('vite');
  const vite = await createServer({ server: { middlewareMode: true }, appType: 'spa' });
  app.use(vite.middlewares);
}
app.listen(Number(process.env.PORT) || 3000, '0.0.0.0');
