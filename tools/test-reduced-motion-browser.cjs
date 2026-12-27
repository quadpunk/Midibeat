// A device that asks for less motion (also some battery savers): the audience still dances in every scene, but nobody jumps.
//   node tools/test-reduced-motion-browser.cjs [scene ...]
'use strict';
const assert=require('node:assert/strict'),{open,page,play}=require('./ultra-page.cjs'),all={neon:{adultStyle:'neon'},metal:{adultStyle:'metal'},ibiza:{adultStyle:'ibiza'},simple:{adultStyle:'neon',graphics:'low',ultra:false},kids:{theme:'kids'}};
(async()=>{const pick=process.argv.slice(2),app=await open();try{for(const name of pick.length?pick:Object.keys(all))for(const reducedMotion of ['reduce','no-preference']){
  const {ctx,p,errors}=await page(app,all[name],{viewport:{width:480,height:270},reducedMotion});await play(p);const kids=name==='kids',custom=!kids&&name!=='simple';
  if(custom)await p.waitForFunction(()=>{let c;__bb.audience().scene?.traverse(o=>{if(/^ultra-crowd-\d/.test(o.name)&&o.count)c=o});return !!c});
  if(kids)await p.waitForFunction(()=>!!__bb.audience().kids?.at);
  await p.evaluate(()=>{Object.assign(__bb.game,{meter:1,combo:60,life:1})});
  const look=()=>p.evaluate(kids=>{Object.assign(__bb.game,{meter:1,combo:60});const A=__bb.audience();
    if(kids){const a=A.kids.at;return {beat:BBUltraNeon.shared.uPhase.value,play:a.uPlay.value,hands:a.uHands.value,paper:A.kids.paper.mesh.visible}}
    const u=A.flat;let pose=0,fly=0,n=0;A.scene.traverse(o=>{if(/^ultra-crowd-\d/.test(o.name)&&o.count){const a=o.geometry.attributes;n+=o.count;for(let i=0;i<o.count;i++){pose+=a.qA.getY(i)*(1+i%7);fly=Math.max(fly,a.qB.getZ(i))}}});
    return {beat:u.uBeat.value,motion:u.uMotion.value,pose,fly,n}},kids);
  const seen=[];for(let i=0;i<14;i++){seen.push(await look());await p.waitForTimeout(230)}
  const spread=k=>Math.max(...seen.map(s=>s[k]))-Math.min(...seen.map(s=>s[k])),less=reducedMotion==='reduce',last=seen.at(-1),what=name+' '+reducedMotion+' '+JSON.stringify(last);
  assert(spread('beat')>.5,'the beat reaches the audience: '+what);
  if(kids){assert(less?last.play>.2&&last.play<=.5&&last.hands<.05:last.play>.6,what)}
  else{assert(less?last.motion>.4&&last.motion<1:last.motion===1,what);if(custom){assert(last.n>20&&spread('pose')>1,'people change pose: '+what);if(less)assert(seen.every(s=>s.fly===0),'nobody jumps: '+what);else assert(seen.some(s=>s.fly>0),'they jump: '+what)}}
  assert.deepEqual(errors,[]);console.log('ok',what);await ctx.close()}
  console.log('PASS reduced motion: the audience dances, without jumps')}finally{await app.close()}})().catch(e=>{console.error(e);process.exit(1)});
