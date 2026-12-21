---
name: marble-quality-check
description: >-
  Checklist and verify-marble.py audit for creating or updating marbles and
  sub-tiles in Glass website (single-column layout, 100dvh scroll, selection
  lens, glossary, synth icon, unique IDs).
---

# Marble Quality Check Skill

Run this checklist **and** `python3 scripts/verify-marble.py` whenever creating or updating any marble (`#orb*` + `*AppSection`) in `/home/andres/Documents/Glass website`.

## Mandatory Checklist

1. **Cohesive, Linear Flow:** Prefer numbered top-to-bottom sections (`01`, `02`, `03`, ...) with a single restrained accent color and hairline dividers. Avoid rainbow card grids or random stat/metric tiles.
2. **Avoid the `.dns-main-box` 2-Column Grid Trap:** Text/report marbles using `.dns-section` **must** override `.dns-main-box` to `display: flex; flex-direction: column;` (or use `data-variant="linux"`), set `overflow-wrap: anywhere;`, and keep `<pre>` blocks constrained with `max-width: 100%; overflow-x: auto;`.
3. **Smooth Scrolling:** Fullscreen marble sections must have `height: calc(100dvh - 28px); min-height: 0; overflow-y: auto; padding-bottom: 64px;` so the bottom footer/glossary is never clipped.
4. **Selection Lens & Text Highlighting:**
   - Ensure `user-select: text` is enabled inside `.dns-section` and `.cpp-section`.
   - Ensure `scripts/selection-lens.js` and `styles/components/selection-popover.css` support the new marble's host selector (`.deck-tile, .dns-section, .cpp-section`) for the right-edge light bar and top-centered `Define | Main site | Ask LLM agent/Google` tab.
5. **Local Glossary Dictionary (`<dl class="bio-specs">` or `BUILTIN_GLOSSARY`):** Ensure uncommon technical terms resolve cleanly via hover **`Define`** (either via `scripts/selection-lens.js` `BUILTIN_GLOSSARY` or a local `<dl class="bio-specs">` when appropriate).
6. **Synth Compactness:** Confirm the fullscreen body class (`body.is-*-fullscreen`) matches `body[class*="-fullscreen"]` so `#synthWidget` collapses to the compact music icon (`♪` / `♫`).
7. **Wiring & Hygiene:** Run `python3 scripts/verify-marble.py` and `node --check scripts/core.js scripts/selection-lens.js scripts/audio-synth.js` before finishing.
