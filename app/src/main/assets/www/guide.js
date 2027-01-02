/* Animated step-by-step guides: how to get going with each way to play. SPDX-License-Identifier: MIT
   Everything is drawn here on one small canvas, and only while a guide is open. */
(()=>{
'use strict';
const W=640,H=340,LANE=['#ff5b5b','#ffd23f','#3ee0d0','#a77bff'],CY='#4de8ff',INK='#f4f2ff',OK='#63f0a0',BODY='#2b2f45',EDGE='#565d80';
const en=()=>document.documentElement.lang==='en',L=(sv,e)=>en()?e:sv;
const clamp=(x,a=0,b=1)=>Math.max(a,Math.min(b,x)),ease=(a,b,t)=>{const x=clamp((t-a)/(b-a));return x*x*(3-2*x)},mix=(a,b,k)=>a+(b-a)*k;
/* 0 to 1 and back: a press that starts at a and lasts d seconds. */
const press=(t,a,d=.5)=>t<a||t>a+d?0:Math.sin(Math.PI*clamp((t-a)/d))**.7;
const names=()=>[L('Bas','Kick'),L('Virvel','Snare'),'Hi-hat',L('Toms','Toms')];
let g,font='system-ui';
/* ---------- the drawing kit ---------- */
const K={W,H,LANE,CY,INK,OK,L,ease,mix,clamp,press,names,get g(){return g},
 box(x,y,w,h,r,fill,line,lw=2){g.beginPath();g.roundRect?g.roundRect(x,y,w,h,r):round(x,y,w,h,r);if(fill){g.fillStyle=fill;g.fill()}if(line){g.strokeStyle=line;g.lineWidth=lw;g.stroke()}},
 dot(x,y,r,fill,line,lw=2){g.beginPath();g.arc(x,y,Math.max(0,r),0,7);if(fill){g.fillStyle=fill;g.fill()}if(line){g.strokeStyle=line;g.lineWidth=lw;g.stroke()}},
 line(p,color,w=3){g.beginPath();p.forEach(([x,y],i)=>i?g.lineTo(x,y):g.moveTo(x,y));g.strokeStyle=color;g.lineWidth=w;g.lineCap=g.lineJoin='round';g.stroke()},
 text(s,x,y,size=16,color=INK,align='center',weight=700){g.font=weight+' '+size+'px '+font;g.textAlign=align;g.textBaseline='middle';g.fillStyle=color;g.fillText(s,x,y)},
 /* Text that never runs outside its room. */
 fit(s,x,y,room,size=16,color=INK,align='center'){g.font='700 '+size+'px '+font;const w=g.measureText(s).width;K.text(s,x,y,w>room?size*room/w:size,color,align)},
 alpha(a,f){const o=g.globalAlpha;g.globalAlpha=o*clamp(a);f();g.globalAlpha=o},
 at(x,y,angle,scale,f){g.save();g.translate(x,y);g.rotate(angle);g.scale(scale,scale);f();g.restore()},
 ring(x,y,t,a,color=CY,size=46){const k=(t-a)/.55;if(k>0&&k<1)K.alpha(1-k,()=>K.dot(x,y,8+size*k,null,color,4))},
 tick(x,y,k,s=1){if(k<=0)return;K.dot(x,y,17*s*Math.min(1,k*1.25),OK);if(k>.5)K.line([[x-7*s,y],[x-2*s,y+6*s],[x+8*s,y-7*s]],'#08281a',4*s)},
 cross(x,y,s=1){K.dot(x,y,15*s,'#ff5b6e');K.line([[x-5*s,y-5*s],[x+5*s,y+5*s]],'#fff',4*s);K.line([[x+5*s,y-5*s],[x-5*s,y+5*s]],'#fff',4*s)},
 tag(s,x,y,color=CY){g.font='700 15px '+font;const w=g.measureText(s).width+24;K.box(x-w/2,y-14,w,28,14,'#151131',color,2);K.text(s,x,y+1,15,color)},
 /* An arrow that points at (x,y) and says: press here. k: 0 waiting, 1 pressing. */
 arrow(x,y,k=0,{turn=0}={}){K.at(x,y+4+(1-k)*20,turn,1,()=>{const P=[[0,0],[25,27],[11,27],[11,62],[-11,62],[-11,27],[-25,27]];g.beginPath();P.forEach(([a,b],i)=>i?g.lineTo(a,b):g.moveTo(a,b));g.closePath();g.lineJoin='round';
  g.strokeStyle='#0c0a26';g.lineWidth=13;g.stroke();g.strokeStyle=g.fillStyle=k>.45?CY:'#fff';g.lineWidth=6;g.stroke();g.fill()})},
 cable(x0,y0,x1,y1,sag=60,color='#8c93b8'){g.beginPath();g.moveTo(x0,y0);g.bezierCurveTo(x0,y0+sag,x1,y1+sag,x1,y1);g.lineCap='round';g.strokeStyle='#10122a';g.lineWidth=9;g.stroke();g.strokeStyle=color;g.lineWidth=5;g.stroke()},
 /* USB plug with its tip at (x,y). */
 plug(x,y,angle=0){K.at(x,y,angle,1,()=>{K.box(-7,0,14,13,2,'#cfd5ea','#8a91b0',1.5);K.box(-11,12,22,26,5,'#3b4060','#767ea6',2);K.line([[0,20],[0,30]],CY,2)})},
 phone(x,y,w,h,screen){K.box(x-w/2-9,y-h/2-9,w+18,h+18,18,'#11132a','#6d76a5',3);g.save();g.beginPath();g.rect(x-w/2,y-h/2,w,h);g.clip();K.box(x-w/2,y-h/2,w,h,0,'#120c33');screen?.(x-w/2,y-h/2,w,h);g.restore()},
 laptop(x,y,w,screen){const h=w*.6;K.phone(x,y-h*.12,w,h,screen);K.box(x-w*.62,y+h*.46,w*1.24,13,6,'#6d76a5')},
 /* Pad controller: eight pads, the four of the game below. lit: how bright pad 1-4 is, 0-1. */
 pads(x,y,w,{lit=[],numbers=true,on=true}={}){const h=w*.66,s=w*.195,gap=w*.027,x0=x-w/2+(w-4*s-3*gap)/2;K.box(x-w/2,y-h/2,w,h,14,BODY,EDGE,3);
  for(let i=0;i<3;i++)K.dot(x-w*.38+i*w*.11,y-h*.36,w*.03,'#14162b',EDGE,2);K.box(x+w*.12,y-h*.43,w*.3,h*.15,4,on?'#0d3a4a':'#14162b',EDGE,1.5);if(on)K.text('USB',x+w*.27,y-h*.355,w*.05,CY);
  for(let r=0;r<2;r++)for(let i=0;i<4;i++){const px=x0+i*(s+gap),py=y-h*.235+r*(s*.9+gap),v=r?lit[i]||0:0,c=LANE[i];K.box(px,py+v*2,s,s*.9,7,r?'#1a1c35':'#22253f',r?c:EDGE,r?2.5:1.5);
   if(v)K.alpha(v,()=>{g.shadowColor=c;g.shadowBlur=18;K.box(px,py+2,s,s*.9,7,c);g.shadowBlur=0});if(r&&numbers)K.text(i+1,px+s/2,py+s*.46+v*2,s*.42,v>.4?'#14122c':c)}
  return i=>[x0+i*(s+gap)+s/2,y-h*.235+s*.9+gap+s*.45]},
 /* The four lanes as in the game. t runs in beats; notes: [lane, beat]. Returns where the pads are. */
 lanes(x,y,w,h,t,{notes=[],lit=[],far=1,label=false,line=.80,speed=.42}={}){const cx=x+w/2,bw=w*.86,tw=w*.34,top=y+h*.06,hit=y+h*line;
  const px=(l,q)=>cx+(l-2)*mix(tw,bw,q)/4,py=q=>mix(top,hit,q);
  g.beginPath();g.moveTo(px(0,0),py(0));g.lineTo(px(4,0),py(0));g.lineTo(px(4,1.24),py(1.24));g.lineTo(px(0,1.24),py(1.24));g.closePath();g.fillStyle='#1b1546';g.fill();
  for(let i=0;i<4;i++){const v=lit[i]||0;K.alpha(.10+v*.4,()=>{g.beginPath();g.moveTo(px(i,0),py(0));g.lineTo(px(i+1,0),py(0));g.lineTo(px(i+1,1.24),py(1.24));g.lineTo(px(i,1.24),py(1.24));g.closePath();g.fillStyle=LANE[i];g.fill()})}
  for(let i=0;i<5;i++)K.line([[px(i,0),py(0)],[px(i,1.24),py(1.24)]],'rgba(255,255,255,.22)',1.5);
  const r=bw/4*.34;for(let i=0;i<4;i++){const v=lit[i]||0;K.box(px(i+.5,1)-r,hit-r*.62+v*2,r*2,r*1.24,7,v>.05?LANE[i]:'#151131',LANE[i],3);if(label)K.fit(names()[i],px(i+.5,1.1),hit-r*1.05,bw/4-4,14,'#fff')}
  for(const [l,b,say] of notes){const q=1-(b-t)*speed;if(q<0||q>1.02)continue;const s=mix(tw,bw,q)/4*.33,yy=py(q*q*.35+q*.65);K.alpha(Math.min(1,q*6),()=>{K.box(px(l+.5,q*q*.35+q*.65)-s,yy-s*.55,s*2,s*1.1,s*.35,LANE[l],'#fff',2);if(say)K.text(say,px(l+.5,q*q*.35+q*.65),yy+1,s*.95,'#14122c','center',800)})}
  return {pad:i=>[px(i+.5,1),hit],hit}},
 praise(s,x,y,t,a,color=OK){const k=(t-a)/.8;if(k>0&&k<1)K.alpha(k<.6?1:(1-k)/.4,()=>K.text(s,x,y-14*k,22*Math.min(1,.7+k*2),color,'center',800))},
 /* A menu of the game in miniature. press: which row is being pressed, how hard. */
 menu(x,y,w,h,title,rows,pick=-1,k=0){K.fit(title,x+w/2,y+h*.13,w*.9,h*.1,INK);const rh=Math.min(h*.19,(h*.76)/rows.length-5);let out=[x,y];
  rows.forEach((s,i)=>{const yy=y+h*.25+i*(rh+5),on=i===pick,q=on?k*2:0;K.box(x+w*.08+q,yy+q*.5,w*.84-q*2,rh-q,7,on&&k>.15?CY:'#241d55',on?CY:'#4a4390',on?3:1.5);K.fit(s,x+w/2,yy+rh/2+1,w*.78,rh*.46,on&&k>.15?'#0c0a26':INK);if(on)out=[x+w/2,yy+rh/2]});return out},
 /* Gamepad. lit: how hard each of the four chosen buttons is pressed: left and right on the cross, X and B. */
 gamepad(x,y,s,{lit=[],numbers=false}={}){const spot=[[-82,-4],[-46,-4],[46,-4],[82,-4]];K.at(x,y,0,s,()=>{
   K.box(-88,-58,52,20,9,'#1d2036',EDGE,2.5);K.box(36,-58,52,20,9,'#1d2036',EDGE,2.5);
   g.beginPath();g.moveTo(-70,-46);g.bezierCurveTo(-128,-46,-142,40,-132,78);g.bezierCurveTo(-124,104,-96,96,-76,62);g.bezierCurveTo(-62,42,62,42,76,62);g.bezierCurveTo(96,96,124,104,132,78);g.bezierCurveTo(142,40,128,-46,70,-46);g.closePath();g.fillStyle=BODY;g.fill();g.strokeStyle=EDGE;g.lineWidth=3;g.stroke();
   K.box(-73,-31,18,54,5,'#14162b');K.box(-91,-13,54,18,5,'#14162b');for(const [dx,dy] of [[64,-22],[64,14],[46,-4],[82,-4]])K.dot(dx,dy,11,'#14162b',EDGE,2);
   K.dot(-34,36,17,'#1d2036',EDGE,3);K.dot(34,36,17,'#1d2036',EDGE,3);K.box(-9,-24,18,8,4,'#14162b');
   spot.forEach(([a,b],i)=>{const v=lit[i]||0;if(numbers||v){K.dot(a,b,11-v*1.5,v>.1?LANE[i]:'#14162b',LANE[i],3);K.text(i+1,a,b+1,13,v>.1?'#14122c':LANE[i])}})});
  return i=>[x+spot[i][0]*s,y+spot[i][1]*s]},
 keys(x,y,list,lit=[],s=46){const x0=x-(list.length*(s+8)-8)/2;list.forEach((c,i)=>{const v=lit[i]||0;K.box(x0+i*(s+8),y-s/2+4,s,s,9,'#0c0e20');K.box(x0+i*(s+8),y-s/2+v*4,s,s-3,9,v>.1?LANE[i]:BODY,LANE[i],2.5);K.text(c,x0+i*(s+8)+s/2,y+v*4,s*.42,v>.1?'#14122c':INK)});return i=>[x0+i*(s+8)+s/2,y]},
 waves(x,y,t,dir=1,color=CY){for(let i=0;i<3;i++){const k=(t*.8+i/3)%1;K.alpha(Math.sin(Math.PI*k),()=>{g.beginPath();g.arc(x,y,12+k*42,dir>0?-.7:Math.PI-.7,dir>0?.7:Math.PI+.7);g.strokeStyle=color;g.lineWidth=4;g.stroke()})}},
 /* Strokes at the given beats as light, for lanes and pads together. */
 glow(t,notes,d=.45){const v=[0,0,0,0];for(const [l,b] of notes)if(t>=b&&t<b+d)v[l]=Math.max(v[l],1-(t-b)/d);return v}
};
function round(x,y,w,h,r){r=Math.min(r,w/2,h/2);g.moveTo(x+r,y);g.arcTo(x+w,y,x+w,y+h,r);g.arcTo(x+w,y+h,x,y+h,r);g.arcTo(x,y+h,x,y,r);g.arcTo(x,y,x+w,y,r);g.closePath()}
/* ---------- steps that several guides share ---------- */
const DEMO=[[0,1],[2,1.75],[1,2.5],[2,3.25],[0,4],[3,4.75]];
const tune=(t,a=.3)=>(t-a)*1.05;
const start={d:6.5,t:()=>L('Välj en låt och kör','Pick a song and go'),b:()=>L('Tryck på Demo, Mycket lätt och Spela.','Press Demo, Very easy and Play.'),s:()=>L('Tryck på Demo, välj en låt och svårigheten Mycket lätt. Tryck sedan på Spela.','Press Demo, choose a song and the difficulty Very easy. Then press Play.'),
 draw(t){const k=t<2.1?0:t<4.2?1:2,a=[1.2,3.2,5.2][k],q=press(t,a,.6);let p;
  K.phone(320,160,430,230,(x,y,w,h)=>{const M=[[L('Vad vill du spela?','What do you want to play?'),[L('Mina låtar','My songs'),'Demo',L('Övningsbanor','Lessons')],1],[L('Svårighet','Difficulty'),[L('Mycket lätt','Very easy'),L('Lätt','Easy'),L('Mellan','Medium')],0],[L('Redo?','Ready?'),[L('Spela','Play')],0]][k];p=K.menu(x,y,w,h,M[0],M[1],M[2],q)});
  K.ring(p[0]+104,p[1],t,a+.3,'#fff',30);K.arrow(p[0]+104,p[1]+4,q,{turn:-.25})}};
const timing={d:6.4,t:()=>L('Känns det fel i tid?','Does the timing feel off?'),b:()=>L('Tryck på Kalibrera timing i menyn och slå i takt.','Press Calibrate timing in the menu and tap to the beat.'),s:()=>L('Tryck på Kalibrera timing i huvudmenyn och slå i takt. Då lär sig spelet hur snabb din utrustning är. Mer hjälp finns under Hjälp i huvudmenyn.','Press Calibrate timing in the main menu and tap to the beat. The game then learns how fast your equipment is. There is more under Help in the main menu.'),
 draw(t){const b=t/.8,f=b%1,n=Math.floor(b),hit=press(f*.8,0,.3),off=Math.max(0,34-n*9);K.box(90,120,460,70,18,'#151131',EDGE,2);K.line([[120,155],[520,155]],'#4a4390',4);K.line([[320,128],[320,182]],CY,5);
  const x=320+off;K.alpha(1-f*.6,()=>K.dot(x,155,16,off?'#ffd23f':OK));K.text(off?L('lite sent','a little late'):L('precis!','spot on!'),320,92,24,off?'#ffd23f':OK);for(let i=0;i<8;i++)K.dot(236+i*24,222,i<=n?8:5,i<=n?CY:'#4a4390');K.arrow(x+4,196,hit)}};
/* ---------- the guides ---------- */
const guides={
touch:{title:()=>L('Spela på skärmen','Play on the screen'),go:'stVirt',steps:[
 {d:5.5,t:()=>L('Du behöver bara skärmen','All you need is the screen'),b:()=>L('Håll telefonen på bredden med tummarna fria.','Hold the phone sideways with your thumbs free.'),s:()=>L('Håll telefonen på bredden med tummarna fria, eller lägg den på ett bord. Det går att spela i stående läge också.','Hold the phone sideways with your thumbs free, or lay it on a table. Upright works too.'),
  draw(t){const r=ease(.6,1.8,t),w=mix(120,330,r),h=mix(230,180,r);K.phone(320,160,w,h,(x,y,a,b)=>K.lanes(x,y,a,b,0,{lit:K.glow(t,[[0,2.6],[3,3.1],[1,3.6],[2,4.1]],.5)}));
   const k=ease(1.9,2.5,t);K.alpha(k,()=>{K.arrow(215,225,press(t,2.5,.5)+press(t,3.5,.5),{turn:.5});K.arrow(425,225,press(t,3,.5)+press(t,4,.5),{turn:-.5})})}},
 {d:6,t:()=>L('Fyra pads, fyra ljud','Four pads, four sounds'),b:()=>L('En pad för varje färg, med varsitt ljud.','One pad for each colour, each with its own sound.'),s:()=>L('Längst ner finns en pad för varje färg: bastrumma, virvel, hi-hat och toms. Varje pad har sitt eget ljud.','At the bottom there is one pad for each colour: kick, snare, hi-hat and toms. Each pad has a sound of its own.'),
  draw(t){const hits=[[0,.8],[1,2],[2,3.2],[3,4.4]];K.phone(320,155,470,262,(x,y,w,h)=>{const o=K.lanes(x,y,w,h,0,{lit:K.glow(t,hits,.9),label:true,line:.70});this.p=o.pad});const i=clamp(Math.floor((t-.5)/1.2),0,3),p=this.p(i),n=this.p(Math.min(3,i+1)),m=ease(hits[i][1]+.55,hits[i][1]+1.1,t);
   for(const [l,b] of hits){const q=this.p(l);K.ring(q[0],q[1],t,b,LANE[l],56);K.praise('♪',q[0]+34,q[1]-36,t,b,LANE[l])}K.arrow(mix(p[0],n[0],m),p[1]+6,press(t,hits[i][1]-.2,.5))}},
 {d:6,t:()=>L('Vänta på noten','Wait for the note'),b:()=>L('Slå först när noten når raden med pads.','Hit only when the note reaches the row of pads.'),s:()=>L('Noterna kommer mot dig i takt med musiken. Slå inte när noten är långt borta. Vänta tills den når raden med pads.','The notes come towards you in time with the music. Do not hit while the note is far away. Wait until it reaches the row of pads.'),
  draw(t){const n=[[1,2.4],[1,5]],b=t;K.phone(320,160,430,250,(x,y,w,h)=>{this.o=K.lanes(x,y,w,h,b,{notes:n,lit:K.glow(b,n)})});const p=this.o.pad(1);if(t<1.9){K.cross(p[0]-64,p[1]);K.tag(L('vänta …','wait …'),p[0]-64,p[1]-34,'#ff8a98')}
   for(const [,a] of n){K.ring(p[0],p[1],t,a,LANE[1],60);K.praise('PERFECT',p[0],p[1]-44,t,a)}K.arrow(p[0]+4,p[1]+6,press(t,2.15,.5)+press(t,4.75,.5))}},
 {d:6.5,t:()=>L('Tryck på samma färg','Press the same colour'),b:()=>L('Gul not, gul pad. Två noter, två tummar.','Yellow note, yellow pad. Two notes, two thumbs.'),s:()=>L('Gul not: tryck på den gula padden. Röd not: den röda. Kommer två på samma gång trycker du med båda tummarna.','Yellow note: press the yellow pad. Red note: the red one. When two come at once, press with both thumbs.'),
  draw(t){const n=[[1,1.2],[0,2.5],[3,3.8],[0,5.1],[2,5.1]];K.phone(320,160,430,250,(x,y,w,h)=>{this.o=K.lanes(x,y,w,h,t,{notes:n,lit:K.glow(t,n)})});const P=this.o.pad;for(const [l,a] of n){const p=P(l);K.ring(p[0],p[1],t,a,LANE[l],50)}K.praise(L('TVÅ PÅ EN GÅNG','TWO AT ONCE'),320,110,t,5.1,CY);
   const a=ease(1.6,2.2,t),c=ease(4.2,4.8,t),l=mix(P(1)[0],P(0)[0],a),r=mix(P(3)[0],P(2)[0],c);K.arrow(l-4,P(0)[1]+6,press(t,.95,.5)+press(t,2.25,.5)+press(t,4.85,.5),{turn:.35});K.arrow(r+4,P(0)[1]+6,press(t,3.55,.5)+press(t,4.85,.5),{turn:-.35})}},
 start,timing]},
pad:{title:()=>L('Spela med handkontroll eller tangentbord','Play with a gamepad or keyboard'),go:'stKey',steps:[
 {d:6,t:()=>L('Anslut handkontrollen','Connect the gamepad'),b:()=>L('Med USB-kabel eller Bluetooth. Tryck sedan på en knapp.','By USB cable or Bluetooth. Then press a button.'),s:()=>L('Med sladd: sätt USB-kabeln i telefonen eller datorn. Trådlöst: para ihop den i enhetens Bluetooth-inställningar. Tryck sedan på en knapp så att spelet hittar den.','By cable: plug the USB cable into the phone or computer. Wireless: pair it in the Bluetooth settings of your device. Then press a button so that the game finds it.'),
  draw(t){const k=ease(.5,1.5,t),air=t>3.2,z=ease(3,3.4,t);K.phone(500,150,190,120,(x,y,w,h)=>{K.fit(t>1.6&&!air||t>4.6?L('Hittad!','Found!'):'…',x+w/2,y+h/2,w*.8,24,OK)});K.alpha(1-z,()=>{const x=mix(330,394,k);K.cable(172,122,x-36,150,-85);K.plug(x,150,Math.PI/2)});K.ring(394,150,t,1.5);
   K.alpha(z,()=>{K.waves(318,140,t);K.text('Bluetooth',350,214,18,CY)});K.gamepad(170,165,1,{lit:[0,0,0,press(t,4.1,.5)]});if(t>1.6&&!air||t>4.6)K.tick(600,92,ease(0,.4,air?t-4.6:t-1.6));if(air)K.arrow(255,166,press(t,4.1,.5),{turn:-.2})}},
 {d:4.8,t:()=>L('Välj Gamepad','Choose Gamepad'),s:()=>L('På frågan ”Hur vill du spela?” trycker du på Gamepad. Samma val gäller för datorns tangenter.','When asked “How do you want to play?”, press Gamepad. The same choice is used for the keys of a computer.'),
  draw(t){const q=press(t,1.9,.6);let p;K.phone(320,160,430,230,(x,y,w,h)=>{p=K.menu(x,y,w,h,L('Hur vill du spela?','How do you want to play?'),[L('Virtuellt','Virtual'),'Gamepad','MIDI'],1,t>2.2&&t<4.4?1:q)});K.ring(p[0]+84,p[1],t,2.2,'#fff',30);K.arrow(p[0]+84,p[1]+4,q,{turn:-.25})}},
 {d:7,t:()=>L('Välj dina fyra knappar','Choose your four buttons'),b:()=>L('Tryck på en knapp för varje pad och sedan på Spara.','Press one button for each pad, then Save.'),s:()=>L('Spelet ber om pad 1, 2, 3 och 4. Tryck på den knapp du vill ha för varje pad. Här används vänster, höger, X och B. Tryck sedan på Spara.','The game asks for pad 1, 2, 3 and 4. Press the button you want for each pad. Here we use left, right, X and B. Then press Save.'),
  draw(t){const at=[1,2.2,3.4,4.6],n=at.filter(a=>t>a+.2).length,lit=at.map(a=>press(t,a,.55));K.box(40,24,560,92,16,'#151131',EDGE,2);K.fit(n<4?L('Tryck en knapp för pad ','Press a button for pad ')+(n+1):L('Klart! Tryck på Spara','Done! Press Save'),320,50,520,22,n<4?LANE[n]:OK);
   ['←','→','X','B'].forEach((c,i)=>{const x=146+i*116;K.box(x-46,70,92,36,9,'#1d1845',LANE[i],i===n?4:2);K.text(i<n?(i+1)+'  '+c:String(i+1),x,89,18,i<n?INK:LANE[i])});const P=K.gamepad(320,218,1.15,{lit,numbers:true});at.forEach((a,i)=>K.ring(...P(i),t,a+.2,LANE[i]));const i=clamp(at.findIndex(a=>t<a+.8),0,3),j=t>5.4?3:i,f=P(Math.max(0,j-1)),p=P(j),m=ease(at[j]-.4,at[j]-.05,t);K.arrow(mix(f[0],p[0],j?m:1),p[1]+4,lit[j])}},
 {d:6.5,t:()=>L('Varje knapp är en färg','Each button is a colour'),b:()=>L('Tryck när noten når raden med pads.','Press when the note reaches the row of pads.'),s:()=>L('Knappen för pad 1 spelar den röda banan, pad 2 den gula, pad 3 den turkosa och pad 4 den lila. Tryck när noten når raden.','The button for pad 1 plays the red lane, pad 2 the yellow, pad 3 the turquoise and pad 4 the purple. Press when the note reaches the row.'),
  draw(t){const b=tune(t),lit=K.glow(b,DEMO);K.phone(440,160,330,240,(x,y,w,h)=>{this.o=K.lanes(x,y,w,h,b,{notes:DEMO,lit})});K.gamepad(140,170,.85,{lit,numbers:true});for(const [l,a] of DEMO){const p=this.o.pad(l);K.ring(p[0],p[1],b,a,LANE[l],40);if(b>a&&b<a+.5)K.praise('PERFECT',440,314,b,a)}}},
 {d:6,t:()=>L('På dator: vanliga tangenter','On a computer: ordinary keys'),b:()=>L('Ingen handkontroll? Använd D, F, J och K.','No gamepad? Use D, F, J and K.'),s:()=>L('Har du ingen handkontroll? Lägg fingrarna på D, F, J och K. De är förvalda och går att byta på samma sida.','No gamepad? Put your fingers on D, F, J and K. They are the standard keys and can be changed on the same page.'),
  draw(t){const b=tune(t),lit=K.glow(b,DEMO);K.laptop(320,112,300,(x,y,w,h)=>K.lanes(x,y,w,h,b,{notes:DEMO,lit}));const P=K.keys(320,268,['D','F','J','K'],lit,58);for(const [l,a] of DEMO)K.ring(...P(l),b,a,LANE[l],40)}},
 start,timing]},
midi:{title:()=>L('Spela med trumpads (MIDI)','Play with a pad controller (MIDI)'),go:'stMidi',steps:[
 {d:5.5,t:()=>L('Det här behöver du','What you need'),b:()=>L('En trumpad med USB, en kabel och telefonen eller datorn.','Pads with USB, a cable and your phone or computer.'),s:()=>L('En trumpad eller ett klaviatur med USB, en USB-kabel och telefonen eller datorn. Har telefonen USB-C och kabeln stor kontakt behövs en OTG-adapter.','A pad controller or keyboard with USB, a USB cable and the phone or computer. If the phone has USB-C and the cable has the large plug, you need an OTG adapter.'),
  draw(t){const a=i=>ease(.2+i*.7,.7+i*.7,t),u=i=>(1-a(i))*24;K.alpha(a(0),()=>{K.pads(125,150+u(0),190,{on:false});K.text(L('Trumpad','Pad controller'),125,245,17)});K.alpha(a(1),()=>{const y=u(1);K.cable(270,160+y,370,160+y,70);K.plug(270,122+y);K.plug(370,122+y);K.text(L('USB-kabel','USB cable'),320,245,17)});K.alpha(a(2),()=>{K.phone(520,150+u(2),170,104,(x,y,w,h)=>K.lanes(x,y,w,h,0));K.text(L('Mobil eller dator','Phone or computer'),520,245,17)});
   K.alpha(a(3),()=>{K.box(222,272,196,46,12,'#151131','#ffd23f',2);K.fit(L('Ibland: OTG-adapter','Sometimes: OTG adapter'),320,296,180,16,'#ffd23f')});K.text('+',225,150,34,CY);K.text('+',417,150,34,CY)}},
 {d:6,t:()=>L('Koppla ihop dem','Plug them together'),s:()=>L('Sätt ena änden i trumpaden och andra änden i telefonen eller datorn. Padden ska tända sina lampor. Händer inget: prova en annan kabel, för en del kablar kan bara ladda.','Plug one end into the pad controller and the other into the phone or computer. Its lights should come on. If nothing happens, try another cable: some can only charge.'),
  draw(t){const a=ease(.5,1.4,t),b=ease(2.1,3,t),on=t>3.1;const x0=mix(215,160,a),y0=mix(74,107,a),x1=mix(400,500,b),y1=mix(66,100,b);K.cable(x0,y0-32,x1,y1-32,-44);K.plug(x0,y0,Math.PI);K.plug(x1,y1,Math.PI);K.pads(160,190,270,{on,lit:on?[0,1,2,3].map(i=>press(t,3.2+i*.18,.6)):[]});K.phone(500,175,210,140,(x,y,w,h)=>{if(on)K.lanes(x,y,w,h,0);else K.text('…',x+w/2,y+h/2,26,'#7d86b8')});K.ring(160,104,t,1.4);K.ring(500,98,t,3);if(on)K.tick(330,200,ease(3.3,3.8,t),1.5)}},
 {d:5.5,t:()=>L('Välj MIDI och tillåt','Choose MIDI and allow it'),b:()=>L('Tryck på MIDI. Svara Tillåt om du får en fråga.','Press MIDI. Answer Allow if you are asked.'),s:()=>L('Tryck på MIDI i spelet. Kommer det upp en fråga om MIDI-enheter svarar du Tillåt, annars hör spelet inte din pad.','Press MIDI in the game. If you are asked about MIDI devices, answer Allow. Otherwise the game cannot hear your pads.'),
  draw(t){const q=press(t,1.1,.6),ask=ease(1.8,2.2,t)*(1-ease(4.1,4.4,t)),q2=press(t,3.5,.6);let p;K.phone(320,160,430,230,(x,y,w,h)=>{p=K.menu(x,y,w,h,L('Hur vill du spela?','How do you want to play?'),[L('Virtuellt','Virtual'),'Gamepad','MIDI'],2,t>1.4?1:q)});
   K.alpha(ask,()=>{K.box(150,62,250,112,12,'#f4f5fb','#c3c8dc',2);K.fit(L('Vill använda dina MIDI-enheter','Wants to use your MIDI devices'),275,92,226,16,'#22264a');K.box(165,122,104,34,17,'#e3e6f2');K.fit(L('Blockera','Block'),217,140,90,15,'#4a5078');K.box(281,122,104,34,17,q2>.2?'#63f0a0':'#3b6cff');K.fit(L('Tillåt','Allow'),333,140,90,15,'#fff')});
   K.ring(p[0]+84,p[1],t,1.4,'#fff',30);K.ring(338,139,t,3.8,'#fff',30);const m=ease(2.1,2.9,t);K.arrow(mix(p[0]+84,338,m),mix(p[1]+6,146,m),q+q2,{turn:-.25});if(t>4.5)K.tick(320,110,ease(4.5,4.9,t),2)}},
 {d:7.5,t:()=>L('Lär spelet dina pads','Teach the game your pads'),b:()=>L('Slå på pad 1, 2, 3 och 4 när spelet ber om dem.','Hit pad 1, 2, 3 and 4 when the game asks for them.'),s:()=>L('Spelet säger: slå på pad 1. Slå på den pad du vill ha, sedan nummer 2, 3 och 4, från vänster till höger. Tryck på Klar.','The game says: hit pad 1. Hit the pad you want, then number 2, 3 and 4, from left to right. Press Done.'),
  draw(t){const at=[1.1,2.5,3.9,5.3],n=at.filter(a=>t>a+.2).length,lit=at.map(a=>press(t,a,.6));K.phone(480,150,250,190,(x,y,w,h)=>{K.fit(n<4?L('Slå på pad ','Hit pad ')+(n+1):L('Klart!','Done!'),x+w/2,y+46,w*.9,30,n<4?LANE[n]:OK);for(let i=0;i<4;i++){const xx=x+16+i*56;K.box(xx,y+88,50,62,9,'#1d1845',LANE[i],i===n?4:2);K.text(i+1,xx+25,y+108,20,LANE[i]);if(i<n)K.tick(xx+25,y+132,1,.6)}});
   const P=K.pads(180,160,300,{lit});at.forEach((a,i)=>K.ring(...P(i),t,a+.25,LANE[i]));const j=Math.min(3,at.findIndex(a=>t<a+.9)<0?3:at.findIndex(a=>t<a+.9)),f=P(Math.max(0,j-1)),p=P(j),m=ease(at[j]-.5,at[j]-.05,t);K.arrow(mix(f[0],p[0],j?m:1),p[1]+4,lit[j])}},
 {d:6.5,t:()=>L('Varje pad är en färg','Each pad is a colour'),b:()=>L('Slå när noten når raden med pads.','Hit when the note reaches the row of pads.'),s:()=>L('Pad 1 spelar den röda banan, 2 den gula, 3 den turkosa och 4 den lila. Slå när noten når raden. Hårda och mjuka slag räknas lika.','Pad 1 plays the red lane, 2 the yellow, 3 the turquoise and 4 the purple. Hit when the note reaches the row. Hard and soft hits count the same.'),
  draw(t){const b=tune(t),lit=K.glow(b,DEMO);K.phone(460,160,310,240,(x,y,w,h)=>{this.o=K.lanes(x,y,w,h,b,{notes:DEMO,lit})});const P=K.pads(150,165,250,{lit});const k=DEMO.findIndex(n=>b<n[1]+.35),j=k<0?DEMO.length-1:k,n=DEMO[j],o=DEMO[Math.max(0,j-1)],f=P(o[0]),p=P(n[0]),m=ease(n[1]-.38,n[1]-.08,b);
   for(const [l,a] of DEMO){K.ring(...this.o.pad(l),b,a,LANE[l],40);K.ring(...P(l),b,a,LANE[l],40);if(b>a&&b<a+.6)K.praise('PERFECT',460,314,b,a)}K.arrow(mix(f[0],p[0],j?m:1),p[1]+4,press(b,n[1]-.2,.45))}},
 {d:6.5,t:()=>L('Händer inget när du slår?','Nothing happens when you hit?'),b:()=>L('Sätt i kabeln igen, välj läget Note och sök igen.','Replug the cable, choose Note mode and detect again.'),s:()=>L('1. Dra ur och sätt i kabeln igen. 2. Ställ padden i läget Note, inte CC. 3. Stäng andra musikprogram. 4. Tryck på Sök efter enhet igen under Pads & inställningar.','1. Unplug the cable and plug it in again. 2. Set the pads to Note mode, not CC. 3. Close other music programs. 4. Press Detect device again under Pads & settings.'),
  draw(t){const s=Math.min(3,Math.floor(t/1.55)),u=t-s*1.55;for(let i=0;i<4;i++){const x=95+i*150,on=i===s;K.box(x-66,70,132,170,16,on?'#241d55':'#151131',on?CY:'#3a3470',on?4:2);K.dot(x,70,16,on?CY:'#3a3470');K.text(i+1,x,71,17,on?'#0c0a26':INK);if(i<s)K.tick(x+54,226,1,.7)}
   const k=s===0?Math.sin(Math.PI*clamp(u/1.2)):0;K.box(66,178,58,30,7,BODY,EDGE,2);K.plug(95,178-k*26-0,Math.PI);K.box(196,118,98,34,9,s===1&&u>.6||s>1?OK:'#14162b',EDGE,2);K.text('NOTE',245,136,18,s===1&&u>.6||s>1?'#08281a':INK);K.box(196,164,98,34,9,'#14162b',EDGE,2);K.text('CC',245,182,18,'#7d86b8');
   K.box(350,124,90,66,8,'#22253f',EDGE,2);K.text('♫',395,160,28,'#a77bff');if(s>2||s===2&&u>.5)K.cross(434,126,.9);K.box(484,136,122,44,9,s===3&&press(u,.5,.6)>.1?CY:'#241d55',CY,2);K.fit(L('Sök enhet igen','Detect again'),545,159,110,15,s===3&&press(u,.5,.6)>.1?'#0c0a26':INK);if(s===3)K.arrow(552,172,press(u,.5,.6),{turn:-.2})}},
 start,timing]}};
/* One step as a short clip: first its number on a card, then what happens. t runs from 0 to CARD + the length of the step. */
const CARD=1.1;
function play(G,i,t){const s=G.steps[i];if(t>CARD-.35)K.alpha((t-CARD+.35)/.35,()=>s.draw(Math.max(0,t-CARD)));
 if(t<CARD){const k=ease(0,.3,t),o=1-ease(CARD-.3,CARD,t);K.alpha(k*o,()=>{K.box(0,0,W,H,0,'rgba(18,11,50,.55)');K.text(L('STEG ','STEP ')+(i+1),W/2,H/2-26,64*(.8+.2*k),CY,'center',800);K.fit(s.t(),W/2,H/2+34,W*.86,30);LANE.forEach((c,q)=>K.box(W/2-98+q*50,H/2+68,46*k,6,3,c))})}}
/* What fits on a small screen: the first sentence, unless the step says something shorter itself. */
const brief=s=>s.b?s.b():s.s().split(/(?<=[a-zåäö]\.) /)[0];
/* ---------- the window ---------- */
document.head.append(Object.assign(document.createElement('style'),{textContent:`
#bbGuide{position:fixed;inset:0;z-index:1001;display:grid;place-items:center;background:rgba(7,4,24,.6);padding:max(8px,env(safe-area-inset-top)) max(8px,env(safe-area-inset-right)) max(8px,env(safe-area-inset-bottom)) max(8px,env(safe-area-inset-left));color:#fff;overflow:auto}
#bbGuide *{box-sizing:border-box}#bbGuide .gP{width:min(440px,100%,86dvh);background:#0f0a2c;border:1px solid #4a4390;border-radius:16px;padding:10px;display:grid;gap:7px;animation:gIn .28s cubic-bezier(.2,.9,.3,1.1)}
@keyframes gIn{from{opacity:0;transform:scale(.92)}}
#bbGuide canvas{width:100%;aspect-ratio:${W}/${H};border-radius:10px;background:radial-gradient(ellipse at 50% 35%,#251a5c,#120b32 75%);display:block}
#bbGuide .gSay{display:flex;gap:8px;align-items:flex-start}#bbGuide .gSay>div{flex:1;min-width:0}#bbGuide .gX{flex:none;width:40px;min-width:40px;height:40px;min-height:40px;padding:0;border-radius:50%;font-size:18px;line-height:1}
#bbGuide h3{margin:0;font-size:17px;line-height:1.25;text-align:left}#bbGuide h3 b{color:#4de8ff;margin-right:8px;letter-spacing:.06em}
#bbGuide p{margin:2px 0 0;line-height:1.35;font-size:14px;min-height:2.7em;text-align:left}
#bbGuide .gDots{display:flex;gap:5px}#bbGuide .gDots i{flex:1;height:4px;border-radius:3px;background:#37306f;overflow:hidden}#bbGuide .gDots i::after{content:"";display:block;height:100%;width:100%;background:#4de8ff;transform-origin:left;transform:scaleX(var(--k,0))}
#bbGuide .gRow{display:flex;gap:8px}#bbGuide .gRow button{flex:1;min-height:42px;padding:4px 8px;font-size:15px}
/* Three sizes: phone as above, tablet, computer. */
@media(min-width:700px) and (min-height:600px){#bbGuide .gP{width:min(580px,78dvh);padding:14px;gap:10px;border-radius:20px}#bbGuide h3{font-size:22px}#bbGuide p{font-size:17px}#bbGuide .gRow button{min-height:50px;font-size:17px}#bbGuide .gDots i{height:5px}}
@media(min-width:1100px) and (min-height:700px) and (pointer:fine){#bbGuide .gP{width:min(760px,92dvh);padding:18px}#bbGuide h3{font-size:26px}#bbGuide p{font-size:19px;min-height:1.35em}}
#bbGuide .gHeard{color:#63f0a0;font-weight:700;font-size:14px;text-align:left}#bbGuide .gHeard:empty{display:none}
.stPick{position:relative;display:grid;min-width:0}
.gHelp{width:28px;min-width:28px!important;height:28px;min-height:28px!important;padding:0!important;border-radius:50%!important;font-weight:800!important;font-size:16px!important;line-height:1}.gHelp::after{content:"";position:absolute;inset:-8px}
.stPick>.gHelp{position:absolute;right:6px;top:6px;z-index:1;color:#fff;background:#14102e!important}
.stPick:has(>[hidden]),#song.coop .stPick:has(#bLanHost){display:none}.tabPage .stPick{grid-column:1/-1}#song .gLine{float:right;margin:0 0 4px 8px}.duelLive{align-items:center}.duelLive .gHelp{flex:none;position:relative}
.gLine{display:flex;justify-content:flex-end;margin:0 0 4px}.gLine button{min-height:38px;padding:4px 14px;font-size:14px}@media(min-width:600px){.gTop{position:relative}.gTop .gLine{position:absolute;right:10px;top:8px;margin:0;z-index:1}.gTop .gLine button{min-height:30px;padding:2px 12px}}
@media(prefers-reduced-motion:reduce){#bbGuide .gP{animation:none}}`}));
let now=null;
function open(id,{go=false}={}){
 const G=guides[id];if(!G||now)return false;const from=document.activeElement,still=matchMedia('(prefers-reduced-motion:reduce)').matches;
 const el=(t,p={},...k)=>{const e=Object.assign(document.createElement(t),p);e.append(...k);return e};
 const shut=el('button',{type:'button',className:'alt gX',textContent:'✕'}),cv=el('canvas'),h=el('h3'),p=el('p'),heard=el('div',{className:'gHeard'}),dots=el('div',{className:'gDots'},...G.steps.map(()=>el('i'))),back=el('button',{type:'button',className:'alt',textContent:L('Förra','Back')}),next=el('button',{type:'button',className:'pk'});
 heard.setAttribute('role','status');cv.setAttribute('aria-hidden','true');next.setAttribute('data-tv-primary','');shut.setAttribute('aria-label',L('Stäng','Close'));
 const words=el('div',{},h,p,heard);words.setAttribute('aria-live','polite');
 const ov=el('div',{id:'bbGuide'},el('div',{className:'gP'},cv,dots,el('div',{className:'gSay'},words,shut),el('div',{className:'gRow'},back,next)));
 ov.setAttribute('role','dialog');ov.setAttribute('aria-modal','true');ov.setAttribute('aria-label',G.title());
 const c=cv.getContext('2d');let i=0,t0=0,auto=!still,frame=0,last=-1;
 function draw(t){const r=Math.min(2,devicePixelRatio||1),w=Math.max(1,Math.round(cv.clientWidth*r)),hh=Math.max(1,Math.round(w*H/W));if(cv.width!==w||cv.height!==hh){cv.width=w;cv.height=hh}g=c;c.setTransform(w/W,0,0,w/W,0,0);c.clearRect(0,0,W,H);c.globalAlpha=1;font=getComputedStyle(ov).fontFamily||'system-ui';play(G,i,t);last=t}
 function step(n,own=true){i=clamp(n,0,G.steps.length-1);if(own)auto=false;t0=0;const s=G.steps[i],end=i===G.steps.length-1;h.replaceChildren(el('b',{textContent:L('STEG ','STEP ')+(i+1)}),s.t());p.textContent=brief(s);p.title=s.s();back.disabled=!i;next.textContent=end?go?L('Kör igång','Get started'):L('Klar','Done'):L('Nästa','Next');
  [...dots.children].forEach((d,q)=>d.style.setProperty('--k',q<i?1:q===i&&!auto?1:0));if(still)draw(CARD+s.d*.72)}
 function tick(time){frame=requestAnimationFrame(tick);if(document.hidden||still)return;t0||=time;const s=G.steps[i],t=(time-t0)/1000;
  if(auto){dots.children[i].style.setProperty('--k',Math.min(1,t/(s.d+CARD)));if(t>s.d+CARD&&i<G.steps.length-1)return step(i+1,false)}draw(t<CARD?t:i===G.steps.length-1?Math.min(t,CARD+s.d*.999):CARD+(t-CARD)%s.d)}
 function close(){if(!now)return;cancelAnimationFrame(frame);ov.remove();now=null;from?.isConnected&&from.focus?.({preventScroll:true})}
 shut.onclick=close;back.onclick=()=>step(i-1);next.onclick=()=>{if(i<G.steps.length-1)return step(i+1);close();if(go)document.getElementById(G.go)?.click()};
 ov.onclick=e=>{if(e.target===ov)close()};
 // Keys and pads belong to the guide while it is open: nothing is learnt or played behind it.
 ov.addEventListener('keydown',e=>{if(e.key==='Escape'){e.preventDefault();close()}else if(e.key==='ArrowRight'&&!document.body.matches('.bb-tv'))next.click();else if(e.key==='ArrowLeft'&&!document.body.matches('.bb-tv'))back.click()
  else if(e.key==='Tab'){const f=[...ov.querySelectorAll('button:not(:disabled)')],k=f.indexOf(document.activeElement);e.preventDefault();f[(k+(e.shiftKey?-1:1)+f.length)%f.length].focus()}});
 now={id,close,step,draw:(n,t)=>{step(n);cancelAnimationFrame(frame);draw(t)},get i(){return i},get last(){return last},heard(kind){if((kind==='midi')===(id==='midi'))heard.textContent=kind==='midi'?L('✓ Spelet hör din pad!','✓ The game hears your pad!'):L('✓ Spelet hör knappen!','✓ The game hears the button!')}};
 document.body.append(ov);step(0,still);next.focus({preventScroll:true});if(!still)frame=requestAnimationFrame(tick);return true}
/* ---------- the buttons ---------- */
const buttons=[];
function helpFor(id,go,long){const b=document.createElement('button');b.type='button';b.className='alt'+(long?'':' gHelp');b.dataset.guide=typeof id==='string'?id:'';b.onclick=e=>{e.stopPropagation();open(typeof id==='function'?id():id,{go})};buttons.push([b,id,long]);return b}
function label(){for(const [b,id,long] of buttons){const name=['pad','midi','mic','lan'].includes(typeof id==='function'?id():id)?L('Så kopplar du in','How to connect'):L('Så funkar det','How it works');b.textContent=long?'▶ '+name:'?';const G=guides[typeof id==='function'?id():id];b.setAttribute('aria-label',name+(G?': '+G.title():''))}}
/* Beside a way to play on the first page. */
function beside(id,button,always){const s=document.getElementById(button);if(!s||s.hidden&&!always||s.parentElement.className==='stPick')return;const w=document.createElement('div');w.className='stPick';s.before(w);w.append(s,helpFor(id,!!guides[id]?.go));label()}
/* At the top of a page where something is set up. */
function onPage(id,before){const e=document.querySelector(before);if(!e)return;const d=document.createElement('div');d.className='gLine';d.append(helpFor(id,false,true));e.before(d);e.closest('.panel')?.classList.add('gTop');label()}
window.BBGuide={open,kit:K,shared:{start,timing},guides,play,brief,CARD,aim(c){g=c;font=getComputedStyle(document.body).fontFamily},beside,onPage,get on(){return now},close(){if(!now)return false;now.close();return true},
 /* A real pad or button was pressed. True when a guide is open: then the game leaves it alone. */
 heard(kind){if(!now)return false;now.heard(kind);return true},input:()=>'virtual'};
addEventListener('DOMContentLoaded',()=>{beside('touch','stVirt');beside('pad','stKey');beside('midi','stMidi');onPage('midi','#wizDev');onPage('pad','#keyWizCount');
 onPage(()=>({midi:'midi',keyboard:'pad'})[window.BBGuide.input()]||'touch','#bSetInput');label();new MutationObserver(label).observe(document.documentElement,{attributes:true,attributeFilter:['lang']})});
})();
