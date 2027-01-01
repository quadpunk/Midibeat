#!/usr/bin/env node
// The animated guides: a button for each way to play, every step draws in both languages, nothing behind the guide hears keys, and a gamepad works outside TV mode.
'use strict';
const assert=require('node:assert/strict'),U=require('./ultra-page.cjs');
(async()=>{const app=await U.open();try{
 const {p,errors}=await U.page(app,{lang:'en',graphics:'low',ultra:false},{viewport:{width:844,height:390}});
 const ways=await p.evaluate(()=>[...document.querySelectorAll('#start .gHelp')].map(b=>b.dataset.guide));
 for(const w of ['touch','pad','midi'])assert(ways.includes(w),'a guide beside '+w);
 for(const lang of ['en','sv']){await p.evaluate(l=>{document.documentElement.lang=l},lang);
  const bad=await p.evaluate(()=>{const out=[];for(const id in BBGuide.guides){BBGuide.open(id);const o=document.getElementById('bbGuide'),c=o.querySelector('canvas'),steps=BBGuide.guides[id].steps;
   steps.forEach((s,i)=>{for(const q of [0,.3,.7,1]){BBGuide.on.draw(i,BBGuide.CARD+s.d*q)}const d=c.getContext('2d').getImageData(0,0,c.width,c.height).data;let n=0;for(let k=3;k<d.length;k+=400)if(d[k])n++;if(n<20)out.push(id+' '+i+' is empty');if(!o.querySelector('p').textContent||/undefined/.test(o.textContent))out.push(id+' '+i+' has no words')});
   if(o.scrollHeight>o.clientHeight+1)out.push(id+' does not fit');BBGuide.close()}return out});assert.deepEqual(bad,[])}
 await p.evaluate(()=>{document.documentElement.lang='en'});
 // It opens beside the choice without choosing it, and Back closes only the guide.
 await p.click('#start [data-guide=midi]');assert(await p.evaluate(()=>BBGuide.on?.id==='midi'&&document.querySelector('.scr.on').id==='start'));
 await p.waitForFunction(()=>BBGuide.on.last>.2);await p.evaluate(()=>__bbBack());assert(await p.evaluate(()=>!BBGuide.on&&document.querySelector('.scr.on').id==='start'));
 // A key pressed while the guide is open is heard by the guide and not learnt by the page behind it.
 await p.click('#stKey');const before=await p.textContent('#keyWizBig');await p.click('#keywiz [data-guide=pad]');await p.keyboard.press('q');assert.match(await p.textContent('.gHeard'),/hears/);assert.equal(await p.textContent('#keyWizBig'),before);
 await p.keyboard.press('Escape');assert.deepEqual(await p.evaluate(()=>[!!BBGuide.on,document.querySelector('.scr.on').id]),[false,'keywiz']);
 // A gamepad on a phone or computer: learn four buttons, play with them, pause with Start.
 await p.evaluate(()=>{const buttons=Array.from({length:17},()=>({pressed:false}));window.gp={index:0,connected:true,buttons,get timestamp(){return performance.now()}};navigator.getGamepads=()=>[gp];dispatchEvent(new Event('gamepadconnected'))});
 const tap=async i=>{await p.evaluate(i=>{gp.buttons[i].pressed=true},i);await p.waitForTimeout(150);await p.evaluate(i=>{gp.buttons[i].pressed=false},i);await p.waitForTimeout(150)};
 for(const i of [14,15,2,1])await tap(i);await p.click('#keyWizDone');
 assert.deepEqual(await p.evaluate(()=>JSON.parse(localStorage.bb_settings).keyMaps[4].map(k=>k.code)),['Pad14','Pad15','Pad2','Pad1']);
 await U.play(p,false);
 await p.evaluate(()=>{const G=__bb.game,done=new Set();setInterval(()=>{const t=__bb.songTime();for(const n of G.notes)if(!done.has(n)&&!n.st&&!n.bomb&&Math.abs(n.t-t)<.06){const b=gp.buttons[[14,15,2,1][n.lane]];if(b.pressed)continue;done.add(n);b.pressed=true;setTimeout(()=>{b.pressed=false},110)}},6)});
 await p.waitForFunction(()=>__bb.game.notes.filter(n=>n.st===1).length>=8,null,{timeout:40000});
 await tap(9);assert(await p.evaluate(()=>__bb.game.paused),'Start pauses');
 assert.deepEqual(errors,[]);
 // Every way to play has its guide on its own page, and a friend challenge offers Versus on two devices where the app can.
 const near={browser:{newContext:async o=>{const c=await app.browser.newContext(o);await c.addInitScript(()=>{window.BBLan=Object.fromEntries(['host','find','join','joinAddress','accept','drop','stop','send','sendData','open','look','settings'].map(k=>[k,()=>{}]))});return c}},url:app.url};
 {const {p,errors}=await U.page(near,{lang:'en',graphics:'low',ultra:false},{viewport:{width:390,height:844}});p.setDefaultTimeout(20000);
  const click=q=>p.evaluate(q=>document.querySelector(q).click(),q),guide=async q=>{await p.locator(q).click();const id=await p.evaluate(()=>BBGuide.on.id);await p.evaluate(()=>BBGuide.close());return id};
  await p.click('#stVirt');for(const [b,id] of [['bConcert','concert'],['bParty','party'],['bDuels','duel'],['bLes','practice']]){await click('#'+b);assert.equal(await guide('.scr.on .gLine button'),id);await p.evaluate(()=>__bbBack());await p.locator('#menu.on').waitFor()}
  await click('#bLanJoin');await p.locator('#lan.on').waitFor();assert.equal(await guide('#lan .gLine button'),'lan');await p.evaluate(()=>__bbBack());await p.locator('#menu.on').waitFor();
  await click('#bDuels');assert.equal(await guide('.duelLive .gHelp'),'lan');await p.click('#duelInvite');await p.locator('#demo.on [data-demo="short"]').click();await p.locator('#song.versus #bLanHost, #song:has(#songWho [data-who=versus].sel) #bLanHost').waitFor();
  assert.equal(await guide('#song .gLine button'),'versus');assert.equal(await guide('.stPick>[data-guide=lan]'),'lan');
  await click('#songWho [data-who=coop]');assert.equal(await guide('#song .gLine button'),'coop');assert(!await p.locator('.stPick>[data-guide=lan]').isVisible(),'no second device in Co-op');
  await click('#songWho [data-who=solo]');assert.equal(await guide('#song .gLine button'),'solo');await click('#song-tab-section');assert.equal(await guide('#song .gLine button'),'practice');
  assert.deepEqual(errors,[])}
 console.log('guide OK')}finally{await app.close()}})().catch(e=>{console.error(e);process.exit(1)});
