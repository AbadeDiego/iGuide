import AsyncStorage from '@react-native-async-storage/async-storage';
import { readCatalog } from './catalogStore';
import { storiesInRange } from './geo';

const key = 'iguide.cabrobo.discoveries.v1';
let pending = Promise.resolve();
const listeners = new Set();

export async function readDiscoveries() {
  const ids = JSON.parse((await AsyncStorage.getItem(key)) || '[]');
  return Array.isArray(ids) ? ids : [];
}

export function subscribeDiscoveries(listener) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export function discover(position, notify) {
  const operation = pending.then(async () => {
    const ids = await readDiscoveries();
    const nearby = storiesInRange(position, await readCatalog());
    if (!nearby.length || ids.includes(nearby[0].id)) return;
    const next = nearby[0];
    const updated = [...ids, next.id];
    await AsyncStorage.setItem(key, JSON.stringify(updated));
    listeners.forEach(listener => listener(updated, next));
    if (notify) await notify(next);
  });
  pending = operation.catch(() => {});
  return operation;
}
