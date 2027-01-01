#!/usr/bin/env node
/* What is made for the graphics chip while a song is running: programs, new pictures and new models, with the place in the code.
 *   node tools/measure-mid-song.cjs neon|ibiza|metal|park|kids 2d|3d      (BB_WWW=... for another version)
 * Drawing itself is left out, so software graphics do not slow it down. In High the quality goes from the lowest to the highest level on the way. */
'use strict';
const {open,page,play}=require('./ultra-page.cjs'),[,,scene='neon',kind='3d']=process.argv,high=kind==='3d';
(async()=>{const app=await open();try{
  const settings={theme:scene==='kids'?'kids':'adult',adultStyle:scene==='park'?'metal':scene==='kids'?'neon':scene,metalVenue:scene==='park'?'park':'hall',ultra:high,graphics:high?'high':'low',cameraMode:'auto'};
  const old=app.browser.newContext.bind(app.browser);app.browser.newContext=async o=>{const c=await old(o);await c.addInitScript(()=>{
    const P=WebGL2RenderingContext.prototype;window.__made=[];window.__watch=false;Error.stackTraceLimit=40;
    const at=()=>new Error().stack.split('\n').slice(3).filter(x=>!x.includes('three.min')).slice(0,4).map(x=>x.trim().replace(/^at /,'').replace(/https?:\/\/[^/]+\//,'').replace(/\?build=[\w-]+/,'')).join(' < ');
    const note=(what,size)=>{if(window.__watch)window.__made.push([what,size,+(window.__bb?.game?.lastSt||0).toFixed(1),at()])};
    const link=P.linkProgram;P.linkProgram=function(...a){note('program '+(this.getShaderSource(this.getAttachedShaders(a[0])[0]).match(/#define SHADER_NAME (.*)/)?.[1]||'')+' '+(this.getShaderSource(this.getAttachedShaders(a[0])[1]).match(/#define (?!SHADER|GAMMA|varying|texture|gl_|highp|TWO|PI|RECIP|EPS|satur|white)\w+/g)||[]).slice(0,14).map(x=>x.slice(8)).join(','),0);return link.apply(this,a)};
    const seen=new WeakSet(),bound=new WeakMap();const bt=P.bindTexture;P.bindTexture=function(t,x){bound.set(this,x);return bt.call(this,t,x)};
    for(const n of ['texImage2D','texStorage2D']){const f=P[n];P[n]=function(...a){const x=bound.get(this),s=a.length>=9?{width:a[3],height:a[4]}:a.at(-1);if(x&&!seen.has(x)){seen.add(x);note('picture',Math.round((s?.width||0)*(s?.height||0)*4/1024))}return f.apply(this,a)}}
    const has=new WeakSet(),cur=new WeakMap(),bb=P.bindBuffer;P.bindBuffer=function(t,b){cur.set(this,b);return bb.call(this,t,b)};const bd=P.bufferData;P.bufferData=function(...a){const b=cur.get(this);if(b&&!has.has(b)){has.add(b);const s=typeof a[1]==='number'?a[1]:a[1]?.byteLength||0;note('model',Math.round(s/1024))}return bd.apply(this,a)};
    for(const n of ['drawElements','drawArrays','drawElementsInstanced','drawArraysInstanced'])P[n]=()=>{};
  });return c};
  const b4=app.browser.newContext;app.browser.newContext=async o=>{const c=await b4(o);const fs=require('fs'),path=require('path'),html=fs.readFileSync(path.join(process.env.BB_WWW||path.join(__dirname,'../app/src/main/assets/www'),'index.html'),'utf8').replace('window.__bb={','window.__ev=s=>eval(s);window.__bb={');await c.route(u=>u.pathname==='/',r=>r.fulfill({contentType:'text/html; charset=utf-8',body:html}));return c};
  const {p,errors}=await page(app,settings,{viewport:{width:960,height:540}});await play(p);
  await p.waitForFunction(()=>window.__bb.game.lastSt>2);await p.evaluate(()=>{window.__watch=true});
  const score=await p.evaluate(async high=>{let level=7;const t0=performance.now();const g=window.__bb.game;while(performance.now()-t0<24000&&g.on){if(high)window.__bb.setUltraLevel?.(Math.max(0,level-Math.floor((performance.now()-t0)/2500)));
    const st=g.lastSt;if(st<14)for(const n of g.notes)if(!n.bomb&&n.st===0&&Math.abs(n.t-st)<.06)window.__ev('(n=>judge(n.ins,songTime(),100))')(n);
    await new Promise(r=>setTimeout(r,16))}return {score:g.score,streak:g.maxCombo??g.combo,at:g.lastSt}},high);
  const made=await p.evaluate(()=>window.__made),groups=new Map();for(const [w,k,t,a] of made){const key=w+' | '+a,x=groups.get(key)||{n:0,kb:0,from:t,to:t};x.n++;x.kb+=k;x.to=t;groups.set(key,x)}
  console.log(`== ${scene} ${kind}: ${made.filter(x=>x[0].startsWith('program')).length} programs, ${made.filter(x=>x[0]==='picture').length} pictures, ${made.filter(x=>x[0]==='model').length} models; played ${JSON.stringify(score)} errors ${errors.length}`);
  for(const [k,x] of [...groups].sort((a,b)=>b[1].kb-a[1].kb).slice(0,12))console.log(`  ${x.n} x ${x.kb} kB, ${x.from}-${x.to}s  ${k.slice(0,330)}`);
}finally{await app.close()}})().catch(e=>{console.error(String(e).slice(0,600));process.exit(1)});
