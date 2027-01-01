// What Mic/IN hears: plucked strings made here (Karplus-Strong), single tones and the same tone struck again while it rings, guitar and bass.
'use strict';const fs=require('fs'),path=require('path'),assert=require('assert/strict'),W=path.join(__dirname,'../app/src/main/assets/www/');
globalThis.BBElectric=require(W+'electric-guitar.js');(0,eval)(fs.readFileSync(W+'mic-engine.js','utf8'));const sr=48000;
let seed=1;const rnd=()=>{seed=seed*16807%2147483647;return seed/1073741823.5-1};
function pluck(out,t0,n,{dur=.5,amp=.35,bright=.5,dist=0}={}){const hz=440*2**((n-69)/12),per=sr/hz-bright,N=Math.floor(per),fr=per-N,b=Float32Array.from({length:N+2},rnd);let i=0,ap=0,last=0;const s=Math.round(t0*sr),L=Math.round(dur*sr);
 for(let k=0;k<L;k++){const L0=b[i],L1=b[(i+1)%(N+1)];const x=L0*(1-fr)+L1*fr;const y=(x*(1-bright)+last*bright)*.9985;last=x;let v=x*amp*Math.min(1,(L-k)/400);if(dist)v=Math.tanh(v*dist)*.3;out[s+k]+=v;b[i]=y;i=(i+1)%(N+1)}}
function play(part,seq,o){const out=new Float32Array(Math.round((seq.at(-1)[0]+1)*sr));for(const [t,ns] of seq)for(const n of [].concat(ns))pluck(out,t,n,o);
  const pitch=[],stroke=[],tones=[],feed=BBMicEngine.engine(sr,part,x=>{if(x.pitch!=null)pitch.push([x.at,x.pitch]);if(x.stroke)stroke.push(x.at);if(x.tones)tones.push([x.at,x.tones])});for(let i=0;i+128<=out.length;i+=128)feed(out.subarray(i,i+128),i/sr);return {pitch,stroke,tones}}
const near=(list,t)=>list.some(x=>Math.abs(x-t)<.03);
function check(name,part,seq,o){const r=play(part,seq,o),ok=seq.filter(([t,n])=>r.pitch.some(x=>Math.abs(x[0]-t)<.03&&x[1]%12===n%12)).length;assert.equal(ok,seq.length,name+': right tone at the right time');assert(r.pitch.length-ok<=seq.length*.15,name+': '+(r.pitch.length-ok)+' too many')}
const scale=(a,b,g)=>Array.from({length:b-a+1},(_,i)=>[.3+i*g,a+i]),same=(n,g)=>Array.from({length:16},(_,i)=>[.3+i*g,n]);
check('guitar, 4 a second','guitar',scale(40,76,.25),{dur:.25});check('guitar, distorted','guitar',scale(40,76,.5),{dist:12});check('bass','bass',scale(28,55,.25),{dur:.25});
for(const [part,ns] of [['guitar',[40,57,64]],['bass',[28,33]]])for(const n of ns)for(const g of [.5,.25,.15])check(part+' '+n+' again and again, '+g+' s',part,same(n,g),{dur:g});
// Chords have no single tone, but every stroke is heard: what "timing only" uses.
const chords=[40,43,45,48,50,52].map((n,i)=>[.3+i*.5,[n,n+7,n+12,n+16]]),c=play('guitar',chords,{amp:.15});for(const [t] of chords)assert(near(c.stroke,t),'chord at '+t);assert(c.stroke.length<=7,'strokes only: '+c.stroke.length);
assert.equal(play('guitar',[[.3,45]],{dur:3}).stroke.length,1,'one long tone is one stroke');
// The tones of a chord: those that are in it are there after each stroke, those a semitone beside are not.
{let yes=0,all=0,no=0,out=0;for(const [t,ns] of chords){const e=c.tones.find(x=>Math.abs(x[0]-t)<.03);assert(e,'tones of the chord at '+t);const inside=new Set(ns.map(n=>n%12));for(let k=0;k<12;k++)if(inside.has(k)){all++;if(e[1].includes(k))yes++}else{out++;if(e[1].includes(k))no++}}
 console.log('chord tones '+yes+'/'+all+', others '+no+'/'+out);assert(yes>=all*.85,'the tones of the chords');assert(no<=out*.12,'tones that are not there')}
// A steady tone of any shape is one stroke, also where its swings beat against the blocks of the detector.
for(const part of ['guitar','bass'])for(let n=part==='bass'?28:40;n<=(part==='bass'?55:76);n++)for(const shape of [p=>2*p-1,p=>p<.5?1:-1]){const a=new Float32Array(sr*1.5),hz=440*2**((n-69)/12);for(let i=sr*.2;i<a.length;i++)a[i]=.19*shape(i/sr*hz%1);let s=0;const f=BBMicEngine.engine(sr,part,x=>{if(x.stroke)s++});for(let i=0;i+128<=a.length;i+=128)f(a.subarray(i,i+128),i/sr);assert(s>=1&&s<=(part==='bass'?2:1),part+' steady tone '+n+': '+s)}
{const a=new Float32Array(sr*4).map(()=>rnd()*.002);let s=0;const f=BBMicEngine.engine(sr,'guitar',x=>{if(x.stroke||x.pitch!=null)s++});for(let i=0;i+128<=a.length;i+=128)f(a.subarray(i,i+128),i/sr);assert(s<=1,'a quiet room is quiet: '+s)}
const N=[{t:1,p:45},{t:1.1,p:50}];assert.equal(BBElectric.target(N,0,1.08,45,.2),N[0]);assert.equal(BBElectric.target(N,0,1.08,null,.2),N[1],'timing only: the nearest note');assert.equal(BBElectric.target(N,0,1.08,47,.2),null);assert.equal(BBElectric.target(N,0,1.02,[2,7],.2),N[1],'one of the tones of a chord');assert.equal(BBElectric.target(N,0,1.02,[3,7],.2),null);
// Drums: each is learnt alone; then they are told apart, also when two are struck at once and while the kick still rings.
{const kit={0:(u,i)=>Math.sin(2*Math.PI*(52*u+9*(1-Math.exp(-u*30))))*Math.exp(-u*9)*.5,1:(u,i)=>(Math.sin(2*Math.PI*190*u)*Math.exp(-u*22)*.4+rnd()*Math.exp(-u*18)*.35),2:(()=>{let a=0,b=0;return u=>{const x=rnd(),y=x-2*a+b;b=a;a=x;return y*Math.exp(-u*45)*.06}})()};
 const hits=(list,dur)=>{const a=new Float32Array(Math.ceil(sr*dur)).map(()=>rnd()*.0004);for(const [t,ids] of list)for(const d of ids)for(let i=0;i<sr*.6;i++)a[Math.round(t*sr)+i]+=kit[d](i/sr,i)*(1-i/sr/.6);const out=[],f=BBMicEngine.engine(sr,'drums',x=>{if(x.pattern)out.push(x)});for(let i=0;i+128<=a.length;i+=128)f(a.subarray(i,i+128),i/sr);return out};
 const bank=[0,1,2].map(d=>{const h=hits([[.3,[d]],[.9,[d]],[1.5,[d]]],2.2);assert.equal(h.length,3,'three hits of drum '+d);assert(BBMicEngine.similarity(h[0].pattern,h[1].pattern)>.73,'alike '+d);return BBMicEngine.normalize(Float32Array.from(h[0].pattern,(_,i)=>h.reduce((s,x)=>s+x.pattern[i],0)))});
 assert(BBMicEngine.similarity(bank[0],bank[1])<.9&&BBMicEngine.similarity(bank[1],bank[2])<.9,'the drums differ');
 const song=[];for(let i=0;i<40;i++)song.push([.3+i*.22,[[0,2],[2],[1,2],[2],[0],[0,1],[1],[2]][i%8]]);const h=hits(song,9.6);let hear=0,all=0,extra=0;
 for(const [t,ids] of song){const x=h.find(x=>Math.abs(x.at-t)<.02);assert(x,'a hit at '+t);const got=BBMicEngine.sort(x.pattern,bank),closer=BBMicEngine.sort(x.pattern,bank,[2]);assert(got.every(d=>closer.includes(d))&&closer.every(d=>d===2||got.includes(d)),'a drum that is due is listened for more closely, the others as before');for(const d of [0,1,2]){if(ids.includes(d)){all++;if(got.includes(d))hear++}else if(got.includes(d))extra++}}
 console.log('drums '+hear+'/'+all+', not struck '+extra);assert(h.length<=42,'no hits of their own: '+h.length);assert(hear>=all*.9,'the drums that were struck');assert(extra<=10,'seldom the others: '+extra)}
// A voice: slides into its tones with vibrato, hoarse, and sings the same tone again without a break.
{const a=new Float32Array(sr*6),words=[[.4,55],[1.0,55],[1.6,57],[2.2,60],[2.8,60],[3.4,57],[4.0,52],[4.6,52]];let ph=0,p=54;
 for(let i=0;i<a.length;i++){const u=i/sr,w=words.filter(x=>x[0]<=u).at(-1);if(!w||u>5.1)continue;p+=(w[1]-p)*.00045;const hz=440*2**((p+.3*Math.sin(2*Math.PI*5.5*u)-69)/12);ph=(ph+hz/sr)%1;a[i]=(.16*(2*ph-1)+.03*rnd())*(u-w[0]<.02?.4:1)}
 const notes=words.map(w=>({t:w[0],p:w[1],st:0})),f=BBMicEngine.engine(sr,'sing',x=>{if(x.tune==null)return;const near=last&&x.now-last.now<.05?[last.tune,x.tune]:null;last=x;const n=near&&BBElectric.target(notes,0,x.now,{near},.16);if(n){n.st=1;n.d=x.now-n.t}});let last=null;
 for(let i=0;i+128<=a.length;i+=128)f(a.subarray(i,i+128),i/sr);assert.equal(notes.filter(n=>n.st).length,8,'every word: '+notes.map(n=>n.st));assert(notes.every(n=>n.d>-.04),'a held tone waits for its note');
 assert.equal(BBElectric.target([{t:1,p:60,st:0}],0,1,{near:[62.1,62]},.16),null,'a whole tone beside is wrong');assert(BBElectric.target([{t:1,p:60,st:0}],0,1,{near:[72.3,71.8]},.16),'any octave')}
// A stroke tells how loud it is, so that the song leaking in can be told from the player.
{const loud=[];for(const amp of [.3,.03]){const ev=[],a=new Float32Array(sr),f=BBMicEngine.engine(sr,'guitar',x=>{if(x.stroke)ev.push(x)});for(let i=sr*.3;i<sr;i++)a[i]=amp*Math.exp(-(i-sr*.3)/sr*4)*(Math.sin(i*.03)+Math.sin(i*.06));for(let i=0;i+128<=a.length;i+=128)f(a.subarray(i,i+128),i/sr);assert(ev.length,'a stroke');loud.push(ev[0].force)}
 assert(Math.abs(loud[0]-loud[1]-20)<2,'ten times weaker is 20 dB: '+loud)}
console.log('PASS: Mic/IN hears single tones, repeated tones and strokes of chords');
