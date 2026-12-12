# ArchiveNoesis

Commit the entire extracted project to main in archivenoesis.github.io. Select GitHub Actions in Settings → Pages. The included workflow publishes dist/ at the site root. See SETUP.md in the project root for migration and Worker setup.

## Reader modes

Choose Full in the header to explore the floating library. Use a web server for ES modules. Opening index.html as a file can block Full mode. From the owner project root, run `node preview.mjs` and visit http://127.0.0.1:8000/. Press Ctrl+C to stop the server.

Lite includes the illustrated grid and text list. Full prepares the exterior, hall, catalog, current room’s covers and shaders. Slow artwork can finish separately. You start outside. Drag or use the arrow keys to orbit. Pinch, scroll or use + and − to zoom. Face doors brings the entrance back into view. Click or tap the front doors, or focus them and press Enter, to fly inside. Skip flight is available after opening the doors. Reduced motion places you directly inside once you select them.

The sky follows your device’s local time, with sunrise at 06:00 and sunset at 18:00. No location access is needed. The sun and moon stay in the same direction as you orbit. If you turn away, choose Face doors to find them again. Drag the sun or moon along its arc to preview another time. If the roof hides it, drag the clock grip. With the time control focused, arrow keys adjust by 30 minutes, Page Up and Page Down by three hours, and Home and End go to the start and end of the day. Escape restores local time immediately. Otherwise the preview holds for three seconds and eases back over twelve seconds. Reduced motion restores local time after the hold without a transition.

The directory, search, saved subjects and book details work outside too. Choosing a shelf outside sets a destination for when you open the doors. Face doors clears it. Choose Go outside or walk back through the central doors to return to the island view.

Beyond the globe, the open index on the candlelit desk beneath the tall window opens catalog search. Select either page or aim at it and press Enter. At the shelves, keep the pointer on a book’s original position or its extended cover to hold it open.

Walk with WASD or the touch pad. Drag to look, or turn with the left and right arrows and tilt with R and F. Hover over a spine to bring the cover forward. Click or tap a book, or aim at it and press Enter to inspect it. Escape closes the panel. Press / for search. Use the directory to jump between shelves and Entrance to reset your position. Each room has eight subject bookcases. Each case holds three tiers of nine repository books, with additional cases and rooms as needed. The Saved bookcase beside the entrance stays available in every room. Use the bookmark menu or directory to switch pages when more than 27 repository books are saved. Click a discipline on the entrance map to jump there. Independent links are available in the directory, search and Saved.

Full requires WebGL 2. Publish hall.js, architecture.js, daylight.js, craft.js, celestial.svg and vendor/ alongside the existing site. The two minified ES modules in vendor/ come from the npm package three@0.180.0, build/three.module.min.js and build/three.core.min.js. Keep the MIT notice in vendor/three-LICENSE.txt. All architecture and decorative textures are generated locally. Book artwork uses the existing catalog. No additional production build step or external renderer host is required.

For browser tests, install Chrome and run `npm.cmd install --no-save --no-package-lock --ignore-scripts playwright-core@1.56.1` from the owner project root, then `node test-hall.mjs`. The test intercepts network requests, including destinations, to keep fixtures and demo actions local. Run `node backend/test.mjs` separately for the simulated Worker checks.

### Rendering performance

The two outdoor orbits and six rings around the directory globe move on independent axes. The evergreens, static architectural details, clouds, lighting and book spines are grouped into shared draws. Full adjusts render resolution under load and slows ambient animation updates after four seconds without input. Rendering pauses behind dialogs and in hidden tabs. With reduced motion enabled, the rings stay still and the scene redraws on interaction, incoming artwork, outdoor minute changes and preview expiry.

## Adding a subject

1. Create a public repository under archivenoesis. A name such as BIO101-Genetics supplies a course code and a readable title. Write a short GitHub description for the card.
2. Publish the reviewer to its default GitHub Pages address. Repositories without Pages open on GitHub. The catalog skips .github and archivenoesis.github.io.
3. Optionally set GitHub topics in the repository's About panel. For example, add cover-dna and field-life-sciences as two separate topics. Use one cover and one field per repo. Open gallery.html to search the artwork, download individual files and copy exact topic names.
4. Reopen the library after the five-minute cache expires. A successful API refresh picks up additions and removals. The browser retains its last successful snapshot if GitHub is unavailable or rate-limited. The five original subjects are bundled for first visits.

New subjects are matched using keywords in topics, repository names, and descriptions. Short codes can be ambiguous. Use a cover tag to choose the artwork and a field tag to control the filter independently. Unrecognized subjects default to books. The five original entries keep their curated titles and descriptions in app.js.

## Extending the artwork

Place a square WebP in art using a unique lowercase filename such as coral.webp. In subjects.js, add 'coral reef reefs marine-ecology' to a collection array, separated from neighboring entries by commas. The first word is the filename stem and the rest are keyword aliases. The gallery and cover-coral tag are then available automatically. Use a white background for the tinted card effect. These decorative illustrations are not scientific references.

## Owner dashboard

The dashboard uses a separate Cloudflare Worker. See SETUP.md in the owner project for OAuth configuration. Keep the live library.json, config.js and covers directory when updating. The public catalog and cover history are readable by anyone. Edits change the landing-page cards only.
