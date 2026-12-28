// ============================================================================
// WEB AUDIO API SYNTHWAVE ENGINE (100% PROCEDURAL — ZERO AUDIO FILES)
// Emulates 80s analog hardware (bass, Juno pad, 16th arp, kick/snare/hat)
// using pure oscillators, noise buffers, BiquadFilterNode, and lookahead timing.
// ============================================================================
(function initSynthwavePlayer() {
  const playBtn = document.getElementById("synthPlayBtn");
  const volBtn = document.getElementById("synthVolBtn");
  if (!playBtn) return;

  let ctx = null;
  let masterGain = null;
  let analyser = null;
  let freqData = null;
  let noiseBuffer = null;
  let isPlaying = false;
  let isMuted = false;
  let windStarted = false;
  let pulseRafId = 0;
  let lastSlabTickMs = 0;

  const SLAB_TICK_COOLDOWN_MS = 75;
  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");

  function ensureAudioContext() {
    if (ctx) return;
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    ctx = new AudioCtx();

    masterGain = ctx.createGain();
    masterGain.gain.value = 0.28;
    masterGain.connect(ctx.destination);

    // Parallel AnalyserNode tap for tray LED glow (does not alter audible signal)
    analyser = ctx.createAnalyser();
    analyser.fftSize = 256;
    analyser.smoothingTimeConstant = 0.8;
    masterGain.connect(analyser);
    freqData = new Uint8Array(analyser.frequencyBinCount);

    // Pre-generate 2.0s soft pink-ish noise buffer (wind + dry detent clicks)
    const length = Math.floor(ctx.sampleRate * 2.0);
    noiseBuffer = ctx.createBuffer(1, length, ctx.sampleRate);
    const data = noiseBuffer.getChannelData(0);
    let b0 = 0, b1 = 0, b2 = 0;
    for (let i = 0; i < length; i++) {
      const white = Math.random() * 2 - 1;
      b0 = 0.997 * b0 + white * 0.029;
      b1 = 0.985 * b1 + white * 0.032;
      b2 = 0.950 * b2 + white * 0.048;
      data[i] = Math.max(-1, Math.min(1, (b0 + b1 + b2 + white * 0.12) * 0.9));
    }
  }

  function startWindBed() {
    if (windStarted || !ctx || !noiseBuffer) return;
    windStarted = true;

    // 1. Continuous drifting wind layer (two gentle bandpass gusts with slow LFOs)
    const gusts = [
      { baseHz: 320, depthHz: 190, q: 1.1, lfoHz: 0.085, gain: 0.34, phase: 0 },
      { baseHz: 610, depthHz: 260, q: 1.5, lfoHz: 0.055, gain: 0.16, phase: 1.7 }
    ];
    gusts.forEach((g) => {
      const src = ctx.createBufferSource();
      src.buffer = noiseBuffer;
      src.loop = true;

      const bp = ctx.createBiquadFilter();
      bp.type = "bandpass";
      bp.frequency.value = g.baseHz;
      bp.Q.value = g.q;

      const lfo = ctx.createOscillator();
      lfo.type = "sine";
      lfo.frequency.value = g.lfoHz;
      const lfoGain = ctx.createGain();
      lfoGain.gain.value = g.depthHz;
      lfo.connect(lfoGain);
      lfoGain.connect(bp.frequency);

      const amp = ctx.createGain();
      amp.gain.value = g.gain;
      const ampLfo = ctx.createOscillator();
      ampLfo.type = "sine";
      ampLfo.frequency.value = g.lfoHz * 0.67;
      const ampLfoGain = ctx.createGain();
      ampLfoGain.gain.value = g.gain * 0.45;
      ampLfo.connect(ampLfoGain);
      ampLfoGain.connect(amp.gain);

      src.connect(bp);
      bp.connect(amp);
      amp.connect(masterGain);

      const offset = (g.phase % 1.5) + 0.1;
      src.start(ctx.currentTime, offset);
      lfo.start();
      ampLfo.start();
    });

    // 2. Soft open-fifth air pad (calm, non-tense, zero discrete hits)
    const droneFilter = ctx.createBiquadFilter();
    droneFilter.type = "lowpass";
    droneFilter.frequency.value = 380;
    const droneGain = ctx.createGain();
    droneGain.gain.value = 0.085;
    droneFilter.connect(droneGain);
    droneGain.connect(masterGain);

    // Open A sus2/5th voicing (A2, E3, B3) — neutral, spacious, no minor dread
    [110, 164.81, 246.94].forEach((freq, i) => {
      const osc = ctx.createOscillator();
      osc.type = i === 0 ? "sine" : "triangle";
      osc.frequency.value = freq;
      osc.detune.value = (i - 1) * 3.5;

      const voiceGain = ctx.createGain();
      voiceGain.gain.value = i === 0 ? 0.55 : 0.25;
      const breath = ctx.createOscillator();
      breath.type = "sine";
      breath.frequency.value = 0.04 + i * 0.017;
      const breathDepth = ctx.createGain();
      breathDepth.gain.value = i === 0 ? 0.2 : 0.14;
      breath.connect(breathDepth);
      breathDepth.connect(voiceGain.gain);

      osc.connect(voiceGain);
      voiceGain.connect(droneFilter);
      osc.start();
      breath.start();
    });
  }

  function updateUI() {
    const iconEl = playBtn.querySelector(".synth-icon");
    const labelEl = playBtn.querySelector(".synth-label");
    if (iconEl && labelEl) {
      iconEl.textContent = isPlaying ? "♫" : "♪";
      labelEl.textContent = isPlaying ? " Pause" : " Synth";
    } else {
      playBtn.textContent = isPlaying ? "❚❚ Synth" : "▶ Synth";
    }
    playBtn.classList.toggle("is-playing", isPlaying);
    playBtn.setAttribute("aria-pressed", isPlaying ? "true" : "false");
    if (volBtn) {
      volBtn.textContent = isMuted ? "🔇" : "🔊";
      volBtn.title = isMuted ? "Unmute synth" : "Mute synth";
    }
  }

  function stopPulseLoop() {
    if (pulseRafId) {
      window.cancelAnimationFrame(pulseRafId);
      pulseRafId = 0;
    }
    document.documentElement.style.setProperty("--synth-pulse", "0");
  }

  function tickPulseLoop() {
    if (!analyser || !freqData || !isPlaying || isMuted || document.hidden || reducedMotion.matches) {
      stopPulseLoop();
      return;
    }
    analyser.getByteFrequencyData(freqData);
    // Low/mid-band energy (bins 0..23) normalized to 0.0-1.0
    let sum = 0;
    const bins = Math.min(24, freqData.length);
    for (let i = 0; i < bins; i++) sum += freqData[i];
    const energy = Math.min(1, sum / (bins * 255));
    document.documentElement.style.setProperty("--synth-pulse", energy.toFixed(3));
    pulseRafId = window.requestAnimationFrame(tickPulseLoop);
  }

  function syncPulseLoop() {
    if (isPlaying && !isMuted && !document.hidden && !reducedMotion.matches) {
      if (!pulseRafId) pulseRafId = window.requestAnimationFrame(tickPulseLoop);
    } else {
      stopPulseLoop();
    }
  }

  function isFoleyAllowed() {
    return Boolean(ctx && isPlaying && !isMuted && ctx.state === "running");
  }

  function playGlassClink(index) {
    if (!isFoleyAllowed() || !noiseBuffer) return;
    const now = ctx.currentTime;
    const centerHz = 1850 + (index % 8) * 65;

    // Dry precision detent click (filtered noise impulse, zero pitch sweep)
    const src = ctx.createBufferSource();
    src.buffer = noiseBuffer;
    const bp = ctx.createBiquadFilter();
    bp.type = "bandpass";
    bp.frequency.setValueAtTime(centerHz, now);
    bp.Q.value = 2.8;
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(0.075, now + 0.001);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.016);

    src.connect(bp);
    bp.connect(gain);
    gain.connect(ctx.destination);
    src.onended = () => { src.disconnect(); bp.disconnect(); gain.disconnect(); };
    src.start(now);
    src.stop(now + 0.025);
  }

  function playSlabTick() {
    if (!isFoleyAllowed() || !noiseBuffer) return;
    const perfNow = performance.now();
    if (perfNow - lastSlabTickMs < SLAB_TICK_COOLDOWN_MS) return;
    lastSlabTickMs = perfNow;

    const now = ctx.currentTime;
    const src = ctx.createBufferSource();
    src.buffer = noiseBuffer;
    const bp = ctx.createBiquadFilter();
    bp.type = "bandpass";
    bp.frequency.setValueAtTime(1400, now);
    bp.Q.value = 3.2;
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(0.055, now + 0.001);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.011);

    src.connect(bp);
    bp.connect(gain);
    gain.connect(ctx.destination);
    src.onended = () => { src.disconnect(); bp.disconnect(); gain.disconnect(); };
    src.start(now);
    src.stop(now + 0.02);
  }

  playBtn.addEventListener("click", async () => {
    ensureAudioContext();
    startWindBed();
    if (isPlaying) {
      await ctx.suspend();
      isPlaying = false;
    } else {
      await ctx.resume();
      isPlaying = true;
    }
    syncPulseLoop();
    updateUI();
  });

  if (volBtn) {
    volBtn.addEventListener("click", () => {
      ensureAudioContext();
      isMuted = !isMuted;
      masterGain.gain.setTargetAtTime(isMuted ? 0 : 0.28, ctx.currentTime, 0.02);
      syncPulseLoop();
      updateUI();
    });
  }

  document.addEventListener("visibilitychange", syncPulseLoop);
  if (typeof reducedMotion.addEventListener === "function") {
    reducedMotion.addEventListener("change", syncPulseLoop);
  }

  // Synthesized glass-clink foley on marble clicks (strictly muted until audio enabled)
  const orbs = Array.from(document.querySelectorAll(".marble-orb"));
  orbs.forEach((orb, idx) => {
    orb.addEventListener("click", () => playGlassClink(idx));
  });

  // Softer glass tick when the active front slab changes (arrow buttons, drag, wheel, keys)
  const wheelStage = document.getElementById("wheelStage");
  if (wheelStage) {
    let lastFront = wheelStage.querySelector(".glass-slab.is-front");
    const slabObserver = new MutationObserver(() => {
      const current = wheelStage.querySelector(".glass-slab.is-front");
      if (current && current !== lastFront) {
        lastFront = current;
        playSlabTick();
      }
    });
    slabObserver.observe(wheelStage, { subtree: true, attributes: true, attributeFilter: ["class"] });
  }
})();
