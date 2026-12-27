/* MIDI-Beat singing: the arithmetic of the reading network, compiled to WebAssembly SIMD by export.py.
 * Pictures are stored as time x pitch x channels (channels a multiple of four). Original MIDI-Beat code, MIT. */
#include <wasm_simd128.h>
typedef v128_t v;
#define L(p) wasm_v128_load(p)
#define S(p,x) wasm_v128_store(p,x)
#define MA(a,b,c) wasm_f32x4_add(a,wasm_f32x4_mul(b,c))
static inline v bend(v x){ /* x*min(max(x+3,0),6)/6 */
  return wasm_f32x4_mul(x,wasm_f32x4_mul(wasm_f32x4_min(wasm_f32x4_max(wasm_f32x4_add(x,wasm_f32x4_splat(3)),wasm_f32x4_splat(0)),wasm_f32x4_splat(6)),wasm_f32x4_splat(1.f/6)));}
/* First layer: every third step in pitch. w is [tap][in][out], unused edges count as silence. */
__attribute__((export_name("first"))) void first(const float*in,int T,int F,int I,const float*w,const float*bias,int KT,int KF,int O,float*out){
  int N=F/3;for(int t=0;t<T;t++)for(int x=0;x<N;x++,out+=O){
    for(int o=0;o<O;o+=4)S(out+o,L(bias+o));
    for(int a=0;a<KT;a++){int q=t+a-KT/2;if(q<0||q>=T)continue;
      for(int b=0;b<KF;b++){int p=x*3+b-3;if(p<0||p>=F)continue;const float*s=in+((long)q*F+p)*I,*k=w+(long)(a*KF+b)*I*O;
        for(int i=0;i<I;i++,k+=O){v m=wasm_v128_load32_splat(s+i);for(int o=0;o<O;o+=4)S(out+o,MA(L(out+o),m,L(k+o)));}}}
    for(int o=0;o<O;o+=4)S(out+o,bend(L(out+o)));}
}
/* Each channel on its own: w is [tap][channel], step D between the taps in time. */
__attribute__((export_name("wide"))) void wide(const float*in,int T,int F,int C,const float*w,const float*bias,int KT,int KF,int D,float*out){
  for(int t=0;t<T;t++)for(int x=0;x<F;x++,out+=C){const float*src[80],*wt[80];int n=0;
    for(int a=0;a<KT;a++){int q=t+(a-KT/2)*D;if(q<0||q>=T)continue;for(int b=0;b<KF;b++){int p=x+b-KF/2;if(p<0||p>=F)continue;src[n]=in+((long)q*F+p)*C;wt[n++]=w+(a*KF+b)*C;}}
    for(int c=0;c<C;c+=8){v s=L(bias+c),r=L(bias+c+4);for(int i=0;i<n;i++){s=MA(s,L(src[i]+c),L(wt[i]+c));r=MA(r,L(src[i]+c+4),L(wt[i]+c+4));}S(out+c,bend(s));S(out+c+4,bend(r));}}
}
/* Channels mixed, then added to what was there: x = bend(x + in*w). w is [in][out]. */
__attribute__((export_name("mix"))) void mix(const float*in,int n,int C,const float*w,const float*bias,float*x){
  for(int p=0;p<n;p++,in+=C,x+=C)for(int o=0;o<C;o+=16){v a=L(bias+o),b=L(bias+o+4),c=L(bias+o+8),d=L(bias+o+12);const float*k=w+o;
    for(int i=0;i<C;i++,k+=C){v m=wasm_v128_load32_splat(in+i);a=MA(a,m,L(k));b=MA(b,m,L(k+4));c=MA(c,m,L(k+8));d=MA(d,m,L(k+12));}
    S(x+o,bend(wasm_f32x4_add(L(x+o),a)));S(x+o+4,bend(wasm_f32x4_add(L(x+o+4),b)));S(x+o+8,bend(wasm_f32x4_add(L(x+o+8),c)));S(x+o+12,bend(wasm_f32x4_add(L(x+o+12),d)));}
}
