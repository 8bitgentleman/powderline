# Announcer voice

The announcer is **Fenrir**, a Gemini TTS voice Matt picked from a three-voice sampler (Puck, Zephyr,
Fenrir). The help screen discloses that the voice is AI-generated. There are 40 short callouts
("Three", "Go!", "Huge!", "Stomped it!", "Ooh, bail!", medal calls...), about 160 KB of MP3, about
217 KB as base64 inside `index.html`.

## Playback

`say(id, force)` in `src/70_audio.js` plays a clip from `VOICE_DATA` on its own bus, ducking the
music. Unknown ids, or clips that fail to decode, fall back to `speechSynthesis` with the line from
`VOICE_TEXT`. Volume is the `voice` level in `auSet`/settings. Calls come from `handleEvents` in
`90_main.js`; some are random (50%) so the announcer doesn't talk over every trick.

## When each line plays

Rule: a line names what the callout on screen shows at that moment. `trickLine(e)` in `90_main.js`
picks the line for a landed trick; everything else is in `handleEvents`.

| Event (callout) | Line(s) | When |
|---|---|---|
| countdown 3 2 1, GO! | three, two, one, go | forced; the digits change at -3, -2, -1 s, with the voice |
| kicker launch, big | flip ("Flip it!") | 25%, as a prompt in the air |
| air trick, sketchy | sketchy | 50% |
| rail trick (50-50, Boardslide) ≥ 500 | grind, railslide (Boardslide) | 60%; presses say nothing |
| Switch ... ≥ 800 | switch | |
| Big Air (no trick) | bigair | |
| air trick ≥ 1400 | huge, massive, unreal, insane, stomped (flips); spin, huge, unreal, stomped (720+); huge, massive, stomped, clean (others) | |
| 720/900/1080 under 1400 | spin | 50% |
| air trick 500–1400 | nice, smooth, clean | 35% |
| combo banked | combo (≥ 5000), banked (≥ 2000) | |
| BAIL with a combo ≥ 1000 lost | lost | forced; the callout reads BAIL / COMBO LOST -pts |
| BAIL (a landing or a rail) | bail | forced, 60% |
| OFF COURSE, CREVASSE, WIPEOUT, SMACKED | offcourse, crevasse, wipeout, smacked | forced |
| SECRET LINE | secret | forced |
| groomer blade launch | groomer ("Groomer launch!") | forced |
| put back after a respawn | recover ("Back on your feet!") | 50%, queued |
| hype bar full | hypemax | once per fill, queued |
| boost with a full bar | boost | |
| inflatable bounce | bounce ("Boing!") | 50%; not the groomer blade |
| split vs your best | faster, slower | queued up to 2.5 s so a trick line doesn't swallow it |
| finish, results | finish; then the medal, then record for a new best | forced |

`say(id, force, queue)`: force cuts in; otherwise a line within 2.5 s of the last is dropped, unless
`queue` (ms) is given, in which case it plays when the current line ends (`sayTick()` each frame).

## Regenerating clips

Only needed when a line is added or changed. Runs on Matt's Mac (needs `ffmpeg` at
`/opt/homebrew/bin/ffmpeg` and the Gemini key).

1. Edit `tools/voice/lines.json`: `[{ "id": "go", "text": "Go!" }, ...]`. The id is what `say()` uses.
2. Generate:
   ```sh
   zsh -ic 'bwsrun node tools/gen-voice.mjs --lines tools/voice/lines.json --voices Fenrir'
   ```
   `bwsrun` injects `GEMINI_API_KEY` from Bitwarden. Default model `gemini-3.8-flash-tts`
   (`--model` to change, `--style "..."` for the delivery prompt). Existing WAVs in
   `tools/voice/out/Fenrir/` are reused unless `--force`. Output is trimmed, normalised WAV + MP3.
3. Pack: `node tools/pack-voice.mjs Fenrir` (24 kHz mono 32 kbps MP3s into `tools/voice/pack/`,
   then base64 into `src/72_voice_data.js`).
4. `./build.sh`.

`tools/voice/out/` (raw WAVs, the sampler page) is git-ignored. `tools/voice/pack/*.mp3` and the
generated `src/72_voice_data.js` are committed. Never edit `72_voice_data.js` by hand.

## SFX and music

Everything else is procedural WebAudio in `70_audio.js`: master → glue compressor → limiter;
`auEnv` envelopes every voice; `auGate` throttles per sound type (cap 40 voices); cached
white/pink/brown noise loops; board layers voiced per surface (`AU_SURF`), edge bite, metal vs wood
grind loops, height-scaled wind, boost roar. `auBeat` drives the crowd speakers' hop and music
notes. `auSet({ mute, sfx, music, voice })` takes levels from 0 to 1.

The music is one synthesised 8-bar loop at 128 bpm (about 15 s: kick, snare, hats, a saw bass line that
drops a tone for bars 5 to 8, and a triangle lead on odd bars), the same on every course. It plays only
during a run, and the announcer ducks it. No music is generated offline.

Default levels: SFX 65%, music 60%, voice 30% of the bus gains (sfx 0.8, music 0.3, voice 1.1). v0.46.1
lowered all three from 100% (Matt: too loud), and the voice was halved again from 65% later (Matt, 2026-12-28).
A save that still sits on an old default (100% from before v0.46.1, or 65% voice) takes the new default once
(`set.audio2`, `set.audio3` mark the moves); any other level the player chose is kept.
