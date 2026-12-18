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

The [homepage](https://asresh.github.io/) opens on a custom processor. Scroll to lift the heat spreader, fly over signal paths on the die, separate the chiplets and inspect the interposer and substrate. The board powers up after the socket locks. Scroll up to retrace the sequence or select **Skip intro** to reach the bio.

Press **Play** for a 28-second tour, or use the ten chapter buttons on wide screens. Scrolling or touching the scene takes over at the current view. Click or tap a detail to inspect it, or use the magnifier to zoom in on the center. Each tenth of the slider doubles the magnification, from 1× to 1024×. Drag to pan or use Shift and the arrow keys. Tap again, scroll or press Escape to return. Pausing holds the current view and removes the extra scrolling distance. Reduced motion skips the sequence.

The WebGL 2 renderer starts at 3840 × 2160 and can reach 7680 × 4320 on high-density desktops. Portrait swaps the dimensions. Supported desktops use up to 4× multisampling at 4K. If frames consistently take more than 38 ms, the renderer drops extra sampling and can step down to 1440p and 1080p during motion. Zoom and pause restore the high-resolution view. Browsers without WebGL 2 transition between eight 4K stills from the same model, without interactive zoom or export.

### Export a still or a detail tile

On a desktop browser with WebGL 2 and a File System Access save picker, open the site over HTTPS or localhost in a window at least 900 pixels wide. Select the download icon beside the magnifier. The dialog freezes the scene and shows the pixel dimensions, tile grid and estimated maximum disk space. **Save one PNG tile** lets you inspect a section before committing to the full ZIP. Rows and columns start at 1 in the top left. Leave the tab open until the export finishes. Cancel or press Escape to stop.

Resolution follows the UHD scale in steps of 4K. The default is 16K. At 1×, the maximum is 4096K (3,932,160 × 2,211,840 pixels in landscape). A full frame at that scale contains 1,382,400 tiles and could require up to 36 TB. For a close-up of the wiring, jump to the Signal routing chapter in landscape and choose **Save one PNG tile**, row 540, column 641. Zooming lowers the maximum export size to keep the camera transform within single-precision limits.

The archive contains the camera frame without controls or captions, which may show more at the edges than the cropped browser view. The included README gives the exact placement of each tile. `js/chip-export.js` streams PNGs into a local ZIP64 file. For each tile the renderer adds a 384-pixel margin on every side and discards it after lighting and filtering. All tiles share the same pose, light, shadow map and screen coordinates.

### Model and motion

Each `piece` call in `js/chip-package.js` groups the subsequent solids and wiring around a pivot. The shared vertex transformation in `js/chip-shaders.js` keeps those parts, their contact paths and their shadows together. The four chapter entries in `js/chip-showcase.js` set the camera angles, framing, timing and text.

The eight socket arms in `js/chip-socket.js` pivot on the board as the processor lifts. The first entry of the `opening` array drives these locks and the other four control the chip layers. In `js/chip-mesh.js`, each letter outline defines both the recessed seat and the beveled gold insert. The `tube` helper sweeps a round profile along the bond wires, springs, heat pipes and screw threads. These meshes use the same lighting and shadow passes as the rest of the package. The memory banks, logic cells, clock trees and wiring in `js/chip-die.js` use a shared 2048-unit floorplan with the raised geometry, rendered into a 4096-pixel texture on capable desktops.

At close range, `js/chip-micro.js` adds procedural layers of wiring, contacts, vias and transistor cells. These illustrate the structure of a chip. The moving signals are illustrative and use a separate clock so the camera can stay fixed during inspection.

The camera, layer positions and frame buffers are in `js/chip-showcase.js`. The board, package, die artwork, geometry and shaders are in the other `js/chip-*.js` files. The scene uses the shared animation loop and pause control in `js/main.js` and releases its large render targets off screen.

## Project animations

Each card and featured build has a scene keyed by its section ID and displayed title. Look in `js/scenes-rtl.js` for RTL, `js/scenes-logic.js` for verification and architecture, and `js/scenes-systems.js` for AI and co-design. The matching `js/guides-*.js` files define three labeled points on each model. When renaming a project, update both keys. A newly synced title gets an animated datapath until its custom scene is added.

Scene functions use the primitives in `js/project-models.js`. Positive Y points up. Time `t` combines elapsed seconds with scroll travel and `p` gives scroll progress from 0 to 1. The current step is `Math.floor(s.beat)`, from 0 to 2. For objects that move, update the first three entries in `s.focus` with their current X, Y and Z coordinates. The renderer projects that point through the same camera as the model. Example inputs and timing illustrate the operation of each project.

The projects share one WebGL 2 renderer and fall back to Canvas 2D. Cards render at preview resolution. The 4K button opens a 3840 × 2160 walkthrough with higher detail meshes and shadows. Select any step to replay it, then drag or use the left and right arrow keys to rotate the model. Escape closes the viewer. Pause applies across the page, and reduced motion disables automatic movement.
