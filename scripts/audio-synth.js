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
  let noiseBuffer = null;
  let isPlaying = false;
  let isMuted = false;
  let timerId = null;
  let nextStepTime = 0;
  let stepIndex = 0;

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
    updateUI();
  });

  if (volBtn) {
    volBtn.addEventListener("click", () => {
      ensureAudioContext();
      isMuted = !isMuted;
      masterGain.gain.setTargetAtTime(isMuted ? 0 : 0.28, ctx.currentTime, 0.02);
      updateUI();
    });
  }
})();
