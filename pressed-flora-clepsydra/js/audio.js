/**
 * Audio Management Module — Pressed-Flora Clepsydra
 * Procedural Web Audio API synthesizer for water drips, glass vessels,
 * valve clicks, gate groans, footsteps, sentry breathing, and alerts.
 */
(function (global) {
  "use strict";

  const PFC = (global.PFC = global.PFC || {});

  function createAudioManager() {
    let ctx = null;
    let muted = false;
    let volume = 0.45;

    function ensureContext() {
      if (muted) return null;
      if (!ctx) {
        const AudioCtx = global.AudioContext || global.webkitAudioContext;
        if (!AudioCtx) return null;
        ctx = new AudioCtx();
      }
      if (ctx.state === "suspended") ctx.resume().catch(function () {});
      return ctx;
    }

    function playTone(freq, endFreq, duration, type, gainPeak, delay) {
      const audio = ensureContext();
      if (!audio) return;
      const start = audio.currentTime + (delay || 0);
      const osc = audio.createOscillator();
      const gain = audio.createGain();
      osc.type = type || "sine";
      osc.frequency.setValueAtTime(freq, start);
      if (endFreq && endFreq !== freq) {
        osc.frequency.exponentialRampToValueAtTime(Math.max(20, endFreq), start + duration);
      }
      gain.gain.setValueAtTime(0.0001, start);
      gain.gain.linearRampToValueAtTime((gainPeak || 0.2) * volume, start + 0.015);
      gain.gain.exponentialRampToValueAtTime(0.0001, start + duration);
      osc.connect(gain);
      gain.connect(audio.destination);
      osc.start(start);
      osc.stop(start + duration + 0.02);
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
      playDrip: function () {
        playTone(680, 1080, 0.09, "sine", 0.14, 0);
      },
      playGlassTap: function () {
        playTone(980, 920, 0.12, "sine", 0.16, 0);
      },
      playValve: function () {
        playTone(210, 140, 0.11, "triangle", 0.18, 0);
      },
      playGateOpen: function () {
        playTone(130, 85, 0.38, "sawtooth", 0.18, 0);
        playTone(392, 523.25, 0.25, "sine", 0.16, 0.15);
      },
      playFootstep: function () {
        playTone(95, 65, 0.06, "triangle", 0.08, 0);
      },
      playSentryBreath: function () {
        playTone(110, 92, 0.35, "sine", 0.07, 0);
      },
      playWarning: function () {
        playTone(260, 195, 0.22, "sawtooth", 0.18, 0);
      },
      playVictory: function () {
        playTone(392, 392, 0.15, "sine", 0.2, 0);
        playTone(493.88, 493.88, 0.15, "sine", 0.2, 0.12);
        playTone(587.33, 587.33, 0.35, "triangle", 0.24, 0.24);
      },
      playFailure: function () {
        playTone(170, 62, 0.45, "sawtooth", 0.25, 0);
        playTone(120, 50, 0.5, "triangle", 0.2, 0.12);
      }
    };
  }

  PFC.Audio = { createAudioManager: createAudioManager };
})(window);
