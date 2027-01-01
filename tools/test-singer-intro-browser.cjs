/* A long intro with a sound like a voice: with lyrics the singer waits for the first line, also when the words come in the middle of the song. */
const fs=require('fs'),path=require('path'),assert=require('assert'),{open,wav}=require('./ultra-page.cjs');const W=process.env.BB_WWW||path.join(__dirname,'../app/src/main/assets/www');
(async()=>{const app=await open();try{
  const ctx=await app.browser.newContext({locale:'en-US',serviceWorkers:'block',viewport:{width:640,height:360}});await ctx.route('https://lrclib.net/**',r=>r.fulfill({json:[]}));
  const html=fs.readFileSync(W+'/index.html','utf8').replace('window.__bb={','window.__ev=s=>eval(s);window.__bb={');await ctx.route(u=>u.pathname==='/',r=>r.fulfill({contentType:'text/html; charset=utf-8',body:html}));
  await ctx.addInitScript(()=>{localStorage.bb_settings=JSON.stringify({lang:'en',input:'virtual',graphics:'low',ultra:false,theme:'adult',adultStyle:'metal',lanes:4,diff:'hard',engine:'classic'});localStorage.bb_profile=JSON.stringify({nick:'Demo'})});
  const p=await ctx.newPage();p.setDefaultTimeout(45000);const errors=[];p.on('pageerror',e=>errors.push(String(e)));
  await p.goto(app.url,{waitUntil:'domcontentloaded'});await p.locator('#start.on').waitFor();const c=s=>p.evaluate(q=>document.querySelector(q).click(),s),ev=s=>p.evaluate(q=>__ev(q),s);
  await c('#stVirt');await p.locator('#menu.on').waitFor();await p.setInputFiles('#file',{name:'Intro.wav',mimeType:'audio/wav',buffer:wav(40,120,5)});await p.locator('#song.on').waitFor();
  await c('#songModeSeg [data-m="0"]');await c('#bSongGo');await p.waitForFunction(()=>__bb.game.on&&__bb.game.lastSt>.2);await ev('pauseGame()');
  const cue=t=>ev(`(()=>{game.vClk=${t};const c=singerCue();return c&&{mic:c.mic,voice:c.voice,left:c.left}})()`);
  await ev('game.vocals={buf:game.buf,list:[[2,30]],run:null,plan:null}');assert((await cue(5)).mic,'without lyrics the analysis decides');
  await ev(`game.lyrics={buf:game.buf,src:'lrc',lines:[[0,''],[18,'First words'],[21,'Second words']],draft:null,len:0,ok:1,run:null,plan:null}`);
  for(const t of [-1,5,17])assert.equal((await cue(t)).mic,false,'waits at '+t);assert((await cue(18.1)).mic,'sings at the first line');assert((await cue(28)).mic,'then follows the analysis as before');
  await ev('game.vocals=null');assert.equal((await cue(5)).mic,false,'nor does it guess');
  await ev(`(()=>{game.vocals={buf:game.buf,list:[[2,30]],run:null,plan:null};Object.assign(game.lyrics,{lines:null,src:'none',draft:[[18,'First words']],ok:0})})()`);assert.equal((await cue(5)).mic,!await ev('!!lyricDraft()'),'words still to be fitted count too');
  assert.deepEqual(errors,[]);console.log('PASS: the singer waits for the first line');
}finally{await app.close()}})().catch(e=>{console.error(e);process.exit(1)});
