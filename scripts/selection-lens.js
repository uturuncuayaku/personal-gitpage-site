(function () {
  "use strict";

  // Origins allowed to invoke the self-hosted open-weight LLM agent endpoint.
  // Any other origin (or when no endpoint is configured) falls back to "Google".
  const ALLOWED_LLM_ORIGINS = [
    "https://uturuncuayaku.github.io",
    "http://localhost",
    "http://127.0.0.1",
  ];

  // Optional endpoint for your self-hosted C++/open-weight LLM server
  // (e.g. window.WIREFLOW_LLM_ENDPOINT = "http://localhost:8090/api/ask").
  function getLlmEndpoint() {
    return typeof window.WIREFLOW_LLM_ENDPOINT === "string"
      ? window.WIREFLOW_LLM_ENDPOINT.trim()
      : "";
  }

  function isAllowedLlmOrigin() {
    const origin = window.location.origin || "";
    if (!origin || origin === "null") return false;
    return ALLOWED_LLM_ORIGINS.some(
      (allowed) => origin === allowed || origin.startsWith(allowed + ":")
    );
  }

  function canUseLlmAgent() {
    return isAllowedLlmOrigin() && getLlmEndpoint().length > 0;
  }

  // Build floating top-centered action tab
  const tabEl = document.createElement("div");
  tabEl.className = "selection-action-tab";
  tabEl.setAttribute("role", "toolbar");
  tabEl.setAttribute("aria-label", "Selected text actions");

  const defineBtn = document.createElement("button");
  defineBtn.type = "button";
  defineBtn.className = "selection-tab-btn";
  defineBtn.dataset.action = "define";
  defineBtn.textContent = "Define";

  const sep1 = document.createElement("span");
  sep1.className = "selection-tab-sep";
  sep1.setAttribute("aria-hidden", "true");

  const mainBtn = document.createElement("button");
  mainBtn.type = "button";
  mainBtn.className = "selection-tab-btn";
  mainBtn.dataset.action = "main-site";
  mainBtn.textContent = "Main site";

  const sep2 = document.createElement("span");
  sep2.className = "selection-tab-sep";
  sep2.setAttribute("aria-hidden", "true");

  const llmBtn = document.createElement("button");
  llmBtn.type = "button";
  llmBtn.className = "selection-tab-btn";
  llmBtn.dataset.action = "llm";

  function syncLlmButtonLabel() {
    if (canUseLlmAgent()) {
      llmBtn.textContent = "Ask LLM agent";
      llmBtn.classList.add("is-agent");
      llmBtn.title = "Ask your self-hosted open-weight LLM agent";
    } else {
      llmBtn.textContent = "Google";
      llmBtn.classList.remove("is-agent");
      llmBtn.title = "Search Google for the highlighted text";
    }
  }
  syncLlmButtonLabel();

  tabEl.append(defineBtn, sep1, mainBtn, sep2, llmBtn);
  document.body.appendChild(tabEl);

  // Result card for Define / LLM responses
  const resultCard = document.createElement("div");
  resultCard.className = "selection-result-card";
  resultCard.hidden = true;
  document.body.appendChild(resultCard);

  let activeSection = null;
  let activeText = "";
  let interactingWithTab = false;

  function clearHighlight() {
    if (activeSection) {
      activeSection.classList.remove("has-selection-highlight");
      activeSection = null;
    }
    tabEl.classList.remove("is-visible");
  }

  function hideResultCard() {
    resultCard.hidden = true;
  }

  function findHighlightableSection(node) {
    let el = node && node.nodeType === Node.TEXT_NODE ? node.parentElement : node;
    if (!el || !el.closest) return null;
    const host = el.closest(".deck-tile, .dns-section, .cpp-section");
    if (!host) return null;
    return el.closest("p, li, dd, dt, tr, blockquote, pre, h2, h3, .sdlc-entry-title") || host.querySelector(".writing-area, .dns-main-box");
  }

  function positionTabOverSection(section) {
    const rect = section.getBoundingClientRect();
    const centerX = Math.max(120, Math.min(window.innerWidth - 120, rect.left + rect.width / 2));
    const topY = Math.max(46, rect.top - 8);
    tabEl.style.left = `${centerX}px`;
    tabEl.style.top = `${topY}px`;
  }

  // Built-in dictionary for uncommon technical terms so marbles stay clean
  // without needing a visible glossary block on the page.
  const BUILTIN_GLOSSARY = [
    { term: "Slopsquatting", definition: "A supply-chain attack where attackers register malicious packages under names that AI coding models commonly hallucinate." },
    { term: "Reward hacking", definition: "When an AI agent games a check (for example, deleting or weakening a test, or adding continue-on-error: true) to appear successful without actually fixing the bug." },
    { term: "Indirect prompt injection", definition: "Malicious instructions hidden inside untrusted external data (like a fetched SKILL.md or AGENTS.md file) that trick an AI agent into ignoring its own rules." },
    { term: "Scaffold-only mode", definition: "A safety boundary where the agent writes code files for review but does not execute them, access secrets/PATs, or read fetched external artifacts." },
    { term: "Treeless clone", definition: "A shallow Git clone using --filter=blob:none --no-checkout that downloads commit/tree metadata without pulling file contents, saving bandwidth and reducing exposure." },
    { term: "Coverage ledger", definition: "A persistent SQLite status table (pending, ok, empty, truncated, error) tracking every scanned repo so runs can safely resume after interruptions." },
    { term: "WAL mode", definition: "SQLite Write-Ahead Logging: records writes sequentially in a companion log file for safer crash recovery and better concurrent read/write behavior." },
    { term: "tmpfs", definition: "A temporary filesystem kept strictly in RAM (mounted at /tmp with noexec,nosuid) so a --read-only container can still write temporary clone data." },
    { term: "cap-drop=ALL", definition: "A Docker hardening flag that strips all Linux kernel capabilities from the container process, enforcing least privilege." },
    { term: "no-new-privileges", definition: "A kernel security option preventing a container process or its children from gaining extra privileges via setuid binaries or file capabilities." },
    { term: "gating_capable", definition: "The highest evidence tier in this census: a check invoked by a pull_request workflow without continue-on-error: true, meaning it can actually block merges." },
    { term: "blob_sha", definition: "Git's content-addressed SHA hash for a file blob; saving fetched files as <blob_sha>.bin deduplicates identical files and prevents filename/path-traversal attacks." },
    { term: "Unpinned dependencies", definition: "Packages or base images specified without exact versions or digests (e.g., :latest), making builds non-reproducible and vulnerable to silent upstream changes." },
    { term: "Fine-grained PAT", definition: "A scoped GitHub Personal Access Token restricted to public read-only repositories with a short 7-day expiration." },
    { term: "Promisor / lazy fetch", definition: "In a partial Git clone (--filter=blob:none), running a command that needs missing object sizes (like ls-tree -l) silently triggers network fetches back to the remote to download blobs on demand." },
    { term: "N4950", definition: "The May 2023 final working draft / DIS for the ISO C++23 standard, used as the P1 normative legal contract in cpp_ref.db." },
    { term: "FTS5", definition: "SQLite's full-text search virtual table extension; configured with tokenize='porter unicode61' for stemmed keyword lookups." },
    { term: "BM25", definition: "Best Matching 25: SQLite FTS5's relevance ranking function that weights label, title, profiles, refs, and body matches." },
    { term: "Safety Profile", definition: "A C++ Core Guidelines rule group (type, bounds, or lifetime) targeting specific classes of bugs for static and runtime tools." },
    { term: "ASan", definition: "AddressSanitizer (-fsanitize=address): a compiler runtime check that catches out-of-bounds accesses, use-after-free, and memory leaks." },
    { term: "UBSan", definition: "UndefinedBehaviorSanitizer (-fsanitize=undefined): a compiler runtime check that catches signed overflow, null dereferences, and alignment bugs." },
    { term: "RAII", definition: "Resource Acquisition Is Initialization: tying resource lifetime (memory, files, locks) to object scope so destructors clean up automatically." },
    { term: "clang-tidy", definition: "An LLVM/Clang static analyzer that checks C++ code against cppcoreguidelines-* rules before execution." },
  ];

  function lookupGlossaryDefinition(term) {
    const needle = term.toLowerCase().trim();
    if (!needle) return null;
    for (const entry of BUILTIN_GLOSSARY) {
      const key = entry.term.toLowerCase();
      if (key === needle || key.includes(needle) || needle.includes(key)) {
        return entry;
      }
    }
    const dts = Array.from(document.querySelectorAll(".deck-tile dl.bio-specs dt, .dns-section dl.bio-specs dt, .cpp-section dl.bio-specs dt"));
    for (const dt of dts) {
      const key = (dt.textContent || "").toLowerCase().trim();
      if (key === needle || key.includes(needle) || needle.includes(key)) {
        const dd = dt.nextElementSibling;
        if (dd && dd.tagName === "DD") {
          return { term: dt.textContent.trim(), definition: dd.textContent.trim() };
        }
      }
    }
    return null;
  }

  function showResult(title, bodyText, extraLinkUrl, extraLinkLabel) {
    resultCard.textContent = "";

    const head = document.createElement("div");
    head.className = "selection-result-head";

    const termEl = document.createElement("span");
    termEl.className = "selection-result-term";
    termEl.textContent = title;

    const closeBtn = document.createElement("button");
    closeBtn.type = "button";
    closeBtn.className = "selection-result-close";
    closeBtn.textContent = "✕";
    closeBtn.setAttribute("aria-label", "Close");
    closeBtn.addEventListener("click", hideResultCard);

    head.append(termEl, closeBtn);

    const body = document.createElement("div");
    body.textContent = bodyText;

    resultCard.append(head, body);

    if (extraLinkUrl) {
      const link = document.createElement("a");
      link.className = "selection-result-link";
      link.href = extraLinkUrl;
      link.target = "_blank";
      link.rel = "noopener noreferrer";
      link.textContent = extraLinkLabel || "Open ↗";
      resultCard.appendChild(link);
    }

    const tabRect = tabEl.getBoundingClientRect();
    const left = Math.max(16, Math.min(window.innerWidth - 376, tabRect.left + tabRect.width / 2 - 180));
    const top = Math.min(window.innerHeight - 250, tabRect.bottom + 10);
    resultCard.style.left = `${left}px`;
    resultCard.style.top = `${top}px`;
    resultCard.hidden = false;
  }

  function updateFromSelection() {
    if (interactingWithTab) return;

    const sel = window.getSelection();
    if (!sel || sel.isCollapsed) {
      clearHighlight();
      return;
    }

    const text = sel.toString().trim();
    if (!text) {
      clearHighlight();
      return;
    }

    const section = findHighlightableSection(sel.anchorNode);
    if (!section) {
      clearHighlight();
      return;
    }

    if (activeSection && activeSection !== section) {
      activeSection.classList.remove("has-selection-highlight");
    }

    activeSection = section;
    activeText = text;
    activeSection.classList.add("has-selection-highlight");
    syncLlmButtonLabel();
    positionTabOverSection(activeSection);
    tabEl.classList.add("is-visible");
  }

  tabEl.addEventListener("mousedown", (e) => {
    // Keep text selection alive while clicking toolbar buttons
    e.preventDefault();
    interactingWithTab = true;
    setTimeout(() => {
      interactingWithTab = false;
    }, 50);
  });

  defineBtn.addEventListener("click", () => {
    if (!activeText) return;
    const hit = lookupGlossaryDefinition(activeText);
    const googleDefUrl = `https://www.google.com/search?q=${encodeURIComponent("define " + activeText)}`;
    if (hit) {
      showResult(hit.term, hit.definition, googleDefUrl, "Search Google for more ↗");
    } else {
      showResult(
        activeText.slice(0, 64),
        "No local glossary entry matched this phrase yet.",
        googleDefUrl,
        `Define "${activeText.slice(0, 32)}" on Google ↗`
      );
    }
  });

  mainBtn.addEventListener("click", () => {
    hideResultCard();
    clearHighlight();
    const activeMarble = document.querySelector(".dns-section:not(.is-hidden), .cpp-section:not(.is-hidden)");
    if (activeMarble) {
      const minBtn = activeMarble.querySelector('[id$="MinimizeBtn"]');
      if (minBtn) {
        minBtn.click();
        return;
      }
    }
    const activeTile = document.querySelector(".deck-tile.is-active");
    if (activeTile) {
      const idx = Number(activeTile.dataset.deckIndex);
      if (idx === 6 || idx === 7) {
        const backBtn = activeTile.querySelector('[data-open-deck-tile="5"]');
        if (backBtn) {
          backBtn.click();
          return;
        }
      }
      const closeBtn = document.querySelector(".glass-slab.is-standing .close-standing-btn");
      if (closeBtn) closeBtn.click();
    }
  });

  llmBtn.addEventListener("click", async () => {
    if (!activeText) return;
    if (!canUseLlmAgent()) {
      window.open(
        `https://www.google.com/search?q=${encodeURIComponent(activeText)}`,
        "_blank",
        "noopener,noreferrer"
      );
      return;
    }

    const endpoint = getLlmEndpoint();
    showResult(`Ask LLM agent`, `Asking about "${activeText.slice(0, 48)}"...`);
    try {
      const res = await fetch(endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          prompt: `Briefly explain "${activeText}" in the context of Wireflow Systems.`,
          selection: activeText,
          context: activeSection ? activeSection.textContent.trim().slice(0, 800) : "",
        }),
      });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const data = await res.json();
      showResult(
        `LLM Agent · ${activeText.slice(0, 36)}`,
        data.answer || data.response || JSON.stringify(data)
      );
    } catch (err) {
      showResult(
        `LLM Agent Offline`,
        `Could not reach ${endpoint} (${err instanceof Error ? err.message : "network error"}).`,
        `https://www.google.com/search?q=${encodeURIComponent(activeText)}`,
        "Search Google instead ↗"
      );
    }
  });

  document.addEventListener("mouseup", () => setTimeout(updateFromSelection, 10));
  document.addEventListener("keyup", () => setTimeout(updateFromSelection, 10));
  document.addEventListener("mousedown", (e) => {
    if (!tabEl.contains(e.target) && !resultCard.contains(e.target)) {
      hideResultCard();
    }
  });
  window.addEventListener(
    "scroll",
    () => {
      if (activeSection && tabEl.classList.contains("is-visible")) {
        positionTabOverSection(activeSection);
      }
    },
    true
  );
})();
