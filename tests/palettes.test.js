import { expect, it } from "vitest";
import { contrast, derive, PALETTES, shuffle } from "../src/lib/palettes.js";

// Pairs that carry words on the cards. Large bold type needs 3:1; 2.2 is the floor for the display name.
const check = (p) => ({ text: contrast(p.text, p.main), name: contrast(p.onMain, p.main), body: contrast(p.ink, p.paper), pop: contrast(p.ink, p.pop), alt: contrast(p.ink, p.alt), soft: contrast(p.ink, p.soft), deep: contrast(p.paper, p.deep), hitDark: contrast(p.hit, p.ink), hitLight: contrast(p.hit, p.paper) });
const ok = (p) => { const c = check(p); return c.text >= 3.8 && c.name >= 2.2 && c.body >= 7 && c.pop >= 7 && c.alt >= 7 && c.soft >= 7 && c.deep >= 6 && c.hitDark >= 3 && c.hitLight >= 2.8; };

it.each(Object.entries(PALETTES))("%s is readable", (_, p) => expect(ok(p), JSON.stringify(check(p))).toBe(true));
it("stays readable for any two colours someone picks", () => {
  const bad = [];
  const any = () => `#${Math.floor(Math.random() * 0xffffff).toString(16).padStart(6, "0")}`;
  for (const main of ["#000000", "#ffffff", "#808080", "#ffff00", "#0000ff", "#00ff00"]) for (const pop of ["#000000", "#ffffff", "#ff0000"]) if (!ok(derive(main, pop))) bad.push([main, pop, check(derive(main, pop))]);
  for (let i = 0; i < 400; i++) { const [m, p] = [any(), any()]; if (!ok(derive(m, p))) bad.push([m, p, check(derive(m, p))]); const s = shuffle(); if (!ok(derive(s.main, s.pop))) bad.push([s.main, s.pop, check(derive(s.main, s.pop))]); }
  expect(bad.slice(0, 3)).toEqual([]);
});
