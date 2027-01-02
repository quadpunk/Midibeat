/* A Mic/IN session is temporary. Its profile stays in memory between songs.
   Neither a recording nor device identifiers are written to the song library. */
(function(root){
'use strict';
const E=root.BBMicEngine;
const names=['C','C♯','D','D♯','E','F','F♯','G','G♯','A','A♯','B'];
const tone=n=>names[n%12]+(Math.floor(n/12)-1);
const pitchSets={guitar:[40,45,50,55,59,64],bass:[28,33,38,43]};
const strings=p=>p==='guitar'||p==='bass';
const drumId=i=>i===0?0:i===1?1:i===3||i===4?2:-1;
/* The drums of a song as the three that are heard. Those struck together (within 30 ms) stay together; strokes follow each other at least 105 ms apart.
   A hi-hat is often drowned by the drum it is struck with. hats: ask for it there too, for those who want it hard. */
function drumChart(notes,hats){
 const out=[];let group=null;
 for(const n of notes){const id=drumId(n.sourceIns??n.ins);if(id<0)continue;
  if(!group||n.t-group.t>.03){if(group&&n.t-group.t<.105)continue;group={t:n.t,at:out.length,ids:[]}}
  if(group.ids.includes(id))continue;
  if(!hats&&group.ids.length){if(id===2)continue;if(group.ids[0]===2){out.length=group.at;group.ids=[]}}
  group.ids.push(id);out.push({...n,ins:[0,1,3][id]})}
 return out;
}
const modules=new WeakMap();
function attach(old,api){
 const {$,game}=api;
 const tr=(sv,en)=>api.english()?en:sv;
 const label=p=>({guitar:tr('Elgitarr','Guitar'),bass:tr('Bas','Bass'),sing:tr('Sång','Vocals'),drums:tr('Trummor','Drums')})[p];
 const drumLabels=()=>[tr('Baskagge','Kick'),tr('Virvel','Snare'),'Hi-hat'];
 const targets=p=>p==='drums'?drumLabels():p==='sing'?[tr('Låg','Low'),tr('Mellan','Mid'),tr('Hög','High')]:pitchSets[p]?.map(tone)||[];
 let profile=null,draft=null,stream=null,reader=null,source=null,amp=null,filter=null,zero=null,heardSong=null,pending=false,serial=0;
 let scope=null,spectrum,wave,hold=0,peak=0,strong=0;
 const bars=[...$('miEQ').querySelectorAll('i')];
 function meter(){
  if(!scope)return;
  scope.getFloatTimeDomainData(wave);scope.getFloatFrequencyData(spectrum);
  let mx=0;for(let i=0;i<wave.length;i++)mx=Math.max(mx,Math.abs(wave[i]));
  peak=Math.max(peak*.70,mx);strong=Math.max(strong*.985,mx);if(mx>=.985)hold=performance.now()+800;
  const warn=performance.now()<hold,db=Math.round(20*Math.log10(Math.max(.000001,peak)));
  const el=$('miSignal');
  el.textContent=warn?tr('Sänk nivån','Too loud'):db< -65?tr('Ingen signal','No signal'):db< -38?tr('Svag signal','Weak signal'):db+' dBFS';
  el.style.color=warn?'#ff938b':db< -38?'#ffdc72':'#78f3ce';
  const now=warn?'loud':db< -65?'none':db< -38?'weak':'good';if(now!==level){level=now;since=performance.now();advice()}else if(since&&performance.now()-since>2500){since=0;advice()}
  if(tuned&&performance.now()-tuned>900){tuned=0;needle(null)}
  $('miBar').style.background=el.style.color;
  $('miBar').style.transform='scaleX('+Math.max(0,Math.min(1,1+db/65))+')';
  const bands=[30,240,2400,14000],unit=scope.context.sampleRate/scope.fftSize;
  bars.forEach((b,j)=>{
    let m=-90;for(let i=Math.max(1,Math.ceil(bands[j]/unit));i<Math.min(spectrum.length,bands[j+1]/unit);i++)m=Math.max(m,spectrum[i]);
    b.style.setProperty('--v',Math.min(100,Math.max(0,(m+85)*1.3))+'%');
  });
 }
 // What was chosen last time: instrument, judging, gain and delay. Never any sound or device.
 const KEY='bb_micSetup',kept=(()=>{try{return JSON.parse(localStorage.getItem(KEY))||{}}catch{return {}}})();
 const save=()=>{try{localStorage.setItem(KEY,JSON.stringify(kept))}catch{}};
 // A delay measured in a song is seldom one of the steps of the list: it gets a place of its own.
 function keepDelay(ms){const el=$('miDelay'),v=Math.max(0,Math.min(600,ms))+' ms';if(![...el.options].some(o=>o.value===v)){const o=document.createElement('option');o.textContent=o.value=v;const after=[...el.options].find(x=>parseInt(x.value,10)>ms);el.insertBefore(o,after||null)}el.value=v}
 // How much the sound is strengthened before the game listens, for each instrument by itself. For a microphone that is far away.
 const GAIN=[-12,36],gainOf=p=>Math.max(GAIN[0],Math.min(GAIN[1],Math.round(+kept.gain?.[p])||0)),times=db=>10**(db/20);
 function gain(db,store=true){
  const p=draft?.part;if(!p)return;const v=Math.max(GAIN[0],Math.min(GAIN[1],Math.round(db)||0));
  if(store){kept.gain={...kept.gain,[p]:v};save()}
  if(amp){amp.gain.value=times(v);strong*=times(v-(draft.gain||0));peak*=times(v-(draft.gain||0))}draft.gain=v;
  $('miGain').value=v;$('miGainV').textContent=(v>0?'+':v<0?'−':'')+Math.abs(v)+' dB';$('miGain').setAttribute('aria-valuetext',v+' dB');
 }
 // The loudest of the last seconds is brought to -10 dBFS: clear, with room for a harder stroke.
 function autoGain(){
  if(!scope||strong<1e-4||20*Math.log10(strong)-(draft.gain||0)<-72){msg(tr('Starta ljudtestet och spela eller sjung, tryck sedan på Auto.','Start the sound check and play or sing, then press Auto.'));return}
  gain((draft.gain||0)-10-20*Math.log10(strong));msg();
 }
 let voice=null,view=null,trail=[],smooth=null;
 // How late the player's sound comes, measured: the game ticks, the player claps or says "ta" on each tick. What the ticks lose on
 // their way out and the claps on their way in comes as one number, which is what singing to Bluetooth headphones needs.
 const TICKS=12,BEAT=.8;let probe=null;
 async function measure(){
  if(!draft||pending)return;const mine=probe={hits:[],start:Infinity,timer:0};
  if(!await listen(true)||probe!==mine)return;
  const ctx=api.context();mine.start=ctx.currentTime+1.2;for(let i=0;i<TICKS;i++)api.tick(mine.start+i*BEAT,i%4===0);
  msg(tr('Klappa, eller säg ”ta”, på varje tick du hör.','Clap, or say “ta”, on every tick you hear.'));draw();
  mine.timer=setInterval(()=>{if(probe!==mine){clearInterval(mine.timer);return}
   const k=Math.floor((api.heard(performance.now())-mine.start)/BEAT)+1;$('miPrompt').textContent=tr('Klappa i takt: ','Clap along: ')+Math.max(0,Math.min(TICKS,k))+' / '+TICKS;
   if(api.heard(performance.now())>mine.start+TICKS*BEAT+.1)measured()},60);
 }
 // The middle of the claps that agree. Too few, or spread out, is no answer.
 function measured(){
  const all=probe.hits.slice().sort((a,b)=>a-b);endProbe();let best=[];for(let i=0;i<all.length;i++){const near=all.filter(v=>v>=all[i]&&v<=all[i]+.11);if(near.length>best.length)best=near}
  if(best.length<6){msg(tr('Kunde inte mäta. Klappa nära mikrofonen på varje tick och försök igen.','Could not measure. Clap close to the microphone on every tick and try again.'));return}
  const ms=Math.max(0,Math.min(600,Math.round(best[best.length>>1]*1000)));keepDelay(ms);kept.delay=ms+' ms';save();
  msg(tr('Klart: din fördröjning är ','Done: your delay is ')+ms+' ms.');
 }
 function endProbe(){if(!probe)return;clearInterval(probe.timer);probe=null;const s=$('miMessage').textContent;stop();draw();msg(s)}
 const wireless=()=>/bluetooth|hands.?free|headset|airpods|buds/i.test($('miInput').selectedOptions[0]?.textContent||'');
 const onRoad=()=>kept.view!=='side';
 let level='',since=0,tuned=0,struck=null;
 // Far weaker than the strokes of the sound check: the song that leaks into the microphone, not the player. Without three strokes nothing is left out.
 const floor=d=>{const f=[...d.force||[]].sort((a,b)=>a-b);return f.length<3?-Infinity:f[f.length>>1]+gainOf(d.part)-18};
 let waiting=[],lastHit=-1,spent=-1,aim='',heard='',verdict='',said=0,sung=null,finished=false;
 const wizard=()=>game.mode==='micwiz',lock=()=>profile?.part||'';
 const compatible=()=>profile&&api.allowed()&&(lock()==='drums'?(game.part||'drums')==='drums':game.part===lock()&&api.melodic());
 function stop(){
  scope?.disconnect();scope=spectrum=wave=null;hold=peak=strong=0;
  bars.forEach(b=>b.style.setProperty('--v','0%'));$('miSignal').textContent='—';
  ++serial;if(pending)root.BBGuitar?.disarm();pending=false;
  if(stream)for(const t of stream.getTracks()){t.onended=null;t.stop()}
  if(reader?.port){reader.port.onmessage=null;reader.port.postMessage('stop');reader.port.close()}
  if(reader&&'onaudioprocess' in reader)reader.onaudioprocess=null;
  if(heardSong&&reader)try{heardSong.disconnect(reader)}catch{}
  for(const node of [source,amp,filter,reader,zero])node?.disconnect();
  heardSong=stream=source=amp=reader=filter=zero=null;
  $('miBar').style.transform='scaleX(0)';$('egHud').hidden=true;aim=heard='';
 }
 function msg(s=''){$('miMessage').textContent=s}
 // Said only when there is something to do about the level. Between two tones it is quiet, so weak sound must last.
 function advice(){
  const text=!reader?'':level==='loud'?tr('För starkt. Sänk Gain här, eller nivån på ljudkortet.','Too loud. Turn down Gain here, or the level of the interface.'):
   since?'':level==='none'?tr('Inget ljud kommer in. Kontrollera sladden och att rätt ingång är vald.','No sound comes in. Check the cable and that the right input is selected.'):
   level==='weak'?tr('Svagt ljud. Höj Gain, tryck på Auto eller flytta mikrofonen närmare.','Weak sound. Turn up Gain, press Auto or move the microphone closer.'):'';
  const el=$('miAdvice');el.textContent=text;el.style.visibility=text?'visible':'hidden';
 }
 // The tuner: how far the tone is from the string that is asked for. Singing has no right tone, only which one it is.
 function needle(exact){
  const box=$('miTuner'),p=draft?.part;box.hidden=!p||p==='drums'||finished;if(box.hidden)return;
  // The string that was just accepted rings on.
  if(exact!=null&&strings(p)&&draft.done.length&&Math.abs(exact-draft.done.at(-1))<.5){box.dataset.state='yes';$('miReadout').textContent='✓ '+tone(draft.done.at(-1));$('miTune').textContent=tr('Bra. Nu ','Good. Now ')+tone(pitchSets[p][draft.done.length]);return}
  const aimed=strings(p)?pitchSets[p][draft.done.length]:exact==null?null:Math.round(exact),off=exact==null||aimed==null?null:(exact-aimed)*100;
  box.dataset.state=off==null?'':Math.abs(off)<=12?'yes':Math.abs(off)<=40?'near':'far';
  $('miNeedle').style.transform='translateX('+(off==null?0:Math.max(-50,Math.min(50,off))*.94)+'cqw)';
  $('miReadout').textContent=exact==null?'—':tone(Math.round(exact));
  $('miTune').textContent=off==null?(reader?tr('Lyssnar…','Listening…'):''):Math.abs(off)<=12?(p==='sing'?tr('Ren ton','In tune'):tr('Stämt','In tune')):
   p==='sing'?(off<0?tr('Lite lågt','A little low'):tr('Lite högt','A little high')):
   Math.abs(off)>150?tr('Det här är en annan sträng. Spela ','This is another string. Play ')+tone(aimed):
   off<0?tr('För lågt: spänn strängen','Too low: tighten the string'):tr('För högt: lossa strängen','Too high: loosen the string');
 }
 function draw(){
  const p=draft?.part,steps=targets(p),k=draft?.done.length||0;
  finished=!!p&&k===steps.length;
  for(const b of $('miParts').children){
   const yes=b.dataset.mi===p;b.classList.toggle('sel',yes);b.setAttribute('aria-pressed',String(yes));b.textContent=label(b.dataset.mi);
  }
  $('miCount').textContent=p?k+' / '+steps.length:'';
  $('miPick').hidden=!!p;$('miSetup').hidden=!p;
  $('miListen').disabled=!p||pending;$('miListen').hidden=finished||!!reader;
  $('miListen').textContent=pending?tr('Öppnar…','Opening…'):tr('Starta ljudtest','Start sound check');
  $('miReset').hidden=!p||!k&&!pending;$('miDone').hidden=!finished;$('miSkip').hidden=!p||p==='drums'||finished;$('miSkip').textContent=tr('Hoppa över','Skip');$('miReset').textContent=tr('Gör om','Redo');
  $('miSteps').replaceChildren();$('miSteps').style.setProperty('--steps',steps.length);
  if(!p)return;
  $('miViewBox').hidden=p!=='sing';$('miViewBox').firstElementChild.textContent=tr('Toner','Notes');[...$('miView').options].forEach((o,i)=>o.textContent=[tr('På banan','On the road'),tr('Liggande','Sideways')][i]);$('miView').value=kept.view==='side'?'side':'road';
  $('miJudgeBox').hidden=!strings(p);$('miJudgeBox').firstElementChild.textContent=tr('Bedöm','Judge');
  [...$('miJudge').options].forEach((o,i)=>o.textContent=[p==='guitar'?tr('Ton och tajming, även i ackord','Tone and timing, chords too'):tr('Ton och tajming','Tone and timing'),tr('Bara tajming','Timing only')][i]);
  steps.forEach((s,i)=>{
   const el=document.createElement('div'),detail=document.createElement('small');
   el.textContent=p==='sing'&&i<k?tone(draft.done[i]):s;
   el.className=i<k?'done':i===k?'now':'';
   detail.textContent=i<k?'✓':i===k&&p==='drums'?waiting.length+' / 3':'·';
   el.append(detail);$('miSteps').append(el);
  });
  const captions=api.english()?['Bass','Mid','Treble']:['Bas','Mellan','Diskant'];
  bars.forEach((bar,i)=>bar.previousSibling.textContent=captions[i]+' ');
  $('miMeasure').textContent=probe?tr('Avbryt','Cancel'):tr('Mät fördröjning','Measure delay');$('miGain').previousElementSibling.textContent=tr('Gain (ljudstyrka in)','Gain (input level)');advice();needle(null);
  $('miHelp').hidden=finished;$('miHelp').textContent=p==='drums'?tr('Tre liknande slag per ljud. Vänta en halv sekund mellan slagen.','Three similar hits per sound. Leave half a second between hits.'):p==='sing'?tr('Håll tre stigande toner i ditt eget röstläge. Gör en paus mellan tonerna.','Hold three rising notes in a comfortable range. Pause between notes.'):tr('Öppen sträng, låt tonen klinga. Använd mikrofon nära förstärkaren eller sladd i ett ljudkort.','Open string, let it ring. Use a microphone close to the amplifier or a cable into an audio interface.');
  $('miPrompt').textContent=finished?tr('Alla ljud godkända','Sound check complete'):p==='sing'?[tr('Sjung en bekväm låg ton','Sing a comfortable low note'),tr('Sjung en högre ton','Sing a higher note'),tr('Sjung ännu lite högre','Sing a little higher')][k]:(p==='drums'?tr('Slå på ','Play '):tr('Spela ','Play '))+steps[k];
 }
 function reset(p,device=''){
  if(probe){clearInterval(probe.timer);probe=null}
  if(p&&p!==draft?.part)$('miJudge').value=kept[p]||(p==='guitar'?'time':'tone');
  stop();waiting=[];lastHit=-1;draft=p?{part:p,device,done:[],bank:[]}:null;
  if(!device)$('miInput').hidden=true;
  $('miReadout').textContent='—';level='';tuned=0;if(p)gain(gainOf(p),false);msg();draw();
 }
 function check(x){
  if(!draft||finished)return;
  const {part,bank,done}=draft,k=done.length;
  if(x.tune!=null){if(performance.now()-tuned>60){tuned=performance.now();needle(x.tune)}return}
  if(part==='drums'){
   if(!x.pattern||x.at-lastHit<.33)return;
   lastHit=x.at;
   const near=E.rank(x.pattern,bank);
   if(near.best>.90){msg(tr('Låter som ','Sounds like ')+drumLabels()[near.id]+tr('. Prova nästa ljud.','. Try the next sound.'));return}
   if(waiting.some(a=>E.similarity(a,x.pattern)<.73)){
    waiting=[];msg(tr('Slagen skiljer sig. Försök igen.','Hits differ. Try again.'));draw();return;
   }
   waiting.push(x.pattern);msg();$('miReadout').textContent=waiting.length+' / 3';
   if(waiting.length<3){draw();return}
   const mean=Float32Array.from(x.pattern,(_,i)=>waiting.reduce((a,v)=>a+v[i],0));
   bank.push(E.normalize(mean));waiting=[];done.push(k);
  }else{
   if(x.force!=null)struck=x.force-gainOf(part);
   if(x.held==null)return;
   if(part==='sing'){
    if(k&&x.held<=done[k-1]){msg(tr('Håll en högre ton.','Hold a higher note.'));return}
   }else if(x.held!==pitchSets[part][k]){msg(tr('Sikta på ','Aim for ')+tone(pitchSets[part][k]));return}
   done.push(x.held);if(strings(part)&&struck!=null)(draft.force||=[]).push(struck);
  }
  msg();draw();
  if(finished){stop();$('miDone').focus({preventScroll:true})}
 }
 // The colour is what the game made of the last stroke, for a moment: the aim has moved on to the next note by then.
 function hud(v){
  if(v!=null){verdict=v;said=performance.now()}
  $('egAim').textContent=aim||'—';$('egActual').textContent=heard||'—';
  $('egHud').dataset.right=verdict;
 }
 function handle(x,ctx,setup){
  if(document.hidden)return;
  if(x.level!=null){if(setup)meter();return}
  if(setup){if(probe){if(x.pattern){const t=api.heard(performance.now()-Math.max(0,ctx.currentTime-x.at)*1000)-probe.start,k=Math.floor((t+.12)/BEAT);if(k>=0&&k<TICKS)probe.hits.push(t-k*BEAT)}}else if(wizard())check(x);return}
  if(!profile||!game.electricRun||!game.on||game.mode!=='game'||game.counting||game.failed||game.paused)return;
  if(x.tune!=null){
   if(lock()!=='sing')return;
   if(voice){const t=api.time(performance.now()-Math.max(0,ctx.currentTime-x.now)*1000-profile.delay),v=voice.track.voice(t,x.tune),y=v.bar?v.y:trail.length&&t-trail[trail.length-1].t<.3?root.BBSing.fold(x.tune,trail[trail.length-1].y):null;
    if(y!=null){trail.push(smooth(t,y,v.ok));if(trail.length>160)trail.splice(0,40)}return}
   // Two readings in a row that agree with the note, so that a slide past it is not enough.
   const near=sung&&x.now-sung.now<.05?[sung.exact,x.tune]:null;sung={now:x.now,exact:x.tune};if(!near)return;
   const n=api.play({near},performance.now()-Math.max(0,ctx.currentTime-x.now)*1000-profile.delay,false);
   if(n){heard=names[Math.round(n.p)%12];hud('yes')}
   return;
  }
  if(x.at==null||x.force<profile.floor)return;
  const stamp=performance.now()-Math.max(0,ctx.currentTime-x.at)*1000-profile.delay;
  let id;
  // The tones of a stroke come after its single tone. One stroke hits one note.
  if(x.tones){
   if(profile.timing||Math.abs(x.at-spent)<.03||!x.tones.length)return;
   const n=api.play(x.tones,stamp,false);if(n){spent=x.at;heard=names[Math.round(n.p)%12];hud('yes')}else if(aim)hud('no');
   return;
  }
  if(profile.timing){
   // Every stroke counts, whatever its tone: also chords, and songs where the analysis hears the wrong tone.
   if(x.pitch!=null){heard=names[x.pitch%12];hud()}
   if((x.stroke||x.soft)&&api.play(null,stamp,false))hud('yes');
   return;
  }
  if(lock()==='drums'){
   if(!x.pattern)return;
   const ids=E.sort(x.pattern,profile.bank,api.due(stamp));let hit=false;if(!ids.length)return;
   for(const d of ids)if(api.play(d,stamp,true))hit=true;
   heard=ids.map(d=>drumLabels()[d]).join(' + ');hud(hit?'yes':aim&&!ids.some(d=>aim.split(' + ').includes(drumLabels()[d]))?'no':'');
   return;
  }else{if(x.pitch==null||Math.abs(x.at-spent)<.03)return;id=x.pitch;heard=names[id%12]}
  const n=api.play(id,stamp,false);if(n)spent=x.at;
  // On guitar the rest of the chord is heard a moment later, and has the last word.
  hud(n?'yes':lock()==='guitar'?'':aim&&aim!==heard?'no':'');
 }
 async function listen(setup){
  if(pending||document.hidden)return false;
  const config=setup?draft:profile;
  if(!config||setup&&!wizard()||!setup&&!compatible())return false;
  if(reader&&!setup)return true;
  stop();const token=serial;pending=true;
  const valid=()=>token===serial&&!document.hidden&&(setup?wizard()&&config===draft:config===profile&&compatible());
  if(setup){msg();draw()}
  try{
   if(!navigator.mediaDevices?.getUserMedia)throw Error('secure');
   const ctx=api.context();
   root.BBGuitar?.arm();
   const s=await navigator.mediaDevices.getUserMedia({video:false,audio:{channelCount:1,autoGainControl:false,echoCancellation:false,noiseSuppression:false,...(config.device?{deviceId:{exact:config.device}}:{})}});
   if(!valid()){s.getTracks().forEach(t=>t.stop());return false}
   stream=s;
   const t=s.getAudioTracks()[0];if(!t||t.readyState==='ended')throw Error('device');
   config.device=t.getSettings?.().deviceId||config.device;
   t.onended=()=>{if(token===serial)lost(tr('Ljudingången kopplades från.','Audio input disconnected.'))};
   source=ctx.createMediaStreamSource(s);
   filter=ctx.createBiquadFilter();filter.type='lowpass';filter.frequency.value=config.part==='sing'&&!probe?2700:12000;
   amp=ctx.createGain();amp.gain.value=times(config.gain||0);source.connect(amp);amp.connect(filter);
   if(setup){
    scope=ctx.createAnalyser();scope.fftSize=4096;scope.smoothingTimeConstant=.48;
    wave=new Float32Array(scope.fftSize);spectrum=new Float32Array(scope.frequencyBinCount);amp.connect(scope);
   }
   const onData=x=>{if(token===serial)handle(x,ctx,setup)};
   if(ctx.audioWorklet&&root.AudioWorkletNode){
    try{
     if(!modules.has(ctx))modules.set(ctx,ctx.audioWorklet.addModule('electric-guitar.js').then(()=>ctx.audioWorklet.addModule('leak-cancel.js')).then(()=>ctx.audioWorklet.addModule('mic-engine.js')));
     await modules.get(ctx);if(!valid())return false;
     reader=new AudioWorkletNode(ctx,'bb-mic7',{numberOfInputs:2,numberOfOutputs:1,outputChannelCount:[1],processorOptions:{part:probe?'drums':config.part,song:!setup}});
     reader.port.onmessage=e=>onData(e.data);
     reader.onprocessorerror=()=>{if(token===serial)lost(tr('Ljudanalysen avbröts.','Audio analysis stopped.'))};
    }catch{if(!valid())return false}
   }
   if(!reader){
    const feed=E.engine(ctx.sampleRate,probe?'drums':config.part,onData);
    reader=ctx.createScriptProcessor(1024,1,1);
    reader.onaudioprocess=e=>feed(e.inputBuffer.getChannelData(0),ctx.currentTime-e.inputBuffer.duration);
   }
   // What the game plays goes to the reader too, so that it can be told from the player.
   if(!setup&&reader.port)(heardSong=api.song?.())?.connect(reader,0,1);
   zero=ctx.createGain();zero.gain.value=0;filter.connect(reader);reader.connect(zero);zero.connect(ctx.destination);
   pending=false;
   if(setup){
    draw();
    navigator.mediaDevices.enumerateDevices?.().then(all=>{
     if(!valid())return;
     const list=all.filter(d=>d.kind==='audioinput'&&d.deviceId);
     $('miInput').replaceChildren(...list.map((d,i)=>new Option(d.label||'Input '+(i+1),d.deviceId,false,d.deviceId===config.device)));
     $('miInput').hidden=list.length<2;if(wireless()&&!probe)msg(tr('Bluetooth-mikrofon: musiken låter ofta sämre då. Välj gärna enhetens egen mikrofon och behåll hörlurarna.','Bluetooth microphone: the music often sounds worse then. Choose the microphone of the device and keep the headphones.'));
    }).catch(()=>{});
   }else $('miLockInfo').textContent=title();
   return true;
  }catch(e){
   if(token===serial)lost(e.name==='NotAllowedError'?tr('Tillåt mikrofonen och försök igen.','Allow microphone access and try again.'):e.message==='secure'?tr('Öppna via HTTPS eller lokal app.','Use HTTPS or the local app.'):tr('Kontrollera ljudingången och testa på nytt.','Check your audio input and try again.'));
   return false;
  }finally{if(token===serial&&pending){stop();if(setup)draw()}}
 }
 function lost(s){
  stop();
  if(wizard()){msg(s);draw();return}
  $('miLockInfo').textContent=s;
  if(game.on)api.pause(s);else if(game.mode==='res')api.returnSong();
 }
 function leave(){if(probe){clearInterval(probe.timer);probe=null}stop();draft=profile=null;waiting=[];document.body.classList.remove('miLock');syncLock()}
 function back(){leave();api.back()}
 function title(){return 'Mic/IN · '+label(lock())+' · '+(profile?.timing?tr('Tajming','Timing'):tr('Övning','Practice'))}
 function syncLock(){
  const p=lock();
  for(const b of $('partSeg').children){
   b.disabled=!!p&&b.dataset.p!==p;
   if(p){b.classList.toggle('sel',b.dataset.p===p);b.setAttribute('aria-pressed',String(b.dataset.p===p))}
  }
  for(const b of $('songWho').children)b.disabled=!!p&&b.dataset.who!=='solo';
  $('miLockInfo').hidden=!p;
  if(p){
   $('miLockInfo').textContent=title()+tr(' · Byt via startmenyn',' · Change at start');
   $('bPartHold').hidden=true;
  }
 }
 function background(){
  if(!profile&&!wizard()){old.background();return}
  if(!pending&&!reader&&!stream)return;
  if(game.on&&!game.paused)api.pause('');
  if(probe){clearInterval(probe.timer);probe=null}stop();if(wizard()){draw();msg(tr('Ljudtestet pausat.','Sound check paused.'))}
 }
 $('stMic').onclick=()=>{
  api.before();old.off();leave();api.wizard();reset(null);const last=[...$('miParts').children].find(b=>b.dataset.mi===kept.part);if(kept.delay)keepDelay(parseInt(kept.delay,10)||0);
  if(last){reset(kept.part);$('miListen').focus({preventScroll:true})}else $('miParts').firstElementChild.focus({preventScroll:true});
 };
 $('miParts').onclick=e=>{const p=e.target.closest('button')?.dataset.mi;if(p&&p!==draft?.part)reset(p)};
 $('miInput').onchange=()=>{reset(draft.part,$('miInput').value);listen(true)};
 $('miListen').onclick=()=>{if(probe){clearInterval(probe.timer);probe=null}listen(true)};$('miMeasure').onclick=()=>{if(probe){endProbe();msg()}else measure()};
 $('miView').onchange=()=>{kept.view=$('miView').value;save()};
 $('miGain').oninput=()=>gain(+$('miGain').value);$('miGainAuto').onclick=autoGain;
 $('miReset').onclick=()=>reset(draft.part,draft.device);
 $('miBack').onclick=back;
 $('miDone').onclick=()=>{if(finished)go()};
 $('miSkip').onclick=()=>{if(draft&&draft.part!=='drums')go()};
 function go(){
  if(!wizard()||!draft)return;
  kept.part=draft.part;kept.delay=$('miDelay').value;if(strings(draft.part))kept[draft.part]=$('miJudge').value;save();
  stop();profile={...draft,delay:parseInt($('miDelay').value,10)||0,timing:strings(draft.part)&&$('miJudge').value==='time',floor:floor(draft)};draft=null;
  document.body.classList.add('miLock');api.menu();
 }
 window.addEventListener('keydown',e=>{if(wizard()&&e.key==='Escape'){e.preventDefault();e.stopImmediatePropagation();back()}},true);
 document.addEventListener('visibilitychange',()=>{if(document.hidden)background()});
 window.addEventListener('pagehide',background);
 return {
  get lock(){return lock()},get title(){return title()},get valid(){return !profile||!!compatible()},
  get selected(){return profile?!!compatible():old.selected},get pending(){return pending||old.pending},
  get ready(){return profile?!!reader&&!!compatible():old.ready},get lag(){return profile?.part?(profile.delay+150)/1000:old.lag},
  prepare(){return profile?listen(false):old.prepare()},ports:old.ports,midi:old.midi,off:old.off,leavePreview:old.leavePreview,back,background,
  sync(){old.sync();syncLock()},
  // The extra delay of the sound's way in, in ms; with a value it is changed and remembered. null when Mic/IN is not in use.
  delay(ms){if(!profile)return null;if(ms!=null){profile.delay=Math.round(ms);keepDelay(profile.delay);kept.delay=profile.delay+' ms';save()}return profile.delay},
  screen(id){
   if(id==='start'&&profile)leave();
   if(id!=='micWiz'&&wizard()&&draft){stop();draft=null}
   if(profile){
    if(id==='hud'){aim=heard='';hud('');$('egHud').hidden=!game.electricRun;return}
    if(reader||pending)stop();
    syncLock();return;
   }
   old.screen(id);
  },
  /* Singing: the melody as bars in place of the lanes, for this run of the song. */
  sing(notes){voice=null;trail=[];smooth=root.BBSing?.follow();if(lock()!=='sing'||!root.BBSing)return false;view||=root.BBSing.view({canvas:$('miSing'),english:api.english});view.clear();
   const list=root.BBSing.bars(notes);voice={track:root.BBSing.track(list,root.BBSing.NEAR[api.diff()]??1.25)};for(const b of list)b.n.due=b.end+root.BBSing.AFTER;return true},
  get road(){return onRoad()},
  get singing(){return !!voice&&lock()==='sing'&&game.electricRun},
  guide(st,sv=st,text){
   if(!profile)return old.guide(st);
   if(voice&&lock()==='sing'){const T=voice.track;
    T.over(st-profile.delay/1000-.1,b=>{view.judged(b,T.list[T.list.indexOf(b)+1]);if(!b.n.st&&b.q>=0)api.sung(b.n,b.first==null?0:b.first-b.t,b.q)});
    if(onRoad())view.paintRoad(sv,T,trail,text,api.road);else view.paint(sv,T,trail,text);return}
   let wanted='';
   for(let i=game.next;i<game.notes.length;i++){
    const n=game.notes[i];if(n.t-st>2)break;
    if(n.st||n.demo||n.bomb||profile.timing)continue;
    if(lock()==='drums'){const all=[];for(let k=i;k<game.notes.length&&game.notes[k].t-n.t<=.03;k++){const m=game.notes[k];if(!m.st&&!m.bomb&&!m.demo)all.push(drumLabels()[drumId(m.ins)])}wanted=all.join(' + ');break}
    wanted=names[Math.round(n.p)%12];break;
   }
   if(aim!==wanted){aim=wanted;hud()}
   if(verdict&&performance.now()-said>600)hud('');
  }
 };
}
root.BBMic={attach,drumId,drumChart};
})(globalThis);
