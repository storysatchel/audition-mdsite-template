import { synthesizeIPA } from './kokoro-ipa.mjs';

const MODEL = 'onnx-community/Kokoro-82M-v1.0-ONNX';
let loading;
self.onmessage = async ({data: {id, text}}) => {
  try {
    loading ||= import('https://cdn.jsdelivr.net/npm/kokoro-js@1.2.1/dist/kokoro.web.js')
      .then(({KokoroTTS}) => KokoroTTS.from_pretrained(MODEL, {
        dtype:'q8', device:'wasm', progress_callback: progress => self.postMessage({type:'progress', id, progress})
      })).catch(error => { loading = undefined; throw error; });
    const model = await loading;
    self.postMessage({type:'generating', id});
    const result = await synthesizeIPA(model, text);
    // Transfer only the actual view; upstream may return a slice of a larger buffer.
    const audio = result.audio.slice();
    self.postMessage({type:'result', id, audio, sampling_rate:result.sampling_rate}, [audio.buffer]);
  } catch (error) {
    self.postMessage({type:'error', id, message:error.message || 'please try again.'});
  }
};
