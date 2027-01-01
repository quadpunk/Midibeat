// Simplified: the still parts of a scene are drawn together. The picture is the same as part by part, in the menu and in a song, also when something
// starts to move, hides or changes colour; and far fewer parts are drawn.   node tools/test-scene-batch-browser.cjs [scene]
'use strict';
const assert=require('node:assert/strict'),{open,page,play}=require('./ultra-page.cjs'),only=process.argv[2];
// The same moment drawn both ways, pixel by pixel, with the depth of the player's own picture (24 bits; a render target has 16 unless it has a stencil).
const compare=p=>p.evaluate(()=>{const {R,cam,g,world,batch:b}=__bb.flat(),rt=new THREE.WebGLRenderTarget(480,270,{stencilBuffer:true}),buf=()=>{R.setRenderTarget(rt);R.clear();R.render(world,cam);const a=new Uint8Array(480*270*4);R.readRenderTargetPixels(rt,0,0,480,270,a);const n=R.info.render.calls;R.setRenderTarget(null);return [a,n]};
  const was=b.stats;b.sync();const [x,many]=buf();b.stop();g.updateMatrixWorld();const [y,all]=buf();let off=0,worst=0;for(let i=0;i<x.length;i+=4){const d=Math.max(Math.abs(x[i]-y[i]),Math.abs(x[i+1]-y[i+1]),Math.abs(x[i+2]-y[i+2]));if(d>6)off++;worst=Math.max(worst,d)}
  let lit=0;for(let i=0;i<y.length;i+=4)if(y[i]+y[i+1]+y[i+2]>30)lit++;b.sync();rt.dispose();return {together:many,apart:all,off:off/(480*270),worst,lit:lit/(480*270),...was}});
const LIMIT={metal:.22,neon:.28,ibiza:.24};
(async()=>{const app=await open();try{for(const style of Object.keys(LIMIT)){if(only&&only!==style)continue;
  const {ctx,p,errors}=await page(app,{graphics:'low',ultra:false,engine:'classic',adultStyle:style,lanes:8},{viewport:{width:480,height:270}}),warnings=[];p.on('console',m=>{if(/one by one/.test(m.text()))warnings.push(m.text())});
  await p.locator('#stVirt').click();await p.locator('#menu.on').waitFor();await p.waitForTimeout(1500);const menu=await compare(p);
  await play(p,false);await p.waitForTimeout(2500);const song=await compare(p);
  // Something in the middle of the scene starts to move, another part hides, a third gets a new material, a fourth is moved by hand on its own corners.
  const changed=await p.evaluate(()=>{const {g}=__bb.flat(),L=[];g.traverse(o=>{if(o.isMesh&&o.layers.mask===0&&o.parent!==g)L.push(o)});const q=k=>L[Math.floor(L.length*k)];q(.2).position.x+=.3;q(.45).parent.rotation.z+=.2;q(.6).visible=false;q(.75).material=new THREE.MeshBasicMaterial({color:0x44ff88});const a=q(.9).geometry.attributes.position;a.setY(0,a.getY(0)+.5);a.needsUpdate=true;return L.length});
  await p.waitForTimeout(400);const after=await compare(p);console.log(style,JSON.stringify({menu,song,after}));
  for(const [name,r] of Object.entries({menu,song,after})){assert(r.lit>.1,name+' is not black');assert(r.off<.0006,`${style} ${name}: ${(r.off*100).toFixed(2)} % of the picture differs`);assert(r.together<r.apart*LIMIT[style],`${style} ${name}: ${r.together} of ${r.apart} parts`)}
  assert(changed>100);assert.deepEqual(errors,[]);assert.deepEqual(warnings,[]);await ctx.close()}
  console.log('PASS the still parts are drawn together, and look the same')}finally{await app.close()}})().catch(e=>{console.error(e);process.exit(1)});
