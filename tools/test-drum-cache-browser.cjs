// The drum parts are kept on the device: written after the song, never before its start, used next time, and cleared on request.
'use strict';const {open,wav}=require('./ultra-page.cjs'),assert=require('assert');
(async()=>{const app=await open(),ctx=await app.browser.newContext({serviceWorkers:'block',locale:'sv-SE',viewport:{width:720,height:384}});
  await ctx.addInitScript(()=>{localStorage.bb_settings=JSON.stringify({input:'virtual',graphics:'low',lang:'sv',engine:'classic',lyrics:false,menuMusic:false,crowdEnabled:false,drumSound:'song'});localStorage.bb_profile=JSON.stringify({nick:'Test'});
    window.puts=[];const put=IDBObjectStore.prototype.put;IDBObjectStore.prototype.put=function(...a){if(this.transaction.db.name.startsWith('midi-beat-drum'))puts.push([this.name,document.querySelector('.scr.on')?.id,__bb.game.on&&!__bb.game.paused]);return put.apply(this,a)}});
  const p=await ctx.newPage();p.setDefaultTimeout(60000);const errors=[];p.on('pageerror',e=>errors.push(e.message));
  const kept=()=>p.evaluate(()=>new Promise((ok,no)=>{const q=indexedDB.open('midi-beat-drum-cache-1');q.onerror=no;q.onupgradeneeded=()=>{q.result.createObjectStore('meta',{keyPath:'id'});q.result.createObjectStore('files')};q.onsuccess=()=>{const c=q.result.transaction('meta').objectStore('meta').count();c.onsuccess=()=>{q.result.close();ok(c.result)}}}));
  const load=async()=>{await p.goto(app.url,{waitUntil:'domcontentloaded'});await p.waitForFunction(()=>window.__bb&&document.getElementById('sceneLoading').hidden);await p.evaluate(()=>document.getElementById('stVirt').click());await p.locator('#menu.on').waitFor()};
  const go=async()=>{await p.waitForFunction(()=>!document.getElementById('bSongGo').disabled);await p.evaluate(()=>document.querySelector('#songModeSeg [data-m="0"]').click());
    await p.evaluate(()=>{__bb.game.drumMode=true});await p.evaluate(()=>document.getElementById('bSongGo').click());await p.waitForFunction(()=>__bb.game.on&&__bb.game.lastSt>.5)};
  await load();await p.setInputFiles('#file',{name:'Cache.wav',mimeType:'audio/wav',buffer:wav(12,120,5)});await p.locator('#song.on').waitFor();await go();
  assert(await p.evaluate(()=>!!__bb.game.stems),'split into parts');assert.equal(await kept(),0,'nothing is written before or during the song');
  await p.evaluate(()=>window.__bbBack());await p.locator('#pause.on').waitFor();await p.waitForFunction(()=>puts.some(x=>x[0]==='files'));await p.waitForTimeout(500);assert.equal(await kept(),1);
  assert((await p.evaluate(()=>puts)).every(x=>!x[2]),'only while the song stands still');
  await load();await p.evaluate(()=>{window.splits=0;const W=Worker.prototype.postMessage;Worker.prototype.postMessage=function(m,...a){if(m&&m.reuseInputs)splits++;return W.call(this,m,...a)}});
  await p.evaluate(()=>document.getElementById('bFile').click());await p.locator('#lib.on').waitFor();await p.locator('#libList .li').first().waitFor();await p.evaluate(async()=>{const id=document.querySelector('#libList .li').dataset.id;document.querySelector(`#libList [data-id="${id}"] button:not([data-fav]):not([data-more]):not([data-rename]):not([data-del])`).click()});await p.locator('#song.on').waitFor();await go();
  assert.equal(await p.evaluate(()=>splits),0,'the kept parts are used, no new split');assert(await p.evaluate(()=>!!__bb.game.stems));
  assert.deepEqual(errors,[]);await app.close();console.log('PASS: drum parts kept after the song, never before the start, and used the next time')})().catch(e=>{console.error(e);process.exit(1)});
