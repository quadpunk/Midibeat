// Singing as an instrument: the network against numbers from the training program, notes from readings, lanes that follow the melody, levels.
'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),www=path.resolve(__dirname,'../app/src/main/assets/www'),S=require(path.join(www,'parts.js')),K=require(path.join(www,'parts/worker.js'));
const raw=fs.readFileSync(path.join(www,'parts/sing.bin'));assert(raw.length<4e5,'a small file');const net=K.reader(raw.buffer.slice(raw.byteOffset,raw.byteOffset+raw.length),K.wasmBytes()),run=g=>{let r;do r=g.next();while(!r.done);return r.value};
assert.throws(()=>K.reader(new ArrayBuffer(64),K.wasmBytes()));
// 1. The same answer whether a time is read at the start of a block or in the middle: no seams.
{const T=120,rnd=(()=>{let s=7;return()=>(s=s*16807%2147483647)/2147483647})(),pic=Float32Array.from({length:(T+60)*1080},()=>rnd()*3),read=(from,n)=>{net.a.set(pic.subarray(from*1080,(from+n)*1080));run(net.look(n));const p=new Float32Array(n*60),z=new Float32Array(n*net.P);for(let i=0;i<n;i++)net.sum(i,p,i*60,z,i*net.P);return p};
  const a=read(0,120),b=read(30,120);for(let t=60;t<90;t++)for(let k=0;k<60;k++)assert(Math.abs(a[t*60+k]-b[(t-30)*60+k])<1e-3,'seam')}
// 2. Readings to notes: two syllables on one pitch are two notes, silence ends a note.
{const T=200,pitch=new Float32Array(T*60),sing=new Float32Array(T),start=new Float32Array(T);for(let t=50;t<120;t++){sing[t]=.9;pitch[t*60+(t<90?20:27)]=5}for(const t of [50,70,90])start[t]=.9;
  const n=K.notes({pitch,sing,start,T,th:[.5,.4]});assert.deepEqual(n.map(x=>x[2]),[53,53,60]);assert(Math.abs(n[0][0]-1)<.011&&Math.abs(n[2][1]-2.4)<.03,JSON.stringify(n));assert.equal(K.notes({pitch,sing:new Float32Array(T),start,T,th:[.5,.4]}).length,0,'nobody sings: no notes')}
// 3. Lanes: up goes right, the same pitch stays, and a wandering melody uses every lane.
for(const L of [4,8]){assert.deepEqual(S.lanes([0,.3,.6,.9],[60,60,60,60],L).filter((x,i,a)=>x!==a[0]),[]);const up=S.lanes([0,.3,.6,.9],[60,62,64,65],L);for(let i=1;i<4;i++)assert(up[i]>up[i-1],'up '+up);
  const p=Array.from({length:300},(_,i)=>60+Math.round(5*Math.sin(i*.7)+3*Math.sin(i*.23))),t=p.map((_,i)=>i*.35),l=S.lanes(t,p,L);let right=0,n=0;for(let i=1;i<300;i++)if(p[i]!==p[i-1]){n++;right+=Math.sign(l[i]-l[i-1])===Math.sign(p[i]-p[i-1])}assert(right/n>(L===4?.75:.9),'direction '+right/n);assert.equal(new Set(l).size,L);assert(l.every(x=>x>=0&&x<L))}
assert.deepEqual(S.lanes([],[],4),[]);
// The bass: the next tone of each lane, a long one for as long as it rings, and nothing when it is far away.
{assert.deepEqual([28,33,39,40,NaN].map(S.toneName),['E','A','D#','E','']);const c=S.chart([[1,1.2,28,.9],[1.5,2.6,33,.9]],{part:'bass',diff:'hard'});assert.deepEqual(c.map(x=>x.p),[28,33]);assert(!('p' in S.chart([[1,1.2,60,.9]],{part:'guitar',diff:'hard'})[0]),'only the bass');
  const T=S.tones([{t:1,end:1.2,lane:0,p:28},{t:2,end:3,lane:0,p:33},{t:2.5,lane:0,bomb:true,p:40},{t:20,end:20.2,lane:0,p:35},{t:5,end:5.1,lane:3,p:43}]),at=(l,t,i=0)=>S.toneAt(T[l],t,i);assert.deepEqual([0,1.05,1.2,2.9,3.1,12.1].map(t=>at(0,t).name),['E','E','A','A','','B']);assert.equal(at(3,0).name,'G');assert.equal(at(1,0).name,'');assert.equal(at(0,1.05,3).name,'E','back in the song');assert.equal(at(0,99).name,'')}
// 4. Levels: each easier one has fewer notes with more room, and never a note that was not sung.
{const notes=Array.from({length:400},(_,i)=>[i*.13+(i/20|0)*1.5,i*.13+(i/20|0)*1.5+.1,57+i*5%9,.5+i%3*.2]);let last=Infinity;for(const d of ['hard','adv','medium','easy','veryeasy']){const c=S.chart(notes,{part:'bass',diff:d,beat:.5,offset:0});assert(c.length<last&&c.length>20,d+' '+c.length);last=c.length;for(let i=1;i<c.length;i++)assert(c[i].t-c[i-1].t>=S.GAP[d]-.005,d);assert(c.every(x=>[0,1,3,5].includes(x.ins)&&notes.some(n=>n[0]===x.t)));}
  assert(S.chart(notes,{diff:'hard',lanes:8}).every(x=>x.ins>=0&&x.ins<8));
  // Lyrics take away what lies outside, but not when they do not fit the song.
  const end=notes[399][0];assert(S.within(notes,[[0,end*.85]]).length<400);assert.equal(S.within(notes,[[0,5]]).length,400);assert.equal(S.within(notes,null).length,400)}
// 5. Long notes: the time a note sounds follows along, a word over left-out notes is one long note, and it never runs into the next one.
{const n=[[0,.2,60,.9],[.25,.5,62,.2],[.52,1.4,64,.2],[2,2.1,60,.9]],hard=S.chart(n,{part:'bass',diff:'hard'}),easy=S.chart(n,{part:'bass',diff:'veryeasy'});assert.deepEqual(hard.map(x=>x.end),[.2,.5,1.4,2.1]);assert.equal(easy.length,2);assert.equal(easy[0].end,.2,'a string rings only as long as its own note');assert.equal(S.chart(n,{part:'sing',diff:'veryeasy'})[0].end.toFixed(2),'1.38','a word is drawn out over several tones');assert.deepEqual(S.ends([[0,.2],[1,1.1]],[[0,.2],[.5,.9],[1,1.1]]),[.2,1.1],'a pause is not a long note');
  // The vocals are played 20 ms before they are heard, the bass where it is heard.
  const v=S.chart(n,{part:'sing',diff:'hard'});assert.deepEqual(v.map(x=>+x.t.toFixed(3)),[0,.23,.5,1.98]);assert.deepEqual(v.map(x=>+x.end.toFixed(3)),[.18,.48,1.38,2.08])}
// 6. Enough to play: 60 a minute for vocals and 70 for bass on Hard, whichever level is chosen.
{const at=r=>Array.from({length:r*2},(_,i)=>[i*60/r,i*60/r+.2,60+i%5,.8]);assert(S.enough(at(60),'sing',120)&&!S.enough(at(58),'sing',120));assert(S.enough(at(70),'bass',120)&&!S.enough(at(68),'bass',120)&&S.enough(at(68),'sing',120));assert(!S.enough([],'bass',0))}
// 7. Pads that hold or not. A drum module lets go after a fixed time, at once or never; a person does not.
{const play=(lengths,gap=700)=>{const h=S.holdTest();lengths.forEach((d,i)=>{h.down('a',i*gap);if(d!=null)h.up('a',i*gap+d)});return h.seen};
  assert.equal(play([100,101,99,100,102,100]),'no','fixed gate');assert.equal(play([500,501,500,499,500,500]),'no','long fixed gate');assert.equal(play([1,0,2,9,1,0]),'no','at once');assert.equal(play(Array(6).fill(null),3000),'no','never');
  assert.equal(play([62,85,71,110,95,78]),null,'quick fingers prove nothing');assert.equal(play([62,85,71,420,95]),'can');assert.equal(play([100,100,100,100]),null,'too few');
  const h=S.holdTest();for(let i=0;i<14;i++){h.down(i%2,i*900);h.up(i%2,i*900+(i%2?500:100))}assert.equal(h.seen,'no','each pad its own fixed time')}
// 8. The bass limit follows the song: unchanged where the network is sure, lower where it is less sure throughout, and silence stays silent.
{const of=(...v)=>Float32Array.from({length:1000},(_,i)=>v[i%v.length]),lim=x=>+K.bassLimit(x,[.7,.6])[0].toFixed(3);assert.equal(lim(of(.96,.95,.1)),.7);assert.equal(lim(of(.68,.66,.1)),.51);assert.equal(lim(of(.05,.1)),.4);assert.deepEqual(K.bassLimit([],[.7,.6]),[.7,.6]);
  assert(S.valid({v:S.versionOf('bass'),notes:[]},'bass')&&!S.valid({v:S.versionOf('bass')-1,notes:[]},'bass')&&S.valid({v:S.VERSION,notes:[]},'sing'))}
// 8b. The guitar: a low limit in songs it leads, the strict one where it is hardly heard, and its own number of notes to be enough.
{const of=(...v)=>Float32Array.from({length:1000},(_,i)=>v[i%v.length]),lim=x=>+K.guitarLimit(x,[.4,.5])[0].toFixed(3);assert.equal(lim(of(.8,.2)),.32);assert.equal(lim(of(.5,.2)),.2);assert.equal(lim(of(.3,.1)),.12);assert.equal(lim(of(.25,.1)),.4);assert.equal(lim(of(1,1)),.4);
  const g=fs.readFileSync(path.join(www,'parts/guitar.bin'));assert(g.length<4e5);K.reader(g.buffer.slice(g.byteOffset,g.byteOffset+g.length),K.wasmBytes());
  const at=r=>Array.from({length:r*2},(_,i)=>[i*60/r,i*60/r+.2,60+i%5,.8]);assert(S.enough(at(70),'guitar',120)&&!S.enough(at(68),'guitar',120));assert(S.valid({v:S.versionOf('guitar'),notes:[]},'guitar')&&!S.valid({v:S.VERSION,notes:[]},'guitar'))}
// 9. Too few notes: a little less strict, only as far as needed, and never notes out of an instrumental.
{const T=3000,song=(...sure)=>{const pitch=new Float32Array(T*60),sing=new Float32Array(T),start=new Float32Array(T);for(let i=0;i<100;i++){const a=5+i*29,v=sure[i%sure.length];for(let t=a;t<a+15;t++){sing[t]=v;pitch[t*60+20+i%5]=5}start[a]=v}return {pitch,sing,start,T,low:33,th:[.5,.4]}},count=x=>K.heard(x,S).length;
  assert.equal(count(song(.9,.9,.9,.47)),75,'enough already: nothing is added');assert.equal(count(song(.9,.47)),100,'the unsure ones as well');assert.equal(count(song(.9,.42)),100);assert.equal(count(song(.9,.3)),50,'not below the floor');
  assert.equal(count(song(.9,.38,.1,.1,.1)),20,'mostly nothing there: the first answer stays');
  const at=n=>Array.from({length:n},(_,i)=>[i,i+.2,60,.8]);assert(S.valid({v:S.versionOf('bass')-1,notes:at(90)},'bass',60)&&!S.valid({v:S.versionOf('bass')-1,notes:at(30)},'bass',60)&&!S.valid({v:S.versionOf('bass')-2,notes:at(90)},'bass',60)&&!S.valid({v:S.VERSION-1,notes:at(90)},'sing',60),'only songs with too few notes are heard again')}
assert(S.valid({v:S.VERSION,notes:[]})&&!S.valid(null)&&!S.valid({v:0,notes:[]}));
const code=['parts.js','parts/worker.js'].map(f=>fs.readFileSync(path.join(www,f),'utf8')).join('');assert(!/https?:\/\/|XMLHttpRequest|sendBeacon|WebSocket/.test(code),'nothing leaves the device');
console.log('PASS singing: seams, notes, lanes, levels');
