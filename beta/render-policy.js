/* Pure graphics policy. No input, timing, audio or saved-progress state. */
(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.BBRenderPolicy=api})(typeof globalThis!=='undefined'?globalThis:this,()=>{
'use strict';
function cadence(){
 let last=null,mode=null,deadline=0;
 return function(now,active,hidden=false){
  if(hidden){last=null;mode=null;return false}
  if(active){last=now;mode='active';return true}
  if(mode!=='idle'||last===null||now-last>500){mode='idle';last=now;deadline=now+1000/30;return true}
  if(now<deadline-.75)return false;
  last=now;deadline+=1000/30;if(deadline<now)deadline=now+1000/30;return true;
 }
}
function sample(b,now,idle,hi=false){
 const elapsed=b.last===null?0:now-b.last;b.last=now;const d=Math.min(elapsed,180);
 if(!(elapsed>0&&elapsed<=1000)){if(elapsed>1000){b.last=null;b.n=b.ms=b.slow=b.ema=b.work=0}return null}
 // hi: High-grafik siktar på 60 Hz (≈16,7 ms). Gränserna ligger strax över det så att ett stabilt 60-flöde aldrig
 // klassas som långsamt, men 45-52 fps gör det. Övriga lägen behåller de ursprungliga, mer tolerantta gränserna.
 const threshold=idle?40:hi?18.5:22,target=idle?39:hi?17.8:21,span=idle?2700:hi?1200:1800,share=hi&&!idle?.2:.28;
 b.ema=b.ema?b.ema*.90+d*.10:d;b.n++;b.ms+=d;if(d>threshold)b.slow++;
 if(b.ms<span||b.n<12)return null;
 const slow=b.n>=12&&b.ms/b.n>target&&b.slow/b.n>share&&b.ema>target;
 b.busy=processorBound(b.work||0,b.n,b.ms);b.work=0;b.over=b.ms/b.n/target;b.share=b.slow/b.n;b.n=b.ms=b.slow=0;return slow;
}
// Scene cadence and render-target resolution are independent from the
// authoritative lane refresh. Never move back up a tier during a song.
const venueTiers=Object.freeze([{hz:30,scale:.82},{hz:30,scale:.70},{hz:24,scale:.65},{hz:20,scale:.58},{hz:15,scale:.50}].map(Object.freeze));
function venueTier(level){return venueTiers[Math.max(0,Math.min(venueTiers.length-1,Number(level)|0))];}
function nextVenueLevel(level){return Math.min(venueTiers.length-1,Math.max(0,Number(level)|0)+1);}
// Preserve the original render scale precisely in Standard. Sharp is a
// supersampling request, bounded by 4K pixels and the GPU's render-target size.
function resolutionPixels(mode,w,h,dpr,{tvPixel=null,versus=false,maxSize=8192}={}){
 const original=tvPixel==null?Math.min(dpr,versus?1:w*h>600000?1.25:1.6):tvPixel;
 const base=Math.min(original,1.25);
 if(mode==='economy')return {normal:original*.72,adult:base*.72};
 if(mode!=='sharp'||tvPixel!=null||versus)return {normal:original,adult:base};
 const sharp=Math.max(original,Math.min(2,Math.max(1.5,dpr),Math.sqrt(8294400/Math.max(1,w*h)),maxSize/Math.max(1,w,h)));
 return {normal:sharp,adult:sharp};
}
// Fewer pixels help the graphics chip only. When the processor takes most of the time of a picture they would only make it blurred.
const processorBound=(work,frames,ms)=>frames>=8&&ms>0&&work/ms>=.6;
/* Do fewer pixels help at all? Tried out once everything is as low as it goes and the pictures still come too slowly: full sharpness for
 * a few seconds, against the same few seconds before. As fast (or nearly) means that something else holds the pictures back, and the
 * sharp picture stays. step() is called for every measured stretch of a song. over: picture time against the goal. low: nothing left to lower.
 * Answers 'sharp' (draw everything sharp from now on), 'soft' (back to the lowest) or null (leave it). */
function clarity({N=4,cost=1.12,far=1.6}={}){
 let state='soft',skip=0,low=[],high=[],lost=0;const mean=a=>a.reduce((x,y)=>x+y,0)/a.length;
 return {
  get sharp(){return state!=='soft'&&state!=='final'},get testing(){return state==='test'},get state(){return state},
  /** A new song or another kind of scene: what was half measured does not count. True when a test was cut off. */
  rest(){const cut=state==='test';if(cut)state='soft';skip=0;low=[];high=[];return cut},
  step(over,atLowest){
   if(state==='sharp'||state==='final')return null;
   if(skip>0){skip--;return null}
   if(state==='soft'){
    if(!atLowest){low=[];return null}
    low.push(over);if(low.length>N)low.shift();if(low.length<N||mean(low)<=1)return null;
    state='test';skip=1;high=[];return 'sharp';
   }
   high.push(over);const base=mean(low);
   // Clearly slower: settled. A little slower can be the music's doing, so that gets a second try.
   if(high.length>=2&&mean(high)>base*far||high.length>=N&&mean(high)>base*cost){state=mean(high)>base*1.35||++lost>1?'final':'soft';low=[];skip=1;return 'soft'}
   if(high.length>=N)state='sharp';return null;
  }
 };
}
// The strongest TV boxes have pixels to spare in Simplified: up to 1280 x 720, where other TVs draw 960 x 540.
const tvSharp=(gpu,w,h,dpr)=>/tegra/i.test(gpu||'')?Math.min(dpr||1,1280/Math.max(1,w),720/Math.max(1,h)):0;
function displayFilter(prefs={}){
 const val=(v,lo,hi)=>Number.isFinite(v)?Math.max(lo,Math.min(hi,v)):100;
 const [b,c,s]=[val(prefs.brightness,70,150),val(prefs.contrast,70,150),val(prefs.saturation,0,150)];
 return b===100&&c===100&&s===100?'none':`brightness(${b}%) contrast(${c}%) saturate(${s}%)`;
}
return {cadence,sample,venueTier,nextVenueLevel,resolutionPixels,processorBound,clarity,tvSharp,displayFilter};
});
