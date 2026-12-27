// Mounts the React app into the page.
// Entry module loaded by index.html.
import { createRoot } from "react-dom/client";
import App from "./App.jsx";
import "./index.css";

createRoot(document.getElementById("root")).render(<App />);
