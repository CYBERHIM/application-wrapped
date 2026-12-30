import { expect, it } from "vitest";
import { classify } from "../src/lib/sort.js";
import { HOLDOUT } from "./holdout.js";

// Being asked is fine. Being told something false is the failure that matters.
it("does not claim false results on harder wording", () => {
  const n = { right: 0, asked: 0, missed: 0 }, wrong = [];
  HOLDOUT.forEach(([want, subject, text, o = {}], i) => {
    const v = classify({ id: String(i), date: new Date(), subject, text, from: { name: "", email: "desk@example.org" }, to: [], bulk: !!o.bulk, auto: false });
    const got = v ? (v.sure ? v.what : "?") : null;
    if (got === want) n.right++;
    else if (got === "?") n.asked++;
    else if (got === null) { n.missed++; console.log("missed", subject); }
    else wrong.push(`${subject}: wanted ${want}, got ${got}`);
  });
  console.log(n, wrong);
  expect(wrong).toEqual([]);
  expect(n.missed).toBeLessThanOrEqual(2);
});
