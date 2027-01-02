#!/usr/bin/env node
// The performers' faces: blinks at a human pace, gladness most of the time, mouths that shape what is sung, and a face that stands still when time does.
'use strict';
const path=require('node:path'),fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict'),{numbers}=require('./face-check.cjs'),www=path.resolve(__dirname,'../app/src/main/assets/www');
const c=vm.createContext({console,atob,performance});c.window=c.self=c.globalThis=c;for(const f of ['three.min.js','ultra-performer.js'])vm.runInContext(fs.readFileSync(path.join(www,f),'utf8'),c);const P=c.BBUltraPerformer,L=require(path.join(www,'lyrics.js'));
const mid=w=>P.viseme(w,.5);
assert(mid('oo')[1]>.9&&mid('see')[0]>.6&&mid('ah')[4]>.8,'o rounds, e widens, a opens');assert(P.viseme('mamma',.02)[3]>.9&&P.viseme('mamma',.3)[4]>.8,'lips meet for m');
for(const w of ['','!','Hallå','knights','123'])for(let u=0;u<=1;u+=.1)assert(P.viseme(w,u).every(Number.isFinite),w);
{let most=0,last=null,x=[];for(let ph=0;ph<64;ph+=1/60){const v=P.vowel(ph,null);assert.deepEqual([...v],[...P.vowel(ph,null)]);if(last)most=Math.max(most,...v.map((a,j)=>Math.abs(a-last[j])));last=v;x.push(v[3])}assert(most<.4,'mouth never snaps '+most);assert(Math.max(...x)>.9,'lips meet now and then')}
{const song=[[1,'Hello my friend'],[4,''],[5,'hej då']];assert.equal(L.word(song,.5),null);assert.equal(L.word(song,1.1)[0],'Hello');assert.equal(L.word(song,4.5),null);assert.equal(L.word(song,5.1)[0],'hej');assert.equal(L.word(null,1),null);assert.equal(L.word(song,60),null)}
const rows=numbers();console.table(rows);
for(const r of rows){assert(r.finite,r.id);assert(r.same,r.id+' stands still when time does');assert(r.blinks>=7&&r.blinks<=26,r.id+' blinks '+r.blinks);assert(r.shut>=.03&&r.shut<.16,r.id+' a blink is short '+r.shut);assert(r.glad>.45,r.id+' is glad '+r.glad);assert(r.still<1.5,r.id+' never freezes '+r.still);assert(r.step<.2,r.id+' no jumps '+r.step);assert(r.glances>15,r.id+' looks around')}
assert(new Set(rows.map(r=>[r.blinks,r.glad,r.glances].join())).size===rows.length,'nobody has the same face as another');
console.log('PASS: faces');
