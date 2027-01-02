/* MIDI-Beat • opt-in electric guitar for one solo song.
 * Keep just the last 16 pitches in the tuner. No audio monitoring or recording.
 * The existing part worker already did the costly ML pass. */
(function(root){
'use strict';
const translations={
  'Elgitarr':'Electric guitar','Elgitarr (beta)':'Electric guitar (beta)',
  'USB-ljud / mikrofon':'USB audio / microphone',
  'Spela en ton i taget. Använd hörlurar så att mikrofonen bara hör gitarren. Ljudet analyseras lokalt och sparas inte.':'Play one note at a time. Wear headphones so the microphone hears only your guitar. Audio is analysed locally and never saved.',
  'Ingång':'Input','Extra ljudfördröjning':'Additional audio delay',
  'Övning med träffpoäng. Samma tonnamn i valfri oktav räknas. Rekord, hålltoner, extra lägen och utmaning är avstängda i betan.':'Practice with hit scores. Any octave counts. Records, holds, extra modes and challenge are off in the beta.',
  'Rensa riff':'Clear riff','Väntar på ingång…':'Waiting for input…',
  'Stäm gitarren med mätaren. Välj Spela när du är redo.':'Tune your guitar with the meter. Press Play when ready.',
  'Välj ingång igen för att lyssna eller tryck på Spela.':'Select the input again to listen or press Play.',
  'MIDI är anslutet. Spela en ton för att testa.':'MIDI connected. Play a note to test.',
  'Ingen MIDI-ingång hittades. Anslut en MIDI-enhet och försök igen.':'No MIDI input found. Connect a MIDI device and try again.',
  'Tillåt mikrofonen i enhetens inställningar och försök igen.':'Allow microphone access in device settings and try again.',
  'Ingen ljudingång hittades. Kontrollera mikrofon eller USB-ljudkort.':'No audio input detected. Check your microphone or USB audio interface.',
  'Ljudingången kunde inte öppnas. Prova en annan ingång eller kontrollera behörigheten.':'Could not open the audio input. Try a different input or check permissions.',
  'Ingången kopplades från. Anslut den igen och fortsätt.':'Input disconnected. Reconnect it to continue.',
  'Mål':'Target','Du':'You','Betapoäng sparas inte.':'Beta scores are not saved.',
  'Spela ett riff på minst åtta toner för att hitta det i låten.':'Play at least eight notes to locate a riff in this song.',
  'Ingen säker träff i låten.':'No clear match in this song.',
  'Liknande riff vid {0}.':'Similar riff at {0}.',
  'Elgitarr (beta) · Övning':'Electric guitar (beta) · Practice',
  'USB-ljud / mikrofon kräver HTTPS eller en lokal app.':'USB audio / microphone requires HTTPS or a local app.',
  'Mikrofon':'Microphone'
};
const names=['C','C♯','D','D♯','E','F','F♯','G','G♯','A','A♯','B'];
const name=n=>names[n%12], full=n=>name(n)+(Math.floor(n/12)-1);
// YIN difference function on a low-pass filtered signal near 12 kHz.
// least: how even the sound must be to have a tone; a hoarse voice is less even than a string.
function tracker(sr,size,bass=false,least=.14){
 const stride=Math.max(1,Math.floor(sr/(bass?5800:11025))),rate=sr/stride;
 const raw=new Float32Array(Math.floor(size/stride)),dif=new Float32Array(Math.ceil(rate/(bass?28:68))+2);
 const hi=dif.length-2,lo=Math.max(2,Math.floor(rate/(bass?500:1250))),count=raw.length-hi-1;
 return data=>{
  let energy=0;
  for(let i=0;i<raw.length;i++){
    let v=0;for(let j=0;j<stride;j++)v+=data[i*stride+j];
    raw[i]=v/stride;energy+=raw[i]*raw[i];
  }
  if(energy/raw.length<.000025)return null;
  let total=0;
  for(let d=1;d<=hi+1;d++){
    let e=0;
    for(let i=0;i<count;i++){const a=raw[i]-raw[i+d];e+=a*a}
    total+=e;dif[d]=total?e*d/total:1;
    const k=d-1;
    if(k>=lo&&dif[k]<least&&dif[k]<dif[k-1]&&dif[k]<=dif[d]){
      const delta=.5*(dif[k-1]-dif[d])/(dif[k-1]+dif[d]-2*dif[k]||1);
      const hz=rate/(k+delta);
      return hz>=(bass?29:69)&&hz<=(bass?500:1250)?hz:null;
    }
  }
  return null;
 };
}
/* A string struck again while it still rings changes neither its pitch nor much of its level, but its treble, which dies
 * away at once, comes back. Blocks of 5 ms: a stroke is a clear rise above the treble of the last 30 ms. Gives the time of the stroke. */
function treble(sr){
 const len=Math.round(sr*.005),past=new Float32Array(6),k=Math.exp(-2*Math.PI*1100/sr);
 let n=0,sum=0,lx=0,ly=0,lx2=0,ly2=0,at=0,last=-1,loud=0;
 return (a,t,from=0,to=a.length)=>{
  let hit=null;
  for(let i=from;i<to;i++){
   const x=a[i],y=k*(ly+x-lx);lx=x;ly=y;const z=k*(ly2+y-lx2);lx2=y;ly2=z;sum+=z*z;
   if(++n<len)continue;
   const e=sum/len,end=t+(i+1)/sr;let mean=0,top=0;for(const v of past){mean+=v/6;if(v>top)top=v}
   loud=Math.max(e,loud*.992);
   if(e>1.2e-7&&e>mean*3.2&&e>top*1.7&&e>loud*.045&&end-last>.07){last=end;hit=end-.005}
   past[at++%6]=e;n=0;sum=0;
  }
  return hit;
 };
}
/* A stroke is a rise in many parts of the sound at once, measured against the loudest of the last 75 ms and how loud the instrument has been lately.
 * Nine bands, blocks of 5 ms. Gives the time of the stroke. Measured on real guitars: see docs/MIC-IN.md. */
function wide(sr,bass=false){
 const SOFT=bass?[1,2,3,2,1]:[1,1,1],ALL=SOFT.reduce((a,b)=>a+b);
 const len=Math.round(sr*.005),step=len/sr,N=9,MEM=SOFT.length,LAST=bass?18:15,even=new Float32Array(N*LAST),past=new Float32Array(N*MEM),e=new Float32Array(N),loud=new Float32Array(N),z=new Float64Array(N*4),c=new Float64Array(N*3);
 [90,160,280,480,830,1440,2500,4300,7400].forEach((hz,b)=>{const w=2*Math.PI*hz/sr,q=Math.sin(w)/4,n=1+q;c[b*3]=q/n;c[b*3+1]=-2*Math.cos(w)/n;c[b*3+2]=(1-q)/n});
 let n=0,at=0,avg=0,last=-1,armed=false,best=0,when=0;
 return (a,t,from=0,to=a.length)=>{
  let hit=null;
  for(let i=from;i<to;i++){
   const x=a[i];
   for(let b=0,k=0,d=0;b<N;b++,k+=4,d+=3){const y=c[d]*(x-z[k+1])-c[d+1]*z[k+2]-c[d+2]*z[k+3];z[k+1]=z[k];z[k]=x;z[k+3]=z[k+2];z[k+2]=y;e[b]+=y*y}
   if(++n<len)continue;
   n=0;const end=t+(i+1)/sr;let top=0,sum=0,all=0;
   for(let b=0;b<N;b++){e[b]/=len;all+=e[b];loud[b]=Math.max(e[b],loud[b]*.995);if(loud[b]>top)top=loud[b]}
   // Three blocks together (five, softly, for the long waves of a bass), or a low tone that swings against the blocks is uneven; compared with the loudest such value before them.
   for(let b=0;b<N;b++){const k=b*MEM;past[k+at%MEM]=e[b];
    let now=0;for(let r=0;r<MEM;r++)now+=SOFT[r]*past[k+(at-r+MEM)%MEM]/ALL;
    const i=b*LAST+at%LAST;let m=0;for(let q=MEM;q<LAST;q++)m=Math.max(m,even[b*LAST+(at-q+LAST)%LAST]);even[i]=now;
    const low=1e-7+.01*loud[b]+.002*top,v=Math.log((now+low)/(m+low));if(v>.32)sum+=Math.min(v,3);e[b]=0}
   at++;
   if(armed){if(sum>best)when=end-step;armed=false;last=when;hit=when}
   else if(at>LAST&&all>4e-6&&sum>.8&&sum>avg*1.2&&end-step-last>.06){armed=true;best=sum;when=end-step}
   avg+=(sum-avg)*.04;
  }
  return hit;
 };
}
// Guitar: what either of them hears, once. Bass: the treble alone, until there is a real bass to measure on.
function striker(sr,bass=false){const a=treble(sr),b=wide(sr,bass);let last=-1;
 return (s,t,from,to)=>{const x=a(s,t,from,to),y=b(s,t,from,to),h=x!=null&&y!=null?Math.min(x,y):x??y;if(h==null||h-last<.06)return null;last=h;return h}}
/* Which tones are in the sound after a stroke, chords too. The game knows which tone it waits for, so the question is only whether that one is there.
 * 65 semitones from E2 are measured, and a small net (65-32-1) sees them from each tone in turn. Trained on GuitarSet (CC BY 4.0): clean, distorted, in rooms and with other music in the background. */
const TONE={cells:32,w:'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',
 b:[89.59,32.65,34.41,-6.288,-1.323,261.9,8.906,-30.39,74.96,-21.93,34.48,77.09,-183.8,112.1,65.93,7.253,35.4,74.23,151.9,-326.7,-4.425,-112.4,-28.69,11.9,24.92,15.24,96.4,91.98,13.75,49.74,-40.94,79.49],
 out:[-.004736,-.009772,-.005506,.006176,-.006987,-.004992,-.01123,-.0125,.004,-.004719,.01159,-.01049,.006286,.00449,-.01242,-.01277,-.009277,-.004816,-.004707,.003146,-.005906,.003317,.005983,.01756,.00799,-.006498,-.004551,.005303,.007637,.004529,.007998,-.00478],bias:-0.3922};
// Base64 to signed bytes: atob does not exist on the sound thread.
function unpack(t){const A='ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/',out=new Int8Array(Math.floor(t.replace(/=+$/,'').length*.75));let v=0,bits=0,n=0;
 for(const x of t){const k=A.indexOf(x);if(k<0)break;v=(v<<6|k)&0xffff;bits+=6;if(bits>7){bits-=8;out[n++]=v>>bits&255}}return out}
function chord(sr){
 const LOW=40,BINS=65,N=TONE.cells,net=unpack(TONE.w),rate=sr/4,size=Math.round(.09*rate),win=Float32Array.from({length:size},(_,i)=>.5-.5*Math.cos(2*Math.PI*i/(size-1))),
  fir=Float32Array.from({length:7},(_,i)=>(.5-.5*Math.cos(2*Math.PI*(i+1)/8))/4),cf=Float64Array.from({length:BINS},(_,i)=>{const hz=440*2**((LOW+i-69)/12);return hz<rate*.475?2*Math.cos(2*Math.PI*hz/rate):NaN}),m=new Float32Array(BINS);
 // sound: a list of rate*.09 samples. Gives twelve values, C first; above 0 is likely.
 const hear=s=>{let e=0;
  for(let b=0;b<BINS;b++){const k=cf[b];let x=0,y=0;if(k===k)for(let i=0;i<size;i++){const v=s[i]*win[i]+k*x-y;y=x;x=v}m[b]=k===k?Math.sqrt(Math.max(0,x*x+y*y-k*x*y)):0;e+=m[b]*m[b]}
  const rms=Math.sqrt(e/BINS)+1e-9;for(let b=0;b<BINS;b++)m[b]=Math.log1p(m[b]/rms*4);
  return Array.from({length:12},(_,c)=>{const s0=((c-LOW)%12+12)%12;let v=TONE.bias;
   for(let h=0;h<N;h++){let x=TONE.b[h];for(let b=s0,w=h*BINS;b<BINS;b++)x+=net[w++]*m[b];if(x>0)v+=x*TONE.out[h]}return v})};
 return {rate,size,fir,hear}}
// midi: a tone, a list of tone names (0-11) or null for any.
// Only the nearest eligible note of this pitch can be hit, even on a reused lane.
// midi: one tone, the tones of a chord, or what a voice has sung lately ({near:[...]}, parts of a semitone included), which must all be close.
function target(notes,from,t,midi,windowSec){
 const wrong=midi==null?()=>false:midi.near?p=>midi.near.some(x=>Math.abs(((x-p)%12+18)%12-6)>.8):Array.isArray(midi)?p=>!midi.includes(Math.round(p)%12):p=>Math.round(p)%12!==midi%12;
 let note=null,distance=Infinity;
 for(let i=from;i<notes.length;i++){
  const n=notes[i],delta=n.t-t;if(delta>windowSec)break;
  if(n.st||n.demo||n.bomb||!Number.isFinite(n.p)||wrong(n.p))continue;
  if(midi?.near&&delta>.03)continue; // a held tone waits for its note
  const d=Math.abs(delta);
  if(d<=windowSec&&d<distance){note=n;distance=d}
 }
 return note;
}
// Semi-global edit distance. An exact octave is unreliable in mixed tracks.
// Scan the existing analysis only on new tuner notes, never during a run.
function locate(query,raw){
 if(query.length<8||new Set(query.map(n=>n%12)).size<4)return null;
 const len=query.length;
 let prev=new Float32Array(len+1),next=new Float32Array(len+1);
 let start=new Float64Array(len+1),at=new Float64Array(len+1);
 let last=-1,when=null,best=len;
 for(let j=0;j<=len;j++)prev[j]=j;
 for(const row of raw){
  const n=Math.round(row[2])%12;
  if(!Number.isFinite(n)||n===last)continue;last=n;
  for(let j=1;j<=len;j++){
   let v=prev[j-1]+(n===query[j-1]%12?0:1),where=j===1?row[0]:start[j-1];
   if(prev[j]+.8<v){v=prev[j]+.8;where=start[j]}
   if(next[j-1]+1<v){v=next[j-1]+1;where=at[j-1]}
   next[j]=v;at[j]=where;
  }
  if(next[len]<best){best=next[len];when=at[len]}
  const p=prev;prev=next;next=p;const s=start;start=at;at=s;
 }
 return best<=len*.22?when:null;
}
function create(api){
 const {$,T,game}=api;
 const riff=[];
 let mode='',live='',pending='',serial=0,stream=null,reader=0,source=null,analyser=null,filter=null;
 let audioId='',midiId='',pitch=-1,aim=-1;
 const buttons=[['egOff',''],['egMic','audio'],['egMidi','midi']];
 const tunable=()=>game.mode==='song'&&!$('song-page-more').hidden&&api.eligible();
 const status=msg=>{$('egStatus').hidden=!msg;$('egStatus').textContent=msg?T(msg):''};
 function preview(){
   const found=riff.length>=8?locate(riff,game.partNotes?.notes||[]):null;
   $('egRiff').textContent=(riff.length?riff.map(name).join(' ')+' · ':'')+
     (riff.length<8?T('Spela ett riff på minst åtta toner för att hitta det i låten.'):
     found==null?T('Ingen säker träff i låten.'):T('Liknande riff vid {0}.',api.time(found)));
   $('egClear').hidden=!riff.length;
 }
 function meter(n,detail=''){
   if(pitch!==n){pitch=n;$('egActual').textContent=n<0?'—':name(n);$('egHud').dataset.right=n<0||aim<0?'':n%12===aim%12?'yes':'no'}
   if(game.mode==='song'&&!api.starting())$('egTone').textContent=n<0?'—':full(n)+detail;
 }
 function attack(n,stamp,midi){
   if(!live||pending||document.hidden)return;
   if(game.on&&game.electricRun&&game.mode==='game'&&!game.paused&&!game.failed&&!game.counting){
     api.play(n,stamp,midi);return;
   }
   if(!tunable()||api.starting())return;
   if(riff.length&&riff[riff.length-1]%12===n%12)return;
   riff.push(n);if(riff.length>16)riff.shift();preview();
 }
 function stop(){
   if(pending==='audio')window.BBGuitar?.disarm();
   ++serial;pending='';live='';
   clearInterval(reader);reader=0;
   if(stream)for(const track of stream.getTracks()){track.onended=null;track.onmute=null;track.stop()}
   stream=null;
   for(const node of [source,filter,analyser])if(node)node.disconnect();
   source=filter=analyser=null;
   aim=-1;meter(-1);$('egTone').textContent='—';$('egAim').textContent='—';
   $('egHud').hidden=true;
 }
 function off(){
   stop();mode='';audioId=midiId='';riff.length=0;status('');paint();
 }
 function paint(){
   const enabled=api.eligible();
   $('egPanel').hidden=!enabled;
   $('egSetup').hidden=!enabled||!mode;
   $('egLagLabel').hidden=mode!=='audio';
   for(const [id,key] of buttons){
     const on=key===(pending||mode);
     $(id).classList.toggle('sel',on);$(id).setAttribute('aria-pressed',String(on));
   }
   $('egRunInfo').hidden=!enabled||!mode;
   if(enabled&&mode)$('bPartHold').hidden=true;
   if(enabled&&mode&&!live&&!pending&&!$('egStatus').textContent)status('Välj ingång igen för att lyssna eller tryck på Spela.');
 }
 function sync(){
   if(!api.eligible()&&(mode||live||pending))off();
   else paint();
 }
 function closed(){
   if(!live)return;
   stop();const reason='Ingången kopplades från. Anslut den igen och fortsätt.';
   if(game.electricRun&&game.on){api.pause(reason);return}
   status(reason);paint();
 }
 function bindAudio(ctx){
   source=ctx.createMediaStreamSource(stream);filter=ctx.createBiquadFilter();analyser=ctx.createAnalyser();
   filter.type='lowpass';filter.frequency.value=2700;analyser.fftSize=ctx.sampleRate>52000?4096:2048;
   source.connect(filter);filter.connect(analyser); // no connection to speakers
   const frame=new Float32Array(analyser.fftSize),detect=tracker(ctx.sampleRate,frame.length),strokes=striker(ctx.sampleRate);let heard=ctx.currentTime,hit=null;
   let candidate=-1,sent=-1,count=0,quiet=0,at=0,lastPaint=0,lastAttack=-1e9;
   reader=setInterval(()=>{
     if(live!=='audio'||document.hidden)return;
     if(!game.on&&(!tunable()||api.starting()))return;
     if(game.on&&(game.paused||game.counting||game.failed||!game.electricRun))return;
     const now=performance.now();
     analyser.getFloatTimeDomainData(frame);
     // The same note picked again is heard as a new stroke. Its pitch is read once the window holds mostly the new stroke.
     const time=ctx.currentTime,size=frame.length/ctx.sampleRate,fresh=Math.max(0,Math.min(frame.length,Math.round((time-heard)*ctx.sampleRate)));heard=time;
     const s=strokes(frame,time-size,frame.length-fresh);if(s!=null)hit=s;
     if(hit!=null&&time<hit+size*.85)return;
     const struck=hit!=null&&time-hit<.25,hz=detect(frame);
     if(!hz){
       if(++quiet>=2){candidate=sent=-1;count=0}
       if(quiet===5)meter(-1);
       return;
     }
     quiet=0;
     const exact=69+12*Math.log2(hz/440),n=Math.round(exact);
     if(candidate!==n){candidate=n;count=1;at=now}
     else count++;
     if(count<2)return;
     if(n!==pitch||(!game.on&&now-lastPaint>=90)){
       const cents=Math.round((exact-n)*100);
       meter(n,game.on?'':' · '+(cents>0?'+':'')+cents+' cent');lastPaint=now;
     }
     if((n!==sent||struck)&&Math.abs(exact-n)<=.45){
       sent=n;lastAttack=now;
       attack(n,(struck?now-(time-hit)*1000:at-size*500)-Number($('egLag').value),false);hit=null;
     }
   },20);
 }
 function devices(list,id){
   const el=$('egDevice');
   const options=list.map(([key,label])=>new Option(label,key,false,id===key));
   el.replaceChildren(...options);$('egDeviceLabel').hidden=list.length<2;
 }
 function midiDevices(access){
   return Array.from(access?.inputs?.values()||[]).filter(d=>d.state!=='disconnected').map(d=>[String(d.id),d.name||'MIDI']);
 }
 function ports(access){
   if(live!=='midi')return;
   const list=midiDevices(access);
   if(!list.some(([id])=>id===midiId))closed();else devices(list,midiId);
 }
 async function connect(kind,setup){
   if(!kind||!api.eligible()||document.hidden||pending)return false;
   if(live===kind&&!setup)return true;
   stop();const ticket=serial;pending=kind;status('Väntar på ingång…');paint();
   const valid=()=>ticket===serial&&api.eligible()&&!document.hidden&&(!setup||tunable());
   let error='';
   try{
     if(kind==='audio'){
       if(!navigator.mediaDevices?.getUserMedia){error='USB-ljud / mikrofon kräver HTTPS eller en lokal app.';throw Error()}
       const ctx=api.context();
       window.BBGuitar?.arm();
       const request=navigator.mediaDevices.getUserMedia({video:false,audio:{echoCancellation:false,autoGainControl:false,noiseSuppression:false,channelCount:1,...(audioId?{deviceId:{exact:audioId}}:{})}});
       const s=await request;
       if(!valid()){s.getTracks().forEach(t=>t.stop());return false}
       stream=s;
       const track=s.getAudioTracks()[0];if(!track||track.readyState==='ended')throw Error();
       audioId=track.getSettings?.().deviceId||audioId;track.onended=closed;
       bindAudio(ctx);
       $('egDeviceLabel').hidden=true;
       navigator.mediaDevices.enumerateDevices?.().then(all=>{
         if(ticket!==serial)return;
         devices(all.filter(d=>d.kind==='audioinput'&&d.deviceId).map((d,i)=>[d.deviceId,d.label||T('Ingång')+' '+(i+1)]),audioId);
       }).catch(()=>{});
     }else{
       error='Ingen MIDI-ingång hittades. Anslut en MIDI-enhet och försök igen.';
       const access=await api.midi();if(!valid())return false;
       if(window.BBNative&&access&&!access.inputs.size){
         for(let i=0;i<12&&valid()&&!access.inputs.size;i++)await new Promise(r=>setTimeout(r,60));
         if(!valid())return false;
       }
       const list=midiDevices(access);
       if(!list.length||midiId&&!list.some(([key])=>key===midiId))throw Error();
       midiId=midiId||list[0][0];devices(list,midiId);
     }
     if(!valid())return false;
     pending='';mode=live=kind;riff.length=0;preview();
     status(kind==='audio'?'Stäm gitarren med mätaren. Välj Spela när du är redo.':'MIDI är anslutet. Spela en ton för att testa.');
     paint();api.changed();return true;
   }catch(e){
     if(ticket!==serial)return false;
     if(kind==='audio')error=e.name==='NotAllowedError'?'Tillåt mikrofonen i enhetens inställningar och försök igen.':
       ['NotFoundError','OverconstrainedError'].includes(e.name)?'Ingen ljudingång hittades. Kontrollera mikrofon eller USB-ljudkort.':
       error||'Ljudingången kunde inte öppnas. Prova en annan ingång eller kontrollera behörigheten.';
     if(setup){off();status(error);api.changed()}else{
       stop();audioId=midiId='';status(error);if(game.paused)api.pause(error);else api.returnToSetup();
     }
     return false;
   }finally{
     if(ticket===serial&&pending){stop();paint()}
   }
 }
 function midi(e){
   if(live!=='midi'||String(e.target?.id)!==midiId)return false;
   const [cmd,n,v]=e.data;if((cmd&240)!==144&&(cmd&240)!==128)return false;
   if((cmd&240)===144&&v){meter(n);attack(n,api.timestamp(e),true)}
   else if(pitch===n)meter(-1);
   return true;
 }
 function leavePreview(){
   if(!(live||pending))return;
   stop();status('');paint();
 }
 function screen(id){
   if(id==='hud'){ $('egHud').hidden=!game.electricRun||!game.on;return }
   if(id==='song'){sync();return}
   if(!mode&&!live&&!pending)return;
   if(['pause','res','extra'].includes(id)){leavePreview();return}
   off();
 }
 function guide(st){
   let n=-1;
   for(let i=game.next;i<game.notes.length;i++){
     const x=game.notes[i];if(x.t-st>2)break;
     if(!x.st&&!x.bomb&&!x.demo&&Number.isFinite(x.p)){n=Math.round(x.p);break}
   }
   if(aim!==n){
     aim=n;$('egAim').textContent=n<0?'—':name(n);
     $('egHud').dataset.right=pitch<0||aim<0?'':pitch%12===aim%12?'yes':'no';
   }
 }
 for(const [id,key] of buttons)$(id).onclick=()=>{
   if(!tunable()||api.starting())return;
   if(!key){off();api.changed();return}
   if(!pending)connect(key,true);
 };
 $('egDevice').onchange=()=>{
   if(!tunable()||pending||!mode||api.starting())return;
   if(mode==='audio')audioId=$('egDevice').value;else midiId=$('egDevice').value;
   connect(mode,true);
 };
 $('egClear').onclick=()=>{riff.length=0;preview()};
 const background=()=>{
   if(!live&&!pending)return;
   if(game.on&&game.electricRun&&!game.paused)api.pause('');
   leavePreview();
 };
 document.addEventListener('visibilitychange',()=>{if(document.hidden)background()});
 window.addEventListener('pagehide',background);
 return {sync,screen,midi,guide,ports,off,background,leavePreview,
   get selected(){return !!mode&&api.eligible()},get ready(){return !!live&&mode===live&&api.eligible()},
   get pending(){return !!pending},get lag(){return mode==='audio'?(Number($('egLag').value)+95)/1000:0},
   prepare(){return connect(mode,false)}};
}
const api={create,translations,tracker,striker,chord,target,locate};
if(typeof module==='object'&&module.exports)module.exports=api;else root.BBElectric=api;
})(globalThis);
