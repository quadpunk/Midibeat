'use strict';
// The chart for acoustic drums: drums struck together are asked for together.
const assert=require('node:assert/strict'),fs=require('node:fs');globalThis.BBMicEngine={};(0,eval)(fs.readFileSync(__dirname+'/../app/src/main/assets/www/mic-in.js','utf8'));
const C=(l,h)=>BBMic.drumChart(l.map(([t,ins])=>({t,ins})),h).map(n=>n.t+':'+n.ins).join(' ');
assert.equal(C([[1,0],[1,1],[1.5,3]]),'1:0 1:1 1.5:3','kick and snare together');
assert.equal(C([[1,3],[1,1],[2,0],[2.01,4]]),'1:1 2:0','the drum is asked for, not the hi-hat over it');
assert.equal(C([[1,3],[1,1],[2,0],[2.01,4]],true),'1:3 1:1 2:0 2.01:3','all of it for those who want it hard');
assert.equal(C([[1,0],[1.06,1],[1.12,3]],true),'1:0 1.12:3','a stroke needs time');assert.equal(C([[1,3],[1,4],[1,2],[1,7]],true),'1:3','one of each, and only the drums that are heard');
console.log('PASS drums together');
