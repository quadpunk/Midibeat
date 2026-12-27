'use strict';
const assert=require('node:assert/strict'),www='../app/src/main/assets/www/';
global.window=global;global.THREE=require(www+'three.min.js');
const P=global.BBUltraPerformer=require(www+'ultra-performer.js');
for(let i=-1;i<200;i++){
  assert(Math.abs(P.articulation(i-1e-6,.7)-P.articulation(i,.7))<.001);
  for(let j=0;j<60;j++){const v=P.articulation(i+j/60,.7);assert(v>=0&&v<1)}
}
const starts=new Set();
for(const id of ['singer','vocalist','bassist','guitarist','drummer','percussion','ibiza','metal','neon']){
  require(www+'graphics/ultra-performer-'+id+'-lite.js');
  const d=P.create(id);let first=null;
  for(let i=0;i<240;i++){
    d.express(100+i/60,{focus:1,gx:.18,gy:-.16});
    if(i>15){assert(Math.abs(d.mood.gx-.18)<.026);assert(Math.abs(d.mood.gy+.16)<.012)}
    if(first===null&&d.material.uniforms.face.value.y>.9)first=i;
  }
  assert(first>25&&first<210,id);starts.add(first);d.dispose();
}
assert(starts.size>=6);
console.log('PASS independent blinks, gaze stability and continuous vocal phrasing');
