const cachedKey = "iguide.cabrobo.web.catalog.v1";
export function get(key, initial) {
  try {
    return JSON.parse(localStorage.getItem(key)) ?? initial;
  } catch {
    return initial;
  }
}
export function put(key, value) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
    return true;
  } catch {
    return false;
  }
}
export function validate(rows, base) {
  if (!Array.isArray(rows) || rows.length !== base.length) return;
  const index = new Map(rows.map((r) => [r?.id, r]));
  if (
    !base.every((s) => {
      const r = index.get(s.id);
      if (
        !r ||
        !["name", "category", "summary", "title"].every(
          (k) => typeof r[k] === "string" && r[k].trim(),
        )
      )
        return false;
      if (s.latitude === null)
        return [r.latitude, r.longitude, r.radius].every((n) => n === null);
      return (
        ["transcript", "curiosity"].every(
          (k) => typeof r[k] === "string" && r[k].trim(),
        ) &&
        Number.isFinite(r.latitude) &&
        Math.abs(r.latitude) <= 90 &&
        Number.isFinite(r.longitude) &&
        Math.abs(r.longitude) <= 180 &&
        Number.isSafeInteger(r.radius) &&
        r.radius > 0
      );
    })
  )
    return;
  return base.map((s) => index.get(s.id));
}
export async function catalog() {
  const base = await (await fetch("/stories.json")).json();
  const cached = validate(get(cachedKey, []), base) || base;
  const sync = async () => {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 5500);
    try {
      const response = await fetch("/api/v1/stories", {
        signal: controller.signal,
      });
      if (!response.ok) return;
      const latest = validate(await response.json(), base);
      if (latest) put(cachedKey, latest);
      return latest;
    } catch {
      return;
    } finally {
      clearTimeout(timeout);
    }
  };
  return { cached, sync };
}
