/* ==========================================================
   These Days — the story moments
     Scene 1  Setup: welcome window → "Choose Winnie's album" → Continue
     Scene 2  Arrival: a soft blur in his colors sharpens into Winnie
     Scene 8  Weekly reveal: a new outfit comes into focus
     Scene 9  Weekly reveal: a new toy, which he bats at now and then
     Scene 10 Closing card

   Number keys 1–0 jump to scenes 1–10 (presenter mode, step 6,
   adds R to reset, H for help, and A for auto-play).
   ========================================================== */

(function () {
  'use strict';

  // ---------- Settings you can change ----------
  const CAPTION_MS = 4500;          // how long the warm captions stay
  const BAT_MIN_MS = 9000;          // he plays with his toy every…
  const BAT_MAX_MS = 16000;         // …9 to 16 seconds

  const home = document.getElementById('winnie-home');
  const winnie = document.getElementById('winnie');
  const W = window.Winnie;
  const B = window.Behavior;
  const P = window.Polaroid;
  const D = window.Desktop;

  function wait(ms) {
    return new Promise(function (resolve) { setTimeout(resolve, ms); });
  }
  function randomBetween(min, max) {
    return min + Math.random() * (max - min);
  }

  /* ==========================================================
     Starting a scene cancels whatever moment was still playing
     ========================================================== */
  let sceneId = 0;

  // Wait, then report whether this scene is still the current one
  async function still(id, ms) {
    await wait(ms);
    return id === sceneId;
  }

  function interrupt() {
    sceneId++;
    W.unblockCalm('arrival');
    W.unblockCalm('reveal');
    winnie.classList.remove('is-stretching', 'is-batting');
    setFocus(null, true);
    hideCaption();
    light.classList.remove('is-on');
    return sceneId;
  }

  /* ==========================================================
     "Focus" stages: how sharp Winnie looks (see scenes.css)
       hidden → silhouette (soft blur in his colors) → colors → sharp
       soft = his look softening away during a reveal
     ========================================================== */
  const FOCUS = ['focus-hidden', 'focus-silhouette', 'focus-colors', 'focus-soft'];

  function setFocus(stage, instant) {
    if (instant) winnie.classList.add('no-focus-fade');
    FOCUS.forEach(function (c) { winnie.classList.remove(c); });
    if (stage) winnie.classList.add('focus-' + stage);
    if (instant) {
      winnie.offsetWidth;
      winnie.classList.remove('no-focus-fade');
    }
  }

  /* ==========================================================
     Warm little captions above Winnie
     ========================================================== */
  const caption = document.getElementById('winnie-caption');
  let captionTimer = null;

  function showCaption(text, ms, kind) {
    caption.textContent = text;
    caption.classList.toggle('is-cue', kind === 'cue');
    // centered above his head, wherever he is
    const cat = winnie.getBoundingClientRect();   // his visible size (he grows/shrinks with the screen)
    const w = caption.offsetWidth;
    const screen = Desktop.screenBox();
    const left = Math.max(screen.left + 16, Math.min(cat.left + cat.width / 2 - w / 2, screen.right - w - 16));
    caption.style.left = left + 'px';
    caption.style.top = (cat.top + 40 * Desktop.pet - caption.offsetHeight) + 'px';
    caption.classList.add('is-visible');
    clearTimeout(captionTimer);
    captionTimer = setTimeout(hideCaption, ms || CAPTION_MS);
  }

  function hideCaption() {
    clearTimeout(captionTimer);
    caption.classList.remove('is-visible');
  }

  /* ==========================================================
     Scene 1 · Setup
     ========================================================== */
  const setupEl = document.getElementById('setup-window');
  const grid = document.getElementById('album-grid');

  // Fill the fake "Winnie" album with the photos (real or placeholder)
  (function fillAlbum() {
    const photos = P.photos.slice(0, 12);
    photos.forEach(function (photo) {
      const img = new Image();
      img.src = photo.src.indexOf('data:') === 0 ? photo.src : encodeURI(photo.src);
      img.alt = '';
      img.draggable = false;
      grid.appendChild(img);
    });
    document.getElementById('album-count').textContent = P.photos.length;
  })();

  function showSetupPage(name) {
    setupEl.querySelectorAll('.setup-page').forEach(function (page) {
      page.classList.toggle('is-current', page.dataset.page === name);
    });
  }

  function openSetup() {
    interrupt();
    P.close();
    closeCard();
    B.goHomeNow();
    B.hide('absent');              // he hasn't arrived yet
    showSetupPage('welcome');
    setupEl.classList.add('is-open');
    setupEl.setAttribute('aria-hidden', 'false');
  }

  function closeSetup() {
    setupEl.classList.remove('is-open');
    setupEl.setAttribute('aria-hidden', 'true');
  }

  document.getElementById('setup-choose').addEventListener('click', function () {
    showSetupPage('album');
  });

  document.getElementById('setup-continue').addEventListener('click', async function () {
    closeSetup();
    const id = sceneId;
    await wait(700);
    if (id === sceneId) arrival();
  });

  // Closing the welcome window without finishing: he simply comes back
  document.getElementById('setup-close').addEventListener('click', function () {
    closeSetup();
    B.show('absent');
  });

  /* ==========================================================
     Scene 2 · Arrival
     ========================================================== */
  async function arrival() {
    const id = interrupt();
    closeSetup();
    P.close();
    W.blockCalm('arrival');

    // If he's on screen already (a replay), he softens away first
    if (!B.hidden) {
      setFocus('hidden');
      if (!await still(id, 1300)) return;
    }

    // Start invisible, at home, sitting in his loaf
    B.goHomeNow();
    W.setPose('loaf', true);
    setFocus('hidden', true);
    B.show('absent');
    if (!await still(id, 600)) return;

    setFocus('silhouette');            // a soft blur in his colors
    if (!await still(id, 1400)) return;
    setFocus('colors');                // his shape and colors
    if (!await still(id, 1400)) return;
    setFocus(null);                    // full Winnie
    if (!await still(id, 1300)) return;

    winnie.classList.add('is-stretching');   // a tiny stretch, then settle
    showCaption('There he is.', 3800);
    if (!await still(id, 1500)) return;
    winnie.classList.remove('is-stretching');
    W.unblockCalm('arrival');
  }

  /* ==========================================================
     Scene 8 · Weekly reveal: new outfit
     ========================================================== */
  const light = document.getElementById('morning-light');

  async function revealOutfit() {
    const id = interrupt();
    closeSetup();
    P.close();
    B.show('absent');
    W.blockCalm('reveal');

    // A tiny "Monday morning" cue: warm light washes over the desktop
    light.classList.add('is-on');
    showCaption('Monday morning', 2200, 'cue');
    if (!await still(id, 2000)) return;
    light.classList.remove('is-on');

    setFocus('soft');                  // the current look softens…
    if (!await still(id, 1300)) return;
    W.setLook('costume');              // …swaps while blurred…
    if (!await still(id, 150)) return;
    setFocus(null);                    // …and the outfit sharpens in
    if (!await still(id, 1200)) return;

    showCaption('Winnie has a new outfit this week');
    if (!await still(id, CAPTION_MS)) return;
    W.unblockCalm('reveal');
  }

  /* ==========================================================
     Scene 9 · Weekly reveal: new toy
     ========================================================== */
  const toy = document.getElementById('toy');

  // The toy picture: a real one from assets/toys, or a drawn ball of yarn
  (function fillToy() {
    const art = toy.querySelector('.toy-art');
    const toys = (window.MANIFEST || {}).toys || [];
    const real = toys.filter(function (t) { return /toy/i.test(t); })[0] || toys[toys.length - 1];
    if (real) {
      const img = new Image();
      img.src = encodeURI(real);
      img.alt = '';
      img.draggable = false;
      art.appendChild(img);
    } else {
      art.innerHTML =
        '<svg viewBox="0 0 100 100"><defs><radialGradient id="yarn" cx="40%" cy="35%" r="70%">' +
        '<stop offset="0" stop-color="#f7a5ae"/><stop offset="1" stop-color="#d9566a"/></radialGradient></defs>' +
        '<circle cx="56" cy="62" r="32" fill="url(#yarn)"/>' +
        '<g fill="none" stroke="#fbd0d5" stroke-width="2.2" stroke-linecap="round" opacity=".85">' +
        '<path d="M30 50c14 6 38 6 54-4"/><path d="M28 64c16 8 40 8 58-2"/><path d="M34 80c14 6 32 6 46-2"/>' +
        '<path d="M46 32c-8 14-8 44 2 60"/><path d="M64 31c6 18 6 42-4 62"/></g>' +
        '<path d="M27 72c-6 10-14 16-24 18" fill="none" stroke="#e06b7c" stroke-width="3" stroke-linecap="round"/>' +
        '</svg>';
    }
  })();

  async function revealToy() {
    const id = interrupt();
    closeSetup();
    P.close();
    B.show('absent');
    W.blockCalm('reveal');

    // The toy comes into focus next to him (same soft-to-sharp effect)
    toy.classList.add('no-toy-fade');
    toy.classList.remove('is-visible');
    toy.offsetWidth;
    toy.classList.remove('no-toy-fade');
    toy.classList.add('is-visible');
    if (!await still(id, 1400)) return;

    showCaption('Winnie has a new toy this week 🧶');
    if (!await still(id, 2600)) return;
    bat();                             // first playful bat
    if (!await still(id, 2000)) return;
    W.unblockCalm('reveal');
    scheduleBat();
  }

  // He leans toward the toy and bats it; it rolls a little
  function canBat() {
    return toy.classList.contains('is-visible') && !B.hidden && !B.roaming &&
      W.pose === 'loaf' && !winnie.classList.contains('is-walking') && !P.isOpen && !P.isBusy;
  }

  function bat() {
    if (!canBat()) return;
    winnie.classList.add('is-batting');
    toy.classList.add('is-batted');
    setTimeout(function () {
      winnie.classList.remove('is-batting');
      toy.classList.remove('is-batted');
    }, 1300);
  }

  let batTimer = null;
  function scheduleBat() {
    clearTimeout(batTimer);
    batTimer = setTimeout(function () {
      bat();
      scheduleBat();
    }, randomBetween(BAT_MIN_MS, BAT_MAX_MS));
  }

  /* ==========================================================
     Scene 10 · Closing card
     ========================================================== */
  const card = document.getElementById('closing-card');

  function openCard() {
    hideCaption();
    card.classList.add('is-visible');
    card.setAttribute('aria-hidden', 'false');
  }
  function closeCard() {
    card.classList.remove('is-visible');
    card.setAttribute('aria-hidden', 'true');
  }
  function toggleCard() {
    if (card.classList.contains('is-visible')) closeCard();
    else openCard();
  }
  card.addEventListener('click', closeCard);

  /* ==========================================================
     Scenes 3–7 (built in earlier steps), so the keys can reach them
     ========================================================== */
  // 3 · Calm at work: window open, nothing hiding him
  function calm() {
    interrupt();
    closeSetup();
    closeCard();
    P.close();
    B.stopSharing();
    B.show('absent');
    B.show('menu');
    if (D.state === 'fullscreen') D.exitFullscreen();
    if (D.state === 'minimized' || D.state === 'closed') D.restore();
  }

  // 5 · Show desktop (or bring the window back)
  async function showDesktop() {
    if (D.state === 'fullscreen') {
      D.exitFullscreen();
      await wait(700);
    }
    if (D.state === 'open') D.minimize();
    else D.restore();
  }

  // 7 · Screen sharing on/off
  function toggleSharing() {
    if (B.sharing) B.stopSharing();
    else B.startSharing();
  }

  /* ==========================================================
     Keys 1–0 and the paw menu
     ========================================================== */
  const KEYS = {
    '1': openSetup,
    '2': arrival,
    '3': calm,
    '4': function () { P.showNext(); },
    '5': showDesktop,
    '6': function () { D.toggleFullscreen(); },
    '7': toggleSharing,
    '8': revealOutfit,
    '9': revealToy,
    '0': toggleCard,
  };

  document.addEventListener('keydown', function (event) {
    if (event.metaKey || event.ctrlKey || event.altKey || event.repeat) return;
    if (event.key === 'Escape' && card.classList.contains('is-visible')) closeCard();
    const action = KEYS[event.key];
    if (!action) return;
    event.preventDefault();
    action();
  });

  document.addEventListener('desktop:menu', function (event) {
    const item = event.detail.item;
    if (item === 'setup') openSetup();
    if (item === 'arrival') arrival();
    if (item === 'outfit') revealOutfit();
    if (item === 'toy') revealToy();
  });

  // ---------- Controls for presenter mode ----------
  window.Scenes = {
    setup: openSetup,
    arrival: arrival,
    calm: calm,
    showDesktop: showDesktop,
    toggleSharing: toggleSharing,
    revealOutfit: revealOutfit,
    revealToy: revealToy,
    openCard: openCard,
    closeCard: closeCard,
    toggleCard: toggleCard,
    showCaption: showCaption,
    interrupt: interrupt,
  };
})();
