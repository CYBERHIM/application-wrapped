// Every palette fills the same roles, so any of them works on every slide and on the page.
//   main  big colour field      onMain  the person's name on it
//   ink   text and dark panels  paper   light ground
//   hit   strongest accent      alt     second field     pop  highlight
//   deep  dark field            soft    quiet tint
//   text  words on main (ink or paper, whichever reads better)
const HAND_MADE = {
  airmail: { label: "Airmail", main: "#ff4f2e", onMain: "#fff7f4", ink: "#2b0a1a", text: "#2b0a1a", paper: "#fff7f4", hit: "#ff4f2e", alt: "#a9d3ff", pop: "#ffd645", deep: "#8a1f52", soft: "#ffd3ca" },
  danfo: { label: "Danfo", main: "#ffc21a", onMain: "#16328c", ink: "#17130a", text: "#17130a", paper: "#fffbef", hit: "#ee3a22", alt: "#a6dcff", pop: "#ffd84d", deep: "#16328c", soft: "#f6e2b8" },
  lagoon: { label: "Lagoon", main: "#13a89a", onMain: "#fffdf0", ink: "#06262b", text: "#06262b", paper: "#f3fbf8", hit: "#ff5a3c", alt: "#bdeaff", pop: "#ffe25a", deep: "#0b4f6c", soft: "#f8d8c6" },
  orchid: { label: "Orchid", main: "#ff7fc4", onMain: "#5a1ba6", ink: "#230a38", text: "#230a38", paper: "#fdf6ff", hit: "#ec2f8c", alt: "#d8c6ff", pop: "#cfff5a", deep: "#5a1ba6", soft: "#ffd9ee" },
  cobalt: { label: "Cobalt", main: "#4f7dff", onMain: "#ffffff", ink: "#0a1033", text: "#0a1033", paper: "#f6f8ff", hit: "#ff5b3a", alt: "#cfe0ff", pop: "#ffdc4f", deep: "#1e2fae", soft: "#ffd9cf" },
};

// ---------- making a palette from two colours ----------
const rgb = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255);
const hex = (c) => `#${c.map((v) => Math.round(Math.max(0, Math.min(1, v)) * 255).toString(16).padStart(2, "0")).join("")}`;
const light = (h) => { const [r, g, b] = rgb(h).map((v) => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4)); return 0.2126 * r + 0.7152 * g + 0.0722 * b; };
export const contrast = (a, b) => { const [x, y] = [light(a), light(b)].sort((p, q) => q - p); return (x + 0.05) / (y + 0.05); };
function hsl(h) {
  const [r, g, b] = rgb(h), max = Math.max(r, g, b), min = Math.min(r, g, b), d = max - min, l = (max + min) / 2;
  if (!d) return [0, 0, l];
  const hue = max === r ? ((g - b) / d) % 6 : max === g ? (b - r) / d + 2 : (r - g) / d + 4;
  return [(hue * 60 + 360) % 360, d / (1 - Math.abs(2 * l - 1)), l];
}
function make(h, s, l) {
  const c = (1 - Math.abs(2 * l - 1)) * s, x = c * (1 - Math.abs(((h / 60) % 2) - 1)), m = l - c / 2;
  return hex([[c, x, 0], [x, c, 0], [0, c, x], [0, x, c], [x, 0, c], [c, 0, x]][Math.floor(h / 60) % 6].map((v) => v + m));
}
// Same hue, moved lighter or darker until its brightness lands in a range.
function between(h, s, lo, hi) {
  let best = make(h, s, 0.5), gap = 9;
  for (let l = 0.06; l < 0.96; l += 0.01) {
    const c = make(h, s, l), v = light(c), g = v < lo ? lo - v : v > hi ? v - hi : 0;
    if (g < gap || (g === gap && Math.abs(l - 0.5) < Math.abs(hsl(best)[2] - 0.5))) { best = c; gap = g; }
  }
  return best;
}

/** Two colours in, a full readable palette out, whatever the person picks. */
export function derive(main, pop, label = "Your own") {
  const [h, s] = hsl(main), [ph, ps] = hsl(pop), sat = Math.min(1, s * 1.05), grey = s < 0.08;
  const ink = make(h, grey ? 0 : Math.min(0.6, s), 0.09), paper = make(h, grey ? 0 : Math.min(0.7, s), 0.98);
  const bright = between(ph, ps, 0.5, 0.8);
  const popHit = Math.abs(((ph - h + 540) % 360) - 180) > 40 && ps > 0.3;
  const hit = grey || light(main) < 0.04 ? (popHit || grey ? between(ph, Math.max(ps, 0.6), 0.17, 0.21) : between(h, sat, 0.17, 0.21)) : between(h, sat, 0.17, 0.21);
  const text = contrast(ink, main) >= contrast(paper, main) ? ink : paper;
  const deep = between((h + 28) % 360, grey ? 0 : Math.min(0.85, Math.max(0.35, s)), 0.045, 0.07);
  const onMain = [paper, deep, bright].sort((a, b) => contrast(b, main) - contrast(a, main)).find((c) => c !== text) || paper;
  return { label, main, onMain: contrast(onMain, main) < 2.4 ? text : onMain, text, ink, paper, hit, alt: make((h + 165) % 360, grey ? 0.05 : 0.85, 0.84), pop: bright, deep, soft: make(h, grey ? 0 : 0.6, 0.88) };
}

const MADE = { zobo: ["Zobo", "#b3124f", "#ffd34d"], palm: ["Palm", "#1f9d55", "#ffe45c"], adire: ["Adire", "#28329b", "#ffb84d"], suya: ["Suya", "#c8571b", "#ffe08a"], agbada: ["Agbada", "#7a3ff2", "#ffd23f"], lekki: ["Lekki night", "#101b3d", "#ff8f5a"], guava: ["Guava", "#ff8f8a", "#d9ff66"], chalk: ["Chalk", "#e9e6e0", "#ff5a36"] };
export const PALETTES = { ...HAND_MADE, ...Object.fromEntries(Object.entries(MADE).map(([k, [label, main, pop]]) => [k, derive(main, pop, label)])) };

/** The colours for what the person has chosen. */
export const coloursOf = ({ palette, own }) => (palette === "own" ? derive(own.main, own.pop) : PALETTES[palette] || PALETTES.airmail);

/** Two colours that look good together, for the shuffle button. */
export function shuffle() {
  const h = Math.random() * 360, gap = [45, 60, 150, 180, 210][Math.floor(Math.random() * 5)];
  return { main: make(h, 0.7 + Math.random() * 0.3, 0.42 + Math.random() * 0.22), pop: make((h + gap) % 360, 0.95, 0.66) };
}
