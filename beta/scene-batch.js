/* MIDI-Beat: the still parts of a Simplified (2D) scene are drawn together. A stage of hundreds of small boxes costs the processor far more than
 * the graphics chip: every one is a call of its own. Parts with the same material that stand still relative to each other become one part.
 * Parts that add light (lamps, strips, beams) may each have a colour and strength of their own: those are kept in a list, looked at before every picture.
 * The originals stay in the scene and are looked at before every picture: what starts to move, hides or changes is taken out and drawn as before. */
(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.BBSceneBatch=api})(typeof globalThis!=='undefined'?globalThis:this,()=>{'use strict';
const MOST=60000; // corners in one part, so that the index stays 16 bit
const TINTS=64; // different materials in one part
/* What must be the same for parts of different colours to be drawn together. null: not one of those. Added light gives the same picture in any order.
 * Covering parts sometimes lie in the same place, and then the last one drawn is seen: those are put together in the order they are drawn one by one (add).
 * Anything else you can see through is left alone. */
const SAME=['map','side','fog','toneMapped','depthFunc','transparent','blending','depthWrite','vertexColors'];
function single(m){return m.type==='MeshBasicMaterial'&&m.visible&&m.depthTest&&m.colorWrite&&
  !(m.wireframe||m.alphaMap||m.lightMap||m.aoMap||m.envMap||m.specularMap||m.alphaTest||m.stencilWrite||m.clippingPlanes||m.polygonOffset||m.dithering||m.premultipliedAlpha)&&
  (m.transparent?m.blending===2&&!m.depthWrite&&!m.vertexColors:m.blending===1&&m.depthWrite)}
function plain(m){return single(m)?SAME.map(k=>k==='map'?m.map?m.map.uuid:'':m[k]).join():null}
/* The same question before every picture, written out because it is asked about a hundred materials. */
function alike(m,o){return m.map===o.map&&m.side===o.side&&m.fog===o.fog&&m.toneMapped===o.toneMapped&&m.depthFunc===o.depthFunc&&m.transparent===o.transparent&&m.blending===o.blending&&m.depthWrite===o.depthWrite&&m.vertexColors===o.vertexColors&&single(m)}
/* One material for all of them: the colour and strength come from the list, by the number that every corner carries. */
function tinted(T,one){
  const m=one.clone(),list=Array.from({length:TINTS},()=>new T.Vector4()),use={value:list};m.userData={};
  m.onBeforeCompile=s=>{s.uniforms.partTint=use;
    s.vertexShader='attribute float partNo;uniform vec4 partTint[64];varying highp vec4 vPartTint;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvPartTint=partTint[int(partNo+.5)];');
    s.fragmentShader='varying highp vec4 vPartTint;\n'+s.fragmentShader.replace('vec4 diffuseColor = vec4( diffuse, opacity );','vec4 diffuseColor = vPartTint;')};
  return {m,list}}
/* T is Three.js, root the scene part to look after. */
function create(T,root){
  // node -> what it was like when it was last looked at; mesh -> its place in a batch
  const nodes=[],nodeOf=new Map(),movers=new Set(),placed=new Map(),batches=new Set(),alone=new Set(),forms=new Map();let first=true;
  const own=T.Object3D.prototype.onBeforeRender,compiled=T.Material.prototype.onBeforeCompile,inv=new T.Matrix4(),rel=new T.Matrix4(),nm=new T.Matrix3(),v=new T.Vector3();
  const version=g=>{let n=g.index?g.index.version:0;for(const k in g.attributes)n+=g.attributes[k].version||0;return n};
  function look(o){let p=nodeOf.get(o);if(!p){p={o,parent:o.parent,x:new Float64Array(10),visible:o.visible,auto:o.matrixAutoUpdate};nodeOf.set(o,p);nodes.push(p)}note(p);return p}
  function note(p){const o=p.o,a=o.position,q=o.quaternion,s=o.scale,x=p.x;x[0]=a.x;x[1]=a.y;x[2]=a.z;x[3]=q._x;x[4]=q._y;x[5]=q._z;x[6]=q._w;x[7]=s.x;x[8]=s.y;x[9]=s.z;p.visible=o.visible}
  function moved(p){const o=p.o,a=o.position,q=o.quaternion,s=o.scale,x=p.x;return x[0]!==a.x||x[1]!==a.y||x[2]!==a.z||x[3]!==q._x||x[4]!==q._y||x[5]!==q._z||x[6]!==q._w||x[7]!==s.x||x[8]!==s.y||x[9]!==s.z||p.visible!==o.visible||p.parent!==o.parent}
  /* Only what covers what is behind it, or adds light: for glass the order matters. */
  const fits=o=>{const m=o.material,g=o.geometry;return o.isMesh&&!o.isInstancedMesh&&!o.isSkinnedMesh&&!o.isFlatBatch&&!alone.has(o)&&m&&!Array.isArray(m)&&(!m.transparent||plain(m)!==null)&&m.visible&&m.depthTest&&(m.depthWrite||m.transparent)&&!m.wireframe&&!m.isShaderMaterial&&m.onBeforeCompile===compiled&&o.onBeforeRender===own&&o.layers.mask===1&&
    g?.attributes?.position&&!Object.keys(g.morphAttributes||{}).length&&g.drawRange.start===0&&g.drawRange.count===Infinity&&Object.values(g.attributes).every(a=>a.array&&!a.isInterleavedBufferAttribute&&!a.isInstancedBufferAttribute)};
  const anchorOf=o=>{while(o!==root&&!movers.has(o))o=o.parent;return o};
  function add(meshes){const groups=new Map(),changed=[];meshes.sort((a,b)=>a.material.id-b.material.id||a.id-b.id);
    for(const o of meshes){const a=anchorOf(o),g=o.geometry,names=Object.keys(g.attributes).sort().map(k=>k+g.attributes[k].itemSize).join();
      const look=plain(o.material),kind=look===null?o.material.uuid:look,key=[a.uuid,kind,o.renderOrder,o.castShadow,o.receiveShadow,o.frustumCulled,names].join('|');let q=groups.get(key);if(!q)groups.set(key,q=[{a,list:[],n:0,mats:new Set(),look}]);let b=q[q.length-1],n=g.attributes.position.count;
      if(b.n&&(b.n+n>MOST||b.mats.size>=TINTS&&!b.mats.has(o.material)))q.push(b={a,list:[],n:0,mats:new Set(),look});b.list.push(o);b.mats.add(o.material);b.n+=n}
    for(const q of groups.values())for(const b of q)if(b.list.length>1&&b.n<=65535)changed.push(join(b));return changed}
  function join({a,list,n,mats,look:same}){const one=list[0],tint=mats.size>1?{...tinted(T,one.material),mats:[...mats],same}:null,no=tint&&new Float32Array(n),names=Object.keys(one.geometry.attributes),out={};let ni=0;for(const o of list)ni+=(o.geometry.index||o.geometry.attributes.position).count;
    for(const k of names)out[k]=new Float32Array(n*one.geometry.attributes[k].itemSize);const index=new Uint16Array(ni),batch={parts:new Set(),mesh:null,index:null,tint,same,was:Object.fromEntries(SAME.map(k=>[k,one.material[k]]))};let at=0,ia=0;
    inv.copy(a.matrixWorld).invert();
    for(const o of list){const g=o.geometry,p=g.attributes.position,c=p.count,m=rel.multiplyMatrices(inv,o.matrixWorld),flip=m.determinant()<0,from=ia;nm.getNormalMatrix(m);
      for(const k of names){const s=g.attributes[k],size=s.itemSize,to=out[k],get=[s.getX,s.getY,s.getZ,s.getW];
        for(let i=0;i<c;i++){if(k==='position'||k==='normal'){v.set(s.getX(i),s.getY(i),s.getZ(i));if(k==='position')v.applyMatrix4(m);else v.applyMatrix3(nm).normalize();const j=(at+i)*3;to[j]=v.x;to[j+1]=v.y;to[j+2]=v.z}
          else for(let d=0;d<size;d++)to[(at+i)*size+d]=s.normalized&&s.array.constructor!==Float32Array?get[d].call(s,i)/(s.array.constructor===Uint8Array?255:65535):get[d].call(s,i)}}
      const count=(g.index||p).count;for(let i=0;i<count;i+=3)for(let d=0;d<3;d++){const e=i+(flip&&d?3-d:d);index[ia++]=at+(g.index?g.index.getX(e):e)}
      if(no)no.fill(tint.mats.indexOf(o.material),at,at+c);
      at+=c;placed.set(o,{o,batch,from,to:ia,material:o.material,geometry:g});if(!forms.has(g))forms.set(g,version(g));batch.parts.add(o)}
    const geo=new T.BufferGeometry();for(const k of names)geo.setAttribute(k,new T.BufferAttribute(out[k],one.geometry.attributes[k].itemSize));if(no)geo.setAttribute('partNo',new T.BufferAttribute(no,1));batch.index=new T.BufferAttribute(index,1);geo.setIndex(batch.index);geo.computeBoundingSphere();
    const mesh=batch.mesh=new T.Mesh(geo,tint?tint.m:one.material);if(tint)colours(tint);mesh.isFlatBatch=true;mesh.name='flat-batch';mesh.renderOrder=one.renderOrder-(tint&&!one.material.transparent?.5-one.material.id*1e-6:0);mesh.frustumCulled=one.frustumCulled;mesh.castShadow=one.castShadow;mesh.receiveShadow=one.receiveShadow;mesh.matrixAutoUpdate=false;a.add(mesh);mesh.updateMatrixWorld(true);batches.add(batch);
    for(const o of list){o.layers.mask=0;for(let x=o;x!==a;x=x.parent){const p=look(x);x.matrixAutoUpdate=false;p.still=true}}return batch}
  /* The colours as they are now. Returns the materials that are no longer of the kind they were. */
  function colours(t){let odd=null;for(let i=0;i<t.mats.length;i++){const m=t.mats[i],c=m.color,v=t.list[i];if(!alike(m,t.m))(odd||=[]).push(m);v.x=c.r;v.y=c.g;v.z=c.b;v.w=m.opacity}return odd}
  function free(p){p.still=false;p.o.matrixAutoUpdate=p.auto;if(p.auto)p.o.matrixWorldNeedsUpdate=true}
  /* Out of its batch: its triangles there shrink to nothing. */
  function take(o){const p=placed.get(o);if(!p)return;placed.delete(o);o.layers.mask=1;p.batch.parts.delete(o);if(p.batch.parts.size){p.batch.index.array.fill(0,p.from,p.to);p.batch.index.needsUpdate=true}else{p.batch.mesh.parent?.remove(p.batch.mesh);p.batch.mesh.geometry.dispose();p.batch.tint?.m.dispose();batches.delete(p.batch)}}
  const shown=(o,a)=>{for(let x=o;x&&x!==a;x=x.parent)if(!x.visible||!x.matrixAutoUpdate&&!nodeOf.get(x)?.still)return false;return true};
  function build(){root.updateMatrixWorld(true);const list=[];root.traverse(o=>{if(fits(o)&&shown(o,root))list.push(o)});add(list)}
  /* Before every picture. True when something was taken out or put together. */
  function sync(){if(first){first=false;build();return true}
    let any=null;for(let i=0;i<nodes.length;i++){const p=nodes[i];if(p.still&&moved(p))(any||=[]).push(p)}
    let again=null,odd=null;for(const [g,n] of forms)if(version(g)!==n)(odd||=new Set()).add(g);
    for(const b of batches){if(b.tint){const list=colours(b.tint);if(list)for(const m of list)(odd||=new Set()).add(m);continue}const m=b.mesh.material;if(b.same!=null?!alike(m,b.was):m.transparent||!m.depthWrite||!m.depthTest)(odd||=new Set()).add(m)}
    for(const p of placed.values())if(p.o.material!==p.material||p.o.geometry!==p.geometry||odd&&(odd.has(p.geometry)||odd.has(p.material)))(again||=[]).push(p.o);
    if(odd)for(const g of odd)forms.delete(g);
    if(!any&&!again)return false;
    if(again)for(const o of again){take(o);alone.add(o)}
    if(any){const redo=[];for(const p of any){p.o.traverse(o=>{if(placed.has(o)){take(o);redo.push(o)}});if(p.parent!==p.o.parent)p.o.traverse(o=>alone.add(o));free(p);p.parent=p.o.parent;movers.add(p.o)}
      root.updateMatrixWorld();
      // A part that moves by itself is drawn by itself; what stands still on something that moves goes along with it.
      add(redo.filter(o=>!movers.has(o)&&fits(o)&&shown(o,anchorOf(o))))}
    return true}
  function stop(){for(const o of [...placed.keys()])take(o);for(const p of nodes)if(p.still)free(p);nodes.length=0;nodeOf.clear();movers.clear();alone.clear();forms.clear();first=true}
  return {sync,stop,get stats(){return {batches:batches.size,parts:placed.size,movers:movers.size,nodes:nodes.length}}}}
/* The rule for everything in every scene: what has not changed is not worked out or sent again.
 * Three.js puts together the place of every object before every picture. Here that is done only for what has moved, been moved to another parent or is told to. */
function onlyMoved(T){
  const P=T.Object3D.prototype;if(P.onlyMoved)return;P.onlyMoved=true;const put=P.updateMatrix;
  P.updateMatrix=function(){if(this._seen)this._seen.px=NaN;put.call(this)}; // worked out by hand: look again next time
  const place=o=>{put.call(o);const p=o.position,q=o.quaternion,s=o.scale,c=o._seen||={px:0,py:0,pz:0,qx:0,qy:0,qz:0,qw:0,sx:0,sy:0,sz:0,parent:null};
    c.px=p.x;c.py=p.y;c.pz=p.z;c.qx=q._x;c.qy=q._y;c.qz=q._z;c.qw=q._w;c.sx=s.x;c.sy=s.y;c.sz=s.z;c.parent=o.parent};
  const look=o=>{const c=o._seen,p=o.position,q=o.quaternion,s=o.scale;
      if(!c||c.px!==p.x||c.py!==p.y||c.pz!==p.z||c.qx!==q._x||c.qy!==q._y||c.qz!==q._z||c.qw!==q._w||c.sx!==s.x||c.sy!==s.y||c.sz!==s.z||c.parent!==o.parent)place(o)};
  P.updateMatrixWorld=function(force){
    if(this._resting){if(force)this.matrixWorldNeedsUpdate=true;return} // told when it wakes
    if(this.matrixAutoUpdate)look(this);
    if(this.matrixWorldNeedsUpdate||force){this.parent===null?this.matrixWorld.copy(this.matrix):this.matrixWorld.multiplyMatrices(this.parent.matrixWorld,this.matrix);this.matrixWorldNeedsUpdate=false;force=true}
    const list=this.children;for(let i=0,n=list.length;i<n;i++)list[i].updateMatrixWorld(force)};
  // Asked for one object, with or without what is above and below it. Whoever has not been told yet still is, the next time.
  P.updateWorldMatrix=function(up,down){
    if(up&&this.parent!==null)this.parent.updateWorldMatrix(true,false);if(this.matrixAutoUpdate)look(this);
    this.parent===null?this.matrixWorld.copy(this.matrix):this.matrixWorld.multiplyMatrices(this.parent.matrixWorld,this.matrix);
    if(down){const list=this.children;for(let i=0,n=list.length;i<n;i++)if(list[i]._resting)list[i].matrixWorldNeedsUpdate=true;else list[i].updateWorldMatrix(false,true)}}}
/* The High scene replaces much of the older one, which stays where it is with every part masked (layers 0) and so is never drawn, but was still gone through
 * several times for every picture. Whole branches with nothing left to draw rest: they count as hidden and are left out until they wake.
 * leave: objects that never rest themselves, by object or name (with all that is in them). What the game writes to `visible` meanwhile holds when they wake. */
function rest(root,leave=[]){
  const asleep=new Map(),shows=o=>o.isMesh||o.isLine||o.isPoints||o.isSprite||o.isLight;
  const wake=o=>{asleep.get(o)();asleep.delete(o)};
  const sleep=o=>{let want=o.visible;Object.defineProperty(o,'visible',{configurable:true,enumerable:true,get:()=>false,set:v=>{want=v}});o._resting=true;
    asleep.set(o,()=>{Object.defineProperty(o,'visible',{configurable:true,enumerable:true,writable:true,value:want});o._resting=false;o.matrixWorldNeedsUpdate=true})};
  // 2: something to draw, 1: only masked things, 0: nothing at all
  function scan(o){let n=shows(o)?o.layers.mask?2:1:0;if(leave.includes(o.name)&&o.name)return 2;const kids=[];
    for(const c of o.children){const k=scan(c);if(k===1)kids.push(c);if(k>n)n=k}
    if(n===2||o===root||leave.includes(o)){if(asleep.has(o))wake(o);for(const c of kids)if(!asleep.has(c))sleep(c);return 2}
    return n}
  return {look:()=>{scan(root)},wake(){for(const o of [...asleep.keys()])wake(o)},get size(){return asleep.size}}}
/* The lamps of an instanced mesh, by number: a lamp that already has the colour is not written, and the list is sent only if one was. */
function lamps(mesh){const at=mesh.instanceColor,a=at.array;let changed=false;return {
  set(i,r,g,b){const k=i*3;r=Math.fround(r);g=Math.fround(g);b=Math.fround(b);if(a[k]===r&&a[k+1]===g&&a[k+2]===b)return;a[k]=r;a[k+1]=g;a[k+2]=b;changed=true},
  send(){if(!changed)return false;changed=false;at.needsUpdate=true;return true}}}
return {create,onlyMoved,rest,lamps}});
