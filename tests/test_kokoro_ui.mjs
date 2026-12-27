import {test} from 'node:test';
import assert from 'node:assert/strict';
import {installKokoro} from '../src/assets/kokoro-ui.mjs';

function fixture() {
  const inserted=[]; const workers=[]; const sources=[];
  const article={querySelector:()=>({nextSibling:null}), insertBefore() {}};
  const spans=['sa','ta'].map(text=>({closest:()=>article,cloneNode:()=>({textContent:text,querySelectorAll:()=>[]}),after:(...n)=>inserted.push(...n)}));
  const doc={querySelectorAll:()=>spans,createElement:()=>({setAttribute(){},addEventListener(_,fn){this.click=fn;}})};
  let played;
  class Audio {constructor(){this.destination={};} resume(){return Promise.resolve();} createBuffer(channels,length,rate){assert.equal(rate,24000);return {copyToChannel(a){played=a}};} createBufferSource(){const s={connect(){},start(){},stop(){this.stopped=true;}};sources.push(s);return s;}}
  class Worker {constructor(url,options){assert.match(String(url),/kokoro-worker\.mjs$/);assert.equal(options.type,'module');workers.push(this);} postMessage(message){this.request=message;} terminate(){this.terminated=true;} send(data){this.onmessage({data:{id:this.request.id,...data}});}}
  installKokoro(doc,{AudioContext:Audio,Worker});
  return {inserted,workers,sources,get played(){return played;}};
}

test('playback requests worker inference and plays transferred PCM', async()=>{
  const f=fixture();const click=f.inserted[0].click();const w=f.workers[0];
  assert.equal(w.request.text,'sa');w.send({type:'generating'});assert.equal(f.inserted[1].textContent,' Generating audio locally…');
  w.send({type:'result',audio:new Float32Array([.5]),sampling_rate:24000});await click;
  assert.deepEqual([...f.played],[.5]);assert.equal(f.inserted[1].textContent,' Playing.');
  f.sources[0].onended();assert.equal(f.inserted[1].textContent,'');
});

test('new request cancels busy worker and ignores stale results', async()=>{
  const f=fixture();const first=f.inserted[0].click();const old=f.workers[0];const second=f.inserted[2].click();
  assert.equal(old.terminated,true);const next=f.workers[1];old.send({type:'result',audio:new Float32Array([.1]),sampling_rate:24000});
  next.send({type:'result',audio:new Float32Array([.8]),sampling_rate:24000});await Promise.all([first,second]);
  assert.equal(f.sources.length,1);assert.ok(Math.abs(f.played[0]-.8)<1e-6);assert.equal(f.inserted[0].disabled,false);
});

test('worker failures are visible and retry creates a fresh worker', async()=>{
  const f=fixture();const first=f.inserted[0].click();f.workers[0].onerror({message:'worker crashed'});await first;
  assert.match(f.inserted[1].textContent,/worker crashed/);const retry=f.inserted[0].click();assert.equal(f.workers.length,2);
  f.workers[1].send({type:'error',message:'Unsupported IPA symbols: x'});await retry;assert.match(f.inserted[1].textContent,/Unsupported IPA/);
});
