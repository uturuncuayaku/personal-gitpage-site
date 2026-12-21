# Antigravity Handoff Report — Iteration 2.1 (Code-Review Skill Census)

> Reference documentation saved inside `research/agent-skill-verification/HANDOFF.md`.  
> **Do NOT execute `collector.py`, run `docker run`, create `.env`, or fetch untrusted third-party `SKILL.md` / `AGENTS.md` blobs inside this workspace.** Run the census strictly outside your active projects (e.g., `/var/tmp/skill-census`).

## Key Version & Docker Updates (Iteration 2.1)
- **`httpx==0.29.0`** (released November 26, 2026)
- **`X-GitHub-Api-Version: 2026-03-10`** (latest supported GitHub REST API version)
- **Writable `/tmp` `tmpfs` mount** (`--tmpfs /tmp:rw,noexec,nosuid,size=512m`) so `--read-only` containers can still run `git clone --no-checkout` when a repository tree is truncated.

## 1. Mandatory Agent Boundaries
- **DO:** Scaffold `orgs.txt`, `Dockerfile`, `collector.py`, `classifier.py`, and `report.py` inside a clean external directory (`/var/tmp/skill-census`).
- **DO NOT:** Execute `collector.py`, run `docker run`, ask for a GitHub PAT, create `.env`, or read/open `./data/` or `./data/blobs/`.
- **WHY:** Fetched third-party `SKILL.md` and `AGENTS.md` files are untrusted and can trigger indirect prompt injection or be auto-loaded as live instructions if stored inside an active workspace.

## 2. Objective & Architecture Summary
- **Goal:** Conduct a filtered census of public GitHub repositories to study (1) how effective code-review skills are structured, and (2) how teams catch AI-agent-written code defects (hallucinated packages/slopsquatting, reward hacking, dead code, unpinned dependencies, security flaws, over-engineering).
- **Time Window:** Default **6 months** (`pushed_at >= 2026-06-21T00:00:00Z`). Pass `--since 2026-08-21` for **4 months**.
- **Pinned Allowlist:** `anthropics/skills` and `agentskills/agentskills`.
- **No Code Search API:** Uses `GET /orgs/{org}/repos` + `GET /repos/{owner}/{repo}/git/trees/{branch}?recursive=1` (with treeless `--no-checkout` `git clone` fallback for truncated trees).
- **Storage & Resume:** SQLite (`census.db`) with WAL mode, per-repo transactions, and coverage ledger (`pending`, `ok`, `empty`, `truncated`, `error`).
- **Isolation:** Non-root, read-only Docker container (`--cap-drop=ALL`, `--security-opt=no-new-privileges:true`, `--network=none` for classify/report), short-lived public read-only fine-grained PAT, blobs saved strictly as `<blob_sha>.bin`.

## 3. Target Orgs (`orgs.txt`)
`anthropics`, `agentskills`, `openai`, `google`, `google-deepmind`, `microsoft`, `NVIDIA`, `huggingface`, `modelcontextprotocol`

## 4. Artifact Kinds & Classification Buckets
- **`artifact_kind`:** `review_skill`, `skill`, `repo_instructions`, `review_prompt`, `ci_review_gate`, `static_rules` *(secondary kinds kept only if the same repo also has a primary match)*.
- **`verification_categories` (multi-label):** `review_rubric_persona`, `ai_code_defects`, `static_security_gates`, `workflow_evidence`.
- **`evidence_tier`:** `declared`, `wired`, `gating_capable`.

## 5. Human Operator Runbook (Run Outside Antigravity)
1. Create a 7-day fine-grained GitHub PAT with **Public Repositories (read-only)**.
2. Prepare `/var/tmp/skill-census/.env` (`chmod 600`) and `mkdir -p data/blobs`.
3. `docker build -t skill-census:v2.1 .`
4. Phase 1A + 1B (Discovery): `docker run --rm -it --read-only --tmpfs /tmp:rw,noexec,nosuid,size=512m --cap-drop=ALL --security-opt=no-new-privileges:true --env-file /var/tmp/skill-census/.env -v /var/tmp/skill-census/orgs.txt:/app/orgs.txt:ro -v /var/tmp/skill-census/data:/data:rw skill-census:v2.1 collector.py --phase discover`
5. Manual Review Gate 1: Inspect summary / `sqlite3 data/census.db`.
6. Phase 1C (Fetch blobs): run `collector.py --phase fetch`.
7. Phase 2A + 3 (Offline `--network=none`): run `classifier.py --export-unresolved` and `report.py`.
8. Review `/var/tmp/skill-census/data/report.md` in a plain viewer (`vim` / `less`).
