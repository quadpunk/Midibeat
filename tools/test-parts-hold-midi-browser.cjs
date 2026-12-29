// Pads that cannot tell when they are let go play the vocals without long notes: by name, found out before a song and during one. Pretended MIDI.
'use strict';
const assert=require('node:assert/strict'),{open,page}=require('./ultra-page.cjs'),{VERSION,versionOf}=require('../app/src/main/assets/www/parts.js');
function wav(seconds){const sr=44100,n=sr*seconds,b=Buffer.alloc(44+n*2);b.write('RIFF');b.writeUInt32LE(36+n*2,4);b.write('WAVEfmt ',8);b.writeUInt32LE(16,16);b.writeUInt16LE(1,20);b.writeUInt16LE(1,22);b.writeUInt32LE(sr,24);b.writeUInt32LE(sr*2,28);b.writeUInt16LE(2,32);b.writeUInt16LE(16,34);b.write('data',36);b.writeUInt32LE(n*2,40);
  for(let i=0;i<n;i++){const u=i/sr%.5;b.writeInt16LE(Math.sin(2*Math.PI*55*u)*Math.exp(-u*14)*24000|0,44+i*2)}return b}
const notes=Array.from({length:24},(_,i)=>[1+i*.8,1.6+i*.8,57+[0,4,7,4][i%4],.9]);
// Runs of three tones on the guitar, one note each as long as the pads can hold.
const runs=Array.from({length:21},(_,i)=>{const r=i/3|0,k=i%3,t=1.5+r*2.4+k*.4;return [t,t+.4,45+[0,2,4][r%2?2-k:k],.9]});
(async()=>{const app=await open();const run=async(name,test,part='sing')=>{
  const {ctx,p,errors}=await page(app,{graphics:'low',ultra:false,engine:'classic',challenge:false,input:'midi',padOrder:['1:36','1:37','1:38','1:39',null,null,null,null]},{viewport:{width:900,height:600}});
  await ctx.addInitScript(name=>{const i={id:'in',name,type:'input',state:'connected'},acc={inputs:new Map([['in',i]]),outputs:new Map(),onstatechange:null};navigator.requestMIDIAccess=async()=>acc;
    // Presses with exact times, whatever the picture rate: [note, start, length] in ms, all in the past.
    window.__press=(n,at,len)=>{i.onmidimessage({data:[0x90,n,100],timeStamp:at,target:i});i.onmidimessage({data:[0x80,n,0],timeStamp:at+len,target:i})}},name);
  await p.reload();await p.locator('#start.on').waitFor();await p.locator('#stMidi').click();await p.waitForFunction(()=>document.querySelector('#menu.on,#wiz.on'));if(await p.locator('#wiz.on').count())await p.locator('#wizBack').click();
  await p.evaluate(()=>{for(const s of ['#stContinue'])if(document.querySelector('#start.on'))document.querySelector(s)?.click()});await p.locator('#menu.on').waitFor();
  await p.locator('#file').setInputFiles([{name:'Test.wav',mimeType:'audio/wav',buffer:wav(21)}]);await p.locator('#song.on #bSongGo').waitFor();
  await p.evaluate(({part,data})=>new Promise(r=>{const q=indexedDB.open('beatblobs',1);q.onsuccess=()=>{const s=q.result.transaction('songs','readwrite').objectStore('songs'),g=s.getAll();g.onsuccess=()=>{s.put(Object.assign(g.result[0],{[part]:data})).onsuccess=()=>r()}}}),{part,data:part==='sing'?{v:VERSION,notes}:{v:versionOf(part),notes:runs}});
  await p.locator(`#partSeg [data-p="${part}"]`).click();await p.waitForFunction(w=>__bb.game.part===w||document.querySelector('#few.on'),part);if(await p.locator('#few.on').count())await p.locator('#bFewPlay').click();await p.waitForFunction(w=>__bb.game.part===w,part);
  const u={p,label:()=>p.locator('#bPartHold').textContent(),press:list=>p.evaluate(list=>{const t=performance.now()-5000;list.forEach((d,i)=>__press(36+i%2,t+i*400,d))},list),holds:()=>p.evaluate(()=>__bb.game.notes.filter(n=>n.holdEnd&&!n.st).length),go:async()=>{await p.locator('#bSongGo').click();await p.waitForFunction(()=>__bb.game.on&&__bb.game.mode==='game')}};
  await test(u);assert.deepEqual(errors,[]);await ctx.close();console.log('PASS '+name)};
 try{
  await Promise.all([
  run('TD-17',async u=>{assert.equal(await u.label(),'Hold notes: Off · TD-17 cannot hold notes');await u.go();assert.equal(await u.holds(),0);await u.p.keyboard.press('Escape')}),
  run('Pads A',async u=>{assert.equal(await u.label(),'Hold notes: On');await u.press([90,140,75,160,110,180,95,130]);assert.equal(await u.label(),'Hold notes: On','a person');
    await u.press([100,100,101,100,99,100,100,100]);assert.equal(await u.label(),'Hold notes: Off · Pads A cannot hold notes');
    // The player knows better, and it is remembered for these pads.
    await u.p.locator('#bPartHold').click();assert.equal(await u.label(),'Hold notes: On');assert.equal(await u.p.evaluate(()=>JSON.parse(localStorage.bb_settings).holdForce['Pads A']),true);await u.go();assert(await u.holds()>10)}),
  run('Pads B',async u=>{await u.go();assert(await u.holds()>10);await u.press([1,0,1,2,0,1,1]);assert.equal(await u.holds(),0,'the rest of the song has ordinary notes');assert.equal(await u.p.evaluate(()=>__bb.game.on),true)}),
  run('Pads C',async u=>{await u.p.locator('#songDiffSeg [data-d="hard"]').click();await u.go();const left=()=>u.p.evaluate(()=>{const N=__bb.game.notes.filter(n=>!n.bomb&&n.t>__bb.game.lastSt+.5);return {runs:N.filter(n=>n.slide).length,notes:N.map(n=>+n.t.toFixed(1)),lanes:N.map(n=>n.lane),holds:N.filter(n=>n.holdEnd).length}});
    const before=await left();assert(before.runs>=5&&before.runs===before.notes.length,JSON.stringify(before));await u.press([1,0,1,2,0,1,1]);const after=await left();assert.equal(after.runs+after.holds,0);assert(after.notes.length>=(before.runs-1)*3,'tone by tone: '+JSON.stringify(after));assert(after.notes.every((t,i)=>!i||t>after.notes[i-1]),'in order');
    const want=runs.map(n=>+n[0].toFixed(1)).filter(t=>t>=after.notes[0]);assert.deepEqual(after.notes,want)},'guitar')]);
 }finally{await app.close()}})().catch(e=>{console.error(e);process.exit(1)});
