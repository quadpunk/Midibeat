#!/usr/bin/env node
// A scene that nobody sees is let go, for real: the browser collects it. Neon, Metal, Ibiza, Simplified (2D), High (3D), Kids, and back. Argument: styles | graphics (default both).
'use strict';
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict'),{open}=require('./ultra-page.cjs');
async function start(app){
  const ctx=await app.browser.newContext({locale:'en-US',serviceWorkers:'block',viewport:{width:640,height:360}});await ctx.route('https://lrclib.net/**',r=>r.fulfill({json:[]}));
  const html=fs.readFileSync(path.join(process.env.BB_WWW||path.join(__dirname,'../app/src/main/assets/www'),'index.html'),'utf8'),mark='window.__bb={';assert.equal(html.split(mark).length,2);
  await ctx.route(u=>u.pathname==='/',r=>r.fulfill({contentType:'text/html; charset=utf-8',body:html.replace(mark,'window.__ev=s=>eval(s);'+mark)}));
  await ctx.addInitScript(()=>{localStorage.bb_settings=JSON.stringify({lang:'en',input:'virtual',graphics:'high',ultra:true,theme:'adult',adultStyle:'neon',env:'club',cameraMode:'1',lanes:4,diff:'hard'});localStorage.bb_profile=JSON.stringify({nick:'Demo'})});
  const p=await ctx.newPage(),errors=[];p.setDefaultTimeout(90000);p.on('pageerror',e=>errors.push(String(e)));p.on('console',m=>{if(/graphics disabled|assets unavailable|THREE\.|Graphic cleanup|renderer unavailable|restored/i.test(m.text()))errors.push(m.text().slice(0,300))});
  await p.goto(app.url,{waitUntil:'domcontentloaded'});await p.locator('#start.on #stVirt').waitFor();const click=s=>p.evaluate(q=>document.querySelector(q).click(),s);await click('#stVirt');await p.locator('#menu.on').waitFor();await p.evaluate(()=>window.__old=[]);
  const cdp=await ctx.newCDPSession(p),ev=s=>p.evaluate(x=>__ev(x),s);
  const song=async(want)=>{await click('#bDemo');await p.locator('#demo.on').waitFor();await click('[data-demo="ciptuned-rock"]');await p.locator('#song.on').waitFor();await click('#songModeSeg [data-m="0"]');await click('#bSongGo');await p.waitForFunction(()=>window.__bb.game.on&&window.__bb.game.lastSt>.3);
    if(want!==undefined)assert.equal(await p.evaluate(()=>window.__bb.graphicsStatus().ultra.active),want,'graphics in the song');
    const bright=await p.evaluate(()=>new Promise(ok=>requestAnimationFrame(()=>{const c=document.createElement('canvas');c.width=64;c.height=36;const x=c.getContext('2d');x.drawImage(window.__bb.R.domElement,0,0,64,36);const d=x.getImageData(0,0,64,36).data;let n=0;for(let i=0;i<d.length;i+=4)n+=d[i]+d[i+1]+d[i+2];ok(n/(64*36*3))}))).catch(()=>-1);
    await click('#pauseB');await p.locator('#pause.on').waitFor();await click('#bQuit');await p.locator('#menu.on').waitFor();return bright};
  // What is up now, and which of the scenes that have gone are still in memory.
  const look=async name=>{await p.waitForTimeout(1200);for(let i=0;i<3;i++){await cdp.send('HeapProfiler.collectGarbage');await p.waitForTimeout(200)}
    return ev(`(()=>{const now=new Set([neonMenu,...Object.values(ENVS).filter(E=>E.adult).flatMap(E=>[E.lowBuilt,E.highBuilt,E.built])].filter(Boolean)),known=new Set(window.__old.map(x=>x.ref.deref()));for(const E of now)if(!known.has(E))window.__old.push({name:'${name}'+(E===neonMenu?' menu':' stage'),ref:new WeakRef(E),parts:new WeakRef(E.g)});
      return {up:now.size,stuck:window.__old.filter(x=>{const E=x.ref.deref();return E?!now.has(E):x.parts.deref()}).map(x=>x.name),models:R.info.memory.geometries,pictures:R.info.memory.textures,people:window.BBUltraPerformer.people,dances:window.BBUltraDance.kept}})()`)};
  const style=async a=>{await click(`#adultStyleSet [data-a="${a}"]`);await p.waitForFunction(a=>__ev('neonMenu&&neonMenu.cacheKey').startsWith(a),a)},graphics=async hi=>{await click(`[data-graphics="${hi?'ultra':'low'}"]`);await p.waitForFunction(h=>window.__bb.graphicsStatus().ultra.active===h,hi)};
  return {p,ctx,click,song,look,style,graphics,errors,ev};
}
const clean=(x,most=2)=>{assert.deepEqual(x.stuck,[],'still in memory');assert(x.up<=most,x.up+' scenes')};
async function styles(app){
  const t=await start(app),{song,look,style}=t;await song(true);const neon=await look('neon');clean(neon);
  await style('metal');const metalMenu=await look('metal');clean(metalMenu,1);await song(true);clean(await look('metal'));
  await style('ibiza');await song(true);clean(await look('ibiza'));
  await style('neon');await song(true);const again=await look('neon again');clean(again);
  // The same scene costs the same as the first time.
  assert.equal(again.people,neon.people);assert.equal(again.dances,neon.dances);assert(again.models<=neon.models+40&&again.pictures<=neon.pictures+8,`Neon first ${neon.models}/${neon.pictures}, again ${again.models}/${again.pictures}`);
  assert.deepEqual(t.errors,[]);await t.ctx.close();return `styles: Neon ${neon.models} models ${neon.pictures} pictures, after Metal and Ibiza ${again.models}/${again.pictures}, nothing stuck`;
}
async function graphics(app){
  const t=await start(app),{song,look,graphics,click,p}=t;await song(true);const high=await look('3D');clean(high);
  await graphics(false);await song(false);const low=await look('2D');clean(low);assert.equal(low.people,0);assert.equal(low.dances,0);
  await click('#themeSeg [data-t="kids"]');await song();const kids=await look('kids');clean(kids,0);
  await click('#themeSeg [data-t="adult"]');await p.waitForFunction(()=>__ev('!!neonMenu'));await graphics(true);await song(true);const back=await look('3D again');clean(back);assert.equal(back.people,high.people);
  assert.deepEqual(t.errors,[]);await t.ctx.close();return `graphics: 3D ${high.models} models, 2D ${low.models}, Kids ${kids.models}, 3D again ${back.models}, nothing stuck`;
}
(async()=>{const parts={styles,graphics},want=process.argv[2]?[process.argv[2]]:Object.keys(parts);for(const k of want){const app=await open();try{console.log('PASS '+await parts[k](app))}finally{await app.close()}}})().catch(e=>{console.error(e);process.exit(1)});
