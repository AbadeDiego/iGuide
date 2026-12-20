import { discover } from './discoveries';

export const supportsBackground = false;
export async function isBackgroundActive() { return false; }
export async function stopBackground() {}
export async function enableBackground() {}
export async function enableNotifications() { return false; }
export async function requestWhileUsing() {
  if (!navigator.geolocation) throw new Error('A localização exige um navegador compatível em HTTPS ou localhost.');
}
export async function watchPosition(onPosition, onError) {
  const id = navigator.geolocation.watchPosition(
    ({ coords }) => onPosition(coords),
    () => onError('Permita a localização do navegador para descobrir histórias perto de você.'),
    { enableHighAccuracy: true, maximumAge: 8000, timeout: 20000 }
  );
  return () => navigator.geolocation.clearWatch(id);
}
export function processPosition(position) { return discover(position); }
export function onNotificationOpen() { return () => {}; }
