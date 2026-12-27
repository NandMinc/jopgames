// Short sounds for every game, made in the browser so there are no files to load.
import { button, symbol } from './ui.js';

let audio = null;

export const soundOn = () => (localStorage.sound ?? localStorage.hankoSound) !== 'off';

/** A button that turns sound on and off, for all games in this browser. The lobby puts its vote buttons next to it, with the same class. */
export function soundButton(className) {
  const it = button('', () => { localStorage.sound = soundOn() ? 'off' : 'on'; draw(); play('tap'); }, `${className} symbol`);
  it.dataset.sound = '';
  const draw = () => { symbol(it, soundOn() ? 'sound' : 'mute', soundOn() ? 'Turn sound off' : 'Turn sound on'); };
  draw();
  return it;
}

function note(at, frequency, length, { type = 'triangle', volume = 0.12, to = frequency } = {}) {
  const start = audio.currentTime + at;
  const tone = new OscillatorNode(audio, { type, frequency });
  const gain = new GainNode(audio, { gain: volume });
  tone.frequency.exponentialRampToValueAtTime(to, start + length);
  gain.gain.setValueAtTime(volume, start);
  gain.gain.exponentialRampToValueAtTime(0.0001, start + length);
  tone.connect(gain).connect(audio.destination);
  tone.start(start);
  tone.stop(start + length);
}

const SCALE = [0, 2, 4, 7, 9]; // no two of these clash, whatever order they come in

const SOUNDS = {
  tap: () => note(0, 520, 0.05, { volume: 0.05 }),
  turn: () => { note(0, 660, 0.12); note(0.12, 880, 0.2); },
  right: () => { note(0, 784, 0.12); note(0.1, 1047, 0.25); },
  wrong: () => note(0, 220, 0.3, { to: 130 }),
  stamp: () => { note(0, 170, 0.16, { type: 'sine', volume: 0.5, to: 50 }); note(0, 90, 0.08, { type: 'square', volume: 0.06, to: 40 }); },
  /** A pop that climbs a step with each word, and starts again after three octaves. */
  word: (n) => { const step = (n - 1) % 15; const f = 330 * 2 ** ((SCALE[step % 5] + 12 * Math.floor(step / 5)) / 12); note(0, f * 0.6, 0.09, { type: 'sine', volume: 0.25, to: f }); note(0.07, f, 0.22, { type: 'sine', volume: 0.18 }); },
  lost: () => [392, 330, 262].forEach((f, i) => note(i * 0.13, f, 0.2, { type: 'sine', volume: 0.18, to: f * 0.92 })),
  no: () => { note(0, 196, 0.08, { type: 'square', volume: 0.04 }); note(0.11, 196, 0.1, { type: 'square', volume: 0.04 }); },
  tick: () => note(0, 1200, 0.03, { type: 'square', volume: 0.03 }),
  win: () => [523, 659, 784, 1047].forEach((f, i) => note(i * 0.12, f, 0.3)),
};

/** `n` is for sounds that change as a game goes on. `wait` is in seconds, to follow another sound. */
export function play(name, n = 1, wait = 0) {
  if (wait) { setTimeout(play, wait * 1000, name, n); return; }
  if (!soundOn()) return;
  try {
    audio ??= new AudioContext();
    if (audio.state === 'suspended') { audio.resume().catch(() => {}); return; } // no click yet: browsers keep pages quiet until then
    SOUNDS[name](n);
  } catch { /* no sound on this device */ }
}
