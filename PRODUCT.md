# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users

Two people in a long-distance relationship — the owner and their partner — using their own phones,
usually on different networks and often in different time zones. They open the app from a chat link,
take photos in one sitting, and keep the result locally.

This is a personal tool, not a public product. There are no other confirmed audiences: no friend
groups, no strangers, no operator or admin role.

## Product Purpose

TwoOfUs is a long-distance photobooth: each partner takes four photos on their own device, the second
person aligns to a translucent ghost of the first person's shots, and the pair builds an eight-photo
photostrip they can keep.

It exists because a couple cannot stand in the same booth. Success is one finished strip that contains
both people, produced without an account, without a server, and without either person having to
explain the product to the other.

## Positioning

Both partners are separated in time and space, so the product's mechanism is a **link instead of a
session**: Partner A's photos are uploaded from the browser, compressed into a short `?s=` URL, and
Partner B's device rebuilds the whole studio from that URL alone — no shared database, no room code,
no simultaneous presence. The strip is composed on B's device and never rendered server-side.

## Operating Context

- Both people are on phones; one may be on a laptop. Camera permission and a secure context
  (HTTPS or localhost) are prerequisites.
- Links travel through chat apps (WhatsApp, Instagram DMs), which sometimes wrap or truncate them and
  whose in-app browsers block camera access.
- Photos and the finished strip live in one Cloudinary account (unsigned upload preset), configured at
  build time through `VITE_CLOUDINARY_*` environment values.
- The finished strip is 1800 px wide PNG (1800×3180 strip layout, 1800×1544 split layout), saved to
  the phone rather than to an account.
- Sessions are occasional, not daily; there is no history, gallery, or notification when someone opens
  a link.

## Capabilities and Constraints

Confirmed today:

- Four shots per partner, eight slots, two board layouts (`strip`, `split`).
- Per-shot review and retake before upload; five baked photo filters; 3 s / 5 s countdown.
- Ghost alignment for Partner B, with toggle and opacity.
- Konva studio: 12 templates, 16 stickers, editable caption, PNG export with download/share.
- Invite payload in `?s=` (lz-string). The finish line is the saved PNG; there is no upload-back step and no `?r=` viewer.
- **Zero backend**: no accounts, no database, no server, no signed uploads.
- **Unguessable links only**: assets are not public or listed; there is no gallery or index page.
- **Name**: "TwoOfUs".

Deliberately undecided / open:

- Retention and deletion. Nothing expires; removing assets means deleting them in the Cloudinary
  console. No cleanup flow exists and none was requested.
- Public distribution. The current credential model (owner's cloud, baked into the bundle) fits
  personal use; it was not designed for strangers.
- The visual world. The kawaii / neo-brutalist system in `twoofus.md` §9 is the current implementation;
  it was **not** confirmed as binding in this interview, so future visual work may revise it.
- City/date stamps on the strip were not confirmed as fixed.
- Solo/first-run testing mode was removed; there is no single-device path through the flow.

## Brand Commitments

- The product name is **TwoOfUs** and is fixed.
- UI copy is English; the tone is warm and plain ("no account needed — your photos live at
  unguessable links").

## Evidence on Hand

- Working implementation in this repository: `src/` (~9k LOC), `twoofus.md` (build contract),
  `docs/INTERFACES.md` (module contracts), `README.md` (setup + limits).
- Verified against the live Cloudinary account `dljs9donc` with unsigned preset `twoofus`
  (jpg + png uploads confirmed) — evidence recorded in this conversation, not in the repo.
- No users, testimonials, analytics, press, or benchmarks exist. Future work must not invent them.

## Product Principles

1. **Two phones, one artefact.** Every decision serves the moment both people end up in the same
   image; anything that does not serve that is optional.
2. **The link is the product surface.** Partner B must reach a working studio from a chat link with
   zero setup — no account, no settings, no second download.
3. **No server means honest limits.** Photos are unguessable, not private; nothing expires; the app
   says so plainly instead of implying safety it cannot provide.
4. **The booth is four shots.** The fixed 4-per-partner rhythm, reviewed and retakeable, is the
   product's shape; changing it changes every template.
5. **Keep the artefact local.** The strip belongs on the phone that made it; the cloud is a relay,
   not a library.

## Accessibility & Inclusion

Kept as implementation practice, not a confirmed product requirement: keyboard sticker placement and
deletion in the studio, visible focus rings, `aria-live` status for async work, and
`prefers-reduced-motion` support. No specific standard or user need was established in this interview.
