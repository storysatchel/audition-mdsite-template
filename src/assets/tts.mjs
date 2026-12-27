// ZONOS3-Mini's upstream in-process WebGPU engine; no speech is sent to a server.
const MODEL_BASE = 'https://huggingface.co/Zyphra/ZONOS3-Mini/resolve/8843977b1f3340c2bd8d7082692809ad5189e33c/web/';
let modelPromise;

async function loadVoice(progress) {
  if (!globalThis.navigator?.gpu || !await navigator.gpu.requestAdapter()) {
    throw new Error('WebGPU or a compatible GPU adapter is unavailable in this browser.');
  }
  const { engine, localFetch } = await import('./zonos3/engine.js');
  await engine.init(progress, { base: MODEL_BASE });
  const capabilities = await (await localFetch('/v2/capabilities')).json();
  const speakers = await (await localFetch('/v2/speakers')).json();
  if (!capabilities.phoneme_tokens || !speakers.speakers?.length) throw new Error('The model has no IPA support or default voice.');
  return { localFetch, phonemes: capabilities.phoneme_tokens, speaker: speakers.speakers[0].id };
}

export function transliterationText(element) {
  const copy = element.cloneNode(true);
  copy.querySelectorAll('x-src').forEach(node => node.remove());
  return copy.textContent.replace(/\s+/g, ' ').trim();
}

export function phonemeText(text, phonemes) {
  // Hyphens are morphology boundaries; spaces separate pronunciation groups.
  const words = text.replaceAll('g', 'ɡ').replaceAll('-', ' ').trim().split(/\s+/);
  const unsupported = [...new Set(words.join('').split('').filter(ch => !phonemes.symbols.includes(ch)))];
  if (unsupported.length) throw new Error(`Unsupported IPA symbols: ${unsupported.join(' ')}`);
  return words.map(word => phonemes.open_marker + word + phonemes.close_marker).join(' ');
}

export function installPlayback(document, { load = loadVoice, AudioContext = globalThis.AudioContext || globalThis.webkitAudioContext } = {}) {
  const spans = document.querySelectorAll('article .au-ipa');
  if (!spans.length) return;
  const note = document.createElement('p');
  note.className = 'tts-note';
  note.textContent = 'Experimental audio uses ZONOS3-Mini to read approximate IPA locally. Pronunciation may be inaccurate. A WebGPU-capable browser and GPU are required; the first use downloads about 1 GB of model files, which the browser may cache and evict.';
  spans[0].closest('article').insertBefore(note, spans[0].closest('article').querySelector('.article-header').nextSibling);
  let activeSource, context;
  spans.forEach(span => {
    const text = transliterationText(span);
    if (!text) return;
    const button = document.createElement('button');
    button.type = 'button'; button.className = 'tts-play'; button.textContent = 'Play audio';
    button.setAttribute('aria-label', `Play IPA: ${text.slice(0, 80)}`);
    const status = document.createElement('span');
    status.className = 'tts-status'; status.setAttribute('role', 'status');
    span.after(button, status);
    button.addEventListener('click', async () => {
      button.disabled = true;
      status.textContent = ' Loading voice and generating audio…';
      try {
        if (!AudioContext) throw new Error('Audio playback is unavailable in this browser.');
        context ||= new AudioContext();
        const resumed = context.resume();
        modelPromise ||= load(p => { if (p.total) status.textContent = ` Loading model: ${Math.round(100 * p.loaded / p.total)}%`; }).catch(error => { modelPromise = undefined; throw error; });
        const [{ localFetch, phonemes, speaker }] = await Promise.all([modelPromise, resumed]);
        const request = { text: phonemeText(text, phonemes), speaker_embedding_id: speaker, stream: false, format: 'wav' };
        status.textContent = ' Generating audio locally…';
        const response = await localFetch('/v2/generate', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(request) });
        if (!response.ok) throw new Error(`Generation failed: ${await response.text()}`);
        const buffer = await context.decodeAudioData(await response.arrayBuffer());
        if (activeSource) activeSource.stop();
        const source = context.createBufferSource(); source.buffer = buffer; source.connect(context.destination); activeSource = source;
        source.onended = () => { if (activeSource === source) activeSource = undefined; status.textContent = ''; };
        source.start(); status.textContent = ' Playing.';
      } catch (error) {
        status.textContent = ` Audio unavailable: ${error.message || 'please try again.'}`;
        console.error('Chakobsa audio failed:', error);
      } finally { button.disabled = false; }
    });
  });
}
if (typeof document !== 'undefined') installPlayback(document);
