import { test } from 'node:test';
import assert from 'node:assert/strict';
import { installPlayback, transliterationText } from '../src/assets/tts.mjs';

function fixture(ipa = 'sa xɣ-g') {
  const inserted = [];
  const header = { nextSibling: {} };
  const article = { querySelector: () => header, insertBefore: node => inserted.push(node) };
  const span = { closest: () => article, cloneNode: () => {
    const copy = { textContent: ipa + ' hidden gloss' };
    copy.querySelectorAll = () => [{ remove: () => { copy.textContent = ipa; } }];
    return copy;
  }, after: (...nodes) => inserted.push(...nodes) };
  const doc = { querySelectorAll: selector => { assert.equal(selector, 'article .au-ipa'); return [span]; },
    createElement: () => ({ setAttribute() {}, addEventListener(_, handler) { this.click = handler; } }) };
  return { doc, span, inserted };
}
function audio() {
  return class {
    constructor() { this.destination = {}; }
    resume() { return Promise.resolve(); }
    createBuffer(_, length, rate) { assert.equal(length, 2); assert.equal(rate, 24000); return { copyToChannel(samples) { assert.deepEqual([...samples], [0.25, -0.25]); } }; }
    createBufferSource() { return { connect() {}, start() {}, stop() {} }; }
  };
}
test('sends site IPA through tokenizer and engine, not English G2P', async () => {
  const { doc, span, inserted } = fixture();
  assert.equal(transliterationText(span), 'sa xɣ-g');
  let calls = 0;
  const load = async () => { calls++; return {
    voice: { sampleRate: 24000, engine: { synth(ids, speed) { assert.deepEqual([...ids], [0, 1, 0]); assert.equal(speed, 1); return new Float32Array([0.25, -0.25]); } }, synth() { assert.fail('text synthesis used'); } },
    tokenize(ipa) { assert.equal(ipa, 'sa xɣ ɡ'); return Int32Array.from([0, 1, 0]); },
    vocab: Object.fromEntries([...'sa xɣɡ'].map(c => [c, 1])),
  }; };
  installPlayback(doc, { AudioContext: audio(), load });
  assert.equal(calls, 0);
  await inserted[1].click();
  assert.equal(calls, 1);
  assert.equal(inserted[2].textContent, ' Playing.');
});
test('reports unsupported IPA instead of silently dropping it', async () => {
  const { doc, inserted } = fixture('aʕ');
  const { installPlayback: install } = await import('../src/assets/tts.mjs?unsupported');
  install(doc, { AudioContext: audio(), load: async () => ({ voice: { engine: { synth() { assert.fail('unexpected synthesis'); } } }, vocab: { a: 1 }, tokenize() { assert.fail('unexpected tokenization'); } }) });
  await inserted[1].click();
  assert.match(inserted[2].textContent, /ʕ/);
});

test('loading failure is reported and can be retried', async () => {
  const { installPlayback: install } = await import('../src/assets/tts.mjs?failure');
  const { doc, inserted } = fixture();
  let calls = 0;
  install(doc, { AudioContext: audio(), load: async () => { calls++; throw new Error('offline'); } });
  const old = console.error; console.error = () => {};
  try {
    await inserted[1].click();
    assert.match(inserted[2].textContent, /unavailable/);
    assert.equal(inserted[1].disabled, false);
    await inserted[1].click();
    assert.equal(calls, 2);
  } finally { console.error = old; }
});
