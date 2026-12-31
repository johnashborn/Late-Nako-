// Each sound is a list of notes: [wave, start Hz, end Hz, seconds, volume, delay].
export const SOUNDS = {
  jump: [['triangle', 330, 620, 0.12, 0.25, 0]],
  land: [['sine', 150, 80, 0.07, 0.25, 0]],
  spike: [['sawtooth', 1400, 500, 0.12, 0.16, 0]],
  crumble: [['square', 130, 45, 0.28, 0.14, 0], ['sawtooth', 90, 35, 0.3, 0.12, 0.04]],
  slam: [['sine', 110, 32, 0.35, 0.5, 0], ['square', 70, 30, 0.15, 0.15, 0]],
  door: [['triangle', 900, 1500, 0.09, 0.2, 0], ['triangle', 1200, 1900, 0.09, 0.2, 0.09]],
  death: [['sawtooth', 420, 60, 0.45, 0.24, 0], ['square', 210, 40, 0.4, 0.1, 0.05]],
  clear: [['triangle', 660, 660, 0.09, 0.22, 0], ['triangle', 990, 990, 0.16, 0.22, 0.09]],
  win: [523, 659, 784, 1047, 1319].map((f, i) => ['triangle', f, f, 0.28, 0.26, i * 0.12]),
  gameover: [392, 330, 262, 165].map((f, i) => ['triangle', f, f * 0.97, 0.32, 0.26, i * 0.2]),
};

export function createAudio() {
  let ctx = null;
  return {
    // Browsers only allow sound after a key press, so the operator's start key calls this.
    unlock() {
      try {
        ctx ??= new AudioContext();
        ctx.resume();
      } catch { ctx = null; }
    },
    play(name) {
      if (!ctx) return;
      for (const [wave, from, to, secs, volume, delay] of SOUNDS[name] ?? []) {
        const t = ctx.currentTime + delay, osc = ctx.createOscillator(), gain = ctx.createGain();
        osc.type = wave;
        osc.frequency.setValueAtTime(from, t);
        osc.frequency.exponentialRampToValueAtTime(to, t + secs);
        gain.gain.setValueAtTime(volume, t);
        gain.gain.exponentialRampToValueAtTime(0.001, t + secs);
        osc.connect(gain).connect(ctx.destination);
        osc.start(t);
        osc.stop(t + secs);
      }
    },
  };
}
