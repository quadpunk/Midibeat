#!/usr/bin/env node
// Menus from a MIDI device: what every model sends, what the messages mean, teaching other devices, and the settings the BeatStep gets for a while.
'use strict';
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict'),www=__dirname+'/../app/src/main/assets/www/midi/',M=require(www+'menu-control.js');
const DB=JSON.parse(fs.readFileSync(www+'devices.json','utf8')).devices,LED=JSON.parse(fs.readFileSync(www+'led-profiles.json','utf8')).profiles;
const NOTES={legacy:n=>n%16<8&&n<120,grid:n=>n>10&&n<89&&n%10>0&&n%10<9,apc:n=>n<64,push:n=>n>35&&n<100};
for(const [id,m] of Object.entries(M.DEVICES)){
  assert(DB.some(d=>d.id===id),id+' is a device of the game');
  for(const k of ['turn','press','back'])assert(m.name[k].length===2&&m.name[k].every(Boolean),id+' says what to use, in both languages');
  assert(m.turn||m.next&&m.prev,id+' can choose');assert(m.turn?.kind==='touch'||m.press.length&&m.back.length);
  const all=[...(m.turn?['cc:'+m.turn.cc]:[]),...(m.next||[]),...(m.prev||[]),...m.press,...m.back];assert.equal(new Set(all).size,all.length,id+': one control, one meaning');
  for(const k of all)assert(/^(cc|note):\d+(@\d+)?$/.test(k)&&parseInt(k.split(':')[1])<128,id+' '+k);
  // A button for the menus is never one of the eight pads that play.
  const c=LED.find(p=>p.device_id===id)?.commands,play=[...(DB.find(d=>d.id===id).start_pads?.notes||[]),...(c?.default_pads||[])];
  const dev=DB.find(d=>d.id===id);for(const k of all)if(k.startsWith('note:')){const [n,ch]=k.split(':')[1].split('@').map(Number);if(ch){assert(dev.start_pads&&dev.start_pads.channel!==ch,id+' '+k+': another channel than the pads');continue}assert(!play.includes(n),id+' '+k+' is a pad');if(c?.layout==='list')assert(!c.notes.includes(n),id+' '+k+' is a pad');if(NOTES[c?.layout]&&id.startsWith('akai-apc-mini'))assert(!NOTES[c.layout](n),id+' '+k+' is in the grid')}
  for(const [k,out] of [['press','press'],['back','back']])for(const x of m[k]){const [t,num]=x.split(':'),[n,ch]=num.split('@'),st=(t==='cc'?0xB0:0x90)+(ch?ch-1:0);assert.equal(M.read(m,[st,+n,127])[out],true);assert.equal(M.read(m,[st+5,+n,127])?.[out],ch?undefined:true,'any channel');assert(M.read(m,[st,+n,0]).idle,'release');if(t==='note')assert(M.read(m,[0x80,+n,64]).idle,'note off')}
  if(m.next){const g=k=>{const [t,n]=m[k][0].split(':');return M.read(m,[t==='cc'?0xB0:0x90,+n,127]).turn};assert.equal(g('next'),1);assert.equal(g('prev'),-1)}
}
assert.equal(M.read(M.DEVICES['arturia-beatstep'],[0x90,36,100]),null,'pads are not for the menus');assert.equal(M.read(null,[0xB0,1,1]),null);assert.equal(M.read(M.DEVICES['arturia-beatstep'],[0xF8]),null);
// Turning: two ways to say "down" for low, 64 in the middle for center.
assert.deepEqual([1,3,127,125,65,66].map(v=>M.delta('low',v)),[1,3,-1,-3,-1,-2]);assert.deepEqual([65,67,63,61].map(v=>M.delta('center',v)),[1,3,-1,-3]);
assert(M.read({turn:{cc:28,kind:'center'}},[0xB0,28,64]).idle);assert.deepEqual([0,127].map(v=>M.read({turn:{cc:21,kind:'pot'}},[0xB0,21,v]).at),[0,1]);
{ // nanoPAD2: a finger on the touch pad. Sideways is CC 1 and height CC 2, both sent as it moves.
  const nano=M.DEVICES['korg-nanopad2'],go=list=>{const f=M.finger(),out=[];for(const [t,cc,v] of list){const r=M.read(nano,[0xB0,cc,v],f,t);if(!r.idle)out.push(r.turn??(r.press?'ok':'back'))}return out};
  const slide=(t,from,to,cc=1,n=20)=>Array.from({length:n+1},(_,i)=>[t+i*10,cc,Math.round(from+(to-from)*i/n)]),sum=l=>go(l).reduce((a,b)=>a+b);
  assert.equal(sum(slide(0,40,100)),5,'right is the next one');assert.equal(sum(slide(0,100,40)),-5,'left is the one before');
  assert.deepEqual(go([[0,1,90],[0,2,30],[600,1,20],[600,2,110]]),[],'put down somewhere else is not a movement');
  assert.deepEqual(go(slide(0,20,120,2)),['ok'],'up opens');assert.deepEqual(go(slide(0,120,20,2)),['back'],'down goes back');assert.deepEqual(go([...slide(0,20,120,2),...slide(210,120,20,2)]),['ok'],'one swipe, one press');
  assert(!go(slide(0,20,110).flatMap(([t,,v])=>[[t,1,v],[t,2,64+Math.round((v-20)*.6)]])).includes('ok'),'a slanting slide only chooses');assert.equal(M.read(nano,[0x90,36,99],M.finger(),0),null)}
const teach=(cc,vals)=>{const t=M.learnTurn();let r=null;for(const v of vals)r ||= t.feed([0xB3,cc,v]);return r};
assert.deepEqual(teach(16,[1,1,2,1,1,1]),{cc:16,kind:'low'});assert.deepEqual(teach(16,[1,2,7,12,17,17]),{cc:16,kind:'low'});assert.deepEqual(teach(28,[65,65,66,65,65,65]),{cc:28,kind:'center'});
assert.deepEqual(teach(21,[60,61,62,63,64,65]),{cc:21,kind:'pot'});assert.deepEqual(teach(48,[0,4,9,13,20,31]),{cc:48,kind:'pot'});assert.equal(teach(7,[1,2]),null,'not yet');
// In the game: setup at start, own settings back at the end, one message at a time; and teaching another device.
(async()=>{
  const wait=ms=>new Promise(r=>setTimeout(r,ms));
  const game=async(devId,name,extra={})=>{const sent=[],notes=[],port={id:'p0',name,state:'connected',send:(b,at)=>sent.push([Math.max(at||0,performance.now()),...b])},el=()=>({append(){},appendChild(x){return x},setAttribute(){},style:{}}),leave=[];
    const w={console,setTimeout,clearTimeout,performance,addEventListener:(n,f)=>n==='pagehide'&&leave.push(f),document:{getElementById:()=>null,createElement:el},navigator:{requestMIDIAccess:async()=>({outputs:new Map([['p0',port]]),inputs:new Map(),onstatechange:null})}};
    w.window=w;vm.createContext(w);for(const f of ['devices-data.js','menu-control.js','devices.js'])vm.runInContext(fs.readFileSync(www+f,'utf8'),w);
    const S={devId,led:true,ledOut:'p0',ledPortManual:true,lang:'en',...extra};w.mbDevices.init({S,notice:t=>notes.push(t),saveS(){},scan(){},laneCount:()=>8,padKey:i=>'1:'+(36+i)});w.mbDevices.ports([name]);await wait(250);
    return {w,S,sent,notes,leave,read:(...d)=>{const r=w.mbDevices.menuRead({data:d,target:{name}});return r&&JSON.parse(JSON.stringify(r))}}};
  const set=(l,p,id)=>l.filter(m=>m[9]===p&&m[10]===id).at(-1)?.[11];
  const b=await game('arturia-beatstep','Arturia BeatStep');
  for(const [p,id,v] of [[1,0x58,8],[3,0x58,102],[1,0x59,8],[3,0x59,103],[1,0x5E,8],[3,0x5E,105],[0x50,1,14],[3,0x30,104],[6,0x30,2]])assert.equal(set(b.sent,p,id),v);
  const at=b.sent.map(m=>m[0]).sort((x,y)=>x-y);assert(at.every((t,i)=>!i||t-at[i-1]>=4.5),'one message at a time');
  assert(!b.sent.some(m=>m[7]===6),'nothing is stored in the device');
  assert.deepEqual(b.read(0xB0,104,1),{turn:1});assert.deepEqual(b.read(0xB0,104,127),{turn:-1});assert.deepEqual(b.read(0xB0,102,127),{press:true});assert.deepEqual(b.read(0xB0,103,127),{back:true});assert.equal(b.read(0x90,36,99),null);assert.deepEqual(b.read(0xB0,105,127),{press:true});
  // Its own sequencer, started with Play: the notes are no pads, a line says so, the press on Stop that ends it is not Back, and the next one is.
  assert.deepEqual(b.read(0x9E,60,100),{skip:true});assert.match(b.notes.at(-1),/Press Stop/);assert.deepEqual(b.read(0x8E,60,0),{skip:true});assert.equal(b.read(0x90,60,100),null,'the same note from a pad counts');
  assert.deepEqual(b.read(0xB0,103,127),{idle:true});assert.equal(b.notes.at(-1),'');assert.deepEqual(b.read(0xB0,103,127),{back:true});
  assert.deepEqual(b.read(0xFA),{skip:true});await wait(2700);assert.equal(b.notes.at(-1),'','gone when it is quiet');assert.deepEqual(b.read(0xB0,103,127),{back:true});
  b.S.map8={'15:36':0};assert.equal(b.read(0x9E,36,100),null,'unless the pads are on that channel');b.S.map8={};
  // It is asked what the pads send and which steps are on: read only, and only what was on is put out and given back.
  {const M2=w=>w.BBMenuControl.DEVICES['arturia-beatstep'],D=M2(b.w),ask=D.ask(true);assert.equal(ask.length,32);assert(ask.every(m=>m[6]===1&&m.length===11));assert.equal(D.ask(false).length,16);
    const msg=(p,id,v)=>[0xF0,0,0x20,0x6B,0x7F,0x42,2,0,p,id,v,0xF7],plain=o=>JSON.parse(JSON.stringify(o));assert.deepEqual(plain(D.answer(msg(3,0x78,35))),{pad:8,value:35});assert.deepEqual(plain(D.answer(msg(0x53,2,127))),{step:2,value:127});assert.equal(D.answer(msg(16,0x78,1)),null);assert.equal(D.answer([0x90,36,1]),null)}
  b.sent.length=0;b.leave.forEach(f=>f());assert.equal(set(b.sent,1,0x58),7);assert.equal(set(b.sent,1,0x59),7);assert.equal(set(b.sent,0x50,1),0);assert.equal(set(b.sent,6,0x30),0,'as before when the game closes');
  const off=await game('arturia-beatstep','Arturia BeatStep',{menuKnob:false});assert(!off.sent.some(m=>m[9]!==16||m[7]!==2),'off: the buttons are left alone');assert.equal(off.read(0xB0,102,127),null);
  // Nothing set up: model not chosen, no pads taught, lights off or never touched. Wheel, Play and Stop work all the same.
  for(const extra of [{led:false,ledPref:{'arturia-beatstep':false}},{led:false},{led:false,fb:'low'}]){const n=await game('auto','Arturia BeatStep',{ledOut:'',ledPortManual:false,input:'virtual',...extra});
    assert.equal(set(n.sent,1,0x58),8,'set up at once');assert.deepEqual(n.read(0xB0,104,1),{turn:1});assert.deepEqual(n.read(0xB0,102,127),{press:true});if(extra.ledPref)assert(!n.sent.some(m=>m[9]===16),'and the lamps are left off')}
  const own=await game('auto','Some Knob Box',{menuCtl:{'port:Some Knob Box':{turn:{cc:9,kind:'pot'},press:['note:3'],back:['note:4']}}});assert.deepEqual(own.read(0xB0,9,127),{at:1});assert.deepEqual(own.read(0x90,3,9),{press:true});assert.equal(own.sent.length,0);
  console.log('PASS menu control: '+Object.keys(M.DEVICES).length+' models, wheels, knobs, arrows, teaching and BeatStep settings')
})().catch(e=>{console.error(e);process.exit(1)});
