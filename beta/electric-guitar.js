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
 * 60 semitones from A2 are measured and weighed from each tone in turn. The weights are trained on GuitarSet (CC BY 4.0). */
const TONE=[0.741,0.663,-0.662,-0.065,0.464,-0.476,-0.028,0.596,-0.3,0.269,-0.123,-1.126,2.694,-0.656,-0.227,0.084,0.204,-0.306,-0.315,0.62,-0.318,-0.096,0.409,-0.487,1.569,-0.667,-0.185,-0.703,0.525,0.039,-0.392,0.145,-0.225,-0.455,0.365,-0.465,0.793,-0.345,-0.072,-0.453,0.408,-0.59,0.553,0.59,0.126,0.041,0.535,-0.964,0.997,0.402,0.076,0.206,0.763,-1.245,-0.889,-0.127,-0.628,-1.016,-0.047,-4.518,-3.296];
function chord(sr){
 const LOW=45,BINS=60,rate=sr/4,size=Math.round(.09*rate),win=Float32Array.from({length:size},(_,i)=>.5-.5*Math.cos(2*Math.PI*i/(size-1))),
  fir=Float32Array.from({length:7},(_,i)=>(.5-.5*Math.cos(2*Math.PI*(i+1)/8))/4),cf=Float64Array.from({length:BINS},(_,i)=>{const hz=440*2**((LOW+i-69)/12);return hz<rate*.475?2*Math.cos(2*Math.PI*hz/rate):NaN}),m=new Float32Array(BINS);
 // sound: a list of rate*.09 samples. Gives twelve values, C first; above 0 is likely.
 const hear=s=>{let e=0;
  for(let b=0;b<BINS;b++){const k=cf[b];let x=0,y=0;if(k===k)for(let i=0;i<size;i++){const v=s[i]*win[i]+k*x-y;y=x;x=v}m[b]=k===k?Math.sqrt(Math.max(0,x*x+y*y-k*x*y)):0;e+=m[b]*m[b]}
  const rms=Math.sqrt(e/BINS)+1e-9;for(let b=0;b<BINS;b++)m[b]=Math.log1p(m[b]/rms*4);
  return Array.from({length:12},(_,c)=>{const s0=((c-LOW)%12+12)%12;let v=TONE[BINS];for(let b=s0;b<BINS;b++)v+=TONE[b-s0]*m[b];return v})};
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
