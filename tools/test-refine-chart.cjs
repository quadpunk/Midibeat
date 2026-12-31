'use strict';
// The quick comparison of bars must give exactly the same notes as the plain one, note by note.
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const W=path.join(__dirname,'..','app/src/main/assets/www'),html=fs.readFileSync(process.env.BB_INDEX||path.join(W,'index.html'),'utf8');
const cut=(a,b)=>{const i=html.indexOf(a),j=html.indexOf(b,i);assert(i>0&&j>i,a);return html.slice(i,j)};
const code=cut('const GMD_LIB=','fetch(\'grooves.json\')')+cut('function grooveSets(','/* Hard keeps nearly everything');
const plain="function likeness(a,b){let i=0;for(const x of a)if(b.has(x))i++;return i/((a.size+b.size-i)||1)}\nfunction alikeIn(a,library,atLeast,found){for(const L of library){const j=likeness(a,L);if(j>=atLeast)atLeast=found(j,L)??atLeast}}";
const fold=/const FOLD=/.test(html)?cut('const FOLD=','\n'):'';assert(fold);
const grooves=JSON.parse(fs.readFileSync(path.join(W,'grooves.json'),'utf8'));
const make=slow=>{const c={Math,S:{cmode:'arcade'},DIFF:{},LESSONS:[],INS:[],game:{},console};vm.createContext(c);
  vm.runInContext('(()=>{'+fold+'\n'+code+(slow?'\n'+plain:'')+'\nglobalThis.run=(n,d,w)=>refineChart(n,d,w);globalThis.set=g=>{GROOVES=g};globalThis.folds=FOLD})()',c);c.set(grooves);return c};
const quick=make(false),slow=make(true);let seed=7;const rnd=()=>(seed=Math.imul(seed,1103515245)+12345&0x7fffffff)/0x7fffffff;
const time=[0,0];let songs=0,notes=0,changed=0;
for(let song=0;song<24;song++){
  const beat=.32+rnd()*.4,st=beat/4,bars=40+Math.floor(rnd()*70),forms=Array.from({length:3},()=>Array.from({length:16},(_,p)=>[p%4===0&&rnd()<.6||rnd()<.12,p%8===4||rnd()<.06,p%2===0&&rnd()<.85,rnd()<.05]));
  const raw=[],weak=[];for(let b=0;b<bars;b++){const f=forms[Math.floor(b/8)%3];for(let p=0;p<16;p++)f[p].forEach((on,i)=>{const t=1+(b*16+p)*st+(rnd()-.5)*.012,ins=[0,1,2,3+Math.floor(rnd()*5)][i];
    if(on&&rnd()>.07||rnd()<.006)raw.push({t,ins,s:.3+rnd()*.9,dub:rnd()<.02});else if(rnd()<.1)weak.push({t,c:Math.floor(rnd()*5),a:rnd()*.4})})}
  const dk=['hard','expert','medium'].filter(d=>quick.folds[d])[song%2]||'hard',mode=song%3?'arcade':'accurate',out=[quick,slow].map((c,i)=>{
    c.S.cmode=mode;c.DIFF[dk]={gap:.06,thr:.2};c.game={beatDur:beat,beat0:1};const a=structuredClone(raw),w=structuredClone(weak),t=process.cpuUsage(),r=c.run(a,dk,w);time[i]+=(process.cpuUsage(t).user)/1000;return JSON.stringify([r,c.game.fixInfo])});
  assert.equal(out[0],out[1],'song '+song+' differs');songs++;notes+=raw.length;const f=JSON.parse(out[0])[1];if(f&&!f.skip&&f.add+f.del)changed++;
}
assert(changed>=songs/2,'the songs must really be corrected: '+changed);
console.log(`PASS: ${songs} songs, ${notes} hits, ${changed} corrected, identical notes. Processor time: quick ${Math.round(time[0])} ms, plain ${Math.round(time[1])} ms`);
