/**
 * Audio Management Module — Tidepool-Eddy Hypsometer
 */
(function (global) {
  "use strict";

  const TEH = (global.TEH = global.TEH || {});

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
      playHeat: function () { playTone(210, 320, 0.14, "triangle", 0.16, 0); },
      playBoil: function () { playTone(520, 680, 0.12, "sine", 0.12, 0); },
      playSteam: function () { playTone(880, 440, 0.15, "triangle", 0.1, 0); },
      playSuccess: function () {
        playTone(440, 440, 0.12, "triangle", 0.2, 0);
        playTone(554.37, 554.37, 0.12, "triangle", 0.2, 0.08);
        playTone(659.25, 880, 0.24, "sine", 0.24, 0.16);
      },
      playCombo: function () {
        playTone(587.33, 880, 0.16, "sine", 0.22, 0);
        playTone(880, 1174.66, 0.22, "sine", 0.22, 0.1);
      },
      playError: function () { playTone(190, 110, 0.26, "sawtooth", 0.22, 0); },
      playEddyWarning: function () { playTone(280, 220, 0.2, "square", 0.14, 0); },
      playVictory: function () {
        playTone(523.25, 523.25, 0.14, "triangle", 0.2, 0);
        playTone(659.25, 659.25, 0.14, "triangle", 0.2, 0.11);
        playTone(783.99, 1046.5, 0.35, "sine", 0.25, 0.22);
      },
      playGameOver: function () {
        playTone(200, 75, 0.4, "sawtooth", 0.24, 0);
        playTone(130, 55, 0.45, "triangle", 0.2, 0.15);
      }
    };
  }

  TEH.Audio = { createAudioManager: createAudioManager };
})(window);
