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
  let timerId = null;
  let pulseRafId = 0;
  let lastSlabTickMs = 0;
  let nextStepTime = 0;
  let stepIndex = 0;

  const SLAB_TICK_COOLDOWN_MS = 75;
  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
  const PENTATONIC_RATIOS = [1, 1.125, 1.25, 1.5, 1.667, 2, 2.25, 2.5];

  const BPM = 104;
  const STEP_SEC = 60 / BPM / 4; // 16th note (~0.144s)

  // Original 4-bar neoclassical synthwave progression in A minor (Am -> E -> F -> G)
  // Alternating neighbor-tone motifs + cascading arpeggios inspired by classical minor-key phrasing
  const PROGRESSION = [
    {
      bass: 33, // A1
      pad: [45, 52, 57, 60],
      arp: [57, 64, 69, 72, 76, 72, 69, 64, 60, 64, 69, 72, 74, 72, 69, 64]
    },
    {
      bass: 40, // E2
      pad: [40, 47, 52, 56],
      arp: [64, 68, 71, 76, 74, 71, 68, 64, 60, 64, 68, 71, 72, 71, 69, 68]
    },
    {
      bass: 29, // F1
      pad: [41, 48, 53, 57],
      arp: [65, 69, 72, 77, 76, 72, 69, 65, 64, 67, 72, 76, 74, 72, 71, 69]
    },
    {
      bass: 31, // G1
      pad: [43, 50, 55, 59],
      arp: [67, 71, 74, 79, 77, 74, 71, 67, 76, 74, 72, 71, 69, 67, 64, 68]
    }
  ];

  function midiToHz(midi) {
    return 440 * Math.pow(2, (midi - 69) / 12);
  }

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

    // Pre-generate 0.5s white noise buffer for snare & hi-hats
    const length = Math.floor(ctx.sampleRate * 0.5);
    noiseBuffer = ctx.createBuffer(1, length, ctx.sampleRate);
    const data = noiseBuffer.getChannelData(0);
    for (let i = 0; i < length; i++) {
      data[i] = Math.random() * 2 - 1;
    }
  }

  function triggerBass(time, midi) {
    const freq = midiToHz(midi);
    const osc1 = ctx.createOscillator();
    const osc2 = ctx.createOscillator();
    const filter = ctx.createBiquadFilter();
    const gain = ctx.createGain();

    osc1.type = "sawtooth";
    osc2.type = "sawtooth";
    osc1.frequency.setValueAtTime(freq, time);
    osc2.frequency.setValueAtTime(freq * 1.004, time); // slight analog detune

    filter.type = "lowpass";
    filter.Q.value = 3.0;
    filter.frequency.setValueAtTime(380, time);
    filter.frequency.exponentialRampToValueAtTime(95, time + STEP_SEC * 0.85);

    gain.gain.setValueAtTime(0.001, time);
    gain.gain.linearRampToValueAtTime(0.22, time + 0.008);
    gain.gain.exponentialRampToValueAtTime(0.001, time + STEP_SEC * 0.95);

    osc1.connect(filter);
    osc2.connect(filter);
    filter.connect(gain);
    gain.connect(masterGain);

    osc1.start(time);
    osc2.start(time);
    osc1.stop(time + STEP_SEC);
    osc2.stop(time + STEP_SEC);
  }

  function triggerPad(time, notes) {
    const dur = STEP_SEC * 15.5;
    const filter = ctx.createBiquadFilter();
    filter.type = "lowpass";
    filter.frequency.setValueAtTime(900, time);

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.001, time);
    gain.gain.linearRampToValueAtTime(0.11, time + 0.35);
    gain.gain.setValueAtTime(0.1, time + dur - 0.35);
    gain.gain.exponentialRampToValueAtTime(0.001, time + dur);

    filter.connect(gain);
    gain.connect(masterGain);

    notes.forEach((midi, idx) => {
      const osc = ctx.createOscillator();
      osc.type = idx % 2 === 0 ? "sawtooth" : "triangle";
      osc.frequency.setValueAtTime(midiToHz(midi), time);
      osc.detune.setValueAtTime((idx - 1.5) * 6, time);
      osc.connect(filter);
      osc.start(time);
      osc.stop(time + dur + 0.02);
    });
  }

  function triggerArp(time, midi, stepInBar) {
    const freq = midiToHz(midi);
    const osc1 = ctx.createOscillator();
    const osc2 = ctx.createOscillator();
    const filter = ctx.createBiquadFilter();
    const gain = ctx.createGain();

    // Warm brassy synth-horn blend (detuned saw + triangle)
    osc1.type = "sawtooth";
    osc2.type = "triangle";
    osc1.frequency.setValueAtTime(freq, time);
    osc2.frequency.setValueAtTime(freq * 1.003, time);

    // Expressive dynamics: accent downbeats and swell filter on ascending phrases
    const accent = stepInBar % 4 === 0 ? 1.25 : (stepInBar % 2 === 0 ? 1.0 : 0.78);
    const cutoffPeak = 1350 + accent * 650;

    filter.type = "lowpass";
    filter.Q.value = 2.6;
    filter.frequency.setValueAtTime(500, time);
    filter.frequency.linearRampToValueAtTime(cutoffPeak, time + 0.025);
    filter.frequency.exponentialRampToValueAtTime(480, time + STEP_SEC * 1.35);

    gain.gain.setValueAtTime(0.001, time);
    gain.gain.linearRampToValueAtTime(0.11 * accent, time + 0.018);
    gain.gain.exponentialRampToValueAtTime(0.001, time + STEP_SEC * 1.35);

    osc1.connect(filter);
    osc2.connect(filter);
    filter.connect(gain);
    gain.connect(masterGain);
    osc1.start(time);
    osc2.start(time);
    osc1.stop(time + STEP_SEC * 1.4);
    osc2.stop(time + STEP_SEC * 1.4);
  }

  function triggerKick(time) {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = "sine";
    osc.frequency.setValueAtTime(135, time);
    osc.frequency.exponentialRampToValueAtTime(42, time + 0.11);

    gain.gain.setValueAtTime(0.7, time);
    gain.gain.exponentialRampToValueAtTime(0.001, time + 0.22);

    osc.connect(gain);
    gain.connect(masterGain);
    osc.start(time);
    osc.stop(time + 0.24);
  }

  function triggerSnare(time) {
    const src = ctx.createBufferSource();
    src.buffer = noiseBuffer;
    const filter = ctx.createBiquadFilter();
    filter.type = "bandpass";
    filter.frequency.setValueAtTime(1750, time);
    filter.Q.value = 0.8;

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.32, time);
    gain.gain.exponentialRampToValueAtTime(0.001, time + 0.19); // 80s gated snare

    src.connect(filter);
    filter.connect(gain);
    gain.connect(masterGain);
    src.start(time);
    src.stop(time + 0.2);
  }

  function triggerHat(time) {
    const src = ctx.createBufferSource();
    src.buffer = noiseBuffer;
    const filter = ctx.createBiquadFilter();
    filter.type = "highpass";
    filter.frequency.setValueAtTime(6500, time);

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.08, time);
    gain.gain.exponentialRampToValueAtTime(0.001, time + 0.045);

    src.connect(filter);
    filter.connect(gain);
    gain.connect(masterGain);
    src.start(time);
    src.stop(time + 0.05);
  }

  function scheduleStep(step, time) {
    const bar = Math.floor(step / 16) % PROGRESSION.length;
    const stepInBar = step % 16;
    const chord = PROGRESSION[bar];

    // Pad chord on beat 1 of each bar
    if (stepInBar === 0) triggerPad(time, chord.pad);

    // Driving 8th-note bassline
    if (stepInBar % 2 === 0) triggerBass(time, chord.bass);

    // 16th-note neoclassical synth-horn motif
    triggerArp(time, chord.arp[stepInBar % chord.arp.length], stepInBar);

    // 80s drum machine pattern: kick on 1 & 3, gated snare on 2 & 4, offbeat hats
    if (stepInBar === 0 || stepInBar === 8) triggerKick(time);
    if (stepInBar === 4 || stepInBar === 12) triggerSnare(time);
    if (stepInBar % 2 === 1) triggerHat(time);
  }

  function scheduler() {
    while (nextStepTime < ctx.currentTime + 0.1) {
      scheduleStep(stepIndex, nextStepTime);
      nextStepTime += STEP_SEC;
      stepIndex += 1;
    }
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
    if (!isFoleyAllowed()) return;
    const now = ctx.currentTime;
    const ratio = PENTATONIC_RATIOS[index % PENTATONIC_RATIOS.length];
    const octave = index >= PENTATONIC_RATIOS.length ? 1.189 : 1;
    const baseFreq = 880 * ratio * octave;

    const osc1 = ctx.createOscillator();
    const g1 = ctx.createGain();
    osc1.type = "sine";
    osc1.frequency.setValueAtTime(baseFreq, now);
    g1.gain.setValueAtTime(0.0001, now);
    g1.gain.linearRampToValueAtTime(0.055, now + 0.004);
    g1.gain.exponentialRampToValueAtTime(0.0001, now + 0.095);
    osc1.connect(g1);
    g1.connect(ctx.destination);

    const osc2 = ctx.createOscillator();
    const g2 = ctx.createGain();
    osc2.type = "triangle";
    osc2.frequency.setValueAtTime(baseFreq * 2.756, now); // glass partial
    g2.gain.setValueAtTime(0.0001, now);
    g2.gain.linearRampToValueAtTime(0.022, now + 0.003);
    g2.gain.exponentialRampToValueAtTime(0.0001, now + 0.065);
    osc2.connect(g2);
    g2.connect(ctx.destination);

    osc1.onended = () => { osc1.disconnect(); g1.disconnect(); };
    osc2.onended = () => { osc2.disconnect(); g2.disconnect(); };
    osc1.start(now);
    osc2.start(now);
    osc1.stop(now + 0.15);
    osc2.stop(now + 0.15);
  }

  function playSlabTick() {
    if (!isFoleyAllowed()) return;
    const perfNow = performance.now();
    if (perfNow - lastSlabTickMs < SLAB_TICK_COOLDOWN_MS) return;
    lastSlabTickMs = perfNow;

    const now = ctx.currentTime;
    const osc1 = ctx.createOscillator();
    const g1 = ctx.createGain();
    osc1.type = "triangle";
    osc1.frequency.setValueAtTime(520, now);
    g1.gain.setValueAtTime(0.0001, now);
    g1.gain.linearRampToValueAtTime(0.032, now + 0.003);
    g1.gain.exponentialRampToValueAtTime(0.0001, now + 0.065);
    osc1.connect(g1);
    g1.connect(ctx.destination);

    const osc2 = ctx.createOscillator();
    const g2 = ctx.createGain();
    osc2.type = "sine";
    osc2.frequency.setValueAtTime(1433, now);
    g2.gain.setValueAtTime(0.0001, now);
    g2.gain.linearRampToValueAtTime(0.012, now + 0.002);
    g2.gain.exponentialRampToValueAtTime(0.0001, now + 0.045);
    osc2.connect(g2);
    g2.connect(ctx.destination);

    osc1.onended = () => { osc1.disconnect(); g1.disconnect(); };
    osc2.onended = () => { osc2.disconnect(); g2.disconnect(); };
    osc1.start(now);
    osc2.start(now);
    osc1.stop(now + 0.15);
    osc2.stop(now + 0.15);
  }

  playBtn.addEventListener("click", async () => {
    ensureAudioContext();
    if (isPlaying) {
      clearInterval(timerId);
      timerId = null;
      await ctx.suspend();
      isPlaying = false;
    } else {
      await ctx.resume();
      nextStepTime = ctx.currentTime + 0.04;
      timerId = setInterval(scheduler, 25);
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
