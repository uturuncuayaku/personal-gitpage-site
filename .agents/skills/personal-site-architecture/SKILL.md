---
name: personal-site-architecture
description: >-
  Architecture, CSS tokens, marble boundaries, and Wireflow tile rules for Glass
  website (uturuncuayaku/personal-gitpage-site). Use when editing cards, decks,
  or marbles in this repo.
---

# Personal Site Architecture (`uturuncuayaku/personal-gitpage-site`)

Concise architecture rules for Andres Trujillo's static GitHub Pages portfolio. For baseline inventory, `data-*` attribute specs, and JSON-LD templates, read [references/schema-and-baseline.md](./references/schema-and-baseline.md) on demand.

## 1. Large-File Token Discipline (`index.html`)

- `index.html` is **2,600+ lines (~62k tokens)**. **Never** read `index.html` in full.
- Always find target line numbers first with `grep -n` (e.g., `grep -n "data-census-panel\|data-wireflow-panel" index.html`) and read only a narrow `StartLine`/`EndLine` slice (±40 lines) around the edit target.
- After any edit to `index.html`, `styles/`, or `scripts/`, run `python3 scripts/verify-marble.py`.

## 2. CSS Token Contract (`styles/tokens.css`)

- Load `styles/tokens.css` **first** in `<head>`; keep colors, `z-index`, radii, shadows, font sizes, and spacing in `:root` tokens.
- Prefer flat `[data-component="..."]` / `[data-variant="..."]` selectors and CSS custom properties (`--marble-accent`, `--slab-tint`) over new `#id` selector overrides.

## 3. Wireflow Tile, Marbles & SDLC Log

- **Wireflow Inner Tabs (`[data-tab="wireflow"]`):**
  - `overview`: Ecosystem overview (**Wireflow Text Editor** + **NutriScan360**), **Evolutionary Timeline**, and slide deck link (`decks/wireflow.html`).
  - `step-1`..`step-N`: Numbered milestone reports with plain-English summary and glossary (`<dl class="bio-specs">`).
  - `sdlc-log`: Reverse-chronological SDLC changelog (no code snippets; cite exact modified files, changes, and rationale).
- **Sub-Tiles:** `[data-tab="wireflow-schema"]` and `[data-tab="wireflow-keycloak"]` keep top & bottom **← Back to Wireflow** controls.
- **Tab Panels:** `setAppTab()` in `scripts/core.js` toggles `.is-active` on `.wireflow-tab-panel` elements (do not use `.is-hidden`).
- **Marbles:** Follow the companion `marble-quality-check` skill in `.agents/skills/marble-quality-check/SKILL.md`.
