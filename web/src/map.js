const bounds = {
  regional: ["mapa-regional", -39.43, -39.15, -8.41, -8.57],
  centro: ["mapa", -39.3258, -39.2805, -8.4795, -8.527],
};
export function draw(el, area, places, position, select) {
  const [image, w, e, n, s] = bounds[area];
  const project = (p) => [
    ((p.longitude - w) / (e - w)) * el.clientWidth,
    ((p.latitude - n) / (s - n)) * el.clientHeight,
  ];
  const visible = ([x, y]) =>
    x >= 0 && x <= el.clientWidth && y >= 0 && y <= el.clientHeight;
  const groups = [];
  el.innerHTML = `<img alt="" src="/assets/${image}.png">`;
  for (const p of places) {
    let [x, y] = project(p);
    if (!visible([x, y])) continue;
    x = Math.max(22, Math.min(el.clientWidth - 22, x));
    y = Math.max(22, Math.min(el.clientHeight - 22, y));
    const group = groups.find(
      (g) => Math.abs(g.x - x) < 45 && Math.abs(g.y - y) < 45,
    );
    if (group) group.items.push(p);
    else groups.push({ x, y, items: [p] });
  }
  for (const { x, y, items } of groups) {
    const b = document.createElement("button");
    b.className = "marker";
    b.style.left = x + "px";
    b.style.top = y + "px";
    b.textContent = items.length > 1 ? items.length : "●";
    b.setAttribute("aria-label", items.map((p) => p.name).join(", "));
    b.onclick = () => select(items);
    el.append(b);
  }
  if (position && visible(project(position))) {
    const dot = document.createElement("span");
    const [x, y] = project(position);
    dot.className = "gps";
    dot.style.left = x + "px";
    dot.style.top = y + "px";
    el.append(dot);
  }
  return groups.flatMap((g) => g.items);
}
