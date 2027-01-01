# Mic/IN: how it hears, and how well

Mic/IN (beta) belongs to the Mic/IN edition. The sound is analysed on the device and is neither saved nor sent.

## Method

- `mic-engine.js` runs in an AudioWorklet and reports level, strokes, single tones and, for guitar, the tones of a chord.
- Strokes (`striker` in `electric-guitar.js`): nine bands from 90 to 7400 Hz in 5 ms blocks. Three blocks together (five for bass) are compared with the loudest such value of the last 75 to 90 ms, so a steady tone that swings against the blocks is one stroke. The older treble detector is kept beside it.
- Single tones: YIN, with a shorter window for a quick first answer.
- Chords (`chord`): about 98 ms after a stroke, 60 semitones from A2 are measured and weighed from each of the twelve tones. 61 numbers, trained on GuitarSet (CC BY 4.0).
- Singing: the tone is followed every 20 ms. A note is hit when two readings in a row are within 0.8 semitones of it, in any octave; a held tone waits for the next note, so the same tone again counts without a break.
- Drums (`drums`, `sort`): a hit is a rise in the bass, the middle or the treble. What the next 60 ms have more of than the 30 ms before is compared with the three learnt drums together, so one hit can be several drums.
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

### The song leaking into the microphone

Guitar, medium, notes hit when nobody plays and only the song is heard, and by the GuitarSet player. Strokes more than 18 dB below the middle one of the sound check (here: three strokes drawn at random) are left out. The leak is mixed in the computer, not recorded in a room; its level is compared with the player's.

| | Timing, before | Timing, now | Practice, before | Practice, now |
|---|---|---|---|---|
| Player, solo | 97.8 % | 97.0 % | 95.3 % | 94.5 % |
| Player, chords | 96.3 % | 95.8 % | 86.8 % | 86.3 % |
| Only the song, 30 dB weaker | 86 % | 0 % | 26 % | 0 % |
| Only the song, 20 dB weaker | 95 % | 73 % | 34 % | 26 % |
| Only the song, 12 dB weaker | 96 % | 95 % | 34 % | 34 % |

With a loudspeaker near the microphone the song still plays for the player. Headphones or a cable are needed.

`tools/test-mic-engine.cjs` has made-up tones, chords, steady tones of every pitch and noise.
`tools/test-mic-song-browser.cjs` plays a whole song through a made-up microphone: right tones, chords, wrong tones and only timing.

## Not measured

- Drums, bass and singing through a microphone in a room, with the song leaking in: no measurements.
- Crash, ride and toms are not told apart from the three learnt drums.
- No physical phone, microphone or audio interface has been tried with this version. The delay of the way in differs between devices; the game offers to correct it after a song.
- The tones asked for come from the analysis of a mixed song and are often wrong for guitar. Guitar therefore starts with only the timing.
