/* MIDI-Beat Ultra performers: GPU-skinned people with two-bone arm IK. Visual only.
 * The performer reads a beat phase and an energy value; it never touches audio, input, score or timing. */
(function(root,factory){const api=factory(root);if(typeof module==='object'&&module.exports)module.exports=api;else root.BBUltraPerformer=api})(typeof globalThis!=='undefined'?globalThis:this,root=>{
'use strict';
const THREE=root.THREE;if(!THREE)return {};
const V=(x=0,y=0,z=0)=>new THREE.Vector3(x,y,z),clamp=(x,a=0,b=1)=>Math.max(a,Math.min(b,x)),ease=x=>{x=clamp(x);return x*x*x*(x*(x*6-15)+10)};
function decode(d){
  const s=atob(d.data),b=new Uint8Array(s.length);for(let i=0;i<s.length;i++)b[i]=s.charCodeAt(i);
  const n=d.vertices,g=new THREE.BufferGeometry();let o=0;const cut=(T,k)=>{const a=new T(b.buffer.slice(o,o+n*k*T.BYTES_PER_ELEMENT));o+=a.byteLength;return a};
  const q=cut(Uint16Array,3),p=new Float32Array(n*3);for(let i=0;i<n;i++)for(let k=0;k<3;k++)p[i*3+k]=d.min[k]+q[i*3+k]/65535*(d.max[k]-d.min[k]);
  const pad=(a,k)=>{const r=new a.constructor(n*4);for(let i=0;i<n;i++)for(let j=0;j<k;j++)r[i*4+j]=a[i*k+j];return r};
  g.setAttribute('position',new THREE.BufferAttribute(p,3));g.setAttribute('normal',new THREE.BufferAttribute(pad(cut(Int8Array,3),3),4,true));
  g.setAttribute('tone',new THREE.BufferAttribute(pad(cut(Uint8Array,3),3),4,true));const m=cut(Uint8Array,1),ao=cut(Uint8Array,1),surf=new Uint8Array(n*4);for(let i=0;i<n;i++){const w=m[i]%40;surf[i*4]=w<8?m[i]-w:m[i];surf[i*4+1]=ao[i];surf[i*4+2]=w<8?w:0}
  g.setAttribute('surf',new THREE.BufferAttribute(surf,4,true));g.setAttribute('skinIndex',new THREE.BufferAttribute(cut(Uint8Array,4),4));g.setAttribute('skinWeight',new THREE.BufferAttribute(cut(Uint8Array,4),4,true));
  g.setIndex(new THREE.BufferAttribute(new Uint16Array(b.buffer.slice(o,o+=d.triangles*6)),1));
  // Expressions: offsets for the head's vertices only, spread out to one attribute per expression.
  const F=d.face,fid=new Uint16Array(b.buffer.slice(o,o+F.count*2)),fd=new Int8Array(b.buffer,o+F.count*2);F.names.forEach((name,k)=>{const a=new Int8Array(n*4);for(let i=0;i<F.count;i++)for(let j=0;j<3;j++)a[fid[i]*4+j]=fd[i*F.names.length*3+k*3+j];g.setAttribute('f_'+name,new THREE.BufferAttribute(a,4,true))});
  g.boundingSphere=new THREE.Sphere(V(0,d.height*.55,0),d.height*.95);return g;
}
// One forward-lit shader for every surface: skin with soft terminator, cloth sheen, hair highlight, metal and LEDs.
function material(light,coated,pale,lead){
  const L=light||{},c=v=>({value:new THREE.Color(v)}),v=(x,y,z)=>({value:V(x,y,z).normalize()});
  const u={sockTop:{value:0},dye:{value:[0,1,2,3,4,5,6,7].map(()=>V(1,1,1))},pattern:{value:new THREE.Vector4()},rips:{value:[0,1,2,3].map(()=>new THREE.Vector4(0,0,0,0))},ripSkin:{value:new THREE.Vector4(0,0,0,-9)},complexion:{value:new THREE.Vector3(1,1,1)},hem:{value:new THREE.Vector4()},hemAt:{value:new THREE.Vector4(1,0,1,0)},print:{value:null},printAt:{value:new THREE.Vector4(0,1,0,-1)},inkA:{value:V()},inkB:{value:V()},patternCol:{value:V()},paint:{value:null},paintAt:{value:V(0,1,0)},iris:{value:new THREE.Color(.2,.15,.1)},eyeR:{value:.0125},face2:{value:V()},keyDir:v(-.55,.62,.72),keyCol:c(L.key??0xffe2c8),fillDir:v(.85,.15,.50),fillCol:c(L.fill??0x5f86ff),rimLDir:v(-.72,.42,-.72),rimLCol:c(L.rimL??0xff9a4d),rimRDir:v(.75,.40,-.70),rimRCol:c(L.rimR??0x58b8ff),sky:c(L.sky??0x3a4468),ground:c(L.ground??0x2a1838),glowCol:c(L.glow??0x26d9ff),washDirA:v(-.8,.3,.5),washDirB:v(.8,.3,.5),washA:{value:V()},washB:{value:V()},keyGain:{value:1},pump:{value:1},level:{value:L.level??1},beat:{value:0},mask:{value:1},jaw:{value:0},face:{value:new THREE.Vector4()},faceScale:{value:0},gaze:{value:new THREE.Vector2()},lowLash:{value:0},mouthAt:{value:V(0,-9,0)},skew:{value:new THREE.Vector4(0,0,0,0)},lips:{value:new THREE.Vector4(0,0,0,0)},years:{value:.3},pupil:{value:.17},agape:{value:0},sweat:{value:0},eyeL:{value:V(0,-9,0)},detail:{value:new THREE.Vector4(-9,0,0,0)},hair:{value:new THREE.Vector4(0,-1,0,0)},flow:{value:new THREE.Vector4()},limbs:{value:[0,1,2,3].map(()=>V(0,-99,0))},prop:{value:new THREE.Matrix4()},held:{value:-1}};
  if(lead)u.carry={value:new THREE.Vector4()};
  return new THREE.ShaderMaterial({name:'ultra performer',defines:coated?{COAT:1}:pale?{PALE:1}:{},uniforms:u,skinning:true,extensions:{derivatives:true},side:THREE.DoubleSide,toneMapped:false,
    vertexShader:`${lead?'uniform vec4 carry;':''}
      uniform vec3 dye[8];varying float vG;varying float vD;uniform vec3 face2,paintAt;attribute vec3 f_grit;attribute vec3 f_sing;attribute vec3 f_smirk;varying float vF;varying vec3 vT;varying vec3 vB;uniform float jaw,faceScale,lowLash,eyeR,agape;uniform vec3 mouthAt;uniform vec4 skew,lips;uniform vec4 face;uniform vec2 gaze;uniform vec3 eyeL;uniform vec4 hair,flow,hem,hemAt;attribute vec3 f_smile;attribute vec3 f_blink;attribute vec3 f_brow;attribute vec3 f_frown;attribute vec3 f_jaw;attribute vec4 tone;attribute vec4 surf;varying vec3 vN;varying vec3 vP;varying vec3 vTone;varying float vM;varying float vA;varying vec3 vO;varying float vS;
      #include <skinning_pars_vertex>
      void main(){
        #include <skinbase_vertex>
        vec3 objectNormal=normal.xyz;
        #include <skinnormal_vertex>
        vec3 transformed=position;
        /* The face. Each half is a little stronger or weaker than the other (skew: smile, brow, lid, snarl). The offsets of the model move the big parts; what real muscles do besides,
           cheeks and lower lids that rise, lips that widen, purse or press, is added here from where a point lies. lips = wide, pursed, upper lip raised, pressed. */
        {
          float side=clamp(position.x*70.,-1.,1.),sm=max(0.,face.x*(1.+skew.x*side)),br=face.z*(1.+skew.y*side),shut=clamp(face.y+skew.z*side*face.y*(1.-face.y)*4.,0.,1.15)-agape,gr=min(.95,face2.x*(1.+skew.w*side));
          transformed+=(f_smile*sm*vec3(1.,.74,1.)+f_blink*shut+f_brow*br*1.45+f_frown*face.w*1.15+f_jaw*jaw+f_grit*gr+f_sing*face2.y+f_smirk*face2.z)*faceScale;
          // A lifted upper lip is drawn back over the gums: what lies behind it moves back as well, or it would come through.
          if(abs(surf.x*255.-20.)<1.)transformed.z-=(.75+.25*step(tone.r,.25))*smoothstep(.003,.014,position.y-mouthAt.y)*(.021*lips.z+.017*face2.x+.006*face.x);
          if(mouthAt.y>0.&&position.z>mouthAt.z-.085&&position.y>mouthAt.y-.05&&abs(surf.x*255.-20.)>1.&&abs(surf.x*255.-160.)>1.){
            float soft_=step(surf.x*255.,1.)+step(abs(surf.x*255.-120.),1.);
            #ifdef COAT
            soft_+=step(abs(surf.x*255.-80.),1.);
            #endif
            float u=(eyeL.y-mouthAt.y)/.068,ax=abs(position.x),sx=sign(position.x),my=position.y-mouthAt.y;vec2 m=vec2(ax/(.032*u),my/(.021*u));float mw=exp(-dot(m,m)),up=step(0.,my-.0000);
            float joy=sm+.55*gr+.7*face2.z*step(0.,position.x);
            vec2 c=(vec2(ax,position.y)-vec2(.037*u,mouthAt.y+.033*u))/(.0155*u);float ck=exp(-dot(c,c))*joy*soft_;transformed+=vec3(sx*.0012,.0042,.0034)*ck*u;
            // the lower lid pushes up under the eye when the cheek does, or when somebody squints
            vec2 l=vec2(ax-eyeL.x,position.y-eyeL.y+.0085)/vec2(.0165,.0070);transformed.y+=soft_*exp(-dot(l,l))*(.0023*joy+.0017*face.w+.0018*face2.y)*step(position.y,eyeL.y-.001);
            // inner brows together and down, the outer ends stay
            vec2 b=vec2(ax-.013,position.y-eyeL.y-.021)/vec2(.012,.013);transformed+=soft_*exp(-dot(b,b))*vec3(-sx*.0030,-.0016,.0012)*face.w;
            float cw=exp(-pow((ax-.026*u)/(.016*u),2.)-pow(my/(.014*u),2.));transformed.x+=sx*cw*sm*.0052*u+position.x*mw*(.20*lips.x+.06*sm-.34*lips.y);transformed.z-=cw*sm*.0030*u;transformed.z+=mw*(.0062*lips.y-.0016*lips.x-.0010*sm);
            transformed.y+=mw*(up*.0050*lips.z-my*.42*lips.w)+(1.-up)*mw*.0012*lips.w;transformed.z-=mw*.0028*lips.w;}
        }
        // Glances: the eyeballs turn in their sockets, a little toward each other, as eyes do that look at something in the room.
        if(abs(surf.x*255.-160.)<20.){vec3 ec=vec3(position.x<0.?-eyeL.x:eyeL.x,eyeL.yz),r=position-ec;if(length(r)<.0185){float gz=gaze.x-sign(position.x)*.020;r.xz=vec2(r.x*cos(gz)+r.z*sin(gz),r.z*cos(gz)-r.x*sin(gz));r.yz=vec2(r.y*cos(gaze.y)+r.z*sin(gaze.y),r.z*cos(gaze.y)-r.y*sin(gaze.y));transformed=ec+r;}}
        // A lid is stiff paper in the model and would cut through the ball. It slides over it instead, and so do its lashes.
        else if((surf.x*255.<1.||abs(surf.x*255.-120.)<1.&&position.y>eyeL.y-.0015)&&eyeR>.001){vec3 ec=vec3(position.x<0.?-eyeL.x:eyeL.x,eyeL.yz),q=transformed-ec;float l=length(q),R=eyeR+(surf.x*255.>100.?.0011:.0007);if(l<R&&q.z>.002&&length(position-ec)<.032)transformed=ec+q*(mix(1.,R/l,smoothstep(0.,.006,q.z)));}
        // The lower lashes of the model are a solid black band; where the picture has its own fine ones the band goes in behind the lid.
        if(lowLash>0.&&abs(surf.x*255.-120.)<1.&&position.y<eyeL.y-.0015&&length(vec3(abs(position.x),position.yz)-eyeL)<.030)transformed=vec3(position.x<0.?-eyeL.x:eyeL.x,eyeL.yz);
        // Loose hair trails the head: more toward the tips, never inward through the neck; the beard stays put. hair = top, bottom, axis z, amount.
        if(hair.w>0.&&abs(surf.x*255.-120.)<1.){float k=clamp((hair.x-position.y)/(hair.x-hair.y),0.,1.);k*=k*hair.w*(1.-(1.-smoothstep(.065,.085,abs(position.x)))*smoothstep(hair.z+.03,hair.z+.06,position.z));
          vec2 r=position.xz-vec2(0.,hair.z),o=normalize(r+vec2(0.,1e-5));vec3 f=flow.xyz*k;f.xz-=o*min(0.,dot(f.xz,o))*.8;f.xz+=vec2(r.y,-r.x)*flow.w*k;transformed+=f;}
        ${lead?`// The front of the upper torso and its fabric move together. Fade out at the shoulders, sides and ribs.
        if(surf.x*255.<41.){
          float weight=(1.-smoothstep(.035,.145,abs(position.y-1.255)))*(1.-smoothstep(.102,.182,abs(position.x)))*smoothstep(.047,.122,position.z);
          transformed+=carry.xyz*weight;}`:''}
        // Shirt tails and the skirt trail the hips: nothing at the waist, most at the hem, away from the body and never into it. hem = offset, twist; hemAt = shirt from, to, skirt from, to.
        if(abs(surf.x*255.-40.)<1.){float part=mod(surf.z*255.,8.),k=abs(part-1.)<.5?clamp((hemAt.x-position.y)/(hemAt.x-hemAt.y),0.,1.)*.6:abs(part-5.)<.5?clamp((hemAt.z-position.y)/(hemAt.z-hemAt.w),0.,1.):0.;
          if(k>0.){k*=k;vec2 r=position.xz-vec2(0.,hair.z),o=normalize(r+vec2(0.,1e-5));vec3 f=hem.xyz*k;f.xz-=o*min(0.,dot(f.xz,o));f.xz+=vec2(r.y,-r.x)*hem.w*k;
            ${lead?`// As the knee moves forward, open the pleats on that side. The waistband stays pinned.
            if(abs(part-5.)<.5){float spread=k*max(0.,o.y*carry.w*clamp(r.x*9.,-1.,1.));f.xz+=o*spread;f.y+=.32*spread;}`:''}
            transformed+=f;}}
        #include <skinning_vertex>
        vec4 w=modelMatrix*vec4(transformed,1.);vP=w.xyz;vN=normalize(mat3(modelMatrix)*objectNormal);
        // Where the face picture lies: skin that looks forward, not the inside of the mouth. vT and vB carry the head's own directions for the relief.
        vF=paintAt.z*step(surf.x*255.,20.)*smoothstep(.10,.40,normal.z)*smoothstep(0.,.02,tone.g);
        #ifdef USE_SKINNING
        vT=mat3(modelMatrix)*(skinMatrix*vec4(1.,0.,0.,0.)).xyz;vB=mat3(modelMatrix)*(skinMatrix*vec4(0.,1.,0.,0.)).xyz;
        #endif
        {float z=surf.z*255.;vG=mod(z,8.);vD=floor(z/8.+.01)/31.;}vTone=tone.rgb*dye[int(vG+.5)];vM=surf.x*255./40.;vA=surf.y;vS=surf.w;vO=position;gl_Position=projectionMatrix*viewMatrix*w;}`,
    fragmentShader:`uniform vec3 mouthAt;uniform vec4 lips,skew;uniform vec3 face2;uniform vec2 gaze;uniform float jaw,years,pupil,sweat,sockTop;uniform vec4 rips[4],ripSkin;uniform vec3 complexion;uniform vec4 pattern,face,printAt;uniform sampler2D print;uniform vec3 inkA,inkB;uniform vec3 patternCol;varying float vG;varying float vD;uniform vec3 limbs[4];uniform mat4 prop;uniform float held;uniform sampler2D paint;uniform vec3 paintAt,iris,eyeL;uniform float eyeR;varying float vF;varying vec3 vT;varying vec3 vB;uniform vec3 keyDir,keyCol,fillDir,fillCol,rimLDir,rimLCol,rimRDir,rimRCol,sky,ground,glowCol;uniform float beat,mask,keyGain,pump,level;uniform vec3 washDirA,washDirB,washA,washB;uniform vec4 detail;
      varying vec3 vN;varying vec3 vP;varying vec3 vTone;varying float vM;varying float vA;varying vec3 vO;varying float vS;
      float is(float k){return max(0.,1.-abs(vM-k)*2.);}
      float h(vec3 p){return fract(sin(dot(p,vec3(12.9898,78.233,37.719)))*43758.5453);}
      float grain(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(mix(h(i),h(i+vec3(1.,0.,0.)),f.x),mix(h(i+vec3(0.,1.,0.)),h(i+vec3(1.,1.,0.)),f.x),f.y),mix(mix(h(i+vec3(0.,0.,1.)),h(i+vec3(1.,0.,1.)),f.x),mix(h(i+vec3(0.,1.,1.)),h(i+vec3(1.)),f.x),f.y),f.z);}
      float ggx(vec3 N,vec3 H,vec3 Vw,float r){float a=r*r,d=max(dot(N,H),0.);d=d*d*(a*a-1.)+1.;return a*a/(3.1416*d*d)*(.25/max(.2,dot(N,Vw)));}
      void main(){
        vec3 Vw=normalize(cameraPosition-vP),N=normalize(vN);if(dot(N,Vw)<0.&&!gl_FrontFacing)N=-N;
        #ifdef COAT
        // How far the coat stands open at each height (half the gap), and what is cut away: the gap itself, and eyes and mouth of the mask.
        float coatK=step(4.5,vG)*step(vG,5.5),maskK=step(6.5,vG)*is(2.),gapX=vO.y>1.12?mix(.040,.082,smoothstep(1.12,1.46,vO.y)):mix(.040,.105,smoothstep(1.12,.45,vO.y)),edge=abs(vO.x)-gapX;
        if(coatK>.5&&edge<0.&&vO.z>.0)discard;
        vec2 mE=(vec2(abs(vO.x),vO.y)-vec2(eyeL.x+.0005,eyeL.y+.0005)),mM=vO.xy-vec2(0.,paintAt.x*0.+eyeL.y-.0745);mE=vec2(mE.x*.96+mE.y*.28,mE.y*.96-mE.x*.28);
        float eyeD=length(mE/vec2(.0205,.0132)),mouD=length(pow(abs(mM)/vec2(.0335,.0150),vec2(1.35)));if(maskK>.5&&min(eyeD,mouD)<1.)discard;
        #endif
        float skin=is(0.),cloth=is(1.),leather=is(2.),hair=is(3.),eye=is(4.),metal=is(5.),glow=is(6.);
        // Torn jeans: rips holds the holes (middle, half width, half height), ripSkin what shows behind them and where the front of the leg begins.
        // tear: 1 in the hole, thread: the white weft left across it, worn: the frayed and washed-out cloth around it.
        float tear=0.,thread=0.,worn=0.,deep=0.,fine=fwidth(vO.x)+fwidth(vO.y);if(ripSkin.w>-8.&&vG>1.5&&vG<2.5&&vO.z>ripSkin.w)for(int i=0;i<4;i++){vec4 R=rips[i];if(R.w<=0.)continue;vec2 q=(vO.xy-R.xy)/R.zw;if(abs(q.x)>1.7||abs(q.y)>2.)continue;
          float jag=.12*sin(vO.x*170.+R.x*90.+2.*sin(vO.y*210.))+.07*sin(vO.x*330.+vO.y*260.)+.05*sin(vO.y*410.+R.y*50.),l=length(q*vec2(1.,1.+.35*q.x*q.x))+jag+1.2*(1.-smoothstep(ripSkin.w,ripSkin.w+.022,vO.z)),w=min(.5,fine/R.w*.7)+.03,in_=1.-smoothstep(.92-w,.92+w,l);tear=max(tear,in_);
          worn=max(worn,(1.-smoothstep(.95,1.55,l))*(1.-in_));deep=max(deep,in_*smoothstep(.35,1.,l+.35*q.y));
          float n=q.y*R.w/.0052+.22*sin(vO.x*70.+R.y*40.),k=floor(n),keep=step(.34,fract(sin(k*12.9898+R.x*78.2)*43758.5)),tw=fine/.0052*.6+.10,cross_=1.-smoothstep(.17,.17+tw,abs(fract(n)-.5));
          float reach=.55+.6*fract(sin(k*39.3+R.y*11.)*9631.);thread=max(thread,in_*cross_*keep*step(1.-reach,abs(q.x)*(.6+.4*sin(k*2.4)))*(1.-.5*smoothstep(.6,1.6,tw)));}
        float bareSkin=tear*(1.-thread);skin=max(skin,step(.5,bareSkin));cloth*=1.-step(.5,bareSkin);
        #ifdef PALE
        float legwear=0.; // garment 6 is a jacket here, not stockings
        #else
        float legwear=step(5.5,vG)*(step(.735,vO.y)+step(vO.y,.30));
        #endif
        if(legwear>.5){skin=0.;cloth=step(.5,vO.y);leather=1.-cloth;}
        // Zip and LED piping are drawn per pixel, so they stay crisp at any mesh density.
        float px=fwidth(vO.y)+.0004,body=cloth*step(abs(vO.x),detail.y);vec3 vC=vTone*(1.+.68*body*step(detail.x,vO.y)*step(.05,detail.y));
        float pipe=body*(1.-smoothstep(.0028,.0028+px,abs(vO.y-detail.x)));glow=max(glow,pipe);cloth*=1.-pipe;
        float zx=cloth*step(0.,vO.z)*step(detail.z,vO.y)*step(vO.y,detail.w),zip=zx*(1.-smoothstep(.0030,.0030+fwidth(vO.x),abs(vO.x)));zip*=.65+.35*step(.5,fract(vO.y*190.));
        metal=max(metal,zip);cloth*=1.-zip;vC=mix(vC,vec3(.62,.64,.70),zip);vC*=1.-.35*zx*smoothstep(.0075,.0045,abs(vO.x))*(1.-zip);
        // The face: skin, make-up, hairs and scars from the picture's upper half, relief and sheen from the lower.
        // Both are skipped for everything that is not face or eye, so clothes and hair cost what they did before.
        vec2 fe=abs(vec2(vO.x,paintAt.x-vO.y)/paintAt.y);float fw=vF*skin*(1.-smoothstep(.84,.97,max(fe.x,fe.y))),sheen=0.;vec2 fdx=dFdx(vO.xy),fdy=dFdy(vO.xy);
        if(fw>.004){
          // A closing lid stretches the line painted along its edge over the whole eye: take the picture from a little higher up instead.
          vec2 lid=vec2(abs(vO.x)-eyeL.x,vO.y-eyeL.y);float up=min(1.,face.y*1.5)*(1.-smoothstep(.016,.024,abs(lid.x)))*smoothstep(-.002,.001,lid.y)*(1.-smoothstep(.006,.016,lid.y))*.0052;
          vec2 fu=vec2(vO.x,paintAt.x-vO.y-up)/(2.*paintAt.y)+.5;fu.y=clamp(fu.y,.004,.996)*.5;vec2 fs=vec2(.36,-.18)/paintAt.y; // a little sharper than the pixel size, so brows and lashes hold at stage distance
          #if __VERSION__>=300
          vec3 fc=textureGrad(paint,fu,fdx*fs,fdy*fs).rgb,fRel=textureGrad(paint,fu+vec2(0.,.5),fdx*fs,fdy*fs).rgb;
          #else
          vec3 fc=texture2D(paint,fu).rgb,fRel=texture2D(paint,fu+vec2(0.,.5)).rgb;
          #endif
          vC=mix(vC,fc,fw);vec2 fg=(fRel.xy-.502)*fw*2.2;N=normalize(N-normalize(vT)*fg.x-normalize(vB)*fg.y);sheen=(fRel.z-.42)*fw;
        }
        /* The eye is drawn per pixel: iris with fibres, a soft dark ring, pupil, a moist edge over the lower lid and shade under the upper one.
           er turns with the ball; es is where the point has come to, so that the lamp's reflection and the shade stay while the eye looks around. */
        float catchL=0.;if(eye>.5&&abs(vO.z-eyeL.z)<eyeR*1.35){
          float sd=sign(vO.x);vec2 er=vec2(abs(vO.x)-eyeL.x,vO.y-eyeL.y)/eyeR,es=vec2(er.x*sd+sin(gaze.x),er.y+sin(gaze.y));float el=length(er-vec2(.02,0.)),ew=(abs(fdx.x)+abs(fdy.y))/eyeR+.01;
          // Seen from the hall an eye is a few pixels: ring, pupil and lid shade would fill all of it, so they fade and the white takes over.
          float ef=min(1.,ew*1.8);if(length(er)<1.15){float pr=pupil,an=atan(er.y,er.x-.02),fib=.5+.5*sin(an*31.+3.*sin(an*7.))*(.6+.4*sin(an*53.));
            vec3 wh=mix(vec3(.68,.66,.65)*(1.+.60*ef),vec3(.70,.47,.43),smoothstep(.62,1.05,length(er))*.65*(1.-ef));
            vec3 ic=iris*(.50+.52*smoothstep(.16,.38,el)+.30*smoothstep(.0,-.32,es.y)*(1.-ef))*(.88+.24*fib*(1.-ef));ic=mix(ic,ic*vec3(1.18,1.02,.72)+.02,(1.-smoothstep(pr+.02,pr+.11,el))*.5);
            vec3 ec=mix(ic,wh,smoothstep(.425-ew*.6,.425+ew*.6,el));ec*=1.-.62*(1.-.85*ef)*(1.-smoothstep(.0,.060+ew,abs(el-.415)));ec*=mix(smoothstep(pr-ew,pr+ew,el)*.975+.025,smoothstep(-.1,.42,el)*.75+.25,ef);
            vC=ec*mix(1.,mix(.50,.92,ef),smoothstep(-.06,.50,es.y));catchL=(1.-smoothstep(.055-ew*.5,.090+ew*.5,length(es-vec2(-.15,.17))))/(1.+ew*2.)+.22*(1.-ef)*(1.-smoothstep(.05,.13,length((es-vec2(.17,-.15))*vec2(1.,1.5))));}
        }
        // Teeth, one by one, with gums over them; wet, and darker the further in.
        float oralK=step(abs(vM-.5),.01)*step(max(fe.x,fe.y),.75),deepK=0.;if(oralK>.5){deepK=smoothstep(.012,.050,mouthAt.z-vO.z);
          if(vTone.r>.7){float low=step(.1,vS),u=(eyeL.y-mouthAt.y)/.068,w=.0265*u*mix(1.,.94,low),a=asin(clamp(vO.x/w,-.999,.999))*w/(mix(.0076,.0056,low)*u),f=abs(fract(a+.5*low)-.5)*2.,pw=fwidth(a)*2.+.04,gap=smoothstep(1.-pw-.05,1.,f)*(1.-smoothstep(.5,1.6,pw)),gum=mix(.60,.62,low)-.10*f*f;
            float tip=smoothstep(.0,.05+fwidth(vA),vA-.055*f*f*f),g=smoothstep(gum-.03-fwidth(vA),gum+.03,vA);vC=mix(vC*(1.-.42*gap)*(.90+.10*sin(floor(a+.5*low)*12.9))*mix(.55,1.,tip),vec3(.50,.17,.18)*(1.-.35*gap),g);}
          vC*=(1.-.72*deepK)*mix(.10,1.,clamp(jaw*4.+face2.x*2.+face2.y*3.+max(0.,face.x-.12)*3.2+lips.z*2.,0.,1.));}
        // The outfit's pattern on the top: 1 stripes, 2 checks, 3 acid wash, 4 pinstripes, 5 sequins. It fades to its own average when it gets finer than the picture.
        vec3 facet=vec3(0.);float sequin=0.;if(pattern.x>4.5&&vG>.5&&vG<1.5){// Small round mirrors, each hanging at its own angle. Far away several share one, so that they glitter instead of shimmering.
          float s=pattern.y,far=max(1.,1.6*max(fwidth(vO.x)+fwidth(vO.z)*.6,fwidth(vO.y))/s);s*=exp2(ceil(log2(far)-.001));vec2 q=vec2(vO.x+vO.z*.6*sign(vO.x),vO.y)/s;q.x+=.5*mod(floor(q.y),2.);vec2 id=floor(q),f=fract(q)-.5;
          facet=fract(sin(vec3(dot(id,vec2(127.1,311.7)),dot(id,vec2(269.5,183.3)),dot(id,vec2(113.5,271.9))))*43758.5453)-.5;sequin=mix(1.,1.-smoothstep(.40,.50,length(f)),step(far,1.5));vC=mix(vC,patternCol*(.42+.58*vA)*(.70+.7*facet.z)*(1.-.45*smoothstep(.36,.52,length(f))*step(far,1.5)),pattern.z);}
        else if(pattern.x>.5&&vG>.5&&vG<1.5){float s=pattern.y,w=fwidth(vO.y)/s+fwidth(vO.x)/s+.02,fine=1.-smoothstep(.25,.6,w);vec2 q=vec2(vO.x+vO.z*.35,vO.y)/s,l=abs(fract(q)-.5)*2.;vec2 b=smoothstep(.5-w,.5+w,l);
          float a=pattern.x<1.5?mix(.5,b.y,fine):pattern.x<2.5?mix(.42,(b.x+b.y)*.5*.8+.1*step(.86,l.x)+.1*step(.86,l.y),fine):pattern.x<3.5?smoothstep(-.5,.9,sin(q.x*2.1+sin(q.y*2.7+vO.z*9.))*sin(q.y*1.9+sin(q.x*3.1)*1.3)):mix(.08,1.-smoothstep(.05,.05+w,1.-l.x),fine);
          vC=mix(vC,patternCol*(.55+.45*vA),a*pattern.z);}
        #ifdef PALE
        if(vG>6.5&&cloth>.5)vC=mix(vC,patternCol*(.5+.5*vA),max(smoothstep(.012,.010,abs(vO.y-sockTop+.030)),smoothstep(.012,.010,abs(vO.y-sockTop+.066))));
        #endif
        if(tear+worn>.001){vC=mix(vC,vC*.45+vec3(.30,.31,.33),worn*.55);vC=mix(vC,mix(ripSkin.rgb*(1.-.55*deep),vec3(.52,.51,.49),thread),tear);}
        if(legwear>.5)vC=mix(vec3(.050,.046,.050),vec3(.022,.021,.024),cloth);
        // Tartan: broad red and black bands, a thin dark and a thin pale line, woven so that they cross. Finer than the picture it goes over into its average.
        #ifdef COAT
        // The skin that shows in the holes is painted black, and so are the lips.
        if(skin>.5&&vO.y>eyeL.y-.12&&vO.z>.05)vC=mix(vC,vec3(.040,.032,.034)+vec3(.13,.035,.035)*smoothstep(.62,.30,mouD),max(1.-smoothstep(1.2,1.5,eyeD),1.-smoothstep(1.2,1.5,mouD)));
        if(coatK>.5){
          if(!gl_FrontFacing)vC=vec3(.20,.018,.022)*(.75+.25*vA); // the lining
          else{float w=fwidth(vO.x)+fwidth(vO.y)*.4+.0004,up=smoothstep(1.13,1.16,vO.y)*step(vO.y,1.505),lap=(.020+.052*smoothstep(1.14,1.36,vO.y)*(1.-smoothstep(1.40,1.50,vO.y)))*up,front=step(.02,vO.z)*step(abs(vO.x),.21);
            // Lapels with a notch, a stitched edge all the way down, a belt with a buckle, buttons on one side, and a slit seam down the back.
            float in_=front*up*(1.-smoothstep(lap-w,lap+w,edge)),notch=front*(1.-smoothstep(.0018,.0018+w,abs(vO.y-1.405+(edge-.03)*.45)))*step(.022,edge)*step(edge,lap);
            vC*=1.+.55*in_;vC*=1.-.75*front*up*(1.-smoothstep(.0015,.0015+w,abs(edge-lap)))-.7*notch;
            vC*=1.+.35*front*(1.-up)*(1.-smoothstep(.0012,.0012+w,abs(edge-.012)))*step(.4,fract(vO.y*85.));
            float belt=step(abs(vO.x),.26)*(1.-smoothstep(.021,.021+w,abs(vO.y-1.085)));vC=mix(vC,vec3(.050,.040,.036),belt);leather=max(leather,belt);cloth*=1.-belt;
            float buck=belt*front*step(0.,vO.x)*(1.-smoothstep(.016,.016+w,edge))*step(.004,max(abs(edge-.008)-.003,abs(vO.y-1.085)-.012)+.004);metal=max(metal,buck);leather*=1.-buck;vC=mix(vC,vec3(.55,.53,.50),buck);
            vec2 b=vec2(edge-.030,(fract((1.02-vO.y)/.115)-.5)*.115);float but=front*step(0.,vO.x)*step(vO.y,.91)*step(.56,vO.y)*(1.-smoothstep(.0088,.0088+w,length(b)));metal=max(metal,but);cloth*=1.-but;vC=mix(vC,vec3(.38,.36,.34)*(.7+.3*smoothstep(.003,.006,length(b))),but);
            vC*=1.-.6*step(vO.z,-.02)*(1.-smoothstep(.0016,.0016+w,abs(vO.x)))*step(vO.y,1.06);}
        }
        if(maskK>.5){
          // Old leather, painted pale: worn patches, fine cracks, soot round the eyes that has run, an iron-stitched seam over the brow and rust from the rivets.
          vec3 mp=mat3(.71,.45,-.54,-.29,.88,.37,.64,-.10,.76)*vO;float w=fwidth(vO.x)+fwidth(vO.y)+.0002,n1=grain(mp*38.),n2=grain(mp*95.+7.),n3=grain(mp*210.),fineM=1.-smoothstep(.0010,.0040,w);
          vC=mix(vec3(.66,.64,.59),vec3(.40,.365,.315),smoothstep(.40,.82,n1*.6+n2*.4));vC*=.88+.20*n3*fineM;
          float soot=1.-smoothstep(1.05,1.62,eyeD+.40*(n2-.5)),down=eyeL.y-vO.y,run=(1.-smoothstep(.0008,.0030,abs(abs(vO.x)-eyeL.x-.0015*(n1-.5))-.0052*(1.-down/.058)))*step(.004,down)*step(down,.036+.018*step(0.,vO.x))*(.70+.30*n2);
          float lipD=1.-smoothstep(1.05,1.40,mouD+.30*(n2-.5));vC=mix(vC,vec3(.030,.026,.028),clamp(max(max(soot,run*.92),lipD),0.,1.));
          // The seam runs slanting from the hair over one brow to the cheek, past the eye.
          float sx=vO.x+.012+(vO.y-eyeL.y)*.34,on=step(eyeL.y+.017,vO.y),line=on*(1.-smoothstep(.0008,.0008+w,abs(sx))),st=fract(vO.y*105.),stitch=on*(1.-smoothstep(.0062,.0062+w,abs(sx)))*(1.-smoothstep(.13,.13+w*60.,abs(st-.5)));
          float cut=(1.-smoothstep(.0008,.0008+w,abs(mM.y-(abs(mM.x)-.030)*.35)))*step(.0295,abs(mM.x))*step(abs(mM.x),.0485),cst=(1.-smoothstep(.0055,.0055+w,abs(mM.y-(abs(mM.x)-.030)*.35)))*(1.-smoothstep(.16,.16+w*110.,abs(fract(abs(mM.x)*190.)-.5)))*step(.0320,abs(mM.x))*step(abs(mM.x),.0475);
          vC*=1.-.85*max(line,cut);float iron=max(stitch,cst);vC=mix(vC,vec3(.10,.095,.095),iron);
          // The edge is folded over, darker, with a row of rivets; the outline follows the jaw up to the temple.
          float side=eyeL.z-.060-vO.z+.25*max(0.,eyeL.y-.050-vO.y),brim=smoothstep(-w,w,side);vC*=1.-.62*brim;
          vec2 rv=vec2(side-.0065,(fract(vO.y/.021)-.5)*.021);float rivet=brim*(1.-smoothstep(.0028,.0028+w,length(rv)));metal=max(metal,rivet);leather*=1.-rivet;vC=mix(vC,vec3(.42,.36,.30),rivet);
        }
        #else
        if(vG>4.5&&vG<5.5){vec2 q=vec2(atan(vO.x,vO.z-.022)*.19,vO.y)/.074;float w=(fwidth(vO.x)+fwidth(vO.z)+fwidth(vO.y))/.074+.015;vec2 f=abs(fract(q)-.5),b=smoothstep(.27-w,.27+w,f),l=1.-smoothstep(.016,.016+w,abs(f-.13)),y=1.-smoothstep(.010,.010+w,abs(f-.42));
          float fine=1.-smoothstep(.35,.9,w),k=mix(.46,(b.x+b.y)*.5,fine),line=max(l.x,l.y)*fine,pale=max(y.x,y.y)*fine;vC=mix(vec3(.62,.035,.045),vec3(.026,.023,.027),k);vC=mix(vC,vec3(.035,.028,.032),line*.8);vC=mix(vC,vec3(.44,.37,.31),pale*.45);vC*=.55+.45*vA;}
        #endif
        // The print on a band shirt: two inks, lying on the chest. printAt = height, half width, front of the body, which one (-1 none).
        if(printAt.w>-.5&&vG>.5&&vG<1.5&&vO.z>printAt.z){vec2 q=vec2(vO.x,printAt.x-vO.y)/printAt.y;if(max(abs(q.x),abs(q.y))<1.){
          vec2 cell=vec2(mod(printAt.w,4.),floor(printAt.w/4.+.01)),pu=(cell+q*.5+.5)*vec2(.25,.5),ps=vec2(.125,-.25)/printAt.y;
          #if __VERSION__>=300
          vec2 ink=textureGrad(print,pu,fdx*ps,fdy*ps).rg;
          #else
          vec2 ink=texture2D(print,pu).rg;
          #endif
          vC=mix(mix(vC,inkA,ink.x*.92*cloth),inkB,ink.y*.92*cloth);}}
        // Hair lies in locks: darker between them, and each a little apart in tone.
        if(hair>.5){float ha=atan(vO.x,vO.z+.02),l=sin(ha*21.+sin(vO.y*17.+ha*3.)*1.1),t=sin(ha*8.3+vO.y*6.);vC*=(.80+.20*l)*(1.+.10*t);float hl=dot(vC,vec3(.35,.5,.15));vC=mix(vC,vec3(hl),.22)*(1.-.42*smoothstep(.22,.60,hl));}
        // Skin is never one colour: warmer and paler patches, and a fine grain of pores that fades before it gets finer than the picture. Less on the face, which has its own picture.
        float pore=0.,poreK=0.;if(skin>.5){vC*=complexion;float own=(1.-.65*fw)*(1.-.7*step(5.5,vG)),m=sin(vO.x*67.+2.*sin(vO.y*41.+vO.z*59.))*sin(vO.y*53.+2.*sin(vO.z*47.-vO.x*37.))+.5*sin(vO.y*131.+2.*sin(vO.x*113.+vO.z*89.)),see=fwidth(vO.x)+fwidth(vO.y)+fwidth(vO.z);
          vC*=1.+own*m*vec3(.030,.052,.056);poreK=own*(1.-smoothstep(.0012,.0042,see));if(poreK>.01)pore=(grain(vO*430.)-.5)*poreK;vC*=1.+.13*pore;}
        // Folds where cloth gives way: round elbows, knees, hips and waist, a trace of them elsewhere. vD: how close the joint is.
        float seam=vO.y+abs(vO.x)*.55+vO.z*.30,bend=vD*cloth,slack=
          #ifdef COAT
          (1.-.72*coatK*step(vO.y,1.12))*
          #endif
          #ifdef PALE // folds that disappear in black turn into stripes on a white shirt
          (.02+.30*bend)*
          #else
          (.13*(1.-step(1.5,vG)*step(vG,2.5))+.87*bend)*
          #endif
          cloth*(1.-smoothstep(.25,.9,fwidth(seam)*170.))*(1.-clamp((tear+worn)*1.4,0.,1.));
        /* What an expression does to the skin: lines over the forehead, creases between the brows, the fold from nose to mouth, lines beside the eyes, cheeks that round. hF = height, metres. */
        float hF=0.,foldK=0.;if(fw>.02&&mouthAt.y>0.){
          float u=(eyeL.y-mouthAt.y)/.068,ax=abs(vO.x)/u,sd=clamp(vO.x*70.,-1.,1.),ye=(vO.y-eyeL.y)/u,ym=(vO.y-mouthAt.y)/u,fineF=1.-smoothstep(.0012,.0050,fwidth(vO.x)+fwidth(vO.y)),old=.12+1.05*years;
          float joy=clamp(max(0.,face.x*(1.+skew.x*sd))+.75*face2.x*(1.+skew.w*sd)+.7*face2.z*step(0.,vO.x),0.,1.3),bu=clamp(face.z*(1.+skew.y*sd)*1.3,0.,1.2),fr_=clamp(face.w*1.25+face2.x*.45+face2.y*.25,0.,1.2);
          // forehead
          float wv=ye+.0022*sin(ax*95.+1.)+.05*ax*ax/.05-.046,fl=abs(fract(wv/.0088)-.5)*2.,fk=smoothstep(.55,1.,fl)*smoothstep(-.013,-.008,wv)*(1.-smoothstep(.013,.020,wv))*(1.-smoothstep(.024,.040,ax))*(bu*old+.18*max(0.,years-.35));
          // between the brows
          float gx=abs(ax-.0062-.05*(ye-.020)),gk=(1.-smoothstep(.0,.0034,gx))*smoothstep(.006,.013,ye)*(1.-smoothstep(.026,.036,ye))*(fr_*(.55+.6*years)+.14*max(0.,years-.4));
          gk+=(1.-smoothstep(.0,.0026,abs(ye-.0085)))*(1.-smoothstep(.002,.008,ax))*fr_*.22;
          // nose to mouth
          float nt=clamp((.024-ym)/.036,0.,1.),nx_=mix(.0155,.0355,pow(nt,.85))+.0035*sin(nt*3.14),nd=ax-nx_,nk=exp(-nd*nd/(.0026*.0026))*smoothstep(.030,.018,ym)*smoothstep(-.014,.000,ym)*(joy*(.62+.45*years)+.20*years);
          float cheek=exp(-dot(vec2(ax-.0385,ym-.029)/vec2(.0165,.0135),vec2(ax-.0385,ym-.029)/vec2(.0165,.0135)))*joy;
          // beside and under the eye
          vec2 ce=vec2(ax-eyeL.x/u-.0195,ye+.001);float ca=atan(ce.y,ce.x),ck_=smoothstep(.70,1.,cos(ca*7.5))*smoothstep(.002,.006,ce.x)*(1.-smoothstep(.010,.018,ce.x))*(1.-smoothstep(.7,1.1,abs(ca)))*joy*(.10+.95*years);
          vec2 le=vec2(ax-eyeL.x/u,ye+.0125+.012*pow(abs(ax-eyeL.x/u)/.018,2.)*-.5);float lk=exp(-le.y*le.y/(.0017*.0017))*(1.-smoothstep(.010,.019,abs(le.x)))*(.40*joy+.28*years);
          foldK=clamp(fk*.55+gk*.85+nk*.85+ck_*.5*fineF+lk*.55,0.,1.);hF=(-fk*.00042-gk*.0009-nk*.00120-ck_*.00030*fineF-lk*.00045+cheek*.0019)*u;
          vC*=mix(vec3(1.),vec3(.60,.47,.44),foldK*.62);vC=mix(vC,vC*vec3(1.10,.90,.88),clamp(cheek*.5+sweat*.35*exp(-pow((ax-.036)/.018,2.)-pow((ym-.030)/.016,2.)),0.,.6));}
        float ridge=sin(seam*165.+2.2*sin(vO.x*31.+vO.z*23.))*.65+sin(seam*88.-vO.x*37.+1.7*sin(vO.z*29.))*.55;
        {vec3 px3=dFdx(vP),py3=dFdy(vP),r1=cross(py3,N),r2=cross(N,px3);float dt=dot(px3,r1),hh=ridge*slack*.0075+pore*.00032+hF;N=normalize(abs(dt)*N-sign(dt)*(clamp(dFdx(hh),-.02,.02)*r1+clamp(dFdy(hh),-.02,.02)*r2)+N*1e-9);}
        // Denim on the legs: a slanted twill, worn paler on the thighs and at the knees. Cotton above it is plain and dull.
        float legs=cloth*step(1.5,vG)*step(vG,2.5);vC*=1.+legs*(.16*smoothstep(.2,.9,vN.z)+.10*sin((vO.y*1.3+vO.x+vO.z)*900.)*(1.-smoothstep(.4,1.5,fwidth(vO.y)*1200.)));
        // Woven cloth breaks up large flat areas without a texture lookup.
        vec3 g=vO*520.;float weave=(sin(g.x+g.y)*sin(g.y-g.x*.6+g.z))*cloth*(1.-smoothstep(.4,1.6,fwidth(g.x+g.y)));
        #ifdef PALE
        weave*=.25;
        #endif
        vec3 alb=vC*vC*1.9*(1.+.10*weave)+vC*.10;
        if(skin>.5){float lum=dot(alb,vec3(.30,.55,.15));alb=mix(vec3(lum),alb,mix(1.04,.76,smoothstep(.10,.34,lum)));} // squared colours come out too orange for skin
        float ao=mix(1.,vA,.95-.33*skin-.45*eye)*(1.-.50*slack*smoothstep(.3,-1.,ridge)),wrap=.10+.17*skin;
        float k=max(0.,(dot(N,keyDir)+wrap)/(1.+wrap)),f=max(0.,(dot(N,fillDir)+.30)/1.30),rl=max(0.,dot(N,rimLDir)),rr=max(0.,dot(N,rimRDir));
        float above=1.-.74*vS;k*=above;f*=mix(1.,above,.6);ao*=mix(1.,above,.55);
        /* Arms and instrument keep the light from what they nearly touch. limbs: elbow and wrist, left then right; prop: into the instrument's own frame. */
        if(held>-.5){float near=0.,trunk=step(abs(vO.x),.235)*(cloth+leather);
          if(trunk>.5)for(int i=0;i<2;i++){vec3 a=i==0?limbs[0]:limbs[2],b=i==0?limbs[1]:limbs[3],e=b-a,q=a+e*clamp(dot(vP-a,e)/max(1e-4,dot(e,e)),0.,1.)-vP;float l=length(q);near=max(near,(1.-smoothstep(.045,.19,l))*clamp(.35+.75*dot(N,q/max(l,.001)),0.,1.));}
          if(held>.5){vec3 q=(prop*vec4(vP,1.)).xyz,f=normalize(vec3(prop[0][2],prop[1][2],prop[2][2]));float on=max(1.-smoothstep(.75,1.15,length(q.xy/vec2(.30,.21))),(1.-smoothstep(.028,.055,abs(q.y)))*step(.1,q.x)*(1.-smoothstep(.70,.80,q.x)));
            near=max(near,on*(1.-smoothstep(.02,.15,abs(q.z)))*clamp(.25-.85*dot(N,f)*sign(q.z),0.,1.));}
          k*=1.-.62*near;f*=1.-.55*near;ao*=1.-.52*near;above*=1.-.45*near;}
        // the chin, the hair and the chest keep the lamps above from what is below them
        // The inside of the jaw, seen through an open mouth, is dark.
        if(!gl_FrontFacing&&skin>.5&&vO.y>eyeL.y-.16)alb*=.05;
        float inMouth=clamp(leather*step(.3,vTone.r)+skin*step(vTone.g,.01),0.,1.)*step(max(fe.x,fe.y),.6);if(oralK>.5){ao=mix(1.,.30,deepK);inMouth=.45+.55*deepK;}k*=1.-.45*inMouth;f*=1.-.6*inMouth;rl*=1.-inMouth;rr*=1.-inMouth; // no stage light from behind reaches the teeth
        float fr=pow(1.-max(0.,dot(N,Vw)),4.),up=N.y*.5+.5;
        /* Light goes into skin and comes out beside where it went in, red the furthest: the border to the shade is soft and warm, ears and nostrils glow when lit from behind,
           and what turns down is lit by the skin around it. headK: a faint light from where the audience sits keeps the faces readable. */
        vec3 scatter=vec3(.16,.05,.03)*skin*smoothstep(0.,.35,k)*(1.-smoothstep(.35,.8,k)),keyK=vec3(k*k);float headK=0.,backK=0.;
        if(skin>.5){vec3 wr3=vec3(.33,.235,.19);float nd=dot(N,keyDir);vec3 kk=clamp((nd+wr3)/(1.+wr3),0.,1.);keyK=kk*kk*(1.-.74*vS*.8);headK=smoothstep(.13,.10,eyeL.y-vO.y);
          backK=headK*smoothstep(.055,.072,abs(vO.x))*smoothstep(-.02,-.05,vO.z-eyeL.z+.05);}
        vec3 c=alb*(mix(mix(ground,sky,.45*skin),sky,up)*ao*1.25+keyCol*keyK*mix(1.28,1.00,skin)*keyGain*mix(.6,1.,ao)+skin*(1.-up)*(alb*.34+vec3(.06,.022,.012))*keyCol*keyGain*(.35+.65*ao)+headK*skin*(.055+.10*pow(max(0.,dot(N,Vw)),2.))*(keyCol*.7+.3*washA+.3*washB)*ao+backK*vec3(.9,.22,.12)*(rimLCol*max(0.,-dot(N,rimLDir))+rimRCol*max(0.,-dot(N,rimRDir)))*.35+fillCol*f*.38*ao+(rimLCol*rl+rimRCol*rr)*(1.05-.42*hair))+alb*scatter*2.;
        // The moving lights that sweep over the audience also cross the performers: two coloured washes from the front corners.
        // On skin the two meet softly: each also lends the other side some of its light, so that no border runs down the nose.
        float wr=.08+.30*skin,wa=max(0.,dot(N,washDirA)+wr)/(1.+.75*(wr-.08)),wb=max(0.,dot(N,washDirB)+wr)/(1.+.75*(wr-.08));vec3 wash=mix(washA,washB,.20*skin)*wa*wa+mix(washB,washA,.20*skin)*wb*wb;wash*=mix(.55,1.,ao)*mix(1.,above,.85)*(1.-.7*inMouth);// On skin the features count twice, so that brows, lips and hollows hold in blue light too.
        const vec3 LW=vec3(.35,.5,.15);float aL=dot(alb,LW),aB=dot(vTone*vTone*1.9+vTone*.1,LW)+.001;aL*=mix(1.,clamp(aL/aB,.30,1.25),skin);c+=(mix(alb,vec3(aL)*1.25,mix(.35,.55,skin))+vec3(.035)*cloth)*wash*mix(1.25,1.10,skin)+vec3(.65)*catchL*step(.5,eye);
        float rough=skin*clamp(.48-.75*sheen-.14*sweat*fw,.2,.8)+cloth*.80+leather*.31+hair*.64+eye*.15+oralK*.24+metal*.26+glow*.4,spec=skin*(.030+.075*max(0.,sheen)+.022*sweat*fw)*(1.+1.5*pore)*(1.+.35*poreK)+cloth*(.020-.010*legs)+leather*.075+hair*.021+eye*.022+oralK*.030*(1.-deepK)+metal*.62+glow*.03;
        // Fine locks shrink below a pixel at stage distance: widen and dim their highlight instead of letting it sparkle.
        float far=clamp(length(fwidth(N))*1.4,0.,1.);rough=min(1.,rough+far*.6);spec*=1.-far*mix(.7,.85,hair);
        vec3 sc=mix(vec3(1.),vC*1.5,metal);
        c+=sc*spec*ao*(keyCol*ggx(N,normalize(keyDir+Vw),Vw,rough)*max(0.,dot(N,keyDir))+fillCol*.5*ggx(N,normalize(fillDir+Vw),Vw,rough)*max(0.,dot(N,fillDir))+rimLCol*1.5*ggx(N,normalize(rimLDir+Vw),Vw,rough)*rl+rimRCol*1.5*ggx(N,normalize(rimRDir+Vw),Vw,rough)*rr);
        if(skin>.5){float bl=ggx(N,normalize(keyDir+Vw),Vw,.62)*max(0.,dot(N,keyDir));c+=(.020+.030*sweat)*bl*keyCol*ao*(1.-foldK*.7);}
        c+=(rimLCol*step(0.,-dot(N,vec3(rimRDir.x,0.,0.)))*rl+rimRCol*rr)*fr*(1.-far*mix(.75,.9,hair))*(.55+.5*cloth-.22*legs-.12*hair)*ao;
        c+=metal*mix(ground,sky*2.2,smoothstep(-.3,.6,reflect(-Vw,N).y))*vC*1.2;
        if(sequin>.01){vec3 M=normalize(N+vec3(facet.xy,facet.x*facet.y)*1.15);vec3 R=reflect(-Vw,M);
          #define FLASH(D) pow(max(0.,dot(R,D)),46.)
          c+=(keyCol*1.6*FLASH(keyDir)+fillCol*.8*FLASH(fillDir)+rimLCol*1.4*FLASH(rimLDir)+rimRCol*1.4*FLASH(rimRDir)+washA*2.4*FLASH(washDirA)+washB*2.4*FLASH(washDirB))*(patternCol+.35)*above*pattern.z*sequin;}
        c=mix(c,glowCol*(.75+.9*beat),glow);
        {float pk=max(c.r,max(c.g,c.b));c*=mix(1.,(.52+.30*(1.-exp(-max(0.,pk-.52)/.30)))/max(.52,pk),skin);} // skin keeps its colour and features under strong light
        c*=mix(pump*level,1.,glow); // all stage light on the figure breathes with the lamps above
        c=pow(max(c,0.),vec3(.72)); // authored light is linear-ish; the venue is display-referred
        gl_FragColor=vec4(c,mix(1.,.12,mask));}`});
}
// Tint exposed skin once in the bind pose. Existing vertex colours travel with
// the skeleton and interpolate at every detail level. No extra texture or pass.
function tintSkin(g,d){
  const A=g.attributes,P=A.position.array,C=A.tone.array,M=A.surf.array;
  const joints=Object.create(null),limb=d.bones.map(b=>/^(upperarm|lowerarm|hand|index|middle|ring|pinky|thumb|thigh|calf)_/.test(b.name));
  for(const b of d.bones)joints[b.name]=b.head;
  const bell=(x,y,z,r)=>{const a=(x*x+y*y+z*z)/(r*r);return a<4?(1-a*.25)**4:0};
  for(let i=0,j=0;i<C.length;i+=4,j+=3){
    if(M[i]!==0||!limb[A.skinIndex.array[i]]||C[i]-C[i+1]<18)continue; // keep ink
    const x=P[j],y=P[j+1],z=P[j+2],s=x>0?'_l':'_r';
    const shoulder=joints['upperarm'+s],elbow=joints['lowerarm'+s],wrist=joints['hand'+s],knee=joints['calf'+s];
    // Fade at the arm root and leave facial paint, neck and torso alone.
    const arm=ease((Math.abs(x)-Math.abs(shoulder[0])+.025)/.065)*ease((y-wrist[1]+.23)/.12);
    const leg=bell(x-knee[0],y-knee[1],z-knee[2]-.045,.10);
    if(!arm&&!leg)continue;
    const dx=x-elbow[0],dy=y-elbow[1],dz=z-elbow[2],side=x>0?1:-1;
    // The point is behind the hinge. A softer transverse hollow faces forward.
    const tip=bell(dx-side*.017,dy+.015,dz+.035,.066);
    // Shade the inward and downward facing half of the arm in rest space.
    // Stage lighting is still computed from the animated surface normal.
    const N=A.normal.array,inside=(-.62*side*N[i]-.78*N[i+1])/127;
    const under=ease((inside+.38)/1.32)*ease((y-wrist[1]+.045)/.09);
    // Across the elbow, perpendicular to the arm rather than a dark ring.
    const along=.64*side*dx-.70*dy+.31*dz;
    const fold=bell(dx*.65,along*1.65,dz-.033,.048);
    const hollow=bell(dx+.009*side,dy-.009,dz-.033,.065);
    const joint=bell(dx,dy,dz,.105);
    const cuff=bell(x-wrist[0],y-wrist[1],z-wrist[2],.058);
    const cap=bell(x-shoulder[0],y-shoulder[1]-.02,z-shoulder[2],.118);
    const grain=.019*Math.sin(x*39+y*24+z*13)*Math.sin(z*45-y*27)+.009*Math.sin(x*87-z*70+y*63);
    const warm=arm*(.46*joint+.76*tip+.24*cuff+.32*cap)+.63*leg;
    const tone=1+(arm+leg)*grain-arm*(.054*tip+.074*fold+.048*hollow+.078*under+.026*cuff)-.035*leg;
    C[i]=Math.round(C[i]*(tone+.036*warm));
    C[i+1]=Math.round(C[i+1]*(tone-.073*warm));
    C[i+2]=Math.round(C[i+2]*(tone-.059*warm));
  }
}
/* How near each piece of cloth is to a joint that bends, from the skinning itself: where two bones share a vertex the cloth folds. Trousers crease around the knees only. Kept above the garment number. */
function markFolds(g,d){
  const M=g.attributes.surf.array,B=g.attributes.skinIndex.array,W=g.attributes.skinWeight.array,P=g.attributes.position.array,at=[],n=M.length/4;
  for(const b of d.bones){const m=/^(lowerarm|calf|thigh|upperarm|spine_01|spine_02)/.exec(b.name);if(m)at.push([...b.head,{lowerarm:.085,calf:.090,thigh:.120,upperarm:.10,spine_01:.10,spine_02:.09}[m[1]],{lowerarm:1,calf:1,thigh:.75,upperarm:.65,spine_01:.55,spine_02:.45}[m[1]],m[1]==='calf'])}
  for(let i=0;i<n;i++){if(M[i*4]!==40)continue;const legs=M[i*4+2]%8===2;let k=0;for(const [x,y,z,R,a,knee] of at){if(legs&&!knee)continue;const l=Math.hypot(P[i*3]-x,(P[i*3+1]-y)*1.15,(P[i*3+2]-z)*.7)/R;if(l<1.6)k=Math.max(k,a*Math.exp(-l*l*1.1))}M[i*4+2]=M[i*4+2]%8+8*Math.round(31*k)}
}
/* A wrist of its own between forearm and hand. It takes half of the turn, so a bent and twisted wrist keeps its thickness instead of folding into a notch.
 * Five centimetres to each side the skin goes over from forearm to wrist to hand: still at most four bones. at: the numbers of the two new bones. */
function wrists(g,d,at){const B=g.attributes.skinIndex.array,W=g.attributes.skinWeight.array,P=g.attributes.position.array,no=n=>d.bones.findIndex(b=>b.name===n);
  for(const s of 'lr'){const arm=no('lowerarm_'+s),hand=no('hand_'+s),w=d.bones[hand].head,e=d.bones[arm].head,l=Math.hypot(w[0]-e[0],w[1]-e[1],w[2]-e[2]);for(let i=0;i<B.length;i+=4){let a=-1,h=-1;for(let k=0;k<4;k++)if(W[i+k]){if(B[i+k]===arm)a=i+k;else if(B[i+k]===hand)h=i+k}
    if(a<0&&h<0)continue;
    const p=i/4*3,t=clamp(((P[p]-w[0])*(w[0]-e[0])+(P[p+1]-w[1])*(w[1]-e[1])+(P[p+2]-w[2])*(w[2]-e[2]))/l/.05,-1,1),mid=1-Math.abs(t);if(!mid&&(a<0||h<0))continue;
    // One slot for the bone that stays, one for the wrist.
    let u=t<0?a:h,v=t<0?h:a;const all=(a<0?0:W[a])+(h<0?0:W[h]);if(u<0){u=v;v=-1}if(v<0){for(let k=0;k<4;k++)if(!W[i+k]){v=i+k;break}if(v<0)continue}
    B[u]=t<0?arm:hand;B[v]=at[s];W[v]=Math.round(all*ease(mid));W[u]=all-W[v]}}}
/* Adds vertices (one array per attribute) and triangles numbered from 0 to a performer. */
function attach(g,add,tri){const A=g.attributes,I=g.index.array,n0=A.position.count;if(n0+add.position.length/3>65535)throw new Error('too many vertices for 16-bit triangles');
  for(const k in A){const a=A[k],all=new a.array.constructor(a.array.length+add[k].length);all.set(a.array);all.set(add[k],a.array.length);g.setAttribute(k,new THREE.BufferAttribute(all,a.itemSize,a.normalized))}
  const all=new Uint16Array(I.length+tri.length);all.set(I);tri.forEach((t,i)=>all[I.length+i]=t+n0);g.setIndex(new THREE.BufferAttribute(all,1))}
/* A real mouth behind the lips, made as the model is loaded: an upper row that stays with the skull, a lower row and a tongue that go with the jaw, and a dark hollow
 * that nothing behind can be seen through. The rows of the model, which both hung on the jaw, go. Surface 20 is the mouth; its teeth and gums are drawn per pixel. */
const ORAL=20,ROW={half:.0265,depth:.030,front:-.0125};
function oral(g,d){
  const A=g.attributes,P=A.position.array,S=A.surf.array,I=g.index.array,[,my,mz]=d.mouth,n0=d.vertices,k=(d.eyes[0][1]-my)/.068,fs=127/d.face.scale;
  const old=i=>i<n0&&S[i*4]===80&&Math.abs(P[i*3])<.045&&Math.abs(P[i*3+1]-my)<.026&&P[i*3+2]>mz-.066,
    // The skin turns in over the lips and lines the whole mouth; deep in, where the hollow takes over, it would only come out through the cheeks when the mouth stretches.
    C0=A.tone.array,deep=i=>i<n0&&S[i*4]===0&&C0[i*4]<44&&C0[i*4+1]<8&&Math.abs(P[i*3])<.045&&Math.abs(P[i*3+1]-my)<.045&&P[i*3+2]-mz+12*P[i*3]**2<-.0095,keep=[];for(let i=0;i<I.length;i+=3)if(!(old(I[i])&&old(I[i+1])&&old(I[i+2]))&&!(deep(I[i])&&deep(I[i+1])&&deep(I[i+2])))keep.push(I[i],I[i+1],I[i+2]);g.setIndex(new THREE.BufferAttribute(Uint16Array.from(keep),1));
  // How the inside of the lower lip travels is how the jaw travels; the head's own bone carries all of it.
  let lip=-1,near=9;for(let i=0;i<n0;i++){if(S[i*4]!==0||A.f_jaw.array[i*4+1]>-60)continue;const l=Math.hypot(P[i*3],P[i*3+1]-my+.003,P[i*3+2]-mz+.005);if(l<near){near=l;lip=i}}if(lip<0)return;
  const carry={};for(const f of ['jaw','sing','grit'])carry[f]=[1,2].map(j=>A['f_'+f].array[lip*4+j]);const head=d.bones.findIndex(b=>b.name==='head');
  const pos=[],add={},tri=[];for(const n in A)if(n!=='position')add[n]=[];
  // on: how much of the jaw's way a point goes. a: height on the sheet, w: which row.
  const put=(x,y,z,N,tone,a,w,on,grit=0)=>{const l=Math.hypot(...N)||1,back=clamp((ROW.front*k-z)/(.05*k)),go=on*(1-.55*back);pos.push(x,my+y,mz+z);
    for(const n in add)if(n==='normal')add[n].push(...N.map(v=>Math.round(v/l*127)),0);else if(n==='tone')add[n].push(...tone,0);else if(n==='surf')add[n].push(ORAL,Math.round(a*255),0,w);else if(n==='skinIndex')add[n].push(head,0,0,0);else if(n==='skinWeight')add[n].push(255,0,0,0);
      else{const c=carry[n.slice(2)];if(!c)add[n].push(0,0,0,0);else{const q=go*(n==='f_grit'?grit:1);add[n].push(0,Math.round(c[0]*q),Math.round(c[1]*q*(1-.5*back)),0)}}};
  const sheet=(C,R,f,flip)=>{const o=pos.length/3;for(let r=0;r<R;r++)for(let c=0;c<C;c++)f(c/(C-1),r/(R-1));for(let r=0;r+1<R;r++)for(let c=0;c+1<C;c++){const a=o+r*C+c,b=a+1,e=a+C,h=e+1;flip?tri.push(a,e,b,b,e,h):tri.push(a,b,e,b,h,e)}};
  const w=ROW.half*k,row=(u,v,y0,y1,z0,on,id,tone,lean)=>{const a=(u-.5)*2.7;put(Math.sin(a)*w*(id?.94:1),(y0+(y1-y0)*v)*k,ROW.front*k+z0-ROW.depth*k*(1-Math.cos(a))-lean*v,[Math.sin(a),id?.1:-.1,Math.cos(a)],tone,v,id,on)};
  const slim=n0<30000;
  sheet(slim?11:19,2,(u,v)=>row(u,v,-.0036,.0132,0,0,0,[214,204,180],.002));
  sheet(slim?11:19,2,(u,v)=>row(u,v,-.0024,-.0170,-.0026,.93,64,[206,195,170],.001),true);
  sheet(slim?5:9,slim?4:7,(u,v)=>{const x=(u-.5)*2,b=1-v;put(x*.0165*k*(1-.35*v*v*v),(-.0070-.0050*x*x+.0050*Math.sin(v*2.4)-.006*Math.max(0,v-.85)*6)*k,(-.046+.029*v)*k,[x*.5,1,.35*v],[150,62,62],.5+.3*v-.3*(1-Math.abs(x))*(1-Math.abs(x)),0,.80-.25*b)});
  // The hollow: a bag that is open toward the lips, its roof on the skull and its floor on the jaw.
  const C=slim?10:16,R=slim?4:6;{const o=pos.length/3;for(let q=0;q<R;q++)for(let c=0;c<C;c++){const t=c/C*Math.PI*2,v=q/(R-1),m=Math.cos(v*Math.PI/2*.98),x=Math.cos(t)*.0300*k*(.25+.75*m),y=(Math.sin(t)>0?.0165:.0105)*Math.sin(t)*k*(.35+.65*m),z=(-.0185-.048*Math.sin(v*Math.PI/2))*k-.018*k*Math.abs(Math.cos(t))**3*(1-v);put(x,y,z,[-Math.cos(t),-Math.sin(t),.6],[46-20*v,10,12],.5-.45*v,0,Math.sin(t)<-.1?.90*Math.min(1,-Math.sin(t)*1.4):0)}
    for(let q=0;q+1<R;q++)for(let c=0;c<C;c++){const a=o+q*C+c,b=o+q*C+(c+1)%C;tri.push(a,a+C,b,b,a+C,b+C)}for(let c=1;c+1<C;c++)tri.push(o+(R-1)*C,o+(R-1)*C+c,o+(R-1)*C+c+1)}
  add.position=new Float32Array(pos);attach(g,add,tri);
}
/* The lashes of the model are a solid strip. Shut, it would stand out from the lid as a bar: each of its points goes with the rim of the lid it grows from, and folds down close to it. */
function lashes(g,d){
  const A=g.attributes,P=A.position.array,S=A.surf.array,B=A.f_blink.array,[ex,ey,ez]=d.eyes[0],n=d.vertices,k=127/d.face.scale,rim=[];
  for(let i=0;i<n;i++)if(S[i*4]===0&&B[i*4+1]<-25&&Math.hypot(Math.abs(P[i*3])-ex,P[i*3+1]-ey,P[i*3+2]-ez)<.0215)rim.push(i);if(!rim.length)return;
  for(let i=0;i<n;i++){if(S[i*4]!==120)continue;const x=P[i*3],y=P[i*3+1],z=P[i*3+2];if(y<ey-.002||Math.hypot(Math.abs(x)-ex,y-ey,z-ez)>.034)continue;let all=0;const near=[0,0,0],go=[0,0,0];for(const q of rim){const l=(P[q*3]-x)**2*1.6+(P[q*3+1]-y)**2+(P[q*3+2]-z)**2,w=1/(l+4e-7)**2*B[q*4+1]**4;if(P[q*3]*x<0)continue;all+=w;for(let j=0;j<3;j++){near[j]+=w*P[q*3+j];go[j]+=w*B[q*4+j]}}if(!all)continue;
    for(let j=0;j<3;j++){const to=(near[j]/all-P[i*3+j])*k*(j===1?.80:j===2?.55:0);B[i*4+j]=Math.max(-127,Math.min(127,Math.round(go[j]/all+to)))}}
}
/* The second top of a DJ (BBUltraWear, a file of its own) instead of the first: a hoodie, or the same without hood, strings and pocket as a sweater.
 * The first top goes, and with it the skin the sleeves cover. Without the file the DJ keeps the first top. */
const TOPS={neon:{share:.40,list:[{cut:'hoodie',top:[.042,.042,.050],legs:[.115,.125,.155],p:[0,1,0,[0,0,0]]},{cut:'hoodie',top:[.045,.055,.095],legs:[.085,.085,.10],shoes:[.55,.55,.58],p:[0,1,0,[0,0,0]]}]},
 ibiza:{share:.55,list:[{cut:'hoodie',top:[.085,.125,.150],legs:[.50,.46,.38],shoes:[.55,.52,.46],p:[0,1,0,[0,0,0]]},{cut:'sweater',top:[.58,.53,.44],legs:[.16,.20,.27],shoes:[.30,.20,.13],p:[0,1,0,[0,0,0]]},{cut:'sweater',top:[.36,.13,.08],legs:[.50,.46,.38],shoes:[.52,.50,.46],p:[0,1,0,[0,0,0]]},{cut:'hoodie',top:[.40,.37,.31],legs:[.16,.20,.27],shoes:[.55,.52,.46],p:[0,1,0,[0,0,0]]}]}};
function swapTop(g,d,w,kind){
  const A=g.attributes,I=g.index.array,n=A.position.count,P=A.position.array,S=A.surf.array,B=A.skinIndex.array,W=A.skinWeight.array,at=n=>d.bones.find(b=>b.name===n).head,wrist=at('hand_l'),elbow=at('lowerarm_l'),neck=at('neck_01'),len=Math.hypot(wrist[0]-elbow[0],wrist[1]-elbow[1],wrist[2]-elbow[2]);
  const main=i=>{let b=0;for(let k=1;k<4;k++)if(W[i*4+k]>W[i*4+b])b=k;return d.bones[B[i*4+b]].name};
  const gone=new Uint8Array(n);for(let i=0;i<n;i++){if(S[i*4+2]%8===1){gone[i]=1;continue}if(S[i*4]>=20)continue;const b=main(i),x=Math.abs(P[i*3]);
    if(/^(upperarm|spine_01|spine_02|pelvis)/.test(b))gone[i]=1;else if(/^(spine_03|clavicle)/.test(b))gone[i]=P[i*3+1]<neck[1]-.055?1:0;
    else if(/^lowerarm/.test(b))gone[i]=((x-elbow[0])*(wrist[0]-elbow[0])+(P[i*3+1]-elbow[1])*(wrist[1]-elbow[1])+(P[i*3+2]-elbow[2])*(wrist[2]-elbow[2]))/len<len-.045?1:0}
  const h=decode(w),H=h.attributes,m=w.vertices,out=kind==='hoodie'?[6]:[5,7],keepTri=(ix,ok)=>{const o=[];for(let i=0;i<ix.length;i+=3)if(ok(ix[i])&&ok(ix[i+1])&&ok(ix[i+2]))o.push(ix[i],ix[i+1],ix[i+2]);return o};
  const T1=keepTri(I,i=>!gone[i]),T2=keepTri(h.index.array,i=>!out.includes(H.surf.array[i*4+2]%8)),m1=new Int32Array(n).fill(-1),m2=new Int32Array(m).fill(-1);let c=0;for(const i of T1)if(m1[i]<0)m1[i]=c++;for(const i of T2)if(m2[i]<0)m2[i]=c++;
  if(c>65535)throw Error('too many vertices for 16-bit triangles');
  for(const k in A){const a=A[k],z=a.itemSize,all=new a.array.constructor(c*z);for(let i=0;i<n;i++)if(m1[i]>=0)for(let j=0;j<z;j++)all[m1[i]*z+j]=a.array[i*z+j];if(H[k])for(let i=0;i<m;i++)if(m2[i]>=0)for(let j=0;j<z;j++)all[m2[i]*z+j]=H[k].array[i*z+j];g.setAttribute(k,new THREE.BufferAttribute(all,z,a.normalized))}
  // Hood, pocket and collar are the same cloth as the body; the strings keep their own colour.
  const F=g.attributes.surf.array;for(let i=0;i<m;i++)if(m2[i]>=0){const q=m2[i]*4+2,part=F[q]%8;F[q]+=(part===7?0:1)-part}
  const all=new Uint16Array(T1.length+T2.length);T1.forEach((i,k)=>all[k]=m1[i]);T2.forEach((i,k)=>all[T1.length+k]=m2[i]);g.setIndex(new THREE.BufferAttribute(all,1));
}
/* A full beard of real locks, grown from the skin of the jaw as the model is loaded. Each lock takes over the bones and the expressions of the spot it grows from,
 * so it opens with the jaw and lifts with a smile. length: in the middle of the chin, in metres; root and tip are the colours. */
const BEARDED={guitarist:{length:.150,root:[.25,.155,.085],tip:[.72,.50,.28]}};
function beard(g,d,{length,root,tip,only=0}){
  const A=g.attributes,P=A.position.array,N=A.normal.array,S=A.surf.array,[,my,mz]=d.mouth,lite=d.vertices<25000,RINGS=6,most=lite?230:Math.min(640,Math.floor((65535-d.vertices)/RINGS/4)),wide=lite?1.65:1.1,roots=[],hz=d.bones.find(b=>b.name==='head').head[2],sp=d.bones.findIndex(b=>b.name==='spine_03');
  // Where it grows: chin and jaw, up the cheeks toward the ears, a patch under the lip and a moustache. The lips stay free.
  const grows=(x,v,z)=>{const a=Math.abs(x);if(z<hz+.012||a>.076)return 0;if(v>.006&&v<.021&&a<.040&&z>mz-.030)return 2;return v>-.066&&v<Math.max(a<.012?-.011:-.020,-.020+Math.max(0,a-.030)*1.35)?1:0};
  const cells=new Set(),all=[];for(let i=0;i<d.vertices;i++)if(S[i*4]<20){const w=grows(P[i*3],P[i*3+1]-my,P[i*3+2]);if(w&&(!only||w===only))all.push([chance(i,7.3),i,w])}all.sort((a,b)=>a[0]-b[0]);
  // One lock per small cell of skin; the cells grow until the locks fit the budget (and the 16-bit triangles).
  for(let gap=lite?.0088:.0060;!roots.length||roots.length>most;gap*=1.06){cells.clear();roots.length=0;for(const [,i,w] of all){const c=k=>Math.floor(P[i*3+k]/gap)+512,key=(c(0)*1024+c(1))*1024+c(2);if(!cells.has(key)){cells.add(key);roots.push([i,w])}}if(!all.length)return}
  const add={},M=roots.length*RINGS*4,tri=[];for(const k in A)add[k]=new A[k].array.constructor(M*A[k].itemSize);
  roots.forEach(([i,kind],n)=>{const x=P[i*3],y=P[i*3+1],z=P[i*3+2],o=V(x,y,z),nor=V(N[i*4],N[i*4+1],N[i*4+2]).normalize(),q=k=>chance(n*3.7+k,k*17.1),a=Math.abs(x)/.07,side=Math.sign(x)||1,low=clamp((my-y)/.055);
    // The moustache sweeps out to the sides and down past the mouth; the rest falls, longest from the chin, and gathers toward a blunt point.
    const len=kind===2?.030+.030*q(1)+.35*Math.abs(x):(length*(1-.70*Math.min(1,a*a*1.15))*(.52+.48*low))*(.80+.34*q(2)),end=kind===2?V(x+side*(.018+.35*(.040-Math.abs(x))+.010*q(3)),y-len*(.55+.6*Math.abs(x)/.04),z-.010-.30*Math.abs(x)+.006*q(4))
      :V(x*(1-.42*low*(1-a*.4))+(q(3)-.5)*.022,y-len,Math.max(z*.55+(mz-.006)*.45,z)+(q(4)-.5)*.018-.010*a),out=kind===2?.008:.013+.007*q(5),w0=(kind===2?.0030:.0046)*wide*(.75+.6*q(6)),wave=(q(7)-.5)*.014,turn=q(8)*6.28,shade=.74+.5*q(9);
    let prev=o;for(let r=0;r<RINGS;r++){const u=r/(RINGS-1),p=o.clone().lerp(end,u).addScaledVector(nor,out*Math.sin(Math.PI*Math.min(1,u*1.25+.0))*(1-.35*u)-.002*(r===0));p.x+=wave*Math.sin(u*5+turn)*u;p.z+=wave*.7*Math.cos(u*4+turn)*u;
      const t=r?p.clone().sub(prev).normalize():nor.clone(),b=V(0,0,1).cross(t);if(b.lengthSq()<.02)b.set(1,0,0);b.normalize();const f=t.clone().cross(b).normalize();if(f.z<0)f.negate();const w=w0*(1-u**2.4)*(.70+.6*Math.min(1,u*3))+.0004;
      [[b,1],[f,.55],[b,-1],[f,-.55]].forEach(([e,k],c)=>{const m=(n*RINGS+r)*4+c,v=p.clone().addScaledVector(e,w*k),nn=e.clone().multiplyScalar(Math.sign(k)).addScaledVector(nor,.55).normalize();add.position.set([v.x,v.y,v.z],m*3);add.normal.set([nn.x*127,nn.y*127,nn.z*127,0].map(Math.round),m*4);
        const mix_=clamp((u-.25)/.75)*(.55+.6*q(10)),col=[0,1,2].map(j=>clamp((root[j]+(tip[j]-root[j])*mix_)*shade)*255);add.tone.set([...col.map(Math.round),0],m*4);add.surf.set([120,Math.round(255*clamp(.42+.62*u+(k>0?.08:-.06))),0,0],m*4);
        for(const name in A)if(name.startsWith('f_'))for(let j=0;j<4;j++)add[name][m*4+j]=A[name].array[i*4+j];
        // Long ends rest a little on the chest instead of following every nod into it.
        const rest=kind===1?Math.round(70*clamp((my-.075-v.y)/.10)):0,W=[0,1,2,3].map(j=>A.skinWeight.array[i*4+j]),B=[0,1,2,3].map(j=>A.skinIndex.array[i*4+j]);if(rest){let l=0;for(let j=1;j<4;j++)if(W[j]<W[l])l=j;const spare=W[l];W[l]=0;B[l]=sp;let h=0;for(let j=1;j<4;j++)if(W[j]>W[h])h=j;W[h]+=spare-rest;W[l]=rest}add.skinWeight.set(W,m*4);add.skinIndex.set(B,m*4);
        if(r<RINGS-1){const c1=(c+1)%4,h=(n*RINGS+r)*4;tri.push(h+c,h+c1,h+4+c,h+c1,h+4+c1,h+4+c)}})
      prev=p}});
  attach(g,add,tri);
}
/* A short pleated skirt in red and black tartan, sewn onto the body as it is loaded: rings around the hips, measured from the cloth under it.
 * The waist follows the hips and the hem follows the thighs, each side its own leg and the middle both. The legs under it stay dressed. Garment number 5. */
/* All bare skin of a performer at once, face picture included, a little darker or lighter than the model was made. */
const COMPLEXION={singer:[.915,.885,.855],neon:[.895,.875,.855],bassist:[.942,.941,.982]}; // the bassist has the singer's tone, the Neon DJ is a shade darker
/* Holes in the jeans: leg, sideways and upward from the knee, half width, half height, in metres. */
const TORN={guitarist:[['l',.004,.012,.052,.034],['r',-.012,.150,.036,.017],['r',.010,-.028,.030,.013],['l',.014,.205,.024,.010]],bassist:[['r',0,.006,.054,.030],['l',.010,.125,.042,.021],['l',-.006,.010,.034,.015]]};
/* The masked singer in Metal: a long coat, open in front, and a mask of our own over the whole face. Both are sewn onto the model as it is loaded, from the
 * surface they cover, so they bend with the body and the mask moves with the mouth. Garment 5 is the coat, garment 7 the mask; edges, seams, buttons,
 * cracks and holes are drawn per pixel (COAT in the shader), which only this performer's program has. */
const COATED={vocalist:{waist:1.115,hem:.400,flare:.100}};
/* A second surface over the vertices ok(i) chooses: welded, evened out, and nowhere closer to what is under it than gap(x,y,z) metres. */
function shell(g,{ok,gap,rounds,kind,part,tone,ao=255}){
  const A=g.attributes,P=A.position.array,N0=A.normal.array,I=g.index.array,n0=P.length/3,weld=new Map(),to=new Int32Array(n0).fill(-1),at=[];
  for(let i=0;i<n0;i++)if(ok(i)){const k=(Math.round(P[i*3]*2e4)+16384)*2**33+(Math.round(P[i*3+1]*2e4)+4096)*2**16+Math.round(P[i*3+2]*2e4)+16384;let h=weld.get(k);if(h===undefined){weld.set(k,h=at.length);at.push(i)}to[i]=h}
  const m=at.length,F=[],E=new Map();for(let t=0;t<I.length;t+=3){const a=to[I[t]],b=to[I[t+1]],c=to[I[t+2]];if(a<0||b<0||c<0||a===b||b===c||a===c)continue;F.push(a,b,c);for(const [x,y] of[[a,b],[b,c],[c,a]]){const k=Math.min(x,y)*65536+Math.max(x,y);E.set(k,(E.get(k)||0)+1)}}
  // Along an open edge a vertex is only drawn toward its neighbours on that edge: it becomes a clean line and does not creep inward.
  const near=Array.from({length:m},()=>[]),rim=new Uint8Array(m);for(const [k,n] of E)if(n===1){rim[Math.floor(k/65536)]=1;rim[k%65536]=1}
  for(const [k,n] of E){const x=Math.floor(k/65536),y=k%65536;if(!rim[x]||n===1)near[x].push(y);if(!rim[y]||n===1)near[y].push(x)}
  let Q=new Float32Array(m*3),old=new Float32Array(m*3);const own=new Float32Array(m*3);for(let i=0;i<m;i++){const l=Math.hypot(N0[at[i]*4],N0[at[i]*4+1],N0[at[i]*4+2])||1;for(let j=0;j<3;j++){own[i*3+j]=N0[at[i]*4+j]/l;Q[i*3+j]=P[at[i]*3+j]}}
  const even=r=>{for(let n=0;n<r;n++){[Q,old]=[old,Q];for(let i=0;i<m;i++){const L=near[i],q=i*3;let x=0,y=0,z=0;for(const o of L){x+=old[o*3];y+=old[o*3+1];z+=old[o*3+2]}const c=L.length||1,k=L.length?.5:0;Q[q]=old[q]+(x/c-old[q])*k;Q[q+1]=old[q+1]+(y/c-old[q+1])*k;Q[q+2]=old[q+2]+(z/c-old[q+2])*k}}};
  const keep=()=>{for(let i=0;i<m;i++){const q=i*3,o=at[i]*3,d=(Q[q]-P[o])*own[q]+(Q[q+1]-P[o+1])*own[q+1]+(Q[q+2]-P[o+2])*own[q+2],w=gap(P[o],P[o+1],P[o+2]);if(d<w)for(let j=0;j<3;j++)Q[q+j]+=own[q+j]*(w-d)}};
  for(const r of rounds){even(r);keep()}even(2);
  const nor=new Float32Array(m*3);for(let t=0;t<F.length;t+=3){const a=F[t]*3,b=F[t+1]*3,c=F[t+2]*3,ux=Q[b]-Q[a],uy=Q[b+1]-Q[a+1],uz=Q[b+2]-Q[a+2],wx=Q[c]-Q[a],wy=Q[c+1]-Q[a+1],wz=Q[c+2]-Q[a+2],x=uy*wz-uz*wy,y=uz*wx-ux*wz,z=ux*wy-uy*wx;for(const i of[a,b,c]){nor[i]+=x;nor[i+1]+=y;nor[i+2]+=z}}
  const add={};for(const k in A){const a=A[k],z=a.itemSize,out=add[k]=new a.array.constructor(m*z);for(let i=0;i<m;i++)for(let j=0;j<z;j++)out[i*z+j]=a.array[at[i]*z+j]}
  for(let i=0;i<m;i++){const l=Math.hypot(nor[i*3],nor[i*3+1],nor[i*3+2])||1;for(let j=0;j<3;j++){add.position[i*3+j]=Q[i*3+j];add.normal[i*4+j]=Math.round(nor[i*3+j]/l*127)}add.tone.set([...tone,0],i*4);add.surf.set([kind,ao,part,0],i*4)}
  return {add,tri:F,rim:[...rim].flatMap((r,i)=>r?[[Q[i*3],Q[i*3+1],Q[i*3+2],at[i]]]:[])};
}
function coat(g,d,{waist,hem,flare}){
  const at=n=>d.bones.find(b=>b.name===n).head,no=n=>d.bones.findIndex(b=>b.name===n),[ex,ey,ez]=d.eyes[0],my=d.mouth[1],head=at('head'),wrist=at('hand_l'),elbow=at('lowerarm_l'),arm=at('upperarm_l'),len=Math.hypot(wrist[0]-elbow[0],wrist[1]-elbow[1],wrist[2]-elbow[2]);
  let A=g.attributes;const P=A.position.array,S=A.surf.array,B=A.skinIndex.array,W=A.skinWeight.array,T=A.tone.array,n0=P.length/3,CLOTH=[12,12,14];
  const main=i=>{let b=0;for(let k=1;k<4;k++)if(W[i*4+k]>W[i*4+b])b=k;return d.bones[B[i*4+b]].name},name=Array.from({length:n0},(_,i)=>main(i));
  const along=i=>((Math.abs(P[i*3])-elbow[0])*(wrist[0]-elbow[0])+(P[i*3+1]-elbow[1])*(wrist[1]-elbow[1])+(P[i*3+2]-elbow[2])*(wrist[2]-elbow[2]))/len;
  const sleeve=i=>S[i*4]<20&&(name[i].startsWith('upperarm')||name[i].startsWith('lowerarm')&&along(i)<len-.012);
  // The face: skin that looks out of the head, from under the chin to the hair. The dark inside of the mouth stays inside.
  const face=i=>S[i*4]<20&&T[i*4+1]>3&&P[i*3+2]>head[2]-.004&&P[i*3+1]>my-.066&&P[i*3+1]<ey+.074&&Math.abs(P[i*3])<.084&&/^(head|neck)/.test(name[i]);
  const mask=shell(g,{ok:face,gap:(x,y,z)=>{const e=Math.hypot((Math.abs(x)-ex)/.026,(y-ey)/.017),m=Math.hypot(x/.036,(y-my)/.020);return Math.min(e,m)<1?-.004:.0050+.0030*clamp((ez-.02-z)/.05)},rounds:[26,10,6,4],kind:80,part:7,tone:[50,50,50]});
  const arms=shell(g,{ok:sleeve,gap:(x,y,z)=>{const t=clamp((Math.abs(x)-arm[0])/(wrist[0]-arm[0]));return .013+.011*t*t},rounds:[16,8,5],kind:40,part:5,tone:CLOTH});
  const body=shell(g,{ok:i=>i<n0&&S[i*4+2]%8===1,gap:(x,y)=>.013+.007*clamp((Math.abs(x)-.17)/.06),rounds:[14,8,5],kind:40,part:5,tone:CLOTH});
  // What lies under it all is never seen again: bare arms, the back of the shirt, forehead, cheeks and chin. It goes, triangles and vertices, and makes room.
  {const I=g.index.array,out=[],deep=(i,x,y,z)=>{if(S[i*4+2]%8===1)return z<-.045&&y<1.40&&Math.abs(x)<.17;if(S[i*4]>=20)return false;if(sleeve(i))return name[i].startsWith('upperarm')||along(i)<len-.045;
      return face(i)&&y>my-.055&&y<ey+.055&&Math.abs(x)<.068&&z>head[2]+.02&&Math.hypot((Math.abs(x)-ex)/.031,(y-ey)/.022)>1&&Math.hypot(x/.042,(y-my)/(y>my?.017:.026))>1},gone=new Uint8Array(n0);for(let i=0;i<n0;i++)gone[i]=deep(i,P[i*3],P[i*3+1],P[i*3+2])?1:0;
    const no=new Int32Array(n0).fill(-1);let c=0;for(let t=0;t<I.length;t+=3){if(gone[I[t]]&&gone[I[t+1]]&&gone[I[t+2]])continue;for(let j=0;j<3;j++){const i=I[t+j];if(no[i]<0)no[i]=c++;out.push(no[i])}}
    for(const k in A){const a=A[k],z=a.itemSize,all=new a.array.constructor(c*z);for(let i=0;i<n0;i++)if(no[i]>=0)for(let j=0;j<z;j++)all[no[i]*z+j]=a.array[i*z+j];g.setAttribute(k,new THREE.BufferAttribute(all,z,a.normalized))}g.setIndex(new THREE.BufferAttribute(Uint16Array.from(out),1))}
  for(const x of [mask,arms,body])attach(g,x.add,x.tri);
  A=g.attributes;const grid=(R,C,put,closed)=>{const M=R*C,add={},tri=[];for(const k in A)add[k]=new A[k].array.constructor(M*A[k].itemSize);
    for(let r=0;r<R;r++)for(let c=0;c<C;c++){const i=r*C+c,o=put(r,c);add.position.set(o.p,i*3);add.skinIndex.set(o.b,i*4);add.skinWeight.set(o.w,i*4);add.tone.set([...CLOTH,0],i*4);add.surf.set([40,o.ao,5,0],i*4);if(r<R-1&&(closed||c<C-1)){const b=r*C+(c+1)%C;tri.push(i,i+C,b,b,i+C,b+C)}}
    const p=add.position,nor=new Float32Array(M*3),v=k=>V(p[k*3],p[k*3+1],p[k*3+2]);for(let i=0;i<tri.length;i+=3){const n=v(tri[i+1]).sub(v(tri[i])).cross(v(tri[i+2]).sub(v(tri[i])));for(let j=0;j<3;j++){const k=tri[i+j]*3;nor[k]+=n.x;nor[k+1]+=n.y;nor[k+2]+=n.z}}
    for(let i=0;i<M;i++){const l=Math.hypot(nor[i*3],nor[i*3+1],nor[i*3+2])||1;for(let j=0;j<3;j++)add.normal[i*4+j]=Math.round(nor[i*3+j]/l*127)}attach(g,add,tri)};
  // The skirt of the coat, from the waist to the shins: as wide as whatever is under it in every direction, and wider toward the hem.
  const DIR=72,C=60,ROWS=[0,.03,.12,.24,.38,.52,.66,.80,.91,1],H=k=>waist+(hem-waist)*k,cz=.012,sup=ROWS.map(()=>new Float32Array(DIR).fill(-9)),SP=A.position.array,SS=A.surf.array,span=(waist-hem)*.09,pel=no('pelvis'),SB=A.skinIndex.array,SW=A.skinWeight.array,cover=[];for(let i=0;i<SP.length/3;i++){const q=SS[i*4+2]%8;if((q===2||q===1)&&SP[i*3+1]<waist+.08&&SP[i*3+1]>hem-.10&&chance(i,3.1)<(d.vertices>25000?.22:.5))cover.push(i)}
  for(let i=0;i<SP.length/3;i++){const part=SS[i*4+2]%8,x=SP[i*3],y=SP[i*3+1],z=SP[i*3+2]-cz;if(part!==1&&part!==2&&part!==5||Math.abs(x)>(y>.95?.215:.32)||part===5&&y<waist-.2)continue;ROWS.forEach((k,r)=>{if(Math.abs(y-H(k))<span)for(let a=0;a<DIR;a++){const t=a/DIR*Math.PI*2,h=x*Math.sin(t)+z*Math.cos(t);if(h>sup[r][a])sup[r][a]=h}})}
  for(let r=1;r<ROWS.length;r++)for(let a=0;a<DIR;a++)sup[r][a]=Math.max(sup[r][a],sup[r-1][a]*(r>5?.985:1));
  const reach=(r,t)=>{let m=9;for(let a=0;a<DIR;a++){const c=Math.cos(t-a/DIR*Math.PI*2);if(c>.2)m=Math.min(m,sup[r][a]/c)}return m},smooth=(a,b,x)=>{x=clamp((x-a)/(b-a));return x*x*(3-2*x)};
  grid(ROWS.length,C,(r,c)=>{const k=ROWS[r],t=(c+.5)/C*Math.PI*2,fold=smooth(.15,1,k)*.017*Math.sin(t*7+.6*Math.sin(t*3)),rad=reach(r,t)+.012+flare*Math.pow(k,1.5)*(.62+.38*(1-Math.cos(t))/2)+fold,x=Math.sin(t)*rad,z=Math.cos(t)*rad+cz,y=H(k);
    // In front and at the sides it lies on the legs and goes exactly where they go; behind it hangs more from the hips.
    const sum=new Float32Array(d.bones.length);let all=0;for(const i of cover){const dy=(SP[i*3+1]-y)*.9;if(dy>.17||dy<-.17)continue;const dx=SP[i*3]-x,dz=SP[i*3+2]-z,q=Math.exp(-(dx*dx+dy*dy+dz*dz)/.0050);if(q<1e-9)continue;all+=q;for(let j=0;j<4;j++)sum[SB[i*4+j]]+=q*SW[i*4+j]/255}
    const back=Math.pow((1-Math.cos(t))/2,1.4)*.50*smooth(.05,.4,k),most=[...sum].map((v,j)=>[v/(all||1)*(1-back)+(j===pel?back:0),j]).sort((u,v)=>v[0]-u[0]).slice(0,4),tot=most.reduce((n,v)=>n+v[0],0),w=most.map(v=>Math.round(v[0]/tot*255));w[0]+=255-w[0]-w[1]-w[2]-w[3];
    return {p:[x,y,z],b:most.map(v=>v[1]),w,ao:Math.round(205+50*Math.sin(t*7+.6*Math.sin(t*3)))}},true);
  // A collar that stands up, from the edge of the neck hole.
  {const ring=body.rim.filter(v=>v[1]>at('neck_01')[1]-.15&&Math.abs(v[0])<.135),K=36,base=[];for(let c=0;c<K;c++){const t=c/K*Math.PI*2;let x=0,y=0,z=0,s=0,b=null,bd=9;for(const v of ring){let a=Math.atan2(v[0],v[2]-.005)-t;a=Math.abs(Math.atan2(Math.sin(a),Math.cos(a)));const w=Math.exp(-a*a/.12);x+=v[0]*w;y+=v[1]*w;z+=v[2]*w;s+=w;if(a<bd){bd=a;b=v[3]}}base.push([x/s,y/s,z/s,b])}
    if(ring.length)grid(5,K,(r,c)=>{const [x,y,z,b]=base[c],t=c/K*Math.PI*2,l=Math.hypot(x,z-.005)||1,u=(r-1)/3,h=.040+.022*(1-Math.cos(t))/2,o=[.004,.004,-.006,-.007,.004][r];return {p:[x+x/l*o,y+(r?u*h:-.020),z+(z-.005)/l*o],b:[0,1,2,3].map(j=>B[b*4+j]),w:[0,1,2,3].map(j=>W[b*4+j]),ao:r<2?170:235}},true)}
}
const BOOT=.30,SKIRTED={singer:{top:1.012,hem:.655,pleats:26,flare:.052}},TROUSERS={singer:{share:.35,dye:[.06,.055,.06]}}; // every third song or so the long black trousers instead of the skirt
function skirt(g,d,{top,hem,pleats,flare}){
  const A=g.attributes,P=A.position.array,S=A.surf.array,I=g.index.array,n0=P.length/3,DIR=72,ROWS=[0,.075,.0751,.20,.36,.52,.68,.84,1],C=pleats*4,bone=n=>d.bones.findIndex(b=>b.name===n),pel=bone('pelvis'),sp=bone('spine_01'),L=bone('thigh_l'),R=bone('thigh_r'),cz=.022;
  // How far the body reaches in every direction, at the height of each ring: the hull, so that the cloth spans hollows.
  const sup=ROWS.map(()=>new Float32Array(DIR).fill(-9)),H=k=>top+(hem-top)*k,span=(top-hem)*.11;
  for(let i=0;i<n0;i++){const part=S[i*4+2]%8;if(part!==2&&part!==1||Math.abs(P[i*3])>.23)continue;const y=P[i*3+1],x=P[i*3],z=P[i*3+2]-cz;ROWS.forEach((k,r)=>{if(Math.abs(y-H(k))<span)for(let a=0;a<DIR;a++){const t=a/DIR*Math.PI*2,h=x*Math.sin(t)+z*Math.cos(t);if(h>sup[r][a])sup[r][a]=h}})}
  // Bare legs between short black shorts, hidden by the skirt, and boots. The model has no legs under its trousers: these are the trousers, taken in to the body
  // and smoothed until no fold is left. Garment number 6; the shader draws shorts and boots, with edges as sharp as the picture.
  {const legs=[],N=A.normal.array,own=[0,0,0,0];
    for(let i=0;i<n0;i++){if(S[i*4+2]%8===2)legs.push(i);else if(S[i*4]<20&&P[i*3+1]>1.2&&P[i*3+1]<1.34&&Math.abs(P[i*3])>.2){for(let k=0;k<3;k++)own[k]+=A.tone.array[i*4+k];own[3]++}}
    // Same place, same vertex: numbered 0.. in at[], with the neighbours of each in one flat list.
    const weld=new Map(),to=new Int32Array(n0).fill(-1),at=[];for(const i of legs){const k=(Math.round(P[i*3]*2e4)+8192)*2**32+Math.round(P[i*3+1]*2e4)*32768+Math.round(P[i*3+2]*2e4)+8192;let h=weld.get(k);if(h===undefined){weld.set(k,h=at.length);at.push(i)}to[i]=h}
    const m=at.length,F=[],E=new Set();for(let t=0;t<I.length;t+=3){const a=to[I[t]],b=to[I[t+1]],c=to[I[t+2]];if(a<0||b<0||c<0||a===b||b===c||a===c)continue;F.push(a,b,c);for(const [x,y] of[[a,b],[b,c],[c,a]]){E.add(x*65536+y);E.add(y*65536+x)}}
    const from=new Uint32Array(m+1),list=new Uint16Array(E.size),free=new Float32Array(m);for(const e of E)from[Math.floor(e/65536)+1]++;for(let i=0;i<m;i++)from[i+1]+=from[i];{const o=from.slice();for(const e of E)list[o[Math.floor(e/65536)]++]=e%65536}
    let Q=new Float32Array(m*3),old=new Float32Array(m*3);for(let i=0;i<m;i++){const y=P[at[i]*3+1];free[i]=from[i]===from[i+1]?0:clamp((y-BOOT-.004)/.03)*clamp((.80-y)/.06);for(let j=0;j<3;j++)Q[i*3+j]=P[at[i]*3+j]}
    const turn=()=>{const v=new Float32Array(m*3);for(let t=0;t<F.length;t+=3){const a=F[t]*3,b=F[t+1]*3,c=F[t+2]*3,ux=Q[b]-Q[a],uy=Q[b+1]-Q[a+1],uz=Q[b+2]-Q[a+2],wx=Q[c]-Q[a],wy=Q[c+1]-Q[a+1],wz=Q[c+2]-Q[a+2],x=uy*wz-uz*wy,y=uz*wx-ux*wz,z=ux*wy-uy*wx;for(const i of[a,b,c]){v[i]+=x;v[i+1]+=y;v[i+2]+=z}}for(let i=0;i<m*3;i+=3){const l=Math.hypot(v[i],v[i+1],v[i+2])||1;v[i]/=l;v[i+1]/=l;v[i+2]/=l}return v};
    for(let r=0;r<70;r++){[Q,old]=[old,Q];for(let i=0;i<m;i++){const k=free[i]*(r%2?-.505:.5),a=from[i],b=from[i+1];let x=0,y=0,z=0;if(k)for(let e=a;e<b;e++){const o=list[e]*3;x+=old[o];y+=old[o+1];z+=old[o+2]}const n=b-a||1,q=i*3;Q[q]=old[q]+(x/n-old[q])*k;Q[q+1]=old[q+1]+(y/n-old[q+1])*k;Q[q+2]=old[q+2]+(z/n-old[q+2])*k}}
    let nor=turn();for(let i=0;i<m;i++){const k=free[i]*(.0095+.006*clamp((.52-P[at[i]*3+1])/.30));for(let j=0;j<3;j++)Q[i*3+j]-=nor[i*3+j]*k}
    // A knee: the cap stands out a little, with a hollow on each side, above and below it. The shape takes the light of the stage; the painted shadow shows it from afar.
    const ky=d.bones.find(b=>b.name==='calf_l').head[1]+.006,shade=new Float32Array(m).fill(1),bell=(x,y,a,b)=>Math.exp(-x*x/(a*a)-y*y/(b*b));nor=turn();
    // Measured around the leg: the middle of the knee, and the angle from its front.
    let cx=0,cz=0,cn=0;for(let i=0;i<m;i++)if(Math.abs(Q[i*3+1]-ky)<.03){cx+=Math.abs(Q[i*3]);cz+=Q[i*3+2];cn++}cx/=cn||1;cz/=cn||1;
    for(let i=0;i<m;i++){const q=i*3,x=Math.atan2(Math.abs(Q[q])-cx,Q[q+2]-cz)-.10,y=Q[q+1]-ky,inner=clamp(-nor[q]*Math.sign(Q[q])),bow=y+.030-.020*Math.min(1,x*x/.5),cap=bell(x,y,.50,.030),side=bell(Math.abs(x)-.86,y,.26,.036),below=bell(x,bow+.012,.80,.013),above=bell(x,y-.048-.012*x*x,.70,.018),shin=bell(x-.35,0,.22,1)*clamp((-.05-y)/.05);
      shade[i]=(1+.06*cap)*(1-.34*side)*(1-.27*below)*(1-.16*above)*(1-.10*shin)*(1-.20*inner*inner)*(1-.40*clamp((Q[q+1]-.565)/.10))*(1-.20*clamp((.345-Q[q+1])/.045)*(Q[q+1]>BOOT?1:0));
      const out=free[i]*(.0060*cap-.0040*side-.0030*below-.0015*above);for(let j=0;j<3;j++)Q[q+j]+=nor[q+j]*out}nor=turn();
    for(const i of legs){const h=to[i];if(free[h])for(let j=0;j<3;j++){P[i*3+j]=Q[h*3+j];N[i*4+j]=Math.round(nor[h*3+j]*127)}S[i*4]=0;S[i*4+2]=6;for(let j=0;j<3;j++)A.tone.array[i*4+j]=clamp(own[j]/own[3]/255*Math.pow(shade[h],[.82,1.12,1.10][j]))*255}}
  // A hanging cloth never turns in again below its widest place.
  for(let r=1;r<ROWS.length;r++)for(let a=0;a<DIR;a++)sup[r][a]=Math.max(sup[r][a],sup[r-1][a]);
  const reach=(r,t)=>{let m=9;for(let a=0;a<DIR;a++){const c=Math.cos(t-a/DIR*Math.PI*2);if(c>.2)m=Math.min(m,sup[r][a]/c)}return m},N=C*ROWS.length,pos=new Float32Array(N*3),smooth=(a,b,x)=>{x=clamp((x-a)/(b-a));return x*x*(3-2*x)},add={};
  for(const k in A){const a=A[k];add[k]=new a.array.constructor(N*a.itemSize)}
  ROWS.forEach((k,r)=>{for(let c=0;c<C;c++){const i=r*C+c,t=c/C*Math.PI*2,q=c%4,band=r<2,fold=band?0:smooth(.05,.9,k)*[.010,.004,-.011,-.002][q],rad=reach(r,t)+(band?.012:.011)+flare*k*k+fold,turn=band?0:.35/C*Math.PI*2*(q===2?-1:0),x=Math.sin(t+turn)*rad,z=Math.cos(t+turn)*rad+cz,y=H(k)+(r===ROWS.length-1&&q===2?.004:0);
    pos.set([x,y,z],i*3);const own=smooth(.12,.72,k)*(.60+.28*Math.abs(x)/Math.hypot(x,z)+.12*Math.max(0,z-cz)/rad),left=smooth(-.085,.085,x),w=[1-own,own*left,own*(1-left),band?.35:0].map(v=>Math.round(v*255*(band?.74:1)));w[0]+=255-w[0]-w[1]-w[2]-w[3];
    add.skinIndex.set([pel,L,R,sp],i*4);add.skinWeight.set(w,i*4);add.tone.set(band?[16,15,17,0]:[255,255,255,0],i*4);add.surf.set([40,band?225:[255,235,150,205][q]-(r===2?50:0),band?0:5,0],i*4)}});
  const tri=[];for(let r=0;r<ROWS.length-1;r++){if(r===1)continue;for(let c=0;c<C;c++){const a=r*C+c,b=r*C+(c+1)%C;tri.push(a,a+C,b,b,a+C,b+C)}}
  const nor=new Float32Array(N*3),v=k=>V(pos[k*3],pos[k*3+1],pos[k*3+2]);for(let i=0;i<tri.length;i+=3){const [a,b,c]=tri.slice(i,i+3),n=v(b).sub(v(a)).cross(v(c).sub(v(a)));for(const k of[a,b,c]){nor[k*3]+=n.x;nor[k*3+1]+=n.y;nor[k*3+2]+=n.z}}
  for(let i=0;i<N;i++){const l=Math.hypot(nor[i*3],nor[i*3+1],nor[i*3+2])||1;for(let k=0;k<3;k++)add.normal[i*4+k]=Math.round(nor[i*3+k]/l*127)}add.position.set(pos);
  attach(g,add,tri);
}
/* Shadow from above, worked out once from the shape itself: what does the light from the lamps over the stage meet first? Under the chin, on the
 * shoulders below the hair and under the chest something else is in the way. It costs a few milliseconds at load and nothing per picture.
 * The face is left out: its features are painted, and shadowed eyes read as holes from the hall. */
const ABOVE=[0,.86,.51];
function shadeFromAbove(g,d){
  const P=g.attributes.position.array,M=g.attributes.surf.array,B=g.attributes.skinIndex.array,W=g.attributes.skinWeight.array,I=g.index.array,n=P.length/3,[,uy,uz]=ABOVE,S=.007,NX=128,NV=200,near=new Float32Array(NX*NV).fill(-9),core=d.bones.map(b=>/^(spine|neck|head|pelvis|clavicle)/.test(b.name)),body=d.bones.map(b=>/^(spine|neck|clavicle|pelvis)/.test(b.name)),chin=d.eyes[0][1]-.098;
  const main=i=>{let b=0;for(let k=1;k<4;k++)if(W[i*4+k]>W[i*4+b])b=k;return B[i*4+b]},v0=chin*uz-NV*S*.55;
  // Seen from the lamps: x across, v along the picture, w toward the lamps.
  const put=(x,y,z)=>{const a=Math.round(x/S)+NX/2,b=Math.round((y*uz-z*uy-v0)/S),w=y*uy+z*uz;if(a>=0&&a<NX&&b>=0&&b<NV&&w>near[b*NX+a])near[b*NX+a]=w};
  for(let t=0;t<I.length;t+=3){const a=I[t],b=I[t+1],c=I[t+2];if(!core[main(a)]||M[a*4]===160)continue;const at=(k,l,m)=>put(P[a*3]*k+P[b*3]*l+P[c*3]*m,P[a*3+1]*k+P[b*3+1]*l+P[c*3+1]*m,P[a*3+2]*k+P[b*3+2]*l+P[c*3+2]*m);at(1,0,0);at(0,1,0);at(0,0,1);at(.5,.5,0);at(0,.5,.5);at(.5,0,.5);at(.34,.33,.33)}
  for(let i=0;i<n;i++){const y=P[i*3+1];let own=0;for(let k=0;k<4;k++)if(body[B[i*4+k]])own+=W[i*4+k];own=own/(W[i*4]+W[i*4+1]+W[i*4+2]+W[i*4+3]);const fade=Math.min(1,(chin-y)/.018)*Math.min(1,own*1.25); // no edge where the head goes over into the neck
    if(!(fade>0)||M[i*4]===120)continue;const x=P[i*3],z=P[i*3+2],a=x/S+NX/2,b=(y*uz-z*uy-v0)/S,w=y*uy+z*uz;let sum=0,all=0;
    // How far the surface itself climbs toward the lamps from one cell to the next.
    const N=g.attributes.normal.array,nx=N[i*4]/127,ny=N[i*4+1]/127,nz=N[i*4+2]/127,nw=Math.max(.22,ny*uy+nz*uz),gx=-nx/nw,gv=-(ny*uz-nz*uy)/nw;
    for(let q=-3;q<=3;q++)for(let r=-3;r<=3;r++){const A=Math.round(a)+q,C=Math.round(b)+r;if(A<0||A>=NX||C<0||C>=NV)continue;const k=1/(1+(q*q+r*r)*.18),over=near[C*NX+A]-w;all+=k;sum+=k*Math.min(1,Math.max(0,(over-(q*S*gx+r*S*gv)-.009)/.020))}
    M[i*4+3]=all?Math.round(255*fade*sum/all):0}
}
/* Fewer triangles for a small figure: vertices closer together than about a pixel share one of the originals. The body keeps its
 * vertices, bones and shader; only the list of triangles changes. The eyes and their lids stay open: they keep a fine mesh, and the lashes,
 * which would grow into black patches, are left to the picture of the face. Parts that move apart (fingers, sleeves, materials, front and back) never merge. */
const CELLS=Object.freeze([0,.008,.013,.021]); // metres
function coarser(g,cell,eye=null){
  const P=g.attributes.position.array,N=g.attributes.normal.array,M=g.attributes.surf.array,B=g.attributes.skinIndex.array,W=g.attributes.skinWeight.array,n=P.length/3,src=g.index.array,groups=new Map(),of=new Uint32Array(n);
  let id=0;const sum=[],atEye=i=>eye&&Math.hypot(Math.abs(P[i*3])-eye[0],P[i*3+1]-eye[1],(P[i*3+2]-eye[2])*.7)<.027,lash=i=>M[i*4]===120&&atEye(i);
  for(let i=0;i<n;i++){let b=0;for(let k=1;k<4;k++)if(W[i*4+k]>W[i*4+b])b=k;const near=atEye(i),size=near?Math.min(cell,.0045):cell,at=v=>Math.floor(v/size)+512;
    const key=(((at(P[i*3])*1024+at(P[i*3+1]))*1024+at(P[i*3+2]))*8+(N[i*4]<0?1:0)+(N[i*4+1]<0?2:0)+(N[i*4+2]<0?4:0))*256+B[i*4+b]+(near?.5:0),m=M[i*4]+256*(M[i*4+2]%8); // material and garment
    let byMat=groups.get(key);if(!byMat)groups.set(key,byMat=[]);let c=byMat.find(x=>x[0]===m);if(!c){byMat.push(c=[m,id++]);sum.push([0,0,0,0,-1,1e9])}
    const s=sum[c[1]];of[i]=c[1];s[0]+=P[i*3];s[1]+=P[i*3+1];s[2]+=P[i*3+2];s[3]++}
  for(let i=0;i<n;i++){const s=sum[of[i]],d=(P[i*3]-s[0]/s[3])**2+(P[i*3+1]-s[1]/s[3])**2+(P[i*3+2]-s[2]/s[3])**2;if(d<s[5]){s[5]=d;s[4]=i}}
  const out=new Uint16Array(src.length);let o=0;for(let i=0;i<src.length;i+=3){if(eye&&lash(src[i])&&lash(src[i+1])&&lash(src[i+2]))continue;const a=sum[of[src[i]]][4],b=sum[of[src[i+1]]][4],c=sum[of[src[i+2]]][4];if(a!==b&&b!==c&&a!==c){out[o++]=a;out[o++]=b;out[o++]=c}}
  return new THREE.BufferAttribute(out.slice(0,o),1);
}
/** Which list to use when one pixel covers this many metres of the figure. Keeps the current one near a border. */
const fitting=(metres,now=0)=>{let k=0;while(k+1<CELLS.length&&CELLS[k+1]<=metres*(k+1<=now?1.65:1.5))k++;return k};
/* hideBelow: metres; nothing under this height is drawn (a DJ's legs, which the booth hides from every camera). */
/* Prints for the band shirts: old rock and saga motifs, drawn here from scratch. No real band's logo, no lettering, no runes.
 * Eight in one picture, shared by everybody; red is the first ink, green the second. */
const PRINTS=['hammer','skull','bolt','sword','ram','guitars','wolf','bat'];let prints=null;
function printSheet(){
  if(prints||typeof document==='undefined')return prints;const cv=document.createElement('canvas');cv.width=1024;cv.height=512;const x=cv.getContext('2d');if(!x)return null;
  const A='#f00',B='#0f0',O='#000';x.fillStyle=O;x.fillRect(0,0,1024,512);x.lineJoin='miter';x.lineCap='round';
  let seed=7;const rnd=()=>(seed=(seed*16807)%2147483647)/2147483647;
  const shape=(p,c,w)=>{x.beginPath();p.forEach((v,i)=>v.length===2?i?x.lineTo(...v):x.moveTo(...v):x.quadraticCurveTo(...v));if(w){x.lineWidth=w;x.strokeStyle=c;x.stroke()}else{x.closePath();x.fillStyle=c;x.fill()}};
  const both=f=>{f();x.save();x.scale(-1,1);f();x.restore()},disc=(a,b,q,c,s=1)=>{x.beginPath();x.ellipse(a,b,q,q*s,0,0,7);x.fillStyle=c;x.fill()},ring=(a,b,q,w,c)=>{x.beginPath();x.arc(a,b,q,0,7);x.lineWidth=w;x.strokeStyle=c;x.stroke()};
  // The unreadable, thorny name every metal band has: strokes and thorns, the same on both sides.
  const thorns=(y,c)=>both(()=>{shape([[0,y-.05],[.40,y-.09,.92,y-.20],[.52,y+.02,.0,y+.03]],c);for(let i=0;i<6;i++){const a=.05+i*.125,h=.10+.07*rnd(),l=.05*(rnd()-.3);shape([[a-.022,y+.07],[a+l,y-h-.03],[a+.030,y+.06],[a+.012+l,y+.12+.05*rnd()]],c)}shape([[.70,y-.12],[.86,y+.10],[.80,y-.14]],c)});
  const flames=(y,h,c)=>{for(let i=-4;i<=4;i++){const a=i*.17,k=h*(1-Math.abs(i)*.13)*(.8+.4*rnd());shape([[a-.12,y],[a-.13,y-k*.5,a+.05*(rnd()-.5),y-k],[a+.02,y-k*.45,a+.12,y]],c)}};
  const skull=(y,k)=>{x.save();x.translate(0,y);x.scale(k,k);disc(0,-.12,.40,A,.92);shape([[-.27,.10],[.27,.10],[.22,.46],[.0,.52,-.22,.46]],A);both(()=>{shape([[.07,-.08],[.20,-.20,.31,-.10],[.33,.08,.19,.09],[.09,.08,.07,-.08]],O);shape([[.27,.08],[.42,.05],[.25,.22]],A)});shape([[0,.05],[.06,.18],[0,.15],[-.06,.18]],O);for(let i=-2;i<=2;i++)shape([[i*.075,.29],[i*.072,.47]],O,.018);shape([[-.20,.30],[0,.34,.20,.30]],O,.016);shape([[.10,-.47],[.05,-.36],[.12,-.30],[.08,-.22]],O,.016);x.restore()};
  const draw={
    hammer(){thorns(-.72,B);
      shape([[-.46,-.22],[-.38,-.38],[.38,-.38],[.46,-.22],[.46,.06],[.30,.20],[-.30,.20],[-.46,.06]],A);shape([[-.075,.18],[.075,.18],[.06,.72],[-.06,.72]],A);ring(0,.80,.075,.045,A);
      shape([[-.36,-.18],[-.31,-.29],[.31,-.29],[.36,-.18],[.36,.03],[.25,.12],[-.25,.12],[-.36,.03]],O,.022);
      both(()=>{shape([[0,-.08],[.10,-.30,.21,-.08],[.10,.14,0,-.08]],O,.030);shape([[.10,-.08],[.21,-.27,.31,-.08],[.21,.10,.10,-.08]],O,.022)});for(let i=0;i<5;i++)shape([[-.065,.27+i*.09],[.065,.32+i*.09]],O,.022);
      both(()=>{shape([[.56,-.40],[.74,-.16],[.66,-.13],[.88,.22],[.70,.0],[.76,-.02]],B)})},
    skull(){both(()=>shape([[-.70,.72],[.62,-.02],[.70,.05],[-.62,.80]],A));shape([[0,0]],A);skull(.02,1.02);thorns(-.74,B);flames(.96,.26,B)},
    bolt(){ring(0,.10,.66,.05,A);ring(0,.10,.55,.018,A);for(let i=0;i<24;i++){const a=i*Math.PI/12,c=Math.cos(a),s=Math.sin(a),l=i%2?.80:.90;shape([[c*.70-s*.05,.10+s*.70+c*.05],[c*l,.10+s*l],[c*.70+s*.05,.10+s*.70-c*.05]],A)}shape([[.20,-.62],[-.34,.16],[-.04,.14],[-.20,.80],[.36,-.04],[.05,-.02]],O,.09);shape([[.20,-.62],[-.34,.16],[-.04,.14],[-.20,.80],[.36,-.04],[.05,-.02]],B)},
    sword(){shape([[-.075,-.32],[.075,-.32],[.055,.70],[0,.94],[-.055,.70]],A);shape([[0,-.28],[0,.72]],O,.018);shape([[-.40,-.44],[0,-.34,.40,-.44],[.36,-.30],[0,-.24,-.36,-.30]],A);shape([[-.05,-.40],[.05,-.40],[.05,-.76],[-.05,-.76]],A);disc(0,-.83,.085,A);
      const w=[];for(let i=0;i<=40;i++){const v=i/40;w.push([Math.sin(v*Math.PI*3.5)*(.30-.10*v),-.16+v*.92])}shape(w,O,.15);shape(w,B,.095);shape([[0,-.10],[-.10,-.30,.06,-.34],[.22,-.30,.17,-.12]],B);disc(.07,-.24,.022,O);shape([[-.075,-.05],[.075,-.05],[.066,.22],[-.066,.22]],A);shape([[0,-.05],[0,.22]],O,.018)},
    ram(){both(()=>{shape([[.13,-.36],[.60,-.72,.82,-.22],[.88,.22,.52,.24],[.30,.18,.40,-.04],[.46,.10,.58,.02],[.66,-.20,.48,-.28],[.30,-.32,.16,-.12]],A);for(let i=0;i<5;i++){const a=-1.9+i*.62;shape([[.55+Math.cos(a)*.13,-.14+Math.sin(a)*.16],[.55+Math.cos(a)*.27,-.14+Math.sin(a)*.34]],O,.020)}});
      shape([[-.22,-.36],[0,-.46,.22,-.36],[.25,-.10],[.13,.30],[.10,.62],[0,.72,-.10,.62],[-.13,.30],[-.25,-.10]],A);both(()=>{shape([[.07,-.08],[.21,-.18],[.19,.02],[.12,.04]],O);shape([[.02,.46],[.07,.40],[.06,.58]],O)});shape([[0,-.34],[-.03,-.14],[.03,-.02],[0,.16]],O,.016);thorns(-.76,B);flames(.98,.22,B)},
    guitars(){flames(.70,.95,B);both(()=>{x.save();x.rotate(.62);shape([[-.045,-.72],[.045,-.72],[.045,.30],[-.045,.30]],O,.05);shape([[-.040,-.72],[.040,-.72],[.040,.30],[-.040,.30]],A);shape([[-.06,-.94],[.09,-.88],[.05,-.70],[-.05,-.70]],A);const b=[[-.05,.20],[-.30,.02],[-.20,.42],[-.36,.86],[0,.66],[.36,.86],[.20,.42],[.30,.02],[.05,.20]];shape(b,O,.06);shape(b,A);shape([[0,-.68],[0,.55]],O,.014);shape([[-.09,.36],[.09,.36]],O,.04);shape([[-.09,.50],[.09,.50]],O,.04);x.restore()})},
    wolf(){both(()=>{shape([[0,-.34],[.22,-.44],[.46,-.88],[.56,-.30],[.74,-.02],[.58,.04],[.68,.26],[.48,.26],[.50,.48],[.30,.42],[.16,.72],[0,.80]],A);shape([[.36,-.44],[.45,-.66],[.47,-.34]],O);shape([[.12,-.04],[.38,-.20],[.32,.0],[.18,.04]],O);shape([[.20,-.03],[.33,-.12],[.28,-.01]],B);shape([[.05,.36],[.13,.30],[.10,.44],[0,.50],[0,.36]],O);shape([[0,.58],[.20,.50],[.30,.30]],O,.022);shape([[.10,.56],[.125,.68],[.16,.52]],O);shape([[.10,.10],[.07,.32]],O,.016);shape([[.40,.08],[.50,.20]],O,.02)});shape([[0,-.30],[0,-.04]],O,.018);thorns(.92,B)},
    bat(){disc(0,-.02,.52,B);both(()=>shape([[0,-.10],[.10,-.12],[.14,-.34],[.20,-.16],[.42,-.42],[.98,-.40],[.80,-.10],[.82,.20],[.62,.06],[.52,.32],[.36,.14],[.20,.40],[.08,.30],[0,.52]],O,.05));both(()=>{shape([[0,-.10],[.05,-.12],[.09,-.30],[.14,-.10],[.42,-.42],[.98,-.40],[.80,-.10],[.82,.20],[.62,.06],[.52,.32],[.36,.14],[.20,.40],[.08,.30],[0,.52]],A);shape([[.42,-.38],[.62,.04]],O,.016);shape([[.42,-.38],[.36,.12]],O,.016);shape([[.44,-.38],[.80,.16]],O,.016);disc(.045,-.02,.020,B)});thorns(-.74,A)}};
  PRINTS.forEach((n,i)=>{x.save();x.beginPath();x.rect(i%4*256,Math.floor(i/4)*256,256,256);x.clip();x.translate(i%4*256+128,Math.floor(i/4)*256+128);x.scale(116,116);draw[n]();
    // Washed many times: the ink has cracked.
    for(let k=0;k<420;k++){const a=rnd()*2.2-1.1,b=rnd()*2.2-1.1;x.globalAlpha=.25+.5*rnd();disc(a,b,.004+.011*rnd()*rnd(),O,.5+rnd())}x.globalAlpha=1;x.restore()});
  prints=new THREE.CanvasTexture(cv);prints.flipY=false;prints.anisotropy=2;return prints}
/* The wardrobe. Outfit n of every performer belongs together, so a band always looks like one band; 0 is what the models were made in.
 * top, legs, shoes, soles as linear colours, then the pattern on the top: kind, size in metres, strength, colour. g is the print on a band shirt: which, first ink, second ink. */
const BONE=[.80,.76,.66],BLOOD=[.62,.10,.07],ICE=[.42,.66,.80],RUST=[.74,.36,.10],COAL=[.07,.065,.07];
const K=.075,DARK=[.05,.05,.052],WARDROBE={
 neon:[null,{top:[.42,.43,.48],legs:[.085,.085,.10],shoes:[.55,.55,.58],p:[5,.0085,1,[.46,.48,.54]]},{top:[.30,.045,.11],legs:[.13,.17,.25],shoes:[.55,.55,.58],p:[0,1,0,[0,0,0]]},{top:[.20,.10,.40],legs:[.10,.10,.12],shoes:[.10,.10,.12],p:[5,.0085,1,[.26,.13,.52]]}],
 ibiza:[null,{top:[.12,.24,.42],legs:[.50,.46,.38],shoes:[.55,.52,.46],p:[0,1,0,[0,0,0]]},{top:[.62,.30,.20],legs:[.20,.24,.30],shoes:[.52,.50,.46],p:[3,.12,.5,[.70,.50,.24]]},{top:[.16,.36,.27],legs:[.55,.50,.42],shoes:[.30,.20,.13],p:[0,1,0,[0,0,0]]}],
 percussion:[null,{top:[.42,.10,.13],legs:[.52,.49,.42],p:[0,1,0,[0,0,0]]},{top:[.46,.25,.08],legs:[.16,.22,.32],p:[0,1,0,[0,0,0]]},{top:[.24,.14,.15],legs:[.42,.36,.28],p:[0,1,0,[0,0,0]]}],
 metal:[null,{top:[.20,.035,.03],legs:[K,K,.085],p:[2,.085,.8,[.045,.043,.045]]},{top:[.13,.17,.22],legs:[.06,.06,.065],p:[3,.12,.55,[.24,.29,.35]]},{top:[.17,.17,.165],legs:[.09,.09,.08],shoes:[.13,.09,.06],p:[0,1,0,[0,0,0]]}],
 singer:[{g:['bat',BONE,BLOOD]},{top:[.085,.080,.085],legs:[.06,.055,.06],p:[0,1,0,[0,0,0]],g:['skull',BONE,BLOOD]},{top:[.12,.15,.20],legs:[.055,.055,.06],p:[3,.10,.6,[.25,.30,.37]],g:['ram',BONE,RUST]},{top:[.085,.080,.085],legs:[K,K,.082],p:[0,1,0,[0,0,0]],g:['bolt',BONE,BLOOD]}],
 vocalist:[{g:['hammer',BONE,ICE]},{top:[.10,.10,.105],legs:[.17,.035,.03],p:[0,1,0,[0,0,0]],g:['wolf',BONE,BLOOD]},{top:[.13,.16,.21],legs:[.055,.055,.06],p:[3,.11,.55,[.26,.31,.38]],g:['skull',BONE,BLOOD]},{top:[.36,.35,.33],legs:[K,K,.082],p:[0,1,0,[0,0,0]],g:['bolt',COAL,BLOOD]}],
 guitarist:[{soles:DARK},{top:[.07,.07,.075],legs:[.16,.035,.03],soles:DARK,p:[2,.09,.6,[.20,.035,.03]]},{top:[.14,.18,.24],legs:[.07,.07,.075],shoes:[.17,.11,.07],soles:DARK,p:[3,.13,.5,[.27,.32,.38]],g:['skull',BONE,RUST]},{top:[.10,.10,.10],legs:[.17,.17,.165],soles:DARK,p:[0,1,0,[0,0,0]],g:['sword',BONE,ICE]}],
 bassist:[null,{top:[.16,.025,.035],legs:[K,K,.08],shoes:[.20,.03,.03],p:[0,1,0,[0,0,0]]},{top:[.10,.12,.17],legs:[.13,.17,.23],p:[3,.11,.45,[.20,.24,.32]]},{top:[.20,.20,.20],legs:[.06,.06,.065],p:[0,1,0,[0,0,0]]}],
 drummer:[{g:['bolt',BONE,RUST]},{top:[.06,.058,.06],legs:[.17,.035,.03],p:[0,1,0,[0,0,0]]},{top:[.12,.15,.20],legs:[.06,.06,.065],p:[0,1,0,[0,0,0]],g:['guitars',BONE,RUST]},{top:[.30,.29,.28],legs:[.10,.10,.095],p:[3,.12,.6,[.09,.088,.09]]}]};
/* The band in The Park: the same people a decade earlier, in the days of the synthesiser. Shirts with long sleeves, high waists, short hair with a lift.
 * cut: how much of the hair below the jaw is left, up: how much higher it stands, dye: its colour. Everything else about them (face, build, movement) is unchanged. */
const POPHAIR={singer:{cut:.30,up:1.06,dye:[.74,.58,.30],mane:{root:[.62,.46,.22],tip:[1,.90,.64],bare:1,full:1.08}},vocalist:{short:1,cut:.5,up:1.14,dye:[.10,.065,.045],tash:{length:.03,root:[.07,.045,.03],tip:[.13,.085,.055]},over:'vest',mane:{root:[.05,.034,.026],tip:[.15,.095,.065],bare:1,long:.74,full:.92,curl:1.5,turns:2.3,fringe:0,wide:1.25}},guitarist:{throat:1,short:1,cut:.5,up:1.18,dye:[.56,.38,.18],tash:{length:.030,root:[.26,.15,.065],tip:[.50,.32,.15]},over:'jacket',mane:{root:[.40,.25,.11],tip:[.93,.68,.36],bare:1,long:1.0,full:1.02,curl:.60,fringe:1,veil:1,wide:1.35}},bassist:{cut:.35,up:1.12,dye:[.30,.10,.05],mane:{root:[.20,.055,.03],tip:[.66,.21,.09],bare:1,long:.72,full:1.25,curl:1.9}},drummer:{cut:1,up:1.10,dye:[.06,.05,.045]}};
const WHITE=[.50,.49,.47],CREAM=[.46,.40,.30],POP={
 singer:[{top:WHITE,legs:[.05,.05,.055],shoes:[.55,.54,.52]},{top:[.55,.13,.30],legs:[.60,.59,.56],shoes:[.55,.54,.52]},{top:[.10,.34,.46],legs:[.05,.05,.055],shoes:[.10,.10,.11]},{top:[.62,.46,.10],legs:[.09,.11,.20],shoes:[.55,.54,.52]}],
 vocalist:[{top:WHITE,over:[.19,.29,.46],legs:[.055,.055,.06],shoes:[.05,.05,.055]},{top:[.05,.05,.055],over:[.34,.36,.40],legs:[.09,.13,.24],shoes:[.05,.05,.055]},{top:CREAM,over:[.16,.085,.045],legs:[.09,.13,.24],shoes:[.28,.17,.10]},{top:[.42,.08,.09],over:[.05,.05,.055],legs:[.055,.055,.06],shoes:[.05,.05,.055]}],
 guitarist:[{top:WHITE,over:[.045,.045,.05],legs:[.14,.19,.30],shoes:[.05,.05,.055],soles:DARK,g:['bolt',COAL,[.72,.16,.34]]},{top:[.09,.32,.34],over:CREAM,legs:CREAM,shoes:[.30,.19,.11],soles:DARK},{top:[.05,.05,.055],over:[.34,.13,.36],legs:[.06,.06,.065],shoes:[.48,.47,.45],soles:[.48,.47,.45]},{top:[.05,.05,.055],over:WHITE,legs:WHITE,shoes:[.05,.05,.055],soles:DARK}],
 bassist:[{top:[.20,.23,.18],legs:[.055,.055,.06]},{top:[.10,.36,.34],legs:[.60,.59,.56]},{top:WHITE,legs:[.30,.07,.10]},{top:[.56,.26,.12],legs:[.07,.08,.13]}],
 drummer:[{top:[.20,.23,.18],legs:[.24,.26,.21]},{top:[.56,.40,.10],legs:[.055,.055,.06]},{top:[.12,.20,.42],legs:[.60,.59,.56]},{top:[.05,.05,.055],legs:[.13,.19,.30]}]};
/* Trainers and high socks with two bands, as everybody wore them: [colour of the sock, colour of the bands], one pair for each outfit. */
const SOCKS={singer:[[WHITE,[.72,.16,.34]],[WHITE,[.10,.34,.60]],[[.62,.16,.36],WHITE],[WHITE,[.62,.46,.10]]],bassist:[[WHITE,[.60,.10,.08]],[[.62,.50,.12],WHITE],[WHITE,[.10,.36,.34]],[WHITE,[.56,.26,.12]]],drummer:[[WHITE,[.10,.30,.60]],[WHITE,[.60,.10,.08]],[[.56,.40,.10],WHITE],[WHITE,[.10,.36,.34]]]},TRAINER=[.55,.54,.52];
for(const k in POP)POP[k].forEach((o,i)=>{const s=SOCKS[k]?.[i];o.socks=s?.[0];if(s)Object.assign(o,{shoes:TRAINER,soles:TRAINER});o.p=[0,1,0,s?.[1]||[0,0,0]]});for(const k in SOCKS)POPHAIR[k].socks=1;
/* A slighter build: arms and legs thinner around their bones, a narrower and flatter chest. Joints, height and face stay, so every movement still fits. */
const SLIM={singer:[.90,.95,.97],vocalist:[.72,.86,.92],guitarist:[.68,.84,.90],bassist:[.74,.88,.94],drummer:[.68,.84,.92]};
function slim(g,d,[arm,chest,leg]){const A=g.attributes,P=A.position.array,S=A.surf.array,B=A.skinIndex.array,W=A.skinWeight.array,at=n=>d.bones.find(b=>b.name===n)?.head,cz=at('spine_02')[2];
  const rule=d.bones.map(({name:n,head:h})=>{const s=n.slice(-2),to=n.startsWith('upperarm_')?'lowerarm'+s:n.startsWith('lowerarm_')?'hand'+s:n.startsWith('thigh_')?'calf'+s:n.startsWith('calf_')?'foot'+s:null;
    if(to){const e=at(to),l=Math.hypot(e[0]-h[0],e[1]-h[1],e[2]-h[2]);return {h,x:(e[0]-h[0])/l,y:(e[1]-h[1])/l,z:(e[2]-h[2])/l,k:(/arm_/.test(n)?arm:leg)}}return /^(spine|clavicle)/.test(n)?{k:chest}:null});
  for(let i=0;i<P.length/3;i++){if(S[i*4]>=80&&S[i*4]!==120||S[i*4]===120)continue;const p=i*3,x=P[p],y=P[p+1],z=P[p+2];let X=0,Y=0,Z=0;
    for(let j=0;j<4;j++){const w=W[i*4+j]/255,r=w&&rule[B[i*4+j]];if(!r)continue;if(r.h){const a=x-r.h[0],b=y-r.h[1],c=z-r.h[2],t=a*r.x+b*r.y+c*r.z;X+=w*(r.k-1)*(a-t*r.x);Y+=w*(r.k-1)*(b-t*r.y);Z+=w*(r.k-1)*(c-t*r.z)}else{X+=w*(r.k-1)*.75*x;Z+=w*(r.k-1)*(z-cz)}}
    P[p]+=X;P[p+1]+=Y;P[p+2]+=Z}}
/* One even cloth for shirt and trousers: what was printed or worn into the old ones goes, and the new colour is not stretched out of a nearly black one. */
const PLAIN=200;function plain(g,d){const S=g.attributes.surf.array,T=g.attributes.tone.array,P=g.attributes.position.array,at=n=>d.bones.find(b=>b.name===n).head,neck=at('neck_01')[1],hz=at('head')[2],my=d.mouth[1];
  for(let i=0;i<S.length/4;i++){const y=P[i*3+1];if(S[i*4]>=20&&S[i*4]!==120&&y<neck-.05&&y>neck-.33&&Math.abs(P[i*3])<.17&&P[i*3+2]>0&&S[i*4+2]%8!==1){S[i*4]=40;S[i*4+2]+=1-S[i*4+2]%8}}
  // The shadow a long beard had thrown on the throat.
  const near=i=>S[i*4]<20&&P[i*3+1]<my-.030&&P[i*3+1]>neck-.04&&Math.abs(P[i*3])<.075,mid=[0,0,0];let n=0;for(let i=0;i<S.length/4;i++)if(near(i)&&T[i*4]>70){for(let j=0;j<3;j++)mid[j]+=T[i*4+j];n++}if(n)for(let i=0;i<S.length/4;i++)if(near(i)&&T[i*4]<.62*mid[0]/n)for(let j=0;j<3;j++)T[i*4+j]=mid[j]/n;
  for(let i=0;i<S.length/4;i++){const p=S[i*4+2]%8;if((p===1||p===2||p===6||p===7)&&S[i*4]<80)for(let j=0;j<3;j++)T[i*4+j]=PLAIN}}
function shorten(g,d,{cut,up,dye,short}){const A=g.attributes,P=A.position.array,S=A.surf.array,T=A.tone.array,jaw=d.mouth[1]-.012,top=d.eyes[0][1]+.045,hz=d.bones.find(b=>b.name==='head').head[2],neck=d.bones.find(b=>b.name==='neck_01').head[1];let sum=0,n=0;
  for(let i=0;i<P.length/3;i++)if(S[i*4]===120){sum+=Math.max(T[i*4],T[i*4+1],T[i*4+2]);n++}const mean=sum/(n||1)||1;
  // Long beards, badges and studs go; with short hair also every lock that hangs over the ears. What is left behind the ears is the style of the day.
  const off=i=>{const x=Math.abs(P[i*3]),y=P[i*3+1],z=P[i*3+2];if(S[i*4]===120)return y<jaw+.004&&x<.066&&z>hz+.03||y<jaw-.01&&x<.05&&z>hz-.03||!!short&&y<top-.055&&(z>hz-.045||y<jaw-.035)&&!(z>hz+.055&&x<.06);return S[i*4]>=80&&y<neck-.06&&y>1.02&&x<.17&&z>0},I=g.index.array,keep=[];
  for(let t=0;t<I.length;t+=3)if(!off(I[t])&&!off(I[t+1])&&!off(I[t+2]))keep.push(I[t],I[t+1],I[t+2]);g.setIndex(new THREE.BufferAttribute(Uint16Array.from(keep),1));
  for(let i=0;i<P.length/3;i++){if(S[i*4]!==120)continue;const y=P[i*3+1],face=P[i*3+2]>hz+.055&&y<top-.01&&Math.abs(P[i*3])<.060;if(face)continue;const l=.35+.65*Math.max(T[i*4],T[i*4+1],T[i*4+2])/mean;for(let j=0;j<3;j++)T[i*4+j]=Math.min(255,Math.round(255*dye[j]*l));
    if(short){const x=P[i*3],a=Math.abs(x),back=hz-.105-P[i*3+2];if(a>.082)P[i*3]=Math.sign(x)*(.082+(a-.082)*.22);if(back>0)P[i*3+2]+=back*.75}
    if(y<jaw){const k=clamp((jaw+.05-y)/.10);P[i*3+1]=jaw+(y-jaw)*cut;P[i*3]*=1-.34*k*(1-cut);P[i*3+2]=hz+(P[i*3+2]-hz)*(1-.10*k*(1-cut))}else if(y>top)P[i*3+1]=top+(y-top)*up}}
/* Back-combed: locks that leave the head outward and up before they fall, rough at the ends, with a fringe. Each is a narrow four-sided strand, like those of the beard. */
/* Under a full beard the light model has no skin: a plain throat in the tone of the neck fills the gap. */
function throat(g,d){const A=g.attributes,P=A.position.array,S=A.surf.array,T=A.tone.array,at=n=>d.bones.find(b=>b.name===n).head,nb=d.bones.findIndex(b=>b.name==='neck_01'),hb=d.bones.findIndex(b=>b.name==='head'),y0=at('neck_01')[1]-.062,y1=d.mouth[1]-.028,mid=(y0+y1)/2,c=[0,0,0];let n=0,rx=0,zs=0;
  for(let i=0;i<P.length/3;i++)if(S[i*4]<20&&Math.abs(P[i*3+1]-mid)<.022&&Math.abs(P[i*3])<.10&&T[i*4]>70){for(let j=0;j<3;j++)c[j]+=T[i*4+j];zs+=P[i*3+2];n++}if(!n||d.vertices>25000)return;rx=.054;
  const C=17,R=4,add={},tri=[],cz=zs/n;for(const k in A)add[k]=new A[k].array.constructor(C*R*A[k].itemSize);
  for(let r=0;r<R;r++)for(let k=0;k<C;k++){const i=r*C+k,u=r/(R-1),a=(k/(C-1)-.5)*Math.PI*1.05,x=Math.sin(a)*rx*.93,z=cz+Math.cos(a)*rx*(.80+.10*u),w=Math.round(255*u*.6);add.position.set([x,y0+(y1-y0)*u,z],i*3);add.normal.set([Math.sin(a)*127,-20,Math.cos(a)*120,0].map(Math.round),i*4);add.tone.set([...c.map(v=>Math.round(v/n)),0],i*4);add.surf.set([0,170,0,0],i*4);add.skinIndex.set([nb,hb,0,0],i*4);add.skinWeight.set([255-w,w,0,0],i*4);if(r<R-1&&k<C-1)tri.push(i,i+1,i+C,i+1,i+C+1,i+C)}attach(g,add,tri)}
/* Pale cloth shows every rough spot in the shading that a black shirt hid. */
function clean(g){const S=g.attributes.surf.array;for(let i=0;i<S.length/4;i++)if(S[i*4+2]%8===1){S[i*4+1]=Math.round(150+S[i*4+1]*.41);S[i*4+3]=Math.round(S[i*4+3]*.35)}}
function compact(g,keep){const I=g.index.array,A=g.attributes,n0=A.position.count,no=new Int32Array(n0).fill(-1),out=[];let c=0;for(let t=0;t<I.length;t+=3)if(keep(I[t],I[t+1],I[t+2]))for(let j=0;j<3;j++){const i=I[t+j];if(no[i]<0)no[i]=c++;out.push(no[i])}
  for(const k in A){const a=A[k],z=a.itemSize,all=new a.array.constructor(c*z);for(let i=0;i<n0;i++)if(no[i]>=0)for(let j=0;j<z;j++)all[no[i]*z+j]=a.array[i*z+j];g.setAttribute(k,new THREE.BufferAttribute(all,z,a.normalized))}g.setIndex(new THREE.BufferAttribute(Uint16Array.from(out),1))}
/* bare: the old hair goes altogether and the scalp takes the colour of the roots. long, full, curl: length, width and waves compared with the singer's. */
function mane(g,d,{root,tip,bare=0,long=1,full=1,curl=1,turns=1,fringe:bangs=1,veil=0,wide:thick=1}){
  if(bare){const ey=d.eyes[0][1],hz=d.bones.find(b=>b.name==='head').head[2],X=g.attributes,P=X.position.array,S=X.surf.array,T=X.tone.array,hair=i=>S[i*4]===120&&!(P[i*3+2]>hz+.055&&P[i*3+1]<ey+.032&&Math.abs(P[i*3])<.060);compact(g,(a,b,c)=>!(hair(a)||hair(b)||hair(c)));
    const Y=g.attributes,Q=Y.position.array,U=Y.surf.array,C=Y.tone.array;for(let i=0;i<Q.length/3;i++)if(U[i*4]<20&&(Q[i*3+1]>ey+.066||Q[i*3+2]<hz+.004&&Q[i*3+1]>ey-.045&&Math.abs(Q[i*3])<.082)){U[i*4]=120;U[i*4+1]=120;for(let j=0;j<3;j++)C[i*4+j]=Math.round(255*root[j])}}
  const A=g.attributes,S=A.surf.array,lite=d.vertices<25000,N=lite?330:Math.min(900,Math.floor((65000-A.position.count)/24)-10),R=6,wide=(lite?1.5:1)*thick,[,ey]=d.eyes[0],hz=d.bones.find(b=>b.name==='head').head[2],hb=d.bones.findIndex(b=>b.name==='head'),add={},tri=[],M=N*R*4,C=V(0,ey+.030,hz+.012);
  for(const k in A)add[k]=new A[k].array.constructor(M*A[k].itemSize);
  for(let n=0;n<N;n++){const q=k=>chance(n*3.1+k,k*13.7+2),fringe=!!bangs&&n%(veil?6:9)===0,fall=fringe&&veil&&q(14)<.72;let u=1-1.55*((n+.5)/N),f=n*2.39996,r=Math.sqrt(Math.max(0,1-u*u)),D=V(Math.cos(f)*r,u,Math.sin(f)*r);
    if(fringe)D=V((q(1)-.5)*1.75,.72+.1*q(2),.80).normalize();else if(D.z>.12){if(D.y<.62)D.z=-D.z*.7;else{D.z*=.35;D.x+=(D.x<0?-1:1)*.25}D.normalize()}
    const o=C.clone().add(V(D.x*.074,D.y*.088,D.z*.086)),flat=V(D.x,0,D.z),side=flat.length(),crown=Math.max(0,D.y),len=long*(.20+.13*q(3))*(1-.50*crown*crown),out=flat.multiplyScalar(full*(.075+.075*q(4))).add(V((q(5)-.5)*.065,(.030+.065*q(6))*(.45+.85*crown),(q(7)-.5)*.065)),wave=(q(8)-.5)*.036*curl,turn=q(9)*6.28,w0=.0075*wide*(.6+.8*q(10)),shade=.72+.5*q(11);let prev=o;
    for(let k=0;k<R;k++){const t=k/(R-1),e=1-(1-t)*(1-t);let p;if(fall){/* over one eye and the cheek, on the same side */p=o.clone().add(V((.022+.030*q(4))*t+D.x*.018*t,.014*Math.sin(Math.PI*t)-(.085+.075*q(3))*t*t,.036*e-.006*t*t))}else if(fringe){p=o.clone().add(V(D.x*.020*t,.016*Math.sin(Math.PI*t)-(.060+.022*q(3))*t*t,.030*e-.010*t*t))}else p=o.clone().addScaledVector(out,e).add(V(0,-len*t*t*(.55+.45*side),0));
      p.x+=wave*Math.sin(t*6*turns+turn)*Math.min(1,t*turns)*(fringe?.3:1);p.z+=wave*.7*Math.cos(t*5*turns+turn)*Math.min(1,t*turns)*(fringe?.2:1);
      const T=k?p.clone().sub(prev).normalize():D.clone(),b=D.clone().cross(T);if(b.lengthSq()<.02)b.set(D.z,0,-D.x);if(b.lengthSq()<.001)b.set(1,0,0);b.normalize();const c=T.clone().cross(b).normalize(),w=w0*(fringe?.8:1)*(1-.80*t**1.6)+.0004;
      [[b,1],[c,.22],[b,-1],[c,-.22]].forEach(([v,s],j)=>{const m=(n*R+k)*4+j,x=p.clone().addScaledVector(v,w*s),nn=v.clone().multiplyScalar(Math.sign(s)).addScaledVector(D,.7).normalize(),mix=clamp(t*1.25-.10+.2*(q(12)-.5));add.position.set([x.x,x.y,x.z],m*3);add.normal.set([nn.x*127,nn.y*127,nn.z*127,0].map(Math.round),m*4);
        add.tone.set([...[0,1,2].map(i=>Math.round(255*clamp((root[i]+(tip[i]-root[i])*mix)*shade))),0],m*4);add.surf.set([120,Math.round(255*clamp(.42+.58*t+.1*Math.max(0,D.y))),0,0],m*4);add.skinIndex.set([hb,0,0,0],m*4);add.skinWeight.set([255,0,0,0],m*4);if(k<R-1){const j1=(j+1)%4,h=(n*R+k)*4;tri.push(h+j,h+j1,h+4+j,h+j1,h+4+j1,h+4+j)}});prev=p}}
  attach(g,add,tri)}
/* Long sleeves from the surface of the arm, in the cloth of the shirt. They hide the pictures on the skin too. */
/* A jacket or a waistcoat worn open over the shirt: a second surface over the top, without the strip down the middle. Garment 6. */
function over(g,d,wide){const A=g.attributes,P=A.position.array,S=A.surf.array,B=A.skinIndex.array,at=n=>d.bones.find(b=>b.name===n).head,neck=at('neck_01')[1],arm=Math.abs(at('upperarm_l')[0]);let low=9;for(let i=0;i<P.length/3;i++)if(S[i*4+2]%8===1)low=Math.min(low,P[i*3+1]);
  const ok=i=>{const x=Math.abs(P[i*3]),y=P[i*3+1],z=P[i*3+2];return S[i*4+2]%8===1&&x<(wide?9:arm+.035)&&y>low+.012&&!(z>-.01&&x<.046+.10*clamp((y-low-.10)/.36)*(y>neck-.05?1.25:1))},s=shell(g,{ok,gap:(x,y)=>.011+.008*clamp((low+.16-y)/.16),rounds:[6,5,4],kind:40,part:6,tone:[PLAIN,PLAIN,PLAIN],ao:225});if(g.attributes.position.count+s.add.position.length/3>65000)return;attach(g,s.add,s.tri)}
/* High tube socks pulled up over the trousers, with two bands at the top. Garment 7. */
function socks(g,d){const A=g.attributes,P=A.position.array,S=A.surf.array,top=d.bones.find(b=>b.name==='calf_l').head[1]-.085,ok=i=>{const y=P[i*3+1];return S[i*4+2]%8===2&&y<top&&y>.055},s=shell(g,{ok,gap:(x,y)=>.0065+.004*Math.abs(Math.sin(y*95)),rounds:[3,3,2],kind:40,part:7,tone:[PLAIN,PLAIN,PLAIN],ao:220});if(!s.tri.length||A.position.count+s.add.position.length/3>65000)return;attach(g,s.add,s.tri)}
function sleeves(g,d,cloth=1){const A=g.attributes,P=A.position.array,S=A.surf.array,B=A.skinIndex.array,W=A.skinWeight.array,T=A.tone.array,at=n=>d.bones.find(b=>b.name===n).head,wrist=at('hand_l'),elbow=at('lowerarm_l'),arm=at('upperarm_l'),neck=at('neck_01')[1],len=Math.hypot(wrist[0]-elbow[0],wrist[1]-elbow[1],wrist[2]-elbow[2]),tone=[0,0,0];let n=0,hem=9;
  for(let i=0;i<P.length/3;i++)if(S[i*4+2]%8===1){for(let j=0;j<3;j++)tone[j]+=T[i*4+j];if(!/^(upper|lower)arm/.test(d.bones[B[i*4]].name))hem=Math.min(hem,P[i*3+1]);n++}if(!n)return;
  const ok=i=>{if(S[i*4]>=20)return false;let b=0;for(let k=1;k<4;k++)if(W[i*4+k]>W[i*4+b])b=k;const name=d.bones[B[i*4+b]].name;return name.startsWith('upperarm')||/^(clavicle|spine)/.test(name)&&P[i*3+1]<neck-.012&&!(P[i*3+2]>0&&Math.abs(P[i*3])<(P[i*3+1]-neck+.115)*.62)||name.startsWith('lowerarm')&&((Math.abs(P[i*3])-elbow[0])*(wrist[0]-elbow[0])+(P[i*3+1]-elbow[1])*(wrist[1]-elbow[1])+(P[i*3+2]-elbow[2])*(wrist[2]-elbow[2]))/len<len-.020};
  const s=shell(g,{ok,gap:(x,y)=>{if(y<hem)return .005;const t=clamp((Math.abs(x)-arm[0])/(wrist[0]-arm[0]));return .010+.014*Math.sin(Math.PI*Math.min(1,t*1.02))},rounds:[12,6,4],kind:40,part:cloth,tone:tone.map(v=>Math.round(v/n))}),bare=i=>{if(!ok(i))return false;const x=Math.abs(P[i*3]);return x>arm[0]+.02&&x<wrist[0]-.055};compact(g,(a,b,c)=>!(bare(a)&&bare(b)&&bare(c)));attach(g,s.add,s.tri)}
const OUTFITS=4,dressed=new Set();let longOn=null,topOn=null;let outfit=Math.floor(Math.random()*OUTFITS);
/** Everybody changes into another outfit; n picks one. Called while a song loads, never in front of the audience. */
/** long: true or false decides whether the singer wears trousers instead of the skirt; left out it is drawn by lot, or the skirt when a certain outfit is asked for. */
/** top: which of a DJ's second tops (TOPS), or -1 for the first one; by lot in the same way. */
function restyle(n,long,top){topOn=top===undefined?n===undefined?null:-1:top;longOn=long===undefined?n===undefined?null:false:long;outfit=n===undefined?(outfit+1+Math.floor(Math.random()*(OUTFITS-1)))%OUTFITS:n%OUTFITS;for(const f of dressed)f();return outfit}
/* What the lighting desk does right now; ultra.js feeds it with the same colours as the audience. */
const stageWash={toL:V(),toR:V(),on:false,phase:0,energy:.5,pulse:0,pump:1,live:0,swap:0,left:V(),right:V()};
/** Strength of the two washes and of the white front light at place x (metres), eight beats per look. The three always add up to about the
 * same amount of light, so a face never goes dark. */
function washAt(phase,x=0){const p=Math.max(0,phase),look=Math.floor(p/8)%4,r=.5+.5*Math.cos((p/4+x*.45)*Math.PI);
  const [a,b]=look===0?[.95,.22]:look===1?[.15+.80*r,.95-.80*r]:look===2?[.22,.95]:[.35+.25*r,.35+.25*(1-r)];return {a,b,key:1.0-.36*(a+b)/1.17}}
/* The desk changes gels every sixteen beats and with every new part of the song: left and right lamp, linear light. */
const GELS={neon:[[[.05,.85,1.],[1.,.10,.62]],[[.42,.16,1.],[1.,.52,.10]],[[.06,.95,.62],[.62,.16,1.]]],
  ibiza:[[[1.,.20,.36],[.06,.80,.78]],[[1.,.62,.14],[.72,.20,1.]],[[.10,.62,1.],[1.,.34,.12]]],
  park:[[[1.,.62,.10],[.30,.55,1.]],[[1.,.14,.46],[.10,.72,1.]],[[1.,.70,.22],[1.,.20,.34]],[[.34,.30,1.],[1.,.60,.12]]],
  metal:[[[1.,.12,.05],[.36,.58,1.]],[[.03,.13,1.],[.20,.42,1.]],[[1.,.50,.08],[.80,.04,.10]],[[.30,.46,1.],[1.,.30,.05]]]};
function gels(style,phase,left,right){const G=GELS[style],p=Math.max(0,phase)/16,i=Math.floor(p),k=clamp((p-i-.8)/.2,0,1),m=k*k*(3-2*k),a=G[i%G.length],b=G[(i+1)%G.length];
  for(const [o,j] of [[left,0],[right,1]])o.set(...a[j].map((v,n)=>v+(b[j][n]-v)*m))}
function light(style,colors,ph,e,t,moving){const s=stageWash,dt=s.t===undefined?0:clamp(t-s.t,0,.12);s.t=t;s.on=true;if(!GELS[style]){s.left.set(...colors[0]);s.right.set(...colors[1])}
  // Without music the lights keep drifting slowly; the phase never jumps when it starts or stops.
  const step=moving&&s.ph!==undefined&&ph>=s.ph&&ph-s.ph<1?ph-s.ph:dt*.7;s.ph=moving?ph:undefined;s.phase=(s.phase+step)%3200;s.energy+=((moving?clamp(e):.25)-s.energy)*(dt?1-Math.exp(-dt*3):1);if(GELS[style]){gels(style,s.phase+16*(root.BBUltraNeon?.song?.part||0),s.toL,s.toR);const f=dt?1-Math.exp(-dt*4):1;s.left.lerp(s.toL,f);s.right.lerp(s.toR,f)}s.pulse=moving?accent(ph):0;
  // The lamps over the stage swell on every beat and dim or open with the song (ultra-neon.js); the light on the performers does the same, a little softer.
  s.live+=((moving?1:0)-s.live)*(dt?1-Math.exp(-dt*4):1);s.pump=1+s.live*((.36+.27*s.energy)*(s.pulse-.58)+.30*(clamp(root.BBUltraNeon?.rig?.gain??1,.5,1.4)-1));s.swap+=((Math.floor(s.phase/32)%2)-s.swap)*(1-Math.exp(-dt*1.2))}
function create(id,light,{hideBelow=0,look:era=null}={}){
  const pop=era==='pop'&&!!POP[id],coated=!!COATED[id]&&!pop;
  let face=null,gone=false;
  const d=root.BBUltraPerformers?.[id];if(!d)throw Error('Ultra performer missing: '+id);
  const bones=d.bones.map(b=>{const o=new THREE.Bone();o.name=b.name;return o}),by={};
  d.bones.forEach((b,i)=>{by[b.name]=bones[i];const p=b.parent<0?[0,0,0]:d.bones[b.parent].head;bones[i].position.set(b.head[0]-p[0],b.head[1]-p[1],b.head[2]-p[2]);if(b.parent>=0)bones[b.parent].add(bones[i])});
  for(const s of 'lr'){const o=new THREE.Bone();o.name='wrist_'+s;o.position.copy(by['hand_'+s].position);by['lowerarm_'+s].add(o);bones.push(by[o.name]=o)}
  const sew=key=>{const long=key===true,g=decode(d);if(typeof key==='string')swapTop(g,d,root.BBUltraWear[id],key);if(pop){const H=POPHAIR[id];plain(g,d);slim(g,d,SLIM[id]);if(H.tash)beard(g,d,{...H.tash,only:2});shorten(g,d,H);sleeves(g,d,H.over==='jacket'?6:1);if(H.socks)socks(g,d);if(H.over)over(g,d,H.over==='jacket');if(H.throat)throat(g,d);if(H.mane)mane(g,d,H.mane)}else if(BEARDED[id])beard(g,d,BEARDED[id]);if(coated)coat(g,d,COATED[id]);shadeFromAbove(g,d);if(pop)clean(g);markFolds(g,d);if(SKIRTED[id]&&!long)skirt(g,d,SKIRTED[id]);tintSkin(g,d);wrists(g,d,{l:d.bones.length,r:d.bones.length+1});oral(g,d);lashes(g,d);if(hideBelow){const P=g.attributes.position.array,I=g.index.array,out=[];for(let i=0;i<I.length;i+=3)if(Math.max(P[I[i]*3+1],P[I[i+1]*3+1],P[I[i+2]*3+1])>hideBelow)out.push(I[i],I[i+1],I[i+2]);g.setIndex(new THREE.BufferAttribute(Uint16Array.from(out),1))}return g},lot=()=>{const T=root.BBUltraWear?.[id]&&TOPS[id];second=null;if(T){const i=topOn??(Math.random()<T.share?Math.floor(Math.random()*T.list.length):-1);second=T.list[i]||null;if(second)return second.cut}return !!TROUSERS[id]&&(pop||(longOn??Math.random()<TROUSERS[id].share))};let second=null;
  let long=lot(),g=sew(long);const m=material(light,coated,pop,id==='singer'),u=m.uniforms;if(d.detail)m.uniforms.detail.value.set(d.detail.bandY,d.detail.arm,...d.detail.zip);
  const mesh=new THREE.SkinnedMesh(g,m),group=new THREE.Group();mesh.name='ultra-performer-'+id;mesh.frustumCulled=false;mesh.add(bones[0]);group.add(mesh);
  let lists=[g.index];const eye=V(),size=new THREE.Vector2();let detail=0;
  mesh.onBeforeRender=(r,scene,cam)=>{const t=r.getRenderTarget(),h=t?t.height:r.getDrawingBufferSize(size).y,e=mesh.matrixWorld.elements,far=-eye.set(e[12],e[13],e[14]).applyMatrix4(cam.matrixWorldInverse).z,unit=Math.hypot(e[4],e[5],e[6]);
    const metres=far>0?2*far/(h*cam.projectionMatrix.elements[5]*unit):0,k=fitting(metres,detail);detail=k;g.setIndex(lists[k]||=coarser(g0,CELLS[k],d.eyes[0]))};
  let g0={attributes:g.attributes,index:g.index};mesh.userData.full=g.index;
  // The other cut is sewn the first time it is worn, while a song loads, and then kept.
  const cuts={[long]:{g,lists,g0}};function cut(to){if(to===long)return;long=to;const c=cuts[to]||=(g=>({g,lists:[g.index],g0:{attributes:g.attributes,index:g.index}}))(sew(to));({g,lists,g0}=c);mesh.geometry=g;mesh.userData.full=g0.index;detail=0;g.setIndex(g0.index)}
  mesh.updateMatrixWorld(true);mesh.bind(new THREE.Skeleton(bones));
  const head=n=>V(...d.bones.find(b=>b.name===n).head),info={};for(const b of d.bones)info[b.name]={head:V(...b.head),dir:V(...b.tail).sub(V(...b.head))};
  const q=new THREE.Quaternion(),q2=new THREE.Quaternion(),m4=new THREE.Matrix4(),a=V(),b=V(),c=V(),e=V();
  // All posing is relative to the bind pose, whose bone axes are the model axes.
  const angles=new THREE.Euler();function turn(name,x=0,y=0,z=0){by[name].quaternion.setFromEuler(angles.set(x,y,z,'YXZ'))}
  function worldQ(o,out){out.identity();for(let p=o;p&&p!==mesh;p=p.parent)out.premultiply(p.quaternion);return out}
  function local(o,out){out.set(0,0,0);for(let p=o;p&&p!==mesh;p=p.parent)out.applyQuaternion(p.quaternion).add(p.position);return out}
  const base={};for(const s of 'lr'){const U=info['upperarm_'+s],F=info['lowerarm_'+s];base[s]={u:info['lowerarm_'+s].head.clone().sub(U.head),f:info['hand_'+s].head.clone().sub(F.head)};
    // Hand frame in the bind pose: along the fingers, and out of the back of the hand.
    const h=info['hand_'+s].head,mid=info['middle_01_'+s].head,ix=info['index_01_'+s].head,pk=info['pinky_01_'+s].head,x=mid.clone().sub(h).normalize(),y=ix.clone().sub(pk);let n=y.clone().cross(x).normalize();if(s==='r')n.negate();
    if(n.y<0)n.negate();base[s].x=x;base[s].n=n.addScaledVector(x,-n.dot(x)).normalize()}
  const bx=V(),bn=V(),bz=V(),frame=new THREE.Quaternion();
  const basis=(x,n)=>{bx.copy(x).normalize();bn.copy(n).addScaledVector(bx,-n.dot(bx)).normalize();return frame.setFromRotationMatrix(m4.makeBasis(bx,bn,bz.copy(bx).cross(bn)))};
  for(const s of 'lr'){const B=base[s];B.inv=basis(B.x,B.n).clone().invert();B.axis=B.x.clone().cross(B.n).normalize().negate();B.un=B.u.clone().normalize();B.fn=B.f.clone().normalize()}
  /** Place a wrist at target (model space). pole = where the elbow points; dir/back = finger direction and back of the hand. */
  const armFrame=new THREE.Quaternion(),swingQ=new THREE.Quaternion(),q3=V(),forearm=V(),turnFrom=new THREE.Quaternion(),sings=id==='singer'||id==='vocalist';let tickT=0;
  function reach(s,target,pole,dir,back){
    const recovery=me.catchUp;
    if(recovery&&recovery.mix<1)target=recovery.aim.copy(recovery[s]).sub(group.position).lerp(target,ease(recovery.mix));
    const U=by['upperarm_'+s],F=by['lowerarm_'+s],H=by['hand_'+s],B=base[s],l1=B.u.length(),l2=B.f.length();
    const S=local(U,a),to=b.copy(target).sub(S),short=Math.max(0,to.length()-(l1+l2)*.985),dist=clamp(to.length(),Math.abs(l1-l2)+.01,(l1+l2)*.985);to.normalize();
    const cos=clamp((l1*l1+dist*dist-l2*l2)/(2*l1*dist),-1,1),bend=c.copy(pole).normalize();bend.addScaledVector(to,-bend.dot(to));
    // An arm that points where its elbow should go has no clear bend: then the elbow stays on the side it was.
    {const o=B.bend||=bend.clone(),k=Math.max(0,.60-bend.length());o.addScaledVector(to,-o.dot(to));if(k&&o.lengthSq()>1e-6)bend.addScaledVector(o.normalize(),k);bend.normalize();
      // And it never swings round faster than a shoulder turns.
      if(o.lengthSq()>1e-6&&tickT>0){o.addScaledVector(to,-o.dot(to)).normalize();const an=Math.atan2(q3.copy(o).cross(bend).dot(to),o.dot(bend)),most=5.5*tickT;if(Math.abs(an)>most)bend.copy(o).applyAxisAngle(to,Math.sign(an)*most)}o.copy(bend)}
    const elbow=e.copy(to).multiplyScalar(l1*cos).addScaledVector(bend,l1*Math.sqrt(1-cos*cos)),fore=forearm.copy(to).multiplyScalar(dist).sub(elbow);
    const pq=q.copy(worldQ(U.parent,armFrame)).invert();
    U.quaternion.setFromUnitVectors(B.un,elbow.normalize().applyQuaternion(pq));
    // Near a backwards reach the shortest swing can flip about the upper arm.
    // Transport the last orientation onto the new axis, limiting only the twist.
    armFrame.multiply(U.quaternion);
    if(B.upper&&tickT>0){
      const diff=swingQ.copy(armFrame).invert().multiply(B.upper),v=B.un;
      const t=diff.x*v.x+diff.y*v.y+diff.z*v.z;
      if(Math.abs(t)>Math.abs(diff.w)*Math.tan(4*tickT)){
        diff.set(v.x*t,v.y*t,v.z*t,diff.w).normalize();
        const angle=2*Math.acos(Math.min(1,Math.abs(diff.w)));
        diff.slerp(q.identity(),8*tickT/angle);
        U.quaternion.multiply(diff);armFrame.multiply(diff)
      }
    }
    (B.upper||=new THREE.Quaternion()).copy(armFrame);
    const uq=q.copy(armFrame).invert();F.quaternion.setFromUnitVectors(B.fn,bend.copy(fore).normalize().applyQuaternion(uq));
    // Split the forearm roll between forearm and wrist so the sleeve twists like a real arm instead of pinching.
    const want=basis(dir,back).multiply(B.inv);
    // A wrist bends some seventy degrees. On the way between two poses the hand waits for the arm instead of folding further.
    {const D=to.copy(dir).normalize(),f=fore.normalize(),an=Math.acos(clamp(D.dot(f),-1,1)),most=sings?1.01:1.16;const x=bend.copy(D).cross(f),o=B.fold||=x.clone();x.addScaledVector(o,Math.max(0,.6-x.length()));if(x.lengthSq()>1e-6)o.copy(x).normalize();if(an>most){if(x.lengthSq()>1e-6)want.premultiply(q2.setFromAxisAngle(x.normalize(),an-most-.095*Math.tanh((an-most)/.36)))}}
    // Match small turns exactly. Ease into a wider turn, then brake as the remaining arc shrinks.
    if(B.was&&tickT>0){
      const an=B.was.angleTo(want),limit=(id==='drummer'?9.6:sings?9.8:id==='bassist'?12:10.35)*tickT;
      if(an>.62*limit){
        const arc=limit*(.62+.38*Math.tanh((an/limit-.62)/.38));
        want.copy(turnFrom.copy(B.was).slerp(want,arc/an))
      }
    }
    (B.was||=new THREE.Quaternion()).copy(want);
    const rel=q.copy(armFrame.multiply(F.quaternion)).invert().multiply(want),ax=B.fn,spin=rel.x*ax.x+rel.y*ax.y+rel.z*ax.z;
    const tw=q2.set(ax.x*spin,ax.y*spin,ax.z*spin,rel.w).normalize();
    const sleeve=turnFrom.identity().slerp(tw,.6);
    if(B.sleeve&&tickT>0){
      const prev=q.copy(armFrame).invert().multiply(B.sleeve),a=prev.x*ax.x+prev.y*ax.y+prev.z*ax.z;
      prev.set(ax.x*a,ax.y*a,ax.z*a,prev.w).normalize();
      const arc=prev.angleTo(sleeve),limit=8.8*tickT;
      if(arc>limit)sleeve.copy(prev.slerp(sleeve,limit/arc))
    }
    F.quaternion.multiply(sleeve);
    const solved=(B.sleeve||=new THREE.Quaternion()).copy(armFrame).multiply(sleeve);
    H.quaternion.copy(solved).invert().multiply(want);by['wrist_'+s].quaternion.identity().slerp(H.quaternion,.5);return short; // metres the arm is too short by
  }
  /** Stand on a spot: ankle at target (model space), the foot turned by yaw and tipped by pitch. The knee bends as much as it has to. */
  const legs={};for(const s of 'lr'){const T=info['thigh_'+s].head,C=info['calf_'+s].head,F=info['foot_'+s].head;legs[s]={u:C.clone().sub(T),f:F.clone().sub(C)};legs[s].l1=legs[s].u.length();legs[s].l2=legs[s].f.length();legs[s].un=legs[s].u.clone().normalize();legs[s].fn=legs[s].f.clone().normalize()}
  const legY=new THREE.Quaternion(),legBack=new THREE.Quaternion(),legTo=V(),poleK=V(),kneeK=V();
  function plant(s,target,yaw=0,pitch=0){
    const T=by['thigh_'+s],C=by['calf_'+s],F=by['foot_'+s],{l1,l2,un,fn}=legs[s],full=(l1+l2)*.998,to=legTo.copy(target).sub(local(T,a)),dist=clamp(to.length(),.2,full);to.normalize();
    const Y=legY.setFromAxisAngle(e.set(0,1,0),yaw),back=legBack.copy(Y).invert(),cos=clamp((l1*l1+dist*dist-l2*l2)/(2*l1*dist),-1,1),bend=poleK.set(s==='l'?.22:-.22,0,1).applyQuaternion(Y);bend.addScaledVector(to,-bend.dot(to)).normalize();
    const knee=kneeK.copy(to).multiplyScalar(l1*cos).addScaledVector(bend,l1*Math.sqrt(1-cos*cos)),shin=to.multiplyScalar(dist).sub(knee).normalize();
    T.quaternion.setFromUnitVectors(un,knee.normalize().applyQuaternion(back)).premultiply(Y).premultiply(worldQ(T.parent,q).invert());
    C.quaternion.setFromUnitVectors(fn,shin.applyQuaternion(back)).premultiply(Y).premultiply(worldQ(C.parent,q).invert());
    F.quaternion.setFromAxisAngle(e.set(1,0,0),pitch).premultiply(Y).premultiply(worldQ(F.parent,q).invert())}
  /** Where a fingertip sits relative to the wrist, in the hand's bind frame, for the curl set last. */
  function tip(s,f='index',out=V()){const Q=q2.identity();out.set(0,0,0);for(let j=1;j<4;j++){const o=by[f+'_0'+j+'_'+s];out.add(c.copy(o.position).applyQuaternion(Q));Q.multiply(o.quaternion)}return out.add(c.copy(info[f+'_03_'+s].dir).applyQuaternion(Q))}
  /** Turns that offset into model space for a hand held along dir with its back toward back. */
  const held=(s,o,dir,back)=>o.applyQuaternion(basis(dir,back).multiply(base[s].inv));
  /* Hair: one damped pendulum per head. It hangs partly toward the floor, partly with the head, and lags every nod, sway and turn. */
  const H0=info.head.head,hairS=g.attributes.surf.array,hairP=g.attributes.position.array,crown=d.eyes[0][1]+.03;let hairLow=crown;for(let i=0;i<g.attributes.position.count;i++)if(hairS[i*4]===120&&hairP[i*3+1]<hairLow)hairLow=hairP[i*3+1];
  const hairLen=crown-hairLow,hairAmount=clamp((hairLen-.06)/.05),hang={x:V(),v:V(),yaw:0,yv:0,t:null};m.uniforms.hair.value.set(crown,hairLow,H0.z,hairAmount);
  // up: how much of a jump the hair does not feel, in metres.
  /* Clothes: the hem is another pendulum, stiffer and shorter, hung from the hips. */
  const low=n=>{let y=9;for(let i=0;i<hairS.length/4;i++)if(hairS[i*4]===40&&hairS[i*4+2]%8===n)y=Math.min(y,hairP[i*3+1]);return y},tail=low(1),frill=low(5),cloth={x:V(),v:V(),yaw:0,yv:0,t:null},cQ=new THREE.Quaternion(),cP=V();m.uniforms.hemAt.value.set(tail+.20,tail,frill<9?frill+(coated?.62:.27):1,frill<9?frill:0);
  // Relative motion of a damped mass driven by the chest, with no free-running beat.
  // Solve the decay analytically so pauses don't add an impulse. All vectors are reused.
  const inertia=u.carry?{last:V(),speed:V(),x:V(),v:V(),step:0,ready:false}:null;
  function followBody(dt,up){
    const j=inertia,out=u.carry.value;
    if(j.ready&&dt===0)return;
    const Q=worldQ(by.spine_03,cQ),P=a.set(0,.12,.105).applyQuaternion(Q).add(local(by.spine_03,cP)).add(group.position);
    P.y-=up;
    if(me.cut||!j.ready||dt<=0||dt>.15||P.distanceToSquared(j.last)>.16||calmMotion?.matches){
      j.ready=true;j.last.copy(P);j.speed.set(0,0,0);j.x.set(0,0,0);j.v.set(0,0,0);j.step=0;out.set(0,0,0,0);return
    }
    const speed=b.copy(P).sub(j.last).multiplyScalar(1/dt),decay=Math.exp(-18*dt),cs=Math.cos(23*dt)*decay,sn=Math.sin(23*dt)*decay/23;
    j.last.copy(P);j.v.addScaledVector(j.speed,.18).addScaledVector(speed,-.18);j.speed.copy(speed);
    c.copy(j.x);j.x.multiplyScalar(cs+18*sn).addScaledVector(j.v,sn);
    j.v.multiplyScalar(cs-18*sn).addScaledVector(c,-853*sn);
    const lag=c.copy(j.x).applyQuaternion(Q.invert());
    const stride=e.copy(by.calf_l.position).applyQuaternion(by.thigh_l.quaternion).z-e.copy(by.calf_r.position).applyQuaternion(by.thigh_r.quaternion).z;
    j.step+=(.015*Math.tanh(5*stride)-j.step)*(1-Math.exp(-13*dt));
    out.set(.002*Math.tanh(lag.x/.005),.005*Math.tanh(lag.y/.005),.002*Math.tanh(lag.z/.005),j.step)
  }
  // Sample the motion of the attachment through the interval. A slow frame
  // must not pull the entire hem straight to its last sample.
  const path=V();cloth.anchor=V();hang.anchor=V();
  function trail(s,to,yaw,dt,k,twist,loss){
    const n=Math.ceil(dt*120),h=dt/n,f=Math.exp(-loss*h);
    for(let i=0;i<n;i++){
      const u=(i+.5)/n;
      path.copy(s.anchor).lerp(to,u).sub(s.x);
      s.v.addScaledVector(path,k*h).multiplyScalar(f);s.x.addScaledVector(s.v,h);
      s.yv=(s.yv+(s.heading+(yaw-s.heading)*u-s.yaw)*twist*h)*f;s.yaw+=s.yv*h
    }
  }
  function drape(t,up){const Q=worldQ(by.pelvis,cQ),P=local(by.pelvis,cP).add(group.position);P.y-=up;const fw=e.set(0,0,1).applyQuaternion(Q),yaw=Math.atan2(fw.x,fw.z),dt=cloth.t===null?0:t-cloth.t;cloth.t=t;
    if(me.cut||!(dt>0&&dt<.16)||cloth.x.distanceTo(P)>1){if(dt!==0||cloth.x.lengthSq()===0){cloth.x.copy(P);cloth.v.set(0,0,0);cloth.yaw=yaw;cloth.yv=0}}
    else trail(cloth,P,yaw,dt,210,190,11);
    cloth.anchor.copy(P);cloth.heading=yaw;
    const o=b.copy(cloth.x).sub(P).multiplyScalar(1.6).applyQuaternion(Q.invert()),l=o.length(),far=coated?.11:.045;if(l>0)o.multiplyScalar(far*Math.tanh(l/far)/l);m.uniforms.hem.value.set(o.x,o.y,o.z,clamp((cloth.yaw-yaw)*1.4,-.30,.30));
    if(inertia)followBody(dt,up)}
  function flow(t,up=0,loose=0){drape(t,up);if(!hairAmount)return;const Q=worldQ(by.head,q),P=local(by.head,a).add(group.position);P.y-=up;const rest=b.set(0,-hairLen,0).applyQuaternion(Q),goal=c.set(0,-hairLen,0).lerp(rest,.5-.32*loose).setLength(hairLen).add(P),fw=e.set(0,0,1).applyQuaternion(Q),yaw=Math.atan2(fw.x,fw.z);
    const dt=hang.t===null?0:t-hang.t;hang.t=t;if(me.cut||!(dt>0&&dt<.16)||hang.x.distanceTo(goal)>1){if(dt!==0||hang.x.lengthSq()===0){hang.x.copy(goal);hang.v.set(0,0,0);hang.yaw=yaw;hang.yv=0}}
    else trail(hang,goal,yaw,dt,150,130,10);
    hang.anchor.copy(goal);hang.heading=yaw;
    const o=c.copy(hang.x).sub(P).sub(rest).applyQuaternion(Q.invert()),max=Math.min(.235,hairLen*(.55+.35*loose)),l=o.length();if(l>0)o.multiplyScalar(max*Math.tanh(l/max)/l);m.uniforms.flow.value.set(o.x,o.y,o.z,clamp(hang.yaw-yaw,-.6,.6))}
  const fingers=['index','middle','ring','pinky'];
  /** curl 0 = flat, 1 = fist; per finger. The curl axis lies across the palm. */
  /* The flat hand of a clap. At rest the fingers bend and the thumb stands out from the palm; here every joint is turned so that the fingers lie
   * straight in the plane of the palm, close together, and the thumb along its edge. */
  const level={};function flatHand(s){if(level[s])return level[s];const B=base[s],at=n=>info[n+'_'+s].head,X=B.x.clone().normalize(),N=B.n.clone().addScaledVector(X,-B.n.dot(X)).normalize(),edge=at('index_01').clone().sub(at('pinky_01'));edge.addScaledVector(X,-edge.dot(X)).addScaledVector(N,-edge.dot(N)).normalize();const out=level[s]={};
    for(const f of [...fingers,'thumb']){const p=[1,2,3].map(j=>at(f+'_0'+j)),v1=p[1].clone().sub(p[0]).normalize(),v2=p[2].clone().sub(p[1]).normalize(),v3=v2.clone().multiplyScalar(1.8).addScaledVector(v1,-.8).normalize(),want=f==='thumb'?X.clone().multiplyScalar(.80).addScaledVector(edge,.60).addScaledVector(N,.10).normalize():v1.clone().addScaledVector(N,-v1.dot(N)).normalize().lerp(X,.55).normalize(),A=new THREE.Quaternion();
      [v1,v2,v3].forEach((v,i)=>{const r=new THREE.Quaternion().setFromUnitVectors(v,want.clone().applyQuaternion(A.clone().invert()));out[f+'_0'+(i+1)]=r;A.multiply(r)})}
    return out}
  // Resolve the fixed finger chains once per rig.
  for(const s of 'lr')base[s].digits=[...fingers,'thumb'].flatMap(f=>[1,2,3].map(j=>by[f+'_0'+j+'_'+s]));
  function hand(s,curl,thumb=.3,spread=0,flat=0){
    const B=base[s],axis=B.axis;
    const digits=B.digits,many=Array.isArray(curl);
    for(let i=0;i<4;i++){
      const k=many?curl[i]:curl,j=i*3,first=digits[j].quaternion.setFromAxisAngle(axis,k*1.05);
      if(spread)first.premultiply(q2.setFromAxisAngle(B.n,spread*(1.5-i)*.12*(s==='l'?1:-1)));
      digits[j+1].quaternion.setFromAxisAngle(axis,k*1.35);digits[j+2].quaternion.setFromAxisAngle(axis,k*.85)
    }
    digits[12].quaternion.setFromAxisAngle(axis,thumb*.35);
    digits[14].quaternion.copy(digits[13].quaternion.setFromAxisAngle(axis,thumb*.65));
    if(flat>0){const F=flatHand(s);for(const n in F)by[n+'_'+s].quaternion.slerp(F[n],Math.min(1,flat))}
  }
  /** Tells the shader where the forearms and the instrument are (its object, or nothing), in the world. */
  const inv=new THREE.Matrix4();function occlude(prop){const U=m.uniforms,E=mesh.matrixWorld;['lowerarm_l','hand_l','lowerarm_r','hand_r'].forEach((n,i)=>local(by[n],U.limbs.value[i]).applyMatrix4(E));U.held.value=prop?1:0;if(prop)U.prop.value.copy(inv.copy(prop.matrixWorld).invert())}
  let ready=Promise.resolve();
  if(d.paint){const u=m.uniforms;u.iris.value.setRGB(...d.iris);let far=0;const P=g.attributes.position.array,M=g.attributes.surf.array;for(let i=0;i<d.vertices;i++)if(M[i*4]===160){const l=Math.hypot(P[i*3]-d.eyes[0][0],P[i*3+1]-d.eyes[0][1],P[i*3+2]-d.eyes[0][2]);if(l<.0185)far=Math.max(far,l)}if(far)u.eyeR.value=far;
    // The picture arrives a moment after the body; until then the simple colours of the mesh are shown.
    if(typeof Image!=='undefined')ready=facePicture(d).then(im=>{if(gone)return;const x=face=new THREE.Texture(im);x.flipY=false;x.anisotropy=2;x.needsUpdate=true;u.paint.value=x;u.paintAt.value.set(d.paint.y,d.paint.r,1)}).catch(e=>console.warn('Face picture unavailable',id))}
  if(pop)m.uniforms.sockTop.value=d.bones.find(b=>b.name==='calf_l').head[1]-.085;const dress=()=>{const o=second||(pop?POP:WARDROBE)[id]?.[outfit],U=m.uniforms;['top','legs','shoes','soles'].forEach((k,i)=>{const to=k==='legs'&&long===true&&!pop?TROUSERS[id].dye:o?.[k],from=pop&&i<2?[PLAIN/255,PLAIN/255,PLAIN/255]:d.wear?.[i];U.dye.value[i+1].set(...(to&&from?to.map((v,j)=>v/Math.max(.01,from[j])):[1,1,1]))});if(pop)U.dye.value[7].set(...(o?.socks||WHITE).map(v=>v*255/PLAIN));if(pop)U.dye.value[6].set(...(o?.over||o?.top||[1,1,1]).map(v=>v*255/PLAIN));const p=o?.p;U.pattern.value.set(p?p[0]:0,p?p[1]:1,p?p[2]:0,0);if(p)U.patternCol.value.set(...p[3]);
    // A print sits on the breastbone, between the collar and the ribs; lower and smaller on the singer's tank top, clear of the neckline.
    const G=o?.g,sheet=G&&printSheet(),ch=info.spine_03.head,nk=info.neck_01.head;U.print.value=sheet||null;const low=id==='singer'?.072:0;U.printAt.value.set(nk.y-(.200+low)*nk.y/1.45,low?.118:.150,ch.z+.02,sheet?PRINTS.indexOf(G[0]):-1);if(G){U.inkA.value.set(...G[1]);U.inkB.value.set(...G[2])}};
  if(COMPLEXION[id])m.uniforms.complexion.value.set(...COMPLEXION[id]);
  if(TORN[id]&&!pop){const T=g.attributes.tone.array,M=g.attributes.surf.array,P=g.attributes.position.array,own=[0,0,0,0],U=m.uniforms;for(let i=0;i<d.vertices;i++)if(M[i*4]<20&&Math.abs(P[i*3])>.25&&T[i*4]-T[i*4+1]>=18){for(let k=0;k<3;k++)own[k]+=T[i*4+k];own[3]++}
    TORN[id].forEach(([q,x,y,w,h],i)=>{const K=info['calf_'+q].head;U.rips.value[i].set(K.x+x,K.y+y,w,h)});U.ripSkin.value.set(...own.slice(0,3).map(v=>v/(own[3]||1)/255),info.calf_l.head.z-.01)}
  const change=()=>{if(TROUSERS[id]||TOPS[id])cut(lot());dress()};dress();dressed.add(change);
  info.mouth=d.mouth;m.uniforms.mouthAt.value.set(...d.mouth);m.uniforms.faceScale.value=d.face.scale;m.uniforms.eyeL.value.set(...d.eyes[0]);if(['neon','singer','bassist','percussion'].includes(id))m.uniforms.lowLash.value=.012;
  const mood={grit:0,sing:0,smirk:0,smile:0,brow:0,frown:0,blink:0,jaw:0,gx:0,gy:0},seed=[...id].reduce((a,c)=>a*31+c.charCodeAt(0)|0,7);const gentle=['neon','ibiza','percussion'].includes(id);const C=CHARACTER[id]||CHARACTER.ibiza,pre={},worn={},lips=[0,0,0,0],want=[0,0,0,0];let cheered=null,happyAt=-99,blinkDeep=1,again=0,sawX=0,sawY=0,headWas=null,warm=0,wide=0;let faceT=null,nextBlink=1,blinkAt=-9,nextLook=0,look=[0,0],nextTic=1,tic='',ticAt=-9;const rnd=k=>{const v=Math.sin(k*12.9898+seed)*43758.5453;return v-Math.floor(v)};
  /* The stage light on this performer. Everyone shares the programme but stands in another place, so the colours pass from one to the next. */
  const lit={a:0,b:0,k:1,A:V(),B:V(),da:V(),db:V()};
  function relight(t,dt){const s=stageWash;if(!s.on)return;const x=mesh.matrixWorld.elements[12]/(Math.hypot(mesh.matrixWorld.elements[0],mesh.matrixWorld.elements[2])||1),w=washAt(s.phase,x),k=dt?1-Math.exp(-dt*1.5):1,p=.86+.14*s.pulse,g=.82+.18*s.energy;
    lit.a+=(w.a*g-lit.a)*k;lit.b+=(w.b*g-lit.b)*k;lit.k+=(w.key-lit.k)*k;const c=s.swap;u.washA.value.copy(s.left).lerp(s.right,c).multiplyScalar(lit.a*p*2.1);u.washB.value.copy(s.right).lerp(s.left,c).multiplyScalar(lit.b*p*2.1);u.keyGain.value=lit.k;
    // In the dark parts of the show only who stands in the middle keeps the searchlight; the others are shapes against the haze.
    const N=root.BBUltraNeon,up=N?.shared.uRoom.value??1,mid=Math.max(0,1-Math.abs(x)/1.1)*(N?.rig.spot||0);u.pump.value=s.pump*Math.max(.12+.88*up,Math.min(1,mid*1.1));
    u.washDirA.value.set(-.80+.35*Math.sin(s.phase*.39+x),.30+.22*Math.sin(s.phase*.21),.55).normalize();u.washDirB.value.set(.80+.35*Math.sin(s.phase*.33+x*.8),.30+.22*Math.cos(s.phase*.25),.55).normalize()}
  /** Facial expression: w is what the action asks for. Every muscle has its own time, tires of the extreme, and is stronger on one side. Blinks, glances and passing moods run
   *  on their own clock. w.lips = [wide, pursed, upper lip, pressed] and jaw follow directly (singing). */
  function express(t,w){// Schedule from the first visible frame, even when a performer joins mid-song.
    if(faceT===null||t<faceT||t-faceT>1){
      blinkAt=ticAt=t-10;nextBlink=t+.55+2.6*rnd(19);nextTic=t+1.3+3*rnd(31);nextLook=t;again=0;headWas=null;warm=0;
    }
    const first=faceT===null,dt=first?0:clamp(t-faceT,0,.12);faceT=t;tickT=dt;relight(t,dt);warm+=dt;
    // Small things nobody plans: half a smile, lips pressed together, a thought. Gladness stays longest and takes the brows along.
    if(t>nextTic||t<nextTic-12){nextTic=t+2.4+4*rnd(t+11);tic=C.tics[Math.floor(rnd(t+13)*C.tics.length)];ticAt=t}
    // The crowd cheers, and they are glad of it; the one busy with something hard only afterwards.
    const c=root.BBUltraNeon?.song?.cheer||0;if(cheered!==null&&c===cheered+1||happyAt>t)happyAt=t+.25*rnd(t+43);cheered=c;
    const joy=clamp((t-happyAt)/.25)*clamp((happyAt+3.2-t)/1.4)*(1-.6*clamp(w.grit||0))*(1-clamp((w.sing||0)*4));
    const tq=(t-ticAt)/(tic==='smile'||tic==='laugh'?2.3:1.4),tw=tq<1?Math.pow(Math.sin(Math.PI*Math.max(0,tq)),tic==='smile'||tic==='laugh'?1.2:2):0,busy=clamp((w.jaw||0)*4+(w.sing||0)*3),passing=n=>(n==='smile'?(gentle?.32:.62)*joy:n==='brow'?.22*joy:0)+(tic==='laugh'?tw*(1-busy)*({smile:.72,brow:.28}[n]||0):n===tic?tw*(n==='frown'?gentle?.13:.40:n==='smile'?.34:.42):n==='brow'&&tic==='smile'?tw*.16:0);
    for(const n in MUSCLE){const T=MUSCLE[n],calm=Math.max(0,1-3*(w[n]||0)),gain=n==='blink'?1:gentle&&n==='smile'?1:n==='smile'?1.45:1.5;let to=Math.min(n==='smile'?C.most:1.15,(w[n]||0)*gain+(C.rest[n]||0)*(1-.6*clamp((w.grit||0)+(w.sing||0)+(n==='smile'?(w.frown||0)*2:0)))*(.4+.6*calm)+passing(n));
      // Nobody holds an extreme: after two or three seconds it has sunk to two thirds.
      const tired=worn[n]||0;worn[n]=tired+(clamp((mood[n]-.35)*2.4)-tired)*(1-Math.exp(-dt/(mood[n]>.35?1.9:1.2)));if(n!=='blink')to*=1-.30*tired;
      if(first){pre[n]=mood[n]=to}else{const k=1-Math.exp(-dt/(to>pre[n]?T[0]:T[1]*.6));pre[n]+=(to-pre[n])*k;mood[n]+=(pre[n]-mood[n])*(1-Math.exp(-dt/(pre[n]>mood[n]?T[0]:T[1])))}}
    for(const n of ['jaw','sing']){const to=(w[n]||0)+(n==='jaw'&&tic==='laugh'&&!sings?(1-busy)*tw*(.075+.045*Math.sin(t*27)):0);mood[n]+=(to-mood[n])*(first?1:1-Math.exp(-dt*(to>mood[n]?30:17)))}
    // Lips: what is sung, or what passes by. A small smile keeps them together, a big one shows the teeth.
    for(let j=0;j<4;j++)want[j]=w.lips?w.lips[j]*clamp(busy*1.3):0;if(tic==='press')want[3]+=.75*tw*(1-busy);if(tic==='purse')want[1]+=.50*tw*(1-busy);if(tic==='bite'){want[3]+=.45*tw*(1-busy);want[2]+=.12*tw}
    want[3]+=(1-busy)*(1-clamp((mood.smile-.40)/.16))*clamp(mood.smile*3)*.75;want[0]+=.25*clamp(mood.smile*1.4)*(1-busy);want[2]+=.35*mood.grit;
    for(let j=0;j<4;j++)lips[j]+=(want[j]-lips[j])*(first?1:1-Math.exp(-dt*26));
    // Where the eyes rest. They jump there at once, then stay with the smallest drift; one glance leads to the next.
    if(t>nextLook||t<nextLook-9){nextLook=t+(rnd(t+17)<.28?.28:.8)+2.6*rnd(t+3)*rnd(t+23);look=[(rnd(t+5)-.5)*.36,(rnd(t+7)-.5)*.15]}
    const g=1-Math.exp(-dt*36),wander=1-.86*clamp(w.focus??(w.gy<-.05?.75:0)),toX=(w.gx||0)+look[0]*wander,toY=(w.gy||0)+look[1]*wander;
    // The head nods, the eyes stay on what they look at.
    let hx=0,hy=0;const hq=by.head.rotation,nq=by.neck_01?.rotation,px=hq.x+(nq?nq.x:0),py=hq.y+(nq?nq.y:0);if(headWas&&dt){headWas[0]+=(px-headWas[0])*(1-Math.exp(-dt/.30));headWas[1]+=(py-headWas[1])*(1-Math.exp(-dt/.30))}else if(!headWas)headWas=[px,py];hx=clamp(-(py-headWas[1])*.7,-.14,.14);hy=clamp((px-headWas[0])*.7,-.10,.10);
    mood.gx+=(clamp(toX,-.38,.38)-mood.gx)*g;mood.gy+=(clamp(toY,-.38,.24)-mood.gy)*g;
    // A blink hides a long jump of the eyes; otherwise it comes when it comes, later when the work is hard, now and then twice or only half.
    const jump=first?0:Math.abs(toX-sawX)+Math.abs(toY-sawY);sawX=toX;sawY=toY;
    const start=deep=>{blinkAt=t;blinkDeep=deep;nextBlink=t+60/C.blinks*(.35+1.3*rnd(t))*(1+.35*(w.focus||0))};
    if(again&&t>=again){again=0;start(.92)}else if(t>nextBlink||t<blinkAt||jump>.24&&t-blinkAt>1.1&&rnd(t+29)>.45){const q=rnd(t+41);start(q<.14&&t-blinkAt<9?.55:1);if(q>.86)again=t+.36}
    const lid=blinkAt_(t-blinkAt)*blinkDeep,live=1+.06*Math.sin(t*.9+seed%7)+.05*Math.sin(t*2.3+seed%5);
    /* The upper lid rides on the eyeball: it sinks as the eyes look down, without the squeeze of a blink, and goes up with them and with raised brows. */
    const open=.34*clamp((mood.brow-.62)/.5)*(1-clamp(mood.smile*2))+.45*Math.max(0,mood.gy)+(tic==='wide'?.30*tw:0);wide+=(open-wide)*(first?1:1-Math.exp(-dt*14));
    const rest=clamp(-mood.gy*1.15,0,.42)+.10*mood.smile,u=m.uniforms;u.face.value.set(mood.smile*live,Math.max(lid,mood.blink+(1-mood.blink)*lid,rest+lid*(1-rest)),mood.brow*(1+.10*Math.sin(t*1.3)),mood.frown*live);
    u.jaw.value=mood.jaw-(gentle?.10*Math.min(mood.smile,.6)*Math.max(0,1-mood.jaw*8-mood.sing*4):0); // a quiet smile keeps the lips together
    u.face2.value.set(mood.grit*live,mood.sing,mood.smirk);u.gaze.value.set(clamp(mood.gx+hx,-.42,.42)+.004*Math.sin(t*5.1+seed%3),clamp(mood.gy+hy,-.42,.28)+.003*Math.sin(t*4.3));
    u.lips.value.set(lips[0],lips[1],lips[2],lips[3]);const lean=C.side*C.uneven;u.skew.value.set(lean*(1+.3*Math.sin(t*.37)),lean*1.2*Math.sin(t*.23+seed%4),lean*.35,lean*1.5);
    u.agape.value=wide*(1-lid);u.pupil.value=.165+.022*Math.sin(t*.31+seed%6)+.02*clamp(mood.smile);u.sweat.value=C.heat*(.35+.65*clamp(warm/80));u.years.value=C.years}
  const me={id,era:pop?'pop':null,ready,group,mesh,material:m,bones:by,info,turn,reach,plant,legs,hand,tip,held,flow,occlude,hairAmount,local,worldQ,express,mood,height:d.height,triangles:d.triangles,setGlow(v){m.uniforms.beat.value=v},dispose(){gone=true;dressed.delete(change);face?.dispose();for(const c of Object.values(cuts))c.g.dispose();m.dispose();mesh.skeleton.dispose?.()}};change.who=me;return me;
}
/* Accent on the beat, 1 exactly on it. The last third of the beat gathers for the next one, so that nothing
 * goes from still to full in a single picture (visible as a jerk when the venue runs at 25-30 Hz). */
const RISE=.38;function accent(ph,decay=3.4){const f=ph-Math.floor(ph),low=Math.exp(-(1-RISE)*decay);return f<1-RISE?Math.exp(-f*decay):low+(1-low)*(.5-.5*Math.cos(Math.PI*(f-1+RISE)/RISE))}
/* How a body gets from one thing to the next. Nothing starts or stops in a single picture: speed always builds up and dies away.
 * soft: a value drawn to its goal, no overshoot. travel: 0 to 1 in T seconds, speeding up and then braking, also when it is turned back half way.
 * aim: a hand turning toward a direction (fingers dir, back of the hand back) the way a wrist does. blend: between two such directions along the
 * shortest turn, never through nothing. */
function soft(o,key,to,W,dt){const v=o._v||={};if(!dt)return o[key];const x=o[key]-to,A=(v[key]||0)+W*x,q=Math.exp(-W*dt);v[key]=((v[key]||0)-W*A*dt)*q;return o[key]=to+(x+A*dt)*q}
function travel(o,to,T,dt){for(let n=Math.max(1,Math.ceil(dt*120)),h=dt/n,i=0;i<n&&h>0;i++){const a=4/(T*T),left=to-o.x,want=Math.sign(left)*Math.sqrt(2*a*Math.abs(left))*.985,step=a*h*1.02;o.v+=clamp(want-o.v,-step*(Math.abs(want)<Math.abs(o.v)?2.2:1),step*(Math.abs(want)<Math.abs(o.v)?2.2:1));o.x=clamp(o.x+o.v*h);if(Math.abs(to-o.x)<.0012&&Math.abs(o.v)<.25||(o.x===0||o.x===1)&&o.v*(o.x-.5)>0){if(Math.abs(to-o.x)<.0012)o.x=to;o.v=0}}return o.x}
/* The big overhead clap, once every other beat (2 and 4). The palms strike on the beat and stay together for a moment; then the arms sink past the
 * forehead, swing out wide, rise at the sides and slam together. Each row: where in the round, the wrist of the left hand from the middle of
 * the clap (sideways, up, forward), the way the fingers point, the back of the hand, how curled the fingers are. */
/* Half the distance between the wrists when the palms meet: hands differ. */
const PALMS={singer:-.046,vocalist:-.026,guitarist:.032,bassist:.025,percussion:.025,neon:.024,ibiza:.029,metal:.031},palmOf=d=>PALMS[d.id]||.072,HOLD=.17,CLAP=[[0,0,0,0,-.06,.99,.12,.99,.06,0,.06],[HOLD,.004,-.030,.012,-.06,.99,.12,.99,.06,0,.06],[.30,.15,-.150,.130,-.62,.62,.30,.62,.70,-.30,.26],[.43,.40,-.310,.110,.35,.45,.60,.35,.80,-.50,.30],[.57,.57,-.350,.020,.86,.10,.36,.10,.86,-.50,.24],[.70,.56,-.150,-.030,.66,.70,.18,.45,.25,-.86,.16],[.83,.40,.040,-.030,.26,.95,.05,.74,.10,-.66,.10],[.93,.17,.045,-.010,.04,.99,.06,.95,.05,-.20,.06],[1,0,0,0,-.06,.99,.12,.99,.06,0,.06]],SLAM=[-3.05,-.56,.12];
const PATH=CLAP.map((r,i)=>r.slice(1,4).map((x,j)=>i<2?0:i===CLAP.length-1?SLAM[j]:(CLAP[i+1][j+1]-CLAP[i-1][j+1])/(CLAP[i+1][0]-CLAP[i-1][0])));
/* s: 1 left, -1 right. tempo: beats a second; in fast songs the round is smaller. lead: beats ahead for the turn of the hand, for hands that turn with a delay. */
// The shoulder gathers while the wrist is still hanging back. End every arc with
// a finite approach speed, then a short stop and compression without crossing palms.
const calmMotion=root.matchMedia?.('(prefers-reduced-motion: reduce)');
function clapWeight(ph,d){
  if(calmMotion?.matches)return .18;
  const n=Math.floor((ph-1)*.5),seed=d?.clapSeed||1;
  return clamp(.14+.44*(d?.drive??.7)+.21*chance(n,seed)+.16*chance(Math.floor(n/2),seed+3)+(n%2===0?.12:0))
}
function arc(i,j,f,l){
  const h=f*f*(3-2*f);
  return CLAP[i][j+1]*(1-h)+CLAP[i+1][j+1]*h+l*f*(1-f)*((1-f)*PATH[i][j]-f*PATH[i+1][j])
}
function clapping(ph,s=1,tempo=2,lead=0,d){
  const v=(ph-1)*.5,u=v-Math.floor(v),heavy=clapWeight(ph,d),k=clamp(2.35/tempo,.62,1),open=ease((u-HOLD)/.20),
    // A slight handedness during opening only. Both palms return to the
    // original trajectory before the final approach and through the hold.
    spread=calmMotion?.matches?0:ease((u-HOLD)/.23)*(1-ease((u-.59)/.24)),
    bias=spread*((d?.clapSeed||1)%3<1?-1:1)*(.51+.49*heavy),
    t=u+s*.013*bias-.036*heavy*ease((u-.52)/.29)*(1-ease((u-.82)/.18)),size=k*(1-(1-heavy)*.55*open),
    sag=.047*heavy*ease((u-.56)/.17)*(1-ease((u-.73)/.18)),spring=u<HOLD?.010*Math.sin(u/HOLD*Math.PI)*heavy:0;
  let i=0;while(i<CLAP.length-2&&t>=CLAP[i+1][0])i++;
  const l=CLAP[i+1][0]-CLAP[i][0],f=(t-CLAP[i][0])/l,
    x=Math.max(0,arc(i,0,f,l))*size,y=arc(i,1,f,l)*size-sag-spring,z=arc(i,2,f,l)*size+.016*heavy*Math.sin(Math.PI*u)**2;
  const h=t+lead*.5-Math.floor(t+lead*.5);
  i=0;while(i<CLAP.length-2&&h>=CLAP[i+1][0])i++;
  const A=CLAP[i],B=CLAP[i+1],g=ease((h-A[0])/(B[0]-A[0])),a=1-g,
    flick=(.10+.15*(1-heavy))*ease((h-.69)/.17)*(1-ease((h-.86)/.14));
  return {o:V(s*x+.020*bias,y+s*.019*bias,z-s*.013*bias),d:V(s*(A[4]*a+B[4]*g+flick),A[5]*a+B[5]*g,A[6]*a+B[6]*g),b:V(s*(A[7]*a+B[7]*g),A[8]*a+B[8]*g,A[9]*a+B[9]*g),curl:A[10]*a+B[10]*g,flat:1-ease((Math.min(h,1-h+HOLD)-HOLD-.04)/.30),u}
}
/* The winding arm goes round three times in two beats; in very fast songs once a beat. It is decided while the arm is down. */
function winding(d,up,ph,fixed){
  if(!up||!d.spin)d.spin=(d.tempo||2)<2.6?1.5:1;
  if(ph===undefined)return d.spin*Math.PI*2;
  const x=ph*(fixed||d.spin),n=Math.floor(x),u=x-n,h=Math.sin(Math.PI*u)**2,
    r=chance(n,(d.clapSeed||1)+36),k=calmMotion?.matches?.3:1;
  d.radius=1+h*(.20*r-.16)*k;
  // Slow against gravity, accelerate on the downward half. Zero phase error at a full turn.
  return Math.PI*2*x-(.15+.19*r)*h*k
}
const aimM=new THREE.Matrix4();function facing(d,b,out=new THREE.Quaternion()){const X=d.clone().normalize(),N=b.clone().addScaledVector(X,-b.dot(X)).normalize();return out.setFromRotationMatrix(aimM.makeBasis(X,N,X.clone().cross(N)))}
const unfold=(q,d,b)=>{d.set(1,0,0).applyQuaternion(q);b.set(0,1,0).applyQuaternion(q)};
function blend(d,b,d2,b2,w){if(w<=0)return;const q=facing(d,b);q.slerp(facing(d2,b2),clamp(w));unfold(q,d,b)}
function aim(o,d,b,W,dt){const to=facing(d,b);if(!o.q||!dt){if(!o.q){o.q=to;o.w=V()}return o}
  const e=o.q.clone().multiply(to.clone().invert());if(e.w<0)e.set(-e.x,-e.y,-e.z,-e.w);const s=Math.sqrt(Math.max(0,1-e.w*e.w)),an=2*Math.atan2(s,e.w),x=V(e.x,e.y,e.z).multiplyScalar(s>1e-6?an/s:2);if(an>2.85&&o.x&&x.dot(o.x)<0)x.multiplyScalar((an-2*Math.PI)/an); // half way round it goes on the way it began
  o.x=x.clone();const A=o.w.clone().addScaledVector(x,W),k=Math.exp(-W*dt);
  o.w.addScaledVector(A,-W*dt).multiplyScalar(k);x.addScaledVector(A,dt).multiplyScalar(k);const l=x.length();o.q.copy(l>1e-7?new THREE.Quaternion().setFromAxisAngle(x.divideScalar(l),l):new THREE.Quaternion()).multiply(to).normalize();return o}
/* Jumping is up to gravity, not to the tempo: fast off the floor, slower toward the top, faster and faster down. A flight lasts about a third of a
 * second and the height follows from it (g T^2/8). The song only says when: the shoes meet the floor on the beat. What is left of a slow beat is spent
 * on the floor: the knees take the landing, the body comes up a little, and bends deeper for the next push. beat: seconds. Returns the height
 * (below nothing: how far the knees give) and whether a jump may begin or end now. */
const G=9.81;function hop(ph,beat=.5){const T=Math.min(.37,.64*beat),v=G*T/2,rest=beat-T-.17,a=rest>0?.085:(beat-T)/2,push=a+.035*clamp((rest-.05)/.15),hold=Math.max(0,beat-T-a-push),phase=(ph-Math.floor(ph))*beat,x=phase<a?phase+beat-a:phase-a,D=2*a*v/Math.PI,E=2*push*v/Math.PI;
  // The arms are thrown up with the push, are highest just before the top, and come down with the landing.
  const w=Math.min(beat,.60),q=x-hold-push-T*.46,u0=clamp(Math.abs(q-beat*Math.round(q/beat))/(w/2)),pump=1-ease(u0);
  if(x>=beat-a)return {y:-D*Math.sin(Math.max(0,x-(beat-a))/a*Math.PI/2),u:1,free:true,pump};
  if(x<hold){const u=x/hold;return {y:-(D+(E-D)*ease(u))+.75*D*clamp(hold/.30)**2*Math.sin(Math.PI*u)**2,u:0,free:true,pump}}
  if(x<hold+push)return {y:-E*Math.cos((x-hold)/push*Math.PI/2),u:0,free:hold===0&&x<.03,pump};
  const t=x-hold-push;return {y:v*t-G*t*t/2,u:t/T,free:false,pump}}
/* Three jumps: jump winds one arm round, hop is on the spot with both fists thrown up, skip the same from side to side with the feet together. */
const JUMPS=['jump','hop','skip'],LOT=[...JUMPS],anyJump=(ph,salt=19)=>LOT[Math.floor(chance(Math.floor(ph),salt)*LOT.length)];
/* Jumps begin and end on the floor: nobody is lifted or let down in the air, not even when the song stops there. o.x: how much of the jump the body
 * does. side: metres to each side when the jump goes from side to side, feet together; the last one always leads home. o.shift: where the
 * feet are sideways, o.near: how close together. Both change in the air only. */
function leaps(o,want,ph,beat,dt,side=0){
  if(!o.from){o.from=[0,0];o.to=[0,0]}
  if(o.ph===undefined||ph<o.ph-.01||ph-o.ph>1.5){
    // Scrubbing across a skip must not move both shoes to the home marks in one frame.
    if(o.ph!==undefined&&(o.lastY>0||o.near||o.shift)){
      o.recover=.20;o.oldX=o.shift;o.oldN=o.near;o.oldY=Math.max(0,o.lastY);o.oldPump=o.pump
    }
    o.on=o.fly=false;o.x=o.extra=o.shift=o.near=0;if(o._v)o._v.x=0;
    o.from[0]=o.from[1]=o.to[0]=o.to[1]=0
  }
  else if(o.on&&Math.abs(ph-o.ph)<1e-7)o.extra+=dt/beat;else if(!o.on)o.extra=0;
  o.ph=ph;
  if(o.recover>0){
    o.recover=Math.max(0,o.recover-dt);
    const u=o.recover/.20,s=ease(u);
    o.shift=o.oldX*s;o.near=o.oldN*s;o.pump=o.oldPump*s;
    return o.lastY=o.oldY*s+.016*Math.sin(Math.PI*u)**2
  }
  const h=hop(ph+o.extra,beat);
  if(h.free){if(o.fly){o.from[0]=o.to[0];o.from[1]=o.to[1];o.fly=false}if(dt)o.on=want||o.from[1]>0}
  if(!h.free&&h.y>1e-8&&o.on&&!o.fly){o.fly=true;o.to[0]=want&&side?(o.from[0]>0?-side:side):0;o.to[1]=want&&side?1:0}
  const u=o.fly?h.u*(.58+.42*h.u*(3-2*h.u)):0;o.shift=o.from[0]+(o.to[0]-o.from[0])*u;o.near=o.from[1]+(o.to[1]-o.from[1])*u;o.pump=h.pump;
  soft(o,'x',o.on?1:0,24*(o.rate||1),dt);if(o.x<.002&&!o.on)o.x=0;return o.lastY=(h.y>0?(o.on?1:0):o.x)*h.y*(calmMotion?.matches?.36:1)}
/* A head weighs five kilos on a soft neck. Its weight follows the body on a spring: the chin sinks when the body is thrown up or lands, lifts on the way
 * down, and swings out a little afterwards; the same to the sides and round. x, y: where the body is, metres; yaw: where it turns.
 * Gives radians on top of the pose: p nods down, r tips to the side, y turns. */
const hangs=(v,most)=>most*Math.tanh(v/most);
// Nominal mass (kg), relative drive. A heavier build takes longer to move through the same distance.
const BUILD={singer:[64,.99],vocalist:[89,1.03],guitarist:[76,1.08],bassist:[93,.95],drummer:[84,1.14],
  synth:[70,1.05],percussion:[78,1.11],neon:[61,1.04],ibiza:[74,.97],metal:[88,1.06]};
function headWeight(d){
  const [mass,strength]=BUILD[d?.era==='pop'&&d.id==='guitarist'?'synth':d?.id]||BUILD.guitarist,
    rate=Math.sqrt(76*strength/mass),o={p:0,r:0,y:0,back:0,chest:0,push:0,bend:0,arm:0,wrist:0,sink:0,rate},
    W=19*rate,Z=.74;
  let init=false,X=0,Y=0,A=0,F=0,vx=0,vy=0,va=0,vf=0,
    dx=0,dy=0,da=0,df=0,ux=0,uy=0,ua=0,uf=0;
  if(d)d.weight=o;
  function follow(x,y,yaw,dt,z=0,reset=false){
    if(!init||reset||dt>.15){
      X=x;Y=y;A=yaw;F=z;init=true;
      vx=vy=va=vf=dx=dy=da=df=ux=uy=ua=uf=0;
      o.back=o.chest=o.push=o.bend=o.arm=o.wrist=o.sink=o.p=o.r=o.y=0;return o
    }
    if(!(dt>0))return o;
    // Relative displacement of a mass on an accelerating base. Limit isolated impulses from IK.
    const nx=(x-X)/dt,ny=(y-Y)/dt,na=(yaw-A)/dt,nf=(z-F)/dt,
      ax=clamp((nx-vx)/dt,-8,8),ay=clamp(ny-vy,-1.5,1.5)/dt,
      aa=clamp((na-va)/dt,-14,14),af=clamp((nf-vf)/dt,-5,5);
    X=x;Y=y;A=yaw;F=z;vx=nx;vy=ny;va=na;vf=nf;
    const gain=calmMotion?.matches?.25:1,n=Math.ceil(dt*180),h=dt/n,k=W*W,c=2*Z*W;
    for(let i=0;i<n;i++){
      ux+=(ax-k*dx-c*ux)*h;dx+=ux*h;
      uf+=(af-k*df-c*uf)*h;df+=uf*h;
      uy+=(ay-100*dy-12.4*uy)*h;dy+=uy*h;
      ua+=(aa-169*da-18*ua)*h;da+=ua*h;
      // The rib cage follows the lumbar spine, the hand trails the elbow.
      o.back=clamp(dx*2.7,-.073,.073)*gain;
      o.push=clamp(-df*3.1+dy*.40,-.073,.073)*gain;
      o.chest+=(o.back-o.chest)*h*24;o.bend+=(o.push-o.bend)*h*24;
      o.arm+=(o.chest-o.arm)*h*23;o.wrist+=(o.arm-o.wrist)*h*19;
      o.sink+=(o.bend-o.sink)*h*17;
      o.r+=(o.chest*.84-o.r)*h*17
    }
    o.p=hangs(dy*2.25,.18)*gain+o.bend*.35;o.y=hangs(-da*.73,.13)*gain;return o
  }
  return follow
}
/* Small human moments, chosen by the song itself (BBUltraNeon.song measures it): hands together over the head in a quiet passage, headphones put
 * right, a hand through the hair, a look at a band mate; the lift after a quiet passage always wins. A moment starts on a two-bar border, so it
 * is on the beat, and some passages bring the whole band together. Nothing measured (menus, tests): no moments, the plans run as before. */
const MOMENTS={dj:{quiet:['adjust','clap','adjust','point'],loud:['point','jump','adjust'],cheer:'point',all:.62,few:.20},singer:{quiet:['horns','clap','fist','ahead','hair','bang','cheer'],loud:['jump','horns','ahead','hair'],all:.8,few:.15},guitarist:{quiet:['clap','hair','point','clap','look'],loud:['look','horns','point','hair'],cheer:'horns',all:.55,few:.24},bassist:{quiet:['clap','look','point','hair'],loud:['horns','look','point'],cheer:'horns',all:.45,few:.22},drummer:{quiet:['click','click','aim'],loud:['aim'],cheer:'aim',all:.40,few:.08},percussion:{quiet:['clap','clap','hair'],loud:['clap'],cheer:'clap',all:.6,few:.10}},BRIEF={adjust:6,hair:4,horns:4,aim:4,point:6,ahead:6};
const chance=(a,b)=>{const x=Math.sin(a*12.9898+b*78.233)*43758.5453;return x-Math.floor(x)};
function moments(role,song=()=>root.BBUltraNeon?.song){
  const R=MOMENTS[role],salt=Object.keys(MOMENTS).indexOf(role)+1;let block=null,now=null,calm=false,last=null,cheer=null,until=-1;
  let rising=false,wind=false,previous=-1;
  return (ph,moving,actor)=>{const s=song();if(!moving||!s?.live){now=null;block=null;rising=false;return null}
    const tempo=actor?.tempo||2,pace=actor?.weight?.rate||1;
    const seek=ph<previous-.01||ph-previous>1.5;previous=ph;
    if(seek){block=null;rising=false;until=-1}
    // A queued drop or the next vocal can leave too little time for a complete excursion.
    const next=s.next>0?s.next:Infinity,voice=role==='singer'?root.BBVocals?.stage:null,
      room=voice&&!voice.mic?Math.min(next,voice.left??Infinity):next;
    if(!s.rise)rising=false;
    // Fifty more in a row: the stage salutes the player. A lost streak is met with nothing at all.
    const c=s.cheer||0;if(cheer!==null&&c===cheer+1&&R.cheer&&Math.min(5/tempo,room)>=1.40/pace)until=ph+5;cheer=c;
    if(s.rise){
      if(!rising){
        const left=s.since>=0&&s.since<3?3-s.since:3;
        wind=role!=='guitarist'||Math.min(4/tempo,left)>=1.46/pace;
        rising=true
      }
      now=null;return wind?'rise':null
    }if(ph<until&&until-ph<=5)return R.cheer;
    // The song climbs toward a drop that is already known: hands on the filters, the singer brings the hands of the audience together.
    if(s.build>0){now=null;block=null;return role==='dj'?'eq':role==='singer'&&s.build>.25?'clap':null}
    const b=Math.floor(Math.max(0,ph)/8);
    if(b!==block){block=b;calm=s.quiet;const key=s.seed*7+b;now=null;
      if(b>0){const together=calm&&role!=='drummer'&&chance(key,.5)<.34,list=calm?R.quiet:s.loud?R.loud:null;
        if(together)now='clap';else if(list&&chance(key,salt)<(calm?R.all:R.few)){now=list[Math.floor(chance(key,salt+20)*list.length)];if(now===last)now=list[(list.indexOf(now)+1)%list.length]}}
      // Preserve scheduled claps and musical strokes. Skip the optional pose as a unit.
      if(now&&now!=='clap'&&now!=='look'){
        const available=Math.min(room,((BRIEF[now]||8)-(ph-b*8))/tempo);
        const need=now==='jump'?1.65:now==='hair'||now==='click'?1.55:1.36;
        if(available<need/pace)now=null
      }
      if(now)last=now}
    // The song came back without a clear lift: hands return to the instrument within the moment.
    if(now&&calm&&s.loud)now=null;
    return now&&ph-b*8<(BRIEF[now]||8)?now:null};
}
/* Each DJ feels the music in an own way, as the band does (MANNER in ultra-band.js): beats behind it, weight of each beat of the bar, beats on one leg. */
const STYLE={neon:{seed:.23,late:.04,beats:[1,.62,.90,.74],pace:8,hip:1,breath:1.45},ibiza:{seed:.58,late:.09,beats:[.80,1,.80,1],pace:6,hip:1.25,breath:1.25},metal:{seed:.86,late:-.02,beats:[1,.85,1,.85],pace:10,hip:.75,breath:1.65}};
const felt=(ph,B)=>{const n=Math.floor(ph),at=j=>B[((j%4)+4)%4];return accent(ph)*(at(n)+(at(n+1)-at(n))*ease(clamp((ph-n-.45)/.30)))};
// Visual phrasing only. Alternate short attacks with held vowels, using the
// existing voice gate. Blend across beats and keep the result seekable.
/* Who they are in the face. rest: the face they have when nothing happens. side: the half that is stronger (-1 or 1), uneven: by how much. blinks a minute at ease,
 * most: how wide the smile may get, tics: what passes over the face by itself, years: how deep the folds go, pupil and sweat as drawn. */
const CHARACTER=Object.freeze({
  singer:{rest:{smirk:.16,brow:.06,frown:.05},side:1,uneven:.16,blinks:13,most:.92,tics:['smirk','smile','brow','bite','smile','laugh'],years:.12,heat:.55},
  vocalist:{rest:{frown:.16,blink:.06},side:-1,uneven:.10,blinks:8,most:.80,tics:['wide','frown','brow','smirk'],years:.40,heat:.5},
  guitarist:{rest:{smile:.20,brow:.05},side:-1,uneven:.12,blinks:17,most:.95,tics:['smile','brow','smile','press','purse','laugh'],years:.62,heat:.7},
  bassist:{rest:{smirk:.14,blink:.14},side:1,uneven:.20,blinks:11,most:.90,tics:['smirk','press','smile','brow','laugh'],years:.25,heat:.5},
  drummer:{rest:{smile:.08,frown:.08},side:1,uneven:.12,blinks:15,most:.95,tics:['press','smile','bite','purse','smile','laugh'],years:.72,heat:1},
  synth:{rest:{smile:.16},side:-1,uneven:.12,blinks:16,most:.90,tics:['smile','brow','press','smile','laugh'],years:.4,heat:.5},
  neon:{rest:{smile:.07,brow:.05},side:1,uneven:.15,blinks:14,most:.42,tics:['brow','smirk','smile','press','smile'],years:.05,heat:.35},
  ibiza:{rest:{smile:.12,brow:.06},side:-1,uneven:.12,blinks:16,most:.42,tics:['smile','brow','smile','purse'],years:.34,heat:.6},
  percussion:{rest:{smile:.14,brow:.05},side:1,uneven:.10,blinks:18,most:.42,tics:['smile','brow','smile','smirk'],years:.05,heat:.55},
  metal:{rest:{frown:.14},side:-1,uneven:.16,blinks:10,most:.80,tics:['frown','smirk','brow','press','smile'],years:.58,heat:.7}});
/* Muscles do not all take the same time: brows jump, a smile grows, and everything lets go slower than it came. Seconds up, seconds down. */
const MUSCLE={brow:[.055,.20],frown:[.075,.26],blink:[.09,.20],grit:[.055,.20],smirk:[.12,.32],smile:[.12,.34]};
/* A blink: shut in 80 ms, shut for 35 and open again in 190, the last part slowly. */
const BLINK={shut:.08,stay:.035,open:.19},blinkAt_=b=>b<0?0:b<BLINK.shut?ease(b/BLINK.shut):(b-=BLINK.shut)<BLINK.stay?1:(b-=BLINK.stay)<BLINK.open?(1-b/BLINK.open)**1.7:0;
/* The shapes of the mouth while it sings: [wide, pursed, upper lip raised, pressed, how far the jaw opens]. */
const VISEME={a:[.25,0,.35,0,1],e:[.75,0,.45,0,.62],i:[1,0,.50,0,.38],o:[0,.62,.15,0,.78],u:[0,1,0,0,.36],m:[0,.10,0,1,0],f:[.25,0,.55,.35,.12],l:[.35,0,.35,0,.48],s:[.60,0,.45,0,.14]};
const SOUND={a:'a',ä:'e',e:'e',i:'i',y:'u',o:'o',å:'o',u:'u',ö:'u',m:'m',b:'m',p:'m',f:'f',v:'f',w:'u',l:'l',t:'l',d:'l',n:'l',r:'l'};
/** What the mouth does u (0..1) through a word, Swedish or English, by simple rules of spelling. A vowel lasts three times as long as a consonant. */
function viseme(word,u){
  const t=String(word||'').toLowerCase().replace(/igh/g,'aj').replace(/ou|ow/g,'ao').replace(/ee|ea/g,'i').replace(/oo/g,'u').replace(/th/g,'l').replace(/([^aeiouyåäö])e$/,'$1').normalize('NFC').replace(/[^a-zåäö]/g,'');if(!t)return VISEME.a;
  const list=[];for(const c of t){const k=SOUND[c]||'s';if(list.length&&list[list.length-1][0]===k)list[list.length-1][1]+=.5;else list.push([k,'aeiou'.includes(k)?3:1])}
  let all=0;for(const x of list)all+=x[1];let at=clamp(u)*all,i=0;while(i<list.length-1&&at>list[i][1])at-=list[i++][1];
  const a=VISEME[list[i][0]],b=VISEME[list[Math.min(i+1,list.length-1)][0]],k=ease(clamp((at/list[i][1]-.6)/.4));return a.map((x,j)=>x+(b[j]-x)*k);
}
const VOWELS=['a','e','o','a','i','u','e','a'];
/** The same place in a song has the same mouth. Between some of the syllables the lips meet, as for m, b and p. */
function vowel(ph,word=root.BBVocals?.stage){
  if(word?.word&&word.wordAt!==undefined)return viseme(word.word,word.wordAt);
  const n=Math.floor(ph*2),u=ph*2-n,a=VISEME[VOWELS[Math.floor(chance(n,61)*8)]],b=VISEME[VOWELS[Math.floor(chance(n+1,61)*8)]],k=ease(clamp((u-.62)/.38)),shut=chance(n+1,67)>.60?Math.max(0,1-Math.abs(u-.90)/.10):0;
  return a.map((x,j)=>j===3?shut:(x+(b[j]-x)*k)*(1-.9*shut));
}
function articulation(ph,energy){
  const n=Math.floor(ph),u=ph-n,shape=chance(n,37),next=chance(n+1,37);
  const a=.09+.26*shape,b=.09+.26*next;
  const peak=.54+.29*chance(n,91),split=.40+.18*chance(n,52);
  if(shape>.66)return a+(b-a)*ease(u)+(peak-(a+b)*.5)*Math.sin(Math.PI*u);
  const x=u<split?u/split:(u-split)/(1-split);
  const floor=a+(b-a)*ease(u);
  return floor+(peak-floor)*Math.sin(Math.PI*x)*(u<split?1:.42+.53*shape)*(.84+.16*clamp(energy));
}
function djAct(d,gear){
  const M=STYLE[d.id]||STYLE.neon,I=M.seed*9;
  const heavy=headWeight(d),rate=d.weight.rate,moment=moments('dj'),tall=d.height/1.80,stance=d.info.foot_l.head,sole=V(),hold=[0,0,0,0];
  const finger=d.info.middle_01_r.head.clone().sub(d.info.hand_r.head).normalize(),normal=d.info.index_01_r.head.clone().sub(d.info.pinky_01_r.head).cross(finger).normalize(),
    handle=normal.clone().cross(finger).normalize(),seat=finger.multiplyScalar(.088).addScaledVector(normal,.030),shaft=V(),orient=new THREE.Quaternion();
  d.clapSeed=d.id==='neon'?41:53;
  const plan=d.id==='neon'?['eq','dance','fader','phones','laptop','dance','room','browse','cue','lift']:['eq','cue','fader','phones','laptop','eq','room','browse','laptop','lift'],y=gear.top,z=gear.z,S={l:{p:V(-.2,y+.10,z),d:V(0,-.4,1),b:V(0,1,.3),pole:V(-1,-.5,-.3)},r:{p:V(.2,y+.10,z),d:V(0,-.4,1),b:V(0,1,.3),pole:V(1,-.5,-.3)}};
  // MakeHuman's left side is +x.
  const side={l:1,r:-1},cur={nod:0,yaw:0,pitch:.18,lean:.10,sway:0,e:.7,curl:{l:[.3,.35,.4,.45],r:[.3,.35,.4,.45]},th:{l:.3,r:.3},flatl:0,flatr:0,clapl:0,clapr:0,gather:0,release:0,vy:0,vt:0},chain=[];let last=null,init=false,rising='jump',before2=false,before3='';
  /* The desk's controls move only under a finger. Rows of knobs are 0-3 from the audience side; decks are numbered along x.
   * Positions are booth coordinates (metres) and mirror booth() in ultra-neon.js. */
  const desk={knob:Array.from({length:16},(_,i)=>i%4===3?.5:.42+.16*((i*7)%4)/3),fader:[0,1,2,3].map(c=>.5*((c*7)%3)/2+.2),cross:.5,jog:[0,1.3,2.6,.7],spin:0,gap:{l:null,r:null}},SPIN=3.49;
  const table=gear.table,small=Math.max(0,1.80-d.height)*.8; // a shorter performer leans in further
  const spot={knob:(c,r)=>V(-.135+c*.09,table+.133,z+.145-r*.052),fader:c=>V(-.135+c*.09,table+.128,z-.170+.09*desk.fader[c]),cross:()=>V(-.045+.09*desk.cross,table+.128,z-.193),jog:(i,a)=>V([-.86,-gear.jog,gear.jog,.86][i]+.066*Math.sin(a),table+.125,z-.045-.066*Math.cos(a)),flat:(i,a)=>V([-.86,-gear.jog,gear.jog,.86][i]+.040*Math.sin(a),table+.124,z-.045+.036*Math.cos(a)),dial:()=>V(-gear.jog+gear.dial[0],table+.120,z+gear.dial[1])};
  /* Typing: a new key every half beat, and now and then the pad under the keys. x and z are on the laptop, up is how far the finger is off it. */
  const lap=gear.laptop,typed=ph=>{const n=Math.floor(ph*2),f=ph*2-n,go=ease((f-.45)/.45),pad=i=>i%16>10,key=i=>pad(i)?[.030*Math.sin(i*1.3),-.068+.018*Math.cos(i*2.1)]:[-.11+.20*chance(i,3),.008+.021*Math.floor(4*chance(i,5))],a=key(n),b=key(n+1),x=a[0]+(b[0]-a[0])*go,q=a[1]+(b[1]-a[1])*go,up=(pad(n)&&pad(n+1)?.003:.024)*Math.sin(Math.PI*go);
    return {up,at:V(lap.x+x*Math.cos(lap.turn)+q*Math.sin(lap.turn),lap.y+.005+up,lap.z-x*Math.sin(lap.turn)+q*Math.cos(lap.turn))}};
  const mixer=s=>({d:V(-side[s]*.20,-.34,.92),b:V(side[s]*.10,.92,.36)}),flat=s=>({d:V(-side[s]*.10,-.10,1),b:V(0,1,.10)}),palm=[-.07,-.06,-.04,.01];
  /* What a hand does in an action. at = the control under the index finger; use(share) moves that control while the finger is on it. */
  const dialAt=x=>{const s=Math.sin(x);return s*(1.22-.22*s*s)};
  function want(name,s,ph,block){
    const w=dialAt(ph*Math.PI*.5),slow=dialAt(ph*Math.PI*.25),lead=s==='r',pinch=[.42,.55,.70,.76],knob=(c,r,to)=>{const i=c*4+r;return {...mixer(s),at:spot.knob(c,r),use:k=>desk.knob[i]+=(to-desk.knob[i])*k,lean:(desk.knob[i]-.5)*.3,c:pinch,t:.55}};
    const slide=(c,to)=>({...mixer(s),at:spot.fader(c),use:k=>desk.fader[c]+=(to-desk.fader[c])*k,c:[.40,.46,.66,.74],t:.5});
    const wide=side[s],lay=i=>({...flat(s),at:spot.flat(i,.08*slow),scratch:[i,.08*slow],c:palm,t:.12}),rest=lay(s==='l'?2:1); // a hand with nothing to do lies flat on its platter
    // The mix: her right hand lies flat on the platter and rides it, the left one turns the knobs.
    if(name==='eq')return lead?{...flat(s),at:spot.flat(1,.16*slow),scratch:[1,.16*slow],c:palm,t:.12}:knob(2+(block>>1)%2,1+block%2,.5+.36*w);
    if(name==='fader')return lead?slide(block%2,.5+.45*slow):{...flat(s),at:spot.flat(2,.10*w),scratch:[2,.10*w],c:palm,t:.12};
    if(name==='cue')return lead?{...flat(s),at:spot.flat(1,.42*dialAt(ph*Math.PI)),scratch:[1,.42*dialAt(ph*Math.PI)],c:palm,t:.12}:slide(3,.55+.40*w);
    if(name==='laptop'){if(lead)return block%2?lay(1):knob(2+(block>>1)%2,2,.5+.25*slow);const k=typed(ph);return {d:V(.42,-.46,.78),b:V(.10,.86,.50),at:k.at,raise:k.up+Math.max(0,Math.abs(cur.step-.23-small*.9)-.03),c:[.34,.44,.52,.60],t:.35}}
    if(name==='browse')return lead?{...mixer(s),at:spot.dial(),use:()=>{},lean:.12*w,c:pinch,t:.45}:rest;
    if(name==='phones')return s==='l'?{ear:true,c:[.30,.32,.38,.45],t:.15}:{...mixer(s),at:spot.cross(),use:k=>desk.cross+=(.5+.42*slow-desk.cross)*k,c:[.40,.46,.66,.74],t:.5};
    if(name==='adjust')return {ear:true,c:[.30,.32,.38,.45],t:.15};
    if(name==='clap'){const c=clapping(ph,wide,d.tempo,.15,d);return {p:c.o.add(V(wide*palmOf(d),1.82*tall,.19)),d:c.d,b:c.b,c:[0,.01,.03,.06].map(x=>x+c.curl),t:.15,up:true}}
    if(name==='point')return lead?{p:V(wide*.40,(1.42+.04*Math.cos(ph*Math.PI*2))*tall,.46),d:V(wide*.25,.22,1),b:V(-wide*.1,1,-.2),c:[.05,.78,.86,.9],t:.6,up:true}:slide(3,.55+.40*w);
    // Jumping on the beat: one arm winds round, see winding(); the other fist drives along in front.
    if(name==='sing')return lead?{mic:true,c:[.78,.80,.84,.88],t:.75}:slide(3,.55+.40*slow);
    if(name==='fetch'||name==='stow')return lead?{p:V(wide*.36,.93,.12),d:V(0,-1,.16),b:V(wide,0,0),c:name==='fetch'&&!voice.held?[.30,.32,.36,.42]:[.78,.80,.84,.88],t:.6,up:true,pole:V(wide*.55,.1,-1)}:slide(3,.55+.40*slow);
    if(name==='jump'){const a=winding(d,cur.jump>.01,ph),size=d.radius;return lead?{p:V(wide*(.430+.186*size*Math.sin(a)),(1.605-.172*size*Math.cos(a))*tall,.22+.05*Math.cos(a)),d:V(wide*(.10+.45*Math.sin(a)),.95,.15),b:V(0,.15,-1),c:[1.25,1.28,1.30,1.32],t:1.1,up:true}:{p:V(wide*.33,(1.06+.20*hop(ph,voice.beat).pump)*tall,.36),d:V(-wide*.30,.42,.86),b:V(wide*.62,.62,-.10),c:[1.25,1.28,1.30,1.32],t:1.1,up:true}}
    // On the spot or from side to side: both fists thrown up in the air and down again with the landing.
    if(name==='skip'||name==='hop'){const u=hop(ph,voice.beat).pump;return {p:V(wide*(.34+.07*u),(1.12+.46*u)*tall,.34-.16*u),d:V(-wide*(.30-.22*u),.55+.40*u,.70-.60*u),b:V(wide*(.60-.25*u),.35-.25*u,-.45-.45*u),c:[1.22,1.25,1.27,1.30],t:1.3,up:true,pole:V(wide*.62,-1,-.25)}}
    if(name==='dance')return dancing(s,wide);
    if(name==='room')return s==='l'?rest:block%2?lay(1):knob(0,3,.5+.3*slow);
    // One arm up with the beat; the other rides the filter.
    return s==='r'?{p:V(wide*.40,1.70+.055*Math.cos(ph*Math.PI*2),.20),d:V(wide*.12,.97,.20),b:V(0,.2,-1),c:[.10,.12,.16,.22],t:.1,up:true}:knob(3,3,.5+.45*Math.sin(ph*Math.PI*.125));
  }
  /* Dancing behind the desk, two bars at a time: the hips go out to one side and the chest leans over to the other, with one arm up on that
   * side (0); the arms take turns, one over the head and one low and wide (1); both arms over the head while the hips go round (2). Out to a
   * side every second beat, every beat in slow songs. sw: which side the hips are on, -1 to 1. */
  const step={sw:0,co:0,fig:0,every:2,lean:0,round:0};
  function dancing(s,wide){const {sw,co,fig}=step,up=.5-.5*wide*sw*(fig===1?-1:1),ease1=ease(up),open=[.10,.14,.20,.28];
    if(fig===2)return {p:V(wide*(.24+.05*wide*co)+.07*sw,(1.80+.045*wide*co)*tall,.14),d:V(-wide*.18+.30*sw,.95,.10),b:V(wide*.50,.10,-.80),c:open,t:.2,up:true};
    if(fig===1)return {p:V(wide*(.55-.30*ease1)-.04*sw,(1.17+.62*ease1)*tall,.24-.08*ease1),d:V(wide*(.80-.95*ease1),.12+.80*ease1,.40-.25*ease1),b:V(wide*(.10+.30*ease1),.95-.85*ease1,-.20-.60*ease1),c:open,t:.2,up:true};
    return {p:V(wide*(.40-.06*ease1)-.15*sw,(1.24+.44*ease1)*tall,.30-.10*ease1),d:V(wide*(.30-.42*ease1),.42+.50*ease1,.62-.45*ease1),b:V(wide*(.25+.30*ease1),.70-.55*ease1,-.30-.45*ease1),c:open,t:.2,up:true}}
  /* Work is concentrated, not stern: the mouth stays closed and a little pleased, the brows relaxed. The big smile belongs to the big moments. */
  const face={eq:{smile:.12,brow:.24},cue:{smirk:.24,brow:.24},fader:{smile:.20,brow:.20},phones:{smile:.26,brow:.26},browse:{smirk:.14,brow:.22},laptop:{smile:.08,brow:.24},room:{smile:.42,brow:.26},lift:{smile:.85,brow:.50,jaw:.11},adjust:{smile:.14,brow:.12},clap:{smile:.70,brow:.42},point:{smile:.60,brow:.42,smirk:.2},jump:{smile:.85,brow:.55,jaw:.11},skip:{smile:.90,brow:.50,jaw:.12},hop:{smile:.85,brow:.50,jaw:.10},dance:{smile:.66,brow:.36},fetch:{smile:.34,brow:.30},sing:{smile:.22,brow:.44},stow:{smile:.52,brow:.34}};
  // The head bends a little and the eyes do the rest: a face that hangs straight down shows the audience a forehead.
  const head={eq:[.11,-.05],cue:[.14,-.34],fader:[.12,.10],phones:[.09,.26],browse:[.14,-.36],laptop:[.13,.52],room:[-.04,.28],lift:[-.10,-.10],adjust:[.13,-.10],clap:[-.10,.10],point:[-.06,-.24],jump:[-.02,.06],skip:[-.02,0],hop:[-.03,.04],dance:[.02,0],fetch:[.20,-.34],sing:[-.07,.06],stow:[.16,-.30]};
  /* Now and then the DJ looks up at the audience for a moment and smiles; the hands keep working. look: 0 the work, 1 the audience. */
  const WORK=['eq','cue','fader','phones','browse','laptop','adjust'],eyesAt=V(),hp=V(),toWork=new THREE.Quaternion(),glance={look:0,from:3,until:4.4};
  const go={l:{key:null,miss:1,forward:0,start:V(),launch:V(),age:1,R:V(),v:V(),p:V(),pv:V()},r:{key:null,miss:1,forward:0,start:V(),launch:V(),age:1,R:V(),v:V(),p:V(),pv:V()}},scr={l:0,r:0},grip=[0,0,0,0],W=7.5;let block=-1,sum=0,n=0,before=null,chosen='eq';
  /* The plan sets the work; the song overrules it: a clear rise brings the arm up, a quiet passage never does. */
  /* Now and then the DJ takes the microphone that lies behind the table, sings a little and puts it back. Only while the song lives and, when the
   * voice in it is known, only to a voice; mic is the model of the booth (null: no singing). from: the beat it began; held: it is in the hand. */
  const voice={mic:null,held:false,from:null,last:-99,chance:.22,open:0,jaw:0,beat:.5,pace:null,near:0},stage=()=>root.BBVocals?.stage||null;
  function singing(ph,bar,moving,extra,burst,dt){const v=stage(),song=root.BBUltraNeon?.song,B=voice.beat;
    if(voice.pace!==null&&dt&&ph>voice.pace&&ph-voice.pace<2)voice.beat+=(clamp(dt/(ph-voice.pace),.2,1.5)-B)*.1;voice.pace=ph;d.tempo=1/voice.beat;
    if(voice.from===null&&!voice.held&&voice.mic&&moving&&song?.live&&!burst&&bar>1&&bar!==voice.bar&&ph-voice.last>40&&!(song.build>0)&&song.next*1>9&&(!v||v.voice&&v.left>4)&&chance((song.seed||0)*7+bar,41)<voice.chance){voice.from=ph;voice.near=0}voice.bar=bar;
    if(voice.from===null)return voice.held&&!burst?'stow':null;
    const u=ph-voice.from,over=!moving||burst||u<0||u*B>9.5&&u>=12||song?.build>0||voice.held&&v&&!v.voice&&(v.since||0)>1.6&&u*B>4;
    if(over){voice.from=null;voice.last=ph;return voice.held&&!burst?'stow':null}return voice.held&&voice.near>.12?'sing':'fetch'}
  function choose(bar,energy){if(bar!==block){const avg=n?sum/n:null,jump=avg!==null&&before!==null&&bar===block+1?avg-before:0;before=avg;block=bar;sum=n=0;const p=plan[bar%plan.length];chosen=jump>.22&&chosen!=='lift'?'lift':(p==='lift'||p==='dance')&&avg!==null&&avg<.30?'phones':p}sum+=energy;n++;return chosen}
  return {plan,desk,glance,voice,current:'eq',tick(ph,energy,t,moving){
    if(t===last)return;
    d.cut=init&&(t<last||t-last>.15||ph<voice.pace-.01||ph-voice.pace>1.5);
    const dt=last===null?0:clamp(t-last,0,.12);last=t;const bar=Math.floor(Math.max(0,ph)/8),planned=moving?choose(bar,energy):'room',extra=moment(ph,moving,d),burst=moving&&(extra==='rise'||extra!=='eq'&&root.BBUltraNeon?.song?.live&&root.BBUltraNeon.song.since<4.5),act=singing(ph,bar,moving,extra,burst,dt),air0=burst||!act&&extra==='jump',name=air0?rising=before2?rising:anyJump(ph):act||extra||planned,first=!init,leaping=JUMPS.includes(name);before2=air0;this.current=name;
    const k=init?1-Math.exp(-dt*(name==='lift'||leaping||name==='dance'?6:4.2)):1,k2=init?1-Math.exp(-dt*7):1,mix=(a,b,r)=>a+(b-a)*r,e=cur.e=soft(cur,'e',moving?.45+.55*clamp(energy):0,8*rate,dt);init=true;
    // Nod lands on the beat and rebounds; breathing continues when the music stops.
    const works=moving&&WORK.includes(name);if(t>glance.until||t<glance.from-14){glance.from=t+3.6+4.2*chance(Math.floor(t*7),31);glance.until=glance.from+1.3+1.1*chance(Math.floor(t*7),32)}
    glance.look=mix(glance.look,works&&t>glance.from?1:0,init?1-Math.exp(-dt*5.5):1);const up=glance.look,mimic=face[name];
    // Where the eyes go: the hand that does the work, seen from the head as it was held a moment ago.
    let gx=0,gy=0;if(works){eyesAt.copy(S[name==='laptop'||name==='fader'?'l':'r'].p);d.local(d.bones.head,hp);eyesAt.sub(hp);eyesAt.y-=.09;eyesAt.applyQuaternion(d.worldQ(d.bones.head,toWork).invert());gx=clamp(Math.atan2(eyesAt.x,eyesAt.z),-.30,.30)*(1-up);gy=clamp(Math.atan2(eyesAt.y,Math.hypot(eyesAt.x,eyesAt.z)),-.34,.10)*(1-up)+.10*up}
    const st=stage(),sings=name==='sing'&&moving&&(!st||st.voice);voice.open+=((sings?1:0)-voice.open)*(1-Math.exp(-dt*14));const word=articulation(ph,e)*voice.open;voice.jaw=word;
    d.express(t,moving?{...mimic,jaw:name==='sing'||word>.02?word*.40:mimic.jaw,sing:voice.open*(.16+.30*word),lips:voice.open>.03?vowel(ph):null,smile:(mimic.smile||0)+.20*up,brow:mimic.brow+.12*up,gx,gy,focus:works?.85:0}:{smile:.28,brow:.18});const beat=felt(ph-M.late,M.beats),mood=.84+.16*Math.sin(ph*.17+I),nod=e*mood*(.115*beat-.033),breath=Math.sin(t*M.breath+I)*(moving?.008:.015),[pitch0,yaw0]=head[name],pitch=mix(pitch0,-.05,up*.85),yaw=mix(yaw0,0,up*.6);
    d.drive=e;
    const clap=name==='clap',strength=clap?clapWeight(ph,d):0,
      gather=soft(cur,'gather',strength*accent((ph-.72)*.5,9),16,dt),
      release=soft(cur,'release',strength*accent((ph-1.04)*.5,12),11,dt);
    const goals={pitch,yaw:yaw+(name==='room'?.25*Math.sin(t*.35):name==='sing'?.14*Math.sin(ph*.39):0),lean:({browse:.27,laptop:.20,cue:.19,eq:.21,lift:.02,clap:.03,point:.12,jump:.05,skip:.07,hop:.06,dance:.03,fetch:.27,stow:.27,sing:-.02}[name]??.10)+(name==='browse'||name==='laptop'||name==='eq'||name==='cue'?small:0),duck:name==='fetch'||name==='stow'?.045:0,lift:name==='lift'||name==='jump'?1:0,dance:name==='dance'?1:0,round:name==='dance'&&step.fig===2?1:0};
    if(first){Object.assign(cur,goals);cur.jump=0;cur._v=null}else for(const n in goals)soft(cur,n,goals[n],rate*(n==='pitch'?6.2:n==='lift'?9:5.6),dt);
    cur.sway=mix(cur.sway,moving?Math.sin((ph-M.late)*Math.PI*.5)*.028*e:.016*Math.sin(t*(.6+.3*M.seed)+I),k2);
    // The weight goes from one leg to the other: hips out over it and tipped, shoulders the other way.
    if(first)cur.shift=0;soft(cur,'shift',(moving?(Math.floor((ph+M.seed*16)/M.pace)%2?1:-1)*(leaping||name==='clap'||name==='dance'?.3:1):.6*Math.sin(t*.34+I))*M.hip,2.6,dt);const W8=cur.shift*(1-cur.jump);const J=cur.leap||={x:0,rate},leap=leaps(J,leaping,ph,voice.beat,first?0:dt,name==='skip'?.12:0);soft(cur,'jump',cur.leap.on?1:0,13,dt);
    // The dance: hips and chest on opposite sides, the head a moment after them so that the hair swings.
    if(name==='dance'){if(before3!==name)step.every=1/voice.beat<1.35?1:2;step.fig=bar%3}before3=name;const turn=(ph-M.late)*Math.PI/step.every;const glide=turn-.052*Math.sin(2*turn);step.sw=Math.cos(glide);step.co=Math.sin(glide);
    const hipOut=cur.dance*step.sw,bend=hipOut*(1-.65*cur.round),bendLate=cur.dance*Math.cos(glide-.55)*(1-.65*cur.round),hipX=.071*hipOut,hipZ=.045*cur.dance*cur.round*step.co;
    // Up between the beats, down on them, with knees that take the landing.
    const air=d.air=Math.max(0,leap),land=Math.max(0,-leap)*.85+cur.duck+.10*cur.jump*(1-cur.jump)/rate,s=cur.sway*(1-.6*cur.jump)*(1-cur.dance),bob=e*.017*beat*mood*(1-cur.jump)+.010*Math.abs(W8)+land;
    // A step to the side brings the laptop within reach; the hands still find every control, because their targets are on the table.
    {const w=2.4*rate,to=name==='laptop'?.23+small*.9:name==='eq'?-.05-small*.55:name==='cue'?-.06-small*.55:name==='fader'?.06+small*.55:0,x=(cur.step||0)-to,v=cur.stepV||0,q=Math.exp(-w*dt),A=v+w*x;cur.step=to+(x+A*dt)*q;cur.stepV=(v-w*A*dt)*q}d.group.position.set(s+cur.step+.030*W8+J.shift+hipX,air-Math.hypot(.015,bob+.009*cur.dance*hipOut*hipOut)-.32*cur.step*cur.step-.014*gather,hipZ);
    // From the hips: each joint follows the one below it a few hundredths of a second later. Every second bar has a posture of its own.
    const hang=heavy(d.group.position.x,d.group.position.y,cur.yaw,dt,hipZ,d.cut);
    const from=[s+.030*W8,cur.yaw,cur.lean];for(let j=0;j<5;j++){const at=chain[j]||=from.slice();for(let i=0;i<3;i++)at[i]=j&&!first?at[i]+(chain[j-1][i]-at[i])*(1-Math.exp(-dt/.045)):from[i]}
    const [,s1,s2,s3,s4]=chain,own=(k,a)=>moving?a*(chance(Math.floor(Math.max(0,ph)/8+M.seed),M.seed*60+k)*2-1):0;soft(cur,'vy',own(1,.06),2.2,dt);soft(cur,'vt',own(3,.05),2.2,dt);
    d.turn('pelvis',.0,s*.8+.05*W8+.10*hipOut,-s*1.3+.060*W8+.10*hipOut);d.turn('spine_01',.34*hang.push+s1[2]*.35,s1[1]*.08-.02*W8-.05*hipOut,.34*hang.back+s*.9-.040*W8+.13*bend+(from[0]-s3[0])/.45);d.turn('spine_02',.32*hang.bend+s2[2]*.35+breath+.065*gather,s2[1]*.10-.02*W8-.05*hipOut,.32*hang.chest+s*.9-.040*W8+.13*bend);d.turn('spine_03',.34*hang.bend+s3[2]*.30+breath+nod*.22-.058*release,s3[1]*.12-.01*W8-.05*hipOut,.34*hang.chest+s*.5-.025*W8+.10*bend);
    // The neck takes back part of the lean of the body, as anybody's does.
    // A glance starts in the eyes. Let the head settle over the working hand a moment later.
    cur.track=mix(cur.track||0,works?gx*.34:0,1-Math.exp(-dt*6));
    const level=cur.lean*.55;d.turn('neck_01',hang.p*.4+cur.pitch*.35-level*.5+nod*.4,s4[1]*.30+cur.vy*.4+hang.y*.4,hang.r*.4-s*.8+.015*W8);d.turn('head',hang.p*.6+cur.pitch*.55-level*.5+nod*.6+.046*release,s4[1]*.45+cur.track+cur.vy*.6+hang.y*.6,hang.r*.6-s*1.1-cur.track*.27+.020*W8+cur.vt-(from[0]-s2[0])/.9-.16*bend+.10*bendLate);
    // Mark both soles in booth space. Only a jump can carry the feet to another mark.
    for(const q of 'lr'){
      const sign=side[q],x=stance.x*(1-.45*J.near);
      d.plant(q,sole.set(sign*x+J.shift,stance.y+air*1.30,stance.z-.24*air).sub(d.group.position),sign*.11,air*2.6);
      d.turn('clavicle_'+q,0,-sign*.105*gather,(q==='r'?-.22*cur.lift:0)+sign*.048*release)
    }
    hold.fill(0);
    for(const q of 'lr'){
      const a=want(name,q,moving?ph:0,moving?bar:0),h=S[q],g=go[q],off=d.group.position;
      if(a.ear){const E=d.local(d.bones.head,V()),o=V(side[q]*.135,.045,.02).applyQuaternion(d.worldQ(d.bones.head,orient));a.p=E.add(o).add(V(side[q]*.018,-.085,.045));a.d=V(-side[q]*.12,.95,-.25);a.b=V(side[q],.12,.15);a.pole=V(side[q]*.75,-.75,.25)}
      if(a.mic){ // The head of the microphone rides just in front of the lips, whatever the head does.
        const H=d.bones.head,hq=d.worldQ(H,new THREE.Quaternion()),mo=d.info.mouth,down=V(-.36,-.62,.70).applyQuaternion(hq).normalize(),grip=V(mo[0],mo[1],mo[2]).sub(d.info.head.head).add(V(0,0,.038)).applyQuaternion(hq).add(d.local(H,V())).addScaledVector(down,.115);
        a.b=V(-.85,.05,.45);a.b.addScaledVector(down,-a.b.dot(down)).normalize();a.d=a.b.clone().cross(down).normalize();a.p=grip.addScaledVector(a.d,-.088).addScaledVector(a.b,.030);a.pole=V(-.85,-.8,-.1)}
      const b=a.pole||a.up&&V(side[q]*1,-.35,-.1)||V(side[q]*.80,-.75,-.45);
      if(a.up&&!clap&&!act){
        b.x-=hang.chest*1.2;a.p.x-=.22*hang.arm+.33*hang.wrist;a.p.y-=.30*hang.sink;a.p.z+=.24*hang.sink
      }
      if(a.at){
        const reach=clamp((a.at.z-off.z-.31)*3.2);
        b.z+=.22*reach;
        d.bones['clavicle_'+q].rotation.y-=side[q]*.082*soft(g,'forward',reach,10,dt)
      }if(clap)b.x-=side[q]*.31*gather;if(a.lean){a.d.x+=a.lean;a.b.addScaledVector(a.d,-a.b.dot(a.d)/a.d.lengthSq())}
      unfold(aim(h.aim||={},a.d,a.b,leaping?13:10+18*soft(cur,'clap'+q,name==='clap'?1:0,7,dt),dt).q,h.d,h.b);h.pole.x=soft(h.pole,'x',b.x,9,dt);h.pole.y=soft(h.pole,'y',b.y,9,dt);h.pole.z=soft(h.pole,'z',b.z,9,dt);
      for(let i=0;i<4;i++)cur.curl[q][i]=mix(cur.curl[q][i],a.c[i],k);cur.th[q]=mix(cur.th[q],a.t,k);const palms=soft(cur,'flat'+q,name==='clap'?1:0,9,dt);d.hand(q,cur.curl[q],cur.th[q],.35,palms>.002?palms*clapping(ph,1,d.tempo,.15,d).flat:0);
      // A finger on a control places the wrist: exact contact, whatever the body does. Gear stands still while the performer sways.
      const goal=a.at?a.at.clone().sub(off).sub(d.held(q,d.tip(q),h.d,h.b)):a.up||a.ear||a.mic?a.p:a.p.clone().sub(off);
      // The way there is a critically damped glide that keeps its speed when the task changes, lifted clear of the gear in between.
      const key=act||leaping||clap?name:moving?name+bar:'rest',change=d.cut||g.key!==key;
      const elapsed=change&&!d.cut&&moving?Math.min(dt,Math.max(0,ph%8)*voice.beat):dt;
      if(change){
        g.age=1;
        if(g.key!==null){
          g.R.copy(g.p).sub(goal);g.v.copy(g.pv);
          // Brake the arm after a jump. Its last sample is a chord of a
          // fast circle, not a velocity to extrapolate over the console.
          if(!leaping&&JUMPS.includes(g.key)&&!d.cut){
            // Centre the last tangent 24 ms before the cue, within one short frame.
            const past=Math.min(dt,(ph%1)*voice.beat);
            g.R.addScaledVector(g.v,clamp(dt-past-.024,-.016,.016));
            g.v.multiplyScalar(.52)
          }
          if(leaping){g.start.copy(g.p);g.launch.copy(g.pv).clampLength(0,1.8);g.age=0}
          else if(a.up&&!act&&dt&&moving&&!d.cut)g.v.sub(a.p.clone().sub(want(name,q,ph-dt/voice.beat,bar).p).divideScalar(dt))
        }
        g.key=key
      }
      if(g.age<1){
        // Ease the whole moving target in. Subtracting the initial velocity of a
        // circling wrist extrapolates it through the torso when the arm reverses.
        const T=.52/d.weight.rate,u=g.age=Math.min(1,g.age+elapsed/T);
        g.R.copy(g.start).sub(goal).multiplyScalar(1-ease(u)).addScaledVector(g.launch,T*u*(1-u)**3);
        g.R.z+=.105*Math.sin(Math.PI*u)**2;g.v.set(0,0,0)
      }else if(elapsed){
        const rate=clap?12:W*d.weight.rate,x=Math.exp(-rate*elapsed),A=sole.copy(g.v).addScaledVector(g.R,rate);
        g.R.addScaledVector(A,elapsed).multiplyScalar(x);g.v.addScaledVector(A,-rate*elapsed).multiplyScalar(x)
      }
      const p=goal.add(g.R);if(dt)g.pv.copy(p).sub(g.p).divideScalar(dt).clampLength(0,4);g.p.copy(p);h.p.copy(p);h.p.y+=.05*Math.tanh(5*Math.hypot(g.R.x,g.R.z));
      const gap=g.R.length()+g.miss+(a.raise||0),on=a.at?1-ease((gap-.008)/.022):0;desk.gap[q]=a.at?gap:null;if(moving&&on&&a.use)a.use((1-Math.exp(-dt*5))*on);
      // The microphone changes hands with the table where nobody sees it, below the edge.
      if(q==='r'&&voice.mic){const close=g.R.length()<.05;if(act==='fetch'&&close)voice.held=true;if(voice.held&&voice.from!==null)voice.near+=dt;if(act==='stow'&&close){voice.held=false;voice.last=ph}}
      if(a.scratch){const [i,x]=a.scratch;hold[i]=on;if(on===1)desk.jog[i]-=x-scr[q];scr[q]=x}
      g.miss=d.reach(q,h.p,h.pole,h.d,h.b);
      if(q==='r'&&voice.mic){const M=voice.mic;M.visible=voice.held;if(voice.held){const H=d.bones.hand_r,Q=d.worldQ(H,orient),down=shaft.copy(handle).applyQuaternion(Q);M.position.copy(seat).applyQuaternion(Q).add(d.local(H,sole)).addScaledVector(down,-.115);M.quaternion.setFromUnitVectors(sole.set(0,-1,0),down)}}
    }
    // Platters turn while the song runs, stop under a hand and coast to a halt afterwards.
    desk.spin+=((moving?SPIN:0)-desk.spin)*(1-Math.exp(-dt*2.5));for(let i=0;i<4;i++){grip[i]+=((hold[i]||0)-grip[i])*(1-Math.exp(-dt*14));desk.jog[i]=(desk.jog[i]+desk.spin*dt*(1-grip[i]))%(Math.PI*2)}
    d.flow(t,air*.7-land*.5,.35*cur.dance);d.occlude();
    d.setGlow(moving?accent(ph,3)*e:.15);
  }};
}
/* Made here and not in create(): the picture is kept, and what waits for it would keep the whole first performer with it. */
function facePicture(d){return d.image||=new Promise((ok,no)=>{const im=new Image();im.onload=()=>ok(im);im.onerror=()=>no(Error('face picture'));im.src='data:image/jpeg;base64,'+d.paint.picture})}
/** Lets go of everybody who stands in this scene. Without it their clothes list would keep them for good. */
function release(scene){for(const f of [...dressed]){let o=f.who.group;while(o&&o!==scene)o=o.parent;if(o)f.who.dispose()}}
return {release,get people(){return dressed.size},STYLE,CHARACTER,viseme,vowel,articulation,chance,restyle,WARDROBE,TOPS,PRINTS,OUTFITS,get outfit(){return outfit},create,decode,djAct,ease,clamp,accent,moments,MOMENTS,light,headWeight,washAt,gels,GELS,stageWash,soft,travel,clapping,winding,palm:palmOf,aim,facing,unfold,blend,hop,leaps,JUMPS,LOT,anyJump};
});
