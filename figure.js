// Figure per la geometria. I disegni danno la forma: le misure sono quelle scritte.
const W = 260, H = 170;
const t = (x, y, s, anc = "middle") => `<text x="${x.toFixed(1)}" y="${y.toFixed(1)}" text-anchor="${anc}">${s}</text>`;
const retta = ([x1, y1], [x2, y2], cls = "") => `<path class="${cls}" d="M${x1.toFixed(1)} ${y1.toFixed(1)}L${x2.toFixed(1)} ${y2.toFixed(1)}"/>`;
const chiusa = (p, cls = "piena") => `<path class="${cls}" d="M${p.map((q) => q.map((v) => v.toFixed(1)).join(" ")).join("L")}Z"/>`;
const svg = (dentro, descr) => `<svg class="figura" viewBox="0 0 ${W} ${H}" role="img" aria-label="${descr}">${dentro}</svg>`;
const retto = (x, y, dx = 9) => `<path class="sottile" d="M${x + dx} ${y}v-9h${-dx}"/>`;
// base e altezza in pixel, con proporzioni mai troppo schiacciate
function misure(b, h, max = 1.15) {
  const r = Math.min(Math.max(h / b, 0.42), max), base = Math.min(170, 105 / r);
  return [base, base * r];
}
export function regolare(n, etichetta) {
  const R = 58, cx = W / 2, cy = 74, a0 = Math.PI / 2 - Math.PI / n;
  const p = Array.from({ length: n }, (_, i) => [cx + R * Math.cos(a0 + i * 2 * Math.PI / n), cy + R * Math.sin(a0 + i * 2 * Math.PI / n)]);
  return svg(chiusa(p) + (etichetta ? t(cx, Math.max(p[0][1], p[1][1]) + 20, etichetta) : ""), `Poligono regolare con ${n} lati`);
}
export function rettangolo(b, h, eb, eh) {
  const [x, y] = misure(b, h), l = (W - x) / 2, g = 135;
  return svg(chiusa([[l, g], [l + x, g], [l + x, g - y], [l, g - y]]) + t(W / 2, g + 20, eb) + (eh ? t(l + x + 8, g - y / 2 + 5, eh, "start") : ""), "Rettangolo");
}
export function parallelogramma(b, h, eb, eh, el) {
  const [x, y] = misure(b, h), s = 30, l = (W - x - s) / 2, g = 135;
  return svg(chiusa([[l, g], [l + x, g], [l + x + s, g - y], [l + s, g - y]]) + (eh ? retta([l + s, g], [l + s, g - y], "tratto") + retto(l + s, g) + t(l + s + 7, g - y / 2 + 5, eh, "start") : "")
    + t(l + x / 2, g + 20, eb) + (el ? t(l + x + s / 2 + 12, g - y / 2 + 5, el, "start") : ""), "Parallelogramma");
}
export function triangolo(b, h, eb, eh) {
  const [x, y] = misure(b, h, 0.85), l = (W - x) / 2, g = 135, p = l + x * 0.36;
  return svg(chiusa([[l, g], [l + x, g], [p, g - y]]) + retta([p, g], [p, g - y], "tratto") + retto(p, g) + t(p + 7, g - y / 3.4 + 2, eh, "start") + t(W / 2, g + 20, eb), "Triangolo con la sua altezza");
}
export function isoscele(b, l, eb, el) {
  const h = Math.sqrt(l * l - b * b / 4), [x, y] = misure(b, h), s = (W - x) / 2, g = 135;
  return svg(chiusa([[s, g], [s + x, g], [W / 2, g - y]]) + t(W / 2, g + 20, eb) + t(s + x / 4 - 9, g - y / 2 + 2, el, "end") + t(s + x * 3 / 4 + 9, g - y / 2 + 2, el, "start"), "Triangolo isoscele");
}
export function rombo(D, d, eD, ed) {
  const x = 170, y = Math.min(Math.max(170 * d / D, 70), 125), cy = 76;
  const l = (W - x) / 2;
  return svg(chiusa([[l, cy], [W / 2, cy + y / 2], [l + x, cy], [W / 2, cy - y / 2]]) + retta([l, cy], [l + x, cy], "tratto") + retta([W / 2, cy - y / 2], [W / 2, cy + y / 2], "tratto")
    + t(W / 2 - 30, cy - 6, eD) + t(W / 2 + 6, cy + 18, ed, "start"), "Rombo con le due diagonali");
}
export function trapezio(B, b, h, eB, eb, eh) {
  const [x, y] = misure(B, h), z = Math.min(Math.max(x * b / B, 36), x * 0.8), l = (W - x) / 2, g = 135, k = l + (x - z) * 0.4;
  return svg(chiusa([[l, g], [l + x, g], [k + z, g - y], [k, g - y]]) + retta([k, g], [k, g - y], "tratto") + retto(k, g) + t(k + 7, g - y / 2 + 5, eh, "start") + t(W / 2, g + 20, eB) + t(k + z / 2, g - y - 8, eb), "Trapezio");
}
// Triangolo con gli angoli veri: due noti e uno da trovare
export function angoliTriangolo(A, B) {
  const a = A * Math.PI / 180, b = B * Math.PI / 180, h = 1 / (1 / Math.tan(a) + 1 / Math.tan(b)), px = h / Math.tan(a);
  const xs = [0, 1, px], k = Math.min(190 / (Math.max(...xs) - Math.min(...xs)), 105 / h), sx = (W - k * (Math.max(...xs) - Math.min(...xs))) / 2 - k * Math.min(...xs), g = 138;
  const p = [[sx, g], [sx + k, g], [sx + k * px, g - k * h]], c = [(p[0][0] + p[1][0] + p[2][0]) / 3, (p[0][1] + p[1][1] + p[2][1]) / 3];
  const fuori = (q, s) => { const dx = q[0] - c[0], dy = q[1] - c[1], m = Math.hypot(dx, dy); return t(q[0] + dx / m * 19, q[1] + dy / m * 15 + 5, s); };
  return svg(chiusa(p) + fuori(p[0], A + "°") + fuori(p[1], B + "°") + fuori(p[2], "?"), "Triangolo con due angoli noti");
}
export function cerchio(e, diametro) {
  const cx = W / 2, cy = 82, R = 64;
  return svg(`<circle class="piena" cx="${cx}" cy="${cy}" r="${R}"/><circle class="punto" cx="${cx}" cy="${cy}" r="3.5"/>` + retta([diametro ? cx - R : cx, cy], [cx + R, cy], "tratto") + (e ? t(diametro ? cx : cx + R / 2, cy - 9, e) : ""), "Cerchio");
}
export function semicerchio(e) {
  const cx = W / 2, R = 80, y = 118;
  return svg(`<path class="piena" d="M${cx - R} ${y}a${R} ${R} 0 0 1 ${2 * R} 0z"/>` + t(cx, y + 20, e), "Semicerchio");
}
export function quadratoSemicerchio(e) {
  const l = 88, x = 66, y = 36;
  return svg(`<path class="piena" d="M${x + l} ${y}H${x}V${y + l}H${x + l}a${l / 2} ${l / 2} 0 0 0 0 ${-l}z"/>` + retta([x + l, y], [x + l, y + l], "tratto") + t(x + l / 2, y + l + 20, e), "Quadrato con un semicerchio su un lato");
}
export function quadratoCerchio(e) {
  const r = 52, x = 118, y = 102; // O = centro del cerchio e vertice del quadrato
  return svg(`<path class="piena" d="M${x} ${y - r}V${y - r}H${x + r}V${y}A${r} ${r} 0 1 1 ${x} ${y - r}z"/>` + retta([x, y], [x + r, y], "tratto") + retta([x, y], [x, y - r], "tratto") + `<circle class="punto" cx="${x}" cy="${y}" r="3.5"/>` + t(x - 10, y + 14, "O") + t(x + r / 2, y - r - 9, e), "Quadrato con un cerchio centrato in un suo vertice");
}
