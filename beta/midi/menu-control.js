/* Menus from a MIDI device: a wheel or a knob chooses, one button presses, one goes back. SPDX-License-Identifier: MIT
 * read(map,data) turns a message into {turn}, {at}, {press}, {back} or null. No focus, no screen and no settings in here: index.html does what it says. */
(function(root,make){const api=make();if(typeof module==='object'&&module.exports)module.exports=api;root.BBMenuControl=api})(typeof globalThis!=='undefined'?globalThis:this,function(){
'use strict';
// A control is 'cc:number' or 'note:number' on any channel, or with '@channel' where a pad has the same number on another one. turn.kind: low = 1 up and 127 or 65 down, center = around 64, pot = a knob with an end stop, 0-127, touch = a touch pad: sideways here, up and down in turn.up.
// The names are what is printed on the device: [Swedish, English].
const PLAY=['Play','Play'],STOP=['Stop','Stop'];
const arrows=(up,down,left,right,k='cc')=>({next:[k+':'+down],prev:[k+':'+up],press:[k+':'+right],back:[k+':'+left],name:{turn:['pilarna ▲ ▼','the arrows ▲ ▼'],press:['►','►'],back:['◄','◄']}});
// BeatStep: Stop sends machine control, Shift is only for the sequencer and the large knob has end stops. While the game uses it the buttons send ordinary numbers and the knob has no stops.
// Play also starts the BeatStep's own sequencer (manual 2.2.4), whose notes were taken for pads: it was heard as a kick that played by itself. So Shift opens, and Play is only understood if it is pressed all the same.
// The sequencer gets a channel of its own (seq, 0-15), so that its notes can be told from the pads.
// These settings are not stored in the device: a memory recalled on it, or the cable out and in, brings its own back.
const BS=(p,id,v)=>[0xF0,0,0x20,0x6B,0x7F,0x42,2,0,p,id,v,0xF7],bsKey=(id,cc)=>[BS(1,id,8),BS(3,id,cc),BS(4,id,0),BS(5,id,127),BS(6,id,1)];
// Asks for the note of every pad (03) and every step of the sequencer (53). The steps only the first time: after that they are off because of us.
const BS_ASK=steps=>[...Array(steps?32:16)].map((_,i)=>[0xF0,0,0x20,0x6B,0x7F,0x42,1,0,i<16?3:0x53,i<16?0x70+i:i-16,0xF7]);
const BS_ANSWER=d=>{if(d.length!==12||BS(0,0,0).some((v,i)=>(i<8||i===11)&&d[i]!==v))return null;const [p,id,value]=[d[8],d[9],d[10]];return p===3&&id>=0x70&&id<0x80?{pad:id-0x70,value}:p===0x53&&id<16?{step:id,value}:null};
const KNOB1=['ratt 1','knob 1'];
const DEVICES={
  'arturia-beatstep':{turn:{cc:104,kind:'low'},press:['cc:105','cc:102'],back:['cc:103'],seq:14,ask:BS_ASK,answer:BS_ANSWER,step:(i,v)=>BS(0x53,i,v),
    setup:[BS(0x50,1,14),...bsKey(0x5E,105),...bsKey(0x58,102),...bsKey(0x59,103),BS(3,0x30,104),BS(6,0x30,2)],restore:[BS(0x50,1,0),BS(1,0x5E,1),BS(1,0x58,7),BS(3,0x58,2),BS(1,0x59,7),BS(3,0x59,1),BS(6,0x30,0),BS(3,0x30,7)],name:{turn:['den stora ratten','the large knob'],press:['Shift','Shift'],back:STOP}},
  'arturia-minilab-3':{turn:{cc:28,kind:'center'},press:['cc:118'],back:['cc:106'],name:{turn:['den stora ratten','the large knob'],press:['samma ratt','the same knob'],back:['Shift + pad Stop','Shift + pad Stop']}},
  'akai-fire':{turn:{cc:118,kind:'low'},press:['note:25','note:51'],back:['note:52'],name:{turn:['Select-ratten','the Select knob'],press:['samma ratt eller Play','the same knob or Play'],back:STOP}},
  'akai-mpc-studio-mk2':{turn:{cc:100,kind:'low'},press:['note:111@1','note:82@1'],back:['note:81@1'],name:{turn:['hjulet','the wheel'],press:['hjulet eller Play','the wheel or Play'],back:STOP}},
  'akai-apc40-mk2':{turn:{cc:47,kind:'low'},next:['note:95'],prev:['note:94'],press:['note:91','note:96'],back:['note:97'],name:{turn:['Cue Level eller pilarna ▲ ▼','Cue Level or the arrows ▲ ▼'],press:PLAY,back:['◄','◄']}},
  'ableton-push':{turn:{cc:14,kind:'low'},next:['cc:47'],prev:['cc:46'],press:['cc:85','cc:45'],back:['cc:44'],name:{turn:['ratten längst till vänster eller pilarna ▲ ▼','the leftmost knob or the arrows ▲ ▼'],press:PLAY,back:['◄','◄']}},
  'presonus-atom':{turn:{cc:14,kind:'low'},next:['cc:89'],prev:['cc:87'],press:['cc:109','cc:103'],back:['cc:111'],name:{turn:KNOB1,press:PLAY,back:STOP}},
  'presonus-atom-sq':{turn:{cc:29,kind:'low'},next:['cc:89'],prev:['cc:87'],press:['cc:109'],back:['cc:111'],name:{turn:['det stora hjulet','the large wheel'],press:PLAY,back:STOP}},
  'novation-launchkey-mk3':{turn:{cc:21,kind:'pot'},next:['cc:107'],prev:['cc:106'],press:['cc:115'],back:['cc:116'],name:{turn:KNOB1,press:PLAY,back:STOP}},
  'novation-launchkey-mk2':{turn:{cc:21,kind:'pot'},press:['cc:115'],back:['cc:114'],name:{turn:KNOB1,press:PLAY,back:STOP}},
  'novation-launchkey-mini-mk3':{turn:{cc:21,kind:'pot'},press:['cc:115'],back:['cc:103'],name:{turn:KNOB1,press:PLAY,back:['◄','◄']}},
  'korg-nanopad2':{turn:{cc:1,kind:'touch',up:2},press:[],back:[],name:{turn:['dra åt höger eller vänster på pekplattan','slide right or left on the touch pad'],press:['svep uppåt','swipe up'],back:['svep nedåt','swipe down']}},
  'novation-launch-control-xl':arrows(104,105,106,107),'novation-launch-control':arrows(114,115,116,117),
  'akai-apc-mini':arrows(64,65,66,67,'note'),'akai-apc-mini-mk2':arrows(104,105,106,107,'note'),
  'novation-launchpad-pro-mk3':arrows(80,70,91,92),
};
DEVICES['ableton-push-2']=DEVICES['ableton-push'];
for(const id of ['original','s','mini-mk1','mini-mk2','mk2'])DEVICES['novation-launchpad-'+id]=arrows(104,105,106,107);
for(const id of ['x','mini-mk3','pro-mk1'])DEVICES['novation-launchpad-'+id]=arrows(91,92,93,94);
/** How far a wheel without end was turned: the size is speed, not clicks, so it is only used for values and not for buttons. */
function delta(kind,v){if(kind==='center')return v-64;return v<64?v:v>=96?v-128:-(v-64)}
function key(d){const cmd=d[0]&0xF0;return cmd===0xB0?'cc:'+d[1]:cmd===0x90||cmd===0x80?'note:'+d[1]:null}
const pressed=d=>(d[0]&0xF0)!==0x80&&d[2]>0;
/** A finger on a touch pad. It tells only where it is, so a pause of a quarter of a second is a new touch and the first place is where it starts from. */
function finger(){let last=-1e9,side=null,up=null,done=false;return (axis,v,now)=>{
  if(now-last>250){side=up=null;done=false}last=now;
  if(axis==='up'){if(up==null)up=v;if(!done&&Math.abs(v-up)>=45){done=true;return v>up?{press:true}:{back:true}}return {idle:true}}
  if(side==null)side=v;const n=Math.trunc((v-side)/12);if(done||!n)return {idle:true};side+=n*12;up=null;return {turn:n,key:true}}} // up starts over here, so a slanting slide sideways is no swipe
/** → {turn:n} wheel, {at:0-1} knob with an end stop, {press}, {back}, {idle:true} for a control of ours that says nothing now, or null for something else. */
function read(map,d,touch,now=0){
  if(!map||!d||d.length<3)return null;const k=key(d);if(!k)return null;
  if(map.turn?.kind==='touch'&&touch){const axis=k==='cc:'+map.turn.cc?'side':k==='cc:'+map.turn.up?'up':null;return axis?touch(axis,d[2],now):null}
  if(map.turn&&k==='cc:'+map.turn.cc){if(map.turn.kind==='pot')return {at:d[2]/127};const n=delta(map.turn.kind,d[2]);return n?{turn:n}:{idle:true}}
  for(const [name,out] of [['next',{turn:1,key:true}],['prev',{turn:-1,key:true}],['press',{press:true}],['back',{back:true}]])if(map[name]?.includes(k)||map[name]?.includes(k+'@'+((d[0]&15)+1)))return pressed(d)?out:{idle:true};
  return null}
/** Finds out what a turned control sends. feed(data) → null until it is clear, then {cc,kind}. The player turns it to the right. */
function learnTurn(){const seen=new Map();return {feed(d){
  if((d[0]&0xF0)!==0xB0)return null;const a=seen.get(d[1])||[];a.push(d[2]);seen.set(d[1],a);if(a.length<6)return null;
  const same=a.some((v,i)=>i&&v===a[i-1]),span=Math.max(...a)-Math.min(...a),center=a.every(v=>v>=48&&v<=80);
  if(!same&&(span>=a.length-1))return {cc:d[1],kind:'pot'}; // every value is new and on its way somewhere
  return {cc:d[1],kind:center?'center':'low'}}}}
return {DEVICES,read,finger,delta,key,pressed,learnTurn};
});
