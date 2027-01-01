// A voice has one tone at a time. Whatever was heard, two tones of the singing never start together or lie over each other.
'use strict';
const assert=require('node:assert/strict'),P=require('../app/src/main/assets/www/parts.js');
let seed=7;const rnd=()=>(seed=(seed*16807)%2147483647)/2147483647;
let charts=0,tones=0;
for(let song=0;song<60;song++){
 const raw=[];let t=1;while(raw.length<220){t+=song%3===0?rnd()*.12:rnd()*.9;const long=song%3===1?rnd()*3:.05+rnd()*.6;raw.push([t,t+long,48+Math.floor(rnd()*24),.5+rnd()*.5]);if(rnd()<.1)raw.push([t,t+long*.7,60+Math.floor(rnd()*12),.9])}
 for(const diff of Object.keys(P.GAP))for(const lanes of [4,8])for(const guitarPitch of [false,true]){
  const c=P.chart(raw,{part:'sing',diff,lanes,beat:.5,offset:0,guitarPitch});charts++;
  for(let i=1;i<c.length;i++){tones++;assert(c[i].t-c[i-1].t>=.1,`two tones at once: ${diff} ${c[i-1].t} ${c[i].t}`);assert(c[i-1].end<=c[i].t+1e-6,`${diff}: a tone lies over the next, ${c[i-1].end} > ${c[i].t}`)}
 }
}
console.log(`PASS one voice: ${charts} charts, ${tones} tones, never two at once`);
