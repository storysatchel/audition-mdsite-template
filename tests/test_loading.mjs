import { test } from 'node:test';
import assert from 'node:assert/strict';
import { installPlayback } from '../src/assets/tts.mjs';
function fixture() {
  const nodes=[], header={nextSibling:{}}, article={querySelector:()=>header,insertBefore:n=>nodes.push(n)};
  const span=ipa=>({closest:()=>article,cloneNode:()=>({textContent:ipa,querySelectorAll:()=>[]}),after:(...n)=>nodes.push(...n)});
  const doc={querySelectorAll:()=>[span('a'),span('s')],createElement:()=>({setAttribute(){},addEventListener(_,fn){this.click=fn;}})};
  return {doc,nodes};
}
class Audio { constructor(){this.destination={};} resume(){return Promise.resolve();} decodeAudioData(){return Promise.resolve({});} createBufferSource(){return {connect(){},start(){},stop(){}};} }
const voice={phonemes:{symbols:['a','s'],open_marker:'[',close_marker:']'},speaker:'v',localFetch:async()=>new Response(new Uint8Array([1]))};
test('shows the active request progress and GPU preparation after downloads',async()=>{
  const {doc,nodes}=fixture(); let progress, resolve;
  installPlayback(doc,{AudioContext:Audio,load:p=>{progress=p;return new Promise(r=>resolve=r)}});
  const a=nodes[1].click(); const b=nodes[3].click();
  progress({loaded:40,total:100,fetched:20});
  assert.match(nodes[4].textContent,/40%/);
  progress({loaded:100,total:100,fetched:60});
  assert.match(nodes[4].textContent,/prepar/i);
  resolve(voice); await Promise.all([a,b]);
  assert.notEqual(nodes[2].textContent,' Playing.'); assert.equal(nodes[4].textContent,' Playing.');
});
