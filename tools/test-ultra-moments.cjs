#!/usr/bin/env node
// The song seen and answered: 24 measured bands, quiet and lift found in the sound, and the performers' small moments that follow from it.
'use strict';
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),assert=require('node:assert');
const www=path.resolve(__dirname,'../app/src/main/assets/www'),c=vm.createContext({console,atob,performance});c.window=c;c.self=c;c.globalThis=c;
for(const f of ['three.min.js','ultra-performer.js','ultra-neon.js','ultra-band.js'])vm.runInContext(fs.readFileSync(path.join(www,f),'utf8'),c,{filename:f});
const T=c.THREE,P=c.BBUltraPerformer,N=c.BBUltraNeon,song=N.song,HZ=48000/2048;
{ // Listening. A bass tone lights the left of the wall, a treble tone the right; levels stay readable for soft masters.
  const spectrum=(level,only)=>{const b=new Uint8Array(1024);for(let i=1;i<1024;i++){const f=i*HZ;b[i]=only?(f>only[0]&&f<only[1]?level:0):Math.max(0,level*(1-.09*Math.log2(f/45)))}return b};
  const lit=()=>Array.from({length:N.BANDS},(_,i)=>N.shared.tSpec.value.image.data[i*4]);
  for(let i=0;i<30;i++)N.listen(spectrum(200,[50,110]),HZ,1/30,1);let l=lit();assert(l.slice(0,4).some(v=>v>200)&&l.slice(8).every(v=>!v),'bass '+l);
  for(let i=0;i<60;i++)N.listen(spectrum(200,[5000,9000]),HZ,1/30,2);l=lit();assert(l.slice(0,16).every(v=>v<5)&&l.slice(19,23).some(v=>v>200),'treble '+l);
  for(const loud of [230,120]){for(let i=0;i<300;i++)N.listen(spectrum(loud*(.9+.1*Math.sin(i))),HZ,1/30,'m'+loud);const m=Math.max(...lit());assert(m>150,'readable at '+loud+': '+m)}
  const run=(v,s)=>{let quiet=0,rise=0,n=0;for(let i=0;i<s*30;i++){N.listen(spectrum(v),HZ,1/30,3);n++;quiet+=song.quiet;rise+=song.rise}return {quiet:quiet/n,rise:rise/n}};
  let r=run(200,30);assert(!r.quiet&&!r.rise&&song.loud,'an even song is never quiet '+JSON.stringify(r));r=run(130,12);assert(r.quiet>.8,'a breakdown is heard '+JSON.stringify(r));r=run(205,8);assert(r.rise>.2&&r.rise<.6&&!song.quiet,'the return lifts once '+JSON.stringify(r));
  N.listen(null);assert(!song.live&&N.shared.uLive.value===0,'menus follow the beat');
}
{ // Choosing.
  const all={};for(const role of Object.keys(P.MOMENTS)){const s={live:true,quiet:true,loud:false,rise:false,seed:0},m=P.moments(role,()=>s);all[role]=new Set();
    const share=()=>{let n=0;for(s.seed=0;s.seed<12;s.seed++)for(let ph=0;ph<256;ph+=.5){const w=m(ph,true);if(w){n++;all[role].add(w);assert(ph>=8,'nothing in the first bars')}}return n/12/512};
    const quiet=share();s.quiet=false;s.loud=true;const loud=share();assert(quiet>loud*1.8&&loud<.25&&quiet<.9,role+' '+quiet+' '+loud);
    for(const w of [...P.MOMENTS[role].quiet,...P.MOMENTS[role].loud])assert(all[role].has(w),role+' '+w);
    s.seed=0;s.quiet=s.loud=false;if(P.MOMENTS[role].cheer){s.cheer=1000;m(20,true);s.cheer=1001;assert.equal(m(20.1,true),P.MOMENTS[role].cheer,'salutes a streak');assert.equal(m(25.2,true),null);s.cheer=1000;assert.equal(m(26,true),null,'a lost streak is met with nothing');s.cheer=2000;assert.equal(m(27,true),null,'nor is a new song')}
    s.rise=true;assert.equal(m(9,true),'rise');s.rise=false;s.live=false;assert.equal(m(9,true),null);s.live=true;assert.equal(m(9,false),null)}
}
// Playing. The moment is requested through the same song object the game fills in.
Object.assign(song,{live:true,quiet:true,loud:false,rise:false});let t=0;
const loc=(d,n)=>d.local(d.bones[n],new T.Vector3()),seen={},near={},since={};
const watch=(who,d,what,last,ph,limit)=>{for(const s of 'lr'){const h=loc(d,'hand_'+s),k=who+s;assert([h.x,h.y,h.z].every(Number.isFinite));if(last[k])assert(h.distanceTo(last[k])<limit,'no hand jumps: '+k+' '+what+' '+h.distanceTo(last[k]).toFixed(3)+' at '+ph);last[k]=h}
  (seen[who]||=new Set()).add(what);const L=loc(d,'hand_l'),R=loc(d,'hand_r'),H=loc(d,'head');
  // u: beats since this action began.
  if(since[who]?.what!==what)since[who]={what,ph};const u=ph-since[who].ph;// One big clap every other beat, on two and four. The hands meet, stay together for a moment, and then open wide.
  if(what==='clap'&&u>3){const x=((ph-1)%2+2)%2,D=L.distanceTo(R);if(x<.01||x>1.99){assert(D<(who==='singer'?.24:2*P.palm(d)+.018)&&L.y>H.y&&R.y>H.y,who+' claps over the head on the beat '+D+' '+(L.y-H.y));near.clap=(near.clap||0)+1;near[who]=D;
      // Flat against each other: straight fingers in one line with the palm, both palms upright and face to face, as far apart as a hand is thick.
      const way=(q,a,b)=>loc(d,b+'_'+q).sub(loc(d,a+'_'+q)).normalize(),off=(a,b)=>a.angleTo(b)*57.3,across=q=>way(q,'pinky_01','index_01').cross(way(q,'hand','middle_01')).normalize();for(const q of who==='singer'?'l':'lr')for(const f of ['index','middle','ring','pinky'])assert(off(way(q,f+'_01',f+'_02'),way(q,f+'_02',f+'_03'))<4&&off(way(q,'middle_01','middle_03'),way(q,f+'_01',f+'_03'))<12,who+' straight fingers '+f);
      const face=off(across('l'),across('r'));assert(Math.min(face,180-face)<14,who+' palms face to face '+face);if(who!=='singer')assert(off(way('l','middle_01','middle_03'),way('r','middle_01','middle_03'))<14&&D<.075,who+' palm on palm '+D)}else if(x<.30&&near[who]){assert(Math.abs(D-near[who])<(who==='singer'?.03:.02)&&(who==='singer'||x<.06||D<2*P.palm(d)+.012),who+' holds the hands together '+D+' '+near[who]);near.held=(near.held||0)+1}else near[who]=0}
  // The guitarists point out over the audience: a long arm, forward and a little up, so that it shows from the hall.
  if(what==='point'&&u>2&&u<5&&['guitarist','bassist'].includes(who)){const U=loc(d,'upperarm_r'),e=R.clone().sub(U),F=d.local(d.bones.index_03_r,new T.Vector3()).sub(R).normalize();assert(e.length()>.40&&e.z>.22&&e.y>0&&e.y<.35,who+' reaches out '+e.toArray().map(x=>x.toFixed(2)));assert(F.z>.55&&F.y>.1,who+' finger '+F.z+' '+F.y);near.point=(near.point||0)+1}
  // The singer claps against the hand that holds the microphone.
  if(what==='clap'&&u>3&&Math.abs(((ph-1)%2+2)%2-1)<.01)assert(L.distanceTo(R)>.50,'hands part between claps '+L.distanceTo(R));
  if(what==='adjust'&&u>3)assert(L.distanceTo(H)<.30&&R.distanceTo(H)<.30,'both hands at the headphones '+L.distanceTo(H)+' '+R.distanceTo(H));
  if(what==='hair'&&u>1.4&&u<3.4){const h=who==='singer'?L:R;assert(h.distanceTo(H)<.32,who+' reaches the hair '+h.distanceTo(H))}};
for(const id of ['neon','ibiza','metal']){vm.runInContext(fs.readFileSync(path.join(www,`graphics/ultra-performer-${id}-lite.js`),'utf8'),c);const d=P.create(id),a=P.djAct(d,N.GEAR),last={};
  for(let i=0;i<32*160;i++){const ph=i/32;t+=1/64;song.quiet=ph%64<32;song.loud=!song.quiet;song.rise=ph%64>=32&&ph%64<36;a.tick(ph,.6,t,true);watch(id,d,a.current,last,ph,.12)}
  for(const w of ['adjust','clap','point','lift'])assert(seen[id].has(w),id+' '+w)}
for(const id of [...N.BAND,'vocalist'])vm.runInContext(fs.readFileSync(path.join(www,`graphics/ultra-performer-${id}-lite.js`),'utf8'),c);
const b=c.BBUltraBand.create({kit:N.kit,screen:N.screen,theme:N.THEMES.metal,light:N.STAGE_LIGHT.metal}),names=['singer','guitarist','drummer','bassist'],last={};c.BBVocals={stage:{mic:false,since:9,left:9,voice:false}};let back=0;
for(let i=0;i<32*320;i++){const ph=i/32;t+=1/64;song.quiet=ph%64<40;song.loud=!song.quiet;song.rise=ph%64>=40&&ph%64<44;b.tick(ph,.6,t,true);names.forEach((n,k)=>watch(n,b.players[n],b.acts[k].current,last,ph,.22));
  // While the music lifts everybody is back at the instrument.
  if(ph%64>42&&ph%64<44){const g=b.gtr.position;assert(loc(b.players.bassist,'hand_r').distanceTo(b.low.position)<.40);assert(b.acts[1].current==='wind'||loc(b.players.guitarist,'hand_r').distanceTo(g)<.34);back++}
  if(b.acts[2].current==='click'&&ph-since.drummer.ph>2&&ph%1===0)assert(b.acts[2].tips.l.distanceTo(b.acts[2].tips.r)<.03,'sticks meet on the beat')}
for(const [n,l] of Object.entries({singer:['clap','hair','cheer','fist','horns','bang','jump','hop','skip','ahead'],guitarist:['clap','hair','look','horns','point','bang'],bassist:['clap','hair','look','horns','point','bang'],drummer:['click','aim']}))for(const w of l)assert(seen[n].has(w),n+' '+w);
assert(near.point>40,'points '+near.point);assert(near.clap>30&&near.held>200&&back>50,'claps '+near.clap+' '+near.held);
P.LOT.splice(0,9,'jump');
{ // On the drop the singer jumps with a winding arm; the masked one stays on the floor with a fist, the horns or an arm ahead. Both point straight at the audience, and swap places without leaving the microphone behind.
  c.BBVocals.stage={mic:false,since:9,left:9,voice:false};assert.deepEqual([...N.band('vocalist')],['vocalist','guitarist','bassist','drummer']);assert.equal(N.band('x')[0],'singer');const was=b.players.singer;
  for(const who of ['singer','vocalist']){b.front(who);const d=b.players.singer;assert.equal(d.mesh.name,'ultra-performer-'+who);assert(b.mic.parent===d.group&&d.group.parent.visible);let top=0,turn=0,old=null,prev=null,step=0;Object.assign(song,{live:true,quiet:false,loud:true,rise:false,build:0,next:99});
    for(let i=0;i<32*20;i++){const ph=8+i/32;t+=1/64;song.since=ph<16?99:(ph-16)/2;b.tick(ph,.8,t,true);const h=loc(d,'hand_l');if(prev&&i>64)step=Math.max(step,h.distanceTo(prev));prev=h.clone();if(who==='vocalist'){assert(!P.JUMPS.includes(b.acts[0].current)&&d.group.position.y<.02&&!(d.air>0),'the masked one never jumps: '+b.acts[0].current+' '+d.group.position.y);if(ph>=18.5&&ph<=24)assert(['fist','horns','ahead'].includes(b.acts[0].current),b.acts[0].current);continue}if(ph<18.5||ph>24)continue;assert.equal(b.acts[0].current,'jump');top=Math.max(top,d.group.position.y);
      const y=h.y-d.group.position.y-1.60*d.info.upperarm_l.head.y/1.475,an=Math.atan2(y,h.x-.40);if(old!==null){let q=an-old;q-=Math.round(q/(2*Math.PI))*2*Math.PI;turn+=q}old=an}
    assert(step<.16,who+' smoothly '+step);assert(loc(d,'hand_r').distanceTo(b.mic.position)<.30,'keeps the microphone');
    if(who==='vocalist'){for(const v of [null,{mic:false,since:9,left:9,voice:false},{mic:true,since:9,left:9,voice:true}]){c.BBVocals.stage=v;for(let i=0;i<30*140;i++){t+=1/30;song.since=(i/15)%64/2;b.tick(40+i/15,.8,t,true);assert(!P.JUMPS.includes(b.acts[0].current)&&!(d.air>0)&&d.group.position.y<.02,'never in a whole song')}}c.BBVocals.stage={mic:false,since:9,left:9,voice:false};continue}
    assert(top>.07&&top<.16,who+' leaves the floor '+top);assert(Math.abs(turn)>7*2*Math.PI&&Math.abs(turn)<9*2*Math.PI,who+' winds the arm '+turn)}
  assert(!was.group.parent.visible,'one singer at a time');b.front('singer');assert(b.players.singer===was);song.since=99}
{ // The menu loop has no vocals: the singer moves, makes the horns, raises a hand and headbangs, but never mouths a word.
  c.BBVocals.stage={mic:false,voice:false,since:99,left:99,hush:true};song.live=false;const did=new Set(),d=b.players.singer;
  for(let i=0;i<32*140;i++){const ph=i/32;t+=1/64;b.tick(ph,.36,t,true);did.add(b.acts[0].current);if(i>64)assert(d.mood.jaw<.01&&d.mood.sing<.01,'mouth closed in '+b.acts[0].current)}
  for(const w of ['horns','bang','fist'])assert(did.has(w),'menu: '+w);assert(!['verse','scream','point','raise'].some(w=>did.has(w)),'no singing pose in the menu')}
{ // Stage light on the skin: it changes with the beat, differs between places on stage, moves softly, and the total stays readable.
  let low=9,high=0,apart=0;for(let ph=0;ph<64;ph+=.25){const w=P.washAt(ph,0),o=P.washAt(ph,1.28),sum=w.key+.36*(w.a+w.b)/1.17;assert(Math.abs(sum-1)<1e-9&&w.key>.6);low=Math.min(low,w.a);high=Math.max(high,w.a);apart=Math.max(apart,Math.abs(w.a-o.a))}assert(high-low>.6&&apart>.3);
  const d=b.players.guitarist,u=d.material.uniforms;let last=null,span=[9,0];for(let i=0;i<30*60;i++){const ph=i/15;t+=1/30;P.light('metal',[[1,.2,.1],[.5,.6,1]],ph,.7,t,true);d.express(t,{});const k=u.washA.value.length();if(last!==null&&i>5)assert(Math.abs(k-last)<.12,'no flash '+Math.abs(k-last));last=k;if(i>60){span[0]=Math.min(span[0],k);span[1]=Math.max(span[1],k)}}assert(span[1]>span[0]*1.8,'the light really shifts '+span)}
{ // The light on everybody swells with the lamps above: on the beat, clearly but never as a flash, and it rests when the music does.
  const d=b.players.singer,u=d.material.uniforms,by=[];let last=null,step=0;N.rig.gain=1;for(let i=0;i<30*24;i++){const ph=i/15;t+=1/30;P.light('metal',[[1,.2,.1],[.5,.6,1]],ph,.8,t,true);d.express(t,{});const v=u.pump.value;if(i>90){(by[i%15]||=[]).push(v);if(last!==null)step=Math.max(step,Math.abs(v-last))}last=v}
  const m=by.map(x=>x.reduce((a,c)=>a+c)/x.length),top=Math.max(...m),low=Math.min(...m);assert(m[0]===top,'brightest on the beat');assert(top/low>1.3&&top/low<1.8,'swells '+top/low);assert(top<1.35&&low>.7&&step<.14,'no flash '+step);
  N.rig.gain=.5;P.light('metal',[[1,.2,.1],[.5,.6,1]],0,.8,t,true);d.express(t,{});assert(u.pump.value<top-.1,'dims with the lamps');N.rig.gain=1;
  for(let i=0;i<90;i++){t+=1/30;P.light('metal',[[1,.2,.1],[.5,.6,1]],0,.2,t,false);d.express(t,{})}assert(Math.abs(u.pump.value-1)<.01,'steady without music')}
{ // Three kinds of jump, one gravity: whatever the tempo a flight is short, quick off the floor, slow at the top and quick down again.
  // hop: on the spot, both hands thrown up. skip: from side to side with the feet together. All of them start and end on the floor.
  for(const bpm of [52,76,100,124,150,176]){const T=60/bpm;let air=0,top=0,last=null,speed=null;for(let i=0;i<4000;i++){const h=P.hop(i/4000,T).y;if(h>0)air+=T/4000;top=Math.max(top,h);if(last!==null){const v=(h-last)/(T/4000);if(speed!==null)assert(Math.abs(v-speed)<.05,'no kick at '+bpm);if(speed!==null&&h>.004&&last>.004)assert(Math.abs((v-speed)/(T/4000)+9.81)<.4,'falls as things fall at '+bpm);speed=v}last=h}
    assert(air<=.375&&air>.18&&air<.70*T,'time in the air at '+bpm+': '+air);assert(top>.04&&top<.18,'height at '+bpm+': '+top)}
  c.BBVocals.stage={mic:false,since:9,left:9,voice:false};Object.assign(song,{live:true,quiet:false,loud:true,rise:false,build:0,next:99});
  const make={singer:()=>{const b=c.BBUltraBand.create({kit:N.kit,screen:N.screen,theme:N.THEMES.metal,light:N.STAGE_LIGHT.metal});return {d:b.players.singer,a:b.acts[0],tick:(...x)=>b.tick(...x)}},neon:()=>{const d=P.create('neon'),a=P.djAct(d,N.GEAR);return {d,a,tick:(...x)=>a.tick(...x)}}};
  for(const kind of ['hop','skip'])for(const who in make){P.LOT.splice(0,9,kind);const {d,a,tick}=make[who]();let x=[9,-9],y={l:[9,-9],r:[9,-9]},near=9,t=0;
    for(let i=0;i<32*22;i++){const ph=8+i/32;t+=1/64;song.since=ph<16?99:(ph-16)/2;tick(ph,.8,t,true);if(ph<18.5||ph>24)continue;assert.equal(a.current,kind);x=[Math.min(x[0],d.group.position.x),Math.max(x[1],d.group.position.x)];for(const q of 'lr'){const h=loc(d,'hand_'+q).y;y[q]=[Math.min(y[q][0],h),Math.max(y[q][1],h)]}if(d.feet)near=Math.min(near,Math.abs(d.feet.l.x-d.feet.r.x))}
    const wide=x[1]-x[0];assert(kind==='skip'?wide>.20&&wide<.34:wide<.10,`${who} ${kind} sideways ${wide}`);for(const q of 'lr')assert(y[q][1]-y[q][0]>.28,`${who} ${kind}: arm ${q} is thrown up ${y[q]}`);if(kind==='skip'&&d.feet)assert(near<.20,'feet together '+near);
    // The song stops in the middle of a jump: nobody is left hanging.
    for(let i=0;i<64*2;i++){t+=1/64;tick(24.4,.3,t,false)}assert(Math.abs(d.group.position.y)<.06&&Math.abs(d.leap?.shift||0)<1e-6&&!(d.air>0),who+' lands and stands '+d.group.position.y)}
  P.LOT.splice(0,9,'jump');song.since=99}
{ // The drop. The DJ jumps and winds one arm, three turns in two beats; the lamps gather before it and open on it; nothing of it without a song.
  Object.assign(song,{live:true,quiet:false,loud:true,rise:false,build:0,since:99,next:99});
  for(const id of ['neon','ibiza','metal']){const d=P.create(id),a=P.djAct(d,N.GEAR);let top=0,low=9,turn=0,old=null,prev=null,step=0,t=0;
    for(let i=0;i<32*24;i++){const ph=8+i/32;t+=1/64;song.since=ph<16?99:(ph-16)/2;a.tick(ph,.7,t,true);if(ph<17.5||ph>23)continue;
      assert.equal(a.current,'jump');const y=d.group.position.y,h=loc(d,'hand_r');top=Math.max(top,y);low=Math.min(low,y);if(prev)step=Math.max(step,h.distanceTo(prev));prev=h.clone();
      const an=Math.atan2(h.y-1.66,h.x+.38);if(old!==null){let q=an-old;q-=Math.round(q/(2*Math.PI))*2*Math.PI;turn+=q}old=an}
    assert(top>.08&&top<.16&&low<.01,id+' leaves the floor and lands '+top+' '+low);assert(Math.abs(turn)>7*2*Math.PI&&Math.abs(turn)<9.5*2*Math.PI,id+' winds the arm '+turn);assert(step<.12,id+' smoothly '+step);
    for(let i=0;i<32*12;i++){t+=1/64;song.since=99;a.tick(32+i/32,.7,t,true)}assert(Math.abs(d.group.position.y)<.03&&a.current!=='jump',id+' stands again')}
  const f={u:.8,i:1},w=o=>N.cue(f,20,{since:99,build:0,quiet:false,...o});assert.equal(w({}),null);assert(w({quiet:true}).gain<1);assert(Math.sign(w({build:1}).roll)<0&&w({since:0}).gain>1.5&&w({since:0}).roll>.6);
  Object.assign(song,{live:true});N.follow({quiet:false,loud:true,level:1,since:1,next:9,build:0});assert(song.rise&&song.loud);N.follow(null);assert.deepEqual([song.build,song.since,song.next,song.power],[0,99,99,1]);
}
console.log('PASS moments:',near.clap,'claps on the beat,',Object.values(seen).reduce((n,s)=>n+s.size,0),'different actions');
