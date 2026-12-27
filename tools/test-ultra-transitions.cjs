#!/usr/bin/env node
// Looks for motion that a body would not make, in every action of every performer and in every change between two actions.
//   node tools/test-ultra-transitions.cjs [--report] [--only NAME]
// jerk: the largest change of speed of a hand, elbow, head or knee within 1/30 s (m/s). turn: how fast a hand turns (degrees a second).
// wrist: the largest angle between forearm and hand (degrees), and for how long it is more than a wrist can do.
'use strict';
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),assert=require('node:assert/strict');
const www=path.resolve(__dirname,'../app/src/main/assets/www'),c=vm.createContext({console,atob,performance});c.window=c;c.self=c;c.globalThis=c;
const load=f=>vm.runInContext(fs.readFileSync(path.join(www,f),'utf8'),c,{filename:f});['three.min.js','ultra-performer.js','ultra-neon.js','ultra-band.js'].forEach(load);
const T=c.THREE,N=c.BBUltraNeon,P=c.BBUltraPerformer,song=N.song,report=process.argv.includes('--report'),only=process.argv[process.argv.indexOf('--only')+1],pick=process.argv.includes('--only'),FPS=60,out={};
const V=()=>new T.Vector3(),PARTS=['hand_l','hand_r','lowerarm_l','lowerarm_r','head','calf_l','calf_r'];
/* The song: quiet, a lift, loud, a drop, singing and not, and at the end a stop. */
function scene(ph,i){const u=ph%96;Object.assign(song,{live:true,quiet:u<40,loud:u>=48,rise:u>=40&&u<44,since:u>=64&&u<96?(u-64)/2:99,next:u>=56&&u<64?(64-u)/2:99,build:u>=56&&u<64?(u-56)/8:0,seed:Math.floor(ph/192),cheer:Math.floor(ph/70)});
  const s=ph%32,on=s<14;c.BBVocals={stage:{mic:on,voice:on&&s%4<3,since:on?0:(s-14)/2,left:on?(14-s)/2:(32-s)/2}}}
function watch(name,d,act,m){const now={},q=new T.Quaternion();for(const n of PARTS)now[n]=d.local(d.bones[n],V()).add(d.group.position);
  const what=act.current,L=m.last;if(m.what!==what){m.from=m.what;m.what=what;m.at=0}m.at+=1/FPS;const tag=(m.from&&m.at<1.2?m.from+' > ':'')+what;
  const note=(kind,part,v)=>{const k=kind+' '+part,o=m.worst[k];if(!o||v>o.v)m.worst[k]={v,tag,t:m.t};const list=(m.all[kind]||={}),z=tag;if(!list[z]||v>list[z].v)list[z]={v,part,t:m.t}};
  m.t+=1/FPS;m.hist.push(now);if(m.hist.length>5)m.hist.shift();
  if(m.hist.length===5&&m.t>2)for(const n of PARTS){const h=m.hist,a=h[2][n].clone().sub(h[0][n]).multiplyScalar(FPS/2),b=h[4][n].clone().sub(h[2][n]).multiplyScalar(FPS/2);note('jerk',n,b.sub(a).length())}
  for(const s of 'lr'){const Q=d.worldQ(d.bones['hand_'+s],q).clone(),f=now['hand_'+s].clone().sub(now['lowerarm_'+s]).normalize(),h=d.local(d.bones['middle_01_'+s],V()).add(d.group.position).sub(now['hand_'+s]).normalize();
    if(m.t>2){if(m['q'+s])note('turn','hand_'+s,Q.angleTo(m['q'+s])*57.3*FPS);const w=f.angleTo(h)*57.3;note('wrist','hand_'+s,w);if(w>78)m.bent[tag+' '+s]=(m.bent[tag+' '+s]||0)+1/FPS}m['q'+s]=Q}}
const crewed=['singer','vocalist'].includes(only);const fresh=()=>({worst:{},all:{},hist:[],bent:{},t:0,at:0});
const BEATS=only==='band'||crewed?512:768,BPM=124,step=BPM/60/FPS;
const dj=id=>{load(`graphics/ultra-performer-${id}-lite.js`);const d=P.create(id),a=P.djAct(d,N.GEAR),m=fresh();a.voice.mic=new T.Object3D();a.voice.chance=.6;for(let i=0,ph=0;ph<BEATS;i++,ph+=step){scene(ph,i);const on=ph<BEATS-8;a.tick(ph,song.quiet?.3:.85,i/FPS,on);watch(id,d,a,m)}out['dj '+id]=m};
for(const id of ['neon','ibiza','metal'])if(!pick||only===id)dj(id);
const crew=[...N.BAND,'vocalist'];if(!pick||crew.includes(only)||only==='band'){for(const id of crew)load(`graphics/ultra-performer-${id}-lite.js`);
  for(const lead of N.LEADS){const b=c.BBUltraBand.create({kit:N.kit,screen:N.screen,theme:N.THEMES.metal,light:N.STAGE_LIGHT.metal,lead}),names=['singer','guitarist','drummer','bassist'],m=names.map(fresh);
    for(let i=0,ph=0;ph<BEATS;i++,ph+=step){scene(ph,i);b.tick(ph,song.quiet?.3:.85,i/FPS,ph<BEATS-8);names.forEach((n,k)=>watch(n,b.players[n],b.acts[k],m[k]))}
    names.forEach((n,k)=>{if(k===0||lead===N.LEADS[0])out[k===0?lead:n]=m[k]})}}
if(!pick||only==='percussion'){load('graphics/ultra-performer-percussion-lite.js');const B=c.BBUltraBand;if(B.percussion){const r=B.percussion({kit:N.kit,theme:N.THEMES.cala,light:N.STAGE_LIGHT.ibiza}),d=r.d||r.player||Object.values(r.players||{})[0],a=r.act||r,m=fresh();if(d){for(let i=0,ph=0;ph<BEATS;i++,ph+=step){scene(ph,i);r.tick(ph,song.quiet?.3:.85,i/FPS,ph<BEATS-8);watch('percussion',d,a,m)}out.percussion=m}else console.log('percussion',Object.keys(r))}}
for(const [n,m] of Object.entries(out)){console.log('== '+n);for(const kind of ['jerk','turn','wrist'])console.log('  '+kind.padEnd(6),Object.entries(m.all[kind]).sort((a,b)=>b[1].v-a[1].v).slice(0,report?9:3).map(([k,x])=>`${x.v.toFixed(kind==='jerk'?2:0)} ${x.part} ${k} @${x.t.toFixed(2)}`).join(' | '));
  const bent=Object.entries(m.bent).filter(x=>x[1]>.3).sort((a,b)=>b[1]-a[1]).slice(0,6);if(bent.length)console.log('  bent  ',bent.map(([k,s])=>k+' '+s.toFixed(1)+' s').join(' | '))}

// Limits a body keeps. Before this test hands spun at 3600 degrees a second, a wrist stayed folded for twenty seconds and an elbow jumped 25 m/s.
for(const [n,m] of Object.entries(out)){const top=k=>Object.entries(m.all[k]).sort((a,b)=>b[1].v-a[1].v)[0],J=top('jerk'),U=top('turn');
  assert(J[1].v<6.5,`${n}: speed changes too suddenly, ${J[0]} ${J[1].part} ${J[1].v}`);assert(U[1].v<760,`${n}: the hand spins, ${U[0]} ${U[1].v}`);for(const [k,x] of Object.entries(m.bent))assert(x<1.2,`${n}: folded wrist, ${k} ${x}`)}
if(!pick){
  const still=()=>Object.assign(song,{live:true,quiet:false,loud:false,rise:false,since:99,next:99,build:0,seed:3,cheer:0,notes:null,drums:null}),at=(d,n)=>d.local(d.bones[n],V()).add(d.group.position);
  for(const id of ['neon','ibiza','metal']){still();c.BBVocals={stage:null};const d=P.create(id),a=P.djAct(d,N.GEAR),mic=a.voice.mic=new T.Object3D();mic.visible=false;a.voice.chance=0;let ph=0,t=0,flat=0,sung=0,shown=0,was=false;const go=(to,f)=>{while(ph<to){ph+=step;t+=1/FPS;a.tick(ph,.8,t,true);f()}};
    // The hand on a platter lies flat: knuckles, fingertips and wrist at nearly the same height, just above the metal.
    go(64,()=>{const q=a.current==='fader'?'l':a.current==='eq'||a.current==='cue'?'r':null;if(!q||a.desk.gap[q]>.004||ph%8<5)return;const y=['hand_','middle_01_','index_03_','ring_03_'].map(n=>at(d,n+q).y);assert(Math.max(...y)-Math.min(...y)<.045&&y[0]<N.GEAR.table+.175,id+' flat hand in '+a.current+' '+y);flat++});assert(flat>60);
    // The microphone comes from below the edge of the table, goes to the lips, and goes back below it.
    a.voice.chance=2;go(104,()=>{if(mic.visible!==was){assert(mic.position.y+d.group.position.y<N.GEAR.table+.05&&mic.position.z<.30,id+' microphone changes hands out of sight '+mic.position.toArray());shown++;was=mic.visible}if(a.current==='sing'){a.voice.chance=0;if(d.mood.sing>.08)sung++;const m=at(d,'head');if(ph>78&&ph<80)assert(mic.position.distanceTo(d.local(d.bones.head,V()))<.24,'at the lips '+m.y)}});
    assert.equal(shown,2,id+' takes it and puts it back');assert(sung>60,id+' sings');
    // Only to a voice, when the voice is known; and never in a menu.
    c.BBVocals={stage:{mic:false,voice:false,since:9,left:9}};a.voice.chance=2;a.voice.last=-99;go(140,()=>assert(a.current!=='sing'&&!mic.visible));song.live=false;c.BBVocals={stage:null};go(170,()=>assert(a.current!=='sing'&&!mic.visible));a.voice.chance=0}
  const b=c.BBUltraBand.create({kit:N.kit,screen:N.screen,theme:N.THEMES.metal,light:N.STAGE_LIGHT.metal}),D=b.acts[2],B=b.acts[3];let ph=0,t=0;const go=(to,f)=>{while(ph<to){ph+=step;t+=1/FPS;b.tick(ph,.6,t,true);f()}};
  // The drummer is the player: sticks meet overhead only in a pause, and they are back before the next note.
  still();c.BBVocals={stage:null};const notes=song.notes=[];for(let k=0;k<12;k++)for(let i=0;i<32;i++)notes.push(k*24+i/2);song.quiet=true;let clicks=0,gaps=new Set();
  go(288,()=>{const i=notes.findIndex(x=>x>=ph),near=Math.min(notes[i]-ph,i?ph-notes[i-1]:9),up=Math.min(D.tips.l.y,D.tips.r.y);if(D.current==='click'){clicks++;gaps.add(Math.floor(ph/24))}if(near<.10)assert(up<1.55&&D.current!=='click','sticks are on the drums when a note comes, beat '+ph.toFixed(2)+' '+up)});assert(gaps.size>=5&&gaps.size<12,'sometimes, not always '+gaps.size);
  // The bassist lets go in quiet parts: the bass hangs neck down and is caught again.
  song.notes=null;const list=P.MOMENTS.bassist,old=[list.quiet,list.all];list.quiet=['clap'];list.all=1;let low=9,play=9;const neck=()=>new T.Vector3(1,0,0).applyQuaternion(b.low.quaternion).y;go(312,()=>{if(B.current==='clap')low=Math.min(low,neck())});song.quiet=false;[list.quiet,list.all]=old;go(340,()=>{if(ph>322)play=Math.min(play,neck())});assert(low<-.55&&play>.05,'neck down while clapping, up while playing '+low+' '+play);
}
console.log('PASS: every change between two actions is one a body can make');
