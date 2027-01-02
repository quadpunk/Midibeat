/* Dance mode: steps for two feet, or two thumbs, made from what is heard in the song. Every step lies on a real hit; only which arrow it gets is decided here:
   feet take turns, a bar that sounds like an earlier one is stepped the same way (or mirrored), accents are jumps and the song's breaths are long notes.
   Pure: the same song and level always give the same steps. Lanes: 0 left, 1 down, 2 up, 3 right. */
(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.BBDance=api})(typeof globalThis!=='undefined'?globalThis:this,()=>{
'use strict';
const PADS=[0,1,3,5],WEIGHT=[1,1.15,1.1,.45,.7,.9,.9,1.6]; // kick, snare, clap, hi-hat, open hat, toms, crash
/* gap: shortest time between two steps, s. beats: and in beats. least: how clear a hit must be. jump: bars between two jumps. cross: the feet may cross. */
const LEVEL=Object.freeze({veryeasy:{gap:.66,beats:1.9,least:.75,jump:0,cross:0,same:3},easy:{gap:.42,beats:.95,least:.6,jump:0,cross:0,same:3},medium:{gap:.27,beats:.47,least:.42,jump:2,cross:0,same:2},adv:{gap:.19,beats:.47,least:.2,jump:1,cross:0,same:2},hard:{gap:.115,beats:.22,least:.05,jump:.5,cross:1,same:2}});
const hash=(a,b=0)=>{const x=Math.sin(a*127.1+b*311.7+5.3)*43758.5453;return x-Math.floor(x)};
/** Hits that sound together, how strong they are and where in the bar. hits: [{t, ins, acc}], more: tones of a melody, [[start, end, pitch, clarity]]. */
function moments(hits,{beat=.5,offset=0,more=[]}={}){
  const all=hits.map(h=>({t:h.t,w:(WEIGHT[h.ins]??.6)*(h.acc>0?1.25:h.acc<0?.7:1),crash:h.ins===7,snare:h.ins===1||h.ins===2,end:0})).concat(more.map(([a,b,,c=.5])=>({t:a,w:.45+.5*c,end:b}))).filter(h=>Number.isFinite(h.t)).sort((a,b)=>a.t-b.t),out=[];
  for(const h of all){const g=out[out.length-1];if(g&&h.t-g.t<.035){g.w=Math.max(g.w,h.w)+.25*Math.min(g.w,h.w);g.crash||=!!h.crash;g.snare||=!!h.snare;g.end=Math.max(g.end,h.end)}else out.push({t:h.t,w:h.w,crash:!!h.crash,snare:!!h.snare,end:h.end})}
  // Where the beat is: the strong hits know better than a first guess that is a little off.
  const fit=k=>out.reduce((n,g)=>{const q=Math.round((g.t-offset)/(beat/4))-k;return n+(q%4===0?g.w:0)},0);let shift=0,most=fit(0)*1.2;for(const k of [1,2,3]){const v=fit(k);if(v>most){most=v;shift=k}}offset+=shift*beat/4;
  for(const g of out){g.q=Math.round((g.t-offset)/(beat/4));const s=((g.q%16)+16)%16;g.bar=Math.floor(g.q/16);g.slot=s;g.score=g.w*(s===0?1.45:s%4===0?1:s%2===0?.55:.24)}
  return out}
/** The clearest moments with room between them. */
function pick(all,L,beat){const gap=Math.max(L.gap,Math.min(L.beats*beat,L.gap*2.2)),keep=[];
  for(const i of all.map((_,i)=>i).filter(i=>all[i].score>=L.least).sort((a,b)=>all[b].score-all[a].score||a-b)){let lo=0,hi=keep.length;while(lo<hi){const m=(lo+hi)>>1;if(keep[m]<i)lo=m+1;else hi=m}
    if((!lo||all[i].t-all[keep[lo-1]].t>=gap-.012)&&(lo===keep.length||all[keep[lo]].t-all[i].t>=gap-.012))keep.splice(lo,0,i)}
  return keep.map(i=>({...all[i]}))}
/** Every fourth bar takes a breath: what follows its clearest beat is left out, and that step is held. */
function breathe(steps,beat){const out=[];let until=-1;
  for(let i=0;i<steps.length;i++){const s=steps[i];if(s.t<until)continue;
    if(((s.bar%4)+4)%4===3&&s.slot===8&&s.w>=.9){until=s.t+1.45*beat;s.breath=true}out.push(s)}
  return out}
const mirror=l=>l===0?3:l===3?0:l;
/** Gives the steps their arrows. foot: 0 left, 1 right. */
function arrows(steps,L,beat,seed){
  const bars=new Map();for(const s of steps){if(!bars.has(s.bar))bars.set(s.bar,[]);bars.get(s.bar).push(s)}
  const at=[0,3],known=new Map();let foot=1,last=-1,run=0,before=-9;
  const put=(s,f,l)=>{s.foot=f;s.lane=l;at[f]=l;run=l===last?run+1:1;last=l;foot=f;before=s.t};
  for(const [bar,list] of bars){const key=list.map(s=>s.slot+(s.jump?'j':'')).join(),old=known.get(key);
    if(old&&old.used<(L.cross?3:4)&&list.length>1){
      // The same rhythm again: the same feet, turned around when the other foot is next.
      const f=1-foot,flip=old.steps[0].foot!==f,A=old.steps.map(x=>flip?{foot:1-x.foot,lane:mirror(x.lane)}:x);
      if(A[0].lane!==at[1-f]){old.used++;list.forEach((s,i)=>put(s,A[i].foot,A[i].lane));continue}}
    for(const s of list){const f=1-foot,other=at[1-f],quick=s.t-before<beat*.3;let best=null,cost=1e9;
      for(const l of [0,1,2,3]){const crossed=l===(f?0:3);
        if(l===other&&s.t-before<beat*2||crossed&&(!L.cross||quick||other!==1&&other!==2))continue;
        // A foot likes to move, but not far when it is quick; standing on the same two arrows soon gets dull.
        const c=(l===at[f]?(quick?.25:.85):0)+(crossed?.75:0)+(l===last?1.3*run:0)+(run>=L.same&&l===last?9:0)+(quick&&at[f]+l===3&&(l===1||l===2)?.5:0)+hash(seed+s.q,l)*.9;
        if(c<cost){cost=c;best=l}}
      put(s,f,best??(f?3:0))}
    known.set(key,{used:0,steps:list.map(({foot,lane})=>({foot,lane}))})}
  return steps}
const PAIRS=[[0,3],[0,3],[0,2],[1,3],[1,2],[0,1],[2,3]];
/** hits: [{t, ins, acc}] in order. Returns notes as the game wants them: {t, ins, pad, acc, end?}. */
function chart(hits,{diff='medium',beat=.5,offset=0,duration=Infinity,more=[]}={}){
  const L=LEVEL[diff]||LEVEL.medium;if(!(beat>.05))beat=.5;while(beat<.3)beat*=2;while(beat>1)beat/=2;
  const all=moments(hits,{beat,offset,more}),steps=breathe(pick(all,L,beat),beat),seed=hits.length%97;let jumped=-99;
  steps.forEach((s,i)=>{const room=Math.min(s.t-(steps[i-1]?.t??-9),(steps[i+1]?.t??1e9)-s.t);
    if(L.jump&&room>=(L.jump<2?.17:Math.max(.26,beat*.45))&&(s.q-jumped)/16>=L.jump&&(s.crash||s.slot===0&&s.bar%4===0||s.snare&&s.slot%4===0&&s.w>=1.3)){s.jump=true;jumped=s.q}});
  arrows(steps,L,beat,seed);const out=[],gaps=steps.slice(1).map((s,i)=>s.t-steps[i].t).sort((a,b)=>a-b),usual=gaps[gaps.length>>1]||beat;
  steps.forEach((s,i)=>{const next=steps[i+1]?.t??duration,free=next-s.t,tone=s.end-s.t;let end=0;
    // Held when the song leaves room: as long as the tone sounds, otherwise to half a beat before the next step.
    if(diff!=='veryeasy'&&!s.jump&&free>=beat*1.4&&free>.6&&(s.breath||free>=usual*1.6)&&(s.breath||tone>=beat||s.w>=.9&&s.slot%4===0))end=s.t+Math.min(free-beat*.5,Math.max(tone,beat*(s.breath?1:1.5)),beat*4);
    const acc=s.w>=1.5?1:0,note=l=>({t:s.t,ins:PADS[l],pad:l,acc,...(end?{end}:{})});
    if(s.jump)for(const l of PAIRS[hash(seed+s.q,7)*PAIRS.length|0])out.push(note(l));else out.push(note(s.lane))});
  return out}
return {chart,moments,LEVEL,PADS}});
