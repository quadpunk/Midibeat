#!/usr/bin/env node
// Vocal reduction: off and level 1 of everything else is the same sound one window later, the middle is turned down, sides and bass stay, and the song keeps its time.
'use strict';
const assert=require('node:assert/strict'),V=require('../app/src/main/assets/www/mic-vocal.js'),{N,HOP}=V,SR=48000;
const run=(level,f)=>{const p=V.splitter(SR,level),n=SR,a=[0,1].map(()=>new Float32Array(HOP)),o=[0,1].map(()=>new Float32Array(HOP)),out=[0,1].map(()=>new Float32Array(n));for(let i=0;i+HOP<=n;i+=HOP){for(let k=0;k<HOP;k++)[a[0][k],a[1][k]]=f((i+k)/SR);p(a[0],a[1],o[0],o[1]);out[0].set(o[0],i);out[1].set(o[1],i)}return out};
const power=x=>{let e=0;for(let i=SR/2;i<SR-HOP;i++)e+=x[i]*x[i];return 10*Math.log10(e/(SR/2-HOP)+1e-12)},tone=(f,t)=>.3*Math.sin(6.28318*f*t);
{const f=t=>[tone(440,t)+tone(97,t),tone(620,t)],o=run([1,1],f);let worst=0;for(let i=N*2;i<SR-HOP;i++){const x=f((i-(N-HOP))/SR);worst=Math.max(worst,Math.abs(o[0][i]-x[0]),Math.abs(o[1][i]-x[1]))}assert.ok(worst<2e-3,'nothing else is changed: '+worst)}
const before=power(Float32Array.from({length:SR},(_,i)=>tone(440,i/SR)));let last=0;
for(let l=1;l<4;l++){const middle=power(run(V.LEVELS[l],t=>[tone(440,t),tone(440,t)])[0])-before,side=power(run(V.LEVELS[l],t=>[tone(440,t),0])[0])-before,bass=power(run(V.LEVELS[l],t=>[tone(70,t),tone(70,t)])[0])-before;
 assert.ok(middle<last-4,'each step takes more of the middle: '+middle);assert.ok(side>-3.5,'an instrument on one side stays: '+side);assert.ok(bass>-1,'bass stays: '+bass);last=middle}
assert.ok(last<-30);
// Late by 43 ms: either started that much earlier or, when the song must start at once, that much further in.
const late=N/SR,at=(now,when,into,rate)=>{const [s,p]=V.ahead(now,when,into,rate,late);assert.ok(s>=now);return p+(10-(s+late))*rate};
for(const [now,when,into,rate] of [[1,3,0,1],[1,1,20,1],[1,1.01,5,.75],[2,4,7,.5]])assert.ok(Math.abs(at(now,when,into,rate)-(into+(10-when)*rate))<1e-9,'same place in the song at the same time');
(async()=>{let chromium;try{({chromium}=require('playwright'))}catch(e){console.log('PASS vocal reduction (no browser)');return}
 const U=require('./ultra-page.cjs'),app=await U.open();try{const {p,errors}=await U.page(app,{graphics:'low',ultra:false},{viewport:{width:640,height:360}});
  // In the browser's own sound engine: a click on one side comes out at the same sample with and without.
  const r=await p.evaluate(async()=>{const go=async on=>{const c=new OfflineAudioContext(2,48000,48000),b=c.createBuffer(2,24000,48000);for(let i=0;i<40;i++)b.getChannelData(0)[6000+i]=Math.sin(i/40*Math.PI);await BBMicVocal.prepare(c);const s=c.createBufferSource();s.buffer=b;let late=0;if(on)late=BBMicVocal.connect(c,s,c.destination,2);else s.connect(c.destination);const [when,into]=late?BBMicVocal.ahead(0,.1,0,1,late):[.1,0];s.start(when,into);const o=(await c.startRendering()).getChannelData(0);BBMicVocal.close();let m=0;o.forEach((v,i)=>{if(Math.abs(v)>Math.abs(o[m]))m=i});return [m,late]};return [await go(false),await go(true)]});
  assert.ok(r[1][1]>.04,'the worker is used');assert.ok(Math.abs(r[0][0]-r[1][0])<=3,'in time: '+r);assert.deepEqual(errors,[])}finally{await app.close()}
 console.log('PASS vocal reduction: the middle goes down, sides, bass and time stay')})().catch(e=>{console.error(e);process.exit(1)});
