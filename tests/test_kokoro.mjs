import { test } from 'node:test';
import assert from 'node:assert/strict';
import { synthesizeIPA } from '../src/assets/kokoro-ipa.mjs';

test('direct IPA uses the upstream tokenizer and generate_from_ids', async () => {
  let received;
  const tokenizer = text => ({input_ids:{dims:[1, text.length + 2], text}});
  tokenizer.model = {vocab: [...'saɡ .']};
  const model = {tokenizer, async generate_from_ids(ids, options) { received = {ids, options}; return {audio: new Float32Array([0.1]), sampling_rate:24000}; }};
  const audio = await synthesizeIPA(model, 'sa-g.');
  assert.equal(received.ids.text, 'sa ɡ.');
  assert.equal(received.options.voice, 'af_heart');
  assert.equal(audio.sampling_rate, 24000);
  await assert.rejects(synthesizeIPA(model,'saʕ'), /ʕ/);
});
