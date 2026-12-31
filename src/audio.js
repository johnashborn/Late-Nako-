import { SONGS, notesAt, stepSeconds, hz } from './music.js';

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
  screech: [['sawtooth', 1500, 2300, 0.1, 0.1, 0], ['sawtooth', 2200, 1300, 0.16, 0.1, 0.1]],
  swoop: [['triangle', 1300, 260, 0.4, 0.22, 0], ['sawtooth', 700, 160, 0.35, 0.05, 0]],
  rumble: [['square', 62, 40, 0.5, 0.12, 0], ['sine', 80, 45, 0.55, 0.32, 0]],
  smash: [['square', 190, 40, 0.22, 0.16, 0], ['sine', 95, 30, 0.35, 0.4, 0], ['sawtooth', 700, 90, 0.12, 0.08, 0]],
  alarm: Array.from({ length: 8 }, (_, i) => ['square', i % 2 ? 1760 : 2093, i % 2 ? 1760 : 2093, 0.055, 0.09, i * 0.065]),
  gasp: [['triangle', 300, 1100, 0.18, 0.26, 0], ['triangle', 880, 1175, 0.2, 0.2, 0.16]],
  dash: [['triangle', 260, 1400, 0.3, 0.2, 0]],
  bell: [0, 0.34].flatMap(d => [['sine', 1319, 1310, 0.7, 0.2, d], ['sine', 2637, 2620, 0.4, 0.07, d]]),
  scold: [['square', 196, 185, 0.16, 0.1, 0], ['square', 147, 131, 0.36, 0.12, 0.17], ['sine', 73, 55, 0.5, 0.4, 0.17]],
  laugh: Array.from({ length: 7 }, (_, i) => ['triangle', 620 - i * 28 + (i % 2) * 90, 480 - i * 22, 0.09, 0.13, i * 0.13]),
  win: [523, 659, 784, 1047, 1319].map((f, i) => ['triangle', f, f, 0.28, 0.26, i * 0.12]),
  gameover: [392, 330, 262, 165].map((f, i) => ['triangle', f, f * 0.97, 0.32, 0.26, i * 0.2]),
};

const MUSIC_VOLUME = 1, LOOKAHEAD = 0.25;
// The tune and the chords change instrument with the place: [wave, volume, how long a note rings, brightness in Hz].
const VOICES = {
  bright: { lead: ['square', 0.055, 0.9, 2600], arp: ['triangle', 0.07, 1, 3000], bass: ['triangle', 0.2, 0.9, 900] },
  wood: { lead: ['triangle', 0.17, 0.6, 3200], arp: ['sine', 0.1, 0.7, 3000], bass: ['triangle', 0.2, 1.4, 700] },
  echo: { lead: ['sine', 0.14, 1.1, 2600], arp: ['triangle', 0.05, 1.2, 1800], bass: ['triangle', 0.2, 3, 500] },
};

let hiss = null;
function noise(ctx) {
  if (hiss?.sampleRate === ctx.sampleRate) return hiss;
  hiss = ctx.createBuffer(1, ctx.sampleRate / 4, ctx.sampleRate);
  const data = hiss.getChannelData(0);
  for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
  return hiss;
}

function ring(ctx, out, source, at, secs, volume, kind, cutoff) {
  const gain = ctx.createGain(), filter = ctx.createBiquadFilter();
  filter.type = kind;
  filter.frequency.value = cutoff;
  gain.gain.setValueAtTime(0.0001, at);
  gain.gain.linearRampToValueAtTime(volume, at + 0.006);
  gain.gain.exponentialRampToValueAtTime(0.0001, at + secs);
  source.connect(filter).connect(gain).connect(out);
  source.start(at);
  source.stop(at + secs + 0.02);
}

// Plays everything that starts on one step of a song.
export function playStep(ctx, out, song, step, at, extreme) {
  for (const { voice, midi, steps } of notesAt(song, step, extreme)) {
    if (midi !== undefined) {
      const [wave, volume, length, cutoff] = VOICES[song.sound][voice], osc = ctx.createOscillator();
      osc.type = wave;
      osc.frequency.value = hz(midi);
      ring(ctx, out, osc, at, Math.max(0.09, steps * stepSeconds(song, extreme) * length), volume, 'lowpass', cutoff);
    } else if (voice === 'kick') {
      const osc = ctx.createOscillator();
      osc.frequency.setValueAtTime(130, at);
      osc.frequency.exponentialRampToValueAtTime(42, at + 0.12);
      ring(ctx, out, osc, at, 0.16, 0.2, 'lowpass', 1200);
    } else {
      const source = ctx.createBufferSource();
      source.buffer = noise(ctx);
      if (voice === 'snare') ring(ctx, out, source, at, 0.13, 0.11, 'highpass', 1500);
      else ring(ctx, out, source, at, 0.045, 0.04, 'highpass', 7000);
    }
  }
}

// Where a song's notes go. The cave adds an echo.
export function createBus(ctx, song, out = ctx.destination) {
  const bus = ctx.createGain();
  bus.connect(out);
  if (song.sound === 'echo') {
    const delay = ctx.createDelay(1), back = ctx.createGain();
    delay.delayTime.value = stepSeconds(song, false) * 3;
    back.gain.value = 0.38;
    bus.connect(delay).connect(back).connect(delay);
    back.connect(out);
  }
  return bus;
}

export function createAudio() {
  let ctx = null, playing = null;
  return {
    // Call every frame with what should be playing: a name from SONGS, or null for silence.
    // `quiet` keeps the place in the song, for a pause.
    music(name, { extreme = false, quiet = false }) {
      if (ctx?.state !== 'running') return;
      const now = ctx.currentTime, key = `${name}${extreme}`;
      if (playing && playing.key !== key) {
        const { bus } = playing;
        bus.gain.setTargetAtTime(0, now, 0.08);
        setTimeout(() => bus.disconnect(), 1500);
        playing = null;
      }
      if (!name) return;
      const song = SONGS[name];
      playing ??= { key, bus: createBus(ctx, song), step: 0, at: now + 0.1, level: null };
      const level = quiet ? 0 : MUSIC_VOLUME;
      if (level !== playing.level) {
        if (playing.level === null) playing.bus.gain.value = level;
        else playing.bus.gain.setTargetAtTime(level, now, 0.05);
        playing.level = level;
      }
      if (quiet) return;
      if (playing.at < now) playing.at = now + 0.05; // After a pause or a hidden window.
      for (; playing.at < now + LOOKAHEAD; playing.at += stepSeconds(song, extreme)) playStep(ctx, playing.bus, song, playing.step++, playing.at, extreme);
    },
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
