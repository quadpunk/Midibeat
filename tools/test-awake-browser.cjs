#!/usr/bin/env node
// The screen stays on while somebody plays (computers do not count MIDI pads and gamepads as activity) and may sleep five minutes after.
'use strict';
const assert=require('node:assert/strict'),{open,page}=require('./ultra-page.cjs');
async function run(app,exe){
  const {ctx,p,errors}=await page(app,{graphics:'low',ultra:false},{viewport:{width:900,height:520}});
  await p.addInitScript(exe=>{const every=window.setInterval;window.setInterval=(f,t,...a)=>f.name==='keepAwake'?(window.ticking=t,0):every(f,t,...a); // the test moves the clock itself
    window.asked=[];if(exe)window.BBWindow={toggle(){},ask(){},awake:on=>asked.push(on)};
    const lock=()=>({released:false,release(){this.released=true;asked.push(false);return Promise.resolve()}});Object.defineProperty(navigator,'wakeLock',{configurable:true,value:{request:async()=>{const l=lock();window.last=l;asked.push(true);return l}}})},exe);
  await p.reload();await p.locator('#start.on #stVirt').waitFor();const asked=()=>p.evaluate(()=>asked),check=t=>p.evaluate(t=>{keepAwake(performance.now()+t);return new Promise(r=>setTimeout(r,30))},t);
  assert.equal(await p.evaluate(()=>ticking),4000,'the game looks by itself');await check(0);assert.deepEqual(await asked(),[],'nothing in the menus');
  await p.evaluate(()=>document.getElementById('stVirt').click());await p.evaluate(()=>document.getElementById('bDemo').click());await p.locator('#demo.on [data-demo="short"]').click();await p.locator('#song.on #bSongGo').waitFor();await p.locator('#bSongGo').click();await p.waitForFunction(()=>__bb.game.on&&__bb.game.lastSt>.2);
  await check(0);await check(0);assert.deepEqual(await asked(),[true],'asked once while playing');
  if(!exe){await p.evaluate(()=>{last.released=true});await check(0);assert.deepEqual(await asked(),[true,true],'the browser took it back: asked again')}
  await p.keyboard.press('Escape');await p.locator('#pause.on').waitFor();const n=(await asked()).length;await check(280000);assert.equal((await asked()).length,n,'still on during a pause');await check(320000);assert.equal((await asked()).at(-1),false,'may sleep again');
  await check(330000);assert.equal((await asked()).length,n+1);assert.deepEqual(errors,[]);await ctx.close();console.log('PASS screen stays on',exe?'(Windows program)':'(browser)');
}
(async()=>{const app=await open();try{await Promise.all([run(app,false),run(app,true)])}finally{await app.close()}})().catch(e=>{console.error(e);process.exit(1)});
