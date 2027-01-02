#!/usr/bin/env node
// Every expression of one performer, seen from the front and from the side, at full strength.
// AT=mouth|eyes: a close-up. SET='[["a",{"smile":1}]]': other expressions. LITE=1: the small model. ANG=0,55
// node tools/preview-expressions.cjs OUT.png [neon|ibiza|percussion|singer|vocalist|guitarist|bassist|drummer|metal]
'use strict';
const path=require('node:path'),{chromium}=require('playwright'),www=path.resolve(__dirname,'../app/src/main/assets/www'),[,,out,id='neon']=process.argv;
const ANG=(process.env.ANG||'0,55').split(',').map(Number),AT=process.env.AT||'',LITE=process.env.LITE?'-lite':'';
const SET=process.env.SET?JSON.parse(process.env.SET):[['rest',{}],['warm',{smile:.4,brow:.25,lips:[.1,0,0,.6]}],['grin',{smile:.9,brow:.3}],['laugh',{smile:1,jaw:.16,brow:.3}],['surprise',{brow:1,wide:.35,jaw:.06}],['purse',{jaw:.12,lips:[0,1,0,0]}],['smile',{smile:1}],['frown',{frown:1}],['brow',{brow:1}],['grit',{grit:1}],['smirk',{smirk:1}],['half lid',{blink:.5}],['closed',{blink:1}],['jaw',{jaw:.4}],['sing',{sing:.8,jaw:.3}],['look left',{gx:.35}],['look down',{gy:-.3}]];
(async()=>{const b=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--no-sandbox']}),W=210,H=AT?150:250,rows=Math.ceil(SET.length/6),p=await b.newPage({viewport:{width:W*6,height:H*rows*ANG.length}});
 p.on('pageerror',e=>console.log(String(e)));await p.setContent(`<body style="margin:0"><canvas id=c width=${W*6} height=${H*rows*ANG.length}></canvas><div id=l></div>`);
 for(const f of ['three.min.js','ultra-performer.js','ultra-neon.js',`graphics/ultra-performer-${id}${LITE}.js`])await p.addScriptTag({path:path.join(www,f)});
 await p.evaluate(async([id,SET,W,H,ANG,AT,rows])=>{const R=new THREE.WebGLRenderer({canvas:document.getElementById('c'),antialias:true,preserveDrawingBuffer:true});R.setScissorTest(true);BBUltraPerformer.restyle(0);
  const d=BBUltraPerformer.create(id),s=new THREE.Scene();s.background=new THREE.Color(0x6a6a6a);s.add(d.group);d.group.updateMatrixWorld(true);await d.ready;const u=d.material.uniforms;d.express(0,{});
  for(const k of ['washA','washB'])u[k].value.set(0,0,0);u.keyGain.value=1;u.keyCol.value.set(0xffffff);u.keyDir.value.set(.15,.45,.9).normalize();u.fillCol.value.set(0x909090);u.sky.value.set(0x707070);u.ground.value.set(0x505050);u.rimLCol.value.set(0x303030);u.rimRCol.value.set(0x303030);
  const h=d.local(d.bones.head,new THREE.Vector3()).add(d.group.position).add(new THREE.Vector3(0,.045,.05));
  SET.forEach(([n,e],i)=>{{u.agape.value=e.wide||0;u.lips.value.set(...(e.lips||[0,0,0,0]));u.face.value.set(e.smile||0,e.blink||0,e.brow||0,e.frown||0);u.face2.value.set(e.grit||0,e.sing||0,e.smirk||0);u.jaw.value=e.jaw||0;u.gaze.value.set(e.gx||0,e.gy||0)}
   ANG.forEach((g,k)=>{const c=new THREE.PerspectiveCamera(AT?3.6:13,W/H,.05,20),r=g*Math.PI/180;c.position.set(h.x+Math.sin(r)*1.05,h.y+.02,h.z+Math.cos(r)*1.05);c.lookAt(h);if(AT){const E=d.info.head?BBUltraPerformers[id]:0,y=AT==='mouth'?E.mouth[1]-.006:E.eyes[0][1]+.004,o=new THREE.Vector3(0,y,E.mouth[2]-.03).add(d.group.position);c.position.set(o.x+Math.sin(r)*1.05,o.y+(AT==='mouth'?0:.0),o.z+Math.cos(r)*1.05);c.lookAt(o)}const x=(i%6)*W,y=H*rows*ANG.length-H*(Math.floor(i/6)*ANG.length+k+1);R.setViewport(x,y,W,H);R.setScissor(x,y,W,H);R.render(s,c)});
   const t=document.createElement('div');t.textContent=n;t.style.cssText=`position:absolute;font:13px sans-serif;color:#fff;left:${(i%6)*W+6}px;top:${Math.floor(i/6)*ANG.length*H+4}px`;document.body.append(t)})},[id,SET,W,H,ANG,AT,rows]);
 await p.screenshot({path:out});await b.close()})().catch(e=>{console.error(e);process.exit(1)});
