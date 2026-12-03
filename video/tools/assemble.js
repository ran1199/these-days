// ─────────────────────────────────────────────────────────────
// assemble.js — turns the recording into the final video:
//   • the recorded frames → smooth 30 frames-per-second picture
//   • each voice clip placed exactly where its part started
//   • subtitles: already in the picture, and also saved as an .srt file
//     (for YouTube, Vimeo, LinkedIn… which can show their own captions)
//
//   node tools/assemble.js build/recording "output/These Days – case study"
// ─────────────────────────────────────────────────────────────
const { execFileSync } = require('child_process');
const fs = require('fs');
const path = require('path');

const FFMPEG = '/opt/local/bin/ffmpeg';
const root = path.join(__dirname, '..');
const recDir = path.resolve(process.argv[2]);
const outBase = path.resolve(process.argv[3]);
fs.mkdirSync(path.dirname(outBase), { recursive: true });

const rec = JSON.parse(fs.readFileSync(path.join(recDir, 'recording.json')));
const frames = rec.frames;
const t0 = frames[0].t;                                   // the video starts at the first frame
const videoLength = frames[frames.length - 1].t - t0 + 0.5;

// ---------- Picture: each frame stays on screen until the next one ----------
let list = '';
frames.forEach(function (f, i) {
  const next = i + 1 < frames.length ? frames[i + 1].t : f.t + 0.5;
  list += "file '" + f.file + "'\nduration " + Math.max(0.001, next - f.t).toFixed(4) + '\n';
});
list += "file '" + frames[frames.length - 1].file + "'\n";
fs.writeFileSync(path.join(recDir, 'frames.txt'), list);

// ---------- Sound: each voice clip at its moment ----------
const args = ['-y', '-v', 'error', '-f', 'concat', '-safe', '0', '-i', path.join(recDir, 'frames.txt')];
const mix = [];
rec.parts.forEach(function (part, i) {
  // the Mac voice makes .aiff files; a split recording (split-voice.js) makes .wav files
  const wav = path.join(root, 'build', 'voice', part.id + '.wav');
  args.push('-i', fs.existsSync(wav) ? wav : path.join(root, 'build', 'voice', part.id + '.aiff'));
  const ms = Math.max(0, Math.round((part.voiceStart - t0) * 1000));
  mix.push('[' + (i + 1) + ':a]aresample=48000,adelay=' + ms + '|' + ms + '[v' + i + ']');
});
const labels = rec.parts.map(function (_, i) { return '[v' + i + ']'; }).join('');
const filter = mix.join(';') + ';' + labels + 'amix=inputs=' + rec.parts.length +
  ':normalize=0:duration=longest,loudnorm=I=-16:TP=-1.5:LRA=11,aresample=48000[a];' +
  '[0:v]fps=30,format=yuv420p[v]';

args.push('-filter_complex', filter, '-map', '[v]', '-map', '[a]',
  '-t', videoLength.toFixed(2),
  '-c:v', 'libx264', '-preset', 'slow', '-crf', '18', '-profile:v', 'high',
  '-c:a', 'aac', '-b:a', '192k', '-ac', '2',
  '-movflags', '+faststart', outBase + '.mp4');
execFileSync(FFMPEG, args, { stdio: 'inherit' });

// ---------- Subtitle file (.srt) ----------
function stamp(sec) {
  const ms = Math.max(0, Math.round(sec * 1000));
  const h = Math.floor(ms / 3600000), m = Math.floor(ms / 60000) % 60, s = Math.floor(ms / 1000) % 60;
  return [h, m, s].map(function (n) { return String(n).padStart(2, '0'); }).join(':') + ',' + String(ms % 1000).padStart(3, '0');
}
const srt = rec.cues.map(function (c, i) {
  return (i + 1) + '\n' + stamp(c.start - t0) + ' --> ' + stamp(c.end - t0) + '\n' + c.text + '\n';
}).join('\n');
fs.writeFileSync(outBase + '.srt', srt);

const mins = Math.floor(videoLength / 60), secs = Math.round(videoLength % 60);
console.log('  Saved ' + path.basename(outBase) + '.mp4 (' + mins + ':' + String(secs).padStart(2, '0') + ') and .srt');
