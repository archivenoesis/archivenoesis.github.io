# ArchiveNoesis handoff

Updated 12 December 2026 · Windows PowerShell · `C:\Noesis\Archive`

## Start the next chat

> Read HANDOFF.md, AGENTS.md and SETUP.md. Inspect the current checkout and both staged and unstaged changes before editing. Continue from the existing Lite and Full implementation. Work directly in the project, preserve unrelated work and test your changes locally. Keep publishing separate. Wait for my next design request.

**Local lighting revision, 12 December 2026.** Full follows the device clock with fixed sunrise at 06:00 and sunset at 18:00. No location lookup or persistent override. The sun, moon and time arc stay anchored in the sky as the camera turns. Face doors restores the initial view. Drag along the projected arc or focus the time control and use arrow keys. A clock grip remains available when the roof blocks the disc. The preview holds for three seconds and eases back over twelve seconds. Escape restores local time immediately. Reduced motion skips the automatic animation. The interior retains its own lighting.

The orbit correction in `dist/hall.js` and `dist/daylight.js` passed the expanded `node test-hall.mjs` noon pan and rear-view checks. A separate Chrome check at 21:00 verified a drag after panning horizontally and vertically, disappearance behind the camera and recovery with Face doors.

Changed `dist/daylight.js` (new lazy module), `dist/architecture.js`, `dist/hall.js`, `dist/style.css`, `dist/README.md`, `AGENTS.md` and `test-hall.mjs`. Chrome 158 on Windows passed the expanded hall suite, including mouse and emulated touch drags, keyboard adjustment, timed return, reduced motion and Lite isolation. Checked desktop morning, sunset and moonlight, portrait and short landscape. No physical phone or deployment checks. Keep the new module with the local checkout.

**Local exterior revision, 12 December 2026.** `dist/craft.js` builds irregular stair remnants, clustered debris and five curling manuscript pages. Selected halves of the treads now separate along shared faults and move independently. The pages fade near the sightline, freeze with reduced motion and hide when adaptive effects are disabled. In `dist/architecture.js`, the cliffs and water now share the same crest profile so each cascade flows continuously from the terrace over the edge. No new assets or dependencies. Keep these changes local until the owner authorizes publishing.

`node test-hall.mjs` passed in Chrome 158 on Windows with AMD Radeon graphics, including touch emulation and reduced motion. Visually checked the revised waterfalls and stair fragments from the front, at maximum zoom and at an angle in a 1520 × 1000 viewport. Git whitespace checks passed. Physical phones remain untested.

**Keep work local unless the owner explicitly requests publication.** Earlier publishing approvals were for specific fixes. At handoff, local `main` was at `9b7ee4e` (celestial rings and mode switch), after `15b18d6` (3D improvements). The working tree was clean before adding this file. Recheck Git in the next chat. Live Pages and Cloudflare status were not verified for this handoff.

## Run locally

```powershell
Set-Location C:\Noesis\Archive
git status --short --branch
git log -3 --oneline
git diff
git diff --cached
```

Open [the local library](http://127.0.0.1:8000/). It responded during handoff. If the server has stopped, run `node preview.mjs` from the project root. It serves `dist/` with no build step. [The local owner demo](http://127.0.0.1:8000/admin.html#demo) keeps drafts in the browser. The Worker runs separately.

## Current experience

- **Lite** is the default illustrated catalog. Grid/list, search, filtering and saved subjects remain independent of mode. Simple was retired. Preserve the migration and the existing storage keys. The visible Lite label still uses the internal value `light` in `noesis.mode`.
- **Full** loads Three.js and WebGL 2 on demand. The reader starts outside and can orbit, zoom and use the directory. Only activating the doors enters. Face doors resets the view. Selecting an outdoor shelf queues the destination. Skip flight, reduced motion, Go outside and fallback to Lite are implemented.
- **Outside** has a floating island, fractured steps, hovering debris, waterfalls, instanced evergreens and two independent circular tracks. Keep the planets attached and the near arcs clear of the stairs and flight path.
- **Inside** has a walkable hall, stained glass, galleries, a directory globe with six independently rotating rings, and an entrance map. The open index beneath the tall window beyond the globe opens search. Use WASD, drag to look, R/F to tilt, Enter to inspect, slash to search and Escape to close. Touch navigation is supported.
- **Shelves** have three tiers of nine books each. Eight subject bays per room support 216 books when full. Each discipline starts a new case. A 200-book discipline uses eight cases. Extra cases continue in other rooms. Saved has its own paginated case beside the entrance. Only visible repository books populate lower shelves. Independent links remain accessible through the directory, search and Saved.
- **Hover** uses the entire stationary book slot plus the extended cover and a 115 ms grace period. A returning book cannot restart hover. Preserve the angled stationary-pointer regression test.

## Where to work

| Files | Responsibility |
| --- | --- |
| `dist/index.html`, `dist/style.css`, `dist/app.js` | Lite UI, shared mode radios, loading, failure recovery and shared catalog state |
| `dist/hall.js` | Full lifecycle, orbit, movement, picking, dialogs, shelf navigation and adaptive rendering |
| `dist/architecture.js` | Scene, orbits, indoor rings, book atlases, animation, hit boxes and resource disposal |
| `dist/daylight.js` | Atmospheric shader, day and night lighting, device clock and sky slider |
| `dist/craft.js` | Staircase, trees, observatory, stained glass, celestial chart and desk |
| `dist/model.js`, `dist/subjects.js`, `dist/celestial.svg` | Discovery, overrides, destinations, course artwork and shared cover ornament |
| `dist/admin.*`, `backend/worker.mjs`, `wrangler.jsonc` | Owner editor, GitHub OAuth, authenticated writes and Cloudflare assets |
| `dist/README.md`, `AGENTS.md`, `SETUP.md` | Controls, dependencies, project constraints and deployment setup |

Keep Three.js 0.180.0 and its license in `dist/vendor/` lazy-loaded. Reuse instanced geometry and materials. Preserve adaptive resolution, paused rendering behind dialogs and hidden tabs, reduced-motion behavior, and cleanup when leaving Full.

## Verification

The latest `node test-hall.mjs` run passed in Chrome 158 on Windows with AMD Radeon graphics. It covers keyboard switching during loading, door-only entry, orbit, hover stability, desk search, bookmarks, owner demo edits, graphics failure, mobile touch emulation and synthetic catalogs including 200 books in one discipline. The switch was visually checked at widths from 320 to 1280 px. Physical phones, live OAuth, real destination page content and production deployments remain unverified by those tests.

```powershell
node test-hall.mjs
git diff --check
git diff --cached --check
```

If the browser dependency is missing, install Chrome and run `npm.cmd install --no-save --no-package-lock --ignore-scripts playwright-core@1.56.1`. For owner or Worker changes, also run `node test-owner.mjs` and `node backend/test.mjs`. These use simulations. Keep fixtures out of the live catalog.

GitHub Actions publishes only `dist/` from the full repository on pushes to `main`. The Cloudflare Worker is deployed separately. Preserve `dist/library.json`, `dist/config.js` and `dist/covers/`. Keep credentials out of the repository. The checkout is the current source of work. The existing ZIP may be older.
