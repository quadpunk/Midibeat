#!/usr/bin/env node
// Many songs at once: shared from another Android app (SharedFiles.java, played here by a route) or chosen together in the file dialogue.
'use strict';
const assert=require('node:assert/strict'),{open,page}=require('./ultra-page.cjs');
/** A short tone with clicks: a WAV that the game can read. */
function wav(seconds,hz){const rate=8000,n=Math.round(rate*seconds),b=Buffer.alloc(44+n*2);b.write('RIFF',0);b.writeUInt32LE(36+n*2,4);b.write('WAVEfmt ',8);b.writeUInt32LE(16,16);b.writeUInt16LE(1,20);b.writeUInt16LE(1,22);b.writeUInt32LE(rate,24);b.writeUInt32LE(rate*2,28);b.writeUInt16LE(2,32);b.writeUInt16LE(16,34);b.write('data',36);b.writeUInt32LE(n*2,40);
  for(let i=0;i<n;i++)b.writeInt16LE(Math.round(9000*Math.sin(i/rate*2*Math.PI*hz)*Math.exp(-(i%4000)/900)),44+i*2);return b}
(async()=>{const app=await open();try{
  const {ctx,p,errors}=await page(app,{lang:'en',graphics:'low',ultra:false},{viewport:{width:900,height:700}});
  let items=[],served=[],text='';await ctx.route('**/shared/**',r=>{const u=new URL(r.request().url()),what=u.pathname.split('/shared/')[1];if(what==='list')return r.fulfill({json:items.map(({id,name})=>({id,name}))});
    if(what==='done'){const last=+u.searchParams.get('last');items=items.filter(i=>i.id>last);return r.fulfill({body:''})}if(what==='text'){const t=text;text='';return r.fulfill({body:t})}served.push(+what);const it=items.find(i=>i.id===+what);return it?.data?r.fulfill({contentType:'application/octet-stream',body:it.data}):r.fulfill({status:404,body:''})});
  const share=l=>{items=l;return p.evaluate(()=>window.__bbShared())},names=()=>p.$$eval('#libList .li b',l=>l.map(b=>b.textContent).sort());
  // Without the Android app nothing is asked for.
  await share([{id:1,name:'x.wav',data:wav(2,200)}]);await p.waitForTimeout(400);assert.equal(served.length,0);await p.evaluate(()=>{window.BBNative={midiStart(){},nanoNow:()=>'0'}});
  // From the first screen the songs wait for the choice of controls, then all are added, also when one cannot be read.
  const ten=Array.from({length:10},(_,i)=>({id:i+1,name:`Some Band - Song ${i}.wav`,data:i===4?null:wav(2+i*.2,200+i*20)}));await share(ten);
  await p.locator('#stShared').waitFor();assert.match(await p.locator('#stShared').textContent(),/^10 songs are waiting/);assert.equal(served.length,0);
  await p.locator('#stVirt').click();await p.locator('#lib.on').waitFor();const nine=ten.filter(x=>x.data).map(x=>x.name.slice(0,-4)).sort();
  await p.waitForFunction(()=>document.querySelectorAll('#libList .li').length===9);assert.deepEqual(await names(),nine);assert.equal(await p.locator('#libNote').textContent(),'9 songs added. 1 could not be read: Some Band - Song 4.wav');assert.deepEqual(items,[]);
  // The search box narrows the list.
  await p.locator('#libFind').fill('song 7 band');assert.equal(await p.locator('#libList .li:visible').count(),1);await p.locator('#libFind').fill('');assert.equal(await p.locator('#libList .li:visible').count(),9);
  // The same again: nothing twice.
  await share(ten.slice(0,3).map((x,i)=>({...x,id:20+i})));await p.waitForFunction(()=>/^0 songs added\. 3 were/.test(document.getElementById('libNote').textContent));assert.deepEqual(await names(),nine);
  // The list reads no sound into memory, the songs still have theirs.
  assert.deepEqual(await p.evaluate(async()=>{const l=await __bb.lib.rows(),r=await __bb.lib.get(l[0].id);return [l.length,l.every(x=>x.data===true),r.data.byteLength>30000]}),[9,true,true]);
  // Several chosen in the file dialogue are songs of their own; tracks of one song still belong together.
  await p.locator('#file').setInputFiles([{name:'Alpha.wav',mimeType:'audio/wav',buffer:wav(2,300)},{name:'Beta.wav',mimeType:'audio/wav',buffer:wav(3,300)}]);await p.waitForFunction(()=>document.querySelectorAll('#libList .li').length===11&&document.querySelector('#lib.on'));assert((await names()).includes('Alpha'));
  await p.locator('#file').setInputFiles([{name:'guitar.wav',mimeType:'audio/wav',buffer:wav(6,300)},{name:'drums_1.wav',mimeType:'audio/wav',buffer:wav(6,90)}]);await p.locator('#song.on').waitFor();await p.waitForFunction(()=>__bb.lib.rows().then(l=>l.length===12&&l.filter(x=>x.parts?.length===2).length===1));
  // One song opens at once.
  await share([{id:40,name:'Lonely.wav',data:wav(6,250)}]);await p.waitForFunction(()=>document.querySelector('#song.on')&&/Lonely/.test(document.getElementById('song').textContent));await p.waitForFunction(()=>fetch('shared/list').then(r=>r.json()).then(l=>!l.length));
  // A challenge opened in the app from the game's web page is handed over the same way, once.
  text='midibeat://c?u='+require('../app/src/main/assets/www/duel.js').encode({song:{demo:'short'},diff:'hard',lanes:4,chart:'auto',extra:'normal',hard:false,accurate:false,seg:null,notes:9,me:{name:'Kim',score:500,acc:900,cnt:[1,0,0,0],combo:3,failed:false,curve:'A'.repeat(24)},vs:null});
  await p.evaluate(()=>{__bb.game.mode='menu';show('menu');window.__bbShared()});await p.locator('#duel.on',{hasText:'Kim challenges you!'}).waitFor();assert.equal(text,'');
  assert.deepEqual(errors,[]);console.log('PASS: many songs at once, shared or chosen');
}finally{await app.close()}})().catch(e=>{console.error(e);process.exit(1)});
