// Songs from a NAS and from other apps (Android bridge simulated): play once, save, interrupted transfers, and the drum parts kept on the device.
'use strict';
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const root=path.resolve(__dirname,'..'),{open,wav}=require(path.join(root,'tools/ultra-page.cjs'));
(async()=>{
 const app=await open();
 try{
  const html=fs.readFileSync(path.join(root,'app/src/main/assets/www/index.html'),'utf8').replace('window.__bb={','window.testMenu=()=>{pauseGame();leavePaused(false)}; window.__bb={');
  const ctx=await app.browser.newContext({locale:'sv-SE',serviceWorkers:'block',viewport:{width:720,height:384}});
  await ctx.route('**/*',r=>new URL(r.request().url()).hostname==='127.0.0.1'?r.continue():r.abort());
  await ctx.route(u=>u.pathname==='/',r=>r.fulfill({contentType:'text/html; charset=utf-8',body:html}));
  await ctx.addInitScript(()=>{
    localStorage.bb_settings=JSON.stringify({input:'virtual',graphics:'low',ultra:false,lang:'sv',engine:'classic',lyrics:false,menuMusic:false,crowdEnabled:false,drumSound:'song',perfLog:true});
    localStorage.bb_profile=JSON.stringify({nick:'Test'});
    window.opened=[];window.closedNAS=[];
    window.BBNas={open:sv=>opened.push(sv),finish:t=>closedNAS.push(t)};
  });
  const body=wav(12,120,5),token='f47ac10b-58cc-4372-a567-0e02b2c3d479';
  let reads=0,shares=[],sharedReads=0,listReads=0;
  await ctx.route('**/nas/**',r=>{assert.equal(new URL(r.request().url()).pathname,'/nas/'+token);reads++;return r.fulfill({body})});
  await ctx.route('**/shared/**',r=>{
    const url=new URL(r.request().url()),what=url.pathname.split('/shared/')[1];
    if(what==='list'){listReads++;return r.fulfill({json:shares})}
    if(what==='done'){shares=shares.filter(f=>f.id>+url.searchParams.get('last'));return r.fulfill({body:''})}
    if(what==='text')return r.fulfill({body:''});
    sharedReads++;return r.fulfill({body});
  });
  const p=await ctx.newPage(),errors=[];p.setDefaultTimeout(45000);p.on('pageerror',e=>{errors.push(String(e));console.error(e.message)});
  const click=sel=>p.evaluate(q=>document.querySelector(q).click(),sel);
  const nas=(save=false,len=body.length,key=token)=>p.evaluate(([key,len,save])=>window.__bbNasFile(key,'En låt.wav',len,save),[key,len,save]);
  const songs=()=>p.evaluate(async()=>(await __bb.lib.rows()).map(x=>x.name).sort());
  const empty=()=>p.evaluate(()=>{const g=__bb.game;return !g.buf&&!g.songRec&&!g.stems&&!g.partNotes&&!g.lyrics&&!g.timeline&&!g.vocals});
  await p.goto(app.url,{waitUntil:'domcontentloaded'});await p.locator('#start.on').waitFor();
  await p.waitForFunction(()=>window.__bb&&document.getElementById('sceneLoading').hidden);
  await click('#stVirt');await p.locator('#menu.on').waitFor();
  await nas();assert.equal(reads,0);
  await click('#bFile');await p.locator('#lib.on').waitFor();assert(!await p.locator('#bNas').isVisible(),'tucked away');await p.locator('#bMoreWays').click();await p.locator('#bNas').click();
  assert.deepEqual(await p.evaluate(()=>opened),[true]);
  assert.equal(await p.locator('#sharedOnce').inputValue(),'0');
  await nas(false,body.length,'../outside');assert.equal(reads,0);
  await nas(false,body.length+1);await p.locator('#menu.on').waitFor();
  assert.match(await p.locator('#songname').textContent(),/NAS/);assert.deepEqual(await songs(),[]);
  console.log('PASS invalid, wrong screen and interrupted transfers');
  await click('#bFile');await nas();await p.locator('#song.on').waitFor();
  assert(await p.evaluate(()=>__bb.game.songRec.temporary&&!!__bb.game.buf&&document.getElementById('bRec').hidden));
  assert.deepEqual(await songs(),[]);
  await click('#bSongBack');await p.locator('#lib.on').waitFor();assert(await empty());
  console.log('PASS early back, temporary audio references cleared');
  await nas();await p.locator('#song.on').waitFor();
  await p.waitForFunction(()=>!document.getElementById('bSongGo').disabled);
  await click('#songModeSeg [data-m="0"]');await click('#bSongGo');
  await p.waitForFunction(()=>__bb.game.on&&__bb.game.lastSt>.5);
  assert.equal(reads,3);assert.deepEqual(await songs(),[]);
  await p.evaluate(()=>testMenu());await p.locator('#menu.on').waitFor();assert(await empty());
  console.log('PASS playing in game, no second NAS read, no library entry, returned to menu');
  await click('#bFile');await nas(true);await p.locator('#song.on').waitFor();
  assert.deepEqual(await songs(),['En låt']);assert(await p.evaluate(()=>!!__bb.game.songRec.id&&!document.getElementById('bRec').hidden));
  assert.equal(await p.evaluate(async()=>(await __bb.lib.get(__bb.game.songRec.id)).data.byteLength),body.length);
  assert.equal(reads,4);assert.equal(await p.evaluate(()=>closedNAS.length),5);
  console.log('PASS saved NAS track, recording option restored');
  await click('#bSongBack');await p.locator('#lib.on').waitFor();
  await p.locator('#sharedOnce').selectOption('1');
  await p.evaluate(()=>{window.BBNative={midiStart(){},nanoNow:()=>'0'}});
  for(const [id,title] of [[1,'Delad'],[2,'Sparad']]){
    shares=[{id,name:title+'.wav'}];
    await p.evaluate(()=>window.__bbShared());
    await p.waitForFunction(t=>__bb.game.mode==='song'&&__bb.game.song===t,title);
    for(let i=0;i<60&&shares.length;i++)await p.waitForTimeout(100);
    assert.deepEqual(shares,[]);assert.equal(sharedReads,id);
    assert.equal(await p.evaluate(()=>__bb.game.songRec.temporary),id===1);
    assert.deepEqual(await songs(),id===1?['En låt']:['En låt','Sparad']);
    await click('#bSongBack');await p.locator('#lib.on').waitFor();
    await p.locator('#sharedOnce').selectOption('0');
  }
  assert.deepEqual(errors,[]);
  console.log('PASS Open with / Share, both modes, separate files read once, browser test with Android bridge simulation');
 }finally{await app.close()}
})().catch(e=>{console.error(e);process.exit(1)});
