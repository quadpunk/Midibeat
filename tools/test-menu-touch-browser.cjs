// Touch screens: the main menu has no gaps and no blank icons, and the scroll mark only shows while something is scrolled.
//   node tools/test-menu-touch-browser.cjs [screenshot directory]
'use strict';
const assert=require('node:assert/strict'),{open,page}=require('./ultra-page.cjs'),dir=process.argv[2];
(async()=>{const app=await open();try{for(const [lan,theme] of [[true,'adult'],[false,'adult'],[true,'kids']]){
  const {ctx,p,errors}=await page({browser:{newContext:async o=>{const c=await app.browser.newContext(o);if(lan)await c.addInitScript(()=>{window.BBLan=Object.fromEntries(['host','find','join','joinAddress','accept','drop','stop','send','sendData','open','look','settings'].map(k=>[k,()=>{}]))});return c}},url:app.url},{lang:'sv',theme},{viewport:{width:412,height:892},isMobile:true,hasTouch:true,deviceScaleFactor:2});
  await p.locator('#stVirt').click();await p.locator('#menu.on').waitFor();await p.waitForTimeout(500);if(dir)await p.screenshot({path:`${dir}/menu-${theme}-${lan?'app':'web'}.png`});
  const m=await p.evaluate(()=>{const b=[...document.querySelectorAll('#menu .menuActions .row button')].filter(x=>x.offsetParent&&x.id!=='bFile'),rows={};for(const x of b){const r=x.getBoundingClientRect();(rows[Math.round(r.top)]||=[]).push(r.width)}
    const w=document.querySelector('#menu .panel').clientWidth;return {rows:Object.values(rows).map(r=>r.length===2||r[0]>w*.8),blank:b.filter(x=>!getComputedStyle(x).getPropertyValue('--ic')).map(x=>x.id),bar:(e=>e.offsetWidth-e.clientWidth-2*e.clientLeft)(document.querySelector('#menu .panel'))}});
  assert(m.rows.every(Boolean),'no gap in the menu '+JSON.stringify(m));assert.deepEqual(m.blank,[],'every button has its icon');assert(m.bar<=0,'no bar beside the content '+m.bar);
  await p.setViewportSize({width:360,height:480});await p.waitForTimeout(400);await p.locator('#menu .panel[data-scroll]').waitFor();
  const e=await p.evaluate(async()=>{const e=[...document.querySelectorAll('.scr.on .panel,.scr.on *')].find(x=>x.scrollHeight>x.clientHeight+30&&/auto|scroll/.test(getComputedStyle(x).overflowY));if(!e)return null;e.scrollTop=20;await new Promise(r=>setTimeout(r,120));const k=document.getElementById('scrollMark'),r=k?.getBoundingClientRect(),b=e.getBoundingClientRect(),during=+getComputedStyle(k).opacity;const inside=r.right<=b.right&&r.top>=b.top&&r.bottom<=b.bottom&&r.width<=4;await new Promise(r=>setTimeout(r,1400));return {during,inside,after:+getComputedStyle(k).opacity}});
  assert(e,'something to scroll in a low window');assert(e.during>.8&&e.inside&&e.after===0,JSON.stringify(e));
  assert.deepEqual(errors,[]);await ctx.close()}
  console.log('PASS touch menu: full rows, icons, scroll mark comes and goes')}finally{await app.close()}})().catch(e=>{console.error(e);process.exit(1)});
