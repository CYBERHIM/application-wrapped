import { describe, expect, it } from "vitest";
import { classify, sortMail, summarise, thinMonths } from "../src/lib/sort.js";
import { CASES } from "./cases.js";
import { UNSEEN } from "./unseen.js";

let n = 0;
const mail = (subject, text, o = {}) => ({
  id: `<${++n}@test>`, thread: o.thread || String(n), date: new Date(o.date || "2026-05-04T10:00:00Z"),
  subject, text, from: { name: o.name || "Selection Desk", email: o.from || "desk@example.org" },
  to: [{ name: "Ada", email: "ada@gmail.com" }], refs: "", delivered: "ada@gmail.com", labels: "", sent: false, bulk: false, auto: false, ...o.raw, ...(o.bulk ? { bulk: true } : {}),
});
const says = (m) => { const v = classify(m); return v ? (v.sure ? v.what : "?") : null; };

describe("reading one email", () => {
  it.each([...CASES, ...UNSEEN])("%s: %s", (want, subject, body, o) => expect(says(mail(subject, body, o))).toBe(want));
});

describe("putting a year together", () => {
  it("joins a receipt, an interview and a rejection into one application", () => {
    const { apps } = sortMail([
      mail("Thank you for applying to the Rise Fellowship", "We received your application.", { date: "2026-02-01" }),
      mail("Rise Fellowship interview", "We would like to invite you to an interview.", { date: "2026-03-01", from: "talent@other.org" }),
      mail("Rise Fellowship decision", "We regret to inform you that you were not selected.", { date: "2026-03-21" }),
    ]);
    expect(apps).toHaveLength(1);
    expect(apps[0]).toMatchObject({ result: "no", sure: true, kind: "scholar" });
    expect(apps[0].mails).toHaveLength(3);
    expect(summarise(apps, { sent: 0, replied: 0 }).fastNo).toBe(48);
  });
  it("keeps two programs at one organisation apart", () => {
    const { apps } = sortMail([
      mail("Horizon Scholarship: application received", "Your application was received.", { date: "2026-02-01" }),
      mail("Compass Bootcamp: application received", "Your application was received.", { date: "2026-02-05" }),
    ]);
    expect(apps).toHaveLength(2);
  });
  it("leaves unsure rows out of the totals", () => {
    const { apps } = sortMail([mail("Verify your scholarship account", "Thank you for registering on the scholarship portal.")]);
    expect(apps).toHaveLength(1);
    expect(summarise(apps, { sent: 0, replied: 0 }).applied).toBe(0);
  });
  it("counts cold emails and replies, not support tickets", () => {
    const me = { name: "Ada", email: "ada@gmail.com" };
    const pitch = "Good day, my name is Ada and I am a student in Lagos. I came across your company and would love to partner with you on a workshop for two hundred students this semester. Could we talk for ten minutes next week about it? Thank you.";
    const out = (to, text, thread) => mail("Hello", text, { thread, raw: { sent: true, from: me, to: [{ name: "", email: to }] } });
    const { cold } = sortMail([
      out("tola@firm.com", pitch, "t1"), out("ceo@quiet.com", pitch, "t2"), out("help@bank.com", `Dear Customer Support, ${pitch} My transfer failed.`, "t3"),
      mail("Re: Hello", "Sounds good.", { from: "tola@firm.com", thread: "t1", date: "2026-05-06" }),
    ]);
    expect(cold).toEqual({ sent: 2, replied: 1 });
  });
  it("spots months with almost no email", () => {
    expect(thinMonths([90, 80, 0, 1, 70, 95, 60, 88, 75, 91, 84, 66], new Date("2026-12-30"))).toEqual([2, 3]);
  });
});
