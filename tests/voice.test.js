import test from 'node:test';
import assert from 'node:assert/strict';
import { pickVoice, createVoice } from '../src/voice.js';

const david = { name: 'David', lang: 'en-US', localService: true }, hazel = { name: 'Hazel', lang: 'en-GB', localService: true };
const online = { name: 'Angelo', lang: 'fil-PH', localService: false }, filipino = { name: 'Local', lang: 'fil-PH', localService: true };
const LINE = { text: 'Late na ko!', say: 'late nah co!' };
class Utterance { constructor(text) { this.text = text; } }
const fake = voices => ({ spoken: [], cancelled: 0, getVoices: () => voices, speak(u) { this.spoken.push(u); }, cancel() { this.cancelled++; } });

test('only voices on the laptop are used, so it works without internet and sends nothing out', () => {
  assert.equal(pickVoice([online, hazel, david]), david);
  assert.equal(pickVoice([online]), null);
  assert.equal(pickVoice([david, filipino]), filipino);
});
test('an English voice gets the spelling it can pronounce, a Filipino one the real words', () => {
  for (const [voice, words] of [[david, LINE.say], [filipino, LINE.text]]) {
    const synth = fake([voice]);
    createVoice(synth, Utterance).say(LINE);
    assert.deepEqual([synth.spoken[0].text, synth.spoken[0].voice], [words, voice]);
  }
});
test('it knows when it is speaking, and can be cut off', () => {
  const synth = fake([david]), voice = createVoice(synth, Utterance);
  assert.equal(voice.speaking, false);
  voice.say(LINE);
  synth.spoken[0].onstart();
  assert.equal(voice.speaking, true);
  voice.stop();
  assert.deepEqual([voice.speaking, synth.cancelled], [false, 1]);
  voice.stop();
  assert.equal(synth.cancelled, 1, 'nothing left to cut off');
});
test('a line that starts far too late is dropped', t => {
  t.mock.timers.enable({ apis: ['setTimeout'] });
  const synth = fake([david]), voice = createVoice(synth, Utterance);
  voice.say(LINE);
  t.mock.timers.tick(2000);
  assert.equal(synth.cancelled, 1);
  voice.say(LINE);
  synth.spoken[1].onstart();
  t.mock.timers.tick(2000);
  assert.equal(synth.cancelled, 1);
});
test('a browser without voices stays silent', () => {
  for (const synth of [undefined, fake([])]) { const voice = createVoice(synth, Utterance); assert.doesNotThrow(() => { voice.say(LINE); voice.stop(); }); assert.equal(voice.speaking, false); }
});
