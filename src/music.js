import { MUSIC_FROM } from './intro.js';

// The songs, written for this game as plain data. A bar has 16 steps.
// lead: one string per bar, "note:steps"; "-" is a rest. chords: one per bar.
// bass: r root, 5 fifth, o octave. arp: which note of the chord, 0 to 5. Drums: x plays.
export const SCALES = { C: [0, 2, 4, 5, 7, 9, 11], F: [5, 7, 9, 10, 0, 2, 4] };
const CHORDS = { C: [0, 4, 7], Dm: [2, 5, 9], Em: [4, 7, 11], F: [5, 9, 0], G: [7, 11, 2], Gm: [7, 10, 2], Am: [9, 0, 4], Bb: [10, 2, 5] };

export const SONGS = {
  title: {
    bpm: 118, key: 'C', sound: 'bright',
    chords: ['C', 'G', 'Am', 'F', 'C', 'G', 'F', 'C'],
    lead: ['E5:2 G5:2 C6:4 B5:2 G5:2 E5:4', 'D5:2 G5:2 B5:4 A5:2 G5:2 D5:4', 'C5:2 E5:2 A5:4 G5:2 E5:2 C5:4', 'A5:3 G5:3 F5:2 A5:4 -:4',
      'E5:2 G5:2 C6:4 D6:2 C6:2 G5:4', 'B5:3 A5:3 G5:2 D5:4 G5:4', 'A5:2 C6:2 A5:2 F5:2 G5:4 B5:4', 'C6:6 G5:2 C5:4 -:4'],
    bass: 'r..r..r.5...o...', arp: '0.2.1.2.0.2.1.2.', kick: 'x.......x.......', snare: '....x.......x...', hat: '..x...x...x...x.',
  },
  campus: {
    bpm: 132, key: 'C', sound: 'bright',
    chords: ['C', 'G', 'Am', 'F', 'C', 'G', 'F', 'G', 'Am', 'F', 'C', 'G', 'F', 'G', 'C', 'C'],
    lead: ['G5:2 G5:1 A5:1 G5:2 E5:2 C5:4 E5:4', 'D5:2 D5:1 E5:1 D5:2 B4:2 G4:4 B4:4', 'C5:2 E5:2 A5:3 G5:1 E5:4 C5:4', 'F5:2 A5:2 C6:3 A5:1 F5:4 -:4',
      'G5:2 G5:1 A5:1 G5:2 E5:2 C6:4 G5:4', 'B5:2 A5:2 G5:2 D5:2 G5:4 -:4', 'A5:2 F5:2 C5:2 F5:2 A5:4 G5:2 F5:2', 'G5:2 B5:2 D6:6 -:6',
      'E6:2 C6:2 A5:4 E5:2 A5:2 C6:4', 'A5:2 C6:2 F5:4 A5:2 G5:2 F5:4', 'G5:2 E5:2 C5:4 E5:2 G5:2 C6:4', 'B5:2 D6:2 G5:4 A5:2 B5:2 D6:4',
      'C6:3 A5:3 F5:2 A5:4 C6:4', 'B5:3 G5:3 D5:2 G5:4 B5:4', 'C6:2 G5:2 E5:2 G5:2 C6:4 E6:4', 'C6:4 G5:4 C5:4 -:4'],
    bass: 'r.r.o.r.5.5.o.5.', arp: '0.1.2.1.3.1.2.1.', kick: 'x...x...x...x...', snare: '....x.......x...', hat: 'x.x.x.x.x.x.x.x.',
  },
  hills: {
    bpm: 112, key: 'F', sound: 'wood',
    chords: ['F', 'Dm', 'Bb', 'C', 'F', 'Dm', 'Gm', 'C', 'Bb', 'C', 'Am', 'Dm', 'Gm', 'C', 'F', 'F'],
    lead: ['C5:3 F5:3 A5:2 G5:4 F5:4', 'D5:3 F5:3 A5:2 F5:4 D5:4', 'D5:3 F5:3 Bb5:2 A5:4 F5:4', 'G5:3 E5:3 C5:2 E5:4 -:4',
      'C5:3 F5:3 A5:2 C6:4 A5:4', 'D6:3 C6:3 A5:2 F5:4 A5:4', 'Bb5:3 A5:3 G5:2 D5:4 G5:4', 'C6:3 Bb5:3 G5:2 E5:4 -:4',
      'D6:4 Bb5:4 F5:4 Bb5:4', 'C6:4 G5:4 E5:4 G5:4', 'C6:3 A5:3 E5:2 A5:4 C6:4', 'A5:3 F5:3 D5:2 F5:4 A5:4',
      'G5:3 Bb5:3 D6:2 C6:4 Bb5:4', 'A5:3 G5:3 E5:2 G5:4 C6:4', 'A5:3 C6:3 F5:2 A5:4 G5:4', 'F5:8 -:8'],
    bass: 'r.....r.5...r...', arp: '0..1..2.0..1..2.', kick: 'x.....x...x.....', snare: '............x...', hat: 'x..x..x.x..x..x.',
  },
  cave: {
    bpm: 98, key: 'C', sound: 'echo',
    chords: ['Am', 'F', 'C', 'G', 'Am', 'F', 'Dm', 'Em', 'F', 'G', 'Am', 'Am', 'Dm', 'Em', 'Am', 'Am'],
    lead: ['A4:4 E5:4 C5:8', 'A4:4 F5:4 C5:8', 'G4:4 E5:4 C5:8', 'B4:4 D5:4 G4:8', 'A5:4 G5:2 E5:2 C5:8', 'A5:4 F5:2 C5:2 A4:8', 'D5:4 F5:4 A5:8', 'G5:4 E5:4 B4:8',
      'C6:6 A5:2 F5:8', 'B5:6 G5:2 D5:8', 'C6:4 B5:4 A5:8', 'E5:4 -:12', 'F5:4 E5:4 D5:8', 'G5:4 E5:4 B4:8', 'A4:4 C5:4 E5:8', 'A5:8 -:8'],
    bass: 'r.......5.......', arp: '0.1.2.3.4.3.2.1.', kick: 'x.........x.....', snare: '........x.......', hat: '....x.......x...',
  },
};

const LETTERS = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
export const midi = name => LETTERS[name[0]] + (name[1] === 'b' ? -1 : 0) + 12 * (Number(name.at(-1)) + 1);
export const hz = note => 440 * 2 ** ((note - 69) / 12);

const EXTREME = { speed: 1.16, kick: 'x...x...x...x.x.', snare: '....x..x....x..x', hat: 'xxx.xxx.xxx.xxxx' };
export const stepSeconds = (song, extreme) => 60 / song.bpm / 4 / (extreme ? EXTREME.speed : 1);

// Everything that starts on one step: { voice, midi, steps }, and drums without a pitch.
export function notesAt(song, step, extreme) {
  const at = step % 16, bar = Math.floor(step / 16) % song.chords.length, chord = CHORDS[song.chords[bar]], notes = [];
  let from = 0;
  for (const token of song.lead[bar].split(' ')) {
    const [name, steps] = token.split(':');
    if (from === at && name !== '-') notes.push({ voice: 'lead', midi: midi(name), steps: Number(steps) });
    from += Number(steps);
  }
  const bass = song.bass[at], root = 36 + chord[0];
  if (bass !== '.') notes.push({ voice: 'bass', midi: bass === '5' ? 36 + chord[2] : root + (bass === 'o' ? 12 : 0), steps: 2 });
  // Chord notes stacked upwards from the root, then again an octave higher.
  if (song.arp[at] !== '.') {
    const i = Number(song.arp[at]), pitch = chord[i % 3];
    notes.push({ voice: 'arp', midi: 60 + pitch + (pitch < chord[0] ? 12 : 0) + (i > 2 ? 12 : 0) - (chord[0] > 6 ? 12 : 0), steps: 2 });
  }
  for (const drum of ['kick', 'snare', 'hat']) if ((extreme ? EXTREME : song)[drum][at] === 'x') notes.push({ voice: drum });
  return notes;
}

const BY_LEVEL = ['campus', 'hills', 'cave'];
/** The song for what is on screen, or null for none. */
export function trackFor({ run, layout, intro, session }) {
  if (!run) return session.phase === 'result' ? null : 'title';
  return intro && intro.t < MUSIC_FROM ? null : BY_LEVEL[layout.levelIndex];
}
