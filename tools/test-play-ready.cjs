// What Google Play asks of the app: Android 16, an app bundle signed as the APK, a privacy policy that can be reached, and texts that fit.
'use strict';
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict'),read=f=>fs.readFileSync(path.join(__dirname,'..',f),'utf8'),W='app/src/main/assets/www/';
const gradle=read('app/build.gradle'),manifest=read('app/src/main/AndroidManifest.xml'),flow=read('.github/workflows/build-apk.yml');
for(const k of ['compileSdk','targetSdk'])assert(+gradle.match(new RegExp(k+' (\\d+)'))[1]>=36,k);
assert(gradle.includes("applicationId 'se.midibeat.app'"),'the id is for good once the app is on Play, and players keep their songs only with the same id');
assert(read(W+'duel.js').includes("'"+gradle.match(/applicationId '([^']+)'/)[1]+"'"),'challenge links open the app by its id');
// The back key pauses the game through onBackPressed, which Android 16 no longer calls unless the app says so.
assert(!read('app/src/main/java/se/beatblobs/app/MainActivity.java').includes('public void onBackPressed')||/enableOnBackInvokedCallback="false"/.test(manifest),'back key');
assert(manifest.includes('android:appCategory="game"'));assert(!/CAMERA|LOCATION|CONTACTS|AD_ID/.test(manifest),'the policy says that these are not used');assert(/RECORD_AUDIO/.test(manifest)&&/microphone" android:required="false/.test(manifest)&&/onPermissionRequest/.test(read('app/src/main/java/se/beatblobs/app/MainActivity.java'))&&/Mic\/IN/.test(read('app/src/main/assets/www/privacy.html')),'Mic/IN: the microphone is optional, asked for when used, and in the policy');
assert(read('tools/build-android-ci.sh').includes('assembleRelease bundleRelease'));assert(flow.includes('MIDI-Beat-Google-Play.aab')&&flow.includes('"$signer" != "$expected"'));
const policy=read(W+'privacy.html');for(const w of ['id="en"','id="sv"','lrclib.net','Wi-Fi','GitHub Pages','__bbBack'])assert(policy.includes(w),w);
assert(read(W+'sw.js').includes('"privacy.html"'),'offline');assert(read(W+'help.js').includes('privacy.html#'),'reached from the help');
const guide=read('docs/GOOGLE-PLAY.md'),row=n=>guide.split('\n').find(l=>l.startsWith('| '+n)).split('|').slice(2,4).map(s=>s.trim());
for(const t of row('Namn'))assert(t.length<=30,t);for(const t of row('Kort'))assert(t.length<=80,t+' '+t.length);
const png=f=>{const b=fs.readFileSync(path.join(__dirname,'../docs/play',f));return [b.readUInt32BE(16),b.readUInt32BE(20),b.length]};
assert.deepEqual(png('icon-512.png').slice(0,2),[512,512]);assert.deepEqual(png('feature-1024x500.png').slice(0,2),[1024,500]);
const shots=fs.readdirSync(path.join(__dirname,'../docs/play')).filter(f=>f.startsWith('screen-'));assert(shots.length>=4&&shots.length<=8);for(const f of shots){const [w,h,n]=png(f);assert.deepEqual([w,h],[1920,1080],f);assert(n<8e6)}
console.log('PASS: ready for Google Play');
