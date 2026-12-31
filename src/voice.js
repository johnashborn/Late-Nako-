const TOO_LATE = 700; // ms

// Voices installed on this laptop only: they work without internet, and nothing is sent anywhere.
export function pickVoice(voices) {
  const local = voices.filter(v => v.localService), speaks = pattern => local.find(v => pattern.test(v.lang));
  return speaks(/^(fil|tl|ceb)/i) ?? speaks(/^en[-_]us/i) ?? speaks(/^en/i) ?? null;
}

// The student's voice, spoken by the browser. A line is { text, say }: the real words, and a spelling
// that makes an English voice pronounce them properly.
export function createVoice(synth = globalThis.speechSynthesis, Utterance = globalThis.SpeechSynthesisUtterance) {
  let current = null, started = false;
  synth?.getVoices(); // Asking once makes the browser load the list.
  const voice = {
    say({ text, say }) {
      const speaker = synth && pickVoice(synth.getVoices());
      if (!speaker) return;
      voice.stop();
      const line = new Utterance(/^en/i.test(speaker.lang) ? say : text);
      Object.assign(line, { voice: speaker, lang: speaker.lang, pitch: 1.4, rate: 1.5 });
      line.onstart = () => { if (current === line) started = true; };
      line.onend = line.onerror = () => { if (current === line) { current = null; started = false; } };
      current = line;
      synth.speak(line);
      // Better silent than speaking over the next part.
      setTimeout(() => { if (current === line && !started) voice.stop(); }, TOO_LATE);
    },
    stop() {
      if (!current) return;
      current = null;
      started = false;
      synth.cancel();
    },
    get speaking() { return started; },
  };
  return voice;
}
