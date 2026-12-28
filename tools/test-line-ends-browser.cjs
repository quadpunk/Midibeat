// The Windows program holds the game as it was checked out on Windows. With Windows line ends in every file, High must still load and stay in all three venues.
'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),{open,page,play}=require('./ultra-page.cjs');
assert(/^\* -text$/m.test(fs.readFileSync(path.resolve(__dirname,'../.gitattributes'),'utf8')),'a checkout keeps every file byte for byte');
(async()=>{const app=await open({crlf:true});try{await Promise.all(['neon','ibiza','metal'].map(async adultStyle=>{const {ctx,p,errors,status}=await page(app,{adultStyle,graphics:'low',ultra:false},{viewport:{width:480,height:270}});
  await p.evaluate(()=>setGraphics('ultra'));await p.waitForFunction(()=>!window.__bb.graphicsStatus().loading&&(window.__bb.graphicsStatus().ultra.active||window.__bb.S.graphics==='low'),null,{timeout:60000});
  const s=await status();assert.equal(await p.evaluate(()=>window.__bb.S.graphics+window.__bb.S.ultra),'hightrue',adultStyle+' stays in High');assert(s.ultra.active&&!s.ultra.failed,JSON.stringify(s));
  if(adultStyle==='neon'){await play(p);await p.waitForFunction(()=>window.__bb.graphicsStatus().ultra.active)}assert.deepEqual(errors,[]);await ctx.close()}));
  console.log('PASS: High loads with Windows line ends in all venues')}finally{await app.close()}})().catch(e=>{console.error(e);process.exit(1)});
