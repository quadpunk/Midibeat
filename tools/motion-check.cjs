#!/usr/bin/env node
// Run from the project root. Preview mode uses the same song, actors and clock as the numerical checks.
'use strict';
// node tools/motion-check.cjs all ../original [cpu|rates|counts|detail|steady]
const fs=require('node:fs'),path=require('node:path'),{spawn}=require('node:child_process');
const root=path.resolve(__dirname,'..'),www=dir=>path.resolve(dir,'app/src/main/assets/www');
const ids=['drummer','guitarist','bassist','singer','vocalist','synth','neon','ibiza','percussion'];
function data(dir,id,lite){
 const here=www(dir),read=f=>fs.readFileSync(path.join(here,f+'.js'),'utf8'),solo=['neon','ibiza','percussion'].includes(id);
 return [read('ultra-performer'),read('ultra-neon'),read('ultra-band'),...(solo?[id]:[id==='vocalist'?id:'singer','guitarist','bassist','drummer']).map(n=>read('graphics/ultra-performer-'+n+(lite?'-lite':'')))];
}
function rig(T,id,src,probe=false,calm=false,meter){
 // Expose the original DJ's flight height for measurement only. Rendering uses the untouched source.
 if(probe)src[0]=src[0].replace('const air=Math.max(0,leap),land=','const air=d.air=Math.max(0,leap),land=');
 const C={THREE:T,BBVocals:{stage:{}}};
 if(meter)C.Meter=meter;
 if(calm)C.matchMedia=()=>({matches:true});
 for(const js of src)new Function('globalThis','module',js)(C);
 const N=C.BBUltraNeon,B=C.BBUltraBand,P=C.BBUltraPerformer,dj=id==='neon'||id==='ibiza',dr=id==='drummer',solo=dj||id==='percussion',pop=id==='synth',lead=id==='vocalist'?id:'singer',role=pop?'guitarist':id===lead?'singer':id;
 P.restyle(0);const s=new T.Scene(),style=pop?'park':solo?id==='neon'?id:'ibiza':'metal',opts={kit:N.kit,theme:N.THEMES[style==='ibiza'?'cala':style],light:N.STAGE_LIGHT[style],lead,era:pop?'pop':null};
 let d,a,b,desk;
 if(dj){d=P.create(id,opts.light);a=P.djAct(d,N.GEAR);s.add(d.group);desk=N.booth(s,opts.theme);a.voice.mic=B.microphone(N.kit,opts.theme);d.group.add(a.voice.mic)}
 else if(solo){b=B.percussion(opts);d=b.d;a=b.act;s.add(b.group)}
 else {b=B.create(opts);s.add(b.group);d=b.players[role];a=b.acts[['singer','guitarist','drummer','bassist'].indexOf(role)];
  for(const p of Object.values(b.players))if(p!==d)p.group.parent.visible=false;
  b.group.getObjectByName('ultra-drums').visible=dr;
  b.group.getObjectByName('ultra-footing').visible=false;
 }
 const song=N.song,v=C.BBVocals.stage;
 function score(p){
  const u=p%64,build=u>=20&&u<32?(u-20)/12:0;
  Object.assign(song,{live:true,seed:1,quiet:u<16,loud:u>=32,rise:u>=32&&u<36,since:u<32?99:(u-32)/2,next:u<32?(32-u)/2:99,build,cheer:0});
  const on=u<6||u>=42;Object.assign(v,{mic:on,voice:on&&p%4<3.6,since:on?0:(u-6)*.5,left:on?8:(42-u)*.5,breath:on?99:(42-u)*.5});
  return u<16?.24+.04*Math.sin(p):u<32?.33+build*.59:u<40?.99:.79+.11*Math.cos(.42*p)
 }
 const tick=(p,t,on=true)=>{const e=score(p);(dj?a:b).tick(p,e,t,on);if(desk)desk.sync(a.desk)};
 return {d,a,b,s,tick,score,N,P,B,C,dj,dr,solo,pop,id}
}
async function preview(){
 const [,,mode,id,dir,ref]=process.argv;
 if(!ids.includes(id)||!dir||!ref)throw Error('Use --strips or --video, actor, output folder, original project root');
 fs.mkdirSync(dir,{recursive:true});
 const video=mode==='--video',profile=video&&id==='drummer'&&process.argv[6]==='--profile',
  W=profile?512:video?320:232,H=profile?432:video?400:308,frames=profile?240:video?960:12,out=path.resolve(dir,id+(profile?'-profile':''));
 const {chromium}=require('playwright'),browser=await chromium.launch({executablePath:process.env.BB_CHROMIUM||(fs.existsSync('/usr/bin/chromium')?'/usr/bin/chromium':undefined),env:{...process.env,LP_NUM_THREADS:'2'},args:['--ignore-gpu-blocklist','--use-gl=angle','--use-angle='+(process.env.BB_ANGLE||'swiftshader'),'--enable-unsafe-swiftshader','--no-sandbox']});
 try{
 const page=await browser.newPage();page.on('pageerror',console.error);
 await page.addScriptTag({path:path.join(www(root),'three.min.js')});
 await page.evaluate(async({init,id,W,H,video,profile})=>{
  const T=THREE,R=new T.WebGLRenderer({antialias:!video,preserveDrawingBuffer:true});R.setSize(W,H);R.outputEncoding=T.sRGBEncoding;
  const cv=document.createElement('canvas'),g=cv.getContext('2d');cv.width=W*(video?2:6);cv.height=(H+26)*(video?1:4);
  const make=eval('('+init+')'),actors=[];
  window.add=async src=>{
   const r=make(T,id,src),{d,s,dr,dj}=r;actors.push(r);await d.ready;
   s.background=new T.Color(0x232938);
   const at=d.group.parent.getWorldPosition(new T.Vector3());at.y+=profile?1.01:dr?.85:dj?1.32:1.04;at.z+=profile?.27:dr?.37:dj?.24:.08;
   const cam=new T.PerspectiveCamera(26,W/H,.05,30);
   r.render=(side,x,y,ph,i)=>{
    const a=profile?1.43:side?1.48:video?.38:.035,h=profile?.101:dr?.40:dj?.27:.115,rad=(profile?1.46:dr?2.59:dj?2.08:2.52)/.462;
    cam.position.set(Math.sin(a)*Math.cos(h),Math.sin(h),Math.cos(a)*Math.cos(h)).multiplyScalar(rad).add(at);cam.lookAt(at);R.render(s,cam);
    g.drawImage(R.domElement,x,y);g.fillStyle='#111725';g.fillRect(x,y+H,W,26);
    g.font='bold 13px sans-serif';g.fillStyle=i?'#76efd3':'#e4e6f4';g.fillText(i?'AFTER':'BEFORE',x+9,y+H+18);
    g.fillStyle='#e4e6f4';g.textAlign='right';g.fillText((video?(ph<16?'Quiet':ph<32?'Build':ph<40?'Drop':'Groove')+'   ':'')+ph.toFixed(2),x+W-8,y+H+18);g.textAlign='left';
   };
  };
  window.draw=n=>{
   if(profile){
    if(n===0)for(let k=0;k<360;k++)for(const r of actors)r.tick(k/15,k/30);
    n+=360
   }
   for(let i=0;i<2;i++){actors[i].tick(n/15,n/30);actors[i].render(false,i*W,0,n/15,i)}
   return cv.toDataURL('image/jpeg',.94).split(',')[1]
  };
  let at=0;
  window.strip=start=>{
   for(;at<start*30;at++)for(const r of actors)r.tick(at/30,at/60);
   const other=document.createElement('canvas');other.width=cv.width;other.height=cv.height;
   for(let n=0;n<60;n++,at++){
    const ph=at/30,j=n/5;
    actors.forEach((r,i)=>{
     r.tick(ph,ph/2);if(n%5)return;
     const x=(j%3*2+i)*W,y=(j/3|0)*(H+26);
     r.render(true,x,y,ph,i);other.getContext('2d').drawImage(cv,x,y,W,H+26,x,y,W,H+26);
     r.render(false,x,y,ph,i)
    })
   }
   return [cv,other].map(c=>c.toDataURL('image/jpeg',.96).split(',')[1])
  };
 },{init:rig.toString(),id,W,H,video,profile});
 for(const dir of [ref,root])await page.evaluate(src=>add(src),data(dir,id,video));
 const save=(file,v)=>fs.writeFileSync(file,Buffer.from(v,'base64'));
 if(!video){
  const first={drummer:30,guitarist:44,bassist:52,singer:26,vocalist:26,synth:28,neon:44,ibiza:44,percussion:30}[id];
  for(const beat of first===12||id==='drummer'?[first]:id==='singer'?[12,first,37]:[12,first]){
   const pics=await page.evaluate(n=>strip(n),beat);
   ['front','side'].forEach((side,i)=>save(out+'-'+beat+'-'+side+'.jpg',pics[i]));
  }
 }else{
  const enc=spawn('ffmpeg',['-v','error','-y','-f','image2pipe','-framerate','30','-i','-','-threads','1','-preset','veryfast','-crf','17','-vcodec','libx264','-pix_fmt','yuv420p','-movflags','+faststart',out+'.mp4'],{stdio:['pipe','ignore','inherit']});
  const done=new Promise(resolve=>enc.on('exit',resolve));
  for(let n=0;n<frames;n++){const v=await page.evaluate(n=>draw(n),n);if(!enc.stdin.write(Buffer.from(v,'base64')))await new Promise(r=>enc.stdin.once('drain',r));if(n%120===0)console.log(id,n,new Date().toISOString())}
  enc.stdin.end();if(await done)throw Error('encoder failed');
 }
 }finally{await browser.close()}
}
module.exports={preview,data,rig,root,www};
const V=()=>new THREE.Vector3(),Q=()=>new THREE.Quaternion(),joint=(d,n)=>d.local(d.bones[n],V()).add(d.group.position),rot=(d,n)=>d.worldQ(d.bones[n],Q());
const tip=(d,q,f)=>{const n=f+'_03_'+q;return joint(d,n).add(d.info[n].dir.clone().applyQuaternion(rot(d,n)))};
const bars=['pelvis','spine_03','head','upperarm_l','upperarm_r','lowerarm_l','lowerarm_r','hand_l','hand_r','calf_l','calf_r','foot_l','foot_r'];
const pos=(g,p)=>p.clone().sub(g.position).applyQuaternion(g.quaternion.clone().invert()).divide(g.scale);
const avg=a=>a.reduce((s,v)=>s+v,0)/a.length,peak=a=>a.length?Math.max(...a):null,round=x=>Number.isFinite(x)?+x.toFixed(4):null;
function palm(d,q){return joint(d,'hand_'+q).lerp(joint(d,'middle_01_'+q),.76)}
function grip(d,q){
 const w=joint(d,'hand_'+q),dir=joint(d,'middle_01_'+q).sub(w).normalize(),n=joint(d,'index_01_'+q).sub(joint(d,'pinky_01_'+q)).cross(dir).normalize();
 return w.addScaledVector(dir,.086).addScaledVector(n,q==='l'?-.030:.030)
}
function sample(r){
 const {id,d,b,a,B,dj,dr,pop}=r,p=d.group.position,isG=id==='guitarist'||id==='bassist',isV=id==='singer'||id==='vocalist',g=isG?(id==='guitarist'?b.gtr:b.low):null;
 const body=joint(d,'spine_02'),head=joint(d,'head').add(V().set(0,.066,.025).applyQuaternion(rot(d,'head'))),s={what:a.current,air:d.air||0,body:false,prop:false,grip:dr?0:null};
 for(const q of 'lr'){
  const hand=palm(d,q),inside=h=>h.distanceTo(body)<.113||h.distanceTo(head)<.083;
  s.body||=inside(hand);
  if(dr){
   const o=b.sticks[q],end=s[q]=o.position.clone().add(p),axis=V().set(0,-1,0).applyQuaternion(o.quaternion),center=grip(d,q),dist=Math.max(0,Math.min(.4,center.clone().sub(end).dot(axis)));
   s.grip=Math.max(s.grip,end.clone().addScaledVector(axis,dist).distanceTo(center));
   for(let j=0;j<=8;j++)s.body||=inside(end.clone().addScaledVector(axis,.05*j));
   const cy=b.group.getObjectByName('ultra-drums').userData.cymbals;
   s[q+'bead']=end.clone().addScaledVector(axis,.006);
   s[q+'plane']={};for(const k in cy)s[q+'plane'][k]=V().set(0,1,0).applyQuaternion(cy[k].quaternion);
   for(const k in cy){
    const c=cy[k],n=V().set(0,1,0).applyQuaternion(c.quaternion),a=end.clone().sub(c.position),u=-a.dot(n)/axis.dot(n);
    if(u>.03&&u<.40&&a.addScaledVector(axis,u).length()<({hat:.175,ride:.265,crash1:.225,crash2:.235})[k]-.005)s.prop=true
   }
  }else if(isG){
   const pt=x=>pos(g,x.sub(p)),w=pt(hand);
   if(Math.abs(w.z)<.024&&((w.x>-.23&&w.x<.12&&Math.abs(w.y)<.13)||(w.x>.14&&w.x<.58&&Math.abs(w.y)<.023)))s.prop=true;
   s[q]=pt(q==='r'?tip(d,q,'thumb'):tip(d,q,'middle'));
   if(q==='r')s.pick=Math.abs(s.r.y)*g.scale.x;
   if(q==='l')s.grip=Math.hypot(s.l.y,s.l.z-.049)*g.scale.x
  }else if(isV&&q==='r'){
   s.grip=grip(d,q).distanceTo(b.mic.position.clone().add(p).add(V().set(0,-.115,0).applyQuaternion(b.mic.quaternion)));
   const w=pos(b.mic,palm(d,'l').sub(p));s.prop=w.length()<.025||w.y<0&&w.y>-.15&&Math.hypot(w.x,w.z)<.013
  }else if(!isV){
   const h=s[q]=tip(d,q,'middle');
   if(pop){for(const name of ['thumb','index','middle','ring','pinky']){
    const f=tip(d,q,name);
    for(const [y,z] of [[.915,.37],[1.045,.53]])if(f.z>z-.12&&f.z<z+.18&&f.y<y+.052&&f.y>y-.04)s.prop=true
   }}
   else if(dj){const f=tip(d,q,'index');if(f.z>.25&&f.z<.67&&f.y<.982&&Math.abs(f.x)<.64)s.prop=true}
   else for(const [x,y,z,rad] of Object.values(B.HANDS))if(Math.hypot(h.x-x,h.z-z)<rad&&h.y<y-.012)s.prop=true;
  }
 }
 if(s.what==='clap'){const l=palm(d,'l'),right=isV?grip(d,'r'):palm(d,'r');s.gap=l.distanceTo(right);s.width=joint(d,'hand_l').x-joint(d,'hand_r').x}
 return s
}
function motion(r,hz){
 const {id,d}=r,foot={},slip=[],hist=[],grips=[],series=[],actions=new Set(),m={maxSpeed:0,jerk:0,body:0,prop:0};
 let toe=0;const G=d.mesh.geometry.attributes.position;
 for(let i=0;i<G.count;i++)if(G.getY(i)<.03&&G.getX(i)>0)toe=Math.max(toe,G.getZ(i)-d.info.foot_l.head.z);
 for(let i=0;i<hz*32;i++){
  const t=i/hz;r.tick(2*t,t);const s=sample(r),j=bars.map(k=>joint(d,k));actions.add(s.what);
  if(!j.every(x=>Number.isFinite(x.lengthSq())))throw Error(id+' invalid at '+t);
  if(i>=hz){
   m.body+=+s.body;m.prop+=+s.prop;
   if(s.grip!==null&&(!/clap|hair|wind|point|horns|aim|click/.test(s.what)&&t%4>.9||id==='singer'||id==='vocalist'||r.dr))grips.push(1000*s.grip);
   for(const q of 'lr'){
    const n='foot_'+q,f=joint(d,n),toePos=V().set(0,-d.info[n].head.y,toe).applyQuaternion(rot(d,n)).add(f);
    const on=r.dr||Math.abs(toePos.y)<.0025;
    if(!on)foot[q]=null;else{const v=r.dr?f:toePos,w=foot[q]||=v;slip.push(1000*Math.hypot(w.x-v.x,w.z-v.z))}
   }
  }
  const v=[];
  j.forEach((p,k)=>{
   const h=hist[k]||={};
   if(h.p){const u=p.clone().sub(h.p).multiplyScalar(hz);v.push(...u.toArray());
    if(i>hz&&u.length()>m.maxSpeed){m.maxSpeed=u.length();m.fast=bars[k]+' @'+round(2*t)}
    if(h.u){const z=u.clone().sub(h.u).multiplyScalar(hz);
     if(h.z&&i>hz){const jerk=h.z.distanceTo(z)*hz;if(jerk>m.jerk){m.jerk=jerk;m.abrupt=bars[k]+' @'+round(2*t)}}
     h.z=z
    }h.u=u
   }h.p=p
  });series.push(v)
 }
 const sim=[];
 for(let bar=2;bar<16;bar++){
  let a=0,b=0,c=0;for(let i=bar*2*hz;i<(bar+1)*2*hz;i++)series[i].forEach((x,j)=>{const y=series[i-2*hz][j];a+=x*y;b+=x*x;c+=y*y});sim.push(a/Math.sqrt(b*c))
 }
 grips.sort((a,b)=>a-b);
 return {...m,slip:peak(slip),planted:slip.length,grip95:grips[Math.floor(grips.length*.95)]??null,gripMax:peak(grips),similarity:avg(sim),actions:[...actions]}
}
// Observe the actual posed markers near each event. No use of the game's diagnostic contact flags.
function contacts(r){
 // Entry samples include the trip from an overhead gesture, when there may be no physical strike.
 const {B,id,d,dr,pop}=r,H=240,A=[],out={},G=id==='guitarist'||id==='bassist';
 for(let i=0;i<=H*32;i++){const t=i/H;r.tick(2*t,t);A.push(sample(r))}
 function add(k,ms,gap){const s=out[k]||={n:0,maxMs:0,maxMm:0,over15:0};s.n++;
  if(/^(pick|key|skin)/.test(k)&&gap>.015)s.away=(s.away||0)+1;
  s.maxMs=Math.max(s.maxMs,Math.abs(ms));if(Math.abs(ms)>15)s.over15++;s.maxMm=Math.max(s.maxMm,Math.abs(gap)*1000)}
 for(let i=H;i<A.length-12;i+=H/8){
  const ph=i*2/H,s=A[i],stable=A[i-105].what===s.what;
  if(ph%1===0)for(let k=i-29;k<i+29&&k+1<A.length;k++)if(A[k].air>.0001&&A[k+1].air<=.0001&&(d.leap||r.dj)&&/jump|hop|skip|leap|wind/.test(A[k].what))add('landing',1000*(k+1-i)/H,0);
  if(s.what==='clap'&&ph%2===1){
   let best=0,at=0;
   for(let j=-10;j<=10;j++){const v=A[i+j-1].width+A[i+j+1].width-2*A[i+j].width;if(v>best){best=v;at=j}}
   if(!best)throw Error('Missing clap near '+ph);
   add('clap',1000*at/H,s.gap);continue
  }
  if(/clap|point|hair|horns|aim|click|wind/.test(s.what))continue;
  for(const q of 'lr'){
   let f,k;
   if(dr){
    const h=B.around(ph,q);if(h.a!==ph*4)continue;const at=V().fromArray(B.KIT[h.from]);k='stick';f=x=>x[q].distanceTo(at);
    const bell=s[q+'plane'][h.from],sn=h.from==='snare',
      normal=bell||V().set(0,1,0).applyEuler(new THREE.Euler(sn?.1:h.from==='floor'?0:.34,0,h.from==='tom1'?-.10:h.from==='tom2'?.10:0)),
      gap=s[q+'bead'].clone().sub(at).dot(normal)-(bell?.020:.005)-.009;
    const g=out.surface||={n:0,minMm:Infinity,maxMm:-Infinity};g.n++;g.minMm=Math.min(g.minMm,gap*1000);g.maxMm=Math.max(g.maxMm,gap*1000);
   }else if(G&&q==='r'&&ph*2%1===0){k='pick';f=x=>x.pick}
   else if(id==='percussion'&&(s.what==='roll'?ph*4%2===(q==='l'?1:0):B.OWN[q].includes(ph%4))){
    k='skin';f=x=>Math.min(...Object.values(B.HANDS).map(([a,y,z,R])=>Math.hypot(Math.max(0,Math.hypot(x[q].x-a,x[q].z-z)-R),x[q].y-y)))
   }else if(pop&&q==='r'&&ph*(/keys|solo/.test(s.what)?2:1)%1===0){k='key';f=x=>Math.abs(x.r.y-(x.r.z>.405?1.108:.978))}
   if(f){
    const transition=!stable||pop&&A[i-220].what!==s.what;
    if(transition)k+='Entry';
    let j=0;for(let h=-10;h<=10;h++)if(A[i+h][q]&&f(A[i+h])<f(A[i+j])-1e-7)j=h;add(k,j*1000/H,f(s))}
  }
 }
 return out
}
// Use the same 142.2 BPM between discontinuities. Inspect every bone and repeated timestamps.
function stress(r){
 let t=0;const checks={};

 for(const hz of [25,30,60]){
  let p=0;const h=checks[hz]={bones:0,maxStep:0,pause:0,longFrame:0,seek:0,repeated:0};let prev;
  for(let i=0;i<hz*7;i++){
   const dt=i===hz*3?.31:1/hz,on=i<hz*2||i>=hz*2.5;
   t+=dt;if(on)p+=dt*2.37;if(i===hz*4)p=34.42;if(i===hz*5)p=3.31;
   r.tick(p,t,on);
   const v=bars.map(n=>joint(r.d,n)),diff=(a,b)=>peak(a.map((x,j)=>x.distanceTo(b[j])))*1000;
   const field=i===hz*3?'longFrame':i===hz*4||i===hz*5?'seek':!on?'pause':'maxStep';
   if(prev&&i>hz)h[field]=Math.max(h[field],diff(v,prev));prev=v;
   if(i===hz*2){r.tick(p,t,on);h.repeated=diff(v,bars.map(n=>joint(r.d,n)))}
   h.bones+=Object.keys(r.d.bones).length;
   for(const n in r.d.bones)if(!Number.isFinite(rot(r.d,n).lengthSq()+joint(r.d,n).lengthSq()))throw Error(r.id+' '+hz+' '+p)
  }
 }return checks
}
// Common timestamps every 200 ms. RMS is per joint, including action changes.
function rates(dir,id){
 const base=[],out={};
 for(const hz of [60,30,25,-30]){
  const h=Math.abs(hz),r=rig(THREE,id,data(dir,id,true),true,hz<0);
  let largest=0,rms=0,n=0,flight=0,peakBeat=0;
  for(let i=0;i<32*h;i++){
   const t=i/h;r.tick(t*2,t);flight=Math.max(flight,r.d.air||0);
   if(i%(h/5))continue;
   const ix=i*5/h;
   const js=bars.map(k=>joint(r.d,k));
   if(!js.every(v=>Number.isFinite(v.lengthSq())))throw Error(id+' at '+hz+' fps');
   if(hz===60)base[ix]=js;
   else js.forEach((v,j)=>{const mm=v.distanceTo(base[ix][j])*1000;if(mm>largest){largest=mm;peakBeat=2*t}rms+=mm*mm;n++})
  }
  out[hz<0?'reduced30':hz]={height:1000*flight};
  if(hz>0&&n)Object.assign(out[hz],{rms:Math.sqrt(rms/n),largest,peakBeat})
 }
 return out
}
// Optional diagnostic, run under Node 24 with --expose-internals, or with acorn 8 installed.
// It prefixes expressions in memory only. Counts are evaluations, not retained objects or bytes.
// Include hair, clothing and the singer's damping. The DJ and percussion tick already call flow.
function animate(r,p,t){
 r.a.tick(p,r.score(p),t,true);
 if(!r.solo){const d=r.d;d.flow(t,((d.air||0)-(d.dip||0))*.7,d.loose||0)}
}
// 31 s after a second of warm-up. Elbow angles are internal angles, 180 degrees at full extension.
function detail(r,hz=60){
 const {d,dr}=r,pitches=[],taps=[],arm={l:[],r:[]},angle={l:[],r:[]};
 let back=0,hem=0,high=0,quiet=0;
 for(let i=0;i<32*hz;i++){
  const t=i/hz;animate(r,t*2,t);if(t<1)continue;
  if(dr){
   const f=V().set(0,0,1).applyQuaternion(rot(d,'head'));
   (pitches[Math.round(2*t)]??=[]).push(Math.atan2(-f.y,Math.hypot(f.x,f.z))*180/Math.PI)
  }
  if(dr)for(const q of 'lr'){
   const a=joint(d,'upperarm_'+q),b=joint(d,'lowerarm_'+q),w=joint(d,'hand_'+q),z=(a.z-b.z)*1000;
   arm[q].push(z);angle[q].push(a.sub(b).angleTo(w.sub(b))*180/Math.PI);back+=+(z>90)
  }else{
   const u=d.material.uniforms.carry?.value;
   if(!u)continue;
   const mm=Math.hypot(u.x,u.y,u.z)*1000;
   if(!Number.isFinite(mm+u.w))throw Error('Nonfinite carry');
   high=Math.max(high,mm);hem=Math.max(hem,Math.abs(u.w)*1000);if(t<8)quiet+=mm;taps.push(mm)
  }
 }
 const median=a=>a.sort((x,y)=>x-y)[a.length>>1];
 const nod=pitches.slice(3,64).map(x=>Math.max(...x)-Math.min(...x));
 return dr?{nodFromBeat3:nod,leftMM:median(arm.l),rightMM:median(arm.r),leftDeg:median(angle.l),rightDeg:median(angle.r),back90:back,count:arm.l.length*2}:{hz,peakMM:high,hemMM:hem,quietMM:quiet/(hz*7),medianMM:taps.length?median(taps):0}
}
function counts(dir,id){
 let parser;
 try{parser=require('acorn')}catch{parser=require('internal/deps/acorn/acorn/dist/acorn')}
 const src=data(dir,id,true),tally={array:0,object:0,construct:0,clone:0,map:0};
 for(const i of [0,2]){
  const body=src[i],changes=[];
  function walk(o){
   if(!o||typeof o!=='object')return;
   const call=o.type==='CallExpression'&&o.callee?.property?.name;
   const kind=o.type==='ArrayExpression'?'array':o.type==='ObjectExpression'?'object':o.type==='NewExpression'?'construct':call==='clone'||call==='map'?call:null;
   if(kind)changes.push([o.start,'(globalThis.Meter.'+kind+'++,'],[o.end,')']);
   for(const name in o)walk(o[name])
  }
  walk(parser.parse(body,{ecmaVersion:2023}));
  changes.sort((a,b)=>a[0]-b[0]);let pos=0,js='';
  for(const [at,token] of changes){js+=body.slice(pos,at)+token;pos=at}
  src[i]=js+body.slice(pos)
 }
 const player=rig(THREE,id,src,false,false,tally);
 for(const key in tally)tally[key]=0;
 for(let j=0;j<960;j++)animate(player,j/15,j/30);
 for(const key in tally)tally[key]/=960;
 return tally
}
function main(){
 const [,,name='all',ref,mode]=process.argv;
 if(!ref||name!=='all'&&!ids.includes(name))throw Error('Use node tools/motion-check.cjs all <original-project-root> [cpu|rates|counts|detail|steady]');
 global.THREE=require(path.join(www(root),'three.min.js'));
 for(const id of name==='all'?ids:[name]){
  if(mode==='counts'){
   console.log(JSON.stringify({id,before:counts(ref,id),after:counts(root,id)},(k,v)=>typeof v==='number'?round(v):v));continue
  }
  if(mode==='rates'){
   console.log(JSON.stringify({id,before:rates(ref,id),after:rates(root,id)},(k,v)=>typeof v==='number'?round(v):v));
   continue
  }
  const pair=[ref,root].map(dir=>rig(THREE,id,data(dir,id,true),mode!=='cpu'));
  if(mode==='detail'){
   if(id==='drummer'||id==='singer'){
    const [before,after]=pair.map(r=>detail(r)),extra=[25,30,-30].map(h=>detail(rig(THREE,id,data(root,id,true),false,h<0),Math.abs(h)));
    console.log(JSON.stringify({id,before,after,extra}))
   }
   continue
  }
  // Longer, separate run for timings sensitive to warm-up. Leave short samples intact.
  if(mode==='steady'){
   const times=[[],[]];
   for(let j=0;j<20;j++)for(const ix of j%2?[1,0]:[0,1]){
    const r=pair[ix],start=process.cpuUsage();
    for(let i=0;i<3840;i++)animate(r,(i%960)/15,(3840*j+i)/30);
    const used=process.cpuUsage(start);if(j>=4)times[ix].push((used.user+used.system)/3840)
   }
   const raw=times.map(s=>({us:avg(s.slice().sort((a,b)=>a-b).slice(4,12)),samples:s}));
   console.log(JSON.stringify({id,before:raw[0],after:raw[1]}));continue
  }
  const measured=pair.map(r=>mode==='cpu'?{}:{pose:motion(r,30),contact:contacts(r),stress:stress(r),finite:true});
  const costs=[[],[]];
  for(let pass=0;pass<(mode==='cpu'?12:4);pass++)for(const ix of pass%2?[1,0]:[0,1]){
   const r=pair[ix],base=pass*32,start=process.cpuUsage();
   for(let i=0;i<960;i++)animate(r,i/15,base+i/30);
   const used=process.cpuUsage(start);if(pass>=2)costs[ix].push((used.user+used.system)/960)
  }
  measured.forEach((m,i)=>{const s=costs[i].sort((a,b)=>a-b);m.us=avg(s.slice(s.length/4|0,Math.ceil(s.length*.75)));if(mode==='cpu')m.samples=s});
  console.log(JSON.stringify({id,before:measured[0],after:measured[1]},(k,v)=>typeof v==='number'?round(v):v));
 }
}
if(require.main===module)main();
Object.assign(module.exports,{sample,grip,palm,joint,tip,rot});
