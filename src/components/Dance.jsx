/** A heading whose letters drop in one by one, and hop when you touch them. Screen readers get plain text. */
export default function Dance({ children }) {
  const lines = [].concat(children);
  let i = 0;
  const hop = (e) => { const t = e.target; if (t.tagName === "I" && !t.classList.contains("hop")) t.classList.add("hop"); };
  return (
    <h1 tabIndex={-1} aria-label={lines.join(" ")} onPointerOver={hop} onPointerDown={hop} onAnimationEnd={(e) => { e.target.classList.add("in"); e.target.classList.remove("hop"); }}>
      {lines.map((line) => (
        <span key={line} className="l" aria-hidden="true">
          {line.split(" ").map((word, k) => <span key={k} className="w">{[...word].map((ch, j) => <i key={j} style={{ "--i": i++, "--r": `${((i * 47) % 50) - 25}deg` }}>{ch}</i>)}</span>)}
        </span>
      ))}
    </h1>
  );
}
