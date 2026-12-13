# ArchiveNoesis handoff

Updated 13 December 2026 · Windows PowerShell · `C:\Noesis\Archive`

## Start the next chat

> Read HANDOFF.md, AGENTS.md and SETUP.md. Inspect the current checkout and both staged and unstaged changes before editing. Continue from the existing Lite and Full implementation. Work directly in the project, preserve unrelated work and test your changes locally. Keep publishing separate. Wait for my next design request.

**Window and wall detail, 13 December 2026.** Local changes on `main` at `76a2bcd`. In `dist/craft.js` the reading windows share new stained glass, segmented arches and raised tracery on both faces. The rose and index window have additional metalwork. Staggered masonry, stepped piers and deeper ledges continue around the exterior. `dist/architecture.js` adds tower courses and side banners. The glass still uses generated artwork. No new assets or dependencies.

Earlier in this checkout, `dist/levels.js` restored both second-floor balcony rails to the rear bridge. The exterior doors highlight on hover or keyboard focus and swing open as the camera approaches during the flight. Mobile Full mode has compact landscape controls, smaller text and a full-screen button on supported touch browsers. The button requests landscape and leaves portrait available if rotation is unsupported. Removed persistent control hints and Skip flight while retaining contextual labels. See `dist/hall.js`, `dist/architecture.js`, `dist/app.js`, `dist/index.html`, `dist/style.css` and `test-hall.mjs`. Updated `AGENTS.md` and `dist/README.md`.

Inspected the exterior and reading desks at noon and midnight. `node test-hall.mjs` passed on Windows Chrome 158 with AMD Radeon Graphics and D3D11, including all 58 window positions, daylight, stair routes, 72 shelf approaches and emulated touch. Syntax and whitespace checks passed. Physical phones and live deployment were not tested. No catalog changes or publication.

**Ground-floor cases beneath the upper galleries, 13 December 2026.** Local changes on `main` at `fa3d67f`. No catalog edits, publishing or deployment.

The entrance stairs retain their original diamond paneling and paired brass trim. The four new full-height, double-sided cases stand on Floor 1 in the open spaces beneath the upper flights. In the first room, 09 and 10 are below the stairs from Floor 2 to 3. Cases 11 and 12 sit below the flights from Floor 3 to 4. Each side has three tiers of nine, adding 216 places. There are 12 cases on Floor 1 and eight on each upper floor, plus the separate Saved case by the doors.

`dist/levels.js` uses the upper flight centres for the four cases. Movement and picking share the floor layout. `dist/architecture.js` uses the standard freestanding frames and book layout throughout, and batches the cobalt banners with gold embroidery into one draw. The globe and rings remain 19% larger, 1.06 m higher and 1.55 m farther into the hall. `dist/hall.js` and `dist/style.css` update the directory and floor plan. Also updated `test-hall.mjs`, `AGENTS.md` and `dist/README.md`. No new dependencies.

`node test-hall.mjs` passed in Windows Chrome 158 on AMD Radeon Graphics with D3D11. Checked both stair routes, cross-aisles around the four cases, 72 shelf approaches, 216 temporary books, 24 targeted selections, desk occlusion, bookmarks, room paging and touch emulation. The daylight test now samples the reading window from the aisle beside 02B because the new bookcase hides it from the entrance. Loading through orbit checks and the full flight took 10.6 seconds at 1100 × 700. The next 30 animation callbacks averaged 46 per second in this short sample. JS syntax and `node backend/test.mjs` passed. Physical phones and live OAuth remain untested.

**Aligned exterior and reading hall, 12 December 2026.** The local working tree on `main` at `12bfb43` includes the four-floor revision below and the new `dist/levels.js`. No publishing, remote changes or catalog edits.

The exterior now wraps the enlarged hall. The 33.2 × 31.7 metre interior and the outer walls use the same elevations. The glazing count fell from 144 to 58. Each reading table has one paired light with quiet leaded panes. The rear index window and entrance rose share their shape, artwork and placement across views. Solid panels, lamps, brass rail details and the entrance engraving carry through the hall. The windows remain stylized textures with separate day and night lighting. They do not render a live view through the glass.

`dist/levels.js` supplies the elevations and tower locations. `dist/craft.js` builds both faces of the glass, woodwork, piers, copper gallery roofs and the extended clock gable. `dist/architecture.js` adjusts the island, gardens, orbital tracks, lighting and marble projection. `dist/daylight.js` covers the larger building with a 96 × 64 × 128 light texture. `dist/hall.js` keeps the original front approach and increases camera distance at the rear. Updated `AGENTS.md`, `dist/README.md` and `test-hall.mjs`. All artwork is generated locally from code with no new dependencies.

`node test-hall.mjs` passed in Windows Chrome 158 on AMD Radeon Graphics with D3D11. The test compares the generated coordinates for all 58 windows between views, samples the glass at noon and midnight, checks navigation and exercises desktop and emulated touch catalogs. One 1100 × 700 run took 13.5 seconds including orbit checks and the full flight. The next 30 browser callbacks averaged 31 per second. Timings vary with load. Physical phones, live OAuth and deployment remain untested.

**Four walkable floors, 12 December 2026.** Local changes on `main` at `12bfb43`. No commit, push, deployment or live catalog changes. Include the new `dist/levels.js` in any future handoff.

Full mode now has a ground floor and three open galleries. `dist/levels.js` supplies the shared layout for both staircases, collision, landings, rear bridges, fluted supports, window desks and the 32 freestanding stacks. From the entrance, move left or right to a carpeted staircase and continue straight up. Both have a flat landing on every floor. The floor control opens the directory on the current level. The interior extends beyond the exterior footprint. The flight uses the doorway to frame the larger space.

`dist/hall.js` handles movement, floor and room selection, queued destinations, search and pagination. Eight pairs per floor fill alphabetically, 27 books on A toward the atrium then 27 on B toward the windows, all in the same discipline. Saved retains its own pages of 27 beside the entrance. Named empty categories come from the visible catalog and existing subject groups. Remaining positions are unassigned. The map at the doors shows Floor 1. `dist/style.css` styles the controls, empty states and compact directory. No new font, dependency or build step.

`dist/architecture.js` uses slimmer ID-based bindings, creates picking proxies only for populated slots, avoids rendering the far side of a case and skips marble reflections upstairs. Large catalogs use smaller cover atlases. `dist/craft.js` extends the roof panels and glass walls. `AGENTS.md`, `dist/README.md` and `test-hall.mjs` reflect the new layout. Use the current entry above earlier notes about painted upper shelves, narrow window reveals and eight single-sided cases.

Local checks passed with `node test-hall.mjs`, `node backend/test.mjs`, syntax checks and Git whitespace checks. Windows Chrome 158 on AMD Radeon Graphics with D3D11 took 10.9 seconds from requesting Full through the orbit check and complete flight at 1100 × 700. The next 30 animation callbacks averaged 50 per second. This short sample measures browser callbacks, not sustained GPU throughput. Coverage included round trips on both stairs, all 64 approaches, keyboard travel, empty disciplines, A/B sorting and selection with 200 test repositories, Saved pagination, a second room, upper-floor search, context loss, Lite fallback and local editor preview. Checked portrait and landscape touch emulation with a larger synthetic catalog. Physical mobile hardware, live OAuth and deployments were not tested.

**Local directory and book revision, 12 December 2026.** Uncommitted on `main` at `a479d32`. Keep prior local work, including the new `dist/firmament.js`. Nothing published.

`dist/architecture.js` draws an engraved room plan for both the entrance wall and Directory menu. The directory globe has a new enamel plaque and brass trim. Slim rear supports leave the leftmost spines visible. `dist/hall.js` links the plan keys to the shelf list, offers a collapsible plan on small screens and aims direct jumps at the new slots. `dist/style.css` uses the Palatino family with system serif fallbacks in Full. The exact font varies by device. No font download, new asset or build step.

The Full shelves and Saved case use natural English title order before pagination, with code and stable ID as tie breakers. The original catalog order used by Lite and search remains intact. Up to nine books occupy the eye-level tier. Longer collections fill tiers from top to bottom. Each row starts at the left upright. The book ID sets binding color, height and thickness. The shared layout supplies mesh dimensions, hover proxies and direct navigation. Shelf edges and the bookcase beside the doors are clear even when the first tier contains a single book.

Updated `AGENTS.md`, `dist/README.md` and `test-hall.mjs`. `node test-hall.mjs` and `node backend/test.mjs` passed in the local checkout. Checked binding identity after reordering, left alignment, hover from an angle, Physics map navigation, three tiers, Saved pagination, direct book jumps and title sorting with reversed catalog ordering. Windows Chrome 158 on AMD Radeon Graphics via D3D11 was used for the desktop and emulated touch checks. Inspected directory layouts from 320 to 1440 pixels wide, including portrait, landscape and a tablet viewport. Syntax and Git whitespace checks passed. Physical phones and live deployments were not tested.

**Local window and shadow revision, 12 December 2026.** All changes remain local and uncommitted on `main` at `a479d32`. Keep the earlier sky, lighting and roof work, including the new `dist/firmament.js`. No publication or remote changes.

The outside keeps both rows of tall arched windows. The inner walls sit farther behind the fixed cases, leaving shelf faces, book picking, collisions and navigation intact. Four narrow stained-glass openings between ground-floor cases and ten in the gallery share one new texture and one draw. Their light falls on the shelf edges and marble. At night the glass and light shafts dim, and shelf silhouettes break up the glow on the outside. This uses separate layers with simulated light transmission. There is no live view through the glass into the other scene.

`dist/craft.js` contains the glass, frames and gallery spacing. `dist/architecture.js` builds the reveals, splits the shelf runs, shades the exterior glazing and projects the pattern onto the floor. `dist/daylight.js` samples the clock indoors, keeps reduced-motion updates on a timer and bakes soft contact shading beside the lamp spill in a single 1.125 MiB texture. Direct sun and moon shadows remain cached. Updated `AGENTS.md`, `dist/README.md` and `test-hall.mjs`. No new dependencies, model downloads or build steps.

`node test-hall.mjs`, `node backend/test.mjs`, JS syntax and Git whitespace checks passed locally. In Windows Chrome 158 on AMD Radeon Graphics via D3D11, the 1100 × 700 front view stayed at 98 draws and 165,526 triangles. The main hall arrival view moved from 61 draws and 114,083 triangles to 62 and 115,559 before reflections. The last fixed-resolution sample with idle pacing disabled averaged 60 fps outside and 40 fps inside including reflections. Timings vary. At noon and midnight the contrast between shelf lettering and backing measured 131 and 129 on a 0–255 scale. Compared frames with and without directional shadows from five views. Chrome portrait and landscape touch emulation, day and night views, and returning outside passed with no WebGL errors. No physical phone or live deployment was tested.

**Local tree and roof revision, 12 December 2026.** Work remains local and uncommitted on `main` at `a479d32`. `dist/craft.js` now shares the dome center, height, rib orientation, roof pitch and clock placement between the copper exterior and the reading hall. The new ceiling replaces the earlier barrel vault described below. The sun sits beneath the lantern. The pitched ceiling over the rear gallery carries the lunar phases. `dist/firmament.js` draws the circular chart using the exterior star clouds. Keep this new file with the other changes. `dist/architecture.js` closes the upper walls, supports the dome with gallery arches and updates the trees when the exterior camera moves. Hold R from the entrance to see the dome.

All 116 evergreens in `dist/craft.js` share a generated texture for the canopy, side branches and near detail. Each tree has 24 permanent triangles. Nearby trees add 102 triangles each in a second instanced draw, scaling branches outward as their projected height increases. The permanent shapes cast the cached shadows. The shared texture uses 1024 × 1024 pixels, or 512 × 512 on smaller screens. No new dependencies, downloads or build steps. Updated `test-hall.mjs`, `AGENTS.md`, `dist/README.md` and this handoff.

Measured in Chrome 158 on Windows, AMD Radeon Graphics via ANGLE D3D11, with the bundled catalog, 1100 × 700 viewport, 1× resolution and noon lighting. Idle pacing and adaptive resolution were disabled for comparison. The entrance view dropped from 38,288 to 2,988 tree triangles and from 200,826 to 165,526 total triangles, with draws down from 100 to 98. A close rear orbit used 7,986 tree triangles. The final front and orbit samples averaged 60 and 59 fps respectively. These are local samples and will vary by device.

`node test-hall.mjs` passed with updated checks for the sun under the lantern and for tree detail when zooming and turning. The tree check also passed at 1536 × 960, 1100 × 700, 390 × 844 and 844 × 390. Checked the rear gable, canopy from above, gallery arches and dome in Chrome. Portrait and landscape touch emulation, including dragging up and returning outdoors, produced no WebGL errors. JavaScript syntax checks, Git whitespace checks and `node backend/test.mjs` passed. Physical phones and live deployment remain untested. Nothing published.

**Local night sky and vaulted ceiling, 12 December 2026.** The new lazy module `dist/firmament.js` generates the Milky Way, a fixed field of stars, a textured moon and the vaulted ceiling. Keep this file with the other uncommitted changes. The sky is an artistic interpretation independent of location. The hall has six constellation panels, a compass star, a sun and a crescent set into three raised brass mounts. Drag upward or hold R inside the doors to see the vault. `dist/daylight.js` fades the stars near moonlight, the horizon and daybreak. `dist/architecture.js` builds the mounts, fan ornaments, lamp brackets and ribs. Updated `dist/README.md`, `AGENTS.md` and `test-hall.mjs`. No additional dependencies or external artwork. Nothing published.

The expanded `node test-hall.mjs` suite passed in Chrome 158 on Windows, including the view up from the entrance, Lite isolation, sky direction, time controls, bookmarks and touch navigation. The midnight sky measured 33.35 toward the moon and 13.9 opposite on the 0–255 scale. At 1100 × 700, 1× resolution, an AMD Radeon Graphics orbit sample averaged 60 fps. The night entrance used 101 draws, one more than the prior lighting pass. Generating the desktop Milky Way took 206 ms in that run. Verified portraits and landscape in Chrome emulation. A one-step synthetic fling suppressed the next button click in Chrome. A paced touch drag to view the ceiling followed by one tap on Go outside passed with no WebGL errors. Physical phones remain untested. JavaScript syntax and Git whitespace checks passed.

**Local night lighting and rendering revision, 12 December 2026.** Started from clean `main` at `a479d32`. Changes remain uncommitted and unpublished. The visible sun or moon now supplies the world direction for the key light, cached shadows, sky scattering and cloud banks. The sky opposite the moon is darker. Lower ambient light leaves the porch, lamps and windows to light nearby stone. The warm spill uses a generated 576 KiB volume with no extra lights per window. The clock still uses local time and the existing illustrative sunrise and sunset times.

`dist/daylight.js` handles the direction, light volume and time control. `dist/architecture.js`, `dist/craft.js` and `dist/hall.js` batch the stairs, debris, spray and fittings, simplify small geometry, stream more distant covers on approach and keep separate hall and exterior lighting. Both scenes share depth through the entrance. A tiny view down the aisle during loading prepares the first visible materials. Floor reflections reuse the main shader programs. No new dependencies, assets or build steps. Updated `test-hall.mjs`, `AGENTS.md` and `dist/README.md`.

Compared with `a479d32` in headless Chrome 158 on Windows, AMD Radeon Graphics via ANGLE D3D11, at 1100 × 700 with the bundled catalog and 1× render resolution. The local benchmark used a fixed sky time and disabled idle pacing and adaptive resolution for the comparison. At 22:00 the front view fell from 189 draws and 321,270 triangles to 100 and 198,810. The back view went from 183 to 94 draws. The main hall arrival view went from 208,654 to 113,154 triangles before reflections. The largest frame interval during the entrance flight fell from 1,456 ms to 21 ms in the comparison runs. Timing varies with the GPU, browser cache and system load.

A separate 360-frame orbit sample averaged 60 fps on both versions. Average draw calls dropped from 185 to 96 and CPU time spent submitting a frame from 4.04 to 3.49 ms. Preparing the entrance earlier increased the number of resident textures during orbit from 15 to 40 in that sample. The new light volume adds 576 KiB.

The expanded `node test-hall.mjs` suite passed. The facade averaged 84.9 at noon and 33.6 at midnight on a 0–255 brightness scale. At midnight the sky averaged 31.65 toward the moon and 10.65 in the opposite direction. A separate Chrome touch check at 390 × 844, 844 × 390 and 320 × 640 verified the moon control and a resize inside the hall. `node backend/test.mjs` passed with mock responses. JavaScript syntax and Git whitespace checks passed. Physical phones, live OAuth and deployment remain untested.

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
| `dist/firmament.js` | Milky Way, fixed stars, lunar markings and celestial dome artwork |
| `dist/craft.js` | Staircase, instanced evergreens, shared roof profile, observatory, inner dome, stained glass and desk |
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
