// audio.js — every sound is synthesized with WebAudio; no audio files.
// A soft bubble-pop for finds, a low buzz for misses, a glassy ping for
// hints and a little harp arpeggio when a scene is cleared.

let ctx = null;
let enabled = true;

function ensureContext() {
  if (!ctx) {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    ctx = new AC();
  }
  if (ctx.state === 'suspended') ctx.resume();
  return ctx;
}

export function setSoundEnabled(on) {
  enabled = on;
  if (on) ensureContext();
}
export function soundEnabled() { return enabled; }

/** One enveloped oscillator note. */
function tone(freq, { type = 'sine', at = 0, dur = 0.18, gain = 0.16, slideTo = null } = {}) {
  const ac = ensureContext();
  if (!ac || !enabled) return;
  const t0 = ac.currentTime + at;
  const osc = ac.createOscillator();
  const amp = ac.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t0);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t0 + dur);
  amp.gain.setValueAtTime(0.0001, t0);
  amp.gain.exponentialRampToValueAtTime(gain, t0 + 0.015);
  amp.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  osc.connect(amp).connect(ac.destination);
  osc.start(t0);
  osc.stop(t0 + dur + 0.05);
}

/** Rising bubble-pop; pitch climbs with the current streak. */
export function playFound(streak = 1) {
  const base = 520 * Math.pow(1.059, Math.min(streak - 1, 7));
  tone(base, { type: 'sine', dur: 0.16, gain: 0.2, slideTo: base * 1.9 });
  tone(base * 2, { type: 'triangle', at: 0.05, dur: 0.22, gain: 0.12 });
}

/** Dull double-buzz for a wrong guess. */
export function playWrong() {
  tone(160, { type: 'square', dur: 0.14, gain: 0.07, slideTo: 120 });
  tone(140, { type: 'square', at: 0.13, dur: 0.18, gain: 0.07, slideTo: 100 });
}

/** Glassy sonar ping for a hint. */
export function playHint() {
  tone(1320, { type: 'sine', dur: 0.5, gain: 0.12 });
  tone(1980, { type: 'sine', at: 0.02, dur: 0.4, gain: 0.05 });
}

/** Harp arpeggio + sparkle when a scene (or the game) is cleared. */
export function playWin(big = false) {
  const notes = big ? [523, 659, 784, 1047, 1319, 1568] : [523, 659, 784, 1047];
  notes.forEach((f, i) => tone(f, { type: 'triangle', at: i * 0.11, dur: 0.42, gain: 0.16 }));
  tone(2093, { type: 'sine', at: notes.length * 0.11, dur: 0.6, gain: 0.07 });
}

/** Sad descending pair when time runs out. */
export function playTimeout() {
  tone(392, { type: 'triangle', dur: 0.3, gain: 0.14 });
  tone(311, { type: 'triangle', at: 0.24, dur: 0.45, gain: 0.14 });
}

/** Tiny click for buttons and level pills. */
export function playClick() {
  tone(880, { type: 'triangle', dur: 0.07, gain: 0.06 });
}
