import { useCallback, useEffect, useRef, useState } from 'react';
import rawSnapshot from '../data/goalsSnapshot.json';
import type { SnapshotPayload } from '../types/resource';
import { parseCatalog } from './catalog';
import { hydrateResources } from './resourceLogic';

export const snapshot = rawSnapshot as SnapshotPayload;
const source = import.meta.env.VITE_RESOURCE_CSV_URL || snapshot.sourceSheetUrl;
const cacheKey = 'goals-public-listings-v2';
const interval = 5 * 60_000;

function initialCatalog() {
  try {
    const saved = JSON.parse(localStorage.getItem(cacheKey) || 'null');
    if (saved?.source === source && typeof saved.csv === 'string' && Number.isFinite(saved.at)) {
      return { resources: parseCatalog(saved.csv, snapshot), at: saved.at as number };
    }
  } catch { /* Private browsing and expired cache formats can still use the bundled list. */ }
  return { resources: hydrateResources(snapshot.resources), at: 0 };
}

export function useCatalog() {
  const [catalog, setCatalog] = useState(initialCatalog);
  const [status, setStatus] = useState<'saved' | 'syncing' | 'live' | 'error'>('saved');
  const pending = useRef<AbortController | null>(null);

  const refresh = useCallback(async () => {
    if (pending.current) return;
    const controller = new AbortController();
    pending.current = controller;
    setStatus('syncing');
    try {
      // Google normally permits browser reads. The Node host also offers a same-origin copy.
      for (const url of [source, './api/resources.csv']) {
        try {
          const response = await fetch(url, {
            credentials: 'omit', cache: 'no-store',
            signal: AbortSignal.any([controller.signal, AbortSignal.timeout(15000)]),
          });
          if (!response.ok) continue;
          const csv = await response.text();
          const resources = parseCatalog(csv, snapshot);
          if (controller.signal.aborted) return;
          const at = Date.now();
          setCatalog({ resources, at });
          setStatus('live');
          try { localStorage.setItem(cacheKey, JSON.stringify({ source, csv, at })); } catch { /* Storage is optional. */ }
          return;
        } catch {
          if (controller.signal.aborted) return;
        }
      }
      setStatus('error');
    } finally {
      if (pending.current === controller) pending.current = null;
    }
  }, []);

  useEffect(() => {
    void refresh();
    const timer = window.setInterval(() => { if (!document.hidden) void refresh(); }, interval);
    return () => {
      window.clearInterval(timer);
      pending.current?.abort();
      pending.current = null;
    };
  }, [refresh]);

  const date = new Date(catalog.at || snapshot.generatedAt);
  const stamp = date.toLocaleString(undefined, { year: 'numeric', month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' });
  const label = status === 'live' ? 'Updated from Google Sheets · ' + stamp
    : status === 'syncing' ? 'Checking Google Sheets for updates…'
    : (status === 'error' ? 'Could not refresh. ' : '') + 'Showing saved listings from ' + stamp;
  return { resources: catalog.resources, status, label, refresh };
}
