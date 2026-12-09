/**
 * Audio Management Module — Parchment-Seal Autoclave
 */
(function (global) {
  "use strict";

  const PSA = (global.PSA = global.PSA || {});

  function createAudioManager() {
    let ctx = null;
    let muted = false;
    let volume = 0.5;
    let noiseBuffer = null;

    function ensureContext() {
      if (muted) return null;
      if (!ctx) {
        const AudioCtx = global.AudioContext || global.webkitAudioContext;
        if (!AudioCtx) return null;
        ctx = new AudioCtx();
      }
      if (ctx.state === "suspended") ctx.resume().catch(function () {});
      if (!noiseBuffer && ctx) {
        const sr = ctx.sampleRate;
        noiseBuffer = ctx.createBuffer(1, sr * 0.5, sr);
        const data = noiseBuffer.getChannelData(0);
        for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
      }
      return ctx;
    }

    function playTone(freq, endFreq, duration, type, gainPeak, delay) {
      const audio = ensureContext();
      if (!audio) return;
      const start = audio.currentTime + (delay || 0);
      const osc = audio.createOscillator();
      const gain = audio.createGain();
      osc.type = type || "triangle";
      osc.frequency.setValueAtTime(freq, start);
      if (endFreq && endFreq !== freq) {
        osc.frequency.exponentialRampToValueAtTime(Math.max(20, endFreq), start + duration);
      }
      gain.gain.setValueAtTime(0.0001, start);
      gain.gain.linearRampToValueAtTime(gainPeak * volume, start + 0.015);
      gain.gain.exponentialRampToValueAtTime(0.0001, start + duration);
      osc.connect(gain);
      gain.connect(audio.destination);
      osc.start(start);
      osc.stop(start + duration + 0.02);
    }

    function playSteamBurst(duration, peak) {
      const audio = ensureContext();
      if (!audio || !noiseBuffer) return;
      const start = audio.currentTime;
      const src = audio.createBufferSource();
      src.buffer = noiseBuffer;
      const filter = audio.createBiquadFilter();
      filter.type = "bandpass";
      filter.frequency.setValueAtTime(1400, start);
      filter.Q.setValueAtTime(1.6, start);
      const gain = audio.createGain();
      gain.gain.setValueAtTime(0.001, start);
      gain.gain.linearRampToValueAtTime((peak || 0.2) * volume, start + 0.03);
      gain.gain.exponentialRampToValueAtTime(0.0001, start + duration);
      src.connect(filter);
      filter.connect(gain);
      gain.connect(audio.destination);
      src.start(start);
      src.stop(start + duration);
    }

    return {
      isMuted: function () { return muted; },
      getVolume: function () { return volume; },
      toggleMute: function () { muted = !muted; return muted; },
      adjustVolume: function (delta) {
        volume = Math.max(0, Math.min(1, Math.round((volume + delta) * 10) / 10));
        if (volume > 0 && muted) muted = false;
        return volume;
      },
      playValve: function () { playTone(170, 95, 0.14, "sawtooth", 0.22, 0); playSteamBurst(0.18, 0.14); },
      playSteam: function () { playSteamBurst(0.28, 0.16); },
      playMirror: function () { playTone(520, 740, 0.09, "triangle", 0.18, 0); playTone(880, 920, 0.08, "sine", 0.12, 0.05); },
      playWarning: function () { playTone(220, 180, 0.22, "square", 0.14, 0); },
      playTraySealed: function () {
        playTone(392, 392, 0.18, "triangle", 0.22, 0);
        playTone(493.88, 493.88, 0.18, "triangle", 0.22, 0.1);
        playTone(587.33, 587.33, 0.35, "sine", 0.25, 0.2);
      },
      playLevelComplete: function () {
        playTone(392, 392, 0.16, "triangle", 0.2, 0);
        playTone(523.25, 523.25, 0.16, "triangle", 0.22, 0.12);
        playTone(659.25, 659.25, 0.2, "triangle", 0.22, 0.24);
        playTone(783.99, 783.99, 0.45, "sine", 0.26, 0.36);
      },
      playFailure: function () {
        playTone(180, 70, 0.45, "sawtooth", 0.25, 0);
        playTone(125, 55, 0.5, "triangle", 0.22, 0.12);
        playSteamBurst(0.35, 0.2);
      }
    };
  }

  PSA.Audio = { createAudioManager: createAudioManager };
})(window);
