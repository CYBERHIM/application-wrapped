import { useEffect, useRef, useState } from "react";
import Matter from "matter-js";
import { buildDeck, drawSlide } from "../lib/deck.js";
import { SAMPLE } from "../state.js";

const { Bodies, Body, Composite, Constraint, Engine, Query } = Matter;
const FACE = '900 %px "Inter Tight", "Helvetica Neue", Arial, sans-serif';
const LINES = ["APPLICATION", "WRAPPED"];
const MAX_MAIL = 34;
const pick = (a) => a[Math.floor(Math.random() * a.length)];

/**
 * The title as real objects: it holds still, drops, piles up with envelopes, stamps and cards,
 * and can be picked up and thrown. `mail` is the number of emails read so far; new ones rain in.
 */
export default function Playground({ colours: now, mail = 0, onColours }) {
  const canvas = useRef(null), world = useRef(null), colours = useRef(now);
  const [down, setDown] = useState(false);
  colours.current = now;

  useEffect(() => {
    const el = canvas.current, box = el.parentElement, c = el.getContext("2d");
    const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
    const engine = Engine.create({ enableSleeping: true });
    engine.gravity.y = 1.15;
    let w = 0, h = 0, dpr = 1, letters = [], extras = [], walls = [], grab = null, raf = 0, off = false, timers = [], last = 0, dirty = 3;
    const later = (fn, ms) => timers.push(setTimeout(fn, ms));
    const wake = () => { dirty = 3; [...letters, ...extras].forEach((b) => Matter.Sleeping.set(b, false)); };

    // small copies of the real cards, to throw about
    const mini = (i) => {
      const deck = buildDeck({ ...SAMPLE, name: "Ada Okafor" }, { colours: colours.current, tagline: "" });
      const full = document.createElement("canvas"); full.width = 432; full.height = 540;
      const g = full.getContext("2d"); g.scale(0.4, 0.4); drawSlide(g, i, deck, 3);
      return full;
    };

    function layout() {
      w = box.clientWidth; h = box.clientHeight; dpr = Math.min(2, devicePixelRatio || 1);
      el.width = w * dpr; el.height = h * dpr;
      Composite.remove(engine.world, walls);
      const wall = (x, y, ww, hh) => Bodies.rectangle(x, y, ww, hh, { isStatic: true, friction: 0.6 });
      walls = [wall(w / 2, h + 60, w * 3, 120), wall(-60, 0, 120, h * 6), wall(w + 60, 0, 120, h * 6)];
      Composite.add(engine.world, walls);
    }
    function setTitle() {
      Composite.remove(engine.world, letters);
      letters = [];
      const measure = (s, size) => { c.font = FACE.replace("%", size); return c.measureText(s).width; };
      let size = 100;
      size = Math.min((w * 0.92) / (measure(LINES[0], 100) / 100) / 0.955, h * 0.3);
      const lh = size * 0.86, y0 = h * 0.4 - lh * 0.5;
      LINES.forEach((line, r) => {
        const s = r ? Math.min(size * 1.42, (size * measure(LINES[0], 100)) / measure(line, 100)) : size, track = -s * 0.045;
        const total = measure(line, s) + track * (line.length - 1);
        let x = (w - total) / 2;
        [...line].forEach((ch) => {
          const adv = measure(ch, s);
          const b = Bodies.rectangle(x + adv / 2, y0 + r * (lh * 1.12), adv * 0.9, s * 0.73, { restitution: 0.32, friction: 0.5, frictionAir: 0.008, density: 0.0016, chamfer: { radius: s * 0.06 } });
          b.art = { kind: "letter", ch, s, i: letters.length };
          Body.setStatic(b, true); // set after creation, so its real weight is remembered
          b.home = { x: b.position.x, y: b.position.y };
          letters.push(b);
          x += adv + track;
        });
      });
      Composite.add(engine.world, letters);
    }
    function add(art, x = w * (0.15 + Math.random() * 0.7), y = -80) {
      const b = art.kind === "stamp"
        ? Bodies.circle(x, y, art.r, { restitution: 0.45, friction: 0.4, density: 0.001 })
        : Bodies.rectangle(x, y, art.w, art.h, { restitution: 0.25, friction: 0.5, frictionAir: art.kind === "mail" ? 0.02 : 0.01, density: 0.0007, angle: (Math.random() - 0.5) * 1.2 });
      b.art = art;
      Body.setAngularVelocity(b, (Math.random() - 0.5) * 0.12);
      extras.push(b); Composite.add(engine.world, b); dirty = 3;
    }
    const unit = () => Math.max(46, Math.min(w, h * 1.1) * 0.13);
    const letter = () => { const u = unit() * (0.85 + Math.random() * 0.45); return { kind: "mail", w: u, h: u * 0.7, tint: pick(["paper", "pop", "alt", "soft"]) }; };
    function drop() {
      letters.forEach((b, i) => later(() => {
        Body.setStatic(b, false);
        Body.setVelocity(b, { x: (Math.random() - 0.5) * 3, y: -2 - Math.random() * 3 });
        Body.setAngularVelocity(b, (Math.random() - 0.5) * 0.1);
        dirty = 3;
      }, i * 45));
      if (!extras.length) {
        const u = unit(), phone = w < 520;
        (phone ? [0, 2] : [0, 2, 4]).forEach((s, k) => later(() => add({ kind: "card", w: u * 1.5, h: u * 1.875, slide: s, img: mini(s) }), 900 + k * 380));
        [["YES", "pop"], ["NO", "deep"], ["…", "alt"]].forEach(([t, tint], k) => later(() => add({ kind: "stamp", r: u * 0.5, t, tint }), 1100 + k * 420));
        for (let k = 0; k < (phone ? 5 : 9); k++) later(() => add(letter()), 1000 + k * 190);
      }
      setDown(true);
    }
    function lift() { // letters fly back to the title
      timers.forEach(clearTimeout); timers = [];
      letters.forEach((b) => { Body.setStatic(b, true); b.from = { x: b.position.x, y: b.position.y, a: Math.atan2(Math.sin(b.angle), Math.cos(b.angle)) }; b.t = -b.art.i * 0.025; });
      dirty = 3; setDown(false);
    }

    function paint(b, now) {
      const p = colours.current, a = b.art, { x, y } = b.position;
      c.save(); c.translate(x, y); c.rotate(b.angle);
      if (a.kind === "letter") {
        // while it waits, the title dances
        if (b.isStatic && !b.from && !calm) c.translate(0, Math.sin(now / 260 - a.i * 0.45) * a.s * 0.035);
        c.font = FACE.replace("%", a.s); c.textAlign = "center"; c.textBaseline = "alphabetic"; c.fillStyle = p.text; c.fillText(a.ch, 0, a.s * 0.365);
      } else if (a.kind === "mail") {
        c.fillStyle = p[a.tint]; c.strokeStyle = p.ink; c.lineWidth = Math.max(2, a.w * 0.035); c.lineJoin = "round";
        c.beginPath(); c.roundRect(-a.w / 2, -a.h / 2, a.w, a.h, a.w * 0.07); c.fill(); c.stroke();
        c.beginPath(); c.moveTo(-a.w * 0.46, -a.h * 0.42); c.lineTo(0, a.h * 0.1); c.lineTo(a.w * 0.46, -a.h * 0.42); c.stroke();
      } else if (a.kind === "stamp") {
        c.fillStyle = p[a.tint]; c.strokeStyle = p.ink; c.lineWidth = a.r * 0.08; c.beginPath(); c.arc(0, 0, a.r, 0, 7); c.fill(); c.stroke();
        c.beginPath(); c.arc(0, 0, a.r * 0.78, 0, 7); c.lineWidth = a.r * 0.045; c.strokeStyle = a.tint === "deep" ? p.paper : p.ink; c.stroke();
        c.fillStyle = a.tint === "deep" ? p.paper : p.ink; c.font = FACE.replace("%", a.r * 0.66); c.textAlign = "center"; c.fillText(a.t, 0, a.r * 0.24);
      } else {
        c.beginPath(); c.roundRect(-a.w / 2, -a.h / 2, a.w, a.h, 8); c.save(); c.clip(); c.drawImage(a.img, -a.w / 2, -a.h / 2, a.w, a.h); c.restore();
        c.strokeStyle = p.ink; c.lineWidth = 2.5; c.stroke();
      }
      c.restore();
    }
    function frame(now) {
      if (off) return;
      raf = requestAnimationFrame(frame);
      const dt = Math.min(33, now - last || 16); last = now;
      const flying = letters.some((b) => b.from), waiting = letters[0]?.isStatic;
      if (!dirty && !grab && !flying && (!waiting || calm)) return; // everything is asleep: rest the battery
      const steps = dt > 20 ? 2 : 1;
      for (let k = 0; k < steps; k++) Engine.update(engine, Math.min(16.6, dt / steps));
      letters.forEach((b) => {
        if (!b.from) return;
        b.t += dt / 620;
        const k = Math.max(0, Math.min(1, b.t)), e = 1 - Math.pow(1 - k, 4);
        Body.setPosition(b, { x: b.from.x + (b.home.x - b.from.x) * e, y: b.from.y + (b.home.y - b.from.y) * e });
        Body.setAngle(b, b.from.a * (1 - e));
        if (k >= 1) b.from = null;
      });
      c.setTransform(dpr, 0, 0, dpr, 0, 0); c.clearRect(0, 0, w, h);
      extras.forEach((b) => paint(b, now)); letters.forEach((b) => paint(b, now));
      if ([...letters, ...extras].some((b) => !b.isStatic && !b.isSleeping)) dirty = 3; else if (dirty) dirty--;
      // anything thrown out of the top comes back
      extras.concat(letters).forEach((b) => { if (b.position.y > h + 300) { Body.setPosition(b, { x: w / 2, y: -60 }); Body.setVelocity(b, { x: 0, y: 0 }); } });
    }

    // grab and throw. A touch that misses everything still scrolls the page.
    const spot = (e) => { const r = el.getBoundingClientRect(); return { x: e.clientX - r.left, y: e.clientY - r.top }; };
    const under = (p) => Query.point([...extras, ...letters], p).at(-1);
    const press = (e) => {
      const p = spot(e), b = under(p);
      if (!b) return;
      if (b.isStatic) { if (!b.from) drop(); return; }
      wake();
      grab = Constraint.create({ pointA: p, bodyB: b, pointB: { x: p.x - b.position.x, y: p.y - b.position.y }, stiffness: 0.16, damping: 0.12, length: 0 });
      Composite.add(engine.world, grab); el.setPointerCapture(e.pointerId); el.style.cursor = "grabbing";
    };
    const move = (e) => { const p = spot(e); if (grab) { grab.pointA = p; dirty = 3; } else if (e.pointerType === "mouse") el.style.cursor = under(p) ? "grab" : ""; };
    const release = () => { if (grab) { Composite.remove(engine.world, grab); grab = null; el.style.cursor = ""; dirty = 3; } };
    const touch = (e) => { const r = el.getBoundingClientRect(), t = e.touches[0]; if (under({ x: t.clientX - r.left, y: t.clientY - r.top })) e.preventDefault(); };
    el.addEventListener("pointerdown", press); el.addEventListener("pointermove", move);
    el.addEventListener("pointerup", release); el.addEventListener("pointercancel", release);
    el.addEventListener("touchstart", touch, { passive: false });

    const ro = new ResizeObserver(() => {
      if (Math.abs(box.clientWidth - w) < 2 && Math.abs(box.clientHeight - h) < 90) return; // a phone's address bar sliding away
      const fallen = letters.length && !letters[0].isStatic;
      layout(); setTitle(); if (fallen) drop(); wake();
    });
    document.fonts.load(FACE.replace("%", 80)).catch(() => {}).then(() => {
      if (off) return;
      layout(); setTitle(); ro.observe(box); raf = requestAnimationFrame(frame);
      if (!calm) later(drop, 1500);
    });
    world.current = {
      drop, lift,
      repaint: () => { extras.forEach((b) => { if (b.art.kind === "card") b.art.img = mini(b.art.slide); }); wake(); },
      rain: (n) => { for (let k = 0; k < n; k++) later(() => {
        const mails = extras.filter((b) => b.art.kind === "mail");
        if (mails.length >= MAX_MAIL) { Composite.remove(engine.world, mails[0]); extras.splice(extras.indexOf(mails[0]), 1); }
        add(letter());
      }, k * 70); },
      wake,
    };
    return () => { off = true; cancelAnimationFrame(raf); timers.forEach(clearTimeout); ro.disconnect(); Engine.clear(engine); };
  }, []);

  useEffect(() => { world.current?.repaint(); }, [now]);
  const rained = useRef(0);
  useEffect(() => { // about one envelope for every 40 emails read
    if (!mail) { rained.current = 0; return; }
    const due = Math.min(6, Math.ceil(mail / 40) - rained.current);
    if (due > 0) { rained.current = Math.ceil(mail / 40); world.current?.rain(due); }
  }, [mail]);

  return (
    <div className="play">
      <canvas ref={canvas} aria-hidden="true" />
      <div className="toss">
        <button type="button" onClick={onColours}>New colours</button>
        <button type="button" onClick={() => (down ? world.current?.lift() : world.current?.drop())}>{down ? "Put it back" : "Drop it"}</button>
      </div>
    </div>
  );
}
