/* Singing with Mic/IN. The melody is drawn as bars: how high a bar lies is the tone, how long it is how long the tone is held.
   A bar is filled while the right tone is sung, in any octave, and a line shows where the voice is. Each bar is judged
   by how much of it was in tune, when it is over. Never more than one bar at a time: a voice has one tone. */
(function(root){
'use strict';
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x)),mix=(a,b,k)=>a+(b-a)*k;
/* How far from the tone counts as right, in semitones, and how much of a bar that is needed for each judgement. */
const NEAR=Object.freeze({veryeasy:2,easy:1.6,medium:1.25,adv:1,hard:.75}),PART=Object.freeze([.6,.38,.18]),AFTER=.12,SHORT=.16;
/* The same tone in the octave closest to the note. */
const fold=(sung,note)=>note+((sung-note+6)%12+12)%12-6;
/* One tone at a time: a bar ends before the next one begins. */
function bars(notes){const l=notes.filter(n=>!n.demo&&!n.bomb&&Number.isFinite(n.p)).sort((a,b)=>a.t-b.t),out=[];
 for(const [i,n] of l.entries()){const next=l[i+1]?.t??Infinity;if(next-n.t<.03)continue;out.push({n,t:n.t,end:Math.max(n.t+.05,Math.min(Math.max(n.end||0,n.t+SHORT),next-.02)),p:n.p,sung:0,marks:[],first:null,q:null})}
 return out}
const grade=(sung,length)=>{const k=sung/Math.max(.08,length);return k>=PART[0]?0:k>=PART[1]?1:k>=PART[2]?2:-1};
function track(list,near){let at=0,last=-1;
 return {list,
  /* The voice at time t. True when it is in tune with the bar that is due. */
  voice(t,pitch){const dt=last>=0&&t>last?Math.min(.05,t-last):.02;last=t;while(at<list.length&&list[at].end+.05<t)at++;const b=list[at];if(!b||t<b.t-.06)return {bar:null,ok:false};
   const y=fold(pitch,b.p),ok=Math.abs(y-b.p)<=near;if(ok&&t>=b.t-.03&&t<=b.end+.03){b.sung+=dt;b.first??=t;const m=b.marks[b.marks.length-1];if(m&&t-m[1]<.09)m[1]=t;else b.marks.push([t-dt,t])}return {bar:b,ok,y}},
  /* The bars that are over at time t and have not been judged. */
  over(t,done){for(const b of list){if(b.end>t)break;if(b.q==null){b.q=grade(b.sung,b.end-b.t);done(b)}}},
  rewind(t){last=-1;at=0}}}
function view({canvas,english}){
 const c=canvas.getContext('2d');let w=0,h=0,r=1,mid=60,line=[],font='';
 const BEHIND=1.3,words=()=>english()?['Perfect!','Great!','Good','Off']:['Perfekt!','Snyggt!','Bra','Miss'];let said='',saidAt=-9,phrase=[];
 function size(){const q=canvas.getBoundingClientRect(),z=Math.min(2,root.devicePixelRatio||1);if(q.width!==w||q.height!==h||z!==r){w=q.width;h=q.height;r=z;canvas.width=Math.round(w*z);canvas.height=Math.round(h*z);font=root.getComputedStyle(canvas).fontFamily}c.setTransform(r,0,0,r,0,0)}
 const box=(x,y,a,b,k)=>{c.beginPath();c.roundRect?c.roundRect(x,y,a,b,Math.min(k,a/2,b/2)):c.rect(x,y,a,b)};
 function paint(now,tr,trail,text){size();c.clearRect(0,0,w,h);if(!w)return;
  const lyric=clamp(Math.min(h*.19,w*.07),18,46),room=text?lyric*2.55+8:0,top=6,stave=h-room-12,AHEAD=clamp(w/190,2.6,4.4),x0=w*BEHIND/(AHEAD+BEHIND),per=w/(AHEAD+BEHIND),X=t=>x0+(t-now)*per;
  let lo=99,hi=-99;for(const b of tr.list)if(b.end>now-1&&b.t<now+AHEAD+1){lo=Math.min(lo,b.p);hi=Math.max(hi,b.p)}
  if(hi>=lo)mid=mix(mid,(lo+hi)/2,Math.abs(mid-(lo+hi)/2)>12?1:.06);const span=Math.max(14,hi-lo+5),step=stave/span,Y=p=>clamp(top+stave/2-(p-mid)*step,top+4,top+stave-4),tall=clamp(step*1.3,9,20);
  c.fillStyle='rgba(9,7,32,.42)';box(0,0,w,h-room,16);c.fill();if(room){c.fillStyle='rgba(5,4,20,.72)';box(0,h-room+6,w,room-6,16);c.fill();c.strokeStyle='rgba(125,211,255,.45)';c.lineWidth=1.5;c.stroke()}c.strokeStyle='rgba(255,255,255,.09)';c.lineWidth=1;for(let i=0;i<5;i++){const y=top+stave*(i+.5)/5;c.beginPath();c.moveTo(8,y);c.lineTo(w-8,y);c.stroke()}
  for(const b of tr.list){if(b.end<now-BEHIND)continue;if(b.t>now+AHEAD)break;const a=X(b.t),z=X(b.end),y=Y(b.p),past=b.q!=null,good=past&&b.q>=0;
   box(a,y-tall/2,Math.max(6,z-a-2),tall,tall/2);c.fillStyle=past?good?'rgba(81,230,198,.28)':'rgba(255,148,156,.18)':'rgba(150,164,222,.34)';c.fill();c.strokeStyle=past?good?'#51e6c6':'#ff949c':'#c9d3ff';c.lineWidth=1.8;c.stroke();
   if(b.marks.length){c.save();box(a,y-tall/2,Math.max(6,z-a-2),tall,tall/2);c.clip();c.fillStyle=b.q===0?'#ffd95e':'#51e6c6';for(const [m,n] of b.marks)c.fillRect(X(Math.max(b.t,m)),y-tall/2,Math.max(2,(Math.min(n,b.end)-Math.max(b.t,m))*per+1),tall);c.restore()}}
  c.lineCap='round';c.lineJoin='round';c.lineWidth=3;let pen=false,was=null;
  for(const q of trail){if(q.t<now-BEHIND)continue;const x=X(q.t),y=Y(q.y);if(!was||q.t-was.t>.1||q.ok!==was.ok||Math.abs(q.y-was.y)>5){if(pen)c.stroke();c.beginPath();c.strokeStyle=q.ok?'rgba(255,255,255,.9)':'#ff7fa8';c.moveTo(was&&q.t-was.t<=.1&&Math.abs(q.y-was.y)<=5?X(was.t):x,was&&q.t-was.t<=.1&&Math.abs(q.y-was.y)<=5?Y(was.y):y);pen=true}c.lineTo(x,y);was=q}if(pen)c.stroke();
  c.strokeStyle='rgba(255,255,255,.55)';c.lineWidth=2;c.beginPath();c.moveTo(x0,top);c.lineTo(x0,top+stave);c.stroke();
  if(was&&now-was.t<.25){const y=Y(was.y);c.fillStyle=was.ok?'#fff':'#ff7fa8';c.beginPath();c.arc(x0,y,7,0,7);c.fill();if(was.ok){c.strokeStyle='rgba(81,230,198,.8)';c.lineWidth=3;c.beginPath();c.arc(x0,y,11+2*Math.sin(now*18),0,7);c.stroke()}}
  if(now-saidAt<1.1&&now>=saidAt){c.globalAlpha=clamp((1.1-now+saidAt)/.4,0,1);c.font='800 '+Math.round(lyric*1.05)+'px '+font;c.textAlign='left';c.textBaseline='middle';c.fillStyle='#ffd95e';c.fillText(said,12,top+lyric*.7);c.globalAlpha=1}
  c.textAlign='center';c.textBaseline='middle';const put=(s,y,px,color,sung)=>{c.font='700 '+px+'px '+font;let k=c.measureText(s).width;if(k>w-28){c.font='700 '+px*(w-28)/k+'px '+font;k=w-28}c.fillStyle=color;c.shadowColor='#000';c.shadowBlur=6*r;c.fillText(s,w/2,y);c.shadowBlur=0;
   // What has been sung of the line is coloured, as far as the melody has come.
   if(sung>0){c.save();c.beginPath();c.rect(w/2-k/2,y-px,k*sung,px*2);c.clip();c.fillStyle='#ffd95e';c.fillText(s,w/2,y);c.restore()}};
  if(!text)return;const [line,next,from,to]=text;if(line){let all=0,past=0;for(const b of tr.list){if(b.t<from-.1)continue;if(b.t>=to)break;all+=b.end-b.t;past+=clamp(now-b.t,0,b.end-b.t)}put(line,h-room+6+lyric*.82,lyric,'#fff',all?past/all:clamp((now-from)/Math.max(1,to-from),0,1))}
  if(next)put(next,h-lyric*.66,lyric*.68,'rgba(226,232,255,.66)')}
 /* The same melody on the road of the other modes: it comes towards the player, low tones to the left and high ones to the right, as on a piano.
    road(u,dt) is the place on the screen of a point u (0-1) across the road and dt seconds ahead. */
 function paintRoad(now,tr,trail,text,road){size();c.clearRect(0,0,w,h);if(!w)return;
  let lo=99,hi=-99;for(const b of tr.list)if(b.end>now-1&&b.t<now+5){lo=Math.min(lo,b.p);hi=Math.max(hi,b.p)}
  if(hi>=lo)mid=mix(mid,(lo+hi)/2,Math.abs(mid-(lo+hi)/2)>12?1:.06);const span=Math.max(12,hi-lo+3),U=p=>clamp(.5+(p-mid)/span,.03,.97),half=.95/span;
  const quad=(p,a,z)=>{const q=[road(U(p)-half,a),road(U(p)+half,a),road(U(p)+half,z),road(U(p)-half,z)];c.beginPath();q.forEach(([x,y],i)=>i?c.lineTo(x,y):c.moveTo(x,y));c.closePath();return q};
  const line=now2=>[road(0,now2),road(1,now2)],far=3.6;c.lineJoin='round';
  for(let i=tr.list.length-1;i>=0;i--){const b=tr.list[i];if(b.t>now+far||b.end<now-.35)continue;const a=Math.max(-.35,b.t-now),z=Math.min(far,b.end-now-.03),past=b.q!=null,good=past&&b.q>=0,fade=clamp((far-(b.t-now))/.6,0,1);if(z<=a)continue;c.globalAlpha=fade;
   quad(b.p,a,z);c.fillStyle=past?good?'rgba(81,230,198,.35)':'rgba(255,148,156,.25)':'rgba(126,142,214,.62)';c.fill();
   if(b.marks.length){c.fillStyle=b.q===0?'#ffd95e':'#51e6c6';for(const [m,n] of b.marks){const f=Math.max(a,Math.max(b.t,m)-now),g=Math.min(z,n-now);if(g>f){quad(b.p,f,g);c.fill()}}}
   quad(b.p,a,z);c.strokeStyle=past?good?'#51e6c6':'#ff949c':'#dfe5ff';c.lineWidth=2;c.stroke()}
  c.globalAlpha=1;const [l0,l1]=line(0);c.strokeStyle='#33dcff';c.lineWidth=4;c.beginPath();c.moveTo(...l0);c.lineTo(...l1);c.stroke();
  const was=trail[trail.length-1];if(was&&now-was.t<.25){const [x,y]=road(U(was.y),0),k=clamp(h*.02,8,15);c.fillStyle=was.ok?'#fff':'#ff7fa8';c.strokeStyle=was.ok?'#51e6c6':'#fff';c.lineWidth=3;c.beginPath();c.arc(x,y,k+(was.ok?1.5*Math.sin(now*18):0),0,7);c.fill();c.stroke()}
  if(text)words2(text,now,tr)}
 /* The lyrics in a box at the lower edge. */
 function words2([line,next,from,to],now,tr){const px=clamp(Math.min(h*.075,w*.055),18,46),wide=Math.min(w-24,px*26),x0=(w-wide)/2,tall=px*2.55,y0=h-tall-12;
  c.fillStyle='rgba(5,4,20,.72)';box(x0,y0,wide,tall,16);c.fill();c.strokeStyle='rgba(125,211,255,.45)';c.lineWidth=1.5;c.stroke();c.textAlign='center';c.textBaseline='middle';
  const put=(s,y,q,color,sung)=>{c.font='700 '+q+'px '+font;let k=c.measureText(s).width;if(k>wide-24){c.font='700 '+q*(wide-24)/k+'px '+font;k=wide-24}c.fillStyle=color;c.fillText(s,w/2,y);if(sung>0){c.save();c.beginPath();c.rect(w/2-k/2,y-q,k*sung,q*2);c.clip();c.fillStyle='#ffd95e';c.fillText(s,w/2,y);c.restore()}};
  if(line){let all=0,past=0;for(const b of tr.list){if(b.t<from-.1)continue;if(b.t>=to)break;all+=b.end-b.t;past+=clamp(now-b.t,0,b.end-b.t)}put(line,y0+px*.86,px,'#fff',all?past/all:0)}if(next)put(next,y0+px*1.92,px*.68,'rgba(226,232,255,.66)')}
 /* A word for each phrase: what most of its length was worth. */
 return {paint,paintRoad,size,judged(b,next){phrase.push(b);if(next&&next.t-b.end<.7)return;let s=0,l=0;for(const x of phrase){s+=Math.min(x.sung,x.end-x.t);l+=x.end-x.t}if(l>.5){const k=s/l;said=words()[k>=.75?0:k>=.5?1:k>=.22?2:3];saidAt=b.end}phrase=[]},clear(){phrase=[];said='';saidAt=-9;w=0}}}
root.BBSing={bars,track,view,fold,grade,NEAR,AFTER};
if(typeof module==='object')module.exports=root.BBSing;
})(globalThis);
