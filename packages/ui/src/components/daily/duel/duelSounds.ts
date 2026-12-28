/**
 * The duel's sounds, synthesized on the spot so there are no files to load.
 * Browsers only let them play after a tap or a key on the page.
 */
import type { DuelCard } from "#@/components/daily/duel/useWordSearchDuel";

export type DuelSound =
  | DuelCard
  | "deal"
  | "found"
  | "blocked"
  | "tick"
  | "go"
  | "won"
  | "lost";

/** frequency, end frequency, start, length (seconds), wave. */
type Note = [number, number, number, number, OscillatorType?];

const SOUNDS: Record<DuelSound, Note[]> = {
  deal: [[520, 880, 0, 0.09, "triangle"]],
  found: [
    [660, 660, 0, 0.1],
    [990, 990, 0.09, 0.18],
  ],
  fog: [[320, 90, 0, 0.7, "sawtooth"]],
  hint: [
    [880, 880, 0, 0.08],
    [1320, 1320, 0.08, 0.2],
  ],
  freeze: [
    [1800, 1200, 0, 0.12, "triangle"],
    [1500, 800, 0.1, 0.15, "triangle"],
    [1100, 300, 0.22, 0.35, "triangle"],
  ],
  blank: [
    [400, 400, 0, 0.07, "square"],
    [300, 300, 0.1, 0.07, "square"],
    [200, 200, 0.2, 0.2, "square"],
  ],
  shield: [
    [220, 440, 0, 0.25, "triangle"],
    [660, 660, 0.12, 0.3],
  ],
  shuffle: [
    [300, 900, 0, 0.12, "square"],
    [900, 300, 0.12, 0.12, "square"],
    [300, 1200, 0.24, 0.25, "square"],
  ],
  antidote: [
    [440, 880, 0, 0.18],
    [880, 1320, 0.16, 0.22],
  ],
  compass: [
    [700, 700, 0, 0.07],
    [1400, 1400, 0.14, 0.25],
  ],
  spin: [
    [200, 800, 0, 0.3, "triangle"],
    [800, 200, 0.3, 0.3, "triangle"],
  ],
  mirror: [
    [1500, 1500, 0, 0.1, "triangle"],
    [1000, 2000, 0.1, 0.3],
  ],
  blocked: [
    [180, 120, 0, 0.25, "square"],
    [720, 720, 0.05, 0.2, "triangle"],
  ],
  tick: [[600, 600, 0, 0.08]],
  go: [[900, 900, 0, 0.3]],
  won: [
    [523, 523, 0, 0.14],
    [659, 659, 0.13, 0.14],
    [784, 784, 0.26, 0.14],
    [1047, 1047, 0.39, 0.4],
  ],
  lost: [
    [392, 370, 0, 0.25, "triangle"],
    [330, 310, 0.24, 0.25, "triangle"],
    [262, 196, 0.48, 0.5, "triangle"],
  ],
};

const STORAGE_KEY = "gn-duel-sound";
let context: AudioContext | undefined;

export const isDuelSoundOn = () =>
  typeof localStorage === "undefined" ||
  localStorage.getItem(STORAGE_KEY) !== "off";

export const setDuelSound = (on: boolean) =>
  localStorage.setItem(STORAGE_KEY, on ? "on" : "off");

export const playDuelSound = (sound: DuelSound) => {
  if (typeof window === "undefined" || !window.AudioContext) return;
  if (!isDuelSoundOn()) return;
  context ??= new window.AudioContext();
  void context.resume();
  for (const [from, to, start, length, wave = "sine"] of SOUNDS[sound]) {
    const at = context.currentTime + start;
    const oscillator = context.createOscillator();
    const gain = context.createGain();
    oscillator.type = wave;
    oscillator.frequency.setValueAtTime(from, at);
    oscillator.frequency.exponentialRampToValueAtTime(to, at + length);
    gain.gain.setValueAtTime(wave === "sine" ? 0.14 : 0.07, at);
    gain.gain.exponentialRampToValueAtTime(0.001, at + length);
    oscillator.connect(gain).connect(context.destination);
    oscillator.start(at);
    oscillator.stop(at + length);
  }
};
