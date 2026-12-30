import { useEffect, useMemo, useReducer, useRef, useState } from "react";
import { hasData, initial, reducer, SAMPLE, stats, STEPS } from "./state.js";
import { buildDeck } from "./lib/deck.js";
import { coloursOf, shuffle } from "./lib/palettes.js";
import Playground from "./components/Playground.jsx";
import Stage from "./components/Stage.jsx";
import Start from "./components/Start.jsx";
import Check from "./components/Check.jsx";
import Style from "./components/Style.jsx";
import Share from "./components/Share.jsx";

const SCREENS = { start: Start, check: Check, style: Style, share: Share };
// Inside Claude this address isn't one other people can open, so it isn't printed on the card.
export const siteLink = () => (window.claude || /^(localhost|127\.)/.test(location.host) ? "" : (location.host + location.pathname.replace(/index\.html$/, "")).replace(/\/$/, ""));

const revive = (d) => (d ? { ...initial, ...d, apps: (d.apps || []).map((a) => ({ ...a, date: new Date(a.date), resultDate: a.resultDate && new Date(a.resultDate), mails: a.mails.map((m) => ({ ...m, date: new Date(m.date) })) })) } : initial);

export default function App({ saved }) {
  const [state, dispatch] = useReducer(reducer, saved, revive);
  const panel = useRef(null), [mail, setMail] = useState(0);
  const latest = useRef(state);
  latest.current = state;
  useEffect(() => { window.claude?.hot?.snapshot?.(() => JSON.parse(JSON.stringify({ ...latest.current, photo: null }))); }, []);

  const data = useMemo(() => stats(state), [state.mode, state.typed, state.apps, state.cold]);
  const mine = hasData(data), open = state.apps.filter((a) => !a.sure).length;
  const p = useMemo(() => coloursOf(state), [state.palette, state.own]);
  const deck = useMemo(
    () => buildDeck({ ...(mine ? data : SAMPLE), name: state.name.trim() || (mine ? "Your name" : "Ada Okafor") }, { photo: state.photo, tagline: state.line.trim(), colours: p, showLink: state.showLink, link: siteLink() }),
    [data, mine, state.name, state.photo, state.line, p, state.showLink],
  );

  const at = STEPS.findIndex(([k]) => k === state.step);
  const can = (k) => k === "start" || (state.mode && (k === "check" || mine));
  const go = (step) => {
    dispatch({ type: "set", patch: { step } });
    panel.current?.scrollTo({ top: 0 });
    if (matchMedia("(max-width: 899px)").matches) scrollTo({ top: 0 });
    requestAnimationFrame(() => panel.current?.querySelector("h1")?.focus({ preventScroll: true }));
  };
  const next = STEPS[at + 1]?.[0], prev = STEPS[at - 1]?.[0];
  const vars = Object.fromEntries(Object.entries(p).filter(([k]) => k !== "label").map(([k, v]) => [`--${k}`, v]));
  useEffect(() => { document.querySelector('meta[name="theme-color"]').content = p.main; document.body.style.background = p.paper; }, [p]);

  const Screen = SCREENS[state.step];
  return (
    <div className={`app at-${state.step}`} style={vars}>
      <section className="stage" aria-label={state.step === "start" ? undefined : "Card preview"}>
        {state.step === "start" ? <Playground colours={p} mail={mail} onColours={() => dispatch({ type: "set", patch: { palette: "own", own: shuffle() } })} /> : <Stage deck={deck} example={!mine} small={state.step !== "share"} />}
      </section>
      <main className="panel" ref={panel}>
        <header className="bar">
          <b className="brand">Application Wrapped</b>
          <nav aria-label="Steps">
            {STEPS.map(([k, label], i) => (
              <button key={k} type="button" className="step" aria-current={k === state.step ? "step" : undefined} disabled={!can(k)} onClick={() => go(k)}>
                <i data-done={i < at || undefined} />{label}
              </button>
            ))}
          </nav>
        </header>
        <div className="screen" key={state.step}>
          <Screen state={state} dispatch={dispatch} data={data} mine={mine} deck={deck} go={go} onRead={setMail} />
        </div>
        {state.step !== "start" && (
          <footer className="move">
            <button type="button" className="ghost" onClick={() => go(prev)}>Back</button>
            {next && (
              <button type="button" className="solid" disabled={!mine || data.over} onClick={() => go(next)}>
                {state.step === "check" ? (open ? `Skip ${open} and style it` : "Style my cards") : "Get my cards"}
              </button>
            )}
          </footer>
        )}
      </main>
    </div>
  );
}
