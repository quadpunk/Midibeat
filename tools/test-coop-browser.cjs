#!/usr/bin/env node
// Two players as a team in the real page: the drum kit split in two, shared points, a shared crowd and a team record.
//   node tools/test-coop-browser.cjs [OUT_PREFIX for screenshots] [whole|crowd|parts|small]
'use strict';
const assert=require('node:assert/strict'),{open,page}=require('./ultra-page.cjs'),{grade}=require('../app/src/main/assets/www/coop.js'),out=process.argv[2];
const frames=p=>p.frames().filter(f=>/bbvs=/.test(f.url()));
const shot=(p,n)=>out?p.screenshot({path:out+'-'+n+'.png'}):null;
const team=p=>p.evaluate(()=>({text:document.querySelector('.vsTitle').textContent,x2:document.querySelector('.vsTitle').classList.contains('vsTogether')}));
// Presses the right pad through the same door as every other input, stamped with the exact time of the note: a slow test computer does not make the player worse.
const auto=f=>f.evaluate(()=>{const press=()=>{const g=__bb.game;if(!g.on||g.paused)return;const st=parent.__bbVersus.position(),now=performance.now()+performance.timeOrigin-parent.performance.timeOrigin;
  for(const n of g.notes)if(!n.bomb&&!n.st&&!n.pressed&&n.t-st<.4){n.pressed=true;const at=now+(n.t-st)*1000;__bbVersusPlayer.input(n.lane,'touch',true,at,'t'+n.lane,100);__bbVersusPlayer.input(n.lane,'touch',false,at+30,'t'+n.lane)}};window.autoTimer=setInterval(press,20)});
async function song(p){await p.evaluate(()=>document.getElementById('stVirt').click());await p.evaluate(()=>document.getElementById('bDemo').click());await p.locator('#demo.on [data-demo="short"]').click();await p.locator('#song.on #bSongGo').waitFor();await p.locator('#songWho [data-who="coop"]').click()}
async function start(p){await p.locator('#bDuelGo').click();await p.waitForFunction(()=>document.querySelector('.vsOverlay').hidden,null,{timeout:120000});const f=frames(p);assert.equal(f.length,2);for(const x of f)await x.waitForFunction(()=>__bb.game.on&&__bb.game.lastSt>-2,null,{timeout:60000});return f}
const state=f=>f.evaluate(()=>{const g=__bb.game;return {half:g.half,ins:[...new Set(g.notes.map(n=>n.ins))],lanes:[...new Set(g.notes.map(n=>n.lane))].sort(),n:g.notes.length,score:g.score,combo:g.combo,life:g.life,failed:g.failed,labels:[...document.querySelectorAll('#laneLbls .ll')].map(e=>e.innerText.replace(/\s+/g,' ').trim())}});
async function whole(app){
  const {ctx,p,errors}=await page(app,{graphics:'low',ultra:false,challenge:false},{viewport:{width:1280,height:720}});await song(p);
  assert.equal(await p.locator('#bDuelGo').textContent(),'Play together');assert.equal(await p.locator('#bLanHost').isHidden(),true);assert.equal(await p.locator('.songPart:visible').count(),0,'the instruments of one player are not shown');
  const part=i=>p.locator('#duelCards .duelCard').nth(i).locator('label:has-text("Instrument") select'),level=i=>p.locator('#duelCards .duelCard').nth(i).locator('label:has-text("Difficulty") select');
  assert.deepEqual([await part(0).inputValue(),await part(1).inputValue()],['low','high']);await part(0).selectOption('high');assert.deepEqual([await part(0).inputValue(),await part(1).inputValue()],['high','low'],'never the same instrument');await part(0).selectOption('low');
  await level(0).selectOption('easy');await level(1).selectOption('medium');await shot(p,'song');
  const f=await start(p),[a,b]=[await state(f[0]),await state(f[1])];assert.deepEqual([a.half,b.half],['low','high']);assert(a.ins.every(i=>![3,4,7].includes(i))&&b.ins.every(i=>[3,4,7].includes(i)),JSON.stringify([a,b]));assert(b.lanes.length>=3,'more than one pad for the cymbals');
  assert.deepEqual(a.labels,['Kick','Snare + clap','Low tom','High tom']);assert.deepEqual(b.labels,['Hi-hat left','Hi-hat right','Open hat','Crash']);
  await Promise.all(f.map(x=>auto(x)));await p.waitForFunction(()=>document.querySelector('.vsTitle').classList.contains('vsTogether'),null,{timeout:60000});await p.waitForTimeout(400);await shot(p,'play');
  await p.locator('.vsPause').click();const mid=await Promise.all(f.map(state)),shown=+(await team(p)).text.replace(/ ×2/,'').replace(/\D/g,'');assert(shown>=mid[0].score+mid[1].score,shown+' '+JSON.stringify(mid));
  await p.locator('.vsOverlay>.vsPanel .vsActions button').first().click();await p.locator('.vsOverlay.vsResult').waitFor({timeout:150000});
  const end=await Promise.all(f.map(state)),words=await p.locator('.vsResult>.vsPanel').innerText(),total=+(await p.locator('.vsOverlayTitle').textContent()).split(': ').pop().replace(/\D/g,'');await shot(p,'result');
  assert(total>end[0].score+end[1].score,'the bonus is on top');const [,mark,acc]=words.match(/Grade ([SABCD]) · (\d+) %.*Together bonus \+[\d,]+.*New team record!/)||[],near=[-.6,0,.6].map(d=>grade((+acc+d)/100));assert(near.includes(mark),words); // a busy test computer can miss notesassert.match(words,/Demo \(Kick and snare\) [\d,]+ · \d+ %/);assert.match(words,/Guest \(Hi-hat and cymbals\)/);
  // The players' own records are not touched by half a drum kit.
  assert.equal(await p.evaluate(()=>localStorage.bb_songStatsV1||'[]').then(x=>x.includes('demo:short')),false);assert.equal(await f[0].locator('#resAchievements').textContent(),'');
  await p.locator('.vsResult .vsActions button').last().click();await p.locator('#song.on').waitFor();assert.equal(await p.locator('#songWho .sel').getAttribute('data-who'),'coop');assert.match(await p.locator('#teamInfo').textContent(),new RegExp('^Team record: '+total.toLocaleString('en-US')+' · Demo \\+ Guest$'));
  await level(0).selectOption('hard');assert.equal(await p.locator('#teamInfo').isHidden(),true,'another game has its own record');
  // Versus and Solo are as before.
  await p.locator('#songWho [data-who="versus"]').click();assert.equal(await p.locator('#bDuelGo').textContent(),'Play Versus');assert.equal(await p.locator('#duelCards label:has-text("Instrument")').count(),0);
  const v=await start(p),x=await Promise.all(v.map(state));assert.deepEqual(x.map(s=>s.half),[null,null]);assert.deepEqual(x[0].labels,['Kick','Snare + clap','Hi-hat + crash','Toms']);assert.equal((await team(p)).text,'Versus');
  assert.deepEqual(errors,[]);await ctx.close();console.log('PASS a whole song together')}
async function crowd(app){
  const {ctx,p,errors}=await page(app,{graphics:'low',ultra:false,challenge:true},{viewport:{width:844,height:390}});await song(p);await shot(p,'phone');const f=await start(p);
  // One plays, the other does not: they share one crowd.
  await auto(f[0]);await f[1].waitForFunction(()=>__bb.game.cnt[3]>2,null,{timeout:60000});let a,b;for(let i=0;i<20;i++){await p.waitForTimeout(150);[a,b]=await Promise.all(f.map(state));if(Math.abs(a.life-b.life)<.13)break} // each of them hears of it at the next note of their own
  assert(Math.abs(a.life-b.life)<.13,a.life+' '+b.life);
  await f[0].evaluate(()=>clearInterval(autoTimer));await p.locator('.vsOverlay.vsResult').waitFor({timeout:90000});const end=await Promise.all(f.map(state));assert.deepEqual(end.map(s=>s.failed),[true,true],'the song ends for both');
  assert.match(await p.locator('.vsOverlayTitle').textContent(),/The audience left! Try again\./);await shot(p,'lost');await p.locator('.vsResult .vsActions button').first().click();await p.waitForFunction(()=>document.querySelector('.vsOverlay').hidden);
  const again=await Promise.all(frames(p).map(state));assert(again.every(s=>!s.failed&&s.life>.6),'a new crowd');assert.equal((await team(p)).text,'0');assert.deepEqual(errors,[]);await ctx.close();console.log('PASS one crowd for both')}
async function small(app){
  for(const [n,viewport,lang] of [['portrait',{width:390,height:844},'sv'],['narrow',{width:360,height:640},'en']]){const {ctx,p,errors}=await page(app,{graphics:'low',ultra:false,lang},{viewport});await song(p);await p.waitForTimeout(300);await shot(p,n);
    const wide=await p.evaluate(()=>[...document.querySelectorAll('#songWho b,#songWho span,#bDuelGo,#duelCards select')].filter(e=>e.offsetParent&&e.scrollWidth>e.clientWidth+1).map(e=>e.textContent));assert.deepEqual(wide,[],n);
    if(n==='portrait'){await p.locator('.duelLayout select').selectOption('above');const f=await start(p);await Promise.all(f.map(x=>auto(x)));await p.waitForTimeout(6000);await shot(p,'above');await p.locator('.vsPause').click();await p.locator('.vsOverlay>.vsPanel .vsActions button').nth(2).click();await p.locator('.vsOverlay.vsResult').waitFor();assert.match(await p.locator('.vsResult>.vsPanel').innerText(),/Räknas inte som rekord/);await shot(p,'above-result')}
    assert.deepEqual(errors,[]);await ctx.close()}console.log('PASS small screens')}
/* With other instruments (only in the version that has them): saved notes are used, and what is not in the song is replaced. */
function wav(seconds){const sr=44100,n=Math.round(sr*seconds),b=Buffer.alloc(44+n*2);b.write('RIFF');b.writeUInt32LE(36+n*2,4);b.write('WAVEfmt ',8);b.writeUInt32LE(16,16);b.writeUInt16LE(1,20);b.writeUInt16LE(1,22);b.writeUInt32LE(sr,24);b.writeUInt32LE(sr*2,28);b.writeUInt16LE(2,32);b.writeUInt16LE(16,34);b.write('data',36);b.writeUInt32LE(n*2,40);
  for(let i=0;i<n;i++){const u=i/sr%.5;b.writeInt16LE(Math.sin(2*Math.PI*55*u)*Math.exp(-u*14)*24000|0,44+i*2)}return b}
async function parts(app){
  const {ctx,p,errors}=await page(app,{graphics:'low',ultra:false,challenge:false},{viewport:{width:1000,height:600}});if(!await p.evaluate(()=>!!window.BBParts)){await ctx.close();return}
  const BASS=require('../app/src/main/assets/www/parts.js').versionOf('bass');
  await p.locator('#stVirt').click();await p.locator('#menu.on').waitFor();await p.locator('#file').setInputFiles([{name:'Test - Team.wav',mimeType:'audio/wav',buffer:wav(40)}]);await p.locator('#song.on #bSongGo').waitFor({timeout:120000}); // long enough that a busy computer does not reach the end before the pause
  const notes=Array.from({length:90},(_,i)=>[1+i*.4,1.3+i*.4,28+[0,3,5,7,5,3][i%6],.8]);
  await p.evaluate(({BASS,notes})=>new Promise(r=>{const q=indexedDB.open('beatblobs',1);q.onsuccess=()=>{const s=q.result.transaction('songs','readwrite').objectStore('songs'),g=s.getAll();g.onsuccess=()=>{s.put({...g.result[0],bass:{v:BASS,notes}}).onsuccess=()=>{q.result.close();r()}}}}),{BASS,notes});
  await p.locator('#songWho [data-who="coop"]').click();const part=i=>p.locator('#duelCards .duelCard').nth(i).locator('label:has-text("Instrument") select');
  await part(1).selectOption('bass');await p.waitForFunction(()=>!document.getElementById('bDuelGo').disabled,null,{timeout:120000});await part(0).selectOption('drums');assert.deepEqual([await part(0).inputValue(),await part(1).inputValue()],['drums','bass']);await shot(p,'bass-song');
  const f=await start(p),g=await f[1].evaluate(()=>{const g=__bb.game;return {part:g.part,n:g.notes.length,own:g.notes.every(n=>n.p>0||n.p===0),holds:g.holds,tones:document.querySelectorAll('#laneLbls .tone').length}});assert.equal(g.part,'bass');assert(g.n>10&&g.holds);assert.equal(g.tones,4,'the tones under the pads');assert.equal(await f[0].evaluate(()=>__bb.game.part),'drums');
  await Promise.all(f.map(x=>auto(x)));await p.waitForTimeout(5000);await shot(p,'bass-play');await p.locator('.vsPause').click();await p.locator('.vsOverlay>.vsPanel .vsActions button').nth(2).click();await p.locator('.vsOverlay.vsResult').waitFor();assert.match(await p.locator('.vsResult>.vsPanel').innerText(),/The whole drum kit.*Bass/s);await p.locator('.vsResult .vsActions button').last().click();await p.locator('#song.on').waitFor();
  // Nobody sings in this song.
  await part(1).selectOption('sing');assert.match(await p.locator('#bDuelGo').textContent(),/^Listening… \d+ %$/);assert(await p.locator('#bDuelGo').isDisabled());await p.waitForFunction(()=>!document.getElementById('bDuelGo').disabled,null,{timeout:120000});
  assert.match(await p.locator('#teamInfo').textContent(),/No singing|no vocals|not find|No vocals/i);assert.deepEqual([await part(0).inputValue(),await part(1).inputValue()],['low','high']);
  await p.locator('#songWho [data-who="solo"]').click();assert.equal(await p.locator('#partSeg .sel').getAttribute('data-p'),'drums');assert(await p.locator('#bSongGo').isEnabled());
  assert.deepEqual(errors,[]);await ctx.close();console.log('PASS a team with the bass')}
(async()=>{const app=await open();try{const only=process.argv[3],all={whole,crowd,parts,small},jobs=await Promise.allSettled(Object.keys(all).filter(k=>!only||k===only).map(k=>all[k](app)));let bad=0;jobs.forEach(j=>{if(j.status==='rejected'){bad++;console.error(j.reason)}});if(bad)process.exitCode=1}finally{await app.close()}})().catch(e=>{console.error(e);process.exit(1)});
