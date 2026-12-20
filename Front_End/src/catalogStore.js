import AsyncStorage from '@react-native-async-storage/async-storage';
import bundledStories from './stories.json';

const base = (process.env.EXPO_PUBLIC_API_URL || '').trim().replace(/\/+$/, '');
const cacheKey = 'iguide.cabrobo.catalog.v1:' + base;
const textFields = ['name', 'title', 'category', 'summary'];
const listeners = new Set();
let snapshot = bundledStories;
let hydration;
let syncing;

// A versão do app define as mídias instaladas. Só publica uma revisão completa dos pontos do piloto.
function pilotCatalog(value) {
  if (!Array.isArray(value)) return null;
  const byId = new Map(value.map(row => [row?.id, row]));
  if (byId.size !== value.length) return null;
  const rows = [];
  for (const bundled of bundledStories) {
    const row = byId.get(bundled.id);
    if (!row || !textFields.every(key => typeof row[key] === 'string' && row[key].trim())) return null;
    const narrative = ['transcript', 'curiosity', 'photoDescription'];
    if (bundled.latitude == null) {
      if (![row.latitude, row.longitude, row.radius].every(value => value === null) ||
          !narrative.every(key => typeof row[key] === 'string')) return null;
    } else if (!narrative.every(key => typeof row[key] === 'string' && row[key].trim()) ||
               !Number.isFinite(row.latitude) || Math.abs(row.latitude) > 90 ||
               !Number.isFinite(row.longitude) || Math.abs(row.longitude) > 180 ||
               !Number.isSafeInteger(row.radius) || row.radius <= 0) return null;
    const story = Object.fromEntries(Object.keys(bundled).map(key => [key, row[key]]));
    const videoUrl = typeof row.videoUrl === 'string' ? row.videoUrl.trim() : '';
    story.videoUrl = /^https?:\/\/[^/\s]+(?:[/?#]|$)/i.test(videoUrl) ? videoUrl : null;
    story.videoDescription = typeof row.videoDescription === 'string' ? row.videoDescription.trim() : '';
    rows.push(story);
  }
  return rows;
}

function publish(rows) {
  if (!rows) return;
  snapshot = rows;
  listeners.forEach(listener => listener());
}

export function subscribeCatalog(listener) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export function getSnapshot() { return snapshot; }

export async function readCatalog() {
  if (!base) return snapshot;
  if (!hydration) {
    hydration = AsyncStorage.getItem(cacheKey)
      .then(raw => { if (raw) publish(pilotCatalog(JSON.parse(raw))); })
      .catch(() => {});
  }
  await hydration;
  return snapshot;
}

async function sync() {
  await readCatalog();
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 6000);
  try {
    const response = await fetch(base + '/stories', { signal: controller.signal });
    if (!response.ok) return;
    const rows = pilotCatalog(await response.json());
    if (!rows) return;
    publish(rows);
    await AsyncStorage.setItem(cacheKey, JSON.stringify(rows));
  } catch {
    // Uma queda de rede ou de armazenamento não interrompe o passeio.
  } finally {
    clearTimeout(timeout);
  }
}

export function refreshCatalog() {
  if (!base) return Promise.resolve();
  if (!syncing) syncing = sync().finally(() => { syncing = null; });
  return syncing;
}
