#!/usr/bin/env node
// Who won, the challenge in a link (nothing lost, nothing dangerous let in) and the list of players on a device.
'use strict';
const assert=require('node:assert/strict'),path=require('node:path'),www=path.resolve(__dirname,'../app/src/main/assets/www'),D=require(www+'/duel.js'),P=require(www+'/players.js');
const kim={name:'Kim Å',score:12345,acc:934,cnt:[90,8,1,2],combo:77,failed:false},alex={name:'Alex',score:9000,acc:801,cnt:[60,20,11,10],combo:31,failed:false};
// The winner: more points, but whoever did not get through the song loses.
assert.deepEqual([D.winner(kim,alex),D.winner(alex,kim),D.winner(kim,{...kim}),D.winner({...kim,failed:true},alex),D.winner({...kim,failed:true},{...alex,failed:true})],[0,1,-1,1,0]);
// Results from another device: only what belongs there.
assert.deepEqual(D.side({name:'  A\u202eb<b> ',score:5.4,acc:2000,cnt:[1,2,3],combo:'x',failed:'yes',html:'<img>'}),{name:'Ab<b>',score:5,acc:null,cnt:null,combo:null,failed:false});
for(const bad of [null,1,{},{score:-1},{score:NaN},{score:'9'},{score:1e12}])assert.equal(D.side(bad),null);
// How the score grew: rising, exact at the end, level where nothing was hit.
const steps=[];steps[2]=100;steps[10]=600;steps[23]=990;const c0=D.curve(steps,1000),s={score:1000,curve:c0};assert.equal(c0.length,24);assert.equal(D.at(s,0),0);assert.equal(D.at(s,1),1000);assert(Math.abs(D.at(s,3/24)-100)<=9);assert(Math.abs(D.at(s,8/24)-100)<=9);assert(Math.abs(D.at(s,11/24)-600)<=9);for(let p=0,l=0;p<=1;p+=.01){const v=D.at(s,p);assert(v>=l);l=v}assert.equal(D.curve([],0),'A'.repeat(24));
// There and back.
const own={song:{name:'Björk – Jóga “live”',dur:305.27,hash:'0123456789abcdef'},diff:'adv',lanes:8,chart:'bass',extra:'nobombs+quick',hard:true,accurate:true,seg:{a:10.5,b:90,rate:.85,loops:2},notes:321,me:{...kim,curve:c0},vs:alex};
const demo={song:{demo:'short'},diff:'veryeasy',lanes:4,chart:'auto',extra:'normal',hard:false,accurate:false,seg:null,notes:101,me:{...alex,curve:c0},vs:null};
for(const c of [own,demo]){const l=D.link(c),r=D.read('Hej! Kolla:\n'+l+' Puss');assert(l.startsWith('https://quadpunk.github.io/Midibeat/#u='));assert(l.length<520,'length '+l.length);const {code,...rest}=r;assert.deepEqual(rest,c);assert(l.endsWith(code));assert.deepEqual(D.read('midibeat://c?u='+code),r);assert.deepEqual(D.read('#u='+code),r)}
console.log('link lengths',D.link(demo).length,D.link(own).length);
assert.equal(D.base({protocol:'https:',hostname:'quadpunk.github.io',origin:'https://quadpunk.github.io',pathname:'/Midibeat/beta/index.html'}),'https://quadpunk.github.io/Midibeat/beta/');for(const h of ['evil.example','quadpunk.github.io.evil.example'])assert.equal(D.base({protocol:'https:',hostname:h,origin:'https://'+h,pathname:'/'}),'https://quadpunk.github.io/Midibeat/');
// Nothing there, cut off, changed, or from a later version.
assert.equal(D.read('hello'),null);assert.equal(D.read(''),null);assert.equal(D.read(null),null);const l=D.link(demo);assert.deepEqual(D.read(l.slice(0,-12)),{error:'broken'});assert.deepEqual(D.read(l.replace(/u=(.{30})./,(a,b)=>'u='+b+(a.at(-1)==='x'?'y':'x'))),{error:'broken'});
const sum=s=>{let h=2166136261;for(let i=0;i<s.length;i++)h=Math.imul(h^s.charCodeAt(i),16777619)>>>0;return h.toString(36)},forge=a=>{const b=Buffer.from(typeof a==='string'?a:JSON.stringify(a)).toString('base64url');return D.read('#u='+b+'.'+sum(b))},good=JSON.parse(Buffer.from(D.encode(own).split('.')[0],'base64url'));
assert.equal(forge(good).me.name,'Kim Å');assert.deepEqual(forge([2,...good.slice(1)]),{error:'newer'});
const swap=(i,v)=>{const a=structuredClone(good);a[i]=v;return a};for(const [i,v] of [[1,['','5','x']],[1,'../x'],[1,['x',5,'zz']],[1,{}],[2,9],[2,'0'],[3,6],[4,7],[5,'<img>'],[5,'__proto__'],[8,[0,1e9,1,1]],[8,[5,2,1,1]],[8,[0,9,3,1]],[8,'x'],[9,0],[9,1.5],[10,null],[10,['',1]],[10,['Kim',-4]],[11,[]],[11,7]])assert.deepEqual(forge(swap(i,v)),{error:'broken'},i+' '+JSON.stringify(v));
for(const t of ['{}','null','[1','[]','"aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa"','[1,2,3,4,5,6,7,8,9,10,11,12,13,14]'])assert.deepEqual(forge(t.padEnd(24)),{error:'broken'});
for(let n=0;n<3000;n++){const a=structuredClone(good),k=n%a.length;a[k]=[null,{},[],'x',-1,1e99,true,[[[]]],{toString:1}][Math.floor(Math.random()*9)];const r=forge(a);assert(r.error||r.me.name)}
// Players: damaged lists are read, a backup loses nobody.
assert.deepEqual(P.clean('x'),[]);assert.deepEqual(P.clean([null,{nick:1},{nick:''},{nick:'x'.repeat(17)},{nick:'Kim',favs:['a','a',1,''],diff:'zz',lanes:5,used:'x'},{nick:'Kim'}]),[{nick:'Kim',created:0,used:0,favs:['a'],diff:'',lanes:0}]);
const m=P.merge([{nick:'Kim',created:50,used:9,favs:['a'],diff:'easy',lanes:4}],[{nick:'Kim',created:20,used:99,favs:['b','a'],diff:'hard',lanes:8},{nick:'Alex',favs:['c']}]);assert.deepEqual(m,[{nick:'Kim',created:20,used:99,favs:['a','b'],diff:'easy',lanes:4},{nick:'Alex',created:0,used:0,favs:['c'],diff:'',lanes:0}]);
console.log('PASS: winner, results from outside, score over time, challenge links and players');
