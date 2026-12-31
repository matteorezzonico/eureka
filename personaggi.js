import { storici } from "./storici.js";
// Avatar disegnati per Eureka. Umore: "calmo", "felice", "pensa".
const N = "#14163A";
const occhi = (y, u, x1 = 45, x2 = 75) => u === "felice"
  ? `<path d="M${x1 - 8} ${y + 3}q8-12 16 0M${x2 - 8} ${y + 3}q8-12 16 0" fill="none" stroke="${N}" stroke-width="5" stroke-linecap="round"/>`
  : [x1, x2].map((x) => `<circle cx="${x}" cy="${y}" r="9.5" fill="#fff"/><circle cx="${x + (u === "pensa" ? 3 : 1)}" cy="${y + (u === "pensa" ? -4 : 1)}" r="5" fill="${N}"/>`).join("");
const bocca = (y, u, c = N) => u === "felice"
  ? `<path d="M46 ${y}h28q-1 17-14 17t-14-17z" fill="${c}"/><path d="M52 ${y + 12}q8-6 16 0-3 5-8 5t-8-5z" fill="#FF6F91"/>`
  : `<path d="${u === "pensa" ? `M52 ${y + 7}q8-6 17-1` : `M49 ${y + 2}q11 11 22 0`}" fill="none" stroke="${c}" stroke-width="5" stroke-linecap="round"/>`;
const viso = (yo, yb, u, c) => occhi(yo, u) + bocca(yb, u, c);
const luce = (x, y, r) => `<path d="M${x} ${y - r}q${r * .15} ${r * .85} ${r} ${r}q${-r * .85} ${r * .15} ${-r} ${r}q${-r * .15} ${-r * .85} ${-r} ${-r}q${r * .85} ${-r * .15} ${r} ${-r}z" fill="#FFF3B8"/>`;
// arti: [colore, x sinistra, x destra, altezza spalle]
// Dalla più comune alla più rara
export const RARITA = { comune: "Comune", raro: "Raro", epico: "Epico", leggendario: "Leggendario", mitico: "Mitico" };
export const AVATAR = storici(viso);
export const COLORI = [
  ["azzurro", "#AFC0FF", "#5B7CFF"], ["arancio", "#FFD0AC", "#FF8A3D"], ["verde", "#B4F2CB", "#2FB866"], ["giallo", "#FFEBA1", "#E3A500"],
  ["rosa", "#FFC4D6", "#F0608A"], ["viola", "#DCC7FF", "#9159E8"], ["turchese", "#A8F0EC", "#17A9A2"], ["rosso", "#FFB5B0", "#E5484D"],
  ["ghiaccio", "#D3F0FF", "#3EA8DE"], ["grigio", "#D6DAEE", "#7680B0"],
].map(([id, chiaro, scuro]) => ({ id, chiaro, scuro }));

// I livelli più alti brillano
const BRILLA = {
  leggendario: ["", luce(12, 34, 7) + luce(109, 60, 6)],
  mitico: [`<circle cx="60" cy="62" r="55" fill="#fff" opacity=".5"/><circle cx="60" cy="62" r="55" fill="none" stroke="#FFC93C" stroke-width="4"/>`, luce(11, 32, 9) + luce(110, 56, 8) + luce(14, 98, 6)],
};

export function personaggio(id, umore = "calmo") {
  const a = AVATAR.find((x) => x.id === id) || AVATAR[0], [c, sx, dx, y] = a.arti, [sotto, sopra] = BRILLA[a.rarita] || ["", ""];
  const su = umore === "felice";
  const manubrio = su ? `<rect x="4" y="12" width="112" height="6" rx="3" fill="#C9CEF5"/><rect x="2" y="0" width="11" height="30" rx="4" fill="#FFC93C"/><rect x="107" y="0" width="11" height="30" rx="4" fill="#FFC93C"/>` : "";
  const braccia = su ? `M${sx} ${y}L20 18M${dx} ${y}L100 18` : `M${sx} ${y + 2}l-9 13M${dx} ${y + 2}l9 13`;
  return `<svg class="pers ${umore}" viewBox="0 0 120 120" aria-hidden="true">${sotto}${manubrio}<path d="M46 98v16M74 98v16${braccia}" stroke="${c}" stroke-width="10" stroke-linecap="round"/>${a.corpo(umore)}${sopra}</svg>`;
}
