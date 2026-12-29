#!/usr/bin/env node
// Several players on one device, favourites, songs with a name of their own, and a challenge sent from one device to another and back, in the real game.
//   node tools/test-social-browser.cjs [OUT_DIR for screenshots]
'use strict';
const assert=require('node:assert/strict'),{open,page}=require('./ultra-page.cjs'),out=process.argv[2];
function wav(seconds,hz){const rate=8000,n=Math.round(rate*seconds),b=Buffer.alloc(44+n*2);b.write('RIFF',0);b.writeUInt32LE(36+n*2,4);b.write('WAVEfmt ',8);b.writeUInt32LE(16,16);b.writeUInt16LE(1,20);b.writeUInt16LE(1,22);b.writeUInt32LE(rate,24);b.writeUInt32LE(rate*2,28);b.writeUInt16LE(2,32);b.writeUInt16LE(16,34);b.write('data',36);b.writeUInt32LE(n*2,40);
  for(let i=0;i<n;i++)b.writeInt16LE(Math.round(20000*Math.sin(i/rate*2*Math.PI*hz)*Math.exp(-(i%4000)/900)),44+i*2);return b}
(async()=>{const app=await open(),errors=[];try{
  const device=async(nick,viewport,extra={})=>{const d=await page(app,{graphics:'low',ultra:false,engine:'classic',...extra},{viewport});await d.p.evaluate(n=>{localStorage.setItem('bb_profile',JSON.stringify({nick:n}))},nick);await d.p.reload();await d.p.locator('#start.on #stVirt').waitFor();d.p.setDefaultTimeout(20000);errors.push(d.errors);return d};
  const shot=async(p,n)=>{if(out){await p.waitForTimeout(450);await p.screenshot({path:out+'/'+n+'.png'})}},stored=(p,k)=>p.evaluate(k=>JSON.parse(localStorage.getItem(k)),k);
  // The page is as good as the finger: everything visible is on the screen or in a panel that scrolls.
  const inside=(p,id)=>p.evaluate(id=>[...document.querySelectorAll('#'+id+' button,#'+id+' input')].filter(e=>{let b=e.getBoundingClientRect();if(!b.width)return false;e.scrollIntoView({block:'nearest',behavior:'instant'});b=e.getBoundingClientRect();return b.left<-1||b.right>innerWidth+1||b.top<-1||b.bottom>innerHeight+1}).map(e=>e.id||e.textContent),id);
  /* ---- Players ---- */
  const a=await device('Kim',{width:390,height:844}),p=a.p;assert.equal(await p.locator('#start .nickBadge').getAttribute('data-nick'),'Kim');await shot(p,'start');
  await p.locator('#stVirt').click();await p.locator('#menu.on').waitFor();await shot(p,'menu');assert.deepEqual(await inside(p,'menu'),[]);
  await p.locator('#diffSeg [data-d="hard"]').click();await p.locator('#menu .nickBadge').click();await p.locator('#who.on').waitFor();assert.equal(await p.locator('.whoCard').count(),1);
  await p.locator('#bWhoNew').click();await p.locator('#nick.on').waitFor();assert.equal(await p.locator('#nickEditT').textContent(),'New player');await p.locator('#nickInput').fill('Alex');await p.locator('#nickOkEdit').click();
  await p.locator('#menu.on').waitFor();assert.equal(await p.locator('#menu .nickBadge').getAttribute('data-nick'),'Alex');assert.equal((await stored(p,'bb_profile')).nick,'Alex');
  // The level follows the player; a name that is taken is not given twice.
  await p.locator('#diffSeg [data-d="easy"]').click();await p.locator('#menu .nickBadge').click();await shot(p,'players');assert.deepEqual(await inside(p,'who'),[]);
  await p.locator('#bWhoRename').click();await p.locator('#nickInput').fill('kim');await p.locator('#nickOkEdit').click();assert.match(await p.locator('#nickErr').textContent(),/already uses/);await p.locator('#nickCancel').click();await p.locator('#who.on').waitFor();
  await p.locator('.whoCard',{hasText:'Kim'}).click();await p.locator('#menu.on').waitFor();assert.deepEqual(await p.evaluate(()=>[JSON.parse(localStorage.bb_profile).nick,JSON.parse(localStorage.bb_settings).diff]),['Kim','hard']);
  /* ---- Songs: favourites and names, also for a narrow phone ---- */
  await p.locator('#bFile').click();await p.locator('#lib.on').waitFor();await p.locator('#file').setInputFiles(['Y2mate - xx77 clip','Beta','Gamma'].map((n,i)=>({name:n+'.wav',mimeType:'audio/wav',buffer:wav(8+i,60+i*30)})));await p.waitForFunction(()=>document.querySelectorAll('#libList .li').length===3);
  const names=()=>p.$$eval('#libList .li b',l=>l.map(b=>b.textContent)),row=n=>p.locator('#libList .li',{hasText:n});assert.equal(await p.locator('.libFavs').count(),0);
  await row('Beta').locator('.fav').click();await p.locator('.libFavs').waitFor();assert.deepEqual(await p.$$eval('.libFavs .li b',l=>l.map(b=>b.textContent)),['Beta']);assert.equal((await names())[0],'Beta');
  await row('Y2mate').locator('.more').click();await row('Y2mate').locator('[data-rename]').click();await shot(p,'rename');await p.locator('.liMore input').fill('Rammstein – Du hast');await p.locator('.liMore .pk').click();
  await p.waitForFunction(()=>[...document.querySelectorAll('#libList .li b')].some(b=>b.textContent==='Rammstein – Du hast'));await shot(p,'library');assert.deepEqual(await inside(p,'lib'),[]);
  const rec=await p.evaluate(async()=>{const r=(await __bb.lib.rows()).find(r=>r.title);return [r.name,r.title]});assert.deepEqual(rec,['Y2mate - xx77 clip','Rammstein – Du hast']);
  // The same file once more is still known, although the song has another name.
  await p.locator('#file').setInputFiles([{name:'Y2mate - xx77 clip.wav',mimeType:'audio/wav',buffer:wav(8,60)},{name:'Beta.wav',mimeType:'audio/wav',buffer:wav(9,90)}]);await p.waitForFunction(()=>/2 were already/.test(document.getElementById('libNote').textContent));assert.equal((await names()).length,3);
  await p.locator('#bLibBack').click();
  /* ---- A round each: records and achievements are the player's own ---- */
  const round=async(q,score,end=false)=>{await q.waitForFunction(()=>__bb.game.on&&__bb.game.lastSt>.3,null,{timeout:60000});await q.evaluate(([score,end])=>{const g=__bb.game;let i=0;for(const n of g.notes)if(!n.bomb&&!n.st){n.st=1;g.cnt[i++%5?0:1]++}g.score=score;g.maxCombo=40;g.lastSt=g.durReal;__bb.__end?.()},[score,end]);await q.evaluate(()=>window.endGame());await q.locator('#res.on').waitFor()};
  const demo=async q=>{await q.locator('#bDemo').click();await q.locator('#demo.on [data-demo="short"]').click();await q.locator('#song.on #bSongGo').waitFor();await q.locator('#song-tab-play').click();await q.locator('#songModeSeg [data-m="0"]').click();await q.locator('#bSongGo').click()};
  await demo(p);await round(p,5000);await shot(p,'result-solo');assert.equal(await p.locator('#bChallenge').textContent(),'Challenge a friend');
  const link=await (async()=>{await p.locator('#bChallenge').click();await p.locator('#duel.on #duelLink').waitFor();await shot(p,'send');assert.deepEqual(await inside(p,'duel'),[]);return p.locator('#duelLink').inputValue()})();assert.match(link,/^https:\/\/quadpunk\.github\.io\/Midibeat\/#u=/);
  await p.locator('#bDuelBack').click();await p.locator('#res.on').waitFor();await p.locator('#bMenu2').click();await p.locator('#song.on').waitFor();await p.locator('#bSongBack').click();
  await p.evaluate(()=>{__bb.game.mode='menu';show('menu')});await p.locator('#menu .nickBadge').click();await p.locator('.whoCard',{hasText:'Alex'}).click();await p.evaluate(()=>setDiff('hard'));
  await demo(p);await round(p,3000);assert.match(await p.locator('#resRec').textContent(),/New record/);
  const recs=(await stored(p,'bb_songStatsV1'))[0].records.map(r=>[r.run.nick,r.run.score]).sort();assert.deepEqual(recs,[['Alex',3000],['Kim',5000]]);
  await p.locator('#bMenu2').click();await p.locator('#song.on').waitFor();assert.match(await p.locator('#songStatsSummary').textContent(),/3.000 · Alex · Best on this device: 5.000 \(Kim\)/);
  await p.locator('#bSongStats').click().catch(async()=>{await p.evaluate(()=>document.getElementById('bSongStats').click())});await p.locator('#stats.on').waitFor();assert.match(await p.locator('#statsList').textContent(),/Best per player.*Kim.*Alex/s);await p.locator('#bStatsBack').click();
  // Favourites belong to the player, songs to everybody.
  await p.evaluate(()=>{__bb.game.mode='menu';show('menu')});await p.locator('#bFile').click();await p.waitForFunction(()=>document.querySelectorAll('#libList .li').length===3);await p.locator('.libFavs').waitFor({state:'detached'});await p.locator('#bLibBack').click();
  // Renaming takes everything along; removing somebody leaves songs and high scores.
  await p.locator('#menu .nickBadge').click();await p.locator('#bWhoRename').click();await p.locator('#nickInput').fill('Alexis');await p.locator('#nickOkEdit').click();await p.locator('#who.on').waitFor();
  assert.deepEqual((await stored(p,'bb_songStatsV1'))[0].records.map(r=>r.run.nick).sort(),['Alexis','Kim']);assert((await stored(p,'bb_achievementProfilesV1')).find(e=>e.nick==='Alexis').data.days.length===1);
  await p.locator('.whoDrop').click();await p.locator('.whoDrop',{hasText:'Sure?'}).click();assert.equal(await p.locator('.whoCard').count(),1);assert.deepEqual((await stored(p,'bb_profilesV1')).map(e=>e.nick),['Alexis']);assert.equal((await stored(p,'bb_songStatsV1'))[0].records.length,2);
  /* ---- The challenge on another device, opened by its address before anything is chosen ---- */
  const b=await device('Robin',{width:844,height:390},{diff:'easy',lanes:8,lang:'sv',challenge:true}),q=b.p;await q.evaluate(h=>{location.hash=h},link.slice(link.indexOf('#')));await q.locator('#stShared').waitFor();assert.match(await q.locator('#stShared').textContent(),/^Kim har utmanat dig/);assert.equal(await q.evaluate(()=>location.hash),'');
  await q.locator('#stVirt').click();await q.locator('#duel.on #duelPlay').waitFor();assert.match(await q.locator('#duelBody').textContent(),/Kim utmanar dig!.*Slå 5.000 poäng.*Expert · 4 pads/s);await shot(q,'challenge');assert.deepEqual(await inside(q,'duel'),[]);
  await q.locator('#duelPlay').click();await q.waitForFunction(()=>__bb.game.on&&__bb.game.lastSt>.5,null,{timeout:60000});await q.locator('#lanHud',{hasText:'Kim'}).waitFor();await shot(q,'against');
  assert.deepEqual(await q.evaluate(()=>[__bb.game.challenge,document.querySelector('#laneSeg .sel').dataset.n]),[false,'4']);await round(q,6200);
  const res=await q.locator('#lanRes').textContent();assert.match(res,/^Robin vinner!Med 1.200 poäng/);assert.match(res,/Robin6.200/);assert.match(res,/Kim5.000/);assert.equal((res.match(/Träffsäkerhet/g)||[]).length,2);assert.equal(await q.locator('.duelSide.win .duelName').textContent(),'Robin');await shot(q,'result-challenge');
  await q.locator('#bChallenge').click();await q.locator('#duel.on #duelLink').waitFor();const back=await q.locator('#duelLink').inputValue();await shot(q,'answer');await q.locator('#bDuelBack').click();await q.locator('#bMenu2').click();await q.locator('#song.on').waitFor();
  assert.deepEqual(await q.evaluate(()=>{const s=JSON.parse(localStorage.bb_settings);return [s.diff,s.lanes,s.challenge]}),['easy',8,true],'the own settings are back');await q.evaluate(()=>{__bb.game.mode='menu';show('menu')});
  await q.locator('#bDuels').click();assert.match(await q.locator('.duelRow').textContent(),/Kim · Short Demo.*Du vann 6.200–5.000/);await shot(q,'home');
  // Back at the first one: both results at once, pasted as a whole message.
  await p.locator('#bWhoBack').click();await p.locator('#bDuels').click();await p.locator('#duelPaste').fill('Robin says\n'+back+'\nhaha');await p.locator('#duelOpen').click();await p.locator('#duel.on #duelPlay').waitFor();const got=await p.locator('#duelBody').textContent();assert.match(got,/Robin has answered.*Robin wins!.*6.200.*5.000/s);await shot(p,'answered');
  await p.locator('#bDuelBack').click();
  /* ---- A song of one's own ---- */
  await p.evaluate(()=>{__bb.game.mode='menu';show('menu')});await p.locator('#bFile').click();await row('Rammstein').locator('[data-play]').click();await p.locator('#song.on #bSongGo').waitFor();await p.locator('#songModeSeg [data-m="0"]').click();
  await p.locator('#bSongGo').click();await round(p,800);await p.locator('#bChallenge').click();await p.locator('#duel.on #duelLink').waitFor();const mine=await p.locator('#duelLink').inputValue(),D=require('../app/src/main/assets/www/duel.js'),c=D.read(mine);assert.equal(c.song.name,'Rammstein – Du hast');
  await q.locator('#duelPaste').fill(mine);await q.locator('#duelOpen').click();await q.locator('#duelSongs').waitFor();assert.match(await q.locator('#duelBody').textContent(),/Du har inte låten här än/);await shot(q,'missing');await q.locator('#duelSongs').click();await q.locator('#lib.on').waitFor();
  await q.locator('#file').setInputFiles([{name:'quite another name.wav',mimeType:'audio/wav',buffer:wav(8,60)},{name:'z.wav',mimeType:'audio/wav',buffer:wav(8.05,90)}]);await q.waitForFunction(()=>document.querySelectorAll('#libList .li').length===2);await q.locator('#bLibBack').click();
  await q.locator('#bDuels').click();await q.locator('.duelRow',{hasText:'Rammstein'}).getByRole('button',{name:'Öppna'}).click();await q.locator('#duelPlay').waitFor();assert.doesNotMatch(await q.locator('#duelBody').textContent(),/inte exakt samma/,'the same file under another name');await q.locator('#duelPlay').click();
  // Ended early: it does not count, and leaving ends the challenge.
  await q.waitForFunction(()=>__bb.game.on&&__bb.game.lastSt>.3,null,{timeout:60000});await q.evaluate(()=>{pauseGame();document.getElementById('bEndNow').click()});await q.locator('#lanRes',{hasText:'räknas inte mot'}).waitFor();assert.equal(await q.locator('#bChallenge').isVisible(),false);await q.locator('#bMenu2').click();assert.equal(await q.evaluate(()=>JSON.parse(localStorage.bb_settings).lanes),8);
  // Broken and unknown.
  await q.evaluate(()=>{__bb.game.mode='menu';show('menu')});await q.evaluate(()=>{location.hash='#u=AAAAAAAAAAAAAAAAAAAAAAAA.zz'});await q.locator('#duel.on',{hasText:'Länken är inte hel'}).waitFor();
  // A backup carries players and names.
  const pre=await p.evaluate(async()=>{const keep=bbPrefs(),m=bbSongMeta((await __bb.lib.rows()).find(r=>r.title));bbValidatePrefs(keep);return [keep.bb_profilesV1.map(e=>e.nick),m.title]});assert.deepEqual(pre,[['Alexis'],'Rammstein – Du hast']);
  assert.deepEqual(errors.flat(),[]);console.log('PASS: players, favourites, song names and challenges')
}finally{await app.close()}})().catch(e=>{console.error(e);process.exit(1)});
