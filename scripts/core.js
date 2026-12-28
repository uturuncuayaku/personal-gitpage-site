    const stage = document.getElementById("wheelStage");
    const helpHintWrap = document.getElementById("helpHintWrap");
    const helpHintBtn = document.getElementById("helpHintBtn");
    const helpHintTerminal = document.getElementById("helpHintTerminal");
    const helpHintTyped = document.getElementById("helpHintTyped");
    const gameHelpWrap = document.getElementById("gameHelpWrap");
    const gameHelpBtn = document.getElementById("gameHelpBtn");
    const gameConsoleHint = document.getElementById("gameConsoleHint");
    const gameConsoleTyped = document.getElementById("gameConsoleTyped");
    const GAME_CONSOLE_TEXT = "F/J Steer • D/K Fire • E/I Spread • A/; Dash • S/L Brake/Boost • Space Hop — You can only fire on the left side with the left fire button, and you can only fire on the right side with the right fire button.";
    let currentHintText = "Drag, scroll, hold ▲/▼, or double-click a tile — Front: About Me";
    let helpTypeTimer = null;
    let gameConsoleTimer = null;

    function startConsoleTypewriter(targetEl, text, getTimer, setTimer, shouldContinue) {
      const prev = getTimer();
      if (prev) {
        clearTimeout(prev);
        setTimer(null);
      }
      targetEl.textContent = "";
      let idx = 0;
      const msPerChar = 150; // ~80 WPM (400 chars/min)
      function typeNext() {
        if (!shouldContinue()) return;
        idx += 1;
        targetEl.textContent = text.slice(0, idx);
        if (idx < text.length) {
          setTimer(setTimeout(typeNext, msPerChar));
        } else {
          setTimer(null);
        }
      }
      setTimer(setTimeout(typeNext, msPerChar));
    }

    function closeHelpHint() {
      if (helpTypeTimer) {
        clearTimeout(helpTypeTimer);
        helpTypeTimer = null;
      }
      helpHintTerminal.hidden = true;
      helpHintBtn.setAttribute("aria-expanded", "false");
    }

    function openHelpHint() {
      helpHintTerminal.hidden = false;
      helpHintBtn.setAttribute("aria-expanded", "true");
      startConsoleTypewriter(
        helpHintTyped,
        currentHintText,
        () => helpTypeTimer,
        (t) => { helpTypeTimer = t; },
        () => !helpHintTerminal.hidden
      );
    }

    helpHintBtn.addEventListener("click", (e) => {
      e.stopPropagation();
      if (helpHintTerminal.hidden) openHelpHint();
      else closeHelpHint();
    });

    function closeGameHelp() {
      if (gameConsoleTimer) {
        clearTimeout(gameConsoleTimer);
        gameConsoleTimer = null;
      }
      gameConsoleHint.hidden = true;
      gameHelpBtn.setAttribute("aria-expanded", "false");
    }

    function openGameHelp() {
      gameConsoleHint.hidden = false;
      gameHelpBtn.setAttribute("aria-expanded", "true");
      startConsoleTypewriter(
        gameConsoleTyped,
        GAME_CONSOLE_TEXT,
        () => gameConsoleTimer,
        (t) => { gameConsoleTimer = t; },
        () => !gameConsoleHint.hidden && activeInnerApp === "game"
      );
    }

    gameHelpBtn.addEventListener("click", (e) => {
      e.stopPropagation();
      if (gameConsoleHint.hidden) openGameHelp();
      else closeGameHelp();
    });

    document.addEventListener("click", (e) => {
      if (!helpHintTerminal.hidden && !helpHintWrap.contains(e.target)) {
        closeHelpHint();
      }
      if (!gameConsoleHint.hidden && !gameHelpWrap.contains(e.target)) {
        closeGameHelp();
      }
    });

    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape") {
        if (!helpHintTerminal.hidden) closeHelpHint();
        if (!gameConsoleHint.hidden) closeGameHelp();
      }
    });
    const topStage = document.getElementById("wheelStage");
    const bottomStage = document.getElementById("wheelStageBottom");
    const heroTop = document.getElementById("heroTop");
    const heroBottom = document.getElementById("heroBottom");

    // Inner-App Dock Manager (Game resets on minimize; C++ Visualizer keeps state in background)
    const orbGame = document.getElementById("orbGame");
    const orbCpp = document.getElementById("orbCpp");
    const orbDns = document.getElementById("orbDns");
    const orbRbac = document.getElementById("orbRbac");
    const orbTls = document.getElementById("orbTls");
    const orbThreads = document.getElementById("orbThreads");
    const orbLinuxPerms = document.getElementById("orbLinuxPerms");
    const orbLinuxProc = document.getElementById("orbLinuxProc");
    const orbLinuxPam = document.getElementById("orbLinuxPam");
    const orbLinuxKeyring = document.getElementById("orbLinuxKeyring");
    const orbJava = document.getElementById("orbJava");
    const orbDocker = document.getElementById("orbDocker");
    const orbPostgres = document.getElementById("orbPostgres");
    const orbSkillCensus = document.getElementById("orbSkillCensus");
    const orbWingChun = document.getElementById("orbWingChun");
    const orbCppSkill = document.getElementById("orbCppSkill");

    // Wait 250ms after load so tiles settle, then drop & bounce each marble off the glass tiles
    const allOrbs = [orbGame, orbCpp, orbDns, orbRbac, orbTls, orbThreads, orbLinuxPerms, orbLinuxProc, orbLinuxPam, orbLinuxKeyring, orbJava, orbDocker, orbPostgres, orbSkillCensus, orbWingChun, orbCppSkill];
    allOrbs.forEach((orb) => orb.classList.add("is-pre-drop"));
    setTimeout(() => {
      allOrbs.forEach((orb, idx) => {
        setTimeout(() => {
          orb.classList.remove("is-pre-drop");
          orb.classList.add("is-dropping");
          orb.addEventListener("animationend", () => {
            orb.classList.remove("is-dropping");
          }, { once: true });
        }, idx * 70);
      });
    }, 250);

    const gameSection = document.getElementById("marbleGameSection");
    const cppSection = document.getElementById("cppAppSection");
    const dnsSection = document.getElementById("dnsAppSection");
    const rbacSection = document.getElementById("rbacAppSection");
    const tlsSection = document.getElementById("tlsAppSection");
    const threadsSection = document.getElementById("threadsAppSection");
    const linuxPermsSection = document.getElementById("linuxPermsAppSection");
    const linuxProcSection = document.getElementById("linuxProcAppSection");
    const linuxPamSection = document.getElementById("linuxPamAppSection");
    const linuxKeyringSection = document.getElementById("linuxKeyringAppSection");
    const dockerSection = document.getElementById("dockerAppSection");
    const postgresSection = document.getElementById("postgresAppSection");
    const javaSection = document.getElementById("javaAppSection");
    const skillCensusSection = document.getElementById("skillCensusAppSection");
    const wingChunSection = document.getElementById("wingChunAppSection");
    const cppSkillSection = document.getElementById("cppSkillAppSection");

    const gameMinimizeBtn = document.getElementById("gameMinimizeBtn");
    const cppMinimizeBtn = document.getElementById("cppMinimizeBtn");
    const dnsMinimizeBtn = document.getElementById("dnsMinimizeBtn");
    const rbacMinimizeBtn = document.getElementById("rbacMinimizeBtn");
    const tlsMinimizeBtn = document.getElementById("tlsMinimizeBtn");
    const threadsMinimizeBtn = document.getElementById("threadsMinimizeBtn");
    const linuxPermsMinimizeBtn = document.getElementById("linuxPermsMinimizeBtn");
    const linuxProcMinimizeBtn = document.getElementById("linuxProcMinimizeBtn");
    const linuxPamMinimizeBtn = document.getElementById("linuxPamMinimizeBtn");
    const linuxKeyringMinimizeBtn = document.getElementById("linuxKeyringMinimizeBtn");
    const dockerMinimizeBtn = document.getElementById("dockerMinimizeBtn");
    const postgresMinimizeBtn = document.getElementById("postgresMinimizeBtn");
    const javaMinimizeBtn = document.getElementById("javaMinimizeBtn");
    const skillCensusMinimizeBtn = document.getElementById("skillCensusMinimizeBtn");
    const wingChunMinimizeBtn = document.getElementById("wingChunMinimizeBtn");
    const cppSkillMinimizeBtn = document.getElementById("cppSkillMinimizeBtn");

    let activeInnerApp = null; // "game" | "cpp" | "dns" | "rbac" | "tls" | "threads" | null
    let onResetGameHook = null;
    let onResizeGameHook = null;
    let onResizeCppHook = null;
    let onResizeDnsHook = null;
    let onResizeRbacHook = null;
    let onResizeTlsHook = null;
    let onResizeThreadsHook = null;

    function setActiveInnerApp(nextApp) {
      if (activeInnerApp === "game" && nextApp !== "game" && typeof onResetGameHook === "function") {
        onResetGameHook(); // Only the game restarts new when minimized
      }
      activeInnerApp = nextApp;
      document.body.classList.toggle("has-open-game", activeInnerApp === "game");
      document.body.classList.toggle("is-cpp-fullscreen", activeInnerApp === "cpp");
      document.body.classList.toggle("is-dns-fullscreen", activeInnerApp === "dns");
      document.body.classList.toggle("is-rbac-fullscreen", activeInnerApp === "rbac");
      document.body.classList.toggle("is-tls-fullscreen", activeInnerApp === "tls");
      document.body.classList.toggle("is-threads-fullscreen", activeInnerApp === "threads");
      document.body.classList.toggle("is-linux-perms-fullscreen", activeInnerApp === "linuxPerms");
      document.body.classList.toggle("is-linux-proc-fullscreen", activeInnerApp === "linuxProc");
      document.body.classList.toggle("is-linux-pam-fullscreen", activeInnerApp === "linuxPam");
      document.body.classList.toggle("is-linux-keyring-fullscreen", activeInnerApp === "linuxKeyring");
      document.body.classList.toggle("is-docker-fullscreen", activeInnerApp === "docker");
      document.body.classList.toggle("is-postgres-fullscreen", activeInnerApp === "postgres");
      document.body.classList.toggle("is-java-fullscreen", activeInnerApp === "java");
      document.body.classList.toggle("is-skill-census-fullscreen", activeInnerApp === "skillCensus");
      document.body.classList.toggle("is-wing-chun-fullscreen", activeInnerApp === "wingChun");
      document.body.classList.toggle("is-cpp-skill-fullscreen", activeInnerApp === "cppSkill");

      gameSection.classList.toggle("is-hidden", activeInnerApp !== "game");
      cppSection.classList.toggle("is-hidden", activeInnerApp !== "cpp");
      dnsSection.classList.toggle("is-hidden", activeInnerApp !== "dns");
      rbacSection.classList.toggle("is-hidden", activeInnerApp !== "rbac");
      tlsSection.classList.toggle("is-hidden", activeInnerApp !== "tls");
      threadsSection.classList.toggle("is-hidden", activeInnerApp !== "threads");
      linuxPermsSection.classList.toggle("is-hidden", activeInnerApp !== "linuxPerms");
      linuxProcSection.classList.toggle("is-hidden", activeInnerApp !== "linuxProc");
      linuxPamSection.classList.toggle("is-hidden", activeInnerApp !== "linuxPam");
      linuxKeyringSection.classList.toggle("is-hidden", activeInnerApp !== "linuxKeyring");
      dockerSection.classList.toggle("is-hidden", activeInnerApp !== "docker");
      postgresSection.classList.toggle("is-hidden", activeInnerApp !== "postgres");
      if (javaSection) javaSection.classList.toggle("is-hidden", activeInnerApp !== "java");
      if (skillCensusSection) skillCensusSection.classList.toggle("is-hidden", activeInnerApp !== "skillCensus");
      if (wingChunSection) wingChunSection.classList.toggle("is-hidden", activeInnerApp !== "wingChun");
      if (cppSkillSection) cppSkillSection.classList.toggle("is-hidden", activeInnerApp !== "cppSkill");

      orbGame.classList.toggle("is-active-app", activeInnerApp === "game");
      orbCpp.classList.toggle("is-active-app", activeInnerApp === "cpp");
      orbDns.classList.toggle("is-active-app", activeInnerApp === "dns");
      orbRbac.classList.toggle("is-active-app", activeInnerApp === "rbac");
      orbTls.classList.toggle("is-active-app", activeInnerApp === "tls");
      orbThreads.classList.toggle("is-active-app", activeInnerApp === "threads");
      orbLinuxPerms.classList.toggle("is-active-app", activeInnerApp === "linuxPerms");
      orbLinuxProc.classList.toggle("is-active-app", activeInnerApp === "linuxProc");
      orbLinuxPam.classList.toggle("is-active-app", activeInnerApp === "linuxPam");
      orbLinuxKeyring.classList.toggle("is-active-app", activeInnerApp === "linuxKeyring");
      orbDocker.classList.toggle("is-active-app", activeInnerApp === "docker");
      orbPostgres.classList.toggle("is-active-app", activeInnerApp === "postgres");
      if (orbJava) orbJava.classList.toggle("is-active-app", activeInnerApp === "java");
      if (orbSkillCensus) orbSkillCensus.classList.toggle("is-active-app", activeInnerApp === "skillCensus");
      if (orbWingChun) orbWingChun.classList.toggle("is-active-app", activeInnerApp === "wingChun");
      if (orbCppSkill) orbCppSkill.classList.toggle("is-active-app", activeInnerApp === "cppSkill");

      if (activeInnerApp !== "game") {
        closeGameHelp();
      }

      const hooks = { game: onResizeGameHook, cpp: onResizeCppHook, dns: onResizeDnsHook, rbac: onResizeRbacHook, tls: onResizeTlsHook, threads: onResizeThreadsHook };
      if (activeInnerApp && typeof hooks[activeInnerApp] === "function") {
        requestAnimationFrame(hooks[activeInnerApp]);
      }

      // Sync active marble (and sub-tab if any) with URL hash so browser Refresh stays on the exact view
      const currentParams = new URLSearchParams(window.location.hash.replace(/^#/, ""));
      let nextHash = "";
      if (activeInnerApp) {
        const nextParams = new URLSearchParams();
        nextParams.set("app", activeInnerApp);
        if ((activeInnerApp === "java" || activeInnerApp === "dns") && currentParams.get("app") === activeInnerApp && currentParams.get("tab")) {
          nextParams.set("tab", currentParams.get("tab"));
        }
        nextHash = `#${nextParams.toString()}`;
      }
      if (window.location.hash !== nextHash) {
        if (nextHash) {
          history.replaceState(null, "", nextHash);
        } else {
          history.replaceState(null, "", window.location.pathname + window.location.search);
        }
      }
    }

    const VALID_INNER_APPS = new Set([
      "game", "cpp", "dns", "rbac", "tls", "threads",
      "linuxPerms", "linuxProc", "linuxPam", "linuxKeyring",
      "docker", "postgres", "java", "skillCensus", "wingChun", "cppSkill"
    ]);

    const TABBED_APPS = {
      java: { btnSelector: "[data-java-tab]", panelSelector: "[data-java-panel]", dataKey: "javaTab", panelKey: "javaPanel" },
      dns: { btnSelector: "[data-dns-tab]", panelSelector: "[data-dns-panel]", dataKey: "dnsTab", panelKey: "dnsPanel" },
      skillCensus: { btnSelector: "[data-census-tab]", panelSelector: "[data-census-panel]", dataKey: "censusTab", panelKey: "censusPanel" },
      cppSkill: { btnSelector: "[data-cppskill-tab]", panelSelector: "[data-cppskill-panel]", dataKey: "cppskillTab", panelKey: "cppskillPanel" },
    };

    function setAppTab(appName, target, syncHash = true) {
      const cfg = TABBED_APPS[appName];
      if (!cfg) return;
      const btns = Array.from(document.querySelectorAll(cfg.btnSelector));
      const panels = Array.from(document.querySelectorAll(cfg.panelSelector));
      if (!btns.some((b) => b.dataset[cfg.dataKey] === target)) return;
      btns.forEach((b) => {
        const active = b.dataset[cfg.dataKey] === target;
        b.classList.toggle("is-active", active);
        b.setAttribute("aria-selected", active ? "true" : "false");
      });
      panels.forEach((panel) => {
        panel.classList.toggle("is-active", panel.dataset[cfg.panelKey] === target);
      });
      if (appName === "dns" && target === "visualizer" && typeof onResizeDnsHook === "function") {
        requestAnimationFrame(onResizeDnsHook);
      }
      if (syncHash && activeInnerApp === appName) {
        const params = new URLSearchParams();
        params.set("app", appName);
        params.set("tab", target);
        history.replaceState(null, "", `#${params.toString()}`);
      }
    }

    function restoreAppFromHash() {
      const params = new URLSearchParams(window.location.hash.replace(/^#/, ""));
      const appName = params.get("app");
      const tabName = params.get("tab");
      if (appName && VALID_INNER_APPS.has(appName)) {
        setActiveInnerApp(appName);
        if (TABBED_APPS[appName] && tabName) {
          setAppTab(appName, tabName, false);
        }
      } else if (!window.location.hash && activeInnerApp !== null) {
        setActiveInnerApp(null);
      }
    }

    restoreAppFromHash();
    window.addEventListener("hashchange", restoreAppFromHash);

    document.querySelectorAll(".cpp-mini-logo-btn").forEach((btn) => {
      btn.addEventListener("click", () => {
        const tileIdx = Number(btn.dataset.homeTile);
        setActiveInnerApp(null);
        if (typeof bottomWheel !== "undefined" && bottomWheel) bottomWheel.snapToSlab(tileIdx);
      });
    });

    let marbleLaunchTimer = null;

    const appSections = {
      game: gameSection,
      cpp: cppSection,
      dns: dnsSection,
      rbac: rbacSection,
      tls: tlsSection,
      threads: threadsSection,
      linuxPerms: linuxPermsSection,
      linuxProc: linuxProcSection,
      linuxPam: linuxPamSection,
      linuxKeyring: linuxKeyringSection,
      docker: dockerSection,
      postgres: postgresSection,
      java: javaSection,
      skillCensus: skillCensusSection,
      wingChun: wingChunSection,
      cppSkill: cppSkillSection
    };
    const appOrbs = {
      game: orbGame,
      cpp: orbCpp,
      dns: orbDns,
      rbac: orbRbac,
      tls: orbTls,
      threads: orbThreads,
      linuxPerms: orbLinuxPerms,
      linuxProc: orbLinuxProc,
      linuxPam: orbLinuxPam,
      linuxKeyring: orbLinuxKeyring,
      docker: orbDocker,
      postgres: orbPostgres,
      java: orbJava,
      skillCensus: orbSkillCensus,
      wingChun: orbWingChun,
      cppSkill: orbCppSkill
    };

    const MORPH_EASING = "cubic-bezier(0.22, 1, 0.36, 1)";
    const MORPH_OPEN_MS = 280;
    const MORPH_CLOSE_MS = 260;
    const reducedMotionQuery = window.matchMedia("(prefers-reduced-motion: reduce)");
    let activeMorphAnim = null;
    let activeMorphOverlay = null;
    let lastOpenedOrb = null;

    function cancelActiveMorph() {
      if (activeMorphAnim) {
        const anim = activeMorphAnim;
        activeMorphAnim = null;
        anim.cancel();
      }
      if (activeMorphOverlay) {
        activeMorphOverlay.remove();
        activeMorphOverlay = null;
      }
    }

    function runMarbleMorph(fromRect, toRect, fromRadius, toRadius, accent, durationMs, opening, onDone) {
      cancelActiveMorph();
      if (!fromRect || !toRect || !fromRect.width || !toRect.width) {
        if (typeof onDone === "function") onDone();
        return;
      }
      const overlay = document.createElement("div");
      overlay.className = "marble-morph-overlay";
      overlay.setAttribute("aria-hidden", "true");
      overlay.style.setProperty("--morph-accent", accent || "rgba(96, 165, 250, 0.42)");
      document.body.appendChild(overlay);
      activeMorphOverlay = overlay;

      const keyframes = [
        {
          transform: `translate3d(${fromRect.left}px, ${fromRect.top}px, 0)`,
          width: `${fromRect.width}px`,
          height: `${fromRect.height}px`,
          borderRadius: fromRadius,
          opacity: opening ? 0.92 : 0.72
        },
        {
          transform: `translate3d(${toRect.left}px, ${toRect.top}px, 0)`,
          width: `${toRect.width}px`,
          height: `${toRect.height}px`,
          borderRadius: toRadius,
          opacity: opening ? 0.08 : 0.86
        }
      ];

      const anim = overlay.animate(keyframes, {
        duration: durationMs,
        easing: MORPH_EASING,
        fill: "forwards"
      });
      activeMorphAnim = anim;

      const cleanup = () => {
        if (activeMorphOverlay === overlay) {
          overlay.remove();
          activeMorphOverlay = null;
        }
        if (activeMorphAnim === anim) {
          activeMorphAnim = null;
        }
        if (typeof onDone === "function") onDone();
      };
      anim.addEventListener("finish", cleanup, { once: true });
      anim.addEventListener("cancel", () => {
        if (activeMorphOverlay === overlay) {
          overlay.remove();
          activeMorphOverlay = null;
        }
        if (activeMorphAnim === anim) {
          activeMorphAnim = null;
        }
      }, { once: true });
    }

    function getOrbAccent(orb) {
      const holder = orb && orb.closest(".marble-holder");
      return holder ? getComputedStyle(holder).getPropertyValue("--drawer-accent").trim() : "";
    }

    function closeActiveInnerApp() {
      if (!activeInnerApp) return;
      const appName = activeInnerApp;
      const section = appSections[appName];
      const orb = appOrbs[appName] || lastOpenedOrb;
      cancelActiveMorph();

      if (reducedMotionQuery.matches || !section) {
        setActiveInnerApp(null);
        if (orb && typeof orb.focus === "function") orb.focus();
        return;
      }

      const sectionRect = section.getBoundingClientRect();
      const accent = getOrbAccent(orb);
      setActiveInnerApp(null);
      const orbRect = orb ? orb.getBoundingClientRect() : null;
      if (orb && typeof orb.focus === "function") orb.focus();
      runMarbleMorph(sectionRect, orbRect, "18px", "50%", accent, MORPH_CLOSE_MS, false);
    }

    function launchMarbleToApp(orb, appName) {
      if (!orb) return;
      if (activeInnerApp === appName) {
        closeActiveInnerApp();
        return;
      }
      if (marbleLaunchTimer) {
        clearTimeout(marbleLaunchTimer);
        marbleLaunchTimer = null;
      }
      allOrbs.forEach((o) => o.classList.remove("is-launching"));
      cancelActiveMorph();
      lastOpenedOrb = orb;

      if (reducedMotionQuery.matches) {
        setActiveInnerApp(appName);
        return;
      }

      const orbRect = orb.getBoundingClientRect();
      const accent = getOrbAccent(orb);
      setActiveInnerApp(appName);
      const section = appSections[appName];
      const sectionRect = section ? section.getBoundingClientRect() : null;
      runMarbleMorph(orbRect, sectionRect, "50%", "18px", accent, MORPH_OPEN_MS, true);
    }

    orbGame.addEventListener("click", () => launchMarbleToApp(orbGame, "game"));
    orbCpp.addEventListener("click", () => launchMarbleToApp(orbCpp, "cpp"));
    orbDns.addEventListener("click", () => launchMarbleToApp(orbDns, "dns"));
    orbRbac.addEventListener("click", () => launchMarbleToApp(orbRbac, "rbac"));
    orbTls.addEventListener("click", () => launchMarbleToApp(orbTls, "tls"));
    orbThreads.addEventListener("click", () => launchMarbleToApp(orbThreads, "threads"));
    orbLinuxPerms.addEventListener("click", () => launchMarbleToApp(orbLinuxPerms, "linuxPerms"));
    orbLinuxProc.addEventListener("click", () => launchMarbleToApp(orbLinuxProc, "linuxProc"));
    orbLinuxPam.addEventListener("click", () => launchMarbleToApp(orbLinuxPam, "linuxPam"));
    orbLinuxKeyring.addEventListener("click", () => launchMarbleToApp(orbLinuxKeyring, "linuxKeyring"));
    orbDocker.addEventListener("click", () => launchMarbleToApp(orbDocker, "docker"));
    orbPostgres.addEventListener("click", () => launchMarbleToApp(orbPostgres, "postgres"));
    if (orbJava) orbJava.addEventListener("click", () => launchMarbleToApp(orbJava, "java"));
    if (orbSkillCensus) orbSkillCensus.addEventListener("click", () => launchMarbleToApp(orbSkillCensus, "skillCensus"));
    if (orbWingChun) orbWingChun.addEventListener("click", () => launchMarbleToApp(orbWingChun, "wingChun"));
    if (orbCppSkill) orbCppSkill.addEventListener("click", () => launchMarbleToApp(orbCppSkill, "cppSkill"));

    [gameMinimizeBtn, cppMinimizeBtn, dnsMinimizeBtn, rbacMinimizeBtn, tlsMinimizeBtn, threadsMinimizeBtn, linuxPermsMinimizeBtn, linuxProcMinimizeBtn, linuxPamMinimizeBtn, linuxKeyringMinimizeBtn, dockerMinimizeBtn, postgresMinimizeBtn, javaMinimizeBtn, skillCensusMinimizeBtn, wingChunMinimizeBtn, cppSkillMinimizeBtn].forEach((btn) => {
      if (btn) btn.addEventListener("click", closeActiveInnerApp);
    });

    document.addEventListener("keydown", (ev) => {
      if (ev.key === "Escape" && activeInnerApp) {
        ev.preventDefault();
        closeActiveInnerApp();
      }
    });

    // Docker interactive lifecycle buttons
    const dockerStageOut = document.getElementById("dockerStageOut");
    const dockerStateOut = document.getElementById("dockerStateOut");
    const dockerLog = document.getElementById("dockerLog");
    const dockerNextHint = document.getElementById("dockerNextHint");
    const dockerOrder = ["dockerBuildBtn", "dockerRunBtn", "dockerComposeBtn", "dockerCleanBtn"];
    const dockerSteps = {
      dockerBuildBtn: { stage: "build", state: "IMAGE READY", color: "#38bdf8", next: "Next: Step 2 (Run Container)", log: "[BuildKit] Cached npm ci layer -> built multi-stage OCI image sha256:9f4c... (48 MB)" },
      dockerRunBtn: { stage: "run", state: "RUNNING", color: "#4ade80", next: "Next: Step 3 (Compose Multi-Service)", log: "[runc] Created PID/NET/MNT namespaces + cgroup mem=256m -> container up (:5432)" },
      dockerComposeBtn: { stage: "compose up", state: "HEALTHY", color: "#4ade80", next: "Next: Step 4 (Stop & Prune)", log: "[compose] postgres (healthy) -> minio (healthy) -> app (running on :3000)" },
      dockerCleanBtn: { stage: "prune", state: "STOPPED", color: "#94a3b8", next: "Cycle complete — restart at Step 1", log: "[dockerd] Stopped containers and pruned dangling layers; named volumes preserved." }
    };
    Object.entries(dockerSteps).forEach(([btnId, info]) => {
      const btn = document.getElementById(btnId);
      if (!btn) return;
      btn.addEventListener("click", () => {
        const nextBtnId = dockerOrder[(dockerOrder.indexOf(btnId) + 1) % dockerOrder.length];
        dockerOrder.forEach((id) => {
          const el = document.getElementById(id);
          if (el) el.classList.toggle("is-active", id === nextBtnId);
        });
        if (dockerNextHint) dockerNextHint.textContent = info.next;
        if (dockerStageOut) dockerStageOut.textContent = info.stage;
        if (dockerStateOut) {
          dockerStateOut.textContent = info.state;
          dockerStateOut.style.color = info.color;
        }
        if (dockerLog) dockerLog.textContent = info.log;
      });
    });



    let expandedWheel = null;
    let expandedIndex = null;

    // Snappy Glass physics (in "tab steps", where 1.0 = one folder tab)
    const DRAG_SENSITIVITY = 0.0075;
    const WHEEL_SPEED = 0.0011;
    const FRICTION = 0.92;
    const SNAP_SPEED = 0.22;

    // Hold-to-spin tuning
    const HOLD_DELAY = 160;
    const HOLD_MAX_SPEED = 0.065;

    const LOGO_OFFSET_RATIO = 0.055;
    const TAB_STEP_Y_RATIO = 0.14;

    const articleTag = document.getElementById("articleTag");
    const deckTiles = Array.from(document.querySelectorAll(".deck-tile"));
    let activeDeckIndex = 0;

    function mod(n, m) {
      return ((n % m) + m) % m;
    }

    function renderDeck() {
      deckTiles.forEach((tile, i) => {
        const rel = mod(i - activeDeckIndex, deckTiles.length);
        const isActive = rel === 0;
        tile.classList.toggle("is-active-tile", isActive);
        tile.style.zIndex = 30 - rel * 10;
        tile.style.opacity = rel === 0 ? "1" : rel === 1 ? "0.7" : "0.45";
        tile.style.pointerEvents = isActive ? "auto" : "none";
        tile.style.transform = `translate3d(${rel * 10}px, ${rel * 10}px, 0) scale(${1 - rel * 0.015})`;

        tile.querySelectorAll(".vtab-btn").forEach((btn) => {
          btn.classList.toggle("is-active", Number(btn.dataset.target) === activeDeckIndex);
        });
      });
    }

    let activeWireflowTab = "overview";

    function syncTileHash(deckIndex, wireflowTabOverride) {
      const tile = deckTiles[deckIndex];
      if (!tile) return;
      const slug = tile.dataset.tab;
      if (!slug) return;
      const params = new URLSearchParams();
      params.set("tile", slug);
      if (slug === "wireflow") {
        const tab = wireflowTabOverride || activeWireflowTab || "overview";
        params.set("tab", tab);
      }
      history.replaceState(null, "", `#${params.toString()}`);
    }

    function setWireflowTab(target, syncHash = true) {
      const btns = Array.from(document.querySelectorAll("[data-wireflow-tab]"));
      const panels = Array.from(document.querySelectorAll("[data-wireflow-panel]"));
      if (!btns.some((b) => b.dataset.wireflowTab === target)) return;
      activeWireflowTab = target;
      btns.forEach((b) => {
        const active = b.dataset.wireflowTab === target;
        b.classList.toggle("is-active", active);
        b.setAttribute("aria-selected", active ? "true" : "false");
      });
      panels.forEach((panel) => {
        panel.classList.toggle("is-active", panel.dataset.wireflowPanel === target);
      });
      if (syncHash) {
        syncTileHash(3, target);
      }
    }

    document.querySelectorAll(".vtab-btn").forEach((btn) => {
      btn.addEventListener("click", () => {
        activeDeckIndex = Number(btn.dataset.target);
        renderDeck();
        if (expandedIndex !== null) syncTileHash(activeDeckIndex);
      });
    });

    renderDeck();

    function createWheelController(stageEl, heroEl, otherHeroEl) {
      const wheelSlabs = Array.from(stageEl.querySelectorAll(".glass-slab"));
      const COUNT = wheelSlabs.length;
      let currentStep = 0;
      let velocity = 0;
      let targetStep = null;
      let lastMoveDir = 1;
      let wheelNeedsRender = true;
      let wheelTransitionUntil = 0;

      let isDragging = false;
      let lastY = 0;
      let dragDistance = 0;
      let pointerDownSlab = null;

      let isHoldingArrow = false;
      let holdDir = 0;
      let holdStartTime = 0;
      let activeArrowBtn = null;

      const controller = {
        stageEl,
        slabs: wheelSlabs,
        snapToSlab,
        stepWheel,
        renderWheel,
        openSlabByIndex
      };

      function renderWheel() {
        const isThisExpanded = expandedWheel === controller && expandedIndex !== null;
        if (isThisExpanded) {
          wheelSlabs.forEach((slab, i) => {
            const isStanding = i === expandedIndex;
            slab.classList.toggle("is-standing", isStanding);
            slab.classList.toggle("is-front", isStanding);
            if (isStanding) {
              slab.style.zIndex = 300;
              slab.style.opacity = "1";
              slab.style.setProperty("--sheen", "50%");
              slab.style.transform = "translate3d(0, 0, 0) perspective(1100px) rotateX(0deg) scale(1)";
            } else {
              slab.style.zIndex = 10;
              slab.style.opacity = "0";
              slab.style.pointerEvents = "none";
            }
          });
          return;
        }

        wheelSlabs.forEach((slab) => {
          slab.classList.remove("is-standing");
          slab.style.pointerEvents = "";
        });

        const slabHeight = wheelSlabs[0].offsetHeight || 220;
        const slabWidth = wheelSlabs[0].offsetWidth || 460;
        const stepX = slabWidth * LOGO_OFFSET_RATIO;
        const stepY = slabHeight * TAB_STEP_Y_RATIO;

        let frontSlab = wheelSlabs[0];
        let bestFrontDist = Infinity;
        const maxVis = COUNT - 1;

        wheelSlabs.forEach((slab, i) => {
          const rawPos = mod(maxVis - (i - currentStep), COUNT);
          let pos;
          let zIndex;
          let opacity;

          if (rawPos <= maxVis) {
            pos = maxVis > 0 ? (rawPos / maxVis) * 2 : 2;
            zIndex = Math.round(100 + pos * 50);
            opacity = 0.68 + (pos / 2) * 0.32;
          } else {
            const t = rawPos - maxVis;
            const eased = t * t * (3 - 2 * t);
            pos = 2 * (1 - eased);
            if (lastMoveDir < 0) {
              zIndex = Math.round(100 + pos * 50);
              opacity = 0.68 + (pos / 2) * 0.32;
            } else {
              zIndex = 60;
              opacity = 0.62;
            }
          }

          const offsetFromCenter = pos - 1;
          const x = offsetFromCenter * stepX;
          const y = offsetFromCenter * stepY;
          const scale = 0.86 + (pos / 2) * 0.14;
          const tiltX = 56 - offsetFromCenter * 2;
          const sheen = 50 + offsetFromCenter * 35;

          slab.style.zIndex = zIndex;
          slab.style.opacity = opacity.toFixed(3);
          slab.style.setProperty("--sheen", `${sheen.toFixed(1)}%`);
          slab.style.transform =
            `translate3d(${x.toFixed(1)}px, ${y.toFixed(1)}px, 0) perspective(1100px) rotateX(${tiltX.toFixed(1)}deg) scale(${scale.toFixed(3)})`;

          const distToFront = Math.min(Math.abs(rawPos - maxVis), Math.abs(rawPos - maxVis + COUNT));
          if (distToFront < bestFrontDist) {
            bestFrontDist = distToFront;
            frontSlab = slab;
          }
        });

        wheelSlabs.forEach((slab) => {
          slab.classList.toggle("is-front", slab === frontSlab);
        });
      }

      function openSlabByIndex(index) {
        if (typeof setActiveInnerApp === "function") setActiveInnerApp(null);
        expandedWheel = controller;
        expandedIndex = index;
        snapToSlab(index);
        currentStep = index;
        targetStep = null;
        velocity = 0;
        if (otherHeroEl) otherHeroEl.classList.add("is-hidden-stack");
        if (heroEl) heroEl.classList.remove("is-hidden-stack");
        document.body.classList.add("is-expanded");
        const targetSlab = wheelSlabs[index];
        articleTag.textContent = `${targetSlab.dataset.name} — Article & Resume`;
        if (targetSlab.dataset.tileTarget !== undefined) {
          activeDeckIndex = Number(targetSlab.dataset.tileTarget);
          renderDeck();
          syncTileHash(activeDeckIndex);
        }
        renderWheel();
      }

      function snapToSlab(index) {
        let delta = mod(index - currentStep, COUNT);
        if (delta > COUNT / 2) delta -= COUNT;
        if (delta !== 0) lastMoveDir = delta > 0 ? 1 : -1;
        targetStep = currentStep + delta;
        velocity = 0;
        wheelNeedsRender = true;
      }

      function stepWheel(dir) {
        const base = targetStep !== null ? targetStep : Math.round(currentStep);
        lastMoveDir = dir >= 0 ? 1 : -1;
        targetStep = base + dir;
        velocity = 0;
        wheelNeedsRender = true;
      }

      function animate() {
        const prevStep = currentStep;
        if (isHoldingArrow) {
          if (performance.now() - holdStartTime >= HOLD_DELAY) {
            targetStep = null;
            lastMoveDir = holdDir >= 0 ? 1 : -1;
            velocity += (holdDir * HOLD_MAX_SPEED - velocity) * 0.14;
            currentStep += velocity;
            wheelNeedsRender = true;
          }
        } else if (!isDragging) {
          if (targetStep !== null) {
            const diff = targetStep - currentStep;
            if (Math.abs(diff) > 0.0001) lastMoveDir = diff > 0 ? 1 : -1;
            currentStep += diff * SNAP_SPEED;
            if (Math.abs(diff) < 0.001) {
              currentStep = targetStep;
              targetStep = null;
            }
            wheelNeedsRender = true;
          } else if (Math.abs(velocity) > 0.0005) {
            lastMoveDir = velocity > 0 ? 1 : -1;
            currentStep += velocity;
            velocity *= FRICTION;
            if (Math.abs(velocity) < 0.003) {
              targetStep = Math.round(currentStep);
              velocity = 0;
            }
            wheelNeedsRender = true;
          }
        } else {
          wheelNeedsRender = true;
        }

        if (performance.now() < wheelTransitionUntil) {
          wheelNeedsRender = true;
        }

        if (wheelNeedsRender || currentStep !== prevStep) {
          renderWheel();
          wheelNeedsRender = false;
        }
        requestAnimationFrame(animate);
      }

      stageEl.querySelectorAll(".arrow-btn").forEach((btn) => {
        btn.addEventListener("pointerdown", (e) => {
          e.stopPropagation();
          isHoldingArrow = true;
          holdDir = btn.dataset.dir === "up" ? -1 : 1;
          holdStartTime = performance.now();
          activeArrowBtn = btn;
          btn.classList.add("holding");
        });
        btn.addEventListener("keydown", (e) => {
          if (e.key === "Enter" || e.key === " ") {
            e.preventDefault();
            stepWheel(btn.dataset.dir === "up" ? -1 : 1);
          }
        });
      });

      function releaseArrowHold() {
        if (!isHoldingArrow) return;
        const heldDuration = performance.now() - holdStartTime;
        const dir = holdDir;
        isHoldingArrow = false;
        holdDir = 0;
        if (activeArrowBtn) {
          activeArrowBtn.classList.remove("holding");
          activeArrowBtn = null;
        }
        if (heldDuration < HOLD_DELAY) stepWheel(dir);
      }

      window.addEventListener("pointerup", releaseArrowHold);
      window.addEventListener("pointercancel", releaseArrowHold);

      wheelSlabs.forEach((slab) => {
        slab.addEventListener("dblclick", (e) => {
          if (e.target.closest(".arrow-btn") || e.target.closest(".close-standing-btn")) return;
          if (slab.dataset.url) {
            window.open(slab.dataset.url, "_blank", "noopener,noreferrer");
            return;
          }
          if (expandedIndex === null) {
            openSlabByIndex(Number(slab.dataset.index));
          }
        });
      });

      stageEl.addEventListener("pointerdown", (e) => {
        if (expandedIndex !== null) return;
        if (e.target.closest(".arrow-btn") || e.target.closest(".close-standing-btn")) return;
        isDragging = true;
        targetStep = null;
        velocity = 0;
        lastY = e.clientY;
        dragDistance = 0;
        pointerDownSlab = e.target.closest(".glass-slab");
        stageEl.classList.add("dragging");
      });

      stageEl.addEventListener("pointermove", (e) => {
        if (!isDragging || expandedIndex !== null) return;
        const dy = e.clientY - lastY;
        lastY = e.clientY;
        dragDistance += Math.abs(dy);
        if (dragDistance > 4 && !stageEl.hasPointerCapture(e.pointerId)) {
          stageEl.setPointerCapture(e.pointerId);
        }
        const deltaStep = dy * DRAG_SENSITIVITY;
        if (deltaStep !== 0) lastMoveDir = deltaStep > 0 ? 1 : -1;
        currentStep += deltaStep;
        velocity = deltaStep;
        wheelNeedsRender = true;
      });

      function endDrag() {
        if (!isDragging) return;
        isDragging = false;
        stageEl.classList.remove("dragging");
        if (dragDistance < 6 && pointerDownSlab) {
          snapToSlab(Number(pointerDownSlab.dataset.index));
        } else if (Math.abs(velocity) < 0.003) {
          targetStep = Math.round(currentStep);
        }
        pointerDownSlab = null;
      }

      stageEl.addEventListener("pointerup", endDrag);
      stageEl.addEventListener("pointercancel", endDrag);

      stageEl.addEventListener("wheel", (e) => {
        if (expandedIndex !== null) return;
        e.preventDefault();
        targetStep = null;
        velocity += -e.deltaY * WHEEL_SPEED;
        if (velocity !== 0) lastMoveDir = velocity > 0 ? 1 : -1;
        wheelNeedsRender = true;
      }, { passive: false });

      window.addEventListener("resize", () => {
        wheelNeedsRender = true;
      });

      renderWheel();
      requestAnimationFrame(animate);
      return controller;
    }

    const topWheel = createWheelController(topStage, heroTop, heroBottom);
    const bottomWheel = bottomStage && heroBottom ? createWheelController(bottomStage, heroBottom, heroTop) : null;

    function closeSlab() {
      if (expandedIndex === null) return;
      const prevWheel = expandedWheel;
      expandedWheel = null;
      expandedIndex = null;
      if (heroTop) heroTop.classList.remove("is-hidden-stack");
      if (heroBottom) heroBottom.classList.remove("is-hidden-stack");
      document.body.classList.remove("is-expanded");
      if (prevWheel) prevWheel.renderWheel();
      topWheel.renderWheel();
      if (bottomWheel) bottomWheel.renderWheel();
      if (window.location.hash.includes("tile=")) {
        history.replaceState(null, "", window.location.pathname + window.location.search);
      }
    }

    // Architecture Decks: Tech-stack filter badges & embedded slide viewer
    const stackFilterBtns = Array.from(document.querySelectorAll(".stack-filter-btn"));
    const deckProjectCards = Array.from(document.querySelectorAll(".deck-project-card"));
    const deckBrowserView = document.getElementById("deckBrowserView");
    const deckViewerPanel = document.getElementById("deckViewerPanel");
    const deckViewerFrame = document.getElementById("deckViewerFrame");
    const deckViewerTitle = document.getElementById("deckViewerTitle");
    const deckViewerExtLink = document.getElementById("deckViewerExtLink");
    const deckViewerBackBtn = document.getElementById("deckViewerBackBtn");

    stackFilterBtns.forEach((btn) => {
      btn.addEventListener("click", () => {
        const stack = btn.dataset.stack;
        stackFilterBtns.forEach((b) => b.classList.toggle("is-active", b === btn));
        deckProjectCards.forEach((card) => {
          const stacks = (card.dataset.stacks || "").split(/\s+/);
          card.classList.toggle("is-hidden-card", stack !== "all" && !stacks.includes(stack));
        });
      });
    });

    document.querySelectorAll("[data-deck-src]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const src = btn.dataset.deckSrc;
        if (!src) return;
        const title = btn.dataset.deckTitle || "Architecture Deck";
        if (typeof setActiveInnerApp === "function") setActiveInnerApp(null);
        // Switch directly to Tile 2 (Architecture Decks) where deckViewerPanel lives
        activeDeckIndex = 2;
        renderDeck();
        deckViewerTitle.textContent = title;
        deckViewerFrame.src = src;
        deckViewerExtLink.href = src;
        deckBrowserView.style.display = "none";
        deckViewerPanel.classList.add("is-open");
      });
    });

    if (deckViewerBackBtn) {
      deckViewerBackBtn.addEventListener("click", () => {
        deckViewerPanel.classList.remove("is-open");
        deckViewerFrame.src = "";
        deckBrowserView.style.display = "";
      });
    }

    // Wireflow Systems inner tabs (synced to #tile=wireflow&tab=...)
    document.querySelectorAll("[data-wireflow-tab]").forEach((btn) => {
      btn.addEventListener("click", () => {
        setWireflowTab(btn.dataset.wireflowTab, true);
      });
    });

    // Java (NutriScan360) inner tabs (synced to #app=java&tab=...)
    document.querySelectorAll("[data-java-tab]").forEach((btn) => {
      btn.addEventListener("click", () => {
        setAppTab("java", btn.dataset.javaTab, true);
      });
    });

    // DNS Server inner tabs (synced to #app=dns&tab=...)
    document.querySelectorAll("[data-dns-tab]").forEach((btn) => {
      btn.addEventListener("click", () => {
        setAppTab("dns", btn.dataset.dnsTab, true);
      });
    });

    // Skill Census inner tabs (synced to #app=skillCensus&tab=...)
    document.querySelectorAll("[data-census-tab]").forEach((btn) => {
      btn.addEventListener("click", () => {
        setAppTab("skillCensus", btn.dataset.censusTab, true);
      });
    });

    // C++ AI Skill inner tabs (synced to #app=cppSkill&tab=...)
    document.querySelectorAll("[data-cppskill-tab]").forEach((btn) => {
      btn.addEventListener("click", () => {
        setAppTab("cppSkill", btn.dataset.cppskillTab, true);
      });
    });

    document.querySelectorAll("[data-open-deck-tile]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const targetDeckIdx = Number(btn.dataset.openDeckTile);
        if (activeInnerApp) {
          cancelActiveMorph();
          setActiveInnerApp(null);
        }
        if (expandedIndex === null) {
          topWheel.openSlabByIndex(targetDeckIdx >= 3 ? 0 : 1);
        }
        activeDeckIndex = targetDeckIdx;
        renderDeck();
        syncTileHash(activeDeckIndex);
      });
    });

    function restoreTileFromHash() {
      const params = new URLSearchParams(window.location.hash.replace(/^#/, ""));
      const tileSlug = params.get("tile");
      const tabName = params.get("tab");
      if (!tileSlug) return;
      const targetTile = deckTiles.find((t) => t.dataset.tab === tileSlug);
      if (!targetTile) return;
      const targetDeckIdx = Number(targetTile.dataset.deckIndex);
      // Open the matching glass slab (Wireflow for tiles 5/6/7, About for tiles 0..4)
      const slabIdx = targetDeckIdx >= 5 ? 0 : 1;
      topWheel.openSlabByIndex(slabIdx);
      activeDeckIndex = targetDeckIdx;
      renderDeck();
      if (tileSlug === "wireflow" && tabName) {
        setWireflowTab(tabName, false);
      }
      syncTileHash(activeDeckIndex, tileSlug === "wireflow" ? tabName || activeWireflowTab : undefined);
    }

    restoreTileFromHash();
    window.addEventListener("hashchange", restoreTileFromHash);

    document.querySelectorAll(".close-standing-btn").forEach((btn) => {
      btn.addEventListener("click", (e) => {
        e.stopPropagation();
        closeSlab();
      });
    });

    // Keyboard arrow & Escape support
    window.addEventListener("keydown", (e) => {
      if (e.key === "Escape" && expandedIndex !== null) {
        closeSlab();
        return;
      }
      if (expandedIndex !== null) return;
      if (e.key === "ArrowUp") topWheel.stepWheel(-1);
      if (e.key === "ArrowDown") topWheel.stepWheel(1);
    });

    // Hover / focus readout bar beneath .app-dock
    const appDockEl = document.querySelector(".app-dock");
    const dockReadoutEl = document.getElementById("dockReadout");
    if (appDockEl && dockReadoutEl) {
      const defaultReadout = dockReadoutEl.textContent.trim() || "Hover or focus a marble to inspect";
      const showOrbReadout = (orb) => {
        const desc = orb.dataset.desc || orb.getAttribute("aria-label") || "";
        dockReadoutEl.textContent = desc || defaultReadout;
        dockReadoutEl.classList.toggle("is-active", Boolean(desc));
      };
      const resetOrbReadout = () => {
        dockReadoutEl.textContent = defaultReadout;
        dockReadoutEl.classList.remove("is-active");
      };

      appDockEl.querySelectorAll(".marble-orb").forEach((orb) => {
        orb.addEventListener("mouseenter", () => showOrbReadout(orb));
        orb.addEventListener("focusin", () => showOrbReadout(orb));
      });
      appDockEl.addEventListener("mouseleave", resetOrbReadout);
      appDockEl.addEventListener("focusout", (e) => {
        if (!appDockEl.contains(e.relatedTarget)) resetOrbReadout();
      });
    }

