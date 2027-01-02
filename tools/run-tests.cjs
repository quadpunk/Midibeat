#!/usr/bin/env node
// Run the repository's regression checks concurrently. Same checks as CI; exits non-zero on any failure.
//   node tools/run-tests.cjs            CPU + jsdom tests
//   node tools/run-tests.cjs --browser  also the full-browser tests (software WebGL)
'use strict';
const {spawn}=require('node:child_process'),fs=require('node:fs'),os=require('node:os'),path=require('node:path');
const root=path.resolve(__dirname,'..'),browser=process.argv.includes('--browser');
// Need a browser or a running server, so not part of the default CPU run.
const heavy=new Set(['test-guide-browser.cjs','test-arrows-browser.cjs','test-pause-still-browser.cjs','test-whole-sound-browser.cjs','test-mic-in-browser.cjs','test-mic-delay-browser.cjs','test-mic-song-browser.cjs','test-mic-leak-browser.cjs','test-drum-cache-browser.cjs','test-singer-intro-browser.cjs','test-nas-browser.cjs','test-song-pieces-browser.cjs','test-song-pieces-game-browser.cjs','test-outro-browser.cjs','test-scenes-browser.cjs','test-memory-browser.cjs','test-menu-control-browser.cjs','test-only-moved-browser.cjs','test-update-old-browser.cjs','test-parts-browser.cjs','test-parts-hold-browser.cjs','test-parts-hold-midi-browser.cjs','test-parts-slide-browser.cjs','test-scene-batch-browser.cjs','test-menu-touch-browser.cjs','test-reduced-motion-browser.cjs','test-startup-browser.cjs','test-social-browser.cjs','test-coop-browser.cjs','test-awake-browser.cjs','test-lane-look-browser.cjs','test-percussion-browser.cjs','test-neon-room-browser.cjs','test-ultra-browser.cjs','test-ultra-venues.cjs','test-line-ends-browser.cjs','test-fullscreen-browser.cjs','test-privacy-browser.cjs','test-shared-songs-browser.cjs','test-ultra-kids-browser.cjs','test-camera-fade-browser.cjs','test-midi-guide-browser.cjs','test-ultra-recovery-browser.cjs','test-versus-browser.cjs','test-results-browser.cjs','test-lan-browser.cjs','test-perf-log-browser.cjs','test-input-pause-browser.cjs','test-menu-music-browser.cjs','test-update-browser.cjs','test-play-rules-browser.cjs','test-studio-browser.cjs','test-concert-browser.cjs','test-lyrics-browser.cjs','test-pad-show-browser.cjs','test-party-browser.cjs']),manual=new Set(['test-local-audio.cjs']);
const all=fs.readdirSync(__dirname).filter(f=>/^test-.*\.cjs$/.test(f)&&!manual.has(f));
const jobs=all.filter(f=>!heavy.has(f)).map(f=>['node',['tools/'+f]]);
for(const a of [['tools/check_public.py'],['tools/set-version.py','--check'],['tools/build-midi-db.py','--check'],['tools/sync-studio.py','--check'],['tools/test-private-build-check.py']])jobs.push(['python3',a]);
const env={...process.env};
const local=path.join(__dirname,'startup-test/node_modules');
if(fs.existsSync(local))env.NODE_PATH=[env.NODE_PATH,local].filter(Boolean).join(path.delimiter);
let failed=0;
const run=([cmd,args])=>new Promise(done=>{
  const t=Date.now(),p=spawn(cmd,args,{cwd:root,env});let out='';
  p.stdout.on('data',d=>out+=d);p.stderr.on('data',d=>out+=d);
  p.on('close',code=>{const name=args.join(' ');console.log((code===0?'PASS ':'FAIL ')+name+' '+(Date.now()-t)+'ms');if(code!==0){failed++;console.log(out.split('\n').slice(-25).join('\n'))}done()});
});
async function pool(list,n){const q=[...list];await Promise.all(Array.from({length:n},async()=>{while(q.length)await run(q.shift())}))}
(async()=>{
  await pool(jobs,Number(process.env.BB_JOBS)||Math.max(2,os.cpus().length));
  // Browser tests have wall-clock waits: two at most, so software WebGL is not starved.
  if(browser)await pool(all.filter(f=>heavy.has(f)).map(f=>['node',['tools/'+f]]),2);
  console.log('SKIP test-local-audio.cjs (needs tools/start-local.py running)'+(browser?'':'; browser tests need --browser'));
  console.log(failed?failed+' FAILED':browser?'ALL PASSED':'PASSED, BUT WITHOUT THE BROWSER TESTS (--browser)');process.exitCode=failed?1:0;
})();
