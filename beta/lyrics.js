/* SPDX-License-Identifier: MIT
 * MIDI-Beat: synchronized lyrics. Reads them from the song file itself, from an LRC file or, as long as lyrics are switched on, from LRCLIB; says which
 * line belongs to a moment, and when somebody sings. Pure functions. Never touches sound, chart, score or clock, and never sends audio anywhere. */
(function(root,factory){const api=factory(root);if(typeof module==='object'&&module.exports)module.exports=api;else root.BBLyrics=api})(typeof globalThis!=='undefined'?globalThis:this,root=>{'use strict';
const LIMIT=Object.freeze({lines:600,text:220,file:512*1024});
/* FADE: seconds for a line to appear and to disappear. EARLY: a line is up this long before it is sung. REST: it stays this long after. */
const SHOW=Object.freeze({FADE:.3,EARLY:.35,REST:.7,MOVE:.35,LEAD:2.5,PAUSE:1.5,DIM:.44});
const tidy=s=>String(s).replace(/<\d+:\d+(?:[.:]\d+)?>/g,'').replace(/[\u0000-\u001f\u007f\u200b-\u200f\u202a-\u202e\u2066-\u2069]/g,' ').replace(/\s+/g,' ').trim().slice(0,LIMIT.text);
const silent=s=>!/[\p{L}\p{N}]/u.test(s)||/^[\[(*\s]*(instrumental|solo|intro|outro|interlude)[\])*\s]*$/i.test(s);
/** Sorted, limited and checked lines [[seconds,text]]; an empty text ends the line before it. */
function clean(list,dur=Infinity){
  const out=[];for(const x of Array.isArray(list)?list:[]){if(!Array.isArray(x)||!Number.isFinite(x[0])||x[0]<0||x[0]>=dur||typeof x[1]!=='string')continue;const t=tidy(x[1]);out.push([+x[0].toFixed(2),silent(t)?'':t])}
  out.sort((a,b)=>a[0]-b[0]);
  // Two lines at the same time are a line and its translation: the first is kept.
  return out.filter((x,i)=>!i||x[0]-out[i-1][0]>.05).filter((x,i,l)=>x[1]||i&&l[i-1][1]).slice(0,LIMIT.lines);
}
/** LRC text → lines, or null when it holds no times. [offset:+500] means half a second earlier. */
function parse(text,dur){
  if(typeof text!=='string'||text.length>LIMIT.file)return null;
  const off=Number(text.match(/^\s*\[offset:\s*([+-]?\d+)\s*\]/im)?.[1])/1000||0,out=[];
  for(const row of text.replace(/^\ufeff/,'').split(/\r\n|\r|\n/)){let s=row.trim(),m;const at=[];
    while(m=s.match(/^\[(\d{1,3}):([0-5]?\d)(?:[.:](\d{1,3}))?\]\s*/)){at.push(+m[1]*60+ +m[2]+(m[3]?+m[3]/10**m[3].length:0));s=s.slice(m[0].length)}
    for(const t of at)out.push([Math.max(0,t-off),s])}
  const l=clean(out,dur);return l.filter(x=>x[1]).length>=2?l:null;
}
/* ---------- What the song file says about itself ---------- */
const latin=b=>{let s='';for(let i=0;i<b.length;i+=4096)s+=String.fromCharCode.apply(null,b.subarray(i,i+4096));return s},utf8=b=>new TextDecoder('utf-8').decode(b);
/* "Unsynchronised": a zero was put in after every 255, so that old players would not take the tag for sound. */
const synced=b=>{let n=0;const o=new Uint8Array(b.length);for(let i=0;i<b.length;i++){o[n++]=b[i];if(b[i]===255&&b[i+1]===0)i++}return o.subarray(0,n)};
/** The old tag in the last 128 bytes: thirty characters, so a full field may have lost its end. */
function id3v1(u){const p=u.length-128;if(p<0||latin(u.subarray(p,p+3))!=='TAG')return {};const f=(a,b)=>latin(u.subarray(p+a,p+b)).split('\u0000')[0],t=f(3,33),cut=t.length===30&&!/\s$/.test(t);
  return {title:cut?t.replace(/\s*[\[(][^\])]*$|\s+\S*$/,''):t,artist:f(33,63)}}
function id3(u){
  if(u[5]&128&&u[3]<4){const n=(u[6]&127)<<21|(u[7]&127)<<14|(u[8]&127)<<7|u[9]&127,b=synced(u.subarray(10,10+n)),v=new Uint8Array(10+b.length);v.set(u.subarray(0,10));v.set(b,10);v[5]&=127;for(let i=0;i<4;i++)v[6+i]=b.length>>21-7*i&127;u=v}
  const o={},ver=u[3],size=n=>(u[n]&127)<<21|(u[n+1]&127)<<14|(u[n+2]&127)<<7|u[n+3]&127,end=Math.min(u.length,10+size(6));let p=10;
  if(u[5]&64)p+=ver===4?size(p):4+((u[p]<<24|u[p+1]<<16|u[p+2]<<8|u[p+3])>>>0);
  const old=ver===2,h=old?6:10,str=(b,e)=>{if(e===0)return latin(b);if(e===3)return utf8(b);const be=e===2&&!(b[0]===255&&b[1]===254)||b[0]===254&&b[1]===255;return new TextDecoder(be?'utf-16be':'utf-16le').decode(b).replace(/^\ufeff/,'')};
  const zero=(b,e,i)=>{if(e===0||e===3){while(i<b.length&&b[i])i++;return i}while(i+1<b.length&&(b[i]||b[i+1]))i+=2;return i};
  while(p+h<=end&&u[p]){const id=latin(u.subarray(p,p+(old?3:4))),n=old?u[p+3]<<16|u[p+4]<<8|u[p+5]:ver===4?size(p+4):(u[p+4]<<24|u[p+5]<<16|u[p+6]<<8|u[p+7])>>>0;const how=ver===4?u[p+9]:0;p+=h;if(!n||p+n>end)break;let b=u.subarray(p+(how&1?4:0),p+n);if(ver===4&&(how&2||u[5]&128))b=synced(b);const e=b[0];p+=n;
    if(id==='TIT2'||id==='TT2')o.title=str(b.subarray(1),e);else if(id==='TPE1'||id==='TP1')o.artist=str(b.subarray(1),e);
    else if(id==='USLT'||id==='ULT'){const i=zero(b,e,4);o.text=str(b.subarray(i+(e===0||e===3?1:2)),e)}
    else if((id==='SYLT'||id==='SLT')&&b[4]===2&&b[5]<=2){ // times in milliseconds, content: lyrics or a transcription
      let i=zero(b,e,6)+(e===0||e===3?1:2);const w=e===0||e===3?1:2,parts=[];while(i<b.length){const z=zero(b,e,i);if(z+w+4>b.length)break;const s=str(b.subarray(i,z),e),q=z+w;parts.push([((b[q]<<24|b[q+1]<<16|b[q+2]<<8|b[q+3])>>>0)/1000,s]);i=q+4}
      // Often one word or syllable at a time: a line break in the text starts a new line.
      const lines=[],broken=parts.some(x=>/[\r\n]/.test(x[1]));for(const [t,s] of parts){const starts=!lines.length||!broken||/^[\r\n]/.test(s)||lines.done;if(starts)lines.push([t,s]);else lines[lines.length-1][1]+=s;lines.done=/[\r\n]$/.test(s)}o.lines=lines.map(x=>x)}}
  return o;
}
function comments(u,p,end){ // Vorbis comments: FLAC, Ogg and Opus
  const o={},n=()=>{const v=(u[p]|u[p+1]<<8|u[p+2]<<16|u[p+3]<<24)>>>0;p+=4;return v};let l=n();p+=l;if(p>end)return o;const count=Math.min(500,n());
  for(let i=0;i<count&&p+4<=end;i++){l=n();if(p+l>end)break;const s=l<LIMIT.file?utf8(u.subarray(p,p+l)):'',q=s.indexOf('='),k=s.slice(0,q).toUpperCase(),v=s.slice(q+1);p+=l;
    if(k==='TITLE')o.title||=v;else if(k==='ARTIST')o.artist||=v;else if(k==='SYNCEDLYRICS'||(k==='LYRICS'||k==='UNSYNCEDLYRICS')&&!o.text)o.text=v}
  return o;
}
function flac(u){let p=4;while(p+4<=u.length){const type=u[p]&127,last=u[p]&128,n=u[p+1]<<16|u[p+2]<<8|u[p+3];p+=4;if(type===4)return comments(u,p,Math.min(u.length,p+n));p+=n;if(last)break}return {}}
function ogg(u){ // the second packet, put together from its pages
  let p=0,packet=0,size=0;const parts=[];while(p+27<=u.length&&latin(u.subarray(p,p+4))==='OggS'&&size<LIMIT.file*2){const n=u[p+26],segs=u.subarray(p+27,p+27+n);let q=p+27+n;
    for(const s of segs){if(packet===1){parts.push(u.subarray(q,q+s));size+=s}q+=s;if(s<255&&++packet>1)break}if(packet>1)break;p=q}
  const b=new Uint8Array(size);let q=0;for(const x of parts){b.set(x,q);q+=x.length}const head=latin(b.subarray(0,8));return head==='OpusTags'?comments(b,8,size):head.slice(1,7)==='vorbis'?comments(b,7,size):{};
}
function mp4(u){const o={},d=new DataView(u.buffer,u.byteOffset,u.byteLength);
  (function walk(p,end,deep){while(p+8<=end){let n=d.getUint32(p),h=8;const k=latin(u.subarray(p+4,p+8));if(n===1&&p+16<=end){n=d.getUint32(p+8)*2**32+d.getUint32(p+12);h=16}else if(n===0)n=end-p;if(n<h||p+n>end)return;
    if(deep<6&&(k==='moov'||k==='udta'||k==='ilst'))walk(p+h,p+n,deep+1);else if(deep<6&&k==='meta')walk(p+h+4,p+n,deep+1);
    else if(['\u00a9nam','\u00a9ART','\u00a9lyr'].includes(k)&&n>h+16&&n<LIMIT.file)o[k==='\u00a9nam'?'title':k==='\u00a9ART'?'artist':'text']=utf8(u.subarray(p+h+16,p+n));p+=n}})(0,u.length,0);return o}
/** A song file's bytes → {title,artist,lines}; whatever is missing or damaged is left out. */
function read(data){
  let o={};try{const u=data instanceof ArrayBuffer?new Uint8Array(data):new Uint8Array(data.buffer,data.byteOffset,data.byteLength),h=latin(u.subarray(0,12));
    o=h.startsWith('ID3')?id3(u):h.startsWith('fLaC')?flac(u):h.startsWith('OggS')?ogg(u):h.slice(4,8)==='ftyp'?mp4(u):{};if(!o.title||!o.artist){const old=id3v1(u);o.title||=old.title;o.artist||=old.artist}}catch(e){o={}}
  const t=s=>typeof s==='string'?tidy(s.split('\u0000')[0]).slice(0,120):'',lines=o.lines?clean(o.lines):parse(o.text||'');
  return {title:t(o.title),artist:t(o.artist),lines:lines?.filter(x=>x[1]).length>=2?lines:null};
}
/* ---------- LRCLIB (lrclib.net): only title and artist are sent, only while lyrics are switched on ---------- */
/* What a file name says besides the song: the site it was saved from, how it was saved and what kind of video it was. Words that may belong to a title go only
 * from the end, and only together with what gives them away ("Official Video", not "Video"); a title is never emptied. */
const SITE=/(?:https?:\/\/)?(?:www\.)?\b[a-z0-9][a-z0-9-]*\.(?:com|net|org|io|cc|to|me|app|is|nu|biz|info|tube|ws|mobi|guru|download|site|online|pro|xyz|dev|gg|vip|ch|la)\b/gi,
  // The same without an ending, as the sites sign their files.
  SAVED=/\b(?:y2(?:mate|meta|down|save)|yt(?:1s|2mp3|5s|mp3(?:free|cc)?|mp4|mate|save|dl)|(?:ss|10|go)youtube|youtube(?:[- ]?(?:to[- ]?mp3|mp3|converter|downloader|dl))|spotif(?:y|ier)[- ]?(?:down(?:loader)?|mate|dl)|(?:save|get|keep|cnv|ez|only|x2|320|free|fast|top4|loader|convert2?|to)(?:from|tube|vid|mp3|mp4|ytmp3|download)s?|mp3(?:juices?|quack|skull|clan|goo|paw|boo|now|y|download)|vid(?:mate|ssave|sser|save|down)|snap(?:tube|save|download)|tube(?:mate|nator|rip)|tubidy|savefrom|9convert|clipconverter|notube|videoder|loader|4k ?(?:video ?)?downloader(?: ?plus)?|jdownloader|converted by|downloaded (?:from|by|with))\b[\s:.\-–—_]*/gi,
  RATE=/(?:^|[\s\-–—])[\[(]?\s*(?:mp3[ -])?(?:\d{2,3}\s*k(?:bps|bit\/s|bits?)?|(?:144|240|360|480|720|1080|1440|2160)p\d{0,2}|[48]k|uhd|(?:full |ultra )?hd|hq|mp3|mp4|m4a|webm|flac|wav|aac|opus)\s*[\])]?(?=[\s\-–—]|$)/gi,
  KIND=/[\s\-–—|,:~•*]*(?<![\p{L}\p{N}])(?:(?:the\s+)?(?:official|original|offici[aeë]+le?|oficial|ufficiale|offizielles?|officiell)\s+(?:[\p{L}\p{N}/]+\s+){0,2}(?:video|audio|visuali[sz]er|clip|musikvideo|videoclip|mv|m\/v)|(?:music\s*|lyrics?\s*|musik|promo\s*)video|video\s*clip|(?:video|audio|clip|videoclip)\s+(?:oficial|officiel|ufficiale|official|hq|hd|only)|(?:hq|hd|full)\s+(?:audio|video|song|version)|(?:with|w\/|con|mit|avec|med|on[- ]?screen|\+|and|&)\s*(?:the\s+)?(?:lyrics?|letra|songtext|text|paroles|testo|subtitles?)|(?:english|german|spanish|swedish|french|full|lyrics?)\s+(?:lyrics?|translation|subtitles?|subs?)|lyrics?|letra|songtext|paroles|testo|låttext|sångtext|subtitulado|sub(?:titulado)?\s+(?:español|english)|visuali[sz]er|official|(?:free\s+)?(?:mp3\s+)?download|high\s+quality|explicit|m\/v|copy|kopia)[\s!.*]*$/iu;
const numbered=s=>s.replace(/^\s*\d{1,2}\s*[.\-)]\s+/,'');
const NOISE=/\s*[\[(【「][^\])】」]*(?<![\p{L}\p{N}])(?:offici\p{L}*|oficial|ufficiale|offiziell\p{L}*|video|videoclip|audio|lyrics?|letra|songtext|paroles|testo|text|remaster(?:ed)?|hd|hq|uhd|4k|8k|visuali[sz]er|mv|m\/v|explicit|download|\d{3,4}p|\d{2,3}\s*k(?:bps)?|mp3[^\])]*|subtit\p{L}*|(?:english|eng|español)\s+subs?|prod\.?[^\])]*)(?![\p{L}\p{N}])[^\])】」]*[\])】」]/giu;
function strip(name){
  let s=String(name||'').replace(/\.(?:mp3|m4a|mp4|webm|wav|flac|ogg|opus|aac)$/i,'').replace(/_/g,' '),old;const tail=/[\s\-–—|~•:]+$/,word=x=>/[\p{L}\p{N}]/u.test(x);
  // The number of a video: eleven characters at the end, with a mixture no word has; some sites add the bit rate and the time of day.
  s=s.replace(/\s*(?:\[([\w -]{11})\]|\(([\w -]{11})\)|-([\w -]{11}))((?:\s*-\s*\d{2,4}[kp](?:bps)?)?(?:\s*-\s*\d{8,13})?)\s*$/i,(a,b,c,e,more)=>{const v=(b||c||e).replace(/ /g,'_');return more||/\d/.test(v)&&/[a-z]/.test(v)&&/[A-Z]/.test(v)||/[a-z][A-Z].*[a-z][A-Z]/.test(v)?'':a});
  s=s.replace(/[\[(]\s*([^\])]*)\s*[\])]/g,(a,x)=>word(x.replace(SITE,'').replace(SAVED,''))?a:' ');{const t=s.replace(SITE,' ').replace(SAVED,' ');if(word(t))s=t}
  s=s.replace(/^[\s\-–—|.:]+/,'').replace(/\s*\(\d{1,2}\)\s*$/,'');{const t=numbered(s).replace(NOISE,'');if(word(t))s=t}
  // "Artist - Title | Name of the record company"
  {const t=s.replace(/\s+[|•]\s+.*$/,'');if(parts(t).length>1)s=t}
  do{old=s;for(const t of [s.replace(RATE,' ').replace(tail,'').trim(),s.replace(KIND,'').replace(tail,'').trim()])if(t!==s&&word(t)&&!(parts(s).length>1&&parts(t).length<2)){s=t;break}}while(s!==old);
  return s.replace(/\s*[\[(]\s*[\])]/g,'').replace(/\s+/g,' ').trim();
}
/** "03. Artist - Title (Official Video)" → {artist,title}. Tags in the file win, cleaned in the same way: many of them come from the same site. */
function guess(name,tags={}){
  const s=strip(name),m=parts(s),t=strip(tags.title),a=strip(tags.artist).replace(/\s*-\s*topic$|\s*vevo$/i,'');
  // "Artist - Title" as the title of a video, with the name of the channel as the artist.
  const v=parts(t),flat=x=>plain(x).replace(/ /g,'');if(v.length===2&&(!a||flat(a).includes(flat(v[0]))||/\b(records?|music|official|channel|tv|lyrics?|entertainment)\b/i.test(tags.artist)))return {title:v[1],artist:v[0]};
  return {title:t||m[m.length-1]||s,artist:a||(m.length>1?m[0]:'')};
}
/* The pieces of a file name, track numbers left out. */
const parts=s=>String(s||'').split(/\s+[-–—]\s+/).map(x=>x.trim()).filter(x=>x&&!/^\d{1,3}\.?$/.test(x));
/** Other ways to ask when the first gives nothing: without what stands in brackets, and the name read in another order (Album - Artist - Title). At most three. */
function others(q,name){if(q.any)return [];const out=[],seen=new Set([plain(q.artist)+'|'+plain(q.title)]),add=(title,artist)=>{const k=plain(artist)+'|'+plain(title);if(!title||!artist||!plain(title)||seen.has(k))return;seen.add(k);out.push({title,artist})};
  add(q.title.replace(/\s*[\[(].*$/,'').trim(),q.artist);const p=parts(guess(name).artist?strip(name):''),n=p.length;
  if(n>2){add(p[n-1],p[n-2]);add(p[n-1],p[0]);add(p[1],p[0])}else if(n===2)add(p[1],p[0])
  return out.slice(0,3)}
/** The last way to ask: all words at once. It also finds editions of another length, and names where nothing tells artist from title. */
const free=(q,name)=>{const s=tidy([q.artist,q.title].filter(Boolean).join(' '))||strip(name),n=plain(s).split(' ');return n.length>1?{title:q.title,artist:q.artist,any:s}:null};
const query=q=>q.any?'?q='+encodeURIComponent(q.any):'?track_name='+encodeURIComponent(q.title)+(q.artist?'&artist_name='+encodeURIComponent(q.artist):'');
const plain=s=>String(s||'').normalize('NFKD').replace(/\p{M}|['’‘`´]/gu,'').toLowerCase().replace(/\b(feat|ft)\b.*$/,'').replace(/[^\p{L}\p{N}]+/gu,' ').trim();
/** Is there a title worth asking about? Not for recordings named by a machine. */
const known=q=>{const t=plain(q.title);return q.artist?!!t:t.length>1&&!/^(new |img|vid|dsc|untitled|unknown|audio|track|recording|voice|sound|file|output|mix|inspelning|ljud|spar|rec|aud|ptt|whatsapp)?[a-z]{0,2} ?[\d ]*$/.test(t)};
/** The best answer that fits in title and length, or null. Another length means another recording, whose times do not fit. An answer can also claim this
 * length and still carry the times of a longer edition: then it sings on after the end of the song. When nothing fits, the lines of the edition that is
 * nearest in length come back as a draft {draft,len}: fit() may find out what was cut, once the game has heard where somebody sings. */
function choose(answers,q,dur,sure=false){
  let best=null,near=null;for(const a of Array.isArray(answers)?answers.slice(0,100):[]){if(!a||typeof a.syncedLyrics!=='string'||!Number.isFinite(a.duration))continue;const off=Math.abs(a.duration-dur),whole=parse(a.syncedLyrics),last=whole?.filter(v=>v[1]).pop()?.[0]??0,who=plain(a.artistName);let x=plain(a.trackName),y=plain(q.title),me=plain(q.artist);if(!whole||!x)continue;
    // Some answers have the artist in the title too. Without an artist of our own, all words must be there: the title and who sings it, nothing left over.
    if(who&&x.startsWith(who+' '))x=x.slice(who.length+1);if(q.any&&!me&&who){const w=plain(q.any);if(w===who+' '+x||w===x+' '+who){me=who;y=x}}
    if(!(x===y||x.includes(y)||y.includes(x)))continue;if(me&&who&&!who.includes(me)&&!me.includes(who))continue;
    if(off>3||last>dur+.5){if(me&&who&&x===y&&last<a.duration+.5&&off<=150&&(!near||off<near.off))near={off,draft:whole,len:a.duration,title:tidy(a.trackName),artist:tidy(a.artistName||'')};continue}
    // Nobody has looked at this answer: without an artist to compare, title and length must agree exactly.
    if(sure&&!me&&(x!==y||off>1.5))continue;const lines=parse(a.syncedLyrics,dur);if(!lines)continue;const score=off+(x===y?0:.8);if(!best||score<best.score)best={score,lines,title:tidy(a.trackName),artist:tidy(a.artistName||'')}}
  return best||near;
}
/* ---------- Another edition: a radio edit, a longer opening ---------- */
/* Costs in seconds of agreement. CUT, ADD: something was taken out or put in. MISS: a line is sung where nobody is heard (shouts are easily missed),
 * EXTRA: somebody is heard where no line is. SLIDE: how far the whole text may lie wrong. GAIN: what a correction of times that could be right must bring. */
const FIT=Object.freeze({STEP:.1,CUT:7,ADD:14,MISS:.55,EXTRA:.6,REST:.12,EDGE:1,SLIDE:12,LEAST:2,LENGTH:10,GAIN:7,SURE:.6});
/** Lays lines from another edition over the places where somebody is heard, heard: [[from,to]] from BBVocals. The shift between the two may only change where a
 * piece was cut out or put in; the cheapest way through the song wins. draft: these times are known to be wrong, and only a convincing fit is good enough.
 * Gives new lines, or null = leave them as they are (draft: there are none). Measured in tools/test-lyrics.cjs. */
function fit(lines,heard,dur,{draft=false,len=0}={}){
  const o=FIT,S=o.STEP,n=Math.ceil(dur/S);if(!heard?.length||!(lines?.length>1)||!(n>100)||n>12000)return null;
  const end=lines[lines.length-1][0]+4,ph=phrases(lines,end),M=Math.ceil(end/S)+2,sung=new Uint8Array(M),first=new Float32Array(M),vo=new Uint8Array(n),up=new Float32Array(n);
  const edge=(a,t)=>{const i=Math.round(t/S);for(let k=-3;k<=3;k++)if(i+k>=0&&i+k<a.length)a[i+k]=Math.max(a[i+k],1-Math.abs(k)/4)},fill=(a,x,y)=>{for(let i=Math.max(0,Math.round(x/S));i<y/S&&i<a.length;i++)a[i]=1};
  for(const [a,b] of ph){fill(sung,a,b);edge(first,a)}for(const [a,b] of heard){fill(vo,a,b);edge(up,a)}
  const lo=-Math.round(o.SLIDE/S),hi=Math.max(-lo,Math.ceil((Math.max(end,len)-dur+o.SLIDE)/S)),K=hi-lo+1,least=o.LEAST/S,from=new Int16Array(n*K),R=new Int16Array(K);if(K>3000)return null;
  const gain=(i,j)=>{const s=j>=0&&j<M&&sung[j];return S*(s?vo[i]?1:-o.MISS:vo[i]?-o.EXTRA:o.REST)+(s?o.EDGE*first[j]*up[i]:0)};
  let cur=new Float32Array(K),nx=new Float32Array(K),still=-1e9;for(let k=0;k<K;k++)cur[k]=-Math.min(3,Math.abs(k+lo)*S*.3);
  for(let s=-10;s<=10;s++){let v=0;for(let i=0;i<n;i++)v+=gain(i,i+s);still=Math.max(still,v)}
  for(let i=0;i<n;i++){let a=-1,b=-1;for(let k=K-1;k>=0;k--){R[k]=b;if(b<0||cur[k]>cur[b])b=k}
    for(let k=0;k<K;k++){let v=cur[k],f=k;const c=R[k];if(a>=0&&k-a>=least&&cur[a]-o.CUT>v){v=cur[a]-o.CUT;f=a}if(c>=0&&c-k>=least&&cur[c]-o.ADD>v){v=cur[c]-o.ADD;f=c}nx[k]=v+gain(i,i+k+lo);from[i*K+k]=f;if(a<0||cur[k]>cur[a])a=k}
    [cur,nx]=[nx,cur]}
  // Nothing faded out at the end: then the cuts add up to the difference in length.
  if(len)for(let k=0;k<K;k++)if(Math.abs((k+lo)*S-(len-dur))<1.5)cur[k]+=o.LENGTH;
  let k=0;for(let i=1;i<K;i++)if(cur[i]>cur[k])k=i;const top=cur[k],shift=new Int16Array(n);for(let i=n-1;i>=0;i--){shift[i]=k+lo;k=from[i*K+k]}
  if(!draft&&top-still<o.GAIN)return null;
  const out=[];let good=0,all=0,heardAll=0;for(const v of vo)heardAll+=v;
  for(let i=0;i<n;){let j=i;while(j<n&&shift[j]===shift[i])j++;const a=i*S,b=j*S,s=shift[i]*S;let p=0;
    for(const [t,x] of lines){const u=t-s;if(!x){if(u>a&&u<b)out.push([u,x]);continue}while(ph[p][0]!==t)p++;const w=Math.max(a,u),z=Math.min(b,ph[p][1]-s);if(z-w<(ph[p][1]-t)*.6)continue;out.push([w,x]);for(let q=Math.round(w/S);q<z/S&&q<n;q++){all++;good+=vo[q]}}
    i=j}
  return draft&&(good<all*o.SURE||good<heardAll*o.SURE)?null:clean(out,dur);
}
/* ---------- When is it sung, when is it shown ---------- */
/** How long a line takes to sing is a guess from its length; the next line is the limit. [[from,to,text]] in song time. */
const phrases=(lines,dur=Infinity)=>lines.flatMap(([t,s],i)=>{if(!s)return [];const next=lines[i+1]?.[0]??dur,sung=Math.max(1.1,Math.min(7,.7+.075*[...s].length));return [[t,Math.min(next,dur,next-t<sung+1.1?next:t+sung),s]]});
/** For the singer (BBVocals.plan does the rest: early, over short pauses, down in long ones). */
function voices(lines,dur){const out=[];for(const [a,b] of phrases(lines,dur)){const p=out[out.length-1];if(p&&a-p[1]<.5)p[1]=Math.max(p[1],b);else out.push([a,b])}return out.map(([a,b])=>[+a.toFixed(2),+b.toFixed(2)])}
/** From song time to the time since the run began: chosen part, practice speed and loops. */
function plan(lines,{a=0,b=Infinity,rate=1,loops=1}={},dur=Infinity){
  const out=[],L=b-a;for(let n=0;n<loops&&(!n||Number.isFinite(L));n++)for(const [x,y,s] of phrases(lines,dur)){const p=Math.max(x,a),q=Math.min(y,b);if(q-p>.25&&out.length<5000)out.push([(p-a+(n?n*L:0))/rate,(q-a+(n?n*L:0))/rate,s])}
  // An empty entry stands for every pause, so that a line which has been sung leaves the middle even when the next one is far away.
  const rows=[{from:-1e9,to:-1e9,text:''}];
  out.forEach(([x,y,s],i)=>{const next=(out[i+1]?.[0]??Infinity)-SHOW.EARLY,from=x-SHOW.EARLY,to=Math.max(from+.2,Math.min(y+SHOW.REST,next));rows.push({from,to,text:s});if(next-to>SHOW.PAUSE)rows.push({from:to,to,text:''})});return rows;
}
const ease=k=>(k=Math.max(0,Math.min(1,k)),k*k*(3-2*k));
/** What is seen at time t: {alpha,rows:[{i,text,d,alpha}]} or null in long pauses. d is the distance in lines from the middle: the line being sung
 * lies at 0 and is clear, the one before and the one after are faint, and they glide one step when the next line begins. */
function at(p,t){
  let lo=0,hi=p.length;while(lo<hi){const m=(lo+hi)>>1;if(p[m].from<=t)lo=m+1;else hi=m}const c=Math.max(0,lo-1);let alpha=0;
  for(let i=Math.max(0,c-1);i<=c+1&&i<p.length;i++)if(p[i].text)alpha=Math.max(alpha,Math.min(ease((t-p[i].from+SHOW.LEAD)/SHOW.FADE),ease((p[i].to+SHOW.FADE-t)/SHOW.FADE)));
  if(alpha<=0)return null;const pos=c-1+ease((t-p[c].from)/SHOW.MOVE),rows=[];
  for(let i=Math.max(0,c-2);i<=c+1&&i<p.length;i++){const d=i-pos,a=Math.abs(d);if(p[i].text&&a<2)rows.push({i,text:p[i].text,d,alpha:a<1?1-(1-SHOW.DIM)*a:SHOW.DIM*(2-a)})}
  return {alpha,rows};
}
/** fit() in a thread of its own, this same file, so that no picture is late if a song is being played. Without threads it is done here. */
const here=typeof document!=='undefined'?document.currentScript?.src:null;
function fitAside(...a){return new Promise(res=>{let w=null;const done=v=>{w?.terminate();res(v)},self=()=>done(fit(...a));if(!here||typeof Worker==='undefined')return self();
  try{w=new Worker(here);w.onmessage=e=>e.data?.fitted===undefined?self():done(e.data.fitted);w.onerror=e=>{e.preventDefault?.();self()};w.postMessage({fit:a})}catch(e){self()}})}
if(typeof document==='undefined'&&typeof WorkerGlobalScope!=='undefined')globalThis.onmessage=e=>{if(e.data?.fit)postMessage({fitted:fit(...e.data.fit)})};
/** Which word is sung at a time in the song and how far it has come (0..1), for the singer's mouth: [word, part], or null. lines = [[seconds, text], ...].
 *  Only the lines have times; inside one the words share the time by their vowels, at no slower than an easy singing pace. */
const split=new WeakMap();
function word(lines,at){
  if(!lines?.length||!(at>=lines[0][0]))return null;let a=0,b=lines.length-1;while(a<b){const m=a+b+1>>1;if(lines[m][0]<=at)a=m;else b=m-1}
  const line=lines[a];if(!line[1])return null;let w=split.get(line);
  if(!w){let all=0;w=String(line[1]).split(/\s+/).filter(x=>/\p{L}/u.test(x)).map(x=>{all+=.35+(x.match(/[aeiouyåäö]+/gi)||[]).length;return [x,all]});w.all=all;split.set(line,w)}if(!w.length)return null;
  const room=(lines[a+1]?.[0]??Infinity)-line[0],x=(at-line[0])/Math.min(room,w.all*.42)*w.all;if(x>=w.all)return null;
  const i=w.findIndex(q=>x<q[1]),from=i?w[i-1][1]:0;return [w[i][0],(x-from)/(w[i][1]-from)];
}
return {word,LIMIT,SHOW,clean,parse,read,strip,guess,others,free,query,known,choose,FIT,fit,fitAside,phrases,voices,plan,at};
});
