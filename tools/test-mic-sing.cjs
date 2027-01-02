// The view and the judging of singing with Mic/IN: one bar at a time, any octave, and how much of the bar was in tune.
'use strict';
const assert=require('node:assert/strict'),S=require('../app/src/main/assets/www/mic-sing.js'),{bars,track,fold,NEAR}=S;
const messy=[{t:1,end:3,p:60},{t:1.01,end:2,p:64},{t:2,end:2.4,p:62},{t:5,end:5.02,p:57},{t:6,p:58},{t:7,end:8,p:59,demo:true}],b=bars(messy);
assert(b.length>=4);for(let i=1;i<b.length;i++)assert(b[i-1].end<b[i].t,'one bar at a time');
assert.equal(fold(48,60),60);assert.equal(fold(73,60),61);assert.equal(fold(59,60),59);
// Share of the bar sung in tune -> judgement; the octave does not matter, a wrong tone and silence are misses.
const sing=(share,off,near=1)=>{const l=bars([{t:1,end:2,p:60}]),k=track(l,near);for(let t=1;t<1+share;t+=.01)k.voice(t,60+off);let q=null;k.over(2.5,x=>q=x.q);return q};
assert.equal(sing(1,0),0);assert.equal(sing(1,-12),0);assert.equal(sing(1,24.5),0);assert.equal(sing(.5,0),1);assert.equal(sing(.25,0),2);assert.equal(sing(.05,0),-1);assert.equal(sing(0,0),-1);assert.equal(sing(1,3),-1);
assert.equal(sing(1,1.5,NEAR.veryeasy),0);assert.equal(sing(1,1.5,NEAR.hard),-1);
// Each bar is judged once. A gap in the readings is not counted as singing.
{const l=bars([{t:1,end:2,p:60},{t:2.2,end:3,p:62}]),k=track(l,1);k.voice(1,60);k.voice(1.9,60);let n=0;k.over(4,()=>n++);k.over(5,()=>n++);assert.equal(n,2);assert.equal(l[0].q,-1)}
// A bar has one size through the whole song, and its edge is where a tone stops counting: wide on easy levels, narrow on Hard.
{const N=[];for(let i=0;i<60;i++)N.push({t:i,end:i+.7,p:55+[0,2,4,7,12,3][i%6]+(i===30?24:0)});const L=d=>{const l=S.bars(N),T=S.track(l,S.NEAR[d]);return {l,T,w:2*T.size.near/T.size.span}},e=L('easy'),h=L('hard');
 assert(e.w>.17&&h.w<e.w*.65&&h.w>.05,'width '+e.w+' '+h.w);for(const b of e.l)assert(Math.abs(b.at-e.T.size.mid)+e.T.size.near<=e.T.size.span/2,'a whole bar is on the road');assert.equal(e.l[30].at%12,e.l[30].p%12,'a tone far outside is drawn in another octave');
 const v=e.T.voice(.3,55+1.5),w=e.T.voice(.35,55+1.7);assert(v.ok&&!w.ok&&Math.abs(v.y-e.l[0].at)<e.T.size.near&&Math.abs(w.y-e.l[0].at)>e.T.size.near,'inside the bar is right, outside is not')}
// One wrong reading does not move the dot, a new tone is reached softly within a quarter of a second, and it does not slide in after a silence.
{const f=S.follow();let y;for(let i=0;i<20;i++)y=f(i*.02,60,true).y;let far=0;for(let i=20;i<40;i++)far=Math.max(far,Math.abs(f(i*.02,i===25?67:60,i!==25).y-60));assert(far<.01,'a single jump '+far);
 const l=[];for(let i=40;i<60;i++)l.push(f(i*.02,65,true).y);assert(Math.max(...l.map((v,i)=>v-(l[i-1]??60)))<1.8,'glides');assert(l[12]>64.3,'there in time '+l[12]);assert.equal(f(3,50,true).y,50)}
console.log('PASS singing: bars, octaves and judging');
