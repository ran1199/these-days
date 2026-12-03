/* ==========================================================
   These Days — case-study video stage
   Plays script.js from start to finish: slides, the live prototype,
   a drawn mouse pointer, and subtitles timed to the voiceover.

   tools/record.js calls  Stage.ready()  and then  Stage.run(),
   which returns a log of when everything happened (used to place
   the voice clips and write the subtitle file).
   You can also open stage.html in Chrome and run Stage.run() in the console.
   ========================================================== */

(function () {
  'use strict';

  const SCRIPT = window.SCRIPT;
  const VOICE = window.VOICE || {};
  const LEAD = 0.7;          // seconds of picture before the voice starts in each part
  const TAIL = 1.0;          // seconds after the voice ends

  const body = document.body;
  const proto = document.getElementById('proto');
  const chapter = document.getElementById('chapter');
  const cardBox = document.getElementById('card');
  const cursor = document.getElementById('cursor');
  const subs = document.querySelector('#subs span');
  let F = null;              // the prototype's window (inside the frame)

  function wait(ms) { return new Promise(function (r) { setTimeout(r, ms); }); }
  function now() { return Date.now() / 1000; }
  function waitUntil(t) { return wait(Math.max(0, (t - now()) * 1000)); }

  /* ==========================================================
     Getting ready: the prototype loaded, his clips playable
     ========================================================== */
  const clips = {};          // Winnie clips for the title slides

  async function ready() {
    if (!proto.contentWindow.Scenes) {
      await new Promise(function (r) { proto.addEventListener('load', r, { once: true }); });
    }
    F = proto.contentWindow;
    F.Winnie.blockCalm('video');            // poses change only when the script says so
    await waitForVideos(F.document);

    ['loaf', 'costume'].forEach(function (name) {
      const v = document.createElement('video');
      v.src = '../website/assets/clips/' + name + '.webm';
      v.muted = true; v.loop = true; v.playsInline = true; v.autoplay = true;
      clips[name] = v;
      v.play().catch(function () {});
    });
    await waitForVideos(document, Object.values(clips));
    // Every picture loaded before recording starts (the setup album, the slides' photos)
    await waitForImages(Array.from(F.document.images));
    await waitForImages([3, 9, 12].map(function (i) {
      const img = new Image();
      img.src = photoSrc(i);
      return img;
    }));
    await document.fonts.ready;
    await F.document.fonts.ready;
    await wait(500);
    return true;
  }

  async function waitForImages(list) {
    await Promise.all(list.map(function (img) {
      return img.decode ? img.decode().catch(function () {}) : null;
    }));
  }

  async function waitForVideos(doc, list) {
    const videos = list || Array.from(doc.querySelectorAll('video'));
    for (let i = 0; i < 100; i++) {
      if (videos.every(function (v) { return v.readyState >= 3; })) return;
      await wait(100);
    }
  }

  /* ==========================================================
     Subtitles: the voice text in short lines, timed to the clip
     ========================================================== */
  const MAX_CHARS = 84;

  function splitLine(text) {
    if (text.length <= MAX_CHARS) return [text];
    // split at the comma/colon closest to the middle
    const mid = text.length / 2;
    let best = -1;
    const re = /[,:;] /g;
    let m;
    while ((m = re.exec(text))) {
      if (best === -1 || Math.abs(m.index - mid) < Math.abs(best - mid)) best = m.index;
    }
    if (best === -1) {           // no comma: split at the space closest to the middle
      best = text.lastIndexOf(' ', mid);
      return splitLine(text.slice(0, best)).concat(splitLine(text.slice(best + 1)));
    }
    return splitLine(text.slice(0, best + 1)).concat(splitLine(text.slice(best + 2)));
  }

  function chunks(text) {
    const sentences = text.match(/[^.!?]+[.!?]+["”’]?(\s|$)|[^.!?]+$/g).map(function (s) { return s.trim(); });
    return sentences.reduce(function (all, s) { return all.concat(splitLine(s)); }, []);
  }

  // When each line is on screen: shared out by length (pauses after full stops and commas)
  function timeChunks(lines, start, duration) {
    const weight = function (l) { return l.length + (/[.!?]$/.test(l) ? 16 : /[,:;]$/.test(l) ? 7 : 0); };
    const total = lines.reduce(function (s, l) { return s + weight(l); }, 0);
    let t = start;
    return lines.map(function (l) {
      const d = duration * weight(l) / total;
      const cue = { text: l, start: t, end: t + d };
      t += d;
      return cue;
    });
  }

  function playSubs(cues, onCue) {
    cues.forEach(function (cue, i) {
      setTimeout(function () {
        subs.textContent = cue.text;
        subs.classList.add('is-visible');
        if (onCue) onCue(i);
      }, Math.max(0, (cue.start - now()) * 1000));
    });
    const last = cues[cues.length - 1];
    setTimeout(function () { subs.classList.remove('is-visible'); }, Math.max(0, (last.end + 0.25 - now()) * 1000));
  }

  /* ==========================================================
     Slides
     ========================================================== */
  function esc(s) { return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;'); }

  function photoSrc(i) {
    const photos = F.Polaroid.photos;
    const p = photos[i % photos.length];
    return p.src.indexOf('data:') === 0 ? p.src : '../website/' + encodeURI(p.src);
  }

  function buildCard(card) {
    const el = document.createElement('div');
    el.className = 'card-inner lay-' + card.layout;
    let html = '<div class="text">' +
      (card.eyebrow ? '<div class="eyebrow">' + esc(card.eyebrow) + '</div>' : '') +
      '<h1 class="card-title">' + esc(card.title) + '</h1>';
    if (card.sub) html += '<p class="sub">' + esc(card.sub) + '</p>';
    if (card.meta) html += '<div class="meta">' + esc(card.meta) + '</div>';
    if (card.points) html += '<ul class="points">' + card.points.map(function (p) { return '<li>' + esc(p) + '</li>'; }).join('') + '</ul>';
    html += '</div>';
    if (card.layout === 'need') {
      const spots = [[30, 10, -5], [300, 120, 4], [90, 330, -2]];
      html += '<div class="photos">' + spots.map(function (s, i) {
        return '<div class="photo" style="left:' + s[0] + 'px;top:' + s[1] + 'px;transform:rotate(' + s[2] + 'deg) translateY(20px)" data-rot="' + s[2] + '">' +
          '<img src="' + photoSrc([3, 9, 12][i]) + '" alt=""></div>';
      }).join('') + '</div>';
    }
    if (card.principles) {
      html += '<div class="principles">' + card.principles.map(function (p, i) {
        return '<div class="principle"><div class="num">0' + (i + 1) + '</div><div class="p1">' + esc(p[0]) + '</div><div class="p2">' + esc(p[1]) + '</div></div>';
      }).join('') + '</div>';
    }
    if (card.next) html += '<div class="next">' + esc(card.next) + '</div>';
    el.innerHTML = html;
    if (card.clip) {
      const cat = document.createElement('div');
      cat.className = 'cat';
      cat.appendChild(clips[card.clip]);
      clips[card.clip].currentTime = 0;
      clips[card.clip].play().catch(function () {});
      el.appendChild(cat);
    }
    return el;
  }

  async function showCard(card) {
    const old = cardBox.querySelector('.card-inner');
    if (old && body.classList.contains('is-card')) {
      old.classList.add('is-leaving');
      await wait(450);
    }
    cardBox.innerHTML = '';
    const el = buildCard(card);
    cardBox.appendChild(el);
    body.classList.add('is-card');
    return el;
  }

  // Things on a slide that appear in step with the voice
  function cardCue(card, el, i) {
    const points = el.querySelectorAll('.points li');
    if (card.layout === 'need') {
      if (i >= 1 && points[i - 1]) points[i - 1].classList.add('is-in');
    }
    if (card.layout === 'idea') {
      const tiles = el.querySelectorAll('.principle');
      if (i === 1) tiles.forEach(function (t, k) { setTimeout(function () { t.classList.add('is-in'); }, k * 140); });
      if (i >= 2 && tiles[i - 2]) {
        tiles.forEach(function (t) { t.classList.remove('is-lit'); });
        tiles[i - 2].classList.add('is-in', 'is-lit');
      }
    }
    if (card.layout === 'built') {
      if (i === 0) points.forEach(function (p, k) { setTimeout(function () { p.classList.add('is-in'); }, 300 + k * 900); });
      if (i === 2) el.querySelector('.next').classList.add('is-in');
    }
  }

  function cardIntro(card, el) {
    if (card.layout === 'need') {
      el.querySelectorAll('.photo').forEach(function (p, k) {
        setTimeout(function () {
          p.classList.add('is-in');
          p.style.transform = 'rotate(' + p.dataset.rot + 'deg)';
        }, 500 + k * 450);
      });
    }
  }

  /* ==========================================================
     Chapter text beside the prototype
     ========================================================== */
  async function setChapter(ch) {
    if (chapter.classList.contains('is-visible')) {
      chapter.classList.remove('is-visible');
      await wait(450);
    }
    chapter.querySelector('.ch-n').textContent = ch.n;
    chapter.querySelector('.ch-title').textContent = ch.title;
    chapter.querySelector('.ch-body').textContent = ch.body;
    chapter.querySelector('.ch-note').textContent = ch.note || '';
    chapter.querySelector('.ch-tag').textContent = ch.tag || '';
    chapter.querySelector('.ch-tag').style.display = ch.tag ? '' : 'none';
    chapter.classList.add('is-visible');
  }

  /* ==========================================================
     The mouse pointer
     ========================================================== */
  let pointer = { x: 1500, y: 640 };

  function placePointer(x, y, ms) {
    cursor.style.transition = 'opacity .4s, transform ' + ms + 'ms cubic-bezier(.45, .05, .25, 1)';
    cursor.style.transform = 'translate(' + x + 'px, ' + y + 'px)';
    pointer = { x: x, y: y };
  }

  // Where to point at an element inside the prototype (stage pixels)
  function targetOf(el, selector) {
    const r = el.getBoundingClientRect();
    const f = proto.getBoundingClientRect();
    const fy = selector === '#winnie' ? 0.42 : 0.5;     // Winnie: his body, not his feet
    return { x: f.left + r.left + r.width / 2, y: f.top + r.top + r.height * fy };
  }

  async function click(selector) {
    const el = F.document.querySelector(selector);
    if (!el) { console.warn('No', selector); return; }
    if (!cursor.classList.contains('is-visible')) {
      placePointer(pointer.x, pointer.y, 0);
      cursor.classList.add('is-visible');
      await wait(250);
    }
    const t = targetOf(el, selector);
    const ms = Math.min(1200, Math.max(550, Math.hypot(t.x - pointer.x, t.y - pointer.y) * 1.1));
    placePointer(t.x, t.y, ms);
    await wait(ms + 180);
    cursor.classList.add('is-pressed');
    await wait(140);
    el.click();
    cursor.classList.remove('is-pressed');
  }

  async function pointerAway() {
    placePointer(pointer.x + 120, pointer.y + 160, 700);
    await wait(500);
    cursor.classList.remove('is-visible');
  }

  /* ==========================================================
     Actions in the prototype (named in script.js)
     ========================================================== */
  function act(name, arg) {
    switch (name) {
      case 'setup': return F.Scenes.setup();
      case 'click': return click(arg);
      case 'pose': return F.Winnie.setPose(arg);
      case 'closePolaroid': return F.Polaroid.close();
      case 'share': return F.Behavior.startSharing();
      case 'outfit': return F.Scenes.revealOutfit();
      case 'toy': return F.Scenes.revealToy();
      case 'cursorAway': return pointerAway();
    }
  }

  /* ==========================================================
     Playing the whole script
     ========================================================== */
  async function run() {
    const log = { start: now(), parts: [], cues: [] };
    body.classList.add('is-card');

    for (let i = 0; i < SCRIPT.length; i++) {
      const part = SCRIPT[i];
      const t0 = now();
      const voice = VOICE[part.id] || 3;
      const length = Math.max(LEAD + voice + (part.tail ?? TAIL), part.min || 0);

      // Picture
      let cardEl = null;
      if (part.mode === 'card') {
        chapter.classList.remove('is-visible');
        cursor.classList.remove('is-visible');
        cardEl = await showCard(part.card);
        cardIntro(part.card, cardEl);
      } else {
        body.classList.remove('is-card');
        setChapter(part.chapter);
      }

      // What happens in the prototype
      (part.actions || []).forEach(function (a) {
        setTimeout(function () {
          Promise.resolve(act(a[1], a[2])).catch(function (e) { console.warn(e); });
        }, Math.max(0, (t0 + a[0] - now()) * 1000));
      });

      // Voice (placed later by make-video) and subtitles
      const voiceStart = t0 + LEAD;
      const cues = timeChunks(chunks(part.vo), voiceStart, voice);
      playSubs(cues, cardEl ? function (k) { cardCue(part.card, cardEl, k); } : null);
      log.parts.push({ id: part.id, start: t0, voiceStart: voiceStart, voice: voice });
      log.cues = log.cues.concat(cues);

      await waitUntil(t0 + length);
    }
    log.end = now();
    return log;
  }

  window.Stage = { ready: ready, run: run, chunks: chunks };
})();
