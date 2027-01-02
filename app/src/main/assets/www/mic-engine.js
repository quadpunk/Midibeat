/* Mic/IN. Same recognizer in an AudioWorklet, ScriptProcessor fallback and local tests.
   No audio is forwarded to the output. Time is the start of the input block, in seconds. */
(function(root){
'use strict';
const similarity=(a,b)=>{let v=0;for(let i=0;i<a.length;i++)v+=a[i]*b[i];return v};
function normalize(a){
 const norm=Math.sqrt(similarity(a,a))||1;
 for(let i=0;i<a.length;i++)a[i]/=norm;return a;
}
// Energy at 40 logarithmically spaced frequencies between two samples.
function spectrum(a,from,to,sr,out,o){
 for(let k=0;k<40;k++){
  const hz=48*Math.pow(2,k/5),coef=2*Math.cos(2*Math.PI*hz/sr);let x=0,y=0;
  for(let i=from;i<to;i++){const z=a[i]+coef*x-y;y=x;x=z}
  out[k+o]=Math.max(0,x*x+y*y-coef*x*y)*hz/250/((to-from)*(to-from));
 }
}
/* Residue of a song that leak-cancel.js has taken out: what is weaker than this beside the song is taken for the song. */
const REST=.03,UNDER=14,UNDER_BASS=11;
/* Drums. A hit is a sharp rise in the bass, the middle or the treble, so that a hi-hat is heard while a kick still rings.
   Its sound is what the 60 ms after it have more of than the 30 ms before it. */
function drums(sr,emit){
 // rest: the part of the removed song that may still be there, in power.
 const len=Math.round(sr*.005),half=Math.round(sr*.03),N=half*3+len,buf=new Float32Array(N),o=new Float32Array(N),M=12,RISE=[5,2.5,1.4],FLOOR=[2e-6,1e-6,2e-8];
 const pass=(high,f)=>{const w=2*Math.PI*f/sr,c=Math.cos(w),q=Math.sin(w)*.7071,n=1+q,s=high?-1:1,b=(1+s*-c)/2/n;let x1=0,x2=0,y1=0,y2=0;
  return x=>{const y=b*(x+s*2*x1+x2)+2*c/n*y1-(1-q)/n*y2;x2=x1;x1=x;y2=y1;return y1=y}};
 const bands=()=>{const low=pass(false,130),midA=pass(true,250),midB=pass(false,2500),high=pass(true,6000);return (x,e)=>{const l=low(x),m=midB(midA(x)),h=high(x);e[0]+=l*l;e[1]+=m*m;e[2]+=h*h}},mine=bands(),songs=bands(),se=[0,0,0],song=[0,0,0],past=new Float32Array(3*M),e=[0,0,0],loud=[0,0,0],before=new Float32Array(40);
 let n=0,at=0,count=0,total=0,wait=0,start=0,last=-1,nextMeter=0;
 return (a,t,gone)=>{
  for(let i=0;i<a.length;i++){
   const x=a[i];mine(x,e);if(gone)songs(gone[i],se);total+=x*x;buf[count++%N]=x;
   if(++n<len)continue;
   const now=t+(i+1)/sr;let best=0;
   for(let b=0;b<3;b++){const v=e[b]/len;let p=0;for(let q=0;q<M;q++)p=Math.max(p,past[b*M+q]);loud[b]=Math.max(v,loud[b]*.998);song[b]=Math.max(se[b]/len,song[b]*.93);se[b]=0;
    best=Math.max(best,(v+FLOOR[b])/(Math.max(p,loud[b]*.004,song[b]*REST)+FLOOR[b])/RISE[b]);past[b*M+at%M]=v;e[b]=0}
   if(now>=nextMeter){emit({level:Math.sqrt(total/len)});nextMeter=now+.085}
   total=0;n=0;at++;
   if(wait&&!--wait){
    for(let q=0;q<N;q++)o[q]=buf[(count+q)%N];const v=new Float32Array(80);
    spectrum(o,0,half,sr,before,0);spectrum(o,half,2*half,sr,v,0);spectrum(o,2*half,3*half,sr,v,40);
    for(let k=0;k<80;k++)v[k]=Math.sqrt(Math.sqrt(Math.max(0,v[k]-.8*before[k%40])));
    emit({pattern:normalize(v),at:start});
   }
   if(best>1&&!wait&&at>M&&now-last>.06){wait=12;start=now-len/sr;last=now}
  }
 };
}
/* Which of the learnt drums a hit holds, several at once too: how much of each together makes up the sound, none below zero.
   Beside another drum a hi-hat is a small part of the sound. Sometimes a snare alone is then taken for both: a missed hit is worse. */
/* due: the drums a note is waiting for right now. The hi-hat, which drowns easily, then needs less to be heard among others. */
function sort(v,bank,due=[]){
 const n=bank.length,w=new Float64Array(n),c=bank.map(b=>similarity(v,b)),g=bank.map(a=>bank.map(b=>similarity(a,b))),least=[.3,.25,.04];
 for(let r=0;r<60;r++)for(let i=0;i<n;i++){if(!g[i][i])continue;let x=c[i];for(let j=0;j<n;j++)if(j!==i)x-=g[i][j]*w[j];w[i]=Math.max(0,x/g[i][i])}
 const top=w.indexOf(Math.max(...w)),out=[];
 for(let i=0;i<n;i++)if(w[i]>(i===top?.15:least[i]??.25)*(i===2&&due.includes(i)?.6:1))out.push(i);
 return out;
}
function rank(v,bank){
 let best=-1,second=-1,id=-1;
 for(let i=0;i<bank.length;i++){
  const c=similarity(v,bank[i]);
  if(c>best){second=best;best=c;id=i}else if(c>second)second=c;
 }
 return {id,best,margin:best-second};
}
function engine(sr,part,send){
 if(part==='drums')return drums(sr,send);
 const bass=part==='bass',under=bass?UNDER_BASS:UNDER,emit=x=>{if(!(x.force<song-under))send(x)},sing=part==='sing';
 const hop=Math.round(sr*.020),size=Math.round(sr*(bass?.064:2048/48000));
 const buf=new Float32Array(size),detect=root.BBElectric.tracker(sr,size,bass,sing||bass?.25:.14);
 let count=0,rms=0,lastLevel=0,lastPick=-1,prev=-1,stable=0,quiet=0,sent=-1,when=0;
 let nextMeter=0,nextTune=0;let voiced=-1;
 // How loud a stroke is, in dB: the loudest 5 ms of the last 20. What leaks in from a loudspeaker is weaker than the player.
 const bit=Math.round(sr*.005),bits=new Float32Array(4);let inBit=0,sumBit=0,atBit=0,force=-120;
 let gone=0,inGone=0,song=-120;
 const loudness=()=>10*Math.log10(Math.max(sumBit/Math.max(inBit,bit/2),...bits)+1e-12);
 // Strings: strokes are heard in the whole sound, the pitch below a gentle slope. A voice has no strokes.
 const strokes=part==='guitar'||bass?root.BBElectric.striker(sr,bass):null;let hit=null;
 // Guitar: 90 ms after every stroke, which tones it holds. The sound is kept in a ring at a quarter of the rate, 0.4 s.
 const tones=part==='guitar'?root.BBElectric.chord(sr):null,due=[],ring=tones&&new Float32Array(Math.ceil(tones.rate*.4)),took=tones&&new Float32Array(tones.size),line=new Float32Array(8);let fed=0,kept=0;
 function keep(a,t){
  for(let i=0;i<a.length;i++){line[fed&7]=a[i];if((++fed&3)===0){let v=0;for(let q=0;q<7;q++)v+=line[(fed-1-q)&7]*tones.fir[q];ring[kept++%ring.length]=v}}
  while(due.length){const end=t+a.length/sr,back=Math.round((end-due[0].at-.008)*tones.rate);if(back<tones.size)break;const at=due.shift();
   if(back>ring.length||back>kept)continue;for(let i=0;i<tones.size;i++)took[i]=ring[(kept-back+i)%ring.length];
   const v=tones.hear(took);emit({tones:v.map((x,c)=>x>-1.8?c:-1).filter(c=>c>=0),at:at.at,force:at.force})}}
 const slope=(()=>{const w=2*Math.PI*(bass?1200:2700)/sr,c=Math.cos(w),q=Math.sin(w)/2,n=1+q,b=(1-c)/2/n,a1=-2*c/n,a2=(1-q)/n;let x1=0,x2=0,y1=0,y2=0;
  return x=>{const y=b*(x+2*x1+x2)-a1*y1-a2*y2;x2=x1;x1=x;y2=y1;return y1=y}})();
 function step(end){
  let sum=0;for(let i=size-hop;i<size;i++)sum+=buf[i]*buf[i];
  rms=Math.sqrt(sum/hop);
  if(end>=nextMeter){emit({level:rms});nextMeter=end+.085}
  // The window must hold mostly the new stroke before its pitch is believed.
  if(hit!=null&&end<hit+size/sr*.85)return;
  const hz=detect(buf),struck=hit!=null&&end-hit<.25,fresh=!strokes&&rms>.012&&rms>lastLevel*2.7&&end-lastPick>.095;
  lastLevel=rms;
  if(!hz){if(hit!=null&&!struck)hit=null;if(++quiet>=2){voiced=-1;stable=0;prev=sent=-1}return}
  quiet=0;
  const exact=69+12*Math.log2(hz/440),n=Math.round(exact);
  // A voice is followed all the time: it slides into its tones, and sings the same one again without a break.
  if(sing||end>=nextTune){emit({tune:exact,now:end-size/sr*.5});nextTune=end+.07}
  if(fresh||prev!==n){voiced=-1;stable=1;prev=n;when=end-size/sr*.5;if(fresh)sent=-1}
  else stable++;
  if(stable>=9&&voiced!==n&&Math.abs(exact-n)<=(sing?.4:.22)){voiced=n;emit({held:n})}
  if(stable>=2&&(sent!==n||struck)&&Math.abs(exact-n)<=.45){
   lastPick=end;sent=n;emit({pitch:n,at:struck?hit:when,cents:Math.round((exact-n)*100),soft:!struck,force:struck?force:loudness()});hit=null;
  }
 }
 return (a,t,off)=>{
  if(off)for(let i=0;i<a.length;i++){gone+=off[i]*off[i];if(++inGone===bit){song=Math.max(10*Math.log10(gone/bit+1e-12),song-.35);gone=inGone=0}}
  for(let i=0;i<a.length;){
   const take=Math.min(hop-count,a.length-i);
   if(strokes){
    for(let j=i;j<i+take;j++){sumBit+=a[j]*a[j];if(++inBit===bit){bits[atBit++&3]=sumBit/bit;inBit=sumBit=0}}
    const h=strokes(a,t,i,i+take);if(h!=null){hit=h;stable=0;force=loudness();emit({stroke:true,at:h,force});if(tones&&!(force<song-under))due.push({at:h,force})}}
   for(let j=0;j<take;j++)buf[size-hop+count+j]=slope(a[i+j]);
   count+=take;i+=take;
   if(count===hop){step(t+i/sr);buf.copyWithin(0,hop);count=0}
  }
  if(tones)keep(a,t);
 };
}
root.BBMicEngine={engine,rank,sort,similarity,normalize};
if(typeof registerProcessor==='function'){
 class InputOnly extends AudioWorkletProcessor{
  constructor(opts){
   super();this.active=true;this.port.onmessage=()=>{this.active=false};
   this.feed=engine(sampleRate,opts.processorOptions.part,x=>this.port.postMessage(x));
   // With a second input, which is the song the game plays, the song is taken out of the microphone first.
   // What was learnt of the room in the last song is where the next one begins.
   if(opts.processorOptions.song&&root.BBLeak){this.clean=root.BBLeak.room||=root.BBLeak.canceller(sampleRate,2);this.out=new Float32Array(128);this.gone=new Float32Array(128);this.none=new Float32Array(128)}
  }
  process(inputs){
   if(!this.active)return false;
   const mic=inputs[0]?.[0];if(!mic)return true;
   if(this.clean){const s=inputs[1],l=s?.[0]||this.none,from=Date.now();this.clean.put(mic,[l,s?.[1]||l],this.out,this.gone);this.spent=(this.spent||0)+Date.now()-from;this.feed(this.out,currentTime-this.clean.late/sampleRate,this.gone);
    // A device too weak for it: the sound must not break up. Half of the time, measured over four seconds, is too much.
    if((this.runs=(this.runs||0)+1)%1500===0){if(this.spent>750*128/sampleRate*1000)this.clean=null;this.spent=0}}
   else this.feed(mic,currentTime);
   return true;
  }
 }
 registerProcessor('bb-mic7',InputOnly);
}
})(globalThis);
