// MP4 export, made entirely in the browser.
// Preferred path: WebCodecs H.264 + mp4-muxer (fast, frame-exact).
// Fallback: record the canvas in real time with MediaRecorder.

import { Muxer, ArrayBufferTarget } from "mp4-muxer";

const CODECS = ["avc1.640028", "avc1.4d0028", "avc1.42e028", "avc1.640032"];

async function pickCodec(width, height, fps) {
  if (!("VideoEncoder" in window)) return null;
  for (const codec of CODECS) {
    try {
      const { supported } = await VideoEncoder.isConfigSupported({ codec, width, height, bitrate: 6_000_000, framerate: fps });
      if (supported) return codec;
    } catch {}
  }
  return null;
}

const tick = () => new Promise((r) => setTimeout(r, 0));

// draw(ctx, t) paints the frame at time t (seconds). Returns { blob, ext }.
export async function makeVideo(draw, duration, width, height, onProgress, fps = 30) {
  const canvas = document.createElement("canvas");
  canvas.width = width; canvas.height = height;
  const ctx = canvas.getContext("2d");
  const total = Math.round(duration * fps);

  const codec = await pickCodec(width, height, fps);
  if (codec) {
    const target = new ArrayBufferTarget();
    const muxer = new Muxer({ target, video: { codec: "avc", width, height, frameRate: fps }, fastStart: "in-memory" });
    let failure = null;
    const encoder = new VideoEncoder({
      output: (chunk, meta) => muxer.addVideoChunk(chunk, meta),
      error: (e) => (failure = e),
    });
    encoder.configure({ codec, width, height, bitrate: 6_000_000, framerate: fps });
    for (let i = 0; i < total; i++) {
      if (failure) throw failure;
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      draw(ctx, i / fps);
      const frame = new VideoFrame(canvas, { timestamp: Math.round((i * 1e6) / fps), duration: Math.round(1e6 / fps) });
      encoder.encode(frame, { keyFrame: i % (fps * 2) === 0 });
      frame.close();
      while (encoder.encodeQueueSize > 8) await new Promise((r) => setTimeout(r, 5));
      onProgress?.((i + 1) / total);
      if (i % 4 === 0) await tick();
    }
    await encoder.flush();
    if (failure) throw failure;
    muxer.finalize();
    return { blob: new Blob([target.buffer], { type: "video/mp4" }), ext: "mp4" };
  }

  // Fallback: real-time capture. Safari records MP4; others usually WebM.
  if (!canvas.captureStream || !window.MediaRecorder) throw new Error("no-video");
  const type = ["video/mp4;codecs=avc1", "video/mp4", "video/webm;codecs=vp9", "video/webm"].find((t) => MediaRecorder.isTypeSupported(t));
  if (!type) throw new Error("no-video");
  const stream = canvas.captureStream(fps);
  const rec = new MediaRecorder(stream, { mimeType: type, videoBitsPerSecond: 6_000_000 });
  const parts = [];
  rec.ondataavailable = (e) => e.data.size && parts.push(e.data);
  const done = new Promise((r) => (rec.onstop = r));
  rec.start();
  const start = performance.now();
  await new Promise((resolve) => {
    const loop = (now) => {
      const t = (now - start) / 1000;
      draw(ctx, Math.min(t, duration));
      onProgress?.(Math.min(1, t / duration));
      if (t < duration) requestAnimationFrame(loop);
      else resolve();
    };
    requestAnimationFrame(loop);
  });
  rec.stop();
  await done;
  const mime = type.split(";")[0];
  return { blob: new Blob(parts, { type: mime }), ext: mime === "video/mp4" ? "mp4" : "webm" };
}
