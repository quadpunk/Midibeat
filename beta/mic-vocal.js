/* Stereo mid-band reduction during playback only. The original source stays
   connected to the game bus, so off is a bypass. No second song buffer. */
(function(root){
'use strict';
let tap=null,level=1;
function close(){
 if(!tap)return;
 for(const n of tap)n.disconnect();
 tap=null;
}
function add(ctx,source,dest,channels,amount=level){
 close();
 if(channels!==2||!amount)return;
 const mid=ctx.createGain(),band=ctx.createBiquadFilter(),invert=ctx.createGain();
 mid.channelCountMode='explicit';mid.channelCount=1;mid.channelInterpretation='speakers';
 band.type='bandpass';band.frequency.value=900;band.Q.value=.55;
 invert.gain.value=-( [0,.37,.60,.80][amount]||0 );
 source.connect(mid);mid.connect(band);band.connect(invert);invert.connect(dest);
 tap=[mid,band,invert];
}
function controls(active,channels,en){
 for(const id of ['miVocal','miVocalPause']){
  const s=document.getElementById(id);
  s.parentElement.hidden=!active;
  if(!active)continue;
  const mono=channels!==2;
  s.disabled=mono;s.value=String(mono?0:level);
  s.parentElement.querySelector('span').textContent=mono?(en?'Original audio · stereo required':'Originalljud · kräver stereo'):(en?'Vocal reduction':'Sångdämpning');
  const labels=en?['Off','Light','Medium','Strong']:['Av','Lätt','Mellan','Kraftig'];
  Array.from(s.options).forEach((o,i)=>o.textContent=labels[i]);
  s.onchange=()=>{if(!s.disabled){level=+s.value;controls(active,channels,en)}};
 }
}
root.BBMicVocal={add,close,controls};
})(globalThis);
