#!/usr/bin/env node
// The light show: lamps in rounds, every part of the song its own programme, dark before a drop and open on it, and never a flicker.
'use strict';
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),assert=require('node:assert');
const www=path.resolve(__dirname,'../app/src/main/assets/www'),c=vm.createContext({console,atob,performance});c.window=c;c.self=c;c.globalThis=c;
for(const f of ['three.min.js','timeline.js','ultra-performer.js','ultra-neon.js'])vm.runInContext(fs.readFileSync(path.join(www,f),'utf8'),c,{filename:f});
const N=c.BBUltraNeon,q=N.show,FPS=60,base={live:true,quiet:false,loud:true,build:0,since:99,next:99,part:0,seed:1,hits:null};
/** Runs the show; returns the lamps and the mean for every picture. */
const run=(s,beats,{bpm=120,from=0,calm=false}={})=>{const out=[];for(let i=0;i<beats*60/bpm*FPS;i++){const ph=from+i/FPS*bpm/60;N.conduct(ph,1/FPS,typeof s==='function'?s(ph):s,calm);out.push({ph,l:[...q.lamp],m:q.mean,low:q.low,base:q.base,room:q.room,name:q.name})}return out};
const mean=a=>a.reduce((x,v)=>x+v,0)/a.length;
/** Rises of a curve by more than d, counted per second. */
const flashes=(v,d=.35)=>{let n=0,low=v[0],high=v[0],up=false;for(const x of v){if(!up){low=Math.min(low,x);if(x>low+d){n++;up=true;high=x}}else{high=Math.max(high,x);if(x<high-d){up=false;low=x}}}return n/(v.length/FPS)};
// Every programme is used, a part keeps its own, and lamps go out and come back.
const seen=new Set();for(let part=0;part<90;part++){const r=run({...base,part},16,{from:part*16});seen.add(r[r.length-1].name);assert.equal(new Set(r.map(x=>x.name)).size,1,'one programme per part');
  for(let i=0;i<8;i++){const v=r.slice(60).map(x=>x.l[i]);assert(v.every(x=>x>=0&&x<=1));if(r[60].name!=='sway')assert(Math.max(...v)>.6&&Math.min(...v)<.2,`${r[60].name} lamp ${i} swells and rests ${Math.min(...v)} ${Math.max(...v)}`)}}
for(const n of N.PLAN.strong)assert(seen.has(n),'used: '+n);
// Halves really take turns.
{let part=0;while(run({...base,part},16,{from:part*16})[5].name!=='halves')part++;const r=run({...base,part},16,{from:part*16}).slice(60),L=r.map(x=>x.l[0]),R=r.map(x=>x.l[7]);assert(mean(L.map((v,i)=>v*R[i]))<.6*mean(L)*mean(R),'left and right alternate')}
// Sometimes the whole stage goes nearly black with two searchlights left, and opens again: a very large difference, but no flicker, and not for those who want calm.
for(const [name,round] of [['blackout',8],['pulse',4]]){let part=0;while(run({...base,part},16,{from:part*16})[5].name!==name)part++;const r=run({...base,part},16,{from:part*16}).slice(90),room=r.map(x=>x.room),dark=r.filter(x=>x.room<.12),light=r.filter(x=>x.room>.95);
  assert(dark.length>r.length*.2&&light.length>r.length*.3,name+' '+dark.length+' '+light.length);const end=x=>((x.ph%round)+round)%round,spot=r.filter(x=>end(x)>round/2-.15&&end(x)<round/2-.02);assert(spot.length&&spot.every(x=>x.l.filter(v=>v>.7).length===2&&x.l.filter(v=>v<.15).length===6),'two searchlights');assert(mean(light.map(x=>x.m))>.8);
  assert(Math.abs(flashes(room,.5)-2/round)<.09&&flashes(room,.5)<=.6,name+' '+flashes(room,.5));assert(run({...base,part},16,{from:part*16,calm:true}).every(x=>x.room>.75),'calm keeps the light on')}
// Never faster than about twice a second, whatever the tempo and however busy the drums. Half of that without big changes for players who want calm.
for(const bpm of [70,120,174,220]){const s=60/bpm,near=.42/s,every=n=>{const k=Math.max(1,Math.ceil(near/n))*n;return Float64Array.from({length:Math.floor(900/k)},(_,i)=>i*k)},hits={kick:every(.5),snare:every(1),crash:every(8)};
  for(let part=0;part<12;part++){const r=run({...base,part,hits},16,{bpm,from:part*16});for(const v of [r.map(x=>x.m),...[0,3,7].map(i=>r.map(x=>x.l[i]))])assert(flashes(v)<=2.4,`${r[9].name} at ${bpm}: ${flashes(v)} a second`);
    const k=run({...base,part,hits},16,{bpm,from:part*16,calm:true}).slice(60);for(let i=1;i<k.length;i++)assert(Math.abs(k[i].m-k[i-1].m)<.02,'calm');assert(Math.max(...k.map(x=>x.m))-Math.min(...k.map(x=>x.m))<.42)}}
// Quiet: deep colour and the lamps over the middle. Build: the row fills from the outside. Before the drop dark, on it everything.
{const quiet=run({...base,loud:false,quiet:true},16).slice(120),l=quiet[quiet.length-1].l;assert(l[0]<.1&&l[7]<.1&&l[3]>.2&&quiet.every(x=>x.base>.55&&x.m<.25));
  const early=run({...base,build:.3,next:6},8).pop(),late=run({...base,build:1,next:1},8).pop();assert(early.m<late.m*.5&&late.l[3]>.8&&early.l[0]>=.05-1e-9,'fills '+early.m+' '+late.m);
  const dark=run({...base,next:.2},2).pop();assert(dark.m<.05&&dark.base<.2&&dark.low<.2,'dark '+dark.m);const drop=run(ph=>({...base,since:ph/2}),1);assert(Math.max(...drop.map(x=>x.m))>.8,'opens');}
// The drums it heard: the snare programme follows the strokes, not the clock. A voice lights the middle.
{const hits={kick:Float64Array.of(1),snare:Float64Array.of(5.3,9.7),crash:new Float64Array()};assert(Math.abs(N.struck('snare',6,{hits})-.7)<1e-9&&N.struck('snare',2,{hits})===99&&Math.abs(N.struck('snare',12,{hits})-2.3)<1e-9);
  c.BBVocals={stage:{voice:true}};const v=run({...base,loud:false,quiet:true},8).pop();assert(v.l[3]>.44&&v.l[0]<.1,'the singer is lit');delete c.BBVocals}
// Menus: a slow sway without a song.
{const r=run({...base,live:false},32).slice(60);assert(r.every(x=>x.name==='sway')&&flashes(r.map(x=>x.l[0]))<.3)}
// With the menu tune the menu has the same show: every other sixteen beats the stage goes nearly black and opens again. Calm for those who want calm.
{const s={live:false,menu:true,build:0,since:99,next:99,seed:0,part:0,hits:null};for(const bpm of [100,132]){const r=run(s,256,{bpm}),names=new Set(r.map(x=>x.name));assert(r[30].name==='wave'&&names.has('blackout')&&names.has('pulse')&&names.size>=6);const m=r.slice(60),dark=m.filter(x=>x.room<.12).length/m.length;assert(dark>.12&&dark<.35&&m.filter(x=>x.room>.95).length>m.length*.55,'menu '+dark);assert(flashes(m.map(x=>x.room),.5)<=.6&&[0,3,7].every(i=>flashes(m.map(x=>x.l[i]))<=2.4))}
  assert(run(s,256,{calm:true}).every(x=>x.room>.75));N.listen(null,0,0,true);assert(N.song.menu&&!N.song.live);N.listen(null);assert(!N.song.menu)}
// Parts are found where the sound changes character, at a musical distance, and never in an even song.
{const T=c.BBTimeline,src=fs.readFileSync(path.join(www,'timeline.js'),'utf8');assert(/PART:9/.test(src));const s={parts:[10,40,70],quiet:[],drops:[],builds:[],level:new Float32Array(400)};assert.deepEqual([5,10,41,80].map(t=>T.at(s,t).part),[0,1,2,3])}
console.log('PASS light show:',[...seen].join(', '));
