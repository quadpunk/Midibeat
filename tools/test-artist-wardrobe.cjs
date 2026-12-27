#!/usr/bin/env node
// Second tops of the DJs, no striped clothes, varied hair in the crowd, the singers' arms-out sway, the bassist's rocking bass and the stage out to the wall.
'use strict';
const assert=require('node:assert/strict'),path=require('node:path'),www=path.join(__dirname,'../app/src/main/assets/www');
globalThis.THREE=require(path.join(www,'three.min.js'));globalThis.window=globalThis;const V=(...a)=>new THREE.Vector3(...a);
const P=globalThis.BBUltraPerformer=require(path.join(www,'ultra-performer.js')),N=globalThis.BBUltraNeon=require(path.join(www,'ultra-neon.js')),B=require(path.join(www,'ultra-band.js')),D=require(path.join(www,'ultra-dance.js'));
for(const id of ['neon','ibiza',...N.BAND,'vocalist'])require(path.join(www,`graphics/ultra-performer-${id}-lite.js`));
// Without the extra file the DJ keeps the first top.
P.restyle(0,false,false,0);assert(P.create('neon').mesh.geometry.attributes.position.count>5000);
for(const id of ['neon','ibiza'])require(path.join(www,`graphics/ultra-wear-${id}.js`));
const parts=d=>{const g=d.mesh.geometry,wrist=d.info.hand_l.head.x;const S=g.attributes.surf.array,P=g.attributes.position.array,o={cloth:0,arm:0,hand:0,n:g.attributes.position.count};for(const i of new Set(g.index.array)){if(S[i*4+2]%8===1)o.cloth++;if(S[i*4]<20){const x=Math.abs(P[i*3]),y=P[i*3+1];if(x>.20&&x<wrist-.07&&y<1.45)o.arm++;if(x>wrist+.02)o.hand++}}return o};
for(const id of ['neon','ibiza']){P.restyle(0,false,false,-1);const a=parts(P.create(id)),seen=new Set();
  P.TOPS[id].list.forEach((top,i)=>{P.restyle(0,false,false,i);const d=P.create(id),g=d.mesh.geometry,b=parts(d);seen.add(top.cut);assert(b.n<=65535);assert(g.index.array.reduce((m,i)=>Math.max(m,i),0)<b.n);assert(b.cloth>1000,id+' has a top');assert(b.arm===0,`${id} ${top.cut}: no bare skin under the sleeves (${b.arm})`);assert(b.hand>a.hand*.6,id+' keeps the hands');
    for(const k in g.attributes)assert.equal(g.attributes[k].count,b.n,k)});assert(seen.has('hoodie'));if(id==='ibiza')assert(seen.has('sweater'));console.log(id,[...seen].join(', '),'ok')}
const flat=o=>o&&typeof o==='object'?('p' in o&&Array.isArray(o.p)?[o.p[0]]:[]).concat(...Object.values(o).filter(x=>x&&typeof x==='object'&&!Array.isArray(x)||Array.isArray(x)&&typeof x[0]==='object'||Array.isArray(x)&&x.some(y=>y&&y.p)).map(flat)):[];
for(const [w,o] of [['wardrobe',P.WARDROBE],['tops',P.TOPS]])for(const k of flat(o))assert(k!==1&&k!==4,'striped clothes in '+w);
// Crowd: several kinds of hair in every venue, caps included, and nobody in stripes.
for(const v of ['neon','ibiza','metal']){const n={hat:0,own:0,crop:0,mohawk:0};for(let i=0;i<600;i++){const l=D.look(v,i);assert(l.top!==1);n[l.hat?'hat':['own','crop','mohawk'][l.cut]]++;assert(!(l.hat&&l.cut===2),'no mohawk under a hat')}for(const k in n)assert(n[k]>=(k==='mohawk'?6:80),v+' '+k+' '+n[k]);assert(n.own<390,v+': not everybody with the same hair');if(v==='metal')assert(n.mohawk>60);console.log('crowd',v,JSON.stringify(n))}
// The band.
for(const lead of N.LEADS){globalThis.BBVocals={stage:null};const b=B.create({kit:N.kit,theme:N.THEMES.metal,light:N.STAGE_LIGHT.metal,lead,depth:4,foot:3}),d=b.players.singer,low=b.players.bassist;const go=(from,to,f)=>{for(let i=0;i<=(to-from)*30;i++){const ph=from+i/30;b.tick(ph,.85,ph/2,true);b.group.updateMatrixWorld(true);f(ph)}};
  const hand=(p,q)=>d.local(d.bones['hand_'+q],V()),swing=(mode,voice)=>{globalThis.BBVocals={stage:voice};let s=0;const y=[],x=[],hip=[],both=[];go(0,96,ph=>{if(b.acts[0].current!==mode){s=ph;return}if(ph-s<2.5)return;const l=hand(d,'l'),r=hand(d,'r');y.push(l.y);x.push(l.x);both.push(-r.x);hip.push(d.group.position.x)});const span=a=>Math.max(...a)-Math.min(...a);assert(x.length>30,mode+' is used');return {arm:Math.min(...x),other:Math.min(...both),up:span(y),hip:span(hip)}};
  const free=swing('sway',{mic:false,voice:false,since:30,left:30}),sung=swing('glide',{mic:true,voice:true,since:0,left:9});
  assert(free.arm>.42&&free.other>.42,lead+' both arms out '+JSON.stringify(free));assert(sung.arm>.42&&sung.other<.35,lead+' the microphone stays while singing '+JSON.stringify(sung));for(const m of [free,sung]){assert(m.up>.14,'arms rock '+m.up);assert(m.hip>.09,'hips swing '+m.hip)}
  if(lead==='singer'){let lo=9,hi=-9;globalThis.BBVocals={stage:null};go(0,64,ph=>{if(b.acts[3].current==='swing'){const y=V(1,0,0).applyQuaternion(b.low.quaternion).y;lo=Math.min(lo,y);hi=Math.max(hi,y)}});assert(hi-lo>.3,'the bass rocks up and down '+(hi-lo))}
  console.log(lead,JSON.stringify(free),'ok')}
console.log('PASS: tops, hair, sway and bass');
