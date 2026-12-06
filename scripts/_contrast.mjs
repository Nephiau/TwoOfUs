import { readFile, writeFile } from "node:fs/promises";

const files = [
  "src/components/ui.jsx",
  "src/components/ErrorCard.jsx",
  "src/components/Splash.jsx",
  "src/components/WebViewBanner.jsx",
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

const map = [
  ["text-ink/25", "text-ink/40"],
  ["text-ink/30", "text-ink/45"],
  ["text-ink/35", "text-ink/55"],
  ["text-ink/40", "text-ink/55"],
  ["text-ink/45", "text-ink/60"],
  ["text-cream/45", "text-cream/70"],
  ["text-cream/50", "text-cream/70"],
];

for (const f of files) {
  let src = await readFile(f, "utf8");
  const before = src;
  for (const [a, b] of map) src = src.split(a).join(b);
  if (src !== before) {
    await writeFile(f, src);
    console.log("bumped", f);
  }
}
