// The privacy policy opens from the help in both languages, also offline, and the way back leads to the game.
'use strict';
const assert=require('node:assert/strict'),{open,page}=require('./ultra-page.cjs');
(async()=>{const app=await open();try{for(const lang of ['en','sv']){const {ctx,p,errors}=await page(app,{graphics:'low',ultra:false,lang},{viewport:{width:390,height:800}});
  await p.locator('#stVirt').click();await p.locator('#menu.on').waitFor();await p.locator('#bHelp').click();await p.locator('#bbHelp input').fill(lang==='en'?'privacy':'integritet');const a=p.locator('#bbHelp a[href^="privacy.html"]');await a.waitFor({state:'attached'});if(!await a.isVisible())await p.locator('#bbHelp details:has(a[href^="privacy.html"]) summary').click();await a.click();
  await p.waitForURL('**/privacy.html#'+lang);const y=await p.evaluate(l=>document.getElementById(l).getBoundingClientRect().top,lang);assert(y<400&&y>-50,lang+' '+y);assert.equal(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true,'no sideways scrolling');
  if(process.env.BB_SHOT)await p.screenshot({path:process.env.BB_SHOT.replace('.png','-'+lang+'.png')});
  assert.equal(await p.evaluate(()=>__bbBack()),1,'the back key stays in the app');await p.waitForURL('**/index.html');await p.locator('#start.on,#menu.on').first().waitFor();assert.deepEqual(errors,[]);await ctx.close()}
  console.log('PASS: privacy policy from the help and back')}finally{await app.close()}})().catch(e=>{console.error(e);process.exit(1)});
