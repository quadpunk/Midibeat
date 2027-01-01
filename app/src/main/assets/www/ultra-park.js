/* MIDI-Beat Ultra: the concert in The Park. A mobile stage with a sloping roof, open at the back so that the city is seen through it: white diagonal
 * trusses, tubes of yellow and blue-white light, loudspeaker towers, dark banners, moving lamps, lasers and haze. The landscape is park.js.
 * Original design, visual only. Built on first use; what it replaces is masked by layer and comes back untouched. */
(function(root,factory){const api=factory(root);if(typeof module==='object'&&module.exports)module.exports=api;else root.BBUltraPark=api})(typeof globalThis!=='undefined'?globalThis:this,root=>{
'use strict';
const THREE=root.THREE;if(!THREE)return {};
const RETIRED=['park-arch','dj-rig','metal-highway-props','high-crowd-pool-rig','lab-metal-finish-12','lab-arena-08','lab-arena-rig','lab-arena-beams','lab-stage-fan','lab-practical-light-15','lab-metal-guitarist','lab-guitarist-riser','high-menu-stage-detail'];
const KEEP=['dj-score-display','ultra-performance','ultra-podium','ultra-band-set'];
const REAR=-56.4,wallZ=menu=>menu?-10.6:REAR,WHITE=0xe4e6ea,STEEL=0x8f949c,DARK=0x17181d,YELLOW=0xffc22e,ICE=0xa9d8ff;
/* Tubes of light in two colours that run with the music: a wave along the row, and all of them together on the beat of a strong part. ends: [a,b,colour,place 0..1]. */
function tubes(ends,r){const s=root.BBUltraNeon.shared,m=new THREE.InstancedMesh(new THREE.CylinderGeometry(1,1,1,8,1,true),new THREE.ShaderMaterial({name:'ultra-park-tubes',toneMapped:false,uniforms:{uPhase:s.uPhase,uBeat:s.uBeat,uEnergy:s.uEnergy,uLook:s.uLook},
    vertexShader:'attribute float aAt;varying vec3 vC;varying float vA,vF;void main(){vC=instanceColor;vA=aAt;vec4 v=modelViewMatrix*instanceMatrix*vec4(position,1.);vec3 f=normalMatrix*mat3(instanceMatrix)*normal;vF=clamp(abs(f.z)/max(length(f),1e-5),0.,1.);gl_Position=projectionMatrix*v;}',
    fragmentShader:`uniform float uPhase,uBeat,uEnergy,uLook;varying vec3 vC;varying float vA,vF;void main(){float look=mod(floor(uLook*2.),3.),wave=.5+.5*cos(6.2831*(uPhase*.25-vA)),pair=.5+.5*cos(3.14159*(floor(uPhase)+floor(vA*12.))),on=look<1.?wave:look<2.?mix(.35,1.,pair):.55+.45*uBeat;
      float l=.34+(.55+.75*uEnergy)*on+.45*uBeat*uEnergy;gl_FragColor=vec4(mix(vC,vec3(1.),.45*pow(vF,3.))*l,1.);}`}),ends.length);
  const A=new THREE.Vector3(),B=new THREE.Vector3(),q=new THREE.Quaternion(),M=new THREE.Matrix4(),up=new THREE.Vector3(0,1,0);ends.forEach(([a,b,c],i)=>{A.set(...a);B.set(...b);q.setFromUnitVectors(up,B.clone().sub(A).normalize());M.compose(A.clone().add(B).multiplyScalar(.5),q,new THREE.Vector3(r,A.distanceTo(B),r));m.setMatrixAt(i,M);m.setColorAt(i,new THREE.Color(c))});
  m.geometry.setAttribute('aAt',new THREE.InstancedBufferAttribute(new Float32Array(ends.map(e=>e[3])),1));m.name='ultra-park-tubes';m.frustumCulled=false;return m}
/* A lattice girder between two points: four chords and the zigzag between them. */
function girder(k,a,b,w,c=STEEL,n=10){const A=new THREE.Vector3(...a),B=new THREE.Vector3(...b),d=B.clone().sub(A).normalize(),u=Math.abs(d.y)>.9?new THREE.Vector3(1,0,0):new THREE.Vector3(0,1,0);u.addScaledVector(d,-u.dot(d)).normalize();const v=d.clone().cross(u),P=(t,i,j)=>A.clone().lerp(B,t).addScaledVector(u,i*w/2).addScaledVector(v,j*w/2).toArray();
  for(const i of [-1,1])for(const j of [-1,1])k.beam(P(0,i,j),P(1,i,j),w*.14,w*.14,c,1);for(let s=0;s<n;s++){const o=s%2?1:-1;for(const e of [-1,1]){k.beam(P(s/n,o,e),P((s+1)/n,-o,e),w*.08,w*.08,c,1);if(w>.5)k.beam(P(s/n,e,o),P((s+1)/n,e,-o),w*.08,w*.08,c,1)}}}
function build(E,menu){
  const N=root.BBUltraNeon,M=root.BBUltraMetal,g=new THREE.Group(),u=menu?.52:1,dz=menu?-6.1:-49,floor=menu?0:E.groundAt?.(-49)??-1.27,back=wallZ(menu),H=menu?7.5:12.3,W=12.2*u,k=N.kit(g,N.THEMES.park),front=dz+4.2*u;g.name='ultra-park';
  // Four towers, the roof that falls toward the back, and its skirt.
  const low=H-2.9*u;for(const s of [-1,1]){girder(k,[s*W,floor,front],[s*W,H+.5*u,front],.72*u,STEEL,12);girder(k,[s*W,floor,back],[s*W,low,back],.62*u,STEEL,10);girder(k,[s*W,H+.4*u,front],[s*W,low,back],.5*u,STEEL,9);k.box([s*W,floor+.22*u,front],[2.1*u,.44*u,2.1*u],DARK,0);k.box([s*W,floor+.22*u,back],[1.9*u,.44*u,1.9*u],DARK,0)}
  girder(k,[-W,H,front],[W,H,front],.66*u,STEEL,26);girder(k,[-W,low,back],[W,low,back],.5*u,STEEL,20);
  const deep=front-back+2*u,tilt=Math.atan2(H-low,front-back);k.box([0,(H+low)/2+.72*u,(front+back)/2+.3*u],[2*W+1.6*u,.10*u,deep/Math.cos(tilt)],0x23242c,0,[-tilt,0,0]);k.box([0,H+.62*u,front+.95*u],[2*W+1.8*u,.62*u,.10*u],0x191a22,0);
  for(let i=-2;i<=2;i++)k.beam([i*4.8*u,H+.5*u,front],[i*4.8*u,low+.45*u,back],.16*u,.22*u,STEEL,1);
  // Behind the band: white lattice masts that lean against each other, and tubes of light that lean the same way.
  const rz=back+.5*u,ends=[],base=menu?floor+1.0*u:floor+1.1;for(const s of [-1,1]){for(const [x0,x1] of [[10.9,6.4],[7.6,11.1],[5.6,2.6]])girder(k,[s*x0*u,base,rz],[s*x1*u,low-.3*u,rz+.2*u],.46*u,WHITE,12);
    for(let i=0;i<5;i++){const x=(3.5+i*1.72)*u,c=i%2?ICE:YELLOW,lean=(i<3?-1.5:1.3)*u,y0=menu?2.6*u:3.3,y1=low-(1.0+.5*(i%2))*u;ends.push([[s*x,y0,rz+.75*u],[s*(x+lean),y1,rz+.75*u],c,(s*(i+1)+5)/10])}
    // One long pair frames the opening toward the lawn.
    ends.push([[s*(W-.75*u),floor+2.2*u,front+.45*u],[s*(W-.75*u),H-.7*u,front+.45*u],s<0?YELLOW:ICE,s<0?0:1])}
  for(let i=0;i<8;i++)ends.push([[(-10.2+i*2.7)*u,H-.62*u,front+.5*u],[(-8.7+i*2.7)*u,H-.62*u,front+.5*u],i%2?YELLOW:ICE,i/8]);
  const light=tubes(ends,.085*u);g.add(light);
  // Loudspeakers: a curved hang on each side and a stack under it.
  for(const s of [-1,1]){const x=s*14.9*u;for(let i=0;i<8;i++){const a=i*i*.0065,y=H-1.0*u-i*.80*u,z=front+.5*u-i*i*.022*u;k.box([x,y,z],[2.3*u,.74*u,1.15*u],0x1c1d22,0,[a,0,0]);k.box([x,y,z+.59*u],[2.12*u,.60*u,.04*u],0x3a3b42,2,[a,0,0])}
    k.beam([x,H+1.2*u,front+.2*u],[x,H-.6*u,front+.3*u],.10*u,.10*u,STEEL,1);k.beam([s*W,H+.3*u,front],[x+s*.6*u,H+.3*u,front],.34*u,.34*u,STEEL,1);
    for(let r=0;r<2;r++)for(let c=0;c<2;c++)M.cabinet(k,s*(14.0+c*2.2)*u,floor+(1.1+r*2.15)*u,front+.9*u,2.1*u,2.1*u,1.5*u,u*.8);
    // Dark banners with the circle and the bolt
    const bx=s*18.3*u,by=floor+(menu?6.0:7.4)*(menu?u*1.1:1),bh=(menu?8.2:10.6)*u,bz=front+.1*u;k.box([bx,by,bz],[3.5*u,bh,.10*u],0x12131c,0);for(const e of [-1,1]){k.box([bx+e*1.84*u,by-.6*u,bz-.05*u],[.16*u,bh+1.4*u,.16*u],STEEL,1);k.box([bx,by+e*bh*.5,bz],[3.8*u,.14*u,.16*u],STEEL,1)}
    k.cyl([bx,by+1.5*u,bz+.07*u],1.28*u,.05*u,0xf0b52a,0,[Math.PI/2,0,0]);k.cyl([bx,by+1.5*u,bz+.10*u],1.06*u,.05*u,0x12131c,0,[Math.PI/2,0,0]);
    const q=(a,b)=>[bx+a*u,by+(1.5+b)*u,bz+.15*u];k.beam(q(.30,.82),q(-.28,-.08),.24*u,.05*u,0xf0b52a,0);k.beam(q(-.36,.02),q(.36,.06),.22*u,.05*u,0xf0b52a,0);k.beam(q(.28,.10),q(-.26,-.86),.24*u,.05*u,0xf0b52a,0);for(const [j,c] of [[0,0xe2447a],[1,0xf0b52a],[2,0x5aa8e0]])k.box([bx,by-(1.2+j*.62)*u,bz+.07*u],[2.6*u,.26*u,.05*u],c,0)}
  // Festoon lights between posts along the lawn, and a small white tent under the trees.
  for(const s of [-1,1]){for(let i=0;i<4;i++){const z0=dz+(6+i*11)*u,y=v=>(E.groundAt?.(v)??0)+5.1*u,x=s*21.5*u;for(let j=0;j<9;j++){const p=q=>{const z=z0+11*u*q;return [x,y(z)+.3*u-1.5*u*4*q*(1-q),z]},a=p(j/9),b=p((j+1)/9);k.beam(a,b,.035*u,.035*u,DARK,0);k.ball(b,.19*u,0xffd890,3)}}}
  {const x=-27*u,z=dz+7*u,y=floor,q=2.6*u;for(const a of [-1,1])for(const b of [-1,1])k.box([x+a*q,y+1.5*u,z+b*q],[.12*u,3*u,.12*u],STEEL,1);k.mesh(new THREE.ConeGeometry(q*1.5,1.9*u,4,1).rotateY(Math.PI/4),[x,y+3.9*u,z],0xd9d6cc,0);k.box([x,y+2.75*u,z],[2.1*q,.5*u,2.1*q],0xd9d6cc,0);k.ball([x,y+2.3*u,z],.3*u,0xffd890,3)}
  k.build('ultra-park',{round:12,ball:[7,5]});
  // Ten heads in the roof and, in a song, six on the deck behind the band that look up into the evening.
  const S=menu?1.25:2.6,set=new THREE.Group(),rig=[];set.scale.setScalar(S);set.position.set(0,H-.35*u,front-.1*u);g.add(set);for(let i=0;i<(menu?8:10);i++){const q=i/(menu?7:9)*2-1;rig.push({x:q*10.9*u/S,y:-.18,z:0,u:q,c:i%3===1?0:1,size:1.05})}for(let i=0;i<6;i++){const q=i/5*2-1;rig.push({x:q*9.2*u/S,y:((menu?floor+1.5*u:floor+2.0)-(H-.35*u))/S,z:(rz+1.1*u-front+.1*u)/S,u:q,c:i%2,size:1.05,floor:true})}const heads=N.moving(set,rig,N.THEMES.park);
  const mid=(floor+H)/2,half=12*u,air=N.haze({w:40*u,h:24*u,lamps:11/20,top:(low-mid+.25*u)/half,low:[[-.40,(floor+5*u-mid)/half],[-.22,(floor+5*u-mid)/half],[.22,(floor+5*u-mid)/half],[.40,(floor+5*u-mid)/half]],gain:1.0,soft:.60});air.mesh.position.set(0,mid,rz+1.5*u);g.add(air.mesh);
  const at=[];if(!menu)for(const s of [-1,1])for(const x of [4.2,8.9])for(const a of [-1,1])at.push([s*x+a*.48,H-1.25,front+.3]);const blind=at.length&&M?.blinders?M.blinders(at,.40):null;if(blind)g.add(blind.mesh);
  let fan=null;if(!menu&&N.lasers){const p=new THREE.Group();p.scale.setScalar(2.3);p.position.set(0,floor+2.2,front-.6);fan=N.lasers([4.4,.9,0]);p.add(fan.mesh);g.add(p)}
  E.g.add(g);return {g,heads,air,blind,fan,light};
}
function mount(E,{menu=false}={}){
  if(!E.park||!root.BBUltraNeon)return null;const calm=root.matchMedia?.('(prefers-reduced-motion: reduce)');let v=null,hidden=null,last=null,vol=1;
  const inside=(o,names)=>{for(;o;o=o.parent)if(names.includes(o.name))return true;return false};
  function mask(){const hide=o=>o.traverse(c=>{if(c.layers.mask&&!hidden.has(c)&&!inside(c,KEEP)){hidden.set(c,c.layers.mask);c.layers.mask=0}});E.g.traverse(o=>{if(RETIRED.includes(o.name))hide(o)});for(const c of E.stage.children)if(c.isMesh)hide(c)}
  return {get parts(){return v?[v.g]:[]},set(on,level){if(level)vol=level.vol;if(on&&!v)v=build(E,menu);if(v){v.g.visible=on;v.air.set(vol)}if(on&&!hidden){hidden=new Map();mask()}else if(!on&&hidden){for(const [o,m] of hidden)o.layers.mask=m;hidden=null;last=null}},
    tick(ph,e,t,playing=true){if(!hidden)return;const dt=last===null?0:Math.max(0,Math.min(.1,t-last)),N=root.BBUltraNeon,S=N.song,P=root.BBPark;last=t;N.shared.uNight.value=P.night.value;v.air.mesh.material.uniforms.uGain.value=(.35+.65*P.night.value)*(vol<.4?.8:1);
      const w=root.BBUltraPerformer?.stageWash;if(w){P.washA.value.setRGB(w.left.x,w.left.y,w.left.z).multiplyScalar(.30*(w.pump||1));P.washB.value.setRGB(w.right.x,w.right.y,w.right.z).multiplyScalar(.30*(w.pump||1))}
      if(v.blind)v.blind.level.value=playing&&!calm?.matches&&!S.soft?root.BBUltraMetal.blinderLevel(ph,e,S):0;v.fan?.tick(playing);v.heads.tick(ph,dt,vol*(.55+.45*P.night.value))}};
}
return {mount,wallZ,tubes,girder};
});
