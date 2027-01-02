'use strict';
// The song is taken out of a made-up microphone: delay, echo, noise, a player at the same time, a delay that changes, and headphones.
const assert=require('node:assert/strict'),{canceller,transform}=require('../app/src/main/assets/www/leak-cancel.js'),sr=48000;
{const F=transform(),x=Float64Array.from({length:1024},(_,i)=>Math.sin(i*.37)+.3*Math.cos(i*i*.01)),R=new Float64Array(513),I=new Float64Array(513),y=new Float64Array(1024);F.to(x,R,I);
 for(const k of [0,1,77,511,512]){let a=0,b=0;for(let i=0;i<1024;i++){a+=x[i]*Math.cos(2*Math.PI*k*i/1024);b-=x[i]*Math.sin(2*Math.PI*k*i/1024)}assert(Math.abs(a-R[k])<1e-6&&Math.abs(b-I[k])<1e-6,'transform '+k)}
 F.back(R,I,y);assert(x.every((v,i)=>Math.abs(v-y[i])<1e-9),'and back')}
let s=7;const rnd=()=>(s=s*16807%2147483647)/1073741823-1;
// Music: noise with a changing level and some tones, different in the two sides.
const n=16*sr,song=[new Float32Array(n),new Float32Array(n)];for(let c=0;c<2;c++){let a=0;for(let i=0;i<n;i++){a+=.25*(rnd()-a);const beat=Math.exp(-(i%24000)/5000);song[c][i]=.5*a*(.2+beat)+.08*Math.sin(i*.02*(1+c*.26+Math.floor(i/48000)%5*.12))}}
const heard=(at,k)=>{let v=0;for(const [c,d,g] of [[0,0,1],[1,90,.8],[0,1300,.35],[1,2900,-.22],[0,5200,.12]]){const j=k-at-d;if(j>=0)v+=song[c][j]*g}return v*.4};
function run({delay=()=>5200,player=()=>0,loud=1}){const c=canceller(sr,2),m=new Float32Array(128),l=new Float32Array(128),r=new Float32Array(128),o=new Float32Array(128),g=new Float32Array(128),before=new Float64Array(16),after=new Float64Array(16);
 for(let k=0;k+128<=n;k+=128){const t=Math.floor(k/sr);for(let i=0;i<128;i++){const v=loud*heard(delay(k+i),k+i);m[i]=v+player(k+i)+rnd()*1e-5;l[i]=song[0][k+i];r[i]=song[1][k+i];before[t]+=v*v}c.put(m,[l,r],o,g);for(let i=0;i<128;i++){const v=o[i]-(k+i>=c.late?player(k+i-c.late):0);after[t]+=v*v;assert(Number.isFinite(o[i])&&Number.isFinite(g[i]))}}
 return {db:Array.from(before,(v,t)=>10*Math.log10(v/after[t])),c,after}}
const voice=k=>.06*Math.sin(k*.0288+2*Math.sin(k*.0007))*(Math.floor(k/30000)%3?1:0),show=x=>x.map(v=>v.toFixed(0)).join(' ');
const alone=run({});console.log('only the song, dB taken out each second:',show(alone.db));assert(alone.db.slice(4).every(v=>v>18),'the song goes');assert(Math.abs(alone.c.delay-5200)<700,'the delay is found: '+alone.c.delay);
const both=run({player:voice});console.log('with a singer:',show(both.db));assert(both.db.slice(5).reduce((a,b)=>a+b)/11>9,'also while somebody sings');
const moved=run({delay:k=>k<6*sr?5200:8000});console.log('the delay changes at 6 s:',show(moved.db));assert(moved.db.slice(12).every(v=>v>14),'it finds its way again');
const phones=run({player:voice,loud:0});let p=0;for(let k=5*sr;k<n;k++)p+=voice(k)**2;const harm=10*Math.log10(phones.after.slice(5).reduce((a,b)=>a+b)/p);console.log('headphones: the singer is changed by',harm.toFixed(0),'dB');assert(harm<-12,'the player is left alone');
