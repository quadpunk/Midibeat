// The Park's pop band: every joint stays a number in every move, no horns and no headbanging, and the new dances really move.
'use strict';
const assert=require('node:assert/strict'),path=require('node:path'),www=path.join(__dirname,'../app/src/main/assets/www');
globalThis.THREE=require(path.join(www,'three.min.js'));globalThis.window=globalThis;
const P=globalThis.BBUltraPerformer=require(path.join(www,'ultra-performer.js')),N=globalThis.BBUltraNeon=require(path.join(www,'ultra-neon.js')),B=require(path.join(www,'ultra-band.js'));
for(const id of [...N.BAND,'vocalist'])require(path.join(www,`graphics/ultra-performer-${id}-lite.js`));
const V=()=>new THREE.Vector3(),span=a=>Math.max(...a)-Math.min(...a);
for(const lead of N.LEADS){
  P.restyle(0,false,-1);const b=B.create({kit:N.kit,theme:N.THEMES.park,light:N.STAGE_LIGHT.park,lead,era:'pop'}),d=b.players.singer,seen=new Set(),track={};
  const check=where=>{for(const [who,p] of Object.entries(b.players))for(const [n,bone] of Object.entries(p.bones))for(const x of bone.matrixWorld.elements)assert(Number.isFinite(x),`${lead} ${where}: ${who} ${n}`)};
  let t=0,ph=0;const go=(beats,f)=>{for(let i=0;i<beats*15;i++){ph+=1/15;t+=1/30;b.tick(ph,.85,t,true);b.group.updateMatrixWorld(true);f?.()}};
  for(const voice of [null,{mic:false,voice:false,since:30,left:30},{mic:true,voice:true,since:0,left:9}]){globalThis.BBVocals={stage:voice};go(96,()=>{const now=b.acts[0].current;seen.add(now);check(now);const l=d.local(d.bones.hand_l,V()),r=d.local(d.bones.hand_r,V());(track[now]??=[]).push([l.y,r.y,d.local(d.bones.foot_l,V()).y])})}
  for(const n of ['horns','bang'])assert(!seen.has(n),lead+' no '+n);for(const n of ['disco','roll','run'])assert(track[n]?.length>60,lead+' dances '+n+': '+[...seen]);
  assert(span(track.disco.map(x=>x[0]))>.5,'disco: the arm goes up and down');assert(span(track.roll.map(x=>x[0]))>.1,'roll: the forearms turn');assert(span(track.run.map(x=>x[2]))>.12,'run: the knees lift');
  assert(b.group.getObjectByName('ultra-synth'),'a synth on its stand');console.log(lead,[...seen].join(', '))}
console.log('PASS pop band: finite joints, its own dances, no horns or headbanging');
