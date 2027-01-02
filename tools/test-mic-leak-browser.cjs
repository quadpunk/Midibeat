// The loudspeaker plays into the microphone and nobody else does: the song must not play for the player.
'use strict';
const assert=require('node:assert/strict'),{open,page,wav}=require('./ultra-page.cjs'),parts=require('../app/src/main/assets/www/parts.js');
(async()=>{const app=await open();
try{
 const run=async clean=>{
  const {ctx,p,errors}=await page(app,{graphics:'low',ultra:false,challenge:false,lang:'sv',lyrics:false,menuMusic:false,crowdEnabled:false},{viewport:{width:844,height:390}});
  const fake=clean=>{window.strokes=0;const Node=window.AudioWorkletNode;window.AudioWorkletNode=class extends Node{constructor(c,n,o){super(c,n,o);if(n.startsWith('bb-mic'))this.port.addEventListener('message',e=>{if(e.data.stroke&&__bb.songTime()>10)strokes++})}};const join=AudioNode.prototype.connect;
   AudioNode.prototype.connect=function(to,...x){if(this instanceof AnalyserNode&&to instanceof AudioDestinationNode)window.speaker=this;if(!clean&&this instanceof AnalyserNode&&to instanceof Node)return to;return join.call(this,to,...x)};
   // The song through the air: 30 ms late, without bass, with an echo. Seen from the microphone it is as loud as a player.
   Object.defineProperty(navigator.mediaDevices,'getUserMedia',{configurable:true,value:async()=>{const c=speaker.context,end=c.createMediaStreamDestination(),cut=c.createBiquadFilter();cut.type='highpass';cut.frequency.value=180;speaker.connect(cut);for(const [s,g] of [[.03,.9],[.051,.3],[.077,.15]]){const d=c.createDelay(1),a=c.createGain();d.delayTime.value=s;a.gain.value=g;cut.connect(d).connect(a).connect(end)}window.cable=end;return end.stream}})};
  await ctx.addInitScript(fake,clean);
  await p.reload();await p.locator('#stVirt').click();await p.locator('#menu.on').waitFor();
  await p.locator('#file').setInputFiles([{name:'Test - Leak.wav',mimeType:'audio/wav',buffer:wav(26,120,7)}]);await p.locator('#song.on').waitFor({timeout:120000});
  const g=Array.from({length:46},(_,i)=>[2+i*.5,2.35+i*.5,45+[0,3,5,7][i%4],.8]);
  await p.evaluate(({G,g})=>new Promise(r=>{const q=indexedDB.open('beatblobs',1);q.onsuccess=()=>{const s=q.result.transaction('songs','readwrite').objectStore('songs'),a=s.getAll();a.onsuccess=()=>{s.put({...a.result[0],guitar:{v:G,notes:g}}).onsuccess=()=>{q.result.close();r()}}}}),{G:parts.versionOf('guitar'),g});
  await p.reload();await p.locator('#start.on').waitFor();await p.waitForFunction(()=>window.__bb&&document.getElementById('sceneLoading').hidden);
  await p.locator('#start.on #stMic').click();await p.locator('#micWiz.on').waitFor();await p.locator('#miParts [data-mi="guitar"]').click();await p.locator('#miJudge').selectOption('time');await p.locator('#miSkip').click();await p.locator('#menu.on').waitFor();
  await p.locator('#bFile').click();await p.locator('#libList [data-play]').first().click();await p.locator('#song.on #bSongGo:enabled').waitFor({timeout:120000});await p.locator('#bSongGo').click();
  await p.waitForFunction(()=>__bb.game.on&&!__bb.game.counting,null,{timeout:60000});await p.waitForFunction(()=>!__bb.game.on||__bb.game.lastSt>21,null,{timeout:60000});
  const r=await p.evaluate(()=>{const d=__bb.game.notes.filter(n=>!n.bomb&&n.t>10&&n.t<20);return {due:d.length,hit:d.filter(n=>n.st===1).length,strokes}});assert.deepEqual(errors,[]);await ctx.close();console.log(clean?'the song is taken out':'as it was',JSON.stringify(r));return r};
 const before=await run(false),now=await run(true);
 assert(before.hit>=before.due*.3,'the song does leak in this test');assert(now.due>=10&&now.hit<=now.due*.1,'the song plays no notes');
 console.log('PASS the song does not play for the player');
}finally{await app.close()}
})().catch(e=>{console.error(e);process.exit(1)});
