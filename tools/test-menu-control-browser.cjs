#!/usr/bin/env node
// The whole game from one MIDI device, from the very first start: no mouse, no keyboard, nothing set up. A pretended BeatStep; also a knob with an end stop, and a browser that has not allowed MIDI yet.
'use strict';
const assert=require('node:assert/strict'),{open,page}=require('./ultra-page.cjs'),OUT=process.argv[2]||'';
(async()=>{const app=await open();
 const run=async(label,{name,settings={},win=true,state='prompt',size=[960,600]},test)=>{if(process.env.ONLY&&!label.includes(process.env.ONLY))return;
  const {ctx,p,errors}=await page(app,{graphics:'low',ultra:false,engine:'classic',...settings},{viewport:{width:size[0],height:size[1]}});
  await ctx.addInitScript(({name,win,state})=>{localStorage.removeItem('bb_asked');window.__asked=0;const i={id:'in',name,type:'input',state:'connected'},o={id:'out',name,type:'output',state:'connected',send:d=>window.__sent.push([...d])};window.__sent=[];
    const acc={inputs:new Map([['in',i]]),outputs:new Map([['out',o]]),onstatechange:null};navigator.requestMIDIAccess=async()=>{window.__asked++;while(window.__slow)await new Promise(r=>setTimeout(r,50));return acc};if(win)window.BBWindow={toggle(){},ask(){},awake(){}};
    const q=navigator.permissions.query.bind(navigator.permissions);navigator.permissions.query=d=>d.name==='midi'?Promise.resolve({state}):q(d);
    window.__midi=(a,b,c)=>i.onmidimessage?.({data:[a,b,c],timeStamp:performance.now(),target:i})},{name,win,state});
  await p.reload();await p.locator('#start.on').waitFor();
  const u={p,pic:n=>OUT?p.screenshot({path:OUT+n+'.png'}):null,mark:()=>p.evaluate(()=>document.querySelector('.bb-tv-focus')?.id||document.querySelector('.bb-tv-focus')?.textContent.trim()||''),
    send:async(...d)=>{await p.evaluate(d=>__midi(...d),d);await p.waitForTimeout(90)},knob:v=>u.send(0xB0,104,v),ok:async()=>{await u.send(0xB0,105,127);await u.send(0xB0,105,0)},back:async()=>{await u.send(0xB0,103,127);await u.send(0xB0,103,0)},
    // Turn until a certain button is marked. Every step has to move the mark.
    to:async id=>{await u.knob(1);for(let i=0;i<140;i++){if(await u.mark()===id)return i;await u.knob(1)}throw Error('never came to '+id+', at '+await u.mark())},on:id=>p.locator('#'+id+'.on').waitFor()};
  await test(u);assert.deepEqual(errors,[]);await ctx.close();console.log('PASS '+label)};
 try{await Promise.all([
  run('first start with nothing but a BeatStep',{name:'Arturia BeatStep'},async u=>{const {p}=u;
    await p.waitForFunction(()=>__sent.some(m=>m[8]===1&&m[9]===0x58&&m[10]===8)); // Play and Stop have become buttons
    await p.waitForFunction(()=>document.querySelector('#sceneLoading').hidden);
    await u.to('stMidi');assert.equal(await p.locator('#bbTvHint').textContent(),'The large knob: choose  •  Shift: open  •  Stop: back');await u.pic('start');
    await u.ok();await u.on('wiz');
    // Play was pressed too: the sequencer plays, but teaches no pad. Stop ends it and the pad set-up stays open.
    for(let i=0;i<3;i++){await u.send(0x9E,60,100);await u.send(0x8E,60,0)}assert.equal(await p.evaluate(()=>document.querySelectorAll('#wiz.on').length&&Object.keys(__bb.S?.map8||{}).length),0);assert.match(await p.locator('#graphicsNotice').textContent(),/Press Stop/);await u.pic('sequencer');
    await u.send(0x9E,60,100);await u.send(0xB0,103,127);assert(await p.locator('#graphicsNotice').isHidden());await u.on('wiz');for(let i=0;i<8&&!await p.locator('#wizDone').isEnabled().catch(()=>false);i++)await u.send(0x90,36+i,100);
    for(let i=0;i<9;i++){await u.send(0x90,36+i,100);await u.send(0x80,36+i,0)}
    await u.pic('guide');assert.equal(await u.mark(),'wizDone','the next button is chosen');await u.ok();await u.on('menu');await u.pic('menu');
    const a=await u.mark();await u.knob(1);const b=await u.mark();await u.knob(127);assert.equal(await u.mark(),a);assert.notEqual(a,b,'one step, one button');
    await p.evaluate(()=>{document.querySelector('#bSet').click()});await u.on('set');for(const t of ['Next or previous button: the large knob','Open or press: Shift','Back: Stop','Pause while you play: Stop'])assert((await p.locator('#mbDev .mbKeys').innerText()).includes(t),t);await p.locator('#mbDev .mbMenuCtl').scrollIntoViewIfNeeded();await u.pic('settings');await u.back();await u.on('menu');await u.to('bDemo');await u.ok();await u.on('demo');await u.back();await u.on('menu');await u.to('bDemo');await u.ok();await u.on('demo');
    for(let i=0;i<30&&!await p.evaluate(()=>!!document.querySelector('.bb-tv-focus')?.closest('[data-demo="short"]'));i++)await u.knob(1);await u.ok();await u.on('song');
    await u.to('bSongGo');await u.ok();await p.waitForFunction(()=>__bb.game.on&&__bb.game.mode==='game'&&__bb.game.lastSt>.2);
    await u.knob(1);await u.ok();assert.equal(await p.evaluate(()=>__bb.game.paused),false,'the wheel and Shift do nothing during a song');
    const before=await p.evaluate(()=>JSON.stringify(__bb.game.stats||__bb.game.score));await u.send(0x9E,36,100);await u.send(0x9E,60,100);assert.equal(await p.evaluate(()=>JSON.stringify(__bb.game.stats||__bb.game.score)),before,'nor does the sequencer');assert(await p.locator('#graphicsNotice').isHidden(),'and no text over the song');await u.send(0xB0,103,127);assert.equal(await p.evaluate(()=>__bb.game.paused),false);
    await u.back();await p.waitForFunction(()=>__bb.game.paused);await u.pic('pause');await u.to('bQuit');await u.ok();await p.waitForFunction(()=>!__bb.game.on);
    await p.mouse.click(5,5);assert.equal(await u.mark(),'','the mouse takes over');assert.equal(await p.evaluate(()=>document.body.classList.contains('bb-knob')),false)}),
  run('a knob with an end stop, and values',{name:'Launchkey Mini MK3',settings:{input:'midi',led:false}},async u=>{const {p}=u;await p.waitForFunction(()=>__asked>0&&document.querySelector('#sceneLoading').hidden);
    const pot=v=>u.send(0xB0,21,v);await pot(40);const first=await u.mark();await pot(41);assert.equal(await u.mark(),first,'a small movement is nothing');await pot(44);const next=await u.mark();assert.notEqual(next,first);await pot(40);assert.equal(await u.mark(),first,'and back');
    // Held at the end it goes on to the last one, and stops there. Turned back, it goes the other way.
    await pot(127);let last='',same=0;while(same<5){const m=await u.mark();same=m===last?same+1:0;last=m;await p.waitForTimeout(150)}await pot(123);assert.notEqual(await u.mark(),last);
    // A slider: OK opens it, the knob points at the value, OK keeps it and Back puts it back.
    await p.evaluate(()=>document.querySelector('#stContinue').click());await u.on('menu');await p.evaluate(()=>document.querySelector('#bSet').click());await u.on('set');
    await p.evaluate(()=>{const v=document.querySelector('#vid'),t=v.closest('[role=tabpanel]');document.querySelector(`#set [aria-controls="${t.id}"]`).click();for(const d of t.querySelectorAll('details'))d.open=true});await p.waitForTimeout(200);
    let v=123;for(let i=0;i<60&&await u.mark()!=='vid';i++){if(v>8)await pot(v-=4);else{await pot(0);await p.waitForTimeout(150)}}
    if(await u.mark()!=='vid'){v=0;for(let i=0;i<120&&await u.mark()!=='vid';i++){if(v<120)await pot(v+=4);else{await pot(127);await p.waitForTimeout(120)}}}
    assert.equal(await u.mark(),'vid');await u.send(0xB0,115,127);await u.send(0xB0,21,127);assert.equal(await p.locator('#vid').inputValue(),await p.locator('#vid').getAttribute('max'));
    await u.send(0xB0,103,127);assert.notEqual(await p.locator('#vid').inputValue(),await p.locator('#vid').getAttribute('max'),'Back puts it back')}),
  run('a browser is not asked at the start',{name:'Arturia BeatStep',win:false},async u=>{await u.p.waitForTimeout(1500);assert.equal(await u.p.evaluate(()=>__asked),0);
    await u.p.locator('#stMidi').click();await u.on('wiz');assert(await u.p.evaluate(()=>__asked)>0)}),
  run('the question about MIDI is easy to see',{name:'Arturia BeatStep',win:false},async u=>{const {p}=u;assert.equal(await p.locator('#midiAsk').isVisible(),false);
    await p.evaluate(()=>{window.__asked=0;window.__slow=true});await p.locator('#stMidi').click();await p.locator('#midiAsk').waitFor();assert.match(await p.locator('#midiAsk').innerText(),/Allow MIDI[\s\S]*small box at the top left/);await u.pic('ask');
    await p.evaluate(()=>{window.__slow=false});await p.locator('#midiAsk').waitFor({state:'hidden'});await u.on('wiz')}),
  run('a browser that has allowed MIDI',{name:'Arturia BeatStep',win:false,state:'granted'},async u=>{await u.p.waitForFunction(()=>__asked>0&&document.querySelector('#sceneLoading').hidden);await u.to('stMidi')}),
 ])}finally{await app.close()}
})().catch(e=>{console.error(e);process.exit(1)});
