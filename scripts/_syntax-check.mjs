import { transformWithOxc } from "vite";
import { readFile } from "node:fs/promises";

const files = [
  "src/index.css",
  "src/components/ui.jsx",
  "src/components/Doodles.jsx",
  "src/components/Splash.jsx",
  "src/components/WebViewBanner.jsx",
  "src/components/ErrorCard.jsx",
  "src/components/ShotStepper.jsx",
  "src/components/PhotoFrame.jsx",
  "src/screens/Landing.jsx",
  "src/screens/Capture.jsx",
  "src/screens/Invite.jsx",
  "src/screens/Uploading.jsx",
  "src/screens/Hydrate.jsx",
  "src/screens/Export.jsx",
  "src/screens/ViewStrip.jsx",
];

let bad = 0;
for (const f of files) {
  if (f.endsWith(".css")) continue;
  const code = await readFile(f, "utf8");
  try {
    await transformWithOxc(code, f, { lang: "jsx" });
    console.log("ok   ", f);
  } catch (e) {
    bad += 1;
    console.log("FAIL ", f, "\n", e.message);
  }
}
process.exit(bad ? 1 : 0);
