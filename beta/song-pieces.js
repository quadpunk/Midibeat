/* The split sound of a song, kept as 16-bit files on the device and played one second at a time.
 * A whole song as playable sound takes about 180 MB for four minutes; this holds some six seconds of it.
 * Every piece overlaps the one before it by a few thousandths of a second, where both hold the same sound, so a join is not heard at any tempo. */
'use strict';
(root=>{
const PIECE=1,AHEAD=5,FADE=.005,TAIL=.05;
/* Several tracks of the same length into one file, side by side. Runs in a worker as well, so it uses nothing from outside. */
function pack(tracks,rate){
  const length=tracks[0].length,channels=tracks.length,step=rate*4|0,parts=[];
  const scale=tracks.map(t=>{let m=1;for(let i=0;i<length;i++){const v=t[i]<0?-t[i]:t[i];if(v>m)m=v}return m/32767});
  for(let a=0;a<length;a+=step){const n=Math.min(step,length-a),d=new Int16Array(n*channels);
    for(let c=0;c<channels;c++){const t=tracks[c],k=1/scale[c];for(let i=0,o=c;i<n;i++,o+=channels)d[o]=Math.round(t[a+i]*k)}
    parts.push(new Blob([d]))}
  return {blob:new Blob(parts),scale,length,channels,rate};
}
/* file: what pack() gave. off: where in the song the file begins. */
function create(ctx,file,off=0){
  const {rate:SR,length,channels:C}=file,room=Math.ceil((PIECE+2*TAIL+4*FADE)*SR)+8;let slots=[];
  // seg.a..seg.b of the song, `loops` times over. Piece n counts from the start and v is seconds of song since then.
  const plan=seg=>{const L=seg.b-seg.a,J=Math.max(1,Math.ceil((L-TAIL)/PIECE)),total=J*seg.loops;
    return {total,end:L*seg.loops,at(n){const j=n%J,l=(n-j)/J;return {n,j,s:l*L+j*PIECE,e:l*L+(j===J-1?L:(j+1)*PIECE),pos:seg.a-off+j*PIECE,last:n===total-1}},
      find(v){const l=Math.min(seg.loops-1,Math.floor(v/L+1e-9));return l*J+Math.min(J-1,Math.floor((v-l*L)/PIECE+1e-9))}}};
  async function load(p){
    const from=Math.max(0,Math.floor((p.pos-FADE*2)*SR)),to=Math.min(length,Math.ceil((p.pos+p.e-p.s+TAIL)*SR)),hit=slots.find(x=>x.from===from&&x.to>=to);
    if(hit){hit.kept=true;hit.used=ctx.currentTime;return hit}
    const need=to-from,now=ctx.currentTime;let slot=slots.filter(x=>!x.kept&&x.busy<now-.1&&x.buf.length>=need).sort((a,b)=>a.used-b.used)[0];
    if(slots.length<AHEAD/PIECE+2||!slot){slot={buf:ctx.createBuffer(C,Math.max(need,room),SR),busy:-1};slots.push(slot)}
    slot.from=slot.to=-1;slot.kept=true;slot.used=now;
    try{const d=new Int16Array(await file.blob.slice(from*C*2,to*C*2).arrayBuffer());
      for(let c=0;c<C;c++){const o=slot.buf.getChannelData(c),k=file.scale[c];for(let i=0,q=c;i<need;i++,q+=C)o[i]=d[q]*k;o.fill(0,need)}
      slot.from=from;slot.to=to;return slot
    }catch(e){slot.kept=false;throw e}
  }
  /* zero: the time when v is 0. v: where to begin. outs: [music, low drums, high drums]. */
  function play({seg,zero,v=0,outs,failed}){
    const P=plan(seg),rate=seg.rate,time=x=>zero+x/rate,live=new Set(),split=ctx.createChannelSplitter(C),nodes=[split];
    split.channelInterpretation='discrete';
    if(C===4){const m=ctx.createChannelMerger(2);nodes.push(m);split.connect(m,0,0);split.connect(m,1,1);m.connect(outs[0])}else split.connect(outs[0],0);
    split.connect(outs[1],C-2);split.connect(outs[2],C-1);
    let n=P.find(v),first=true,dead=false,busy=false,timer=0;
    const start=(buf,when,offset,until)=>{const s=ctx.createBufferSource(),g=ctx.createGain();s.buffer=buf;s.playbackRate.value=rate;s.connect(g);g.connect(split);s.start(when,Math.max(0,offset));if(until)s.stop(until);
      const x={s,g};live.add(x);s.onended=()=>{live.delete(x);s.disconnect();g.disconnect()};return x};
    // The sound before a piece, for the overlap. A song that begins at the very start of the file has none.
    const overlap=p=>p.n>0&&p.pos>=FADE*rate*1.5;
    function schedule(p,slot){
      const now=ctx.currentTime,t1=time(p.e),next=p.last?null:P.at(p.n+1),lap=!first&&overlap(p);let t0=time(first?Math.max(p.s,v):p.s);
      if(lap)t0-=FADE;const late=t0<now+.002&&!(first&&t0>=now);if(late)t0=now+.01;first=false;slot.kept=false;
      if(t0>=t1)return;
      const x=start(slot.buf,t0,p.pos+(t0-zero)*rate-p.s-slot.from/SR,p.last?t1+TAIL/rate:t1+(overlap(next)?.002:0)),g=x.g.gain;
      if(lap||late){g.value=0;g.setValueAtTime(0,t0);g.linearRampToValueAtTime(1,t0+FADE)}
      if(next&&overlap(next)&&t1-FADE>t0+FADE){g.setValueAtTime(1,t1-FADE);g.linearRampToValueAtTime(0,t1)}
      slot.busy=t1+TAIL/rate+.05;
    }
    async function fill(until=ctx.currentTime+AHEAD){
      if(busy||dead)return;busy=true;
      try{while(!dead&&n<P.total&&time(P.at(n).s)<until){const p=P.at(n),slot=await load(p);if(dead){slot.kept=false;break}schedule(p,slot);n++}
        if(n>=P.total)clearInterval(timer)}
      catch(e){if(!dead){stop();failed?.(e)}}finally{busy=false}
    }
    function stop(){
      if(dead)return;dead=true;clearInterval(timer);
      for(const x of live){x.s.onended=null;try{x.s.stop()}catch(e){}x.s.disconnect();x.g.disconnect()}live.clear();for(const m of nodes)m.disconnect();
      for(const x of slots)x.busy=-1;
    }
    /* The next seconds as one source, made of what is already read: for the brake when a song is lost. */
    function single(seconds){
      if(dead)return null;const at=ctx.currentTime+.004,from=Math.max(0,(at-zero)*rate),count=Math.ceil(seconds*rate*SR),buf=ctx.createBuffer(C,count,SR);
      for(let k=P.find(from),o=0;k<P.total&&o<count;k++){const p=P.at(k),a=Math.max(p.s,from),f=Math.round((p.pos+a-p.s)*SR),len=Math.min(count-o,Math.round((p.e-a)*SR)),slot=slots.find(x=>x.from>=0&&x.from<=f&&x.to>=f+len);
        if(slot)for(let c=0;c<C;c++)buf.copyToChannel(slot.buf.getChannelData(c).subarray(f-slot.from,f-slot.from+len),c,o);o+=len}
      clearInterval(timer);n=P.total;for(const x of live)try{x.s.stop(at)}catch(e){}
      return start(buf,at,0).s;
    }
    timer=setInterval(()=>fill(),250);const ready=fill();
    return {stop,disconnect(){},single,fill,ready,get waiting(){return live.size}};
  }
  return {play,file,
    /* Reads the beginning in advance, so that the song can start at once. */
    async prime(seg){const P=plan(seg);for(let k=0;k<Math.min(3,P.total);k++)(await load(P.at(k))).kept=false},
    bytes:()=>slots.reduce((s,x)=>s+x.buf.length*C*4,0),
    close(){slots=[]}};
}
const api={pack,create,PIECE,AHEAD};
if(typeof module==='object'&&module.exports)module.exports=api;else root.BBSongPieces=api;
})(typeof window!=='undefined'?window:globalThis);
