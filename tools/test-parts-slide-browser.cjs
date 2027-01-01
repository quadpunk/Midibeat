// A run on the guitar is one note that moves: pressed pad by pad, with the hand in the air between, dragged with a finger; never followed or let go early it is a miss.
//   node tools/test-parts-slide-browser.cjs [OUT_PREFIX for screenshots, or -] [2d|3d]
'use strict';
const assert=require('node:assert/strict'),{open,page}=require('./ultra-page.cjs'),{versionOf}=require('../app/src/main/assets/www/parts.js'),out=process.argv[2]!=='-'&&process.argv[2],only=process.argv[3];
function wav(seconds){const sr=44100,n=sr*seconds,b=Buffer.alloc(44+n*2);b.write('RIFF');b.writeUInt32LE(36+n*2,4);b.write('WAVEfmt ',8);b.writeUInt32LE(16,16);b.writeUInt16LE(1,20);b.writeUInt16LE(1,22);b.writeUInt32LE(sr,24);b.writeUInt32LE(sr*2,28);b.writeUInt16LE(2,32);b.writeUInt16LE(16,34);b.write('data',36);b.writeUInt32LE(n*2,40);
  for(let i=0;i<n;i++){const u=i/sr%.5;b.writeInt16LE(Math.sin(2*Math.PI*55*u)*Math.exp(-u*14)*24000|0,44+i*2)}return b}
// Seven runs of three tones, .4 s apart, with a rest after each.
const RUNS=7,notes=Array.from({length:RUNS*3},(_,i)=>{const r=i/3|0,k=i%3,t=3+r*2.4+k*.4;return [t,t+.4,45+[0,2,4][r%2?2-k:k],.9]});
(async()=>{const app=await open();try{for(const look of [{graphics:'low',ultra:false,engine:'classic'},{graphics:'high'}]){const name=look.graphics==='low'?'2d':'3d';if(only&&only!==name)continue;
  const {ctx,p,errors}=await page(app,{...look,challenge:false,diff:'hard'},{viewport:{width:960,height:540},hasTouch:true});await p.locator('#stVirt').click();await p.locator('#menu.on').waitFor();await p.locator('#file').setInputFiles([{name:'Test.wav',mimeType:'audio/wav',buffer:wav(20)}]);await p.locator('#song.on #bSongGo').waitFor();
  await p.evaluate(x=>new Promise(r=>{const q=indexedDB.open('beatblobs',1);q.onsuccess=()=>{const s=q.result.transaction('songs','readwrite').objectStore('songs'),g=s.getAll();g.onsuccess=()=>{s.put(Object.assign(g.result[0],{guitar:x})).onsuccess=()=>r()}}}),{v:versionOf('guitar'),notes});
  const start=async()=>{await p.locator('#partSeg [data-p="guitar"]').click();await p.waitForFunction(()=>__bb.game.part==='guitar'||document.querySelector('#few.on'));if(await p.locator('#few.on').count())await p.locator('#bFewPlay').click();await p.waitForFunction(()=>__bb.game.part==='guitar');
    await p.locator('#songDiffSeg [data-d="hard"]').click();await p.locator('#songModeSeg [data-m="0"]').click();await p.locator('#bSongGo').click();await p.waitForFunction(()=>__bb.game.on&&__bb.game.mode==='game',null,{timeout:120000})};
  await start();
  // The input clock uses vNow as the origin. Do not schedule every event
  // against page load while the first rendered frame is still pending.
  await p.waitForFunction(()=>__bb.game.vNow>0);
  const made=await p.evaluate(()=>__bb.game.notes.filter(n=>!n.bomb).map(n=>[n.t,n.holdEnd,n.slide?.legs.map(x=>x.lane)]));
  assert.equal(made.length,RUNS,JSON.stringify(made));for(const [t,e,l] of made){assert.equal(l.length,3);assert(Math.abs(l[2]-l[0])===2&&l[1]*2===l[0]+l[2],JSON.stringify(l));assert(Math.abs(e-t-1.2)<.03)}
  // Every press and release happens at its own time in the song, between two pictures, as from a hand, whatever the picture rate of the test machine.
  const got=await p.evaluate(()=>new Promise(done=>{const g=__bb.game,clock=()=>g.lastSt+(performance.now()-g.vNow)/1000,N=g.notes.filter(n=>n.slide),T=n=>n.slide.legs.map(x=>x.t),r=[];
    const up=(id,at)=>{const e=new PointerEvent('pointerup',{pointerId:id});Object.defineProperty(e,'timeStamp',{value:performance.now()-(clock()-at)*1000});dispatchEvent(e)},down=(n,k,id,at)=>__bb.rules.judge(n.slide.legs[k].ins,at,null,'touch:'+id,'touch',n.slide.legs[k].lane);
    const plays=[n=>{const [a,b,c]=T(n);return [[a,0,1],[b,1,2],[b+.05,-1,1],[c,2,3],[c+.05,-1,2],[n.holdEnd,-1,3]]}, // pad by pad
      n=>{const [a,b,c]=T(n);return [[a,0,1],[b-.1,-1,1],[b+.1,1,1],[c-.1,-1,1],[c+.1,2,1],[n.holdEnd+.1,-1,1]]}, // one finger, in the air between
      n=>{const [a,b,c]=T(n);return [[a,0,1],[b-.35,1,2],[b+.1,-1,1],[c-.38,2,3],[c+.1,-1,2],[n.holdEnd,-1,3]]}, // the next pad pressed long before
      n=>{const [a]=T(n);return [[a,0,1],[n.holdEnd,-1,1]]}, // never moves
      n=>{const [a]=T(n);return [[a,0,1],[a+.1,-1,1]]}, // lets go at once
      n=>{const [a,b]=T(n);return [[a,0,1],[b,1,2],[b+.02,-1,1],[b+.1,-1,2]]}]; // lets go on the second pad
    const list=[];plays.forEach((f,i)=>{for(const [at,k,id] of f(N[i]))list.push({i,at,k,id:id+i*10})});list.sort((a,b)=>a.at-b.at);let i=0;const now=()=>({score:g.score,combo:g.combo,miss:g.cnt[3],strays:g.strays,all:g.cnt.reduce((a,b)=>a+b)}),open={};
    const timer=setInterval(()=>{const t=clock();while(i<list.length&&list[i].at<=t){const x=list[i++],n=N[x.i];if(x.k===0){g.combo=5;open[x.i]=now()}if(x.k>=0)down(n,x.k,x.id,x.at);else up(x.id,x.at)}
      plays.forEach((_,k)=>{if(!r[k]&&open[k]&&N[k].st&&N[k].st!==4)r[k]={before:open[k],end:now(),st:N[k].st,at:N[k].slide.at}});if(r.filter(Boolean).length===plays.length||!g.on){clearInterval(timer);done(r)}},4)}));
  console.log(name,JSON.stringify(got));assert.equal(got.length,6);assert.deepEqual(got.map(x=>x.st),[1,1,1,2,2,2]);
  for(const x of got.slice(0,3)){assert.equal(x.at,2);assert.equal(x.end.combo,6,'counted once');assert.equal(x.end.miss,x.before.miss);assert(Math.abs(x.end.score-x.before.score-(100+2*100+1.2*100)*.8)<6,'the head, both turns and the time it is held, with No Fail')}
  for(const x of got){assert.equal(x.end.strays,x.before.strays,'pads of the run are never stray');assert.equal(x.end.all,x.before.all+1)}
  // The last one with one finger on the glass, dragged from pad to pad.
  const drag=await p.evaluate(()=>new Promise(done=>{const g=__bb.game,clock=()=>g.lastSt+(performance.now()-g.vNow)/1000,n=g.notes.filter(n=>n.slide)[6],L=n.slide.legs,c=document.querySelector('canvas'),X=lane=>innerWidth/2+(lane-1.5)*innerWidth*.1;
    const send=(type,lane,at)=>{const e=new PointerEvent(type,{pointerId:91,pointerType:'touch',bubbles:true,clientX:X(lane),clientY:innerHeight*.87});Object.defineProperty(e,'timeStamp',{value:performance.now()-(clock()-at)*1000});c.dispatchEvent(e)};
    const list=[[L[0].t,'pointerdown',L[0].lane],[L[0].t+.05,'pointermove',L[0].lane],[L[1].t-.08,'pointermove',L[1].lane],[L[2].t+.06,'pointermove',L[2].lane],[n.holdEnd,'pointerup',L[2].lane]],seen=[];let i=0;
    const timer=setInterval(()=>{while(i<list.length&&list[i][0]<=clock()){const [at,type,lane]=list[i++];send(type,lane,at);seen.push([n.st,n.slide.at])}if(i===list.length){clearInterval(timer);done(seen)}},4)}));
  console.log(name,'finger',JSON.stringify(drag));assert.deepEqual(drag,[[4,0],[4,0],[4,1],[4,2],[1,2]]);
  if(out){const shot=async(at,what)=>{await p.waitForFunction(t=>{if(__bb.game.on&&!__bb.game.paused&&__bb.game.lastSt>=t){__bb.ctx().suspend();return true}},at,{polling:'raf'});await p.waitForTimeout(700);await p.screenshot({path:out+'-'+name+'-'+what+'.png'});await p.evaluate(()=>__bb.ctx().resume())};
    await p.keyboard.press('Escape');await p.locator('#pause.on').waitFor();await p.locator('#bRestart').click();await p.waitForFunction(()=>__bb.game.on&&!__bb.game.paused&&__bb.game.lastSt<2.5);await shot(2.6,'coming');
    await p.evaluate(()=>{const g=__bb.game,n=g.notes.find(n=>n.slide);__bb.rules.judge(n.ins,n.t,null,'touch:95','touch',n.lane)});await shot(3.22,'held')}
  // Pads that turn out not to hold: what is left of the runs is played tone by tone.
  assert.deepEqual(errors,[]);await ctx.close()}
  console.log('PASS runs on the guitar: pad by pad, dragged, and missed')}finally{await app.close()}})().catch(e=>{console.error(e);process.exit(1)});
