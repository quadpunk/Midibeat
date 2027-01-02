/* MIDI-Beat: The Park. A lawn among big trees on a summer evening, with the city behind it. Everything here is drawn by the game itself and shared by
 * Simplified (2D) and High (3D): one horizon, one lawn and two instanced draws of trees. What belongs to the concert (roof, lamps, tubes) is in ultra-park.js.
 * The skyline is one small picture, drawn once when the scene is built; after that only windows, stars and the sun change, in the shader. */
(function(root){
'use strict';
const THREE=root.THREE;if(!THREE)return;
const night={value:.10},time={value:0},washA={value:new THREE.Color(0x3a2a18)},washB={value:new THREE.Color(0x3a2a18)};
const W=1024,H=256,CX=5,CY=6,UNIT=.125,R=118; // picture size, one window cell, metres per picture element, distance to the horizon
/** Two rows of houses. Red: near row, green: far row, blue: windows, alpha: edges that catch the light. */
function skyline(){
  const D=new Uint8Array(W*H*4);let n=29;const r=()=>(n=(n*16807)%2147483647)/2147483647,set=(x,y,c,v=255)=>{x=(x%W+W)%W;if(y>=0&&y<H)D[(y*W+x)*4+c]=v};
  const house=(x0,cells,floors,c)=>{const w=cells*CX,h=floors*CY,step=cells>5&&r()<.5?1+Math.floor(r()*2):0,top=Math.floor(h*(step?.72:1));
    for(let y=0;y<h;y++){const a=y<top?0:step*CX,b=w-a;for(let x=a;x<b;x++){set(x0+x,y,c);if(c===0){const lx=x%CX,ly=y%CY;if(x>a+1&&x<b-2&&y>7&&y<h-3&&lx>0&&lx<4&&ly>0&&ly<4)set(x0+x,y,2)}}
      if(c===0){set(x0+a,y,3);set(x0+b-1,y,3,150)}}
    for(let x=0;x<w;x++)if(c===0)set(x0+x,x>=step*CX&&x<w-step*CX?h-1:top-1,3);
    if(r()<.34){const m=x0+Math.floor(w/2),k=10+Math.floor(r()*18);for(let y=0;y<k;y++){set(m,h+y,c);if(y<k*.4)set(m+1,h+y,c)}if(c===0)set(m,h+k,3)}
    else if(r()<.3)for(let i=1;i<=w/2-step*CX;i++)for(let x=i;x<w-step*CX*2-i;x++)if(i<14)set(x0+step*CX+x,h+i-1,c)};
  for(let x=0;x<W;){const k=4+Math.floor(r()*6);house(x,k,16+Math.floor(r()*15+(r()<.2?9:0)),1);x+=k*CX-(r()<.5?CX:0)}
  for(let x=0;x<W;){const k=4+Math.floor(r()*7);if(r()<.86)house(x,k,7+Math.floor(r()*13+(r()<.16?8:0)),0);x+=k*CX+(r()<.25?CX:0)}
  const t=new THREE.DataTexture(D,W,H,THREE.RGBAFormat);t.wrapS=THREE.RepeatWrapping;t.minFilter=THREE.LinearMipmapLinearFilter;t.magFilter=THREE.LinearFilter;t.generateMipmaps=true;t.anisotropy=2;t.needsUpdate=true;return t}
function horizon(k=1,sunAt=-.050){
  const g=new THREE.CylinderGeometry(R*k,R*k,150*k,40,1,true,Math.PI*.38,Math.PI*1.24).translate(0,55*k,0),m=new THREE.Mesh(g,new THREE.ShaderMaterial({name:'park horizon',side:THREE.BackSide,fog:false,toneMapped:false,depthWrite:false,uniforms:{uNight:night,uTime:time,tCity:{value:skyline()},uK:{value:1/k},uSun:{value:sunAt*R}},
    vertexShader:'uniform float uK;varying vec2 vP;void main(){vec3 p=position*uK;vP=vec2(atan(p.x,-p.z)*118.,p.y);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader:`varying vec2 vP;uniform float uNight,uTime,uSun;uniform sampler2D tCity;float h1(vec2 p){p=fract(p*vec2(.1031,.1030));p+=dot(p,p.yx+33.33);return fract((p.x+p.y)*p.x*97.);}
    void main(){vec2 p=vP;float y=max(0.,p.y)/40.;
      vec3 eve=mix(vec3(1.16,.58,.24),vec3(1.02,.36,.27),smoothstep(0.,.40,y));eve=mix(eve,vec3(.62,.21,.38),smoothstep(.30,.85,y));eve=mix(eve,vec3(.16,.10,.34),smoothstep(.80,1.7,y));
      vec3 late=mix(vec3(.44,.13,.36),vec3(.16,.075,.30),smoothstep(0.,.32,y));late=mix(late,vec3(.030,.030,.13),smoothstep(.25,.9,y));vec3 c=mix(eve,late,uNight);
      // The big striped sun goes down behind the houses while the song is played.
      vec2 s=p-vec2(uSun,mix(14.5,-11.,uNight));float d=length(s),r=9.6,v=s.y/r,glow=1.-.55*uNight;c+=vec3(1.,.34,.22)*exp(-max(0.,d-r)*.055)*.34*glow;
      float cut=step(v,.34)*step(fract(v*5.5-.1),.10+.42*clamp((.34-v)/1.34,0.,1.)),sun=(1.-smoothstep(r-.25,r+.25,d))*(1.-cut);c=mix(c,mix(vec3(1.10,.20,.46),vec3(1.30,.88,.34),smoothstep(-.9,.8,v)),sun);
      if(y>.25){vec2 q=p*.95,id=floor(q);float st=h1(id+3.);c+=vec3(.80,.86,1.)*step(.945,st)*(1.-smoothstep(.02,.13,length(fract(q)-.5-.3*vec2(sin(st*900.),cos(st*700.)))))*smoothstep(.25,.7,y)*(.12+.88*uNight)*(.65+.35*sin(uTime*1.3+st*600.));}
      // The city lights up the air above its roofs, and two slow beams sweep over them after dark.
      c+=mix(vec3(.16,.07,.02),vec3(.52,.25,.27),uNight)*exp(-max(0.,p.y-4.)*.085)*(.92+.08*sin(uTime*.5+p.x*.05));
      for(int i=0;i<2;i++){float k=float(i),a=(k-.5)*1.0+.42*sin(uTime*(.16+.05*k)+k*2.);vec2 b=p-vec2(k*92.-52.,9.);float l=max(0.,b.y),w=abs(b.x-l*a)/(.35+l*.055);c+=vec3(.55,.62,.85)*exp(-w*w)*smoothstep(0.,4.,b.y)*exp(-l*.040)*.42*uNight;}
      vec2 w=p/${UNIT.toFixed(3)};/* lower houses where the sun goes down */w.y+=floor((1.-smoothstep(9.,30.,abs((floor(w.x/40.)+.5)*40.*${UNIT.toFixed(3)}-uSun)))*9.)*7.;if(w.y<${H-2}.&&w.y>0.){vec4 t=texture2D(tCity,w/vec2(${W}.,${H}.));
        c=mix(c,mix(vec3(.72,.26,.27),vec3(.12,.07,.25),uNight)*(.80+.5*y),t.g);vec3 wall=mix(vec3(.27,.10,.17),vec3(.030,.030,.095),uNight);
        // Each window has its own clock: most of them stay as they are, a few go out or come on, over and over.
        vec2 cell=floor(w/vec2(${CX}.,${CY}.));float a=h1(cell+.5),b=h1(cell+41.),on=step(a,.30+.34*uNight),blink=b>.72?smoothstep(-.25,.25,sin(uTime*(.22+.5*fract(b*37.))+a*40.)):1.;vec3 lamp=b<.10?vec3(.45,.80,1.):b<.20?vec3(1.,.48,.62):vec3(1.,.74,.30);
        wall+=lamp*t.b*on*blink*(.42+.73*uNight)+vec3(.10,.62,.80)*t.a*(.16+.42*uNight);c=mix(c,wall,t.r);}
      // The trees of the park in front of the city, flat: two rows of round crowns, now and then a tall one.
      for(int i=0;i<2;i++){float k=float(i),clear=smoothstep(11.,19.,abs(p.x-uSun)),wd=10.-3.5*k,q=p.x/wd+k*.43,id=floor(q),r1=h1(vec2(id+.5,k*7.+2.)),u=(fract(q)-.5)*2.,tall=step(.72,r1)*(1.-k)*clear,top=2.6-k*1.2+r1*2.2+tall*4.2,rd=(.56+.30*r1)*wd*.5;
        vec2 e=vec2(u*wd*.5,p.y-top);e.x+=(h1(vec2(id,9.))-.5)*1.5;float leaf=.30*sin(p.x*3.1+2.*sin(p.y*2.3))*sin(p.y*3.7+k)+.16*sin(p.x*8.3)*sin(p.y*7.9),crown=length(e*vec2(1.,1.15))-rd-leaf,trunk=max(abs(e.x)-.22,p.y-top),low=p.y-(1.6-k*.6+.5*sin(p.x*.21+k*2.)+leaf),t=min(min(crown,trunk),low);
        float lit=smoothstep(-.9,-.05,crown)*.55+.45*leaf;c=mix(c,mix(mix(vec3(.13,.085,.07),vec3(.055,.045,.045),k),vec3(.020,.030,.050)*(1.-.4*k),uNight)*(1.+lit)+vec3(.16,.07,.01)*(1.-uNight)*lit,1.-smoothstep(-.07,.07,t));}
      gl_FragColor=vec4(c,1.);}`}));
  m.name='park-horizon';m.frustumCulled=false;m.renderOrder=-5;return m}
/* Mown in broad stripes, trodden along the middle. The floor of the scene keeps its own shape (it falls toward the stage); this is only its surface. */
function lawn(menu,dz){const u=menu?.52:1;return new THREE.ShaderMaterial({name:'park lawn',fog:false,toneMapped:false,uniforms:{uNight:night,uTime:time,uU:{value:u},uPost:{value:menu?.46:1},uStage:{value:dz},uWashA:washA,uWashB:washB},
    vertexShader:'varying vec3 vW;void main(){vec4 w=modelMatrix*vec4(position,1.);vW=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}',
    fragmentShader:`varying vec3 vW;uniform float uNight,uU,uStage,uPost;uniform vec3 uWashA,uWashB;float h1(vec2 p){p=fract(p*vec2(.1031,.1030));p+=dot(p,p.yx+33.33);return fract((p.x+p.y)*p.x*97.);}float ns(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h1(i),h1(i+vec2(1.,0.)),f.x),mix(h1(i+vec2(0.,1.)),h1(i+1.),f.x),f.y);}
    void main(){vec2 p=vW.xz/uU;float d=length(cameraPosition-vW)/uU,near=1.-smoothstep(10.,46.,d),big=ns(p*.35),tuft=ns(p*vec2(9.,4.)),mow=smoothstep(-.12,.12,sin(p.x*1.05));
      vec3 a=mix(vec3(.105,.170,.050),vec3(.205,.270,.085),.30*mow+.36*big+.34*mix(.5,tuft,near));float path=(1.-smoothstep(2.6,4.4,abs(p.x)+1.2*(big-.5)));a=mix(a,vec3(.27,.205,.125)*(.75+.4*tuft),path*.62);
      vec3 l=mix(vec3(1.35,.98,.68),vec3(.20,.21,.36),uNight);float z=p.y-uStage/uU,low=exp(-pow((p.x+13.)*.055,2.))*(1.-uNight)*.55;vec3 c=a*(l+vec3(1.3,.62,.25)*low);
      float spill=exp(-max(0.,z-4.)/10.)*exp(-p.x*p.x/330.);c+=a*(mix(uWashA,uWashB,smoothstep(-9.,9.,p.x))*2.6+vec3(.5,.36,.22))*spill*(.35+.65*uNight);c*=mix(1.,.50,smoothstep(16.,56.,z));
      // Each lamp post lights its own piece of the lawn.
      vec2 tp=vec2(abs(vW.x),vW.z-uStage)/uPost;float lx=tp.x-21.5,lz=tp.y-6.-11.*clamp(floor((tp.y-6.)/11.+.5),0.,3.);float ld=lx*lx+lz*lz;c+=a*vec3(2.3,1.45,.62)*(exp(-ld*.030)+.35*exp(-ld*.006))*(.45+.55*uNight);// Behind the stage the lawn sinks into the dusk, so that nothing but the city is seen back there.
      c=mix(c,mix(vec3(.105,.075,.062),vec3(.016,.022,.040),uNight),.92*(1.-smoothstep(-24.,-9.,z)));gl_FragColor=vec4(c,1.);}`})}
/* Broad old trees: a trunk with a few limbs, and a crown of rounded clumps whose edges dissolve into leaves. list: x, z, height, turn, and for a bush how
 * much of the height is under the ground and how broad it is. */
function trees(list,ground,unit=1,stage=0){
  const T={p:[],n:[],i:[]},F={p:[],n:[],i:[]};let s=5;const r=()=>(s=(s*16807)%2147483647)/2147483647,V=(x,y,z)=>new THREE.Vector3(x,y,z);
  const limb=(a,b,r0,r1)=>{const o=T.p.length/3,ax=b.clone().sub(a).normalize(),u=V(0,0,1).cross(ax);if(u.lengthSq()<.01)u.set(1,0,0);u.normalize();const w=ax.clone().cross(u);for(const [c,q] of [[a,r0],[b,r1]])for(let k=0;k<6;k++){const t=k/6*6.2832,d=u.clone().multiplyScalar(Math.cos(t)).addScaledVector(w,Math.sin(t));T.p.push(c.x+d.x*q,c.y+d.y*q,c.z+d.z*q);T.n.push(d.x,d.y,d.z)}for(let k=0;k<6;k++){const j=(k+1)%6;T.i.push(o+k,o+6+k,o+j,o+j,o+6+k,o+6+j)}};
  limb(V(0,-.06,0),V(.01,.36,0),.036,.024);const tops=[[0,.74,0,.215],[.19,.60,.05,.170],[-.20,.61,-.03,.175],[.05,.57,.20,.165],[-.06,.58,-.20,.165],[.13,.80,-.09,.150],[-.13,.82,.07,.150],[.29,.47,-.05,.115],[-.30,.48,.06,.115]];
  for(const [x,y,z] of tops.slice(0,7))limb(V(.01,.33,0),V(x*.72,y-.06,z*.72),.018,.006);
  const ball=new THREE.IcosahedronGeometry(1,1),seen=new Map(),bp=ball.attributes.position,bi=[];const B=[];for(let i=0;i<bp.count;i++){const k=[bp.getX(i),bp.getY(i),bp.getZ(i)].map(v=>v.toFixed(3)).join();let h=seen.get(k);if(h===undefined){h=B.length;seen.set(k,h);B.push(V(bp.getX(i),bp.getY(i),bp.getZ(i)))}bi.push(h)}ball.dispose();
  for(const [x,y,z,q] of tops){const o=F.p.length/3;for(const v of B){const k=q*(.86+.28*r());F.p.push(x+v.x*k*1.08,y+v.y*k*.86,z+v.z*k*1.08);const n=V(v.x*.75+x*1.4,v.y*.75+(y-.55)*1.3,v.z*.75+z*1.4).normalize();F.n.push(n.x,n.y,n.z)}for(const i of bi)F.i.push(o+i)}
  const geo=o=>{const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(o.p,3));g.setAttribute('normal',new THREE.Float32BufferAttribute(o.n,3));g.setIndex(o.i);return g},u={uNight:night,uTime:time,uWashA:washA,uWashB:washB,uU:{value:unit},uStage:{value:stage}};
  const make=leaf=>{const m=new THREE.InstancedMesh(geo(leaf?F:T),new THREE.ShaderMaterial({name:leaf?'park crown':'park trunk',fog:false,toneMapped:false,uniforms:u,
      vertexShader:`uniform float uTime;varying vec3 vN,vW,vL;varying float vH;void main(){vec3 p=position;vec4 o=modelMatrix*instanceMatrix*vec4(0.,0.,0.,1.);float g=sin(uTime*.6+o.x*.21+o.z*.13)*.6+sin(uTime*1.5+o.z+p.y*3.)*.3;p.x+=.014*g*p.y*p.y;${leaf?'p.y+=.006*sin(uTime*2.1+p.x*14.+p.z*11.+o.x);':''}vec4 w=modelMatrix*instanceMatrix*vec4(p,1.);vW=w.xyz;vL=p+o.xyz*.37;vH=p.y;vN=normalize(mat3(modelMatrix)*mat3(instanceMatrix)*normal);gl_Position=projectionMatrix*viewMatrix*w;}`,
      fragmentShader:`uniform float uNight,uU,uStage;uniform vec3 uWashA,uWashB;varying vec3 vN,vW,vL;varying float vH;void main(){vec3 N=normalize(vN),V=normalize(cameraPosition-vW);
        ${leaf?`vec3 q=vL*46.;float lf=sin(q.x+1.7*sin(q.y*.7))*sin(q.y*1.1+1.5*sin(q.z*.8))*sin(q.z+1.3*sin(q.x*.6)),clump=sin(vL.x*15.+2.*sin(vL.y*11.))*sin(vL.z*14.+vL.y*9.);if(dot(N,V)<.30+.42*lf)discard;
        vec3 a=mix(vec3(.045,.075,.028),vec3(.155,.190,.060),clamp(.45+.38*lf+.28*clump,0.,1.));float thin=1.-max(0.,dot(N,V));`:'vec3 a=vec3(.105,.075,.055);float thin=.2,lf=0.;'}
        float low=max(0.,dot(N,normalize(vec3(-.45,.18,-.86)))),up=.5+.5*N.y;vec3 c=a*mix(vec3(1.25,.92,.80),vec3(.17,.19,.36),uNight)*(.42+.85*up)+(a*1.5+vec3(.05,.03,.0))*vec3(1.7,.80,.30)*(low*.9+pow(thin,3.)*.55)*(1.-.92*uNight);
        // Lamps in the grass turn upward into the crowns, in the colours of the show.
        vec3 w=mix(uWashA,uWashB,smoothstep(-6.,6.,vW.x));vec2 tp=vW.xz/uU;float tz=tp.y-uStage/uU;float lx=abs(tp.x)-21.5,lz=tz-6.-11.*clamp(floor((tz-6.)/11.+.5),0.,3.);c+=a*vec3(4.6,2.7,1.0)*exp(-(lx*lx+lz*lz)*.016)*(1.-smoothstep(.15,.95,vH))*(.45+.55*uNight);
        c+=a*w*(${leaf?'4.2':'.9'}*(1.-smoothstep(.20,.95,vH))+.5)*(.25+.75*uNight)*(.55-.45*N.y);gl_FragColor=vec4(c,1.);}`}),list.length);
    m.name=m.material.name.replace(' ','-');m.frustumCulled=false;return m};
  const parts=[make(false),make(true)],o=new THREE.Object3D();
  const place=()=>{list.forEach(([x,z,h,a,sink=0,wide=1.05],i)=>{o.position.set(x,ground(z)-sink*h,z);o.rotation.set(0,a,0);o.scale.set(h*wide,h,h*wide);o.updateMatrix();for(const m of parts)m.setMatrixAt(i,o.matrix)});for(const m of parts)m.instanceMatrix.needsUpdate=true};place();return {parts,place}}
/** The scenery around the stage, for both graphics profiles. */
function scenery({g,stage,tick,menu,dz,dy,groundAt,done=()=>null}){
  const u=menu?.46:1,park=new THREE.Group();park.name='park-scenery';g.add(park);let n=17;const r=()=>(n=(n*16807)%2147483647)/2147483647;
  const sky=horizon(menu?.55:1);sky.position.set(0,menu?.4:-1.6,dz+(menu?16:34));park.add(sky);
  const list=[];for(const s of [-1,1]){for(let i=0;i<(menu?5:7);i++)list.push([s*(24+r()*5+(i%2)*6)*u,dz+(1+i*8.6+r()*3)*u,(12.5+r()*4.5)*u,r()*6.28]);for(let i=0;i<4;i++)list.push([s*(15.5+i*8+r()*3)*u,dz-(13+r()*9)*u,(10.5+r()*4)*u,r()*6.28])}
  // A hedge closes the view behind the stage: low bushes in front, taller ones in the gaps behind them, and the city above.
  for(let i=0;i<7;i++)list.push([(i-3)*4.9*u,dz-(12.2+r()*.8)*u,(5.4+r()*1.2)*u,r()*6.28,.40,1.35]);for(let i=0;i<8;i++)list.push([(i-3.5)*5.3*u,dz-(16.5+r()*1.5)*u,(8.2+r()*1.8)*u,r()*6.28,.38,1.15]);
  const wood=trees(list,groundAt,u,dz);for(const m of wood.parts)park.add(m);
  // Lamp posts along the lawn and the plain arch of the small stage; the concert roof of High (3D) takes the place of the arch.
  const box=new THREE.BoxGeometry(1,1,1),posts=[],iron=new THREE.MeshBasicMaterial({color:0x1c2024,fog:false}),glow=new THREE.MeshBasicMaterial({color:0xffdfa6,fog:false}),at=[];for(const s of [-1,1])for(let i=0;i<4;i++)at.push([s*21.5*u,dz+(6+i*11)*u]);
  const pole=new THREE.InstancedMesh(box,iron,at.length),globe=new THREE.InstancedMesh(new THREE.SphereGeometry(.5,12,8),glow,at.length),o=new THREE.Object3D();pole.name='park-posts';globe.name='park-lamps';for(const m of [pole,globe]){m.frustumCulled=false;park.add(m)}
  const stand=()=>{at.forEach(([x,z],i)=>{const y=groundAt(z);o.rotation.set(0,0,0);o.position.set(x,y+2.5*u,z);o.scale.set(.16*u,5*u,.16*u);o.updateMatrix();pole.setMatrixAt(i,o.matrix);o.position.y=y+5.3*u;o.scale.setScalar(.85*u);o.updateMatrix();globe.setMatrixAt(i,o.matrix)});pole.instanceMatrix.needsUpdate=globe.instanceMatrix.needsUpdate=true};stand();
  const arch=new THREE.Group();arch.name='park-arch';arch.position.set(0,dy,-2.7);stage.add(arch);const A=menu?6:4.1,rim=[[0xffc93c,A],[0xf3efe4,A+.2],[0x57b6ff,A+.4]];
  rim.forEach(([c,q],i)=>{const m=new THREE.Mesh(new THREE.TorusGeometry(q,.06,5,36,Math.PI),new THREE.MeshBasicMaterial({color:c,fog:false}));m.position.z=-i*.1;m.scale.y=.86;arch.add(m)});
  let level=groundAt(dz);tick.push((t,bass,mid)=>{time.value=(Number(t)||0)%3600;const q=done(),x=Math.max(0,Math.min(1,((q??0)-.10)/.68));night.value=q===null?.34:.04+.96*x*x*(3-2*x);const now=groundAt(dz);if(now!==level){level=now;wood.place();stand()}});
  return park}
root.BBPark={night,time,washA,washB,lawn,scenery,skyline};
})(typeof window!=='undefined'?window:globalThis);
