# ArchiveNoesis project instructions

ArchiveNoesis is a study library for digital textbooks, interactive reviewers, practice exercises and mock exams. Readers need to find a subject and open it quickly. The owner wants Full mode to feel like exploring a real place.

## Start here

Read SETUP.md and inspect the current checkout and Git diff before making changes. Edit the project files directly. Keep unrelated work intact. Check what has actually been implemented before treating a design goal as complete.

This handoff contains Lite and walkable Full modes, automatic discovery, an owner dashboard and a Cloudflare Worker. Keep model branding out of the interface. The Full lifecycle and controls live in dist/hall.js. Geometry, material generation, cover streaming and picking targets live in dist/architecture.js. dist/craft.js builds the broken staircase, trees, garden, copper roof and stained glass. dist/inlay.js draws the shared architectural ornament, fabrics and book decoration. Keep those modules and dist/vendor lazy. See dist/README.md for local testing and dependency details.

## Two reader modes

| Mode | Experience |
| --- | --- |
| Lite | Keep the existing animated 2D site for weaker devices. Retain the floating library illustration, illustrated cards, grid/list switch and mobile layout. |
| Full | Render a real 3D floating library. Start in orbit, fly through the entrance only after the reader selects the doors, then let readers roam the interior and choose books by category. |

Keep the Lite and Full radio buttons independent of grid/list. Use Lite by default and Full by explicit choice. Migrate retired Simple mode to Lite with a list default when no list preference exists. Keep the existing noesis.mode values `light` for Lite and `full` for Full. Preserve migration from noesis.simple without losing noesis.saved or the list preference. Let readers leave Full during loading, during the flight and while exploring.

## Full mode experience

1. **Outside while loading.** Show loading milestones over the floating island, temple facade and staircase against an open sky. Use the existing cobalt engraving in dist/temple.webp as the architectural reference. Start with a lightweight exterior while the interior and catalog load. Keep a visible entrance as the focal point. Show honest progress based on work completed. Allow cached subjects to get the reader inside if GitHub is slow.
2. **Enter the building.** Wait in the exterior orbit after loading. Only a click, tap or keyboard activation of the doors starts the flight. Face doors only resets the orbit. Choosing a shelf outside queues it for arrival. Frame the columns as the camera passes between them. Let the bright sky give way to a warmly lit reading hall. Ease to a stop at eye height facing the directory. Avoid clipping, abrupt cuts, artificial loading delays and camera roll. Highlight the closed doors on hover or keyboard focus. Let them swing open only as the camera approaches during the flight. Keep the bottom clear of control hints and Skip flight. Honor reduced motion.
3. **Hand over movement.** The doors and Go outside button open a full orbit. Verify mouse, keyboard and touch controls, zoom and re-entry. Readers can walk, turn, approach shelves and inspect individual books from different angles. Build navigable geometry with real depth, occlusion and collisions. A zoom into the illustration or a prerecorded tour alone does not meet the goal. Give the room a recognizable central landmark and a way back to the entrance.
4. **Browse by discipline.** Give categories readable signs, distinctive shelf markers and logical locations. Use the live catalog to place books. Selecting a spine reveals its cover, course code, title, description, bookmark, destination and source when available. Open external material only after an explicit action. Closing details returns the reader to the same shelf.
5. **Keep study tasks fast.** Search and saved subjects remain available from anywhere. A reader can go straight to a shelf, open a result immediately or switch to Lite. Include a directory and a reset-position action so nobody gets lost.

Use original architecture, materials and ambient details. Suggested touches include moving clouds below the island, daylight across balconies, subtle dust in shafts of light and a book easing out of its shelf. Prioritize spatial clarity, readable text and smooth interaction. The library should still work with every decorative effect disabled.

The lazy Full module dist/daylight.js controls the exterior sky, shadows and time preview. Follow the device clock without requesting location. Keep the sun and moon draggable with touch and mouse, with keyboard access and automatic return to local time. Preview gestures must leave the orbit and doors alone. Keep the indoor lighting stable and clear the reduced-motion clock timer when leaving Full.

The clock above the index and its garden face use localSeconds from the device even while the sky is in preview. Keep the hands clockwise from both viewpoints. The two faces share a dial texture. In reduced motion show only hour and minute hands and reuse the existing minute wake-up.

Keep dist/firmament.js lazy with the rest of Full. It generates the Milky Way, lunar surface, fixed stars, illustrated dome and celestial globe. The globe shares the dome's constellations and the ceiling panels use the exterior Moon's surface. Keep the sky and dome's star clouds in sync and the stars anchored in world space. In dist/craft.js, observatory and innerRoof use the same roofProfile. Keep the sun under the lantern, the dome ribs aligned to the copper seams and the rear rafters parallel to the slate roof.

Use the shared elevations in dist/levels.js for both faces of the four-storey library. Keep the reading windows aligned with the desks and retain solid panels between them. The glass in dist/craft.js shares the same textures and positions on both faces, including the entrance rose and the tall index window. Place light shafts in each window's local coordinates. Keep side light on its own floor and rear beams clear of the bridge rails. Preserve the copper wings and clock gable. Keep the raised window tracery aligned with the painted leadwork. Leave the corner towers clear of the outer piers. Check the hall at noon and midnight.

Keep stair runs, landings, bridges, furniture, columns, collision heights, case coordinates and the orrery centre together in dist/levels.js. Seat each stone tread above the wood support and keep the top step flush with the landing. Test ascent and descent on both sides and keep jumps clear of rails and furniture. Leave the stair signs, rear window and floor markers clear when placing gallery banners.

Use the same world direction for the visible disc, the directional light, shadows, sky and cloud banks. Turning away from the moon should reveal a darker sky while the entrance lamps stay warm. Keep the exterior and hall light sets separate and share the depth buffer through the doorway. The desktop checks in test-hall.mjs compare the facade at noon and midnight and the night sky in opposite directions.

### Controls and performance

- Desktop should support WASD or arrows, mouse look or drag, click or keyboard selection, and Escape to close panels or release pointer lock. Only capture the pointer after a user gesture. Suspend movement while typing or using dialogs.
- Mobile should support touch movement and looking, tap selection and a simple way to navigate directly to a shelf. Keep touch controls clear of book information, browser safe areas and the mode switch. Support portrait and landscape. Keep the compact landscape toolbar and book actions reachable. Request landscape only on a tap of the full-screen control and allow rotation when the browser declines.
- Keep accessible HTML controls, named buttons, keyboard navigation, visible focus and a catalog that can be used without spatial navigation. Keep audio optional and off by default.
- Load the renderer, models and textures only when Full is requested. Keep the public site compatible with GitHub Pages. A dynamically imported Three.js module is one possible approach. Record any new build steps, dependency versions and asset licenses.
- Reuse meshes and materials for shelves and book spines. Stream nearby covers, cap pixel ratio, reduce effects under load and pause rendering in background tabs. Dispose of GPU resources, events and frame loops when leaving Full.
- Keep the two circular orbital tracks on independent inclined axes with the front arcs below the stairs. Keep the planets attached to their tracks and the six indoor rings animated independently. Use instanced branches for the trees, shared static geometry for the building and one instanced book mesh per case. Keep the canvas paused behind dialogs and request a frame when reduced-motion readers interact.
- Test book hover against the whole stationary shelf slot. The extended cover can keep an existing hover, but a returning cover must never start one. The open index on the desk beneath the tall window opens the same search as the toolbar.
- Render case signs from the shared atlas and retain their individual picking planes. The floor reflection uses layer 1 for large shapes and lights. Keep the floor itself and fine fittings out of that pass. Compare moving views at the same resolution when checking performance.
- The evergreens share one generated texture. Keep the silhouettes in the cached shadow pass and the extra nearby branches in a separate instanced draw. Check the trees from above as well as from the front and back.
- If 3D initialization fails, assets time out or the graphics context is lost, offer an immediate return to Lite with search, selection and bookmarks intact. Prevent loops that keep retrying a failed Full preference.

## One catalog across every mode

- Reserve shelves on all four floors for visible subjects with a repository source. Keep empty slots clear. Display books spine-out and bring the front cover forward on hover. Independent links remain available through the directory, search and Saved. Each floor has eight outer pairs. The ground floor adds four freestanding pairs in the open bays directly below the upper stair flights. Keep the diamond panels on the entrance stairs and the blue and gold banners above. Use floorStart for the directory and caseFace for placement and jumps. Each side holds three tiers of nine. Fill side A then B with the same discipline before continuing into another pair. Keep the Saved case beside the entrance separate and paginate it independently.
- In Full mode, sort each discipline and the Saved collection by title before dividing them into cases. Keep the shared catalog's configured order intact for Lite. Derive binding colors, heights and thicknesses from the stable book ID. Use the same left-aligned layout for rendering, picking and direct jumps. Check the rear pillars and the first and last slots on every tier.
- The directory and the ground-floor wall map share a plan. Keep floor selection, both shelf sides, empty categories and Saved accessible. Align the numbered keys with the shelf labels. Keep the list usable without the map and check the collapsible plan on narrow screens.

- dist/model.js owns discovery, base rows, merging and safe destinations. dist/subjects.js supplies artwork matching, course keywords and topic overrides. dist/app.js drives the public UI. Share the same merged, visible records across all modes. Avoid separate hand-maintained book lists.
- Keep paginated public discovery for archivenoesis, the five-minute cache, the bundled fallback and the exclusions for archivenoesis.github.io and .github. Preserve cover-* and field-* topics and unknown-subject fallbacks.
- Keep the original five courses as defaults, never as a cap. Support new disciplines, hundreds of entries, empty shelves and long titles. Add shelf sections or pages as categories grow. Keep book positions stable across refreshes where possible.
- Preserve manual overrides, independent links, hidden entries, featured ordering, custom covers and badges. Hidden subjects stay out of every reader view, including 3D search and shelves. Hidden data in a public repository is still public.
- Reuse current bookmark keys across modes. Keep the source link separate from the intended HTTPS destination. Render external text as text. Never inject repository content into HTML or executable code.

## Project map and publishing

- Commit the full project at the repository root on main, including .gitignore and .github/workflows/pages.yml. GitHub Actions publishes only dist/ at the site root. Pull before updating and preserve dist/library.json, dist/config.js and dist/covers/. The Worker uses these repository paths and reads older root-level catalog revisions for restoration. Keep secrets in Cloudflare.
- dist/art/ contains 134 original cover choices in this handoff. dist/gallery.html is the searchable gallery. Keep adding covers possible without changing the renderer.
- dist/subjects.js selects 128 plain illustrations for the shared dist/celestial.svg frame in the catalog, gallery, editor and Full mode. The six Original collection images have engraved frames already. Keep uploads and raw gallery downloads unchanged.
- dist/admin.html, admin.js and admin.css provide the owner editor. Preserve local demo isolation, live preview, draft application, external links, uploads, publishing, conflict handling and restoration.
- The editor and Full mode share dist/shelves.js. Categories use the existing field property. An optional shelf number on a GitHub subject stores its category with the reservation. Keep each case to one category, fill remaining capacity with automatic books of that category and sort each case by title. Keep independent links and hidden subjects off physical shelves. Run node test-owner.mjs for the simulated owner session and placement checks.
- backend/worker.mjs handles GitHub OAuth, the owner check, sessions and writes. wrangler.jsonc binds dist as static assets. Keep owner authorization on the server. Maintain the numeric GitHub ID check, PKCE, state, signed cookies, origin and CSRF checks, and revision checks. Keep secrets in Cloudflare. Never place credentials in public files, logs or commits.
- Check deployment status independently. Local edits, publishing to GitHub Pages and deploying the Worker are separate operations. Follow the user's requested scope. Avoid changing individual course repositories when updating the library.

## Verification before handoff

Private links use the Worker origin and a separate SQLite-backed Durable Object. Keep dist/private.html, private.js and private.css free of live data. The owner dashboard uses #manage and existing server-side owner and CSRF checks. Never merge private records into library.json, public history, search, Saved or demo storage. See SETUP.md for operations. Run node test-private.mjs for desktop and mobile reader and owner checks alongside backend/test.mjs, test-owner.mjs and relevant Full tests.

Run the checks relevant to the change. From the project root, the existing backend test command is `node backend/test.mjs`. It uses simulated GitHub responses. A Worker packaging check is `npx wrangler@4 deploy --dry-run`. Report live OAuth or deployment as verified only when actually tested.

For the Full mode milestone, verify the following on desktop and mobile where available.

- Cold load stays outside until the reader selects the doors. Check that dragging over the door does not start the flight. Check that hovering highlights the closed doors. Reduced motion and switching modes work throughout.
- Walk to a category, hover a book from an angle and hold the pointer still through the full animation. Check the desk index, inspect a book, bookmark it, open its actual destination and return. Confirm the bookmark also appears in Lite.
- Test a new category, an external link, a hidden entry, a changed destination, missing artwork and a large synthetic catalog. Keep fixtures out of the live catalog.
- Check unavailable GitHub, failed 3D loading, repeated mode switching and slow devices. Verify Lite makes no 3D asset requests. Report measured results with device and browser details instead of assuming performance.
- Confirm editor changes reach the same books in every mode. Distinguish local demo results from real publication.

Keep this file current as the project evolves. Describe work completed, remaining gaps, files changed and tests run in the handoff.
