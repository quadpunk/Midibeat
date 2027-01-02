/* The song, taken out of the microphone. The game knows what it plays. How that sounds in the microphone, after loudspeaker, room and delay, is
   learnt while the song plays, and subtracted: what is left is the player. Nothing is stored.
   A frequency domain Kalman filter in parts of 512 samples: it learns fast when only the song is heard and holds still when the player plays. */
(function(root){
'use strict';
const N=512,M=1024,H=N+1;
/** Real transform of M samples, done as a complex one of half the size. */
function transform(){
 const n=M/2,re=new Float64Array(n),im=new Float64Array(n),cos=new Float64Array(M/2+1),sin=new Float64Array(M/2+1),turn=new Uint16Array(n);
 for(let i=0;i<=M/2;i++){cos[i]=Math.cos(2*Math.PI*i/M);sin[i]=Math.sin(2*Math.PI*i/M)}
 for(let i=0,b=Math.log2(n);i<n;i++){let x=i,y=0;for(let k=0;k<b;k++){y=y<<1|x&1;x>>=1}turn[i]=y}
 function run(sign){
  for(let i=0;i<n;i++){const j=turn[i];if(j>i){let t=re[i];re[i]=re[j];re[j]=t;t=im[i];im[i]=im[j];im[j]=t}}
  for(let size=2;size<=n;size*=2){const h=size/2,q=M/size;for(let k=0;k<h;k++){const c=cos[k*q],s=sign*sin[k*q];
   for(let i=k;i<n;i+=size){const j=i+h,x=re[j]*c-im[j]*s,y=re[j]*s+im[j]*c;re[j]=re[i]-x;im[j]=im[i]-y;re[i]+=x;im[i]+=y}}}
 }
 return {
  to(x,R,I,o=0){for(let i=0;i<n;i++){re[i]=x[2*i];im[i]=x[2*i+1]}run(-1);
   for(let k=0;k<=n;k++){const a=k%n,b=(n-k)%n,er=(re[a]+re[b])/2,ei=(im[a]-im[b])/2,or=(im[a]+im[b])/2,oi=(re[b]-re[a])/2;R[o+k]=er+or*cos[k]+oi*sin[k];I[o+k]=ei+oi*cos[k]-or*sin[k]}},
  back(R,I,x,o=0){for(let k=0;k<n;k++){const b=n-k,er=(R[o+k]+R[o+b])/2,ei=(I[o+k]-I[o+b])/2,dr=(R[o+k]-R[o+b])/2,di=(I[o+k]+I[o+b])/2,or=dr*cos[k]-di*sin[k],oi=dr*sin[k]+di*cos[k];re[k]=er-oi;im[k]=ei+or}
   run(1);for(let i=0;i<n;i++){x[2*i]=re[i]/n;x[2*i+1]=im[i]/n}}};
}
/** Where in time the song comes back, 0 to 0.7 s: a coarse filter at a sixteenth of the rate, learnt all the time. Its tallest part is the delay. */
function finder(sr){
 const D=16,rate=sr/D,T=Math.round(rate*.7),w=new Float32Array(T),x=new Float32Array(2*T),lag=f=>{let a=0,b=0;const k=1-Math.exp(-2*Math.PI*f/sr);return v=>{a+=k*(v-a);b+=k*(a-b);return b}},l1=lag(900),l2=lag(900);
 let n=0,at=0,px=0,pd=0,power=0,seen=0,best=-1,same=0,heard=0;
 return {put(m,r){const a=l1(r),d=l2(m);if(++n<D)return;n=0;
   // The difference between neighbours evens out the bass of music.
   const u=a-.9*px,v=d-.9*pd;px=a;pd=d;at=at?at-1:T-1;power+=u*u-x[at]*x[at];x[at]=x[at+T]=u;
   if(power<1e-7){if(power<0)power=0;return}let y=0;for(let i=0;i<T;i++)y+=w[i]*x[at+i];const e=v-y,k=.35*e/(power+1e-6);for(let i=0;i<T;i++)w[i]+=k*x[at+i];
   heard++;if(++seen<rate*.25)return;seen=0;let p=0,s=0;for(let i=0;i<T;i++){const q=w[i]*w[i];s+=q;if(q>w[p]*w[p])p=i}
   const clear=w[p]*w[p]*T/(s+1e-12);if(clear<25){same=0;return}if(Math.abs(p-best)<=3)same++;else{best=p;same=1}},
  /** The delay in samples once it has been the same three times, otherwise -1. */
  get delay(){return same>=3?best*D:-1}};
}
/** put(mic,refs,out,n): n samples in, n out, `late` samples later; gone gets what was taken out. refs: the channels of the song. */
function canceller(sr,channels=2,{span=.17}={}){
 const P=Math.ceil(span*sr/N),C=channels,F=transform(),find=finder(sr),LEAD=Math.round(.006*sr),
  long=Math.ceil((.75*sr+M)/N)*N,ring=Array.from({length:C},()=>new Float32Array(long)),mic=new Float32Array(N),done=new Float32Array(N),taken=new Float32Array(N),
  Xr=Array.from({length:C},()=>new Float64Array(P*H)),Xi=Array.from({length:C},()=>new Float64Array(P*H)),Wr=Xr.map(()=>new Float64Array(P*H)),Wi=Xr.map(()=>new Float64Array(P*H)),V=Xr.map(()=>new Float64Array(P*H)),
  t=new Float64Array(M),Yr=new Float64Array(H),Yi=new Float64Array(H),Er=new Float64Array(H),Ei=new Float64Array(H),noise=new Float64Array(H),under=new Float64Array(H),A=.9993;
 let fill=0,wr=0,head=0,delay=-1,turn=0,ref=0,out=0,song=0,left=0;
 const start=()=>{for(let c=0;c<C;c++){Wr[c].fill(0);Wi[c].fill(0);Xr[c].fill(0);Xi[c].fill(0);V[c].fill(0);for(let p=0;p<P;p++)V[c].fill(.25*Math.exp(-3*p/P),p*H,p*H+H)}noise.fill(0)};start();
 function block(){
  const d=find.delay;if(d>=0&&(delay<0||Math.abs(d-LEAD-delay)>.012*sr)&&!(delay===0&&d<LEAD)){delay=Math.max(0,d-LEAD);start()}
  let me=0;for(let i=0;i<N;i++)me+=mic[i]*mic[i];
  if(delay<0){done.set(mic);taken.fill(0);left=me/N;song=0;return}
  head=(head+P-1)%P;const o=head*H;
  for(let c=0;c<C;c++){let s=(wr-delay-M+2*long)%long;const r=ring[c];for(let i=0;i<M;i++){t[i]=r[s];if(++s===long)s=0}F.to(t,Xr[c],Xi[c],o)}
  Yr.fill(0);Yi.fill(0);under.fill(0);
  for(let c=0;c<C;c++)for(let p=0;p<P;p++){const x=(head+p)%P*H,w=p*H,a=Xr[c],b=Xi[c],g=Wr[c],h=Wi[c],v=V[c];
   for(let k=0;k<H;k++){const ar=a[x+k],ai=b[x+k],gr=g[w+k],gi=h[w+k];Yr[k]+=ar*gr-ai*gi;Yi[k]+=ar*gi+ai*gr;under[k]+=(ar*ar+ai*ai)*v[w+k]}}
  F.back(Yr,Yi,t);let ee=0,yy=0;
  for(let i=0;i<N;i++){const y=t[N+i],e=mic[i]-y;done[i]=e;taken[i]=y;ee+=e*e;yy+=y*y;t[i]=0}
  // Worse than doing nothing: leave the sound alone and learn on.
  song=yy/N;left=ee/N;
  for(let i=0;i<N;i++)t[N+i]=done[i];F.to(t,Er,Ei);if(ee>me*1.5)done.set(mic);
  for(let k=0;k<H;k++){const q=Er[k]*Er[k]+Ei[k]*Ei[k];noise[k]=noise[k]?.8*noise[k]+.2*q:q;under[k]=1/(.5*under[k]+noise[k]+1e-7)}
  for(let c=0;c<C;c++)for(let p=0;p<P;p++){const x=(head+p)%P*H,w=p*H,a=Xr[c],b=Xi[c],g=Wr[c],h=Wi[c],v=V[c];
   for(let k=0;k<H;k++){const ar=a[x+k],ai=b[x+k],m=v[w+k]*under[k];
    g[w+k]=A*(g[w+k]+m*(ar*Er[k]+ai*Ei[k]));h[w+k]=A*(h[w+k]+m*(ar*Ei[k]-ai*Er[k]));
    v[w+k]=A*A*Math.max(0,1-.5*m*(ar*ar+ai*ai))*v[w+k]+(1-A*A)*(g[w+k]*g[w+k]+h[w+k]*h[w+k])+1e-12}}
  // Each part is an answer of N samples and no more: three parts are tidied each time.
  for(let q=0;q<3*C;q++){turn=(turn+1)%(P*C);const c=turn%C,w=(turn-c)/C*H;F.back(Wr[c],Wi[c],t,w);t.fill(0,N);F.to(t,Wr[c],Wi[c],w)}
 }
 return {late:N,get delay(){return delay},
  /** Power of the song that was taken out, and of what is left, in the last block. */
  get song(){return song},get left(){return left},
  put(a,refs,o,gone,n=a.length){for(let i=0;i<n;i++){const x=a[i];let r=0;for(let c=0;c<C;c++){const v=refs[c]?refs[c][i]:refs[0]?refs[0][i]:0;ring[c][wr]=v;r+=v}find.put(x,r/C);if(++wr===long)wr=0;o[i]=done[fill];if(gone)gone[i]=taken[fill];mic[fill]=x;if(++fill===N){fill=0;block()}}}};
}
root.BBLeak={canceller,finder,transform,N};
if(typeof module==='object'&&module.exports)module.exports=root.BBLeak;
})(globalThis);
