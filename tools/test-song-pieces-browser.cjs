/* The split song in pieces sounds as it did in one piece: rendered both ways and compared, at full and slower tempo, looped and from the middle. */
const assert=require('assert'),{open}=require('./ultra-page.cjs');
(async()=>{const app=await open();try{
  const ctx=await app.browser.newContext({serviceWorkers:'block'}),p=await ctx.newPage();await ctx.route('https://lrclib.net/**',r=>r.fulfill({json:[]}));await p.goto(app.url,{waitUntil:'domcontentloaded'});
  const out=await p.evaluate(async()=>{
    const SR=48000,N=SR*12,tr=[0,1,2,3].map(()=>new Float32Array(N));let seed=7;const rnd=()=>(seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296-.5;
    // Tones, noise and hits, partly louder than full scale, as decoded music can be.
    for(let i=0;i<N;i++){const t=i/SR,h=Math.exp(-((t*4)%1)*9);tr[0][i]=.7*Math.sin(2*Math.PI*220*t)+.5*Math.sin(2*Math.PI*3301*t);tr[1][i]=.4*Math.sin(2*Math.PI*330*t)+.2*rnd();tr[2][i]=1.2*h*Math.sin(2*Math.PI*62*t);tr[3][i]=h*rnd()}
    const file=BBSongPieces.pack(tr,SR),res={size:file.blob.size,runs:{}};
    const cases={full:{a:.0,b:10,rate:1,loops:1,v:0},middle:{a:1,b:11,rate:1,loops:1,v:3.37},slow:{a:1,b:9,rate:.7,loops:1,v:0},half:{a:1,b:6,rate:.5,loops:1,v:.5},loop:{a:2,b:4.6,rate:1,loops:3,v:0},slowloop:{a:2,b:4.6,rate:.85,loops:2,v:1.1},loopstart:{a:0,b:2.6,rate:1,loops:3,v:0}};
    for(const [name,c] of Object.entries(cases)){
      const L=c.b-c.a,secs=(L*c.loops-c.v)/c.rate+.2,at=1024/SR,render=async pieces=>{const o=new OfflineAudioContext(4,Math.ceil(secs*SR),SR),m=o.createChannelMerger(4),outs=[0,1,2].map(()=>o.createGain());const two=o.createChannelSplitter(2);outs[0].connect(two);two.connect(m,0,0);two.connect(m,1,1);outs[1].connect(m,0,2);outs[2].connect(m,0,3);m.connect(o.destination);o.destination.channelInterpretation='discrete';
        if(pieces){const s=BBSongPieces.create(o,file,0);const q=s.play({seg:c,zero:at-c.v/c.rate,v:c.v,outs});await q.fill(1e9);await q.ready;await q.fill(1e9);res.bytes=s.bytes()}
        else{const mk=(ch,d)=>{const b=o.createBuffer(ch.length,N,SR);ch.forEach((x,i)=>b.copyToChannel(x,i));const s=o.createBufferSource();s.buffer=b;s.playbackRate.value=c.rate;s.connect(d);const into=c.v%L;if(c.loops>1){s.loop=true;s.loopStart=c.a;s.loopEnd=c.b;s.start(at,c.a+into);s.stop(at+(L*c.loops-c.v)/c.rate)}else s.start(at,c.a+into,L-into+.05)};mk([tr[0],tr[1]],outs[0]);mk([tr[2]],outs[1]);mk([tr[3]],outs[2])}
        return o.startRendering()};
      const [x,y]=[await render(false),await render(true)];const r=res.runs[name]={};
      const end=Math.floor(((L*c.loops-c.v)/c.rate)*SR)+1024;let worst=0,where=0,sum=0,ref=0;
      for(let k=0;k<4;k++){const a=x.getChannelData(k),b=y.getChannelData(k);for(let i=0;i<end-8;i++){const d=Math.abs(a[i]-b[i]);sum+=d*d;ref+=a[i]*a[i];if(d>worst){worst=d;where=i/SR}}}
      r.worst=+worst.toFixed(5);r.at=+where.toFixed(3);r.db=+(10*Math.log10(sum/ref)).toFixed(1)}
    return res});
  console.log(JSON.stringify(out));assert.equal(out.size,48000*12*4*2);
  for(const [n,r] of Object.entries(out.runs))assert(r.db<(/loop$/.test(n)?-32:-60),n+' sounds different: '+JSON.stringify(r));
  console.log('PASS: the song in pieces sounds as in one piece');
}finally{await app.close()}})().catch(e=>{console.error(e);process.exit(1)});
