import { useEffect, useState } from "react";
import { burst } from "../lib/burst.js";
import Dance from "./Dance.jsx";
import { siteLink } from "../App.jsx";
import { caption } from "../lib/caption.js";
import { drawDeckAt, drawPoster, drawSlide, H, SLIDE_SECONDS, W } from "../lib/deck.js";

const FORMATS = [
  ["pdf", "Carousel", "PDF. Best for LinkedIn"],
  ["mp4", "Video", "MP4. Status and stories"],
  ["png", "One image", "Everything on one card"],
  ["gif", "GIF", "Moves, and works in chats"],
];

async function make(kind, deck, onP) {
  const at = (c, i, t) => drawSlide(c, i, deck, t), n = deck.slides.length;
  const ex = await import("../lib/export.js");
  if (kind === "pdf") return { blob: await ex.makePdf(at, n, onP), ext: "pdf" };
  if (kind === "png") return { blob: await ex.makePng((c) => drawPoster(c, deck, 3)), ext: "png" };
  if (kind === "gif") return { blob: await ex.makeDeckGif(at, n, onP), ext: "gif" };
  return (await import("../lib/video.js")).makeVideo((c, t) => drawDeckAt(c, deck, t), n * SLIDE_SECONDS, W, H, onP);
}

export default function Share({ state, dispatch, data, deck, go }) {
  const [job, setJob] = useState(null), [msg, setMsg] = useState(null);
  useEffect(() => { const c = document.querySelector(".stage")?.getBoundingClientRect(); if (c) burst(c.x + c.width / 2, c.y + c.height * 0.7, 90); }, []);
  const text = state.caption ?? caption(data, siteLink());
  const file = (ext) => `application-wrapped-2026-${state.name.toLowerCase().trim().replace(/[^\p{L}\p{N}]+/gu, "-").replace(/^-|-$/g, "") || "card"}.${ext}`;
  async function run(kind) {
    setMsg(null); setJob({ kind, p: 0 });
    try {
      const { blob, ext } = await make(kind, deck, (p) => setJob({ kind, p }));
      await (await import("../lib/export.js")).save(blob, file(ext));
      setMsg({ ok: true, text: ext === "webm" ? "Saved as WebM, because this browser can't make MP4." : kind === "pdf" ? "Saved. On LinkedIn, choose Add a document and upload it." : "Saved." });
    } catch (e) {
      console.warn(e);
      setMsg({ text: e?.message === "no-video" ? "This browser can't make videos. Try Chrome or Safari, or get the GIF." : e?.message === "no-download" ? "Downloads aren't available in this view." : "That wasn't saved. Try again, or get the one-image version." });
    }
    setJob(null);
  }
  return (
    <>
      <Dance>Post it</Dance>
      {!state.name.trim() && <p className="gap"><b>Your name isn't on the cards yet.</b> <button type="button" className="text" onClick={() => go("style")}>Add it</button></p>}
      <div className="formats">
        {FORMATS.map(([k, l, d]) => (
          <button key={k} type="button" disabled={!!job || !state.name.trim()} onClick={() => run(k)}>
            <b>{l}</b><small>{job?.kind === k ? `${Math.round(job.p * 100)}%` : d}</small>
            {job?.kind === k && <i style={{ transform: `scaleX(${job.p})` }} />}
          </button>
        ))}
      </div>
      <p className={msg && !msg.ok ? "error" : "tally"} role="status">{msg?.text}</p>
      <label className="cap">Caption<textarea id="caption" rows={9} value={text} onChange={(e) => dispatch({ type: "set", patch: { caption: e.target.value } })} /></label>
      <div className="two">
        <button type="button" className="ghost" onClick={async () => { try { await navigator.clipboard.writeText(text); setMsg({ ok: true, text: "Caption copied." }); } catch { document.getElementById("caption").select(); setMsg({ ok: true, text: "The caption is selected. Copy it from there." }); } }}>Copy caption</button>
        <a className="ghost" href="https://www.linkedin.com/feed/?shareActive=true" target="_blank" rel="noopener noreferrer">Open LinkedIn</a>
      </div>
    </>
  );
}
