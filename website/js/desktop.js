/* ==========================================================
   These Days — the Mac desktop, made of real screenshots
   desktop.js:
     • shows your screenshots full screen and crossfades between them
         'app'        → desktop-app.png         (window open)
         'empty'      → desktop-empty.png       (window minimized or closed)
         'fullscreen' → desktop-fullscreen.png  (app in full screen)
     • places invisible click areas over the real window buttons
       and Dock icons (positions in js/config.js)
     • draws the only fake thing on the menu bar: the These Days paw
     • press D for the calibration overlay

   Other parts of the prototype listen for these events:
     "desktop:window"  { state: 'open' | 'minimized' | 'closed' | 'fullscreen' }
     "desktop:menu"    { item }   a paw-menu item was chosen
     "desktop:share"              the "screen sharing" Dock icon was clicked
   and can call window.Desktop.minimize() etc.
   ========================================================== */

(function () {
  'use strict';

  // ---------- Settings you can change ----------
  // The demo's "today": used to work out polaroid captions like "2 years ago".
  // (Months count from 0: 10 = November.)
  const DEMO_NOW = new Date(2026, 10, 30, 9, 41);   // Monday 30 November 2026, 9:41 AM
  const FADE_MS = 650;                              // how long a crossfade between screenshots takes

  const SETTINGS = window.SCREEN_SETTINGS;
  const MANIFEST_SHOTS = (window.MANIFEST && window.MANIFEST.desktop) || {};
  const NAMES = { app: 'desktop-app', empty: 'desktop-empty', fullscreen: 'desktop-fullscreen' };

  // Your screenshots are used once all three are there; until then, the stand-ins.
  const usingMine = Object.keys(NAMES).every(function (k) { return MANIFEST_SHOTS[NAMES[k]]; });
  const S = usingMine ? SETTINGS.mine : SETTINGS.standIn;
  function shotSrc(key) {
    return usingMine ? MANIFEST_SHOTS[NAMES[key]] : 'assets/desktop/stand-in/' + NAMES[key] + '.png';
  }
  if (!usingMine) {
    const missing = Object.keys(NAMES).filter(function (k) { return !MANIFEST_SHOTS[NAMES[k]]; })
      .map(function (k) { return NAMES[k] + '.png'; });
    console.info('These Days: using stand-in screenshots. Add to assets/desktop/: ' + missing.join(', ') +
      ', then run update-assets.command.');
  }

  // ---------- Elements on the page ----------
  const root = document.documentElement;
  const desktop = document.getElementById('desktop');
  const screensBox = document.getElementById('screens');
  const hotspotsBox = document.getElementById('hotspots');
  const pawButton = document.getElementById('paw-button');
  const pawMenu = document.getElementById('paw-menu');
  const calibrate = document.getElementById('calibrate');
  const frame = document.getElementById('screen-frame');

  // Calibration overlay state (press D; drawn further down)
  let calibrating = false;
  let lastMouse = null;

  /* ==========================================================
     Screenshot pixels → browser pixels
     The screenshots are scaled to FIT inside the browser (never stretched,
     never cut off), centered with white space around them.
     ========================================================== */
  let fit = { scale: 1, x: 0, y: 0, width: 1920, height: 1080 };   // updated once the images load
  let ui = 1;                                                        // size of captions etc. (see layout)
  let pet = 1;                                                       // size of Winnie, toy, polaroid (see layout)

  function updateFit() {
    const img = screens.app;
    const iw = img.naturalWidth || 1920;
    const ih = img.naturalHeight || 1080;
    const vw = window.innerWidth;
    const vh = window.innerHeight;
    const margin = Math.round(Math.min(vw, vh) * (SETTINGS.screenMargin ?? 0.04));  // white space around the screen
    const scale = Math.min((vw - 2 * margin) / iw, (vh - 2 * margin) / ih);
    fit = {
      scale: scale,
      width: iw,
      height: ih,
      x: Math.round((vw - iw * scale) / 2),             // centered left/right…
      y: Math.round((vh - ih * scale) / 2),             // …and top/bottom
    };
  }

  // Where the fake Mac screen is in the browser: { left, top, right, bottom, width, height }.
  // Winnie, the polaroid and captions stay inside this box.
  function screenBox() {
    const w = fit.width * fit.scale, h = fit.height * fit.scale;
    return { left: fit.x, top: fit.y, right: fit.x + w, bottom: fit.y + h, width: w, height: h };
  }

  // A point on the screenshot → a point in the browser
  function toScreen(x, y) {
    return { x: fit.x + x * fit.scale, y: fit.y + y * fit.scale };
  }
  // A box [left, top, width, height] on the screenshot → a box in the browser
  function boxToScreen(box) {
    const p = toScreen(box[0], box[1]);
    return { left: p.x, top: p.y, width: box[2] * fit.scale, height: box[3] * fit.scale,
             right: p.x + box[2] * fit.scale, bottom: p.y + box[3] * fit.scale };
  }

  /* ==========================================================
     The three screenshots, stacked
     ========================================================== */
  const screens = {};
  Object.keys(NAMES).forEach(function (key) {
    const img = document.createElement('img');
    img.className = 'screen';
    img.alt = '';
    img.draggable = false;
    img.dataset.screen = key;
    img.src = shotSrc(key);
    img.addEventListener('load', layout);
    img.addEventListener('error', function () {
      console.warn('These Days: could not load ' + img.src);
    });
    screensBox.appendChild(img);
    screens[key] = img;
  });

  let currentScreen = 'app';
  screens.app.classList.add('is-active');

  // Fade the new screenshot in on top of the old one (no dip in between)
  function showScreen(key, instant) {
    if (key === currentScreen) return;
    const from = screens[currentScreen];
    const to = screens[key];
    Object.values(screens).forEach(function (img) { img.classList.remove('is-previous'); });
    from.classList.remove('is-active');
    from.classList.add('is-previous');          // stays fully visible underneath…
    to.classList.toggle('no-fade', !!instant);
    to.classList.add('is-active');              // …while this one fades in on top
    currentScreen = key;
    updateHotspots();
    setTimeout(function () {
      if (currentScreen === key) from.classList.remove('is-previous');
    }, instant ? 0 : FADE_MS + 50);
  }

  /* ==========================================================
     Invisible click areas over the real buttons
     Each one is only active on the screenshots where it exists.
     ========================================================== */
  const HOTSPOTS = [
    { name: 'close',          on: ['app'],          action: function () { close(); } },
    { name: 'minimize',       on: ['app'],          action: function () { minimize(); } },
    { name: 'fullscreen',     on: ['app'],          action: function () { enterFullscreen(); } },
    { name: 'exitFullscreen', on: ['fullscreen'],   action: function () { exitFullscreen(); } },
    { name: 'appInDock',      on: ['empty'],        action: function () { restore(); } },
    { name: 'minimizedInDock', on: ['empty'],       action: function () { restore(); } },
    { name: 'share',          on: ['app', 'empty'], action: function () {
        document.dispatchEvent(new CustomEvent('desktop:share'));
      } },
  ];

  HOTSPOTS.forEach(function (spot) {
    const el = document.createElement('button');
    el.className = 'hotspot';
    el.dataset.hotspot = spot.name;
    el.setAttribute('aria-label', spot.name);
    el.addEventListener('click', function (event) {
      event.stopPropagation();
      if (busy) return;
      spot.action();
    });
    hotspotsBox.appendChild(el);
    spot.el = el;
  });

  function placeHotspots() {
    HOTSPOTS.forEach(function (spot) {
      const box = S[spot.name];
      spot.el.hidden = !box;
      if (!box) return;
      const r = boxToScreen(box);
      Object.assign(spot.el.style, {
        left: r.left + 'px', top: r.top + 'px', width: r.width + 'px', height: r.height + 'px',
      });
    });
    updateHotspots();
  }

  function updateHotspots() {
    HOTSPOTS.forEach(function (spot) {
      spot.el.classList.toggle('is-active', spot.on.indexOf(currentScreen) !== -1);
    });
    drawCalibration();
  }

  /* ==========================================================
     Window state
     'open' | 'minimized' | 'closed' | 'fullscreen'
     ========================================================== */
  let state = 'open';
  let busy = false;   // true during a crossfade, so clicks can't overlap

  function setState(next, screenKey) {
    state = next;
    desktop.dataset.window = next;
    busy = true;
    showScreen(screenKey);
    setTimeout(function () { busy = false; }, FADE_MS);
    document.dispatchEvent(new CustomEvent('desktop:window', { detail: { state: next } }));
  }

  function minimize()        { if (!busy && state === 'open') setState('minimized', 'empty'); }
  function close()           { if (!busy && state === 'open') setState('closed', 'empty'); }
  function restore()         { if (!busy && (state === 'minimized' || state === 'closed')) setState('open', 'app'); }
  function enterFullscreen() { if (!busy && state === 'open') { closeMenu(); setState('fullscreen', 'fullscreen'); } }
  function exitFullscreen()  { if (!busy && state === 'fullscreen') setState('open', 'app'); }
  function toggleFullscreen() {
    if (state === 'fullscreen') exitFullscreen();
    else enterFullscreen();
  }

  // The app window's outline in browser pixels (Winnie never roams over it)
  function windowRect() {
    return boxToScreen(S.appWindow);
  }

  /* ==========================================================
     The paw icon in the real menu bar + its menu
     ========================================================== */
  pawButton.classList.toggle('is-light', S.paw.color === 'light');

  function placePaw() {
    const c = toScreen(S.paw.x, S.paw.y);
    const icon = S.paw.size * fit.scale;
    const w = icon + 14 * fit.scale;                  // a little padding, like other status icons
    const h = Math.min(S.menuBarHeight - 4, S.paw.size + 8) * fit.scale;   // fits inside the menu bar
    Object.assign(pawButton.style, {
      left: (c.x - w / 2) + 'px',
      top: (c.y - h / 2) + 'px',
      width: w + 'px',
      height: h + 'px',
    });
    pawButton.style.setProperty('--paw-size', icon + 'px');
  }

  function openMenu() {
    if (state === 'fullscreen') return;            // no menu bar in full screen
    const paw = pawButton.getBoundingClientRect();
    // Sit under the paw, but never run off the right edge of the screen
    const maxLeft = screenBox().right - pawMenu.offsetWidth - 8;
    pawMenu.style.left = Math.max(8, Math.min(paw.left - 6, maxLeft)) + 'px';
    pawMenu.classList.add('is-open');
    pawButton.classList.add('is-active');
  }

  function closeMenu() {
    pawMenu.classList.remove('is-open');
    pawButton.classList.remove('is-active');
  }

  pawButton.addEventListener('click', function (event) {
    event.stopPropagation();
    if (pawMenu.classList.contains('is-open')) closeMenu();
    else openMenu();
  });

  // Choosing a menu item closes the menu, and announces which item was picked
  pawMenu.addEventListener('click', function (event) {
    const item = event.target.closest('[data-menu]');
    if (!item) return;
    closeMenu();
    document.dispatchEvent(new CustomEvent('desktop:menu', { detail: { item: item.dataset.menu } }));
  });

  // Clicking anywhere else closes the menu
  document.addEventListener('click', function (event) {
    if (!pawMenu.contains(event.target)) closeMenu();
  });

  /* ==========================================================
     Laying everything out (on load and when the browser resizes)
     ========================================================== */
  function layout() {
    updateFit();

    // The screen: everything outside it is hidden (clip), and a soft shadow frame sits behind it
    const b = screenBox();
    const corner = SETTINGS.screenCorner ?? 12;
    desktop.style.clipPath = 'inset(' + b.top + 'px ' + (window.innerWidth - b.right) + 'px ' +
      (window.innerHeight - b.bottom) + 'px ' + b.left + 'px round ' + corner + 'px)';
    Object.assign(frame.style, {
      left: b.left + 'px', top: b.top + 'px', width: b.width + 'px', height: b.height + 'px',
      borderRadius: corner + 'px',
    });

    // Screenshots: scaled to fit inside the browser
    Object.values(screens).forEach(function (img) {
      const iw = img.naturalWidth || fit.width;
      const ih = img.naturalHeight || fit.height;
      Object.assign(img.style, {
        left: fit.x + 'px', top: fit.y + 'px',
        width: iw * fit.scale + 'px', height: ih * fit.scale + 'px',
      });
    });

    // How much Winnie, his toy, the polaroid and captions are scaled (1 = as designed).
    // CSS reads it as var(--ui); other scripts read Desktop.ui.
    ui = fit.scale / (SETTINGS.sizeReference ?? 0.46);
    root.style.setProperty('--ui', ui.toFixed(4));
    // Winnie, his toy and the polaroid also follow winnieSize in config.js
    pet = ui * (SETTINGS.winnieSize ?? 1);
    root.style.setProperty('--pet', pet.toFixed(4));

    // Menu bar height (the paw menu and sharing pill sit just below it)
    root.style.setProperty('--menubar-h', Math.max(0, fit.y + S.menuBarHeight * fit.scale) + 'px');

    // Winnie's home spot: his box is centered on the ground point
    const ground = toScreen(S.winnieHome.x, S.winnieHome.y);
    const boxWidth = parseFloat(getComputedStyle(root).getPropertyValue('--winnie-width')) || 220;
    root.style.setProperty('--winnie-right', Math.round(window.innerWidth - ground.x - boxWidth / 2) + 'px');
    root.style.setProperty('--winnie-bottom', Math.round(window.innerHeight - ground.y) + 'px');

    placePaw();
    placeHotspots();
  }

  window.addEventListener('resize', layout);
  layout();

  /* ==========================================================
     Calibration overlay (press D)
     Shows the click areas, the app window outline, Winnie's
     ground point, and the cursor's position in screenshot pixels.
     ========================================================== */
  function drawCalibration() {
    if (!calibrating) return;
    let html = '';
    HOTSPOTS.forEach(function (spot) {
      const box = S[spot.name];
      if (!box) return;
      const r = boxToScreen(box);
      const live = spot.on.indexOf(currentScreen) !== -1;
      html += '<div class="cal-box' + (live ? '' : ' is-off') + '" style="left:' + r.left + 'px;top:' + r.top +
        'px;width:' + r.width + 'px;height:' + r.height + 'px"><span>' + spot.name + '</span></div>';
    });
    if (state !== 'fullscreen') {
      const w = boxToScreen(S.appWindow);
      html += '<div class="cal-box is-window" style="left:' + w.left + 'px;top:' + w.top + 'px;width:' +
        w.width + 'px;height:' + w.height + 'px"><span>appWindow</span></div>';
    }
    const g = toScreen(S.winnieHome.x, S.winnieHome.y);
    html += '<div class="cal-point" style="left:' + g.x + 'px;top:' + g.y + 'px"><span>winnieHome</span></div>';

    // Info panel
    const scaledUp = fit.scale > 1.001;
    html += '<div class="cal-info">' +
      '<b>' + (usingMine ? 'Your screenshots' : 'Stand-in screenshots') + '</b> · showing ' + NAMES[currentScreen] + '.png<br>' +
      'Screenshot ' + fit.width + '×' + fit.height + ' · browser ' + window.innerWidth + '×' + window.innerHeight +
      ' · scale ' + fit.scale.toFixed(3) + '<br>' +
      (scaledUp ? '<span class="cal-warn">⚠ Scaled UP: will look soft. Use bigger screenshots or a smaller window.</span><br>' :
                  '<span class="cal-ok">✓ Sharp (only scaled down)</span><br>') +
      '<span class="cal-cursor">' + cursorText() + '</span>' +
      '<br><small>Edit positions in js/config.js · press D to close</small></div>';
    calibrate.innerHTML = html;
  }

  function cursorText() {
    if (!lastMouse) return 'Point at something to see its position';
    const x = Math.round((lastMouse.x - fit.x) / fit.scale);
    const y = Math.round((lastMouse.y - fit.y) / fit.scale);
    return 'Cursor: x ' + x + ', y ' + y;
  }

  document.addEventListener('mousemove', function (event) {
    lastMouse = { x: event.clientX, y: event.clientY };
    if (!calibrating) return;
    const label = calibrate.querySelector('.cal-cursor');
    if (label) label.textContent = cursorText();
  });

  function toggleCalibration() {
    calibrating = !calibrating;
    calibrate.classList.toggle('is-visible', calibrating);
    if (calibrating) drawCalibration();
    else calibrate.innerHTML = '';
  }

  /* ==========================================================
     Keys: D = calibration, Esc = close menu / leave full screen
     ========================================================== */
  document.addEventListener('keydown', function (event) {
    if (event.metaKey || event.ctrlKey || event.altKey || event.repeat) return;
    if (event.key === 'd' || event.key === 'D') toggleCalibration();
    if (event.key !== 'Escape') return;
    if (pawMenu.classList.contains('is-open')) closeMenu();
    else if (state === 'fullscreen') exitFullscreen();
  });

  // ---------- Shared controls for other parts of the prototype ----------
  window.Desktop = {
    minimize: minimize,
    close: close,
    restore: restore,
    enterFullscreen: enterFullscreen,
    exitFullscreen: exitFullscreen,
    toggleFullscreen: toggleFullscreen,
    openMenu: openMenu,
    closeMenu: closeMenu,
    windowRect: windowRect,
    toScreen: toScreen,
    screenBox: screenBox,
    get ui() { return ui; },
    get pet() { return pet; },
    now: DEMO_NOW,
    usingMine: usingMine,
    get state() { return state; },
  };
})();
