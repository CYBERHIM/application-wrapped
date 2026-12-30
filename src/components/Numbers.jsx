import Dance from "./Dance.jsx";

const Field = ({ k, label, state, dispatch }) => {
  const v = Number(state.typed[k]) || 0, set = (value) => dispatch({ type: "typed", key: k, value: String(value) });
  return (
    <div className="count">
      <label htmlFor={`n-${k}`}>{label}</label>
      <button type="button" onClick={() => set(Math.max(0, v - 1))} disabled={!v} aria-label={`One less: ${label}`}>−</button>
      <input id={`n-${k}`} inputMode="numeric" autoComplete="off" placeholder="0" value={state.typed[k]} onChange={(e) => set(e.target.value)} />
      <button type="button" onClick={() => set(v + 1)} aria-label={`One more: ${label}`}>+</button>
    </div>
  );
};

export default function Numbers({ state, dispatch, data }) {
  const f = (k, label) => <Field key={k} {...{ k, label, state, dispatch }} />;
  return (
    <>
      <Dance>Count them up</Dance>
      <h2>You applied to</h2>
      {f("job", "Jobs and internships")}{f("scholar", "Scholarships and fellowships")}{f("comp", "Competitions and programs")}
      <h2>What came back</h2>
      {f("yes", "Accepted")}{f("next", "Next round, still in it")}{f("no", "Rejected")}{f("waiting", "Still waiting")}
      <p className={data.over ? "error" : "tally"} role="status">
        {data.over ? "Your results add up to more than you applied to. Fix the numbers to continue."
          : data.applied ? <><b>{data.applied}</b> applications, <b>{data.ghosted}</b> of them never replied.</> : "Whatever is left over counts as ghosted."}
      </p>
      <h2>Cold emails</h2>
      {f("cold", "Sent")}{f("replied", "Got a reply")}
    </>
  );
}
