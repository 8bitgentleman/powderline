# Announcer voice

The announcer is **Fenrir**, a Gemini TTS voice Matt picked from a three-voice sampler (Puck, Zephyr,
Fenrir). The help screen discloses that the voice is AI-generated. There are 34 short callouts
("Three", "Go!", "Huge!", "Stomped it!", "Ooh, bail!", medal calls...), about 160 KB of MP3, about
217 KB as base64 inside `index.html`.

## Playback

`say(id, force)` in `src/70_audio.js` plays a clip from `VOICE_DATA` on its own bus, ducking the
music. Unknown ids, or clips that fail to decode, fall back to `speechSynthesis` with the line from
`VOICE_TEXT`. Volume is the `voice` level in `auSet`/settings. Calls come from `handleEvents` in
`90_main.js`; some are random (50%) so the announcer doesn't talk over every trick.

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
