# ThreeJSTorusDrift Repository Instructions

## Scope

ThreeJSTorusDrift is a single static page, `index.html`, plus two files in `textures/` (one HDR and one photo), with no build step. Its runtime is three.js r170 (ES modules from jsDelivr through an import map, pinned to an exact version) and Google Fonts. Do not add a framework, bundler, backend or analytics unless the project owner explicitly asks.

## Behavior contracts

- Everything behind the glass must stay opaque: the studio photo is `scene.background` and the text rows use `alphaTest`, never `transparent: true`. three.js's transmission pass only sees opaque objects and the background, so a transparent backdrop makes the glass look black.
- The textures load from `textures/` by relative path; keep them next to `index.html`: `studio_small_09_1k.hdr.b64.txt` and `studio_small_09_4k.jpg`.
- The light is the Poly Haven `studio_small_09` HDR, stored as base64 text, decoded to a blob and loaded with `RGBELoader` as `scene.environment`; its 4k JPG (sRGB) is `scene.background`. No `RoomEnvironment` and no canvas-painted colour field.
- `VIEW_YAW` turns both the background and the environment so photo column 0.78 sits at the centre of the screen. `LAMP` is the HDR's brightest 0.05% of pixels in the photo's frame; the key light is `LAMP` turned by `VIEW_YAW`. If the HDR or the yaw changes, recompute them.
- The Tori slider (1 to 8) shows exactly that many tori, in both Fixed and Roaming motion.
- Roaming tori never cross the screen edge. Fixed tori fit the screen without overlapping.
- The hamburger button opens and closes the settings with correct `aria-expanded`; Escape closes them.
- `prefers-reduced-motion` keeps the tori fixed and stops the text scrolling.
- When WebGL is unavailable, the page shows the `#nogl` message instead of a blank screen.
- The owner approved the current look on 2026-11-10. Change it only when asked, one part at a time.

## Verification

Syntax-check the module script before committing:

```sh
awk '/<script type="module">/{f=1;next}/<\/script>/{f=0}f' index.html > /tmp/torusdrift-check.mjs && node --check /tmp/torusdrift-check.mjs
```

Fetch the three.js r170 files the Node check imports into `checks/vendor/` (gitignored), from the repository root:

```sh
curl -fsSL --create-dirs https://cdn.jsdelivr.net/npm/three@0.170.0/build/three.module.js -o checks/vendor/three.module.js
curl -fsSL https://cdn.jsdelivr.net/npm/three@0.170.0/examples/jsm/loaders/RGBELoader.js | sed "s#from 'three';#from './three.module.js';#" > checks/vendor/RGBELoader.js
```

Then run the check and its control:

```sh
node checks/td-check.mjs              # exit 0: studio HDR and photo present, no RoomEnvironment or painted field, VIEW_YAW centres photo column 0.78, key light maps back to the HDR's brightest lamp, layout() keeps tori on screen without overlap (5 aspects x 1 to 8 tori)
node checks/td-check.mjs --control    # exit 1: dropping three.js's background-rotation sign flip must fail
```

A shader or WebGL error does not show up in these checks. It only appears in the browser console, so serve the folder (`python3 -m http.server`) and ask the owner to confirm the render. Do not use browser automation, screenshots, recordings or traces unless the project owner explicitly authorizes that exact action in the current request.

## Repository safety

- Use `SUDARSHANCHAUDHARI <sunny.sudarshan@gmail.com>` for Git operations.
- Stage files explicitly; do not use `git add .`.
- Never commit `.env*`, credentials, private keys, host-local state, or generated caches.
- This repository is **public**: the project owner approved public visibility on 2026-12-04. Everything committed here is world-readable, so never add anything that should not be.
- Do not add GitHub Actions workflows.

## Open code-review findings (2026-11-12)

Found by reading the code on 2026-11-12; nothing has been fixed. Parked until the owner finishes his manual test. Fix only what he confirms on screen. "Verified" means checked in the code and r170 source; the rest are reviewer findings or suspicions not yet seen in a browser.

- ~~Medium (verified): in Fixed mode on any landscape screen the ring passes through the text. 16:9, one ring: scale 0.936, outer radius 1.31, ring spins about x so its back reaches z=-1.31 behind TEXT_Z=-1.~~ **Fixed 2026-12-04.** `TEXT_Z` is -1.6, which clears the deepest ring (1.310) by 0.290. The rows are sized from `viewSize(CAM_Z - TEXT_Z)`, so they still fill the frame at the same apparent size. `checks/td-check.mjs` now asserts ring depth against `TEXT_Z` read from the page, over 5 aspects x 1-8 rings.
- Flicker (suspicion): scrolling-text outlines use alpha test with mipmaps and may break up on phones (try `alphaToCoverage`); overlapping roaming rings hide each other (three.js transmission limit).
- Low: `RGBELoader().load` has no onError, so a failed HDR shows no message and the blob URL is never revoked.
