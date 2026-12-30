import { createRoot } from "react-dom/client";
import App from "./App.jsx";
import "./styles.css";

// Inside Claude the page can be refreshed while open; wait for anything it saved.
const hot = window.claude?.hot;
const start = (saved) => createRoot(document.getElementById("root")).render(<App saved={saved} />);
if (hot?.ready) hot.ready(start);
else start(hot?.data);
