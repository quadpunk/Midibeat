#!/usr/bin/env node
// A paused song is a still picture: everybody on the stage stays exactly as they were, and moves again afterwards. Arguments: scenes, separated by commas.
'use strict';
const assert=require('node:assert/strict'),U=require('./ultra-page.cjs');
const scenes={neon:{adultStyle:'neon'},metal:{adultStyle:'metal'},park:{adultStyle:'metal',metalVenue:'park'},ibiza:{adultStyle:'ibiza'},kids:{theme:'kids',env:'club'}};
(async()=>{const app=await U.open();try{for(const name of (process.argv[2]||'neon,metal,kids').split(',')){
 const {p,errors,ctx}=await U.page(app,scenes[name],{viewport:{width:480,height:270}});await U.play(p);await p.waitForTimeout(2500);
 await p.evaluate(()=>{window.pose=()=>{const a=[];(__bb.game.mode==='game'&&__bb.flat().world).traverse(o=>{if(o.isBone||o.isGroup)a.push(o.position.x,o.position.y,o.position.z,o.quaternion.x,o.quaternion.y,o.quaternion.z,o.quaternion.w)});return a};
  window.apart=(a,b)=>{let n=0;for(let i=0;i<Math.min(a.length,b.length);i++)if(Math.abs(a[i]-b[i])>1e-4)n++;return n}});
 const moving=await p.evaluate(async()=>{const a=pose();let n=0;for(let i=0;i<8&&n<=30;i++){await new Promise(r=>setTimeout(r,700));n=Math.max(n,apart(a,pose()))}return [a.length,n]});assert(moving[1]>30,name+': they move while the song plays '+moving);
 // Inside one frame: paused, and compared after the pictures that follow.
 const still=await p.evaluate(async()=>{document.dispatchEvent(new KeyboardEvent('keydown',{key:'Escape',code:'Escape',bubbles:true}));if(!__bb.game.paused)window.__bbBack();const ok=__bb.game.paused,a=pose();await new Promise(r=>setTimeout(r,2500));const b=pose();window.held=b;return [ok,a.length===b.length,apart(a,b)]});
 console.log(name,'moving',moving[1],'of',moving[0],'paused',still.join());assert.deepEqual(still,[true,true,0],name+': nobody moves while the song is paused');
 await p.locator('#pause.on #bRes').click();await p.waitForFunction(()=>!__bb.game.paused,null,{timeout:20000});await p.waitForFunction(()=>apart(held,pose())>30,null,{timeout:15000});
 assert.deepEqual(errors,[]);await ctx.close()}
 console.log('PASS a paused song is a still picture')}finally{await app.close()}})().catch(e=>{console.error(e);process.exit(1)});
