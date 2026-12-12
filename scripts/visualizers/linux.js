    // Omarchy PAM Vault Blueprint Visualizer
    (function initLinuxPam() {
      const hookEl = document.getElementById("pamHookOut");
      const ramEl = document.getElementById("pamRamOut");
      const stateEl = document.getElementById("pamStateOut");
      const logEl = document.getElementById("linuxPamLog");
      let stage = 0;

      function log(msg) {
        logEl.textContent += `\n${msg}`;
        logEl.scrollTop = logEl.scrollHeight;
      }

      document.getElementById("pamLoginBtn").addEventListener("click", () => {
        stage = 1;
        hookEl.textContent = "pam_sm_authenticate";
        ramEl.textContent = "mlock() active";
        stateEl.textContent = "AUTH_CAPTURED";
        stateEl.style.color = "#fde047";
        log("[pam_sm_authenticate] Read PAM_AUTHTOK into mlock()-pinned page (no swap).");
      });

      document.getElementById("pamDeriveBtn").addEventListener("click", () => {
        if (stage < 1) return log("[warn] Run step 1 (Login) first to capture PAM_AUTHTOK.");
        stage = 2;
        hookEl.textContent = "Argon2id KDF";
        log("[libsodium] crypto_pwhash(Argon2id, 64 MiB, ops=3) derived 32-byte KEK.");
      });

      document.getElementById("pamUnwrapBtn").addEventListener("click", () => {
        if (stage < 2) return log("[warn] Derive KEK with Argon2id (step 2) before unwrapping.");
        stage = 3;
        hookEl.textContent = "pam_sm_open_session";
        stateEl.textContent = "UNLOCKED";
        stateEl.style.color = "#4ade80";
        log("[pam_sm_open_session] Unwrapped vault master key via XChaCha20-Poly1305; handed to vault-agent.");
      });

      document.getElementById("pamLogoutBtn").addEventListener("click", () => {
        stage = 0;
        hookEl.textContent = "pam_sm_close_session";
        ramEl.textContent = "sodium_memzero()";
        stateEl.textContent = "LOCKED";
        stateEl.style.color = "#ef4444";
        log("[pam_sm_close_session] Scrubbed master key & KEK with sodium_memzero(); munlock() complete.");
      });
    })();

    // Omarchy Keyring Agent & Password Manager Blueprint Visualizer
    (function initLinuxKeyring() {
      const peerEl = document.getElementById("krPeerOut");
      const clipEl = document.getElementById("krClipOut");
      const stateEl = document.getElementById("krStateOut");
      const logEl = document.getElementById("linuxKeyringLog");
      let running = false;

      function log(msg) {
        logEl.textContent += `\n${msg}`;
        logEl.scrollTop = logEl.scrollHeight;
      }

      document.getElementById("krStartBtn").addEventListener("click", () => {
        running = true;
        peerEl.textContent = "listening";
        stateEl.textContent = "UNLOCKED";
        stateEl.style.color = "#38bdf8";
        log("[vault-agent] mkdir 0700 /run/user/1000/vault && bind 0600 vault.sock (Funtoo-style session agent).");
      });

      document.getElementById("krFetchBtn").addEventListener("click", () => {
        if (!running) return log("[error] Agent stopped. Start vault-agent first.");
        peerEl.textContent = "UID 1000 == OK";
        peerEl.style.color = "#4ade80";
        clipEl.textContent = "wl-copy (15s TTL)";
        log("[SO_PEERCRED] Verified caller pid=4812 uid=1000 gid=1000 -> decrypted 'github' entry -> wl-copy (auto-wipe 15s).");
      });

      document.getElementById("krRogueBtn").addEventListener("click", () => {
        if (!running) return log("[error] Agent stopped. Start vault-agent first.");
        peerEl.textContent = "UID 1001 != 1000";
        peerEl.style.color = "#ef4444";
        log("[SECURITY DENY] getsockopt(SO_PEERCRED) saw uid=1001 != 1000 -> rejected with -EACCES & logged.");
      });

      document.getElementById("krTtlBtn").addEventListener("click", () => {
        running = false;
        peerEl.textContent = "locked";
        peerEl.style.color = "#94a3b8";
        clipEl.textContent = "cleared";
        stateEl.textContent = "LOCKED (TTL)";
        stateEl.style.color = "#fde047";
        log("[auto-lock] Idle TTL expired -> zeroized cached master key & cleared Wayland clipboard.");
      });
    })();

    // Linux Permissions (CHMOD) Interactive Visualizer
    (function initLinuxPerms() {
      const permState = { special: 0, owner: 7, group: 5, other: 5 };
      const bitBtns = Array.from(document.querySelectorAll(".linux-bit-btn"));
      const presetBtns = Array.from(document.querySelectorAll(".linux-preset-btn"));

      function formatTriad(val, specialBit, sChar, tChar) {
        const r = (val & 4) ? "r" : "-";
        const w = (val & 2) ? "w" : "-";
        let x = (val & 1) ? "x" : "-";
        if (specialBit) {
          x = (val & 1) ? sChar : sChar.toUpperCase();
        }
        return r + w + x;
      }

      function renderPerms() {
        document.getElementById("permOwnerOct").textContent = permState.owner;
        document.getElementById("permGroupOct").textContent = permState.group;
        document.getElementById("permOtherOct").textContent = permState.other;
        document.getElementById("permSpecOct").textContent = permState.special;
        const octal = `${permState.special}${permState.owner}${permState.group}${permState.other}`;
        const sym = "-" +
          formatTriad(permState.owner, permState.special & 4, "s") +
          formatTriad(permState.group, permState.special & 2, "s") +
          formatTriad(permState.other, permState.special & 1, "t");
        document.getElementById("permOctalOut").textContent = octal;
        document.getElementById("permSymbolicOut").textContent = sym;
        document.getElementById("permCmdOut").textContent = `chmod ${octal} app`;
        bitBtns.forEach((btn) => {
          const scope = btn.dataset.scope;
          const bit = Number(btn.dataset.bit);
          btn.classList.toggle("is-on", (permState[scope] & bit) !== 0);
        });
      }

      bitBtns.forEach((btn) => {
        btn.addEventListener("click", () => {
          const scope = btn.dataset.scope;
          const bit = Number(btn.dataset.bit);
          permState[scope] ^= bit;
          renderPerms();
        });
      });

      presetBtns.forEach((btn) => {
        btn.addEventListener("click", () => {
          const o = btn.dataset.octal;
          permState.special = Number(o[0]);
          permState.owner = Number(o[1]);
          permState.group = Number(o[2]);
          permState.other = Number(o[3]);
          renderPerms();
        });
      });

      renderPerms();
    })();

    // Linux Process & Signals (SYSTEMD) Interactive Visualizer
    (function initLinuxProc() {
      let pid = 1042;
      let state = "running";
      const pidEl = document.getElementById("procPidOut");
      const stateEl = document.getElementById("procStateOut");
      const exitEl = document.getElementById("procExitOut");
      const logEl = document.getElementById("linuxProcLog");

      function log(msg) {
        logEl.textContent += `\n${msg}`;
        logEl.scrollTop = logEl.scrollHeight;
      }

      function renderProc(stateText, color, exitCode) {
        pidEl.textContent = `${pid} / 1`;
        stateEl.textContent = stateText;
        stateEl.style.color = color;
        exitEl.textContent = exitCode;
      }

      document.getElementById("procForkBtn").addEventListener("click", () => {
        pid += 1;
        state = "running";
        renderProc("R (running)", "#34d399", "—");
        log(`[fork+exec] PID 1 spawned worker PID ${pid} in system.slice/api.service`);
      });

      document.getElementById("procHupBtn").addEventListener("click", () => {
        if (state === "exited") return log(`[SIGHUP] No active process; fork() a new worker first.`);
        log(`[SIGHUP 1] PID ${pid} caught signal → reloaded config without dropping sockets.`);
      });

      document.getElementById("procStopBtn").addEventListener("click", () => {
        if (state === "exited") return log(`[SIGSTOP] Process already exited.`);
        if (state === "stopped") {
          state = "running";
          renderProc("R (running)", "#34d399", "—");
          log(`[SIGCONT 18] Resumed PID ${pid} on scheduler runqueue.`);
        } else {
          state = "stopped";
          renderProc("T (stopped)", "#fde047", "—");
          log(`[SIGSTOP 19] Kernel paused PID ${pid} (cannot be caught or ignored).`);
        }
      });

      document.getElementById("procTermBtn").addEventListener("click", () => {
        if (state === "exited") return log(`[SIGTERM] Already exited.`);
        state = "exited";
        renderProc("Z → Reaped", "#60a5fa", "0 (clean)");
        log(`[SIGTERM 15] PID ${pid} flushed buffers, closed FDs, exited(0); systemd reaped via waitpid().`);
      });

      document.getElementById("procKillBtn").addEventListener("click", () => {
        if (state === "exited") return log(`[SIGKILL] Already exited.`);
        state = "exited";
        renderProc("X (killed)", "#ef4444", "137 (SIGKILL)");
        log(`[SIGKILL 9] Kernel terminated PID ${pid} immediately (exit 128+9=137).`);
      });
    })();
