// Short sounds, made in the browser so there are no files to load.
let audio = null;

export const soundOn = () => localStorage.hankoSound !== 'off';
export const setSound = (on) => { localStorage.hankoSound = on ? 'on' : 'off'; };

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

const SOUNDS = {
  tap: () => note(0, 520, 0.05, { volume: 0.05 }),
  turn: () => { note(0, 660, 0.12); note(0.12, 880, 0.2); },
  right: () => { note(0, 784, 0.12); note(0.1, 1047, 0.25); },
  wrong: () => note(0, 220, 0.3, { to: 130 }),
  stamp: () => { note(0, 170, 0.16, { type: 'sine', volume: 0.5, to: 50 }); note(0, 90, 0.08, { type: 'square', volume: 0.06, to: 40 }); },
  win: () => [523, 659, 784, 1047].forEach((f, i) => note(i * 0.12, f, 0.3)),
};

export function play(name) {
  if (!soundOn()) return;
  try {
    audio ??= new AudioContext();
    if (audio.state === 'suspended') { audio.resume().catch(() => {}); return; } // no click yet: browsers keep pages quiet until then
    SOUNDS[name]();
  } catch { /* no sound on this device */ }
}
