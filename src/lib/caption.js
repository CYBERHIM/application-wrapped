import { num, span } from "./deck.js";

export function caption(s, link) {
  const l = ["My 2026 Application Wrapped is here.", ""];
  if (s.applied) l.push(`I applied to ${num(s.applied)} ${s.applied === 1 ? "thing" : "things"} this year.`);
  if (s.yes) l.push(`${num(s.yes)} said yes.`);
  if (s.next) l.push(`${num(s.next)} took me to the next round.`);
  if (s.no) l.push(`${num(s.no)} said no.`);
  if (s.ghosted) l.push(`${num(s.ghosted)} never replied.`);
  if (s.cold) l.push(`I also sent ${num(s.cold)} cold ${s.cold === 1 ? "email" : "emails"}, and ${num(s.replied)} got a reply.`);
  if (s.fastNo != null) l.push(`My fastest rejection took ${span(s.fastNo)}.`);
  l.push("", "What does your year of applying look like?");
  if (link) l.push("", `Make yours: https://${link}`);
  l.push("", "#ApplicationWrapped");
  return l.join("\n");
}
