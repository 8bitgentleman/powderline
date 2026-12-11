#!/usr/bin/env node
// Gemini TTS -> WAV -> trimmed/normalised mono MP3.
// Usage: zsh -ic 'bwsrun node tools/gen-voice.mjs --lines lines.json --voices Puck,Fenrir [--style "..."] [--model m] [--force]'
// lines.json: [{ "id": "go", "text": "Go!" }, ...]. Needs GEMINI_API_KEY in env.
import { readFileSync, writeFileSync, mkdirSync, existsSync, statSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const HERE = dirname(fileURLToPath(import.meta.url));
const FFMPEG = '/opt/homebrew/bin/ffmpeg';
const ENDPOINT = 'https://generativelanguage.googleapis.com/v1beta/interactions';
const DEFAULT_MODEL = 'gemini-3.8-flash-tts';
const DEFAULT_STYLE = 'high-energy extreme-sports announcer shouting a short callout with hype and punch';

const args = process.argv.slice(2);
const opt = (name, def) => { const i = args.indexOf('--' + name); return i >= 0 ? args[i + 1] : def; };
const force = args.includes('--force');
const linesFile = opt('lines');
const voices = (opt('voices', 'Puck')).split(',').map(s => s.trim()).filter(Boolean);
const style = opt('style', DEFAULT_STYLE);
const model = opt('model', DEFAULT_MODEL);
const outRoot = resolve(opt('out', join(HERE, 'voice/out')));
if (!linesFile) { console.error('missing --lines <file.json>'); process.exit(1); }
const key = process.env.GEMINI_API_KEY;
if (!key) { console.error('GEMINI_API_KEY not set (run via bwsrun)'); process.exit(1); }
const lines = JSON.parse(readFileSync(linesFile, 'utf8'));

function wavFromPcm(pcm, rate = 24000) {
  const h = Buffer.alloc(44);
  h.write('RIFF', 0); h.writeUInt32LE(36 + pcm.length, 4); h.write('WAVEfmt ', 8);
  h.writeUInt32LE(16, 16); h.writeUInt16LE(1, 20); h.writeUInt16LE(1, 22);
  h.writeUInt32LE(rate, 24); h.writeUInt32LE(rate * 2, 28); h.writeUInt16LE(2, 32); h.writeUInt16LE(16, 34);
  h.write('data', 36); h.writeUInt32LE(pcm.length, 40);
  return Buffer.concat([h, pcm]);
}

function findAudio(node) { // locate base64 "data" in steps[].content[]
  if (!node || typeof node !== 'object') return null;
  if (typeof node.data === 'string' && node.data.length > 100) return node.data;
  for (const v of Object.values(node)) { const r = findAudio(v); if (r) return r; }
  return null;
}

async function tts(text, voice) {
  const body = {
    model,
    input: [{ type: 'user_input', content: [{ type: 'text', text,
      annotations: [{ type: 'speech_metadata', style }] }] }],
    response_format: { type: 'audio', mime_type: 'audio/wav', sample_rate: 24000 },
    generation_config: { speech_config: [{ voice }] },
    stream: false,
  };
  for (let attempt = 1; attempt <= 4; attempt++) {
    const res = await fetch(ENDPOINT, { method: 'POST',
      headers: { 'x-goog-api-key': key, 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
    const raw = await res.text();
    if (res.ok) {
      const json = JSON.parse(raw);
      const b64 = findAudio(json);
      if (!b64) throw new Error('no audio in response: ' + raw.slice(0, 300));
      if (json.usage) console.log('   usage', JSON.stringify(json.usage));
      const buf = Buffer.from(b64, 'base64');
      return buf.subarray(0, 4).toString() === 'RIFF' ? buf : wavFromPcm(buf);
    }
    if (res.status === 429 || res.status >= 500) { await new Promise(r => setTimeout(r, 2000 * attempt)); continue; }
    throw new Error(`HTTP ${res.status}: ${raw.slice(0, 400)}`);
  }
  throw new Error('retries exhausted');
}

function toMp3(wav, mp3) {
  const trim = 'silenceremove=start_periods=1:start_threshold=-45dB:start_silence=0.04';
  const af = `${trim},areverse,${trim},areverse,loudnorm=I=-16:TP=-1.5:LRA=11`;
  execFileSync(FFMPEG, ['-y', '-loglevel', 'error', '-i', wav, '-af', af, '-ac', '1', '-ar', '44100',
    '-c:a', 'libmp3lame', '-b:a', '48k', mp3]);
}

for (const voice of voices) {
  const dir = join(outRoot, voice);
  mkdirSync(dir, { recursive: true });
  for (const { id, text } of lines) {
    const wav = join(dir, id + '.wav'), mp3 = join(dir, id + '.mp3');
    if (!force && existsSync(wav) && statSync(wav).size > 1000) console.log(`${voice}/${id}: cached wav`);
    else { console.log(`${voice}/${id}: "${text}"`); writeFileSync(wav, await tts(text, voice)); }
    toMp3(wav, mp3);
  }
}
console.log('done');
