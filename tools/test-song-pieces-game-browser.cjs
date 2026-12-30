/* A song in the game is played from its pieces: little sound is held, and pause, restart, the brake of a lost song and an unreadable file all work. */
const fs=require('fs'),path=require('path'),assert=require('assert'),{open}=require('./ultra-page.cjs');const W=path.join(__dirname,'../app/src/main/assets/www');
(async()=>{const app=await open();try{
  const ctx=await app.browser.newContext({locale:'en-US',serviceWorkers:'block',viewport:{width:640,height:360}});await ctx.route('https://lrclib.net/**',r=>r.fulfill({json:[]}));
  const html=fs.readFileSync(W+'/index.html','utf8').replace('window.__bb={','window.__ev=s=>eval(s);window.__bb={');await ctx.route(u=>u.pathname==='/',r=>r.fulfill({contentType:'text/html; charset=utf-8',body:html}));
  await ctx.addInitScript(()=>{localStorage.bb_settings=JSON.stringify({lang:'en',input:'virtual',graphics:'low',ultra:false,theme:'adult',adultStyle:'neon',lanes:4,diff:'hard'});localStorage.bb_profile=JSON.stringify({nick:'Demo'})});
  const p=await ctx.newPage();p.setDefaultTimeout(45000);const errors=[];p.on('pageerror',e=>errors.push(String(e)));
  await p.goto(app.url,{waitUntil:'domcontentloaded'});await p.locator('#start.on').waitFor();const c=s=>p.evaluate(q=>document.querySelector(q).click(),s),ev=s=>p.evaluate(q=>__ev(q),s);
  await c('#stVirt');await p.locator('#menu.on').waitFor();await c('#bDemo');await p.locator('#demo.on').waitFor();await c('[data-demo="ciptuned-rock"]');await p.locator('#song.on').waitFor();
  await p.waitForFunction(()=>/\d+ notes/.test(document.getElementById('songInfo').textContent)&&!document.getElementById('bSongGo').disabled);await c('#songModeSeg [data-m="0"]');await c('#bSongGo');
  await p.waitForFunction(()=>__bb.game.on&&__bb.game.lastSt>.2);
  // What the split parts give, compared with the original at the same place of the song: they add up to it.
  await ev(`(()=>{window.__hear=()=>{const a=new Float32Array(2048);analyser.getFloatTimeDomainData(a);let s=0;for(const x of a)s+=x*x;return Math.sqrt(s/2048)}})()`);
  const loud=async(secs,min)=>p.evaluate(async([n,m])=>{let quiet=0,worst=0;const to=performance.now()+n*1000;while(performance.now()<to){if(__hear()<m){quiet+=50;worst=Math.max(worst,quiet)}else quiet=0;await new Promise(r=>setTimeout(r,50))}return worst},[secs,min]);
  await p.waitForFunction(()=>__bb.game.lastSt>3);const gap=await loud(4,.002);assert(gap<900,'the sound stops for '+gap+' ms');
  const m=await ev(`({all:perfMemory().soundMB,held:game.stems.sound.bytes()/1048576,buf:game.buf.length*game.buf.numberOfChannels*4/1048576,secs:game.buf.duration,file:game.stems.sound.file.blob.size/1048576,on:game.drumOn,live:game.src.waiting})`);
  console.log(JSON.stringify(m));assert(m.on&&m.live>=3&&m.held<9,'only seconds are held '+JSON.stringify(m));
  await ev('pauseGame()');assert.equal(await ev('game.src'),null);await p.waitForTimeout(300);await ev('resumeGame()');await p.waitForFunction(()=>__bb.game.on&&!__bb.game.paused);
  await p.waitForTimeout(600);assert((await loud(1.5,.002))<900,'silent after the pause');assert((await ev('game.stems.sound.bytes()/1048576'))<9);
  // The file cannot be read any more: the original goes on at the same place.
  const at=await ev(`(()=>{const f=game.stems.sound.file;f.blob={slice:()=>({arrayBuffer:()=>Promise.reject(new Error('gone'))})};return game.startAt})()`);
  await p.waitForFunction(()=>!__bb.game.stems,null,{timeout:15000});const back=await ev('({on:game.drumOn,same:game.src.buffer===game.buf,at:game.startAt})');assert(!back.on&&back.same&&Math.abs(back.at-at)<.001,'the original takes over '+JSON.stringify(back));
  // A new start splits the song again; then the record slows down when the crowd leaves.
  await ev('pauseGame()');await ev('leavePaused(false)');await p.locator('#menu.on').waitFor();await ev('openSong()');await c('#bSongGo');await p.waitForFunction(()=>__bb.game.on&&__bb.game.drumOn&&__bb.game.lastSt>4);
  assert.equal(await ev('startVinylBrake()'),true);await p.waitForTimeout(400);assert((await loud(.3,.0005))<300,'the brake is silent');await p.waitForTimeout(1700);assert((await p.evaluate(()=>__hear()))<.001,'silent after the brake');
  await ev('stopRun()');assert.equal(await ev('game.src'),null);
  assert.deepEqual(errors,[]);console.log('PASS: the song is played in pieces; pause, restart, brake and a lost file work');
}finally{await app.close()}})().catch(e=>{console.error(e);process.exit(1)});
