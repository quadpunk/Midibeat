# Mic/IN: how it hears, and how well

Mic/IN (beta) belongs to the Mic/IN edition. The sound is analysed on the device and is neither saved nor sent.

## Method

- `mic-engine.js` runs in an AudioWorklet and reports level, strokes, single tones and, for guitar, the tones of a chord.
- Strokes (`striker` in `electric-guitar.js`): nine bands from 90 to 7400 Hz in 5 ms blocks. Three blocks together (five for bass) are compared with the loudest such value of the last 75 to 90 ms, so a steady tone that swings against the blocks is one stroke. The older treble detector is kept beside it.
- Single tones: YIN, with a shorter window for a quick first answer.
- Chords (`chord`): about 98 ms after a stroke, 65 semitones from E2 are measured, and a small net (65-32-1) sees them from each of the twelve tones. Trained on GuitarSet (CC BY 4.0), also distorted, in simulated rooms and with other music in the background. 0.26 ms per stroke on the development machine (0.16 before). A tone counts above -1.8, chosen on a player who was not trained on.
- Singing: the tone is followed every 20 ms. A note is hit when two readings in a row are within 0.8 semitones of it, in any octave; a held tone waits for the next note, so the same tone again counts without a break.
- Drums (`drums`, `sort`): a hit is a rise in the bass, the middle or the treble. What the next 60 ms have more of than the 30 ms before is compared with the three learnt drums together, so one hit can be several drums.
- The song is taken out first (`leak-cancel.js`): the game knows what it plays, learns how that sounds in the microphone after loudspeaker, room and delay, and subtracts it. A frequency domain Kalman filter in 16 parts of 512 samples, two channels, 0.17 s of room, delays up to 0.7 s. It adds 11 ms, which the time stamps take off. What it has learnt is kept until the next song. Strokes 14 dB (bass: 11 dB) or more below the song that was removed are taken for what remains of it.
- The chart for drums (`drumChart`) keeps drums struck within 30 ms together; strokes follow at least 105 ms apart. A hi-hat struck with another drum is asked for only on Advanced and Expert and in charts of one's own.
- A note is right when its tone, in any octave, is among the tones heard. A wrong tone is ignored and not punished.

## Measured

GuitarSet, a player who took no part in training or tuning. Clean acoustic guitar, recorded by a microphone and by a pickup.

| | Before, mic | Now, mic | Before, pickup | Now, pickup |
|---|---|---|---|---|
| Chords: right tone accepted | 16.8 % | 77.8 % | 14.4 % | 85.1 % |
| Chords: wrong tone accepted | 1.0 % | 7.8 % | 0.1 % | 3.9 % |
| Solo: right tone accepted | 95.3 % | 98.0 % | 97.4 % | 97.9 % |
| Solo: wrong tone accepted | 0.6 % | 4.1 % | 0.4 % | 1.4 % |
| Chords: strokes, F | 76.6 | 84.2 | 76.2 | 84.1 |
| Solo: strokes, F | 88.5 | 90.0 | 88.9 | 90.1 |

### Drums heard more easily, M93

Nearly every missed drum was a stroke that was not noticed at all, not one taken for another drum. The rise asked for is now 5, 2.5 and 1.4 times in the bass, middle and treble (5, 4 and 2 before), and what remains of the song must be passed by three times as much (`REST` .03). Eight songs, made-up room, three strokes of each drum learnt, private measuring:

| | Before | Now |
|---|---|---|
| Snare alone | 89 % | 97 % |
| Hi-hat alone | 71 % | 83 % |
| Strokes reported that nobody played | 1.3 % | 3.3 % |
| Medium chart, player alone | 90.5 % | 93.8 % |
| Medium chart, player and song equally loud | 89.9 % | 93.6 % |
| Medium chart, song 6 dB louder | 87.0 % | 91.3 % |
| Medium chart, nobody plays, only the song | 2.4 to 2.9 % | 1.5 % |

The medium charts now hold one song more, because its drums could not be learnt before. Two further songs that took no part in the choice: 93, 93 and 91 %, song alone 0.4 % at most.

### Chord net, M93

The same player, who took part in neither training nor choice. Right tone / wrong tone accepted, in percent, as the game judges.

| | Before, microphone | Now, microphone | Before, pickup | Now, pickup |
|---|---|---|---|---|
| Chords, clean | 78.9 / 7.8 | 81.0 / 6.3 | 85.1 / 3.9 | 84.1 / 3.2 |
| Solo, clean | 98.0 / 4.5 | 97.9 / 1.0 | 97.9 / 1.5 | 97.9 / 0.6 |
| Chords, other music 9 dB below | 76.5 / 13.4 | 78.3 / 10.7 | 77.8 / 10.7 | 77.3 / 8.9 |
| Solo, other music 9 dB below | 95.9 / 15.4 | 95.6 / 7.2 | 94.3 / 15.0 | 94.3 / 8.6 |

Simulated distortion, made from the pickup:

| | Before, crunch | Now, crunch | Before, high gain | Now, high gain |
|---|---|---|---|---|
| Chords | 82.6 / 7.2 | 83.5 / 6.9 | 75.7 / 13.3 | 78.7 / 15.2 |
| Solo | 97.7 / 1.7 | 97.9 / 0.8 | 97.3 / 5.9 | 97.3 / 3.8 |

Right tones are missed mostly where the stroke itself is missed, in quick strumming. A small net for strokes was tried as well: better on acoustic guitar, but it heard 34 % of the strokes of distorted rock guitar where the rules hear 72 %, so the rules stay.

### Songs with every instrument on its own track

Private measuring on 20 rock songs, distorted guitar included. Settings were chosen on ten of them; these are the other ten. Studio tracks, not a microphone in a room.

| | Before | Now |
|---|---|---|
| Singing: right tone accepted | 61 % | 86 % |
| Singing: tone two semitones away accepted | not measured | 10 % |
| Bass: strokes heard | 79 % | 88 % |
| Bass: reported strokes that are in the chart | 86 % | 83 % |
| Guitar: strokes heard | 69 % | 73 % |
| Guitar: reported strokes that are in the chart | 73 % | 68 % |
| Snare together with another drum | 81 % | 99 % |
| Kick together with another drum | 91 % | 96 % |
| Hi-hat together with another drum | 0 % | 73 % |
| Hi-hat accepted when only something else was struck | 0 % | 33 % |

The chart leaves out some strokes that are really played, so a stroke that is not in it is not always wrong. Two of the songs have most of the hi-hats that were not struck.

### Drums, by kind of stroke

Eight songs, made-up room, three strokes of each drum learnt; strokes 12 dB or more below the usual ones are left out: kick alone 98 %, snare alone 87 %, hi-hat alone 75 %, kick with hi-hat 99 and 85 %, snare with hi-hat 99 and 82 %.

### The song leaking into the microphone

Guitar, medium, notes hit when nobody plays and only the song is heard, and by the GuitarSet player. Strokes more than 18 dB below the middle one of the sound check (here: three strokes drawn at random) are left out. The leak is mixed in the computer, not recorded in a room; its level is compared with the player's.

| | Timing, before | Timing, now | Practice, before | Practice, now |
|---|---|---|---|---|
| Player, solo | 97.8 % | 97.0 % | 95.3 % | 94.5 % |
| Player, chords | 96.3 % | 95.8 % | 86.8 % | 86.3 % |
| Only the song, 30 dB weaker | 86 % | 0 % | 26 % | 0 % |
| Only the song, 20 dB weaker | 95 % | 73 % | 34 % | 26 % |
| Only the song, 12 dB weaker | 96 % | 95 % | 34 % | 34 % |

### The song taken out

Ten songs that no setting was chosen on. Loudspeaker, room, echo (0.26 to 0.52 s), delay (40 to 215 ms), distortion and noise are made up by the computer, and the player is the song's own track moved irregularly by up to 30 ms, so a real room can be harder. Levels compare the song with the player in the microphone. Notes hit, from the fifth second:

| | Before | Now |
|---|---|---|
| Singing: only the song, 6 dB louder than a singer | 27 % | 0.3 % |
| Singing: singer and song, song 6 dB louder (alone: 90 %) | 33 % | 88 % |
| Guitar, timing: only the song, 12 dB weaker | 94 % | 0 % |
| Guitar, timing: only the song, 6 dB louder | 97 % | 11 % |
| Guitar, timing: player and song (alone: 92 %) | 99 % | 92 % |
| Bass, timing: only the song, 6 dB louder | 97 % | 4 % |
| Bass, timing: player and song (alone: 99 %) | 98 % | 98 % |
| Bass, tones: only the song, 6 dB louder | not measured | 0 % |
| Bass, tones: player and song, song 6 dB louder (alone: 98 %) | not measured | 89 % |
| Drums: only the song, 6 dB louder | 15 % | 3 % |
| Drums: player and song (alone: 87 %) | 33 % | 83 % |

The bass is measured on seven other songs, its tones only where the recording leaves no doubt about the tone.

20 to 29 dB of the song goes when nobody plays, 13 to 22 dB while somebody does. The first two to four seconds of the first song are for learning. A microphone with a clock of its own (USB) that runs 80 ppm beside the loudspeaker's leaves more: 10 dB. Should the work take more than half of the sound thread's time, it is turned off.

Headphones or a cable are still best.

`tools/test-mic-engine.cjs` has made-up tones, chords, steady tones of every pitch and noise.
`tools/test-mic-song-browser.cjs` plays a whole song through a made-up microphone: right tones, chords, wrong tones and only timing.

### Vocal reduction

Takes the singer out of the song while you sing. It keeps what differs between left and right, and weakens what is the same in both, except the bass. Ten songs, twelve seconds of singing from each:

| Step | The singer | The rest of the music |
| --- | --- | --- |
| Light | −9 dB (before −2) | −2.6 dB |
| Medium | −15 dB (before −3) | −3.6 dB |
| Strong | −23 dB (before −4) | −4.3 dB |

It needs a song in stereo. In a mono song nothing tells the singer from the rest. What is mixed in the middle with the singer, often the snare, goes down too, and echo from the voice stays at the sides.

## Not measured

- A real loudspeaker in a real room: no measurements.
- Crash, ride and toms are not told apart from the three learnt drums.
- No physical phone, microphone or audio interface has been tried with this version. The delay of the way in differs between devices; the game offers to correct it after a song.
- The tones asked for come from the analysis of a mixed song and are often wrong for guitar. Guitar therefore starts with only the timing.
