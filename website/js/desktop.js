/* ==========================================================
   These Days — simulated Mac desktop
   desktop.js: makes the fake desktop interactive.
     • the clock shows a fixed demo time
     • the paw icon opens the These Days menu
     • the window's buttons minimize / close / go full screen
     • clicking Sketchbook in the Dock brings the window back

   Other parts of the prototype (Winnie, presenter mode) will
   listen for the "desktop:window" event to know what the
   window is doing, and can call window.Desktop.minimize() etc.
   ========================================================== */

(function () {
  'use strict';

  // ---------- Settings you can change ----------
  // The demo's "today": shown in the menu bar clock, and used to work out
  // polaroid captions like "2 years ago". (Months count from 0: 10 = November.)
  const DEMO_NOW = new Date(2026, 10, 30, 9, 41);   // Monday 30 November 2026, 9:41 AM
  const MOVE_MS = 560;                         // how long window animations take
  const EASE = 'cubic-bezier(.4, 0, .2, 1)';   // calm ease-in-out

  // ---------- Elements on the page ----------
  const desktop = document.getElementById('desktop');
  const win = document.getElementById('app-window');
  const dockSketchbook = document.querySelector('.dock-app[data-app="sketchbook"]');
  const pawButton = document.getElementById('paw-button');
  const pawMenu = document.getElementById('paw-menu');

  // If the Mac is set to "Reduce motion", we use simple fades instead of movement
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  // Menu bar clock, Mac style: "Mon Nov 30  9:41 AM"
  function formatClock(d) {
    const day = d.toLocaleDateString('en-US', { weekday: 'short' });
    const month = d.toLocaleDateString('en-US', { month: 'short' });
    const hour = d.getHours() % 12 || 12;
    const minutes = String(d.getMinutes()).padStart(2, '0');
    const ampm = d.getHours() < 12 ? 'AM' : 'PM';
    return day + ' ' + month + ' ' + d.getDate() + '  ' + hour + ':' + minutes + ' ' + ampm;
  }
  document.getElementById('clock').textContent = formatClock(DEMO_NOW);

  // ---------- Window state ----------
  // 'open' | 'minimized' | 'closed' | 'fullscreen'
  let state = 'open';
  let busy = false;   // true while an animation is running, so clicks can't overlap

  // Remember the new state and tell the rest of the prototype about it
  function setState(next) {
    state = next;
    desktop.dataset.window = next;
    document.dispatchEvent(new CustomEvent('desktop:window', { detail: { state: next } }));
  }

  // Run a Web Animation on the window and call `done` when it ends
  function animateWindow(keyframes, done, duration) {
    busy = true;
    const anim = win.animate(keyframes, {
      duration: duration || MOVE_MS,
      easing: EASE,
      fill: 'forwards',
    });
    anim.onfinish = function () {
      if (done) done();
      anim.cancel();      // remove the animation's leftover styles
      busy = false;
    };
  }

  // The transform that shrinks the window into its Dock icon
  function transformToDock() {
    const from = win.getBoundingClientRect();
    const to = dockSketchbook.getBoundingClientRect();
    const dx = (to.left + to.width / 2) - (from.left + from.width / 2);
    const dy = (to.top + to.height / 2) - (from.top + from.height / 2);
    const scale = to.width / from.width;
    return 'translate(' + dx + 'px, ' + dy + 'px) scale(' + scale + ')';
  }

  // ---------- Minimize: window shrinks into the Dock ----------
  function minimize() {
    if (busy || state !== 'open') return;
    const frames = reduceMotion
      ? [{ opacity: 1 }, { opacity: 0 }]
      : [{ transform: 'none', opacity: 1 }, { transform: transformToDock(), opacity: 0 }];
    animateWindow(frames, function () {
      win.classList.add('is-hidden');
      setState('minimized');
    });
  }

  // ---------- Close: window gently fades away ----------
  function close() {
    if (busy || state !== 'open') return;
    animateWindow([
      { transform: 'none', opacity: 1 },
      { transform: reduceMotion ? 'none' : 'scale(.96)', opacity: 0 },
    ], function () {
      win.classList.add('is-hidden');
      setState('closed');
    }, 260);
  }

  // ---------- Restore: bring the window back (from the Dock) ----------
  function restore() {
    if (busy || (state !== 'minimized' && state !== 'closed')) return;
    const wasMinimized = state === 'minimized';
    win.classList.remove('is-hidden');

    let frames;
    if (reduceMotion) {
      frames = [{ opacity: 0 }, { opacity: 1 }];
    } else if (wasMinimized) {
      frames = [{ transform: transformToDock(), opacity: 0 }, { transform: 'none', opacity: 1 }];
    } else {
      frames = [{ transform: 'scale(.96)', opacity: 0 }, { transform: 'none', opacity: 1 }];
    }
    animateWindow(frames, null, wasMinimized ? MOVE_MS : 320);
    setState('open');
  }

  // ---------- Full screen ----------
  // Trick ("FLIP"): measure the window, switch to the new layout, then
  // animate from the old size/position to the new one so it glides.
  function glideFrom(before) {
    const after = win.getBoundingClientRect();
    if (reduceMotion) {
      animateWindow([{ opacity: 0.4 }, { opacity: 1 }], null, 300);
      return;
    }
    const dx = before.left - after.left;
    const dy = before.top - after.top;
    const sx = before.width / after.width;
    const sy = before.height / after.height;
    animateWindow([
      { transformOrigin: 'top left', transform: 'translate(' + dx + 'px, ' + dy + 'px) scale(' + sx + ', ' + sy + ')' },
      { transformOrigin: 'top left', transform: 'none' },
    ]);
  }

  function enterFullscreen() {
    if (busy || state !== 'open') return;
    const before = win.getBoundingClientRect();
    desktop.classList.add('is-fullscreen');
    glideFrom(before);
    setState('fullscreen');
  }

  function exitFullscreen() {
    if (busy || state !== 'fullscreen') return;
    const before = win.getBoundingClientRect();
    desktop.classList.remove('is-fullscreen');
    glideFrom(before);
    setState('open');
  }

  function toggleFullscreen() {
    if (state === 'fullscreen') exitFullscreen();
    else enterFullscreen();
  }

  // ---------- Clicks on the window's three buttons ----------
  win.querySelector('.traffic').addEventListener('click', function (event) {
    const button = event.target.closest('[data-action]');
    if (!button) return;
    const action = button.dataset.action;
    if (action === 'minimize') minimize();
    if (action === 'close') close();
    if (action === 'fullscreen') toggleFullscreen();
  });

  // Clicking Sketchbook in the Dock brings the window back
  dockSketchbook.addEventListener('click', restore);

  // ---------- These Days menu (the paw) ----------
  function openMenu() {
    const paw = pawButton.getBoundingClientRect();
    // Sit under the paw, but never run off the right edge of the screen
    const maxLeft = window.innerWidth - pawMenu.offsetWidth - 8;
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

  // Choosing a menu item closes the menu, and announces which item was picked.
  // (Later steps listen for "desktop:menu" to make each item do something.)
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

  // Esc closes the menu, or leaves full screen
  document.addEventListener('keydown', function (event) {
    if (event.key !== 'Escape') return;
    if (pawMenu.classList.contains('is-open')) closeMenu();
    else if (state === 'fullscreen') exitFullscreen();
  });

  // ---------- Shared controls for later steps ----------
  window.Desktop = {
    minimize: minimize,
    close: close,
    restore: restore,
    enterFullscreen: enterFullscreen,
    exitFullscreen: exitFullscreen,
    toggleFullscreen: toggleFullscreen,
    openMenu: openMenu,
    closeMenu: closeMenu,
    now: DEMO_NOW,
    get state() { return state; },
  };
})();
