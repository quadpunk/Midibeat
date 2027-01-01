/* SPDX-License-Identifier: MIT — Two players against each other: both results with a winner, and a challenge sent as a link.
 * The whole challenge (settings, result and how the score grew) is inside the link, after the #, so no server ever sees it. No sound is sent:
 * the other player needs the same song, or one of the demo songs. Everything read from a link is checked field by field. */
(function(root){
'use strict';
const V=1,STEPS=24,DIFFS=['veryeasy','easy','medium','adv','hard'],CHARTS=['auto','mine','sing','bass','guitar'],EXTRA=/^[a-z]{1,16}(\+[a-z]{1,16}){0,9}$/,RATES=[.5,.7,.85,1],PUBLIC='https://quadpunk.github.io/Midibeat/',APP='se.midibeat.app',KEEP=30;
const ABC='ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789',TOP=ABC.length-1;
const int=(v,a,b)=>Number.isInteger(v)&&v>=a&&v<=b,num=(v,a,b)=>typeof v==='number'&&Number.isFinite(v)&&v>=a&&v<=b;
const text=(v,n)=>typeof v==='string'?[...v.normalize('NFC').replace(/[\u0000-\u001f\u007f-\u009f\u200b-\u200f\u202a-\u202e\u2066-\u2069\ufeff]/g,'').replace(/\s+/g,' ').trim()].slice(0,n).join(''):'';

/* ---------- One player's result ---------- */
/** From the game or from the other device: {name,score,acc 0–1000 or null,cnt [perfect,good,ok,miss] or null,combo or null,failed}. null: not a result. */
function side(v){
  if(!v||typeof v!=='object'||!num(v.score,0,1e9))return null;const whole=(x,m)=>num(x,0,m)?Math.round(x):null;
  return {name:text(v.name,24),score:Math.round(v.score),acc:whole(v.acc,1000),cnt:Array.isArray(v.cnt)&&v.cnt.length===4&&v.cnt.every(n=>num(n,0,1e5))?v.cnt.map(n=>Math.round(n)):null,combo:whole(v.combo,1e5),failed:v.failed===true,...(typeof v.curve==='string'&&/^[A-Za-z0-9]{24}$/.test(v.curve)?{curve:v.curve}:{})}}
/** 0 or 1: who won. -1: a draw. Whoever did not get through the song loses to one who did. */
const winner=(a,b)=>!!a.failed!==!!b.failed?(a.failed?1:0):a.score===b.score?-1:a.score>b.score?0:1;
/** Both results next to each other, with the winner on top. A side still playing has {name,score,wait:text}. o: tr, num */
function view(sides,o){
  const {tr}=o,make=(tag,className,...kids)=>{const e=document.createElement(tag);if(className)e.className=className;e.append(...kids.filter(k=>k!==null&&k!==''));return e},done=sides.every(s=>!s.wait),w=done?winner(...sides):-1;
  const head=make('b','duelHead',!done?sides.find(s=>s.wait).wait:w<0?tr('Oavgjort!','Draw!'):tr('{0} vinner!','{0} wins!').replace('{0}',sides[w].name));
  const gap=w<0?0:Math.abs(sides[0].score-sides[1].score),sub=gap&&!sides[1-w].failed?make('span','duelGap',tr('Med {0} poäng','By {0} points').replace('{0}',o.num(gap))):null;
  const pct=n=>o.num(n/10)+' %',row=(k,v)=>v===null?[]:[make('dt','',k),make('dd','',v)];
  const pair=make('div','duelPair',...sides.map((s,i)=>make('div','duelSide'+(w===i?' win':''),w===i?make('em','duelCrown',tr('Vinnare','Winner')):null,make('strong','duelName',s.name),make('b','duelScore',o.num(s.score)),
    s.failed?make('span','duelFail',tr('Klarade inte hela låten','Did not finish the song')):null,
    make('dl','',...row(tr('Träffsäkerhet','Accuracy'),s.acc==null?null:pct(s.acc)),...row(tr('Längsta streak','Longest streak'),s.combo==null?null:o.num(s.combo)),
      ...(s.cnt?[tr('Perfekt','Perfect'),tr('Bra','Good'),'OK',tr('Miss','Missed')].flatMap((k,n)=>row(k,o.num(s.cnt[n]))):[])))));
  return [head,...(sub?[sub]:[]),pair]}

/* ---------- How the score grew, in 24 steps ---------- */
/** steps[k]: the score at the end of part k of the round; parts without a hit are left out. */
function curve(steps,score){let last=0,out='';for(let k=0;k<STEPS;k++){if(num(steps?.[k],0,1e9))last=steps[k];out+=ABC[score>0?Math.max(0,Math.min(TOP,Math.round((k===STEPS-1?score:last)/score*TOP))):0]}return out}
/** The score at part p (0–1) of the round. */
function at(s,p){if(!(p>0))return 0;if(p>=1||!s.curve)return p>=1?s.score:Math.round(s.score*p);const x=p*STEPS,i=Math.min(STEPS-1,Math.floor(x)),v=k=>k<0?0:ABC.indexOf(s.curve[k])/TOP;return Math.round(s.score*(v(i-1)+(v(i)-v(i-1))*(x-i)))}

/* ---------- The link ---------- */
const sum=s=>{let h=2166136261;for(let i=0;i<s.length;i++)h=Math.imul(h^s.charCodeAt(i),16777619)>>>0;return h.toString(36)};
const pack=s=>btoa(String.fromCharCode(...new TextEncoder().encode(s))).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,''),unpack=s=>new TextDecoder('utf-8',{fatal:true}).decode(Uint8Array.from(atob(s.replace(/-/g,'+').replace(/_/g,'/')),c=>c.charCodeAt(0)));
const short=s=>[s.name,s.score,s.acc,s.cnt,s.combo,s.failed?1:0,s.curve||''],long=a=>Array.isArray(a)?side({name:a[0],score:a[1],acc:a[2],cnt:a[3],combo:a[4],failed:a[5]===1,curve:a[6]}):null;
/** c: {song:{demo}|{name,dur,hash},diff,lanes,chart,extra,hard,accurate,seg:null|{a,b,rate,loops},notes,me,vs:null|side} */
function encode(c){const s=c.song,g=c.seg,body=pack(JSON.stringify([V,s.demo||[text(s.name,80),Math.round(s.dur*100)/100,s.hash],DIFFS.indexOf(c.diff),c.lanes,CHARTS.indexOf(c.chart),c.extra==='normal'?0:c.extra,c.hard?1:0,c.accurate?1:0,g?[Math.round(g.a*100)/100,Math.round(g.b*100)/100,g.rate,g.loops]:0,c.notes,short(c.me),c.vs?short({...c.vs,curve:''}):0]));return body+'.'+sum(body)}
/** Finds a challenge in a link or in a whole message. null: there is none. {error}: broken, or from a newer version. */
function read(message){
  const m=/(?:[#?&/]|^)u=([A-Za-z0-9_-]{20,4000})\.([a-z0-9]{1,7})(?![a-z0-9])/.exec(String(message||'').slice(0,20000));if(!m)return /[#?&/]u=/.test(String(message||'').slice(0,20000))?{error:'broken'}:null;if(sum(m[1])!==m[2])return {error:'broken'};
  let a;try{a=JSON.parse(unpack(m[1]))}catch(e){return {error:'broken'}}if(!Array.isArray(a))return {error:'broken'};if(a[0]!==V)return {error:int(a[0],V+1,999)?'newer':'broken'};
  const [,s,d,lanes,ch,x,hard,acc,g,notes,me,vs]=a;let song,seg=null;
  if(typeof s==='string'&&/^[\w-]{1,40}$/.test(s))song={demo:s};else if(Array.isArray(s)&&text(s[0],80)&&num(s[1],1,7200)&&/^[0-9a-f]{16}$/.test(s[2]))song={name:text(s[0],80),dur:s[1],hash:s[2]};else return {error:'broken'};
  if(g!==0){if(!Array.isArray(g)||!num(g[0],0,7200)||!num(g[1],1,7201)||g[1]-g[0]<1||!RATES.includes(g[2])||!int(g[3],1,50))return {error:'broken'};seg={a:g[0],b:g[1],rate:g[2],loops:g[3]}}
  const mine=long(me),other=vs===0?null:long(vs);
  if(!int(d,0,4)||![4,8].includes(lanes)||!int(ch,0,CHARTS.length-1)||x!==0&&!(typeof x==='string'&&EXTRA.test(x))||!int(notes,1,1e5)||!mine?.name||vs!==0&&!other?.name)return {error:'broken'};
  return {code:m[1]+'.'+m[2],song,diff:DIFFS[d],lanes,chart:CHARTS[ch],extra:x||'normal',hard:hard===1,accurate:acc===1,seg,notes,me:mine,vs:other}}
/** The address the link leads to: where this page lies when it is the public one, else the public one. */
const base=loc=>loc&&loc.protocol==='https:'&&loc.hostname==='quadpunk.github.io'?loc.origin+loc.pathname.replace(/[^/]*$/,''):PUBLIC;
const link=(c,loc)=>base(loc)+'#u='+encode(c);

/* ---------- In the game ---------- */
function create(h){
  const $=id=>document.getElementById(id),tr=(a,b)=>h.lang()==='en'?b:a,KEY='challengesV1';
  /* phase: '' · home · send · got. live: the round is played against this challenge. */
  let phase='',from='menu',now=null,out=null,live=null,pending=null,note='',match=null,timer=0,busy=false;
  const make=(tag,props={},...kids)=>{const e=Object.assign(document.createElement(tag),props);e.append(...kids.filter(k=>k!==null&&k!==undefined));return e},button=(label,click,cls='',id='')=>make('button',{type:'button',className:cls,textContent:label,onclick:click,...(id?{id}:{})});
  const list=()=>{const v=h.store.get(KEY,[]);return (Array.isArray(v)?v:[]).filter(x=>x&&typeof x.code==='string').slice(0,KEEP)},keep=v=>h.store.set(KEY,v.slice(0,KEEP));
  const title=c=>c.song.demo?h.demoName(c.song.demo)||c.song.demo:c.song.name,meta=c=>[h.diffName(c.diff),c.lanes+' pads',['auto','mine'].includes(c.chart)?c.chart==='mine'?tr('Egna noter','Own notes'):'':h.partName(c.chart),h.rules(c),c.seg?h.time(c.seg.a)+'–'+h.time(c.seg.b)+(c.seg.rate<1?' · '+Math.round(c.seg.rate*100)+' %':'')+(c.seg.loops>1?' · loop × '+c.seg.loops:''):''].filter(Boolean).join(' · ');
  const show=sides=>view(sides,{tr,num:h.num});
  function go(p,msg=''){if(!phase)from=h.mode()==='res'?'res':'menu';phase=p;note=msg;h.setMode('duel');h.show('duel');render()}
  function close(){phase='';match=null;const back=from==='res'&&h.canReturn()?'res':'menu';h.setMode(back);h.show(back)}

  /** A friend in the same place can play live instead: Versus on two devices. */
  function live2(l){const can=!!h.near?.(),what=make('button',{type:'button',className:'alt gHelp',textContent:'?',onclick:()=>h.guide?.('lan')});what.setAttribute('aria-label',tr('Så funkar Versus på två enheter','How Versus on two devices works'));
    l.push(make('div',{className:'lbl',textContent:tr('Är ni på samma ställe?','In the same place?')}),make('p',{className:'small',textContent:can?tr('Spela live mot varandra med Versus på två enheter, på samma wifi.','Play live against each other with Versus on two devices, on the same Wi-Fi.'):tr('Android-appen och Windows-programmet har Versus på två enheter: live mot varandra på samma wifi.','The Android app and the Windows program have Versus on two devices: live against each other on the same Wi-Fi.')}));
    const row=make('div',{className:'row duelLive'});if(can)row.append(phase==='send'?button(tr('Bjud in till Versus','Invite to Versus'),()=>{close();h.invite()},'cy','duelInvite'):button(tr('Välj låt och bjud in','Pick a song and invite'),()=>h.pickSong(),'cy','duelInvite'),button(tr('Anslut till spelare','Join a player'),()=>{close();h.join()},'alt','duelJoin'));row.append(what);l.push(row)}
  function render(){
    if(!phase)return;const box=$('duelBody'),l=[],p=(t,c='')=>l.push(make('p',{className:c,textContent:t}));$('bDuelBack').textContent=tr('Tillbaka','Back');
    $('duelT').textContent=phase==='send'?out.vs?tr('Skicka svaret','Send your answer'):tr('Utmana en kompis','Challenge a friend'):tr('Kompisutmaningar','Friend challenges');
    if(note)p(note,'lanNote');
    if(phase==='home'){
      p(tr('Spela en låt och tryck på Utmana en kompis när den är slut. Kompisen får en länk och försöker slå dina poäng. Sedan ser ni båda resultaten och vem som vann.','Play a song and press Challenge a friend when it ends. Your friend gets a link and tries to beat your score. Then you both see the two results and who won.'));
      const input=make('input',{id:'duelPaste',type:'text',autocomplete:'off',maxLength:8000,placeholder:tr('Klistra in länken du fick','Paste the link you got')}),open=()=>{if(input.value.trim()&&!take(input.value)){note=tr('Där finns ingen utmaning. Kopiera hela meddelandet eller länken.','There is no challenge in that. Copy the whole message or link.');render()}};
      input.onkeydown=e=>{e.stopPropagation();if(e.key==='Enter')open()};input.setAttribute('aria-label',input.placeholder);if(!h.tv())l.push(make('div',{className:'row duelPasteRow'},input,button(tr('Öppna','Open'),open,'pk','duelOpen')));
      live2(l);
      const rows=list().map(x=>({...x,c:read('u='+x.code)})).filter(x=>x.c&&!x.c.error);if(rows.length)l.push(make('div',{className:'lbl',textContent:tr('Dina utmaningar','Your challenges')}));
      for(const {c,mine,code} of rows){const m=side(mine?.[h.nick()]),w=m?winner(m,c.me):0;
        l.push(make('div',{className:'li duelRow'},make('div',{className:'n'},make('b',{textContent:c.me.name+' · '+title(c)}),make('span',{textContent:meta(c)+' · '+(m?(w<0?tr('Oavgjort','Draw'):w?tr('{0} vann','{0} won').replace('{0}',c.me.name):tr('Du vann','You won'))+' '+h.num(m.score)+'–'+h.num(c.me.score):tr('Slå {0}','Beat {0}').replace('{0}',h.num(c.me.score)))})),
          button(tr('Öppna','Open'),()=>open_(c)),button('✕',()=>{keep(list().filter(x=>x.code!==code));render()},'alt duelDrop')));l.at(-1).lastChild.setAttribute('aria-label',tr('Ta bort','Remove'))}
    }else if(phase==='send'){
      const url=link(out,h.location()),message=words(out)+'\n'+url;
      l.push(make('div',{className:'duelView'},...(out.vs?show([out.me,out.vs]):[make('b',{className:'duelHead',textContent:out.me.name+' · '+h.num(out.me.score)})])));p(title(out)+' · '+meta(out),'small');
      const field=make('input',{id:'duelLink',type:'text',readOnly:true,value:url});field.setAttribute('aria-label',tr('Länken','The link'));field.onfocus=()=>field.select();
      const row=make('div',{className:'row'});if(h.canShare())row.append(button(tr('Dela','Share'),()=>h.share(message,url).catch(e=>{if(e?.name!=='AbortError'){note=tr('Det gick inte att dela. Kopiera länken i stället.','Could not share. Copy the link instead.');render()}}),'pk','duelShare'));
      row.append(button(tr('Kopiera meddelandet','Copy the message'),async()=>{let ok=false;try{await navigator.clipboard.writeText(message);ok=true}catch(e){try{const t=make('textarea',{value:message});document.body.append(t);t.select();ok=document.execCommand('copy');t.remove()}catch(_){}}note=ok?tr('Kopierat. Klistra in det i valfri chatt.','Copied. Paste it into any chat.'):tr('Markera länken nedan och kopiera den.','Select the link below and copy it.');render();if(!ok)$('duelLink').focus()},h.canShare()?'alt':'pk','duelCopy'));l.push(row,field);
      p(out.song.demo?tr('Låten finns i spelet, så kompisen kan spela direkt i webbläsaren.','The song is part of the game, so your friend can play right away in the browser.'):tr('Kompisen behöver ha samma låt i Mina låtar. Själva låten skickas inte, bara namnet ”{0}”.','Your friend needs the same song in My songs. The song itself is not sent, only the name “{0}”.').replace('{0}',out.song.name),'small');
      p(tr('Länken innehåller ditt spelnamn och ditt resultat. Inget sparas på nätet.','The link holds your player name and your result. Nothing is stored online.'),'small');live2(l)
    }else if(phase==='got'){
      const c=now,name=c.me.name,m=side(list().find(x=>x.code===c.code)?.mine?.[h.nick()]);
      if(c.vs){p(tr('{0} har svarat','{0} has answered').replace('{0}',name),'lanBig');l.push(make('div',{className:'duelView'},...show([c.me,c.vs])))}
      else{p(tr('{0} utmanar dig!','{0} challenges you!').replace('{0}',name),'lanBig');l.push(make('div',{className:'duelView'},...m?show([m,c.me]):[make('b',{className:'duelHead',textContent:tr('Slå {0} poäng','Beat {0} points').replace('{0}',h.num(c.me.score))})]))}
      p(title(c),'duelSong');p(meta(c),'small');
      if(match===null)p(tr('Letar efter låten…','Looking for the song…'),'small');
      else if(match.no==='part')p(tr('Den här versionen av spelet har inte {0}.','This version of the game does not have {0}.').replace('{0}',h.partName(c.chart)),'lanNote');
      else if(match.no==='demo')p(tr('Demolåten finns inte i den här versionen av spelet.','This version of the game does not have that demo song.'),'lanNote');
      else if(match.no){p(tr('Du har inte låten här än. Lägg till den i Mina låtar, så väntar utmaningen under Kompisutmaningar.','You do not have the song here yet. Add it to My songs, and the challenge waits under Friend challenges.'),'lanNote');
        if(match.near.length){p(tr('Är det någon av dem här?','Is it one of these?'));l.push(make('div',{className:'lanRooms'},...match.near.map(r=>button(r.name,()=>{match={id:r.id,other:true};render()},'alt'))))}
        l.push(button(tr('Mina låtar','My songs'),()=>{phase='';h.songs()},'alt','duelSongs'))}
      else{if(match.other)p(tr('Din fil är inte exakt samma, så noterna kan skilja sig lite.','Your file is not exactly the same, so the notes may differ a little.'),'small');
        l.push(button(c.vs||m?tr('Spela mot {0} igen','Play {0} again').replace('{0}',name):tr('Anta utmaningen','Accept the challenge'),accept,'pk','duelPlay'))}
      const app=h.appLink(c.code);if(app)l.push(make('a',{id:'duelApp',className:'small',href:app,textContent:tr('Har du appen? Öppna utmaningen där','Do you have the app? Open the challenge there')}));
    }
    box.replaceChildren(...l);h.focus()}
  const words=c=>{const [a,b]=[c.me,c.vs],where=title(c)+', '+h.diffName(c.diff);if(!b)return tr('{0} utmanar dig i MIDI-Beat! {1}: slå {2} poäng.','{0} challenges you in MIDI-Beat! {1}: beat {2} points.').replace('{0}',a.name).replace('{1}',()=>where).replace('{2}',h.num(a.score));
    const w=winner(a,b);return 'MIDI-Beat, '+where+': '+a.name+' '+h.num(a.score)+' – '+b.name+' '+h.num(b.score)+'. '+(w<0?tr('Oavgjort!','Draw!'):tr('{0} vinner!','{0} wins!').replace('{0}',[a,b][w].name))+' '+tr('Revansch?','Rematch?')};

  /* A link that comes in: from the address of the page, from the app or pasted. It waits until the player is in the menus. */
  function take(message){const c=read(message);if(!c)return false;if(c.error){pending=null;const m=c.error==='newer'?tr('Utmaningen kommer från en nyare version av spelet. Uppdatera spelet först.','The challenge comes from a newer version of the game. Update the game first.'):tr('Länken är inte hel. Be om den igen.','The link is not complete. Ask for it again.');if(h.free())go('home',m);else pending={message:m};return true}
    const l=list();if(!l.some(x=>x.code===c.code))keep([{code:c.code,at:Date.now(),mine:{}},...l]);if(h.free()||phase)open_(c);else{pending=c;h.waiting(tr('{0} har utmanat dig. Välj styrning, så öppnas utmaningen.','{0} has challenged you. Choose your controls and the challenge opens.').replace('{0}',c.me.name))}return true}
  function open_(c){now=c;match=null;go('got');locate(c).then(m=>{if(now===c&&phase==='got'){match=m;render()}},e=>{console.warn('Challenge',e);if(now===c&&phase==='got'){match={no:'song',near:[]};render()}})}
  async function locate(c){
    if(!['auto','mine'].includes(c.chart)&&!h.hasPart(c.chart))return {no:'part'};if(c.song.demo)return h.demoName(c.song.demo)?{demo:c.song.demo}:{no:'demo'};
    const all=(await h.rows()).map(r=>({id:r.id,name:h.songName(r),file:r.name,off:Math.abs((r.dur||0)-c.song.dur)})).filter(r=>r.off<=3).sort((a,b)=>a.off-b.off);
    for(const r of all.filter(r=>r.off<=.15).slice(0,4))if(await h.hash(r.id)===c.song.hash)return {id:r.id};
    const like=all.find(r=>h.similar(r.name,c.song.name)||h.similar(r.file,c.song.name));return like?{id:like.id,other:true}:{no:'song',near:all.slice(0,5)}}
  async function accept(){
    if(busy||!match||match.no)return;busy=true;const c=now,m=match;phase='';live={c,ready:false};
    try{if(!await h.play(c,m))throw Error('not started');if(live)live.ready=true}
    catch(e){console.warn('Challenge',e);if(live){stop();from='menu';open_(c);note=tr('Utmaningen kunde inte starta på den här enheten.','The challenge could not start on this device.');render()}}finally{busy=false}
    tick()}
  function tick(){clearInterval(timer);if(!live)return;timer=setInterval(()=>{if(!live)return clearInterval(timer);const e=$('lanHud'),p=h.progress();e.hidden=p===null;if(p===null)return;const t=at(live.c.me,p),d=h.score()-t;e.textContent=live.c.me.name+'  '+h.num(t)+'  ('+(d>0?'+':d<0?'−':'±')+h.num(Math.abs(d))+')'},250)}
  function stop(){if(!live)return;live=null;clearInterval(timer);$('lanHud').hidden=$('lanRes').hidden=true;h.restore()}

  /** The end of any round. r: a side, or null when it does not count; c: how it was played, or null when it cannot be sent. */
  function finished(r,c){
    const b=$('bChallenge'),res=$('lanRes');out=null;b.hidden=true;res.hidden=true;if(live){
      $('bAutoPractice').hidden=true;      res.hidden=false;$('lanHud').hidden=true;const them=live.c.me;
      if(!r){res.className='duelView';res.replaceChildren(make('b',{className:'duelHead',textContent:tr('Rundan avslutades i förtid, så den räknas inte mot {0}.','The round was ended early, so it does not count against {0}.').replace('{0}',them.name)}));return}
      const w=winner(r,them);res.className='duelView '+(w<0?'even':w?'lost':'won');res.replaceChildren(...show([r,them]));
      if(Math.abs(c.notes-live.c.notes)>live.c.notes*.03)res.append(make('p',{className:'small',textContent:tr('Ni hade olika många noter ({0} mot {1}), så jämförelsen är inte exakt.','You had different numbers of notes ({0} and {1}), so the comparison is not exact.').replace('{0}',c.notes).replace('{1}',live.c.notes)}));
      const l=list(),x=l.find(x=>x.code===live.c.code),old=side(x?.mine?.[r.name]);if(x&&(!old||winner(r,old)===0)){x.mine={...x.mine,[r.name]:{...r,curve:undefined}};keep(l)}
      out={...live.c,notes:c.notes,me:r,vs:them};b.textContent=tr('Skicka resultatet till {0}','Send the result to {0}').replace('{0}',them.name);b.hidden=h.tv()
    }else if(r&&c&&!r.failed&&!h.tv()){out={...c,me:r,vs:null};b.textContent=tr('Utmana en kompis','Challenge a friend');b.hidden=false}}
  $('bChallenge').onclick=async()=>{const c=out;if(!c||busy)return;busy=true;try{if(!c.song.demo&&!c.song.hash)c.song.hash=await h.hash(c.song.id);if(out===c)go('send')}catch(e){console.warn('Challenge',e);$('bChallenge').textContent=tr('Låten måste först finnas sparad i Mina låtar.','The song has to be saved in My songs first.')}finally{busy=false}};
  $('bDuelBack').onclick=()=>phase==='got'&&from==='menu'&&list().length>1?go('home'):close();$('bDuels').onclick=()=>{from='menu';go('home')};
  return {take,finished,render,get live(){return !!live},get code(){return live?.c.code},
    /** Another screen is shown. Leaving the round ends the challenge; a link that waited is opened in the main menu. */
    screen(id){if(id!=='duel'&&phase)phase='';if(live?.ready&&['menu','start','lib','demo','song','les','conNext','lan','set'].includes(id))stop();
      if(id==='menu'&&pending){const x=pending;pending=null;setTimeout(()=>{if(!h.free()){pending=x;return}x.me?open_(x):go('home',x.message)},0)}},cancel:stop}
}
const css='#duel .panel{width:min(520px,100%);max-height:100%;overflow:auto;touch-action:pan-y;display:grid;gap:12px;text-align:center}#duel h2{margin:0}#duelBody{display:grid;gap:10px}#duelBody p{margin:0}.duelSong{font-weight:700;overflow-wrap:anywhere}'+
'#duelPaste,#duelLink{min-width:0;flex:1 1 200px;width:100%;box-sizing:border-box;min-height:42px;padding:4px 10px;font-size:16px;background:rgba(0,0,0,.35);color:#fff;border:1px solid rgba(255,255,255,.28);border-radius:7px;user-select:text}#duelApp{color:var(--cy,#4de8ff);padding:8px}.duelRow{text-align:left}.duelRow .duelDrop{min-width:42px}'+
'.duelView{display:grid;gap:6px;text-align:center}.duelView[hidden]{display:none!important}.duelHead{font-size:clamp(20px,4.6vmin,30px);line-height:1.15;overflow-wrap:anywhere}.duelGap{font-size:14px;opacity:.85}'+
'.duelPair{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px;align-items:stretch}.duelSide{position:relative;display:grid;gap:3px;align-content:start;padding:12px 10px 8px;border-radius:12px;background:rgba(0,0,0,.32);border:2px solid rgba(255,255,255,.16);min-width:0}.duelSide.win{border-color:#ffd25a;background:rgba(255,210,90,.13)}'+
'.duelCrown{position:absolute;top:-9px;left:50%;transform:translateX(-50%);padding:1px 12px;border-radius:99px;background:#ffd25a;color:#241a00;font-style:normal;font-weight:800;font-size:12px;line-height:18px;white-space:nowrap}.duelName{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.duelScore{font-size:24px;line-height:1.1;font-variant-numeric:tabular-nums}.duelFail{font-size:12px;color:#ff9a9a}'+
'.duelSide dl{display:grid;grid-template-columns:minmax(0,1fr) auto;gap:1px 8px;margin:4px 0 0;font-size:13px;text-align:left}.duelSide dt{opacity:.75;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.duelSide dd{margin:0;text-align:right;font-weight:700;font-variant-numeric:tabular-nums}'+
  /* The cards say it all: not the own numbers once more. Low screens: two facts a row, so both cards are seen whole. */
  '#lanRes:not([hidden])~#resStats{display:none}@media(orientation:landscape) and (max-height:540px){.duelSide{padding:10px 8px 6px;gap:1px}.duelSide dl{grid-template-columns:minmax(0,1fr) auto minmax(0,1fr) auto;gap:1px 6px;font-size:11.5px}#lanRes .duelScore{font-size:18px}}';
/** The screen, put in the page before the menus are measured. */
function mount(before){const s=document.createElement('style');s.textContent=css;document.head.append(s);const e=document.createElement('div');e.id='duel';e.className='scr';e.innerHTML='<div class="panel" translate="no"><h2 id="duelT"></h2><div id="duelBody" aria-live="polite"></div><button class="alt" id="bDuelBack" type="button">Tillbaka</button></div>';before.before(e)}
root.BBDuel={side,winner,view,curve,at,encode,read,link,base,create,mount,DIFFS,APP};
if(typeof module!=='undefined'&&module.exports)module.exports=root.BBDuel;
})(typeof window!=='undefined'?window:globalThis);
