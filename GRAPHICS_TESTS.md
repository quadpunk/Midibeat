## M79: the Windows build

`test-midi-led-profiles.cjs` failed on the Windows runner (16 messages, 15 expected). The failure was repeated here with timers rounded up to 15.6 ms. With the simulated clock (`tools/virtual-clock.cjs`) 24 of 24 runs pass with such timers, eight at a time, and three faults planted in the light code are still caught. The Windows program itself was not built here.

## M78: lyrics in Kids

The 65 quick tests pass. The lyrics browser test passes in all its parts, with a new part for Kids: nothing is asked for on the internet until the switch is turned on, and neither theme changes the other's. The part that measures where the words stand in Kids now turns the switch on first. The other browser tests were not repeated, and no Android build was made here.

## M77: the menu

Script per picture in the settled menu, before M76 and now, two runs each side by side (software WebGL): Metal 5.8 and 4.9 ms before, 4.7 and 4.2 ms now; Neon 4.0 and 3.7 ms before, 2.9 and 3.3 ms now. The crowd, integration and only-moved (Metal) tests pass; the full browser run was not repeated. All 65 quick tests pass on the final code, and so do the lyrics, co-op, social and results browser tests after the change of the Android app's ID. No Android build was made here.

## M76 local checks

Software WebGL in a container. Only the script time can be compared; it says nothing about a real graphics chip.

| Scene | Script per picture before | after |
|---|---|---|
| Metal | 9.5 ms | 6.7 ms |
| Neon | 7.5 ms | 6.0 ms |
| Ibiza | 6.3 ms | 5.0 ms |

One run of about 12 seconds each, 480×270. In Metal 1,413 of 1,542 mesh objects were never drawn (764 belong to the older scene that High replaces); they were still gone through several times for every picture.

- `test-only-moved-browser.cjs`: the place of every drawn object and every bone is compared with one worked out from the beginning, in the menu, during a song, with three cameras, in portrait, and after switching to 2D and back.
- `test-menu-control.cjs`, `test-menu-control-browser.cjs`: 26 models; the whole game from the first start with nothing but a pretended BeatStep.
- Full run with browser tests: 101 passed the first time. Four failed: three scene tests did not load the new module, and one chose the wrong checkbox after a new one was added above it. The tests were corrected and all four pass.
- Not done: menu control on any real device, and the rebuilt Windows program without the MIDI question (the code passes `cargo check` for Windows, and has not been run).

## M75 local checks

New `test-coop.cjs`: every sound goes to exactly one half of the drum kit, no two players get the same instrument, shared points and audience, the weighted result, and records with damaged contents and from backups. New `test-coop-browser.cjs`: a whole song together with the record afterwards, one audience that ends the song for both, small screens upright and face to face, and a team with the bass, where a song without singing gives that player half the drum kit instead. It also checks that Versus and Solo are as before. New `test-awake-browser.cjs`: the page asks for the screen to stay on only while somebody plays and for five minutes after, as a browser and as the Windows program.
In the short demo the halves get 63 and 37 notes a minute on Very easy, 96 and 61 on Medium and 128 and 157 on Expert (kick, snare and toms; hi-hat and cymbals).
The new Windows function was compiled for Windows by itself. The whole program was not built, and neither it nor co-op has been tried on real devices.
The browser tests ran in both versions, 72 runs: 70 passed at the first attempt. One failure was a real fault: when a version from before M53 is replaced, a slow device could show the menu for a moment between two loading screens. The loading screen now stays until the page has loaded itself again, and `test-update-old-browser.cjs` waits longer so that it finds this every time. The other was `test-awake-browser.cjs`, where the game's own check ran in between; the test now stops it. Both passed when run again, as did the tests of start, update and co-op and the CPU tests in both versions. After that the lamps of the Arturia BeatStep were corrected. `test-midi-led-profiles.cjs` has a simulated BeatStep that loses messages closer than 2 ms and puts out its red light on release: the old code leaves pads 3 and 7 lit and others dark, as in the owner's picture, and the new code does not. Not tried on the real device.

## M74 local checks

New `test-duel.cjs`: who wins, results from another device with wrong or dangerous contents, the score over time, and challenge links there and back, cut off, changed, from a later version and with 3,000 random faults. New `test-social-browser.cjs`: players added, switched, renamed and removed with records and achievements in the right hands, favourites per player, renamed songs that are still recognised when added again, and a challenge sent from one browser, opened and played in another, answered, and read by the first; also with a song that is missing and then added under another name. `test-lan-browser.cjs` found that a Wi-Fi match ended in the menu instead of the result, because the result module was loaded after the one that needed it. Fixed.
Seen on pictures: the new pages upright and on low wide screens. On low screens the cards have two facts a row, so both are seen whole.
The Android code was compiled, not run. Not done: sending and opening a challenge on a phone, and Versus on two real devices.
Challenge links point to the public web address, so a friend without the app needs a version there with M74.
Tone names of the bass, counted with the game's own code on one minute each of 50 free test songs with known notes: 89 % of the strokes that were found have the right name, 95 % or more in half of the songs, 50 % or less in a tenth of them. These are synthesized songs; recordings are likely to be harder. Hiding unsure tones hardly helped, so all are shown. `test-parts.cjs` and `test-parts-browser.cjs` check what is written and when it changes.
The browser tests ran in both versions, 68 runs: 62 passed at the first attempt. One of the six was a fault in the version without instruments, where the results page did not open after a song; fixed. Four were tests that looked for the old name line, pressed the first button in the song list or counted the new request for challenges; they were adapted. `test-update-old-browser.cjs` counted two loading screens once, probably because the files were given a new stamp while it ran. All six, and seven others near the changes, passed when run again, as did the CPU tests in both versions.

## M73 local checks

New `test-parts-slide.cjs`: which runs become one note, and that repeated notes, turns, jumps, very fast or slow runs and gaps do not. New `test-parts-slide-browser.cjs`, in Simplified and High: pressed pad by pad, one hand in the air between the pads, the next pad pressed long before, one finger dragged over the glass, never followed, and let go too early on the first and the second pad. Points, streak, misses and stray hits are compared each time. `test-parts-hold-midi-browser.cjs`: pads found out in the middle of a song get every tone of the runs back.
Counted with the guitar engine on 70 songs with four lanes: the middle one has 5.5 runs a minute on Hard and 6.4 on Expert, a tenth of them has 10 or more, and there are nearly none on the easier levels. About 7 % fewer separate notes.
Not done: physical touch screens and pads.
`test-scene-batch-browser.cjs`: the same moment drawn part by part and together in Metal, Neon and Ibiza, menu and song: no pixel differs in the songs, and at most two of 129,600 when parts begin to move, hide, or change material or shape. The check before each picture took 0.13 ms on the test computer.
From a performance log of a SHIELD TV Pro before this change: 27 pictures a second in Simplified with 838 parts and 24 ms of processor time, 41 in High with 130 parts and 15 ms, and Simplified had gone down to 624 x 351 without getting faster. `test-render-policy.cjs` has that case. `test-midi-devices.cjs`: a port without pads seen first hands over to the learned ones.
Not done: a new log from the SHIELD with this version.

All browser tests ran in both versions: 65 of 66 passed at the first attempt. `test-update-browser.cjs` timed out in the version without instruments and then passed two of three times; the version with instruments passed all four. The M72 code hangs in the same place now and then, so this is not new: reloading the page within the second when an update takes over can leave the page loading, although the server has answered. A new load worked.
Fixed after the M73 packages were made: the page asks the new worker to take over only when nothing is being loaded. `test-update-browser.cjs` hung 4 of 21 times before and 0 of 21 after, with three running at once. `test-update-old-browser.cjs` now loads the page again 0.4 s late, as a slow device does: the M72 code then mixed old and new scripts every time tried, the new code never.

## M72 local checks

`test-artist-coat.cjs`: only the masked singer has mask and coat, both follow the skeleton (the coat the legs, the mask the jaw), they reach from the calf to the collar and out to the wrist, there are no sunglasses over the mask, and the model stays within its size. `test-ultra-moments.cjs`: this singer never leaves the floor. `test-ultra-show.cjs`: the menu goes nearly dark with two searchlights left and opens again, much milder for players who want less motion.
`test-lyrics.cjs`: 36 ways of naming a file, most of them as download sites do. A song named the way such sites do found its 54 lines with the real lyrics service. `test-lyrics-browser.cjs` expects a second search when the first answer is of another length; what was found is still not asked for again.
`test-shared-songs-browser.cjs`: songs handed over by another Android app, one and many, the same ones not twice, tracks of one song together, and the search box in a long list. The Android side is compiled and its manifest linked, and the hand-over itself is simulated.
Not done: sharing from a file manager with a NAS on a real phone or tablet.

## M71 local checks

New `test-fullscreen-browser.cjs`: the button is in both top bars, really switches the browser to full screen and back, and is absent in the Android app and where a browser has no full screen. In the Windows program it asks for the state, sends the switch and follows the answer in both languages. On 360 pixels it is an icon and the bar stays inside the screen. `test-parts-hold-browser.cjs` also covers the hold notes of the bass and the guitar. Counted with the shipped engine on 14 bass and guitar readings of real songs: 1-38 % of the notes on Easy are held, 0-26 % on Hard. `cargo check` for Windows passes.
Android: signed APK and AAB built with Android 16 (API 36) and a throwaway key, release lint passes, 53.7 MB. New `test-play-ready.cjs` and `test-privacy-browser.cjs`.
Not done: the program itself on a Windows computer, and the Android 16 build on a phone or a TV.

## M70 local checks

The Windows program from the build workflow held every text file with CR LF, so the size check in `fetchHighSource()` refused the graphics files. New `test-line-ends-browser.cjs` serves the whole game that way: it fails on M69 and passes now in Neon, Ibiza and Metal. `.gitattributes` keeps files byte for byte in a checkout.
The browser tests were left out of the runs for M69 and are run now, in both variants. `run-tests.cjs` says so when they are left out.
They showed that Chart Studio did not start in the variant with vocals, bass and guitar: `sync-studio.py` copied the instrument buttons along. It now leaves them out and stops if they come back.
Not done: a program built on Windows with this change.

## M69 local checks

`test-ultra-moments.cjs`: a flight accelerates at 9.8 m/s² at 52 to 176 beats a minute, lasts at most 0.37 s, and starts and ends without a kick. The side jump travels 20 to 34 cm with the feet together, the jump on the spot less than 10 cm, and both throw the arms up. When the song stops in the middle of a jump, everybody lands and stands.
Limits changed because bodies now move faster on purpose: `test-ultra-motion.cjs` measures the hips sideways (12 mm per picture as before) and up and down (16 mm, change 10 mm) apart, and the DJ's dance by itself (18 mm); `test-ultra-footing.cjs` allows feet 8.5 cm per picture in the air (6 cm on the floor as before). `test-ultra-stage.cjs` now counts the actions of each DJ apart.
`test-ultra-venues.cjs`: the Neon DJ is chosen in Ibiza, seen alone behind the desk, stored, and changed back. `test-ultra-hero.cjs`: the menu camera stays above the heads. `test-ultra-kids.cjs`: ten misses a second give a head shake at most every 2.2 s.
Not done: physical devices.

## M68 local checks

New `tools/test-ultra-show.cjs`: all eight programmes are used, lamps swell and go out, no lamp and not the whole row rises more than 2.4 times a second at 70 to 220 beats a minute, the change between dark and light at most 0.6 times a second, and with reduced motion the stage never goes dark.
`test-ultra-moments.cjs` follows the new clap (every other beat, held, palms flat and face to face) and the faster winding. `test-ultra-hands.cjs` has a limit of its own for hair while headbanging (12 cm per picture; 5 cm as before otherwise). `test-ultra-weight.cjs` measures the strum against the guitar and leaves out the winding arm.
The Ibiza venue draws 14 parts instead of 16: the four sails are one, the smoke is new. The shafts of light are worked out per corner of a grid, not per pixel.
Not done: physical devices.

## M67 local checks

New `tools/test-ultra-weight.cjs`: the chest follows the hips by 100 to 170 ms (0 to 15 ms before), the strum is 1.4 times as fast down as up, the hem trails by at most 3 cm, the shoulders rise before the voice, and sticks and forearms are inside a cymbal 0.15 % of the time at most (the left stick was inside the hi-hat 10.6 % of the time before). `test-ultra-motion`, `-living`, `-footing`, `-hands`, `-moments`, `-transitions` and `-percussion` pass with unchanged limits. Looked at picture by picture in Chromium with software WebGL.
Not done: physical devices.

## M64 local checks

Vocals, 14 songs kept apart from the training: 67.2 % of the notes start within 0.05 s (61.7 % before) and 78.1 % within 0.1 s (76.2 %). Eight instrumentals: 0 to 3 notes a minute.

## M66 local checks

`run-tests.cjs`: all passed. `test-parts-browser.cjs`: the guitar has notes of its own and is played in the real game. The buttons were looked at on 360 x 740 and 740 x 360.
Guitar, note starts on songs the engine was not trained on (F score, within 50 ms): 74 % on average over twelve songs (51 to 91 %); a plain attack finder without training reaches 67 %. Best in songs the guitar leads; it adds notes where the guitar rests while others play. A thirteenth song whose guitar part is hardly heard gives almost no notes, and the game asks first.
Not done: physical devices, MIDI pads.

## M63 local checks

Second listening with 90, 80 and 70 % of the limits, on songs kept apart from the training: the three vocal parts below 60 notes a minute all reach it with about the same share of right notes, and three mixes without vocals stay below 35. `test-parts.cjs` covers the rule.

## M62 local checks

Bass limit that follows the song, on 14 songs kept apart from the training: 77.3 % of the notes start within 0.05 s (77.4 % before). `test-parts.cjs` holds the limit in place. In mixes without a bass part more low notes are made up than before.

## M61 local checks

`test-parts.cjs`: fixed gate, instant and missing note off, and a person's presses, told apart. `test-parts-hold-midi-browser.cjs`: known kit, unknown pads found out before and during a song, choosing by hand. Simulated MIDI only, no physical kit.

## M60 local checks

`test-parts-hold-browser.cjs`: too few notes asks first (both answers and the back key), long vocal notes give points while held, letting go too early or too late is a miss, on time is not, and hold notes can be turned off. `test-parts.cjs`: length of the notes and the limits of 60 and 80 a minute.
Not done: physical devices, MIDI pads.

## M59 local checks

Chromium with software WebGL; no physical phone, tablet or TV. `run-tests.cjs`: all passed. Also passed: `test-ultra-clearance-browser`, `test-percussion-browser`, `test-menu-small-browser`, `test-ultra-venues`, `test-startup`, `test-cold-boot`, `test-update-browser`. New: `test-artist-wardrobe.cjs` (no bare skin under a hoodie, no striped clothes, hair and hats in the crowd, the singers' arms and hips, the rocking bass) and the hall before a song in `test-crowd-audio.cjs`. Two faults were found and corrected: the hips swung too fast between pictures, and the bassist's fingers left the strings while the bass rocked.
Vocals and bass on 14 songs the engine was not trained on, average for a start within 0.05 s: bass 77 % (40 to 96 %), vocals 62 % (32 to 79 %; 76 % within 0.1 s). Bass in distorted music and vocals that glide are the weakest.
The speakers were looked at in all three venues at three points of the beat. The crowd's sounds were tested in code, not listened to.

## M58 local checks

`test-lyrics-browser.cjs` (PART=edition): the loading screen waits for the text; played before it is ready, the text is shown, moves during the song, and is written to the library afterwards. A real shortened song was also tried with the real search and the real analysis: 13 s longer loading on this computer, and 40 s into the song when started at once. Not tried on a physical phone.

## M57 local checks

`test-parts.cjs` and `test-parts-browser.cjs`: vocals and bass from audio to lanes with the trained weights.

Vocals and bass, note starts on songs the engine was not trained on (F score, within 50 ms): bass 76 % on average over eight songs (43 to 91 %), vocals 61 % over seven songs (76 % within 100 ms). Weakest with a droning bass and with soft or doubled voices.

`run-tests.cjs` was run while the computer was overloaded: `test-menu-small-browser.cjs` and `test-ultra-clearance-browser.cjs` timed out there and passed when run again on their own.

Chromium with software WebGL; no physical phone, tablet or TV. `test-ultra-moments.cjs`: both guitarists reach out forward with a long arm and the finger along it. `test-ultra-living.cjs`: the trousers. `test-play-rules-browser.cjs` (PART=high or low): hit rings in Simplified, Adult and Kids, gone from the drawing afterwards. `test-lyrics.cjs`: other editions, moved, cut and unrelated text. `test-lyrics-browser.cjs` (PART=edition): a shortened song in the real game, kept, and an answer from an older version asked for again; PART=solo: distance to the lanes on four screens.

## M56 local checks

Chromium with software WebGL; no physical phone, tablet or TV. New in `test-ultra-living.cjs`: singer and guitarist face each other during the duet, microphone at the lips, and go back. `test-ultra-stage.cjs` counts the duet apart from the planned actions. `test-artist-skin.cjs`: the bassist has the singer's tone, the Neon DJ is a shade darker.

## M55 and M54 local checks

Chromium with software WebGL; no physical phone, tablet or TV. The real M51 and M53 were updated to M55 with neon in High (3D): one loading screen per start, new scripts from the next start at the latest. `test-update-old-browser.cjs` is new and repeats this with a page and worker made to behave like the old ones. `test-ultra-living.cjs` also covers skirt, beard, torn jeans, creases at the knees only and the wrist. `test-artist-skin.cjs` leaves out the singer's bare legs, which were trousers in the model.

## M53 local checks

Chromium 141 with software WebGL. Empty browser profile had one page load and one cover dismissal. Offline restart passed. Simulated A/B/C update loaded new scripts and performer without a second boot. Prior delayed update reproduced the second navigation. No physical Android or TV checks.
At 120 BPM the stance test counted at most one horizontal movement per shoe per pose for nine poses per lead. The motion check at 124 BPM measured at most 11.8 mm per frame for the vocalist at 30 fps. Transition sweep ran before the final timing tweak. No new assets.

- PASS artist-focus
- PASS artist-skin
- PASS artist-stance
- PASS dj-face
- PASS ultra-footing
- PASS ultra-hands
- PASS ultra-living
- PASS ultra-moments
- PASS ultra-motion
- PASS ultra-percussion
- PASS ultra-performers
- PASS ultra-stage
- PASS ultra-transitions
- PASS startup, cold boot, offline restart, update browser, logo, high cache, public files and version

## M52 local checks

Chromium 141 software WebGL previews in docs/ultra/m52-*.png. Skin comparison left original and right tinted. Stage preview is an isolated band render. Tests include 18 model variants and both lead singers. Physical device performance unmeasured.

- PASS artist-focus
- PASS artist-skin
- PASS artist-stance
- PASS dj-face
- PASS ultra-footing
- PASS ultra-hands
- PASS ultra-living
- PASS ultra-moments
- PASS ultra-motion
- PASS ultra-percussion
- PASS ultra-performers
- PASS ultra-stage
- PASS ultra-transitions

## M51 local checks

Chromium 141 software WebGL. Isolated preview renders in docs/ultra/m51-*.png. Physical device performance unmeasured.

- PASS tools/test-artist-focus.cjs
- PASS tools/test-dj-anatomy.cjs
- PASS tools/test-dj-face.cjs
- PASS tools/test-graphics-integrated.cjs
- PASS tools/test-high-cache.cjs
- PASS tools/test-midi-devices.cjs
- PASS tools/test-midi-led-profiles.cjs
- PASS tools/test-midi-reconnect.cjs
- PASS tools/test-render-policy.cjs
- PASS tools/test-scene-aspect.cjs
- PASS tools/test-timeline.cjs
- PASS tools/test-tv.cjs
- PASS tools/test-ultra-browser.cjs
- PASS tools/test-ultra-crowd.cjs
- PASS tools/test-ultra-footing.cjs
- PASS tools/test-ultra-hands.cjs
- PASS tools/test-ultra-hero.cjs
- PASS tools/test-ultra-ibiza.cjs
- PASS tools/test-ultra-kids.cjs
- PASS tools/test-ultra-lane.cjs
- PASS tools/test-ultra-living.cjs
- PASS tools/test-ultra-metal.cjs
- PASS tools/test-ultra-moments.cjs
- PASS tools/test-ultra-motion.cjs
- PASS tools/test-ultra-percussion.cjs
- PASS tools/test-ultra-performers.cjs
- PASS tools/test-ultra-stage.cjs
- PASS tools/test-ultra-transitions.cjs
- PASS tools/test-ultra.cjs
- PASS tools/test-versus.cjs
- PASS tools/test-vocals.cjs

# Graphics tests

## M51: DJs, stamping heels, smaller bass, skin

- `test-ultra-living` now also demands that the DJs differ in their nods and rest on both legs in turn, and that a free heel is up between the beats and down on them. `test-ultra-hands` (contact with the controls within the same limits), `-footing`, `-motion`, `-percussion`, `-stage`, `-moments` pass.
- Cost of the band against M49, 640x400, software WebGL: runs varied from +1 to +33 % in drawing on a busy machine; the +33 % was an earlier skin that computed noise at every distance and was dropped. The pores are worked out only close up.
- Not verified on a phone, tablet or TV.

## M50: livelier artists

- New `tools/test-ultra-living.cjs`: no two heads in the band move alike (correlation under 0.80), the three in front move 12 to 45 cm sideways and take steps, looks are between two at a time, a struck crash rocks and comes to rest, only cloth folds.
- `test-ultra-footing`, `-motion`, `-hands`, `-moments`, `-stage` pass with unchanged limits. They caught two faults on the way: a hip that fell 5 cm in one picture after a jump, and toes through the floor. `test-ultra-stage` reads the garment number modulo 8, since the fold strength is now kept above it.
- Cost of the band alone, 640x400, software WebGL, old and new taking turns (median of six rounds): script 1.01 to 1.18 ms, drawing 85.6 to 92.2 ms (+8 %), draw calls 31 to 36 (the four cymbals). Relative cost only, not a device measurement.
- Not verified on a phone, tablet or TV.

## M49: audience with reduced motion

Owner's log from a TBX211 tablet (Mali-G57 MC2, 4 GB, Android 14): `reducedMotion: true`, Neon in High (3D) at 58.2 fps over a whole song, venue 29 fps, level 5-6; menu 24-28 fps. The still audience came from the reduced-motion rule, not from the savings levels. `tools/test-reduced-motion-browser.cjs` (new): the audience follows the beat and changes pose in Neon, Metal, Ibiza, Kids and Simplified, nobody jumps with reduced motion, and they still jump without it. Cost of the moving crowd: 2.5 % of the game's script time at the lowest level (CPU profile in the container, 15 s); the same people are drawn either way. Not yet seen on the tablet.

`tools/test-menu-touch-browser.cjs` (new): full rows with and without Join a player, an icon on every button, no bar, and the scroll mark comes and goes; adult and Kids.


## M48: players nearby

`tools/test-lan-browser.cjs` plays the new way through between two browsers over real sockets: hidden until chosen, invited, a slow yes, a whole match, a no, a second call right after a no, and off again. Two processes with the Windows program's own code found and called each other over real multicast DNS on one computer. The Android class was compiled against stand-ins for the system's classes; there is no Android SDK here. Not tested: two physical devices, a hotspot, and whether the settings pages open on every phone.


## M47: natural movement

`tools/test-ultra-transitions.cjs` (`--report`, `--only NAME`) runs every performer for three to six minutes of song at 60 pictures a second and measures every action and every change between two actions. Highest value over all performers, before and after:

| | before | after | limit |
|---|---|---|---|
| Turn of a hand | 3607 °/s | 745 °/s | 760 |
| Change of speed within 1/30 s (elbow, hand, head, knee) | 24.9 m/s | under 5 m/s | 6.5 |
| Longest folded wrist (more than 78°) in one kind of action | 109 s | under 1 s | 1.2 |

The same test checks the flat hand, the microphone (out of sight when it changes hands, only to a voice, never in menus), the hanging bass, and that the sticks are on the drums when a note comes. In `test-ultra-motion` the landing now counts as part of the jump, because the knees give way further; the limits are unchanged. Looked at in separate previews in software WebGL. Not tested on a physical phone, TV or Windows computer.


## M46: menus on a small phone (2026-12-26, software Chromium)

- New `test-menu-small-browser`: every menu and tab at 320x568, 360x640 and 640x360. No text under 8.7 px (it was down to 3.6), and the last button can always be reached. The goal in MENU-04 was 10 px; labels of tabs are 9 to 10.

## M45: lyrics by themselves, scene in the main menu (2026-12-26, software WebGL)

- `test-lyrics-browser`: found during the building of the song and saved, off means no questions, no connection, nothing found and not asked again, names without meaning are not sent, removed by hand stays removed; scene and artist changed in the main menu with High, Simplified and Kids. The service is replaced by the test; one real search was made by hand.
- Not tested: the Android app, whose own search is unchanged.

## M44: a tank top for the Metal singer (2026-12-26, software WebGL)

- Seen from eight sides in all four looks: no gap at the neckline, nothing through the cloth, prints whole.
- Run: base suite, performers, footing, stage, moments, motion, and the Ultra, venues, clearance and startup browser tests.

## M43: floor monitors (2026-12-26, software WebGL)

- `test-ultra-footing` now measures every shoe against the monitors for a whole song part, with both singers: at most 12 mm into the surface on the way up or down, resting within 22 mm (measured 0 to 4 mm), knee bent, and all three in front do it.
- Run: base suite, stage, moments, motion, hands, and the Ultra, venues, clearance and startup browser tests.

## M42: room for the band (2026-12-26, software WebGL)

- New `test-ultra-clearance-browser`: measures in a running song that no part of the metal hall is within the space where the singer and the guitarists lean and jump. It names the four lamp frame parts on M41's code and passes now.
- The winding arm (`wind`) is the one move of the plan in which the striking hand leaves the strings; two beats later it must be back. `test-ultra-moments` found a hand that snapped when one gesture followed another, now corrected.
- Light on the performers: 1.24 on the beat, 0.74 between (68 % apart), within the same limit against flashing as before.
- Run: base suite, Ultra, venues, startup, clearance, neon room, recovery, versus, menu music and concert browser tests. After the light change: base suite, moments and Ultra again.
- The DJ seen in the club in three outfits, and from all sides in the preview. Skin under the cloth is left out of the model, so none can show through.

## M41: mosh pits and horns (2026-12-26, software WebGL)

- `test-ultra-crowd`: pits only in Metal and only at high groove; steps and turns stay small, runners keep apart, feet follow the sloping floor, nobody gets near the fence, everybody returns. The streak test counts `horns` as a cheer in Metal.
- `preview-crowd.cjs` read the vertex numbers wrongly since they became four values and showed torn bodies; corrected (the game itself was never affected).
- Seen in the game from the Standard and Near stage cameras and from above.

## M40: three stage moves (2026-12-26, software WebGL)

- `test-ultra-stage`, `-footing`, `-moments`, `-motion`: in the windmill the hand goes over the head and is on the strings on every second beat; in all other moves it never leaves them. In a jump only sideways movement of the hips is measured, because a jump is quick by nature. All three moves are played.
- Run on the final code: the base suite and the Ultra, venues, startup, Studio and update browser tests. The other browser tests were run on M39; only the band's movements changed since.

## M39: the male singer, eyes, pulse, feet and grip (2026-12-26, software WebGL)

- `tools/test-ultra-footing.cjs`: 32 bars by both bands. The soles stay within 0.1 mm of the floor when nobody jumps (before: up to 48 mm above it), feet never jump from place to place, the wrist of the fretting hand is below and behind the neck and the fingertip on the strings, all new poses are played, no shadow on a face. The striking thumb is on the strings and the fingers below it, the drummer's sticks leave the hands by the thumb, and the glasses fit both singers and come up in about half of 400 draws.
- `tools/test-ultra-moments.cjs`: the light on the performers swells 1.3 to 1.8 times on the beat, never in steps, and is steady without music. Both singers leave the floor and wind the arm on the drop, and the microphone follows the one who sings.
- `tools/test-ultra-stage.cjs`, `-motion`, `-hands`: run with both singers.
- `tools/test-ultra-venues.cjs`: the three choices in Metal, one download each, stored so that an older version still reads them.
- `test-midi-led-profiles.cjs` failed once while three suites ran at the same time and passed three times out of three alone; nothing it tests was changed.
- All 25 runs (base suite and browser tests) pass on the final code.
- Seen: eyes open, half closed and closed, near and at stage distance; the shirts; the poses; the microphone from two sides. Not measured on a physical GPU.

## M37: the Neon room, the logo and the laptop (2026-12-26, software WebGL)

- `tools/test-neon-room-browser.cjs`: a real game in cameras 1 to 4 with four lanes. The old balconies are hidden, no laser line touches the lanes on the screen (room and lanes are measured with their own cameras), lasers only after a drop, off with Streak lightning off and with reduced motion, and the old balconies come back when High fails.
- The balconies, bars and doors are 652 parts in 3 draws (11,600 triangles) instead of the 7 draws of the old balconies. Lasers and low smoke are one draw each.
- `tools/test-ultra-hands.cjs`: the DJs' fingers land on the laptop's keys and stay inside its edges at 80, 124 and 174 beats a minute.
- All 25 browser runs and the base suite. `test-menu-music-browser.cjs` timed out once waiting for the tune while three suites ran at the same time, and passed the two runs after that. After the menu beat was corrected, the base suite, menu music, startup, Ultra, venues, Kids club, studio and update were run again on the final code.
- M38 runs on the final code: base suite, Ultra, Neon room, venues, startup, hands, moments, stage, performers and crowd.
- M38, `tools/test-dj-face.cjs`: one minute of work by each DJ. The head bends 10-11 degrees on average and 19 at most, there are 8 looks at the audience and 16-17 blinks, and the lids follow the eyes. `tools/preview-face.cjs` draws a performer's face from the front, 45 degrees and the side in neutral and concert light; `docs/ultra/dj-face-before-after.jpg` was made with it (above: before, below: after; software WebGL).
- `tools/test-menu-beat.cjs`: the menu beat never slows down, nor where the tune starts again. The tempo, 100, was measured on the sound file.
- `tools/test-logo.cjs`: the logo keeps the name for screen readers, needs no font, is stored for offline use, and every icon has its right size. Seen in Neon, Ibiza, Metal and Kids, upright and sideways phone, and in Chart Studio on a computer and a phone. The Android and Windows icons are not seen on a device.
- Seen in Neon cameras 1 to 4 and Metal cameras 1 and 4. The lasers were seen with the drop held still, not in a playing song. Not measured on a physical GPU, and eight lanes were not measured for the lasers.

## M36: the percussionist (2026-12-26, software WebGL)

- `tools/test-ultra-percussion.cjs`: every stroke at 90, 124 and 150 beats a minute has the middle finger within 12 mm of a skin on the beat (measured 9 mm, the thickness of a finger), no finger goes through a skin, the drums of the song are played by the right hands, a build-up is a roll, quiet parts have claps, and the hands rest on the skins without music.
- `tools/test-percussion-browser.cjs`: she stands and moves beside the DJ in a real game; without her file the DJ plays alone.
- Seen from the standard and the near camera. Not measured: what she costs on a real phone (33,700 triangles in the phone version, fewer at a distance).

## M35: lanes and notes (2026-12-26, software WebGL)

- `tools/test-lane-look-browser.cjs`: the real game in High (both timing views) and Simplified: the bar of a held note is as long as it is held, bombs have spikes, notes keep their size and speed, Simplified keeps its look.
- `tools/test-ultra-lane.cjs`, `tools/test-ultra-metal.cjs`: outline, one material per lane, glass; lamps at most once in four beats, dark in calm music.
- The lane picture on the phone profile: 10.5 ms after, 12.6 ms before, 84 and 85 draws. One run each in software, so only: not more expensive. Not measured on a physical GPU.
- `tools/test-studio-browser.cjs`: a note taken out of a bar in Glory Days, the similar bars found, copied to one and to all, and undone step by step.
- Seen in Neon and Metal, four and eight lanes, accessible palette, cameras 1 and 4.

## M34: pad light show and Party mode (2026-12-26, software WebGL, no MIDI hardware)

- `tools/test-pad-show.cjs`: all 26 lamp profiles with a pretended port. No message to a lane while a song is played, at most ten (Calm) or twenty (Full) messages every tenth of a second, a hit goes out at once, everything as before
  afterwards. 22 profiles have pads left for a show; LPD8 mk2, MiniLab 3 and the two Launch Controls do not and only show the parts before and after a song.
- `tools/test-pad-show-browser.cjs`: the real game with a pretended Launchpad X: intro, music (about 30 messages a second in Calm), off, pause.
- `tools/test-party-browser.cjs`: two players, own levels, family stages, table, results under each name, the own profile and settings given back.
- `tools/test-help-search.cjs`: 28 ordinary questions, some misspelt, must give the right answer first in Swedish or English, and every question must find itself. Seen at phone size.
- First drop: shader programs built during a song, counted in the real game across a real drop. Before: one in Neon at the drop itself. After: none in Neon or Metal once the song has started. Real time saved not measured on a physical GPU.
- All browser suites. `test-update-browser.cjs` timed out once while four browsers ran at the same time, and passed twice when run again. Startup, Ultra, venues, update, party and pad show, and the base suite, were run on the final code;
  the others on the code before the new help and the prepared fog and flames.

## M33: song timeline and stage (2026-12-26, software WebGL)

- `tools/test-timeline.cjs`: a made-up song with a known quiet part, build-up and drop; the drop is found within 0.35 s, also at another sample rate and in stereo. Nothing is invented in an even or silent song. Hands of the drummer never faster than allowed.
- The six bundled demos: 112-281 ms of work for 132-341 s of music in Node on this machine. Not measured on a phone.
- `tools/test-ultra-moments.cjs`: the jump leaves the floor and lands, the arm goes round once a beat, no jerks; lamps gather and open.
- Seen in the real game at a real drop (Vessel of Eternity, 4:28) in Neon, Ibiza and Metal at a high level: lights, fog, flames, jump. Not seen on a physical GPU, phone or TV.
- `tools/test-concert.cjs`, `tools/test-concert-browser.cjs`: copy, shared level, automatic stages.

## M32: lyrics and faces (2026-12-26, software WebGL)

- `tools/test-lyrics.cjs`: LRC, tags in MP3, FLAC, Ogg and MP4, damaged files, matching, three lines without jumps, the singer. Pass.
- `tools/test-lyrics-browser.cjs`: LRC file with the song, search with a made-up LRCLIB answer, saved, five screens beside the lanes, takes no touches, pauses, setting, Versus both ways, High cameras 1 and 3. Pass.
- `tools/test-menu-music-browser.cjs`: also a slow and a twice failing Metal tune. Pass.
- Faces compared before and after in the real menu at about 50 pixels: band, Neon, Ibiza.
- All browser suites in `run-tests.cjs --browser`. One failure, `test-studio-browser.cjs`: the lyrics buttons had followed the shared code into Chart Studio and stopped it. Moved out, and the suite passes again. The base suite was run on the final code.
- Live answer from lrclib.net (2026-12-26, one search, outside the game page): open to web pages (CORS `*`), 15 of 15 synchronized answers read and matched by `lyrics.js`, wrong length refused. Its documentation page gave no terms that could be read by script.
- Not verified: the Android pass-through (not compiled), phone, TV, real graphics chip.

## Results for M30 Concert mode and Chart Studio (2026-12-26, same environment as M01)

| Check | Result |
|---|---|
| All 19 suites (the 17 of M29, the Studio test and the concert test) | Pass. The results and helper checks first failed on mistakes in the new help text; corrected and run again |
| `test-concert-browser.cjs` (new): two audio files added at once and analysed ahead, order, stage and level per song, played in a row without a press, own scores, total, the player's settings unchanged in storage and on screen, left from the pause menu, setlist kept after a restart, phone width | Pass |
| `test-concert.cjs` (new): damaged stored data, order, random stage in the right world, when a total counts as a record | Pass |
| `test-studio-browser.cjs` (new): tabs, waveform, level sizes in Glory Days (classic engine: Expert 940, Hard 780, before 940; AI engine: 1413 and 891, unchanged), uncertain notes (143 of 1413) with next, approve, remove and undo, play test from the cursor and back twice, nothing stored by the test, version, phone width | Pass |
| `test-ultra-moments.cjs`: the stronger light on performers first broke the limit against flashes; the light now moves more slowly, the limit is unchanged | Pass |
| Viewed: Studio on desktop and phone, play test, five concert views, a concert in High from Metal to Ibiza, main menu in eight sizes and styles, performers in four lights per stage | Viewed |
| Concerts with long real songs on a phone, analysis time and memory there; pads in the play test; a listener's opinion of the new Hard charts | Not done |

## Results for M29 menus, light, faces, updates (2026-12-26, same environment as M01)

| Check | Result |
|---|---|
| All 17 suites (the 15 of M28, the update test and the play rules test) | Pass (the Wi-Fi test failed once: its helper program got a message after the test had closed it; the helper now allows that, and two later full runs passed) |
| `test-update-browser.cjs` (new): version A visited and saved, then version B at the same address with long browser caching: every script and performer new, one extra load of an untouched start screen, none after a touch | Pass |
| `test-ultra-moments.cjs` (extended): singer silent in the menu but with horns, raised hand and headbang; stage light shifts without flashes and keeps its total | Pass |
| `test-ultra-browser.cjs` (changed on the owner's order): the same menus and placements in 2D and 3D; Kids has its own letters; the song view of Simplified is untouched | Pass |
| `test-play-rules-browser.cjs` (new): stray presses and what is forgiven, Adult and Kids; groove meter in the same place; hit effect in both; automatic camera chosen mid-song | Pass |
| `test-ultra.cjs` (changed on the owner's order): low start, climbing on made-up devices with and without a chip timer, one failed trial at most in four songs, levels per scene, damaged saved data | Pass |
| `test-graphics-integrated.cjs` (extended): automatic camera visits every view in a song without events; the older rules for events unchanged | Pass |
| Viewed: audience on the ground in Ibiza, Metal and Neon from the side; Kids and Adult song view, desktop and portrait | Viewed |
| `capture-menus.cjs`: Simplified and Kids, 12 screens in desktop, portrait, landscape, small phone, tablet and TV, no layout faults; viewed | Pass |
| Viewed: menus with DJ and band in all three venues at four moments, close-ups of four performers in different light | Viewed |
| A phone, TV or real GPU; the detail level on the owner's PC | Not done |

## Results for M28 performance log (2026-12-26, same environment as M01)

| Check | Result |
|---|---|
| All 15 suites (the 14 of M25 and the new browser test) | Pass |
| `test-perf-log.cjs` (new): right shares and percentiles, pauses left out, interrupted session kept, size bounded | Pass |
| `test-perf-log-browser.cjs` (new): switched on in the settings, one song logged, file exported, kept after a reload, no name or song in it | Pass |
| Saving the file in the Android app (new file type in `BackupBridge.java`), the Windows program, graphics-chip time on a real GPU | Not done |

## Results for M27 auto camera and salutes (2026-12-26, same environment as M01)

| Check | Result |
|---|---|
| All 14 suites, as for M25 | Pass |
| Viewed: automatic camera before and during a lift in Neon and Metal, camera 2 in Neon | Viewed |
| The salute at fifty in a row seen in play, a phone, TV or real GPU | Not done |

## Results for M26 equaliser, moments, vignette (2026-12-26, same environment as M01)

| Check | Result |
|---|---|
| All 14 suites, as for M25 | Pass |
| `test-ultra-moments.cjs` (new): bass left and treble right on the wall, quiet and lift found, every moment played, claps meet on the beat, hands never jump, back at the instruments when the song lifts | Pass |
| Viewed: the wall's equalisers in Neon with the demo song, 16 poses of DJs and band, vignette in all three Adult venues, the Metal star from four cameras | Viewed |
| Quiet/loud limits against the owner's own songs, a phone, TV or real GPU | Not done |

## Results for M25 faces, outfits, Kids hosts, input clock (2026-12-26, same environment as M01)

| Check | Result |
|---|---|
| All 14 suites: `run-tests.cjs`, results, Kids (club, beach), Ultra, camera fade, startup, MIDI guide, two devices, Versus, venues, recovery, menu music, input after pause | Pass |
| `test-input-pause-browser.cjs` (new): six real key presses before and after a pause, with the event clock .3 s and 5 s off and with a menu that kept the focus | Pass; the old version hits 0 of 6 at .3 s |
| A real pause of 620 s in the old version, Chromium on Linux | 6 of 6 before and after: the fault did not appear by itself here, so the cause on the owner's Windows computer is likely, not proven |
| `test-menu-music-browser.cjs` (new): Metal changes to the rock loop and back, exact length, no jump at the seam, Kids scenery choice | Pass |
| `test-ultra-stage.cjs`: eight expressions, one face picture each, four outfits, garments marked | Pass |
| Viewed: faces from two sides, nine expressions of the band, four outfits of all seven, Metal and Neon in play, Kids host moves | Viewed |
| The menu loop by ear, a long pause on Windows, a phone, TV or real GPU | Not done |

## Cameras after M21 (2026-12-26, same environment as M01)

| Check | Result |
|---|---|
| `run-tests.cjs`, `test-camera-fade-browser` | Pass |
| Viewed: camera 2 in three venues; new cameras 3 and 4 in three venues (1280x720), Neon at 844x390, camera 3 at 390x844; eight pads in Metal with all six cameras and in Neon with cameras 1, 4 and 6 on a phone, upright and sideways | Viewed |

## Results for M21 Versus and TV (2026-12-26, same environment as M01)

| Check | Result |
|---|---|
| `run-tests.cjs`, `test-ultra-browser`, `test-ultra-venues`, `test-ultra-recovery-browser`, `test-camera-fade-browser`, `test-midi-guide-browser`, `test-startup-browser` | Pass |
| `test-versus-browser.cjs` (new): Versus starts, pauses, resumes and ends side by side (Metal, Kids) and face to face (Ibiza); the result covers no player; TV remote focus visible, on screen and uncovered in start, menu, demo, extra modes, pause, song and Versus setup at 960x540 | Pass |
| The same Versus start in `origin/main` and M17 | Fails there (the fault was old) |
| Viewed: tablet 1024x768 cameras 1 and 4 in all three venues, TV 1920x1080 Metal camera 1, ten TV menus at 960x540 and 1280x720, Versus at 1024x576, 844x390 and 390x844 | Viewed |
| Real TV, remote control, two gamepads or two MIDI devices in Versus | Not done |

## Results for M20 smaller download, recovery (2026-12-26, same environment as M01)

| Check | Result |
|---|---|
| `run-tests.cjs`, `test-ultra-browser`, `test-ultra-venues`, `test-ultra-kids-browser` (club, beach), `test-camera-fade-browser`, `test-midi-guide-browser`, `test-startup-browser` | Pass |
| `test-ultra-recovery-browser.cjs` (new): WebGL context lost and restored mid-song in Metal and Kids beach; start and play offline with the service worker | Pass |
| `test-ultra-browser.cjs`, extended: the older DJ is absent in Ultra and arrives when Ultra fails; geometry and textures do not grow over repeated switches | Pass |
| `test-startup.cjs`: the number of expected progress steps is 6 instead of 10, because three files are fetched instead of five | Changed |
| Ultra fails while the older performers cannot be downloaded: the song goes on in simpler 3D with the drawn DJ | Viewed |
| One profile opened in `origin/main`, this version, `origin/main` and this version again: settings kept, no page errors. Same storage keys and database versions. Imported songs were not carried across in the test | Pass |
| Context loss on a physical device | Not done |

## Results for M19 faster scenes, Ultra as the 3D choice (2026-12-26, same environment as M01)

| Check | Result |
|---|---|
| `run-tests.cjs`, `test-ultra-browser`, `test-ultra-venues`, `test-ultra-kids-browser`, `test-camera-fade-browser`, `test-midi-guide-browser`, `test-startup-browser` | Pass |
| `test-venue-halves.cjs` (new): never both halves in one screen update at 60 and 120 Hz, 30 new pictures a second, whole pictures below 40 fps, after cuts, pauses and hiccups | Pass |
| `test-ultra-performers.cjs` (new): simpler lists keep vertices and bones, get smaller step by step, and are not used close up | Pass |
| Same frozen frame drawn whole and in halves, 1280x720: Neon, Metal and club equal; Ibiza under 0.01 % of the pixels differ | Pass |
| Same frame with full and simpler performers: 0.03 % (Neon) to 0.12 % (Metal, Ibiza) of the pixels differ by more than 4 % | Viewed |
| Physical devices, two halves on a real GPU | Not done |

## Results for M24 Versus on two devices (2026-12-26)

| Check | Result |
|---|---|
| `test-lan.cjs`: the app's socket class between two processes, refused addresses, second guest, long messages before yes, received songs | Passed |
| `test-lan-browser.cjs`: two browsers with their own libraries through that class; copy, start, pause, result, rematch, leaving, lost connection | Passed |
| Start on both devices, same computer | Within 10 ms; over real Wi-Fi not measured |
| Android against Windows code (`--rust`), host and guest both ways | Passed |
| Windows code finding a host by itself between two separate network stacks | Passed |
| Java against Android 14 and the real androidx webkit, manifest linked, dex made | Passed |
| Windows program checked for `x86_64-pc-windows-msvc` | Compiles; not linked or started |
| Signed APK, Android's service discovery, real phones, a real Windows computer | Not done |

## Results for M23 results screen, Solo/Versus, loading percent, singer (2026-12-26, same environment as M01)

| Check | Result |
|---|---|
| `run-tests.cjs` and all ten browser runs, new `test-results-browser.cjs` included | Passed on the final code |
| Vocal phrases from the first 36 and 75 seconds against the whole analysis, 6 demo songs and 2 of the owner's songs | Same in 100 % of the time |
| Two of the owner's songs started at once in the game (songs not included) | Microphone down in the instrumental opening |
| Real MIDI hardware, physical phone, TV or GPU | Not done |

## Results for M22 MIDI manuals, lights by default, cameras (2026-12-26, same environment as M01)

| Check | Result |
|---|---|
| `run-tests.cjs`, MIDI guide in a page, startup, Versus and TV focus | Passed on the final code |
| Ultra browser, venues, Kids club and beach, camera fade, recovery | Passed before the last MIDI light change (`midi/devices.js` only); not repeated |
| Pad lights: on by default, off survives a restart, two identical devices are not guessed | Passed (simulated ports) |
| Setup steps compared with manufacturers' manuals | 42 models; 33 named models remain unconfirmed |
| Real MIDI hardware, physical phone, TV or GPU | Not done |

## Results for M18 MIDI guide (2026-12-25, same environment as M01)

| Check | Result |
|---|---|
| `run-tests.cjs`, `test-ultra-browser`, `test-ultra-venues`, `test-startup-browser` | Pass |
| `test-midi-devices.cjs`, extended: every model has 3-6 steps in both languages and a drawing for 4 and 8 pads, 33 port names | Pass |
| `test-midi-led-profiles.cjs`, extended: bytes of 25 profiles read back from the published protocols, lit pad = playing pad, port choice, guide lights | Pass |
| `test-midi-guide-browser.cjs` (new): the setup box in a phone, a sideways phone and a wide window with simulated devices | Pass |
| Real MIDI hardware | Not done |

## Results for M17 fireworks (2026-12-25, same environment as M01)

| Check | Result |
|---|---|
| `run-tests.cjs`, `test-ultra-browser`, `test-ultra-venues`, `test-startup-browser`, `test-camera-fade-browser` | Pass |
| `test-ultra-ibiza.cjs`, extended: bursts on the beat at 60-240 bpm, spacing, only at the end, frozen in pause, cleared on restart, cheaper levels | Pass |
| Viewed: cameras 1, 4 and 6 in landscape, camera 1 in portrait. The end of the song was simulated by shortening the reported length | Viewed |
| Full song played to its real end; physical devices | Not done |

## Results for M16 menus (2026-12-25, same environment as M01)

| Check | Result |
|---|---|
| `test-ultra-hero.cjs` (new): DJ and band inside the free area in five sizes, even glide, reduced motion, gives way without room | Pass |
| `capture-menus.cjs`, cut text and controls outside: Neon desktop sv (12 screens), Metal tablet en (12), Ibiza portrait and landscape phone (6), Neon TV sv (3) | No faults after the settings panel was widened on tablets |
| Camera 6 in `test-graphics-integrated.cjs` and `test-crowd-visible-3d.cjs` (same size limits as the other cameras) | Pass |
| `test-camera-fade-browser.cjs` (new): fade in menu and song runs from 1 to 0, a chosen camera has none | Pass |
| Viewed: camera 6 in all three venues in landscape, Neon and Metal in portrait | Viewed |
| Menu draw calls in the game's own counter, before → after at 1280 x 720 | Neon 56 → 45, Metal 61 → 57, Ibiza 46 → 42 |
| `run-tests.cjs`, `test-ultra-browser.cjs`, `test-ultra-venues.cjs`, `test-startup-browser.cjs` | Pass |
| TV remote, Versus menus and frame rate on any physical device | Not checked |

## Results for M15 hands and hair (2026-12-25, same environment as M01)

| Check | Result |
|---|---|
| `test-ultra-hands.cjs` (new): three DJs at 80, 124 and 174 BPM, fingertip to control | Pass, at most 12 mm from the centre of the control; on a control 72-88 % of the time the task uses one |
| Same test: controls move only near a finger, no finger through the gear, platters stop, hair rests, no raised arm in quiet songs | Pass |
| Hair movement between two pictures at 30 a second | Up to 18 mm (DJs), 48 mm (singer headbanging) |
| `run-tests.cjs`, `test-ultra-browser.cjs`, `test-ultra-venues.cjs`, `test-startup-browser.cjs` | Pass |
| Viewed: close views of the Neon and Metal DJs and the band headbanging; Neon, Ibiza and Metal in the game | Viewed |
| Frame rate on any physical device | Not checked |

## Results for M14 the Kids worlds (2026-12-25, same environment as M01)

| Check | Result |
|---|---|
| `node tools/run-tests.cjs`, with the new `test-ultra-kids.cjs` (cost, free aisle with 4 and 8 lanes, rest, confetti, exact restore) | Pass |
| `test-ultra-kids-browser.cjs` (new: menu, Detailed and back, a song, no errors) for club, beach and space | Pass |
| `test-ultra-browser.cjs`, `test-ultra-venues.cjs`, `test-startup-browser.cjs` | Pass |
| Game's own draw-call counter, Detailed → Ultra | Club 434 → 131, beach 503 → 138, studio 350 → 136, space 190 → 139 |
| Triangles, Detailed → Ultra (top level) | Club and beach 137,000 → 256,000 and 271,000, studio 53,000 → 185,000, space 51,000 → 274,000: more geometry, far fewer calls; the ladder thins the crowd first |
| Viewed: four worlds in landscape, beach and studio in portrait, space on a landscape phone with 8 pads, menu in three sizes | Viewed |
| Versus, tablet and TV in Kids; real frame rate on any physical device | Not checked |

## Results for M13 the Foundry (2026-12-25, same environment as M01)

| Check | Result |
|---|---|
| `node tools/run-tests.cjs`, with the new `test-ultra-metal.cjs` (cost, free aisle, jets, exact restore) | Pass |
| `test-ultra-browser.cjs`, `test-ultra-venues.cjs`, `test-startup-browser.cjs` | Pass |
| Whole picture in game, camera 1 | 59 WebGL draw calls; 503 in M12 (counted the same way, same level) |
| Jets in a running song with the groove meter held high | Fire on the first beats of sixteen |
| Viewed: cameras 1-5, menu, portrait, DJ instead of band, jets in cameras 1 and 4 | Viewed |
| Real frame rate on any physical device | Not measured |

## Results for M12 Cala (2026-12-25, same environment as M01)

| Check | Result |
|---|---|
| `node tools/run-tests.cjs`, with the new `test-ultra-ibiza.cjs` (cost, free aisle, exact restore) | Pass. The new test found a light string hanging too low over the lane; raised |
| `test-ultra-browser.cjs`, `test-ultra-venues.cjs`, `test-startup-browser.cjs` | Pass |
| Whole picture in game, camera 1 | 52 WebGL draw calls; 554 in M11 (counted the same way, same level) |
| Viewed: cameras 1-5, menu and portrait at sunset; cameras 1, 2 and 4 at night | Viewed |
| Real frame rate on any physical device | Not measured |

## Results for M11 singer, walls and beach bars (2026-12-25, same environment as M01)

| Check | Result |
|---|---|
| `node tools/run-tests.cjs`, with the new `test-vocals.cjs` and additions to `test-ultra.cjs` | Pass |
| `test-ultra-browser.cjs`, `test-ultra-venues.cjs`, `test-startup-browser.cjs` | Pass. The first run found the Neon balconies too empty at low quality; two of three people now stay instead of half |
| Real import in the browser (45 s, 140 s, 200 s of music): found while on the song page, stands still during play, goes on afterwards, saved with the song | Pass |
| Network requests to other hosts during import and analysis | None |
| Phrases found in the browser against the engine run directly on the same 140 s file | Identical |
| The same clip against the prepared list for the whole demo song | Mostly the same phrases, but edges differ by up to 3 s: this song has a synth lead, not a voice, close to the limit |
| Shaders built after the song has started (Metal, Ibiza) | 9 and 2 at the first picture, none later |
| Quality level after a reload | Starts where the last song ended |
| Beach bars | 5 draws, 24,000 triangles (first version 24 and 119,000) |
| Viewed: Metal cameras 1, 2, 3, 5, portrait and menu; Ibiza cameras 1-5 and menu; close pictures of every singer act | Viewed |
| Singer against a real imported song from start to end; a real calm song at half tempo | Not viewed |
| Real frame rate and analysis time on any physical device | Not measured |

## Results for M10 hits, streaks and even motion (2026-12-25, same environment as M01)

| Check | Result |
|---|---|
| `node tools/run-tests.cjs`, with the new `test-ultra-lane.cjs` and `test-ultra-motion.cjs` | Pass |
| `node tools/test-ultra-browser.cjs`: also balcony direction and hit effect only in Ultra | Pass |
| `node tools/test-ultra-venues.cjs` | Pass |
| `node tools/test-startup-browser.cjs` | Pass |
| Largest head turn between two pictures at 30 Hz: singer, guitarist, bassist | 49-52 degrees before, 15 after |
| Phase and light pulse recorded through a Metal count-in: the clock runs, the stage waits until the music starts | Pass |
| Viewed: streak steps in Neon, spot checks in Ibiza, Metal and portrait; new camera in all venues, desktop and portrait; score position at 1280x720, 740x360, 390x844 | Viewed |
| Rest in quiet parts and at the end of a song: only tested with made-up sound levels, not watched in a real song | Not viewed |
| Real frame rate of M10 on any physical device | Not measured |

## Results for M09 menus (2026-12-25, same environment as M01)

| Check | Result |
|---|---|
| `node tools/run-tests.cjs` | Pass |
| `node tools/test-ultra-venues.cjs` | Pass |
| `node tools/test-ultra-browser.cjs`: also menu design only in Ultra (not Performance, Detailed or Kids) and title font loads | Pass |
| `node tools/test-startup-browser.cjs` | Pass |
| `node tools/capture-menus.cjs`: cut text and controls outside the screen, final build, all 12 screens: Neon desktop and small phone (en), Ibiza portrait (sv), Metal landscape and tablet (sv); 6 screens at 1920x1080 (sv) | No faults |
| Viewed: all 12 screens in Neon small phone, Metal landscape and tablet; before the last corrections Neon desktop and portrait; Ibiza a selection | Viewed |
| Every venue in every view and language; Versus menus; TV remote focus in the new design; Android devices | Not viewed |

## Results for M08 Neon balconies and nightfall (2026-12-25, same environment as M01)

| Check | Result |
|---|---|
| `node tools/run-tests.cjs` | Pass |
| `node tools/test-ultra-venues.cjs`: also the Ibiza floor colour is restored in Detailed | Pass |
| `node tools/test-ultra-browser.cjs`: also balcony dancers only in Ultra, cards back after fallback | Pass |
| `node tools/test-startup-browser.cjs` | Pass |
| Viewed: Neon 1, 3, 4 (1 before the side camera fix); Ibiza 1 halfway and at the end, Ibiza 5 at the end (song length faked) | Viewed |
| A whole song from sunset to night in real time; phones, tablet, TV, Android devices | Not run |

Neon, phone view, software WebGL, 12-24 frames per row (comparison only): with balcony dancers 218 ms (L0) and 133 ms (L4),
without them 184 and 119 ms. Lower levels show half of them.

## Results for M07 Ibiza at sunset (2026-12-25, same environment as M01)

| Check | Result |
|---|---|
| `node tools/run-tests.cjs` | Pass |
| `node tools/test-ultra-venues.cjs`: also sunset sky only in Ultra, palm colours unchanged in Detailed after two rounds | Pass |
| `node tools/test-ultra-browser.cjs` | Pass |
| `node tools/test-startup-browser.cjs` | Pass |
| Viewed, final build: Ibiza 1, 5 and menu. Viewed before the last rig tint: Ibiza 4 | Viewed |
| Ibiza 2 and 3, portrait and landscape phone, tablet, TV, Android devices | Not viewed |

Ibiza, phone view, software WebGL, 15-22 frames per row (comparison only): with the sky 181 ms (L0) and 133 ms (L4), without it 183 and 126 ms.

## Results for M06 living crowd (2026-12-25, same environment as M01)

| Check | Result |
|---|---|
| `node tools/run-tests.cjs`, incl. new `test-ultra-crowd.cjs` | Pass |
| `node tools/test-ultra-venues.cjs`: also barriers and floor shade only in Ultra | Pass |
| `node tools/test-ultra-browser.cjs`: also closer view in Ultra, original view after fallback to Detailed | Pass |
| `node tools/test-startup-browser.cjs` | Pass |
| Viewed, final build: standard camera in Neon (streak of 50), Metal, Ibiza | Viewed |
| Viewed before the barriers were placed on the sloping floor: Neon 5, Ibiza 4, Neon menu; before the barriers: Metal portrait | Viewed |
| Camera 2, landscape phone, tablet, TV, versus, 8 pads, Kids in Ultra | Not viewed |
| `test-local-audio.cjs`, Android and physical devices | Not run |

Metal, phone view, software WebGL, 11-21 frames per row: only for comparing rows, not GPU performance.

| Level | Everything | Without crowd and smoke | Thousand triangles |
|---|---|---|---|
| L0 | 245 ms | 134 ms | 458 |
| L4 | 166 ms | not compared in this run | 435 |

M05 in the same view: 267 ms (L0) and 215 ms (L4). Runs vary by about 20 %.

## Results for M05 new crowd (2026-12-25, same environment as M01)

| Check | Result |
|---|---|
| `node tools/run-tests.cjs` | Pass |
| `node tools/test-ultra-venues.cjs`: crowd data size, new models only in Ultra, none left in Detailed, back again in Ultra | Pass |
| `node tools/test-ultra-browser.cjs`, `node tools/test-startup-browser.cjs` | Pass |
| Viewed at high groove: Ibiza 1 and 3, Metal 3 and 5, Neon 1 | Viewed |
| Viewed at low groove with an earlier hair build: Ibiza 1 and 4, Metal 1 and 4, Neon 1 and 5. Final build: Metal portrait 1, Ibiza menu | Viewed |
| Camera 2, landscape phone, tablet, TV, versus, 8 pads, Kids in Ultra | Not viewed |
| `test-local-audio.cjs`, Android and physical devices | Not run |

`node tools/bench-ultra.cjs desktop|mobile metal`, software WebGL, 7-22 frames per row: only for comparing rows, not GPU performance.

| View | Level | Mean ms | Draw calls | Thousand triangles |
|---|---|---|---|---|
| desktop | Detailed | 180 | 799 | 317 |
| desktop | Ultra L0 / L3 / L8 | 464 / 410 / 251 | 708 / 707 / 697 | 1070 / 1069 / 959 |
| mobile | Detailed | 133 | 819 | 318 |
| mobile | Ultra L0 / L3 / L7 | 235 / 224 / 168 | 724 / 719 / 722 | 791 / 701 / 659 |

## Results for M04 bass player and expressions (2026-12-25, same environment as M01)

| Check | Result |
|---|---|
| `node tools/run-tests.cjs`, incl. `test-ultra-stage.cjs` (bass held and plucked, eyes blink, expressions within range, 167 strokes on target) | Pass |
| `node tools/test-ultra-venues.cjs`: four band members, DJ choice, crowd restore | Pass |
| `node tools/test-ultra-browser.cjs`, `node tools/test-startup-browser.cjs` | Pass |
| Motion sheets of all four band members and close-ups of all seven faces | Viewed |
| Game captures: Metal cameras 3 and 4, portrait 1 | Viewed |
| Neon and Ibiza in the game with the new faces; other cameras with the bass player | Not viewed |
| Benchmark, `test-local-audio.cjs`, Android and physical devices | Not run |

## Results for M03 metal band and proportions (2026-12-25, same environment as M01)

| Check | Result |
|---|---|
| `node tools/run-tests.cjs` | Pass |
| `node tools/test-ultra-stage.cjs`: now also the band, full and phone models: 167 strokes per model set land within 5 cm of the right drum, hands stay on guitar and microphone, no stretching or jumps, settles | Pass |
| `node tools/test-ultra-venues.cjs`: now also Band as default, stored DJ choice, only needed downloads, crowd scale restored exactly | Pass |
| `node tools/test-ultra-browser.cjs` | Pass |
| `node tools/test-startup-browser.cjs` | Pass |
| Captures: Metal band game cameras 1 to 5, portrait 1, 4, 5, menu 1, 3; DJ in Metal; Ibiza 1, 4, portrait 1, 5; Neon 1, 4; Detailed Ibiza 4 | Viewed |
| Tablet, TV, landscape phone, versus, eight pads, Kids in Ultra | Not viewed |
| Benchmark | Not rerun: the cost of three performers is not measured |
| `node tools/test-local-audio.cjs` | Not rerun; known failure that exists in the original too |
| Android and physical devices | Not tested |

## Results for M02 DJ models (2026-12-25, same environment as M01)

| Check | Result |
|---|---|
| `node tools/run-tests.cjs` | Pass |
| `node tools/test-ultra-stage.cjs`: six DJ files, bone lengths, hands above booth, no jumps, settle, restore | Pass |
| `node tools/test-ultra-browser.cjs` | Pass |
| `node tools/test-ultra-venues.cjs`: each venue loads only its own phone-size DJ, Ultra stays active | Pass |
| `node tools/test-startup-browser.cjs` | Pass |
| Captures: Neon, Ibiza, Metal, game cameras 1 and 4 on desktop | Viewed |
| Menu, portrait, cameras 2, 3, 5 with the new DJs; phone models in the game | Not viewed |
| `node tools/test-local-audio.cjs` | Not rerun; known failure that exists in the original too |
| Benchmark | Not rerun |
| Android and physical devices | Not tested |

## M87 (2026-12-31)

- `tools/test-refine-chart.cjs` (new): 24 made-up songs, 24,651 hits, the quick comparison gives the same notes as the plain one. Also compared once with the code of M86: identical; processor time 1.1 s against 7.9 s.
- The quick tests were run on the final code. The browser tests were run on M86, before this one change.
- Not tested: a real SHIELD.

## M86 (2026-12-31)

- 67 quick tests and 45 browser tests pass. Two browser tests were changed first: the startup test waited too short for a held-back download, and the log test expected the preparation on TV only.
- Neon on a test computer, level 5 to 0 during a song: 47 to 52 graphics programs in M85, 52 from the start in M86. Metal 49 to 52, Ibiza 44 to 47; in M86 all from the start.
- Not tested: a real SHIELD.

## M85 (2026-12-30)

- New `test-song-pieces-browser.cjs`: the split sound in pieces against the same sound in one piece, rendered offline at full, 85, 70 and 50 % tempo, from the middle and in loops. The difference is −91 dB at full tempo, the noise of 16 bits.
- New `test-song-pieces-game-browser.cjs`: a song in the game with pause, restart, the brake of a lost song and a file that cannot be read. 5.3 MB of split sound held. Passes.
- The 67 quick tests pass. 42 of 45 browser tests passed in the full run, finished after delivery. The other three pass when run alone: `test-memory-browser.cjs` (one more picture buffer than allowed after the first round, none after that), `test-coop-browser.cjs` (a time limit under load) and `test-results-browser.cjs`, which ended its songs by moving the notes to the start; songs now play to their end, so the test ends them itself.
- On a real SHIELD (owner's log): High (3D) in Metal and Neon at 58 to 59 frames per second at the highest level; 102 MB of sound for a song of 3:54, 268 before.
- Not tested: a phone with slow storage.

## M84 (2026-12-30)

- New browser test `test-outro-browser.cjs`: a song of 16 seconds whose notes end after 5 counts out and ends by itself at 16, playing along keeps the streak, silence in a file is not waited for, results from the pause menu after the last note count as the whole song, and Extra modes opens from More options. Passes.
- The 67 quick tests pass. The browser suite was stopped after 15 passed tests of 43, none failed, because the sound was rebuilt for M85.
- On a real SHIELD (owner's log, M83): the crackling is gone; High (3D) in Metal 51 and 56 frames per second in two songs.

## M83 (2026-12-30)

- Test delivery for a SHIELD, at the owner's request before the browser tests were done. All 67 quick tests pass. The first 11 of 42 browser tests had passed at delivery. The rest were finished afterwards on the same game files: all 42 pass, none needed a second run.
- Sound buffer in TV mode: 40 ms in place of the smallest. The song's time follows the browser's own report of what is heard, 200 readings, no difference.
- Three rounds of Neon 2D, Neon 3D and Metal 3D: 667, 664 and 667 models, 57 pictures every time.
- Not tested: whether the crackling is gone on a real SHIELD.

## M82 (2026-12-30)

- `run-tests.cjs`: all 66 quick tests pass. One, `test-venue-halves.cjs`, first failed because its stand-in page lacked a new function, and passed on its own after that. All 42 browser tests pass. `test-parts-slide-browser.cjs` failed once under load and passed when run again.
- `test-scenes-browser.cjs` (new): old scenes and their parts are really gone after a change of style, graphics or Kids.
- `test-clarity.cjs` (new): sharpness against made-up devices. Never kept where the graphics chip is the limit; kept in at least 36 of 40 songs in 3D and 30 of 40 in 2D where the processor is.
- `test-memory-browser.cjs` and `test-ultra-browser.cjs` now count from the second round. The first round lacks what is made the first time a scene is built again; the count stood still for four rounds after that.
- Rounds of Neon 2D, Neon 3D and Metal 3D with songs of the same length: 690, 715 and 737 models, 62, 67 and 72 pictures, and about 10 to 25 MB more for every round. Small, but not zero; see known issues.
- Not tested: a real SHIELD, phone or Windows computer with this version.

## M81 (2026-12-30)

- `run-tests.cjs`: all 66 quick tests pass. All 41 browser tests pass. Two of them, `test-coop-browser.cjs` and `test-reduced-motion-browser.cjs`, ran out of time while other measurements used the same computer, and passed when they were run alone.
- `test-memory-browser.cjs` (new): no workers are left after an analysis and the same notes come out when they are opened again; four restarts add no models; the last song's sound is gone after a change from 3D to 2D; the mix of a song's tracks is the same to the last bit in seven cases; the library is read once; an open demo song is not read again.
- `test-studio-browser.cjs`: the hidden play test draws nothing between tries, keeps no sound, and starts again; the half-speed copy goes with its sound.
- `test-perf-log.cjs`, `test-perf-log-browser.cjs`: times up to 5 seconds, memory in every row.
- `bench-score.cjs` (new): one figure against M80. The result is in `docs/OPTIMERING.md`.
- Not tested: a real SHIELD, phone or Windows computer with this version. The figures come from a computer without a graphics chip.

## M80 (2026-12-29)

- `test-midi-led-profiles.cjs`: a pretended BeatStep like the owner's (pads send 35-42, steps 3, 7, 11 and 15 on), with and without answers, 4 and 8 lanes, playing and teaching. The first pad has the lamp of the first lane, no other pad is lit, and the steps are on again afterwards.
- `test-menu-control.cjs`, `test-menu-control-browser.cjs`: notes from the sequencer teach no pad and hit nothing; the Stop that ends it is not Back.
- `test-menu-music-browser.cjs`: the Metal tune still sounds in a browser where a page that reads a sound gets silence.
- `test-ultra-footing.cjs`: nobody in the band wears glasses.
- Not tested: a real BeatStep with this version, and Brave itself.

## Results for M01 (2026-12-25, Linux container, Chromium with software WebGL)

| Check | Result |
|---|---|
| `node tools/run-tests.cjs` (all CPU tests, incl. `test-ultra.cjs`, `test-ultra-stage.cjs`) | Pass |
| `node tools/test-ultra-browser.cjs` (switching, persistence, cleanup, phone profile, fallback in a song) | Pass |
| `node tools/test-startup-browser.cjs` (whole game: menu, demo, pause, reload; Performance and Detailed) | Pass, 163 s alone. One earlier run was stopped by a 170 s limit while other suites were running |
| `node tools/test-local-audio.cjs` with `start-local.py` | **Fails**, and fails identically on the original Beta commit `0aad11a`: it expects no service worker on localhost, but the game registers one. Not caused by Ultra; left unchanged |
| Neon captures: game cameras 1, 3, 4, 5, portrait, landscape; menu cameras 1, 3 | Viewed |
| Camera 2, tablet, TV, versus, eight pads, Kids in Ultra | Not checked |
| Ibiza and Metal after the last light tuning | Not checked |
| Android build and any physical device, TV or MIDI pad | Not tested |

The browser suites ran before the last cache-revision refresh and documentation changes; the CPU suite ran after them.

## Commands

- `node tools/run-tests.cjs --browser`: everything automated. Set `BB_CHROMIUM` if Chromium is not found.
- `node tools/capture-ultra.cjs --out DIR --profiles high,ultra --styles neon --cams 1,4 --screens game,menu`: real screenshots.
- `node tools/preview-performer.cjs out.png`, `node tools/preview-stage.cjs out.png`: studio views.
- `node tools/bench-ultra.cjs desktop` (or `mobile`): relative cost.

## Owner checklist on a real phone

1. Choose Ultra (3D), play one Neon song in each camera. Note stutter, heat, wrong colours.
2. Pause, lock the screen, answer a call, return. Sound and picture should come back.
3. Play for 30 minutes. Note temperature and whether quality drops.
4. Switch between the three graphics choices and restart the app.
