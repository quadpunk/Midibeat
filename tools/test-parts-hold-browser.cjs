// Few notes: the game asks first, and both answers work. Long notes in the vocals: held for points, and let go in time or it is a miss.
//   node tools/test-parts-hold-browser.cjs [OUT_PREFIX for screenshots]
'use strict';
const assert=require('node:assert/strict'),{open,page}=require('./ultra-page.cjs'),{VERSION,versionOf}=require('../app/src/main/assets/www/parts.js'),out=process.argv[2];
function wav(seconds){const sr=44100,n=sr*seconds,b=Buffer.alloc(44+n*2);b.write('RIFF');b.writeUInt32LE(36+n*2,4);b.write('WAVEfmt ',8);b.writeUInt32LE(16,16);b.writeUInt16LE(1,20);b.writeUInt16LE(1,22);b.writeUInt32LE(sr,24);b.writeUInt32LE(sr*2,28);b.writeUInt16LE(2,32);b.writeUInt16LE(16,34);b.write('data',36);b.writeUInt32LE(n*2,40);
  for(let i=0;i<n;i++){const u=i/sr%.5;b.writeInt16LE(Math.sin(2*Math.PI*55*u)*Math.exp(-u*14)*24000|0,44+i*2)}return b}
const notes=Array.from({length:13},(_,i)=>[1+i*1.4,i%4===3?1.2+i*1.4:2+i*1.4,57+[0,4,7,4][i%4],.9]);
(async()=>{const app=await open();try{
  const {ctx,p,errors}=await page(app,{graphics:'low',ultra:false,engine:'classic',challenge:false},{viewport:{width:1280,height:720}});await p.locator('#stVirt').click();await p.locator('#menu.on').waitFor();await p.locator('#file').setInputFiles([{name:'Test.wav',mimeType:'audio/wav',buffer:wav(20)}]);await p.locator('#song.on #bSongGo').waitFor();
  await p.evaluate(part=>new Promise(r=>{const q=indexedDB.open('beatblobs',1);q.onsuccess=()=>{const s=q.result.transaction('songs','readwrite').objectStore('songs'),g=s.getAll();g.onsuccess=()=>{s.put(Object.assign(g.result[0],{sing:part})).onsuccess=()=>r()}}}),{v:VERSION,notes});
  const sing=()=>p.locator('#partSeg [data-p="sing"]').click(),part=()=>p.evaluate(()=>__bb.game.part);
  await sing();await p.locator('#few.on').waitFor();assert.match(await p.locator('#fewInfo').textContent(),/Not enough vocal notes.*about 39 a minute.*play anyway\?/);if(out)await p.screenshot({path:out+'-few.png'});
  await p.locator('#bFewBack').click();await p.locator('#song.on').waitFor();assert.equal(await part(),'drums');assert(await p.locator('#bSongGo').isEnabled());assert(await p.locator('#bPartHold').isHidden(),'only for the vocals');
  // The back key means no as well.
  await sing();await p.locator('#few.on').waitFor();await p.evaluate(()=>__bbBack());await p.locator('#song.on').waitFor();assert.equal(await part(),'drums');
  await sing();await p.locator('#few.on').waitFor();await p.locator('#bFewPlay').click();await p.waitForFunction(()=>__bb.game.part==='sing');assert.equal(await p.locator('#bPartHold').textContent(),'Hold notes: On');if(out)await p.screenshot({path:out+'-song.png'});
  await p.locator('#songDiffSeg [data-d="medium"]').click();await p.locator('#songModeSeg [data-m="0"]').click();await p.locator('#bSongGo').click();await p.waitForFunction(()=>__bb.game.on&&__bb.game.mode==='game');
  const held=await p.evaluate(()=>__bb.game.notes.filter(n=>!n.bomb).map((n,i,a)=>[n.t,n.holdEnd||0,a[i+1]?.t??99]));assert.equal(held.filter(x=>x[1]).length,10,JSON.stringify(held));assert(held.every(([t,e,next])=>!e||e-t>=.4&&next-e>=.149));
  // Let go in time, too early, a little late but in time, and not at all.
  const got=await p.evaluate(()=>new Promise(done=>{const g=__bb.game,N=g.notes.filter(n=>n.holdEnd),off=[0,-.5,.15,9],r=[];let i=0,down=null;const now=()=>({score:g.score,combo:g.combo,miss:g.cnt[3],all:g.cnt.reduce((a,b)=>a+b)});
    // The release happens at the exact time of the note, whatever the picture rate of the test machine.
    const release=(id,at)=>{const e=new PointerEvent('pointerup',{pointerId:id});Object.defineProperty(e,'timeStamp',{value:performance.now()-(g.lastSt-at)*1000});dispatchEvent(e)};
    const step=()=>{const t=g.lastSt;if(down){const n=down.n,at=n.holdEnd+off[down.k];if(t>n.t+.3&&n.st===4&&!down.mid)down.mid=now();if(n.st===4&&t>=at)release(70+down.k,at);if(n.st!==4){r.push({hit:down.hit,mid:down.mid,end:now(),st:n.st});down=null;if(i===4)return done(r)}}
      else if(t>=N[i].t-.12){const k=i++,n=N[k];g.combo=5;__bb.rules.judge(n.ins,n.t,null,'touch:'+(70+k),'touch',n.lane);down={n,k,hit:now()}}
      requestAnimationFrame(step)};step()}));
  console.log(JSON.stringify(got));for(const x of got){assert.equal(x.hit.combo,6,'the note counts when it is hit');assert(x.mid.score>x.hit.score,'points while it is held')}
  assert.deepEqual(got.map(x=>x.st),[1,2,1,2]);assert.deepEqual(got.map(x=>x.end.miss-x.hit.miss),[0,1,0,1],'only at the wrong time');assert.deepEqual(got.map(x=>x.end.combo),[6,0,6,0]);for(const x of got)assert.equal(x.end.all,x.hit.all,'one note is counted once');
  if(out){await p.waitForFunction(()=>__bb.game.notes.some(n=>!n.st&&n.holdEnd&&n.t-__bb.game.lastSt<.2));await p.screenshot({path:out+'-play.png'})}
  // Turned off, the same song has short notes only.
  await p.keyboard.press('Escape');await p.locator('#pause.on').waitFor();await p.locator('#bQuit').click();await p.locator('#menu.on').waitFor();await p.locator('#bFile').click();await p.locator('#libList [data-play]').first().click();await p.locator('#song.on #bSongGo').waitFor();await sing();await p.locator('#few.on').waitFor();await p.locator('#bFewPlay').click();
  await p.waitForFunction(()=>__bb.game.part==='sing');await p.locator('#bPartHold').click();assert.equal(await p.locator('#bPartHold').textContent(),'Hold notes: Off');await p.locator('#bSongGo').click();await p.waitForFunction(()=>__bb.game.on&&__bb.game.mode==='game');assert.equal(await p.evaluate(()=>__bb.game.notes.filter(n=>n.holdEnd).length),0);
  // The bass and the guitar have long notes from the start too, only where the string really rings.
  await p.evaluate(()=>{__bb.S.partHold=undefined});const strings=Array.from({length:26},(_,i)=>[1+i*.7,(i%4===3?1.12:1.5)+i*.7,40+[0,4,7,4][i%4],.9]);
  await p.evaluate(({notes,b,g})=>new Promise(r=>{const q=indexedDB.open('beatblobs',1);q.onsuccess=()=>{const s=q.result.transaction('songs','readwrite').objectStore('songs'),a=s.getAll();a.onsuccess=()=>{s.put(Object.assign(a.result[0],{bass:{v:b,notes},guitar:{v:g,notes}})).onsuccess=()=>r()}}}),{notes:strings,b:versionOf('bass'),g:versionOf('guitar')});
  for(const which of ['bass','guitar']){await p.keyboard.press('Escape');await p.locator('#pause.on').waitFor();await p.locator('#bQuit').click();await p.locator('#menu.on').waitFor();await p.locator('#bFile').click();await p.locator('#libList [data-play]').first().click();await p.locator('#song.on #bSongGo').waitFor();
    await p.locator('#partSeg [data-p="'+which+'"]').click();await p.waitForFunction(w=>__bb.game.part===w||document.querySelector('#few.on'),which);if(await p.locator('#few.on').count())await p.locator('#bFewPlay').click();await p.waitForFunction(w=>__bb.game.part===w,which);
    assert.equal(await p.locator('#bPartHold').textContent(),'Hold notes: On');await p.locator('#songDiffSeg [data-d="hard"]').click();await p.locator('#bSongGo').click();await p.waitForFunction(()=>__bb.game.on&&__bb.game.mode==='game');
    const n=await p.evaluate(()=>__bb.game.notes.filter(n=>!n.bomb).map(n=>n.holdEnd?+(n.holdEnd-n.t).toFixed(2):0));assert.equal(n.length,26,which);assert.equal(n.filter(Boolean).length,20,which+' '+n);assert(n.every((x,i)=>i%4===3?x===0:Math.abs(x-.5)<.02),which+' '+n)}
  assert.deepEqual(errors,[]);await ctx.close();console.log('PASS few notes, and long notes for vocals, bass and guitar')}finally{await app.close()}})().catch(e=>{console.error(e);process.exit(1)});
