'use strict';
const assert=require('node:assert/strict'),www='../app/src/main/assets/www/';
global.window=global;global.THREE=require(www+'three.min.js');
const P=require(www+'ultra-performer.js');
for(const id of ['singer','vocalist','bassist','guitarist','drummer','percussion','ibiza','metal','neon'])for(const suffix of ['','-lite']){
 require(www+'graphics/ultra-performer-'+id+suffix+'.js');
 const data=BBUltraPerformers[id],raw=P.decode(data),d=P.create(id),a=raw.attributes,b=d.mesh.geometry.attributes;
 // Under the coat and the mask of the vocalist hidden skin is taken away, so the rest has other numbers: found again by place, direction and bones.
 const key=(A,i)=>[A.position,A.normal,A.skinIndex,A.uv].flatMap(x=>x?Array.from({length:x.itemSize},(_,k)=>x.array[i*x.itemSize+k]):[]).join(),now=id==='vocalist'?new Map():null;if(now)for(let i=0;i<b.position.count;i++)if(b.surf.array[i*4+2]%8<5)now.set(key(b,i),i);let kept=0;
 const colors=new Set();let changed=0,all=0,underside=0;
 for(let i=0;i<data.vertices;i++){
  const at=now?now.get(key(a,i)):i;if(at===undefined){assert(a.surf.array[i*4]===0||a.surf.array[i*4+2]%8===1,'only skin and shirt are taken away');continue}kept++;
  const j=i*4,t=a.tone.array,u=now?b.tone.array.slice(at*4,at*4+4):b.tone.array.subarray(j,j+4);
  if(b.surf.array[at*4+2]===6){assert(id==='singer'&&a.surf.array[j+2]%8===2,'only the singer has bare legs for trousers');continue}
  const delta=Math.max(...[0,1,2].map(k=>Math.abs(u[k]-t[j+k])));
  if(delta&&a.surf.array[j]===0){
    const side=Math.sign(a.position.getX(i)),n=a.normal.array;
    if((-.62*side*n[j]-.78*n[j+1])>90&&u[0]<t[j]-5)underside++;
  }
  if(delta){assert.equal(a.surf.array[j],0);assert(t[j]-t[j+1]>=18);assert(delta<=40);changed++}
  const elbow=d.info['lowerarm_'+(a.position.getX(i)>0?'l':'r')].head;
  if(a.surf.array[j]===0&&Math.hypot(a.position.getX(i)-elbow.x,a.position.getY(i)-elbow.y,a.position.getZ(i)-elbow.z)<.09){
    colors.add(u.slice(0,3).join());all++;
  }
 }
 console.log(id+suffix,data.vertices,changed,all,colors.size);
 assert(kept>data.vertices*(now?.6:.9),id+suffix+' kept '+kept);if(all>30)assert(colors.size>=10);
 assert(changed>0&&(now||underside>10),id+suffix); // the vocalist's arms are under sleeves
 d.dispose();raw.dispose();
}
{ // The bassist has the singer's skin tone and the Neon DJ is a shade darker: the middle colour at the base of the neck.
 const mid=id=>{const d=P.create(id),A=d.mesh.geometry.attributes,T=A.tone.array,S=A.surf.array,X=A.position,y=d.info.upperarm_l.head.y,q=[[],[],[]],c=d.material.uniforms.complexion.value.toArray();
  for(let i=0;i<BBUltraPerformers[id].vertices;i++)if(S[i*4]===0&&S[i*4+2]===0&&X.getY(i)>y-.02&&X.getY(i)<y+.06&&Math.abs(X.getX(i))<.1&&T[i*4]-T[i*4+1]>=18)for(let k=0;k<3;k++)q[k].push(T[i*4+k]*c[k]);d.dispose();return q.map(a=>a.sort((x,y)=>x-y)[a.length>>1])};
 const one=mid('singer');mid('bassist').forEach((v,k)=>assert(Math.abs(v-one[k])<4,'bassist '+v+' '+one[k]));mid('neon').forEach((v,k)=>assert(v/one[k]>.76&&v/one[k]<.96,'neon '+v+' '+one[k]));}
