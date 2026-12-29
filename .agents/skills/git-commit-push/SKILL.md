---
name: git-commit-push
description: Auto-commits and pushes verified changes in this repository with meaningful commit messages after roughly 3 edits or any deep/structural change, without asking for confirmation first.
---

# Git Commit & Push

## When to Run Automatically

Commit and push without asking when either condition is met:
- Roughly **3 or more distinct edits** have been made in the current session, **or**
- A **deep/structural change** is complete (new tab flow, inline SVG diagram, major refactor, or multi-file fix).

Do **not** commit half-finished work, broken syntax, or secrets (`.env`, credentials, tokens).

## Workflow

1. **Verify before committing** (keep it fast and scoped):
   - If any JS file was touched: `node --check <file>`
   - If `index.html`, CSS, or marble structure was touched: `python scripts/verify-marble.py`
   - If a check fails, fix the issue before committing.
2. **Inspect the diff**:
   - Run `git status -s` and `git diff --stat` to confirm only intended files are staged.
   - Stage explicit file paths (avoid blind `git add .` if untracked scratch files exist).
3. **Write a meaningful commit message**:
   - Use a concise conventional subject line (`feat:`, `fix:`, `refactor:`, `chore:`) describing the primary change.
   - Add a short bulleted body when multiple distinct changes are bundled so `git log` stays readable.
4. **Commit and push**:
   - Run `git commit -m "<subject>" -m "<body>"` and `git push`.
   - Never use `--force` or `--no-verify`.
   - If `git push` fails (e.g., auth, branch diverged), stop and report the exact error.
