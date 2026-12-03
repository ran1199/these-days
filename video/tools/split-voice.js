// ─────────────────────────────────────────────────────────────
// split-voice.js — cuts one long voiceover recording into the
// video's parts (one per entry in script.js).
//
// Use it for a voice made elsewhere (an AI voice, or your own reading):
// save it as  video/voice/narration.wav  (or .mp3 / .m4a), reading the
// parts in order with a clear pause between them. make-video.command
// then uses it instead of the Mac's built-in voice.
//
// How it works: it finds the pauses in the recording and picks the
// ones that fall where each part should end (judged by how long each
// part's text is). Writes build/voice/<id>.wav and build/voice.js.
//
//   node tools/split-voice.js voice/narration.wav
// ─────────────────────────────────────────────────────────────
const { spawnSync, execFileSync } = require('child_process');
const fs = require('fs');
const path = require('path');

const FFMPEG = '/opt/local/bin/ffmpeg';
const FFPROBE = '/opt/local/bin/ffprobe';
const root = path.join(__dirname, '..');
const input = path.resolve(process.argv[2]);
const out = path.join(root, 'build', 'voice');
fs.rmSync(out, { recursive: true, force: true });
fs.mkdirSync(out, { recursive: true });
const SCRIPT = require(path.join(root, 'script.js'));

// ---------- The recording's length and its pauses ----------
const total = parseFloat(execFileSync(FFPROBE,
  ['-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', input]).toString());
const report = spawnSync(FFMPEG, ['-hide_banner', '-i', input, '-af', 'silencedetect=n=-38dB:d=0.25', '-f', 'null', '-'])
  .stderr.toString();
const pauses = [];
let start = null;
report.split('\n').forEach(function (line) {
  let m;
  if ((m = line.match(/silence_start: ([\d.]+)/))) start = parseFloat(m[1]);
  if ((m = line.match(/silence_end: ([\d.]+)/)) && start !== null) {
    pauses.push({ start: start, end: parseFloat(m[1]), length: parseFloat(m[1]) - start });
    start = null;
  }
});

// ---------- Where each part should end, judged by its text length ----------
const weights = SCRIPT.map(function (p) { return p.vo.length + 20; });
const sum = weights.reduce(function (a, b) { return a + b; }, 0);
let acc = 0;
const expected = weights.slice(0, -1).map(function (w) { acc += w; return total * acc / sum; });

// If voice/cuts.json lists where each part ends (checked by hand), use that.
// Otherwise pick, for each boundary in order, the best pause near where it's
// expected: long pauses are favored (paragraph breaks are longer than comma pauses).
const cuts = [];
let from = 0;
const cutsFile = path.join(path.dirname(input), 'cuts.json');
const manual = fs.existsSync(cutsFile) ? JSON.parse(fs.readFileSync(cutsFile)).ends : null;
if (manual && manual.length !== SCRIPT.length - 1) throw new Error('cuts.json needs ' + (SCRIPT.length - 1) + ' times');
if (manual) {
  manual.forEach(function (t) {
    const p = pauses.find(function (q) { return Math.abs(q.start - t) < 0.15; });
    if (!p) throw new Error('No pause in the recording at ' + t + ' s (from cuts.json)');
    cuts.push(p);
  });
}
if (!manual) expected.forEach(function (t) {
  let best = null, bestScore = Infinity;
  pauses.forEach(function (p, i) {
    if (i < from) return;
    const mid = (p.start + p.end) / 2;
    const score = Math.abs(mid - t) / total * 40 - p.length * 2.5;
    if (score < bestScore) { bestScore = score; best = i; }
  });
  if (best === null) throw new Error('Not enough pauses in the recording to split it into ' + SCRIPT.length + ' parts.');
  cuts.push(pauses[best]);
  from = best + 1;
});

// ---------- Cut the parts (keeping just the speech) ----------
const durations = {};
SCRIPT.forEach(function (part, i) {
  const a = i === 0 ? 0 : cuts[i - 1].end - 0.05;
  const b = i === SCRIPT.length - 1 ? total : cuts[i].start + 0.12;
  const file = path.join(out, part.id + '.wav');
  // trim the silence at the very start, and anything quiet left at the end
  execFileSync(FFMPEG, ['-v', 'error', '-y', '-i', input, '-ss', a.toFixed(3), '-to', b.toFixed(3),
    '-af', 'silenceremove=start_periods=1:start_threshold=-45dB:start_silence=0.03,areverse,' +
           'silenceremove=start_periods=1:start_threshold=-45dB:start_silence=0.08,areverse',
    '-ar', '48000', '-ac', '1', file]);
  const seconds = parseFloat(execFileSync(FFPROBE,
    ['-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', file]).toString());
  durations[part.id] = seconds;
  console.log('  ' + part.id.padEnd(12) + seconds.toFixed(1) + ' s   (from ' + a.toFixed(1) + ' s, pause ' +
    (i < cuts.length ? cuts[i].length.toFixed(2) + ' s' : '–') + ')');
});

fs.writeFileSync(path.join(root, 'build', 'voice.js'),
  '// Made by tools/split-voice.js: length of each voice clip, in seconds\n' +
  'window.VOICE = ' + JSON.stringify(durations, null, 2) + ';\n');
console.log('  Recording ' + total.toFixed(1) + ' s, split into ' + SCRIPT.length + ' parts');
