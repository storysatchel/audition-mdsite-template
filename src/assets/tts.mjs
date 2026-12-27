// Paradee's low-level engine consumes phoneme IDs; its text synth runs English G2P.
const BASE = 'https://mesmer.tools/paradee/v3/';
let modelPromise;

async function loadVoice() {
  const [paradee, tokenizer, response] = await Promise.all([
    import(`${BASE}paradee.mjs`), import(`${BASE}frontend/tokenizer.mjs`),
    fetch(`${BASE}frontend/tokenizer.json`),
  ]);
  if (!response.ok) throw new Error(`Tokenizer HTTP ${response.status}`);
  const data = await response.json();
  const voice = await paradee.loadParadee({ model: 'v3' });
  await tokenizer.loadTokenizer(data);
  return { voice, tokenize: tokenizer.tokenize, vocab: data.model.vocab };
}

export function transliterationText(element) {
  const copy = element.cloneNode(true);
  copy.querySelectorAll('x-src').forEach(node => node.remove());
  return copy.textContent.replace(/\s+/g, ' ').trim();
}

export function installPlayback(document, { load = loadVoice, AudioContext = globalThis.AudioContext || globalThis.webkitAudioContext } = {}) {
  const spans = document.querySelectorAll('article .au-ipa');
  if (!spans.length) return;
  const note = document.createElement('p');
  note.className = 'tts-note';
  note.textContent = 'Audio is experimental: an English-trained voice reads the approximate IPA, and may mispronounce Chakobsa. The voice model downloads on first use.';
  spans[0].closest('article').insertBefore(note, spans[0].closest('article').querySelector('.article-header').nextSibling);
  let activeSource;
  let context;
  spans.forEach(span => {
    const text = transliterationText(span);
    if (!text) return;
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'tts-play';
    button.textContent = 'Play audio';
    button.setAttribute('aria-label', `Play IPA: ${text.slice(0, 80)}`);
    const status = document.createElement('span');
    status.className = 'tts-status';
    status.setAttribute('role', 'status');
    span.after(button, status);
    button.addEventListener('click', async () => {
      button.disabled = true;
      status.textContent = ' Loading voice and generating audio…';
      try {
        if (!AudioContext) throw new Error('Audio playback is unavailable in this browser.');
        context ||= new AudioContext();
        const resumed = context.resume();
        modelPromise ||= load().catch(error => { modelPromise = undefined; throw error; });
        const [{ voice, tokenize, vocab }, _] = await Promise.all([modelPromise, resumed]);
        // IPA uses ASCII g as a glyph variant of ɡ; hyphens mark morphology, not sounds.
        const ipa = text.replaceAll('g', 'ɡ').replaceAll('-', ' ');
        const unsupported = [...new Set([...ipa].filter(ch => !Object.hasOwn(vocab, ch)))];
        if (unsupported.length) throw new Error(`Unsupported IPA symbols: ${unsupported.join(' ')}`);
        // The dependency tokenizer truncates after 512 IDs, including two boundary IDs.
        const chars = [...ipa];
        const parts = [];
        for (let i = 0; i < chars.length; i += 510) parts.push(voice.engine.synth(tokenize(chars.slice(i, i + 510).join('')), 1));
        const samples = new Float32Array(parts.reduce((n, part) => n + part.length, 0));
        let offset = 0;
        for (const part of parts) { samples.set(part, offset); offset += part.length; }
        if (!samples.length) throw new Error('The voice returned no audio.');
        const buffer = context.createBuffer(1, samples.length, voice.sampleRate);
        buffer.copyToChannel(samples, 0);
        if (activeSource) activeSource.stop();
        const source = context.createBufferSource();
        source.buffer = buffer;
        source.connect(context.destination);
        activeSource = source;
        source.onended = () => { if (activeSource === source) activeSource = undefined; status.textContent = ''; };
        source.start();
        status.textContent = ' Playing.';
      } catch (error) {
        status.textContent = error.message?.startsWith('Unsupported IPA symbols:') ? ` ${error.message}` : ' Audio unavailable. Please try again.';
        console.error('Chakobsa audio failed:', error);
      } finally {
        button.disabled = false;
      }
    });
  });
}

if (typeof document !== 'undefined') installPlayback(document);
