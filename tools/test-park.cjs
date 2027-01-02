// The Park: a skyline drawn once, a handful of draws for the landscape, the evening follows the song, and an exact restore of what the concert stage replaces.
'use strict';
const assert=require('node:assert/strict'),path=require('node:path'),fs=require('node:fs'),www=path.resolve(__dirname,'../app/src/main/assets/www');
const T=globalThis.THREE=require(path.join(www,'three.min.js'));globalThis.BBUltraNeon=require(path.join(www,'ultra-neon.js'));globalThis.BBUltraIbiza=require(path.join(www,'ultra-ibiza.js'));globalThis.BBUltraMetal=require(path.join(www,'ultra-metal.js'));require(path.join(www,'park.js'));const P=globalThis.BBPark,U=require(path.join(www,'ultra-park.js'));
const a=P.skyline().image,b=P.skyline().image;assert.deepEqual(a.data,b.data,'the same city every evening');assert.ok(a.width*a.height*4<=1024*1024+4,'at most one megabyte');
let lit=0;for(let i=2;i<a.data.length;i+=4)if(a.data[i])lit++;assert.ok(lit>5000,'the houses have windows');
const box=n=>{const m=new T.Mesh(new T.BoxGeometry(1,1,1),new T.MeshBasicMaterial());m.name=n;return m},named=n=>{const g=new T.Group();g.name=n;return g};
for(const menu of [false,true]){
  const g=new T.Group(),stage=named('dj-stage'),rig=named('dj-rig'),score=box('dj-score-display'),band=named('ultra-band-set'),people=box('adult-audience'),floor=box('neon-hall-floor'),tick=[];let done=menu?null:0,level=0;
  rig.add(box('desk'),score);band.add(box('singer'));stage.add(box(''),rig,band);g.add(stage,people,floor);
  const park=P.scenery({g,stage,tick,menu,dz:menu?-6:-49,dy:menu?1.2:3.2,groundAt:()=>level,done:()=>done});let draws=0;park.traverse(o=>{if(o.isMesh)draws++});assert.ok(draws<=5,'landscape: '+draws+' draws');
  for(const f of tick)f(1,0,0);const first=P.night.value;if(!menu){assert.ok(first<.1);done=.5;for(const f of tick)f(2,0,0);assert.ok(P.night.value>first+.2);done=.95;for(const f of tick)f(3,0,0);assert.ok(P.night.value>.97,'dark at the end of the song')}else assert.ok(first>.2&&first<.5);
  // The trees stand on the lawn also when it is lowered toward the stage.
  const m=new T.Matrix4(),at=new T.Vector3(),trunk=park.getObjectByName('park-trunk');level=-1.5;for(const f of tick)f(4,0,0);trunk.getMatrixAt(0,m);assert.ok(Math.abs(at.setFromMatrixPosition(m).y+1.5)<1e-5);
  // Nothing of the landscape stands in the aisle or on the stage.
  const plain=trunk.count-15;let hedge=0;for(let i=0;i<trunk.count;i++){trunk.getMatrixAt(i,m);at.setFromMatrixPosition(m);if(i>=plain){hedge++;assert.ok(at.z<(menu?-10.9:-58),'the hedge stands behind the stage')}else assert.ok(Math.abs(at.x)>(menu?6:14),'tree at '+at.x+' '+at.z)}assert.ok(hedge>=8,'a hedge closes the view behind the stage, in both graphics profiles');
  const E={style:'metal',park:true,g,stage,groundAt:()=>level},before=new Map();g.traverse(o=>before.set(o,o.layers.mask));assert.equal(U.mount({style:'metal',g,stage},{menu}),null,'only in the park');
  const v=U.mount(E,{menu});v.set(false);assert.equal(v.parts.length,0,'nothing is built until High is shown');v.set(true,{vol:.5});v.tick(1,1,1,true);v.tick(1.05,1,1.03,true);
  assert.equal(rig.children[0].layers.mask,0);for(const o of [score,people,floor,band.children[0]])assert.notEqual(o.layers.mask,0,o.name+' stays');
  let n=0,bad=0;v.parts[0].traverse(o=>{if(!o.isMesh||!o.visible)return;n++;if(o.isInstancedMesh)for(const x of o.instanceMatrix.array)if(!Number.isFinite(x))bad++});assert.equal(bad,0);assert.ok(n<=18,'stage: '+n+' draws');
  const tubes=v.parts[0].getObjectByName('ultra-park-tubes');assert.ok(tubes.geometry.parameters.openEnded,'a closed end has no side normal and would spoil the picture');
  // Every tube of light stands on something and is held at its upper end.
  {const q=new T.Matrix4(),p=new T.Vector3(),low=menu?0:level,top=menu?7.5:12.3;let stands=0;for(let i=0;i<tubes.count;i++){tubes.getMatrixAt(i,q);const e=[-.5,.5].map(y=>p.set(0,y,0).applyMatrix4(q).y).sort((a,b)=>a-b);if(e[1]-e[0]<.2)continue;stands++;assert.ok(e[0]<low+.6,'tube begins in the air at '+e[0]);assert.ok(e[1]>top-3.4,'tube ends in the air at '+e[1])}assert.equal(stands,12)}
  v.set(false);for(const [o,k] of before)assert.equal(o.layers.mask,k,o.name);assert.equal(v.parts[0].visible,false);
}
// A DJ alone has broad steps from the lawn to the booth: each wider and lower than the one above, the lowest on the ground.
{const boxes=[],kit=()=>({box:(at,size)=>boxes.push([at,size]),cyl(){},beam(){},build(){}});U.terraces(kit,{},null,{half:9,foot:3,rear:6,fore:1.75});const steps=boxes.filter(([,s])=>s[0]>5&&s[1]>.5&&s[2]>3).map(([a,s])=>({w:s[0],top:a[1]+s[1]/2,low:a[1]-s[1]/2,front:a[2]+s[2]/2}));
 assert.equal(steps.length,4);steps.forEach((s,i)=>{assert.ok(Math.abs(s.low+3)<1e-6);if(i)assert.ok(s.w>steps[i-1].w&&s.top<steps[i-1].top&&s.front>steps[i-1].front)});assert.ok(Math.abs(steps[0].top)<1e-6&&Math.abs(steps[3].w-18)<1e-6);
 const neon=fs.readFileSync(path.join(www,'ultra-neon.js'),'utf8');assert.ok(neon.includes("solo=()=>E.park&&has('neon')?'neon':'metal'"),'the DJ of the park is the one from Neon')}
const html=fs.readFileSync(path.join(www,'index.html'),'utf8'),sw=fs.readFileSync(path.join(www,'sw.js'),'utf8');for(const f of ['park.js','ultra-park.js']){assert.ok(html.includes('<script src="'+f+'?build='),f);assert.ok(sw.includes('"'+f+'"'),f+' offline')}
const C=require(path.join(www,'concert.js'));assert.equal(C.sceneOf('metal').metalVenue,'hall');assert.equal(C.sceneOf('park').metalVenue,'park');
console.log('PASS the park: one skyline, few draws, evening follows the song, trees on the ground, exact restore');
