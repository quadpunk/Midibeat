#!/usr/bin/env node
// From a version before M53 to this one. Its page loaded itself again when a new worker took over, with the menu already up, and its worker answered
// with saved scripts whatever build was asked for. The player must see one loading screen per start, and the next start must be the new version, whole.
'use strict';
const http=require('node:http'),fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict'),{chromium}=require('playwright');
const www=path.resolve(__dirname,'../app/src/main/assets/www');let page='old',files='old';
const mime={'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.css':'text/css','.json':'application/json','.webmanifest':'application/manifest+json','.png':'image/png','.mp3':'audio/mpeg','.woff2':'font/woff2'};
const cut=(s,from,to)=>{const i=s.indexOf(from),j=s.indexOf(to,i);assert(i>=0&&j>i,'found '+from);return s.slice(0,i)+s.slice(j)};
const old={
  'index.html':s=>cut(cut(s,'<script>/* A worker from before M53','<script>window.BBLogo&&'),'const take=w=>','navigator.serviceWorker.register(').replace(/navigator\.serviceWorker\.register\('sw\.js'.*/,"{const had=!!navigator.serviceWorker.controller;navigator.serviceWorker.addEventListener('controllerchange',()=>{if(had)location.reload()});navigator.serviceWorker.register('sw.js',{updateViaCache:'none'}).catch(()=>{})}").replace(/\?build=[^"]+/g,''),
  'brand.js':s=>s.replace('window.BBTaggedAssets=true',''),
  'sw.js':s=>cut(s,"if(build&&!V.endsWith('-build-'+build)",'// High assets are optional').replace("addEventListener('message'","addEventListener('install',()=>self.skipWaiting());self.addEventListener('message'").replace(/(-build-)[^']+/,'$1old')};
// A slow device: the page has time to ask for a worker, and to start, before it loads itself again. That brought the old worker back, with old scripts in the new page, and showed the menu for a moment between two loading screens.
const slow=s=>{const a='then(function(){location.reload()})';assert(s.includes(a));return s.replace(a,'then(function(){setTimeout(function(){location.reload()},4000)})')};
const server=http.createServer((q,s)=>{const n=new URL(q.url,'http://x').pathname.slice(1)||'index.html',f=path.join(www,n);if(!f.startsWith(www+path.sep)||!fs.existsSync(f)||!fs.statSync(f).isFile()){s.writeHead(404);return s.end()}
  let body=fs.readFileSync(f);if((n==='index.html'?page:files)==='old'&&old[n])body=old[n](body.toString());else if(n==='index.html')body=slow(body.toString());s.writeHead(200,{'Content-Type':mime[path.extname(n)]||'application/octet-stream','Cache-Control':'no-cache'});s.end(body)});
(async()=>{await new Promise(r=>server.listen(0,'127.0.0.1',r));const url='http://127.0.0.1:'+server.address().port+'/',sys='/opt/pw-browsers/chromium',exe=process.env.BB_CHROMIUM||(fs.existsSync(sys)&&fs.statSync(sys).isFile()?sys:undefined);
  const b=await chromium.launch({executablePath:exe,args:['--enable-webgl','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--no-sandbox']});
  const state=p=>p.evaluate(async()=>{const r=await navigator.serviceWorker.getRegistration();return {tagged:!!window.BBTaggedAssets,waiting:!!r?.waiting,control:!!navigator.serviceWorker.controller}});
  const start=async(p,seen)=>{seen.length=0;await p.goto('about:blank');await p.waitForTimeout(500);await p.goto(url);await p.waitForFunction(()=>document.getElementById('sceneLoading')?.hidden&&navigator.serviceWorker.controller,null,{timeout:60000})};
  try{for(const stale of [true,false]){page=files='old';const ctx=await b.newContext({viewport:{width:480,height:270}}),p=await ctx.newPage(),seen=[];await ctx.exposeFunction('dismissed',()=>seen.push(1));
    await ctx.addInitScript(()=>{localStorage.setItem('bb_profile',JSON.stringify({nick:'Demo'}));if(!localStorage.getItem('bb_settings'))localStorage.setItem('bb_settings',JSON.stringify({lang:'en',input:'virtual',graphics:'low',theme:'kids'}));
      let was=null;new MutationObserver(()=>{const e=document.getElementById('sceneLoading');if(e&&e.hidden!==was){was=e.hidden;if(was)dismissed()}}).observe(document,{subtree:true,childList:true,attributes:true,attributeFilter:['hidden']})});
    await start(p,seen);assert.equal((await state(p)).tagged,false,'the old version runs');
    // stale: the browser or the web host still has the old page, while the worker is new.
    files='new';page=stale?'old':'new';await start(p,seen);
    if(stale){await p.waitForFunction(async()=>!!(await navigator.serviceWorker.getRegistration())?.waiting,null,{timeout:45000});await p.waitForTimeout(2500);assert.equal(seen.length,1,'the old page is left alone');page='new';await start(p,seen)}
    await p.waitForTimeout(2500);assert.equal(seen.length,1,'one loading screen');assert.deepEqual(await state(p),{tagged:true,waiting:false,control:true},'the new version, whole');await ctx.close()}
    console.log('PASS: from an older version, one loading screen per start and no mixed scripts');
  }finally{await b.close();server.close()}
})().catch(e=>{console.error(e);process.exit(1)});
