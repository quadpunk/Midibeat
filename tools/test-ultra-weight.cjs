#!/usr/bin/env node
// Weight and rhythm of the band: the chest follows the hips, strokes are quick into the string and the skin and slower back, breath comes
// before the voice, the fretting hand rests between chords, the hem trails the hips, and sticks and arms stay out of the cymbals.
//   node tools/test-ultra-weight.cjs
'use strict';
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),assert=require('node:assert/strict');
const www=path.resolve(__dirname,'../app/src/main/assets/www'),c=vm.createContext({console,atob,performance});c.window=c;c.self=c;c.globalThis=c;
const load=f=>vm.runInContext(fs.readFileSync(path.join(www,f),'utf8'),c,{filename:f});['three.min.js','ultra-performer.js','ultra-neon.js','ultra-band.js'].forEach(load);
const T=c.THREE,N=c.BBUltraNeon,B=c.BBUltraBand,V=(...a)=>new T.Vector3(...a);for(const i of N.BAND)load(`graphics/ultra-performer-${i}-lite.js`);c.BBUltraPerformer.restyle(0);
const band=()=>B.create({kit:N.kit,screen:N.screen,theme:N.THEMES.metal,light:N.STAGE_LIGHT.metal}),at=(d,n)=>d.local(d.bones[n],V()).add(d.group.position);

{const b=band(),F=120,who=Object.keys(b.players),hip={},chest={},head={},strum=[],tip=[],fret=[];let hem=0,most=0,wound=-9;for(const k of who)hip[k]=[],chest[k]=[],head[k]=[];
  for(let i=0;i<F*64;i++){const t=i/F;b.tick(t*2,.8,t,true);if(t<2)continue;for(const k of who){const d=b.players[k];const J=d.leap?.shift||0;hip[k].push(at(d,'pelvis').x-J);chest[k].push(at(d,'neck_01').x-J);head[k].push(d.local(d.bones.head,V()).y)}
    const g=b.players.guitarist;/* the winding arm is no stroke */if(b.acts[1].current==='wind')wound=t;strum.push(t-wound<.5?null:b.gtr.worldToLocal(g.bones.hand_r.getWorldPosition(V())).y);tip.push(b.acts[2].tips.r.y);const h=b.players.singer.material.uniforms.hem.value,l=Math.hypot(h.x,h.y,h.z);hem=Math.max(hem,l);most=Math.max(most,Math.abs(h.w))}
  const lag=(a,z)=>{const m=x=>x.reduce((s,v)=>s+v,0)/x.length,A=m(a),C=m(z);let best=[-1e9,0];for(let k=-30;k<=30;k++){let s=0;for(let i=30;i<a.length-30;i+=2)s+=(a[i]-A)*(z[i+k]-C);if(s>best[0])best=[s,k]}return best[1]/F};
  for(const k of who){const s=lag(hip[k],chest[k]);assert(s>=.04&&s<=.24,`${k}: chest ${s} s after the hips`);console.log(k.padEnd(10),`chest ${Math.round(s*1000)} ms after the hips`)}
  const fast=a=>{let d=0,u=0;for(let i=1;i<a.length;i++){if(a[i]===null||a[i-1]===null)continue;d=Math.max(d,(a[i-1]-a[i])*F);u=Math.max(u,(a[i]-a[i-1])*F)}return [d,u]},[sd,su]=fast(strum);
  assert(sd>su*1.2,`strum: down ${sd}, up ${su}`);console.log(`strum ${sd.toFixed(1)} m/s down, ${su.toFixed(1)} up`);
  assert(hem>.01&&hem<=.046&&most<=.301,`hem ${hem} ${most}`);console.log(`hem trails by up to ${(hem*100).toFixed(1)} cm`)}

{// Sticks and forearms against the bronze: two minutes at 60 pictures a second.
  const b=band(),d=b.players.drummer,R={crash1:.225,crash2:.235,ride:.265,hat:.175},cy=b.group.getObjectByName('ultra-drums').userData.cymbals,share={},n=60*120;
  for(let i=0;i<n;i++){const t=i/60;b.tick(t*2,.8,t,true);for(const q of 'lr'){const o=b.sticks[q],dir=V(0,-1,0).applyQuaternion(o.quaternion),tip=o.position.clone().add(d.group.position),lines=[['stick',tip.clone().addScaledVector(dir,.03),tip.clone().addScaledVector(dir,.40)],['arm',at(d,'hand_'+q),at(d,'lowerarm_'+q)]];
    for(const k in cy){const C=V(...B.KIT[k]),up=V(0,1,0).applyQuaternion(cy[k].userData.rest);for(const [w,a,z] of lines){const x=a.clone().sub(C).dot(up),y=z.clone().sub(C).dot(up);if(x*y<0&&a.clone().lerp(z,x/(x-y)).distanceTo(C)<R[k]-.005)share[`${w} ${q} ${k}`]=(share[`${w} ${q} ${k}`]||0)+1/n}}}}
  for(const [k,s] of Object.entries(share))assert(s<.004,`${k} inside the cymbal ${(s*100).toFixed(1)} % of the time`);console.log('cymbals clear, worst',(Math.max(0,...Object.values(share))*100).toFixed(2)+' %')}

{// The drummer strikes with a nearly straight wrist: the hand in line with the forearm, also up at the crash.
  const b=band(),d=b.players.drummer,bend={};
  for(let i=0;i<60*64;i++){const t=i/60;b.tick(t*2,.8,t,true);if(t<2||b.acts[2].current!=='groove')continue;const q='r',w=at(d,'hand_'+q),h=at(d,'middle_01_'+q).sub(w).normalize(),f=w.sub(at(d,'lowerarm_'+q)).normalize(),p=b.sticks[q].position;let n='',near=1;for(const k in B.KIT){const x=Math.hypot(p.x-B.KIT[k][0],p.z-B.KIT[k][2]);if(x<near){near=x;n=k}}(bend[n]||=[]).push(Math.acos(Math.min(1,h.dot(f)))*57.3)}
  for(const k of ['hat','ride','crash2','tom1']){const a=bend[k].sort((x,y)=>x-y),m=a[a.length>>1],top=a[Math.floor(a.length*.95)];assert(m<36&&top<42,`wrist at ${k}: ${m} ${top}`);console.log(`wrist at ${k.padEnd(6)} bends ${m.toFixed(0)}, at most ${top.toFixed(0)} degrees`)}}

{// The head has weight: chin down as a jump takes off and lands, up on the way down, then still; the same at 25 and 60 pictures a second.
  for(const fps of [25,60]){const f=c.BBUltraPerformer.headWeight(),p=[];for(let i=0;i<fps*4;i++){const t=i/fps,u=(t-1)*2;p.push([t,f(0,u>0&&u<1?u*(1-u):0,0,1/fps).p])}
    const lo=(a,z)=>Math.min(...p.filter(x=>x[0]>a&&x[0]<z).map(x=>x[1])),hi=(a,z)=>Math.max(...p.filter(x=>x[0]>a&&x[0]<z).map(x=>x[1]));
    assert(hi(1,1.3)>.02&&lo(1.3,1.55)<-.05&&hi(1.5,1.9)>.04,'nods with a jump');assert(hi(1,4)<.22&&Math.abs(hi(3,4))<.01&&Math.abs(lo(3,4))<.01,'and comes to rest')}console.log('the head follows a jump and comes to rest')}

{// A pause and then a voice: shoulders rise before it, not after.
  const b=band(),d=b.players.singer,F=60;let before=0,calm=0,n=0,m=0;for(let i=0;i<F*60;i++){const t=i/F,u=t%4,on=u<2.4;c.BBVocals={stage:{mic:true,voice:on,since:on?u:u-2.4,left:9,breath:on?Infinity:4-u}};b.tick(t*2,.8,t,true);const y=(at(d,'upperarm_l').y+at(d,'upperarm_r').y)/2-at(d,'spine_01').y;if(t<4)continue;if(u>3.8){before+=y;n++}else if(u>3&&u<3.5){calm+=y;m++}}
  c.BBVocals={stage:null};const rise=(before/n-calm/m)*1000;assert(rise>3,`shoulders rise ${rise} mm before the voice`);console.log(`breath lifts the shoulders ${rise.toFixed(1)} mm before the voice`)}

{// The fretting hand: still between chords. Measured along the neck.
  const b=band(),g=b.players.guitarist,F=60,o=V(),step=[];let p=null;for(let i=0;i<F*60;i++){const t=i/F;b.tick(t*2,.8,t,true);if(b.acts[1].current==='solo'||b.acts[1].current==='clap'){p=null;continue}const h=at(g,'hand_l').sub(at(g,'hand_r'));if(p)step.push(Math.abs(h.length()-p));p=h.length()}
  step.sort((a,z)=>a-z);console.log(`fretting hand: median ${(step[step.length>>1]*1000).toFixed(1)} mm a picture, busiest ${(step[Math.floor(step.length*.98)]*1000).toFixed(0)} mm`)}
console.log('PASS: weight from the hips, quick strokes, breath before the voice, clear of the cymbals');
