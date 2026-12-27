import { test } from 'node:test';
import assert from 'node:assert/strict';
import { installPlayback, transliterationText, phonemeText } from '../src/assets/tts.mjs';
const phonemes = {open_marker:'\ue000',close_marker:'\ue001',symbols:[...'saxɣɡ']};
function fixture(ipa = 'sa xɣ-g') {
  const inserted = [], header = {nextSibling:{}}, article = {querySelector:()=>header,insertBefore:n=>inserted.push(n)};
  const span = {closest:()=>article,cloneNode:()=>{const copy={textContent:ipa+' hidden'};copy.querySelectorAll=()=>[{remove:()=>{copy.textContent=ipa;}}];return copy;},after:(...nodes)=>inserted.push(...nodes)};
  const doc={querySelectorAll:()=>[span],createElement:()=>({setAttribute(){},addEventListener(_,handler){this.click=handler;}})};
  return {doc,span,inserted};
}
class Audio {
  constructor(){this.destination={};} resume(){return Promise.resolve();}
  decodeAudioData(){return Promise.resolve({});}
  createBufferSource(){return {connect(){},start(){},stop(){}};}
}
test('sends grouped IPA to the upstream local transport',async()=>{
  const {doc,span,inserted}=fixture(); assert.equal(transliterationText(span),'sa xɣ-g');
  let calls=0;
  installPlayback(doc,{AudioContext:Audio,load:async()=>{calls++;return {phonemes,speaker:'voice',localFetch:async(url,init)=>{
    assert.equal(url,'/v2/generate'); assert.deepEqual(JSON.parse(init.body),{text:'\ue000sa\ue001 \ue000xɣ\ue001 \ue000ɡ\ue001',speaker_embedding_id:'voice',stream:false,format:'wav'});
    return new Response(new Uint8Array([1]));
  }};}});
  assert.equal(calls,0); await inserted[1].click(); assert.equal(calls,1); assert.equal(inserted[2].textContent,' Playing.');
});
test('keeps punctuation outside pronunciation groups',()=>assert.equal(phonemeText('sa! xɣ? g.',phonemes),'\ue000sa\ue001! \ue000xɣ\ue001? \ue000ɡ\ue001.'));
test('rejects unsupported IPA symbols',()=>assert.throws(()=>phonemeText('aʕ',phonemes),/ʕ/));
test('formats the reported short words as IPA groups',()=>{
  const phones={...phonemes,symbols:[...'joʃlazeh']};
  for(const word of ['joʃla','zehla']) assert.equal(phonemeText(word,phones),`\ue000${word}\ue001`);
});
test('loading failures can be retried',async()=>{
  const {installPlayback:install}=await import('../src/assets/tts.mjs?failure');
  const {doc,inserted}=fixture(); let calls=0;
  install(doc,{AudioContext:Audio,load:async()=>{calls++;throw new Error('offline');}});
  const old=console.error;console.error=()=>{};
  try {await inserted[1].click();assert.match(inserted[2].textContent,/offline/);await inserted[1].click();assert.equal(calls,2);} finally {console.error=old;}
});
