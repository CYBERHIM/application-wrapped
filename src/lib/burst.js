/** Throws a handful of envelopes and confetti from a point on the screen. */
export function burst(x = innerWidth / 2, y = innerHeight / 2, n = 60) {
  if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  const el = document.createElement("canvas"), dpr = Math.min(2, devicePixelRatio || 1), css = getComputedStyle(document.querySelector(".app"));
  const tint = ["pop", "hit", "alt", "deep", "soft"].map((k) => css.getPropertyValue(`--${k}`)), ink = css.getPropertyValue("--ink");
  el.width = innerWidth * dpr; el.height = innerHeight * dpr;
  el.className = "burst"; el.setAttribute("aria-hidden", "true"); document.body.append(el);
  const c = el.getContext("2d"); c.scale(dpr, dpr);
  const bits = Array.from({ length: n }, (_, i) => {
    const a = -Math.PI / 2 + (Math.random() - 0.5) * 2.2, v = 9 + Math.random() * 13;
    return { x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, r: Math.random() * 6, vr: (Math.random() - 0.5) * 0.4, s: 7 + Math.random() * 9, mail: i % 4 === 0, col: tint[i % tint.length] };
  });
  let last = performance.now(), age = 0;
  requestAnimationFrame(function step(now) {
    const k = Math.min(2.5, (now - last) / 16.7); last = now; age += k;
    c.clearRect(0, 0, innerWidth, innerHeight);
    for (const b of bits) {
      b.vy += 0.42 * k; b.vx *= 0.985 ** k; b.x += b.vx * k; b.y += b.vy * k; b.r += b.vr * k;
      c.save(); c.translate(b.x, b.y); c.rotate(b.r); c.fillStyle = b.col;
      if (b.mail) { const w = b.s * 2.4, h = w * 0.68; c.strokeStyle = ink; c.lineWidth = 1.8; c.beginPath(); c.rect(-w / 2, -h / 2, w, h); c.fill(); c.stroke(); c.beginPath(); c.moveTo(-w / 2, -h / 2); c.lineTo(0, h * 0.12); c.lineTo(w / 2, -h / 2); c.stroke(); }
      else c.fillRect(-b.s / 2, -b.s / 4, b.s, b.s / 2);
      c.restore();
    }
    if (age < 150 && bits.some((b) => b.y < innerHeight + 40)) requestAnimationFrame(step); else el.remove();
  });
}
