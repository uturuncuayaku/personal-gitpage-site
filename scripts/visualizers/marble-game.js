    // =========================================================
    // 3D MARBLE SLOPE GAME (90% WIDTH RAMP, 'F' & 'J' CONTROLS)
    // =========================================================
    (function initMarbleGame() {
      const canvas = document.getElementById("marbleCanvas");
      const ctx = canvas.getContext("2d");
      const speedEl = document.getElementById("gameSpeed");
      const levelEl = document.getElementById("gameLevel");
      const slotsEl = document.getElementById("gameSlots");
      const bugsEl = document.getElementById("gameBugs");
      const distEl = document.getElementById("gameDist");
      const resetBtn = document.getElementById("gameResetBtn");

      const FOV = 2.6;
      const Z_MAX = 26;
      const SLOPE_DROP = 0.46;
      const MARBLE_Z = 1.65;
      const MARBLE_R = 0.058;
      const RAMP_LIMIT = 0.94;

      const keys = { left: false, right: false, brake: false, boost: false };

      // Pre-determined serpentine path for Rocket Snakes (below the upside-down ramp)
      const SNAKE_WAYPOINTS = [
        [0.10, 0.69],
        [0.90, 0.69],
        [0.90, 0.80],
        [0.14, 0.80],
        [0.14, 0.91],
        [0.90, 0.91],
        [0.90, 0.96],
        [0.06, 0.96],
        [0.06, 0.69]
      ];
      const PATH_SEGS = [];
      let PATH_TOTAL_LEN = 0;
      for (let i = 0; i < SNAKE_WAYPOINTS.length; i++) {
        const a = SNAKE_WAYPOINTS[i];
        const b = SNAKE_WAYPOINTS[(i + 1) % SNAKE_WAYPOINTS.length];
        const len = Math.hypot(b[0] - a[0], b[1] - a[1]);
        PATH_SEGS.push({ ax: a[0], ay: a[1], bx: b[0], by: b[1], len, start: PATH_TOTAL_LEN });
        PATH_TOTAL_LEN += len;
      }

      const ROCKET_COLORS = ["#d48c62", "#5e8ca8", "#6ba38c"];
      const SEG_SPACING_U = 0.022;

      let marbleX = 0;
      let marbleVx = 0;
      let marbleY = 0;       // vertical hop height (negative = up in air)
      let marbleVy = 0;
      let rollAngle = 0;
      let rollX = 0;
      let baseSpeedZ = 5.4;
      let speedZ = 5.4;
      let distance = 0;
      let slotsCleared = 0;
      let bugsCleared = 0;
      let level = 1;
      let levelBannerTimer = 0;
      let stripeOffset = 0;
      let walls = [];
      let bridges = [];
      let snakes = [];
      let apple = { u: 0.45, pulse: 0 };
      let powerTimer = 0;
      let bullets = [];
      let particles = [];
      let fireCooldown = 0;
      let dashCooldown = 0;
      let brakeHoldTime = 0;
      let spawnTimer = 0;
      let pathX = 0;
      let waveCounter = 0;
      let leftRailFlash = 0;
      let rightRailFlash = 0;
      let fallingOff = false;
      let deathTimer = 0;
      let debugSnakeTrack = new URLSearchParams(window.location.search).has("debugTrack");
      window.toggleSnakeTrack = () => {
        debugSnakeTrack = !debugSnakeTrack;
        return debugSnakeTrack;
      };
      let lastTime = performance.now();

      let skyCanvas = null;
      let skyW = 0;
      let skyH = 0;

      function buildSkybox(w, h) {
        skyW = w;
        skyH = h;
        skyCanvas = document.createElement("canvas");
        skyCanvas.width = w;
        skyCanvas.height = h;
        const sctx = skyCanvas.getContext("2d");

        // Deep midnight space base
        const base = sctx.createLinearGradient(0, 0, 0, h);
        base.addColorStop(0, "#040710");
        base.addColorStop(0.55, "#070c1a");
        base.addColorStop(1, "#04060d");
        sctx.fillStyle = base;
        sctx.fillRect(0, 0, w, h);

        // Subtle muted Milky Way band (diagonal, soft slate-blue dust — subdued compared to green)
        sctx.save();
        sctx.translate(w * 0.5, h * 0.45);
        sctx.rotate(-0.34);
        const mwGrad = sctx.createLinearGradient(0, -h * 0.28, 0, h * 0.28);
        mwGrad.addColorStop(0, "rgba(15, 23, 42, 0)");
        mwGrad.addColorStop(0.32, "rgba(30, 58, 108, 0.16)");
        mwGrad.addColorStop(0.5, "rgba(56, 118, 178, 0.22)");
        mwGrad.addColorStop(0.68, "rgba(30, 58, 108, 0.14)");
        mwGrad.addColorStop(1, "rgba(15, 23, 42, 0)");
        sctx.fillStyle = mwGrad;
        sctx.fillRect(-w, -h * 0.28, w * 2, h * 0.56);

        // Soft Milky Way core dust patches (muted blue)
        for (let i = 0; i < 18; i++) {
          const px = (Math.random() - 0.5) * w * 1.4;
          const py = (Math.random() - 0.5) * h * 0.22;
          const rad = 40 + Math.random() * 90;
          const patch = sctx.createRadialGradient(px, py, 0, px, py, rad);
          patch.addColorStop(0, "rgba(56, 189, 248, 0.06)");
          patch.addColorStop(1, "rgba(15, 23, 42, 0)");
          sctx.fillStyle = patch;
          sctx.beginPath();
          sctx.arc(px, py, rad, 0, Math.PI * 2);
          sctx.fill();
        }
        sctx.restore();

        // Muted blue & neon-blue starfield (denser along Milky Way diagonal)
        const starColors = [
          "rgba(147, 197, 253, ", // soft blue
          "rgba(96, 165, 250, ",  // blue
          "rgba(56, 189, 248, ",  // muted neon sky-blue
          "rgba(34, 211, 238, "   // muted neon cyan-blue
        ];
        const starCount = Math.min(260, Math.round((w * h) / 2600));
        for (let i = 0; i < starCount; i++) {
          let sx = Math.random() * w;
          let sy = Math.random() * h;
          // 55% of stars cluster near the Milky Way diagonal
          if (Math.random() < 0.55) {
            const t = Math.random() - 0.5;
            const spread = (Math.random() - 0.5) * h * 0.26;
            sx = w * 0.5 + t * w * 1.1;
            sy = h * 0.45 - t * w * 0.34 + spread;
          }
          const r = Math.random() < 0.12 ? 1.5 : (0.6 + Math.random() * 0.8);
          const alpha = Math.random() < 0.14 ? (0.42 + Math.random() * 0.22) : (0.16 + Math.random() * 0.26);
          const col = starColors[i % starColors.length];
          sctx.beginPath();
          sctx.arc(sx, sy, r, 0, Math.PI * 2);
          sctx.fillStyle = `${col}${alpha.toFixed(2)})`;
          sctx.fill();
        }
      }

      function resizeCanvas() {
        const dpr = Math.min(window.devicePixelRatio || 1, 2);
        const rect = canvas.getBoundingClientRect();
        if (rect.width > 0 && rect.height > 0) {
          canvas.width = Math.round(rect.width * dpr);
          canvas.height = Math.round(rect.height * dpr);
          ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
          buildSkybox(Math.round(rect.width), Math.round(rect.height));
        }
      }

      window.addEventListener("resize", resizeCanvas);
      resizeCanvas();

      function spawnWallSet() {
        // Guaranteed-Path + Randomized Chunks + Narrow Bridges
        waveCounter += 1;

        // Every 6th wave is a clean breather stretch to line up shots on the bugs
        if (waveCounter % 6 === 0) return;

        const zStart = Z_MAX;

        // Meander the safe lane smoothly inside [-0.62, 0.62]
        pathX = Math.max(-0.62, Math.min(0.62, pathX + (Math.random() - 0.5) * 0.72));

        // Periodically spawn a narrow bridge over a deadly void chasm (with a 2.4-unit clear buffer from any walls)
        const hasNearbyBridge = bridges.some((b) => b.z2 > zStart - 2.4);
        const hasNearbyWallForBridge = walls.some((w) => w.z2 > zStart - 2.4);
        if (!hasNearbyBridge && !hasNearbyWallForBridge && waveCounter >= 3 && (waveCounter % 4 === 0 || Math.random() < 0.24)) {
          const bridgeLen = 3.6 + Math.random() * 1.4;
          const halfWidth = Math.max(0.22, 0.29 - (baseSpeedZ - 5.4) * 0.005);
          const cx = Math.max(-0.48, Math.min(0.48, pathX));
          bridges.push({
            z1: zStart,
            z2: zStart + bridgeLen,
            cx,
            halfWidth,
            scored: false
          });
          return;
        }

        // Never spawn walls near or inside any bridge/hole (2.4-unit clear buffer)
        if (bridges.some((b) => b.z2 > zStart - 2.4 && b.z1 < zStart + 3.2)) {
          return;
        }

        const gapHalf = Math.max(0.19, 0.26 - (baseSpeedZ - 5.4) * 0.006);
        const lenZ = 0.85 + Math.random() * 0.75; // shorter walls
        const shallowDx = 0.08 + Math.random() * 0.10;
        const clampWallX = (x) => Math.max(-0.74, Math.min(0.74, x));
        const pattern = Math.floor(Math.random() * 5);

        if (pattern === 0) {
          // Single angled deflector kept well inside the ramp edges
          const placeLeft = pathX > 0 || (pathX > -0.2 && Math.random() < 0.5);
          if (placeLeft) {
            const x2 = clampWallX(Math.min(pathX - gapHalf, -0.10));
            const x1 = clampWallX(x2 - shallowDx);
            walls.push({ x1, z1: zStart, x2, z2: zStart + lenZ, scored: false, side: 0, hue: "#6ba38c" });
          } else {
            const x2 = clampWallX(Math.max(pathX + gapHalf, 0.10));
            const x1 = clampWallX(x2 + shallowDx);
            walls.push({ x1, z1: zStart, x2, z2: zStart + lenZ, scored: false, side: 0, hue: "#d48c62" });
          }
        } else if (pattern === 1) {
          // Offset funnel gate kept away from the outer rails
          const leftEnd = pathX - gapHalf;
          const rightEnd = pathX + gapHalf;
          if (leftEnd > -0.66) {
            const x2 = clampWallX(leftEnd);
            walls.push({
              x1: clampWallX(x2 - shallowDx),
              z1: zStart,
              x2,
              z2: zStart + lenZ,
              scored: false,
              side: 0,
              hue: "#6ba38c"
            });
          }
          if (rightEnd < 0.66) {
            const zOff = Math.random() * 0.45;
            const x2 = clampWallX(rightEnd);
            walls.push({
              x1: clampWallX(x2 + shallowDx),
              z1: zStart + zOff,
              x2,
              z2: zStart + zOff + lenZ,
              scored: false,
              side: 0,
              hue: "#5e8ca8"
            });
          }
        } else if (pattern === 2) {
          // Random staggered slalom pair away from the outer rails
          const leftFirst = Math.random() < 0.5;
          const leftEnd = clampWallX(Math.min(-0.14, pathX - gapHalf));
          const rightEnd = clampWallX(Math.max(0.14, pathX + gapHalf));
          walls.push({
            x1: clampWallX(leftEnd - shallowDx),
            z1: zStart + (leftFirst ? 0 : 1.15),
            x2: leftEnd,
            z2: zStart + (leftFirst ? 0 : 1.15) + lenZ,
            scored: false,
            side: 0,
            hue: "#d48c62"
          });
          walls.push({
            x1: clampWallX(rightEnd + shallowDx),
            z1: zStart + (leftFirst ? 1.15 : 0),
            x2: rightEnd,
            z2: zStart + (leftFirst ? 1.15 : 0) + lenZ,
            scored: false,
            side: 0,
            hue: "#5e8ca8"
          });
        } else if (pattern === 3) {
          // Center-ish short splitter forcing a left or right pick
          const blockX = Math.max(-0.42, Math.min(0.42, pathX + (Math.random() < 0.5 ? 0.32 : -0.32)));
          const tilt = (Math.random() - 0.5) * 0.14;
          walls.push({
            x1: clampWallX(blockX - tilt),
            z1: zStart,
            x2: clampWallX(blockX + tilt),
            z2: zStart + lenZ * 0.9,
            scored: false,
            side: 0,
            hue: "#5e8ca8"
          });
        } else {
          // Twin short inner blockers leaving a randomized wide lane
          const shift = (Math.random() - 0.5) * 0.28;
          const lX = clampWallX(-0.52 + shift);
          const rX = clampWallX(0.52 + shift);
          walls.push({ x1: clampWallX(lX - 0.08), z1: zStart, x2: lX, z2: zStart + lenZ * 0.85, scored: false, side: 0, hue: "#6ba38c" });
          walls.push({ x1: clampWallX(rX + 0.08), z1: zStart + 0.35, x2: rX, z2: zStart + 0.35 + lenZ * 0.85, scored: false, side: 0, hue: "#d48c62" });
        }
      }

      function mapSnakeY(ny, h) {
        const boardBottomY = project(0, 0.26, Z_MAX, 100, h).y;
        const topY = Math.min(h - 68, boardBottomY + 52); // at least 40px+ clearance from any board piece
        const botY = h - 14;
        const frac = (ny - 0.69) / (0.96 - 0.69);
        return topY + frac * (botY - topY);
      }

      function sampleSnakePath(u, w, h) {
        const wrapped = ((u % 1) + 1) % 1;
        const targetDist = wrapped * PATH_TOTAL_LEN;
        for (let i = 0; i < PATH_SEGS.length; i++) {
          const seg = PATH_SEGS[i];
          if (targetDist <= seg.start + seg.len || i === PATH_SEGS.length - 1) {
            const t = seg.len > 0 ? (targetDist - seg.start) / seg.len : 0;
            const nx = seg.ax + (seg.bx - seg.ax) * t;
            const ny = seg.ay + (seg.by - seg.ay) * t;
            const y0 = mapSnakeY(seg.ay, h);
            const y1 = mapSnakeY(seg.by, h);
            const angle = Math.atan2(y1 - y0, (seg.bx - seg.ax) * w);
            return { x: nx * w, y: mapSnakeY(ny, h), angle };
          }
        }
        return { x: 0.1 * w, y: mapSnakeY(0.69, h), angle: 0 };
      }

      function spawnApple() {
        apple = {
          u: (0.18 + Math.random() * 0.68) % 1,
          pulse: 0
        };
      }

      function spawnBugWave() {
        const segCount = 10;
        const segments = [];
        for (let i = 0; i < segCount; i++) {
          segments.push({ color: ROCKET_COLORS[i % ROCKET_COLORS.length] });
        }
        snakes = [{
          headU: 0.22,
          speedU: 0.0495, // 10% slower rockets
          segments
        }];
        spawnApple();
      }

      function fireSideBullet(side, isSpread = false, ignoreSideLock = false) {
        if (fireCooldown > 0) return;
        // 'd'/'e' only fire on left side (marbleX < 0); 'k'/'i' only fire on right side (marbleX >= 0)
        if (!ignoreSideLock) {
          if (side === "left" && marbleX >= 0) return;
          if (side === "right" && marbleX < 0) return;
        }
        if (isSpread && slotsCleared < 3) return;

        const w = canvas.clientWidth;
        const h = canvas.clientHeight;
        if (!w || !h) return;

        if (isSpread) slotsCleared -= 3;
        const mScreen = project(marbleX, marbleY - MARBLE_R * 0.95, MARBLE_Z, w, h);
        const baseVy = Math.max(1840, h * 6.2); // double bullet speed
        const color = isSpread ? "#fde047" : (side === "left" ? "#86efac" : "#fdba74");

        // Double bullets: twin parallel shots on D/K, 6-way fan on E/I
        const shots = isSpread
          ? [
              { ox: -4, vx: -420 },
              { ox: -2, vx: -250 },
              { ox: 0, vx: -85 },
              { ox: 0, vx: 85 },
              { ox: 2, vx: 250 },
              { ox: 4, vx: 420 }
            ]
          : [
              { ox: -7, vx: 0 },
              { ox: 7, vx: 0 }
            ];

        shots.forEach((s) => {
          bullets.push({
            x: mScreen.x + s.ox,
            y: mScreen.y + 8,
            vx: s.vx,
            vy: baseVy,
            color
          });
        });
        fireCooldown = (isSpread ? 0.10 : 0.06) * (powerTimer > 0 ? 0.5 : 1);
      }

      function dashSide(dir) {
        if (dashCooldown > 0) return;
        marbleVx = dir * 3.8;
        dashCooldown = 0.42;
      }

      function hopMarble() {
        if (marbleY >= -0.01) {
          marbleVy = -1.65;
        }
      }

      function resetGame() {
        marbleX = 0;
        marbleVx = 0;
        marbleY = 0;
        marbleVy = 0;
        rollAngle = 0;
        baseSpeedZ = 5.4;
        speedZ = 5.4;
        distance = 0;
        slotsCleared = 0;
        bugsCleared = 0;
        level = 1;
        levelBannerTimer = 1.6;
        walls = [];
        bridges = [];
        bullets = [];
        particles = [];
        powerTimer = 0;
        pathX = 0;
        waveCounter = 0;
        leftRailFlash = 0;
        rightRailFlash = 0;
        fallingOff = false;
        deathTimer = 0;
        spawnBugWave();
        spawnTimer = 0.65;
        for (let i = 0; i < 4; i++) {
          spawnWallSet();
          walls.forEach((w) => {
            w.z1 -= 4.8;
            w.z2 -= 4.8;
          });
        }
      }

      resetBtn.addEventListener("click", resetGame);

      window.addEventListener("keydown", (e) => {
        if (document.activeElement && document.activeElement.isContentEditable) return;
        const k = e.key.toLowerCase();
        if (k === "f") keys.left = true;
        if (k === "j") keys.right = true;
        if (k === "s") keys.brake = true;
        if (k === "l") keys.boost = true;
        if (k === "d") fireSideBullet("left", false);
        if (k === "k") fireSideBullet("right", false);
        if (k === "e") fireSideBullet("left", true);
        if (k === "i") fireSideBullet("right", true);
        if (k === "a") dashSide(-1);
        if (k === ";") dashSide(1);
        if (e.code === "Space") {
          e.preventDefault();
          hopMarble();
        }
        if (e.shiftKey && k === "t") {
          debugSnakeTrack = !debugSnakeTrack;
        }
      });

      // Mouse controls: follow cursor X, left-click shoots, hold right-click brakes, quick right/middle-click boosts
      let mouseActive = false;
      let mouseTargetX = 0;
      let mouseRightDownAt = 0;
      let mouseBoostTimer = 0;

      canvas.addEventListener("contextmenu", (e) => e.preventDefault());

      canvas.addEventListener("mousemove", (e) => {
        const rect = canvas.getBoundingClientRect();
        if (rect.width <= 0) return;
        const scale = FOV / (MARBLE_Z + FOV);
        const worldX = (e.clientX - rect.left - rect.width * 0.5) / (rect.width * 1.04 * scale);
        mouseTargetX = Math.max(-RAMP_LIMIT, Math.min(RAMP_LIMIT, worldX));
        mouseActive = true;
      });

      canvas.addEventListener("mouseleave", () => {
        mouseActive = false;
        keys.brake = false;
      });

      canvas.addEventListener("mousedown", (e) => {
        if (e.button === 0) {
          // Left click shoots from whichever side the marble is currently on
          fireSideBullet(marbleX < 0 ? "left" : "right", false, true);
        } else if (e.button === 1) {
          // Middle click triggers speed boost
          e.preventDefault();
          mouseBoostTimer = 0.85;
          keys.boost = true;
        } else if (e.button === 2) {
          // Hold right click to brake; quick right-click tap speeds up
          mouseRightDownAt = performance.now();
          keys.brake = true;
        }
      });

      window.addEventListener("mouseup", (e) => {
        if (e.button === 2) {
          keys.brake = false;
          if (mouseRightDownAt && performance.now() - mouseRightDownAt < 180) {
            mouseBoostTimer = 0.85;
            keys.boost = true;
          }
          mouseRightDownAt = 0;
        }
      });

      window.addEventListener("keyup", (e) => {
        const k = e.key.toLowerCase();
        if (k === "f") keys.left = false;
        if (k === "j") keys.right = false;
        if (k === "s") keys.brake = false;
        if (k === "l") keys.boost = false;
      });

      function project(wx, wy, wz, w, h) {
        const dz = Math.max(0.25, wz + FOV);
        const scale = FOV / dz;
        const horizonY = h * 0.08;
        // Wider perspective game board with steeper view down the ceiling ramp
        const sx = w * 0.5 + wx * (w * 1.04) * scale;
        const sy = horizonY + (wy + wz * SLOPE_DROP) * (h * 0.56) * scale;
        return { x: sx, y: sy, scale };
      }

      function resolveWallCollision(wall, subDt) {
        // Hopping high over a wall clears it cleanly
        if (marbleY < -0.14) return;

        const vx = wall.x2 - wall.x1;
        const vz = wall.z2 - wall.z1;
        if (vz < 1e-4) return;

        // Visual marble radius in wx units is MARBLE_R * 0.5 (0.029) since ramp width is w * 0.90
        const rX = MARBLE_R * 0.5 + 0.008;
        const rZ = 0.085;

        // Only evaluate collision when the wall is actually near MARBLE_Z
        if (wall.z1 > MARBLE_Z + rZ || wall.z2 < MARBLE_Z - rZ) {
          wall.side = 0;
          return;
        }

        const tZ = Math.max(0, Math.min(1, (MARBLE_Z - wall.z1) / vz));
        const cx = wall.x1 + tZ * vx;
        const cz = wall.z1 + tZ * vz;

        const dx = marbleX - cx;
        const dz = MARBLE_Z - cz;
        const normSq = (dx / rX) * (dx / rX) + (dz / rZ) * (dz / rZ);

        if (normSq < 1) {
          // Lock side strictly at actual contact (never prematurely before touching!)
          if (wall.side === 0) {
            wall.side = dx >= 0 ? 1 : -1;
          }
          const signX = wall.side;
          const horizClear = rX * Math.sqrt(Math.max(0.08, 1 - (dz / rZ) * (dz / rZ)));
          const targetX = cx + signX * horizClear;
          const penetration = signX > 0 ? (targetX - marbleX) : (marbleX - targetX);

          if (penetration > 0) {
            // Smoothly separate from the wall face and roll off along its downhill slope as the floor moves
            const maxStep = 2.8 * subDt;
            marbleX += signX * Math.min(penetration, maxStep);
            if ((signX > 0 && marbleVx < 0) || (signX < 0 && marbleVx > 0)) {
              marbleVx *= 0.45;
            }
            const wallSlopeVx = (vx / vz) * speedZ;
            marbleVx += (signX * 1.4 + wallSlopeVx * 0.25) * subDt;
            wall.flash = 1;
          }
        } else {
          wall.side = 0;
        }
      }

      function updateGame(dt) {
        if (fallingOff) {
          deathTimer -= dt;
          marbleVy += 7.5 * dt;
          marbleY += marbleVy * dt;
          rollAngle += speedZ * dt * 1.6;
          for (let i = particles.length - 1; i >= 0; i--) {
            const p = particles[i];
            p.x += p.vx * dt;
            p.y += p.vy * dt;
            p.life -= dt;
            if (p.life <= 0) particles.splice(i, 1);
          }
          if (deathTimer <= 0) {
            resetGame();
          }
          return;
        }

        // Progressive base speed + S (Brake, <1s before gravity wins) / L (Turbo Boost)
        baseSpeedZ = Math.min(18, baseSpeedZ + 0.14 * dt);
        if (keys.brake) {
          brakeHoldTime += dt;
        } else {
          brakeHoldTime = 0;
        }

        // Braking slows the marble briefly (< 0.75s), then gravity pulls it back down
        if (mouseBoostTimer > 0) {
          mouseBoostTimer = Math.max(0, mouseBoostTimer - dt);
          if (mouseBoostTimer === 0) keys.boost = false;
        }
        const brakeActive = keys.brake && brakeHoldTime < 0.75;
        const steerSlow = (keys.left || keys.right) ? 0.90 : 1.0;
        const speedMult = (brakeActive ? 0.55 : (keys.boost ? 1.65 : 1.0)) * steerSlow;
        speedZ = baseSpeedZ * speedMult;

        distance += speedZ * dt;
        stripeOffset = (stripeOffset + speedZ * dt) % 2;
        rollAngle += speedZ * dt * 2.4;
        rollX += marbleVx * dt * 9.0;

        if (dashCooldown > 0) dashCooldown = Math.max(0, dashCooldown - dt);
        if (leftRailFlash > 0) leftRailFlash = Math.max(0, leftRailFlash - dt * 3);
        if (rightRailFlash > 0) rightRailFlash = Math.max(0, rightRailFlash - dt * 3);

        // Hop vertical physics
        if (marbleY < 0 || marbleVy < 0) {
          marbleVy += 5.4 * dt;
          marbleY += marbleVy * dt;
          if (marbleY >= 0) {
            marbleY = 0;
            marbleVy = 0;
          }
        }

        // Sub-stepped physics so the marble never tunnels or bounces through walls
        const SUBSTEPS = 8;
        const subDt = dt / SUBSTEPS;
        const keySteer = (keys.right ? 1 : 0) - (keys.left ? 1 : 0);
        const steer = keySteer !== 0
          ? keySteer
          : (mouseActive ? Math.max(-1, Math.min(1, (mouseTargetX - marbleX) * 6.5)) : 0);
        const accelX = 12.5; // fast, snappy steering with tight stopping control

        for (let s = 0; s < SUBSTEPS; s++) {
          if (keySteer === 0 && mouseActive) {
            const prevX = marbleX;
            marbleX += (mouseTargetX - marbleX) * Math.min(1, 26 * subDt);
            marbleVx = (marbleX - prevX) / subDt;
          } else {
            marbleVx += steer * accelX * subDt;
            marbleVx *= Math.pow(0.018, subDt);
            marbleX += marbleVx * subDt;
          }

          // Spongy continuous side-rail walls (cushion instead of knocking across the ramp)
          if (marbleX < -RAMP_LIMIT) {
            marbleX = -RAMP_LIMIT;
            marbleVx = Math.min(0.45, Math.abs(marbleVx) * 0.22);
            leftRailFlash = 1;
          } else if (marbleX > RAMP_LIMIT) {
            marbleX = RAMP_LIMIT;
            marbleVx = -Math.min(0.45, Math.abs(marbleVx) * 0.22);
            rightRailFlash = 1;
          }

          for (let i = walls.length - 1; i >= 0; i--) {
            const wall = walls[i];
            wall.z1 -= speedZ * subDt;
            wall.z2 -= speedZ * subDt;
            resolveWallCollision(wall, subDt);
          }

          for (let i = bridges.length - 1; i >= 0; i--) {
            const b = bridges[i];
            b.z1 -= speedZ * subDt;
            b.z2 -= speedZ * subDt;
          }
        }

        // Check narrow bridge fall-off & cleanup
        for (let i = bridges.length - 1; i >= 0; i--) {
          const b = bridges[i];
          if (b.z1 <= MARBLE_Z && b.z2 >= MARBLE_Z && marbleY >= -0.09) {
            if (Math.abs(marbleX) <= 0.97 && Math.abs(marbleX - b.cx) > b.halfWidth + 0.015) {
              fallingOff = true;
              deathTimer = 0.72;
              marbleVy = 1.8;
              const cw = canvas.clientWidth;
              const ch = canvas.clientHeight;
              if (cw && ch) {
                const mp = project(marbleX, 0, MARBLE_Z, cw, ch);
                for (let p = 0; p < 18; p++) {
                  particles.push({
                    x: mp.x,
                    y: mp.y,
                    vx: (Math.random() - 0.5) * 240,
                    vy: (Math.random() - 0.5) * 220,
                    life: 0.55,
                    color: p % 2 === 0 ? "#f87171" : "#fbbf24"
                  });
                }
              }
              break;
            }
          }
          if (!b.scored && b.z2 < MARBLE_Z) {
            b.scored = true;
            slotsCleared += 2;
          }
          if (b.z2 < -1.5) {
            bridges.splice(i, 1);
          }
        }

        // Score, decay wall flash & clean up passed walls
        for (let i = walls.length - 1; i >= 0; i--) {
          const wall = walls[i];
          if (wall.flash > 0) wall.flash = Math.max(0, wall.flash - dt * 3);
          if (!wall.scored && wall.z2 < MARBLE_Z) {
            wall.scored = true;
            slotsCleared += 1;
            baseSpeedZ = Math.min(18, baseSpeedZ + 0.08);
          }
          if (wall.z2 < -1.5) {
            walls.splice(i, 1);
          }
        }

        spawnTimer -= dt;
        if (spawnTimer <= 0) {
          spawnWallSet();
          spawnTimer = Math.max(0.55, 1.05 - (baseSpeedZ - 5.4) * 0.035);
        }

        // Update fire cooldown, power-up timer, Rocket Snakes, Apple & bullets
        if (fireCooldown > 0) fireCooldown = Math.max(0, fireCooldown - dt);
        if (powerTimer > 0) powerTimer = Math.max(0, powerTimer - dt);
        apple.pulse += dt * 4;

        const w = canvas.clientWidth;
        const h = canvas.clientHeight;
        if (w && h) {
          const applePos = sampleSnakePath(apple.u, w, h);

          // Advance each Rocket Snake continuously along the pre-determined path
          for (let s = 0; s < snakes.length; s++) {
            const snake = snakes[s];
            snake.headU = (snake.headU + snake.speedU * dt) % 1;

            // If snake head reaches the apple, it eats it and gets stronger!
            const headPos = sampleSnakePath(snake.headU, w, h);
            if (Math.hypot(headPos.x - applePos.x, headPos.y - applePos.y) < 22) {
              snake.speedU = Math.min(0.126, snake.speedU * 1.12);
              for (let g = 0; g < 2; g++) {
                const idx = snake.segments.length;
                snake.segments.push({ color: ROCKET_COLORS[idx % ROCKET_COLORS.length] });
              }
              for (let p = 0; p < 10; p++) {
                particles.push({
                  x: applePos.x,
                  y: applePos.y,
                  vx: (Math.random() - 0.5) * 180,
                  vy: (Math.random() - 0.5) * 180,
                  life: 0.4,
                  color: "#ef4444"
                });
              }
              spawnApple();
            }
          }

          // Bullets vs Apple Power-Up & Rocket Snakes (sub-stepped so high-speed bullets never skip)
          const BULLET_SUBSTEPS = 3;
          const bSubDt = dt / BULLET_SUBSTEPS;
          for (let i = bullets.length - 1; i >= 0; i--) {
            const b = bullets[i];
            let hit = false;

            for (let bs = 0; bs < BULLET_SUBSTEPS && !hit; bs++) {
              b.x += (b.vx || 0) * bSubDt;
              b.y += b.vy * bSubDt;

              // Check if player shot the apple power-up first!
              const curApple = sampleSnakePath(apple.u, w, h);
              if (Math.hypot(b.x - curApple.x, b.y - curApple.y) < 20) {
                hit = true;
                slotsCleared += 3;
                bugsCleared += 2;
                powerTimer = 5.0;
                for (let p = 0; p < 12; p++) {
                  particles.push({
                    x: curApple.x,
                    y: curApple.y,
                    vx: (Math.random() - 0.5) * 220,
                    vy: (Math.random() - 0.5) * 220,
                    life: 0.45,
                    color: "#fde047"
                  });
                }
                spawnApple();
                break;
              }

              // Check Rocket Snake segments
              for (let s = snakes.length - 1; s >= 0 && !hit; s--) {
                const snake = snakes[s];
                for (let k = 0; k < snake.segments.length; k++) {
                  const u = snake.headU - k * SEG_SPACING_U;
                  const pos = sampleSnakePath(u, w, h);
                  if (Math.hypot(b.x - pos.x, b.y - pos.y) < 18) {
                    hit = true;
                    bugsCleared += keys.boost ? 2 : 1;
                    const segColor = snake.segments[k].color;

                    for (let p = 0; p < 8; p++) {
                      particles.push({
                        x: pos.x,
                        y: pos.y,
                        vx: (Math.random() - 0.5) * 170,
                        vy: (Math.random() - 0.5) * 170,
                        life: 0.35,
                        color: segColor
                      });
                    }

                    // Split in two only if hit inside the front body (k >= 1 and < headZone, when >= 4 segments)
                    const headZone = Math.max(2, Math.ceil(snake.segments.length * 0.3));
                    if (k >= 1 && k < headZone && snake.segments.length >= 4) {
                      const frontSegs = snake.segments.slice(0, k);
                      const backSegs = snake.segments.slice(k + 1);
                      snake.segments = frontSegs;
                      if (backSegs.length > 0) {
                        snakes.push({
                          headU: ((snake.headU - (k + 1) * SEG_SPACING_U) % 1 + 1) % 1,
                          speedU: Math.max(0.032, snake.speedU * 0.84),
                          segments: backSegs
                        });
                      }
                    } else {
                      snake.segments.splice(k, 1);
                      if (k === 0 && snake.segments.length > 0) {
                        snake.headU = ((snake.headU - SEG_SPACING_U) % 1 + 1) % 1;
                      }
                    }

                    if (snake.segments.length === 0) {
                      snakes.splice(s, 1);
                    }
                    break;
                  }
                }
              }
            }

            if (hit || b.y > h + 20) {
              bullets.splice(i, 1);
            }
          }

          if (snakes.length === 0) {
            level += 1;
            levelBannerTimer = 2.0;
            baseSpeedZ = Math.min(18, baseSpeedZ + 0.7);
            spawnBugWave();
          }
        }

        if (levelBannerTimer > 0) levelBannerTimer = Math.max(0, levelBannerTimer - dt);

        for (let i = particles.length - 1; i >= 0; i--) {
          const p = particles[i];
          p.x += p.vx * dt;
          p.y += p.vy * dt;
          p.life -= dt;
          if (p.life <= 0) particles.splice(i, 1);
        }

        if (levelEl) levelEl.textContent = String(level);
        speedEl.textContent = `${(speedZ / 5.4).toFixed(1)}x`;
        slotsEl.textContent = String(slotsCleared);
        bugsEl.textContent = String(bugsCleared);
        distEl.textContent = `${Math.floor(distance)}m`;
      }

      function drawGame() {
        const w = canvas.clientWidth;
        const h = canvas.clientHeight;
        if (!w || !h) return;

        ctx.clearRect(0, 0, w, h);

        // Muted blue & neon-blue Milky Way skybox
        if (!skyCanvas || skyW !== w || skyH !== h) {
          buildSkybox(w, h);
        }
        ctx.drawImage(skyCanvas, 0, 0, w, h);

        // Ramp surface polygon (90% width at foreground)
        const fl = project(-1, 0, 0, w, h);
        const fr = project(1, 0, 0, w, h);
        const bl = project(-1, 0, Z_MAX, w, h);
        const br = project(1, 0, Z_MAX, w, h);

        const rampGrad = ctx.createLinearGradient(0, bl.y, 0, fl.y);
        rampGrad.addColorStop(0, "rgba(45, 72, 82, 0.26)");
        rampGrad.addColorStop(0.5, "rgba(107, 163, 140, 0.22)");
        rampGrad.addColorStop(1, "rgba(255, 255, 255, 0.18)");

        ctx.beginPath();
        ctx.moveTo(bl.x, bl.y);
        ctx.lineTo(br.x, br.y);
        ctx.lineTo(fr.x, fr.y);
        ctx.lineTo(fl.x, fl.y);
        ctx.closePath();
        ctx.fillStyle = rampGrad;
        ctx.fill();

        // Scrolling horizontal depth ribs
        ctx.strokeStyle = "rgba(255, 255, 255, 0.18)";
        ctx.lineWidth = 1;
        for (let z = 0; z < Z_MAX; z += 2) {
          const rz = z - stripeOffset;
          if (rz < 0) continue;
          const pL = project(-1, 0, rz, w, h);
          const pR = project(1, 0, rz, w, h);
          ctx.beginPath();
          ctx.moveTo(pL.x, pL.y);
          ctx.lineTo(pR.x, pR.y);
          ctx.stroke();
        }

        // Longitudinal lane lines
        [-0.5, 0, 0.5].forEach((lx) => {
          const pNear = project(lx, 0, 0, w, h);
          const pFar = project(lx, 0, Z_MAX, w, h);
          ctx.beginPath();
          ctx.moveTo(pFar.x, pFar.y);
          ctx.lineTo(pNear.x, pNear.y);
          ctx.strokeStyle = lx === 0 ? "rgba(212, 140, 98, 0.22)" : "rgba(255, 255, 255, 0.08)";
          ctx.stroke();
        });

        // Draw narrow bridges over deadly void holes (bounded to the first left/right rail edges, drawn before side rails)
        const sortedBridges = [...bridges].sort((a, b) => (b.z1 + b.z2) - (a.z1 + a.z2));
        sortedBridges.forEach((b) => {
          if (b.z2 < 0) return;
          const zA = Math.max(0, b.z1);
          const zB = Math.min(Z_MAX, b.z2);
          if (zB <= zA) return;

          // Surface hole opening extending to the first rail edge, keeping the border line width off
          const holeHalfX = 0.97;
          const vfl = project(-holeHalfX, 0, zA, w, h);
          const vfr = project(holeHalfX, 0, zA, w, h);
          const vbl = project(-holeHalfX, 0, zB, w, h);
          const vbr = project(holeHalfX, 0, zB, w, h);

          // Deep dark-red hole void
          const abyssGrad = ctx.createLinearGradient(0, vbl.y, 0, vfl.y);
          abyssGrad.addColorStop(0, "rgba(32, 3, 8, 0.96)");
          abyssGrad.addColorStop(0.5, "rgba(14, 1, 5, 0.98)");
          abyssGrad.addColorStop(1, "rgba(44, 5, 11, 0.96)");
          ctx.beginPath();
          ctx.moveTo(vbl.x, vbl.y);
          ctx.lineTo(vbr.x, vbr.y);
          ctx.lineTo(vfr.x, vfr.y);
          ctx.lineTo(vfl.x, vfl.y);
          ctx.closePath();
          ctx.fillStyle = abyssGrad;
          ctx.fill();

          // Prominent bright neon-red rim around the hole opening
          ctx.save();
          ctx.shadowBlur = 14;
          ctx.shadowColor = "#ff1e42";
          ctx.strokeStyle = "#ff2a4b";
          ctx.lineWidth = 3;
          ctx.beginPath();
          ctx.moveTo(vfl.x, vfl.y);
          ctx.lineTo(vfr.x, vfr.y);
          ctx.moveTo(vbl.x, vbl.y);
          ctx.lineTo(vbr.x, vbr.y);
          ctx.moveTo(vbl.x, vbl.y);
          ctx.lineTo(vfl.x, vfl.y);
          ctx.moveTo(vbr.x, vbr.y);
          ctx.lineTo(vfr.x, vfr.y);
          ctx.stroke();
          ctx.restore();

          // Narrow walkable neon-green bridge deck spanning across the hole
          const lx = b.cx - b.halfWidth;
          const rx = b.cx + b.halfWidth;
          const bfl = project(lx, 0, zA, w, h);
          const bfr = project(rx, 0, zA, w, h);
          const bbl = project(lx, 0, zB, w, h);
          const bbr = project(rx, 0, zB, w, h);

          const deckGrad = ctx.createLinearGradient(0, bbl.y, 0, bfl.y);
          deckGrad.addColorStop(0, "rgba(34, 255, 122, 0.44)");
          deckGrad.addColorStop(0.5, "rgba(74, 222, 128, 0.54)");
          deckGrad.addColorStop(1, "rgba(134, 239, 172, 0.64)");

          ctx.beginPath();
          ctx.moveTo(bbl.x, bbl.y);
          ctx.lineTo(bbr.x, bbr.y);
          ctx.lineTo(bfr.x, bfr.y);
          ctx.lineTo(bfl.x, bfl.y);
          ctx.closePath();
          ctx.fillStyle = deckGrad;
          ctx.fill();

          // Bright neon-green bridge side borders
          ctx.save();
          ctx.shadowBlur = 14;
          ctx.shadowColor = "#22ff7a";
          ctx.strokeStyle = "#4ade80";
          ctx.lineWidth = 3.2;
          ctx.beginPath();
          ctx.moveTo(bbl.x, bbl.y);
          ctx.lineTo(bfl.x, bfl.y);
          ctx.moveTo(bbr.x, bbr.y);
          ctx.lineTo(bfr.x, bfr.y);
          ctx.stroke();
          ctx.restore();
        });

        // Continuous bouncy 3D glass side-rail walls hanging down from the ceiling board (wy = 0 -> +0.26)
        const flTop = project(-1, 0.26, 0, w, h);
        const blTop = project(-1, 0.26, Z_MAX, w, h);
        const frTop = project(1, 0.26, 0, w, h);
        const brTop = project(1, 0.26, Z_MAX, w, h);

        // Left rail wall
        ctx.beginPath();
        ctx.moveTo(bl.x, bl.y);
        ctx.lineTo(fl.x, fl.y);
        ctx.lineTo(flTop.x, flTop.y);
        ctx.lineTo(blTop.x, blTop.y);
        ctx.closePath();
        ctx.fillStyle = `rgba(134, 239, 172, ${(0.14 + leftRailFlash * 0.35).toFixed(2)})`;
        ctx.fill();
        ctx.lineWidth = 2.5;
        ctx.strokeStyle = `rgba(134, 239, 172, ${(0.55 + leftRailFlash * 0.45).toFixed(2)})`;
        ctx.stroke();

        // Right rail wall
        ctx.beginPath();
        ctx.moveTo(br.x, br.y);
        ctx.lineTo(fr.x, fr.y);
        ctx.lineTo(frTop.x, frTop.y);
        ctx.lineTo(brTop.x, brTop.y);
        ctx.closePath();
        ctx.fillStyle = `rgba(212, 140, 98, ${(0.14 + rightRailFlash * 0.35).toFixed(2)})`;
        ctx.fill();
        ctx.strokeStyle = `rgba(212, 140, 98, ${(0.55 + rightRailFlash * 0.45).toFixed(2)})`;
        ctx.stroke();

        // Draw angled walls back-to-front
        const sortedWalls = [...walls].sort((a, b) => (b.z1 + b.z2) - (a.z1 + a.z2));
        sortedWalls.forEach((wall) => {
          if (wall.z2 < 0) return;
          const zA = Math.max(0, wall.z1);
          const zB = Math.max(0, wall.z2);
          const tA = wall.z1 < 0 ? (0 - wall.z1) / (wall.z2 - wall.z1) : 0;
          const xA = wall.x1 + tA * (wall.x2 - wall.x1);

          const b1 = project(xA, 0, zA, w, h);
          const b2 = project(wall.x2, 0, zB, w, h);
          const t1 = project(xA, 0.14, zA, w, h);
          const t2 = project(wall.x2, 0.14, zB, w, h);

          ctx.beginPath();
          ctx.moveTo(b1.x, b1.y);
          ctx.lineTo(b2.x, b2.y);
          ctx.lineTo(t2.x, t2.y);
          ctx.lineTo(t1.x, t1.y);
          ctx.closePath();
          const flash = wall.flash || 0;
          ctx.fillStyle = wall.hue === "#6ba38c"
            ? `rgba(107, 163, 140, ${(0.82 + flash * 0.18).toFixed(2)})`
            : wall.hue === "#d48c62"
              ? `rgba(212, 140, 98, ${(0.84 + flash * 0.16).toFixed(2)})`
              : `rgba(94, 140, 168, ${(0.82 + flash * 0.18).toFixed(2)})`;
          ctx.fill();
          ctx.strokeStyle = `rgba(255, 255, 255, ${(0.72 + flash * 0.28).toFixed(2)})`;
          ctx.lineWidth = 1.8 + flash * 1.5;
          ctx.stroke();

          // Crisp base seam on the board so the wall reads as sitting on top of the surface
          ctx.beginPath();
          ctx.moveTo(b1.x, b1.y);
          ctx.lineTo(b2.x, b2.y);
          ctx.strokeStyle = "rgba(255, 255, 255, 0.9)";
          ctx.lineWidth = 2;
          ctx.stroke();
        });

        // Draw 3rd-person marble + shadow hanging below the ceiling board (supports vertical hop)
        const mShadow = project(marbleX, 0, MARBLE_Z, w, h);
        const mScreen = project(marbleX, -(marbleY - MARBLE_R * 0.95), MARBLE_Z, w, h);
        const rPx = Math.max(12, MARBLE_R * (w * 0.45) * mScreen.scale);
        const shadowScale = Math.max(0.45, 1 + marbleY * 2.2);

        // Contact shadow (hidden when falling into the void)
        if (!fallingOff) {
          ctx.beginPath();
          ctx.ellipse(mShadow.x, mShadow.y + 3, rPx * 1.05 * shadowScale, rPx * 0.42 * shadowScale, 0, 0, Math.PI * 2);
          ctx.fillStyle = `rgba(0, 0, 0, ${(0.45 * shadowScale).toFixed(2)})`;
          ctx.fill();
        }

        // Marble sphere
        const sphereGrad = ctx.createRadialGradient(
          mScreen.x - rPx * 0.32,
          mScreen.y - rPx * 0.35,
          rPx * 0.12,
          mScreen.x,
          mScreen.y,
          rPx
        );
        sphereGrad.addColorStop(0, "#ffffff");
        sphereGrad.addColorStop(0.35, "#86efac");
        sphereGrad.addColorStop(0.75, "#3b6e5c");
        sphereGrad.addColorStop(1, "#0f1e1a");

        ctx.beginPath();
        ctx.arc(mScreen.x, mScreen.y, rPx, 0, Math.PI * 2);
        ctx.fillStyle = sphereGrad;
        ctx.fill();

        // Rolling latitude + lateral meridian bands to show true 3D ball roll
        ctx.save();
        ctx.beginPath();
        ctx.arc(mScreen.x, mScreen.y, rPx, 0, Math.PI * 2);
        ctx.clip();
        const bandY = Math.sin(rollAngle) * rPx * 0.72;
        ctx.beginPath();
        ctx.ellipse(mScreen.x, mScreen.y + bandY, rPx * 0.95, Math.max(2, Math.abs(Math.cos(rollAngle)) * rPx * 0.25), marbleVx * 0.15, 0, Math.PI * 2);
        ctx.strokeStyle = "rgba(212, 140, 98, 0.72)";
        ctx.lineWidth = 2.5;
        ctx.stroke();

        const bandX = Math.sin(rollX) * rPx * 0.72;
        ctx.beginPath();
        ctx.ellipse(mScreen.x + bandX, mScreen.y, Math.max(2, Math.abs(Math.cos(rollX)) * rPx * 0.25), rPx * 0.95, 0, 0, Math.PI * 2);
        ctx.strokeStyle = "rgba(255, 255, 255, 0.42)";
        ctx.lineWidth = 2;
        ctx.stroke();
        ctx.restore();

        if (fallingOff) {
          ctx.save();
          ctx.font = '700 14px "JetBrains Mono", Consolas, monospace';
          ctx.textAlign = "center";
          ctx.fillStyle = "#f87171";
          ctx.fillText("FELL OFF BRIDGE — RESETTING", w * 0.5, h * 0.26);
          ctx.restore();
        }

        // Snake track is invisible by default; toggle with Shift+T, ?debugTrack=1, or window.toggleSnakeTrack()
        if (debugSnakeTrack) {
          ctx.beginPath();
          for (let i = 0; i < SNAKE_WAYPOINTS.length; i++) {
            const wp = SNAKE_WAYPOINTS[i];
            if (i === 0) ctx.moveTo(wp[0] * w, mapSnakeY(wp[1], h));
            else ctx.lineTo(wp[0] * w, mapSnakeY(wp[1], h));
          }
          ctx.closePath();
          ctx.strokeStyle = "rgba(56, 189, 248, 0.45)";
          ctx.lineWidth = 2;
          ctx.stroke();
        }

        // Draw Apple / Power-Up orb on the snake path
        const applePos = sampleSnakePath(apple.u, w, h);
        const appleR = 10 + Math.sin(apple.pulse) * 2;
        ctx.beginPath();
        ctx.arc(applePos.x, applePos.y, appleR + 5, 0, Math.PI * 2);
        ctx.fillStyle = "rgba(250, 204, 21, 0.22)";
        ctx.fill();
        ctx.beginPath();
        ctx.arc(applePos.x, applePos.y, appleR, 0, Math.PI * 2);
        ctx.fillStyle = "#ef4444";
        ctx.fill();
        ctx.strokeStyle = "#fde047";
        ctx.lineWidth = 2;
        ctx.stroke();
        // Little green leaf
        ctx.beginPath();
        ctx.ellipse(applePos.x + 3, applePos.y - appleR, 4, 2.2, -0.5, 0, Math.PI * 2);
        ctx.fillStyle = "#86efac";
        ctx.fill();

        // Draw Rocket Snakes (bigger rockets pointing in direction of travel)
        snakes.forEach((snake) => {
          for (let k = snake.segments.length - 1; k >= 0; k--) {
            const seg = snake.segments[k];
            const pos = sampleSnakePath(snake.headU - k * SEG_SPACING_U, w, h);
            const isHead = k === 0;

            ctx.save();
            ctx.translate(pos.x, pos.y);
            ctx.rotate(pos.angle);

            const len = isHead ? 28 : 24;
            const halfW = isHead ? 7.5 : 6.5;

            // Thruster flame
            ctx.beginPath();
            ctx.moveTo(-len * 0.48, -halfW * 0.45);
            ctx.lineTo(-len * 0.82 - Math.random() * 5, 0);
            ctx.lineTo(-len * 0.48, halfW * 0.45);
            ctx.closePath();
            ctx.fillStyle = "#fde047";
            ctx.fill();

            // Side fins
            ctx.beginPath();
            ctx.moveTo(-len * 0.45, -halfW);
            ctx.lineTo(-len * 0.1, -halfW * 0.55);
            ctx.lineTo(-len * 0.45, 0);
            ctx.lineTo(-len * 0.1, halfW * 0.55);
            ctx.lineTo(-len * 0.45, halfW);
            ctx.closePath();
            ctx.fillStyle = "rgba(255, 255, 255, 0.35)";
            ctx.fill();

            // Rocket body + pointed nose cone
            ctx.beginPath();
            ctx.moveTo(len * 0.58, 0);
            ctx.lineTo(len * 0.12, -halfW);
            ctx.lineTo(-len * 0.46, -halfW * 0.85);
            ctx.lineTo(-len * 0.46, halfW * 0.85);
            ctx.lineTo(len * 0.12, halfW);
            ctx.closePath();
            ctx.fillStyle = seg.color;
            ctx.fill();
            ctx.strokeStyle = isHead ? "#ffffff" : "rgba(255, 255, 255, 0.65)";
            ctx.lineWidth = isHead ? 2 : 1.2;
            ctx.stroke();

            // Cockpit window on head rocket
            if (isHead) {
              ctx.beginPath();
              ctx.arc(len * 0.1, 0, 3.2, 0, Math.PI * 2);
              ctx.fillStyle = "#e0f2fe";
              ctx.fill();
            }

            ctx.restore();
          }
        });

        // Draw downward side-locked bullets
        bullets.forEach((b) => {
          ctx.fillStyle = b.color;
          ctx.fillRect(b.x - 2.5, b.y - 8, 5, 14);
          ctx.fillStyle = "#ffffff";
          ctx.fillRect(b.x - 1.5, b.y + 2, 3, 5);
        });

        // Draw pixel pop particles
        particles.forEach((p) => {
          ctx.globalAlpha = Math.max(0, p.life / 0.35);
          ctx.fillStyle = p.color;
          ctx.fillRect(p.x - 2, p.y - 2, 4, 4);
        });
        ctx.globalAlpha = 1;

        if (levelBannerTimer > 0) {
          const w = canvas.clientWidth;
          const h = canvas.clientHeight;
          const alpha = Math.min(1, levelBannerTimer * 1.4);
          ctx.save();
          ctx.globalAlpha = alpha;
          ctx.font = "700 22px 'JetBrains Mono', ui-monospace, monospace";
          ctx.textAlign = "center";
          ctx.fillStyle = "rgba(8, 13, 24, 0.78)";
          const pillW = 200;
          const pillH = 42;
          const px = w * 0.5 - pillW * 0.5;
          const py = h * 0.16;
          ctx.beginPath();
          ctx.roundRect(px, py, pillW, pillH, 999);
          ctx.fill();
          ctx.strokeStyle = "#86efac";
          ctx.lineWidth = 1.5;
          ctx.stroke();
          ctx.fillStyle = "#86efac";
          ctx.fillText(`LEVEL ${level}`, w * 0.5, py + 28);
          ctx.restore();
        }
      }

      function gameLoop(now) {
        const dt = Math.min(0.05, (now - lastTime) / 1000);
        lastTime = now;
        if (activeInnerApp === "game") {
          updateGame(dt);
          drawGame();
        }
        requestAnimationFrame(gameLoop);
      }

      onResetGameHook = resetGame;
      onResizeGameHook = resizeCanvas;
      resetGame();
      requestAnimationFrame(gameLoop);
    })();

