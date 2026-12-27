import { transliterationText } from './tts.mjs';

export function installKokoro(document, {Worker = globalThis.Worker, AudioContext = globalThis.AudioContext || globalThis.webkitAudioContext} = {}) {
  const spans = document.querySelectorAll('article .au-ipa');
  if (!spans.length) return;
  const note = document.createElement('p');
  note.className = 'tts-note';
  note.textContent = 'Fast experimental Kokoro audio runs locally on your CPU. First use downloads about 93 MB plus a voice and runtime; browser caching is not guaranteed. Chakobsa pronunciation has not been validated and may be inaccurate.';
  const article = spans[0].closest('article');
  article.insertBefore(note, article.querySelector('.article-header').nextSibling);
  let context, source, currentStatus, requestId = 0, worker, pending;
  function stopWorker(message = 'Audio request cancelled.') {
    worker?.terminate(); worker = undefined;
    if (pending) { pending.reject(new Error(message)); pending = undefined; }
  }
  function generate(id, text, status) {
    if (!Worker) throw new Error('Web Workers are unavailable in this browser.');
    if (!worker) {
      worker = new Worker(new URL('./kokoro-worker.mjs', import.meta.url), {type:'module'});
      worker.onmessage = ({data}) => {
        if (!pending || data.id !== pending.id) return;
        if (data.type === 'progress') {
          const p = data.progress;
          if (p.status === 'progress' && p.total) pending.status.textContent = ` Loading ${p.file || 'model'}: ${Math.round(100*p.loaded/p.total)}%`;
        } else if (data.type === 'generating') pending.status.textContent = ' Generating audio locally…';
        else if (data.type === 'result' || data.type === 'error') {
          const request = pending; pending = undefined;
          if (data.type === 'error') request.reject(new Error(data.message));
          else request.resolve(data);
        }
      };
      const instance = worker;
      worker.onerror = event => { if (worker === instance) stopWorker(event.message || 'Audio worker failed.'); };
      worker.onmessageerror = () => { if (worker === instance) stopWorker('Audio worker returned an invalid message.'); };
    }
    return new Promise((resolve,reject) => { pending = {id,status,resolve,reject}; worker.postMessage({id,text}); });
  }
  globalThis.addEventListener?.('pagehide', () => { ++requestId; stopWorker(); if (currentStatus) currentStatus.textContent = ''; if (source) { source.stop(); source = undefined; } context?.close(); context = undefined; });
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
      if (pending) stopWorker();
      button.disabled = true;
      status.textContent = ' Loading Kokoro…';
      try {
        if (!AudioContext) throw new Error('Audio playback is unavailable in this browser.');
        context ||= new AudioContext();
        const [result] = await Promise.all([generate(id,ipa,status),context.resume()]);
        if (id !== requestId) return;
        const buffer = context.createBuffer(1,result.audio.length,result.sampling_rate);
        buffer.copyToChannel(result.audio,0);
        source = context.createBufferSource(); source.buffer = buffer; source.connect(context.destination);
        const playing = source;
        playing.onended = () => { if (source === playing) source = undefined; if (id === requestId) status.textContent = ''; };
        playing.start(); status.textContent = ' Playing.';
      } catch (error) {
        if (id === requestId) { if (pending?.id === id) stopWorker(); status.textContent = ` Audio unavailable: ${error.message || 'please try again.'}`; }
      } finally {button.disabled = false;}
    });
  }
}
if (typeof document !== 'undefined') installKokoro(document);
