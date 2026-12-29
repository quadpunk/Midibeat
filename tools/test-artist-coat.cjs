#!/usr/bin/env node
// The masked singer in Metal: the coat and the mask are sewn on, follow the body, cover what they should and leave eyes, mouth and hands free.
'use strict';
const assert=require('node:assert/strict'),path=require('node:path'),www=path.resolve(__dirname,'../app/src/main/assets/www');
global.window=global;global.THREE=require(path.join(www,'three.min.js'));const P=require(path.join(www,'ultra-performer.js'));
for(const suffix of ['-lite',''])for(const id of ['vocalist','singer']){
  require(path.join(www,`graphics/ultra-performer-${id}${suffix}.js`));const raw=global.BBUltraPerformers[id],d=P.create(id),g=d.mesh.geometry,A=g.attributes,p=A.position.array,S=A.surf.array,I=g.index.array,W=A.skinWeight.array,B=A.skinIndex.array,n=A.position.count,name=id+suffix;
  if(id==='singer'){assert.equal(d.material.defines?.COAT,undefined,'only the masked singer pays for the coat');continue}
  assert.equal(d.material.defines.COAT,1);assert(!d.shades,'no sunglasses over the mask');
  for(const v of I)assert(v<n,name+': triangle outside the model');for(const k of ['position','normal'])for(const v of A[k].array)assert(Number.isFinite(v),name+': '+k);
  for(let i=0;i<n;i++)assert(Math.abs(W[i*4]+W[i*4+1]+W[i*4+2]+W[i*4+3]-255)<=3,name+': weights');
  const of=part=>{const o=[];for(let i=0;i<n;i++)if(S[i*4+2]%8===part)o.push(i);return o},box=(L,j)=>L.reduce((m,i)=>[Math.min(m[0],p[i*3+j]),Math.max(m[1],p[i*3+j])],[9,-9]);
  const coat=of(5),mask=of(7),[lo,hi]=box(coat,1),bone=x=>raw.bones.find(b=>b.name===x).head;
  assert(lo>.36&&lo<.44&&hi>1.5&&hi<1.66,`${name}: the coat reaches from ${lo} to ${hi}`);assert(box(coat,0)[1]>bone('hand_l')[0]-.03,name+': sleeves to the wrist');
  const [m0,m1]=box(mask,1);assert(m0<raw.mouth[1]-.04&&m1>raw.eyes[0][1]+.05,name+': the mask covers the face');
  // The hem goes with the leg it lies on, and the mask with the jaw.
  const calf=raw.bones.map((b,i)=>/^(thigh|calf)_/.test(b.name)?i:-1);let leg=0,all=0;for(const i of coat)if(p[i*3+1]<.6&&p[i*3+2]>.02)for(let j=0;j<4;j++){all+=W[i*4+j];if(calf.includes(B[i*4+j]))leg+=W[i*4+j]}assert(leg/all>.85,name+': the front follows the legs '+leg/all);
  assert(mask.some(i=>Math.hypot(...[0,1,2].map(j=>A.f_jaw.array[i*A.f_jaw.itemSize+j]))>8),name+': the mask opens with the mouth');
  // Bare arms under the sleeves are gone, hands are not.
  const used=new Set(I);let arm=0,hand=0;for(const i of used)if(S[i*4]<20){const x=Math.abs(p[i*3]);if(x>bone('upperarm_l')[0]+.03&&x<bone('lowerarm_l')[0]-.03)arm++;if(x>bone('hand_l')[0]+.02)hand++}assert.equal(arm,0,name+': bare arms under the sleeves');assert(hand>300,name+': hands');
  assert(I.length/3<raw.triangles*1.35,`${name}: ${I.length/3} triangles of ${raw.triangles}`);
}
console.log('PASS: coat and mask fit the masked singer');
