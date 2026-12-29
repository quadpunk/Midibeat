// Time for tests that wait: it jumps to the next timer as soon as everything else has been done. A slow computer, or one whose timers
// are coarse (Windows wakes a program about every 15.6 ms), then gives the same answer as a fast one, and nobody has to wait.
'use strict';
const later=setImmediate;
module.exports=function(){
  let now=0,id=0,going=false;const due=new Map();
  function step(){let next=null;for(const t of due.values())if(!next||t.at<next.at||t.at===next.at&&t.id<next.id)next=t;
    if(!next){going=false;return}
    due.delete(next.id);now=next.at;later(step);next.f(...next.a)} // promises are settled before the next step
  return {performance:{now:()=>now,timeOrigin:0},clearTimeout:x=>{due.delete(x)},
    setTimeout(f,ms=0,...a){const t={id:++id,at:now+Math.max(1,Number(ms)||0),f,a};due.set(t.id,t);if(!going){going=true;later(step)}return t.id}};
};
