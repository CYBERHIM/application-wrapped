import { PALETTES } from "./palettes.js";

// The carousel: 4:5 slides in the Editorial style, in Application Wrapped's own colours.
// drawSlide(ctx, i, deck, t) paints one slide t seconds after it appears.

export const W = 1080;
export const H = 1350;
let C = PALETTES.airmail; // the palette being drawn; set at the top of every draw
const SANS = '"Inter Tight", "Helvetica Neue", Arial, sans-serif';
const MONO = '"IBM Plex Mono", ui-monospace, monospace';
const M = 72, IN = W - 2 * M;
const MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
export const DEFAULT_LINE = "Every form, every essay, every “unfortunately”.";

export const num = (n) => Math.round(n).toLocaleString("en-US");
const plural = (n, one, many = one + "s") => (Math.round(n) === 1 ? one : many);
export function span(days) {
  if (days < 1) { const h = Math.max(1, Math.round(days * 24)); return `${h} ${plural(h, "hour")}`; }
  const d = Math.round(days);
  return `${d} ${plural(d, "day")}`;
}
const clamp = (x) => Math.max(0, Math.min(1, x));
const ease = (x) => 1 - Math.pow(1 - clamp(x), 3);
const first = (n) => (n || "").trim().split(/\s+/)[0] || "Your";

export function buildDeck(data, opts) {
  const slides = ["cover"];
  if (data.applied) slides.push("total", "results");
  if (data.applied && data.monthly?.some((v) => v)) slides.push("months");
  if (data.cold) slides.push("cold");
  slides.push("outro");
  return { slides, data, opts };
}

// ---------- helpers ----------
function font(c, weight, size, family = SANS, sp = 0) { c.font = `${weight} ${size}px ${family}`; c.letterSpacing = `${sp}px`; }
function fit(c, text, size, maxW, weight = 900) {
  let s = size;
  font(c, weight, s, SANS, s * -0.045);
  while (s > 22 && c.measureText(text).width > maxW) { s -= 3; font(c, weight, s, SANS, s * -0.045); }
  return s;
}
function enter(c, t, delay, fn) {
  const k = ease((t - delay) / 0.45);
  if (k <= 0) return;
  c.save(); c.globalAlpha *= k; c.translate(0, (1 - k) * 40); fn(); c.restore();
}
function box(c, x, y, w, h, r, fill) { c.beginPath(); c.roundRect(x, y, w, h, r); c.fillStyle = fill; c.fill(); }
function disc(c, x, y, r, fill) { c.beginPath(); c.arc(x, y, r, 0, 7); c.fillStyle = fill; c.fill(); }
function wrap(c, text, maxW) {
  const out = []; let line = "";
  for (const w of text.split(/\s+/)) {
    const next = line ? line + " " + w : w;
    if (line && c.measureText(next).width > maxW) { out.push(line); line = w; } else line = next;
  }
  return line ? [...out, line] : out;
}
function text(c, s, x, y, fill) { c.fillStyle = fill; c.fillText(s, x, y); }
function heading(c, rows, y, size, fills) {
  rows.forEach((r, i) => { const s = fit(c, r, size, IN); text(c, r, M - s * 0.045, y + i * size * 0.9, fills[i] ?? fills.at(-1)); });
}
function photo(c, img, x, y, r, ring) {
  c.save(); c.beginPath(); c.arc(x, y, r, 0, 7); c.clip(); c.imageSmoothingQuality = "high"; c.drawImage(img, x - r, y - r, r * 2, r * 2); c.restore();
  c.lineWidth = 8; c.strokeStyle = ring; c.beginPath(); c.arc(x, y, r, 0, 7); c.stroke();
}
// airmail edge: slanted red and blue bars
function airmail(c, x, y, w, h, a = C.hit, b = C.alt) {
  c.save(); c.beginPath(); c.rect(x, y, w, h); c.clip();
  for (let i = -1, px = x - 40; px < x + w + 40; i++, px += 56) {
    c.fillStyle = i % 2 ? a : b;
    c.beginPath(); c.moveTo(px + h, y); c.lineTo(px + h + 34, y); c.lineTo(px + 34, y + h); c.lineTo(px, y + h); c.fill();
  }
  c.restore();
}
function envelope(c, x, y, w, h, fill, line, lw = 5) {
  box(c, x, y, w, h, Math.min(18, w * 0.06), fill);
  c.strokeStyle = line; c.lineWidth = lw; c.lineJoin = "round";
  c.beginPath(); c.moveTo(x + w * 0.04, y + h * 0.07); c.lineTo(x + w / 2, y + h * 0.58); c.lineTo(x + w * 0.96, y + h * 0.07); c.stroke();
}
// a postmark: rings and wavy cancel lines
function postmark(c, x, y, r, color, top, mid) {
  c.save(); c.translate(x, y); c.rotate(-0.16); c.strokeStyle = color; c.fillStyle = color; c.lineWidth = 5;
  for (const k of [1, 0.74]) { c.beginPath(); c.arc(0, 0, r * k, 0, 7); c.stroke(); }
  c.lineWidth = 4;
  for (let i = -2; i <= 2; i++) {
    c.beginPath();
    for (let q = 0; q <= 150; q += 5) { const px = -r - 14 - q, py = i * r * 0.3 + Math.sin(q / 13) * 7; q ? c.lineTo(px, py) : c.moveTo(px, py); }
    c.stroke();
  }
  c.textAlign = "center"; font(c, 900, r * 0.44, SANS, -2); c.fillText(mid, 0, r * 0.26);
  font(c, 600, r * 0.17, MONO); c.fillText(top, 0, -r * 0.26);
  c.restore();
}

function chrome(c, deck, i, label, fg) {
  font(c, 500, 24, MONO, 1);
  text(c, label.toUpperCase(), M, 96, fg);
  const n = deck.slides.length;
  c.textAlign = "right"; c.fillText(`${String(i + 1).padStart(2, "0")}/${String(n).padStart(2, "0")}`, W - M, 96); c.textAlign = "left";
  c.save(); c.globalAlpha *= 0.35; c.fillRect(M, 122, IN, 2); c.restore();
  font(c, 500, 22, MONO, 1);
  text(c, `${first(deck.data.name).toUpperCase()} / APPLICATION WRAPPED '26`, M, H - 62, fg);
  let x = W - M - (n - 1) * 22 - 34;
  for (let k = 0; k < n; k++) {
    c.save(); c.globalAlpha *= k === i ? 1 : 0.35; box(c, x, H - 74, k === i ? 34 : 14, 6, 3, fg); c.restore();
    x += (k === i ? 34 : 14) + 8;
  }
}

// How each result looks, everywhere.
const results = (d) => [
  ["yes", d.yes, "Accepted"], ["next", d.next, "Next round"], ["no", d.no, "Rejected"], ["ghosted", d.ghosted, "Ghosted"], ["waiting", d.waiting, "Still waiting"],
].filter((r) => r[1] > 0);
const fills = () => ({ yes: C.pop, next: C.alt, no: C.hit, ghosted: C.deep, waiting: C.soft });

// ---------- slides ----------
function cover(c, deck, i, t) {
  const { data, opts } = deck;
  c.fillStyle = C.main; c.fillRect(0, 0, W, H);
  chrome(c, deck, i, "A year of applying", C.ink);
  enter(c, t, 0.05, () => { const n = first(data.name).toUpperCase(); const s = fit(c, n, 190, IN); text(c, n, M - 6, 172 + s * 0.78, C.onMain); });
  enter(c, t, 0.15, () => {
    let s = fit(c, "APPLICATION", 200, IN); text(c, "APPLICATION", M - 6, 480, C.ink);
    s = fit(c, "WRAPPED", 220, IN); text(c, "WRAPPED", M - 8, 480 + s * 0.84, C.ink);
  });
  enter(c, t, 0.3, () => {
    const x = M, y = 690, w = IN, h = 430;
    box(c, x, y, w, h, 26, C.paper);
    c.save(); c.beginPath(); c.roundRect(x, y, w, h, 26); c.clip();
    airmail(c, x, y, w, 26, C.deep); airmail(c, x, y + h - 26, w, 26, C.deep);
    c.restore();
    font(c, 900, 250, SANS, -13); text(c, "2026", x + 30, y + 330, C.ink);
    // stamp
    const sx = x + w - 262, sy = y + 60, sw = 216, sh = 262;
    c.fillStyle = C.alt; c.fillRect(sx, sy, sw, sh);
    for (let q = 9; q < sw; q += 22) { disc(c, sx + q, sy, 7, C.paper); disc(c, sx + q, sy + sh, 7, C.paper); }
    for (let q = 9; q < sh; q += 22) { disc(c, sx, sy + q, 7, C.paper); disc(c, sx + sw, sy + q, 7, C.paper); }
    if (opts.photo) photo(c, opts.photo, sx + sw / 2, sy + sh / 2, 86, C.ink);
    else { disc(c, sx + sw / 2, sy + sh / 2, 86, C.pop); envelope(c, sx + 58, sy + 98, 100, 68, C.paper, C.ink, 5); }
    postmark(c, sx + 6, sy + sh + 10, 66, C.ink, "LAST FORM", "DEC");
  });
  enter(c, t, 0.45, () => {
    font(c, 500, 40, SANS, -0.5);
    wrap(c, opts.tagline || DEFAULT_LINE, IN - 20).slice(0, 2).forEach((l, k) => text(c, l, M, 1184 + k * 46, C.ink));
  });
}

function total(c, deck, i, t) {
  const { data: d } = deck;
  c.fillStyle = C.alt; c.fillRect(0, 0, W, H);
  chrome(c, deck, i, "The total", C.ink);
  enter(c, t, 0.05, () => heading(c, ["I APPLIED TO"], 246, 118, [C.ink]));
  enter(c, t, 0.12, () => {
    const s = num(d.applied * ease((t - 0.15) / 0.7));
    const z = fit(c, num(d.applied), 520, IN); text(c, s, M - z * 0.05, 292 + z * 0.75, C.hit);
  });
  enter(c, t, 0.25, () => heading(c, [plural(d.applied, "THING.", "THINGS.")], 800, 150, [C.ink]));
  const rows = [["Jobs and internships", d.job, C.ink, C.paper], ["Scholarships and fellowships", d.scholar, C.pop, C.ink], ["Competitions, grants, programs", d.comp, C.paper, C.ink]].filter((r) => r[1] > 0);
  const max = Math.max(...rows.map((r) => r[1]), 1), rh = Math.min(116, 360 / Math.max(1, rows.length));
  rows.forEach(([label, v, bg, fg], k) => enter(c, t, 0.35 + k * 0.08, () => {
    const y = 868 + k * (rh + 12);
    c.save(); c.globalAlpha *= 0.35; box(c, M, y, IN, rh, 20, C.paper); c.restore();
    const w = 150 + (IN - 150) * (v / max) * ease((t - 0.4 - k * 0.08) / 0.7);
    box(c, M, y, w, rh, 20, bg);
    // the label changes colour where the bar ends, so it reads on both
    font(c, 500, 34, SANS, -0.3);
    text(c, label, M + 160, y + rh / 2 + 12, C.ink);
    c.save(); c.beginPath(); c.rect(M, y, w, rh); c.clip(); box(c, M, y, w, rh, 20, bg);
    text(c, label, M + 160, y + rh / 2 + 12, fg);
    font(c, 900, 62, SANS, -3); text(c, num(v), M + 26, y + rh / 2 + 22, fg); c.restore();
  }));
}

function dots(c, d, x, y, w, h, t) { // one envelope per application, coloured by its result
  const list = results(d).flatMap(([k, n]) => Array(n).fill(k));
  const cap = 240, per = Math.max(1, Math.ceil(list.length / cap));
  const show = per > 1 ? results(d).flatMap(([k, n]) => Array(Math.max(1, Math.round(n / per))).fill(k)) : list;
  let cols = 1, cw = 0;
  for (let q = 1; q <= 40; q++) { const s = Math.min(w / q, h / Math.ceil(show.length / q) / 0.76); if (s > cw) { cw = s; cols = q; } }
  cw = Math.min(cw, 190);
  show.forEach((k, n) => {
    const a = ease((t - 0.2 - (n / show.length) * 0.5) / 0.3);
    if (a <= 0) return;
    const g = cw * 0.1;
    c.save(); c.globalAlpha *= a;
    envelope(c, x + (n % cols) * cw, y + Math.floor(n / cols) * cw * 0.76, cw - g, cw * 0.76 - g, fills()[k], C.ink, Math.max(2, cw * 0.03));
    c.restore();
  });
  return per;
}

function resultsSlide(c, deck, i, t) {
  const { data: d } = deck;
  c.fillStyle = C.ink; c.fillRect(0, 0, W, H);
  chrome(c, deck, i, "What came back", C.paper);
  const head = d.yes ? [`${num(d.yes)} SAID YES.`, d.no ? `${num(d.no)} SAID NO.` : ""] : d.no ? [`${num(d.no)} SAID NO.`, "I KEPT GOING."] : ["THE INBOX", "IS QUIET."];
  enter(c, t, 0.05, () => heading(c, head.filter(Boolean), 258, 138, d.yes ? [C.pop, C.hit] : d.no ? [C.hit, C.paper] : [C.paper]));
  const per = dots(c, d, M, 450, IN, 480, t);
  const rs = results(d), cols = rs.length > 4 ? 3 : Math.max(2, Math.min(4, rs.length)), cw = IN / cols;
  rs.forEach(([k, n, label], q) => enter(c, t, 0.4 + q * 0.06, () => {
    const x = M + (q % cols) * cw, y = 980 + Math.floor(q / cols) * 132;
    envelope(c, x, y + 8, 44, 32, fills()[k], C.ink, 3);
    font(c, 900, 62, SANS, -3); text(c, num(n), x + 58, y + 46, C.paper);
    font(c, 500, 30, SANS, -0.3); text(c, label, x, y + 90, C.paper);
  }));
  if (per > 1) { font(c, 500, 22, MONO); text(c, `1 envelope = about ${per} applications`, M, H - 106, C.soft); }
}

function months(c, deck, i, t) {
  const { data: d } = deck;
  c.fillStyle = C.pop; c.fillRect(0, 0, W, H);
  chrome(c, deck, i, "Application season", C.ink);
  const max = Math.max(...d.monthly), peak = d.monthly.indexOf(max);
  enter(c, t, 0.05, () => heading(c, ["MY FORMS", "PEAKED IN", MONTHS[peak].toUpperCase() + "."], 250, 128, [C.ink, C.ink, C.hit]));
  enter(c, t, 0.2, () => {
    const x = M, y = 560, w = IN, h = 430; box(c, x, y, w, h, 26, C.ink);
    const slot = (w - 64) / 12, base = y + h - 72, tall = h - 170, g = ease((t - 0.3) / 0.7);
    d.monthly.forEach((v, m) => {
      const bh = v ? Math.max(12, (v / max) * tall * g) : 6, bx = x + 32 + m * slot + 7, on = m === peak;
      box(c, bx, base - bh, slot - 14, bh, 8, on ? C.hit : v ? C.alt : "rgba(255,255,255,.25)");
      c.textAlign = "center"; font(c, 500, 24, MONO); text(c, MONTHS[m][0], bx + slot / 2 - 7, base + 42, on ? C.hit : C.paper);
      if (v && g > 0.95) { font(c, 800, 28, SANS, -0.5); text(c, num(v), bx + slot / 2 - 7, base - bh - 14, C.paper); }
      c.textAlign = "left";
    });
  });
  const facts = [
    [num(max), `${plural(max, "application")} in ${MONTHS[peak]}`],
    d.fastNo != null ? [span(d.fastNo), "to my fastest rejection"] : null,
    d.fastYes != null ? [span(d.fastYes), "to my fastest yes"] : null,
  ].filter(Boolean);
  const cw = IN / facts.length;
  facts.forEach(([v, l], k) => enter(c, t, 0.45 + k * 0.08, () => {
    const s = fit(c, v, 84, cw - 34); text(c, v, M + k * cw - 3, 1042 + s * 0.78, C.ink);
    font(c, 500, 30, SANS, -0.3); wrap(c, l, cw - 40).forEach((r, q) => text(c, r, M + k * cw, 1158 + q * 36, C.ink));
  }));
}

function cold(c, deck, i, t) {
  const { data: d } = deck;
  c.fillStyle = C.deep; c.fillRect(0, 0, W, H);
  chrome(c, deck, i, "Cold emails", C.paper);
  enter(c, t, 0.05, () => heading(c, [`I EMAILED`, `${num(d.cold)} ${plural(d.cold, "STRANGER.", "STRANGERS.")}`], 256, 142, [C.paper, C.pop]));
  enter(c, t, 0.2, () => {
    const x = M + 40, y = 500, w = IN - 80, h = 440;
    // the letter rises out of the envelope
    const up = ease((t - 0.35) / 0.6) * 70;
    box(c, x, y + 70, w, h, 22, C.hit);
    box(c, x + 50, y + 70 - up, w - 100, 360, 16, C.paper);
    const s = fit(c, num(d.replied), 190, 420); text(c, num(d.replied), x + 88, y + 108 - up + s * 0.78, C.ink);
    const nw = c.measureText(num(d.replied)).width; font(c, 800, 54, SANS, -2);
    text(c, "wrote", x + 118 + nw, y + 176 - up, C.ink); text(c, "back.", x + 118 + nw, y + 232 - up, C.ink);
    c.fillStyle = C.soft; c.beginPath(); c.moveTo(x, y + 220); c.lineTo(x + w / 2, y + 400); c.lineTo(x + w, y + 220); c.lineTo(x + w, y + h + 48); c.quadraticCurveTo(x + w, y + h + 70, x + w - 22, y + h + 70); c.lineTo(x + 22, y + h + 70); c.quadraticCurveTo(x, y + h + 70, x, y + h + 48); c.fill();
    c.save(); c.beginPath(); c.roundRect(x, y + 70, w, h, 22); c.clip(); airmail(c, x, y + h + 44, w, 26); c.restore();
  });
  enter(c, t, 0.45, () => {
    const s = `${Math.round((d.replied / d.cold) * 100)}%`; font(c, 900, 130, SANS, -6); text(c, s, M - 5, 1180, C.paper);
    const w = c.measureText(s).width; font(c, 500, 40, SANS, -0.5); text(c, "reply rate, one", M + w + 26, 1126, C.paper); text(c, "brave email at a time", M + w + 26, 1174, C.paper);
  });
}

function outro(c, deck, i, t) {
  const { data: d, opts } = deck;
  c.fillStyle = C.paper; c.fillRect(0, 0, W, H);
  chrome(c, deck, i, "That's a wrap", C.ink);
  enter(c, t, 0.05, () => {
    if (opts.photo) photo(c, opts.photo, M + 160, 340, 156, C.hit);
    else { disc(c, M + 160, 340, 156, C.hit); envelope(c, M + 70, 278, 180, 124, C.paper, C.ink, 8); }
    postmark(c, W - M - 150, 340, 118, C.ink, "NEXT STOP", "2027");
  });
  enter(c, t, 0.15, () => heading(c, ["ON TO THE", "NEXT ONE."], 690, 168, [C.ink, C.hit]));
  enter(c, t, 0.3, () => {
    font(c, 500, 42, SANS, -0.5);
    text(c, `${(d.name || "").trim() || "Me"}, signing off 2026.`, M, 930, C.ink);
    text(c, "The 2027 forms are already open.", M, 986, C.ink);
  });
  if (opts.showLink && opts.link) enter(c, t, 0.45, () => {
    const s = `MAKE YOURS AT ${opts.link.toUpperCase()}`; let z = 26; font(c, 600, z, MONO);
    while (z > 14 && c.measureText(s).width > IN - 56) font(c, 600, --z, MONO);
    box(c, M, 1080, c.measureText(s).width + 56, 70, 35, C.ink); text(c, s, M + 28, 1124, C.pop);
  });
  airmail(c, 0, H - 24, W, 24);
}

const DRAW = { cover, total, results: resultsSlide, months, cold, outro };
export function drawSlide(c, i, deck, t) {
  C = PALETTES[deck.opts.palette] || PALETTES.airmail;
  c.save(); c.textBaseline = "alphabetic"; c.textAlign = "left"; DRAW[deck.slides[i]](c, deck, i, t); c.restore();
}
export const SLIDE_SECONDS = 3.2;
export function drawDeckAt(c, deck, time) {
  const i = Math.min(deck.slides.length - 1, Math.floor(time / SLIDE_SECONDS));
  drawSlide(c, i, deck, time - i * SLIDE_SECONDS);
}

// ---------- everything on one image ----------
export function drawPoster(c, deck, t = 3) {
  C = PALETTES[deck.opts.palette] || PALETTES.airmail;
  const { data: d, opts } = deck;
  c.save(); c.textBaseline = "alphabetic"; c.textAlign = "left";
  c.fillStyle = C.main; c.fillRect(0, 0, W, H);
  font(c, 500, 24, MONO, 1); text(c, "A YEAR OF APPLYING", M, 96, C.ink);
  c.textAlign = "right"; c.fillText("2026 EDITION", W - M, 96); c.textAlign = "left";
  c.save(); c.globalAlpha = 0.35; c.fillRect(M, 122, IN, 2); c.restore();
  const room = opts.photo ? IN - 230 : IN;
  enter(c, t, 0.05, () => {
    const n = ((d.name || "").trim() || "Your name").toUpperCase(); const s = fit(c, n, 84, room); text(c, n, M - 3, 160 + s * 0.8, C.onMain);
    fit(c, "APPLICATION", 128, room); text(c, "APPLICATION", M - 5, 330, C.ink); fit(c, "WRAPPED", 128, room); text(c, "WRAPPED", M - 5, 434, C.ink);
    if (opts.photo) photo(c, opts.photo, W - M - 100, 300, 100, C.pop);
  });
  enter(c, t, 0.15, () => {
    box(c, M, 480, IN, 330, 26, C.ink);
    const z = fit(c, num(d.applied), 230, 330); text(c, num(d.applied), M + 30, 520 + z * 0.75, C.pop);
    font(c, 500, 36, SANS, -0.4); text(c, plural(d.applied, "application"), M + 36, 776, C.paper);
  });
  if (d.applied) dots(c, d, M + 420, 516, IN - 456, 258, t);
  const tiles = [...results(d).map(([k, n, l]) => [num(n), l, fills()[k] === C.hit || k === "ghosted" ? C.deep : fills()[k], fills()[k] === C.hit || k === "ghosted" ? C.paper : C.ink]),
    ...(d.cold ? [[`${num(d.replied)}/${num(d.cold)}`, "Cold email replies", C.paper, C.ink]] : []),
    ...(d.fastNo != null ? [[span(d.fastNo), "Fastest rejection", C.alt, C.ink]] : []),
    ...(d.monthly?.some((v) => v) ? [[MONTHS[d.monthly.indexOf(Math.max(...d.monthly))], "Busiest month", C.pop, C.ink]] : []),
  ].slice(0, 6);
  const cols = tiles.length === 4 || tiles.length <= 2 ? 2 : 3, rows = Math.ceil(tiles.length / cols), tw = (IN - 18 * (cols - 1)) / cols, th = Math.min(196, (394 - 18 * (rows - 1)) / rows);
  tiles.forEach(([v, l, bg, fg], k) => enter(c, t, 0.25 + k * 0.05, () => {
    const x = M + (k % cols) * (tw + 18), y = 828 + Math.floor(k / cols) * (th + 18);
    box(c, x, y, tw, th, 20, bg); const s = fit(c, v, 84, tw - 44); text(c, v, x + 20, y + 30 + s * 0.78, fg);
    font(c, 500, 28, SANS, -0.2); text(c, l, x + 22, y + th - 26, fg);
  }));
  font(c, 500, 22, MONO, 0.5); text(c, opts.showLink && opts.link ? `MAKE YOURS AT ${opts.link.toUpperCase()}` : "ON TO THE NEXT ONE", M, H - 62, C.ink);
  airmail(c, 0, H - 24, W, 24, C.paper, C.alt);
  c.restore();
}
