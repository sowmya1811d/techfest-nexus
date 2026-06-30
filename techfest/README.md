# TECHFEST 2026 — NEXUS

An immersive 3D, scroll-driven website for a college tech festival. Built with
**Three.js (r128)** and real **UnrealBloom** post-processing. No build step, no
framework — just open it.

## What's inside the experience
- A reactive central **core** (the "NEXUS") that breathes, spins and shifts colour as you scroll.
- A **scroll-driven camera flight**: hero core → orbit past it → into a ring of six interactive track objects → through a glowing register portal.
- **Interactive 3D nodes** — hover (desktop) or tap (mobile) a shape in the ring to highlight it; click to open that track's events. The cards below do the same.
- Neon synth grid floor, drifting starfield, mouse parallax, live countdown, animated reveals, and a bloom glow on everything bright.

## How to run it
**Easiest:** double-click `index.html`. It works offline because Three.js is bundled in `vendor/`.

**If your browser blocks local scripts** (some are strict about `file://`), serve the folder:
```bash
cd techfest
python -m http.server 8000
# then open http://localhost:8000
```
> Fonts load from Google Fonts, so they need internet the first time. Without it, the site still works and falls back to system fonts.

## Make it yours
- **Text / dates / venue:** edit `index.html` (search for "March 13", "SRM University", section copy).
- **Countdown target:** in `js/main.js`, change `var TARGET = new Date("2026-03-13T09:00:00")`.
- **Tracks (names, colours, events):** edit the `TRACKS` array at the top of `js/main.js`. The 3D ring and the cards both read from it.
- **Colours / fonts:** the palette and typefaces are CSS variables at the top of `css/style.css`.
- **Register button:** wire `#regBtn` (in `js/main.js`) to your real registration URL.

## File layout
```
techfest/
├─ index.html          # content + structure
├─ css/style.css       # design system + overlay UI
├─ js/main.js          # 3D scene, scroll flight, interactivity
└─ vendor/             # Three.js r128 + bloom passes (bundled, offline)
```

## Accessibility / performance
- Respects `prefers-reduced-motion` (slows the motion right down).
- Keyboard focus styles, side-nav dots, semantic sections.
- Caps pixel ratio at 2 and lowers particle counts on touch devices; pauses rendering when the tab is hidden.
