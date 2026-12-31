/* Quiet independent audience bus. No timing, scoring or song gain changes. */
(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.BBCrowdAudio=api})(typeof globalThis!=='undefined'?globalThis:this,()=>{
'use strict';
const clips={load:['load-cheering','load-clapping'],fail:['fail-boo','fail-disapproval','fail-clapping'],win:['success-applause','success-claps'],menu:['menu-ambience']};
const gain={menu:.075,load:.17,fail:.17,win:.19};
/* Before the band has got going the hall is not silent: claps, cheers and whistles, one at a time, each cut from another place of the recordings,
 * at another speed and from another side of the room. The whistles are made here. warm (0-1) comes from the game: 1 before the song, falling to 0 as it takes off. */
const warm={gain:.13,gap:[.9,2.6],cuts:[['load-clapping',1.6,2.8],['load-cheering',1.1,2.4],['success-applause',1.8,3.0],['success-claps',1.2,2.4],['load-cheering',.8,1.6]]};
const whistles=[[[0,1500],[.16,2500],[.24,2450]],[[0,2300],[.10,2750],[.30,1650]],[[0,1900],[.12,2600],[.20,0],[.27,1900],[.42,2700],[.62,1500]],[[0,2500],[.09,0],[.14,2500],[.23,0],[.28,2550],[.50,2600]]];
function create({context,state,fetcher=url=>fetch(url),decode,random=Math.random,clock=()=>performance.now()}){
 let audio=null,cache=new Map(),retryAt=new Map(),last={},cue=null,voice=null,pending=null,generation=0;
 function stopVoice(immediate=false){generation++;pending=null;const old=voice;voice=null;if(!old)return;const t=old.ctx.currentTime;
   try{if(immediate){old.source.stop();old.source.disconnect();old.bus.disconnect()}else{old.bus.gain.cancelScheduledValues(t);old.bus.gain.setTargetAtTime(0,t,.025);old.source.stop(t+.12)}}catch(e){}
 }
 function stop(){cue=null;stopVoice(true)}
 function choose(kind){const a=clips[kind],options=a.filter(x=>x!==last[kind]);return last[kind]=options[Math.min(options.length-1,Math.floor(random()*options.length))]||a[0]}
 function request(kind){if(!clips[kind]||kind==='menu')return;cue={kind,file:choose(kind),until:clock()+((kind==='load')?16000:10000),played:false};sync()}
 // Warm only the same recordings as wait(). No playback, random choices or blocking.
 async function prepareWait(){
  const c=context();if(!c||audio!==c||c.state!=='running')return;
  for(const name of new Set(warm.cuts.map(x=>x[0]))){
   const s=state();
   if(audio!==c||c!==context()||c.state!=='running'||!s.eligible||!s.reactions||!s.load||s.volume===0)return;
   if(!cache.has(name)&&clock()>=(retryAt.get(name)||0))await buffer(name);
  }
 }
 function buffer(file){
  if(!cache.has(file)){
   const c=audio,entries=cache,retries=retryAt;
   const url='music/crowd/'+file+'.mp3';
   const promise=Promise.resolve().then(()=>decode?decode(c,url):Promise.resolve(fetcher(url)).then(r=>{if(!r.ok)throw Error('Crowd audio unavailable');return r.arrayBuffer()}).then(b=>c.decodeAudioData(b))).then(b=>{retries.delete(file);return b}).catch(()=>{
    if(entries.get(file)===promise){entries.delete(file);retries.set(file,clock()+4000)}
    return null;
   });
   entries.set(file,promise)
  }
  return cache.get(file)
 }
 function sync(){
  const c=context(),s=state();if(c!==audio){stopVoice(true);audio=c;cache=new Map();retryAt=new Map()}
  const volume=Number.isFinite(s.volume)?Math.max(0,Math.min(1,s.volume)):1;
  if(!c||!s.eligible||volume===0){stop();return}
  if(voice&&voice.volume!==volume){voice.volume=volume;try{voice.bus.gain.setTargetAtTime(gain[voice.kind]*volume,c.currentTime,.035)}catch(e){}}
  if(c.state!=='running'){if(voice||pending)stopVoice(true);return}
  if(cue&&(!s[cue.kind]||!s.reactions||clock()>cue.until))cue=null;
  const want=cue?cue.played?null:cue.file:s.menu?clips.menu[0]:null;
  // A played cue may still be sounding; it is retained while valid.
  if(voice&&cue?.played&&voice.file===cue.file)return;
  if(voice&&voice.file===want||pending?.file===want)return;
  if(voice||pending)stopVoice();
  if(!want)return;
  if(clock()<(retryAt.get(want)||0)){if(cue)cue.played=true;return}
  const current=generation,kind=cue?.kind||'menu',req=cue;
  pending={file:want};
  buffer(want).then(b=>{
    if(current!==generation)return;pending=null;const now=state();
    if(!b){if(req)req.played=true;return}
    const liveVolume=Number.isFinite(now.volume)?Math.max(0,Math.min(1,now.volume)):1;
    if(context()!==c||c.state!=='running'||!now.eligible||liveVolume===0||(req?cue!==req||!now.reactions||!now[kind]||clock()>req.until:cue||!now.menu))return;
    try{const source=c.createBufferSource(),bus=c.createGain();source.buffer=b;source.loop=kind==='menu';bus.gain.value=0;source.connect(bus);bus.connect(c.destination);
      voice={source,bus,file:want,ctx:c,kind,volume:liveVolume};if(req)req.played=true;
      source.onended=()=>{try{source.disconnect();bus.disconnect()}catch(e){}if(voice?.source===source)voice=null};
      source.start();bus.gain.setTargetAtTime(gain[kind]*liveVolume,c.currentTime,.035)
    }catch(e){if(req)req.played=true;stopVoice(true)}
  })
 }
 // ---- the wait before the song ----
 let next=0,order=[],hum=[];
 function hush(){for(const v of hum.splice(0))try{v.bus.gain.cancelScheduledValues(v.ctx.currentTime);v.bus.gain.setTargetAtTime(0,v.ctx.currentTime,.05);v.node.stop(v.ctx.currentTime+.3)}catch(e){}}
 function sound(c,node,start,len,level,side,hold){
  const bus=c.createGain(),pan=c.createStereoPanner?.(),end=()=>{try{node.disconnect();bus.disconnect();pan?.disconnect()}catch(e){}const i=hum.findIndex(v=>v.node===node);if(i>=0)hum.splice(i,1)};
  bus.gain.value=0;node.connect(bus);if(pan){pan.pan.value=side;bus.connect(pan);pan.connect(c.destination)}else bus.connect(c.destination);
  node.onended=end;start();const t=c.currentTime;bus.gain.setTargetAtTime(level,t,hold?.012:.12);bus.gain.setTargetAtTime(0,t+len-(hold?.03:.45),hold?.02:.16);node.stop(t+len+.25);hum.push({node,bus,ctx:c})
 }
 /** Called a few times a second by the game. level: 0 is silence. */
 function wait(level){
  const c=context(),s=state();if(c!==audio)sync();
  if(!c||c.state!=='running'||!s.eligible||!s.reactions||!(level>0)){if(hum.length)hush();next=0;return}
  const now=clock(),v=(Number.isFinite(s.volume)?Math.max(0,Math.min(1,s.volume)):1)*level;if(!v||now<next||hum.length>2)return;
  next=now+1000*(warm.gap[0]+random()*(warm.gap[1]-warm.gap[0]));const side=random()*1.5-.75;
  if(random()<.36&&c.createOscillator){const w=whistles[Math.min(whistles.length-1,Math.floor(random()*whistles.length))],o=c.createOscillator(),k=.88+.24*random(),t=c.currentTime,len=w[w.length-1][0]+.12;o.type='sine';let on=w[0][1];o.frequency.value=on*k;
   for(const [at,f] of w)if(f){if(on)o.frequency.linearRampToValueAtTime?.(f*k,t+at+.001);else o.frequency.setValueAtTime?.(f*k,t+at);on=f}else{o.frequency.setValueAtTime?.(1,t+at);on=0}
   sound(c,o,()=>o.start(),len,.030*v,side,true);return}
  if(!order.length)order=warm.cuts.map((x,i)=>[random(),i]).sort((a,b)=>a[0]-b[0]).map(x=>x[1]);
  const [file,a,b]=warm.cuts[order.pop()],len=a+random()*(b-a);
  buffer(file).then(buf=>{const n=state();if(!buf||context()!==c||c.state!=='running'||!n.eligible||!n.reactions||next===0)return;const q=c.createBufferSource();q.buffer=buf;if(q.playbackRate)q.playbackRate.value=.90+.22*random();const from=Math.max(0,(buf.duration||len)-len*1.15-.3)*random();
   try{sound(c,q,()=>q.start(0,from),len,warm.gain*v*(.65+.35*random()),side,false)}catch(e){}})
 }
 return {wait,prepareWait,request,sync,stop:()=>{next=0;hush();stop()},get cue(){return cue?.kind||null}};
}
return {create,clips,gain,warm};
});
