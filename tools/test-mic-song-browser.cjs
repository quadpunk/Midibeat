// A whole way through Mic/IN: a song with saved notes is played with a made-up guitar or bass through a made-up microphone.
//   node tools/test-mic-song-browser.cjs [OUT_PREFIX for screenshots]
'use strict';
const assert=require('node:assert/strict'),{open,page,wav}=require('./ultra-page.cjs'),parts=require('../app/src/main/assets/www/parts.js'),out=process.argv[2];
(async()=>{const app=await open();
try{
 const {ctx,p,errors}=await page(app,{graphics:'low',ultra:false,challenge:false,lang:'sv',lyrics:false,menuMusic:false,crowdEnabled:false},{viewport:{width:844,height:390}});
 const fake=()=>{
  Object.defineProperty(navigator.mediaDevices,'getUserMedia',{configurable:true,value:async()=>{const a=window.room||(window.room=new AudioContext());await a.resume();window.cable=a.createMediaStreamDestination();return cable.stream}});
  // Plays each note of the song when it is due: `add` is the other tones of the chord, `off` how wrong the player is.
  window.band=(add,off)=>{clearInterval(window.bandTimer);window.bandTimer=setInterval(()=>{const g=__bb.game;if(!g.on||g.paused||g.counting||!window.cable)return;const st=__bb.songTime();
   for(const n of g.notes){if(n.bomb||n.played||n.t-st>.12||n.t<st-.02)continue;n.played=true;const t=room.currentTime+Math.max(0,n.t-st);
    for(const k of [0,...add]){const o=room.createOscillator(),e=room.createGain();o.type='sawtooth';o.frequency.value=440*2**((n.p+off+k-69)/12);e.gain.setValueAtTime(0,t);e.gain.linearRampToValueAtTime(.16/(1+add.length*.6),t+.004);e.gain.exponentialRampToValueAtTime(.004,t+.5);e.gain.linearRampToValueAtTime(0,t+.52);o.connect(e).connect(cable);o.start(t);o.stop(t+.53)}}},15)};
 };
 await p.evaluate(fake);await ctx.addInitScript(fake);
 const pick=async(part,judge)=>{await p.evaluate(()=>{document.getElementById('inputChip').click()});
  await p.locator('#start.on #stMic').click();
  await p.locator('#micWiz.on').waitFor();await p.locator(`#miParts [data-mi="${part}"]`).click();if(part!=='sing')await p.locator('#miJudge').selectOption(judge);await p.locator('#miSkip').click();await p.locator('#menu.on').waitFor()};
 await p.locator('#stVirt').click();await p.locator('#menu.on').waitFor();
 await p.locator('#file').setInputFiles([{name:'Test - Mic.wav',mimeType:'audio/wav',buffer:wav(26)}]);await p.locator('#song.on').waitFor({timeout:120000});
 const line=(low,step)=>Array.from({length:46},(_,i)=>[2+i*.5,2.35+i*.5,low+step[i%step.length],.8]);
 await p.evaluate(({G,B,V,g,b,v})=>new Promise(r=>{const q=indexedDB.open('beatblobs',1);q.onsuccess=()=>{const s=q.result.transaction('songs','readwrite').objectStore('songs'),a=s.getAll();a.onsuccess=()=>{s.put({...a.result[0],guitar:{v:G,notes:g},bass:{v:B,notes:b},sing:{v:V,notes:v}}).onsuccess=()=>{q.result.close();r()}}}}),
  {V:parts.versionOf('sing'),v:line(55,[0,0,0,2,2,5]),G:parts.versionOf('guitar'),B:parts.versionOf('bass'),g:line(45,[0,3,5,7,5,3]),b:line(28,[0,5,7,3])});
 // The song page is left first: it still holds the song as it was before its notes were put in.
 await p.reload();await p.locator('#start.on').waitFor();await p.waitForFunction(()=>window.__bb&&document.getElementById('sceneLoading').hidden);
 const run=async(name,part,judge,add,off)=>{
  await pick(part,judge);await p.locator('#bFile').click();await p.locator('#libList [data-play]').first().click();
  await p.locator('#song.on #bSongGo:enabled').waitFor({timeout:120000});
  await p.evaluate(([a,o])=>band(a,o),[add,off]);await p.locator('#bSongGo').click();
  await p.waitForFunction(()=>__bb.game.on&&!__bb.game.counting,null,{timeout:60000});assert.equal(await p.evaluate(()=>__bb.game.part),part);
  const colours=new Set();let shown=false;const t=Date.now();
  while(Date.now()-t<60000){const s=await p.evaluate(()=>({c:document.getElementById('egHud').dataset.right,st:__bb.game.lastSt,on:__bb.game.on}));if(s.c)colours.add(s.c);if(!shown&&out&&(s.c||part==='sing'&&s.st>6)){shown=true;await p.screenshot({path:out+'-'+name+'.png'})}if(!s.on||s.st>11)break;await p.waitForTimeout(60)}
  const r=await p.evaluate(()=>{const g=__bb.game,due=g.notes.filter(n=>!n.bomb&&n.t<10.5);return {due:due.length,hit:due.filter(n=>n.st===1).length,ms:g.hits.map(h=>Math.round(h.d)).sort((a,b)=>a-b)[g.hits.length>>1]}});
  console.log(name,JSON.stringify(r),[...colours].join());
  await p.keyboard.press('Escape');await p.locator('#pause.on').waitFor();await p.locator('#bQuit').click();await p.locator('#menu.on').waitFor();return {...r,colours}};
if(process.env.SING){await run('voice','sing','tone',[],.3);assert.deepEqual(errors,[]);return}
 const one=await run('single','guitar','tone',[],0);assert(one.due>=10&&one.hit>=one.due*.8,'the right tones');assert(one.colours.has('yes')&&Math.abs(one.ms)<110,'in time');
 const chord=await run('chord','guitar','tone',[4,7],0);assert(chord.hit>=chord.due*.7,'the tone inside a chord');
 const wrong=await run('wrong','bass','tone',[],1);assert(wrong.due>=10&&wrong.hit<=wrong.due*.15,'wrong tones are not hits');assert(wrong.colours.has('no')&&!wrong.colours.has('yes'),'and said to be wrong');
 const time=await run('time','guitar','time',[],1);assert(time.hit>=time.due*.8,'only the timing');assert(!time.colours.has('no'),'the tone is not judged, and not called wrong');
 // A voice that holds the same tone over several notes hits each of them when it is due; half a tone beside is near enough, three are not.
 const voice=await run('voice','sing','tone',[],.5);assert(voice.due>=8&&voice.hit>=voice.due*.8&&Math.abs(voice.ms)<110,'singing');
 const flat=await run('flat','sing','tone',[],3);assert(flat.hit<=flat.due*.3,'singing something else');
 assert.deepEqual(errors,[]);console.log('PASS right tones, chords, wrong tones and only timing through the microphone');
}finally{await app.close()}
})().catch(e=>{console.error(e);process.exit(1)});
