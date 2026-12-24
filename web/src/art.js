const shapes = {
  church:
    "M28 83V34h15v12l17-11 17 11V34h15v49H68V67a8 8 0 0 0-16 0v16z M28 31l8-20 7 20zm49 0 7-20 8 20z",
  bridge:
    "M0 47h120v7H0zm17 7h6v24h-6zm40 0h6v24h-6zm40 0h6v24h-6z M0 46q20-40 40 0h-4q-16-31-32 0zm40 0q20-40 40 0h-4q-16-31-32 0zm40 0q20-40 40 0h-4q-16-31-32 0z",
  hill: "M0 83l40-32 24-7 17 10 39 29zM53 46V15h5v31zm-8-24h21v5H45z",
  island:
    "M0 81q55-36 120 2zM59 70l-3-35h4l5 35zM57 37Q30 22 28 51q12-12 29-14Q44 40 45 57l13-19q21 2 25 13 1-22-25-14 14-12 29-9-13-14-29 8-11-26-25-17z",
  river:
    "M0 54q28-18 62-3t58-7v12Q85 69 55 57T0 65zm0 19q24-19 60-6t60-2v8q-32 17-60 1T0 83z",
  cactus:
    "M54 85V58Q33 58 33 45V31a4 4 0 0 1 8 0v13q0 7 13 6V21a5 5 0 0 1 10 0v42q12 0 12-9V40a4 4 0 0 1 8 0v14q0 15-20 17v14z",
  shade:
    "M21 47q38-55 78 0H65v38h-8V47zM15 84l24-20 4 4-18 16zm70 0-9-20 5-3 13 23z",
};
const motifs = [
  "church",
  "bridge",
  "hill",
  "hill",
  "island",
  "river",
  "river",
  "cactus",
  "shade",
  "island",
  "island",
  "shade",
  "shade",
];
const colors = [
  ["#ffcf90", "#b44c31"],
  ["#98dbd2", "#105362"],
  ["#e1d5fa", "#53487e"],
  ["#ffb598", "#913d3b"],
  ["#b3dfb4", "#195c47"],
  ["#a8dffc", "#275888"],
];
export function art(i) {
  const [sky, ink] = colors[i % colors.length];
  return `<svg aria-hidden="true" class="art" viewBox="0 0 120 100" preserveAspectRatio="xMidYMid slice">
 <rect width="120" height="100" fill="${sky}"/>
 <circle cx="${i % 2 ? 35 : 81}" cy="34" r="21" fill="#fff4c7"/>
 <path fill="${ink}" opacity=".32" d="M0 69l22-15 31 5 21-5 46 15v31H0z"/>
 <path fill="${ink}" d="${shapes[motifs[i]]}"/>
 <path fill="${ink}" opacity=".7" d="M0 76q20 5 62 3t58-1v22H0z"/>
 <path d="M22 88h23m20 4h18m-4-6h22" stroke="${sky}" stroke-width="2"/>
 </svg>`;
}
const paths = {
  explorar: "M22 12a10 10 0 1 1-20 0 10 10 0 0 1 20 0M16 8l-3 6-5 2 3-6z",
  mapa: "M2 6l7-3 6 3 7-3v15l-7 3-6-3-7 3zM9 3v15m6-12v15",
  guia: "M3 13v-2a9 9 0 0 1 18 0v2M3 13q0-2 4-2v9q-4 0-4-3zM21 13q0-2-4-2v9q4 0 4-3z",
  salvos: "M6 3h12v18l-6-4-6 4z",
  pin: "M20 10q0 5-8 12Q4 15 4 10a8 8 0 1 1 16 0M15 10a3 3 0 1 1-6 0 3 3 0 1 1 6 0",
  search: "M17 10a7 7 0 1 1-14 0 7 7 0 1 1 14 0m-2 5 6 6",
  arrow: "M3 12h17m-6-6 6 6-6 6",
  lock: "M5 10h14v11H5zM8 10V7a4 4 0 0 1 8 0v3",
  check: "M3 12l6 6L21 5",
  back: "M20 12H4m6 6-6-6 6-6",
};
export const icon = (k) =>
  `<svg class="icon" aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="${paths[k]}"/></svg>`;
