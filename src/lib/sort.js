// Turns a year of emails into applications, results and cold emails.
//
// Two rules keep the numbers honest:
//  1. Each sentence is judged on its own, so "if you are selected" never counts as an acceptance.
//  2. Anything short of clear evidence is marked `sure: false`. The page asks about those
//     and leaves them out of the totals until the person says yes.

const DAY = 864e5;
export const GHOST_DAYS = 60;

export const KINDS = { job: "Job or internship", scholar: "Scholarship or fellowship", comp: "Competition or program" };
export const RESULTS = { yes: "Accepted", next: "Next round", no: "Rejected", none: "No answer yet" };

// ---------- what a sentence says ----------
const APPLIED = [
  /thank(s| you)\b.{0,30} for (applying|your (recent |completed )?(application|submission|entry))/,
  /thank(s| you)\b.{0,30} for (submitting|sending|taking the time to (submit|apply|complete)).{0,30}(application|entry|submission|apply)/,
  /(received|receipt of|confirm\w*|acknowledge\w*) your (\w+ ){0,4}(application|submission|entry)\b/,
  /your (\w+ ){0,5}(application|submission|entry)\b.{0,60} (was|has been|is) (now |currently |still )?(successfully )?(received|submitted|sent|recorded|complete|completed|under review|being reviewed)/,
  /application (successfully )?(submitted|received|sent|confirmation|acknowledg)/,
  /you('ve| have)? (successfully |just |now )?(applied (to|for|at)|submitted (your|an) (application|entry))/,
  /we('ve| have)? (got|received) your (application|entry|submission)/,
  /thank(s| you)\b.{0,30} for your interest in (joining|working (at|with|for)|the .{2,60}(role|position|vacancy|internship))/,
];
const NO = [
  /regret to (inform|let|tell|advise)/,
  /(not|n't|unable to|never) (been |be |yet |currently |able to )*(select|selected|shortlist|shortlisted|accept|accepted|admit|admitted|progress|progressed|advance|advanced)\b/,
  /\b(application|candidacy|entry|proposal|submission|you)\b.{0,60}(was|were|is|are|has been|have been) (not successful|unsuccessful|declined|rejected|not approved)/,
  /(not|n't) (been )?successful (on this|at this|this time|in (your|this|securing)|with your)/,
  /(not|n't) (be )?(mov(e|ing)|proceed(ing)?|progress(ing)?|advanc(e|ing)|tak(e|ing)|continu(e|ing)|pursu(e|ing)) (you\b|your |with |forward|further|ahead|to the)/,
  /(move|moving|moved|proceed|proceeding|go|going|gone) (forward |ahead )?with (other|another|different|more|candidates|applicants|a candidate)/,
  /(unable|not able|can ?not|can't|won't|will not) (to )?(be )?(able to )?(offer|offering) you/,
  /(pursue|pursuing|selected|chosen|chose) (other|another|a different) (candidate|applicant)/,
  /(position|role|vacancy) (has|have) (now |already )?been filled/,
  /not (been )?(granted|awarded|given|offered|approved)\b/,
  /(go|going|gone) in (another|a different) direction/,
  /(hired|filled (it|the role|the position)) internally/,
  /won't be (taking|progressing|moving|offering|proceeding|continuing)/,
  /not (be )?(able to )?(inviting|invite|shortlisting|shortlist) you/,
  /decided not to (proceed|move|continue|progress|offer|pursue|take)/,
  /not (be )?(among|one of) (those|the) .{0,30}(chosen|selected|shortlisted|finalists|successful)/,
  /(offered|given|awarded) (the|this) (\w+ ){0,2}(position|role|place|spot|job) to (someone|another|a different)/,
  /(chosen|selected|hired|appointed) (someone|another|a (different )?candidate|other)/,
  /you (will|were|are|did) not (be )?(advance|progress|proceed|move|picked|chosen|considered|make)/,
  /did(n't| not) make (it|the (cut|final|shortlist|list))/,
  /(will|are|have) not (be )?(offer|extend)(ing|ed)? you/,
  /not (be )?(able to )?(consider|considering) your application/,
];
const YES = [
  /(pleased|delighted|happy|thrilled|excited|glad|proud|honou?red) to (inform|let|tell|share|announce|offer|welcome|confirm|invite|officially|extend|award)(?=.*\byou).{0,120}\b(accepted|selected|admitted|awarded|offer|offered|successful|winner|recipient|scholar|a place|a spot|welcome you|to join)/,
  /\b(we|i)( are|'re|'d| would| would like|'d like)?( pleased| delighted| happy| like)?( to)? offer you (a|an|the|admission|employment|this)\b/,
  /(pleased|delighted|happy|proud) to offer you\b/,
  /you('ve| have)? been (\w+ )?(accepted|admitted|awarded|chosen|selected|offered)\b/,
  /you (are|'re) (now )?(a|an|our|one of) (\w+ ){0,3}(fellow|scholar|ambassador|intern|winner|recipient)\b/,
  /you made it\b/,
  /you (are|were) (\w+ )?(accepted|admitted|selected|chosen)\b/,
  /your (\w+ ){0,5}application\b.{0,40} (has been|was|is) (successful|approved|accepted)/,
  /your (\w+ ){0,4}offer\b|\boffer (of (employment|admission|internship|provisional admission)|letter)/,
  /welcome you to (the|our) .{2,80}(program|programme|cohort|fellowship|team|class|internship|bootcamp)/,
  /welcome to the .{2,80}(program|programme|cohort|fellowship|internship|bootcamp)\b/,
  /congratulations.{0,120}\b(accepted|selected|admitted|awarded|offered|you('ve| have)? won|winner)/,
  /you('ve| have)? (won|secured|earned) (a|an|the|first|second|third|1st|2nd|3rd) .{0,60}(prize|place|award|grant|scholarship|position)/,
];
const STAGE = /\b(shortlist(ed)?|interviews?|assessments?|aptitude test|next (stage|round|step|phase)|(second|final|stage|round|phase) (stage|round|phase|two|three|\d|i{2,3})|semi-?finalists?|finalists?)\b/;
const NEXT = [
  /(you|your application) .{0,40}(been |are |were )?(shortlisted|progressed|advanced|moved (on|forward))/,
  /(invite|inviting|invited|invitation|like you|schedule|book|proceed|progress|advance|move|moving|selected|reminder)\b.{0,90}\b(interviews?|assessments?|aptitude test|next (stage|round|step|phase)|(second|final) (stage|round|phase)|stage (2|3|ii|iii|two|three))/,
  /(set up|arrange|book|schedule|invite you (to|for)|love to have) .{0,40}(interview|chat about (the|this|your))/,
  /(please|kindly) (complete|take|do) (the|this|your|our) .{0,40}(assessment|aptitude test|coding (test|challenge)|case study)/,
  /find .{0,20}(minutes|time) for .{0,20}interview/,
  /your .{0,40}interview .{0,50}(is|has been) (booked|scheduled|confirmed|in )/,
  /you('re| are)? (now )?(a |an )?(semi-?)?finalists?/,
];
// "If you are selected", "only shortlisted candidates", "successful applicants will"
const HYPOTHETICAL = /(?<!among )(?<!one of )\bthose (who are |who |that are )?(shortlisted|selected|successful|chosen)\b|\b(if|once|when|should you|whether|unless|until|in the event|in case)\b|\bonly\b.{0,40}(shortlisted|successful|selected)|\b(shortlisted|successful|selected|accepted) (candidates?|applicants?|students?|participants?|fellows?|scholars?)\b|\b(applicants|candidates|those|students|people|anyone) (who|that) /;
const ABOUT = /\b(appl(y|ied|ying|icants?|ications?)|candida(tes?|cy)|position|role|scholarships?|fellowships?|internships?|interns?|cohort|programmes?|programs?|competition|hackathon|pitch|grant|submission|bootcamp|entry|admission|ambassador|volunteer(ing)?|recruit(ment|ing)|vacancy|stage|scholars?|conference|accelerator|award|admitted|academy|bursary|mentorship|trainee|interview|intake)\b/;

// ---------- emails that look like news but aren't ----------
const NOISE_SUBJECT = /\b(loan|loan application|passport|parcel|delivery|statement|credit card|visa|bank account|refund|order|payment|receipt|invoice|overdraft|password|otp|verification code|login|log-in|sign-in|security alert|ticket|webinar|newsletter|digest|course registration|debit|credit alert|transfer|birthday)\b/;
const PROMO_SUBJECT = /apply (now|today|here|before|by)\b|applications? (are |is )?(now |still )?(open|opening|closing|closes?)\b|call for (applications|entries|submissions)|last chance|deadline (extended|approaching|moved)|don't miss|job alerts?|jobs? (for you|you may)|new jobs|recommended (jobs|for you)|opportunit(y|ies) (alert|this week|roundup)|(is|are) hiring|complete your application|finish your application|incomplete application|not getting|how to|tips/;
const CALENDAR = /^(updated )?invitation( from an unknown sender)?:|^(accepted|declined|canceled event|new response|notes|your meeting recap|spreadsheet shared|document shared|folder shared|item shared|invitation to (respond|edit|view))\b/;
const SYSTEM_SENDER = /calendar-noreply|drive-shares|mailer-daemon|postmaster|fireflies|read\.ai|gemini-notes|luma-mail|facebookmail|mail\.instagram|jobalerts|accounts\.google|googleplay/;
const DONE = /(congratulations|congrats|well done|pleased|proud).{0,140}(complet(ed|ing|ion)(?! (of )?(your|the) (\w+ ){0,2}(interview|application|submission|assessment|form))|graduat(ed|ing|ion)|passed your)|certificate of (completion|participation)/;
const PERSONAL = /\byour (\w+ ){0,3}(application|candidacy|interview|proposal|entry|nomination|submission to)\b|\b(so many|other|strong|great) (\w+ )?(candidates|applicants)\b|\b(offer|invite|consider(ed)?|select(ed)?|interview(ing)?) you\b/;
const TOPIC = /\b(applicants?|application|applying|candidates?|candidacy|internship|trainee|scholarship|bursary|fellowship|vacancy|role|cohort|recruiter|admissions?|admitted|competition|hackathon|bootcamp|grant|mentorship|accelerator|ambassador|interview)\b/;
const BAD = /\b(unfortunately|regret|sadly|sorry|afraid|unsuccessful|declined|rejected|closing the process)\b|\b(not|n't|unable to) (\w+ ){0,3}(offer|qualify|supported?|selected?|successful|accepted?|progress|proceed|inviting|receive|score|continue|chosen)\b|\b(other|another) (applicants?|candidates?)\b/;
const GOOD = /\b(congratulations|congrats|well done|great news|offer(ed)?|awarded|admitted|accepted|first place|second place|third place|won|winner|welcome to|will receive)\b/;
const MASS = /^.{0,120}?\b(hi|hello|dear|hey) (everyone|all|community|friends|folks|team|members|subscribers?)\b|^\[/;
const COURSE_HOST = /coursera|udemy|edx\.org|datacamp|codecademy|credly|linkedin|freecodecamp|hackerrank|tryhackme|sololearn|duolingo/;

// ---------- weaker signals: ask, don't count ----------
const STARTED = /(verify|confirm) your .{0,50}(account|email)|initiat(ed|ing) your application|(portal|applicant) account (has been )?(created|approved)|finish creating your .{0,20}account|started your application/;
const STARTED_ABOUT = /scholar|fellowship|application|applicant|admission|internship|career|grant|bootcamp/;
const FORM = /^thanks for filling out (this form: )?|^(your response to|form response|response recorded)/;
const RENEWAL = /renew(al|ed|ing)?\b|administrative year|continuing (student|scholar)|returning (scholar|student)/;
const MY_STATUS = /(status of|regarding|about|update on|follow(ing)?[- ]up on) my (\w+ ){0,3}application|my application (for|to) /;
const MY_INTERVIEW = /(thank you for|confirm\w*).{0,60}(invitation to|my|the) .{0,30}interview/;
const APPLY_SUBJECT = /\bappl(y|ication|ying)\b|expression of interest|^(re: *)?(cv|resume)\b|letter of (intent|motivation)/;
const OUTREACH = /reach(ing)? out|my name is|i('m| am) (an? |currently |the )|came across|introduce myself|would love|i('d| would) like to|partner(ship)?|collaborat|sponsor|internship|mentor/;
const SUPPORT = /customer (care|support|service)|support team|complaint|refund|failed transfer|debited|transaction|otp\b|token|dispute|my account/;

const any = (list, s) => list.some((re) => re.test(s));
const clean = (s) => s.toLowerCase().replace(/[\u2018\u2019]/g, "'").replace(/[*_|]/g, " ").replace(/\s+/g, " ").trim();
const sentences = (s) => s.replace(/\b(Mr|Mrs|Ms|Dr|Prof|Inc|Ltd|e\.g|i\.e|vs)\./gi, "$1").split(/(?<=[.!?])\s+|\n+/).map((x) => x.trim()).filter(Boolean);

/**
 * What one received email says.
 * @returns {{what:"yes"|"no"|"next"|"applied"|"started", sure:boolean, why:string}|null}
 */
export function classify(m) {
  const subject = clean(m.subject), sender = m.from.email;
  if (/^fwd?:/.test(subject)) return null; // someone else's news
  if (CALENDAR.test(subject) || SYSTEM_SENDER.test(sender)) return null;
  const text = m.text.slice(0, 3500), low = clean(`${subject}. ${text}`);
  if (FORM.test(subject)) return { what: "applied", sure: false, why: "You filled in a form. Was it an application?" };
  if (STARTED.test(low.slice(0, 600)) && STARTED_ABOUT.test(low.slice(0, 600))) {
    return { what: "started", sure: false, why: "You opened an account or started a form. Did you finish applying?" };
  }
  if (/\b(loan|passport|credit card|visa|insurance)\b/.test(subject)) return null;
  if (NOISE_SUBJECT.test(subject) && !/application|offer letter/.test(subject)) return null;

  // subject and body sentences, each judged alone
  const parts = [subject, ...sentences(text).slice(0, 40).map(clean)];
  // remember where each kind of news first appears: the earliest one is the point of the email
  const at = { no: 99, yes: 99, next: 99, applied: 99 };
  const hit = (k, i) => { if (i < at[k]) at[k] = i; };
  parts.forEach((s, i) => {
    if (any(APPLIED, s)) hit("applied", i);
    if (HYPOTHETICAL.test(s)) return;
    const near = `${parts[i - 1] || ""} ${s}`; // "Unfortunately, ..." can sit in the sentence before
    if (any(NO, s)) hit("no", i);
    else if (any(NEXT, s)) hit("next", i);
    else if (any(YES, s)) hit(STAGE.test(s) ? "next" : "yes", i);
    else if (/unfortunately/.test(near) && /(your application|you )/.test(s) && /\b(not|unable|other|cannot|won't)\b/.test(s) && !/attach|link|reply/.test(s)) hit("no", i);
  });
  const found = Object.fromEntries(Object.entries(at).map(([k, i]) => [k, i < 99]));
  const about = ABOUT.test(low);
  if (!about) return null;
  if (PROMO_SUBJECT.test(subject) && !found.applied) return null;

  const mass = MASS.test(low);
  if (mass && !found.no && !found.yes && !found.next) return null;
  const finished = DONE.test(low.slice(0, 700)) && !/next (stage|round)|interview/.test(low.slice(0, 700));
  if (finished) {
    return COURSE_HOST.test(sender) ? null : { what: "yes", sure: false, finished: true, why: "You finished this program. Did you apply to get in this year?" };
  }
  if (found.no && at.no < Math.min(at.yes, at.next)) return mass ? { what: "no", sure: false, why: "It went to a group. Was it about you?" } : { what: "no", sure: true, why: "It says you weren't chosen." };
  // the subject says "thank you for applying": the rest explains what happens later
  if (at.applied === 0 && at.yes > 0 && at.next > 0 && at.no > 0) return { what: "applied", sure: true, why: "It confirms your application." };
  if (mass) return { what: found.next && at.next < at.yes ? "next" : "yes", sure: false, why: "It went to a group. Was it about you?" };
  if (found.next && at.next <= at.yes) return { what: "next", sure: true, why: "It moves you to another round." };
  // "Congratulations, your application was submitted" is only a receipt
  if (found.yes && !(found.applied && !any(YES, subject) && /submitted|received|under review|being reviewed/.test(low.slice(0, 400)))) {
    if (RENEWAL.test(low)) return { what: "yes", sure: false, why: "This looks like a renewal. Count it as a new application?" };
    if (m.bulk && !/\b(you|your)\b/.test(subject) && !/congratulations|decision|outcome|offer/.test(subject)) {
      if (!/\b(you|your)\b/.test(parts[at.yes])) return null; // a story about other people
      return { what: "yes", sure: false, why: "It may be a mailing list. Did you get this one?" };
    }
    return { what: "yes", sure: true, why: "It says you got in." };
  }
  if (found.applied) return { what: "applied", sure: true, why: "It confirms your application." };
  // Safety net: about their own application, but not in words we're sure of. Ask, with a suggested answer.
  const top = low.slice(0, 700);
  if (!m.bulk && !m.auto && !mass && !COURSE_HOST.test(sender) && /\byou(r|'re|'ve)?\b/.test(top) && TOPIC.test(top)) {
    const lead = parts.slice(0, 8).filter((s) => !HYPOTHETICAL.test(s)).join(" ");
    const guess = BAD.test(lead) ? "no" : STAGE.test(lead) ? "next" : GOOD.test(lead) ? "yes" : PERSONAL.test(top) ? "applied" : null;
    if (guess) return { what: guess, sure: false, why: { no: "It reads like a rejection. Is that right?", next: "It mentions an interview or another round. Was this yours?", yes: "It reads like good news. Did you get in?", applied: "It's about an application. Was it yours?" }[guess] };
  }
  return null;
}

// ---------- naming ----------
const THING = "Program(?:me)?|Scholarship(?: Scheme)?|Fellowship|Internship|Cohort|Bootcamp|Hackathon|Conference|Competition|Challenge|Grant|Awards?|Accelerator|Summit|Academy|Initiative|Society";
const NAMED = new RegExp(`((?:The )?(?:[A-Z0-9][\\w&'.-]*,? (?:(?:of|for|and|in|the|&) )?){1,6}(?:${THING}))\\b`, "g");
const FILLER = /\b(alumni|programs|institute|initiative|the|your|our|a|an|for|to|at|with|of|and|in|on|stage|round|final|interview|invitation|application|applications|applying|received|reminder|re|update|welcome|congratulations|dear|applicant|student|undergraduate|volunteer|online|national|official|summer|winter|20\d\d(\/\d\d)?|thank|you|this|video|submission)\b/gi;
const GENERIC = /^(student offer|offers?|no-?reply|do-?not-?reply|careers?|jobs?|recruit(ing|ment|er)?|hr|talent( acquisition)?|admissions?|applications?|team|info|support|notifications?|hello|contact|google forms|forms response receipts|linkedin|indeed|greenhouse|lever|workday|workable|smartrecruiters|ashby|submittable|airtable|typeform|jobberman|gmail|programs?)$/i;
const HOSTS = /greenhouse|lever\.co|workday|workable|smartrecruiters|ashbyhq|icims|taleo|jobvite|bamboohr|breezy|submittable|airtable|typeform|jotform|google|gmail|yahoo|outlook|hotmail|linkedin|indeed|jobberman|recruitee|teamtailor|successfactors|mailchimp|sendgrid|smapply|formstack|proton|hireflix/i;
const TAIL = /\s*\b(recruiting|recruitment|careers?|jobs|talent( acquisition)?|hiring|admissions?|hr|human resources|applications?|notifications?|no-?reply|team|via .*)\b\s*/gi;

function programOf(m) {
  const calm = (s) => s.replace(/\b[A-Z]{4,}\b/g, (w) => w[0] + w.slice(1).toLowerCase()); // SHOUTED NAMES
  const subject = m.subject.replace(/^((re|fwd?): *)+/i, "");
  for (const src of [calm(subject), calm(m.text.slice(0, 700))]) {
    for (const hit of src.replace(/[*_|]/g, " ").replace(/\s+/g, " ").matchAll(NAMED)) {
      const name = hit[1].replace(/^(?:(?:Your|Dear|Hello|Hi|Re|Thank|You|For|To|Application|Welcome|Congratulations|Confirmation|Interview|Invitation|On|At|In|From|Reminder|Schedule|Submitted|Received|Update|Join|Our|This|We|I|It|And|Official|Stage|Final|Verify|-|–)[,:!.]* )+/g, "").replace(/^(the|for|of|to) /i, "").trim();
      const core = name.replace(new RegExp(`\\b(?:${THING})\\b`, "gi"), "").replace(FILLER, "").replace(/[^\p{L}\p{N}]/gu, "");
      if (core.length >= 3) return name.slice(0, 60);
    }
  }
  return "";
}
function orgOf(m) {
  const s = m.subject, [local = "", host = ""] = m.from.email.split("@");
  const grab = /application was sent to (.+)$/i.exec(s) || /(?:applying|application|applied) (?:to|with|at) (?:the )?([A-Z0-9][^,.!|:–]{1,60})/.exec(s)
    || /(?:applying|application|applied) (?:to|with|at) (?:the )?([A-Z][\w&' ]{1,50}?)(?=[.,!]| for | has | was | and )/.exec(m.text.slice(0, 1200));
  const nm = m.from.name.replace(/^.* (?:from|at|@) /i, "").replace(TAIL, " ").replace(/[^\p{L}\p{N}&.' -]/gu, " ").replace(/\s+/g, " ").replace(/ [-–]$/, "").trim();
  const person = nm.includes(" ") && !HOSTS.test(host) && nm.toLowerCase().split(" ").every((w) => local.includes(w)); // tola.ade@org.com
  if (nm && !person && !GENERIC.test(nm) && !/@/.test(nm) && (!HOSTS.test(host) || /\bvia\b/i.test(m.from.name))) return nm;
  if (grab) return grab[1].trim().split(/ (?:for|has|was|is|as) /)[0].slice(0, 50);
  if (nm && !person && !GENERIC.test(nm)) return nm;
  const p = host.split(".").filter((x) => x && !/^(www|mail\d*|email|e|mg|em\d*|com|org|net|edu|ng|co|uk|io|africa|gov|info|careers|jobs|notifications?)$/.test(x));
  if (p.length && !HOSTS.test(host)) return p.at(-1).replace(/^\w/, (c) => c.toUpperCase());
  return s.replace(/^((re|fwd?): *)+/i, "").slice(0, 50) || "Unknown";
}
const key = (s) => s.toLowerCase().replace(new RegExp(`\\b(the|inc|ltd|limited|plc|foundation|africa|nigeria|scheme|20\\d\\d(/\\d\\d)?|\\d+(\\.0)?|${THING})\\b`, "gi"), "").replace(FILLER, "").replace(/[^\p{L}\p{N}]/gu, "");
const same = (a, b) => a.length > 2 && b.length > 2 && (a === b || (a.length > 4 && b.length > 4 && (a.includes(b) || b.includes(a))));

const KIND_WORDS = {
  scholar: /scholar|fellow|bursar|tuition|financial aid|degree|admission/g,
  comp: /competition|hackathon|\bctf\b|pitch|grant\b|accelerator|incubator|bootcamp|cohort|challenge|award|programme|program\b|ambassador|volunteer|conference|summit|society/g,
  job: /\bjob\b|intern(ship)?\b|\brole\b|position|vacanc|recruit|hiring|career|engineer|analyst|talent|employment|candidate|developer|assistant|officer/g,
};
function kindOf(head, text) {
  const n = (re, s) => (s.match(re) || []).length;
  let best = "comp", top = 0;
  for (const k of ["scholar", "comp", "job"]) {
    const v = n(KIND_WORDS[k], head) * 5 + Math.min(6, n(KIND_WORDS[k], text.slice(0, 1800)));
    if (v > top) { top = v; best = k; }
  }
  return best;
}

// ---------- the year ----------
export function sortMail(mails) {
  mails = [...mails].sort((a, b) => a.date - b.date);
  const tally = new Map(); // whose mailbox is it?
  for (const m of mails) if (m.sent) tally.set(m.from.email, (tally.get(m.from.email) || 0) + 1);
  if (!tally.size) for (const m of mails) if (m.delivered) tally.set(m.delivered, (tally.get(m.delivered) || 0) + 1);
  const most = Math.max(0, ...tally.values());
  const me = new Set([...tally].filter(([, n]) => n >= most * 0.05).map(([e]) => e));

  const apps = [], cold = [], known = new Set();
  const open = (m, name, org, v) => {
    const a = {
      id: `a${apps.length + 1}`, name, kind: kindOf(clean(`${m.subject} ${m.sent ? "" : m.from.name} ${name}`), clean(m.text)),
      date: m.date, result: "none", resultDate: null, sure: v.sure, why: v.why, noStart: false, mails: [],
      _k: [key(name), key(org)].filter((k) => k.length > 2), _threads: new Set(), _from: new Set(), _to: m.sent ? m.to[0]?.email : "",
    };
    apps.push(a);
    return a;
  };
  const note = (a, m, v) => {
    if (m.thread) a._threads.add(m.thread);
    if (!m.sent) a._from.add(m.from.email);
    a.mails.push({ subject: m.subject || "(no subject)", from: m.sent ? "You" : m.from.name || m.from.email, date: m.date, why: v.why });
  };
  const find = (m, name, org) => {
    const prog = key(name), who = key(org);
    const byThread = apps.filter((a) => m.thread && a._threads.has(m.thread));
    if (byThread.length) return byThread;
    const byName = apps.filter((a) => a._k.some((k) => same(k, prog)));
    if (byName.length) return byName;
    return apps.filter((a) => a._k.some((k) => same(k, who)) || (a._to && a._to === m.from.email));
  };

  for (const m of mails) {
    if (m.sent || me.has(m.from.email)) {
      const to = m.to.filter((t) => !me.has(t.email)), low = clean(`${m.subject}. ${m.text}`), subject = clean(m.subject);
      const reply = /^(re|fwd?|fw):/.test(subject) || m.refs.trim();
      if (to.length && !m.auto && !SUPPORT.test(low)) {
        const org = to[0].name && !/@/.test(to[0].name) ? to[0].name : orgOf({ ...m, from: to[0] });
        const status = MY_STATUS.test(low), interview = MY_INTERVIEW.test(low);
        if (status || interview) {
          const name = programOf(m) || org, pool = find(m, name, org);
          const v = { sure: false, why: interview ? "You wrote to confirm an interview. Did you apply here?" : "You wrote to ask about this application." };
          const a = pool.at(-1) || open(m, name, org, v);
          note(a, m, v);
          if (interview && a.result === "none") { a.result = "next"; a.resultDate = m.date; }
        } else if (!reply && to.length <= 2 && !known.has(to[0].email)) {
          if (APPLY_SUBJECT.test(subject)) {
            const v = { sure: true, why: "You applied by email." };
            note(open(m, programOf(m) || org, org, v), m, v);
          } else if (m.text.split(" ").length >= 35 && OUTREACH.test(low) && !cold.some((c) => c.to === to[0].email)) {
            cold.push({ to: to[0].email, id: m.id, thread: m.thread, replied: false });
          }
        }
      }
      to.forEach((t) => known.add(t.email));
      continue;
    }
    if (!m.auto && !SYSTEM_SENDER.test(m.from.email)) {
      const c = cold.find((c) => !c.replied && (c.to === m.from.email || (c.thread && c.thread === m.thread) || (c.id && m.refs.includes(c.id))));
      if (c) c.replied = true;
    }
    known.add(m.from.email);

    const v = classify(m);
    if (!v) continue;
    const org = orgOf(m), name = FORM.test(clean(m.subject)) ? m.subject.replace(/^.*?form:? */i, "").slice(0, 60) || org : programOf(m) || org;
    const pool = find(m, name, org);
    if (!v.sure) {
      // a vague follow-up to something we already know about adds nothing to ask
      const known = [...pool, ...apps.filter((a) => a._from.has(m.from.email) && !FORM.test(clean(m.subject)))].find((a) => a.sure && Math.abs(m.date - a.date) < 200 * DAY);
      if (known) { note(known, m, { why: "Related email." }); continue; }
    }
    if (v.what === "started" || v.what === "applied") {
      // two receipts for one application arrive close together; much later is a new one
      // and so is one for a differently named program at the same organisation
      const prog = key(programOf(m));
      const twin = pool.find((a) => m.date - a.date < 45 * DAY && (!prog || !a._k[0] || same(a._k[0], prog) || !programOf(m)));
      if (!twin) { note(open(m, name, org, v), m, v); continue; }
      note(twin, m, v);
      if (v.sure && !twin.sure) { twin.sure = true; twin.why = v.why; }
      continue;
    }
    if (v.finished && pool.some((a) => a.result === "yes")) continue;
    const live = pool.filter((a) => a.result === "none" || a.result === "next");
    let a = (live.length ? live : pool).at(-1);
    if (!a) { a = open(m, name, org, v); a.noStart = true; }
    note(a, m, v);
    if (v.sure && !a.sure) { a.sure = true; a.why = v.why; }
    if (v.what === "next" && (a.result === "yes" || a.result === "no")) continue;
    a.result = v.what;
    a.resultDate = m.date;
  }
  const months = new Array(12).fill(0);
  mails.forEach((m) => months[m.date.getMonth()]++);
  return {
    apps: apps.map(({ _k, _threads, _from, _to, ...a }) => a),
    cold: { sent: cold.length, replied: cold.filter((c) => c.replied).length },
    months,
  };
}

/** Months with next to no email: applications from then can't be found. */
export function thinMonths(months, now = new Date()) {
  const last = now.getFullYear() > 2026 ? 11 : now.getMonth();
  const seen = months.slice(0, last + 1), typical = [...seen].sort((a, b) => a - b)[Math.floor(seen.length * 0.75)] || 0;
  return seen.map((n, i) => (n < 5 || n < typical * 0.08 ? i : -1)).filter((i) => i >= 0);
}

/** The numbers on the cards. Unsure rows are left out until someone confirms them. */
export function summarise(all, cold, now = Date.now()) {
  const apps = all.filter((a) => a.sure);
  const n = (r) => apps.filter((a) => a.result === r).length;
  const none = apps.filter((a) => a.result === "none");
  const ghosted = none.filter((a) => now - a.date > GHOST_DAYS * DAY).length;
  const monthly = new Array(12).fill(0);
  apps.forEach((a) => monthly[a.date.getMonth()]++);
  const waits = (r) => apps.filter((a) => a.result === r && a.resultDate && !a.noStart && a.resultDate > a.date).map((a) => (a.resultDate - a.date) / DAY);
  const min = (l) => (l.length ? Math.min(...l) : null);
  const k = (x) => apps.filter((a) => a.kind === x).length;
  return {
    applied: apps.length, yes: n("yes"), next: n("next"), no: n("no"), ghosted, waiting: none.length - ghosted,
    job: k("job"), scholar: k("scholar"), comp: k("comp"), monthly: apps.length ? monthly : null,
    fastNo: min(waits("no")), fastYes: min(waits("yes")), cold: cold.sent, replied: cold.replied,
  };
}
