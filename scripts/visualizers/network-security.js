    // =========================================================
    // DNS SERVER & CLIENT-SERVER ANIMATION (UDP :53)
    // =========================================================
    (function initDnsServer() {
      const canvas = document.getElementById("dnsCanvas");
      const ctx = canvas.getContext("2d");
      const queryInput = document.getElementById("dnsQueryInput");
      const resolveBtn = document.getElementById("dnsResolveBtn");
      const cacheToggleBtn = document.getElementById("dnsCacheToggleBtn");
      const clearCacheBtn = document.getElementById("dnsClearCacheBtn");
      const zoneListEl = document.getElementById("dnsZoneList");
      const statusDescEl = document.getElementById("dnsStatusDesc");
      const lessonTextEl = document.getElementById("dnsLessonText");
      const pktFlagsEl = document.getElementById("dnsPktFlags");
      const pktWireEl = document.getElementById("dnsPktWire");

      const ZONES = {
        "api.ajaia.dev": {
          ttl: 60,
          A: "76.76.21.21",
          AAAA: "2606:4700:4700::1111",
          CNAME: "cname.vercel-dns.com",
          MX: "10 mail.ajaia.dev",
          TXT: "\"v=spf1 ~all\""
        },
        "auth.idp.local": {
          ttl: 30,
          A: "10.0.4.15",
          AAAA: "fd00::15",
          CNAME: "keycloak.idp.local",
          MX: "10 mx.idp.local",
          TXT: "\"oidc-issuer=https://auth.idp.local\""
        },
        "uturuncuayaku.github.io": {
          ttl: 120,
          A: "185.199.108.153",
          AAAA: "2606:50c0:8000::153",
          CNAME: "uturuncuayaku.github.io",
          MX: "— (no MX)",
          TXT: "\"github-pages-verified\""
        },
        "dosbox.capstone.org": {
          ttl: 90,
          A: "198.51.100.42",
          AAAA: "2001:db8::42",
          CNAME: "dosbox-staging.org",
          MX: "20 relay.capstone.org",
          TXT: "\"codepath-ai301\""
        }
      };

      let activeRtype = "A";
      let cacheEnabled = true;
      const cache = new Map(); // key = `${domain}|${rtype}` -> { val, remTtl, rcode }
      let animSteps = [];
      let activePacket = null;
      let lastTime = performance.now();

      function resizeDnsCanvas() {
        const dpr = Math.min(window.devicePixelRatio || 1, 2);
        const rect = canvas.getBoundingClientRect();
        if (rect.width > 0 && rect.height > 0) {
          canvas.width = Math.round(rect.width * dpr);
          canvas.height = Math.round(rect.height * dpr);
          ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        }
      }
      window.addEventListener("resize", resizeDnsCanvas);
      onResizeDnsHook = resizeDnsCanvas;

      function renderZones() {
        document.querySelectorAll(".dns-rtype-btn").forEach((btn) => {
          btn.classList.toggle("is-active", btn.dataset.rtype === activeRtype);
        });

        zoneListEl.innerHTML = Object.entries(ZONES).map(([domain, rec]) => {
          const cacheKey = `${domain}|${activeRtype}`;
          const cached = cache.get(cacheKey);
          const val = rec[activeRtype] || rec.A;
          return `
            <div class="dns-zone-row" data-domain="${domain}">
              <span>${domain} (${activeRtype})</span>
              <strong style="color:${cached ? "#86efac" : "#fdba74"}">${val}${cached ? ` • ${cached.remTtl}s` : ""}</strong>
            </div>
          `;
        }).join("");

        zoneListEl.querySelectorAll(".dns-zone-row").forEach((row) => {
          row.addEventListener("click", () => {
            queryInput.value = row.dataset.domain;
            startResolve(row.dataset.domain);
          });
        });
      }

      function startResolve(domainRaw) {
        const domain = (domainRaw || "").trim().toLowerCase() || "api.ajaia.dev";
        const zone = ZONES[domain];
        const cacheKey = `${domain}|${activeRtype}`;
        const txId = `0x${Math.floor(0x1000 + Math.random() * 0xefff).toString(16)}`;
        const queryBytes = 18 + domain.length;

        const cached = cacheEnabled ? cache.get(cacheKey) : null;
        if (cached) {
          animSteps = [
            { from: 0, to: 1, color: "#93c5fd", label: `${activeRtype} ? ${domain}` },
            { from: 1, to: 0, color: "#86efac", label: `HIT ${cached.val}` }
          ];
          pktFlagsEl.textContent = `${txId} • QR=1 RD=1 RA=1 ${cached.rcode}`;
          pktWireEl.textContent = `${queryBytes}B → ${queryBytes + 16}B • 0.4ms`;
          statusDescEl.textContent = `Cache HIT (${activeRtype}) ${domain} -> ${cached.val} (TTL ${cached.remTtl}s left)`;
          lessonTextEl.innerHTML = `<strong>DNS Cache Hit (${activeRtype}):</strong> Resolver returned <code>${cached.val}</code> in <code>0.4ms</code> with <strong>${cached.remTtl}s</strong> remaining on its TTL—skipping Root, TLD, and Auth NS.`;
        } else if (!zone) {
          animSteps = [
            { from: 0, to: 1, color: "#93c5fd", label: `${activeRtype} ? ${domain}` },
            { from: 1, to: 2, color: "#fdba74", label: "Root (.) ?" },
            { from: 2, to: 1, color: "#fde047", label: "-> TLD NS" },
            { from: 1, to: 3, color: "#fdba74", label: "TLD ?" },
            { from: 3, to: 1, color: "#fde047", label: "-> Auth NS" },
            { from: 1, to: 4, color: "#fdba74", label: "Auth ?" },
            { from: 4, to: 1, color: "#ef4444", label: "NXDOMAIN (3)" },
            { from: 1, to: 0, color: "#ef4444", label: "NXDOMAIN" }
          ];
          pktFlagsEl.textContent = `${txId} • QR=1 AA=1 RCODE=NXDOMAIN (3)`;
          pktWireEl.textContent = `${queryBytes}B → ${queryBytes + 12}B • 48.2ms`;
          statusDescEl.textContent = `NXDOMAIN (3): ${domain} does not exist in Authoritative Zone`;
          lessonTextEl.innerHTML = `<strong>NXDOMAIN (RCODE 3):</strong> No zone record exists for <code>${domain}</code>. The Authoritative NS returned <code>RCODE=3</code> after a full 48ms recursive walk.`;
        } else {
          const val = zone[activeRtype] || zone.A;
          if (cacheEnabled) {
            cache.set(cacheKey, { val, remTtl: zone.ttl, rcode: "NOERROR" });
          }
          const respBytes = queryBytes + 16 + val.length;
          animSteps = [
            { from: 0, to: 1, color: "#93c5fd", label: `${activeRtype} ? ${domain}` },
            { from: 1, to: 2, color: "#fdba74", label: "Root (.) ?" },
            { from: 2, to: 1, color: "#fde047", label: "-> TLD NS" },
            { from: 1, to: 3, color: "#fdba74", label: "TLD ?" },
            { from: 3, to: 1, color: "#fde047", label: "-> Auth NS" },
            { from: 1, to: 4, color: "#fdba74", label: "Auth ?" },
            { from: 4, to: 1, color: "#86efac", label: `${activeRtype} ${val}` },
            { from: 1, to: 0, color: "#86efac", label: `ANS ${val}` }
          ];
          pktFlagsEl.textContent = `${txId} • QR=1 AA=1 RD=1 RA=1 NOERROR`;
          pktWireEl.textContent = `${queryBytes}B → ${respBytes}B • 54.0ms`;
          statusDescEl.textContent = `Cache MISS (${activeRtype}): ${domain} -> ${val} (TTL ${zone.ttl}s)`;
          lessonTextEl.innerHTML = `<strong>Recursive Lookup (${activeRtype}):</strong> Walked <code>Root → TLD → Auth NS</code> in <code>54.0ms</code> over <code>UDP :53</code> (${queryBytes}B query → ${respBytes}B response) and cached <code>${val}</code> for <code>${zone.ttl}s</code>.`;
        }
        activePacket = { stepIdx: 0, t: 0 };
        renderZones();
      }

      // Live 1-second TTL countdown & expiration
      setInterval(() => {
        if (cache.size === 0) return;
        let changed = false;
        for (const [k, entry] of cache.entries()) {
          entry.remTtl -= 1;
          changed = true;
          if (entry.remTtl <= 0) cache.delete(k);
        }
        if (changed && activeInnerApp === "dns") renderZones();
      }, 1000);

      document.querySelectorAll(".dns-rtype-btn").forEach((btn) => {
        btn.addEventListener("click", () => {
          activeRtype = btn.dataset.rtype;
          renderZones();
        });
      });

      resolveBtn.addEventListener("click", () => startResolve(queryInput.value));
      queryInput.addEventListener("keydown", (e) => {
        if (e.key === "Enter") startResolve(queryInput.value);
      });

      cacheToggleBtn.addEventListener("click", () => {
        cacheEnabled = !cacheEnabled;
        cacheToggleBtn.textContent = `TTL Cache: ${cacheEnabled ? "ON" : "OFF"}`;
      });

      clearCacheBtn.addEventListener("click", () => {
        cache.clear();
        statusDescEl.textContent = "Resolver TTL cache flushed";
        renderZones();
      });

      function drawDnsLoop(now) {
        const dt = Math.min(0.05, (now - lastTime) / 1000);
        lastTime = now;

        if (activeInnerApp === "dns") {
          const w = canvas.clientWidth;
          const h = canvas.clientHeight;
          if (w && h) {
            ctx.clearRect(0, 0, w, h);
            const nodes = [
              { x: w * 0.14, y: h * 0.50, label: "Client", sub: "UDP :53", color: "#93c5fd" },
              { x: w * 0.44, y: h * 0.50, label: "Resolver", sub: cacheEnabled ? `Cache (${cache.size})` : "No Cache", color: "#86efac" },
              { x: w * 0.80, y: h * 0.20, label: "Root (.)", sub: "198.41.0.4", color: "#fdba74" },
              { x: w * 0.80, y: h * 0.50, label: "TLD Server", sub: ".dev / .io", color: "#fde047" },
              { x: w * 0.80, y: h * 0.80, label: "Auth NS", sub: "Zone File", color: "#86efac" }
            ];

            ctx.strokeStyle = "rgba(255, 255, 255, 0.16)";
            ctx.lineWidth = 1.8;
            [[0, 1], [1, 2], [1, 3], [1, 4]].forEach(([a, b]) => {
              ctx.beginPath();
              ctx.moveTo(nodes[a].x, nodes[a].y);
              ctx.lineTo(nodes[b].x, nodes[b].y);
              ctx.stroke();
            });

            nodes.forEach((n) => {
              ctx.beginPath();
              ctx.roundRect(n.x - 48, n.y - 24, 96, 48, 10);
              ctx.fillStyle = "rgba(18, 26, 34, 0.94)";
              ctx.fill();
              ctx.strokeStyle = n.color;
              ctx.lineWidth = 1.6;
              ctx.stroke();

              ctx.fillStyle = "#f8fafc";
              ctx.font = "700 10px sans-serif";
              ctx.textAlign = "center";
              ctx.fillText(n.label, n.x, n.y - 3);
              ctx.fillStyle = n.color;
              ctx.font = "10px monospace";
              ctx.fillText(n.sub, n.x, n.y + 12);
            });

            if (activePacket && activePacket.stepIdx < animSteps.length) {
              const step = animSteps[activePacket.stepIdx];
              activePacket.t += dt * 1.65;
              if (activePacket.t >= 1) {
                activePacket.t = 0;
                activePacket.stepIdx += 1;
                if (activePacket.stepIdx >= animSteps.length) activePacket = null;
              }
              if (activePacket) {
                const a = nodes[step.from];
                const b = nodes[step.to];
                const px = a.x + (b.x - a.x) * activePacket.t;
                const py = a.y + (b.y - a.y) * activePacket.t - Math.sin(activePacket.t * Math.PI) * 16;

                ctx.beginPath();
                ctx.arc(px, py, 7, 0, Math.PI * 2);
                ctx.fillStyle = step.color;
                ctx.fill();
                ctx.fillStyle = "#f8fafc";
                ctx.font = "700 10px monospace";
                ctx.fillText(step.label, px, py - 12);
              }
            }
          }
        }
        requestAnimationFrame(drawDnsLoop);
      }

      renderZones();
      requestAnimationFrame(drawDnsLoop);
    })();

    // =========================================================
    // RBAC / IDP & STD::UNORDERED_MAP VISUALIZER
    // =========================================================
    (function initRbacApp() {
      const canvas = document.getElementById("rbacCanvas");
      const ctx = canvas.getContext("2d");
      const sendBtn = document.getElementById("rbacSendBtn");
      const statusEl = document.getElementById("rbacStatusDesc");
      const bucketInfoEl = document.getElementById("rbacBucketInfo");
      const resultEl = document.getElementById("rbacResult");
      const bucketsListEl = document.getElementById("rbacBucketsList");
      const lessonEl = document.getElementById("rbacLessonText");

      const BUCKETS = [
        { b: 0, key: "sub:u_881", role: "viewer" },
        { b: 1, key: "empty", role: "—" },
        { b: 2, key: "sub:u_404", role: "editor" },
        { b: 3, key: "sub:u_001", role: "admin" },
        { b: 4, key: "empty", role: "—" },
        { b: 5, key: "sub:u_519", role: "editor -> viewer" }
      ];
      const ROLE_BUCKET = { admin: 3, editor: 2, viewer: 0, tampered: -1 };
      const PERMS = {
        admin: ["GET /docs", "POST /docs", "DELETE /users"],
        editor: ["GET /docs", "POST /docs"],
        viewer: ["GET /docs"],
        tampered: []
      };

      let activeRole = "admin";
      let activeAct = "GET /docs";
      let activeBucket = 3;
      let packet = null;
      let lastTime = performance.now();

      function resizeCanvas() {
        const dpr = Math.min(window.devicePixelRatio || 1, 2);
        const r = canvas.getBoundingClientRect();
        if (r.width > 0 && r.height > 0) {
          canvas.width = Math.round(r.width * dpr);
          canvas.height = Math.round(r.height * dpr);
          ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        }
      }
      window.addEventListener("resize", resizeCanvas);
      onResizeRbacHook = resizeCanvas;

      function renderRbacUI() {
        document.querySelectorAll(".rbac-role-btn").forEach((b) => b.classList.toggle("is-active", b.dataset.role === activeRole));
        document.querySelectorAll(".rbac-act-btn").forEach((b) => b.classList.toggle("is-active", b.dataset.act === activeAct));
        bucketsListEl.innerHTML = BUCKETS.map((item) => `
          <div class="dns-zone-row" style="${item.b === activeBucket ? "border-color:#c4b5fd;background:rgba(167,139,250,0.18);" : ""}">
            <span>Bucket #${item.b} [${item.key}]</span>
            <strong style="color:${item.role === "—" ? "#64748b" : "#86efac"}">${item.role}</strong>
          </div>
        `).join("");
      }

      function sendRequest() {
        const bIdx = ROLE_BUCKET[activeRole];
        activeBucket = bIdx;
        const allowed = PERMS[activeRole].includes(activeAct);
        const code = activeRole === "tampered" ? "401 INVALID SIG" : (allowed ? "200 OK" : "403 FORBIDDEN");
        const color = activeRole === "tampered" ? "#ef4444" : (allowed ? "#86efac" : "#fdba74");

        bucketInfoEl.textContent = bIdx >= 0 ? `Bucket #${bIdx} • O(1)` : "Rejected at JWT Verify";
        resultEl.textContent = code;
        resultEl.style.color = color;
        statusEl.textContent = `${activeRole.toUpperCase()} -> ${activeAct} => ${code}`;
        lessonEl.innerHTML = activeRole === "tampered"
          ? `<strong>401 Signature Rejected:</strong> The IdP public key (RS256/PKCE) caught a tampered JWT before ever touching <code>std::unordered_map</code> or the database.`
          : allowed
            ? `<strong>200 Allowed (${activeRole}):</strong> Hashed <code>sub</code> directly to <code>Bucket #${bIdx}</code> in <code>O(1)</code> and verified <code>${activeAct}</code> permission.`
            : `<strong>403 Least-Privilege Block:</strong> Signature is valid (<code>Bucket #${bIdx}</code>), but role <code>${activeRole}</code> lacks permission for <code>${activeAct}</code>.`;

        packet = {
          step: 0,
          t: 0,
          color,
          code,
          steps: activeRole === "tampered"
            ? [{ from: 0, to: 1, lbl: "Bad JWT" }, { from: 1, to: 0, lbl: "401" }]
            : [{ from: 0, to: 1, lbl: "OIDC JWT" }, { from: 1, to: 2, lbl: `Hash #${bIdx}` }, { from: 2, to: 3, lbl: code }, { from: 3, to: 0, lbl: code }]
        };
        renderRbacUI();
      }

      document.querySelectorAll(".rbac-role-btn").forEach((b) => b.addEventListener("click", () => { activeRole = b.dataset.role; renderRbacUI(); }));
      document.querySelectorAll(".rbac-act-btn").forEach((b) => b.addEventListener("click", () => { activeAct = b.dataset.act; renderRbacUI(); }));
      sendBtn.addEventListener("click", sendRequest);

      function drawLoop(now) {
        const dt = Math.min(0.05, (now - lastTime) / 1000);
        lastTime = now;
        if (activeInnerApp === "rbac") {
          const w = canvas.clientWidth, h = canvas.clientHeight;
          if (w && h) {
            ctx.clearRect(0, 0, w, h);
            const nodes = [
              { x: w * 0.14, y: h * 0.5, label: "Client", sub: activeRole, color: "#93c5fd" },
              { x: w * 0.38, y: h * 0.5, label: "IdP / JWT", sub: "Verify Sig", color: "#c4b5fd" },
              { x: w * 0.64, y: h * 0.5, label: "unordered_map", sub: "O(1) Bucket", color: "#fde047" },
              { x: w * 0.88, y: h * 0.5, label: "API Resource", sub: activeAct, color: "#86efac" }
            ];
            ctx.strokeStyle = "rgba(255,255,255,0.16)";
            ctx.lineWidth = 2;
            for (let i = 0; i < 3; i++) {
              ctx.beginPath(); ctx.moveTo(nodes[i].x, nodes[i].y); ctx.lineTo(nodes[i + 1].x, nodes[i + 1].y); ctx.stroke();
            }
            nodes.forEach((n) => {
              ctx.beginPath(); ctx.roundRect(n.x - 46, n.y - 24, 92, 48, 10);
              ctx.fillStyle = "rgba(18,24,34,0.94)"; ctx.fill();
              ctx.strokeStyle = n.color; ctx.lineWidth = 1.6; ctx.stroke();
              ctx.fillStyle = "#f8fafc"; ctx.font = "700 10px sans-serif"; ctx.textAlign = "center";
              ctx.fillText(n.label, n.x, n.y - 3);
              ctx.fillStyle = n.color; ctx.font = "10px monospace";
              ctx.fillText(n.sub, n.x, n.y + 12);
            });
            if (packet && packet.step < packet.steps.length) {
              const st = packet.steps[packet.step];
              packet.t += dt * 1.8;
              if (packet.t >= 1) { packet.t = 0; packet.step += 1; if (packet.step >= packet.steps.length) packet = null; }
              if (packet) {
                const a = nodes[st.from], b = nodes[st.to];
                const px = a.x + (b.x - a.x) * packet.t, py = a.y - Math.sin(packet.t * Math.PI) * 20;
                ctx.beginPath(); ctx.arc(px, py, 6.5, 0, Math.PI * 2); ctx.fillStyle = packet.color; ctx.fill();
                ctx.fillStyle = "#f8fafc"; ctx.font = "700 10px monospace"; ctx.fillText(st.lbl, px, py - 11);
              }
            }
          }
        }
        requestAnimationFrame(drawLoop);
      }
      renderRbacUI();
      requestAnimationFrame(drawLoop);
    })();

    // =========================================================
    // TLS 1.3 HANDSHAKE & SESSION RESUMPTION
    // =========================================================
    (function initTlsApp() {
      const canvas = document.getElementById("tlsCanvas");
      const ctx = canvas.getContext("2d");
      const startBtn = document.getElementById("tlsStartBtn");
      const statusEl = document.getElementById("tlsStatusDesc");
      const kexEl = document.getElementById("tlsKex");
      const rttEl = document.getElementById("tlsRtt");
      const logEl = document.getElementById("tlsLogList");
      const lessonEl = document.getElementById("tlsLessonText");

      let mode = "1rtt";
      let pkt = null;
      let lastTime = performance.now();

      function resizeCanvas() {
        const dpr = Math.min(window.devicePixelRatio || 1, 2);
        const r = canvas.getBoundingClientRect();
        if (r.width > 0 && r.height > 0) {
          canvas.width = Math.round(r.width * dpr);
          canvas.height = Math.round(r.height * dpr);
          ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        }
      }
      window.addEventListener("resize", resizeCanvas);
      onResizeTlsHook = resizeCanvas;

      function updateModeUI() {
        document.querySelectorAll(".tls-mode-btn").forEach((b) => b.classList.toggle("is-active", b.dataset.mode === mode));
        kexEl.textContent = mode === "1rtt" ? "X25519 (Forward Secrecy)" : "Cached PSK Session Ticket";
        rttEl.textContent = mode === "1rtt" ? "1 RTT (~22ms)" : "0 RTT (~0ms extra)";
      }

      function runHandshake() {
        const steps = mode === "1rtt"
          ? [
              { from: 0, to: 1, color: "#93c5fd", lbl: "ClientHello + X25519 KeyShare" },
              { from: 1, to: 0, color: "#5eead4", lbl: "ServerHello + Encrypted Cert + Finished" },
              { from: 0, to: 1, color: "#86efac", lbl: "Finished + AES-GCM App Data" }
            ]
          : [
              { from: 0, to: 1, color: "#fde047", lbl: "ClientHello + PSK + 0-RTT Early Data" },
              { from: 1, to: 0, color: "#86efac", lbl: "ServerHello + Encrypted Response" }
            ];
        logEl.innerHTML = steps.map((s, i) => `<div class="dns-zone-row"><span>${i + 1}. ${s.lbl}</span><strong style="color:${s.color}">TLS 1.3</strong></div>`).join("");
        statusEl.textContent = mode === "1rtt" ? "Running Full 1-RTT ECDHE Handshake..." : "Running 0-RTT PSK Resumption...";
        lessonEl.innerHTML = mode === "1rtt"
          ? `<strong>1-RTT Ephemeral Key Exchange:</strong> Both sides derive a fresh <code>X25519</code> shared secret in 1 round trip, giving full <strong>Forward Secrecy</strong> before encrypting application data.`
          : `<strong>0-RTT PSK Resumption:</strong> Returning clients send encrypted HTTP/app data inside the very first packet using a cached <code>PSK</code> ticket—cutting handshake latency to zero.`;
        pkt = { step: 0, t: 0, steps };
      }

      document.querySelectorAll(".tls-mode-btn").forEach((b) => b.addEventListener("click", () => { mode = b.dataset.mode; updateModeUI(); }));
      startBtn.addEventListener("click", runHandshake);

      function drawLoop(now) {
        const dt = Math.min(0.05, (now - lastTime) / 1000);
        lastTime = now;
        if (activeInnerApp === "tls") {
          const w = canvas.clientWidth, h = canvas.clientHeight;
          if (w && h) {
            ctx.clearRect(0, 0, w, h);
            const nodes = [
              { x: w * 0.22, y: h * 0.5, label: "TLS Client", sub: mode === "1rtt" ? "X25519" : "PSK Ticket", color: "#93c5fd" },
              { x: w * 0.78, y: h * 0.5, label: "TLS Server", sub: "AES-256-GCM", color: "#5eead4" }
            ];
            ctx.strokeStyle = "rgba(255,255,255,0.18)"; ctx.lineWidth = 2;
            ctx.beginPath(); ctx.moveTo(nodes[0].x, nodes[0].y); ctx.lineTo(nodes[1].x, nodes[1].y); ctx.stroke();
            nodes.forEach((n) => {
              ctx.beginPath(); ctx.roundRect(n.x - 56, n.y - 26, 112, 52, 10);
              ctx.fillStyle = "rgba(18,24,34,0.94)"; ctx.fill();
              ctx.strokeStyle = n.color; ctx.lineWidth = 1.6; ctx.stroke();
              ctx.fillStyle = "#f8fafc"; ctx.font = "700 11px sans-serif"; ctx.textAlign = "center";
              ctx.fillText(n.label, n.x, n.y - 3);
              ctx.fillStyle = n.color; ctx.font = "10px monospace";
              ctx.fillText(n.sub, n.x, n.y + 13);
            });
            if (pkt && pkt.step < pkt.steps.length) {
              const st = pkt.steps[pkt.step];
              pkt.t += dt * 1.1;
              if (pkt.t >= 1) { pkt.t = 0; pkt.step += 1; if (pkt.step >= pkt.steps.length) pkt = null; }
              if (pkt) {
                const a = nodes[st.from], b = nodes[st.to];
                const px = a.x + (b.x - a.x) * pkt.t, py = a.y - Math.sin(pkt.t * Math.PI) * 32;
                ctx.beginPath(); ctx.arc(px, py, 7, 0, Math.PI * 2); ctx.fillStyle = st.color; ctx.fill();
                ctx.fillStyle = "#f8fafc"; ctx.font = "700 10px monospace"; ctx.fillText(st.lbl, px, py - 12);
              }
            }
          }
        }
        requestAnimationFrame(drawLoop);
      }
      updateModeUI();
      requestAnimationFrame(drawLoop);
    })();

    // =========================================================
    // C++ CONCURRENCY (DATA RACE VS MUTEX VS ATOMIC)
    // =========================================================
    (function initThreadsApp() {
      const canvas = document.getElementById("threadsCanvas");
      const ctx = canvas.getContext("2d");
      const burstBtn = document.getElementById("threadsBurstBtn");
      const resetBtn = document.getElementById("threadsResetBtn");
      const statusEl = document.getElementById("threadsStatusDesc");
      const expectedEl = document.getElementById("thrExpected");
      const actualEl = document.getElementById("thrActual");
      const lostEl = document.getElementById("thrLost");
      const stallsEl = document.getElementById("thrStalls");
      const lessonEl = document.getElementById("threadsLessonText");

      let tmode = "race";
      let expected = 0, actual = 0, stalls = 0;
      const pulses = [];
      let lastTime = performance.now();
      const defaultStatus = statusEl.textContent;
      const defaultLesson = lessonEl.innerHTML;

      function resizeCanvas() {
        const dpr = Math.min(window.devicePixelRatio || 1, 2);
        const r = canvas.getBoundingClientRect();
        if (r.width > 0 && r.height > 0) {
          canvas.width = Math.round(r.width * dpr);
          canvas.height = Math.round(r.height * dpr);
          ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        }
      }
      window.addEventListener("resize", resizeCanvas);
      onResizeThreadsHook = resizeCanvas;

      function renderUI() {
        document.querySelectorAll(".thr-mode-btn").forEach((b) => b.classList.toggle("is-active", b.dataset.tmode === tmode));
        expectedEl.textContent = expected.toLocaleString();
        actualEl.textContent = actual.toLocaleString();
        lostEl.textContent = (expected - actual).toLocaleString();
        stallsEl.textContent = stalls.toLocaleString();
      }

      function runBurst() {
        const perThread = 1000;
        expected += perThread * 3;
        if (tmode === "race") {
          actual += Math.round(perThread * (1.35 + Math.random() * 0.45));
          statusEl.textContent = "Three threads read-modify-write the same Heap address without locking, so concurrent writes overwrite each other. Lost Updates climb as race conditions drop increments.";
          lessonEl.innerHTML = `<strong>Undefined Behavior (Data Race):</strong> 3 threads read the same old value simultaneously and overwrote each other—losing <strong>${(expected - actual).toLocaleString()}</strong> updates!`;
        } else if (tmode === "mutex") {
          actual += perThread * 3;
          stalls += 1420;
          statusEl.textContent = "Each thread acquires an OS std::mutex before reading or writing the shared Heap value, serializing access. This guarantees 0 lost updates at the cost of Lock Stalls while threads wait.";
          lessonEl.innerHTML = `<strong><code>std::mutex</code> Protection:</strong> 100% accurate (0 lost updates), but threads stalled <code>${stalls.toLocaleString()}</code> times waiting for the lock.`;
        } else {
          actual += perThread * 3;
          statusEl.textContent = "Each increment uses a CPU hardware Compare-And-Swap (std::atomic<int>) instruction without sleeping on an OS lock. This guarantees 0 lost updates and 0 lock stalls.";
          lessonEl.innerHTML = `<strong>Lock-Free <code>std::atomic</code>:</strong> CPU hardware <code>Compare-And-Swap</code> guarantees 0 lost updates without OS mutex sleeping.`;
        }
        [0, 1, 2].forEach((i) => pulses.push({ idx: i, t: i * 0.12 }));
        renderUI();
      }

      function resetStats() {
        expected = 0;
        actual = 0;
        stalls = 0;
        pulses.length = 0;
        statusEl.textContent = defaultStatus;
        lessonEl.innerHTML = defaultLesson;
        renderUI();
      }

      document.querySelectorAll(".thr-mode-btn").forEach((b) => b.addEventListener("click", () => {
        tmode = b.dataset.tmode;
        resetStats();
      }));
      burstBtn.addEventListener("click", runBurst);
      resetBtn.addEventListener("click", resetStats);

      function drawLoop(now) {
        const dt = Math.min(0.05, (now - lastTime) / 1000);
        lastTime = now;
        if (activeInnerApp === "threads") {
          const w = canvas.clientWidth, h = canvas.clientHeight;
          if (w && h) {
            ctx.clearRect(0, 0, w, h);
            const threads = [
              { x: w * 0.2, y: h * 0.22, label: "std::thread #1", color: "#93c5fd" },
              { x: w * 0.2, y: h * 0.50, label: "std::thread #2", color: "#86efac" },
              { x: w * 0.2, y: h * 0.78, label: "std::thread #3", color: "#fdba74" }
            ];
            const shared = { x: w * 0.76, y: h * 0.5, label: "Shared Heap", sub: `val = ${actual}`, color: tmode === "race" ? "#ef4444" : "#fde047" };
            ctx.strokeStyle = "rgba(255,255,255,0.16)"; ctx.lineWidth = 1.8;
            threads.forEach((th) => { ctx.beginPath(); ctx.moveTo(th.x + 56, th.y); ctx.lineTo(shared.x - 56, shared.y); ctx.stroke(); });
            threads.forEach((th) => {
              ctx.beginPath(); ctx.roundRect(th.x - 56, th.y - 16, 112, 32, 8);
              ctx.fillStyle = "rgba(18,24,34,0.94)"; ctx.fill();
              ctx.strokeStyle = th.color; ctx.stroke();
              ctx.fillStyle = "#f8fafc"; ctx.font = "700 10px monospace"; ctx.textAlign = "center";
              ctx.fillText(th.label, th.x, th.y + 3);
            });
            ctx.beginPath(); ctx.roundRect(shared.x - 56, shared.y - 26, 112, 52, 10);
            ctx.fillStyle = "rgba(18,24,34,0.94)"; ctx.fill();
            ctx.strokeStyle = shared.color; ctx.lineWidth = 2; ctx.stroke();
            ctx.fillStyle = "#f8fafc"; ctx.font = "700 10px sans-serif"; ctx.fillText(shared.label, shared.x, shared.y - 3);
            ctx.fillStyle = shared.color; ctx.font = "700 11px monospace"; ctx.fillText(shared.sub, shared.x, shared.y + 13);

            for (let i = pulses.length - 1; i >= 0; i--) {
              const p = pulses[i];
              p.t += dt * 1.5;
              if (p.t >= 1) { pulses.splice(i, 1); continue; }
              if (p.t < 0) continue;
              const a = threads[p.idx];
              const px = (a.x + 56) + ((shared.x - 56) - (a.x + 56)) * p.t;
              const py = a.y + (shared.y - a.y) * p.t;
              ctx.beginPath(); ctx.arc(px, py, 5.5, 0, Math.PI * 2); ctx.fillStyle = a.color; ctx.fill();
            }
          }
        }
        requestAnimationFrame(drawLoop);
      }
      renderUI();
      requestAnimationFrame(drawLoop);
    })();
