/* MIDI-Beat: singing, bass and guitar as instruments. Asks the background worker which notes are heard, and turns them into notes on the lanes.
 * Pure functions plus one worker; nothing leaves the device and the drums are not touched. */
(function(root,factory){const api=factory(root);if(typeof module==='object'&&module.exports)module.exports=api;else root.BBParts=api})(typeof globalThis!=='undefined'?globalThis:this,root=>{'use strict';
/* A saved analysis older than this is made again; each part has its own number, so a change to one does not cost the other. */
const VERSION=4,BASS_VERSION=4,GUITAR_VERSION=1,versionOf=part=>part==='bass'?BASS_VERSION:part==='guitar'?GUITAR_VERSION:VERSION,FEWEST=12;
/* Fewer notes a minute than this on Hard, over the whole song, and the game asks before it is played. */
const ENOUGH=Object.freeze({sing:60,bass:70,guitar:70});
/* Shortest time between two notes per level, in seconds. */
const GAP=Object.freeze({veryeasy:.62,easy:.44,medium:.27,adv:.18,hard:.11}),PAUSE=1.2;
/* Lanes that follow the melody: up goes right, the same pitch stays, another pitch moves, and the whole follows where the phrase lies.
 * The least total cost over each phrase, so a run has room for its last note already at the first. */
function lanes(t,p,L=4){const out=new Array(t.length).fill(0);let a=0;
  while(a<t.length){let b=a+1;while(b<t.length&&t[b]-t[b-1]<=PAUSE)b++;
    // The surroundings decide what is high and low: a quiet verse uses all lanes too.
    const w=p.slice(Math.max(0,a-12),b+12).sort((x,y)=>x-y),q=f=>{const i=(w.length-1)*f,k=i|0;return w[k]+(w[Math.min(w.length-1,k+1)]-w[k])*(i-k)},lo=q(.08),hi=q(.92),mid=(lo+hi)/2,span=Math.max(hi-lo,5),home=i=>Math.max(0,Math.min(1,(p[i]-mid)/span+.5))*(L-1);
    let C=Array.from({length:L},(_,j)=>.55*Math.abs(j-home(a)));const from=[];
    for(let i=a+1;i<b;i++){const d=p[i]-p[i-1],want=Math.sign(d)*(Math.abs(d)<=4?1:Math.abs(d)<=9?2:3),N=[],F=[];
      for(let j=0;j<L;j++){let best=Infinity,k0=0;for(let k=0;k<L;k++){const s=j-k,c=C[k]+(d?.35*Math.abs(s-want)+(Math.sign(s)!==Math.sign(d)?1.5*(s?1:.75):0):s?1.6:0);if(c<best){best=c;k0=k}}N[j]=best+.55*Math.abs(j-home(i));F[j]=k0}
      C=N;from.push(F)}
    let j=C.indexOf(Math.min(...C));for(let i=b-1;i>=a;i--){out[i]=j;if(i>a)j=from[i-a-1][j]}a=b}
  return out}
/* Fewer notes for the easier levels. What stays: first in a phrase, long notes, notes on the beat, clear ones. */
function thin(notes,gap,{beat=.5,offset=0}={}){
  const w=notes.map(([a,b,,c=.5],i)=>{const near=d=>Math.abs((a-offset)/d-Math.round((a-offset)/d))*d<.06;return (i&&a-notes[i-1][0]<=PAUSE?0:2)+Math.min(1.2,(b-a)*1.5)+(near(beat)?.9:near(beat/2)?.35:0)+c*.6}),keep=[];
  for(const i of w.map((_,i)=>i).sort((x,y)=>w[y]-w[x]||x-y)){let lo=0,hi=keep.length;while(lo<hi){const m=(lo+hi)>>1;if(keep[m]<i)lo=m+1;else hi=m}
    if((lo===0||notes[i][0]-notes[keep[lo-1]][0]>=gap-.004)&&(lo===keep.length||notes[keep[lo]][0]-notes[i][0]>=gap-.004))keep.splice(lo,0,i)}
  return keep.map(i=>notes[i])}
/* Notes a minute on Hard, whichever level is chosen: the easier ones are meant to be sparse. */
function perMinute(notes,seconds){return seconds>0?thin(notes,GAP.adv).length*60/seconds:0}
const enough=(notes,part,seconds)=>perMinute(notes,seconds)>=(ENOUGH[part]??0);
/* How long each kept note sounds. A word drawn out over notes this level leaves out is one long note. */
function ends(kept,all,joined=.09){let j=0;return kept.map(([a,b],i)=>{const stop=kept[i+1]?.[0]??Infinity;while(j<all.length&&all[j][0]<=a+1e-6)j++;for(let k=j;k<all.length&&all[k][0]<stop&&all[k][0]-b<=joined;k++)b=Math.max(b,all[k][1]);return b})}
/* Lyrics with times know where somebody sings. They are trusted only when they agree with most of what was heard. */
function within(notes,phrases,slack=.6){if(!phrases?.length)return notes;const ok=notes.filter(([a])=>phrases.some(([x,y])=>a>=x-slack&&a<=y+slack));return ok.length>=notes.length*.7?ok:notes}
/* Four lanes use the pads kick, snare, hat and tom; eight use all. */
const PADS=[0,1,3,5];
/* The vocals are heard a little after they begin, measured over 14 songs; the bass and the guitar are not. Seconds. */
const LATE=Object.freeze({sing:.02,bass:0,guitar:0});
function chart(notes,{part='sing',diff='medium',lanes:L=4,beat,offset,phrases}={}){const all=part==='sing'?within(notes,phrases):notes,n=thin(all,GAP[diff]??GAP.medium,{beat,offset}),/* A word is drawn out over several tones. A string rings only as long as its own note: notes that were left out are new strokes. */e=part==='sing'?ends(n,all):n.map(x=>x[1]),k=lanes(n.map(x=>x[0]),n.map(x=>x[2]),L);return n.map(([t],i)=>({t:Math.max(0,t-(LATE[part]||0)),ins:L===4?PADS[k[i]]:k[i],end:e[i]-(LATE[part]||0)}))}
/* Can these pads tell how long they are held? Measured from the presses themselves: a person never lets go after exactly the same time again and again.
 * down(id,ms) and up(id,ms) return 'no', 'can' or null, null until it is certain. */
const HOLD_TEST=Object.freeze({presses:6,same:4,instant:12,long:300,spread:40,silent:2000});
function holdTest(){const open=new Map(),last=new Map(),times=[];let lost=0,same=0,seen=null;
  return {get seen(){return seen},
    // Struck again without ever having been let go: the pads never say when.
    down(id,t){const was=open.get(id);if(was!=null&&t-was>HOLD_TEST.silent&&!times.length&&++lost>=4)seen='no';open.set(id,t);return seen},
    // Each pad is compared with itself: a module can have a time of its own for every pad.
    up(id,t){const a=open.get(id);if(a==null)return seen;open.delete(id);lost=0;const d=Math.max(0,t-a),was=last.get(id);last.set(id,d);times.push(d);if(times.length>HOLD_TEST.presses)times.shift();
      if(was!=null){same=Math.abs(d-was)<=HOLD_TEST.same?same+1:0;if(Math.max(d,was)>=HOLD_TEST.long&&Math.abs(d-was)>=HOLD_TEST.spread)seen='can'}
      if(same>=HOLD_TEST.presses-1||times.length===HOLD_TEST.presses&&Math.max(...times)<=HOLD_TEST.instant)seen='no';return seen}}}
/* The bass one version back differs only for songs with too few notes; the others need not be listened to again. */
const valid=(r,part='sing',seconds=0)=>!!r&&Array.isArray(r.notes)&&(r.v===versionOf(part)||part==='bass'&&seconds>0&&r.v===BASS_VERSION-1&&enough(r.notes,part,seconds));
const file=u=>root.fetch(u).then(r=>{if(!r.ok)throw new Error(u+' '+r.status);return r.arrayBuffer()});
async function channels(buf){let b=buf;
  if(buf.sampleRate!==44100){const o=new root.OfflineAudioContext(Math.min(2,buf.numberOfChannels),Math.ceil(buf.duration*44100),44100),s=o.createBufferSource();s.buffer=buf;s.connect(o.destination);s.start();b=await o.startRendering()}
  return [0,1].map(c=>b.getChannelData(Math.min(c,b.numberOfChannels-1)).slice())}
/* {promise, stop}. busy() is asked five times a second; while it says true (somebody is playing) the work stands still. */
function listen(buf,part,{busy=()=>false,progress=()=>{}}={}){let worker=null,timer=0,over=false,settle=null;const stop=()=>{over=true;root.clearInterval(timer);worker?.terminate();worker=null};
  const promise=(async()=>{const [voice,model]=await Promise.all([part==='sing'?file('vocals/model.bin'):null,file(`parts/${part}.bin`)]);if(over)return null;const [L,R]=await channels(buf);if(over)return null;
    return await new Promise((res,rej)=>{let held=false;settle=res;worker=new root.Worker('parts/worker.js?v='+BASS_VERSION+'.'+GUITAR_VERSION);worker.onerror=e=>rej(new Error(e.message||'part worker'));
      worker.onmessage=({data:d})=>{if(d.error)rej(new Error(d.error));else if(d.done)res(d.notes);else progress(d.progress)};
      timer=root.setInterval(()=>{const h=!!busy();if(h!==held)worker?.postMessage({hold:held=h})},200);worker.postMessage({part,voice,model,L,R},[voice,model,L.buffer,R.buffer].filter(Boolean))})})().finally(stop);
  return {promise,stop(){stop();settle?.(null)}}}
return {VERSION,versionOf,FEWEST,ENOUGH,GAP,lanes,thin,perMinute,enough,ends,holdTest,within,chart,valid,listen};
});
