// Ordered template registry. Order and labels come from TEMPLATES so the tray,
// the invite payload and this registry can never drift apart.
import { TEMPLATES } from "../../lib/constants.js";
import classic from "./classic.jsx";
import checker from "./checker.jsx";
import comic from "./comic.jsx";
import airmail from "./airmail.jsx";
import notebook from "./notebook.jsx";
import ears from "./ears.jsx";
import ticket from "./ticket.jsx";
import starry from "./starry.jsx";
import risograph from "./risograph.jsx";
import vhs from "./vhs.jsx";
import polaroid from "./polaroid.jsx";
import confetti from "./confetti.jsx";

const MODULES = {
  classic,
  checker,
  comic,
  airmail,
  notebook,
  ears,
  ticket,
  starry,
  risograph,
  vhs,
  polaroid,
  confetti,
};

export const templates = TEMPLATES.map((entry) => {
  const module = MODULES[entry.id] || classic;
  return {
    id: entry.id,
    label: entry.label,
    Background: module.Background,
    Chrome: module.Chrome,
  };
});

export function getTemplate(id) {
  return templates.find((template) => template.id === id) || templates[0] || classic;
}

export default templates;
