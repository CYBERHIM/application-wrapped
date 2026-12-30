import { useEffect, useRef, useState } from "react";
import { YEAR } from "../state.js";
import Dance from "./Dance.jsx";

export default function Start({ state, dispatch, go, onRead }) {
  const [busy, setBusy] = useState(null), [error, setError] = useState(""), [over, setOver] = useState(false);
  const worker = useRef(null);
  useEffect(() => () => worker.current?.terminate(), []);

  function read(files) {
    files = [...files];
    if (!files.length || busy) return;
    setError(""); setBusy({ p: 0, n: 0 }); onRead(1);
    const w = (worker.current = new Worker(new URL("../lib/reader.worker.js", import.meta.url), { type: "module" }));
    const stop = (msg) => { w.terminate(); setBusy(null); onRead(0); if (msg) setError(msg); };
    w.onerror = () => stop("Couldn't read that file here. Try Chrome or Safari, or type your numbers.");
    w.onmessage = ({ data }) => {
      if (data.type === "progress") { onRead(data.n); return setBusy({ p: data.p, n: data.n }); }
      if (data.type === "error") return stop(data.message);
      if (!data.inYear) return stop(`Read ${data.count.toLocaleString()} emails, but none are from ${YEAR}.`);
      stop();
      dispatch({ ...data, type: "loaded" });
      go("check");
    };
    w.postMessage({ files, year: YEAR });
  }
  return (
    <>
      <Dance>{["You applied.", "A lot."]}</Dance>
      <p className="lede">Turn a year of forms, interviews and “unfortunately” into cards worth posting.</p>

      <label className={`choice main${over ? " over" : ""}${busy ? " busy" : ""}`}
        onDragOver={(e) => { e.preventDefault(); setOver(true); }} onDragLeave={() => setOver(false)}
        onDrop={(e) => { e.preventDefault(); setOver(false); read(e.dataTransfer.files); }}>
        <input id="mail" type="file" multiple accept=".zip,.mbox,application/zip,application/mbox" disabled={!!busy} onChange={(e) => { read(e.target.files); e.target.value = ""; }} />
        <svg viewBox="0 0 80 56" aria-hidden="true"><rect x="3" y="3" width="74" height="50" rx="6" /><path d="M6 8l34 26L74 8" /></svg>
        {busy
          ? <span role="status"><b>Reading {busy.n.toLocaleString()} emails</b><span className="meter"><i style={{ transform: `scaleX(${busy.p})` }} /></span></span>
          : <span><b>Read my Gmail export</b><small>Finds your applications for you. Choose a .zip or .mbox, or several from different accounts.</small></span>}
      </label>
      {error && <p className="error" role="alert">{error}</p>}

      <button type="button" className="choice" onClick={() => { dispatch({ type: "set", patch: { mode: "type" } }); go("check"); }}>
        <svg viewBox="0 0 80 56" aria-hidden="true"><rect x="3" y="3" width="74" height="50" rx="6" /><path d="M16 20h10M34 20h10M52 20h12M16 36h48" /></svg>
        <span><b>{state.mode === "type" ? "Keep typing my numbers" : "Type my numbers"}</b><small>No export needed. Takes about a minute.</small></span>
      </button>

      <details>
        <summary>How to get your Gmail export</summary>
        <ol>
          <li>Open <a href="https://takeout.google.com/settings/takeout/custom/gmail" target="_blank" rel="noopener noreferrer">Google Takeout</a> and tick only <b>Mail</b>.</li>
          <li>Create the export. Google emails you a link, which can take from minutes to a day or more.</li>
          <li>Download the zip and choose it here. There's no need to unzip it.</li>
        </ol>
        <p>If you applied with more than one Gmail account, export each one and choose the files together.</p>
      </details>
      <p className="fine">Your emails are read on this device and never uploaded. Not connected to Google.</p>
    </>
  );
}
