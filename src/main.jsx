import { createRoot } from "react-dom/client";
import App from "./App.jsx";
import "./index.css";

// No StrictMode on purpose: its double-mount tears down and re-acquires the
// camera stream (causing CAM_BUSY on some devices) and re-creates the Konva
// stage mid-export. Production builds do not double-invoke effects anyway.
createRoot(document.getElementById("root")).render(<App />);
