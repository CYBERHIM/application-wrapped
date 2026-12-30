// Reads a Gmail export (Google Takeout .zip or .mbox) in the browser, as a stream,
// so a mailbox of several gigabytes never has to fit in memory.

const KEEP = 160_000; // characters kept per email: headers and text come before attachments
const latin1 = new TextDecoder("latin1");

// ---------- zip ----------
// Takeout zips can pass 4 GB, so zip64 fields are read too.
async function zipEntries(file) {
  const tailLen = Math.min(file.size, 66_000);
  const tailAt = file.size - tailLen;
  const tail = new DataView(await file.slice(tailAt).arrayBuffer());
  let e = -1;
  for (let i = tail.byteLength - 22; i >= 0; i--) if (tail.getUint32(i, true) === 0x06054b50) { e = i; break; }
  if (e < 0) throw new Error("That zip looks incomplete. Download it from Google Takeout again.");
  let size = tail.getUint32(e + 12, true), at = tail.getUint32(e + 16, true);
  if (at === 0xffffffff || size === 0xffffffff) {
    const p = Number(tail.getBigUint64(e - 20 + 8, true));
    const z = new DataView(await file.slice(p, p + 56).arrayBuffer());
    size = Number(z.getBigUint64(40, true));
    at = Number(z.getBigUint64(48, true));
  }
  const d = new DataView(await file.slice(at, at + size).arrayBuffer());
  const out = [];
  for (let i = 0; i + 46 <= d.byteLength && d.getUint32(i, true) === 0x02014b50;) {
    const method = d.getUint16(i + 10, true);
    let csize = d.getUint32(i + 20, true), usize = d.getUint32(i + 24, true), off = d.getUint32(i + 42, true);
    const nl = d.getUint16(i + 28, true), xl = d.getUint16(i + 30, true), cl = d.getUint16(i + 32, true);
    const name = new TextDecoder().decode(new Uint8Array(d.buffer, i + 46, nl));
    for (let x = i + 46 + nl; x < i + 46 + nl + xl;) {
      const id = d.getUint16(x, true), len = d.getUint16(x + 2, true);
      if (id === 1) {
        let q = x + 4;
        if (usize === 0xffffffff) { usize = Number(d.getBigUint64(q, true)); q += 8; }
        if (csize === 0xffffffff) { csize = Number(d.getBigUint64(q, true)); q += 8; }
        if (off === 0xffffffff) off = Number(d.getBigUint64(q, true));
      }
      x += 4 + len;
    }
    out.push({ name, method, csize, usize, off });
    i += 46 + nl + xl + cl;
  }
  return out;
}

async function entryStream(file, en) {
  const h = new DataView(await file.slice(en.off, en.off + 30).arrayBuffer());
  const start = en.off + 30 + h.getUint16(26, true) + h.getUint16(28, true);
  const raw = file.slice(start, start + en.csize).stream();
  if (en.method === 0) return raw;
  if (en.method === 8) return raw.pipeThrough(new DecompressionStream("deflate-raw"));
  throw new Error("This zip uses a format the browser can't open. Unzip it and choose the .mbox file.");
}

// ---------- mbox ----------
const SEP = /^From \S+ +(?:Mon|Tue|Wed|Thu|Fri|Sat|Sun) /;

async function readMbox(stream, onMessage, onBytes) {
  const reader = stream.getReader();
  let buf = "\n", cur = null, sincePause = 0;
  const push = (s) => { if (cur !== null && cur.length < KEEP) cur += s.slice(0, KEEP - cur.length); };
  for (;;) {
    const { done, value } = await reader.read();
    if (value) {
      buf += latin1.decode(value);
      onBytes(value.length);
      sincePause += value.length;
    }
    let from = 0;
    for (;;) {
      const i = buf.indexOf("\nFrom ", from);
      if (i < 0 || (!done && i + 160 > buf.length)) break;
      if (!SEP.test(buf.slice(i + 1, i + 160))) { push(buf.slice(from, i + 6)); from = i + 6; continue; }
      push(buf.slice(from, i));
      if (cur) onMessage(cur);
      cur = "";
      const nl = buf.indexOf("\n", i + 1);
      from = nl < 0 ? buf.length : nl + 1;
    }
    if (done) { push(buf.slice(from)); if (cur) onMessage(cur); return; }
    // hold back the end of the chunk in case a separator is split across chunks
    const keepFrom = Math.max(from, buf.length - 160);
    push(buf.slice(from, keepFrom));
    buf = buf.slice(keepFrom);
    if (sincePause > 6e6) { sincePause = 0; await new Promise((r) => setTimeout(r)); }
  }
}

// ---------- one email ----------
const bytesOf = (s) => Uint8Array.from(s, (c) => c.charCodeAt(0));
function charset(bytes, cs) {
  try { return new TextDecoder(cs || "utf-8").decode(bytes); } catch { return new TextDecoder().decode(bytes); }
}
const b64 = (s) => {
  s = s.replace(/[^A-Za-z0-9+/]/g, "");
  if (s.length % 4 === 1) s = s.slice(0, -1);
  try { return atob(s); } catch { return ""; }
};
const qp = (s) => s.replace(/=[ \t]*\r?\n/g, "").replace(/=([0-9A-Fa-f]{2})/g, (_, h) => String.fromCharCode(parseInt(h, 16)));

function words(s) { // RFC 2047 encoded words in headers
  if (!s.includes("=?")) return charset(bytesOf(s));
  return s.replace(/\?=\s+=\?/g, "?==?").replace(/=\?([^?]+)\?([bq])\?([^?]*)\?=/gi, (_, cs, enc, t) =>
    charset(bytesOf(/b/i.test(enc) ? b64(t) : qp(t.replace(/_/g, " "))), cs.split("*")[0]));
}

function headersOf(text) {
  const h = {};
  for (const line of text.replace(/\r?\n[ \t]+/g, " ").split(/\r?\n/)) {
    const c = line.indexOf(":");
    if (c > 0) { const k = line.slice(0, c).toLowerCase(); if (!(k in h)) h[k] = line.slice(c + 1).trim(); }
  }
  return h;
}

function split(raw) {
  const m = /\r?\n\r?\n/.exec(raw);
  return m ? [raw.slice(0, m.index), raw.slice(m.index + m[0].length)] : [raw, ""];
}

const ENT = { nbsp: " ", amp: "&", lt: "<", gt: ">", quot: '"', apos: "'", rsquo: "'", lsquo: "'", ndash: "-", mdash: "-" };
const stripHtml = (s) => s
  .replace(/<(style|script|head|title)[\s\S]*?(<\/\1>|$)/gi, " ").replace(/<!--[\s\S]*?-->/g, " ")
  .replace(/<br\s*\/?>|<\/(p|div|tr|li|h\d)>/gi, "\n").replace(/<[^>]*>/g, " ")
  .replace(/&#(x?)([0-9a-f]+);/gi, (_, x, n) => { const c = parseInt(n, x ? 16 : 10); return c > 0 && c < 0x110000 ? String.fromCodePoint(c) : " "; })
  .replace(/&(\w+);/g, (m, n) => ENT[n] ?? " ");

function bodyOf(h, body, depth = 0) {
  const type = h["content-type"] || "text/plain";
  if (/^multipart\//i.test(type) && depth < 6) {
    const b = /boundary="?([^";]+)"?/i.exec(type)?.[1]?.trim();
    if (!b) return "";
    let html = "";
    for (const part of body.split("--" + b).slice(1)) {
      if (part.startsWith("--")) break;
      const [ph, pb] = split(part.replace(/^[ \t]*\r?\n/, ""));
      const hh = headersOf(ph);
      const t = bodyOf(hh, pb, depth + 1);
      if (!t.trim()) continue;
      if (/text\/html/i.test(hh["content-type"] || "")) html ||= t;
      else return t;
    }
    return html;
  }
  if (!/^text\/(plain|html)/i.test(type) || /attachment/i.test(h["content-disposition"] || "")) return "";
  const enc = (h["content-transfer-encoding"] || "").toLowerCase();
  const bin = enc.includes("base64") ? b64(body) : enc.includes("quoted") ? qp(body) : body;
  const text = charset(bytesOf(bin), /charset="?([^";\s]+)/i.exec(type)?.[1]);
  return /text\/html/i.test(type) ? stripHtml(text) : text;
}

export function addresses(s = "") {
  return [...s.matchAll(/(?:"?([^"<>,]*)"?\s*)<([^<>\s]+@[^<>\s]+)>|([^\s<>,;"]+@[^\s<>,;"]+)/g)]
    .map((m) => ({ name: (m[1] || "").trim(), email: (m[2] || m[3]).toLowerCase() }));
}

export function parseEmail(raw, year) {
  const [ht, body] = split(raw);
  const h = headersOf(ht);
  const date = new Date(h.date || NaN);
  if (isNaN(date) || (year && date.getFullYear() !== year)) return null;
  const labels = words(h["x-gmail-labels"] || "");
  // Trash is kept on purpose: people delete rejections, and they still count.
  if (/\b(Spam|Drafts?|Chat)\b/i.test(labels)) return null;
  const text = bodyOf(h, body)
    .replace(/\r/g, "")
    .split(/\n\s*(?:On .{5,120}wrote:|-{3,}\s*(?:Original|Forwarded) )/)[0] // drop quoted replies
    .replace(/^>.*$/gm, "").replace(/[\u2018\u2019]/g, "'").replace(/\s+/g, " ").trim().slice(0, 8000);
  return {
    date, text, labels,
    id: h["message-id"] || "", thread: h["x-gm-thrid"] || "",
    refs: `${h["in-reply-to"] || ""} ${h.references || ""}`,
    from: addresses(words(h.from || ""))[0] || { name: "", email: "" },
    to: addresses(words(`${h.to || ""}, ${h.cc || ""}`)),
    delivered: (h["delivered-to"] || "").toLowerCase(),
    subject: words(h.subject || "").replace(/[\u2018\u2019]/g, "'").replace(/\s+/g, " ").trim(),
    sent: /\bSent\b/i.test(labels),
    bulk: "list-unsubscribe" in h || /bulk|list/i.test(h.precedence || ""),
    auto: /auto-(replied|generated)/i.test(h["auto-submitted"] || "") || "x-autoreply" in h,
  };
}

export async function readMailbox(files, year, onProgress) {
  const jobs = [];
  for (const f of files) {
    const sig = new Uint8Array(await f.slice(0, 5).arrayBuffer());
    if (sig[0] === 0x50 && sig[1] === 0x4b) {
      const all = await zipEntries(f);
      const boxes = all.filter((e) => /\.mbox$/i.test(e.name) && e.usize > 0);
      for (const e of boxes) jobs.push({ size: e.usize, open: () => entryStream(f, e) });
    } else if (latin1.decode(sig) === "From ") jobs.push({ size: f.size, open: async () => f.stream() });
  }
  if (!jobs.length) throw new Error("No emails found in that file. Choose the .zip or .mbox that Google Takeout gave you, with Mail ticked.");
  const total = jobs.reduce((s, j) => s + j.size, 0) || 1;
  const seen = new Set(), mails = [];
  let read = 0, count = 0;
  for (const j of jobs) {
    await readMbox(await j.open(), (raw) => {
      count++;
      const m = parseEmail(raw, year);
      if (!m || (m.id && seen.has(m.id))) return; // the same email can sit in two label files
      if (m.id) seen.add(m.id);
      mails.push(m);
    }, (n) => { read += n; onProgress?.(Math.min(1, read / total), count); });
  }
  return { mails, count };
}
