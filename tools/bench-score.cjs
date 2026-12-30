#!/usr/bin/env node
/* One number for how light the game is, against another version of it (= 100, higher is better). Not pictures per second: this computer has no real graphics chip.
 *   git archive 74739c7 app/src/main/assets/www | tar -x -C /tmp/m80
 *   node tools/bench-score.cjs /tmp/m80/app/src/main/assets/www [repeats] > result.json
 * work:   milliseconds of the game's own work for a picture of a song, graphics calls that draw left out.
 * send:   megabytes of pictures sent to the graphics chip for every picture of a song.
 * ram:    megabytes that the browser's processes hold in the first song after the start, for every kind of graphics.
 * memory: the same after a normal evening: three own songs, both graphics, two scenes.
 * Both versions are measured at the same time, so that what disturbs one disturbs the other. */
'use strict';
const {spawn}=require('node:child_process'),fs=require('node:fs'),path=require('node:path');
const MODES={'neon 2D':['neon',0],'metal 2D':['metal',0],'ibiza 2D':['ibiza',0],'neon 3D':['neon',1],'metal 3D':['metal',1],'kids 2D':['',0],'kids 3D':['',1]};
const settings=(style,high)=>({lang:'en',input:'virtual',theme:style?'adult':'kids',adultStyle:style||'neon',env:'club',cameraMode:'1',lanes:4,diff:'hard',graphics:high?'high':'low',ultra:!!high,challenge:false});
const median=a=>{const s=[...a].sort((x,y)=>x-y),n=s.length;return n%2?s[n>>1]:(s[n/2-1]+s[n/2])/2};
/* ---- one measurement, in a process of its own ---- */
async function one(what){
  const {open,wav}=require('./ultra-page.cjs'),app=await open(),still=what!=='memory',[style,high]=still?MODES[what]:['neon',0];
  try{
    const ctx=await app.browser.newContext({locale:'en-US',serviceWorkers:'block',viewport:{width:960,height:540}});await ctx.route('https://lrclib.net/**',r=>r.fulfill({json:[]}));
    const html=fs.readFileSync(path.join(process.env.BB_WWW||path.join(__dirname,'../app/src/main/assets/www'),'index.html'),'utf8');await ctx.route(u=>u.pathname==='/',r=>r.fulfill({contentType:'text/html; charset=utf-8',body:html.replace('window.__bb={','window.__ev=s=>eval(s);window.__bb={')}));
    await ctx.addInitScript(([b,still])=>{if(!localStorage.bb_settings){localStorage.bb_settings=JSON.stringify(b);localStorage.bb_profile=JSON.stringify({nick:'Demo'})}
      if(!still)return;const P=WebGL2RenderingContext.prototype;window.__sent=0;
      for(const n of ['texImage2D','texSubImage2D']){const real=P[n];P[n]=function(...a){const s=a.length>=9?{width:a[n==='texImage2D'?3:4],height:a[n==='texImage2D'?4:5]}:a.at(-1);window.__sent+=(s?.width||0)*(s?.height||0)*4;return real.apply(this,a)}}
      for(const n of ['drawElements','drawArrays','drawElementsInstanced','drawArraysInstanced','clear'])P[n]=()=>{}},[settings(style,high),still]);
    const p=await ctx.newPage();p.setDefaultTimeout(150000);await p.goto(app.url,{waitUntil:'domcontentloaded'});await p.locator('#start.on #stVirt').waitFor();await p.evaluate(()=>document.querySelector('#stVirt').click());await p.locator('#menu.on').waitFor();
    const go=async()=>{await p.waitForFunction(()=>document.querySelector('#song.on'));await p.evaluate(()=>{document.querySelector('#songModeSeg [data-m="0"]').click();document.querySelector('#bSongGo').click()});await p.waitForFunction(()=>window.__bb.game.on&&window.__bb.game.lastSt>1)};
    const cdp=await ctx.newCDPSession(p);
    // Memory of every process of this browser that is not shared with others, after what is unused has been collected.
    const ram=async()=>{
    for(let i=0;i<3;i++){await cdp.send('HeapProfiler.collectGarbage');await p.waitForTimeout(400)}
    const stat=pid=>{try{const s=fs.readFileSync(`/proc/${pid}/status`,'utf8');return {up:+s.match(/PPid:\s+(\d+)/)[1],kb:+(s.match(/RssAnon:\s+(\d+)/)||[])[1]||0}}catch(e){return null}};
    const all=new Map(fs.readdirSync('/proc').filter(x=>/^\d+$/.test(x)).map(x=>[+x,stat(x)]).filter(x=>x[1])),mine=pid=>{for(let k=pid,n=0;k&&n<20;n++){if(k===process.pid)return true;k=all.get(k)?.up}return false};
    let kb=0;for(const [pid,s] of all)if(pid!==process.pid&&mine(pid))kb+=s.kb;return kb/1024};
    if(still){
      await p.evaluate(()=>document.querySelector('#bDemo').click());await p.locator('#demo.on').waitFor();await p.evaluate(()=>document.querySelector('[data-demo="ciptuned-rock"]').click());await go();
      // The game draws 600 pictures by hand, 60 for every second of the song, in groups with a breath in between. One of the quickest groups counts: it is hardly touched by whatever else the computer does.
      const r=await p.evaluate(async()=>{const each=[];let now=performance.now();for(let warm=0;warm<2;warm++){each.length=0;window.__sent=0;for(let g=0;g<30;g++){const t0=performance.now();for(let i=0;i<10;i++){now+=1000/60;__ev('renderFrame')(now)}each.push((performance.now()-t0)/10);await new Promise(x=>setTimeout(x,4))}}each.sort((a,b)=>a-b);return [each[3],window.__sent/300]});
      return {work:r[0],send:r[1]/1048576,ram:await ram()};
    }
    const own=async(name,data)=>{await p.locator('#file').setInputFiles([{name:name+'.wav',mimeType:'audio/wav',buffer:data}]);await p.waitForFunction(n=>document.querySelector('#song.on')&&window.__bb.game.song===n,name);await go()};
    const quit=async()=>{await p.evaluate(()=>document.querySelector('#pauseB').click());await p.locator('#pause.on').waitFor();await p.evaluate(()=>document.querySelector('#bQuit').click());await p.locator('#menu.on').waitFor()};
    await own('One',wav(60,120,3));await quit();
    await p.evaluate(()=>document.querySelector('[data-graphics="ultra"]').click());await p.waitForFunction(()=>window.__bb.graphicsStatus().ultra.active);
    await own('Two',wav(60,126,11));await quit();
    await p.evaluate(()=>document.querySelector('#adultStyleSet [data-a="metal"]').click());await p.waitForTimeout(4000);await own('Three',wav(60,132,5));await p.waitForTimeout(3000);
return {memory:await ram()};
  }finally{await app.close()}
}
const child=(what,www)=>new Promise((ok,no)=>{const p=spawn(process.execPath,[__filename,'--one',what],{env:{...process.env,BB_WWW:www},stdio:['ignore','pipe','inherit']});let out='';p.stdout.on('data',d=>out+=d);p.on('close',c=>c?no(Error(what+' failed')):ok(JSON.parse(out)))});
(async()=>{
  if(process.argv[2]==='--one'){process.stdout.write(JSON.stringify(await one(process.argv[3])));return}
  const base=path.resolve(process.argv[2]||''),now=path.resolve(__dirname,'../app/src/main/assets/www'),times=+process.argv[3]||2;if(!process.argv[2]||!fs.existsSync(path.join(base,'index.html')))throw Error('Give the folder of the version to compare with');
  const got={};for(const what of [...Object.keys(MODES),'memory']){const a=[],b=[];for(let i=0;i<times;i++){const [x,y]=await Promise.all(i%2?[child(what,now),child(what,base)].reverse():[child(what,base),child(what,now)]);a.push(x);b.push(y)}
    got[what]=Object.fromEntries(Object.keys(a[0]).map(k=>[k,{before:+median(a.map(x=>x[k])).toFixed(2),now:+median(b.map(x=>x[k])).toFixed(2),runs:[a.map(x=>+x[k].toFixed(2)),b.map(x=>+x[k].toFixed(2))]}]));console.error(what,JSON.stringify(got[what]))}
  const modes=Object.keys(MODES),mean=f=>Math.exp(modes.reduce((n,m)=>n+Math.log(f(got[m])),0)/modes.length),score={work:100*mean(g=>g.work.before/g.work.now),send:100*mean(g=>(g.send.before+.1)/(g.send.now+.1)),ram:100*mean(g=>g.ram.before/g.ram.now),memory:100*got.memory.memory.before/got.memory.memory.now};
  score.total=(score.work*score.send*score.ram*score.memory)**.25;for(const k in score)score[k]=Math.round(score[k]);console.log(JSON.stringify({score,got},null,1));
})().catch(e=>{console.error(e);process.exit(1)});
