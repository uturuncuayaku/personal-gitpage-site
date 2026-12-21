#!/usr/bin/env python3
"""Automated quality audit for Glass website marbles and sub-tiles."""

import collections
import re
import subprocess
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
HTML = (ROOT / "index.html").read_text(encoding="utf-8")
CORE_JS = (ROOT / "scripts" / "core.js").read_text(encoding="utf-8")
LENS_CSS = (ROOT / "styles" / "components" / "selection-popover.css").read_text(encoding="utf-8")
LENS_JS = (ROOT / "scripts" / "selection-lens.js").read_text(encoding="utf-8")
VIZ_CSS = (ROOT / "styles" / "components" / "visualizer.css").read_text(encoding="utf-8")

errors: list[str] = []
warnings: list[str] = []

# 1. Duplicate HTML IDs
ids = re.findall(r'\bid="([^"]+)"', HTML)
dups = {k: v for k, v in collections.Counter(ids).items() if v > 1}
if dups:
    errors.append(f"Duplicate HTML IDs: {dups}")

# 2. Check selection-lens supports marble sections + user-select: text
if "user-select: text" not in LENS_CSS or ".dns-section" not in LENS_CSS:
    errors.append("selection-popover.css missing user-select: text for .dns-section/.cpp-section")
if ".dns-section" not in LENS_JS or "dl.bio-specs dt" not in LENS_JS:
    errors.append("selection-lens.js missing .dns-section or glossary lookup support")

# 3. Check every orb is registered in core.js
orbs = re.findall(r'id="(orb[A-Za-z0-9]+)"', HTML)
for orb in orbs:
    if f'"{orb}"' not in CORE_JS:
        errors.append(f"Marble orb #{orb} not referenced in scripts/core.js")

# 4. Check skillCensusAppSection single-column & scroll rules
if "#skillCensusAppSection .dns-main-box" not in VIZ_CSS or "flex-direction: column" not in VIZ_CSS:
    errors.append("#skillCensusAppSection missing single-column flex override")
if "overflow-y: auto" not in VIZ_CSS:
    errors.append("visualizer.css missing overflow-y: auto for scrollable report marbles")

# 5. Check glossary coverage (either inline <dl class="bio-specs"> or BUILTIN_GLOSSARY)
builtin_terms = re.findall(r'term:\s*"([^"]+)"', LENS_JS)
if len(builtin_terms) < 5:
    warnings.append(f"selection-lens.js BUILTIN_GLOSSARY has only {len(builtin_terms)} terms")
else:
    print(f"OK: BUILTIN_GLOSSARY has {len(builtin_terms)} terms for hover Define")

# 6. JS syntax checks
for js_rel in ("scripts/core.js", "scripts/selection-lens.js", "scripts/audio-synth.js"):
    res = subprocess.run(["node", "--check", str(ROOT / js_rel)], capture_output=True, text=True)
    if res.returncode != 0:
        errors.append(f"JS syntax error in {js_rel}: {res.stderr.strip()}")

print(f"Checked {len(ids)} IDs, {len(orbs)} marble orbs.")
for w in warnings:
    print(f"WARN: {w}")
if errors:
    for e in errors:
        print(f"FAIL: {e}")
    sys.exit(1)
print("PASS: All marble quality checks succeeded.")
