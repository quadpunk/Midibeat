// The delay of wireless sound is measured by clapping along: a made-up player claps a known time after each tick is heard.
'use strict';
const assert=require('node:assert/strict'),{open,page}=require('./ultra-page.cjs');
(async()=>{const app=await open();try{
 const one=async(late,claps)=>{const {p,errors}=await page(app,{graphics:'low',ultra:false,lang:'en',menuMusic:false},{viewport:{width:844,height:390}});p.setDefaultTimeout(30000);
  await p.evaluate(({late,claps})=>{
   Object.defineProperty(navigator.mediaDevices,'getUserMedia',{configurable:true,value:async()=>{const a=window.room||(window.room=new AudioContext());await a.resume();window.cable=a.createMediaStreamDestination();return cable.stream}});
   const start=OscillatorNode.prototype.start;let n=0;OscillatorNode.prototype.start=function(t){const f=this.frequency.value;if(window.cable&&this.context!==window.room&&(f===1000||f===1600)&&n++<claps){const c=this.context,at=Math.max(0,room.currentTime+t-c.currentTime+(c.outputLatency||c.baseLatency||0)+late/1000),s=room.createBufferSource(),b=room.createBuffer(1,4800,48000),d=b.getChannelData(0);for(let i=0;i<4800;i++)d[i]=(Math.random()*2-1)*.5*Math.exp(-i/500);s.buffer=b;s.connect(cable);start.call(s,at)}return start.call(this,t)}},{late,claps});
  await p.evaluate(()=>document.getElementById('stMic').click());await p.locator('#micWiz.on').waitFor();await p.evaluate(()=>document.querySelector('#miParts [data-mi=sing]').click());await p.evaluate(()=>document.getElementById('miMeasure').click());
  await p.waitForFunction(()=>/Done|Could not/.test(document.getElementById('miMessage').textContent));
  const r=await p.evaluate(()=>({text:document.getElementById('miMessage').textContent,ms:parseInt(document.getElementById('miDelay').value),saved:JSON.parse(localStorage.bb_micSetup||'{}').delay}));console.log(late,claps,JSON.stringify(r));assert.deepEqual(errors,[]);return r};
 const [a,b,c]=await Promise.all([one(60,12),one(310,12),one(100,3)]);
 const own=a.ms-60;assert(own>=0&&own<130,'the way in itself');assert(Math.abs(b.ms-a.ms-250)<40,'250 ms later is measured as 250 ms more');assert.equal(b.saved,b.ms+' ms');assert.match(c.text,/Could not/,'too few claps are no answer');
 console.log('PASS the delay is measured by clapping along');
}finally{await app.close()}})().catch(e=>{console.error(e);process.exit(1)});
