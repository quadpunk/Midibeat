// Mic/IN and the electric guitar panel: permission, sound check, instrument lock, playing and going back, with a made-up sound source.
'use strict';
const path=require('node:path'),assert=require('node:assert/strict');
const root=path.resolve(__dirname,'..');
const {open,wav}=require(path.join(root,'tools/ultra-page.cjs'));
const BB=require(path.join(root,'app/src/main/assets/www/parts.js'));
const file=process.env.EG_OUT;
(async()=>{const app=await open();
try{
 const ctx=await app.browser.newContext({locale:'sv-SE',serviceWorkers:'block',viewport:{width:640,height:400}});
 await ctx.route('**/*',r=>new URL(r.request().url()).hostname==='127.0.0.1'?r.continue():r.abort());
 await ctx.addInitScript(()=>{
  localStorage.bb_settings=JSON.stringify({input:'virtual',graphics:'low',ultra:false,lang:'sv',challenge:true,engine:'classic',lyrics:false,menuMusic:false,crowdEnabled:false,drumSound:'song',perfLog:true,diff:'hard'});
  localStorage.bb_profile=JSON.stringify({nick:'Test'});
  window.device={id:'guitar1',name:'MIDI 1',state:'connected'};
  window.access={inputs:new Map([['guitar1',device]]),outputs:new Map()};
  window.fire=(n,v=85)=>device.onmidimessage({data:[144,n,v],target:device,timeStamp:performance.now()});
  Object.defineProperty(navigator,'requestMIDIAccess',{value:async()=>access,configurable:true});
  window.audioCalls=0;window.audioTest='deny';
  Object.defineProperty(navigator.mediaDevices,'getUserMedia',{value:async opts=>{
   if(opts.video!==false)throw Error('video');
   audioCalls++;
   if(audioTest==='deny')throw new DOMException('Denied','NotAllowedError');
   if(audioTest==='wait')await new Promise(r=>window.resolveMic=r);
   const a=window.mockCtx||(window.mockCtx=new AudioContext());
   await a.resume();const osc=window.osc=a.createOscillator(),gain=window.level=a.createGain(),out=a.createMediaStreamDestination();
   osc.frequency.value=110;gain.gain.value=0;osc.connect(gain);gain.connect(out);osc.start();
   window.track=out.stream.getAudioTracks()[0];return out.stream;
  }});
 });
 const p=await ctx.newPage(),errors=[];p.setDefaultTimeout(45000);
 p.on('pageerror',e=>{errors.push(e.message);console.error('pageerror',e.message.slice(0,175))});
 const click=async q=>p.locator(q).click({timeout:15000});
 const shot=async n=>{if(file)await p.screenshot({path:file+n+'.png'})};
 const part=async n=>{await click('#partSeg [data-p="'+n+'"]');await p.waitForFunction(n=>__bb.game.part===n,n)};
 const waitSong=()=>p.locator('#song.on #bSongGo').waitFor();
 const play=async()=>{await click('#bSongGo');await p.waitForFunction(()=>__bb.game.on&&!__bb.game.paused)};
 const pause=async()=>{await p.keyboard.press('Escape');await p.locator('#pause.on').waitFor()};
 const quit=async()=>{await click('#bQuit');await p.locator('#menu.on').waitFor()};
 await p.goto(app.url,{waitUntil:'domcontentloaded'});await p.locator('#start.on').waitFor();
 await p.waitForFunction(()=>window.__bb&&document.getElementById('sceneLoading').hidden);
 await shot('start');
 const select=async id=>click('#miParts [data-mi="'+id+'"]');
 const audio=async()=>{await click('#miListen');await p.waitForFunction(()=>window.track?.readyState==='live'&&document.getElementById('miListen').hidden)};
 const step=async(k)=>p.waitForFunction(k=>document.querySelectorAll('#miSteps .done').length>=k,k,{timeout:5000});
 const sound=async (n,ms=720)=>{
  await p.evaluate(n=>{osc.frequency.value=440*2**((n-69)/12);level.gain.value=.19},n);
  await p.waitForTimeout(ms);await p.evaluate(()=>level.gain.value=0);await p.waitForTimeout(290);
 };
 await click('#stMic');await p.locator('#micWiz.on').waitFor();
 assert.equal(await p.evaluate(()=>audioCalls),0);
 await select('guitar');await click('#miListen');
 await p.waitForFunction(()=>document.getElementById('miMessage').textContent.includes('Tillåt'));
 await p.evaluate(()=>audioTest='wait');await click('#miListen');await p.waitForFunction(()=>typeof resolveMic==='function');
 await select('bass');await p.evaluate(()=>resolveMic());await p.waitForFunction(()=>window.track?.readyState==='ended');
 await p.evaluate(()=>audioTest='ok');await audio();
 await sound(40);assert.equal(await p.locator('#miSteps .done').count(),0);
 assert.match(await p.evaluate(async()=>{osc.frequency.value=440*2**((27.7-69)/12);level.gain.value=.19;await new Promise(r=>setTimeout(r,450));const s=document.getElementById('miTuner').dataset.state+' '+document.getElementById('miTune').textContent;level.gain.value=0;await new Promise(r=>setTimeout(r,1300));return s}),/^near För lågt/);assert.equal(await p.locator('#miSteps .done').count(),0);assert.equal(await p.locator('#miReadout').textContent(),'—');
 await sound(28);await shot('bass');await step(1);
 await sound(33);await step(2);await sound(38);await step(3);await sound(43);await step(4);
 assert.equal(await p.evaluate(()=>track.readyState),'ended');
 console.log('PASS denied, late request, wrong octave and E1 A1 D2 G2');
 await click('#miReset');await select('guitar');await audio();
 for(const [i,n] of [40,45,50,55,59,64].entries()){await sound(n);await step(i+1)}
 console.log('PASS all guitar strings');
 await select('drums');await audio();
 const tap=async n=>{await sound(n,95);await p.waitForTimeout(240)};
 for(const [i,n] of [41,68,100].entries()){
   for(let j=0;j<3;j++)await tap(n);
   await step(i+1);
   if(i===0){await tap(n);assert.equal(await p.locator('#miSteps .done').count(),1)}
 }
 console.log('PASS three drum profiles');
 await select('sing');await audio();await sound(48);await step(1);
 await sound(45);assert.equal(await p.locator('#miSteps .done').count(),1);
 await sound(52);await step(2);await sound(55);await step(3);
 await shot('sing');await click('#miDone');await p.locator('#menu.on').waitFor();
 assert.match(await p.locator('#inputChip').textContent(),/Mic\/IN/);assert.equal(await p.evaluate(()=>track.readyState),'ended');
 console.log('PASS 3 rising vocal notes, capture released in menu');
 await shot('menu');
 await click('#inputChip');await click('#stVirt');await p.locator('#menu.on').waitFor();
 assert(!await p.evaluate(()=>document.body.classList.contains('miLock')));
 console.log('PASS switch back');
 await click('#inputChip');await click('#stMic');await p.locator('#micWiz.on').waitFor();
 assert.equal(await p.locator('#miParts .sel').getAttribute('data-mi'),'sing','the last instrument is remembered');
 await select('drums');assert(await p.locator('#miSkip').isHidden(),'drums must be learnt');
 await select('guitar');await p.locator('#miDelay').selectOption('50 ms');await click('#miSkip');await p.locator('#menu.on').waitFor();
 assert(await p.evaluate(()=>document.body.classList.contains('miLock')));
 assert.deepEqual(await p.evaluate(()=>{const k=JSON.parse(localStorage.bb_micSetup);return [k.part,k.delay,k.guitar]}),['guitar','50 ms','time']);
 console.log('PASS remembered choices and a skipped sound check');
 // Steadily late after a song: the delay is offered, changed only when asked for, and remembered. Uneven playing gets no offer.
 const after=d=>p.evaluate(d=>{const g=__bb.game,was=[g.electricRun,g.hits];g.electricRun=true;g.hits=d.map(d=>({d,ins:1}));renderTiming();[g.electricRun,g.hits]=was;return !document.getElementById('resFix').hidden},d);
 assert(!await after(Array.from({length:40},(_,i)=>(i%2?70:-70)+38)));assert(!await after(Array(10).fill(38)));
 assert(await after(Array.from({length:40},(_,i)=>38+i%5-2)));assert.equal(await p.evaluate(()=>JSON.parse(localStorage.bb_micSetup).delay),'50 ms');
 await p.evaluate(()=>document.getElementById('bResFix').click());assert.match(await p.locator('#resFixT').textContent(),/88 ms/);
 await click('#inputChip');await click('#stMic');await p.locator('#micWiz.on').waitFor();assert.equal(await p.locator('#miDelay').inputValue(),'88 ms');
 console.log('PASS the delay is offered after a song');
 assert.deepEqual(errors,[]);
}finally{await app.close()}
})().catch(e=>{console.error(e);process.exit(1)});
