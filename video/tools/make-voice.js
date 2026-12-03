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

const VOICE = 'Zoe (Premium)';            // a warm female voice built into macOS ('Ava (Premium)' also works)
const RATE = '150';                       // words per minute: a calm narration pace

// A more human reading: a short breath after each sentence and after a colon.
// ([[slnc N]] is a pause of N milliseconds, understood by the Mac's voices.)
function natural(text) {
  return text
    .replace(/([.!?])\s+/g, '$1 [[slnc 620]] ')
    .replace(/:\s+/g, ': [[slnc 300]] ');
}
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
  execFileSync('say', ['-v', VOICE, '-r', RATE, '-o', file, natural(part.vo)]);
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
