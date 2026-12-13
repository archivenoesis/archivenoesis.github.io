# ArchiveNoesis

Commit the entire extracted project to main in archivenoesis.github.io. Select GitHub Actions in Settings → Pages. The included workflow publishes dist/ at the site root. See SETUP.md in the project root for migration and Worker setup.

## Reader modes

Choose Full in the header to explore the floating library. Use a web server for ES modules. Opening index.html as a file can block Full mode. From the owner project root, run `node preview.mjs` and visit http://127.0.0.1:8000/. Press Ctrl+C to stop the server.

Lite includes the illustrated grid and text list. Full prepares the exterior, hall, catalog, nearby covers and shaders. The other covers load as you approach their shelves. You start outside. Drag or use the arrow keys to orbit. Pinch, scroll or use + and − to zoom. Face doors brings the entrance back into view. Click or tap the front doors, or focus them and press Enter, to fly inside. Hover or keyboard focus highlights the closed doors. They swing open as you approach. Reduced motion places you directly inside once you select them.

On a phone, turn the screen sideways for compact controls and a wider view. In supported browsers, tap the full-screen icon at the bottom right to request landscape. Tap again to exit. Portrait also works.

The clock above the index window and its face overlooking the garden show your device’s local time. The gold hand marks the hour, the ivory hand marks the minutes and the red hand marks the seconds. Previewing another time in the sky leaves the clock on local time. With reduced motion, the clock shows just the hour and minute hands and updates each minute.

The sky follows your device’s local time, with sunrise at 06:00 and sunset at 18:00. No location access is needed. The sun and moon stay in the same direction as you orbit. If you turn away, choose Face doors to find them again. Drag the sun or moon along its arc to preview another time. If the roof hides it, drag the clock grip. With the time control focused, arrow keys adjust by 30 minutes, Page Up and Page Down by three hours, and Home and End go to the start and end of the day. Escape restores local time immediately. Otherwise the preview holds for three seconds and eases back over twelve seconds. Reduced motion restores local time after the hold without a transition.

The directory, search, saved subjects and book details work outside too. Choosing a shelf outside sets a destination for when you open the doors. Face doors clears it. Choose Go outside or walk back through the central doors to return to the island view.

Beyond the globe, the open index on the candlelit desk beneath the tall window opens catalog search. Select either page or aim at it and press Enter. At the shelves, keep the pointer on a book’s original position or its extended cover to hold it open.

Walk with WASD or the touch pad. Drag to look, or turn with the left and right arrows and tilt with R and F. Hover over a spine to bring the cover forward. Click or tap a book, or aim at it and press Enter to inspect it. Escape closes the panel. Press / for search. Choose Entrance to reset your position.

Follow either carpeted staircase to the upper floors. Turn at a landing for the shelves or continue straight up. The rear bridges connect both wings. The floor button opens the directory at your current level. Select a floor and choose Visit to go there directly.

Each room has 12 double-sided cases on Floor 1 and eight on each upper floor. Walk past the paneled entrance stairs to find four full-height cases under the blue banners. In Room 1, cases 09 and 10 stand below the flights from Floor 2 to Floor 3. Cases 11 and 12 are farther back beneath the flights to Floor 4. Side A faces the atrium and side B faces the windows. Each side holds three tiers of nine books, giving one discipline 54 places per case. Larger collections continue in the next case and additional rooms appear as needed. The Saved case by the entrance stays available in every room with separate pages of 27. Independent links remain available in the directory, search and Saved.

Inside the hall, hold R or drag upward to see the constellations around the sun beneath the rooftop lantern. The brass ribs follow the copper dome. The lunar panels above the rear gallery follow the pitch of the slate roof. Hold F to look down or use Entrance to face the directory again.

Choose a number on the Directory map or a discipline in the list to face side A. Choose B to visit the reverse. The directory keeps empty disciplines and unassigned cases visible. On smaller screens, expand Floor plan to see the map. The bookmark symbol takes you to the Saved case by the doors. The wall by the entrance shows the first floor with discipline names.

Full sorts books within each case alphabetically by title, with numbers in natural order. The owner can reserve a numbered case for a subject. Automatic books from its category fill available places there first. Saved books stay in their own alphabetical collection. Short collections start on the left at eye level. Longer ones fill from left to right, top to bottom. Each book keeps its binding color, height and thickness when saved, moved or reordered. The hall uses a Palatino-style system serif with local fallbacks and requires no downloaded fonts.

Full requires WebGL 2. Publish hall.js, architecture.js, levels.js, daylight.js, firmament.js, craft.js, inlay.js, celestial.svg and vendor/ alongside the existing site. The two minified ES modules in vendor/ come from the npm package three@0.180.0, build/three.module.min.js and build/three.core.min.js. Keep the MIT notice in vendor/three-LICENSE.txt. All architecture and decorative textures are generated locally. Book artwork uses the existing catalog. No additional production build step or external renderer host is required.

For browser tests, install Chrome and run `npm.cmd install --no-save --no-package-lock --ignore-scripts playwright-core@1.56.1` from the owner project root, then `node test-hall.mjs`. The test intercepts network requests, including destinations, to keep fixtures and demo actions local. Run `node backend/test.mjs` separately for the simulated Worker checks.

### Rendering performance

The visible sun or moon sets the direction of outdoor lighting, sky glow and cached shadows. At night the sky darkens away from the moon. The windows and lanterns illuminate nearby stone. Their warm light and the soft shadows beneath trees, ledges and column bases share a 96 × 64 × 128 two-channel texture generated when the island is built. The reading hall has its own lighting and shares the depth buffer with the exterior during the flight.

The four floors share one window layout inside and outside. Each floor has four reading windows per side, four smaller windows facing the entrance terrace and two facing the rear gardens. Look for the amber rose above the entrance and the tall stained glass behind the index desk beneath the clock. The windows use shared artwork with different lighting on each side. Raised bronze tracery, segmented arches and wood or stone surrounds frame the panes. The exterior uses staggered slate blocks, stepped piers and banded corner towers. The hall follows the clock even while the time control is hidden. The glass and shafts of light dim at night, while the labels and reading lamps remain legible.

The broken staircase uses one skinned mesh with rigid pieces and shared instanced fittings. The marble floor reuses the hall shaders to capture a small mirrored view on the GPU before drawing the main view.

Evergreens use one generated texture for the side profile, canopy and individual branches. The texture is 512 × 512 on screens with a short side below 600 CSS pixels at load and 1024 × 1024 otherwise. Each tree uses 24 triangles for its permanent silhouette, including the canopy visible from above. A second instanced draw adds branches progressively as visible trees grow from about 70 to 135 pixels tall. Only the permanent shapes cast cached shadows, so zooming leaves the shadow map stable.

The two outdoor orbits and six rings around the directory globe move on independent axes. The evergreens, static architectural details, clouds, lighting and book spines are grouped into shared draws. Full adjusts render resolution under load and slows ambient animation updates after four seconds without input. Rendering pauses behind dialogs and in hidden tabs. With reduced motion enabled, the rings stay still and the scene redraws on interaction, incoming artwork, minute changes and preview expiry.

## Adding a subject

1. Create a public repository under archivenoesis. A name such as BIO101-Genetics supplies a course code and a readable title. Write a short GitHub description for the card.
2. Publish the reviewer to its default GitHub Pages address. Repositories without Pages open on GitHub. The catalog skips .github and archivenoesis.github.io.
3. Optionally set GitHub topics in the repository's About panel. For example, add cover-dna and field-life-sciences as two separate topics. Use one cover and one field per repo. Open gallery.html to search the artwork, download individual files and copy exact topic names.
4. Reopen the library after the five-minute cache expires. A successful API refresh picks up additions and removals. The browser retains its last successful snapshot if GitHub is unavailable or rate-limited. The five original subjects are bundled for first visits.

New subjects are matched using keywords in topics, repository names, and descriptions. Short codes can be ambiguous. Use a cover tag to choose the artwork and a field tag to control the filter independently. Unrecognized subjects default to books. The five original entries keep their curated titles and descriptions in app.js.

## Extending the artwork

Place a square WebP in art using a unique lowercase filename such as coral.webp. In subjects.js, add 'coral reef reefs marine-ecology' to a collection array, separated from neighboring entries by commas. The first word is the filename stem and the rest are keyword aliases. The gallery and cover-coral tag are then available automatically. Use a white background for the tinted card effect. These decorative illustrations are not scientific references.

## Owner dashboard

The dashboard uses a separate Cloudflare Worker. See SETUP.md in the owner project for OAuth configuration. Keep the live library.json, config.js and covers directory when updating. The public catalog and cover history are readable by anyone.

Choose a subject and use **Category** or **+ New category** to group it in Lite and Full. For a GitHub subject, **3D bookshelf** previews the exact room, floor, case, side and row. Choose **Automatic** to release a fixed placement. Select **Apply to draft**, then **Publish changes**. Run `node test-owner.mjs` from the project root to test the dashboard against simulated sessions.
