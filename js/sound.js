(function (global) {
  "use strict";

  let audioCtx = null;
  let masterGain = null;

  function ensureAudio() {
    if (!global.ArcadeStorage || !global.ArcadeStorage.isSoundEnabled()) return null;
    const Ctx = global.AudioContext || global.webkitAudioContext;
    if (!Ctx) return null;
    if (!audioCtx) {
      try {
        audioCtx = new Ctx();
        masterGain = audioCtx.createGain();
        masterGain.gain.value = 0.7;
        masterGain.connect(audioCtx.destination);
      } catch (_) {
        return null;
      }
    }
    if (audioCtx.state === "suspended" && typeof audioCtx.resume === "function") {
      audioCtx.resume().catch(() => {});
    }
    return audioCtx;
  }

  // Unlock AudioContext immediately on the first user interaction
  function bindAutoUnlock() {
    const unlock = () => {
      ensureAudio();
    };
    ["pointerdown", "keydown", "touchstart"].forEach((evt) => {
      global.addEventListener(evt, unlock, { passive: true });
    });
  }

  function tone(freq, durationSec = 0.08, type = "sine", vol = 0.16, slideTo = null, delaySec = 0) {
    const ctx = ensureAudio();
    if (!ctx || !masterGain) return;
    try {
      const now = ctx.currentTime + delaySec;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, now);
      if (slideTo !== null) {
        osc.frequency.exponentialRampToValueAtTime(Math.max(30, slideTo), now + durationSec);
      }
      gain.gain.setValueAtTime(0.001, now);
      gain.gain.linearRampToValueAtTime(vol, now + 0.01);
      gain.gain.exponentialRampToValueAtTime(0.001, now + durationSec);
      osc.connect(gain);
      gain.connect(masterGain);
      osc.start(now);
      osc.stop(now + durationSec + 0.02);
    } catch (_) {
      // Ignore WebAudio failures in restricted/headless contexts
    }
  }

  bindAutoUnlock();

  global.ArcadeSound = {
    ui: () => tone(520, 0.045, "triangle", 0.1, 440),
    click: () => tone(620, 0.055, "triangle", 0.12, 480),
    flip: () => tone(340, 0.07, "sine", 0.13, 620),
    slide: () => tone(240, 0.06, "triangle", 0.14, 170),
    merge: (val = 4) => {
      const step = Math.min(11, Math.max(1, Math.round(Math.log2(val))));
      const f = 260 * Math.pow(1.12, step);
      tone(f, 0.1, "triangle", 0.17, f * 1.25);
    },
    match: () => {
      tone(587, 0.09, "sine", 0.16, 659, 0);
      tone(880, 0.14, "sine", 0.18, 987, 0.07);
    },
    pad: (idx) => tone([329.6, 392.0, 493.9, 587.3][idx % 4], 0.18, "sine", 0.18),
    flag: () => tone(740, 0.06, "square", 0.08, 880),
    switchClick: (on) => tone(on ? 680 : 410, 0.065, "triangle", 0.13, on ? 820 : 320),
    bonk: () => {
      tone(220, 0.09, "triangle", 0.22, 540, 0);
      tone(540, 0.08, "sine", 0.15, 720, 0.05);
    },
    oops: () => {
      tone(300, 0.14, "sawtooth", 0.13, 140, 0);
      tone(210, 0.18, "sawtooth", 0.13, 110, 0.09);
    },
    bounce: (combo = 1) => tone(380 + Math.min(6, combo) * 55, 0.06, "square", 0.1, 460),
    flap: () => tone(240, 0.09, "sine", 0.14, 480),
    score: () => {
      tone(880, 0.06, "sine", 0.15, null, 0);
      tone(1174, 0.12, "sine", 0.16, null, 0.05);
    },
    boom: () => {
      tone(150, 0.26, "sawtooth", 0.22, 42, 0);
      tone(95, 0.3, "square", 0.15, 34, 0.04);
    },
    win: () => {
      [523.25, 659.25, 783.99, 1046.5].forEach((f, i) => {
        tone(f, 0.16, "triangle", 0.18, null, i * 0.085);
      });
    },
    fail: () => {
      [349.2, 311.1, 277.2, 220].forEach((f, i) => {
        tone(f, 0.17, "sawtooth", 0.11, null, i * 0.11);
      });
    },
  };
})(window);
