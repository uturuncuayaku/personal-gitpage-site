#!/usr/bin/env python3
"""Automated quality audit for Glass website marbles and sub-tiles."""

from __future__ import annotations

import collections
from html.parser import HTMLParser
from pathlib import Path
import re
import shutil
import subprocess
import sys

ROOT = Path(__file__).resolve().parent.parent
HTML_PATH = ROOT / "index.html"
HTML = HTML_PATH.read_text(encoding="utf-8")
CORE_JS = (ROOT / "scripts" / "core.js").read_text(encoding="utf-8")
LENS_CSS = (ROOT / "styles" / "components" / "selection-popover.css").read_text(encoding="utf-8")
LENS_JS = (ROOT / "scripts" / "selection-lens.js").read_text(encoding="utf-8")
REPORT_CSS_PATH = ROOT / "styles" / "components" / "marble-report.css"
REPORT_CSS = REPORT_CSS_PATH.read_text(encoding="utf-8") if REPORT_CSS_PATH.exists() else ""

# Strict inline-style budgets (ratchet each legacy entry down to 0 as you migrate it).
# Any section not listed here defaults to 0.
REPORT_INLINE_BUDGET = 0
TOTAL_INLINE_BUDGET = 0
LEGACY_INLINE_BUDGETS: dict[str, int] = {}

NODE_TIMEOUT_SEC = 15


class SiteAuditParser(HTMLParser):
    """Single-pass HTML parser tracking IDs, inline styles, sections, scripts, and deck tabs."""

    def __init__(self) -> None:
        super().__init__(convert_charrefs=True)
        self.in_code = 0
        self.section_stack: list[dict | None] = []
        self.sections: list[dict] = []

        self.deck_tile_stack: list[tuple[str, str]] = []  # (tag, tile_label)
        self.vtab_stack: list[list[str] | None] = []      # active data-target list for .vertical-tabs
        self.deck_tabs: list[tuple[str, list[str]]] = []

        self.active_inline_script: tuple[int, list[str]] | None = None
        self.inline_scripts: list[tuple[int, str]] = []
        self.style_tag_lines: list[int] = []

        self.ids: list[str] = []
        self.orbs: list[str] = []
        self.total_inline_styles = 0
        self.has_report_css_link = False

    def _current_section(self) -> dict | None:
        for item in reversed(self.section_stack):
            if item is not None:
                return item
        return None

    def handle_starttag(self, tag: str, attrs: list[tuple[str, str | None]]) -> None:
        attr_map = {k.lower(): (v if v is not None else "") for k, v in attrs}
        classes = set(attr_map.get("class", "").split())
        line = self.getpos()[0]

        # Track inline style= on all real tags (including <pre style="..."> itself),
        # but skip elements nested *inside* <pre>/<code> snippets.
        if self.in_code == 0 and "style" in attr_map:
            self.total_inline_styles += 1
            sec = self._current_section()
            if sec is not None:
                sec["inline_count"] += 1

        if tag in ("pre", "code"):
            self.in_code += 1

        if tag == "section":
            sid = attr_map.get("id", "").strip()
            if sid:
                is_report = (
                    "marble-report" in classes
                    or attr_map.get("data-layout", "").strip() == "report"
                )
                self.section_stack.append(
                    {"id": sid, "is_report": is_report, "inline_count": 0}
                )
            else:
                self.section_stack.append(None)

        if self.in_code == 0:
            elem_id = attr_map.get("id", "").strip()
            if elem_id:
                self.ids.append(elem_id)
                if re.fullmatch(r"orb[A-Za-z0-9]+", elem_id):
                    self.orbs.append(elem_id)

            if tag == "link" and attr_map.get("href", "").strip() == "styles/components/marble-report.css":
                self.has_report_css_link = True

            if tag == "style":
                self.style_tag_lines.append(line)

            if tag == "script":
                has_src = "src" in attr_map and bool(attr_map["src"].strip())
                script_type = attr_map.get("type", "").strip().lower()
                if not has_src and script_type != "application/ld+json":
                    self.active_inline_script = (line, [])

            if "deck-tile" in classes:
                label = attr_map.get("data-tab") or attr_map.get("data-deck-index") or f"line:{line}"
                self.deck_tile_stack.append((tag, label))

            if tag == "nav":
                if self.deck_tile_stack and "vertical-tabs" in classes:
                    self.vtab_stack.append([])
                else:
                    self.vtab_stack.append(None)

            if tag == "button" and self.vtab_stack and self.vtab_stack[-1] is not None:
                target = attr_map.get("data-target", "").strip()
                if target:
                    self.vtab_stack[-1].append(target)

    def handle_data(self, data: str) -> None:
        if self.active_inline_script is not None:
            self.active_inline_script[1].append(data)

    def handle_endtag(self, tag: str) -> None:
        if tag in ("pre", "code") and self.in_code > 0:
            self.in_code -= 1

        if tag == "section" and self.section_stack:
            closed = self.section_stack.pop()
            if closed is not None:
                self.sections.append(closed)

        if tag == "script" and self.active_inline_script is not None:
            line, chunks = self.active_inline_script
            self.inline_scripts.append((line, "".join(chunks)))
            self.active_inline_script = None

        if tag == "nav" and self.vtab_stack:
            targets = self.vtab_stack.pop()
            if targets is not None and self.deck_tile_stack:
                _, tile_label = self.deck_tile_stack[-1]
                self.deck_tabs.append((tile_label, targets))

        if self.deck_tile_stack and self.deck_tile_stack[-1][0] == tag:
            self.deck_tile_stack.pop()


def main() -> int:
    errors: list[str] = []
    warnings: list[str] = []
    infos: list[str] = []

    parser = SiteAuditParser()
    parser.feed(HTML)
    parser.close()

    # 1. Duplicate HTML IDs (excluding <pre>/<code> snippets)
    dups = {k: v for k, v in collections.Counter(parser.ids).items() if v > 1}
    if dups:
        errors.append(f"Duplicate HTML IDs: {dups}")

    # 2. Check selection-lens supports marble sections + user-select: text
    if "user-select: text" not in LENS_CSS or ".dns-section" not in LENS_CSS:
        errors.append("selection-popover.css missing user-select: text for .dns-section/.cpp-section")
    if ".dns-section" not in LENS_JS or "dl.bio-specs dt" not in LENS_JS:
        errors.append("selection-lens.js missing .dns-section or glossary lookup support")

    # 3. Check every orb is registered in core.js (supports ", ', and `)
    for orb in parser.orbs:
        if not re.search(rf"""["'`]{re.escape(orb)}["'`]""", CORE_JS):
            errors.append(f"Marble orb #{orb} not referenced in scripts/core.js")

    # 4. Check modular marble-report.css linked & provides single-column + scroll rules
    if not parser.has_report_css_link:
        errors.append("index.html missing <link> to styles/components/marble-report.css")
    if ".marble-report .dns-main-box" not in REPORT_CSS or "flex-direction: column" not in REPORT_CSS:
        errors.append("marble-report.css missing .marble-report .dns-main-box single-column flex rule")
    if "overflow-y: auto" not in REPORT_CSS:
        errors.append("marble-report.css missing overflow-y: auto for scrollable report marbles")

    # 5. Inline-style ratchet audit across <section id="..."> blocks + global total
    for sec in parser.sections:
        sid = sec["id"]
        count = sec["inline_count"]
        if sec["is_report"]:
            if count > REPORT_INLINE_BUDGET:
                errors.append(
                    f"Report marble #{sid} has {count} inline style= attributes "
                    f"(budget <= {REPORT_INLINE_BUDGET}); use styles/components/marble-report.css classes."
                )
        else:
            budget = LEGACY_INLINE_BUDGETS.get(sid, 0)
            if count > budget:
                errors.append(
                    f"Section #{sid} has {count} inline style= attributes "
                    f"(budget <= {budget}); move styles into styles/components/."
                )
            elif count < budget:
                infos.append(
                    f"Ratchet opportunity: #{sid} is at {count}/{budget} inline styles — lower its budget in verify-marble.py."
                )

    if parser.total_inline_styles > TOTAL_INLINE_BUDGET:
        errors.append(
            f"Total inline style= attributes in index.html is {parser.total_inline_styles} "
            f"(budget <= {TOTAL_INLINE_BUDGET})."
        )
    elif parser.total_inline_styles < TOTAL_INLINE_BUDGET:
        infos.append(
            f"Ratchet opportunity: total inline styles is {parser.total_inline_styles}/{TOTAL_INLINE_BUDGET} — lower TOTAL_INLINE_BUDGET."
        )

    # 6. Inline <style> and <script> guard (only application/ld+json allowed without src)
    for line in parser.style_tag_lines:
        errors.append(f"Forbidden inline <style> tag at index.html:{line}.")

    for line, _ in parser.inline_scripts:
        errors.append(
            f"Forbidden inline <script> without src at index.html:{line} "
            "(only type=\"application/ld+json\" is allowed)."
        )

    # 7. Deck-tile .vertical-tabs consistency check
    if parser.deck_tabs:
        baseline_tile, baseline_targets = parser.deck_tabs[0]
        for tile_label, targets in parser.deck_tabs[1:]:
            if targets != baseline_targets:
                errors.append(
                    f"Deck tile '{tile_label}' vertical-tabs {targets} does not match "
                    f"baseline tile '{baseline_tile}' {baseline_targets}."
                )

    # 8. Glossary coverage
    builtin_terms = re.findall(r"""term:\s*["']([^"']+)["']""", LENS_JS)
    if len(builtin_terms) < 5:
        warnings.append(f"selection-lens.js BUILTIN_GLOSSARY has only {len(builtin_terms)} terms")
    else:
        print(f"OK: BUILTIN_GLOSSARY has {len(builtin_terms)} terms for hover Define")

    # 9. JS syntax checks across all scripts/**/*.js with timeout
    js_files = sorted((ROOT / "scripts").rglob("*.js"))
    if shutil.which("node"):
        for js_path in js_files:
            rel = js_path.relative_to(ROOT).as_posix()
            try:
                res = subprocess.run(
                    ["node", "--check", str(js_path)],
                    capture_output=True,
                    text=True,
                    timeout=NODE_TIMEOUT_SEC,
                )
            except subprocess.TimeoutExpired:
                errors.append(f"JS syntax check timed out after {NODE_TIMEOUT_SEC}s: {rel}")
                continue
            if res.returncode != 0:
                errors.append(f"JS syntax error in {rel}: {res.stderr.strip()}")
    else:
        warnings.append(f"node not found on PATH; skipped JS syntax checks ({len(js_files)} files).")

    print(
        f"Checked {len(parser.ids)} IDs, {len(parser.orbs)} marble orbs, "
        f"{len(parser.sections)} sections, {parser.total_inline_styles} total inline styles, "
        f"{len(parser.deck_tabs)} deck-tile navs."
    )
    for info in infos:
        print(f"INFO: {info}")
    for w in warnings:
        print(f"WARN: {w}")
    if errors:
        for e in errors:
            print(f"FAIL: {e}")
        return 1
    print("PASS: All marble quality checks succeeded.")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
