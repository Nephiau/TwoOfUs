/**
 * Payload round-trip / rejection test — plain Node ESM, no test framework.
 *
 *   node scripts/test-payload.mjs
 *
 * Exercises `src/lib/payload.js` exactly as the browser would use it, minus the
 * DOM: `readQuery` must return nulls in Node because there is no `window`.
 * Prints "ok" and exits 0 on success; throws (exit 1) on the first failure.
 */

import assert from "node:assert/strict";
import LZString from "lz-string";

import {
  encodeInvite,
  decodeInvite,
  encodeStrip,
  decodeStrip,
  readQuery,
  aIdsToSlots,
} from "../src/lib/payload.js";
import { SLOT_ORDER } from "../src/lib/constants.js";

/* ------------------------------------------------------------------ */
/* Fixtures                                                            */
/* ------------------------------------------------------------------ */

const A_IDS = [
  "twoofus/a1_ab12cd34",
  "twoofus/a2_ij90kl12",
  "twoofus/a3_qr56st78",
  "twoofus/a4_yz34ab56",
];

const INVITE = {
  a: { n: "Ann", c: "Bangkok" },
  b: { n: "Ben", c: "Oslo" },
  layout: "strip",
  template: "classic",
  cloud: "my-cloud-name",
  preset: "twoofus_unsigned",
  ids: A_IDS,
};

const STRIP = {
  cloud: "my-cloud-name",
  id: "twoofus/out/strip_ab12cd34",
  layout: "split",
  template: "starry",
  a: { n: "Ann" },
  b: { n: "Ben" },
  ts: 1767225600,
};

let checks = 0;

function ok(condition, label) {
  checks += 1;
  assert.ok(condition, label);
}

function eq(actual, expected, label) {
  checks += 1;
  assert.deepEqual(actual, expected, label);
}

function paramOf(url, key) {
  const index = url.indexOf(`?${key}=`);
  assert.ok(index >= 0, `URL has ?${key}=: ${url}`);
  return url.slice(index + key.length + 2);
}

/** Build a `?s=` value from arbitrary JSON, bypassing encodeInvite. */
function encodeRaw(value) {
  return LZString.compressToEncodedURIComponent(JSON.stringify(value));
}

/* ------------------------------------------------------------------ */
/* 1. Invite round-trip                                                */
/* ------------------------------------------------------------------ */

const inviteUrl = encodeInvite(INVITE);
ok(typeof inviteUrl === "string" && inviteUrl.length > 0, "encodeInvite returns a URL");
ok(inviteUrl.includes("?s="), "invite URL uses ?s=");
ok(inviteUrl.length < 500, `invite URL stays under 500 chars (${inviteUrl.length})`);

const inviteOut = decodeInvite(paramOf(inviteUrl, "s"));
eq(inviteOut.ok, true, "invite decodes");
if (inviteOut.ok) {
  eq(inviteOut.payload.v, 3, "invite version");
  eq(inviteOut.payload.cn, INVITE.cloud, "invite cloud");
  eq(inviteOut.payload.ps, INVITE.preset, "invite preset");
  eq(inviteOut.payload.l, INVITE.layout, "invite layout");
  eq(inviteOut.payload.t, INVITE.template, "invite template");
  eq(inviteOut.payload.a, { n: "Ann", c: "Bangkok" }, "invite partner A");
  eq(inviteOut.payload.b, { n: "Ben", c: "Oslo" }, "invite partner B");
  eq(inviteOut.payload.ids, A_IDS, "invite carries A's 4 ids in capture order");
  eq(inviteOut.payload.ids.length, 4, "invite ids are 4 long, not 8");
}

// The payload carries A only — the old 8-id shape must be rejected.
eq(decodeInvite(encodeRaw({ ...INVITE, v: 3, cn: INVITE.cloud, l: "strip", t: "classic", ids: [...A_IDS, ...A_IDS] })).ok, false, "8 ids rejected");

// No preset → still valid, `ps` simply absent (falls through to storage/env).
const noPreset = encodeInvite({ ...INVITE, preset: "" });
const noPresetOut = decodeInvite(paramOf(noPreset, "s"));
ok(noPresetOut.ok === true && !("ps" in noPresetOut.payload), "absent preset round-trips");

// Invalid template falls back to classic, invalid layout is fatal.
const badTemplate = decodeInvite(paramOf(encodeInvite({ ...INVITE, template: "nope" }), "s"));
ok(badTemplate.ok === true && badTemplate.payload.t === "classic", "bad template → classic");

// Both layouts round-trip.
for (const layout of ["strip", "split"]) {
  const out = decodeInvite(paramOf(encodeInvite({ ...INVITE, layout }), "s"));
  ok(out.ok && out.payload.l === layout, `layout ${layout} round-trips`);
}

// Control characters and over-long text are sanitised, not fatal.
const dirty = decodeInvite(
  paramOf(
    encodeInvite({
      ...INVITE,
      a: { n: "  Ann\u0000\u0007  ", c: "Bangkok".repeat(10) },
      b: { n: "Ben\nJamin", c: "Os" },
    }),
    "s",
  ),
);
ok(dirty.ok === true, "dirty invite decodes");
if (dirty.ok) {
  ok(!/[\u0000-\u001F]/.test(dirty.payload.a.n), "control chars stripped from name");
  ok(dirty.payload.a.n.length <= 24, "name clamped to 24");
  ok(dirty.payload.a.c.length <= 32, "city clamped to 32");
  eq(dirty.payload.b.n, "Ben Jamin", "newline collapsed to a space");
}

/* ------------------------------------------------------------------ */
/* 2. Strip round-trip                                                 */
/* ------------------------------------------------------------------ */

const stripUrl = encodeStrip(STRIP);
ok(stripUrl.includes("?r="), "strip URL uses ?r=");
ok(stripUrl.length < 500, `strip URL stays under 500 chars (${stripUrl.length})`);

const stripOut = decodeStrip(paramOf(stripUrl, "r"));
eq(stripOut.ok, true, "strip decodes");
if (stripOut.ok) {
  eq(stripOut.payload.v, 1, "strip version");
  eq(stripOut.payload.cn, STRIP.cloud, "strip cloud");
  eq(stripOut.payload.id, STRIP.id, "strip id");
  eq(stripOut.payload.l, STRIP.layout, "strip layout");
  eq(stripOut.payload.t, STRIP.template, "strip template");
  eq(stripOut.payload.a, { n: "Ann" }, "strip partner A");
  eq(stripOut.payload.b, { n: "Ben" }, "strip partner B");
  eq(stripOut.payload.ts, STRIP.ts, "strip timestamp");

// App.jsx passes Date.now() (ms); the payload must still carry seconds.
const msStrip = decodeStrip(paramOf(encodeStrip({ ...STRIP, ts: 1767225600000 }), "r"));
ok(msStrip.ok === true && msStrip.payload.ts === 1767225600, "ms timestamp normalised to seconds");
const noTs = decodeStrip(paramOf(encodeStrip({ ...STRIP, ts: undefined }), "r"));
ok(noTs.ok === true && noTs.payload.ts > 0, "missing timestamp defaults to now");
}

/* ------------------------------------------------------------------ */
/* 3. Malformed / hostile input — never throws, always { ok:false }     */
/* ------------------------------------------------------------------ */

const BAD_INVITES = [
  ["undefined", undefined],
  ["null", null],
  ["empty string", ""],
  ["not lz-string", "$$$$$$$$"],
  ["truncated lz-string", paramOf(inviteUrl, "s").slice(0, 8)],
  ["random text", "hello world"],
  ["JSON but not an object", encodeRaw("nope")],
  ["JSON array", encodeRaw([1, 2, 3])],
  ["empty object", encodeRaw({})],
  ["wrong version 1", encodeRaw({ ...INVITE, v: 1, cn: "my-cloud-name", l: "strip", t: "classic", ids: A_IDS })],
  ["wrong version 2", encodeRaw({ ...INVITE, v: 2, cn: "my-cloud-name", l: "strip", t: "classic", ids: A_IDS })],
  ["wrong version 4", encodeRaw({ ...INVITE, v: 4, cn: "my-cloud-name", l: "strip", t: "classic", ids: A_IDS })],
  ["missing version", encodeRaw({ ...INVITE, cn: "my-cloud-name", l: "strip", t: "classic", ids: A_IDS })],
  ["bad cloud name", encodeRaw({ v: 3, cn: "BAD CLOUD!", l: "strip", t: "classic", a: { n: "A" }, b: { n: "B" }, ids: A_IDS })],
  ["missing cloud", encodeRaw({ v: 3, l: "strip", t: "classic", a: { n: "A" }, b: { n: "B" }, ids: A_IDS })],
  ["bad layout", encodeRaw({ v: 3, cn: "c1", l: "grid", t: "classic", a: { n: "A" }, b: { n: "B" }, ids: A_IDS })],
  ["too few ids", encodeRaw({ v: 3, cn: "c1", l: "strip", t: "classic", a: { n: "A" }, b: { n: "B" }, ids: A_IDS.slice(0, 3) })],
  ["too many ids", encodeRaw({ v: 3, cn: "c1", l: "strip", t: "classic", a: { n: "A" }, b: { n: "B" }, ids: [...A_IDS, "twoofus/a5_x1"] })],
  ["ids not an array", encodeRaw({ v: 3, cn: "c1", l: "strip", t: "classic", a: { n: "A" }, b: { n: "B" }, ids: "nope" })],
  ["id with spaces", encodeRaw({ v: 3, cn: "c1", l: "strip", t: "classic", a: { n: "A" }, b: { n: "B" }, ids: ["bad id", ...A_IDS.slice(1)] })],
  ["id too long", encodeRaw({ v: 3, cn: "c1", l: "strip", t: "classic", a: { n: "A" }, b: { n: "B" }, ids: ["x".repeat(81), ...A_IDS.slice(1)] })],
  ["missing names", encodeRaw({ v: 3, cn: "c1", l: "strip", t: "classic", a: {}, b: {}, ids: A_IDS })],
  ["blank names", encodeRaw({ v: 3, cn: "c1", l: "strip", t: "classic", a: { n: "   " }, b: { n: "B" }, ids: A_IDS })],
  ["oversize json", "A".repeat(5000)],
];

for (const [label, value] of BAD_INVITES) {
  let result;
  try {
    result = decodeInvite(value);
  } catch (error) {
    throw new Error(`decodeInvite threw on "${label}": ${error && error.message}`);
  }
  eq(result.ok, false, `rejects ${label}`);
  eq(result.code, "BAD_LINK", `"${label}" reports BAD_LINK`);
}

const BAD_STRIPS = [
  ["undefined", undefined],
  ["null", null],
  ["empty string", ""],
  ["not lz-string", "!!!not-lz"],
  ["wrong version", encodeRaw({ ...STRIP, v: 2 })],
  ["wrong version 3", encodeRaw({ ...STRIP, v: 3 })],
  ["missing id", encodeRaw({ v: 1, cn: "c1", l: "strip", t: "classic", a: { n: "A" }, b: { n: "B" }, ts: 1 })],
  ["bad id", encodeRaw({ v: 1, cn: "c1", id: "has space", l: "strip", t: "classic", a: { n: "A" }, b: { n: "B" }, ts: 1 })],
  ["missing names", encodeRaw({ v: 1, cn: "c1", id: "twoofus/out/x1", l: "strip", t: "classic", a: {}, b: {}, ts: 1 })],
  ["oversize", "B".repeat(5000)],
];

for (const [label, value] of BAD_STRIPS) {
  let result;
  try {
    result = decodeStrip(value);
  } catch (error) {
    throw new Error(`decodeStrip threw on "${label}": ${error && error.message}`);
  }
  eq(result.ok, false, `rejects strip ${label}`);
  eq(result.code, "STRIP_LINK_BAD", `"${label}" reports STRIP_LINK_BAD`);
}

/* ------------------------------------------------------------------ */
/* 4. Encoders refuse impossible input instead of emitting a dead link */
/* ------------------------------------------------------------------ */

eq(encodeInvite({ ...INVITE, cloud: "" }), "", "encodeInvite refuses a missing cloud");
eq(encodeInvite({ ...INVITE, cloud: "Not A Cloud" }), "", "encodeInvite refuses an invalid cloud");
eq(encodeInvite({ ...INVITE, ids: [] }), "", "encodeInvite refuses with no ids");
eq(encodeInvite({ ...INVITE, ids: A_IDS.slice(0, 3) }), "", "encodeInvite refuses with only 3 ids");
eq(encodeInvite(undefined), "", "encodeInvite tolerates undefined");
eq(encodeStrip({ ...STRIP, id: "" }), "", "encodeStrip refuses a missing id");
eq(encodeStrip({ ...STRIP, cloud: "" }), "", "encodeStrip refuses a missing cloud");
eq(encodeStrip(null), "", "encodeStrip tolerates null");

// Unknown extra keys are ignored, never dereferenced.
const extra = decodeInvite(encodeRaw({
  v: 3, cn: "c1", l: "strip", t: "classic",
  a: { n: "A", c: "C" }, b: { n: "B", c: "D" },
  ids: A_IDS, evil: { nested: true }, __proto__: { polluted: true },
}));
ok(extra.ok === true, "unknown keys are ignored");

/* ------------------------------------------------------------------ */
/* 5. Slot expansion + readQuery without a window                      */
/* ------------------------------------------------------------------ */

const slots = aIdsToSlots(A_IDS);
eq(slots.length, SLOT_ORDER.length, "slot expansion is 8 long");
eq(slots, [A_IDS[0], null, A_IDS[1], null, A_IDS[2], null, A_IDS[3], null],
  "A's ids land in A slots, B slots stay null");
eq(aIdsToSlots(null), new Array(8).fill(null), "aIdsToSlots tolerates null");

eq(readQuery(), { s: null, r: null }, "readQuery is null-safe with no window");

/* ------------------------------------------------------------------ */

process.stdout.write(`ok (${checks} assertions)\n`);
