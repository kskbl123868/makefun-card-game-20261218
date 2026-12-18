// sound.js — tiny WebAudio synth: no audio files, every cue is an oscillator.
// Each suit has its own pitch so a play is recognisable with eyes closed.

let ctx = null;
let muted = false;

export function setMuted(value) { muted = value; }
export function isMuted() { return muted; }

function audio() {
  if (!ctx) {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    ctx = new AC();
  }
  if (ctx.state === "suspended") ctx.resume();
  return ctx;
}

function tone(freq, start, dur, type = "triangle", gain = 0.12) {
  const ac = audio();
  if (!ac || muted) return;
  const osc = ac.createOscillator();
  const amp = ac.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, ac.currentTime + start);
  amp.gain.setValueAtTime(gain, ac.currentTime + start);
  amp.gain.exponentialRampToValueAtTime(0.0001, ac.currentTime + start + dur);
  osc.connect(amp).connect(ac.destination);
  osc.start(ac.currentTime + start);
  osc.stop(ac.currentTime + start + dur + 0.02);
}

const SUIT_PITCH = { ember: 220, tide: 330, stone: 165, gale: 440, star: 554 };

export function playCardSound(suit, resonates) {
  const base = SUIT_PITCH[suit] || 262;
  tone(base, 0, 0.16);
  tone(base * 1.5, 0.07, 0.18);
  if (resonates) { tone(base * 2, 0.14, 0.3, "sine", 0.16); tone(base * 3, 0.2, 0.34, "sine", 0.1); }
}

export function hitSound(big) {
  tone(big ? 72 : 96, 0, 0.22, "sawtooth", big ? 0.2 : 0.12);
  tone(48, 0.02, 0.26, "sine", 0.22);
}

export function healSound() {
  tone(523, 0, 0.2, "sine", 0.1);
  tone(784, 0.1, 0.28, "sine", 0.1);
}

export function dealSound() {
  tone(880, 0, 0.05, "square", 0.03);
  tone(1174, 0.06, 0.05, "square", 0.03);
}

export function turnSound() { tone(392, 0, 0.12, "triangle", 0.08); }

export function winSound() {
  [392, 523, 659, 784, 1046].forEach((f, i) => tone(f, i * 0.13, 0.42, "triangle", 0.14));
}

export function loseSound() {
  [392, 330, 262, 196].forEach((f, i) => tone(f, i * 0.17, 0.44, "triangle", 0.13));
}
