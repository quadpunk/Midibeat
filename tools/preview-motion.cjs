#!/usr/bin/env node
// Picture strips of the performers moving, without the rest of the game: 12 pictures over two beats.
//   node tools/preview-motion.cjs out.png [who] [view] [first beat] [energy] [beats] [bpm]
//   who: singer vocalist guitarist bassist drummer band park neon ibiza      view: front side back
//   "park" is the band in its pop clothes, with the synth player. Time runs as in the game (30 updates a second).
'use strict';
const fs=require('node:fs'),path=require('node:path'),{chromium}=require('playwright'),www=path.resolve(__dirname,'../app/src/main/assets/www');
const [,,out='motion.png',who='drummer',view='front',first='16',energy='.8',beats='2',bpm='120']=process.argv,system='/opt/pw-browsers/chromium';
(async()=>{const b=await chromium.launch({executablePath:fs.existsSync(system)&&fs.statSync(system).isFile()?system:undefined,args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--no-sandbox']}),p=await b.newPage({viewport:{width:1680,height:1000}});
 p.on('pageerror',e=>console.error(String(e)));await p.setContent('<body style="margin:0"></body>');
 const dj=who==='neon'||who==='ibiza',lead=who==='vocalist'?who:'singer',people=dj?[who]:[lead,'guitarist','bassist','drummer'];
 for(const f of ['three.min.js',...people.map(n=>'graphics/ultra-performer-'+n+'.js'),'ultra-performer.js','ultra-band.js','ultra-neon.js','ultra.js'])await p.addScriptTag({content:fs.readFileSync(path.join(www,f),'utf8')});
 const info=await p.evaluate(async({who,view,first,energy,beats,bpm,dj,lead})=>{
  const R=new THREE.WebGLRenderer({antialias:true,preserveDrawingBuffer:true}),s=new THREE.Scene(),G=()=>{const g=new THREE.Group();s.add(g);return g},W=280,H=500;R.setSize(W,H);R.outputEncoding=THREE.sRGBEncoding;s.background=new THREE.Color(0x232838);
  const E={g:G(),stage:G(),performerStage:G(),dj:G(),stageFloorY:0,style:dj?who:'metal',park:who==='park',cameraShot:1},N=BBUltraNeon,M=dj?N.mountPerformer(E,{who}):N.mountMetal(E,{act:()=>'band',lead:()=>lead});M.set(true);
  const d=dj?M.dj:who==='band'||who==='park'?null:M.current.band.players[who===lead?'singer':who],all=dj?[d]:Object.values(M.current.band.players);await Promise.all(all.map(x=>x.ready));
  const fps=30,beat=60/bpm,from=first-8,out=document.createElement('canvas');out.width=W*6;out.height=H*2;const g=out.getContext('2d');let n=0,cost=0,steps=0;const c=new THREE.PerspectiveCamera(d?26:38,W/H,.05,60),at=new THREE.Vector3();
  for(let t=0;n<12;t+=1/fps){const ph=from+t/beat,t0=performance.now();M.tick(ph,energy,t,true);cost+=performance.now()-t0;steps++;
   while(n<12&&ph>=first+n*beats/12){s.updateMatrixWorld(true);if(d)for(const x of all)if(x!==d)x.group.visible=false;if(d)d.group.getWorldPosition(at);else all[0].group.getWorldPosition(at);if(!n)at.y+=.95;else at.y=c.userData.y;c.userData.y=at.y;if(!n)c.userData.at=at.clone();const q=c.userData.at,drum=who==='drummer',a=view==='side'?1.2:view==='back'?Math.PI-.3:drum?.55:.25,r=d?5.4:8.5;
    c.position.set(q.x+Math.sin(a)*r,q.y+(drum?2.2:.35),q.z+Math.cos(a)*r);c.lookAt(q);R.render(s,c);g.drawImage(R.domElement,W*(n%6),H*(n/6|0),W,H);g.fillStyle='#fff';g.font='15px sans-serif';g.fillText('beat '+ph.toFixed(2),W*(n%6)+8,H*(n/6|0)+20);n++}
  }
  document.body.append(out);return {updates:steps,msPerUpdate:+(cost/steps).toFixed(3)}},{who,view,first:+first,energy:+energy,beats:+beats,bpm:+bpm,dj,lead});
 console.log(JSON.stringify(info));await p.locator('canvas').screenshot({path:out});await b.close()})().catch(e=>{console.error(e);process.exit(1)});
