// Shared helpers for the Ultra browser tools: static server, software-WebGL Chromium and a ready game page.
'use strict';
const http=require('node:http'),fs=require('node:fs'),path=require('node:path'),{chromium}=require('playwright');
const root=path.resolve(process.env.BB_WWW||path.join(__dirname,'../app/src/main/assets/www')); // BB_WWW: another version of the game, to compare with
const mime={'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.css':'text/css','.json':'application/json','.webmanifest':'application/manifest+json','.png':'image/png','.mp3':'audio/mpeg','.woff2':'font/woff2'};
// crlf: every text file is served with Windows line ends, as in a program built from a Windows checkout.
async function open({crlf=false}={}){
  const server=http.createServer((q,s)=>{const n=new URL(q.url,'http://x').pathname,f=path.resolve(root,'.'+(n==='/'?'/index.html':n));
    if(!f.startsWith(root+path.sep)||!fs.existsSync(f)||!fs.statSync(f).isFile()){s.writeHead(404);s.end();return}
    s.writeHead(200,{'Content-Type':mime[path.extname(f)]||'application/octet-stream'});if(crlf&&/\.(js|html|css|json|webmanifest|svg|txt)$/.test(f))return s.end(Buffer.from(fs.readFileSync(f,'latin1').replace(/\r?\n/g,'\r\n'),'latin1'));fs.createReadStream(f).pipe(s)});
  await new Promise(r=>server.listen(0,'127.0.0.1',r));
  const system='/opt/pw-browsers/chromium',exe=process.env.BB_CHROMIUM||(fs.existsSync(system)&&fs.statSync(system).isFile()?system:undefined);
  const browser=await chromium.launch({executablePath:exe,args:['--enable-webgl','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--no-sandbox','--autoplay-policy=no-user-gesture-required']});
  return {browser,url:'http://127.0.0.1:'+server.address().port+'/',close:async()=>{await browser.close();server.close()}};
}
async function page(app,settings={},context={viewport:{width:960,height:540}}){
  const ctx=await app.browser.newContext({locale:'en-US',serviceWorkers:'block',...context});
  await ctx.addInitScript(p=>{if(!localStorage.getItem('bb_settings')){localStorage.setItem('bb_settings',JSON.stringify(p));localStorage.setItem('bb_profile',JSON.stringify({nick:'Demo'}))}},
    {lang:'en',input:'virtual',graphics:'high',ultra:true,theme:'adult',adultStyle:'neon',env:'club',cameraMode:'1',lanes:4,diff:'medium',...settings});
  await ctx.route('https://lrclib.net/**',r=>r.fulfill({json:[]})); // tests never ask the real service; a later route takes over
  const p=await ctx.newPage(),errors=[];p.setDefaultTimeout(60000);p.on('pageerror',e=>errors.push(String(e)));
  p.on('console',m=>{if(/Menu render|graphics disabled|assets unavailable|THREE\.WebGL|Graphic cleanup|renderer unavailable/i.test(m.text()))errors.push(m.text().slice(0,900))});
  await p.goto(app.url,{waitUntil:'domcontentloaded'});await p.locator('#start.on #stVirt').waitFor();
  return {ctx,p,errors,status:()=>p.evaluate(()=>window.__bb.graphicsStatus())};
}
async function play(p,fromStart=true){
  if(fromStart)await p.locator('#stVirt').click();await p.locator('#menu.on #bDemo').click();await p.locator('#demo.on [data-demo="short"]').click();await p.locator('#song.on #bSongGo').waitFor();
  await p.locator('#song-tab-play').click();await p.locator('#songModeSeg [data-m="0"]').click();await p.locator('#bSongGo').click();
  await p.waitForFunction(()=>window.__bb.game.on&&window.__bb.game.mode==='game'&&window.__bb.game.lastSt>.5);
}
/* A small drum loop with a tone, different for every seed. */
function wav(seconds,bpm,seed){
  const sr=44100,n=Math.round(seconds*sr),b=Buffer.alloc(44+n*4),beat=60/bpm;let x=seed;const noise=()=>(x=(x*16807)%2147483647)/1073741824-1;
  b.write('RIFF',0);b.writeUInt32LE(36+n*4,4);b.write('WAVEfmt ',8);b.writeUInt32LE(16,16);b.writeUInt16LE(1,20);b.writeUInt16LE(2,22);b.writeUInt32LE(sr,24);b.writeUInt32LE(sr*4,28);b.writeUInt16LE(4,32);b.writeUInt16LE(16,34);b.write('data',36);b.writeUInt32LE(n*4,40);
  for(let i=0;i<n;i++){const t=i/sr,k=t%(2*beat),s=(t+beat)%(2*beat),h=t%(beat/2);let v=.05*Math.sin(t*6.283*(180+seed));v+=.7*Math.exp(-k*18)*Math.sin(6.283*(50*k+6*(1-Math.exp(-k*30))));if(s<.2)v+=.45*Math.exp(-s*22)*noise();if(h<.05)v+=.2*Math.exp(-h*90)*noise();
    const q=Math.max(-32767,Math.min(32767,Math.round(v*30000)));b.writeInt16LE(q,44+i*4);b.writeInt16LE(q,46+i*4)}
  return b;
}
module.exports={open,page,play,wav};
