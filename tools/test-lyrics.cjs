// Lyrics: LRC, tags in the four common file types, matching, timing of lines and what the singer is told.
'use strict';
const assert=require('node:assert/strict'),L=require('../app/src/main/assets/www/lyrics.js'),V=require('../app/src/main/assets/www/vocals.js');
const lrc='\ufeff[ar:Someone]\r\n[offset:+500]\n[00:10.50]First line\n[00:14.5][01:00.500]Chorus <01:00.80>again\n[00:18.00]\n[00:40]♪\n[00:42.00](Instrumental)\n';
const lines=L.parse(lrc);assert.deepEqual(lines,[[10,'First line'],[14,'Chorus again'],[17.5,''],[60,'Chorus again']]);
assert.equal(L.parse('no times at all\nhere'),null);assert.equal(L.parse('[00:01.00]only one'),null);
assert.deepEqual(L.clean([[5,'b'],[1,'a\u0000\u202e'],[5.01,'translation'],[-1,'x'],['1','x'],[9,'late']],8),[[1,'a'],[5,'b']]);
assert(L.parse(Array.from({length:3000},(_,i)=>`[${i/60|0}:${String(i%60).padStart(2,'0')}]x${i}`).join('\n')).length<=L.LIMIT.lines);
// Tags. Made here by hand, one of each kind.
const enc=new TextEncoder(),cat=(...a)=>{const b=a.map(x=>typeof x==='string'?Uint8Array.from(x,c=>c.charCodeAt(0)):Uint8Array.from(x)),o=new Uint8Array(b.reduce((n,x)=>n+x.length,0));let p=0;for(const x of b){o.set(x,p);p+=x.length}return o};
const be=n=>[n>>>24,n>>>16&255,n>>>8&255,n&255],le=n=>be(n).reverse(),syn=n=>[n>>21&127,n>>14&127,n>>7&127,n&127],u16=s=>[255,254,...[...s].flatMap(c=>[c.charCodeAt(0)&255,c.charCodeAt(0)>>8])];
const text='[00:01.00]One å\n[00:04.00]Two\n',want=[[1,'One å'],[4,'Two']];
const id3=(ver,...frames)=>{const body=cat(...frames.map(([id,b])=>cat(id,ver===4?syn(b.length):be(b.length),[0,0],b)));return cat('ID3',[ver,0,0],syn(body.length+20),body,new Uint8Array(20),[255,251])};
for(const v of [3,4]){const r=L.read(id3(v,['TIT2',cat([1],u16('Sång'))],['TPE1',cat([0],'Band')],['USLT',cat([1],'eng',[255,254,0,0],u16(text))]).buffer);assert.deepEqual(r,{title:'Sång',artist:'Band',lines:want})}
const sylt=cat([3],'eng',[2,1,0],...[[1000,'\nHel'],[1300,'lo'],[4000,'\nWorld']].map(([t,s])=>cat(s,[0],be(t))));assert.deepEqual(L.read(id3(3,['SYLT',sylt])).lines,[[1,'Hello'],[4,'World']]);
const vc=cat(le(3),'abc',le(3),...['TITLE=T','ARTIST=A','LYRICS='+text].map(s=>{const b=enc.encode(s);return cat(le(b.length),b)})),three=n=>be(n).slice(1);
const flac=cat('fLaC',[0],three(34),new Uint8Array(34),[132],three(vc.length),vc);assert.deepEqual(L.read(flac),{title:'T',artist:'A',lines:want});
const page=b=>{const s=[];let n=b.length;while(n>=255){s.push(255);n-=255}s.push(n);return cat('OggS',new Uint8Array(22),[s.length],s,b)};assert.deepEqual(L.read(cat(page(cat('OpusHead')),page(cat('OpusTags',vc)))).lines,want);assert.deepEqual(L.read(cat(page(cat([1],'vorbis')),page(cat([3],'vorbis',vc)))).title,'T');
const atom=(k,...b)=>{const x=cat(...b);return cat(be(x.length+8),k,x)},val=s=>atom('data',be(1),be(0),enc.encode(s));
assert.deepEqual(L.read(cat(atom('ftyp','M4A '),atom('moov',atom('udta',atom('meta',be(0),atom('ilst',atom('\u00a9nam',val('T')),atom('\u00a9ART',val('A')),atom('\u00a9lyr',val(text)))))))),{title:'T',artist:'A',lines:want});
// Damaged files are read as far as they go and never throw.
let seed=7;for(const file of [flac,id3(3,['SYLT',sylt]),cat(page(cat('OpusHead')),page(cat('OpusTags',vc)))])for(let i=0;i<400;i++){const b=file.slice(0,(seed=seed*16807%2147483647)%file.length+1);b[seed%b.length]^=seed>>8&255;L.read(b)}
assert.deepEqual(L.read(new Uint8Array(0)),{title:'',artist:'',lines:null});
// "Unsynchronised" tags, whole (2.3) or frame by frame (2.4), and the old tag at the end of the file, whose full field has lost its last word.
{const un=b=>Uint8Array.from([...b].flatMap(x=>x===255?[255,0]:[x])),fr=(ver,id,b,how=0)=>cat(id,ver===4?syn(b.length):be(b.length),[0,how],b),t=cat([1],u16('Sång')),a=cat([3],'Band');
  const v3=un(cat(fr(3,'TIT2',t),fr(3,'TPE1',a),new Uint8Array(20))),v4=cat(fr(4,'TIT2',un(t),2),fr(4,'TPE1',a),new Uint8Array(20));
  for(const f of [cat('ID3',[3,0,128],syn(v3.length),v3,[255,251]),cat('ID3',[4,0,128],syn(v4.length),v4,[255,251])])assert.deepEqual(L.read(f),{title:'Sång',artist:'Band',lines:null});
  const old=(t,a)=>cat([255,251],new Uint8Array(300),'TAG',t.padEnd(30,'\0').slice(0,30),a.padEnd(30,'\0'),new Uint8Array(65));assert.deepEqual(L.read(old('A Song','Some Band')),{title:'A Song',artist:'Some Band',lines:null});
  assert.equal(L.read(old('A Rather Long Song (Which Goes On And On)','B')).title,'A Rather Long Song');assert.equal(L.read(old('A Song Whose Title Is Extremely Long','B')).title,'A Song Whose Title Is');}
// Which song is it?
assert.deepEqual(L.guess('03. Some Band - A Song (Official Video)'),{title:'A Song',artist:'Some Band'});assert.deepEqual(L.guess('x',{title:'T',artist:'A'}),{title:'T',artist:'A'});assert.equal(L.query({title:'a&b',artist:'c d'}),'?track_name=a%26b&artist_name=c%20d');
{const o=(n,t)=>L.others(L.guess(n,t),n).map(x=>x.artist+'|'+x.title);assert.deepEqual(L.guess('An Album - 03 - Some Band - A Song'),{title:'A Song',artist:'An Album'});assert(o('An Album - Some Band - A Song').includes('Some Band|A Song'));assert.deepEqual(o('x',{title:'A Song (Heres More)',artist:'B'}),['B|A Song']);assert.deepEqual(o('Just a name'),[]);assert(o('a - b - c - d (e)').length<=3)}
// Names of files that were saved from a video site.
for(const [n,artist,title] of [['vidsite.com_Some_Band_-_A_Song_Lyrics_128KBPS','Some Band','A Song'],['Some Band - A Song (Official Video)-NeQM1c-XCDc','Some Band','A Song'],['Some Band - A Song (Official Video) [NeQM1c-XCDc].mp3','Some Band','A Song'],['www.save2mp3.net - Some Band - A Song [OFFICIAL VIDEO] [HD]_320kbps','Some Band','A Song'],['Some Band - A Song (Official Lyric Video) (1)','Some Band','A Song'],['Some Band - A Song Official Music Video 1080p','Some Band','A Song'],
  // As the common sites name their files.
  ['yt1s.com - Some Band  A Song Official Video_320kbps','','Some Band A Song'],['y2mate.is - Some Band - A Song (Official Video)-NeQM1c-XCDc-192k-1698339129','Some Band','A Song'],['Some Band - A Song (MP3_160K)','Some Band','A Song'],['Some Band - A Song (128 kbps)','Some Band','A Song'],['Some Band - A Song (320 kbps) (YTMP3.nu)','Some Band','A Song'],['Some_Band_-_A_Song_(ytmp3.cc)','Some Band','A Song'],['[SPOTIFY-DOWNLOADER.COM] A Song','','A Song'],['SpotifyDown.com - A Song','','A Song'],['Y2Mate - Some Band - A Song Lyrics','Some Band','A Song'],['Some Band - A Song - YouTube to MP3','Some Band','A Song'],['onlymp3.to - Some Band A Song Lyrics-abcDEF12345-256k-1650000000000','','Some Band A Song'],['MP3Juices - Some Band - A Song [HQ Audio]','Some Band','A Song'],
  ['Some Band - A Song (Videoclip Oficial) (Letra)','Some Band','A Song'],['Some Band - A Song (Clip officiel)','Some Band','A Song'],['Some Band - A Song [Offizielles Video]','Some Band','A Song'],['Some Band - A Song (Official Live Video) | Some Records','Some Band','A Song'],['Some Band - A Song (Lyrics + English Translation)','Some Band','A Song'],['Some Band - A Song with lyrics HD','Some Band','A Song'],['Some Band - A Song M/V','Some Band','A Song'],['Some Band - A Song (Full HD)','Some Band','A Song'],
  // What belongs to a name stays.
  ['Some Band - Radio Video','Some Band','Radio Video'],['The Band - Video Killed A Song','The Band','Video Killed A Song'],['will.i.am - A Song','will.i.am','A Song'],['Band-182 - All The Songs','Band-182','All The Songs'],['Some Band - Lyrics','Some Band','Lyrics'],['The Band - Download','The Band','Download'],['Some Band - Copy That','Some Band','Copy That'],['Some Band - Free (Live)','Some Band','Free (Live)'],['Some Band - 1979','Some Band','1979'],['Snap - The Power','Snap','The Power'],['Loverboy - A-Song','Loverboy','A-Song'],['Some Band - Superstitious','Some Band','Superstitious'],['Some Band - Official Girl','Some Band','Official Girl'],['Some Band - Understanding','Some Band','Understanding'],['Lyrics','','Lyrics']])assert.deepEqual(L.guess(n),{title,artist},n);
assert.deepEqual(L.guess('x',{title:'Some Band - A Song (Official Video)',artist:'SomeBandVEVO'}),{title:'A Song',artist:'Some Band'});assert.deepEqual(L.guess('x',{title:'A Song - Live',artist:'Some Band'}),{title:'A Song - Live',artist:'Some Band'});
// All words at once: everything must be accounted for, and the length still decides.
{const n='Some Band A Song Official Video HD',g=L.guess(n),f=L.free(g,n);assert.equal(f.any,'Some Band A Song');assert.equal(L.query(f),'?q=Some%20Band%20A%20Song');const a=(o={})=>({trackName:'A Song',artistName:'Some Band',duration:200,syncedLyrics:text,...o});assert(L.choose([a()],f,200,true).lines);assert(L.choose([a({trackName:'Some Band - A Song'})],f,200,true).lines);assert.equal(L.choose([a({trackName:'Another Song'})],f,200,true),null);assert.equal(L.choose([a({artistName:'Band'})],f,200,true),null);assert(!L.choose([a({duration:230})],f,200,true)?.lines);assert.equal(L.free({title:'Hello',artist:''},'Hello'),null);assert.deepEqual(L.others(f,n),[])}
const q={title:'A Song',artist:'Some Band'},ans=(o={})=>({trackName:'A Song',artistName:'Some Band',duration:200,syncedLyrics:text,...o});
assert.deepEqual(L.choose([ans({duration:190}),ans({artistName:'Other'}),ans({syncedLyrics:null}),ans({trackName:'Quite different'}),ans({duration:202}),ans({duration:200.4,trackName:'A Söng (feat. X)'})],q,200)?.lines,want);
{const c=L.choose([ans({duration:190}),ans({artistName:'Other'}),ans({plainLyrics:'x',syncedLyrics:''}),null,3],q,200);assert(!c.lines&&c.len===190&&c.draft,'another length is only a draft')}assert.equal(L.choose([ans({artistName:'Other'}),ans({plainLyrics:'x',syncedLyrics:''}),null,3],q,200),null);assert.equal(L.choose({error:1},q,200),null);
assert(L.choose([ans({trackName:"Here's a Song"})],{title:'Heres a Song',artist:'Some Band'},200,true).lines,'an apostrophe is no difference');
// Looked for by the game itself: without an artist both title and length must agree exactly, and names given by machines are not asked about.
assert(L.choose([ans()],{title:'A Song',artist:''},201,true));assert.equal(L.choose([ans()],{title:'A Song',artist:''},202,true),null);assert.equal(L.choose([ans({trackName:'A Song Again'})],{title:'A Song',artist:''},200,true),null);assert(L.choose([ans()],{title:'A Song',artist:''},202));assert(L.choose([ans({trackName:'A Song Again'})],q,202,true));
for(const [title,artist,yes] of [['Track 01','',false],['Recording 3','',false],['20240101 1200','',false],['a','',false],['Hello','',true],['99 Luftballons','',true],['1979','A Band',true]])assert.equal(L.known({title,artist}),yes,title);
// Lines on screen: never two at once, soft edges of 0.25-0.4 s, away in the long pause, right again with other speed, part and loops.
assert(L.SHOW.FADE>=.25&&L.SHOW.FADE<=.4);const p=L.plan(lines,{a:0,b:80,rate:1,loops:1},80),mid=(p,t)=>L.at(p,t)?.rows.find(r=>Math.abs(r.d)<.01)?.text??null;assert.equal(L.at(p,5),null);assert.equal(mid(p,11),'First line');assert.equal(L.at(p,11).alpha,1);assert.equal(L.at(p,30),null,'instrumental part');assert.equal(L.at(p,45),null);assert.equal(mid(p,61),'Chorus again');
// Three at a time, only the middle one clear; everything glides, nothing jumps.
{let old=new Map();for(let t=0;t<80;t+=1/60){const x=L.at(p,t),now=new Map((x?.rows||[]).map(r=>[r.i,[r.d,r.alpha*x.alpha]]));assert((x?.rows||[]).filter(r=>r.alpha>.7).length<=1);for(const i of new Set([...old.keys(),...now.keys()])){const a=old.get(i),b=now.get(i);assert(Math.abs((a?.[1]||0)-(b?.[1]||0))<.12,'jump at '+t);if(a&&b)assert(Math.abs(a[0]-b[0])<.12,'leap at '+t)}old=now}
const q=L.plan([[1,'One'],[4,'Two'],[7,'Three'],[10,'Four']],{a:0,b:20,rate:1,loops:1},20),x=L.at(q,5);assert.deepEqual(x.rows.map(r=>[r.text,Math.round(r.d),+r.alpha.toFixed(2)]),[['One',-1,L.SHOW.DIM],['Two',0,1],['Three',1,L.SHOW.DIM]].concat([]))}
const slow=L.plan(lines,{a:10,b:20,rate:.5,loops:2},80);assert.equal(mid(slow,1),'First line');assert.equal(mid(slow,9),'Chorus again');assert.equal(mid(slow,21),'First line');
for(let i=1;i<slow.length;i++)assert(slow[i].from>=slow[i-1].to-1e-9);
// The singer: up just before the first word, up through short pauses, down in the instrumental part.
const s=V.plan(L.voices(lines,80));for(const [t,up] of [[8,false],[9.8,true],[13,true],[16,true],[30,false],[59.8,true],[70,false]])assert.equal(V.at(s,t).mic,up,'microphone at '+t);
{ // Another edition. A text whose lines go on after the end of the song is not for this file, whatever length it claims; it becomes a draft.
  const V=require(require('node:path').join(__dirname,'../app/src/main/assets/www/vocals.js')),lines=[];let seed=3;const rnd=()=>(seed=seed*16807%2147483647)/2147483647;
  for(let t=20;t<270;){lines.push([+t.toFixed(2),'La la la la la la '+lines.length]);t+=3+rnd()*2.5;if(lines.length%8===0){lines.push([+t.toFixed(2),'']);t+=6+rnd()*14}}
  const lrc=lines.map(([t,s])=>`[${String(Math.floor(t/60)).padStart(2,'0')}:${(t%60).toFixed(2).padStart(5,'0')}]${s}`).join('\n'),q={title:'A Song',artist:'Band'},a=(duration,o={})=>({trackName:'A Song',artistName:'Band',duration,syncedLyrics:lrc,...o});
  assert(L.choose([a(284)],q,284).lines);const c=L.choose([a(239),a(284),a(300)],q,239,true);assert(!c.lines&&c.draft.length===lines.length&&c.len===284);assert.equal(L.choose([a(284,{artistName:'Other'})],q,239),null);assert.equal(L.choose([a(284)],{title:'A Song',artist:''},239),null);
  const sung=L.phrases(lines,284).map(([x,y])=>[x+.1*rnd(),y-.2]),cut=(l,a,b)=>l.flatMap(([x,y,...r])=>y<=a?[[x,y,...r]]:x>=b?[[x-b+a,y-b+a,...r]]:x<a&&y>b?[[x,y-b+a,...r]]:x<a?[[x,a,...r]]:y>b?[[a,y-b+a,...r]]:[]).filter(x=>x[1]-x[0]>.4);
  // Already right: hands off, also when every tenth phrase is missed. Nobody heard: the same.
  assert.equal(L.fit(lines,sung,284),null);assert.equal(L.fit(lines,sung.filter((x,i)=>i%10),284),null);assert.equal(L.fit(lines,[],284),null);
  const near=(got,want,part)=>{const n=want.filter(w=>got.some(g=>g[1]===w[1]&&Math.abs(g[0]-w[0])<.6)).length;assert(n>=want.length*part,n+' of '+want.length)};
  // Everything six seconds late.
  near(L.fit(lines,sung.map(([x,y])=>[x+6,y+6]),290).filter(x=>x[1]),lines.filter(x=>x[1]).map(([t,s])=>[t+6,s]),.95);
  // 45 seconds taken out: the lines before stay, those inside go, those after move.
  const A=lines[22][0]-.4,C=A+45,out=L.fit(c.draft,cut(sung,A,C),239,{draft:true,len:284}),want=lines.filter(x=>x[1]&&(x[0]<A||x[0]>C)).map(([t,s])=>[t>C?t-45:t,s]);near(out.filter(x=>x[1]),want,.93);assert(out.filter(x=>x[1]).length<=want.length+2&&out.every(x=>x[0]<239));
  // A voice that has nothing to do with the text is not good enough for a draft.
  assert.equal(L.fit(c.draft,[[3,5],[100,103],[180,181]],239,{draft:true,len:284}),null);assert.deepEqual(V.segments({mix:[],voice:[],step:.1}),[])}
console.log('PASS: LRC, tags in MP3, FLAC, Ogg and MP4, damaged files, matching, lines and singer');
