#!/usr/bin/env node
/* The faces over a song, with the same song, actors and clock as tools/motion-check.cjs.
   node tools/face-check.cjs                                       numbers for everybody: blinks, smiles, glances, expressions in time
   node tools/face-check.cjs --sheet ACTOR OUT.png [beat] [project]   sixteen moments in the stage light, half a beat apart (STEP=2 for another distance, SIDE=.6 for the angle in radians)
   node tools/face-check.cjs --video ACTOR OUT.webm|OUT.mp4 [project]  sixteen seconds of the face; needs ffmpeg for mp4 */
'use strict';
const fs=require('node:fs'),path=require('node:path'),{data,rig,root,www}=require('./motion-check.cjs'),ids=['singer','vocalist','guitarist','bassist','drummer','synth','neon','ibiza','percussion'];
async function look(mode,id,out,beat=8,dir=root){
  const {chromium}=require('playwright'),b=await chromium.launch({env:{...process.env,LP_NUM_THREADS:'2'},args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--no-sandbox']});
  try{const p=await b.newPage(),video=mode==='--video';p.on('pageerror',e=>console.error(String(e)));await p.addScriptTag({path:path.join(www(root),'three.min.js')});
    await p.evaluate(async({init,id,src,side,video})=>{
      const T=THREE,W=video?480:300,H=video?480:300,R=new T.WebGLRenderer({antialias:true,preserveDrawingBuffer:true}),cv=document.createElement('canvas'),g=cv.getContext('2d'),r=eval('('+init+')')(T,id,src),{d,s}=r,cam=new T.PerspectiveCamera(20,W/H,.05,30),h=new T.Vector3();
      R.setSize(W,H);R.outputEncoding=T.sRGBEncoding;s.background=new T.Color(0x171b28);cv.width=video?W:W*4;cv.height=video?H:H*4;await d.ready;
      const shot=(x,y)=>{d.group.updateWorldMatrix(true,true);d.local(d.bones.head,h);d.group.localToWorld(h);h.y+=.062;cam.position.set(h.x+Math.sin(side)*.98,h.y+.02,h.z+Math.cos(side)*.98);cam.lookAt(h);R.render(s,cam);g.drawImage(R.domElement,x,y)};
      let n=0;const run=to=>{for(;n<=to;n++)r.tick(n/30,n/60)};
      window.sheet=(from,step)=>{for(let i=0;i<16;i++){run(Math.round((from+i*step)*30));const x=i%4*W,y=(i>>2)*H;shot(x,y);g.fillStyle='#fff';g.font='13px sans-serif';g.fillText((from+i*step).toFixed(1),x+6,y+16)}return cv.toDataURL().split(',')[1]};
      window.frame=i=>{run(i);shot(0,0);return cv.toDataURL('image/jpeg',.94).split(',')[1]};
    },{init:rig.toString(),id,src:data(dir,id,false),side:+process.env.SIDE||.25,video});
    if(!video)fs.writeFileSync(out,Buffer.from(await p.evaluate(([f,s])=>sheet(f,s),[+beat,+process.env.STEP||.5]),'base64'));
    else{const {spawnSync}=require('node:child_process'),tmp=fs.mkdtempSync(path.join(path.dirname(path.resolve(out)),'frames-'));const from=(+process.env.FROM||0)*30;for(let i=0;i<(+process.env.FRAMES||960);i+=2)fs.writeFileSync(path.join(tmp,String(i/2).padStart(5,'0')+'.jpg'),Buffer.from(await p.evaluate(n=>frame(n),from+i),'base64'));
      const e=spawnSync(process.env.FFMPEG||'ffmpeg',['-y','-v','error','-framerate','30','-i',path.join(tmp,'%05d.jpg'),'-pix_fmt','yuv420p','-crf','20',out],{encoding:'utf8'});if(e.status!==0)console.error(e.stderr||e.error);fs.rmSync(tmp,{recursive:true})}
  }finally{await b.close()}
}
function numbers(dir=root){
  const vm=require('node:vm'),rows=[];
  for(const id of ids){const c=vm.createContext({console,atob,performance});c.window=c.self=c.globalThis=c;vm.runInContext(fs.readFileSync(path.join(www(root),'three.min.js'),'utf8'),c);
    const r=vm.runInContext('('+rig.toString()+')',c)(c.THREE,id,data(dir,id,true)),u=r.d.material.uniforms,v=[],N=60*60;
    for(let i=0;i<N;i++){r.tick(i/30,i/60);const f=u.face.value;v.push([f.x,f.y,f.z,f.w,u.face2.value.x,u.face2.value.z,u.jaw.value+u.face2.value.y,u.gaze.value.x,u.gaze.value.y,...(u.lips?u.lips.value.toArray():[])])}
    let blinks=0,shut=0,jumps=0,was=false,glad=0,hold=0,most=0,big=0;const len=[];let run=0;
    v.forEach((x,i)=>{const s=x[1]>.8;if(s&&!was)blinks++;if(s)run++;else if(was){len.push(run/60);run=0}was=s;if(x[0]>.25)glad++;if(i){const q=Math.hypot(x[7]-v[i-1][7],x[8]-v[i-1][8]);if(q>.03&&!(i>1&&Math.hypot(v[i-1][7]-v[i-2][7],v[i-1][8]-v[i-2][8])>.03))jumps++;if(x.slice(0,7).every((y,j)=>Math.abs(y-v[i-1][j])<2e-4)){hold++;most=Math.max(most,hold)}else hold=0;big=Math.max(big,...x.slice(0,7).map((y,j)=>j===1?0:Math.abs(y-v[i-1][j])))}});
    const before=JSON.stringify(u.face.value);r.tick((N-1)/30,(N-1)/60);const same=before===JSON.stringify(u.face.value);
    rows.push({id,blinks,shut:+(len.sort((a,b)=>a-b)[len.length>>1]||0).toFixed(3),glad:+(glad/N).toFixed(2),glances:jumps,still:+(most/60).toFixed(2),step:+big.toFixed(3),same,finite:v.every(x=>x.every(Number.isFinite))})}
  return rows;
}
module.exports={numbers};
if(require.main===module){const [,,mode,id,out,a,b]=process.argv;if(mode&&mode.startsWith('--')){if(!ids.includes(id)||!out)throw Error('--sheet|--video, actor ('+ids.join(' ')+'), file');const v=mode==='--video';look(mode,id,out,v?0:a,path.resolve((v?a:b)||root)).catch(e=>{console.error(e);process.exitCode=1})}else console.table(numbers(mode?path.resolve(mode):root))}
