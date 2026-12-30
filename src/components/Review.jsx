import { useState } from "react";
import { burst } from "../lib/burst.js";
import Dance from "./Dance.jsx";
import { KINDS, RESULTS, thinMonths } from "../lib/sort.js";
import { YEAR } from "../state.js";

const MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
const day = (d) => d.toLocaleDateString("en-GB", { day: "numeric", month: "short" });
const list = (a) => (a.length < 2 ? a.join("") : `${a.slice(0, -1).join(", ")} and ${a.at(-1)}`);

/** One segmented row of choices. */
function Pick({ label, options, value, onChange }) {
  return (
    <div className="pick" role="group" aria-label={label}>
      {Object.entries(options).map(([k, l]) => <button key={k} type="button" data-r={k} aria-pressed={k === value} onClick={() => onChange(k)}>{l}</button>)}
    </div>
  );
}
const Proof = ({ mails }) => mails.length > 0 && (
  <ul className="proof">{mails.slice(-4).map((m, i) => <li key={i}><span>{day(m.date)}</span>{m.subject}<small>{m.from}</small></li>)}</ul>
);

function Question({ app, left, dispatch }) {
  const [result, setResult] = useState(app.result), [name, setName] = useState(app.name), [stamp, setStamp] = useState(null);
  const answer = (yes, e) => {
    if (stamp) return;
    const act = () => dispatch(yes ? { type: "confirm", id: app.id, patch: { result, name, resultDate: result === app.result ? app.resultDate : null } } : { type: "remove", id: app.id });
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return act();
    if (yes && result === "yes") { const r = e.currentTarget.getBoundingClientRect(); burst(r.x + r.width / 2, r.y, 50); }
    setStamp(yes ? "Counted" : "Not mine");
    setTimeout(act, 620);
  };
  return (
    <section className="ask" data-stamp={stamp ? (stamp === "Counted" ? "yes" : "no") : undefined} aria-label="Is this yours?">
      {stamp && <span className="stamp" role="status">{stamp}</span>}
      <p className="left">{left === 1 ? "Last one to check" : `${left} to check`}</p>
      <input className="who" value={name} aria-label="Name" onChange={(e) => setName(e.target.value)} />
      <p>{app.why}</p>
      <Proof mails={app.mails} />
      <Pick label="Result" options={RESULTS} value={result} onChange={setResult} />
      <div className="two">
        <button type="button" className="ghost" onClick={(e) => answer(false, e)}>Don't count it</button>
        <button type="button" className="solid" onClick={(e) => answer(true, e)}>Yes, count it</button>
      </div>
    </section>
  );
}

function Row({ app, dispatch, onRemove }) {
  const set = (patch) => dispatch({ type: "edit", id: app.id, patch });
  return (
    <details className="row" data-r={app.result}>
      <summary><i aria-hidden="true" /><b>{app.name || "Untitled"}</b><span>{RESULTS[app.result]}</span></summary>
      <label>Name<input value={app.name} onChange={(e) => set({ name: e.target.value })} /></label>
      <Pick label="Result" options={RESULTS} value={app.result} onChange={(result) => set({ result })} />
      <Pick label="Type" options={KINDS} value={app.kind} onChange={(kind) => set({ kind })} />
      <p className="why">{app.why}</p>
      <Proof mails={app.mails} />
      <button type="button" className="text" onClick={() => onRemove(app)}>Remove from my count</button>
    </details>
  );
}

function Add({ dispatch, done }) {
  const [v, set] = useState({ name: "", kind: "job", result: "none", month: new Date().getFullYear() > YEAR ? 11 : new Date().getMonth() });
  return (
    <form className="add" onSubmit={(e) => { e.preventDefault(); if (!v.name.trim()) return; dispatch({ type: "add", ...v, name: v.name.trim(), date: new Date(YEAR, v.month, 15) }); done(); }}>
      <label>What did you apply to?<input autoFocus value={v.name} maxLength={60} onChange={(e) => set({ ...v, name: e.target.value })} /></label>
      <label>When?<select value={v.month} onChange={(e) => set({ ...v, month: +e.target.value })}>{MONTHS.map((m, i) => <option key={m} value={i}>{m}</option>)}</select></label>
      <Pick label="Type" options={KINDS} value={v.kind} onChange={(kind) => set({ ...v, kind })} />
      <Pick label="Result" options={RESULTS} value={v.result} onChange={(result) => set({ ...v, result })} />
      <div className="two"><button type="button" className="ghost" onClick={done}>Cancel</button><button className="solid" disabled={!v.name.trim()}>Add it</button></div>
    </form>
  );
}

export default function Review({ state, dispatch, data }) {
  const [adding, setAdding] = useState(false), [gone, setGone] = useState(null);
  const ask = state.apps.filter((a) => !a.sure), sure = state.apps.filter((a) => a.sure).sort((a, b) => b.date - a.date);
  const thin = thinMonths(state.months || []).map((i) => MONTHS[i]);
  return (
    <>
      <Dance key={ask.length ? "a" : "b"}>{ask.length ? "Quick check" : "Looks right?"}</Dance>
      <p className="lede">Read {state.read.count.toLocaleString()} emails, {state.read.inYear.toLocaleString()} from {YEAR}. {data.applied} {data.applied === 1 ? "application is" : "applications are"} counted{ask.length ? `, and ${ask.length} ${ask.length === 1 ? "needs" : "need"} your answer` : ""}.</p>
      {ask[0] && <Question key={ask[0].id} app={ask[0]} left={ask.length} dispatch={dispatch} />}
      {thin.length > 0 && (
        <p className="gap"><b>{thin.length > 6 ? `There's very little ${YEAR} email in this file.` : `Almost no email in ${list(thin)}.`}</b> It may have been deleted, or be in another account. Add anything you remember.</p>
      )}
      <div className="head"><h2>Counted</h2><button type="button" className="ghost" onClick={() => setAdding(!adding)}>Add one I missed</button></div>
      {adding && <Add dispatch={dispatch} done={() => setAdding(false)} />}
      {gone && <p className="undo" role="status">Removed {gone.name}. <button type="button" className="text" onClick={() => { dispatch({ type: "restore", app: gone }); setGone(null); }}>Undo</button></p>}
      {sure.map((a) => <Row key={a.id} app={a} dispatch={dispatch} onRemove={(x) => { dispatch({ type: "remove", id: x.id }); setGone(x); }} />)}
      {!sure.length && <p className="tally">Nothing counted yet.</p>}
      <h2>Cold emails</h2>
      <div className="pair">
        {[["sent", "Sent"], ["replied", "Got a reply"]].map(([k, l]) => (
          <label key={k}>{l}<input inputMode="numeric" value={state.cold[k] || ""} placeholder="0" onChange={(e) => {
            const n = Number(e.target.value.replace(/\D/g, "").slice(0, 5)) || 0;
            dispatch({ type: "set", patch: { cold: { ...state.cold, [k]: n, ...(k === "replied" && n > state.cold.sent ? { sent: n } : {}) } } });
          }} /></label>
        ))}
      </div>
      <p className="fine">Only the totals go on your cards. Names stay here.</p>
    </>
  );
}
