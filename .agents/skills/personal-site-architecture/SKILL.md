---
name: personal-site-architecture
description: >-
  Repo-specific architecture, CSS tokenization, marble component boundaries,
  data-* schema, and Schema.org JSON-LD specification for Andres Trujillo's
  GitHub Pages portfolio (uturuncuayaku/personal-gitpage-site). Use whenever
  refactoring, extending, or adding project cards, decks, or interactive
  marble visualizers in this repository.
---

# Personal Site Architecture (`uturuncuayaku/personal-gitpage-site`)

This skill defines the target composable, decoupled, and AI-agent-readable architecture for this GitHub Pages portfolio repository. All changes must follow the four phases of `composable-agent-web`.

---

## 1. Current Repository Map (Pre-Refactor Baseline)

- **Root:** `index.html` (7,219 lines — monolithic single-file app with inline `<style>` L10–2623, HTML L2624–3733, inline `<script>` L3734–7219)
- **CSS Files:** None externalized (`0` `.css` files; all 2,614 lines of CSS are inline in `index.html`)
- **Decks (`decks/`):** 9 standalone HTML slide decks:
  - `decks/ajaia-editor.html`
  - `decks/fullstack-development.html`
  - `decks/grazioso-salvare.html`
  - `decks/mobile-android.html`
  - `decks/computer-graphics.html`
  - `decks/dosbox-append.html`
  - `decks/dsa-secure-coding.html`
  - `decks/python-ml-embedded.html`
  - `decks/pam-wallet-evolution.html`
- **Current Pages / Cards / Marbles in `index.html`:**
  - **3D Carousel Slabs (`#wheelStage`):** 4 `.glass-slab` cards (`About Me`, `LinkedIn Profile`, `GitHub Profile`, `Architecture Decks`)
  - **Article Shell Tiles (`#articleShell`):** 5 `.deck-tile` views (`about`, `skills`, `github`, `blog`, `decks`)
  - **Project Cards (`#deckCardsGrid`):** 9 `.deck-project-card` items (Ajaia Online Text Editor, Fullstack Development I & II, Grazioso Salvare Dashboard, Inventory Tracker & NutriScan360, 3D Desk Scene Engine, DOSBox Staging — MS-DOS APPEND, Course Planner & Secure Coding, Treasure Hunt AI & Smart Thermostat, PAM Wallet & Keyring Evolution)
  - **App Dock Marbles (`.app-dock`):** 5 `.marble-holder` drawers (`cpp`, `java`, `security`, `games`, `linux`) with 11 `.marble-orb` triggers (`orbCpp`, `orbDns`, `orbThreads`, `orbJava`, `orbRbac`, `orbTls`, `orbGame`, `orbLinuxPerms`, `orbLinuxProc`, `orbLinuxPam`, `orbLinuxKeyring`) and 10 interactive visualizer `<section>`s.
  - **Planned Addition:** `Wireflow` project card & marble slot (not yet in `index.html`).

---

## 2. Target Decoupled File & CSS Architecture

Because this is a static GitHub Pages site (no mandatory build step), separate concerns into clean static directories:

```text
/
├── index.html
├── styles/
│   ├── tokens.css                  # Single source of truth (:root variables only)
│   ├── base.css                    # Reset, typography, focus rings, layout shell
│   └── components/
│       ├── glass-slab.css          # [data-component="glass-slab"]
│       ├── deck-tile.css           # [data-component="deck-tile"] + [data-component="vertical-tabs"]
│       ├── project-card.css        # [data-component="project-card"]
│       ├── skill-matrix.css        # [data-component="skill-matrix"] + [data-component="badge"]
│       ├── marble-dock.css         # [data-component="marble-dock"] + [data-component="marble-orb"]
│       └── visualizer.css          # [data-component="visualizer"] (replaces #threadsAppSection/#linux* overrides)
├── partials/                       # Canonical HTML marble templates (source of truth for sections/cards)
│   ├── bio-about.html
│   ├── skills-matrix.html
│   ├── project-card.html
│   └── visualizer-shell.html
├── scripts/
│   ├── wheel.js
│   ├── tabs-and-decks.js
│   └── visualizers/                # Modularized visualizer controllers
└── decks/                          # Existing 9 standalone architecture decks
```

### CSS Token Contract (`styles/tokens.css`)
- Extract all 139 hex colors, 352 `rgb`/`rgba` values, 29 `z-index` values, 18 `border-radius` variants, 28 `box-shadow` values, 25 `font-size` values, and spacing scale into `:root` in `styles/tokens.css`.
- Load `styles/tokens.css` **first** in `<head>`.
- **Banned:** `#id` selectors in CSS (`#threadsAppSection .dns-main-box`, etc.), page-scoped overrides, and raw color/spacing/z-index literals outside `tokens.css`.
- **Required:** Flat `[data-component="..."]` selectors with `[data-variant="..."]` or CSS custom property overrides (e.g., `--marble-accent`, `--slab-tint`).

---

## 3. HTML Partial & Marble Module Boundaries

Each domain unit must be a self-contained semantic marble:

| Module / Marble | Semantic Wrapper | `data-component` | `data-entity` | Scope / Content |
| :--- | :--- | :--- | :--- | :--- |
| **Bio & Resume** | `<article>` | `bio-section` | `person` | Andres Trujillo bio, Amazon/Veho experience (`<time>`), SNHU/Syracuse education (`<dl>`) |
| **Skills Matrix** | `<section>` | `skill-matrix` | `skill-group` | Categorized skill pills + breakdown `<dl>`/`<ul>` (Languages, Security, Cloud, Frameworks, DBs, AI) |
| **Ajaia Card** | `<article>` | `project-card` | `project` | Ajaia Online Text Editor (`Next.js`, `Prisma`, `Tiptap`, `PostgreSQL`, `Keycloak`) |
| **Wireflow Card** | `<article>` | `project-card` | `project` | Wireflow project card + deck/repo links |
| **DOSBox-Staging Card** | `<article>` | `project-card` | `project` | CodePath AI301 MS-DOS `APPEND` research & C++ fork |
| **SNHU CS Cards (×6)** | `<article>` | `project-card` | `project` | Fullstack MEAN→AWS, Grazioso Salvare, Mobile Android, OpenGL 3D Engine, DSA & Secure Coding, Treasure Hunt AI & Thermostat |
| **PAM Keyring Card** | `<article>` | `project-card` | `project` | Linux PAM Wallet & Keyring Evolution |
| **Interactive Visualizer** | `<section>` | `visualizer` | `interactive-demo` | Shared shell for C++ Mem, DNS, Threads, RBAC, TLS 1.3, Linux Chmod/Systemd/PAM/Keyring, Marble Orbit |

---

## 4. Machine-Readable `data-*` Schema

Every `<article data-component="project-card">` must include:
- `data-entity="project"`
- `data-id="<slug>"` (e.g., `ajaia-editor`, `wireflow`, `dosbox-append`, `snhu-fullstack`)
- `data-role="<role>"` (e.g., `full-stack-engineer`, `systems-researcher`, `security-engineer`)
- `data-stack="<comma-separated-lowercase>"` (e.g., `nextjs,typescript,prisma,postgresql,keycloak`)
- `data-status="production|prototype|research|archived"`
- `data-org="personal|snhu|codepath"`
- `data-repo="https://github.com/uturuncuayaku/..."` (when public repo exists)
- `data-deck="decks/<file>.html"` (when an architecture deck exists)

Every experience/education item must use `<time datetime="YYYY-MM">` (or `YYYY`) and `<dl>`/`<dt>`/`<dd>` for role, organization, GPA, and status.

---

## 5. Schema.org JSON-LD Templates

Embed a single `@graph` JSON-LD block in `index.html` `<head>` covering `WebSite`, `Person`, and `SoftwareSourceCode` entries for flagship projects:

```html
<script type="application/ld+json">
{
  "@context": "https://schema.org",
  "@graph": [
    {
      "@type": "WebSite",
      "@id": "https://uturuncuayaku.github.io/#website",
      "url": "https://uturuncuayaku.github.io/",
      "name": "Andres Trujillo — Software Engineering Portfolio"
    },
    {
      "@type": "Person",
      "@id": "https://uturuncuayaku.github.io/#person",
      "name": "Andres Trujillo",
      "url": "https://uturuncuayaku.github.io/",
      "jobTitle": "Software Engineer",
      "alumniOf": {
        "@type": "CollegeOrUniversity",
        "name": "Southern New Hampshire University"
      },
      "sameAs": [
        "https://github.com/uturuncuayaku",
        "https://www.linkedin.com/in/andres-trujillo-3941b51a1"
      ],
      "knowsAbout": [
        "C++", "TypeScript", "Python", "Java", "AWS Serverless",
        "Secure Coding", "Linux Security", "PostgreSQL", "MongoDB"
      ]
    },
    {
      "@type": "SoftwareSourceCode",
      "name": "Ajaia Online Text Editor",
      "description": "Collaborative document editor built with Next.js, Prisma, Tiptap, and Tailwind with RBAC and Keycloak OIDC/PKCE exploration.",
      "codeRepository": "https://github.com/uturuncuayaku/Ajaia-Online-Text-Editor",
      "programmingLanguage": ["TypeScript", "SQL"],
      "author": { "@id": "https://uturuncuayaku.github.io/#person" }
    },
    {
      "@type": "SoftwareSourceCode",
      "name": "DOSBox Staging — MS-DOS APPEND Research",
      "description": "C++ fork and file-handle research across 500K+ LOC emulator internals for CodePath AI301 Capstone.",
      "codeRepository": "https://github.com/uturuncuayaku/dosbox-staging",
      "programmingLanguage": ["C++"],
      "author": { "@id": "https://uturuncuayaku.github.io/#person" }
    },
    {
      "@type": "SoftwareSourceCode",
      "name": "Wireflow",
      "description": "Interactive architecture and workflow project.",
      "author": { "@id": "https://uturuncuayaku.github.io/#person" }
    }
  ]
}
</script>
```

---

## 6. Wireflow Systems Tile, Dual Stacks & SDLC Log

- **Dual Glass Stacks:** `#heroTop` / `#wheelStage` sits above `.app-dock` (`Wireflow Systems`, `Architecture Decks`); `#heroBottom` / `#wheelStageBottom` sits below `.app-dock` (`About Me`, `LinkedIn Profile`, `GitHub Profile`). Keep `body` padding aligned with `.viewport-frame` (`inset: 8px` + `6px` border) and preserve full rounded corners (`border-radius: 22px`) on `.deck-tile`.
- **Wireflow Inner Tabs (`[data-tab="wireflow"]`):**
  - `overview`: High-level ecosystem overview (**Ajaia Text Editor** + **NutriScan360**), **Evolutionary Timeline**, and Slide Deck links (`decks/wireflow.html`).
  - `step-1`..`step-N`: Numbered milestone reports—each with a plain-English **Report Summary** and a **Definitions & Glossary** (`<dl class="bio-specs">`).
  - `sdlc-log`: Ongoing reverse-chronological changelog written in SDLC terms (**Requirements, Design, Implementation, Verification, Release & Maintenance**) with **no code snippets**, explicitly naming each modified file, the fix/change made, and the reason/rationale.
- **Schema Deep-Dive Tile (`[data-tab="wireflow-schema"]`):** Separate `.deck-tile` linked from `01 · Docker & Postgres` showing `prisma/schema.prisma` snippets and glossary definitions, with **← Back to Wireflow** controls at both top and bottom.
- **Docker & Postgres Marbles:** `#dockerAppSection` and `#postgresAppSection` follow the shared `.dns-section` / `.cpp-top-bar` / `.dns-main-box` / `.cpp-lesson-pane` theme and remain general technology references (history, use cases, basic/advanced examples).
- **Update Rule:** Whenever work completes in `/home/andres/Documents/wireflow-systems`, prepend a new entry to `[data-wireflow-panel="sdlc-log"]`, update affected numbered stage(s) and verified test counts, and confirm `0` duplicate IDs in `index.html`.
