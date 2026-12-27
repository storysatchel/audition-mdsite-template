// Paradee uses a US-English frontend; it is not a Chakobsa pronunciation model.
const CDN = 'https://mesmer.tools/paradee/v3/paradee.mjs';
let modelPromise;

export function transliterationText(element) {
  const copy = element.cloneNode(true);
  copy.querySelectorAll('x-src').forEach(node => node.remove());
  return copy.textContent.replace(/\s+/g, ' ').trim();
}

export function installPlayback(document, { load = () => import(CDN), AudioContext = globalThis.AudioContext || globalThis.webkitAudioContext } = {}) {
  const spans = document.querySelectorAll('article .au-transliteration');
  if (!spans.length) return;
  const note = document.createElement('p');
  note.className = 'tts-note';
  note.textContent = 'Audio is experimental: an English voice reads the transliteration and may mispronounce Chakobsa. The voice model downloads on first use.';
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
    button.setAttribute('aria-label', `Play transliteration: ${text.slice(0, 80)}`);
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
        // Resume immediately during the user gesture, before loading the model.
        const resumed = context.resume();
        modelPromise ||= load().then(module => module.loadParadee({ model: 'v3' })).catch(error => { modelPromise = undefined; throw error; });
        const [voice] = await Promise.all([modelPromise, resumed]);
        const samples = await voice.synth(text, { speed: 1 });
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
        status.textContent = ' Audio unavailable. Please try again.';
        console.error('Chakobsa audio failed:', error);
      } finally {
        button.disabled = false;
      }
    });
  });
}

if (typeof document !== 'undefined') installPlayback(document);
