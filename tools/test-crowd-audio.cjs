const assert=require('node:assert/strict');
const {create,gain}=require('../app/src/main/assets/www/crowd-audio.js');
const wait=()=>new Promise(r=>setImmediate(r));
const param=()=>({value:0,cancelScheduledValues(){},setTargetAtTime(v){this.value=v}});
const sources=[];let deferred=null;
const ctx={state:'running',currentTime:0,destination:{},decodeAudioData:async b=>({duration:5,file:b}),createGain:()=>({gain:param(),connect(){},disconnect(){}}),createBufferSource(){let s={loop:false,connect(bus){this.bus=bus},disconnect(){},start(){this.started=true},stop(){this.stopped=true;this.onended?.()}};sources.push(s);return s}};
let now=0,state={eligible:true,reactions:true,menu:true,load:false,fail:false,win:false};
const a=create({context:()=>ctx,state:()=>state,fetcher:async url=>{if(deferred)await deferred;return {ok:true,arrayBuffer:async()=>url}},random:()=>0,clock:()=>now});
const active=()=>sources.filter(s=>s.started&&!s.stopped);
const current=()=>active().at(-1);
async function sync(){a.sync();await wait();await wait()}
(async()=>{
 await sync();assert.equal(active().length,1);assert(current().loop);assert.equal(current().bus.gain.value,gain.menu);
 assert(current().buffer.file.endsWith('menu-ambience.mp3'));await sync();assert.equal(sources.length,1);
 state.volume=.5;await sync();assert.equal(current().bus.gain.value,gain.menu*.5);state.volume=0;await sync();assert.equal(active().length,0);state.volume=1;await sync();assert(current().loop);
 state.load=true;a.request('load');await wait();assert.equal(active().length,1);assert(!current().loop);assert(current().buffer.file.endsWith('load-cheering.mp3'));
 state.load=false;state.menu=false;await sync();assert.equal(active().length,0);
 state.load=true;a.request('load');await wait();assert(current().buffer.file.endsWith('load-clapping.mp3'));state.load=false;await sync();
 state.fail=true;a.request('fail');await wait();assert(current().buffer.file.endsWith('fail-boo.mp3'));assert.equal(active().length,1);
 let n=sources.length;current().stop();await sync();assert.equal(sources.length,n,'once per failed run');
 state.fail=false;state.win=true;state.menu=true;a.request('win');await wait();assert(current().buffer.file.endsWith('success-applause.mp3'));current().stop();await sync();assert.equal(active().length,0);
 state.win=false;await sync();assert(current().loop);
 state.eligible=false;await sync();assert.equal(active().length,0);state.eligible=true;await sync();assert(current().loop);
 // Delayed decoded cue must not play after exit; current menu may resume normally.
 let resolve;deferred=new Promise(r=>resolve=r);state.win=true;a.request('win');await wait();state.win=false;state.menu=false;await sync();resolve();await wait();deferred=null;assert.equal(active().length,0,'no stale delayed applause');
 state.reactions=false;state.fail=true;a.request('fail');await sync();assert.equal(active().length,0,'muted reaction');state.fail=false;
 state.reactions=true;state.load=true;ctx.state='suspended';a.request('load');await sync();assert.equal(active().length,0);ctx.state='running';await sync();assert.equal(active().length,1,'gesture resume starts still-valid cue');
 state.load=false;await sync();state.eligible=false;await sync();assert.equal(active().length,0);
 // Failed fetch/decode should be retried after a cooldown, not cached forever.
 let attempts=0;state.eligible=true;state.menu=true;state.reactions=true;
 const retry=create({context:()=>ctx,state:()=>state,clock:()=>now,fetcher:async url=>{attempts++;return {ok:attempts>1,arrayBuffer:async()=>url}}});
 retry.sync();await wait();await wait();assert.equal(attempts,1);assert.equal(active().length,0);
 retry.sync();await wait();assert.equal(attempts,1);now+=3999;retry.sync();await wait();assert.equal(attempts,1);
 now+=1;retry.sync();await wait();await wait();assert.equal(attempts,2);assert.equal(active().length,1);assert(current().loop);retry.stop();
 // The hall before the song: varied, never more than a few at once, silent as soon as the band has got going.
 {const {warm}=require('../app/src/main/assets/www/crowd-audio.js'),made=[];let r=7;const rnd=()=>(r=(r*16807)%2147483647)/2147483647,node=kind=>({kind,frequency:param(),playbackRate:{value:1},connect(b){this.bus=b},disconnect(){},start(w,from){this.from=from;made.push(this)},stop(t){this.until=t}});
  const c2={state:'running',currentTime:0,destination:{},createGain:()=>({gain:param(),connect(){},disconnect(){}}),createStereoPanner:()=>({pan:{value:0},connect(){},disconnect(){}}),createOscillator:()=>node('whistle'),createBufferSource:()=>node('clip')},st={eligible:true,reactions:true,volume:1};let t=0;
  const h=create({context:()=>c2,state:()=>st,clock:()=>t,random:rnd,decode:async(c,url)=>({duration:6,url})}),live=()=>made.filter(n=>!n.ended);
  const run=async(sec,level)=>{for(let i=0;i<sec*10;i++){t+=100;c2.currentTime=t/1000;for(const n of made)if(!n.ended&&n.until<=c2.currentTime){n.ended=true;n.onended?.()}h.wait(level);await wait();assert(live().length<=4)}};
  await run(40,1);assert(made.length>14&&made.length<45,made.length+' sounds in 40 s');assert(made.some(n=>n.kind==='whistle'));assert(new Set(made.filter(n=>n.buffer).map(n=>n.buffer.url)).size>=3,'different recordings');for(const n of made.filter(n=>n.buffer))assert(n.from>=0&&n.from<6);assert(warm.gain<=gain.load,'quieter than the cheer');
  const n0=made.length;await run(4,0);assert.equal(live().length,0,'silent once the song is under way');await run(5,0);assert.equal(made.length,n0);st.volume=0;await run(5,1);assert.equal(made.length,n0,'muted');st.volume=1;st.reactions=false;await run(5,1);assert.equal(made.length,n0)}
 console.log('PASS: menu retry after failed load, quiet menu loop, varied load cues, success/fail once, mute, suspended gesture, navigation and stale decode cleanup');
})().catch(e=>{console.error(e);process.exit(1)});
