import { useEffect, useRef, useState } from "react";
import { drawPoster, drawSlide, H, W } from "../lib/deck.js";

const HOLD = 4; // seconds per card
const calm = () => matchMedia("(prefers-reduced-motion: reduce)").matches;
let fonts;
const loadFonts = () => (fonts ??= Promise.all(['500 40px "Inter Tight"', '800 40px "Inter Tight"', '900 100px "Inter Tight"', '400 20px "IBM Plex Mono"', '600 20px "IBM Plex Mono"'].map((f) => document.fonts.load(f))).catch(() => {}));

/** Story-style player: tap the sides, use the arrow keys, swipe, or hold to pause. */
export default function Stage({ deck, example, small }) {
  const canvas = useRef(null), fill = useRef(null), live = useRef({ deck, i: 0, t: 0 });
  const [i, setI] = useState(0), [paused, setPaused] = useState(false);
  const n = deck.slides.length + 1, at = Math.min(i, n - 1), down = useRef(null), hold = useRef(false);
  live.current.deck = deck;

  const jump = (k) => { live.current.t = 0; setI(((k % n) + n) % n); };
  useEffect(() => { live.current.i = at; }, [at]);
  useEffect(() => {
    let raf, last = performance.now(), on = true;
    loadFonts().then(() => {
      live.current.t = 0;
      const loop = (now) => {
        if (!on) return;
        const s = live.current, count = s.deck.slides.length + 1;
        if (!hold.current) s.t += Math.min(0.1, (now - last) / 1000);
        last = now;
        const still = calm(), t = still ? 3 : s.t, c = canvas.current?.getContext("2d");
        if (c) s.i >= count - 1 ? drawPoster(c, s.deck, t) : drawSlide(c, s.i, s.deck, t);
        if (fill.current) fill.current.style.transform = `scaleX(${still ? 1 : Math.min(1, s.t / HOLD)})`;
        if (!still && s.t > HOLD) { s.t = 0; s.i = (s.i + 1) % count; setI(s.i); }
        raf = requestAnimationFrame(loop);
      };
      raf = requestAnimationFrame(loop);
    });
    return () => { on = false; cancelAnimationFrame(raf); };
  }, []);
  const pause = (v) => { hold.current = v; setPaused(v); };

  const up = (e) => {
    const d = down.current; down.current = null;
    if (!d) return;
    const dx = e.clientX - d.x, box = e.currentTarget.getBoundingClientRect();
    if (!d.was) pause(false);
    if (Math.abs(dx) > 40) return jump(at + (dx < 0 ? 1 : -1));
    if (performance.now() - d.t < 300) jump(at + (e.clientX - box.left < box.width * 0.35 ? -1 : 1));
  };
  return (
    <div className={`player${small ? " small" : ""}`}>
      <div className="ticks" aria-hidden="true">
        {Array.from({ length: n }, (_, k) => <span key={k}>{k < at ? <b className="full" /> : k === at ? <b ref={fill} /> : null}</span>)}
      </div>
      <canvas
        ref={canvas} width={W} height={H} tabIndex={0} role="img"
        aria-label={`Card ${at + 1} of ${n}${example ? ", example numbers" : ""}. Use the left and right arrow keys to change card.`}
        onPointerDown={(e) => { down.current = { x: e.clientX, t: performance.now(), was: hold.current }; pause(true); }}
        onPointerUp={up} onPointerCancel={() => { if (down.current && !down.current.was) pause(false); down.current = null; }}
        onKeyDown={(e) => { if (e.key === "ArrowRight") jump(at + 1); if (e.key === "ArrowLeft") jump(at - 1); if (e.key === " ") { e.preventDefault(); pause(!paused); } }}
      />
      <div className="ctl">
        <button type="button" onClick={() => jump(at - 1)} aria-label="Previous card">‹</button>
        <button type="button" className="wide" onClick={() => pause(!paused)}>{paused ? "Play" : "Pause"}</button>
        <button type="button" onClick={() => jump(at + 1)} aria-label="Next card">›</button>
      </div>
      {example && <p className="eg">Example numbers</p>}
    </div>
  );
}
