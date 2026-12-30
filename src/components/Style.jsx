import { useState } from "react";
import Dance from "./Dance.jsx";
import { DEFAULT_LINE } from "../lib/deck.js";
import { PALETTES } from "../lib/palettes.js";

export default function Style({ state, dispatch }) {
  const set = (patch) => dispatch({ type: "set", patch });
  const [error, setError] = useState("");
  const pick = (f) => {
    if (!f) return;
    const img = new Image(), url = URL.createObjectURL(f);
    img.onload = () => {
      const s = Math.min(img.width, img.height), c = document.createElement("canvas");
      c.width = c.height = 640;
      c.getContext("2d").drawImage(img, (img.width - s) / 2, (img.height - s) * 0.2, s, s, 0, 0, 640, 640);
      URL.revokeObjectURL(url); setError(""); set({ photo: c });
    };
    img.onerror = () => { URL.revokeObjectURL(url); setError("Couldn't open that image. Try a JPG or PNG."); };
    img.src = url;
  };
  return (
    <>
      <Dance>Make it yours</Dance>
      <label className="name">Name on the cards<input id="name" value={state.name} maxLength={40} autoComplete="name" placeholder="Your name" onChange={(e) => set({ name: e.target.value })} /></label>
      <fieldset className="swatches">
        <legend>Colours</legend>
        {Object.entries(PALETTES).map(([k, p]) => (
          <label key={k}>
            <input type="radio" name="palette" value={k} checked={state.palette === k} onChange={() => set({ palette: k })} />
            <span className="sw" style={{ background: p.main }}>{[p.ink, p.pop, p.alt, p.deep].map((c, i) => <i key={i} style={{ background: c }} />)}</span>
            {p.label}
          </label>
        ))}
      </fieldset>
      <label className="line">Cover line<input id="line" value={state.line} maxLength={80} placeholder={DEFAULT_LINE} onChange={(e) => set({ line: e.target.value })} /></label>
      <div className="photo">
        <label className="ghost"><input type="file" accept="image/*" onChange={(e) => { pick(e.target.files[0]); e.target.value = ""; }} />{state.photo ? "Change photo" : "Add a photo"}</label>
        {state.photo && <button type="button" className="text" onClick={() => set({ photo: null })}>Remove</button>}
        <small>Optional. It goes on the stamp and stays on your device.</small>
      </div>
      {error && <p className="error" role="alert">{error}</p>}
      <label className="tick"><input type="checkbox" checked={state.showLink} onChange={(e) => set({ showLink: e.target.checked })} />Print a link to this site on the last card</label>
    </>
  );
}
