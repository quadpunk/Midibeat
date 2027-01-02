// Dance mode: learnt from a made-up mat whose arrows are a stick, steps of its own on the hits of the song, drawn as arrows.
//   node tools/test-arrows-browser.cjs [OUT_PREFIX for screenshots]
'use strict';
const assert=require('node:assert/strict'),{open,page,wav}=require('./ultra-page.cjs'),out=process.argv[2];
(async()=>{const app=await open();try{
 const run=async graphics=>{
  const {p,errors}=await page(app,{graphics,ultra:graphics!=='low',challenge:false,lang:'en',lyrics:false,menuMusic:false,crowdEnabled:false,bombs:false,diff:'easy',input:'keyboard'},{viewport:{width:844,height:390}});p.setDefaultTimeout(60000);
  await p.evaluate(stick=>{const b=()=>Array.from({length:12},()=>({pressed:false,value:0}));window.mat={index:0,id:'USB dance mat',mapping:'',connected:true,timestamp:0,axes:[0,0],buttons:b()};
   Object.defineProperty(navigator,'getGamepads',{configurable:true,value:()=>[mat]});dispatchEvent(new Event('gamepadconnected'));
   // One mat says its arrows as a stick, the other as buttons without any order; 9 is an arrow there, not Start.
   const until=[0,0,0,0];window.step=(i,ms=130)=>{const now=performance.now();if(until[i]<now)mat.timestamp=now;until[i]=now+ms};step.on=i=>until[i]>performance.now();window.stick=stick;
   setInterval(()=>{const d=until.map(t=>t>performance.now());if(stick)mat.axes=[d[3]-d[0],d[1]-d[2]];else[2,9,4,1].forEach((b,i)=>mat.buttons[b]={pressed:d[i],value:+d[i]})},4)},graphics==='low');  const chart=()=>p.evaluate(()=>__bb.game.notes.filter(n=>!n.bomb).map(n=>n.t));
  await p.evaluate(()=>document.getElementById('stVirt').click());await p.locator('#menu.on').waitFor();
  await p.locator('#file').setInputFiles([{name:'Test - Mat.wav',mimeType:'audio/wav',buffer:wav(20,120,3)}]);await p.locator('#song.on #bSongGo:enabled').waitFor();
  const start=async()=>{await p.evaluate(()=>document.getElementById('bSongGo').click());await p.waitForFunction(()=>__bb.game.on&&!__bb.game.counting)},quit=async()=>{await p.keyboard.press('Escape');await p.locator('#pause.on').waitFor();await p.evaluate(()=>document.getElementById('bQuit').click());await p.locator('#menu.on').waitFor()};
  await start();const before=await chart();await quit();
  await p.evaluate(()=>document.getElementById('inputChip').click());await p.locator('#start.on').waitFor();await p.evaluate(()=>document.getElementById('stKey').click());
  if(graphics==='low'){await p.evaluate(()=>step(0));await p.waitForTimeout(300);assert.match(await p.textContent('#keyWizBig'),/pad 1/,'without the tick a stick is not a button')}
  await p.locator('#keyWizDance').check();assert.match(await p.textContent('#keyWizBig'),/step on ← Left/);assert.match(await p.textContent('#keyWizCells'),/←[^]*↓[^]*↑[^]*→/,'the D-pad is there from the beginning');assert(await p.locator('#keyWizCount [data-n="8"]').isDisabled());
  if(out)await p.screenshot({path:out+'-wizard-'+graphics+'.png'});
  for(let i=0;i<4;i++){const t=await p.textContent('#keyWizBig');await p.evaluate(i=>step(i,60000),i);await p.waitForFunction(t=>document.getElementById('keyWizBig').textContent!==t,t);await p.evaluate(i=>step(i,0),i);await p.waitForFunction(()=>!mat.axes.some(Boolean)&&!mat.buttons.some(b=>b.pressed));await p.waitForTimeout(300)}
  assert.match(await p.textContent('#keyWizBig'),/Done|Klar|Ready/i);await p.evaluate(()=>document.getElementById('keyWizDone').click());
  await p.evaluate(()=>document.querySelector('#libList [data-play]')?0:document.getElementById('bFile').click());await p.locator('#libList [data-play]').first().waitFor();await p.evaluate(()=>document.querySelector('#libList [data-play]').click());await p.locator('#song.on #bSongGo:enabled').waitFor();
  await p.evaluate(()=>{window.feet=setInterval(()=>{const g=__bb.game;if(!g.on||g.paused||g.counting)return;const st=__bb.songTime();for(const n of g.notes)if(!n.stepped&&n.t-st<.02&&n.t>st-.1){n.stepped=true;if(!window.stick||!step.on(3-n.lane))step(n.lane)}},6)});
  assert.deepEqual(await p.evaluate(()=>['songWho','partSeg','song-tab-notes','danceInfo','songDiffSeg','song-tab-section'].map(id=>!!document.getElementById(id).offsetParent)),[false,false,false,true,true,true],'only what applies to Dance mode is shown');if(out)await p.screenshot({path:out+'-menu-'+graphics+'.png'});
  await start();const steps=await chart();assert(steps.length>8&&steps.every(t=>before.some(u=>Math.abs(u-t)<.26)),'steps near what is heard');assert(await p.evaluate(()=>__bb.game.notes.some(n=>n.holdEnd)),'arrows that are held');
  // A slow machine misses some beats, so the whole song is there to hit every lane once, and on the stick both of two opposite arrows that come together.
  await p.waitForFunction(()=>__bb.songTime()>7);if(out)await p.screenshot({path:out+'-'+graphics+'.png'});
  const state=()=>p.evaluate(()=>{const N=__bb.game.notes.filter(n=>!n.bomb),hit=N.filter(n=>n.st===1),pairs=N.filter(a=>N.some(b=>b.lane===3-a.lane&&Math.abs(a.t-b.t)<.02));
   return {lanes:[...new Set(N.map(n=>n.lane))].sort().join(),took:[...new Set(hit.map(n=>n.lane))].sort().join(),pairs:pairs.length,both:hit.filter(a=>pairs.includes(a)&&hit.some(b=>b.lane===3-a.lane&&Math.abs(a.t-b.t)<.02)).length,hits:hit.length,arrows:document.querySelector('#laneLbls').textContent.replace(/[^←↓↑→]/g,''),over:!__bb.game.on||__bb.songTime()>17.5}});
  let r=await state();while(!r.over&&!(r.took.length>=3&&(!r.pairs||r.both))){await p.waitForTimeout(250);const q=await state();r={...q,arrows:r.arrows}}console.log(graphics,JSON.stringify(r));
  assert.equal(r.arrows,'←↓↑→');assert(r.took.length>=3,'the arrows are hit in several lanes; all four were learnt above');assert(!r.pairs||r.both,'two opposite arrows at once');assert.deepEqual(errors,[]);await p.context().close()};
 const only=process.env.ONLY;await Promise.all([only!=='high'&&run('low'),only!=='low'&&run('high')]);console.log('PASS dance mat: learnt, steps of its own, arrows');
}finally{await app.close()}})().catch(e=>{console.error(e);process.exit(1)});
