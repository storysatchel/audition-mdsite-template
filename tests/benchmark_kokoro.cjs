// Optional real-model benchmark: see README for setup. Times exclude model download.
const { performance } = require('node:perf_hooks');
const { KokoroTTS } = require('kokoro-js');
const { synthesizeIPA } = require('../src/assets/kokoro-ipa.mjs');
(async () => {
  const modelPath = process.env.KOKORO_MODEL_DIR;
  if (!modelPath) throw new Error('Set KOKORO_MODEL_DIR to a Transformers.js-compatible model directory.');
  const start = performance.now();
  const model = await KokoroTTS.from_pretrained(modelPath, {dtype:'q8',device:'cpu'});
  console.log(`cold model load: ${(performance.now()-start).toFixed(0)} ms`);
  for (const [label, operation] of [
    ['English control', () => model.generate('Hello world.', {voice:'af_heart'})],
    ['IPA first', () => synthesizeIPA(model, 'qa θa ða ɾa ʔa aːta atta.')],
    ['IPA warm', () => synthesizeIPA(model, 'qa θa ða ɾa ʔa aːta atta.')],
  ]) {
    const t=performance.now(); const result=await operation();
    if (!result.audio.length || !result.audio.every(Number.isFinite) || !result.audio.some(x=>Math.abs(x)>0.001)) throw new Error(`${label}: silent or invalid audio`);
    console.log(`${label}: ${(performance.now()-t).toFixed(0)} ms, ${result.audio.length} samples at ${result.sampling_rate} Hz`);
  }
})().catch(error=>{console.error(error);process.exitCode=1});
