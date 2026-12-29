// Runs over neighbouring lanes become one long note that moves; everything else is left alone.
'use strict';
const assert=require('node:assert/strict'),{slides,chart}=require('../app/src/main/assets/www/parts.js');
const run=(lanes,step=.3,o={})=>lanes.map((lane,i)=>({t:1+i*step,end:1+(i+1)*step,lane,...o}));
assert.deepEqual(slides(run([0,1,2])),[{from:0,to:2,end:1.9}]);
assert.deepEqual(slides(run([3,2,1,0])).map(x=>[x.from,x.to]),[[0,3]],'downwards too');
assert.deepEqual(slides(run([0,1,2,3,4,5,6,7])).map(x=>[x.from,x.to]),[[0,4],[5,7]],'eight lanes: five tones at the most');
for(const [why,n] of Object.entries({two:run([0,1]),turn:run([0,1,0,1]),jump:run([0,2,3]),same:run([1,1,1,1]),fast:run([0,1,2,3],.12),slow:run([0,1,2],1.4),bomb:run([0,1,2]).map((x,i)=>i===1?{...x,bomb:true}:x),noEnd:run([0,1,2],.3,{end:undefined}),apart:run([0,1,2]).map(x=>({...x,end:x.t+.1}))}))assert.deepEqual(slides(n),[],why);
// Room to let go before what comes next, and before the song ends.
{const n=[...run([0,1,2]),{t:1.9,end:2.4,lane:0}],[s]=slides(n);assert.equal(s.to,2);assert(Math.abs(s.end-1.8)<1e-9)}
{const n=[...run([0,1,2,3],.15),{t:1.6,end:2,lane:0}];assert.deepEqual(slides(n),[],'nowhere to let go');}
assert(slides(run([0,1,2]),1.9)[0].end<=1.78);
{const notes=Array.from({length:9},(_,i)=>[1+i*.3,1.3+i*.3,40+[0,2,4,5,7,5,4,2,0][i],.9]),c=chart(notes,{part:'guitar',diff:'hard'}).map(x=>({...x,lane:[0,1,3,5].indexOf(x.ins)})),s=slides(c);assert(s.length>=1,JSON.stringify(c.map(x=>x.lane)));for(let i=1;i<s.length;i++)assert(s[i].from>s[i-1].to)}
assert.equal(slides(run([0,2,3])).length,0);assert.equal(slides(run([0,2,3]),99,2).length,1,'eight lanes: two at a time');
console.log('PASS runs over neighbouring lanes become one note');
