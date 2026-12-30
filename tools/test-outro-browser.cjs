/* The song plays to its end when the notes are over, with a count-out, and Extra modes is found under More options. */
const fs=require('fs'),path=require('path'),assert=require('assert'),{open}=require('./ultra-page.cjs');
const W=path.join(__dirname,'../app/src/main/assets/www');
(async()=>{const app=await open();try{
  const ctx=await app.browser.newContext({locale:'en-US',serviceWorkers:'block',viewport:{width:960,height:540}});
  await ctx.route('https://lrclib.net/**',r=>r.fulfill({json:[]}));
  const html=fs.readFileSync(W+'/index.html','utf8').replace('window.__bb={','window.__ev=s=>eval(s);window.__bb={');
  await ctx.route(u=>u.pathname==='/',r=>r.fulfill({contentType:'text/html; charset=utf-8',body:html}));
  await ctx.addInitScript(()=>{localStorage.bb_settings=JSON.stringify({lang:'en',input:'virtual',graphics:'low',ultra:false,theme:'adult',adultStyle:'neon',lanes:4,diff:'hard'});localStorage.bb_profile=JSON.stringify({nick:'Demo'})});
  const p=await ctx.newPage();p.setDefaultTimeout(60000);const errors=[];p.on('pageerror',e=>errors.push(String(e)));
  await p.goto(app.url,{waitUntil:'domcontentloaded'});await p.locator('#start.on').waitFor();
  const c=s=>p.evaluate(q=>document.querySelector(q).click(),s),ev=s=>p.evaluate(q=>__ev(q),s);
  await c('#stVirt');await p.locator('#menu.on').waitFor();await c('#bDemo');await p.locator('#demo.on').waitFor();await c('[data-demo="ciptuned-rock"]');await p.locator('#song.on').waitFor();
  await p.locator('#song-tab-more').click();await p.locator('#bMoreExtra').click();await p.locator('#extra.on').waitFor();await c('[data-extra="quick"]');await c('#bExtraBack');await p.locator('#song.on').waitFor();
  assert.match(await p.locator('#bMoreExtra').textContent(),/Quick Notes/);await c('#bMoreExtra');await c('[data-extra="normal"]');await c('#bExtraBack');
  // Silence at the end of a file is not waited for.
  const ends=await ev(`(()=>{const b=ctx.createBuffer(2,ctx.sampleRate*9,ctx.sampleRate);b.getChannelData(1).fill(.2,0,ctx.sampleRate*4);const q=ctx.createBuffer(1,ctx.sampleRate*3,ctx.sampleRate);return [soundEnd(b),soundEnd(q)]})()`);
  assert(Math.abs(ends[0]-4)<.01&&ends[1]===3,'the end of the sound: '+ends);
  const start=async()=>{await p.waitForFunction(()=>/\d+ notes/.test(document.getElementById('songInfo').textContent)&&!document.getElementById('bSongGo').disabled);await ev('game.seg={a:30,b:46,rate:1,loops:1}');await c('#songModeSeg [data-m="0"]');await c('#bSongGo');await p.waitForFunction(()=>__bb.game.on&&__bb.game.lastSt>0);
    // Only the notes of the first five seconds stay, all hit, on a streak of 30.
    await ev(`(()=>{const g=game;for(const n of g.notes)if(n.mesh){n.mesh.visible=false;n.mesh=null}g.notes=g.notes.filter(n=>n.t<5);g.notes.forEach(n=>n.st=1);g.next=g.nearI=g.notes.length;g.lastHoldEnd=0;g.combo=30;initOutro()})()`)};
  await start();assert.equal(await p.locator('#outroCount').isVisible(),false,'no count-out while notes are left');
  await p.waitForFunction(()=>!document.getElementById('outroCount').hidden);
  const a=await ev(`({n:+$('outroCountN').textContent,t:game.lastSt,from:game.outFrom,end:game.endAt})`);
  assert(a.t>=a.from&&Math.abs(a.n-(a.end-a.t))<1.3&&a.end>15.9,'the count-out: '+JSON.stringify(a));
  if(process.env.SHOT)await p.screenshot({path:process.env.SHOT});
  await ev('strayHit(0,game.lastSt,null)');assert.equal(await ev('game.combo'),30,'playing along after the last note keeps the streak');
  await p.waitForFunction(()=>__bb.game.lastSt>13);assert((await ev(`+$('outroCountN').textContent`))<=3);
  await p.locator('#res.on').waitFor();const r=await ev('({t:game.lastSt,early:game.statsEndedEarly,hidden:$("outroCount").hidden})');
  assert(r.t>15.5&&!r.early&&r.hidden,'the song ended by itself: '+JSON.stringify(r));
  // Results from the pause menu, when the notes are over, are the whole song's results.
  await c('#bSongBack').catch(()=>{});await ev('openSong()');await start();await p.waitForFunction(()=>!document.getElementById('outroCount').hidden);
  await ev('pauseGame()');await ev('leavePaused(true)');await p.locator('#res.on').waitFor();assert.equal(await ev('game.statsEndedEarly'),false);
  assert.deepEqual(errors,[]);console.log('PASS: song plays to its end with a count-out, Extra modes under More options');
}finally{await app.close()}})().catch(e=>{console.error(e);process.exit(1)});
