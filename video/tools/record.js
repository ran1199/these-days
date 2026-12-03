// ─────────────────────────────────────────────────────────────
// record.js — records the case-study stage as a series of pictures.
//
// It opens stage.html in Chrome, invisibly (no window appears), at
// exactly 1920 × 1080, plays the whole script, and saves every frame
// Chrome draws, with the time it was drawn. make-video.command then
// turns the frames + the voice into the final video.
//
// Uses your installed Google Chrome with a separate, temporary profile
// (your own Chrome, tabs and logins are not touched). Nothing is installed.
//
//   node tools/record.js http://localhost:8766/video/stage.html build/recording
// ─────────────────────────────────────────────────────────────
const { spawn } = require('child_process');
const fs = require('fs');
const path = require('path');
const os = require('os');

const CHROME = '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const url = process.argv[2];
const outDir = process.argv[3];
const W = 1920, H = 1080;

fs.rmSync(outDir, { recursive: true, force: true });
fs.mkdirSync(path.join(outDir, 'frames'), { recursive: true });
const profile = fs.mkdtempSync(path.join(os.tmpdir(), 'these-days-rec-'));

// ---------- Start Chrome and talk to it over a pipe (Chrome DevTools Protocol) ----------
const chrome = spawn(CHROME, [
  '--headless=new', '--remote-debugging-pipe', '--user-data-dir=' + profile,
  '--no-first-run', '--no-default-browser-check', '--mute-audio', '--hide-scrollbars',
  '--window-size=' + W + ',' + H, '--force-device-scale-factor=1',
  '--autoplay-policy=no-user-gesture-required',
  '--disable-background-timer-throttling', '--disable-renderer-backgrounding',
  '--disable-backgrounding-occluded-windows',
  'about:blank',
], { stdio: ['ignore', 'ignore', 'ignore', 'pipe', 'pipe'] });

const toChrome = chrome.stdio[3];
const fromChrome = chrome.stdio[4];
let nextId = 1;
const waiting = new Map();
const listeners = [];
let buffer = Buffer.alloc(0);

fromChrome.on('data', function (chunk) {
  buffer = Buffer.concat([buffer, chunk]);
  let end;
  while ((end = buffer.indexOf(0)) !== -1) {
    const msg = JSON.parse(buffer.slice(0, end).toString());
    buffer = buffer.slice(end + 1);
    if (msg.id && waiting.has(msg.id)) {
      const w = waiting.get(msg.id);
      waiting.delete(msg.id);
      msg.error ? w.reject(new Error(JSON.stringify(msg.error))) : w.resolve(msg.result);
    } else if (msg.method) {
      listeners.forEach(function (fn) { fn(msg); });
    }
  }
});

function send(method, params, sessionId) {
  const id = nextId++;
  const msg = { id: id, method: method, params: params || {} };
  if (sessionId) msg.sessionId = sessionId;
  toChrome.write(JSON.stringify(msg) + '\0');
  return new Promise(function (resolve, reject) { waiting.set(id, { resolve: resolve, reject: reject }); });
}

async function main() {
  const { targetInfos } = await send('Target.getTargets');
  const page = targetInfos.find(function (t) { return t.type === 'page'; });
  const { sessionId } = await send('Target.attachToTarget', { targetId: page.targetId, flatten: true });
  const s = function (m, p) { return send(m, p, sessionId); };

  await s('Page.enable');
  await s('Runtime.enable');
  await s('Emulation.setDeviceMetricsOverride', { width: W, height: H, deviceScaleFactor: 1, mobile: false });
  listeners.push(function (msg) {
    if (msg.method === 'Runtime.consoleAPICalled' && msg.params.type !== 'log') {
      console.log('  [page] ' + msg.params.args.map(function (a) { return a.value || a.description; }).join(' '));
    }
  });

  const loaded = new Promise(function (r) {
    listeners.push(function (msg) { if (msg.method === 'Page.loadEventFired') r(); });
  });
  await s('Page.navigate', { url: url });
  await loaded;
  const ok = await s('Runtime.evaluate', { expression: 'Stage.ready()', awaitPromise: true, returnByValue: true });
  if (ok.exceptionDetails) throw new Error('Stage.ready failed: ' + JSON.stringify(ok.exceptionDetails));
  console.log('  Stage ready, recording…');

  // ---------- Save every frame Chrome draws ----------
  const frames = [];
  listeners.push(function (msg) {
    if (msg.method !== 'Page.screencastFrame' || msg.sessionId !== sessionId) return;
    const p = msg.params;
    const file = 'frames/' + String(frames.length + 1).padStart(6, '0') + '.jpg';
    fs.writeFileSync(path.join(outDir, file), Buffer.from(p.data, 'base64'));
    frames.push({ file: file, t: p.metadata.timestamp });
    s('Page.screencastFrameAck', { sessionId: p.sessionId }).catch(function () {});
  });
  await s('Page.startScreencast', { format: 'jpeg', quality: 92, maxWidth: W, maxHeight: H, everyNthFrame: 1 });

  const res = await s('Runtime.evaluate', { expression: 'Stage.run()', awaitPromise: true, returnByValue: true });
  if (res.exceptionDetails) throw new Error('Stage.run failed: ' + JSON.stringify(res.exceptionDetails));
  await new Promise(function (r) { setTimeout(r, 600); });
  await s('Page.stopScreencast');

  const log = res.result.value;
  log.frames = frames;
  fs.writeFileSync(path.join(outDir, 'recording.json'), JSON.stringify(log, null, 1));
  const secs = frames.length ? frames[frames.length - 1].t - frames[0].t : 0;
  console.log('  Recorded ' + frames.length + ' frames over ' + secs.toFixed(1) + ' s (about ' +
    (frames.length / Math.max(1, secs)).toFixed(0) + ' frames per second)');
}

// Close Chrome, wait until it has really quit, then remove its temporary profile
function finish(code) {
  const done = function () {
    try { fs.rmSync(profile, { recursive: true, force: true }); } catch (e) { /* the system cleans temp folders anyway */ }
    process.exit(code);
  };
  chrome.once('exit', function () { setTimeout(done, 300); });
  chrome.kill();
  setTimeout(done, 5000);            // just in case
}

main().then(function () {
  finish(0);
}).catch(function (e) {
  console.error('Recording failed: ' + e.message);
  finish(1);
});
