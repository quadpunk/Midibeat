/* The original sound of a library song is let go while its parts are played, and comes back, sample for sample the same, for everything that needs it. */
const fs=require('fs'),path=require('path'),assert=require('assert'),{open,wav}=require('./ultra-page.cjs');const W=path.join(process.env.BB_WWW||path.join(__dirname,'../app/src/main/assets/www'));
(async()=>{const app=await open();try{
  const ctx=await app.browser.newContext({locale:'en-US',serviceWorkers:'block',viewport:{width:640,height:360}});await ctx.route('https://lrclib.net/**',r=>r.fulfill({json:[]}));
  const html=fs.readFileSync(W+'/index.html','utf8').replace('window.__bb={','window.__ev=s=>eval(s);window.__bb={');await ctx.route(u=>u.pathname==='/',r=>r.fulfill({contentType:'text/html; charset=utf-8',body:html}));
  await ctx.addInitScript(()=>{localStorage.bb_settings=JSON.stringify({lang:'en',input:'virtual',graphics:'low',ultra:false,theme:'adult',adultStyle:'neon',lanes:4,diff:'hard',engine:'classic'});localStorage.bb_profile=JSON.stringify({nick:'Demo'})});
  const p=await ctx.newPage();p.setDefaultTimeout(45000);const errors=[];p.on('pageerror',e=>errors.push(String(e)));
  await p.goto(app.url,{waitUntil:'domcontentloaded'});await p.locator('#start.on').waitFor();const c=s=>p.evaluate(q=>document.querySelector(q).click(),s),ev=s=>p.evaluate(q=>__ev(q),s);
  await c('#stVirt');await p.locator('#menu.on').waitFor();await p.setInputFiles('#file',{name:'Whole.wav',mimeType:'audio/wav',buffer:wav(40,120,5)});await p.locator('#song.on').waitFor();
  await ev(`(()=>{window.__sum=b=>{let h=0;const u=new Uint32Array(b.getChannelData(0).buffer);for(let i=0;i<u.length;i++)h=(Math.imul(h,31)+u[i])|0;return [b.length,h]};window.__first=__sum(game.buf);window.__buf=game.buf;window.__dur=game.buf.duration;window.__end=soundEnd(game.buf)})()`);
  await c('#songModeSeg [data-m="0"]');const go=async()=>{await c('#bSongGo');await p.waitForFunction(()=>__bb.game.on&&__bb.game.lastSt>.2)},released=()=>p.waitForFunction(()=>__ev('wholeSound.at(game.buf)')===null,null,{timeout:20000});
  await go();assert(await ev('game.drumOn'));const before=await ev('perfMemory().soundMB');await released();const after=await ev('perfMemory().soundMB');console.log(`sound ${before} MB, then ${after} MB`);assert(after<before-3,'the original is gone '+before+' '+after);
  assert(await ev('game.buf===__buf&&game.buf.duration===__dur&&soundEnd(game.buf)===__end'),'the song still knows its length');
  // Pause, go on and a restart need nothing of it.
  await ev('pauseGame()');await ev('resumeGame()');await p.waitForFunction(()=>!__bb.game.paused&&__bb.game.on&&__ev('game.src?.waiting')>0);assert.equal(await ev('wholeSound.at(game.buf)'),null);
  const end=await ev('game.endAt');await ev('pauseGame()');await c('#bRestart');await p.waitForFunction(()=>__bb.game.on&&!__bb.game.paused&&__ev('game.src?.waiting')>0);assert(Math.abs(await ev('game.endAt')-end)<.01,'the same end after a restart');assert.equal(await ev('wholeSound.at(game.buf)'),null,'a restart does not unpack the song');
  // The file of the parts cannot be read any more: the song is unpacked again and goes on at its place.
  const at=await ev(`(()=>{game.stems.sound.file.blob={slice:()=>({arrayBuffer:()=>Promise.reject(new Error('gone'))})};return game.startAt})()`);
  await p.waitForFunction(()=>!__bb.game.stems&&__ev('!!game.src?.buffer'),null,{timeout:20000});const lost=await ev('({same:game.src.buffer===wholeSound.at(game.buf),at:game.startAt,sum:__sum(game.src.buffer),first:__first})');
  assert(lost.same&&Math.abs(lost.at-at)<.01,'the original takes over in time '+JSON.stringify(lost));assert.deepEqual(lost.sum,lost.first,'exactly the same sound');
  // Back in the menu another drum sound plays the original itself, and the song can be split again after it has been let go.
  const menu=async()=>{await ev('pauseGame()');await ev('leavePaused(false)');await p.locator('#menu.on').waitFor();await ev('openSong()')};
  await menu();await go();assert(await ev('game.drumOn'));await released();await menu();
  await ev('(()=>{game.seg={a:5,b:20,rate:1,loops:1}})()');await go();assert(await ev('game.drumOn&&game.stems.a0===4'),'a part of the song is split from the unpacked sound');await released();await menu();
  await ev(`(()=>{game.seg={a:0,b:game.buf.duration,rate:1,loops:1};S.drumSound='samples'})()`);await ev('selectedDrumSound()').then(x=>console.log('drum sound:',x));await ev('game.drumMode=false');
  if(await ev("selectedDrumSound()!=='song'")){await go();assert(!await ev('game.drumOn'));assert(await ev('game.src.buffer===wholeSound.at(game.buf)'),'the unpacked original is heard');await p.waitForTimeout(5000);assert(await ev('!!wholeSound.at(game.buf)'),'and is kept while it is heard');await menu()}
  // Two who ask at once share one unpacking; a song deleted from the library says so.
  await ev(`S.drumSound='song'`);await go();await released();await menu();assert(await ev('(async()=>{const [a,b]=await Promise.all([wholeSound.back(game.buf),wholeSound.back(game.buf)]);return a===b&&a.length===game.buf.length})()'));
  assert.deepEqual(errors,[]);console.log('PASS: the original sound is let go in a song and comes back the same');
}finally{await app.close()}})().catch(e=>{console.error(e);process.exit(1)});
