#!/usr/bin/env node
// What is not needed is let go: workers after an analysis, the last song's sound, the lane of the last run. Arguments: low | high (default both).
'use strict';
const fs=require('node:fs'),path=require('node:path');
const assert=require('node:assert/strict'),{open,page,wav}=require('./ultra-page.cjs');
/* What the menus, the library and Studio keep. */
async function rooms(app){
  const {ctx,p,errors}=await page(app,{lang:'en',graphics:'high',ultra:true,adultStyle:'neon',diff:'hard'});await p.locator('#stVirt').click();await p.locator('#menu.on').waitFor();
  await p.evaluate(()=>{const f=window.fetch;window.__fetched=[];window.fetch=(u,...a)=>{window.__fetched.push(String(u.url||u));return f(u,...a)}});
  // Buffers: made again at every change, and never more than one side at a time.
  const targets=()=>p.evaluate(()=>window.__bb.R.info.memory.textures),demo=async()=>{if(await p.locator('#menu.on').count())await p.locator('#bDemo').click();await p.locator('#demo.on [data-demo="ciptuned-rock"]').click();await p.locator('#song.on #bSongGo').waitFor()};
  await demo();const read=()=>p.evaluate(()=>window.__fetched.filter(u=>/ciptuned-rock\.mp3/.test(u)).length);assert.equal(await read(),1);
  const same=await p.evaluate(()=>{window.__buf=window.__bb.game.buf;return window.__bb.game.raw.length});
  await p.evaluate(()=>document.querySelector('#bSongBack').click());await p.locator('#demo.on').waitFor();await demo();
  assert.equal(await read(),1,'the open demo song is not read again');assert(await p.evaluate(()=>window.__buf===window.__bb.game.buf));assert.equal(await p.evaluate(()=>window.__bb.game.raw.length),same);
  const seen=[];for(let i=0;i<3;i++){
    await p.evaluate(()=>{document.querySelector('#songModeSeg [data-m="0"]').click();document.querySelector('#bSongGo').click()});await p.waitForFunction(()=>window.__bb.game.on&&window.__bb.game.lastSt>.5);seen.push(await targets());
    await p.locator('#pauseB').click();await p.locator('#pause.on #bQuit').click();await p.locator('#menu.on').waitFor();await p.waitForTimeout(900);seen.push(await targets());if(i<2)await demo()}
  // The first song still lacks what is made the first time a scene is built again; from the second on nothing may be added.
  assert(seen[4]<=seen[2]&&seen[5]<=seen[3]&&seen[2]<=seen[0]+2,'buffers pile up '+seen);
  assert.deepEqual(errors,[]);await ctx.close();return 'rooms: textures song/menu '+seen.join('/');
}
/* Same result as before, with less at a time: the mix of a song's tracks, the pad sounds, the library's count and the menu tunes. The page gets a way in, only here. */
async function data(app){
  const ctx=await app.browser.newContext({locale:'en-US',serviceWorkers:'block',viewport:{width:960,height:540}});await ctx.route('https://lrclib.net/**',r=>r.fulfill({json:[]}));
  const html=fs.readFileSync(path.join(__dirname,'../app/src/main/assets/www/index.html'),'utf8'),mark='window.__bb={';assert.equal(html.split(mark).length,2);
  await ctx.route(u=>u.pathname==='/',r=>r.fulfill({contentType:'text/html; charset=utf-8',body:html.replace(mark,'window.__ev=s=>eval(s);'+mark)}));
  await ctx.addInitScript(()=>{localStorage.bb_settings=JSON.stringify({lang:'en',input:'virtual',graphics:'low',ultra:false,theme:'adult',adultStyle:'neon',cameraMode:'1',lanes:4});localStorage.bb_profile=JSON.stringify({nick:'Demo'})});
  const p=await ctx.newPage(),errors=[];p.on('pageerror',e=>errors.push(String(e)));p.setDefaultTimeout(40000);await p.goto(app.url,{waitUntil:'domcontentloaded'});await p.locator('#start.on #stVirt').waitFor();await p.locator('#stVirt').click();await p.locator('#menu.on').waitFor();
  const ev=s=>p.evaluate(x=>__ev(x),s);
  // The mix, sample for sample, against the way it was done when all tracks were in memory at once.
  const mixed=await ev(`(async()=>{
    const old=bufs=>{if(!bufs.length)throw 0;if(bufs.length===1)return bufs[0];const len=Math.max(...bufs.map(b=>b.length)),out=ctx.createBuffer(2,len,bufs[0].sampleRate);
      for(let c=0;c<2;c++){const o=out.getChannelData(c);for(const b of bufs){const x=b.getChannelData(Math.min(c,b.numberOfChannels-1));for(let i=0;i<x.length;i++)o[i]+=x[i]}}
      let pk=0;for(let c=0;c<2;c++)for(const v of out.getChannelData(c))if(Math.abs(v)>pk)pk=Math.abs(v);if(pk>.98)for(let c=0;c<2;c++){const o=out.getChannelData(c),k=.98/pk;for(let i=0;i<o.length;i++)o[i]*=k}return out};
    let seed=7;const rnd=()=>(seed=seed*16807%2147483647)/1073741824-1,buf=(n,ch,v)=>{const b=ctx.createBuffer(ch,n,44100);for(let c=0;c<ch;c++){const d=b.getChannelData(c);for(let i=0;i<n;i++)d[i]=rnd()*v}return b};
    const cases=[[buf(5000,2,.2)],[buf(5000,1,.2)],[buf(5000,2,.2),buf(5000,2,.3)],[buf(3000,2,.5),buf(9000,1,.6),buf(6000,2,.7)],[buf(9000,1,.1),buf(100,2,.1),buf(9001,2,.1),buf(20,1,.1)],[null,buf(4000,2,.4),null,buf(5000,1,.9)],[null,buf(4000,1,.4)]];
    const real=ctx.decodeAudioData.bind(ctx),same=[];
    try{for(const list of cases){let i=0;ctx.decodeAudioData=async d=>{if(d.byteLength>4)return real(d);const b=list[i++];if(!b)throw Error('broken');return b};
      const a=await mixParts(list.map((_,n)=>({n:'t'+n,bytes:new Uint8Array(4)}))),b=old(list.filter(Boolean));let ok=a.length===b.length&&a.numberOfChannels===b.numberOfChannels;
      for(let c=0;ok&&c<b.numberOfChannels;c++){const x=a.getChannelData(c),y=b.getChannelData(c);for(let k=0;k<y.length;k++)if(!Object.is(x[k],y[k])){ok=false;break}}same.push(ok)}
      ctx.decodeAudioData=async d=>{if(d.byteLength>4)return real(d);throw Error('broken')};let failed=false;try{await mixParts([{n:'x',bytes:new Uint8Array(4)}])}catch(e){failed=true}same.push(failed);
      // Pad sounds: all eight, a broken one keeps its message, and never two at once.
      let now=0,top=0;ctx.decodeAudioData=async d=>{if(d.byteLength>4)return real(d);now++;top=Math.max(top,now);await new Promise(r=>setTimeout(r,5));now--;if(new Uint8Array(d)[0]===3)throw Error('broken');return buf(441,1,.1)};
      const all=sampleDB.all;sampleDB.all=async()=>[...Array.from({length:8},(_,ins)=>({ins,name:'s'+ins,data:new Uint8Array([ins]).buffer})),{ins:9,name:'no',data:new ArrayBuffer(1)}];kitLoad=null;await loadSampleKit();sampleDB.all=all;kitLoad=null;
      same.push(top===1&&sampleKit.every((s,i)=>s.ins===i&&(i===3?!s.buffer&&!!s.error:s.buffer.length===441)));sampleKit.fill(null)}finally{delete ctx.decodeAudioData}
    return same})()`);
  assert.deepEqual(mixed,Array(9).fill(true),'mix and pad sounds '+mixed);
  // The library: charts counted with the songs in one pass, and a new song still finds its chart.
  const lib=await ev(`(async()=>{const note=i=>({t:i*.5,ins:i%2,s:1,acc:0}),chart=Array.from({length:40},(_,i)=>note(i));
    await lib.put({id:'s1',name:'Artist - Song one',added:1,dur:25,data:new ArrayBuffer(2e6),parts:null,onsets:null});await lib.put({id:'c1',chartOnly:true,chart:true,name:'Artist – Song one',added:2,dur:25,custom:chart,chartMeta:{name:'Song one',artist:'Artist'}});
    await lib.put({id:'s2',name:'Other',added:3,dur:20,data:new ArrayBuffer(2e6),parts:null,chart:true,custom:chart,onsets:null});
    let passes=0;const open=IDBObjectStore.prototype.openCursor,all=IDBObjectStore.prototype.getAll;IDBObjectStore.prototype.openCursor=function(...a){passes++;return open.apply(this,a)};IDBObjectStore.prototype.getAll=function(...a){passes++;return all.apply(this,a)};
    try{await renderLib();await new Promise(r=>setTimeout(r,100))}finally{IDBObjectStore.prototype.openCursor=open;IDBObjectStore.prototype.getAll=all}
    const m=await matchChartLib('Artist - Song one',Object.assign(chart.map(n=>({...n})),{}),25);return {passes,text:$('cdbInfo').textContent,rows:$('libList').querySelectorAll('.li').length,match:m?.notes.length}})()`);
  assert.equal(lib.passes,1);assert.match(lib.text,/^2 /);assert.equal(lib.rows,2);assert(lib.match>=39,'chart found '+lib.match);
  // The menu tunes: only the one that is heard is kept, and the way back works.
  const tune=async name=>{await p.waitForFunction(n=>__ev("MB.on&&MB.track")===n&&__ev("Object.keys(MB.bufs).join()")===n,name,{timeout:20000})},style=s=>p.evaluate(x=>document.querySelector('#adultStyleSet [data-a="'+x+'"]').click(),s);
  await tune('future');await style('metal');await tune('metal');await style('neon');await tune('future');await style('metal');await tune('metal');
  // A borrowed song that is handed back leaves nothing behind either, not even its words.
  assert.deepEqual(await ev(`(()=>{const buf=ctx.createBuffer(1,9,44100);for(const k of ['lyrics','heard','timeline','vocals','partNotes'])game[k]={buf};game.buf=null;forgetLastSong();return ['lyrics','heard','timeline','vocals','partNotes'].map(k=>game[k])})()`),Array(5).fill(null));
  assert.deepEqual(errors,[]);await ctx.close();return 'data: mix, pad sounds, library and tunes';
}
async function run(app,kind){
  const high=kind==='high',{ctx,p,errors}=await page(app,{lang:'en',graphics:high?'high':'low',ultra:high,adultStyle:'metal',diff:'hard'});
  const cdp=await ctx.newCDPSession(p),mem=()=>p.evaluate(()=>window.__bb.perfMemory()),idle=()=>p.waitForFunction(()=>window.__bb.perfMemory().workers===0,null,{timeout:45000});
  const load=async(name,data)=>{await p.locator('#file').setInputFiles([{name,mimeType:'audio/wav',buffer:data}]);await p.waitForFunction(n=>document.querySelector('#song.on')&&window.__bb.game.song===n,name.replace('.wav',''),{timeout:60000})};
  const playSong=async()=>{await p.evaluate(()=>{document.querySelector('#songModeSeg [data-m="0"]').click();document.querySelector('#bSongGo').click()});await p.waitForFunction(()=>window.__bb.game.on&&window.__bb.game.lastSt>.3)};
  await p.locator('#stVirt').click();await p.locator('#menu.on').waitFor();
  await load('First.wav',wav(9,120,3));await idle();
  await p.evaluate(()=>{window.__old=new WeakRef(window.__bb.game.buf);window.__raw=JSON.stringify(window.__bb.game.raw.map(n=>[n.t,n.ins]))});
  await playSong();const first=await mem();assert(await p.evaluate(()=>!!window.__bb.game.stems),'the song plays from its split sound');assert.equal(first.workers,0,'no worker is left while a song is played '+JSON.stringify(first));
  // The same song many times: nothing is added.
  const count=()=>p.evaluate(()=>window.__bb.R.info.memory.geometries),again=async()=>{await p.locator('#pauseB').click();await p.locator('#pause.on #bRestart').click();await p.waitForFunction(()=>window.__bb.game.on&&!window.__bb.game.paused&&window.__bb.game.lastSt>.2)};
  await again();const before=await count();for(let i=0;i<4;i++)await again();const after=await count();assert(after-before<=2,`restarts add models: ${before} > ${after}`);
  await p.locator('#pauseB').click();await p.locator('#pause.on #bQuit').click();await p.locator('#menu.on').waitFor();
  // Another song: the first one's sound can be collected, and the closed workers come back with the same answer.
  // In High the stage has listened to it; with Simplified chosen nobody listens to the next one, and the old answers must go anyway.
  if(high){assert(await p.evaluate(()=>!!window.__bb.game.timeline),'the song was listened to');await p.evaluate(()=>document.querySelector('[data-graphics="low"]').click());await p.waitForTimeout(500)}
  await load('Second.wav',wav(10,132,11));await idle();
  let gone=false;for(let i=0;i<12&&!gone;i++){await p.waitForTimeout(250);await cdp.send('HeapProfiler.collectGarbage');gone=await p.evaluate(()=>!window.__old.deref())}assert(gone,'the last song is still in memory');
  await load('Third.wav',wav(9,120,3));assert.equal(await p.evaluate(()=>JSON.stringify(window.__bb.game.raw.map(n=>[n.t,n.ins]))===window.__raw),true,'same sound, same notes');
  await idle();const last=await mem();assert.deepEqual(errors,[]);await ctx.close();return `${kind}: ${before} > ${after} models in 4 restarts, ${JSON.stringify(last)}`;
}
(async()=>{const app=await open();try{const kinds=process.argv.slice(2).length?process.argv.slice(2):['low','high','rooms','data'];console.log('PASS memory: '+(await Promise.all(kinds.map(k=>k==='rooms'?rooms(app):k==='data'?data(app):run(app,k)))).join('\n  '))}finally{await app.close()}})().catch(e=>{console.error(e);process.exit(1)});
