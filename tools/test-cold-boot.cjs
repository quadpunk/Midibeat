#!/usr/bin/env node
// Clean Chromium profile: startup closes the cover once and cached files support an offline restart.
'use strict';
const http=require('node:http'),fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict'),{chromium}=require('playwright');
const www=path.resolve(__dirname,'../app/src/main/assets/www');let version='A';const asked=[];
const mime={'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.css':'text/css','.json':'application/json','.webmanifest':'application/manifest+json','.png':'image/png','.mp3':'audio/mpeg','.woff2':'font/woff2'};
const server=http.createServer((q,s)=>{const n=new URL(q.url,'http://x').pathname.slice(1)||'index.html',f=path.join(www,n);if(!f.startsWith(www+path.sep)||!fs.existsSync(f)||!fs.statSync(f).isFile()){s.writeHead(404);return s.end()}
  let body=fs.readFileSync(f);if(n==='index.html')body=body.toString().replace(/\?build=[^"]+/g,'?build='+version).replace(/const ASSET_REV='[^']*'/,`const ASSET_REV='${version}'`);if(n==='sw.js')body=body.toString().replace(/(-build-)[^']+/,'$1'+version);
  if(n==='ultra-performer.js'||n==='graphics/ultra-performer-neon.js'){body=body+`\n;(self.__v||(self.__v={}))[${JSON.stringify(path.basename(n))}]='${version}';`;asked.push(version+' '+q.url)}
  s.writeHead(200,{'Content-Type':mime[path.extname(n)]||'application/octet-stream','Cache-Control':/index\.html|sw\.js/.test(n)?'no-cache':'max-age=86400'});s.end(body)});
(async()=>{await new Promise(r=>server.listen(0,'127.0.0.1',r));const url='http://127.0.0.1:'+server.address().port+'/',sys='/opt/pw-browsers/chromium',exe=process.env.BB_CHROMIUM||(fs.existsSync(sys)&&fs.statSync(sys).isFile()?sys:undefined);
  const b=await chromium.launch({executablePath:exe,args:['--enable-webgl','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--no-sandbox']});
  try{const ctx=await b.newContext({viewport:{width:640,height:360}});const p=await ctx.newPage();let loads=0;const errors=[];
    p.on('load',()=>loads++);p.on('pageerror',e=>errors.push(String(e)));
    await ctx.addInitScript(()=>{
      window.bootEvents=[];
      new MutationObserver(ms=>{for(const m of ms)if(m.target.id==='sceneLoading'&&m.oldValue!==m.target.getAttribute('hidden'))bootEvents.push(m.target.hidden)})
        .observe(document,{subtree:true,attributes:true,attributeOldValue:true,attributeFilter:['hidden']});
    });
    await p.goto(url,{timeout:90000});
    await p.waitForFunction(()=>navigator.serviceWorker.controller&&document.querySelector('#sceneLoading')?.hidden,null,{timeout:90000});
    await p.waitForTimeout(2000);
    assert.equal(loads,1);assert.deepEqual(await p.evaluate(()=>bootEvents),[true]);assert.deepEqual(errors,[]);
    console.log('PASS empty profile, one page load, one dismissal');
    await ctx.setOffline(true);
    await p.reload({timeout:90000});await p.waitForFunction(()=>document.querySelector('#sceneLoading')?.hidden,null,{timeout:60000});
    assert.deepEqual(errors,[]);assert(await p.evaluate(()=>!!window.BBTaggedAssets&&!!window.BBUltraBand));
    console.log('PASS offline startup');
  }finally{await b.close();server.close()}
})().catch(e=>{console.error(e);console.error(asked);process.exit(1)});
