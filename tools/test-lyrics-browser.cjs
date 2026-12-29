// Lyrics in the real game: from an LRC file chosen with the song, from the tags, from the search the game makes by itself and the one the player starts; shown above the stage, off with the setting, away in pauses.
//   node tools/test-lyrics-browser.cjs [OUT_PREFIX for screenshots]
'use strict';
const assert=require('node:assert/strict'),{open,page}=require('./ultra-page.cjs'),out=process.argv[2];
function wav(seconds,bpm=120){const sr=44100,n=Math.round(sr*seconds),b=Buffer.alloc(44+n*2);b.write('RIFF');b.writeUInt32LE(36+n*2,4);b.write('WAVEfmt ',8);b.writeUInt32LE(16,16);b.writeUInt16LE(1,20);b.writeUInt16LE(1,22);b.writeUInt32LE(sr,24);b.writeUInt32LE(sr*2,28);b.writeUInt16LE(2,32);b.writeUInt16LE(16,34);b.write('data',36);b.writeUInt32LE(n*2,40);
  const beat=60/bpm;for(let i=0;i<n;i++){const t=i/sr,u=t%beat;b.writeInt16LE(Math.sin(2*Math.PI*55*u)*Math.exp(-u*14)*24000|0,44+i*2)}return b}
const lrc='[00:01.00]Made up words for a test\n[00:04.00]And a rather longer second line that has to find its place on small screens\n[00:07.00]Then a third\n[00:08.50]\n[00:16.00]Back again\n';
const views={desktop:{viewport:{width:1280,height:720}},portrait:{viewport:{width:390,height:844},hasTouch:true,isMobile:true},landscape:{viewport:{width:844,height:390},hasTouch:true,isMobile:true},tv:{viewport:{width:1920,height:1080}}};
async function song(p,files){await p.locator('#menu.on').waitFor();await p.locator('#file').setInputFiles(files);await p.locator('#song.on #bSongGo').waitFor({timeout:60000});await p.waitForFunction(()=>__bb.lyrics()?.buf===__bb.game.buf)}
const go=async p=>{await p.locator('#song-tab-play').click();await p.locator('#songModeSeg [data-m="0"]').click();await p.locator('#bSongGo').click();await p.waitForFunction(()=>__bb.game.on&&__bb.game.mode==='game')};
const when=(p,t)=>p.waitForFunction(t=>__bb.game.lastSt>t,t,{timeout:60000}),line=p=>p.evaluate(()=>{const e=document.getElementById('lyric');return e.hidden?null:[...e.children].find(x=>+x.style.opacity>.9)?.textContent??null});
async function run(app,name,opts){
  const {ctx,p,errors}=await page(app,{graphics:'low',ultra:false,engine:'classic',challenge:false,...opts},views[name]);let asked=[];
  await ctx.route('https://lrclib.net/**',r=>{asked.push(r.request().url());return r.fulfill({json:[{trackName:'Other song',artistName:'x',duration:20,syncedLyrics:lrc},{trackName:'My Song',artistName:'Some Band',duration:20.5,syncedLyrics:lrc}]})});
  await p.locator('#stVirt').click();await song(p,[{name:'Some Band - My Song.wav',mimeType:'audio/wav',buffer:wav(20)},{name:'Some Band - My Song.lrc',mimeType:'text/plain',buffer:Buffer.from(lrc)}]);
  assert.equal(await p.evaluate(()=>__bb.lyrics().src),'lrc');
  if(name==='desktop'){
    // Take away, search, keep: only title and artist leave the page, and only after the press.
    await p.locator('#song-tab-more').click();assert.match(await p.locator('#lyricInfo').textContent(),/LRC file: 4 lines/);await p.locator('#bLyricOff').click();await p.locator('#bLyricNet').waitFor();
    assert.deepEqual([await p.locator('#lyricArtist').inputValue(),await p.locator('#lyricTitle').inputValue()],['Some Band','My Song']);assert.equal(asked.length,0);if(out)await p.screenshot({path:out+'-song.png'});
    await p.locator('#bLyricNet').click();await p.waitForFunction(()=>__bb.lyrics().src==='net');assert.deepEqual(asked,['https://lrclib.net/api/search?track_name=My%20Song&artist_name=Some%20Band']);
    const saved=await p.evaluate(()=>new Promise(r=>{const q=indexedDB.open('beatblobs',1);q.onsuccess=()=>{const g=q.result.transaction('songs').objectStore('songs').getAll();g.onsuccess=()=>r(g.result.map(x=>[x.lyrics.src,x.lyrics.lines.length]))}}));assert.deepEqual(saved,[['net',5]]);
  }
  await go(p);await when(p,1.6);assert.equal(await line(p),'Made up words for a test');
  // The line is clear of everything else on the screen and never takes a touch.
  await when(p,5);const hit=await p.evaluate(()=>{const l=document.getElementById('lyric'),q=[...l.children].map(x=>x.getBoundingClientRect()),m=(k,f)=>Math[f](...q.map(x=>x[k])),b={left:m('left','min'),right:m('right','max'),top:m('top','min'),bottom:m('bottom','max')},r=[];if(q.length<2)r.push('one row');if(b.left<0||b.right>innerWidth||b.top<0)r.push('outside');if(b.right>innerWidth*.35)r.push('in the way '+b.right);const road=__bb.sideFx?.regions?.[0];if(!road||b.right<innerWidth*.2)r.push('far from the road '+b.right);else if((b.top+b.bottom)/2<road.y+road.h*.5)r.push('above the words');
    for(const id of ['score','combo','pauseB','cameraModeB','meterW','timeL','prog','mult','judgeZone','shoutZone']){const e=document.getElementById(id),x=e?.getBoundingClientRect();if(x?.width&&getComputedStyle(e).visibility!=='hidden'&&(id.endsWith('Zone')?false:x.left<b.right-1&&x.right>b.left+1&&x.top<b.bottom-1&&x.bottom>b.top+1))r.push(id+JSON.stringify([x.left,x.top,x.right,x.bottom].map(Math.round))+' '+JSON.stringify([b.left,b.top,b.right,b.bottom].map(Math.round)))}
    const at=document.elementFromPoint((b.left+b.right)/2,(b.top+b.bottom)/2);if(l.contains(at))r.push('takes touches');return r});if(out)await p.screenshot({path:`${out}-${name}${opts.theme==='kids'?'-kids':''}.png`});assert.deepEqual(hit,[],name);
  if(name==='desktop'){
    await when(p,11);assert.equal(await line(p),null,'nothing in the instrumental part');
    await when(p,16.3);assert.equal(await line(p),'Back again');await p.keyboard.press('Escape');await p.locator('#pause.on').waitFor();assert.equal(await line(p),null);await p.locator('#bQuit').click();await p.locator('#menu.on').waitFor();
    // Off stays off; the song keeps its lyrics.
    await p.locator('#bSet').click();await p.evaluate(()=>{const s=document.getElementById('lyricSel');s.value='0';s.onchange({target:s})});assert.equal(await p.evaluate(()=>JSON.parse(localStorage.bb_settings).lyrics),false);
  }
  assert.deepEqual(errors,[],name);await ctx.close();
}
// Versus: the same lines for both, between the highways, never in a frame of its own.
async function versus(app,layout,view){
  const {ctx,p,errors}=await page(app,{graphics:'low',ultra:false,engine:'classic'},views[view]);await ctx.addInitScript(l=>{localStorage.setItem('bb_versusSettingsV1:layout',l)},layout);await p.reload();
  await p.locator('#stVirt').click();await song(p,[{name:'a.wav',mimeType:'audio/wav',buffer:wav(20)},{name:'a.lrc',mimeType:'text/plain',buffer:Buffer.from(lrc)}]);
  await p.locator('#songWho [data-who=versus]').click();await p.locator('#bDuelGo').click();
  await p.waitForFunction(()=>{const e=document.querySelector('.vsLyric');return !e.hidden&&[...e.children].some(x=>+x.style.opacity>.9&&/longer/.test(x.textContent))},null,{timeout:60000});if(out)await p.screenshot({path:`${out}-versus-${layout}.png`});
  const r=await p.evaluate(()=>{const b=document.querySelector('.vsLyric').getBoundingClientRect(),f=[...document.querySelectorAll('.vsFrames iframe')];return {inside:b.left>=0&&b.right<=innerWidth,below:b.top>=document.querySelector('.vsBar').getBoundingClientRect().bottom,own:f.map(x=>x.contentDocument.getElementById('lyric').hidden)}});
  assert.deepEqual(r,{inside:true,below:true,own:[true,true]});assert.deepEqual(errors,[]);await ctx.close();
}
// By itself: asked while the song is being built, kept, not asked again, silent when off, when offline and when nothing fits. Then the scene and the artist from the main menu.
async function auto(app){
  const {ctx,p,errors}=await page(app,{graphics:'low',ultra:false,engine:'classic',adultStyle:'neon'},views.desktop),asked=[];let reply='found';
  await ctx.route('https://lrclib.net/**',r=>{asked.push(new URL(r.request().url()).search);if(reply==='down')return r.abort();return r.fulfill({json:reply==='found'?[{trackName:'My Song',artistName:'Some Band',duration:20.5,syncedLyrics:lrc}]:[]})});
  const add=(name,seconds=20)=>song(p,[{name,mimeType:'audio/wav',buffer:wav(seconds)}]),label=()=>p.locator('#bLyricToggle').textContent(),is=t=>p.waitForFunction(t=>document.getElementById('bLyricToggle').textContent===t,t),back=async()=>{await p.locator('#bSongBack').click();await p.locator('#lib.on #bLibBack').click();await p.locator('#menu.on').waitFor()};
  await p.locator('#stVirt').click();await add('Some Band - My Song.wav');await is('Lyrics: On · found');
  assert.deepEqual(asked,['?track_name=My%20Song&artist_name=Some%20Band']);assert.equal(await p.evaluate(()=>__bb.lyrics().src),'net');if(out)await p.screenshot({path:out+'-auto.png'});
  // The toggle is on the first page; off means no lines and no questions.
  assert(await p.locator('#song-page-play #bLyricToggle').isVisible());await p.locator('#bLyricToggle').click();assert.equal(await label(),'Lyrics: Off');assert.equal(await p.evaluate(()=>JSON.parse(localStorage.bb_settings).lyrics),false);
  await back();await add('Some Band - Other.wav',21);await p.waitForTimeout(300);assert.equal(asked.length,1);
  reply='down';await p.locator('#bLyricToggle').click();await is('Lyrics: On');assert.equal(asked.length,2);
  reply='nothing';await p.locator('#bLyricToggle').click();await p.locator('#bLyricToggle').click();await is('Lyrics: On · none found');assert.equal(asked.length,4,'by artist and title, then by all words');assert.equal(asked[3],'?q=Some%20Band%20Other');
  await p.locator('#bLyricToggle').click();await p.locator('#bLyricToggle').click();await p.waitForTimeout(200);assert.equal(asked.length,4,'not asked again');
  await back();await add('Track 01.wav',22);await p.waitForTimeout(300);assert.equal(asked.length,4,'a name without meaning stays here');
  // Taken away by hand: stays away.
  reply='found';await back();await add('Some Band - My Song.wav',20.2);await is('Lyrics: On · found');const n=asked.length;await p.locator('#song-tab-more').click();await p.locator('#bLyricOff').click();await p.waitForFunction(()=>__bb.lyrics().src==='off');await back();
  assert.equal(asked.length,n);
  await p.locator('#menuScene').selectOption('ibiza');assert.deepEqual(await p.evaluate(()=>[JSON.parse(localStorage.bb_settings).adultStyle,document.body.dataset.adultStyle,document.getElementById('menuAct').hidden]),['ibiza','ibiza',true]);
  assert.deepEqual(errors,[]);await ctx.close();
}
async function scenes(app){
  const {ctx,p,errors}=await page(app,{engine:'classic',adultStyle:'metal'},views.desktop);await p.locator('#stVirt').click();await p.locator('#menu.on').waitFor();assert.equal(await p.locator('#menuAct').isVisible(),true);
  for(const [v,act,lead] of [['vocalist','band','vocalist'],['dj','dj','vocalist'],['singer','band','singer']]){await p.locator('#menuAct').selectOption(v);assert.deepEqual(await p.evaluate(()=>{const s=JSON.parse(localStorage.bb_settings);return [s.metalAct,s.metalLead,document.querySelector('#metalActStart .sel').dataset.m]}),[act,lead,v])}
  await p.waitForFunction(()=>__bb.graphicsStatus().ultra.active);assert.deepEqual(errors,[]);await ctx.close();
  const k=await page(app,{theme:'kids',graphics:'low',ultra:false},views.portrait);await k.p.locator('#stVirt').click();assert.equal(await k.p.locator('#menuAct').isVisible(),false);await k.p.locator('#menuScene').selectOption('beach');assert.equal(await k.p.evaluate(()=>JSON.parse(localStorage.bb_settings).env),'beach');assert.deepEqual(k.errors,[]);await k.ctx.close();
}
// The text belongs to a longer edition: nothing is shown until the lines have been laid after the singing. Then it is kept, and an answer saved by an older version is asked for again.
async function edition(app){
  const {ctx,p,errors}=await page(app,{graphics:'low',ultra:false,engine:'classic'},views.desktop);let asked=0;
  const at=Array.from({length:24},(_,i)=>3+i*4+(i*i%5)*.3),mark=t=>`[${String(Math.floor(t/60)).padStart(2,'0')}:${(t%60).toFixed(2).padStart(5,'0')}]`,text=at.map((t,i)=>mark(t)+'Line number '+i+'\n'+mark(t+2)).join('\n');
  await ctx.route('https://lrclib.net/**',r=>{asked++;return r.fulfill({json:[{trackName:'My Song',artistName:'Some Band',duration:102,syncedLyrics:text}]})});
  // The song is that one with the lines 8 to 15 taken out. What the separator would hear is given here; tools/test-vocals.cjs covers the hearing itself.
  const cut=at[16]-at[8],heard=at.flatMap((t,i)=>i<8?[[t,t+1.9]]:i<16?[]:[[t-cut,t-cut+1.9]]);
  await p.evaluate(h=>{window.__runs=0;BBVocals.analyse=()=>{window.__runs++;return {promise:new Promise(r=>window.__heard=()=>r(h)),stop(){},pause(){},resume(){}}}},heard);
  await p.locator('#stVirt').click();const ready=song(p,[{name:'Some Band - My Song.wav',mimeType:'audio/wav',buffer:wav(+(102-cut).toFixed(1))}]);
  // The loading screen says what it waits for and stays until the text is ready.
  await p.waitForFunction(()=>!!window.__heard&&/Fitting the lyrics/.test(document.getElementById('loadS').textContent));assert.deepEqual(await p.evaluate(()=>[__bb.lyrics().lines,!!__bb.lyrics().draft,document.querySelector('.scr.on').id,document.getElementById('loadOnce').textContent]),[null,true,'load','This only takes longer the first time. The result is kept.']);await p.evaluate(()=>window.__heard());await ready;assert(await p.evaluate(()=>__bb.lyrics().ok===1&&document.getElementById('loadOnce').hidden),'ready with the song');
  const got=(await p.evaluate(()=>__bb.lyrics().lines)).filter(l=>l[1]);for(const i of [0,3,7,16,20,23]){const g=got.find(l=>l[1]==='Line number '+i),want=at[i]-(i>15?cut:0);assert(g&&Math.abs(g[0]-want)<.6,'line '+i+' at '+g?.[0]+', sung at '+want)}assert(!got.some(l=>/ (1[0-3])$/.test(l[1])),'lines that were cut out');
  const db=f=>p.evaluate(f=>new Promise(r=>{const q=indexedDB.open('beatblobs',1);q.onsuccess=()=>{const s=q.result.transaction('songs','readwrite').objectStore('songs'),g=s.getAll();g.onsuccess=()=>{const x=g.result[0];if(f){delete x.lyrics.ok;x.lyrics.lines=[[1,'old and wrong']];s.put(x).onsuccess=()=>r(1)}else r([x.lyrics.src,x.lyrics.ok,!!x.lyrics.draft,x.lyrics.lines?.length])}}}),f);
  await p.waitForTimeout(200);assert.deepEqual((await db()).slice(0,3),['net',1,false]);const again=async()=>{await p.locator('#bSongBack').click();await p.locator('#lib.on #libList [data-play]').first().click();await p.locator('#song.on #bSongGo').waitFor();await p.waitForFunction(()=>__bb.lyrics()?.buf===__bb.game.buf&&__bb.lyrics().lines)};
  // By artist and title, and once more with all words, as the first answer is of another length.
  assert.equal(asked,2);await again();assert.deepEqual([asked,await p.evaluate(()=>window.__runs)],[2,1],'kept: neither asked nor listened to again');
  await db(true);await again();await p.waitForFunction(()=>__bb.lyrics().ok===1&&__bb.lyrics().lines.some(l=>l[1]==='Line number 20'));assert.equal(asked,4,'asked for again');
  // Searched for by hand and played at once: the text is there from the start as it is, and moves to its place during the song. Nothing is written to the library until the song is over.
  await p.locator('#song-tab-more').click();await p.locator('#bLyricOff').click();await p.waitForFunction(()=>__bb.lyrics().src==='off');await p.evaluate(()=>{__bb.game.heard=null;window.__heard=null});
  await p.evaluate(()=>new Promise(r=>{const q=indexedDB.open('beatblobs',1);q.onsuccess=()=>{const s=q.result.transaction('songs','readwrite').objectStore('songs'),g=s.getAll();g.onsuccess=()=>{const x=g.result[0];delete x.vocals;s.put(x).onsuccess=()=>r()}}}));
  await p.locator('#bLyricNet').click();await p.waitForFunction(()=>!!window.__heard);await go(p);await p.waitForFunction(()=>{const e=document.getElementById('lyric');return !e.hidden&&/Line number/.test(e.textContent)});
  assert.deepEqual(await p.evaluate(()=>[__bb.lyrics().ok,__bb.lyrics().lines]),[0,null]);await p.evaluate(()=>window.__heard());await p.waitForFunction(()=>__bb.lyrics().ok===1&&__bb.lyrics().lines);assert.equal(await p.evaluate(()=>__bb.game.on),true);assert.equal((await db())[1],0,'not written during the song');
  await p.evaluate(()=>{show('menu');__bb.game.on=false});for(let i=0;(await db())[1]!==1;i++){assert(i<40,'written afterwards');await p.waitForTimeout(250)}
  assert.deepEqual(errors,[]);await ctx.close();
}
async function high(app){const {ctx,p,errors}=await page(app,{engine:'classic',challenge:true},views.desktop);await p.locator('#stVirt').click();await song(p,[{name:'a.wav',mimeType:'audio/wav',buffer:wav(20)},{name:'a.lrc',mimeType:'text/plain',buffer:Buffer.from(lrc)}]);await go(p);
  for(const c of ['1','3']){await p.evaluate(c=>{const s=document.querySelector('#cameraModeB select');s.value=c;s.onchange()},c);await p.waitForTimeout(500);await p.waitForFunction(()=>!document.getElementById('lyric').hidden);
    assert.deepEqual(await p.evaluate(()=>{const q=[...document.getElementById('lyric').children].map(x=>x.getBoundingClientRect()),b={left:q[0].left,right:q[0].right,top:Math.min(...q.map(x=>x.top)),bottom:Math.max(...q.map(x=>x.bottom))};return ['score','mult','combo','pauseB','lifeW','cameraModeB','timeL'].filter(id=>{const x=document.getElementById(id).getBoundingClientRect();return x.width&&x.left<b.right&&x.right>b.left&&x.top<b.bottom&&x.bottom>b.top})}),[],'camera '+c);if(out)await p.screenshot({path:`${out}-high-${c}.png`})}
  assert.deepEqual(errors,[]);await ctx.close()}
// Kids: off from the start and nothing is asked for. The switch is its own: neither theme changes the other's.
async function kids(app){
  const {ctx,p,errors}=await page(app,{theme:'kids',graphics:'low',ultra:false,engine:'classic'},views.desktop);let asked=0;
  await ctx.route('https://lrclib.net/**',r=>{asked++;return r.fulfill({json:[{trackName:'My Song',artistName:'Some Band',duration:20,syncedLyrics:'[00:02.00]First words\n[00:08.00]Second words'}]})});
  const now=()=>p.evaluate(()=>{const s=JSON.parse(localStorage.bb_settings);return [document.getElementById('bLyricToggle').textContent.split(' ·')[0],document.getElementById('lyricSel').value,s.lyrics,s.kidsLyrics].map(x=>x??null)});
  await p.locator('#stVirt').click();await song(p,[{name:'Some Band - My Song.wav',mimeType:'audio/wav',buffer:wav(20)}]);await p.waitForTimeout(800);
  assert.equal(asked,0,'nothing is sent from Kids');assert.equal((await now())[0],'Lyrics: Off');
  await p.locator('#song-tab-play').click();await p.locator('#bLyricToggle').click();await p.waitForFunction(()=>/found/.test(document.getElementById('bLyricToggle').textContent));assert.equal(asked,1);assert.deepEqual((await now()).slice(2),[null,true]);
  const theme=t=>p.evaluate(t=>document.querySelector(`#themeSeg [data-t="${t}"]`).click(),t);
  await theme('adult');assert.deepEqual((await now()).slice(0,2),['Lyrics: On','1']);await p.evaluate(()=>{const s=document.getElementById('lyricSel');s.value='0';s.onchange({target:s})});assert.deepEqual(await now(),['Lyrics: Off','0',false,true]);
  await theme('kids');assert.deepEqual(await now(),['Lyrics: On','1',false,true]);assert.deepEqual(await p.evaluate(()=>[document.getElementById('lyricKids').hidden,document.getElementById('lyricSel').parentElement.firstChild.textContent.trim()]),[false,'Show lyrics']);
  assert.deepEqual(errors,[]);await ctx.close()}
(async()=>{const app=await open(),only=process.env.PART;try{if(only==='kids'){await kids(app);console.log('PASS lyrics in Kids');return}if(only==='edition'){await edition(app);console.log('PASS lyrics of another edition');return}if(only==='auto'){await Promise.all([auto(app),scenes(app)]);console.log('PASS lyrics by themselves, scene and artist in the menu');return}if(only!=='solo'){if(!only)await Promise.all([auto(app),scenes(app),edition(app)]);if(!only)await kids(app);await Promise.all([versus(app,'side','desktop'),versus(app,'above','portrait')]);await high(app)}if(only==='duel'){console.log('PASS lyrics in Versus and High');return}await Promise.all([run(app,'desktop',{}),run(app,'portrait',{})]);await Promise.all([run(app,'landscape',{}),run(app,'tv',{theme:'kids',kidsLyrics:true})]);await run(app,'portrait',{theme:'kids',kidsLyrics:true});
  console.log('PASS lyrics: file, search, saved, four screens, pauses, setting')}finally{await app.close()}})().catch(e=>{console.error(e);process.exit(1)});
