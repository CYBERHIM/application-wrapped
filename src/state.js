import { summarise } from "./lib/sort.js";

export const YEAR = 2026;
export const FIELDS = ["job", "scholar", "comp", "yes", "next", "no", "waiting", "cold", "replied"];
export const SAMPLE = { applied: 64, yes: 5, next: 3, no: 21, ghosted: 27, waiting: 8, job: 31, scholar: 19, comp: 14, monthly: [3, 5, 9, 4, 6, 3, 2, 5, 11, 7, 6, 3], fastNo: 0.25, fastYes: 9, cold: 40, replied: 6 };

export const initial = {
  step: "start",
  mode: null, // "mail" or "type"
  typed: Object.fromEntries(FIELDS.map((k) => [k, ""])),
  apps: [], months: null, read: null, cold: { sent: 0, replied: 0 },
  name: "", line: "", palette: "airmail", own: { main: "#00a3a3", pop: "#ffd23f" }, showLink: true, photo: null, caption: null,
};

const edit = (s, id, patch) => ({ ...s, apps: s.apps.map((a) => (a.id === id ? { ...a, ...patch } : a)) });

export function reducer(s, a) {
  switch (a.type) {
    case "set": return { ...s, ...a.patch };
    case "typed": return { ...s, typed: { ...s.typed, [a.key]: a.value.replace(/\D/g, "").slice(0, 5) } };
    case "loaded": return { ...s, mode: "mail", step: "check", apps: a.apps, months: a.months, cold: a.cold, read: { count: a.count, inYear: a.inYear } };
    case "confirm": return edit(s, a.id, { sure: true, ...a.patch });
    case "edit": return edit(s, a.id, a.patch.result ? { ...a.patch, resultDate: null } : a.patch);
    case "remove": return { ...s, apps: s.apps.filter((x) => x.id !== a.id) };
    case "restore": return { ...s, apps: [...s.apps, a.app].sort((x, y) => x.date - y.date) };
    case "add": return { ...s, apps: [...s.apps, { id: `m${Date.now()}`, name: a.name, kind: a.kind, result: a.result, date: a.date, resultDate: null, sure: true, noStart: true, why: "You added this.", mails: [] }] };
    default: return s;
  }
}

/** The numbers for the cards, from whichever way the person chose. */
export function stats(s) {
  if (s.mode === "mail") return summarise(s.apps, s.cold);
  const n = Object.fromEntries(FIELDS.map((k) => [k, Number(s.typed[k]) || 0]));
  const applied = n.job + n.scholar + n.comp, back = n.yes + n.next + n.no + n.waiting;
  return { ...n, applied, ghosted: Math.max(0, applied - back), over: back > applied, monthly: null, fastNo: null, fastYes: null, cold: Math.max(n.cold, n.replied) };
}
export const hasData = (d) => d.applied > 0 || d.cold > 0;
export const STEPS = [["start", "Start"], ["check", "Check"], ["style", "Style"], ["share", "Share"]];
