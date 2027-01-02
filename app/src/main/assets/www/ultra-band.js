/* MIDI-Beat Ultra: the metal band. Singer, guitarist, bassist and drummer with original instruments. Visual only.
 * Every movement is a function of the song's beat phase, so sticks land and strings are struck on the beat. */
(function(root,factory){const api=factory(root);if(typeof module==='object'&&module.exports)module.exports=api;else root.BBUltraBand=api})(typeof globalThis!=='undefined'?globalThis:this,root=>{
'use strict';
const THREE=root.THREE;if(!THREE)return {};
const V=(x=0,y=0,z=0)=>new THREE.Vector3(x,y,z),{ease,clamp,accent,soft,travel,clapping:claps,winding:winds,palm,facing,aim,unfold,blend,leaps,JUMPS,anyJump,chance}=root.BBUltraPerformer||{},side={l:1,r:-1},TOP=1.10,RISER=.64,BEAT=-2.30;
const reduced=root.matchMedia?.('(prefers-reduced-motion: reduce)');
const fract=x=>x-Math.floor(x);
/* Resting (count-in, silence, after the song): weight from foot to foot and a look around, never frozen.
 * Shared body language: beat nod, sway, breathing and a stance that keeps the feet planted.
 * Only the body is personal. Hands, sticks and jumps keep to the beat itself.
 * stamp: beats between two stamps of a free heel. late: beats behind the music. beats: how hard each beat of the bar is felt. pace: beats on one leg. roam: metres of wandering. */
const MANNER={guitarist:{stamp:1,seed:.31,late:.07,nod:.97,beats:[1,.72,.92,.80],sway:1.15,hip:1,pace:6,roam:.08,breath:1.6},bassist:{stamp:2,seed:.67,late:.01,nod:.84,beats:[1,.16,.88,.16],sway:1.1,hip:1.15,pace:8,roam:.07,breath:1.25},singer:{stamp:1,seed:.12,late:.05,nod:.85,beats:[1,.45,.85,.60],sway:.90,hip:1.1,pace:5,roam:.12,breath:1.45},drummer:{stamp:1,seed:.88,late:-.05,nod:.95,beats:[.55,1,.55,1],sway:1,hip:0,pace:8,roam:0,breath:1.9},percussion:{stamp:1,seed:.44,late:.06,nod:.95,beats:[1,.6,.85,.75],sway:1.15,hip:1,pace:6,roam:0,breath:1.4},other:{stamp:1,seed:.5,late:0,nod:1,beats:[1,1,1,1],sway:1,hip:.6,pace:8,roam:0,breath:1.5}};
const felt=(ph,B)=>{const n=Math.floor(ph),at=j=>B[((j%4)+4)%4];return accent(ph)*(at(n)+(at(n+1)-at(n))*ease(clamp((ph-n-.45)/.30)))};
/* The body moves from the hips: the pelvis goes first and each joint above it follows the one below, LINK seconds later. */
const LINK=.045,JOINTS=4;
/* No two bars alike: a small difference in posture and in how much is given, drawn anew for every second bar. k: which difference, -1..1. */
const vary=(ph,seed,k)=>chance(Math.floor(Math.max(0,ph)/8+seed),seed*60+k)*2-1;
/* One eighth of strumming, 1 up to -1 down: a quick stroke down that meets the strings exactly on the eighth, then an unhurried way back up. */
// Ease off a stop during the first part only. The crossing, the apex and the next impact stay put.
const DOWN=.32,pickup=(u,k=.22)=>u<.40?u*(1-k*(1-2.5*u)**3):u;
const swayAt=x=>{const s=Math.sin(x);return s*(1.20-.20*s*s)};
function stroke(ph,bass,e){
  const x=ph*2+DOWN/2,n=Math.floor(x),f=x-n,u=f<DOWN?f/DOWN:(f-DOWN)/(1-DOWN);
  // Change the acceleration, never the crossing at u=.5. The return is more leisurely.
  const bite=(.13+.20*e)*(.40+.60*chance(n,bass?82:36)),s=Math.cos(Math.PI*pickup(u,bass?.26:.19));
  return {n,s:f<DOWN?s*(1+bite*(1-s*s)):-s,up:f<DOWN?0:ease(u)}
}
/* How hard an eighth is played: the beat above the offbeat, one bar above another, and now and then hardly more than a brush. */
const force=(n,seed)=>(n%2?.70:1)*(.86+.28*chance(Math.floor(n/16),seed+3))*(chance(n,seed)<.14&&n%8?.42:1);
/* A drumstick between two strokes, 0..1..0: thrown back by the drum, slower and slower to the top, then faster and faster down. */
function stick(u,turn){const v=u<turn?1-pickup(u)/turn:(u-turn)/(1-turn);return 1-v*v}
function weight(n,key,seed,energy,build){
  const down=Math.abs(n-4*Math.round(n/4))<.035;
  return clamp(.08+.45*energy+.13*build+(key==='hat'?.01:key==='snare'?.16:key[0]==='c'?.32:.09)+(down?.18:0)+.20*chance(n,seed)+.10*chance(Math.floor(n/4),seed+6))
}
/* In some phrases the hair goes round and round instead. */
const spins=(ph,seed)=>chance(Math.floor(Math.max(0,ph)/8)+seed*7,97)<.40;
/* Headbanging: down fast to its lowest on the beat, back up a little slower. */
const plunge=x=>{const f=x-Math.floor(x);return .5+.5*Math.cos(Math.PI*2*(f<.58?f/1.16:.5+(f-.58)/.84))};
/* A look at a band mate for a few beats round the start of a new part, with a nod and a smile back. The one who sings is left alone. */
const PAIRS=[['guitarist','bassist'],['bassist','drummer'],['guitarist','singer'],['bassist','singer'],['drummer','guitarist']],SEAT={singer:[0,-.61],guitarist:[1.28,-.64],bassist:[-1.28,-.64],drummer:[0,BEAT]};
function company(ph,moving,busy){if(!moving)return null;const part=Math.floor((ph+2)/16),at=ph+2-part*16;if(part<1||at>5)return null;const list=PAIRS.filter(p=>!p.some(busy));if(!list.length||chance(part,71)>.78)return null;const p=list[Math.floor(chance(part,72)*list.length)];return {p,at}}
/* The singer and the guitarist turn to each other for six beats, about every 32nd: the whole upper body, a step of the hips closer, a smile. Also in the middle of a verse;
 * the microphone stays at the lips. In the part after the singer's foot on the monitor, so nobody takes an extra step; never when the song lifts, for then they jump. Clear of the looks above, which lie round the start of a part. How far into it, or null. */
const DUET=6;
function duet(ph,moving){const part=Math.floor(ph/32),at=ph-part*32-24.6,s=root.BBUltraNeon?.song;return moving&&!(s?.live&&(s.rise||s.since>=0&&s.since<4.5))&&ph>0&&at>=0&&at<DUET&&chance(part,73)<.85?at:null}
/* A moment that would have come during the duet is left out altogether, not begun half-way when they turn back. */
/* The pop band of The Park shares every move with Metal, except the horns and the headbanging: a fist or a pointing hand, and a nod. */
const POPMOVE={horns:{singer:'fist',guitarist:'point',bassist:'point'},bang:{singer:'sway'}};
const spared=(d,m0,k)=>{if(d.era==='pop'&&POPMOVE[m0])m0=POPMOVE[m0][k.who||'singer']||null;if(d.social.duet)k.mute=m0;else if(m0!==k.mute)k.mute=null;return d.social.duet||m0&&m0===k.mute?null:m0};
const feel=(d,w)=>{const k=d.social?.w||0,eye=Math.max(k,d.social?.to||0);return eye<.02?w:{...w,focus:eye,gy:(w.gy||0)*(1-eye),smile:Math.max(w.smile||0,.62*k),brow:(w.brow||0)+.18*k,frown:(w.frown||0)*(1-k),grit:(w.grit||0)*(1-k),blink:(w.blink||0)*(1-k),gx:(w.gx||0)*(1-eye)+Math.sign(d.social.yaw)*(.29*eye-.15*k)}};
function mover(d,{stance=.12,y=0,turn=0,seated=false,prop=null,who='other'}={}){
  const M=MANNER[who],walk={l:{x:0,z:0,n:0,u:1,a:[0,0],b:[0,0]},r:{x:0,z:0,n:0,u:1,a:[0,0],b:[0,0]}},social=d.social={yaw:0,w:0,nod:0,to:0,duet:false};
  // Preserve the two old wrist positions when seeking out of an airborne gesture.
  const catchUp=d.catchUp={l:V(),r:V(),aim:V(),mix:1};
  let last=null,lastPh=0,bps=2;const chain=[],heavy=root.BBUltraPerformer.headWeight(d),rate=d.weight.rate;const c=Object.assign({lead:0,whip:0,whirl:0,pace:1,breathe:0,recoil:0,dig:0,vy:0,vp:0,vt:0,vn:1,hip:0,shift:0,tap:0,face:0,ox:0,oz:0,follow:0,tilt:0,march:0},{live:0,e:.5,bang:0,jump:0,prop:0,low:0,sway:.03,yaw:0,pitch:.05,lean:.05});
  /* Both shoes stay where they were put, whatever the hips do; the hips come down as far as the longer leg needs. In a jump the feet follow, toes down. */
  const feet={l:V(),r:V()},P=d.group.position,mid=d.info.pelvis.head;d.feet=feet;d.air=0;
  // The leg that carries nothing bends: its heel leaves the floor, the toes stay.
  /* Most of the time that heel stamps the beat: down on it, up between, the toes stay where they are. stamp: every beat, or every other. */
  let now=0;const tap=()=>{const b=now/M.stamp,f=b-Math.floor(b),u=Math.pow(Math.max(0,Math.sin(Math.PI*f)),M.stamp>1?.45:.65);return 1-c.tap*(1-u)};
  const heel=q=>.42*tap()*(1-c.brace)*clamp((-side[q]*c.shift-.35)/.65)*(1-c.jump)*(q==='l'?1-clamp(c.prop*4):1);
  // How far the ankle must come up for the tip of this very shoe to stay on the floor.
  let toe=0;{const g=d.mesh.geometry.attributes.position,A=d.info.foot_l.head;if(!seated)for(let i=0;i<g.count;i++)if(g.getY(i)<.03&&g.getX(i)>0)toe=Math.max(toe,g.getZ(i)-A.z)}
  const tiptoe=q=>{const p=heel(q);return toe*Math.sin(p)-d.info.foot_l.head.y*(1-Math.cos(p))};
  const lift=s=>s.u>0?.05*Math.sin(Math.PI*pickup(s.u)):0;
  /* Small steps, one shoe at a time and never in the air. The body follows the feet. */
  // One fixed destination per eight-beat pose. Travel only every other pose.
  // A change in the music's energy must not restart a step mid-phrase.
  let pose=-1,gx=0,gz=0,target=0;
  const legTarget=V(),need={};c.balance=c.brace=0;c.applause=0;d.clapSeed=M.seed*19;
  // Start loading the supporting leg before toe-off. A negative step time is still double support.
  const rollIn=s=>-.095*ease((s.u-.57)/.27)*(1-ease((s.u-.86)/.14));
  function wander(ph,dt,on,free,narrow){
    const block=Math.floor(Math.max(0,ph)/8);
    if(block!==pose){
      pose=block;
      // Settle on the home marks in the pose BEFORE a monitor lift.
      // After a lift the returning foot already counts as its step.
      const monitor=who==='singer'?block%4===1:who==='guitarist'?block%8===5:who==='bassist'&&block%8===3;
      if(monitor||c.prop>0){on=false;narrow=false}
      const b=Math.floor(block/2);
      gx=on&&free?M.roam*(chance(b,M.seed*40)*2-1):0;
      gz=on&&free?-M.roam*chance(b,M.seed*70):0;
      target=narrow?1:0;
    }
    for(const q of 'lr'){const s=walk[q];if(s.u<1){s.u=Math.min(1,s.u+dt/(s.a[2]===s.b[2]?.44:.70));const k=ease(pickup(clamp(s.u)));s.x=s.a[0]+(s.b[0]-s.a[0])*k;s.z=s.a[1]+(s.b[1]-s.a[1])*k;s.n=s.a[2]+(s.b[2]-s.a[2])*k}}
    // Move the leading shoe first, combining the new width and offset.
    // Avoid starting a delayed sidestep just as the next pose begins.
    if(walk.l.u===1&&walk.r.u===1&&free&&c.jump<.02&&c.prop===0&&dt&&ph-block*8<5){
      const lead=gx>(walk.l.x+walk.r.x)/2?'l':'r';
      for(const q of lead==='l'?'lr':'rl'){
        const s=walk[q];
        if(s.n===target&&Math.hypot(gx-s.x,gz-s.z)<=.035)continue;
        s.u=-.68/(s.n===target?.44:.70);s.a[0]=s.x;s.a[1]=s.z;s.a[2]=s.n;s.b[0]=gx;s.b[1]=gz;s.b[2]=target;break;
      }
    }
    soft(c,'ox',(walk.l.x+walk.r.x)/2,5,dt);soft(c,'oz',(walk.l.z+walk.r.z)/2,5,dt)}
  function stand(air){const cy=Math.cos(turn),sy=Math.sin(turn);d.air=air;
    for(const q of 'lr'){const A=d.info['foot_'+q].head,G=d.legs[q],s=walk[q],knee=c.march?c.march*c.live*Math.max(0,side[q]*swayAt(now*Math.PI))**1.5:0,x=(A.x+side[q]*(G.l1+G.l2)*Math.sin(stance*(1-1.22*s.n)))*(1-.70*(d.leap?.near||0))-mid.x,z=A.z-mid.z,F=feet[q].set(d.homeX+mid.x+x*cy+z*sy+s.x+1.22*(d.leap?.shift||0),A.y+y+air*1.105+tiptoe(q)+lift(s),mid.z-x*sy+z*cy+s.z),H=d.local(d.bones['thigh_'+q],V()).add(P),R=(G.l1+G.l2)*.990;
      F.y+=.30*knee;F.z-=.06*knee; // running on the spot: one knee at a time, both shoes down on the beat
      // The left shoe goes up on the monitor in an arc and stays there, sole flat against its slope.
      if(q==='l'&&prop&&c.prop>0){const k=ease(clamp((c.prop-.22)/.78)),h=ease(clamp(c.prop/.66));F.x+=(prop[0]-F.x)*k;F.y+=(prop[1]-F.y)*h+.07*Math.sin(Math.PI*k);F.z+=(prop[2]-F.z)*k} // up first, then forward
      need[q]=H.y-F.y+(1-clamp(air*20))*(lift(s)+(.7+.3*c.tap)*tiptoe(q))-Math.sqrt(Math.max(.01,R*R-(H.x-F.x)**2-(H.z-F.z)**2))}
    const m=(need.l+need.r+Math.sqrt((need.l-need.r)**2+.0002))/2;P.y-=(m+Math.sqrt(m*m+.00005))/2+.085*c.low+c.pulse;
    for(const q of 'lr'){
      const yaw=turn+side[q]*.10,p=heel(q),a=legTarget.copy(feet[q]).sub(P),s=walk[q];
      // The ankle describes a circle around the toe. The original targets are the flat shoe marks.
      const dz=d.info.foot_l.head.y*Math.sin(p)+toe*(1-Math.cos(p));
      a.x+=Math.sin(yaw)*dz;a.z+=Math.cos(yaw)*dz;
      const land=d.leap?.on?1-ease(Math.abs(now-Math.round(now))*6):0;
      const rock=rollIn(s)-.074*land;
      if(rock<0){const h=d.info.foot_l.head.y,offset=h*Math.sin(rock)-.06*(1-Math.cos(rock));
        a.y-=.06*Math.sin(rock)+h*(1-Math.cos(rock));a.x+=Math.sin(yaw)*offset;a.z+=Math.cos(yaw)*offset}
      d.plant(q,a,yaw,air*3.2+p+rock-(q==='l'?.62*ease(clamp((c.prop-.25)/.55)):0))
    }}
  return {c,step(ph,e,t,moving,w){if(d.era==='pop'){w.whip=w.whirl=0;w.bang=Math.min(w.bang||0,.36)}const first=last===null,dt=first?0:clamp(t-last,0,.12),
      cut=!first&&(ph<lastPh-.01||ph-lastPh>1.5||t<last||t-last>.15);last=t;d.cut=cut;
    if(cut){
      catchUp.mix=1;
      if(!first){
        for(const q of 'lr')d.local(d.bones['hand_'+q],catchUp[q]).add(P);
        catchUp.mix=0
      }
    }
    if(!cut&&catchUp.mix<1)catchUp.mix=Math.min(1,catchUp.mix+dt/.16);
    if(dt>.004&&ph>lastPh&&ph-lastPh<1)bps+=(clamp((ph-lastPh)/dt,.8,4)-bps)*.1;lastPh=ph;d.tempo=bps;const go=(n,to,W=6.4)=>soft(c,n,to,W*rate,dt);
    go('live',moving?1:0,6.7);for(const n of ['yaw','pitch','lean','bang'])go(n,w[n]||0,n==='lean'&&w.lean<-.3?4.6:6.4);go('hip',moving?w.hips||0:0,4);go('sway',w.sway??.03);go('e',clamp(e),7.6);go('whip',moving?w.whip||0:0,clamp(4.5*bps,4.2,10.5));if(c.whip<.02)c.pace=bps>2.4?.5:1;d.loose=c.whip;go('whirl',w.whirl&&d.hairAmount>.6?1:0,3);
    // Set both shoes down on their marks before reaching for the monitor.
    const ready=w.prop&&moving&&walk.l.u===1&&walk.r.u===1&&!walk.l.n&&!walk.r.n
      &&Math.hypot(walk.r.x,walk.r.z)<=.035&&Math.hypot(walk.l.x,walk.l.z)<=.035;
    c.prop=clamp(c.prop+(ready?dt/.90:-dt/.80));go('low',moving?+w.low||0:0);go('march',moving&&w.march&&c.prop<.01?1:0,5);
    // Jumping: up between the beats, down on them, as the DJs do.
    const J=d.leap||={x:0,rate},leap=leaps(J,!!(w.jump&&moving),ph,1/bps,dt,w.side||0);go('jump',d.leap.on?1:0,13);const air=Math.max(0,leap),land=Math.max(0,-leap);d.dip=land; // the knees take the landing
    // The weight rests on one leg at a time; the hips go out over it and tip, the shoulders answer the other way.
    const bp=ph-M.late,L=c.live*(.5+.5*c.e)*(reduced?.matches?.56:1),idle=1-c.live,I=M.seed*9,leg=Math.floor((ph+M.seed*16)/M.pace)%2?1:-1;
    now=ph;go('tap',moving&&!w.jump&&!w.prop&&chance(Math.floor((ph+M.seed*16)/M.pace),M.seed*90)<.78?1:0,5);
    if(!seated){
      // Narrow for a quiet phrase or rest. Stagger the phrases by role.
      const phrase=Math.floor(Math.max(0,ph)/8);
      const calm=!moving||e<.38||root.BBUltraNeon?.song?.quiet;
      const part=who==='guitarist'?phrase%8===4:phrase%4===(who==='singer'?0:who==='bassist'?1:2);
      const narrow=(calm||part)&&(w.bang||0)<.6&&!w.prop&&!w.jump&&!w.low&&c.prop<.01&&Math.abs(w.lean||0)<.25;
      go('shift',(moving?(w.prop||c.prop>.05?-.8:w.jump?0:w.low?leg*.4:leg):.55*Math.sin(t*.34+I))*M.hip,2.5);wander(ph,dt,moving&&!w.prop,!w.jump&&c.prop<.01,narrow)}
    social.w+=(social.to-social.w)*(1-Math.exp(-dt*5));const S=(c.shift*(1-.7*c.hip)+1.35*c.hip*swayAt(bp*Math.PI*.5))*(1-c.jump), // hip: the hips swing far out from side to side, two beats each way
      sw=social.w,near=soft(c,'face',social.duet?Math.sign(social.yaw):0,4.6,dt),upper=near*(who==='guitarist'?.35:who==='singer'?.58:1),hips=who==='singer'?.70:1,keep=who==='singer'?.20*near:0,yaw=c.yaw+(social.yaw-c.yaw)*sw,crouch=.14*c.jump*(1-c.jump)/rate;d.dip+=crouch; // knees bend before the first jump too
    const look=yaw+idle*.30*Math.sin(t*(.45+.2*M.seed)+I),drop=felt(bp,M.beats),early=felt(bp+LINK*bps,M.beats),mood=(.82+.18*Math.sin(ph*.17+I))*c.vn,bang=c.bang*L*M.nod*mood*(1-.6*sw),sway=c.sway*M.sway*swayAt(bp*Math.PI*.5)*L+idle*(seated?.013:.022)*Math.sin(t*(.58+.3*M.seed)+I),breath=Math.sin(t*M.breath+I)*(.008+.010*idle)-.055*c.breathe-.13*c.recoil,H=c.whip*L*(.84+.16*Math.cos(ph*1.173+I))*(.55+.45*c.e)*Math.min(1,1.78/(bps*c.pace)),hx=ph*c.pace,ht=hx*Math.PI*2,hs=H*(1-c.whirl),hr=H*c.whirl,dive=q=>hs*(plunge(hx+q*c.pace)*1.25-.40),ring=q=>hr*Math.cos(ht+q),roll=q=>hr*Math.sin(ht+q),bob=(seated?0:.024*early*L*mood)+(seated?.010:.030)*H*plunge(hx+.10*c.pace),nod=bang*(1-.8*c.whip)*(drop*.52-.15)+social.nod*sw,push=bang*(early*.52-.15)+social.nod*sw; // the chest gives the accent, the head lands it on the beat
    const step=walk.l.u<1?-1:walk.r.u<1?1:0,carry=step?step*(1-ease(((step<0?walk.l:walk.r).u-.36)/.64)):0;
    const support=seated?0:soft(c,'balance',carry,5.7*rate,dt),shoe=step<0?walk.l:walk.r,
      load=step?ease((.68+shoe.u*(shoe.a[2]===shoe.b[2]?.44:.70))/.57)*(1-ease(shoe.u/.65)):0;
    c.brace=soft(c,'brace',step?1:0,11,dt);
    const loadX=(sway+.062*S)*(1-.80*Math.abs(support))+.112*support+c.ox+.085*near;
    if(first)c.massX=c.load=loadX;
    if(!seated)c.massX+=clamp(soft(c,'load',loadX,27*rate,dt)-c.massX,-.30*dt,.30*dt);
    const weightX=seated?sway:c.massX-c.ox-.085*near;
    d.group.position.set(d.homeX+weightX+c.ox+J.shift+.085*near,y-bob*(1-c.jump)-land-crouch+air,(seated?0:-.10*c.lean+c.oz));
    d.turn('pelvis',0,turn+sway*.8+.07*S+.30*hips*near,-sway+.085*S);
    if(!seated){
      const bend=clamp(1-c.jump*3)*(1-c.low)*(1-c.prop)*(1-clamp(Math.abs(air)*100));
      c.pulse=bend*(.018*L*early*(.5+.5*Math.sin(ph*.71+I))+.016*load/rate);
      stand(air)
    }
    // The upper back starts the accent. The head trails slightly and recovers
    // through neutral. Keep the offset bounded during jumps and social cues.
    c.follow+=(nod-c.follow)*(1-Math.exp(-dt*18));
    const trail=clamp(c.follow-nod,-.085,.085)*(1-sw)*(1-c.jump),hang=heavy(d.group.position.x-d.homeX,d.group.position.y,yaw,dt,P.z,cut);
    go('tilt',(.055*S+.035*Math.sin(t*.91+I)*L)*(1-sw),5);
    const from=[weightX,yaw,c.lean];for(let j=0;j<=JOINTS;j++){const at=chain[j]||=from.slice();for(let i=0;i<3;i++)at[i]=j&&!first?at[i]+((chain[j-1][i])-at[i])*(1-Math.exp(-dt/LINK)):from[i]}
    const [,s1,s2,s3,s4]=chain,free=1-sw,drag=(at,h)=>(from[0]-at[0])/h; // drag: the chest is still where the hips were a moment ago, and the head where the chest was
    go('vy',moving?.075*vary(ph,M.seed,1):0,2.2);go('vp',moving?.045*vary(ph,M.seed,2):0,2.2);
    go('vt',moving?.060*vary(ph,M.seed,3):0,2.2);go('vn',moving?1+.16*vary(ph,M.seed,4):1,2.2);
    go('breathe',w.breathe||0,9);go('recoil',w.recoil||0,w.recoil>c.recoil?16:5);go('dig',w.dig||0,w.dig>c.dig?26:7);
    d.turn('spine_01',.34*hang.push+s1[2]*.4+.12*dive(.13)+.05*ring(.6),s1[1]*.1-.03*S+.10*hips*near,.34*hang.back+sway*.7-.055*S+drag(s3,.45)+.05*roll(.6));d.turn('spine_02',.32*hang.bend+s2[2]*.35+breath+push*.25+.17*dive(.10)+.08*ring(.45),s2[1]*.12-.03*S+.12*upper+.02*c.dig,.32*hang.chest+sway*.7-.060*S+.08*roll(.45));d.turn('spine_03',.34*hang.bend+s3[2]*.25+breath+push*.35+.20*dive(.07)+.10*ring(.3),s3[1]*.13-.02*S+.12*upper+.035*c.dig,.34*hang.chest+sway*.4-.030*S+.10*roll(.3));
    // Shoulders: up with a deep breath, the strumming one down into the stroke, and a slow drift of their own in between.
    for(const q of 'lr'){const o=q==='r'?1:0,drift=.022*Math.sin(t*(.63+.21*o)+I+o*2.1);d.turn('clavicle_'+q,0,q==='r'?.050*c.dig:0,side[q]*(.070*c.breathe+drift-(o?.060*c.dig:0)))}
    const gaze=look+(s4[1]-yaw)*free,P0=c.pitch+c.vp;d.turn('neck_01',hang.p*.4+P0*.4*free+nod*.55-.05*c.recoil+.42*dive(.032)+.10*hr+.30*ring(0),(gaze+c.vy*free)*.3-.22*near+keep*.35+hang.y*.4,hang.r*.4-sway+.02*S+c.tilt*.27+.30*roll(0));d.turn('head',hang.p*.6+P0*.6*free+nod*.85+trail-.09*c.recoil+.03*c.breathe+.38*dive(0)+.08*hr+.26*ring(-.35),(gaze+c.vy*free)*.45-.34*near+keep*.65+hang.y*.6,hang.r*.6-sway+.025*S-drag(s2,.9)+(c.tilt+c.vt*free)*.73+.26*roll(-.35));
    d.drive=c.e;const applause=soft(c,'applause',w.clap?1:0,9,dt)*L;
    if(applause>.002){
      const u=fract((ph-1)*.5),open=Math.sin(Math.PI*u)**2,
        close=ease((u-.60)/.37)+1-ease(u/.23),
        press=(close-.38*open)*applause;
      d.bones.spine_02.rotation.x+=.048*press;
      d.bones.spine_03.rotation.x+=.042*press;
      d.bones.clavicle_l.rotation.y-=.20*press;d.bones.clavicle_r.rotation.y+=.20*press
    }
    // IK reads local transforms. The band updates world matrices once, after both arms are solved.
    return L}};
}
/* A hand that leaves the instrument for a moment (see moments() in ultra-performer.js): wrist, finger direction, back of the hand, elbow, fingers.
 * The clap: see clapping() there. */
const FREE={clap:'lr',fist:'r',horns:'r',hair:'r',wind:'r',point:'r'};
function trailArm(d,p,pole,w){
  const k=d.weight;
  pole.x-=w*k.chest*1.25;pole.z+=w*k.bend*.8;
  p.x-=w*(.22*k.arm+.33*k.wrist);p.y-=w*k.sink*.27;p.z+=w*k.sink*.23
}
function raised(d,q,what,ph){const s=side[q],k=d.info.upperarm_l.head.y/1.475,hit=accent(ph,5);
  if(what==='clap'){const c=claps(ph,s,d.tempo,0,d),draw=ease((c.u-.70)/.27)+1-ease(c.u/.26);return {p:c.o.add(V(s*palm(d),1.86*k,.17)),d:c.d,b:c.b,o:V(s,-.52+.22*draw,-.34+.24*draw),c:[0,.01,.03,.06].map(x=>x+c.curl),t:.2,f:c.flat}}
  if(what==='hair'){const u=ease(clamp(((ph%8+8)%8-.8)/2.4)),h=d.local(d.bones.head,V());return {p:h.add(V(s*(.165+.02*u),.07+.03*Math.sin(u*Math.PI),.15-.13*u)),d:V(-s*.62,.70,-.25),b:V(s*.62,.30,.72),o:V(s,-.35,.10),c:[.22,.24,.27,.32],t:.2}}
  // The DJ's winding arm, over the shoulder.
  if(what==='wind'){const a=winds(d,true,ph),size=d.radius;return {p:V(s*(.45+.18*size*Math.sin(a)),(1.60-.17*size*Math.cos(a))*k,.22+.05*Math.cos(a)),d:V(s*(.10+.45*Math.sin(a)),.95,.15),b:V(0,.15,-1),o:V(s,-.3,-.1),c:[1.25,1.28,1.30,1.32],t:1.1}}
  if(what==='horns')return {p:V(s*.40,(1.72+.07*hit)*k,.14),d:V(s*.08,.98,.14),b:V(s*.10,0,-1),o:V(s,-.3,0),c:[.04,.92,.92,.05],t:.75};
  // A straight arm and one finger out over the audience, slowly from one side to the other, with a small push on the beat.
  if(what==='point'){const a=Math.sin(ph*.55),v=V(s*(.62+.30*a),.36+.03*hit,.70).normalize(),I=d.info,A=I['upperarm_'+q].head,E=I['lowerarm_'+q].head,l=A.distanceTo(E)+E.distanceTo(I['hand_'+q].head);return {p:d.local(d.bones['upperarm_'+q],V()).addScaledVector(v,l*(.955+.015*hit)),d:v,b:V(-v.x*.35,1,-.42),o:V(s*.4,-1,-.2),c:[.02,.95,1.0,1.02],t:.9}}
  return {p:V(s*.36,(1.60+.18*hit)*k,.16),d:V(s*.05,1,.12),b:V(s*.1,0,-1),o:V(s,-.2,0),c:[.95,.95,.95,.95],t:.7}}
/* One hand's leave from the instrument: away and back at a natural pace, from one gesture straight into the next. at() answers null while the
 * hand is at work, else the pose of the moment and w, how far away from the instrument it is. */
function leave(T=.60){const c={x:0,v:0,what:null,was:null,over:1};c.at=(d,q,what,dt,ph,pose=raised)=>{if(what&&T===.60&&!c.active)dt=Math.min(dt,(ph%8)/(d.tempo||2));
    c.active=what;
    if(what&&c.what!==what){c.was=c.x>0?c.what:null;c.what=what;c.over=0}c.over=clamp(c.over+dt/.55);
    // Finish known gestures with the hands back at work. Preserve the last clap and its hold.
    const song=root.BBUltraNeon?.song,tempo=d.tempo||2;
    if(what==='wind'&&song?.rise){
      if(c.start==null||ph<c.start)c.start=ph-(song.since>=0&&song.since<3?song.since*tempo:0)
    }else c.start=null;
    const left=c.start!=null?Math.max(0,Math.min(4,3*tempo)-(ph-c.start)):(what==='hair'?4:what==='point'?6:8)-ph%8,
      again=what==='clap'&&song?.quiet&&chance(song.seed*7+Math.floor(ph/8)+1,.5)<.34,
      window=what==='clap'?.70:what==='hair'?.73:what==='wind'?clamp(.65*tempo,1.08,2):.90,
      home=!again&&T===.60&&left>=0&&(what==='clap'||what==='hair'||what==='point'||what==='wind')&&left<=window;
    if(what)c.returning=home?clamp((what==='clap'?.66:what==='hair'?.71:what==='wind'?window-.12:.88)/tempo,.33,.51):0;
    // A return can begin between two frames. Integrate only the part after its start.
    travel(c,what&&!home?1:0,c.returning||(what==='clap'||!what&&T===.60?.49:T),home?Math.min(dt,(window-left)/tempo):dt);if(!c.x)return null;
    const g=pose(d,q,c.what,ph);if(c.was&&c.over<1){const a=pose(d,q,c.was,ph),v=1-ease(c.over);blend(g.d,g.b,a.d,a.b,v);for(const k of 'po')g[k].lerp(a[k],v);g.c=g.c.map((x,i)=>x+(a.c[i]-x)*v);g.t+=(a.t-g.t)*v}if(c.what!=='clap'&&c.what!=='hair'&&pose===raised)trailArm(d,g.p,g.o,c.x);
    g.w=c.x;return g};return c}
/* ---------- instruments ---------- */
function outline(points,depth,bevel){const s=new THREE.Shape();points.forEach(([x,y],i)=>i?s.lineTo(x,y):s.moveTo(x,y));s.closePath();const g=new THREE.ExtrudeGeometry(s,{depth,bevelEnabled:true,bevelThickness:bevel,bevelSize:bevel,bevelSegments:2});g.translate(0,0,-depth/2);return g}
/* Local frame: +x along the neck, +y up across the strings, +z out of the face. Metres. Original body shape. */
function guitar(kit,theme,bass=false){
  const g=new THREE.Group(),X=x=>bass&&x>.14?.14+(x-.14)*1.32:x,mid=(a,z)=>(X(a)+X(z))/2,len=(a,z)=>X(z)-X(a),N=bass?4:6,gap=bass?.0112:.0068;g.name=bass?'ultra-bass':'ultra-guitar';const k=kit(g,theme);
  // The bass has its own rounder body with two long horns, a longer neck and four heavier strings.
  const body=bass?[[.17,.035],[.15,.085],[.235,.165],[.215,.205],[.12,.185],[.02,.135],[-.10,.140],[-.22,.175],[-.315,.150],[-.345,.060],[-.330,-.060],[-.355,-.150],[-.270,-.200],[-.150,-.175],[-.03,-.135],[.07,-.150],[.155,-.175],[.170,-.135],[.125,-.080],[.17,-.030]]
    :[[.17,.035],[.12,.075],[.17,.205],[.10,.155],[-.02,.125],[-.12,.135],[-.30,.235],[-.215,.06],[-.235,-.02],[-.33,-.20],[-.13,-.150],[.00,-.130],[.09,-.150],[.135,-.215],[.12,-.075],[.17,-.030]];
  k.mesh(outline(body,.026,.006),[0,0,0],0x16171b,0);k.mesh(outline(body.map(([x,y])=>[x*.86-.008,y*.84]),.004,.002),[0,0,.021],bass?0xb9b2a4:0x7a1410,0);
  k.box([mid(.14,.58),0,.017],[len(.14,.58),.046,.020],0x2a1a12,0);k.box([mid(.14,.58),0,.029],[len(.14,.58),.044,.006],0x120d0b,0);for(let i=1;i<17;i++)k.box([X(.58-.40*(1-Math.pow(2,-i/12))*1.62),0,.033],[.0025,.042,.002],0xc8ccd4,1);
  const hx=X(.58)-.58;k.mesh(outline([[.575,-.024],[.575,.024],[.66,.050],[.755,.020],[.70,-.005],[.735,-.050]].map(([x,y])=>[x+hx,y]),.012,.003),[0,0,.012],0x16171b,0);for(let i=0;i<N;i++)k.cyl([.610+hx+i*(bass?.030:.018),.040-i*.003,.022],bass?.009:.006,.022,0xc8ccd4,1,[Math.PI/2,0,0]);
  for(const x of [-.045,.055])k.box([x,0,.032],[.034,.078,.014],0x0a0a0c,0);k.box([-.125,0,.034],[.022,.086,.014],0xc8ccd4,1);k.box([-.185,0,.032],[.016,.080,.012],0xc8ccd4,1);
  for(let i=0;i<N;i++)k.box([mid(-.185,.585),(i-(N-1)/2)*gap,.0405],[len(-.185,.585),(bass?.0022:.0011)+.00018*i,bass?.0022:.0011],0xe6e8ee,1);for(let i=0;i<3;i++)k.cyl([-.15-i*.030,-.085-i*.016,.036],.012,.018,0xc8ccd4,1,[Math.PI/2,0,0]);
  k.build('ultra-guitar');return g;
}
function microphone(kit,theme){const g=new THREE.Group(),k=kit(g,theme);k.cyl([0,-.075,0],.0135,.15,0x17181c,0);k.cyl([0,.004,0],.020,.016,0x8d9098,1);k.ball([0,.030,0],.027,0x9a9da6,2);k.cyl([0,.022,0],.0275,.006,0xc8ccd4,1);k.build('ultra-mic');return g}
/* Kit positions relative to the drummer's stool (metres, floor at 0, audience toward +z). Drummer's right hand is at -x. */
const KIT={hat:[.44,.90,.42],snare:[.20,.67,.44],tom1:[.13,.90,.66],tom2:[-.19,.90,.66],floor:[-.44,.68,.40],crash1:[.56,1.17,.72],crash2:[-.52,1.20,.76],ride:[-.66,.96,.44]};
function drums(kit,theme,pop=false){
  const g=new THREE.Group();g.name='ultra-drums';const k=kit(g,theme),shell=pop?0xcfcac0:0x5a0f0d,chrome=0xc8ccd4,skin=0xd8d2c6,X=Math.PI/2;
  const drum=(p,r,h,rot=[0,0,0])=>k.at(p,rot,()=>{k.cyl([0,-h/2,0],r,h,shell,0);k.cyl([0,-.004,0],r*1.02,.014,chrome,1);k.cyl([0,-h+.004,0],r*1.02,.014,chrome,1);k.cyl([0,.001,0],r*.95,.008,skin,0);for(let i=0;i<8;i++){const a=i*Math.PI/4;k.box([Math.cos(a)*r*1.015,-h/2,Math.sin(a)*r*1.015],[.012,h*.80,.012],chrome,1)}});
  const stand=(x,z,h)=>{k.cyl([x,h/2,z],.010,h,chrome,1);for(let i=0;i<3;i++){const a=i*2.094+.4;k.beam([x,.17,z],[x+Math.cos(a)*.20,.01,z+Math.sin(a)*.20],.013,.013,chrome,1)}};
  // Twin kick drums facing the audience, each with an original ember-ring emblem.
  for(const x of [.27,-.31])k.at([x,.29,.86],[X,0,0],()=>{k.cyl([0,0,0],.275,.40,shell,0);for(const y of [-.19,.19])k.cyl([0,y,0],.288,.026,chrome,1);k.cyl([0,.202,0],.262,.008,0x131316,0);k.torus([0,.208,0],.165,.012,pop?0xffc22e:0xff4a22,3);if(pop){const q=(a,b)=>[a*.14,.210,-b*.14];for(const [a,b,w] of [[[.36,.92],[-.34,-.06],.030],[[-.42,.02],[.42,.06],.026],[[.34,.10],[-.32,-.96],.030]])k.beam(q(...a),q(...b),w,.006,0xffc22e,3)}else for(let i=0;i<5;i++){const a=i*1.2566-X;k.beam([Math.cos(a)*.155,.208,Math.sin(a)*.155],[Math.cos(a+2.513)*.155,.208,Math.sin(a+2.513)*.155],.007,.006,0xd8dce4,3)}});
  drum(KIT.snare,.178,.14,[.10,0,0]);drum(KIT.tom1,.150,.20,[.34,0,-.10]);drum(KIT.tom2,.165,.22,[.34,0,.10]);drum(KIT.floor,.205,.38);for(const a of [0,2.1,4.2])k.box([KIT.floor[0]+Math.cos(a)*.21,.24,KIT.floor[2]+Math.sin(a)*.21],[.012,.48,.012],chrome,1);stand(.20,.44,.52);
  // Each cymbal is a thing of its own, hung in its middle, so that it can swing when it is struck.
  const cym=(n,r,tilt)=>{const p=KIT[n],o=new THREE.Group(),c=kit(o,theme);stand(p[0],p[2]+.02,p[1]-.01);c.cyl([0,0,0],r,.005,0xc89a48,1);c.cyl([0,.004,0],r*.62,.005,0xd8ac58,1);c.cyl([0,.011,0],r*.22,.018,0xd8ac58,1);c.build('ultra-cymbal');o.position.set(...p);o.rotation.set(...tilt);o.userData.rest=o.quaternion.clone();k.at(p,tilt,()=>k.cyl([0,.03,0],.012,.024,0x17181c,0));(g.userData.cymbals||={})[n]=o;g.add(o)};
  cym('crash1',.225,[.10,0,.16]);cym('crash2',.235,[.10,0,-.16]);cym('ride',.265,[.16,0,-.18]);cym('hat',.175,[0,0,0]);k.cyl([KIT.hat[0],KIT.hat[1]-.022,KIT.hat[2]],.175,.005,0xc89a48,1);
  k.cyl([0,.48,-.02],.17,.09,0x141416,0);k.cyl([0,.22,-.02],.018,.44,chrome,1);
  k.build('ultra-drums');return g;
}
/* ---------- performances ---------- */
/* The voice in the song decides (BBVocals.stage, see vocals.js): microphone up from just before the first word to the end of the phrase,
 * short breaths included; lowered in instrumental parts, where the singer headbangs, claps, holds the microphone out to the crowd or
 * catches breath. Without an analysis the fixed two-bar plan runs as before. */
/* The Park: disco steps. disco: an arm straight up to one side with the hip out, then down across the body. roll: the forearms turn round each other. run: on the spot, knees high, a fist in the air. */
const POPSONG=['verse','disco','glide','raise','disco','point','glide','verse'],POPSOLO=['roll','disco','run','sway','clap','roll','run','skip','disco','cheer'];
const SONG=['verse','point','verse','raise','glide','point','verse','raise'],SOLO=['bang','sway','cheer','bang','clap','skip','horns','fist','ahead','hop'],LOWERED=new Set([...JUMPS,'sway','ahead','bang','horns','rest','clap','cheer','fist','groove','hair','roll','run']);
function singAct(d,mic,voice=()=>root.BBVocals?.stage||null){
  // Two-bar phrases: verse, scream over the crowd, crowd point, headbang, scream with the free arm thrown out.
  // The masked man never jumps, he is far too cool for that: a fist, the horns or an arm toward the audience instead.
  const pop=d.era==='pop',cool=!pop&&/vocalist$/.test(d.mesh?.name||''),grounded=(n,block)=>cool&&JUMPS.includes(n)?['fist','horns','ahead'][block%3]:n;
  const plan=pop?['verse','disco','roll','glide','run','raise','disco','roll']:['verse','point','verse','bang','scream','raise','glide','bang'],m=mover(d,{who:'singer',stance:.17,y:0,prop:[.13,.276,.380]}),h={p:V(.25,1.0,.2),d:V(.2,-1,.2),b:V(1,0,0),o:V(1,-.6,-.4),c:.4},mo=d.info.mouth;let last=null,rose=false,rising='jump',lift=1,jaw=0,open=0,clapping=0,winding=0;
  // Where the microphone hangs when it is not at the lips: position and direction of the handle.
  const moment=root.BBUltraPerformer.moments('singer'),low={p:V(-.34,1.02,.26),d:V(-.15,-.75,.60)},tmp=V(),q=new THREE.Quaternion(),q2=new THREE.Quaternion(),q3=new THREE.Quaternion(),kh=d.info.upperarm_l.head.y/1.475;
  // Bind frame of the real grip. A limited wrist can disagree with the requested pose.
  const finger=d.info.middle_01_r.head.clone().sub(d.info.hand_r.head).normalize(),normal=d.info.index_01_r.head.clone().sub(d.info.pinky_01_r.head).cross(finger).normalize().negate(),
    handle=finger.clone().cross(normal).normalize(),offset=finger.clone().multiplyScalar(.088).addScaledVector(normal,-.030),meet=V(),seat=V(),clapPole=V(),
    pad=.76*d.info.middle_01_l.head.distanceTo(d.info.hand_l.head),mass=cool?.80:1;
  d.clapSeed=cool?24:7;
  const fingers=[.3,.3,.3,.3],point=[.05,.78,.86,.9],horns=[.04,.92,.92,.05],relax=[-.065,0,.045,.085];
  const hang={x:1,v:0},free={},low3={},K={chin:0,turn:0,air:0,quick:0,slow:0,clap:0,wind:0,rest:0,loud:0,wing:0,pump:0,fling:0,roll:0,run:0};return {plan,current:'verse',get lift(){return 1-lift},tick(ph,e,t,moving){if(t===last)return;const dt=last===null?0:clamp(t-last,0,.12),first=last===null;last=t;const v=moving?voice():null,block=Math.floor(Math.max(0,ph)/8),k=1-Math.exp(-dt*5);
    // A long, loud phrase gets its scream in the fourth block; a pause of under a bar is just a lowered hand.
    // In the instrumental parts the song's own quiet and lift choose what the free hand does.
    // On the drop, and while the song lifts after a quiet passage, the singer jumps with the DJ's winding arm.
    const N=root.BBUltraNeon,m0=spared(d,moment(ph,moving,d),K),extra=moving&&N?.song?.live&&N.song.since<4.5&&N.song.since>=0?'rise':m0,own=!moving?'rest':d.social.duet?(!v||v.mic?'verse':'groove'):!v?plan[block%plan.length]:v.mic?(block%8===7&&e>.55&&v.voice?'scream':(pop?POPSONG:SONG)[block%SONG.length]):v.since<1.2||v.left<.9?'groove':(pop?POPSOLO:SOLO)[block%SOLO.length],name=this.current=grounded(moving&&extra&&!d.social.duet&&(LOWERED.has(own)||!v&&own!=='scream')&&(!v||v.left>1.2)?extra==='rise'||extra==='jump'?rising=rose?rising:anyJump(ph):extra:own,block);rose=extra==='rise'||extra==='jump';
    // sway and glide: arms straight out to the sides, rocking up and down, down on every other beat, while the hips swing. In glide the singer sings, so the microphone stays at the lips.
    const half0=(ph*.5)%1,reachUp=ease(clamp(Math.cos(half0*Math.PI*2)*1.9*.5+.5)),spin=winds(d,false,ph,1),reach=.085*d.radius;
    const pose={sway:{pitch:-.05,yaw:.14*Math.sin(ph*.39),lean:.02,bang:.10,hips:1,sway:0},glide:{pitch:-.05,yaw:.18,lean:.04,bang:.12,hips:.85,sway:0},verse:{pitch:-.04,yaw:.22*Math.sin(ph*.39),lean:.10,bang:.35},point:{pitch:-.10,yaw:.35,lean:.12,bang:.25},bang:{pitch:.12,yaw:0,lean:.20,bang:.80,whip:1,whirl:spins(ph,1)},scream:{pitch:-.34,yaw:0,lean:-.10,bang:.15},raise:{pitch:-.16,yaw:-.12,lean:.02,bang:.4},rest:{pitch:.06,yaw:.1,lean:.03},
      clap:{pitch:-.10,yaw:.20*Math.sin(ph*.2),lean:.02,bang:.30,sway:.05},cheer:{pitch:-.05,yaw:-.18,lean:.16,bang:.20,sway:.04},fist:{pitch:-.08,yaw:.12,lean:.06,bang:.50},groove:{pitch:.05,yaw:.55*Math.sin(ph*.13+1),lean:.05,bang:.35,sway:.06},hair:{pitch:.04,yaw:.18,lean:.02,bang:.05,sway:.04},horns:{pitch:-.08,yaw:-.10,lean:.08,bang:.45},jump:{pitch:-.02,yaw:.06,lean:.05,bang:.20,jump:1,sway:.01},skip:{pitch:-.02,yaw:0,lean:.06,bang:.20,jump:1,side:.13,sway:.01},hop:{pitch:-.04,yaw:.05,lean:.05,bang:.20,jump:1,sway:.01},ahead:{pitch:-.06,yaw:.14,lean:.13,bang:.30,sway:.03},disco:{pitch:-.10*reachUp,yaw:.10+.34*reachUp,lean:.04,bang:.15,hips:1.15,sway:0},roll:{pitch:.06,yaw:.22*Math.sin(ph*Math.PI*.25),lean:.10,bang:.30,hips:.8,low:.35,sway:0},run:{pitch:-.04,yaw:.05,lean:.08,bang:.15,march:1,sway:.01}}[name];
    // Every fourth part one shoe goes up on the monitor, like a captain at the rail.
    if(moving&&!d.social.duet&&STEADY.has(name)&&Math.floor(Math.max(0,ph)/8)%4===2){pose.prop=1;pose.lean=(pose.lean||0)+.07;pose.sway=.02}
    // Air first: a deep breath just before a phrase. On a loud word the chest is thrown back, and the microphone goes with the head.
    const soon=!moving||LOWERED.has(name)&&!v?0:v?(v.breath<.42?1:0):ph%8>7.35?1:0;soft(K,'air',soon,(soon?12:7)*d.weight.rate,dt);
    const shout=open*(name==='scream'?1:clamp((e-.45)*1.6));soft(K,'quick',shout,15,dt);soft(K,'slow',shout,2.6,dt);pose.breathe=K.air;pose.recoil=clamp(K.quick-K.slow);
    pose.clap=name==='clap';pose.bang*=mass;
    const L=m.step(ph,e,t,moving,pose);
    // The hand travels at a steady pace and eases in and out: quick up (in place as the word comes), unhurried down.
    // Only the fraction after the cue belongs to the new pose.
    const age=!moving||K.pose===name?dt:Math.min(dt,Math.max(0,ph%1)/d.tempo);K.pose=name;
    const goal=LOWERED.has(name)?1:0;lift=first?(hang.x=goal):travel(hang,goal,goal<hang.x?.40:.74/d.weight.rate,age);const out=lift;
    // Vary the syllable length while the microphone is up; held open on the scream; closed between the words when the voice is known.
    open+=((!v||v.voice?1:0)-open)*(first?1:1-Math.exp(-dt*16));const sing=(name==='scream'?.95:root.BBUltraPerformer.articulation(ph,e))*open;const word=(1-out)*open*L;jaw=moving&&!v?.hush?Math.max(sing*(1-out)*L,name==='cheer'||name==='fist'?.30*accent(ph)*L:0,.22*K.air*(1-open)*L):0;
    d.express(t,feel(d,{...{sway:{smile:.50,brow:.25,blink:.25},glide:{smile:.25,brow:.40,blink:.20},verse:{frown:.16*Math.max(0,Math.sin(ph*.19)),smile:.22*Math.max(0,-Math.sin(ph*.19)),brow:.08+.25*Math.max(0,Math.sin(ph*.8))},point:{smile:.45,brow:.45},bang:{frown:.55,blink:.5},scream:{frown:.8,blink:.30},raise:{smile:.60,brow:.50},rest:{smile:.40},clap:{smile:.65,brow:.40},cheer:{smile:.55,brow:.60},fist:{frown:.35,smile:.30},groove:{smile:.35,brow:.10},hair:{smile:.35,brow:.15},horns:{smirk:.45,brow:.12},jump:{smile:.45,brow:.35},skip:{smile:.60,brow:.35},hop:{smile:.55,brow:.40},ahead:{smile:.30,brow:.40,smirk:.2},disco:{smile:.60,brow:.35},roll:{smile:.70,brow:.30},run:{smile:.65,brow:.45}}[name],jaw:jaw*.42,sing:moving&&!v?.hush?word*(name==='scream'?.62:.18+.30*sing+.12*e):0,lips:moving&&word>.03&&name!=='scream'?root.BBUltraPerformer.vowel(ph):null,smirk:name==='rest'||name==='groove'?.45:0}));
    const beat=.05*Math.cos(ph*Math.PI*2)*L,hit=accent(ph,5)*L;
    // Overhead clap: the free hand meets the one that holds the microphone. The path is added after the easing, so it never lags.
    const ease3=soft(K,'rest',name==='verse'?1-(v?open:.5+.5*Math.sin(ph*.39)):0,2.2,dt),loud=soft(K,'loud',word,7,dt);clapping=soft(K,'clap',name==='clap'?1:0,9,age);winding=soft(K,'wind',name==='jump'?1:0,9,age);const turn=winds(d,winding>.01,ph),half=ph*Math.PI,wind=winding*L*d.radius,wing=soft(K,'wing',name==='sway'||name==='glide'?1:0,6,age),flap=wing*L*swayAt(half+Math.PI*.5),applaud=ease(clapping)*m.c.live,cl=claps(ph,1,d.tempo,0,d),cr=claps(ph,-1,d.tempo,0,d);
    // The head absorbs the end of a turn and settles into a landing before aiming the mic.
    if(d.id==='singer'&&!reduced?.matches){
      const tilt=d.bones.spine_03.rotation.y;
      if(first)K.turn=tilt;
      const lag=clamp(soft(K,'turn',tilt,22,dt)-tilt,-.08,.08)*L;
      d.bones.head.rotation.y+=.44*lag;
      d.bones.head.rotation.x+=soft(K,'chin',clamp((d.dip||0)*.62,0,.065),26,dt)*L
    }
    // Microphone in the right hand: its head rides just in front of the lips, whatever the head does.
    const H=d.bones.head,hp=d.local(H,V()),hq=d.worldQ(H,q).clone(),lips=V(mo[0],mo[1],mo[2]).sub(d.info.head.head).applyQuaternion(hq).add(hp),fwd=V(0,0,1).applyQuaternion(hq);
    // Lowered, the arm hangs and the fist closes round the microphone as round a rail: thumb and head of the microphone forward, wrist straight.
    // The first three numbers are the head of the microphone, the last three point to its tail.
    const lowTo={sway:[-.67,1.27*kh,.20,-.10,-.95,-.10],clap:[-.061,cool?1.90:1.858,.12,0,-.55,.83],cheer:[-.30,(1.46+beat*.4)*kh,.60,0,-.80,-.60],fist:[-.31,1.00*kh,.31,0,-.66,-.75],groove:[-.31,(1.00+beat*.3)*kh,.31,0,-.66,-.75],jump:[-.34,1.10*kh,.41,0,-.94,-.34],skip:[-.38,1.10*kh,.34,0,-.94,-.34],hop:[-.38,1.10*kh,.34,0,-.94,-.34],ahead:[-.31,.98*kh,.31,0,-.60,-.80],roll:[-.02,1.22*kh,.36,-.80,-.55,.15],run:[-.26,1.14*kh,.34,-.15,-.90,-.30]}[name]||[-.31,.90*kh,.28,0,-.45,-.89],unit=()=>tmp.copy(low.d).normalize();
    if(first){low.p.set(lowTo[0],lowTo[1],lowTo[2]);low.d.set(lowTo[3],lowTo[4],lowTo[5]).normalize()}else{['x','y','z'].forEach((a,i)=>{soft(low.p,a,lowTo[i],8.5,age);soft(low.d,a,lowTo[i+3],8.5,age)})}
    const down=V(-.36-.10*Math.sin(ph*.39),-.62+.30*loud,.70+.10*loud).applyQuaternion(hq).normalize(),head=lips.clone().addScaledVector(fwd,.038+.012*loud+.022*clamp(K.quick-K.slow));head.lerp(low.p,out);const pumping=soft(K,'pump',JUMPS.includes(name)?1:0,9,dt)*L*(d.leap?.pump||0);head.y+=(.15*flap+(.46-.24*winding)*pumping)*out;head.x-=.06*pumping*out;head.z+=.048*Math.sin(Math.PI*out);const rolling=soft(K,'roll',name==='roll'?1:0,8,dt)*L*out,march=soft(K,'run',name==='run'?1:0,8,dt)*L*out;head.y-=reach*rolling*Math.sin(spin)+.10*march*Math.cos(ph*Math.PI);head.z-=reach*rolling*Math.cos(spin);down.lerp(unit(),out).normalize();
    const grip=head.clone().addScaledVector(down,.115),back=V(-.85,.05,.45).lerp(tmp.set(-1,0,.05),out).lerp(tmp.set(-.15,.25,-1),wing*out);back.addScaledVector(down,-back.dot(down)).normalize();
    if(applaud*out>.001){const w=applaud*out,T=q2.identity().slerp(facing(cr.d,cr.b,q3).multiply(facing(V(.06,.99,.12),V(-.99,.06,0)).invert()),w);down.applyQuaternion(T);back.applyQuaternion(T);grip.addScaledVector(cr.o,w*kh);head.copy(grip).addScaledVector(down,-.115)}
    const dir=back.clone().cross(down).normalize();
    d.reach('r',grip.clone().addScaledVector(dir,-.088).addScaledVector(back,.030),V(-.85,-.8,-.1).lerp(tmp.set(-.90+.30*K.fling,-.35-.60*K.fling,-.55+.32*clapping+.30*K.fling),out),dir,back);d.hand('r',[.78,.80,.84,.88],.75+1.1*applaud);
    // The handle follows the solved hand through the swing. The grille still follows the mouth while singing.
    const hand=d.bones.hand_r,actual=d.worldQ(hand,q2);
    seat.copy(offset).applyQuaternion(actual).add(d.local(hand,tmp));
    down.copy(handle).applyQuaternion(actual);
    mic.position.copy(seat).addScaledVector(down,-.115);mic.quaternion.setFromUnitVectors(tmp.set(0,-1,0),down);
    const thrown={p:V(.33,1.08*kh,.32),d:V(-.12,.90,.30),b:V(.45,.20,-.85),o:V(.62,-1,-.25),c:1.0},side_={p:V(.67,1.30*kh,.18),d:V(.94,.10+.30*flap,.28),b:V(-.06,1,-.12),o:V(.5,-.8,-.5),c:.07},w={sway:side_,glide:side_,verse:{p:V(.40,1.02+beat*.5,.30),d:V(.15,.10,1),b:V(.35,.9,-.1),o:V(1,-.8,-.3),c:.32},point:{p:V(.50,1.42+beat,.44),d:V(.35,.30,1),b:V(.2,1,-.3),o:V(1,-.5,0),c:.12},bang:{p:V(.30,.94,.20),d:V(-.2,-.75,.6),b:V(.8,.2,.5),o:V(1,-.2,-.6),c:.45},scream:{p:V(.56,1.10+beat,-.02),d:V(.55,-.62,.45),b:V(.45,.25,-.85),o:V(.3,-.4,-1),c:.10},raise:{p:V(.36,1.86+beat,.12),d:V(.08,1,.05),b:V(.1,0,-1),o:V(1,-.2,0),c:.92},rest:{p:V(.28,.92,.08),d:V(.05,-1,.12),b:V(1,0,.1),o:V(.8,-.4,-.7),c:.30},
      clap:{p:V(palm(d),cool?1.76:1.72,.19),d:cl.d,b:cl.b,o:V(1,-.3,-.1),c:.04+cl.curl},cheer:{p:V(.365,1.52,.19),d:V(-.42,.86,.12),b:V(.45,.30,-.80),o:V(1,-.2,-.2),c:.22},fist:{p:V(.30,1.60+.20*hit,.16),d:V(.05,1,.12),b:V(.1,0,-1),o:V(1,-.2,0),c:.95},groove:{p:V(.29,.93+beat*.4,.10),d:V(.05,-1,.14),b:V(1,0,.1),o:V(.8,-.4,-.7),c:.30},skip:thrown,hop:thrown,jump:{p:V(.40,1.60*kh,.22),d:V(.10,.95,.15),b:V(0,.15,-1),o:V(1,-.35,-.1),c:1.0},ahead:{p:V(.27,1.43*kh+beat*.5,.60),d:V(.04,.06,1),b:V(-.10,1,-.10),o:V(1,-.6,0),c:.12},disco:{p:V(.10+.46*reachUp,(.98+.98*reachUp)*kh,.36-.16*reachUp),d:V(-.55+.95*reachUp,-.55+1.45*reachUp,.40),b:V(.35,.45,-.75),o:V(1,-.5,-.2),c:.1},roll:{p:V(.13,1.22*kh+reach*Math.sin(spin),.36+reach*Math.cos(spin)),d:V(-1,.05,.12),b:V(0,.45,1),o:V(1,-.75,-.25),c:.80},run:{p:V(.34,(1.62+.16*Math.cos(ph*Math.PI))*kh,.16),d:V(.05,1,.12),b:V(.1,0,-1),o:V(1,-.2,0),c:.95},hair:name==='hair'?raised(d,'l','hair',ph):null,horns:name==='horns'?raised(d,'l','horns',ph):null}[name];if(ease3>.01&&name==='verse'){w.p.lerp(V(.30,.94,.12),ease3*.85);w.d.lerp(V(.05,-.8,.45),ease3*.85).normalize();w.b.lerp(V(1,.15,.1),ease3*.85).normalize();w.c+=.10*ease3}if(name==='hair')w.c=.26;if(name==='horns')w.c=.5;
    const fling=soft(K,'fling',name==='skip'||name==='hop'?1:0,9,age)*L*(d.leap?.pump||0);if(first){h.p.copy(w.p);h.o.copy(w.o);h.c=w.c}const pace=name==='roll'?22:name==='clap'?12:['fist','hair','disco','run'].includes(name)?13:8.5;for(const a of 'xyz'){soft(h.p,a,w.p[a],pace,age);soft(h.o,a,w.o[a],8,age)}soft(h,'c',w.c,10,age);unfold(aim(free,w.d,w.b,pace,age).q,h.d,h.b);if(applaud>.001)blend(h.d,h.b,cl.d,cl.b,applaud);tmp.copy(h.p).addScaledVector(cl.o,applaud*kh);
    clapPole.copy(h.o);
    if(name!=='hair')trailArm(d,tmp,clapPole,1-applaud);
    if(applaud>.001){
      // The free palm stops against the fingers around the handle. Lead with the elbow and release it last.
      const close=ease((cl.u-.71)/.27)+1-ease(cl.u/.25),touch=ease((cl.u-.83)/.17)+1-ease((cl.u-.16)/.14);
      clapPole.y-=.26*(1-close)*applaud;clapPole.z-=.18*(1-close)*applaud;
      meet.copy(seat).addScaledVector(h.d,-pad);meet.x+=(cool?.047:.042)+2*cl.o.x*kh;
      tmp.lerp(meet,touch*applaud*out)
    }
    tmp.x+=.21*Math.sin(turn)*wind+.08*fling;tmp.y+=-.17*Math.cos(turn)*wind+.16*flap+.50*fling;tmp.z+=.05*Math.cos(turn)*wind-.10*fling+.070*Math.sin(Math.PI*applaud);
    d.reach('l',tmp,clapPole,h.d.clone().add(V(.45*Math.sin(turn)*wind,0,0)).normalize(),h.b);
    // Let the index lead and the little finger settle last, even when a
    // gesture is interrupted. Keep the microphone grip independent.
    const shape=name==='point'||name==='ahead'||name==='disco'?point:name==='horns'?horns:null;
    const loose=name==='rest'||name==='groove'||name==='verse'||name==='sway'||name==='glide';
    for(let i=0;i<4;i++){
      const target=shape?shape[i]:clamp(h.c+(loose?relax[i]:0));
      fingers[i]+=(target-fingers[i])*(first?1:1-Math.exp(-dt*(18-i*2)));
    }
    d.hand('l',fingers,.3+h.c*.5,.2,Math.min(1,applaud*1.15)*cl.flat);
  }};
}
const CLOSE=1.3,CHORDS=[[.50,.55,.57,.64],[.64,.55,.46,.70],[.44,.55,.66,.52],[.58,.55,.70,.48]],LICKS=[[.24,.28,.34,.29],[.34,.31,.27,.24],[.27,.27,.34,.31],[.31,.24,.28,.34]];
function guitarAct(d,gtr,bass=false){
  // The whole bass a little smaller than it was drawn; hands and strap follow through at().
  const SIZE=bass?.86:1;gtr.scale.setScalar(SIZE);
  // The strap runs from the upper horn over the left shoulder and down the back, following spine and guitar.
  const tangent=V(),outward=V(),SEG=30,ribbon=Array.from({length:SEG},()=>V()),geo=new THREE.BufferGeometry(),pos=new THREE.BufferAttribute(new Float32Array(SEG*6),3),idx=[];for(let i=0;i<SEG-1;i++)idx.push(i*2,i*2+1,i*2+2,i*2+1,i*2+3,i*2+2);
  geo.setAttribute('position',pos);geo.setIndex(idx);const belt=new THREE.Mesh(geo,new THREE.MeshBasicMaterial({color:0x1d120d,side:THREE.DoubleSide,fog:false}));belt.name='ultra-strap';belt.frustumCulled=false;d.group.add(belt);
  const rest=[[.06,1.27,.185],[.105,1.42,.165],[.125,1.545,.075],[.115,1.565,-.02],[.06,1.45,-.15],[-.08,1.25,-.17],[-.20,1.09,-.10]].map(p=>V(p[0],p[1],bass&&p[2]>0?p[2]+.045:p[2]).multiplyScalar(d.info.upperarm_l.head.y/1.475)),pts=[V(),...rest.map(()=>V()),V()],curve=new THREE.CatmullRomCurve3(pts,false,'centripetal'),bp=V(),bq=new THREE.Quaternion();
  function strap(at){const B=d.bones.spine_03,h=d.info.spine_03.head;d.local(B,bp);d.worldQ(B,bq);pts[0].copy(at(bass?.205:.150,.185,-.012));rest.forEach((r,i)=>pts[i+1].copy(r).sub(h).applyQuaternion(bq).add(bp));pts[pts.length-1].copy(at(bass?-.33:-.285,bass?.12:.205,-.015));
    // Use the two neighbouring samples for the tangent instead of sampling the spline three times.
    for(let i=0;i<SEG;i++)curve.getPoint(i/(SEG-1),ribbon[i]);
    for(let i=0;i<SEG;i++){const c=ribbon[i],t=tangent.subVectors(ribbon[Math.min(SEG-1,i+1)],ribbon[Math.max(0,i-1)]),o=outward.set(c.x-bp.x,0,c.z-bp.z),w=t.cross(o).normalize().multiplyScalar(.024);pos.setXYZ(i*2,c.x+w.x,c.y+w.y,c.z+w.z);pos.setXYZ(i*2+1,c.x-w.x,c.y-w.y,c.z-w.z)}pos.needsUpdate=true}
  const m=mover(d,{who:bass?'bassist':'guitarist',stance:.175,turn:-.10,prop:[bass?.31:.15,.276,.410]}),plan=bass?['groove','walk','low','bang','prop','leap','swing','high']:['riff','high','wind','bang','lead','lean','prop','low'],moment=root.BBUltraPerformer.moments(bass?'bassist':'guitarist'),away={l:leave(),r:leave()},K={who:'guitarist',tilt:.36,ride:0,slack:0,swing:0,g0:.55,g1:.55,g2:.55,g3:.55},loose={x:0,v:0},hangs=bass?1:.42;let last=null,fret=.34,center=V(),ring={x:0,v:0};
  const tether={x:0,y:0,z:0},lag=V(),body=V(),basis=new THREE.Matrix4();
  // Hand q between its place on the strings and a moment in the air: out in front of the instrument and up, never through it.
  const hand=(q,dt,what,ph,p,o,dir,back,curl,th,spread=0)=>{const g=away[q].at(d,q,what&&FREE[what]?.includes(q)?what:null,dt,ph),w=g?.w||0;let flat=0;if(g){
    p.lerp(g.p,w);p.z+=.15*Math.sin(Math.PI*w);p.x+=side[q]*.06*Math.sin(Math.PI*w);o.lerp(g.o,w);blend(dir,back,g.d,g.b,w);curl=curl.map((c,i)=>c+(g.c[i]-c)*w);th+=(g.t-th)*w;spread*=1-w;flat=(g.f||0)*w}d.reach(q,p,o,dir,back);if(g)d.hand(q,curl,th,spread,flat)};
  /* Both hands off: the instrument hangs in its strap, neck down, and swings a little. It drops as the hands leave and is caught as they come back. */
  function letGo(on,dt,ph,L){travel(loose,on?1:0,on?.80:.62,dt);const goal=loose.x*(.055*Math.sin(ph*Math.PI*.5)*L)+(1-loose.x)*(.030*Math.sin((ph-.35)*Math.PI*.5)*L-.55*(d.dip||0)-.022*(d.drive||0)*accent(ph-.065,6))+(on?-.10:.06)*loose.v*.35;for(let n=Math.ceil(dt*120),h=n?dt/n:0;n>0;n--){ring.v+=((goal-ring.x)*(bass?35:46)-ring.v*(bass?6:6.5))*h;ring.x+=ring.v*h}return loose.x*hangs}
  return {plan,get loose(){return loose.x*hangs},current:'riff',tick(ph,e,t,moving){if(t===last)return;const dt=last===null?0:clamp(t-last,0,.12);last=t;const pair=d.social.duet,extra=spared(d,moment(ph,moving,d),K),name=(away.r.x||winds(d,false),!moving)?'rest':pair?'duet':extra==='rise'?(bass?'leap':'wind'):plan[Math.floor(Math.max(0,ph)/8)%plan.length],free=extra&&extra!=='rise'?extra:name==='wind'?name:null;this.current=free||name;
    const pickAt=stroke(ph,bass,e),f0=force(pickAt.n,bass?5:9),hard=f0+(force(pickAt.n+1,bass?5:9)-f0)*pickAt.up,dig=moving?(bass?.6:1)*accent(ph+.075,4.5)*hard:0;
    const inward=bass?1:-1,L=m.step(ph,e,t,moving,Object.assign(free?{clap:{pitch:-.10,yaw:inward*.10,lean:.02,bang:.25,sway:.06},hair:{pitch:.04,yaw:-inward*.15,lean:.02,bang:.05,sway:.04},horns:{pitch:-.10,yaw:0,lean:.06,bang:.40},look:{pitch:.04,yaw:inward*.85,lean:.06,bang:.35,sway:.05},wind:{pitch:-.02,yaw:.06,lean:.05,bang:.20,sway:.01,jump:1},point:{pitch:-.02,yaw:.24*Math.sin(ph*.55),lean:.13,bang:.25,sway:.03}}[free]:{groove:{pitch:.12,yaw:-.22,lean:.06,bang:.45,sway:.05},walk:{pitch:.24,yaw:.30,lean:.02,bang:.30,sway:.06},swing:{pitch:.10,yaw:.06,lean:.04,bang:.60,sway:.02},riff:{pitch:.20,yaw:.22,lean:.10,bang:.55},lead:{pitch:.30,yaw:.38,lean:-.06,bang:.12,sway:.05},bang:{pitch:.12,yaw:0,lean:.22,bang:.80,whip:1,whirl:spins(ph,bass?2:3)},rest:{pitch:.10,yaw:.1,lean:.04},
      // One shoe on the monitor; the neck of the instrument high; low and wide with the hair flying.
      duet:{pitch:.03,yaw:0,lean:.03,bang:.40,sway:.05},prop:{pitch:.12,yaw:-.10,lean:.16,bang:.55,sway:.03,prop:1},high:{pitch:-.12,yaw:.20,lean:-.10,bang:.12,sway:.04},low:{pitch:.18,yaw:0,lean:.26,bang:.80,low:1,sway:.02,whip:.75},
      // The leap: off the floor between the beats. The lean: far back, the neck almost upright, slowly from side to side.
      leap:{pitch:.06,yaw:0,lean:.10,bang:.25,sway:.01,jump:1,side:Math.floor(ph/8)%16>7?bass?.12:.10:0},lean:{pitch:-.16,yaw:.16*Math.sin(ph*.39),lean:-.38,bang:.10,sway:.075}}[name],{dig,clap:free==='clap'}));
    d.express(t,feel(d,free?{clap:{smile:.75,brow:.40},hair:{smile:.35,brow:.15},horns:{smirk:.45,brow:.12},look:{smile:.80,brow:.35},wind:{smile:.45,brow:.35},point:{smile:.60,brow:.35}}[free]:{riff:{frown:.40,grit:bass?0:.30*accent(ph),smirk:bass?.55:0,gx:.15,gy:-.18,focus:.88},lead:{grit:.45+.40*Math.max(0,Math.sin(ph*.35)),brow:.45,blink:.45+.35*Math.sin(ph*.7)},bang:{frown:.35,grit:.80},swing:{smile:.70,brow:.35},groove:bass?{smirk:.85,brow:.10}:{smile:.45,brow:.12},walk:{smile:.12,smirk:bass?.6:.2,frown:.20,gx:.18,gy:-.21,focus:.9},rest:bass?{smirk:.6}:{smile:.30},duet:{smile:.70,brow:.30},prop:{grit:.45,brow:.25,smirk:.3},high:{brow:.50,grit:.30+.35*Math.max(0,Math.sin(ph*.35)),blink:.40},low:{frown:.45,grit:.65},leap:{smile:.40,brow:.35},lean:{brow:.45,blink:.45,grit:.25*Math.max(0,Math.sin(ph*.35))}}[name]));
    // The guitar hangs from the body: it follows the lower spine, so hands and strings always move together.
    const S=d.bones.spine_01,sp=d.local(S,V()),sq=d.worldQ(S,new THREE.Quaternion()).clone(),swing=soft(K,'swing',name==='swing'?1:0,3.2,dt),lift=swing*L*swayAt((ph-.5)*Math.PI),tilt=.27*lift+soft(K,'tilt',{lead:.52,high:.86,lean:1.0,prop:.46,low:.24,duet:.50,swing:.45}[name]||.36,7.5,dt),slack=letGo(!!free&&FREE[free]==='lr',dt,ph,L),n=V(.905-.20*slack,tilt*(1-Math.min(1,slack))-.78*slack+ring.x,.06+.13*slack).normalize(),f=V(-.02,.14,1);f.addScaledVector(n,-f.dot(n)).normalize();const u=f.clone().cross(n).normalize();
    for(const v of [n,f,u])v.applyQuaternion(sq);const ride=soft(K,'ride',name==='lean'?1:0,6.5,dt);center.copy(sp).add(V((bass?-.12:-.05-.03*ride)-.035*slack,(bass?.020:.022+.055*ride)-.075*slack+.045*lift,(bass?.195:.205)+.012*slack).applyQuaternion(sq));// The strap takes a fraction of the body's acceleration. Solve both hands on the delayed instrument.
    body.copy(center).add(d.group.position);
    if(!dt||d.cut){tether.x=body.x;tether.y=body.y;tether.z=body.z;if(tether._v)tether._v.x=tether._v.y=tether._v.z=0}
    const W=bass?10:15;
    lag.set(soft(tether,'x',body.x,W,dt)-body.x,soft(tether,'y',body.y,W,dt)-body.y,soft(tether,'z',body.z,W,dt)-body.z).clampLength(0,.085);
    center.addScaledVector(lag,bass?.28:.20);
    if(bass)center.addScaledVector(u,.015+.009*L*(accent(ph-.09,4)-.5)).addScaledVector(f,-.007);gtr.position.copy(center);gtr.quaternion.setFromRotationMatrix(basis.makeBasis(n,u,f));
    const at=(x,y,z)=>center.clone().addScaledVector(n,x*SIZE).addScaledVector(u,y*SIZE).addScaledVector(f,z*SIZE);
    // Left hand: chord shapes change every other beat; the lead part climbs the neck from place to place. The hand leaves early and is there on the beat, then stays put.
    const on=Math.max(0,ph)+.15;
    const c4=moving?1:.4,steps=[.44,.38,.49,.34],goal=bass?(moving?(name==='swing'||swing>.05?.39:name==='walk'?[.47,.42,.37,.32][Math.floor(on)%4]:[.47,.47,.40,.44][Math.floor(on/2)%4]):.45):name==='lead'||name==='high'||name==='lean'?LICKS[Math.floor(chance(Math.floor(on/8),83)*LICKS.length)][moving?Math.floor(on)%4:0]:moving?steps[Math.floor(on/2)%4]:.42;if(!dt)K.fret=goal;
    const slideTime=K.goal===goal?dt:Math.min(dt,(K.part!==name?ph%1:on%1)/d.tempo);
    K.part=name;K.goal=goal;fret=soft(K,'fret',goal,bass?34:39,slideTime);const slide=clamp(Math.abs(goal-fret)*16),chord=CHORDS[Math.floor(on/2)%4].map((x,i)=>soft(K,'g'+i,x,26,dt)),runs=moving&&(bass||name==='lead'||name==='high'||name==='lean');
    // The palm lies under and behind the neck, thumb behind it; the fingers come round from below and press the strings from the front.
    const dd=f.clone().multiplyScalar(.95).addScaledVector(u,.28).addScaledVector(n,-.14).normalize(),db=u.clone().multiplyScalar(-1).addScaledVector(f,.28);db.addScaledVector(dd,-db.dot(dd)).normalize();
    const wig=.06*L*Math.sin(ph*Math.PI*(name==='lead'||name==='high'?4:2)),grip=[0,1,2,3].map(i=>{const x=runs?[.50,.55,.58,.64][i]-(i===1?0:.13*L*Math.max(0,Math.sin(ph*Math.PI*(bass?1:2)-i*1.6))):.55+(chord[i]-.55)*c4;return x+(i===1?-wig*.3:wig*.5)-.10*slide*(i===1?.4:1)});d.hand('l',grip,.10,.30);
    hand('l',dt,free,ph,at(fret,-.001,.049).sub(d.held('l',d.tip('l','middle'),dd,db)),V(.75,-1,-.35),dd,db,grip,.10,.30);
    // Right hand: snapped down through the strings on each eighth, unhurried up between; hard on the beat, lighter off it, never two bars the same.
    const s=pickAt.s,amp=(bass?.015:.052)*hard*L,turned=(bass?.98:.80)+.8*Math.max(0,tilt-.36),rd=u.clone().multiplyScalar(-Math.sin(turned)).addScaledVector(n,Math.cos(turned)).addScaledVector(f,-.12).addScaledVector(u,(bass?.03:.10)*s*L).normalize(),rb=f.clone().addScaledVector(u,.10+(bass?.03:.13)*s*L);rb.addScaledVector(rd,-rb.dot(rd)).normalize();
    // The thumb strikes the strings, down on each eighth and up between; the other fingers lie stretched and loose below them.
    // Short alternating finger releases under the thumb. Keep the thumb's crossing phase independent.
    const pluck=bass?L*hard*accent(ph*2,5)*.064:0,other=bass?(pickAt.n%2?1-pickAt.up:pickAt.up):0;
    const roll=(bass?.068:.10)*s*L,pick=[.13-roll*.3+pluck*(1-other),.12-pluck*other,.15,.20],th=.22+roll;d.hand('r',pick,th,CLOSE);
    hand('r',dt,free,ph,at(.05,s*amp,.048+.006*s*s).sub(d.held('r',d.tip('r','thumb'),rd,rb)),V(-1,-.15+(bass?.060:.095)*L*hard*swayAt((ph+(bass?.06:.042))*Math.PI*4+Math.PI*.5),-.50),rd,rb,pick,th,CLOSE);
    strap(at);
  }};
}
/* ---------- the synth player (The Park) ---------- */
/* Two keyboards, one over the other on an A-frame, between the player and the audience. Metres from the player's mark. */
const KEYS={low:{y:.915,z:.37},high:{y:1.045,z:.53}};
function synth(kit,theme){const g=new THREE.Group(),k=kit(g,theme),body=0x15161b,pale=0xd9d6cc;g.name='ultra-synth';
  const board=({y,z},w,c,lit)=>{k.box([0,y,z+.03],[w,.075,.30],c,0);k.box([0,y+.045,z-.045],[w-.10,.022,.135],0xf2f0e8,0);const n=Math.round((w-.10)/.0235);for(let i=1;i<n;i++)k.box([-(w-.10)/2+i*(w-.10)/n,y+.0562,z-.045],[.0016,.002,.134],0x35363c,0);
    for(let i=0;i<n;i++)if([0,1,3,4,5].includes(i%7))k.box([(w-.10)/2-(i+1)*(w-.10)/n,y+.060,z-.018],[.013,.016,.082],0x101114,0);
    k.box([0,y+.045,z+.105],[w-.06,.018,.13],c===pale?0xb9b5a8:0x23252c,0);k.box([w*.16,y+.056,z+.11],[.16,.006,.045],lit,3);for(let i=0;i<8;i++)k.cyl([-w*.40+i*.052,y+.062,z+.115],.011,.018,i%3?0x8d97aa:0xd24a3c,1);
    k.box([0,y-.005,z+.182],[w-.02,.055,.006],lit,3);for(const s of [-1,1])k.box([s*(w/2-.012),y+.01,z+.03],[.026,.10,.31],c===pale?0x7a5636:0x2b2d35,0)};
  board(KEYS.low,1.06,body,0xffd23c);board(KEYS.high,.86,pale,0x5ab4ff);
  for(const s of [-1,1]){k.beam([s*.47,0,.66],[s*.40,KEYS.high.y-.03,.52],.030,.030,0xb9bdc6,1);k.beam([s*.47,0,.12],[s*.42,KEYS.high.y-.10,.55],.030,.030,0xb9bdc6,1);k.beam([s*.45,KEYS.low.y-.05,.24],[s*.45,KEYS.low.y-.05,.58],.026,.026,0xb9bdc6,1);k.beam([s*.40,KEYS.high.y-.05,.42],[s*.40,KEYS.high.y-.05,.70],.026,.026,0xb9bdc6,1)}
  k.beam([-.45,.34,.60],[.45,.34,.60],.022,.022,0xb9bdc6,1);k.build('ultra-synth');return g}
/* The same body as at the guitar (mover), the hands on the keys: chords under the left hand, a melody under the right that climbs to the upper keyboard. */
const CHORDAT=[.30,.22,.34,.26],TUNE=[[-.08,-.14,-.20,-.14],[-.20,-.16,-.10,-.24],[-.12,-.12,-.22,-.28],[-.26,-.20,-.14,-.08]];
function synthAct(d){const m=mover(d,{who:'guitarist',stance:.15,turn:-.06}),plan=['groove','keys','sway','solo','groove','bang','keys','solo'],moment=root.BBUltraPerformer.moments('guitarist'),away={l:leave(),r:leave()},K={who:'guitarist',lx:.28,rx:-.14,up:0,ly:0,ry:0};let last=null;
  const pad=V();let tier=0,from=0,changed=0;d.clapSeed=37;
  // Position the finger pad on the open part of the key, then solve the arm.
  const hand=(q,dt,what,ph,p,o,dir,back,curl,th)=>{
    d.hand(q,curl,th,.15);d.held(q,d.tip(q,'middle',pad),dir,back);
    p.y+=.063-.118-pad.y;p.z+=.095-pad.z;
    const g=away[q].at(d,q,what&&FREE[what]?.includes(q)?what:null,dt,ph),w=g?.w||0;let flat=0;if(g){p.lerp(g.p,w);p.y+=.12*Math.sin(Math.PI*w);o.lerp(g.o,w);blend(dir,back,g.d,g.b,w);curl=curl.map((c,i)=>c+(g.c[i]-c)*w);th+=(g.t-th)*w;flat=(g.f||0)*w}d.reach(q,p,o,dir,back);if(g)d.hand(q,curl,th,.15*(1-w),flat)};
  return {plan,current:'groove',tick(ph,e,t,moving){if(t===last)return;const dt=last===null?0:clamp(t-last,0,.12);last=t;const pair=d.social.duet,extra=spared(d,moment(ph,moving,d),K),name=!moving?'rest':pair?'duet':plan[Math.floor(Math.max(0,ph)/8)%plan.length],free=extra&&extra!=='rise'?extra:extra==='rise'?'wind':null;this.current=free||name;
    const L=m.step(ph,e,t,moving,Object.assign(free?{clap:{pitch:-.10,yaw:-.10,lean:.02,bang:.25,sway:.05},hair:{pitch:.04,yaw:.15,lean:.02,bang:.05,sway:.03},horns:{pitch:-.10,yaw:0,lean:.05,bang:.35},look:{pitch:.02,yaw:-.75,lean:.06,bang:.30,sway:.04},wind:{pitch:-.02,yaw:.06,lean:.05,bang:.25,sway:.02},point:{pitch:-.02,yaw:.24*Math.sin(ph*.55),lean:.10,bang:.25,sway:.03}}[free]:{groove:{pitch:.16,yaw:-.20,lean:.10,bang:.45,sway:.05,hips:.45},keys:{pitch:.30,yaw:.12,lean:.12,bang:.35,sway:.03},sway:{pitch:.02,yaw:.16*Math.sin(ph*.39),lean:.06,bang:.20,hips:.9,sway:.02},solo:{pitch:.26,yaw:-.16,lean:.15,bang:.30,sway:.04},bang:{pitch:.14,yaw:0,lean:.16,bang:.75,sway:.02},rest:{pitch:.10,yaw:.08,lean:.05},duet:{pitch:.03,yaw:0,lean:.05,bang:.40,sway:.04}}[name],{dig:moving&&!free?.48*accent(ph+.11,4):0,clap:free==='clap'}));
    d.express(t,feel(d,free?{smile:.65,brow:.35}:{groove:{smile:.45,brow:.15},keys:{smile:.15,frown:.15,gy:-.20,focus:.9},sway:{smile:.60,brow:.30,blink:.25},solo:{grit:.25,brow:.40,blink:.35},bang:{smile:.50,brow:.30},rest:{smile:.35},duet:{smile:.70,brow:.30}}[name]));
    // The hand is at the new keys a little before the beat, lifts, and comes down on it.
    const upper=name==='solo'?1:0;
    if(tier!==upper){from=K.up;tier=upper;changed=t}
    const on=Math.max(0,ph)+.14,c=Math.floor(on/2)%4,n=Math.floor(on*2),melody=name==='solo'||name==='keys',up=K.up=from+(tier-from)*ease((t-changed)/clamp(.5/d.tempo,.22,.38)),lx=soft(K,'lx',moving?CHORDAT[c]:.27,14,dt),rx=soft(K,'rx',moving?melody?TUNE[Math.floor(on/8)%4][n%4]+.03*(Math.floor(n/4)%3-1):TUNE[0][c]-.04:-.14,melody?24:14,dt);
    // Release, carry the hand across, then fall faster on a strong note.
    const press=(x,k)=>{const n=Math.floor(x),f=x-n,h=force(n+1,23),u=clamp((f-.14)/.86);return k*h*Math.sin(Math.PI*Math.pow(pickup(u,.21),1.22+.42*h))},
      lift=press(ph/2,.045)*L+(moving&&!melody?press(ph,.015)*L:0),tap=press(melody?ph*2:ph,melody?.027:.041)*L,P=d.group.position,at=(x,y,z)=>V(x-P.x,y-P.y,z-P.z);
    const dig=i=>.31+.007*i+(moving?.038*Math.sin(ph*Math.PI*(melody?4:2)-i*1.7):0)*L;
    // Clear the front of the upper manual before reaching across it.
    const across=clamp((up-.31)/.69);
    hand('l',dt,free,ph,at(lx,KEYS.low.y+.118+lift,KEYS.low.z-.175),V(1,-.55+lift*1.7,-.35),V(-.10,-.16-lift*2.35,1).normalize(),V(.05,1,.20),[.34,.32,.33,.36].map(x=>x-lift*2),.25);
    hand('r',dt,free,ph,at(rx,(KEYS.low.y+(KEYS.high.y-KEYS.low.y)*up)+.118+tap+.098*Math.sin(Math.PI*up),KEYS.low.z+(KEYS.high.z-KEYS.low.z)*across*across*(3-2*across)-.175),V(-1,-.55+tap*1.9,-.35),V(.10,-.16-tap*2.45,1).normalize(),V(-.05,1,.20),[0,1,2,3].map(dig),.25)}}}
/* One bar of sixteenths per hand; every eighth bar ends in a tom fill. */
const GROOVE={r:'h.h.h.h.h.h.h.h.',l:'....s.......s...'},DRIVE={r:'d.d.d.d.d.d.d.d.',l:'....s.......s..s'},FILL={r:'h.h.h.h.s.t.u.f.',l:'....s....s.t.u.f'},MAP={h:'hat',s:'snare',t:'tom1',u:'tom2',f:'floor',c:'crash1',k:'crash2',d:'ride'};
function hits(bar,hand){const b=bar%8,p=(b===7?FILL:b>=4?DRIVE:GROOVE)[hand].split('');if(hand==='r'){if(b===0||b===4)p[0]='k';if(b===0)p[2]='.';if(b===3||b===6)p[14]='.'}return p} // the crash is the one on the way, and a hand gets a whole beat to cross the kit
const score={l:[],r:[]};
for(let i=-7;i<8;i++)for(const q of 'lr')score[q][i]=hits(i,q);
function around(ph,hand){ // previous and next stroke of one hand around the phase
  const s=ph*4,i=Math.floor(s),get=j=>score[hand][Math.floor(j/16)%8][((j%16)+16)%16];let a=i,b=i+1;while(get(a)==='.')a--;while(get(b)==='.')b++;return {from:MAP[get(a)],to:MAP[get(b)],a,b,u:(s-a)/(b-a),gap:(b-a)/4}}
/* The same from the drums heard in the song (BBTimeline.sticks): lists of [beat,where]. Between far strokes the stick waits where it is. */
function heard(list,ph){let lo=0,hi=list.length;while(lo<hi){const m=(lo+hi)>>1;if(list[m][0]<=ph)lo=m+1;else hi=m}
  const p=list[lo-1]||[ph-8,'snare'],q=list[lo]||[ph+8,p[1]],from=Math.max(p[0],q[0]-1),u=clamp((ph-from)/Math.max(.05,q[0]-from));return {from:p[1],to:q[1],a:p[0],b:q[0],u:ph<from?0:u,gap:Math.min(1,q[0]-from)}}
/* A struck cymbal tips away from the stick and rocks to rest; the hi-hat, held by its pedal, only shivers. */
const ROCK={crash1:.24,crash2:.24,ride:.09,hat:.02};
function rocking(cymbals={}){
  const Q=new THREE.Quaternion(),st={};
  for(const n in cymbals)st[n]={axis:V(1,0,KIT[n][0]>0?-.45:.45).normalize(),t:-10,w:n==='ride'?15:n==='hat'?27:11.5,k:0,x:0};
  return {st,hit(n,t,force=1){
    const s=st[n];if(!s)return;
    // Keep displacement and velocity from the last blow, including between frames.
    const u=t-s.t,h=u>0&&u<2.6?Math.exp(-2.6*u):0,c=h*Math.cos(s.w*u),v=h*Math.sin(s.w*u),x=s.x*c+s.k*v;
    s.k=clamp(s.k*c-s.x*v+ROCK[n]*force,-1.25*ROCK[n],1.25*ROCK[n]);s.x=x;s.t=t
  },tick(t){for(const n in st){
    const s=st[n],a=t-s.t;if(!s.k&&!s.x)continue;const o=cymbals[n];
    if(a<0||a>2.6){o.quaternion.copy(o.userData.rest);s.k=s.x=0;continue}
    const w=Math.exp(-2.6*a)*(s.k*Math.sin(s.w*a)+s.x*Math.cos(s.w*a));
    o.quaternion.copy(Q.setFromAxisAngle(s.axis,w)).multiply(o.userData.rest)
  }}}
}
function drumAct(d,sticks,cymbals){
  const rock=rocking(cymbals),struck={},pedal=V(),grasp=V(),hq=new THREE.Quaternion(),stickUp=V(0,1,0),curl=[.74,.80,.86,.90];
  const hold={};for(const q of 'lr'){
    const n=d.info,dir=n['middle_01_'+q].head.clone().sub(n['hand_'+q].head).normalize();
    hold[q]=dir.clone().multiplyScalar(.085).addScaledVector(n['index_01_'+q].head.clone().sub(n['pinky_01_'+q].head).cross(dir).normalize(),q==='l'?-.030:.030)
  }
  const hip=d.info.thigh_l.head.y,m=mover(d,{who:'drummer',seated:true,y:.60-hip}),moment=root.BBUltraPerformer.moments('drummer'),away={l:leave(.55),r:leave(.55)},tie={},fore={l:V(),r:V()},U=V(),elbow=V(-.56,-1,.12);let last=null,pace=null,beat=.5;let slot=-1,accept=false,seen=-1;const tips={l:V(...KIT.snare),r:V(...KIT.hat)};
  function pause(list,ph,beat){let lo=0,hi=list.length;while(lo<hi){const m=(lo+hi)>>1;if(list[m]<=ph+.02)lo=m+1;else hi=m}const from=lo?list[lo-1]+.12/beat:-8,to=(lo<list.length?list[lo]:from+16)-.72/beat,start=Math.max(0,from);
    const end=Math.min(to,start+8);
    if(slot!==lo||ph<seen||ph-seen>1.5){
      slot=lo;accept=to-start>=1.1/beat+2&&(end-Math.max(ph,start))*beat>=1.55&&chance(lo,53)<.72
    }
    seen=ph;return accept&&ph>=start&&ph<end?'click':null}
  const lifted=(y0)=>(d,q,what,ph)=>what==='aim'?{p:V(-.42,1.78+y0+.05*accent(ph),.62),d:V(-side[q]*.12,.60,.80),b:V(side[q]*.95,.22,.05),o:V(-.12,.80,.58).normalize(),c:[0],t:0}:{p:V(side[q]*(.004+.15*Math.pow(Math.sin(Math.PI*ph),2)),1.92+y0,.34),d:V(-side[q]*.12,.60,.80),b:V(side[q]*.95,.22,.05),o:V(-side[q]*.50,.84,.20).normalize(),c:[0],t:0};
  return {plan:['groove'],current:'groove',tips,rock,tick(ph,e,t,moving){if(t===last)return;const dt=last===null?0:clamp(t-last,0,.12);last=t;ph=Math.max(0,ph);
    // Quiet passages: sticks clicked together overhead; now and then one stick aimed at the crowd.
    if(dt&&pace!==null&&ph>pace&&ph-pace<2)beat+=(clamp(dt/(ph-pace),.2,1.5)-beat)*.1;pace=ph;let extra=moment(ph,moving,d);if(extra==='rise')extra=null;
    /* The drummer is the player. As long as notes come the sticks stay on the drums; in a pause long enough to lift, click and come back
     * they sometimes meet overhead. song.notes: the beats of all notes; not known (tests, menus): the moments alone decide. */
    const notes=root.BBUltraNeon?.song?.notes;if(notes)extra=moving?pause(notes,ph,beat):null;this.current=extra||'groove';const fill=Math.floor(ph/4)%8===7;
    const song=root.BBUltraNeon?.song,own=song?.drums,build=song?.build||0,now=q=>own?heard(own[q],ph):around(ph,q),R=now('r'),left=now('l'),far=R.to==='ride'||R.to==='floor'||R.to==='crash2',load=moving&&!extra?(.28+.60*e+.12*build)*(fill?1:.72):0,
      brace=load*(reduced?.matches?.4:1)*(accent(ph+.15,5)-.28),drive=load*(reduced?.matches?.4:1)*(accent(ph-.04,6)-.27),
      L=m.step(ph,e,t,moving,{pitch:.37,yaw:moving?(far?-.30:.16):0,lean:-.127+.070*brace,bang:.32,sway:.015});
    // Sit back on the throne. Let the elbows hang under the shoulders instead of drawing them behind the back.
    // A small timekeeping nod, with an occasional deeper backbeat. The chest starts it.
    const n=Math.floor(ph+.43),u=ph-n,bar=Math.floor(n/4),
      strong=n%4===(chance(bar,81)<.47?1:3),bounce=(strong?.095+.055*chance(bar,39):.014)*(.35+.65*e),
      pulse=m.c.live*(reduced?.matches?.25:1)*(d.era==='pop'?.44:1),
      nod=pulse*(.041+.045*e+bounce)*(Math.max(0,1-((u-.065)/.39)**2)**2-.22*Math.max(0,1-((u-.404)/.16)**2)**2),
      dip=pulse*bounce*Math.max(0,1-((u+.05)/.37)**2)**2;
    const lead=soft(m.c,'lead',moving&&!extra?clamp(KIT[R.to][0]*.15,-.09,.09):0,14,dt);
    d.bones.spine_02.rotation.y+=lead*.40;d.bones.spine_03.rotation.y+=lead*.60;
    // Sit back for close strokes, then lean back into the kit for a fill.
    const cycle=ph%32,close=reduced?.matches?0:m.c.live*(ease(cycle/.9)-ease((cycle-27.5)/.9));
    d.bones.pelvis.rotation.x+=-.082-.038*close+.027*brace+.20*dip;
    d.bones.spine_02.rotation.x+=.054*drive+.25*dip;d.bones.spine_03.rotation.x+=.034*drive+.20*dip;
    d.bones.neck_01.rotation.x+=.40*nod;
    d.bones.head.rotation.x+=.60*nod+.044*load*(accent(ph-.12,6)-.30);
    d.bones.head.rotation.z+=.13*nod*(bar%2?1:-1);
    // Look ahead to the next stroke, with a bias towards the centre of the kit.
    d.express(t,feel(d,moving?{grit:fill?.85:.15*accent(ph),frown:fill?.35:.25,smile:fill?0:.25,brow:Math.floor(ph/4)%4===0?.5:0,jaw:fill?.15:.08*accent(ph),
      gx:extra?0:KIT[R.to][0]*.32,gy:extra?.08:-.15,focus:.86}:{smile:.35}));
    for(const q of 'lr'){
      const phase=ph+(q==='r'?0:.5),u=fract(phase),down=u<.62?1-ease(u/.62):ease((u-.62)/.38),
        kick=down*(.76+.24*chance(Math.floor(phase+.38),q==='r'?39:94))-.09*Math.sin(Math.PI*u*2)*down;d.plant(q,pedal.set(side[q]*.345,.072,.32).sub(d.group.position),side[q]*.16,-.095+.15*L*kick)}
    const y0=d.group.position.y;
    for(const q of 'lr'){
      const s=q==='r'?R:left,start=own?s.a:s.a/4,end=own?s.b:s.b/4,seed=q==='l'?11:13,
        power=weight(end,s.to,seed,m.c.e,build),backbeat=weight(start,s.from,seed,m.c.e,build);
      if(moving&&!extra&&struck[q]!==undefined&&s.a>struck[q]&&ph-start<.5&&ph-start>=0)rock.hit(s.from,t-(ph-start)*beat,backbeat);
      struck[q]=s.a;
      // Rebound belongs to the last note. The lift and the speed into contact belong to the next.
      const A=V(...KIT[s.from]),B=V(...KIT[s.to]),go=pickup(clamp((s.u-.04)/.94),.18),move=go*go*(3-2*go),
        turn=.47+.119*power+.028*(chance(end,seed+7)-.5),level=backbeat+(power-backbeat)*move,
        high=Math.min(.325,.092+.225*s.gap)*(.50+.61*level)*(.74+.26*clamp(s.gap*2)),rise=high*stick(s.u,turn),
        whip=.21*high*Math.sin(Math.PI*clamp((s.u-turn)/(1-turn)))**2,wide=Math.abs(B.x-A.x),y=B.y>A.y?1-(1-move)*(1-move):move*move,T=A.clone().lerp(B,move);T.y=A.y+(B.y-A.y)*(moving?.56*y+.44*move:move)+rise*L*(q==='r'?1-.4*clamp(Math.hypot(B.x-A.x,B.y-A.y)):1); // to a cymbal: up first and over its edge; from it: away first, then down
      // The left stick swings back and inward as it rises, clear of the hi-hat above the snare.
      if(q==='l'){T.z-=.8*rise*L;T.x-=(.8-1.10*clamp((-T.x-.20)*5))*rise*L}T.z+=.30*wide*Math.sin(Math.PI*move)*L; // across the kit in an arc, clear of the body
      // Aim beside the fastening on the bell. Keep the rounded bead above the skin.
      const bronze=(ROCK[s.from]?1-move:0)+(ROCK[s.to]?move:0);
      T.z-=.033*bronze;T.y+=.014+.015*bronze+.008*((s.from[0]==='c'?1-move:0)+(s.to[0]==='c'?move:0))+.005*((s.from==='ride'?1-move:0)+(s.to==='ride'?move:0));
      if(s.from[0]==='c'&&s.to==='ride')T.y+=.036*L*Math.sin(Math.PI*move);
      const arm=stick(Math.min(1,s.u+.105*power),turn)*high*level;
      d.turn('clavicle_'+q,0,-side[q]*.22*arm*L,side[q]*(.49*arm-.034*backbeat*(1-clamp(s.u*5))-.034*power*clamp((s.u-.87)/.13))*L);
      if(m.c.live<.98){const rest=V(...KIT.snare);rest.x+=side[q]*.05;rest.y+=.03;const r=1-ease(m.c.live/.98);T.lerp(rest,r);T.z+=.16*Math.sin(Math.PI*r)}
      const g=away[q].at(d,q,extra&&(extra==='click'||q==='r')?extra:null,dt,ph,lifted(y0)),w=g?.w||0;if(g){T.lerp(g.p,w);T.z+=.12*Math.sin(Math.PI*w)}
      tips[q].copy(T);T.y-=y0;T.x-=d.group.position.x-d.homeX;
      const sh=d.local(d.bones['upperarm_'+q],V()),base=V(q==='l'?Math.max(sh.x*1.35,T.x+.23):Math.min(sh.x*1.35,T.x+.12),0,.293+.18*sh.z-(q==='l'?.048*clamp(rise*5)*L:0));base.y=T.y+(q==='r'?.01+.14*((s.from[0]==='c'?1-move:0)+(s.to[0]==='c'?move:0)):.07)-rise*L*(.84-.44*level)-whip*L+(q==='r'?.060*bronze:0); // the hand is on its way down before the tip, which whips after it
      // Lead the rebound with the forearm when leaving a crash. Pass inside the ride on the way up.
      if(q==='r'&&s.from[0]==='c')base.y+=.064*L*Math.sin(Math.PI*move);
      if(q==='r'&&s.from==='floor'&&s.to==='crash2')base.x+=.10*L*Math.sin(Math.PI*move);
      // Swing the elbow out to the floor tom and let the hand follow through on the return.
      const floor=s.from==='floor'?(s.to==='floor'?1:1-move*move):s.to==='floor'?move:0;if(q==='r')base.x-=.20*floor;
      const s3=T.clone().sub(base).normalize();if(g)s3.lerp(g.o,w).normalize();const grip=T.clone().addScaledVector(s3,-.335);
      // Hand, wrist and forearm lie nearly in line: the grip low, the elbow down behind the hand.
      const back=q==="r"?V(-.38,.92,0):V(.55,.85,0);back.addScaledVector(s3,-back.dot(s3)).normalize();// The stick lies across the closed hand and leaves it between thumb and forefinger, never past the little finger.
      const across=back.clone().cross(s3);if(q==='r')across.negate();const dir=s3.clone().multiplyScalar(q==='r'?.94:0.60).addScaledVector(across,q==='r'?.39:.80).normalize();back.addScaledVector(dir,-back.dot(dir)).normalize();
      // A rising forearm carries the knuckles up too. Avoid folding the wrist over the shaft.
      dir.y+=.63*clamp((grip.y-sh.y+.26)/.29);dir.normalize();back.addScaledVector(dir,-back.dot(dir)).normalize();
      // The hand follows the forearm, as far as the stick in it allows: a wrist that strikes is nearly straight.
      const f=fore[q],an=f.lengthSq()?Math.acos(clamp(dir.dot(f),-1,1)):0;if(an>.23){dir.applyAxisAngle(U.copy(dir).cross(f).normalize(),(an-.23)*.57);back.addScaledVector(dir,-back.dot(dir)).normalize()}
      if(g)blend(dir,back,g.d,g.b,w);
      d.reach(q,grip.clone().addScaledVector(dir,-.085).addScaledVector(back,.030),q==='r'?elbow.lerp(V(-.56-.7*floor,-1,.16+1.5*floor).addScaledVector(dir,-.12),1-Math.exp(-dt*14)):V(.78,-1,.37),dir,back);d.hand(q,curl,.7);d.local(d.bones['hand_'+q],fore[q]).sub(d.local(d.bones['lowerarm_'+q],U)).normalize();
      // The wrist limit can change the grip in a cross-kit fill. Keep the bead fixed and pass the shaft through the posed fist.
      const hand=d.bones['hand_'+q];grasp.copy(hold[q]).applyQuaternion(d.worldQ(hand,hq)).add(d.local(hand,pedal));
      sticks[q].position.copy(T);sticks[q].quaternion.setFromUnitVectors(stickUp,s3.subVectors(T,grasp).normalize())}
    rock.tick(t);
  }};
}
/* Floor monitors: wedges with the speaker side toward the players, as high as an ankle. x of each; the side view as [depth, height]. */
const WEDGE={x:[-.96,.13,1.42],w:.52,side:[[-.318,0],[-.318,.098],[-.105,.250],[-.018,.250],[-.004,.225],[-.022,0]]};
function wedges(k){
  const {x,w,side:p}=WEDGE,slope=Math.atan2(p[2][1]-p[1][1],p[2][0]-p[1][0]),mid=[(p[1][0]+p[2][0])/2,(p[1][1]+p[2][1])/2],long=Math.hypot(p[2][1]-p[1][1],p[2][0]-p[1][0]);
  for(const c of x){const s=new THREE.Shape();p.forEach(([a,b],i)=>i?s.lineTo(a,b):s.moveTo(a,b));s.closePath();const g=new THREE.ExtrudeGeometry(s,{depth:w-.02,bevelEnabled:true,bevelThickness:.01,bevelSize:.006,bevelSegments:1});g.rotateY(-Math.PI/2);g.translate(w/2-.01,0,0);k.mesh(g,[c,TOP+.007,0],0x1d1f25,0);
    // The grille toward the player with two speakers behind it; toward the audience a recessed handle, worn metal corners and a small lamp.
    k.at([c,TOP+.007+mid[1],mid[0]],[-slope,0,0],()=>{k.box([0,.003,0],[w-.07,.010,long-.035],0x34373f,2);for(const e of [-1,1])k.box([e*(w/2-.018),.003,0],[.016,.012,long-.01],0x6c7078,1)});
    k.box([c,TOP+.150,-.010],[.15,.045,.012],0x08080a,0);k.box([c,TOP+.156,-.002],[.13,.012,.012],0x8d9098,1);
    for(const e of [-1,1]){k.box([c+e*(w/2-.022),TOP+.240,-.012],[.046,.036,.030],0x9a9ea8,1);k.box([c+e*(w/2-.022),TOP+.028,-.020],[.046,.036,.022],0x9a9ea8,1)}
    k.box([c,TOP+.262,-.060],[w-.10,.006,.010],0x5c6068,1);k.box([c+.18,TOP+.072,-.013],[.020,.010,.008],PAL0,3)}
}
/* Stage: a deck as deep as the hall allows (depth), so that nobody can step off behind the drums; a row of the hall's own loudspeaker
 * cabinets as its front, a drum riser the whole kit fits on, and stairs up along both sides. foot: how far below the group's origin the floor
 * is (negative: above it). hall: {cabinet,material} of the venue; without it the plain surface. */
function platform(kit,theme,{depth=2.9,foot=0,hall=null}={}){
  const g=new THREE.Group();g.name='ultra-band-stage';const k=kit(g,theme),W=5.5,D=Math.max(2.9,depth),steel=0x33353b,trim=0x8d9098;
  k.box([0,TOP-.03,-D/2],[W,.06,D],0x17181c,0);k.box([0,(TOP-.06-foot)/2,-D/2-.03],[W-.12,TOP-.06+foot,D-.10],0x0c0c0f,0);k.box([0,TOP-.012,.004],[W,.034,.016],trim,1);
  for(let i=0;i<=10;i++)k.box([-W/2+i*W/10,TOP+.002,-D/2],[.012,.004,D],0x3a3c42,1);for(let z=-1.1;z>-D;z-=1.1)k.box([0,TOP+.002,z],[W,.004,.012],0x3a3c42,1);
  // Cabinets, one row, from the floor up to the deck
  const lit=c=>[16,8,0].reduce((a,b)=>a|Math.min(255,(c>>b&255)*1.7)<<b,0),low0=Math.min(foot>0?foot*.82:foot+.10,1.35),c=hall?kit(g,{led:theme.led,paint:lit}):k,n=Math.max(5,Math.min(8,Math.round(W/(TOP+foot)))),w=W/n,u=.33;for(let i=0;i<n;i++){const x=-W/2+w*(i+.5);if(hall)hall.cabinet(c,x,(TOP-.05-low0)/2,.0,w-.03,TOP-.04+low0,.5,u);else k.box([x,(TOP-.04)/2,-.02],[w-.06,TOP-.08,.03],0x26282e,2)}
  if(hall)c.build('ultra-stage-cabinets',{material:hall.material});
  // Stairs: from the audience's side up along the edge to a landing beside the guitarists' marks, with a rail on the outside.
  // Small lamps along the treads and the rail, as on any stage: both flights are found in the dark, whatever colour the show is in.
  const guide=0xffc58a,rail=0xc4c8d0;
  const rise=TOP+foot,steps=Math.max(3,Math.ceil(rise/.19)),run=Math.min(.27,2.0/steps),sw=.80,top=-2.05;
  for(const s of [-1,1]){const x=s*(W/2+sw/2+.01),h=rise/steps,z=i=>top+.55+(i+.5)*run;
    k.box([x,TOP-.03,top+.275],[sw,.06,.55],0x17181c,0);
    for(let i=1;i<steps;i++){k.box([x,TOP-i*h-.02,z(i-1)],[sw,.04,run+.03],0x1d1f24,0);k.box([x,TOP-i*h-.012,z(i-1)+run/2+.012],[sw,.026,.012],trim,1);k.box([x,TOP-i*h+.004,z(i-1)+run/2+.014],[sw-.10,.012,.010],guide,3)}
    k.box([x,TOP-.004,top+.556],[sw-.10,.014,.010],guide,3);
    const a=top+.55,b=a+(steps-1)*run,low=-foot+h;for(const e of [-1,1])k.beam([x+e*(sw/2-.02),TOP-.06,a-.02],[x+e*(sw/2-.02),low-.10,b],.035,.13,steel,1);
    const X=x+s*(sw/2-.02),R=.82;k.beam([X,TOP+R,top+.03],[X,TOP+R,a],.042,.042,rail,1);k.beam([X,TOP+R,a],[X,low+R,b],.042,.042,rail,1);k.beam([x-s*(sw/2-.02),TOP+R,top+.03],[X,TOP+R,top+.03],.042,.042,rail,1);for(const [q,y] of [[top+.03,TOP],[a,TOP],[b,low]])k.box([X,y+R+.035,q],[.05,.03,.05],guide,3);
    for(const [q,y] of [[top+.03,TOP],[a,TOP],[b,low]])k.box([X,y+R/2-.03,q],[.030,R,.030],steel,1);for(const q of [top+.05,a-.05])for(const e of [-1,1])k.box([x+e*(sw/2-.06),(TOP-foot)/2-.05,q],[.05,TOP+foot,.05],steel,1)}
  // Drum riser: the kit from the front of the kick drums to the stool, with a grated front
  const f=BEAT+1.20,b=BEAT-.46;k.box([0,TOP+RISER/2,(f+b)/2],[2.30,RISER,f-b],0x141519,0);k.box([0,TOP+RISER-.008,f+.002],[2.30,.018,.016],trim,1);for(let i=0;i<9;i++)k.box([-1.0+i*.25,TOP+RISER/2,f+.005],[.19,RISER*.66,.012],0x2c2e35,2);
  wedges(k);
  k.build('ultra-band-stage');return g;
}
const PAL0=0x18d8ff,STEADY=new Set(['verse','point','raise','ahead','fist','horns','scream']);
/* The dark under the shoes, that says where somebody stands. One flat sheet for everybody on the floor: two small ovals per person and a
 * wide, faint one between them. It opens and pales while they are in the air. */
function footing(n,w,h){
  const spots=Array.from({length:n*3},()=>new THREE.Vector4(0,-99,1,0)),geo=new THREE.PlaneGeometry(w,h);geo.rotateX(-Math.PI/2);
  const m=new THREE.Mesh(geo,new THREE.ShaderMaterial({name:'ultra footing',uniforms:{spots:{value:spots}},transparent:true,depthWrite:false,toneMapped:false,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-1,
    vertexShader:'varying vec2 vP;void main(){vP=position.xz;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader:`uniform vec4 spots[${n*3}];varying vec2 vP;void main(){float clear=1.;for(int i=0;i<${n*3};i++){vec2 q=(vP-spots[i].xy)/vec2(spots[i].z*.62,spots[i].z);float k=max(0.,1.-dot(q,q));clear*=1.-spots[i].w*k*k;}if(clear>.99)discard;gl_FragColor=vec4(0.,0.,0.,1.-clear);}`}));
  m.name='ultra-footing';m.renderOrder=1;
  return {mesh:m,put(i,d,x=0,z=0){const up=1-Math.min(1,(d.air||0)*4),L=d.feet.l,R=d.feet.r,wide=1.25-.25*up;spots[i*3].set(L.x+x,L.z+z+.055,.215*wide,.85*(.35+.65*up));spots[i*3+1].set(R.x+x,R.z+z+.055,.215*wide,.85*(.35+.65*up));spots[i*3+2].set((L.x+R.x)/2+x,(L.z+R.z)/2+z,.62,.38)}};
}
/* lead: which singer stands in front, 'singer' or 'vocalist'. Both answer to the name singer in the band. */
function create({kit,theme,light,lead='singer',depth,foot,hall,era=null}){
  const P=root.BBUltraPerformer,g=new THREE.Group(),make=(id,x,z,y=TOP)=>{const d=P.create(id,light,{look:era}),h=new THREE.Group();h.position.set(x,y,z);h.add(d.group);g.add(h);d.homeX=0;return {d,h}};g.name='ultra-band';g.add(platform(kit,theme,{depth,foot,hall}));
  const pop=era==='pop',q=make('guitarist',1.28,pop?-.86:-.64),a=make('bassist',-1.28,-.64),low=guitar(kit,theme,true),u=make('drummer',0,BEAT,TOP+RISER),mic=microphone(kit,theme),gtr=pop?synth(kit,theme):guitar(kit,theme),set=drums(kit,theme,pop),sticks={};
  (pop?q.h:q.d.group).add(gtr);a.d.group.add(low);set.position.copy(u.h.position);g.add(set);
  for(const n of 'lr'){const o=new THREE.Group(),k=kit(o,theme);k.cyl([0,-.20,0],.0075,.40,0xb98a56,0);k.ball([0,-.006,0],.009,0xb98a56,0);k.build('ultra-stick');u.d.group.add(o);sticks[n]=o}
  const acts=[null,pop?synthAct(q.d):guitarAct(q.d,gtr),drumAct(u.d,sticks,set.userData.cymbals),guitarAct(a.d,low,true)];
  // The singers share the microphone and the place in front; the one who is not chosen is built only when asked for.
  let frameT;
  const players={singer:null,guitarist:q.d,drummer:u.d,bassist:a.d},fronts={};let s=null;
  function front(id){const now=fronts[id]||=(p=>({...p,act:singAct(p.d,mic)}))(make(id,0,-.61));if(now===s)return;frameT=undefined;if(s)s.h.visible=false;s=now;s.h.visible=true;s.d.group.add(mic);players.singer=s.d;acts[0]=s.act}
  let met=null;front(lead);const floor=footing(3,5.4,1.9);floor.mesh.position.set(0,TOP+.007,-.55);g.add(floor.mesh);
  return {group:g,players,acts,front,mic,gtr,low,sticks,tick(ph,e,t,moving){
    // Nobody looks round with the hands or the feet off the ground, nor in the middle of a verse.
    if(t===frameT)return;
    frameT=t;
    const act={singer:acts[0],guitarist:acts[1],drummer:acts[2],bassist:acts[3]},voice=root.BBVocals?.stage,busy=n=>n==='singer'?!(voice?!voice.mic&&voice.left>2:['point','raise','groove'].includes(act.singer.current)):['wind','leap','lean','clap','hair','horns','point','click','aim'].includes(act[n].current),ask=duet(ph,moving);
    // Hands in the middle of something finish it; then there is no duet this time.
    if(ask===null)met=null;else if(met===null)met=!['clap','hair','horns','cheer','fist',...JUMPS,'ahead'].includes(act.singer.current)&&!['clap','hair','horns','point','wind','leap'].includes(act.guitarist.current);const both=met?ask:null,on=both!==null?{p:['singer','guitarist'],at:both}:company(ph,moving,busy);
    for(const n in players){const o=players[n].social,i=on?on.p.indexOf(n):-1;o.duet=i>=0&&both!==null&&on.at>i*.4&&on.at<DUET-.9+i*.4;o.to=o.duet||i>=0&&both===null&&on.at>.4+i*.5&&on.at<4.2+i*.4?1:0;if(i>=0){const A=SEAT[n],B=SEAT[on.p[1-i]];o.yaw=clamp(Math.atan2(B[0]-A[0],B[1]-A[1]+.35),-1.25,1.25);o.nod=.26*Math.pow(Math.max(0,Math.sin(Math.PI*clamp((on.at-1.6-i*.5)/1.1))),2)}}
    for(const a of acts)a.tick(ph,e,t,moving);for(const p of [s,q,u,a])p.d.flow(t,((p.d.air||0)-(p.d.dip||0))*.7,p.d.loose||0);for(const [p,o] of [[s,null],[q,pop?null:gtr],[u,null],[a,low]]){p.h.updateMatrixWorld();p.d.occlude(o)}[s,q,a].forEach((p,i)=>floor.put(i,p.d,p.h.position.x,p.h.position.z+.55))}};
}
/* ---------- hand drums beside the Ibiza DJ ---------- */
/* Metres from the player's mark, the player's left is +x. The hands play the drums heard in the song when the game knows them
 * (BBUltraNeon.song.drums), otherwise their own two-handed pattern; a climb toward a drop is a roll. */
const HANDS={hi:[.32,.87,.37,.140],mid:[-.02,.90,.43,.150],low:[-.37,.86,.34,.160]},OWN={r:'m...m...m...m.l.',l:'..h..m..h...h.h.'},SPOT={m:'mid',h:'hi',l:'low'},PLAYS={r:{hat:'mid',ride:'mid',snare:'mid',tom1:'mid',tom2:'low',floor:'low',crash1:'low',crash2:'low'},l:{hat:'hi',ride:'hi',snare:'hi',tom1:'hi',tom2:'hi',floor:'mid',crash1:'hi',crash2:'hi'}};
function congas(kit,theme){
  const g=new THREE.Group();g.name='ultra-congas';const k=kit(g,theme),steel=0xc8ccd4;
  for(const [n,[x,y,z,r]] of Object.entries(HANDS)){const h=y-.10,wood={hi:0x9a5a2c,mid:0x7c4322,low:0x5e3019}[n],p=[[.66,0],[.80,.12],[1.02,.40],[1.10,.62],[1.06,.82],[.98,1]].map(([a,b])=>new THREE.Vector2(a*r,b*h));
    k.mesh(new THREE.LatheGeometry(p,28),[x,.08,z],wood,0);k.cyl([x,y-.012,z],r*1.0,.020,0xe2d6bd,0);k.cyl([x,y-.040,z],r*1.07,.022,steel,1);for(const b of [.16,.80])k.cyl([x,.08+h*b,z],r*(b<.5?.90:1.09),.018,steel,1);
    for(let i=0;i<6;i++){const a=i*Math.PI/3+.3;k.beam([x+Math.cos(a)*r*1.10,y-.045,z+Math.sin(a)*r*1.10],[x+Math.cos(a)*r*1.13,y-.21,z+Math.sin(a)*r*1.13],.010,.010,steel,1)}
    for(let i=0;i<3;i++){const a=i*2.094+.5;k.beam([x+Math.cos(a)*r*.7,.14,z+Math.sin(a)*r*.7],[x+Math.cos(a)*r*1.15,.012,z+Math.sin(a)*r*1.15],.020,.020,steel,1)}}
  k.build('ultra-congas');return g;
}
/** Previous and next stroke of one hand in a repeating bar of sixteenths; step 2 plays every other sixteenth (a roll with both hands). */
function pattern(ph,q,roll){const s=ph*4,i=Math.floor(s),get=j=>{const k=((j%16)+16)%16;return roll?k%2===(q==='r'?0:1)?(q==='r'?'m':'h'):'.':OWN[q][k]};let a=i,b=i+1;while(get(a)==='.')a--;while(get(b)==='.')b++;return {from:SPOT[get(a)],to:SPOT[get(b)],u:(s-a)/(b-a),gap:(b-a)/4}}
function handAct(d){
  const m=mover(d,{who:'percussion',stance:.13}),moment=root.BBUltraPerformer.moments('percussion'),away={l:leave(),r:leave()},tips={l:V(),r:V()},contact={l:9,r:9};let last=null,rolled=0;d.clapSeed=67;
  const pad=V(),rootAt=V();
  return {current:'play',tips,contact,tick(ph,e,t,moving){if(t===last)return;const dt=last===null?0:clamp(t-last,0,.12);last=t;ph=Math.max(0,ph);const song=root.BBUltraNeon?.song;
    let extra=moment(ph,moving,d);if(extra==='rise')extra=null;const roll=moving&&song?.build>0;if(roll)rolled=ph;this.current=extra||(roll?'roll':'play');
    const own=!roll&&ph-rolled>.5||!rolled?song?.drums:null,now=q=>{if(!own||roll)return pattern(ph,q,roll);const s=heard(own[q],ph);return {...s,from:PLAYS[q][s.from],to:PLAYS[q][s.to]}};
    const L=m.step(ph,e,t,moving,extra==='clap'?{pitch:-.08,yaw:.20*Math.sin(ph*.2),lean:.02,bang:.25,sway:.07,clap:true}:{dig:moving?.48*accent(ph+.075,6):0,pitch:roll?.20:.10,yaw:roll?0:.38*Math.sin(ph*.19),lean:roll?.24:.17,bang:roll?.55:.40,sway:.055});
    d.express(t,!moving?{smile:.40}:extra?{smile:.85,brow:.40}:roll?{grit:.40,frown:.20,brow:.30}:{smile:.55+.25*Math.sin(ph*.21),brow:.20,smirk:.2,gx:.14*Math.sin(ph*.42),gy:-.16,focus:.8});
    const gx=d.group.position.x-d.homeX,gy=d.group.position.y;rootAt.set(gx,gy,d.group.position.z);
    for(const q of 'lr'){const s=now(q),A=HANDS[s.from],B=HANDS[s.to],u=ease(pickup(clamp((s.u-.15)/.75))),
      // The last slap supplies the rebound. The next one determines how long the elbow waits.
      seed=q==='l'?47:61,start=ph-s.gap*s.u,end=start+s.gap,
      rebound=weight(Math.round(start*4)/4,s.from,seed,m.c.e,song?.build||0),
      hit=weight(Math.round(end*4)/4,s.to,seed,m.c.e,song?.build||0),
      flourish=chance(Math.round(end*4),seed+5)-.5,
      swing=stick(s.u,.45+.115*hit+(roll?.115:.05)*flourish),rise=swing*(roll?.90+.36*flourish:1)*Math.min(.212,.042+.166*s.gap)*(.38+.69*(rebound+(hit-rebound)*u))*L,
      to=(n,p)=>p[0]+side[q]*(n==='mid'?.055:n==='low'?-.075:-.054),x0=to(s.from,A);
      // The middle finger lands a hand's width in from the near edge; the palm stays over the rim.
      const T=V(x0+(to(s.to,B)-x0)*u,A[1]+(B[1]-A[1])*u+.007+rise,A[2]+(B[2]-A[2])*u-.027-.025*((s.from==='low'?1-u:0)+(s.to==='low'?u:0)));tips[q].copy(T);contact[q]=rise;
      const g=away[q].at(d,q,extra&&(extra==='clap'||q==='r')?extra:null,dt,ph),w=g?.w||0;
      const dir=V(-side[q]*.22,-.26+rise*(2.34+.42*hit)+.13*L*swing*(1-s.u)-.021*hit*(1-swing),.95).normalize(),back=V(side[q]*.12,.95,.25);back.addScaledVector(dir,-back.dot(dir)).normalize();const pole=V(side[q],-.55+.28*hit*L*stick(Math.min(1,s.u+.13),.50),-.45);let curl=[.10,.10,.13+rise*.32,.18+rise*.46],th=.15;
      d.hand(q,curl,th,.25);const p=T.sub(rootAt).sub(d.held(q,d.tip(q,'middle',pad),dir,back));
      if(g){p.lerp(g.p,w);p.z+=.10*Math.sin(Math.PI*w);pole.lerp(g.o,w);blend(dir,back,g.d,g.b,w);curl=curl.map((c,i)=>c+(g.c[i]-c)*w);d.hand(q,curl,th+(g.t-th)*w,.25*(1-w),(g.f||0)*w)}
      d.reach(q,p,pole,dir,back)}
    d.flow(t);d.occlude()}};
}
/** Player and drums as one group, standing on the floor of whatever it is put in. */
function percussion({kit,theme,light}){const g=new THREE.Group(),d=root.BBUltraPerformer.create('percussion',light);d.homeX=0;g.name='ultra-percussion';g.add(d.group,congas(kit,theme));const act=handAct(d),floor=footing(1,1.8,1.6);floor.mesh.position.y=.007;g.add(floor.mesh);return {group:g,d,act,tick:(...a)=>{act.tick(...a);floor.put(0,d)}}}
return {create,percussion,microphone,WEDGE,HANDS,OWN:Object.fromEntries(Object.entries(OWN).map(([q,p])=>[q,[...p].flatMap((x,i)=>x==="."?[]:[i/4])])),KIT,TOP,RISER,around,hits};
});
