#!/usr/bin/env node
// Shoes on the floor, fretting fingers on the strings from below, shadow from above and the prints on the shirts.
'use strict';
const assert=require('node:assert/strict'),path=require('node:path'),www=path.join(__dirname,'../app/src/main/assets/www');
globalThis.THREE=require(path.join(www,'three.min.js'));globalThis.window=globalThis;globalThis.atob||=s=>Buffer.from(s,'base64').toString('binary');const T=THREE,V=(...a)=>new T.Vector3(...a);
const P=globalThis.BBUltraPerformer=require(path.join(www,'ultra-performer.js')),N=globalThis.BBUltraNeon=require(path.join(www,'ultra-neon.js')),B=require(path.join(www,'ultra-band.js'));
for(const i of [...N.BAND,'vocalist'])require(path.join(www,'graphics/ultra-performer-'+i+'-lite.js'));
for(const lead of N.LEADS){
 const b=B.create({kit:N.kit,screen:N.screen,theme:N.THEMES.metal,light:N.STAGE_LIGHT.metal,lead});
 const previous={},range={},shoe={};
 for(let i=0;i<30*36;i++){
  const t=i/30;b.tick(t*2,.8,t,true);
  for(const name of ['singer','guitarist','bassist']){
   const d=b.players[name],{l,r}=d.feet;
   // Count continuous horizontal movements, including the monitor lift and return.
   for(const q of ['l','r']){
    const f=d.feet[q],pose=Math.floor(t*2/8),k=name+q;
    const h=shoe[k]||={x:f.x,z:f.z,pose,count:0,walking:false};
    if(h.pose!==pose){h.pose=pose;h.count=0}
    const walking=Math.hypot(f.x-h.x,f.z-h.z)>1e-7;
    if(walking&&!h.walking)assert(++h.count<=1,k+' stepped twice in pose '+pose+' at '+t);
    Object.assign(h,{x:f.x,z:f.z,walking});
   }
   const width=l.x-r.x;
   if(d.air>.001||l.y-d.info.foot_l.head.y>.10){delete previous[name];continue}
   assert(width>.12,name+' crossed feet '+width);
   const p=previous[name];
   if(p)assert(Math.min(Math.abs(l.x-p.l),Math.abs(r.x-p.r))<.0001,JSON.stringify({name,t,p,l,r}));
   previous[name]={l:l.x,r:r.x};
   const v=range[name]||={min:1,max:0};
   v.min=Math.min(v.min,width);v.max=Math.max(v.max,width);
  }
 }
 console.log(lead,range);
 for(const v of Object.values(range))assert(v.max-v.min>.20&&v.min<.39);
}
