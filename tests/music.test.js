import test from 'node:test';
import assert from 'node:assert/strict';
import { SONGS, SCALES, notesAt, stepSeconds, midi, trackFor } from '../src/music.js';
import { createAudio } from '../src/audio.js';
import { PLACES } from '../src/place.js';

const songs = Object.entries(SONGS);

test('note names turn into the right keys', () => {
  assert.deepEqual(['A4', 'C4', 'Bb5', 'E6'].map(midi), [69, 60, 82, 88]);
});
test('every bar of every melody is exactly one bar long', () => {
  for (const [name, song] of songs) {
    assert.equal(song.lead.length, song.chords.length, name);
    song.lead.forEach((bar, i) => assert.equal(bar.split(' ').reduce((sum, n) => sum + Number(n.split(':')[1]), 0), 16, `${name} bar ${i + 1}`));
    for (const part of ['bass', 'arp', 'kick', 'snare', 'hat']) assert.equal(song[part].length, 16, `${name} ${part}`);
  }
});
test('every note is in the key of its song, so nothing sounds wrong', () => {
  for (const [name, song] of songs) for (const extreme of [false, true]) for (let step = 0; step < song.chords.length * 16; step++)
    for (const n of notesAt(song, step, extreme)) if (n.midi !== undefined) assert.ok(SCALES[song.key].includes(n.midi % 12), `${name} step ${step}: ${n.voice} ${n.midi}`);
});
test('songs start over at the end', () => {
  for (const [, song] of songs) assert.deepEqual(notesAt(song, 3, false), notesAt(song, 3 + song.chords.length * 16, false));
});
test('Extreme plays the same song faster and with more drums', () => {
  const drums = (song, extreme) => Array.from({ length: 16 }, (_, i) => notesAt(song, i, extreme)).flat().filter(n => n.midi === undefined).length;
  for (const [name, song] of songs) {
    assert.ok(stepSeconds(song, true) < stepSeconds(song, false), name);
    assert.ok(drums(song, true) > drums(song, false), name);
  }
});
test('each place has its own song, and the title and the result do not play it', () => {
  const run = level => ({ run: {}, layout: { levelIndex: level }, intro: null });
  const played = [0, 1, 2].map(n => trackFor(run(n)));
  assert.equal(new Set(played).size, 3);
  for (const t of played) assert.ok(SONGS[t]);
  assert.equal(trackFor({ run: null, session: { phase: 'idle' } }), 'title');
  assert.equal(trackFor({ run: null, session: { phase: 'result' } }), null);
  assert.equal(PLACES.length - 1, played.length);
});
test('the bedroom is quiet except for the alarm, then the song of the place starts', () => {
  const at = t => trackFor({ run: {}, layout: { levelIndex: 1 }, intro: { t } });
  assert.equal(at(0.5), null);
  assert.equal(at(4), trackFor({ run: {}, layout: { levelIndex: 1 }, intro: null }));
});
test('music stays silent before the first key press', () => {
  assert.doesNotThrow(() => createAudio().music('title', {}));
});
