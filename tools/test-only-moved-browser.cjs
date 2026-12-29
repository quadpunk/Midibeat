#!/usr/bin/env node
// What stands still is not worked out again (scene-batch.js). Here every object that is drawn, and every bone, is compared with its place worked out
// from the beginning: in every scene, in the menu, during a song, with another camera and back. The LED walls in Neon are compared lamp by lamp.
'use strict';
const assert=require('node:assert/strict'),{open,page,play}=require('./ultra-page.cjs'),B=require('../app/src/main/assets/www/scene-batch.js');
{ // lamps: only a changed one is written, and nothing is sent when nothing was
  const at={array:new Float32Array(9),needsUpdate:false},l=B.lamps({instanceColor:at});l.set(1,.1,.2,.3);assert(l.send()&&at.needsUpdate);at.needsUpdate=false;l.set(1,.1,.2,.3);assert(!l.send()&&!at.needsUpdate);l.set(2,1,0,0);assert(l.send())}
{ // rest: a branch with nothing to draw sleeps, remembers what is written to it, and wakes as it was
  const O=(k={},...c)=>Object.assign({isMesh:false,visible:true,layers:{mask:1},children:c,name:''},k),mesh=(mask,...c)=>O({isMesh:true,layers:{mask}},...c),a=mesh(0),b=mesh(1),dead=O({},mesh(0),mesh(0)),keep=O({name:'keep'},mesh(0)),root=O({},O({},a,b),dead,keep),r=B.rest(root,['keep']);
  r.look();assert(!dead.visible&&!a.visible&&b.visible&&keep.visible&&keep.children[0].visible);dead.visible=false;b.layers.mask=0;a.layers.mask=1;r.look();assert(a.visible&&!b.visible,'follows a changed mask');r.wake();assert(b.visible&&dead.visible===false&&r.size===0);dead.visible=true;assert.equal(dead.visible,true)}
(async()=>{const app=await open();
 const watch=p=>p.evaluate(()=>{const P=THREE.Object3D.prototype,M=()=>new THREE.Matrix4(),R=window.__check={drawn:0,bones:0,bad:{},skipped:0,all:0};
  const fresh=(o,known)=>{let m=known.get(o);if(m)return m;const own=o.matrixAutoUpdate?M().compose(o.position,o.quaternion,o.scale):o.matrix;m=o.parent?M().multiplyMatrices(fresh(o.parent,known),own):own.clone();known.set(o,m);return m};
  const same=(o,known,what)=>{const a=o.matrixWorld.elements,b=fresh(o,known).elements;for(let i=0;i<16;i++)if(Math.abs(a[i]-b[i])>1e-4*Math.max(1,Math.abs(b[i]))){const k=what+' '+(o.name||o.type)+' < '+(o.parent?.name||o.parent?.type||'');R.bad[k]=(R.bad[k]||0)+1;return}};
  P.onBeforeRender=function(){const known=new Map();R.drawn++;if(this.isBatchedOut)return;same(this,known,'object')};
  const bones=THREE.Skeleton.prototype.update;THREE.Skeleton.prototype.update=function(){const known=new Map();for(const b of this.bones){R.bones++;same(b,known,'bone')}return bones.call(this)};
  const put=P.updateMatrixWorld;P.updateMatrixWorld=function(f){R.all++;if(!f&&!this.matrixWorldNeedsUpdate&&this._seen)R.skipped++;return put.call(this,f)}});
 const run=async(label,settings)=>{if(process.env.ONLY&&process.env.ONLY!==label)return;const {ctx,p,errors}=await page(app,{graphics:'high',ultra:true,...settings},{viewport:{width:480,height:270}});await p.waitForFunction(()=>document.querySelector('#sceneLoading').hidden);await watch(p);await p.locator('#stVirt').click();await p.waitForTimeout(2500);
  const report=async at=>{const r=await p.evaluate(()=>{const c=window.__check,r=JSON.parse(JSON.stringify(c));c.bad={};c.drawn=c.bones=c.all=c.skipped=0;return r});assert.deepEqual(r.bad,{},label+' '+at);assert(r.drawn>50&&(settings.graphics==='low'||r.bones>0||settings.theme==='kids'),label+' '+at+' '+JSON.stringify(r));return r};
  await report('menu');await play(p,false);await p.waitForTimeout(3500);const r=await report('song');
  for(const m of ['3','1']){await p.evaluate(m=>{__bb.S.cameraMode=m},m);await p.waitForTimeout(1500);await report('camera '+m)}
  if(settings.graphics==='high'&&settings.theme!=='kids'){const n=await p.evaluate(()=>{let n=0;__bb.audience().scene.traverse(o=>{if(o._resting)n++});return n});assert(n>5,label+' rests '+n);
    // To 2D and back: everything wakes, and rests again.
    const resting=()=>p.evaluate(()=>{let n=0;__bb.audience().scene.traverse(o=>{if(o._resting)n++});return n});
    await p.evaluate(()=>setGraphics('low'));await p.waitForTimeout(1500);assert.equal(await resting(),0,'2D: awake');await report('to 2D');
    await p.evaluate(()=>setGraphics('ultra'));await p.waitForFunction(()=>__bb.graphicsStatus().ultra.active&&!__bb.graphicsStatus().loading);await p.waitForTimeout(1500);assert((await resting())>5);await report('and back')}
  await p.setViewportSize({width:270,height:480});await p.waitForTimeout(1500);await report('portrait');
  if(settings.adultStyle==='neon'&&settings.graphics==='high'){ // the LED walls: every column is lit from the bottom up to one height, and dark above
    const w=await p.evaluate(()=>{const out={};let root=__bb.audience().scene;root.traverse(o=>{const rows=o.name==='high-eq-led-segments'?1:o.parent?.name==='neon-game-equalizer'&&o.isInstancedMesh?2:0;if(!rows)return;const a=o.instanceColor.array,n=rows===2?12:0;out[rows]=(out[rows]||[]);out[rows].push([...a])});return out});
    for(const a of w[2]||[])for(let c=0;c<24;c++){let dark=false;for(let j=0;j<12;j++){const k=(c*12+j)*3,lit=Math.max(a[k],a[k+1],a[k+2])>.3;assert(!(lit&&dark),'a lamp above the column');if(!lit)dark=true}assert(Math.max(...a.slice(c*36,c*36+3))>.3,'the lowest is lit')}
    assert(w[1]?.length||w[2]?.length,'an LED wall was found')}
  assert.deepEqual(errors,[]);await ctx.close();console.log(`PASS ${label}: ${r.drawn} drawn, ${r.bones} bones, ${Math.round(100*r.skipped/r.all)} % left alone`)};
 try{for(const pair of [[['Neon',{adultStyle:'neon'}],['Metal',{adultStyle:'metal'}]],[['Ibiza',{adultStyle:'ibiza'}],['Kids',{theme:'kids'}]],[['Metal, DJ',{adultStyle:'metal',metalAct:'dj'}],['Neon 2D',{adultStyle:'neon',graphics:'low',ultra:false}]]])await Promise.all(pair.map(a=>run(...a)))}finally{await app.close()}
})().catch(e=>{console.error(e);process.exit(1)});
