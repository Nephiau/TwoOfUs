/**
 * TwoOfUs — shutter sound (WS1).
 *
 * A two-click mechanical shutter synthesised with WebAudio, so there is no
 * audio asset to download and no third-party dependency.
 *
 * Browser rules that shape this file:
 *   • An AudioContext created outside a user gesture starts "suspended", so it
 *     is created (and resumed) lazily inside `playShutter()`, which is only
 *     ever called from a tap.
 *   • iOS needs the context to be unlocked by a gesture before it makes sound;
 *     `resume()` inside the gesture is what does that.
 *   • Anything unsupported (no AudioContext, blocked constructor, autoplay
 *     policy) must be a silent no-op — a missing click never blocks a capture.
 */

let ctx = null;
let master = null;
let broken = false;

function AudioCtor() {
  if (typeof window === "undefined") return null;
  return window.AudioContext || window.webkitAudioContext || null;
}

function ensureContext() {
  if (broken) return null;
  const Ctor = AudioCtor();
  if (!Ctor) {
    broken = true;
    return null;
  }
  try {
    if (!ctx) {
      ctx = new Ctor();
      master = ctx.createGain();
      master.gain.value = 0.5;
      master.connect(ctx.destination);
    }
    // A gesture may resume a context the browser suspended earlier.
    if (ctx.state === "suspended" && typeof ctx.resume === "function") {
      const resumed = ctx.resume();
      if (resumed && typeof resumed.catch === "function") resumed.catch(() => {});
    }
    return ctx;
  } catch {
    broken = true;
    ctx = null;
    master = null;
    return null;
  }
}

/**
 * One short burst of filtered noise with a fast decay — the "clack" component.
 * @param {AudioContext} audio
 * @param {number} at time (context clock)
 * @param {number} gain peak gain
 * @param {number} duration seconds
 * @param {number} freq band-pass centre
 */
function noiseClick(audio, at, gain, duration, freq) {
  const frames = Math.max(1, Math.floor(audio.sampleRate * duration));
  const buffer = audio.createBuffer(1, frames, audio.sampleRate);
  const channel = buffer.getChannelData(0);
  for (let i = 0; i < frames; i += 1) {
    // White noise shaped by a linear decay envelope.
    channel[i] = (Math.random() * 2 - 1) * (1 - i / frames);
  }

  const source = audio.createBufferSource();
  source.buffer = buffer;

  const filter = audio.createBiquadFilter();
  filter.type = "bandpass";
  filter.frequency.value = freq;
  filter.Q.value = 0.8;

  const envelope = audio.createGain();
  envelope.gain.setValueAtTime(Math.max(0.0001, gain), at);
  envelope.gain.exponentialRampToValueAtTime(0.0001, at + duration);

  source.connect(filter);
  filter.connect(envelope);
  envelope.connect(master || audio.destination);

  source.start(at);
  source.stop(at + duration + 0.01);
}

/** A low sine "thunk" under the first click, for body. */
function thunk(audio, at, gain, duration, freq) {
  const osc = audio.createOscillator();
  osc.type = "sine";
  osc.frequency.setValueAtTime(freq, at);
  osc.frequency.exponentialRampToValueAtTime(freq * 0.55, at + duration);

  const envelope = audio.createGain();
  envelope.gain.setValueAtTime(Math.max(0.0001, gain), at);
  envelope.gain.exponentialRampToValueAtTime(0.0001, at + duration);

  osc.connect(envelope);
  envelope.connect(master || audio.destination);
  osc.start(at);
  osc.stop(at + duration + 0.01);
}

/**
 * Play the shutter. Safe to call anywhere; does nothing when WebAudio is
 * unavailable or the page has not been unlocked by a gesture yet.
 * @returns {void}
 */
export function playShutter() {
  const audio = ensureContext();
  if (!audio) return;

  try {
    const now = audio.currentTime + 0.005; // tiny lead-in avoids a click artefact
    // Click 1: mirror-up. Click 2: mirror-down, quieter and a touch duller.
    noiseClick(audio, now, 0.9, 0.03, 2600);
    thunk(audio, now, 0.35, 0.05, 180);
    noiseClick(audio, now + 0.075, 0.42, 0.045, 1700);
  } catch {
    // Scheduling on a closed/interrupted context must never bubble into a shot.
  }
}

/**
 * Optional: create/resume the context without playing anything. Call from a
 * gesture handler (e.g. the "Take photo" button's first press) to guarantee the
 * later click is unlocked, because the countdown ends ~3 s after the tap and
 * iOS will not start a fresh context outside a gesture. Silent when
 * unsupported.
 * @returns {void}
 */
export function primeShutter() {
  ensureContext();
}

export default playShutter;
