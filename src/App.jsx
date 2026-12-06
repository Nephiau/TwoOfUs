import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Splash from "./components/Splash.jsx";
import WebViewBanner from "./components/WebViewBanner.jsx";
import ErrorCard from "./components/ErrorCard.jsx";
import Landing from "./screens/Landing.jsx";
import Capture from "./screens/Capture.jsx";
import Uploading from "./screens/Uploading.jsx";
import Invite from "./screens/Invite.jsx";
import Hydrate from "./screens/Hydrate.jsx";
import Studio from "./screens/Studio.jsx";
import Export from "./screens/Export.jsx";
import ViewStrip from "./screens/ViewStrip.jsx";
import {
  DEFAULT_FILTER,
  DEFAULT_LAYOUT,
  DEFAULT_TEMPLATE,
  POSE_PACKS,
} from "./lib/constants.js";
import { encodeInvite, decodeInvite, decodeStrip, readQuery } from "./lib/payload.js";
import { uploadImage, deliveryUrl, preloadImage, getCreds } from "./lib/cloudinary.js";
import { storage } from "./lib/storage.js";

const MIN_SPLASH_MS = 1200;

function emptyForm() {
  return {
    a: { n: "", c: "" },
    b: { n: "", c: "" },
    layout: DEFAULT_LAYOUT,
    posePack: POSE_PACKS[0].id,
    template: DEFAULT_TEMPLATE,
    filter: DEFAULT_FILTER,
  };
}

function friendly(code, fallback) {
  const hints = {
    BAD_LINK: "Ask your partner to resend it, or start a new session.",
    STRIP_LINK_BAD: "The link may have been cut short by your chat app.",
    CLOUDINARY_MISSING:
      "Set VITE_CLOUDINARY_CLOUD_NAME and VITE_CLOUDINARY_UPLOAD_PRESET in .env, then rebuild.",
    CLOUDINARY_REJECTED: "Check that the preset allows jpg and png uploads.",
    UPLOAD_NETWORK: "Check your connection and try again.",
    PHOTO_LOAD_FAILED: "A photo couldn't be loaded. Try reopening the link.",
    SHARE_UNSUPPORTED: "Sharing files isn't available here — download it instead.",
    EXPORT_FAILED: "The image could not be built. Try again.",
    TAMPERED_CANVAS: "The browser blocked the image. Reopen the link and retry.",
    OUTPUT_UPLOAD_FAILED: "Your image is still saved on this device.",
    CAM_PERMISSION_DENIED: "Allow camera access in your browser settings.",
    CAM_NOT_FOUND: "No camera was found on this device.",
    CAM_BUSY: "Close the other app using the camera and try again.",
    CAM_INSECURE_CONTEXT: "Open the page over https:// or on localhost.",
    CAM_UNSUPPORTED: "This browser cannot use a camera.",
    CAPTURE_FAILED: "That shot didn't save. Try again.",
  };
  return hints[code] || fallback || "Something went wrong. Try again.";
}

export default function App() {
  const [phase, setPhase] = useState("landing");
  const [role, setRole] = useState("a");
  const [form, setForm] = useState(emptyForm);
  const [shots, setShots] = useState({ a: [], b: [] });
  const [ids, setIds] = useState({ a: [], b: [] });
  const [inviteUrl, setInviteUrl] = useState(null);
  const [invitePayload, setInvitePayload] = useState(null);
  const [strip, setStrip] = useState(null);
  const [exported, setExported] = useState(null);
  const [error, setError] = useState(null);
  const [progress, setProgress] = useState({ done: 0, total: 4 });
  const [hydrate, setHydrate] = useState({ loaded: 0, total: 4 });
  const [hydrateError, setHydrateError] = useState(null);
  const [uploadError, setUploadError] = useState(null);
  const [splashDone, setSplashDone] = useState(false);
  const [lastInvite, setLastInvite] = useState(null);
  const [copied, setCopied] = useState(false);

  const mounted = useRef(true);
  // Slot index that is currently being retaken, per partner. Capture calls
  // onRetake(i) (which removes the shot) and later onShot(blob); the new shot
  // must land back at i, not at the end, or the strip reorders.
  const retakeAt = useRef({ a: null, b: null });

  const creds = getCreds();

  useEffect(() => {
    mounted.current = true;
    // storage already drops entries older than the 7-day window.
    const saved = storage.getLastInvite();
    if (saved && saved.url) setLastInvite(saved.url);
    return () => {
      mounted.current = false;
    };
  }, []);

  /* ---------------------------------------------------------------- splash */
  useEffect(() => {
    let alive = true;
    const started = Date.now();
    const fonts =
      document.fonts && document.fonts.load
        ? Promise.all([
            document.fonts.load('700 16px "Bricolage Grotesque"'),
            document.fonts.load('400 16px "Work Sans"'),
            document.fonts.load('400 16px "DM Mono"'),
            document.fonts.ready,
          ]).catch(() => null)
        : Promise.resolve(null);

    const guard = new Promise((r) => setTimeout(r, 3000));
    Promise.race([Promise.all([fonts, new Promise((r) => setTimeout(r, MIN_SPLASH_MS))]), guard]).then(
      () => {
        if (!alive) return;
        const wait = Math.max(0, MIN_SPLASH_MS - (Date.now() - started));
        setTimeout(() => alive && setSplashDone(true), wait);
      },
    );
    return () => {
      alive = false;
    };
  }, []);

  /* --------------------------------------------------------------- routing */
  useEffect(() => {
    const q = readQuery();
    if (q.r) {
      const res = decodeStrip(q.r);
      // The viewer renders its own STRIP_LINK_BAD card, so no global error here.
      setStrip(res.ok ? res.payload : null);
      setPhase("view");
      return;
    }
    if (q.s) {
      const res = decodeInvite(q.s);
      if (res.ok) {
        hydrateSession(res.payload);
      } else {
        setError({ code: res.code, message: "This invite link looks broken", hint: friendly(res.code) });
      }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  async function hydrateSession(p) {
    setInvitePayload(p);
    setRole("b");
    setForm((f) => ({
      ...f,
      a: { n: p.a.n, c: p.a.c },
      b: { n: p.b.n, c: p.b.c },
      layout: p.l,
      template: p.t || DEFAULT_TEMPLATE,
    }));
    setIds({ a: p.ids, b: [] });
    setShots({ a: [], b: [] });
    setPhase("hydrate");
    setHydrate({ loaded: 0, total: p.ids.length });
    setHydrateError(null);

    let loaded = 0;
    try {
      for (const id of p.ids) {
        await preloadImage(deliveryUrl(p.cn, id));
        loaded += 1;
        if (mounted.current) setHydrate({ loaded, total: p.ids.length });
      }
      if (!mounted.current) return;
      setPhase("capture");
    } catch {
      if (!mounted.current) return;
      setHydrateError({
        code: "PHOTO_LOAD_FAILED",
        message: "One of your partner's photos didn't load",
        hint: friendly("PHOTO_LOAD_FAILED"),
      });
    }
  }

  /* ----------------------------------------------------------------- flow */
  const startSession = useCallback(() => {
    if (!form.a.n.trim() || !form.b.n.trim()) return;
    setRole("a");
    setShots({ a: [], b: [] });
    setIds({ a: [], b: [] });
    setInviteUrl(null);
    setInvitePayload(null);
    setExported(null);
    setStrip(null);
    setError(null);
    setPhase("capture");
  }, [form.a.n, form.b.n]);

  const useLastInvite = useCallback(() => {
    if (!lastInvite) return;
    const q = lastInvite.split("?s=")[1];
    const res = q ? decodeInvite(q) : { ok: false };
    if (res.ok) {
      hydrateSession(res.payload);
    } else {
      setError({ code: "BAD_LINK", message: "That saved link no longer works", hint: friendly("BAD_LINK") });
    }
  }, [lastInvite]);

  async function handleCaptureContinue() {
    const list = shots[role];
    if (list.length !== 4) return;
    await uploadSet(role);
  }

  async function uploadSet(which) {
    const list = shots[which];
    if (!list || list.length !== 4) return;
    const { cloud, preset } = getCreds();
    if (!cloud || !preset) {
      setError({
        code: "CLOUDINARY_MISSING",
        message: "Cloudinary isn't configured",
        hint: friendly("CLOUDINARY_MISSING"),
      });
      return;
    }

    setPhase("uploading");
    setProgress({ done: 0, total: 4 });
    setUploadError(null);

    const results = new Array(4);
    let done = 0;
    try {
      await Promise.all(
        list.map(async (blob, i) => {
          const res = await uploadImage(blob, { cloud, preset });
          results[i] = res.public_id;
          done += 1;
          if (mounted.current) setProgress({ done, total: 4 });
        }),
      );
    } catch (e) {
      if (!mounted.current) return;
      const code = e?.code || "UPLOAD_NETWORK";
      const err = { code, message: "Upload failed", hint: friendly(code) };
      setUploadError(err);
      // Only credential problems need the global card; a plain network blip is
      // retried inline on the Uploading screen.
      if (code === "CLOUDINARY_MISSING" || code === "CLOUDINARY_REJECTED") {
        setError(err);
      }
      setPhase("uploading");
      return;
    }

    const nextIds = { ...ids, [which]: results };
    setIds(nextIds);

    if (which === "b") {
      setPhase("studio");
      return;
    }

    const url = encodeInvite({
      a: form.a,
      b: form.b,
      layout: form.layout,
      template: form.template,
      cloud,
      preset,
      ids: results,
    });
    if (!url) {
      setError({
        code: "BAD_LINK",
        message: "Couldn't build the invite link",
        hint: "Check that both names are filled in, then upload again.",
      });
      setPhase("uploading");
      return;
    }
    setInviteUrl(url);
    storage.setLastInvite(url);
    setLastInvite(url);
    setPhase("invite");
  }

  async function handleCopy(pageUrl = false) {
    const text = pageUrl || !inviteUrl ? window.location.href : inviteUrl;
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      setTimeout(() => mounted.current && setCopied(false), 1600);
    } catch {
      setError({ code: "COPY_FAILED", message: "Couldn't copy", hint: "Select and copy the link manually." });
    }
  }

  async function handleShareInvite() {
    if (navigator.share) {
      try {
        await navigator.share({ title: "TwoOfUs", text: "Our photobooth link", url: inviteUrl });
      } catch {
        /* user cancelled */
      }
    } else {
      handleCopy();
    }
  }

  function handleDownload() {
    if (!exported?.url) return;
    const a = document.createElement("a");
    a.href = exported.url;
    a.download = `twoofus-${form.layout}.png`;
    document.body.appendChild(a);
    a.click();
    a.remove();
  }

  function startOver() {
    try {
      window.history.replaceState({}, "", window.location.pathname);
    } catch {
      /* ignore */
    }
    setForm(emptyForm());
    setShots({ a: [], b: [] });
    setIds({ a: [], b: [] });
    setInviteUrl(null);
    setInvitePayload(null);
    setExported(null);
    setStrip(null);
    setError(null);
    setRole("a");
    setPhase("landing");
  }

  /* ------------------------------------------------------------------ view */
  const sharedCloud = invitePayload?.cn || creds.cloud;
  const aPhotoUrls = useMemo(
    () => (invitePayload ? invitePayload.ids.map((id) => deliveryUrl(sharedCloud, id)) : []),
    [invitePayload, sharedCloud],
  );
  const bPhotoUrls = useMemo(
    () => (ids.b || []).map((id) => deliveryUrl(sharedCloud, id)),
    [ids.b, sharedCloud],
  );

  const studioPhotos = { a: aPhotoUrls, b: bPhotoUrls };

  const captureRole = role;
  const ghostSrc =
    role === "b" ? (k) => aPhotoUrls[k - 1] || null : () => null;

  return (
    <div className="min-h-dvh bg-cream text-ink">
      <Splash hidden={splashDone} />
      <WebViewBanner onCopy={() => handleCopy(true)} />

      <main className={splashDone ? "" : "pointer-events-none"}>
        {phase === "landing" && splashDone && (
          <Landing
            form={form}
            onChangeForm={(patch) => setForm((f) => ({ ...f, ...patch }))}
            onStart={startSession}
            lastInvite={lastInvite}
            onUseLastInvite={useLastInvite}
          />
        )}

        {phase === "capture" && (
          <Capture
            role={captureRole}
            layout={form.layout}
            posePack={form.posePack}
            partnerName={role === "b" ? form.a.n : form.b.n}
            ghostSrc={ghostSrc}
            shots={shots[role]}
            filter={form.filter}
            onFilter={(filter) => setForm((f) => ({ ...f, filter }))}
            onShot={(blob) =>
              setShots((s) => {
                const list = [...s[role]];
                const at = retakeAt.current[role];
                if (at !== null && at >= 0 && at <= list.length) list.splice(at, 0, blob);
                else list.push(blob);
                retakeAt.current[role] = null;
                return { ...s, [role]: list };
              })
            }
            onRetake={(i) => {
              retakeAt.current[role] = i;
              setShots((s) => ({ ...s, [role]: s[role].filter((_, j) => j !== i) }));
            }}
            onContinue={handleCaptureContinue}
            onCancel={startOver}
            onError={(err) => setError({ ...err, hint: err.hint || friendly(err.code) })}
          />
        )}

        {phase === "uploading" && (
          <Uploading
            role={role}
            progress={progress}
            error={uploadError}
            onRetry={() => uploadSet(role)}
            onCancel={startOver}
          />
        )}

        {phase === "invite" && inviteUrl && (
          <Invite
            url={inviteUrl}
            names={form}
            copied={copied}
            onCopy={handleCopy}
            onShare={handleShareInvite}
            onStartOver={startOver}
          />
        )}

        {phase === "hydrate" && (
          <Hydrate
            names={form}
            loaded={hydrate.loaded}
            total={hydrate.total}
            error={hydrateError}
            onRetry={() => invitePayload && hydrateSession(invitePayload)}
          />
        )}

        {phase === "studio" && (
          <Studio
            layout={form.layout}
            template={form.template}
            photos={studioPhotos}
            names={form}
            posePack={form.posePack}
            onTemplate={(template) => setForm((f) => ({ ...f, template }))}
            onBack={startOver}
            onExported={(payload) => {
              setExported(payload);
              setPhase("export");
            }}
            onError={(err) => setError({ ...err, hint: err.hint || friendly(err.code) })}
          />
        )}

        {phase === "export" && exported && (
          <Export
            exported={exported}
            layout={form.layout}
            names={form}
            onDownload={handleDownload}
          />
        )}

        {phase === "view" && (
          <ViewStrip strip={strip} onNewSession={startOver} />
        )}
      </main>

      {error && (
        <ErrorCard
          code={error.code}
          message={error.message}
          hint={error.hint}
          primary={error.actionLabel || "OK"}
          onPrimary={() => {
            const action = error.action;
            setError(null);
            if (action) action();
          }}
        />
      )}
    </div>
  );
}
