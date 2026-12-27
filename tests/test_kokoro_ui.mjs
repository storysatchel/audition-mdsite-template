import {test} from 'node:test';
import assert from 'node:assert/strict';
import {installKokoro} from '../src/assets/kokoro-ui.mjs';

test('fast playback sends IPA to Kokoro and plays its PCM', async()=>{
  const inserted=[];
  const article={querySelector:()=>({nextSibling:null}), insertBefore() {}};
  const span={closest:()=>article,cloneNode:()=>({textContent:'sa',querySelectorAll:()=>[]}),after:(...n)=>inserted.push(...n)};
  const doc={querySelectorAll:()=>[span],createElement:()=>({setAttribute(){},addEventListener(_,fn){this.click=fn;}})};
  let played, spoken;
  class Audio {constructor(){this.destination={};} resume(){return Promise.resolve();} createBuffer(channels,length,rate){assert.equal(rate,24000);return {copyToChannel(a){played=a}};} createBufferSource(){return {connect(){}, start(){}};}}
  const tokenizer=text=>({input_ids:{dims:[1,4],text}});tokenizer.model={vocab:['s','a']};
  const model={tokenizer,generate_from_ids:async ids=>{spoken=ids.text;return {audio:new Float32Array([.5]),sampling_rate:24000}}};
  installKokoro(doc,{AudioContext:Audio,load:async()=>model});
  await inserted[0].click();
  assert.equal(spoken,'sa');assert.deepEqual([...played],[.5]);assert.equal(inserted[1].textContent,' Playing.');
});
