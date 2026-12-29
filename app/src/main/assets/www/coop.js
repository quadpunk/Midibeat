/* SPDX-License-Identifier: MIT — Two players as one team: who plays what, the shared points and crowd, and the team's best results.
 * Nothing here touches a player's own notes, timing or points: the team adds them together. */
(function(root){
'use strict';
const KEY='coopBestV1',START=.75,TOGETHER=10,KEEP=400;
/* The drum kit split in two. Every half has four pads of its own; the hi-hat goes from hand to hand. */
const HALVES={
  low:{name:'Kick och virvel',pads:[0,1,5,6],group:[0,1,1,1,1,2,3,3],names:['Kick','Virvel\n+ clap','Låg tom','Hög tom'],short:{sv:['Kick','Virvel','Låg','Hög'],en:['Kick','Snare','Low','High']}},
  high:{name:'Hi-hat och cymbaler',pads:[3,3,4,7],group:[0,0,0,0,2,3,3,3],names:['Hi-hat\nvänster','Hi-hat\nhöger','Öppen hat','Crash'],short:{sv:['Hat V','Hat H','Öppen','Crash'],en:['Hat L','Hat R','Open','Crash']}}};
const isHalf=p=>Object.hasOwn(HALVES,p),INS={low:new Set([0,1,2,5,6]),high:new Set([3,4,7])};
/** One half of a finished drum chart. Sounds that an easy level put together come apart again, so all four pads are used. */
function half(chart,which,beat=.5){
  const h=HALVES[which];if(!h)return chart;const out=[],gap=Math.max(.2,(beat>0?beat:.5)*1.1);let last=-9,hand=1;
  for(const n of chart.map(n=>({...n,ins:n.sourceIns??n.ins})).sort((a,b)=>a.t-b.t)){
    if(!INS[which].has(n.ins))continue;
    if(n.ins===3){if(n.t-last<1e-3)n.pad=hand;else{hand=n.t-last>gap?0:1-hand;n.pad=hand}last=n.t}else n.pad=h.group[n.ins];
    out.push(n)}
  return out;
}
/** Do two parts share an instrument? The whole kit does with both its halves. */
const kit=p=>p==='drums'||isHalf(p),clash=(a,b)=>a===b||kit(a)&&kit(b)&&(a==='drums'||b==='drums');
/** Two parts that go together. The player who chose last (`keep`) gets what they asked for. */
function fit(parts,all,keep=0){
  const p=parts.map((x,i)=>all.includes(x)?x:['low','high'][i]);if(!clash(p[0],p[1]))return p;
  const o=1-keep,mine=p[keep],was=['low','high',...all];p[o]=(mine==='low'?'high':mine==='high'?'low':was.find(x=>all.includes(x)&&!clash(x,mine)));
  if(p[o]===undefined){p[keep]='low';p[o]='high'}return p;
}
/** The team while they play. told(n,score,combo) after everything a player does; crowd(change) moves the crowd they share. */
function team(){
  const own=[0,0],row=[0,0];let bonus=0,life=START,together=false,times=0,best=0;
  return {told(n,score,combo){const i=n-1,gain=Math.max(0,score-own[i]);if(together)bonus+=gain;own[i]=score;row[i]=combo;
      const was=together;together=row[0]>=TOGETHER&&row[1]>=TOGETHER;if(together&&!was)times++;best=Math.max(best,row[0]+row[1]);return together!==was},
    crowd(d){life=Math.max(0,Math.min(1,life+d));return life},
    get life(){return life},get together(){return together},get score(){return own[0]+own[1]+bonus},get bonus(){return bonus},get times(){return times}};
}
const grade=acc=>acc>.95?'S':acc>.85?'A':acc>.7?'B':acc>.5?'C':'D';
/** Both results as one: accuracy counts every note alike, whoever had it. */
function result(rs,t){
  const n=rs.reduce((s,r)=>s+(r.notes||0),0),acc=n?rs.reduce((s,r)=>s+(r.acc||0)/100*(r.notes||0),0)/n:0,failed=rs.some(r=>r.failed);
  return {score:t.score,bonus:t.bonus,times:t.times,acc:Math.round(acc*100),grade:failed?'–':grade(acc),failed,early:rs.some(r=>r.early),notes:n};
}
/* Best results: {song id:{which game:{score,acc,names,at}}}. */
const obj=v=>!!v&&typeof v==='object'&&!Array.isArray(v),entry=e=>obj(e)&&Number.isFinite(e.score)&&e.score>=0&&e.score<1e9?{score:Math.round(e.score),acc:Number.isFinite(e.acc)?Math.max(0,Math.min(100,Math.round(e.acc))):0,names:(Array.isArray(e.names)?e.names:[]).slice(0,2).map(x=>String(x).slice(0,24)),at:Number.isFinite(e.at)?e.at:0}:null;
const bad=k=>['__proto__','constructor','prototype'].includes(k);
function clean(v){const out={};if(!obj(v))return out;for(const [id,l] of Object.entries(v)){if(bad(id)||id.length>200||!obj(l))continue;const x={};for(const [k,e] of Object.entries(l)){const y=entry(e);if(y&&!bad(k)&&k.length<=120)x[k]=y}if(Object.keys(x).length)out[id]=x}
  const ids=Object.keys(out);if(ids.length>KEEP){const age=id=>Math.max(...Object.values(out[id]).map(e=>e.at));for(const id of ids.sort((a,b)=>age(a)-age(b)).slice(0,ids.length-KEEP))delete out[id]}return out}
function merge(a,b){const out=clean(a);for(const [id,l] of Object.entries(clean(b))){const o=out[id]||={};for(const [k,e] of Object.entries(l))if(!o[k]||e.score>o[k].score)o[k]=e}return clean(out)}
/** The same game whoever sits on the left: instrument and level per player, and the rules. */
const gameKey=(players,rules='')=>players.map(p=>p.part+':'+p.diff).sort().join('+')+(rules?'|'+rules:'');
function save(store,id,key,r,names,at=Date.now()){const all=clean(store.get(KEY,{})),old=all[id]?.[key]||null,first=!old||r.score>old.score;if(first){(all[id]||={})[key]={score:r.score,acc:r.acc,names,at};store.set(KEY,clean(all))}return {old,best:first}}
const best=(store,id,key)=>clean(store.get(KEY,{}))[id]?.[key]||null;
root.BBCoop={KEY,TOGETHER,HALVES,isHalf,half,clash,fit,team,result,grade,clean,merge,gameKey,save,best};
if(typeof module!=='undefined'&&module.exports)module.exports=root.BBCoop;
})(typeof window!=='undefined'?window:globalThis);
