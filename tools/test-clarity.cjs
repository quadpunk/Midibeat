/* Sharpness is given up only where that helps. Plays the game's own tickVisualBudget against made-up devices, where a picture takes
 * a fixed time in the processor and a time per point in the graphics chip, with a song that is sometimes heavier. */
const assert=require('node:assert/strict'),path=require('path');process.chdir(path.join(__dirname,'..'));
const fs=require('fs'),vm=require('vm');const h=fs.readFileSync('app/src/main/assets/www/index.html','utf8');const cut=(a,b)=>{const i=h.indexOf(a),j=h.indexOf(b,i);if(i<0||j<0)throw Error(a);return h.slice(i,j)};
const code=cut("function desiredResolution(){","const gpuName=")+"const gpuName=NAME;\n"+cut("/* Simplified for adults on a strong TV box","const cam=new THREE.PerspectiveCamera")+cut("// The level in use. Where","\n}\n")+"\n}\n";
function song({high=true,tv=true,cpu,gpu,noise=.12,seconds=60,seed=1,name='NVIDIA Tegra'}){
 const P=require('../app/src/main/assets/www/render-policy.js'),U=require('../app/src/main/assets/www/ultra.js');let now=0,saved=null;
 const w={BBRenderPolicy:P,BBUltra:U,BBTVUI:{resolution:(w,h,d)=>Math.min(d||1,1,1280/w,720/h)},matchMedia:()=>({matches:false})};
 const c={NAME:name,window:w,innerWidth:960,innerHeight:540,devicePixelRatio:2,TV_MODE:tv,VS_ROLE:0,document:{hidden:false},R:{capabilities:{},setPixelRatio(){} ,getContext(){}},canvas:{style:{}},S:{resolution:'standard',graphics:high?'high':'low',ultra:high},game:{on:true,mode:'game',lastSt:1},$:()=>null,T:x=>x,store:{get:()=>saved,set:(k,v)=>{saved=v}},ENVS:{},envNow:'metal',ADULT:()=>true,highAvailable:()=>high,kidsHighAvailable:()=>false,anyUltra:()=>high,metalAct:()=>'band',selectedEnvironment:()=>'metal',highSplitDisabled:false,kidsSplitDisabled:false,Math,Number,Map,Object,console};
 vm.createContext(c);vm.runInContext(code+';globalThis.b=visualBudget;globalThis.go=beginVisualBudget;globalThis.tick=tickVisualBudget;globalThis.tier=ultraTier;globalThis.C=clarity',c);
 let r=seed;const rnd=()=>{r=(Math.imul(r,1664525)+1013904223)>>>0;return r/4294967296-.5};c.go();const log=[];let last='';
 while(now<seconds*1000){const px=(960*540*c.b.pixel**2/1e5)*(high?c.tier().scale**2+.25:1);let ms=(cpu+gpu*px)*(1+noise*2*rnd())*(1+.15*Math.sin(now/(2000+seed%97*60)+seed));ms=Math.max(16.7,ms);now+=ms;c.b.work=(c.b.work||0)+cpu*.6;c.tick(now);const s=[c.b.pixel,high?c.b.venueLevel:'-',high?c.tier().scale:'-',c.C().state].join(' ');if(s!==last){log.push((now/1000).toFixed(1)+'s: '+s);last=s}}
 return {log,pixel:c.b.pixel,state:c.C().state,scale:high?c.tier().scale:null,level:c.b.venueLevel}}
const many=(o,n=40)=>{const t={sharp:0,soft:0,final:0};for(let i=1;i<=n;i++){const r=song({seconds:70,...o,seed:i*7919});t[r.state]++;
  if(r.state==='sharp'){assert.equal(r.pixel,o.high===false?1280/960:1);if(o.high!==false)assert.equal(r.scale,.8)}
  if(r.state==='final'){assert(r.pixel<.67);if(o.high!==false)assert(r.scale<.8)}}return t};
// The processor holds the pictures back: the sharpness comes back and stays (a wrong guess now and then only means what it was before).
for(const [o,least] of [[{cpu:24,gpu:.2},36],[{cpu:35,gpu:.6},36],[{high:false,cpu:25,gpu:.2},30],[{high:false,cpu:37,gpu:.2},30]]){const t=many(o);assert(t.sharp>=least,JSON.stringify([o,t]))}
// The graphics chip does: never sharp.
for(const o of [{cpu:9,gpu:12},{cpu:9,gpu:7},{high:false,cpu:10,gpu:6}]){const t=many(o);assert.equal(t.sharp,0,JSON.stringify([o,t]))}
// A fast device is never disturbed by a test.
{const r=song({cpu:6,gpu:.5,seed:3});assert.equal(r.state,'soft');assert(!r.log.some(l=>/test/.test(l)));assert.equal(r.pixel,1)}
// A song that ends in the middle of a test leaves the low sharpness as it was.
{const P=require('../app/src/main/assets/www/render-policy.js'),c=P.clarity();for(let i=0;i<4;i++)c.step(1.4,true);assert.equal(c.testing,true);assert.equal(c.rest(),true);assert.equal(c.sharp,false);assert.equal(c.rest(),false)}
console.log('PASS: sharpness stays where fewer pixels do not help, and is given up where they do');
