/* Less of the original singer while one sings. In a stereo mix the singer is nearly always in the middle and most instruments beside it, so the sound is
   taken apart into narrow bands, 94 times a second, and only the bands that are the same on both sides are turned down. Bass and kick stay.
   It happens while the song plays: nothing is stored, and off is a bypass. The work delays the sound by one window, so the song is started that much earlier. */
(function(root){
'use strict';
const N=2048,HOP=512,
 // [what is left of the middle, what is left of the sides where the middle was taken], off / light / medium / strong
 LEVELS=[null,[.30,1],[.12,.75],[.015,.40]];
/** One stream of stereo sound. push(l,r) takes HOP samples of each side and gives HOP samples back, delayed by N in all. */
function splitter(rate,[floor,side]){
 const win=new Float32Array(N),L=new Float32Array(N),R=new Float32Array(N),re=new Float32Array(N),im=new Float32Array(N),oL=new Float32Array(N),oR=new Float32Array(N),half=N/2+1,
  both=new Float32Array(half),all=new Float32Array(half),part=new Float32Array(half),cos=new Float32Array(N/2),sin=new Float32Array(N/2),turn=new Uint16Array(N),step=(x,a,b)=>{const t=Math.max(0,Math.min(1,(x-a)/(b-a)));return t*t*(3-2*t)};
 for(let i=0;i<N;i++)win[i]=Math.sqrt(.5-.5*Math.cos(2*Math.PI*i/N));
 for(let i=0;i<N/2;i++){cos[i]=Math.cos(2*Math.PI*i/N);sin[i]=Math.sin(2*Math.PI*i/N)}
 for(let i=0,b=Math.log2(N);i<N;i++){let x=i,y=0;for(let k=0;k<b;k++){y=y<<1|x&1;x>>=1}turn[i]=y}
 // A voice is from about 110 Hz; the air above 9 kHz is mostly cymbals.
 for(let k=0;k<half;k++){const f=k*rate/N;part[k]=step(f,110,190)*(1-.6*step(f,9000,13000))}
 function fft(sign){
  for(let i=0;i<N;i++){const j=turn[i];if(j>i){let t=re[i];re[i]=re[j];re[j]=t;t=im[i];im[i]=im[j];im[j]=t}}
  for(let size=2;size<=N;size*=2){const h=size/2,q=N/size;for(let a=0;a<N;a+=size)for(let k=0;k<h;k++){const c=cos[k*q],s=sign*sin[k*q],i=a+k,j=i+h,x=re[j]*c-im[j]*s,y=re[j]*s+im[j]*c;re[j]=re[i]-x;im[j]=im[i]-y;re[i]+=x;im[i]+=y}}
 }
 const scale=1/(N*2); // four windows overlap: the squares of the window add up to two
 return function push(l,r,outL,outR){
  L.copyWithin(0,HOP);R.copyWithin(0,HOP);L.set(l,N-HOP);R.set(r,N-HOP);
  for(let i=0;i<N;i++){re[i]=L[i]*win[i];im[i]=R[i]*win[i]} // both sides in one transform
  fft(-1);
  for(let k=0;k<half;k++){const m=(N-k)%N,ar=(re[k]+re[m])/2,ai=(im[k]-im[m])/2,br=(im[k]+im[m])/2,bi=(re[m]-re[k])/2;
   both[k]=.6*both[k]+.4*(ar*br+ai*bi);all[k]=.6*all[k]+.4*((ar*ar+ai*ai+br*br+bi*bi)/2);
   const w=part[k]*step(both[k]/(all[k]+1e-9),.2,.7),g=1-(1-floor)*w,d=1-(1-side)*w,mr=(ar+br)/2*g,mi=(ai+bi)/2*g,sr=(ar-br)/2*d,si=(ai-bi)/2*d,xr=mr+sr,xi=mi+si,yr=mr-sr,yi=mi-si;
   re[k]=xr-yi;im[k]=xi+yr;if(m!==k){re[m]=xr+yi;im[m]=yr-xi}}
  fft(1);
  for(let i=0;i<N;i++){oL[i]+=re[i]*win[i]*scale;oR[i]+=im[i]*win[i]*scale}
  outL.set(oL.subarray(0,HOP));outR.set(oR.subarray(0,HOP));oL.copyWithin(0,HOP);oR.copyWithin(0,HOP);oL.fill(0,N-HOP);oR.fill(0,N-HOP);
 }}
if(typeof registerProcessor==='function'&&typeof AudioWorkletProcessor==='function'){
 registerProcessor('bb-vocal',class extends AudioWorkletProcessor{
  constructor(o){super();this.push=splitter(sampleRate,LEVELS[o.processorOptions.level]);this.i=[new Float32Array(HOP),new Float32Array(HOP)];this.o=[new Float32Array(HOP),new Float32Array(HOP)];this.at=0;this.live=true;this.port.onmessage=()=>{this.live=false}}
  process([x],[y]){const n=y[0].length;for(let c=0;c<2;c++){const s=x[c]||x[0];for(let k=0;k<n;k++)this.i[c][this.at+k]=s?s[k]:0;if(y[c])for(let k=0;k<n;k++)y[c][k]=this.o[c][this.at+k]}
   this.at+=n;if(this.at>=HOP){this.at=0;this.push(this.i[0],this.i[1],this.o[0],this.o[1])}return this.live}});
 return;
}
let tap=null,level=1;const ready=new WeakSet(),asked=new WeakSet(),url=root.document?.currentScript?.src||'mic-vocal.js';
function close(){if(!tap)return;tap.port?.postMessage('stop');tap.disconnect();tap=null}
/** Read the worker in good time. Without it the song is heard as it is. */
async function prepare(ctx){if(!ctx?.audioWorklet||asked.has(ctx))return;asked.add(ctx);try{await ctx.audioWorklet.addModule(url);ready.add(ctx)}catch(e){asked.delete(ctx);console.warn('Vocal reduction',e)}}
/** Between the song and where it is heard. Returns how many seconds late the sound comes out; 0: connected directly. */
function connect(ctx,source,dest,channels){
 close();
 if(channels===2&&level&&ready.has(ctx))try{tap=new AudioWorkletNode(ctx,'bb-vocal',{numberOfInputs:1,numberOfOutputs:1,outputChannelCount:[2],channelCount:2,channelCountMode:'explicit',processorOptions:{level}});source.connect(tap);tap.connect(dest);return N/ctx.sampleRate}catch(e){console.warn('Vocal reduction',e);tap=null}
 source.connect(dest);return 0;
}
/** When the sound comes out late, start it earlier, or further into the song when there is no time for that. [when, seconds into the piece] */
function ahead(now,when,into,rate,late){const t=Math.max(now,when-late);return [t,into+(t+late-when)*rate]}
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
const api={prepare,connect,ahead,close,controls,splitter,LEVELS,N,HOP,get level(){return level}};root.BBMicVocal=api;if(typeof module==='object'&&module.exports)module.exports=api;
})(globalThis);
