// ─────────────────────────────────────────────────────────────
// make-voice.js — reads each part of script.js aloud with the Mac's
// built-in voice ("Ava (Premium)") and saves it as a sound file.
// Also writes build/voice.js: how long each clip is, so the video
// can give each part exactly enough time.
//
// Used by make-video.command; you don't need to run it yourself.
// ─────────────────────────────────────────────────────────────
const { execFileSync } = require('child_process');
const fs = require('fs');
const path = require('path');

const VOICE = 'Ava (Premium)';
const RATE = '172';                       // words per minute: calm, clear
const FFPROBE = '/opt/local/bin/ffprobe';

const root = path.join(__dirname, '..');
const out = path.join(root, 'build', 'voice');
fs.rmSync(out, { recursive: true, force: true });
fs.mkdirSync(out, { recursive: true });

const SCRIPT = require(path.join(root, 'script.js'));
const durations = {};
let total = 0;

SCRIPT.forEach(function (part) {
  const file = path.join(out, part.id + '.aiff');
  execFileSync('say', ['-v', VOICE, '-r', RATE, '-o', file, part.vo]);
  const seconds = parseFloat(execFileSync(FFPROBE,
    ['-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', file]).toString());
  durations[part.id] = seconds;
  total += seconds;
  console.log('  ' + part.id.padEnd(12) + seconds.toFixed(1) + ' s');
});

fs.writeFileSync(path.join(root, 'build', 'voice.js'),
  '// Made by tools/make-voice.js: length of each voice clip, in seconds\n' +
  'window.VOICE = ' + JSON.stringify(durations, null, 2) + ';\n');
console.log('  Voice total: ' + total.toFixed(1) + ' s');
