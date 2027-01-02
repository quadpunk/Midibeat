/* Dance mode, for a dance mat, a D-pad or arrow keys: the four lanes drawn as arrows. Which steps there are is decided in dance.js. Lane by lane: left, down, up, right.
   Only the shape of the notes and the targets is made here; charts, timing and scoring never see it. */
(function(root){
'use strict';
const SIGN=['←','↓','↑','→'],TURN=[Math.PI/2,Math.PI,0,-Math.PI/2];
/* An arrow that points away from the player: head, shoulders and shaft. Half as wide as it is long is easy to tell apart from a distance. */
const POINTS=[[0,-.45],[.44,-.02],[.27,.13],[.125,-.01],[.125,.44],[-.125,.44],[-.125,-.01],[-.27,.13],[-.44,-.02]];
let made=null;
/* The same outline with every edge moved out by d. */
const grown=(d,k=1)=>POINTS.map((p,i)=>{const n=POINTS.length,a=POINTS[(i+n-1)%n],b=POINTS[(i+1)%n],e=(u,v)=>{const x=(v[0]-u[0])*k,z=(v[1]-u[1])*k,l=Math.hypot(x,z);return [z/l,-x/l]},[ax,az]=e(a,p),[bx,bz]=e(p,b),m=Math.max(.35,1+ax*bx+az*bz);return [p[0]*k+d*(ax+bx)/m,p[1]*k+d*(az+bz)/m]});
const path=(o,points)=>{points.forEach(([x,z],i)=>i?o.lineTo(x,-z):o.moveTo(x,-z));o.closePath();return o};
function frame(T,k,inner,outer){const s=path(new T.Shape(),grown(outer,k));s.holes.push(path(new T.Path(),grown(inner,k).reverse()));return new T.ShapeGeometry(s)}
/* body and cap: a note. halo: the edge of a note in a star phrase. rim and shell: the target in front of the player, the coloured outline and the dark one behind it; flat, turned by the one who owns it. */
function geo(){if(made)return made;const T=root.THREE,lay2=g=>{g.translate(0,0,.06);return g},lay=(g,y)=>{g.rotateX(-Math.PI/2);g.translate(0,y,0);return g},solid=(k=1)=>path(new T.Shape(),grown(0,k));
  return made={body:lay(new T.ExtrudeGeometry(solid(),{depth:.085,bevelEnabled:true,bevelThickness:.012,bevelSize:.02,bevelSegments:1}),.012),
    cap:lay(new T.ShapeGeometry(solid(.5)),.118),rim:frame(T,1.06,.03,.085),shell:frame(T,1.06,.01,.105),halo:lay2(frame(T,1,.04,.1))}}
root.BBArrows={SIGN,TURN,geo};
})(globalThis);
