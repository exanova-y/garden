# Sound sources

## Played: steps and splashes

All four recordings are in the public domain (one dedicated by its author through PDSounds, three
under CC0), so no credit is required; they are credited here and in the app's footer anyway.

| Files          | Recording                       | Author      | Licence       | Page                                                               |
| -------------- | ------------------------------- | ----------- | ------------- | ------------------------------------------------------------------ |
| step-1…4.wav   | Footsteps on Old Concrete Slabs | SiriusS19YT | CC0 1.0       | https://freesound.org/people/SiriusS19YT/sounds/868548/            |
| grass-1…4.wav  | Hiking Boot Footsteps on Grass  | Fission9    | CC0 1.0       | https://freesound.org/people/Fission9/sounds/521587/               |
| bush-1…4.wav   | Walking through dry bushes      | NachtmahrTV | CC0 1.0       | https://freesound.org/people/NachtmahrTV/sounds/618113/            |
| splash-1…4.wav | Bathtub water splashes          | gradha      | Public domain | https://commons.wikimedia.org/wiki/File:Bathtub_water_splashes.ogg |

The Freesound recordings were cut from their high-quality MP3 previews, the splashes from the
Ogg file on Wikimedia Commons (PDSounds record 775).

### Processing (ffmpeg)

Each file is one take cut from the recording: one footstep, one splash, or one 0.45 s burst of
rustling picked where the bushes recording is loudest and free of cracks. Mono, a 3 ms fade-in
(40 ms for bushes), a fade-out over the last 60 ms (steps), 150 ms (bushes) or 250 ms (splashes),
peak set to −3 dBFS, 16-bit
WAV. WAV rather than MP3 because MP3 pads the start with silence, which would put every step late.

```sh
ffmpeg -ss START -t LENGTH -i in -ac 1 -ar RATE \
  -af "volume=GAIN,afade=t=in:d=0.003,afade=t=out:st=LENGTH-FADE:d=FADE" -c:a pcm_s16le out.wav
```

| File         | Start (s) | Length (s) | Gain (dB) | Rate (Hz) |
| ------------ | --------- | ---------- | --------- | --------- |
| step-1.wav   | 0.015     | 0.28       | +11.0     | 44100     |
| step-2.wav   | 1.881     | 0.30       | −0.9      | 44100     |
| step-3.wav   | 3.243     | 0.32       | +11.4     | 44100     |
| step-4.wav   | 4.515     | 0.38       | +1.6      | 44100     |
| grass-1.wav  | 0.100     | 0.34       | +7.1      | 44100     |
| grass-2.wav  | 0.803     | 0.26       | +6.4      | 44100     |
| grass-3.wav  | 2.275     | 0.42       | +10.5     | 44100     |
| grass-4.wav  | 3.053     | 0.28       | +6.7      | 44100     |
| bush-1.wav   | 1.44      | 0.45       | +23.3     | 44100     |
| bush-2.wav   | 5.56      | 0.45       | +25.7     | 44100     |
| bush-3.wav   | 10.48     | 0.45       | +26.6     | 44100     |
| bush-4.wav   | 17.54     | 0.45       | +21.5     | 44100     |
| splash-1.wav | 3.547     | 1.10       | +2.4      | 32000     |
| splash-2.wav | 17.051    | 0.90       | +2.5      | 32000     |
| splash-3.wav | 20.873    | 1.15       | +3.7      | 32000     |
| splash-4.wav | 25.033    | 1.40       | +0.6      | 32000     |

## No longer played: water.mp3, leaves.mp3

The looped brook and rustling leaves were removed from the app; the files remain.

Both clips are from Wikimedia Commons, used under Creative Commons Attribution
licences. They were looped, mixed to mono and levelled for this project as
described below. The changes are ours; the recordings are the authors'.

| File       | Recording                         | Author        | Licence   | Page                                                                        |
| ---------- | --------------------------------- | ------------- | --------- | --------------------------------------------------------------------------- |
| water.mp3  | Brook sound (a brook near Göreme) | TwoWings      | CC BY 3.0 | https://commons.wikimedia.org/wiki/File:Brook_sound.ogg                     |
| leaves.mp3 | Rustling leaves                   | Gravity Sound | CC BY 4.0 | https://commons.wikimedia.org/wiki/File:Rustling_leaves_(Gravity_Sound).wav |

Licences: https://creativecommons.org/licenses/by/3.0 and
https://creativecommons.org/licenses/by/4.0

## Processing (ffmpeg)

1. Prefilter. Water: high-pass at 60 Hz to remove rumble. Leaves: keep 4.7–15.5 s (this skips
   a quieter opening and a sharp crack at 15.8 s), then low-pass at 7 kHz so the rustle sounds
   like a canopy overhead rather than leaves handled at the ear.
2. Mono, since the app pans each voice itself.
3. Seamless loop: the clip minus its first 2 s, crossfaded equal-power (`qsin`) into those
   first 2 s. The end then runs straight back into the start.
4. Levelled to about −24.5 LUFS, limited to a −3.4 dBFS peak, MP3 at 96 kb/s.

```sh
ffmpeg -i in -filter_complex "[0:a]PREFILTER,aformat=channel_layouts=mono,asplit[a][b];\
[a]atrim=start=2,asetpts=PTS-STARTPTS[tail];[b]atrim=end=2,asetpts=PTS-STARTPTS[head];\
[tail][head]acrossfade=d=2:c1=qsin:c2=qsin" loop.wav
ffmpeg -i loop.wav -af "volume=GAIN,alimiter=limit=0.7:level=disabled" -b:a 96k out.mp3
```

Gains: water +8.8 dB, leaves +1.8 dB.
