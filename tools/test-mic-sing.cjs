// The view and the judging of singing with Mic/IN: one bar at a time, any octave, and how much of the bar was in tune.
'use strict';
const assert=require('node:assert/strict'),{bars,track,fold,NEAR}=require('../app/src/main/assets/www/mic-sing.js');
const messy=[{t:1,end:3,p:60},{t:1.01,end:2,p:64},{t:2,end:2.4,p:62},{t:5,end:5.02,p:57},{t:6,p:58},{t:7,end:8,p:59,demo:true}],b=bars(messy);
assert(b.length>=4);for(let i=1;i<b.length;i++)assert(b[i-1].end<b[i].t,'one bar at a time');
assert.equal(fold(48,60),60);assert.equal(fold(73,60),61);assert.equal(fold(59,60),59);
// Share of the bar sung in tune -> judgement; the octave does not matter, a wrong tone and silence are misses.
const sing=(share,off,near=1)=>{const l=bars([{t:1,end:2,p:60}]),k=track(l,near);for(let t=1;t<1+share;t+=.01)k.voice(t,60+off);let q=null;k.over(2.5,x=>q=x.q);return q};
assert.equal(sing(1,0),0);assert.equal(sing(1,-12),0);assert.equal(sing(1,24.5),0);assert.equal(sing(.5,0),1);assert.equal(sing(.25,0),2);assert.equal(sing(.05,0),-1);assert.equal(sing(0,0),-1);assert.equal(sing(1,3),-1);
assert.equal(sing(1,1.5,NEAR.veryeasy),0);assert.equal(sing(1,1.5,NEAR.hard),-1);
// Each bar is judged once. A gap in the readings is not counted as singing.
{const l=bars([{t:1,end:2,p:60},{t:2.2,end:3,p:62}]),k=track(l,1);k.voice(1,60);k.voice(1.9,60);let n=0;k.over(4,()=>n++);k.over(5,()=>n++);assert.equal(n,2);assert.equal(l[0].q,-1)}
console.log('PASS singing: bars, octaves and judging');
