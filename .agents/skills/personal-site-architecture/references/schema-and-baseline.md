# Personal Site Reference: Baseline Map, `data-*` Schema & JSON-LD

Load this file only when refactoring cards, adding Schema.org JSON-LD, or checking module boundaries in `uturuncuayaku/personal-gitpage-site`.

## 1. Pre-Refactor Baseline Map

- **Decks (`decks/`):** Standalone HTML slide decks (`fullstack-development.html`, `grazioso-salvare.html`, `mobile-android.html`, `computer-graphics.html`, `dosbox-append.html`, `dsa-secure-coding.html`, `python-ml-embedded.html`, `pam-wallet-evolution.html`, `wireflow.html`).
- **3D Carousel Slabs (`#wheelStage`):** `.glass-slab` cards (`About Me`, `LinkedIn Profile`, `GitHub Profile`, `Architecture Decks`, `Wireflow Systems`).
- **Article Shell Tiles (`#articleShell`):** `.deck-tile` views (`about`, `skills`, `github`, `blog`, `decks`, `wireflow`, `wireflow-schema`, `wireflow-keycloak`).
- **App Dock Marbles (`.app-dock`):** `.marble-holder` drawers with `.marble-orb` triggers and interactive visualizer `<section>`s (`#cpp*`, `#dns*`, `#threads*`, `#linux*`, `#dockerAppSection`, `#postgresAppSection`, `#skillCensusAppSection`, etc.).

## 2. Target Decoupled Directory Layout

```text
/
├── index.html
├── styles/
│   ├── tokens.css                  # Single source of truth (:root variables only)
│   ├── base.css                    # Reset, typography, focus rings, layout shell
│   └── components/                 # glass-slab, deck-tile, project-card, skill-matrix, marble-dock, visualizer, selection-popover
├── partials/                       # Canonical HTML marble templates
├── scripts/                        # core.js, audio-synth.js, selection-lens.js, visualizers/
└── decks/                          # Standalone architecture decks
```

## 3. HTML Partial & Marble Module Boundaries

| Module / Marble | Semantic Wrapper | `data-component` | `data-entity` | Scope / Content |
| :--- | :--- | :--- | :--- | :--- |
| **Bio & Resume** | `<article>` | `bio-section` | `person` | Andres Trujillo bio, experience (`<time>`), education (`<dl>`) |
| **Skills Matrix** | `<section>` | `skill-matrix` | `skill-group` | Categorized skill pills + breakdown `<dl>`/`<ul>` |
| **Project Cards** | `<article>` | `project-card` | `project` | Wireflow, DOSBox-Staging, SNHU CS (×6), PAM Keyring |
| **Interactive Visualizer** | `<section>` | `visualizer` | `interactive-demo` | Shared shell for C++ Mem, DNS, Threads, RBAC, TLS 1.3, Linux, Docker, Postgres, Census |

## 4. Machine-Readable `data-*` Schema

Every `<article data-component="project-card">` must include:
- `data-entity="project"`
- `data-id="<slug>"` (e.g., `wireflow`, `dosbox-append`, `snhu-fullstack`)
- `data-role="<role>"` (e.g., `full-stack-engineer`, `systems-researcher`, `security-engineer`)
- `data-stack="<comma-separated-lowercase>"`
- `data-status="production|prototype|research|archived"`
- `data-org="personal|snhu|codepath"`
- `data-repo="https://github.com/uturuncuayaku/..."` (when public repo exists)
- `data-deck="decks/<file>.html"` (when an architecture deck exists)

Use `<time datetime="YYYY-MM">` (or `YYYY`) and `<dl>`/`<dt>`/`<dd>` for experience/education metadata.

## 5. Schema.org JSON-LD Template (`<head>`)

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
      "name": "Wireflow Systems",
      "description": "Self-hosted enterprise identity and application ecosystem.",
      "codeRepository": "https://github.com/uturuncuayaku/wireflow-systems",
      "programmingLanguage": ["TypeScript", "SQL"],
      "author": { "@id": "https://uturuncuayaku.github.io/#person" }
    }
  ]
}
</script>
```
