'use strict';
const {chromium}=require('playwright'),path=require('node:path');
const www=path.resolve(__dirname,'../app/src/main/assets/www');
(async()=>{
 const b=await chromium.launch({executablePath:process.env.BB_CHROMIUM||undefined,args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--no-sandbox']});
 try{
 const p=await b.newPage({viewport:{width:1200,height:840}});
 await p.setContent('<body style="margin:0"><canvas id="canvas"></canvas>');
 for(const f of ['three.min.js','ultra-performer.js','graphics/ultra-performer-singer.js'])await p.addScriptTag({path:path.join(www,f)});
 await p.evaluate(async()=>{
  const R=new THREE.WebGLRenderer({canvas:document.querySelector('canvas'),antialias:true,preserveDrawingBuffer:true});
  R.setSize(1200,840);R.setClearColor(0x282633);R.setScissorTest(true);
  const scene=new THREE.Scene(),P=BBUltraPerformer,d=P.create('singer'),raw=P.decode(BBUltraPerformers.singer);
  scene.add(d.group);await d.ready;d.material.uniforms.mask.value=0;
  const tone=d.mesh.geometry.attributes.tone,next=tone.array.slice();
  for(let row=0;row<2;row++){
    d.turn('lowerarm_l',row?-1.05:0,row?-.65:0,0);
    const center=d.local(d.bones.lowerarm_l,new THREE.Vector3());
    for(let i=0;i<2;i++){
      tone.array.set(i?next:raw.attributes.tone.array);tone.needsUpdate=true;
      const cam=new THREE.PerspectiveCamera(24,600/420,.01,10);
      cam.position.copy(center).add(new THREE.Vector3(.36,.04,row?.48:-.48));cam.lookAt(center);
      R.setViewport(i*600,(1-row)*420,600,420);R.setScissor(i*600,(1-row)*420,600,420);R.render(scene,cam);
    }
  }
 });
 await p.screenshot({path:process.argv[2]||'skin.png'});
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
