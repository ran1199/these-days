/* ==========================================================
   These Days — click Winnie → slow blink → polaroid (scene 4)

   Click Winnie: if he's asleep or grooming he settles into his
   loaf, slow-blinks, then a polaroid of an older photo of him
   floats up beside him with a caption like
   "2 years ago · a slow Sunday" (worked out from the photo's date).
   It arrives pale grey-blue and develops into the photo over ~3 seconds.
   It closes when clicked, or by itself after 10 seconds.
   Each click shows a different photo until all have been shown.

   Photos come from assets/photos (listed in assets/manifest.js).
   Until there are real photos, six drawn placeholder photos are used.
   ========================================================== */

(function () {
  'use strict';

  // ---------- Settings you can change ----------
  const AUTO_CLOSE_MS = 10000;    // polaroid closes by itself after this long
  const CLOSE_MS = 450;           // matches .polaroid.is-closing in polaroid.css
  const WAKE_MS = 1300;           // time to settle into the loaf before blinking
  const DEVELOP_DELAY_MS = 350;   // the print starts developing just after it lands
  const SHUFFLE_REAL_PHOTOS = true;

  const polaroid = document.getElementById('polaroid');
  const photoImg = polaroid.querySelector('img');
  const caption = polaroid.querySelector('.polaroid-caption');
  const winnieEl = document.getElementById('winnie');
  const NOW = window.Desktop.now;   // the demo's "today" (set in desktop.js)

  // ---------- Captions ----------
  const DAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];

  // "2 years ago", "7 months ago", "3 weeks ago"…
  function timeAgo(date) {
    const days = Math.floor((NOW - date) / 86400000);
    if (days < 1) return 'earlier today';
    if (days < 2) return 'yesterday';
    if (days < 7) return days + ' days ago';
    if (days < 30) {
      const weeks = Math.floor(days / 7);
      return weeks === 1 ? 'a week ago' : weeks + ' weeks ago';
    }
    let months = (NOW.getFullYear() - date.getFullYear()) * 12 + (NOW.getMonth() - date.getMonth());
    if (NOW.getDate() < date.getDate()) months -= 1;
    if (months < 12) return months <= 1 ? 'a month ago' : months + ' months ago';
    const years = Math.floor(months / 12);
    return years === 1 ? 'a year ago' : years + ' years ago';
  }

  // "a slow Sunday", "a cozy Tuesday evening"… (the same photo always gets the same words)
  function dayPhrase(date, seed) {
    const day = DAYS[date.getDay()];
    const hour = date.getHours();
    const weekend = day === 'Saturday' || day === 'Sunday';
    const pick = function (options) { return options[seed % options.length]; };

    // Dates typed into a file name have no time of day (they're set to exactly noon)
    const noTime = hour === 12 && date.getMinutes() === 0 && date.getSeconds() === 0;
    if (noTime) return weekend ? 'a slow ' + day : 'a quiet ' + day;

    if (hour >= 5 && hour < 12) return pick(['a sleepy ' + day + ' morning', 'a quiet ' + day + ' morning']);
    if (hour >= 12 && hour < 17) return weekend ? 'a slow ' + day : pick(['a lazy ' + day + ' afternoon', 'a ' + day + ' afternoon']);
    if (hour >= 17 && hour < 22) return pick(['a cozy ' + day + ' evening', 'a ' + day + ' evening']);
    return 'a late ' + day + ' night';
  }

  // A small number made from the photo's name, so its wording never changes
  function seedFrom(text) {
    let n = 0;
    for (let i = 0; i < text.length; i++) n = (n * 31 + text.charCodeAt(i)) >>> 0;
    return n;
  }

  function captionFor(photo) {
    const date = new Date(photo.date);
    if (isNaN(date)) return '';
    return timeAgo(date) + ' · ' + dayPhrase(date, seedFrom(photo.src));
  }

  // ---------- Placeholder photos (until real ones are in assets/photos) ----------
  // Little drawn "photos" of the placeholder cat, each with a different date.
  function catArt(pose, x, y, width) {
    const height = Math.round(width * 180 / 220);
    return window.Winnie.placeholderSvg(pose)
      .replace('<svg ', '<svg x="' + x + '" y="' + y + '" width="' + width + '" height="' + height + '" ');
  }

  function drawnPhoto(scene) {
    const svg =
      '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 400">' +
      '<defs><radialGradient id="vig" cx="50%" cy="45%" r="70%">' +
      '<stop offset="60%" stop-color="#000" stop-opacity="0"/><stop offset="100%" stop-color="#000" stop-opacity=".28"/>' +
      '</radialGradient></defs>' +
      scene +
      '<rect width="400" height="400" fill="url(#vig)"/></svg>';
    return 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg);
  }

  const PLACEHOLDER_PHOTOS = [
    { // Sunday afternoon in a patch of sun → "2 years ago · a slow Sunday"
      date: '2024-11-24T15:10:00',
      src: drawnPhoto(
        '<rect width="400" height="260" fill="#efe1cf"/><rect y="260" width="400" height="140" fill="#d6bd9e"/>' +
        '<rect y="252" width="400" height="10" fill="#e8d6c0"/>' +
        '<polygon points="200,40 330,40 390,400 150,400" fill="#fff4d8" opacity=".55"/>' +
        catArt('loaf', 95, 190, 230)),
    },
    { // Saturday morning in bed
      date: '2023-06-17T09:30:00',
      src: drawnPhoto(
        '<rect width="400" height="400" fill="#f5e8ee"/>' +
        '<path d="M0 230 Q100 200 200 235 T400 225 V400 H0Z" fill="#efd3de"/>' +
        '<path d="M0 300 Q120 270 230 305 T400 300 V400 H0Z" fill="#e6c6d3"/>' +
        catArt('sleep', 60, 170, 270)),
    },
    { // Tuesday evening by the lamp
      date: '2025-02-11T19:40:00',
      src: drawnPhoto(
        '<rect width="400" height="400" fill="#3b3652"/>' +
        '<circle cx="310" cy="110" r="140" fill="#ffcf8a" opacity=".28"/><circle cx="310" cy="110" r="46" fill="#ffe1ad" opacity=".75"/>' +
        '<rect x="0" y="270" width="400" height="130" rx="30" fill="#5b4f70"/>' +
        catArt('loaf', 75, 160, 240)),
    },
    { // Wednesday afternoon on the windowsill
      date: '2025-08-06T13:15:00',
      src: drawnPhoto(
        '<rect width="400" height="400" fill="#e6ecf3"/>' +
        '<rect x="60" y="30" width="280" height="230" fill="#bcdaf4"/>' +
        '<path d="M60 30h280v230H60zM200 30v230M60 145h280" fill="none" stroke="#fff" stroke-width="10"/>' +
        '<rect x="40" y="258" width="320" height="18" fill="#fff"/><rect y="276" width="400" height="124" fill="#d3dbe5"/>' +
        catArt('groom', 105, 112, 190)),
    },
    { // Saturday night, curled up under the moon
      date: '2026-04-18T22:30:00',
      src: drawnPhoto(
        '<rect width="400" height="400" fill="#232a48"/>' +
        '<rect x="200" y="30" width="170" height="150" fill="#2f3a63"/><circle cx="300" cy="95" r="30" fill="#f4ecd2"/>' +
        '<path d="M200 30h170v150H200zM285 30v150" fill="none" stroke="#1b2140" stroke-width="8"/>' +
        '<ellipse cx="200" cy="330" rx="200" ry="80" fill="#3c4670"/>' +
        catArt('sleep', 60, 180, 270)),
    },
    { // Christmas morning, in the gift box
      date: '2022-12-25T08:45:00',
      src: drawnPhoto(
        '<rect width="400" height="400" fill="#dde8db"/>' +
        '<path d="M0 60 Q200 120 400 50" fill="none" stroke="#6e7f6b" stroke-width="2"/>' +
        '<g fill-opacity=".9"><circle cx="50" cy="73" r="6" fill="#f6c453"/><circle cx="120" cy="88" r="6" fill="#ef7d6d"/>' +
        '<circle cx="200" cy="92" r="6" fill="#f6c453"/><circle cx="280" cy="82" r="6" fill="#8fc5e8"/><circle cx="350" cy="65" r="6" fill="#ef7d6d"/></g>' +
        catArt('loaf', 90, 140, 220) +
        '<polygon points="70,260 330,260 350,236 90,236" fill="#d9ad78"/>' +
        '<rect x="70" y="260" width="260" height="140" fill="#c4935f"/><rect x="185" y="260" width="30" height="140" fill="#d96b5e"/>'),
    },
  ];

  // ---------- Which photos to use, and in what order ----------
  const realPhotos = ((window.MANIFEST || {}).photos || []).filter(function (p) { return p && p.src; });
  const usingRealPhotos = realPhotos.length > 0;

  // Prefer photos older than 30 days (that's what makes them memories)
  function pickPool() {
    if (!usingRealPhotos) return PLACEHOLDER_PHOTOS;
    const older = realPhotos.filter(function (p) {
      const d = new Date(p.date);
      return !isNaN(d) && NOW - d > 30 * 86400000;
    });
    return older.length >= 3 ? older : realPhotos;
  }
  const pool = pickPool();

  function shuffled(list) {
    const copy = list.slice();
    for (let i = copy.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      const t = copy[i]; copy[i] = copy[j]; copy[j] = t;
    }
    return copy;
  }

  // A "deck" of photos: each is shown once before any repeats
  let deck = [];
  let lastShown = null;

  function nextPhoto() {
    if (!deck.length) {
      deck = (usingRealPhotos && SHUFFLE_REAL_PHOTOS) ? shuffled(pool) : pool.slice();
      // never show the same photo twice in a row when the deck starts over
      if (deck.length > 1 && deck[0] === lastShown) deck.push(deck.shift());
    }
    lastShown = deck.shift();
    return lastShown;
  }

  // ---------- Showing and hiding the polaroid ----------
  let isOpen = false;
  let busy = false;
  let autoCloseTimer = null;
  let developTimer = null;
  let tiltSide = -1;

  function wait(ms) {
    return new Promise(function (resolve) { setTimeout(resolve, ms); });
  }

  // Load the photo fully before showing it, so it never appears blank
  function loadPhoto(src) {
    photoImg.src = src;
    return photoImg.decode().catch(function () {});
  }

  // Put the polaroid beside Winnie wherever he is (he may have roamed):
  // to his left if there's room, otherwise to his right.
  function placeNearWinnie() {
    const cat = document.getElementById('winnie').getBoundingClientRect();   // his visible size
    const ui = Desktop.pet;
    const w = polaroid.offsetWidth;
    const h = polaroid.offsetHeight;
    const screen = Desktop.screenBox();         // keep the print on the fake Mac screen
    let left = cat.left - w + 30 * ui;
    if (left < screen.left + 16) left = cat.right - 30 * ui;
    left = Math.min(left, screen.right - w - 16);
    let top = cat.bottom - 30 * ui - h;
    top = Math.max(screen.top + 40 * ui, Math.min(top, screen.bottom - 100 * ui - h));
    polaroid.style.left = left + 'px';
    polaroid.style.top = top + 'px';
    polaroid.style.right = 'auto';
    polaroid.style.bottom = 'auto';
  }

  // Long captions are "written smaller" so they always fit on the print
  const CAPTION_SIZE = 23;        // px, matches .polaroid-caption in polaroid.css
  const CAPTION_MIN = 15;
  function fitCaption() {
    const room = polaroid.clientWidth - 24;           // the print's width, minus a little margin
    const ui = Desktop.pet;                            // the print grows/shrinks with the screen
    let size = CAPTION_SIZE * ui;
    caption.style.fontSize = size + 'px';
    while (caption.scrollWidth > room && size > CAPTION_MIN * ui) {
      size -= 0.5;
      caption.style.fontSize = size + 'px';
    }
  }

  function open(photo) {
    placeNearWinnie();
    // a different gentle tilt each time, alternating left and right
    tiltSide = -tiltSide;
    const tilt = tiltSide * (2 + Math.random() * 3);
    polaroid.style.setProperty('--tilt', tilt.toFixed(1) + 'deg');
    caption.textContent = captionFor(photo);
    fitCaption();
    document.fonts.ready.then(fitCaption);   // measure again once the handwriting font has loaded

    polaroid.classList.remove('is-closing', 'is-developed');
    polaroid.offsetWidth;                 // restart from the hidden position (and undeveloped)
    polaroid.classList.add('is-open');
    clearTimeout(developTimer);
    developTimer = setTimeout(function () { polaroid.classList.add('is-developed'); }, DEVELOP_DELAY_MS);
    polaroid.setAttribute('aria-hidden', 'false');
    isOpen = true;

    clearTimeout(autoCloseTimer);
    autoCloseTimer = setTimeout(close, AUTO_CLOSE_MS);
  }

  function close() {
    clearTimeout(autoCloseTimer);
    if (!isOpen) return Promise.resolve();
    isOpen = false;
    polaroid.classList.remove('is-open');
    polaroid.classList.add('is-closing');
    polaroid.setAttribute('aria-hidden', 'true');
    clearTimeout(developTimer);
    return wait(CLOSE_MS).then(function () {
      polaroid.classList.remove('is-closing', 'is-developed');   // the next print starts undeveloped
      if (!isOpen && !busy) window.Winnie.unblockCalm('polaroid');   // back to calm poses
    });
  }

  // The whole moment: (settle) → slow blink → polaroid floats up
  function showNext() {
    if (busy) return Promise.resolve();
    // Not while he's hidden, or in the middle of walking somewhere
    if (document.getElementById('winnie-home').classList.contains('is-hidden')) return Promise.resolve();
    if (winnieEl.classList.contains('is-walking')) return Promise.resolve();
    busy = true;
    const W = window.Winnie;
    W.blockCalm('polaroid');             // no pose changes during the moment

    const photo = nextPhoto();
    const ready = loadPhoto(photo.src);  // start loading right away

    return close()
      .then(function () {
        if (W.pose !== 'loaf' && W.hasPose('loaf')) {
          W.setPose('loaf');
          return wait(WAKE_MS);
        }
      })
      .then(function () { return W.slowBlink(); })
      .then(function () { return ready; })
      .then(function () { open(photo); })
      .finally(function () { busy = false; });
  }

  // ---------- Clicks ----------
  winnieEl.addEventListener('click', showNext);
  polaroid.addEventListener('click', close);
  document.addEventListener('keydown', function (event) {
    if (event.key === 'Escape' && isOpen) close();
  });

  // ---------- Controls for presenter mode ----------
  window.Polaroid = {
    showNext: showNext,
    close: close,
    get isOpen() { return isOpen; },
    get isBusy() { return busy; },
    photos: pool,                 // the photos in use (for the setup album)
    captionFor: captionFor,
  };
})();
