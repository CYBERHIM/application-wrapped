import { GIFEncoder, quantize, applyPalette } from "gifenc";
import { W, H } from "./deck.js";

// Inside Claude a page can't start a download itself, so it asks Claude to save the file.
// Everywhere else (Netlify, localhost) it's an ordinary download.
export async function save(blob, filename) {
  if (window.claude?.use) {
    const dl = await window.claude.use("downloads");
    if (!dl) throw new Error("no-download");
    await dl.save({ filename, data: blob });
    return;
  }
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 4000);
}

export async function makePng(draw) {
  const c = document.createElement("canvas");
  c.width = W; c.height = H;
  draw(c.getContext("2d"));
  return new Promise((r) => c.toBlob(r, "image/png"));
}

const nextTick = () => new Promise((r) => setTimeout(r, 0));

// Editorial GIF: each slide plays its entrance, then holds.
export async function makeDeckGif(drawSlideAt, count, onProgress, scale = 0.5) {
  const w = Math.round(W * scale), h = Math.round(H * scale);
  const c = document.createElement("canvas");
  c.width = w; c.height = h;
  const ctx = c.getContext("2d", { willReadFrequently: true });
  const frames = [];
  for (let i = 0; i < count; i++) {
    for (let t = 0; t <= 0.9; t += 0.1) frames.push({ i, t, delay: 70 });
    frames.push({ i, t: 3, delay: 2200 });
  }
  const gif = GIFEncoder();
  for (let k = 0; k < frames.length; k++) {
    const f = frames[k];
    ctx.setTransform(scale, 0, 0, scale, 0, 0);
    drawSlideAt(ctx, f.i, f.t);
    const { data } = ctx.getImageData(0, 0, w, h);
    const palette = quantize(data, 128, { format: "rgb444" });
    gif.writeFrame(applyPalette(data, palette, "rgb444"), w, h, { palette, delay: f.delay, repeat: 0 });
    onProgress?.((k + 1) / frames.length);
    if (k % 3 === 0) await nextTick();
  }
  gif.finish();
  return new Blob([gif.bytes()], { type: "image/gif" });
}

// LinkedIn "document" posts show a PDF as a swipeable carousel.
export async function makePdf(drawSlideAt, count, onProgress) {
  const { jsPDF } = await import("jspdf"); // loaded only when someone makes a PDF
  const pdf = new jsPDF({ orientation: "portrait", unit: "px", format: [W, H], hotfixes: ["px_scaling"], compress: true });
  const c = document.createElement("canvas");
  c.width = W; c.height = H;
  const ctx = c.getContext("2d");
  for (let i = 0; i < count; i++) {
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    drawSlideAt(ctx, i, 3);
    if (i > 0) pdf.addPage([W, H], "portrait");
    pdf.addImage(c.toDataURL("image/jpeg", 0.92), "JPEG", 0, 0, W, H);
    onProgress?.((i + 1) / count);
    await nextTick();
  }
  return pdf.output("blob");
}
