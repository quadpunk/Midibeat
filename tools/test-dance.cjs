#!/usr/bin/env node
// Dance steps: on the song's own hits, feet take turns, the same bar is stepped the same way, more on harder levels, and always the same for the same song.
'use strict';
const assert=require('node:assert/strict'),path=require('node:path'),fs=require('node:fs'),www=path.join(__dirname,'../app/src/main/assets/www'),D=require(path.join(www,'dance.js'));
const song=(beat,off)=>{const h=[];for(let bar=0;bar<24;bar++)for(let s=0;s<16;s++){const t=off+(bar*16+s)*beat/4;if(s===0||s===8||s===10&&bar%2)h.push({t,ins:0,acc:0});if(s===4||s===12)h.push({t,ins:1,acc:1});if(s%2===0)h.push({t,ins:3,acc:0});if(s===0&&bar%8===0)h.push({t,ins:7,acc:1});if(bar%8===7&&s>11)h.push({t,ins:5,acc:0})}return h.sort((a,b)=>a.t-b.t)};
for(const [beat,off] of [[.5,.3],[.4,1.1],[.62,0]]){const hits=song(beat,off),opt={beat,offset:off,duration:24*4*beat+2};let before=0;
 for(const diff of ['veryeasy','easy','medium','adv','hard']){const n=D.chart(hits,{...opt,diff}),at=[...new Set(n.map(x=>x.t))];assert.deepEqual(n,D.chart(hits,{...opt,diff}));
  assert.ok(n.every(x=>hits.some(h=>h.t===x.t)),'every step is on a hit of the song');assert.ok(n.every(x=>x.pad>=0&&x.pad<4&&x.ins===D.PADS[x.pad]));
  assert.ok(at.length>=before,diff+' has at least as many steps');before=at.length;for(let i=1;i<at.length;i++)assert.ok(at[i]-at[i-1]>=D.LEVEL[diff].gap-.02,diff+': room between steps');
  const c=[0,1,2,3].map(l=>n.filter(x=>x.pad===l).length/n.length);assert.ok(Math.min(...c)>.1&&Math.max(...c)<.45,diff+' uses all arrows: '+c);
  let run=1;for(let i=1;i<n.length;i++){run=n[i].pad===n[i-1].pad?run+1:1;assert.ok(run<=4,diff+': never the same arrow on and on')}
  const jumps=n.length-at.length;if(['veryeasy','easy'].includes(diff))assert.equal(jumps,0);else assert.ok(jumps>2,diff+' jumps');
  for(const x of n)if(x.end){const next=at.find(t=>t>x.t)??opt.duration;assert.ok(x.end-x.t>.2&&x.end<next,'let go before the next step')}
  if(diff!=='veryeasy')assert.ok(n.some(x=>x.end),diff+' has long notes')}
 // Off by an eighth in the analysis: the strong hits are still the ones that are stepped.
 if(beat<.5)continue; // at 150 beats a minute Easy steps on every other beat, and either half will do
 const a=D.chart(hits,{...opt,diff:'easy'}).map(x=>x.t),b=D.chart(hits,{...opt,offset:off+beat/2,diff:'easy'}).map(x=>x.t);assert.ok(a.filter(t=>b.includes(t)).length>a.length*.7)}
assert.deepEqual(D.chart([],{diff:'hard'}),[]);assert.ok(D.chart([{t:1,ins:0}],{diff:'easy',beat:0}).length===1);
const html=fs.readFileSync(path.join(www,'index.html'),'utf8'),sw=fs.readFileSync(path.join(www,'sw.js'),'utf8');assert.ok(html.includes('<script src="dance.js?build=')&&sw.includes('"dance.js"'));
console.log('PASS dance steps');
