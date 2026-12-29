#!/usr/bin/env node
// Two players as a team: how the drum kit is split, who can play what, shared points and crowd, and the team's records.
'use strict';
const assert=require('node:assert/strict'),C=require('../app/src/main/assets/www/coop.js');
// Every sound goes to exactly one half, and every half has four pads.
const all=Array.from({length:64},(_,i)=>({t:i*.25,ins:i%8,s:1})),low=C.half(all,'low',.5),high=C.half(all,'high',.5);
assert.equal(low.length+high.length,all.length);for(const h of [low,high])assert.deepEqual([...new Set(h.map(n=>n.pad))].length>=3,true);
assert.deepEqual([...new Set(low.map(n=>n.ins))].sort(),[0,1,2,5,6]);assert.deepEqual([...new Set(high.map(n=>n.ins))].sort(),[3,4,7]);assert(all.every(n=>n.pad===undefined),'the song\'s own notes are left alone');
// The hi-hat goes from hand to hand and starts over after a pause.
const hats=[0,.25,.5,.75,1,3,3.25].map(t=>({t,ins:3}));assert.deepEqual(C.half(hats,'high',.5).map(n=>n.pad),[0,1,0,1,0,0,1]);
// Sounds put together by an easy level come apart again.
assert.deepEqual(C.half([{t:0,ins:3,sourceIns:7},{t:1,ins:5,sourceIns:6},{t:2,ins:3,sourceIns:4}],'high').map(n=>[n.ins,n.pad]),[[7,3],[4,2]]);
// Different instruments for the two, and the last one to choose decides.
const with3=['low','high','drums','sing','bass','guitar'],kit=['low','high'];
for(const list of [kit,with3])for(const a of list)for(const b of list)for(const keep of [0,1]){const p=C.fit([a,b],list,keep);assert(!C.clash(p[0],p[1]),p.join());assert(p.every(x=>list.includes(x)));if(!C.clash(a,b))assert.deepEqual(p,[a,b]);else assert.equal(p[keep],[a,b][keep])}
assert.deepEqual(C.fit([undefined,'x'],kit),['low','high']);assert.deepEqual(C.fit(['bass','high'],kit),['low','high'],'a choice from another version of the game');
// Points add up; when both have a streak they count double.
const t=C.team();t.told(1,500,9);t.told(2,300,9);assert.equal(t.score,800);assert.equal(t.told(1,600,10),false);assert.equal(t.told(2,400,10),true);assert(t.together);assert.equal(t.score,1000);
t.told(1,700,11);assert.equal(t.score,1200);assert.equal(t.bonus,100);assert.equal(t.told(2,400,0),true);assert(!t.together);t.told(1,800,12);assert.equal(t.score,1300);assert.equal(t.times,1);
// One crowd: both keep it, both can lose it.
assert.equal(t.life,.75);t.crowd(.5);assert.equal(t.life,1);for(let i=0;i<20;i++)t.crowd(-.06);assert.equal(t.life,0);
// The result weighs every note alike.
const r=C.result([{score:800,acc:100,notes:30},{score:400,acc:50,notes:10}],t);assert.equal(r.acc,88);assert.equal(r.grade,'A');assert.equal(r.score,1300);assert.equal(C.result([{acc:100,notes:1,failed:true},{acc:100,notes:1,failed:true}],t).grade,'–');
// Records: same game whoever sits where, only a better result replaces, damaged data is thrown away, a backup keeps the best of both.
const mem={},store={get:(k,d)=>k in mem?JSON.parse(mem[k]):d,set:(k,v)=>{mem[k]=JSON.stringify(v)}},key=C.gameKey([{part:'low',diff:'easy'},{part:'high',diff:'hard'}]);assert.equal(key,C.gameKey([{part:'high',diff:'hard'},{part:'low',diff:'easy'}]));assert.notEqual(key,C.gameKey([{part:'low',diff:'hard'},{part:'high',diff:'easy'}]));
assert.deepEqual(C.save(store,'demo:short',key,{score:100,acc:80},['A','B'],1),{old:null,best:true});assert.equal(C.save(store,'demo:short',key,{score:90,acc:99},['C','D'],2).best,false);assert.deepEqual(C.best(store,'demo:short',key).names,['A','B']);
assert.deepEqual(C.clean({a:{k:{score:-1}},b:5,c:{k:{score:'9'}}}),{});assert.deepEqual(C.clean([1]),{});assert.equal(C.merge(mem.coopBestV1&&JSON.parse(mem.coopBestV1),{'demo:short':{[key]:{score:300}}})['demo:short'][key].score,300);
assert.equal(Object.keys(C.clean(Object.fromEntries(Array.from({length:500},(_,i)=>['s'+i,{k:{score:1,at:i}}])))).length,400);
console.log('PASS the team: kit halves, parts, shared points and crowd, records');
