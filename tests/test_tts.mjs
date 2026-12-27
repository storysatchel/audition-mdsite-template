import { test } from 'node:test';
import assert from 'node:assert/strict';
import { installPlayback, transliterationText } from '../src/assets/tts.mjs';

function fixture() {
  const inserted = [];
  const header = { nextSibling: {} };
  const article = { querySelector: () => header, insertBefore: node => inserted.push(node) };
  const span = {
    closest: () => article,
    cloneNode: () => {
      const copy = { textContent: 'Sa fadla hello#CAP greeting' };
      copy.querySelectorAll = () => [{ remove: () => { copy.textContent = 'Sa fadla'; } }];
      return copy;
    },
    after: (...nodes) => inserted.push(...nodes),
  };
  const doc = {
    querySelectorAll: () => [span],
    createElement: () => ({ setAttribute() {}, addEventListener(_, handler) { this.click = handler; } }),
  };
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

test('speaks transliteration, never hidden gloss, and loads only on click', async () => {
  const { doc, span, inserted } = fixture();
  assert.equal(transliterationText(span), 'Sa fadla');
  let calls = 0;
  installPlayback(doc, { AudioContext: audio(), load: async () => { calls++; return { loadParadee: async options => { assert.deepEqual(options, { model: 'v3' }); return { sampleRate: 24000, synth: async (text, options) => { assert.equal(text, 'Sa fadla'); assert.deepEqual(options, { speed: 1 }); return new Float32Array([0.25, -0.25]); } }; } }; } });
  assert.equal(calls, 0);
  assert.match(inserted[0].textContent, /mispronounce Chakobsa/);
  await inserted[1].click();
  assert.equal(calls, 1);
  assert.equal(inserted[2].textContent, ' Playing.');
  assert.equal(inserted[1].disabled, false);
});

test('loading failure is reported and can be retried', async () => {
  // This test runs in a fresh module instance so cached successful models do not leak.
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
