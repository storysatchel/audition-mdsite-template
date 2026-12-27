import { synthesizeIPA } from './kokoro-ipa.mjs';
import { transliterationText } from './tts.mjs';

const MODEL = 'onnx-community/Kokoro-82M-v1.0-ONNX';
let loading;
async function loadVoice(progress) {
  const {KokoroTTS} = await import('https://cdn.jsdelivr.net/npm/kokoro-js@1.2.1/dist/kokoro.web.js');
  return KokoroTTS.from_pretrained(MODEL, {dtype:'q8', device:'wasm', progress_callback:progress});
}
export function installKokoro(document, {load = loadVoice, AudioContext = globalThis.AudioContext || globalThis.webkitAudioContext} = {}) {
  const spans = document.querySelectorAll('article .au-ipa');
  if (!spans.length) return;
  const note = document.createElement('p');
  note.className = 'tts-note';
  note.textContent = 'Fast experimental Kokoro audio runs locally on your CPU. First use downloads about 93 MB plus a voice and runtime; browser caching is not guaranteed. Chakobsa pronunciation has not been validated and may be inaccurate.';
  const article = spans[0].closest('article');
  article.insertBefore(note, article.querySelector('.article-header').nextSibling);
  let context, source, currentStatus, requestId = 0;
  for (const span of spans) {
    const ipa = transliterationText(span);
    if (!ipa) continue;
    const button = document.createElement('button');
    button.type = 'button'; button.className = 'tts-play'; button.textContent = 'Play fast audio';
    button.setAttribute('aria-label', `Play experimental Kokoro IPA: ${ipa.slice(0,80)}`);
    const status = document.createElement('span'); status.className = 'tts-status'; status.setAttribute('role','status');
    span.after(button,status);
    button.addEventListener('click', async () => {
      const id = ++requestId;
      if (currentStatus) currentStatus.textContent = '';
      currentStatus = status;
      if (source) { source.stop(); source = undefined; }
      button.disabled = true;
      status.textContent = ' Loading Kokoro…';
      try {
        if (!AudioContext) throw new Error('Audio playback is unavailable in this browser.');
        context ||= new AudioContext();
        const resumed = context.resume();
        loading ||= load(p => {
          if (p.status === 'progress' && p.total && currentStatus) currentStatus.textContent = ` Loading ${p.file || 'model'}: ${Math.round(100*p.loaded/p.total)}%`;
        }).catch(e => {loading = undefined; throw e;});
        const [model] = await Promise.all([loading,resumed]);
        if (id !== requestId) return;
        status.textContent = ' Generating audio locally…';
        const result = await synthesizeIPA(model,ipa);
        if (id !== requestId) return;
        const buffer = context.createBuffer(1,result.audio.length,result.sampling_rate);
        buffer.copyToChannel(result.audio,0);
        source = context.createBufferSource(); source.buffer = buffer; source.connect(context.destination);
        const playing = source;
        playing.onended = () => { if (source === playing) source = undefined; if (id === requestId) status.textContent = ''; };
        playing.start(); status.textContent = ' Playing.';
      } catch (error) {
        if (id === requestId) status.textContent = ` Audio unavailable: ${error.message || 'please try again.'}`;
      } finally {button.disabled = false;}
    });
  }
}
if (typeof document !== 'undefined') installKokoro(document);
