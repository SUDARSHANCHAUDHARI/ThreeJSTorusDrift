# ThreeJSTorusDrift

**Live demo:** https://torusdrift.three.sudarshantechlabs.com

![License: MIT](https://img.shields.io/badge/license-MIT-green) ![three.js r170](https://img.shields.io/badge/three.js-r170-black) ![WebGL](https://img.shields.io/badge/platform-WebGL-blue)

> Glass tori drifting over scrolling rows of your own text, rendered live with three.js.

ThreeJSTorusDrift is a single-page WebGL piece. One to eight clear glass tori roam the screen over moving rows of text in a dark photographed studio, bending and splitting everything behind them. It is for anyone who wants to play with physically based glass in a browser.

## Screenshots

![ThreeJSTorusDrift screenshot 1](screenshots/screenshot-1.jpg)
![ThreeJSTorusDrift screenshot 2](screenshots/screenshot-2.jpg)
![ThreeJSTorusDrift screenshot 3](screenshots/screenshot-3.jpg)
![ThreeJSTorusDrift screenshot 4](screenshots/screenshot-4.jpg)
![ThreeJSTorusDrift screenshot 5](screenshots/screenshot-5.jpg)

## Overview

The idea came from Olivier Larose's [3D glass effect tutorial](https://blog.olivierlarose.com/tutorials/3d-glass-effect), which uses Next.js, React Three Fiber and drei's `MeshTransmissionMaterial` on a torus modelled in Blender. TorusDrift gets the same look in one HTML file with plain three.js: the built-in `TorusGeometry` and `MeshPhysicalMaterial` (transmission, thickness, IOR, dispersion), with no Blender model, no npm install and no build step.

## Features

- Clear glass tori with transmission, thickness, IOR, colour dispersion and a clear coat.
- Your own text, typed on the page, repeated in rows across the whole screen. Alternate rows scroll in opposite directions; the centre row is solid white and the rest are outlines.
- A real photographed studio behind the text, with black walls and two gridded softboxes, for the glass to bend and reflect.
- **Tori**: choose 1 to 8. Each has its own speed, spin and path.
- **Motion**: **Roaming** sends the tori round the page, bouncing off the edges; **Fixed** lays them out in a centred grid.
- Live sliders for thickness, roughness, IOR and dispersion.
- A hamburger button opens and closes the settings; Escape closes them.
- Motion and torus count are remembered in the browser.
- Reduced-motion support: with `prefers-reduced-motion`, the tori stay fixed and the text stops scrolling.
- A plain message instead of a blank screen when WebGL is not available.

## Usage

Open the page through any static file server. The page fetches its HDR and studio photo from the `textures/` folder, so opening `index.html` straight from disk does not work:

```sh
git clone https://github.com/SUDARSHANCHAUDHARI/ThreeJSTorusDrift.git
cd ThreeJSTorusDrift
python3 -m http.server 8080
# open http://localhost:8080
```

Requirements: a current browser with WebGL 2 and an internet connection. three.js and the fonts load from a CDN.

## How It Works

- **Behind the glass.** three.js's transmission pass only sees opaque objects and the scene background. So the studio photo is the background, and each text row is a cut-out (`alphaTest`) texture rather than a blended one, so it still counts as opaque. Each row is one seamless tile of the text that repeats and scrolls by moving its texture offset.
- **The glass.** Every torus shares one `TorusGeometry` and one `MeshPhysicalMaterial`, so the sliders change all of them at once. A 360° HDR photo of a small studio (Poly Haven "Studio Small 09") lights the glass and fills its reflections; a 4k photo of the same room is the background. Both are turned by `VIEW_YAW` so the dark side of the room faces the camera. The HDR is stored as base64 text in `textures/` and decoded by `RGBELoader` from a blob. A key light from the studio's brightest lamp and two side lights give the rim highlights.
- **Motion.** Roaming tori move along a slowly turning heading and bounce off a box sized so their outer edge touches, but never crosses, the screen edge. Fixed mode lays them out in a grid that fits the screen.
- **Known limit.** Glass tori do not appear inside each other's glass, because the transmission pass draws only opaque objects. Where two overlap, the one behind is not seen through the one in front.

## Tech Stack

- [three.js](https://threejs.org/) r170, loaded as ES modules from jsDelivr through an import map
- WebGL 2
- HTML and CSS, no framework and no build step
- Fonts: Bricolage Grotesque and JetBrains Mono from Google Fonts
- `MeshPhysicalMaterial`, `RGBELoader`
- HDRI from [Poly Haven](https://polyhaven.com/a/studio_small_09) (CC0): `studio_small_09` at 1k as `textures/studio_small_09_1k.hdr.b64.txt`, and its 4k JPG as `textures/studio_small_09_4k.jpg`

## Deployment

Served by the shared **threejs-sites** Cloudflare Worker at
**https://torusdrift.three.sudarshantechlabs.com**. A push to `main` does not deploy: after a change, redeploy from the `stl-edge` repo.

| Setting | Value |
| --- | --- |
| Production branch | `main` |
| Framework preset | None |
| Build command | (empty, there is no build) |
| Build output directory | `/` |

`_headers` adds the security headers. There is no `_redirects`: it is one page with no routes.

**Visit counter.** `functions/api/visits.js` is a Cloudflare Pages Function at `/api/visits` (GET reads, POST adds one). The page counts one visit per browser per day and shows the total in the bottom-right corner. The count is stored in the shared D1 database `sudarshantechlabs-visits`, bound to the Pages project as `DB`, in the row `torusdrift`; the table creates itself. Without the binding, or on a local server, the counter simply stays hidden.

## License

MIT © 2026 Sudarshan Kishor Chaudhari (SudarshanTechLabs) — see [LICENSE](LICENSE). The `studio_small_09` HDRI and photo in `textures/` come from Poly Haven and are CC0. three.js is MIT.

---

## About

I'm Sudarshan Kishor Chaudhari, a Senior Quality Engineer, Test Automation specialist, and AI systems builder based in Bangkok, Thailand.

I have 13+ years of experience in software quality engineering, working across SaaS, fintech, gaming, web, mobile, cloud, and digital signage platforms. My background combines hands-on test automation with QA leadership, test strategy, CI/CD, release quality, production investigation, and cross-platform validation.

Alongside my professional QA career, I run [SudarshanTechLabs](https://sudarshantechlabs.com/), my independent engineering and product lab where I design, build, test, and ship software across Android, web, AI, cybersecurity, developer tooling, and cross-platform applications.

### What I work on

- ⚙️ **Quality Engineering & Test Automation** — Playwright, Selenium, Cypress, Appium, API testing, automation frameworks, end-to-end testing, CI/CD, release gates, GitHub Actions, risk-based testing, and production validation
- 🤖 **AI Systems & Automation** — AI agents, multi-agent orchestration, MCP servers, AI-assisted QA, prompt tooling, developer workflows, automation systems, and Claude Code plugins
- 📱 **Mobile & Cross-Platform Applications** — Android applications built with Kotlin and Jetpack Compose, Google Play releases, automated build and publishing pipelines, and cross-platform development spanning iOS, web, Windows, and macOS
- 🌐 **Web Applications & Platforms** — Full-stack applications using Next.js, TypeScript, Firebase, Cloudflare, REST APIs, and modern web infrastructure
- 🛠️ **Developer Tooling & CLI Engineering** — Rust, Python, TypeScript, CLI utilities, multi-repository tooling, build automation, release tooling, and engineering productivity systems
- 🛡️ **Cybersecurity & Observability** — Threat detection, log analysis, security auditing, vulnerability assessment, monitoring, and security-focused developer tools
- 📺 **Digital Signage & Device Platforms** — Content validation, playback testing, device compatibility, production investigation, monitoring, and QA across diverse hardware and operating-system environments

My work sits at the intersection of quality engineering, automation, AI, and software development. I approach products with a QA mindset from the beginning: understanding failure modes, designing for testability, automating repetitive work, and building release confidence into the engineering process.

Through SudarshanTechLabs, I also build products and tools from idea to production, covering architecture, development, testing, CI/CD, release automation, monitoring, and ongoing maintenance.

🌐 [sudarshantechlabs.com](https://sudarshantechlabs.com/) · 💼 [LinkedIn](https://linkedin.com/in/sudarshan-chaudhari) · 🐙 [GitHub](https://github.com/SUDARSHANCHAUDHARI) · ✉️ [sunny.sudarshan@gmail.com](mailto:sunny.sudarshan@gmail.com)
