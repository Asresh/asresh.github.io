# Asresh Kuricheti — Portfolio

**🔗 Live at [asresh.github.io](https://asresh.github.io)**

A single-page portfolio for a hardware engineer, organized around five areas of work:

1. **RTL Design** — synthesizable SystemVerilog, self-checking testbenches
2. **Design Verification** — UVM environments, coverage, SVA
3. **Hardware–Software Co-Design** — RTL + C firmware + differential verification, with measured speedups
4. **Computer Architecture** — RISC-V datapath, caches/TLB, out-of-order, GPU/SIMT microarchitecture
5. **AI Hardware Acceleration** — systolic GEMM, structured sparsity, GPU/SIMT dataflow

Built as a self-contained static site — plain HTML, CSS, and vanilla JavaScript, no build step and no dependencies to install.

## Keeping the projects in sync

The first four sections are **generated**, so new daily projects appear on their own. Each is backed by a source repo:

| Section | Source repo | Read from |
|---|---|---|
| RTL Design | `RTL-Projects-Everyday` | README index table |
| Design Verification | `Design-Verification-Projects-Everyday` | README index table |
| Hardware–Software Co-Design | `Hardware-Software-Codesign-Projects-Everyday` | `MANIFEST.json` |
| Computer Architecture | `Computer-Architecture-Projects-Everyday` | README index table |

[`data/projects.json`](data/projects.json) is the source of truth for the cards. [`scripts/sync.py`](scripts/sync.py) reads each repo's own index, **appends any project it hasn't seen yet**, and rewrites the grids in `index.html` between the `AUTO:*` markers.

- Curated cards are never overwritten — hand-written titles, descriptions, tags and order always win.
- Freshly-discovered cards are added with `"new": true` and re-derived from the repo on every run. Delete that flag once you've polished a card to freeze it.
- New cards land at the **end** of their section, in the repo's own order — move an entry up in `projects.json` to place it by complexity.
- The featured build at the top of each section (and the whole **AI** section) is hand-written in `index.html` and intentionally excluded from the generated grids.

```bash
python3 scripts/sync.py             # fetch new projects + regenerate
python3 scripts/sync.py --no-fetch  # regenerate from projects.json only
```

[`.github/workflows/sync.yml`](.github/workflows/sync.yml) runs the sync every 6 hours (and on demand via **Actions → Run workflow**), commits any change, and Pages redeploys — so adding a project to a source repo is all it takes to see it here.

## Run locally

Open `index.html`, or serve the folder:

```bash
python3 -m http.server 8000
```

Then visit <http://localhost:8000>.

## Deploy to GitHub Pages

This repo is a `<user>.github.io` site, so GitHub Pages serves it automatically from the `main` branch root — every push to `main` redeploys **<https://asresh.github.io>** in ~30–60 s. The site is served as-is (`.nojekyll` disables Jekyll processing).

## Structure

```
.
├── index.html                    # page markup; grids between AUTO:* markers are generated
├── css/styles.css                # design system (navy / mint-teal), layout, responsive rules
├── js/main.js                    # scroll-aware nav, reveal-on-scroll, mobile menu
├── data/projects.json            # source of truth for the four generated grids
├── scripts/sync.py               # pulls new projects from the repos and rewrites the grids
├── .github/workflows/sync.yml    # runs the sync on a schedule
└── assets/favicon.svg
```

## Customize

Content for the four generated sections lives in [`data/projects.json`](data/projects.json) (see above). Everything else — hero copy, the AI section, contact email and social links — is directly in `index.html`.

## Credits

Layout and visual language adapted from [Brittany Chiang's v4](https://v4.brittanychiang.com), used with attribution.

## Opening processor animation

The [homepage](https://asresh.github.io/) opens on a custom processor. Scrolling separates four layers, then rotates and disassembles the heat spreader, silicon die, interposer and substrate in turn. They come back together before the board powers up. Scroll up to reverse the sequence or select **Skip intro** to reach the bio.

Use the chapter buttons on wide screens to jump to a particular view. Click or tap any detail to inspect it, or use the magnifier for a centered close-up. Drag to pan and adjust the slider from 1.5× to 20×. The camera stays still and the renderer projects the geometry again for each magnification. Tap again, scroll or press Escape to return. Pausing holds the current view and removes the extra scrolling distance. The system reduced-motion preference skips the sequence.

The live scene starts at 3840 × 2160 in WebGL 2, rotated to 2160 × 3840 in portrait. Supported high-density desktop displays use up to 4× multisampling. If frames consistently take more than 38 ms, the renderer drops multisampling and can step down to 1440p and 1080p during motion. Zoom and pause restore 4K. A depth pass adds contact shadows, and the final pass filters fine details before scaling to the display. Browsers without WebGL 2 transition between seven 4K stills rendered from the same model, without interactive zoom or export.

### Export an 80K still

On a desktop browser with WebGL 2 and the File System Access save picker, open the site over HTTPS or localhost. At a window width of at least 900 pixels, select the download icon beside the magnifier. Choose **Save ZIP** and keep the tab open. Allow several minutes and up to 14 GB of free space. The scene freezes while the dialog is open. Cancel or press Escape to stop an export in progress.

The archive contains the full camera frame without the page controls or captions. It may show more at the edges than the cropped browser view. In landscape the 76,800 × 43,200 image consists of 25 columns and 22 rows of PNGs, numbered from the top left. Portrait swaps the dimensions. The included README gives the exact placement of each tile.

`js/chip-export.js` streams the PNGs into a local ZIP64 file. The renderer draws an off-axis view for each tile with 384 pixels of overlap on each side, then discards the overlap after lighting and filtering. All tiles share the same pose, light, shadow map and screen coordinates. The browser never has to allocate a 3.3-gigapixel canvas.

### Model and motion

Each `piece` call in `js/chip-package.js` groups the subsequent solids and wiring around a pivot. The shared vertex transformation in `js/chip-shaders.js` keeps those parts, their contact paths and their shadows together. The four chapter entries in `js/chip-showcase.js` set the camera angles, framing, timing and text.

The eight socket arms in `js/chip-socket.js` pivot on the board as the processor lifts. The first entry of the `opening` array drives these locks and the other four control the chip layers. In `js/chip-mesh.js`, each letter outline defines both the recessed seat and the beveled gold insert. The `tube` helper sweeps a round profile along the bond wires, springs, heat pipes and screw threads. These meshes use the same lighting and shadow passes as the rest of the package. The memory banks, logic cells, clock trees and wiring in `js/chip-die.js` use a shared 2048-unit floorplan with the raised geometry, rendered into a 4096-pixel texture on capable desktops.

The camera, layer positions and frame buffers are in `js/chip-showcase.js`. The board, package, die artwork, geometry and shaders are in the other `js/chip-*.js` files. The scene uses the shared animation loop and pause control in `js/main.js` and releases its large render targets off screen.

## Project animations

Each card and featured build has a scene keyed by its section ID and displayed title. Look in `js/scenes-rtl.js` for RTL, `js/scenes-logic.js` for verification and architecture, and `js/scenes-systems.js` for AI and co-design. The matching `js/guides-*.js` files define three labeled points on each model. When renaming a project, update both keys. A newly synced title gets an animated datapath until its custom scene is added.

Scene functions use the primitives in `js/project-models.js`. Positive Y points up. Time `t` combines elapsed seconds with scroll travel and `p` gives scroll progress from 0 to 1. The current step is `Math.floor(s.beat)`, from 0 to 2. For objects that move, update the first three entries in `s.focus` with their current X, Y and Z coordinates. The renderer projects that point through the same camera as the model. Example inputs and timing illustrate the operation of each project.

The projects share one WebGL 2 renderer and fall back to Canvas 2D. Cards render at preview resolution. The 4K button opens a 3840 × 2160 walkthrough with higher detail meshes and shadows. Select any step to replay it, then drag or use the left and right arrow keys to rotate the model. Escape closes the viewer. Pause applies across the page, and reduced motion disables automatic movement.
