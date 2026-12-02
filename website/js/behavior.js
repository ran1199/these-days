/* ==========================================================
   These Days — how Winnie reacts to what's on screen
     • Scene 5: desktop showing (window minimized/closed) → after
       2 seconds he roams: walks somewhere new, sits, wanders again.
       When the window comes back, he heads home.
     • Scene 6: app goes full screen → he fades out; back → fades in.
     • Scene 7: screen sharing starts (click "Calls" in the Dock)
       → a "You're sharing your screen" pill appears and he hides.
       "Stop sharing" → he returns.
     • Paw menu: "Hide Winnie / Show Winnie" and "Let Winnie roam".

   Other parts of the prototype can use window.Behavior.
   ========================================================== */

(function () {
  'use strict';

  // ---------- Settings you can change ----------
  const ROAM_DELAY_MS = 2000;     // wait this long after the desktop shows
  const WALK_SPEED = 130;         // pixels per second (a calm stroll)
  const HOME_SPEED = 180;         // a little quicker on the way home
  const SIT_MIN_MS = 4000;        // how long he sits before wandering again…
  const SIT_MAX_MS = 7000;        // …somewhere in between these two
  const SHARE_HIDE_DELAY_MS = 500; // he hides just after the sharing pill appears

  const home = document.getElementById('winnie-home');
  const winnie = document.getElementById('winnie');
  const appWindow = document.getElementById('app-window');
  const W = window.Winnie;
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  // Without a walking picture for his current look (or with Reduce motion on),
  // he moves by softly fading out and back in at the new spot instead of walking.
  function canWalk() {
    return W.hasPose('walk') && !reduceMotion;
  }

  function wait(ms) {
    return new Promise(function (resolve) { setTimeout(resolve, ms); });
  }
  function randomBetween(min, max) {
    return min + Math.random() * (max - min);
  }

  /* ==========================================================
     Hiding (full screen, screen sharing, or the menu)
     He's hidden while there's at least one reason to hide.
     ========================================================== */
  const hideReasons = new Set();

  function isHidden() {
    return hideReasons.size > 0;
  }

  function hide(reason) {
    hideReasons.add(reason);
    updateVisibility();
  }

  function show(reason) {
    hideReasons.delete(reason);
    updateVisibility();
  }

  function updateVisibility() {
    const hidden = isHidden();
    if (hidden !== home.classList.contains('is-hidden')) {
      home.classList.toggle('is-hidden', hidden);   // fades (see winnie.css)
      document.body.classList.toggle('winnie-hidden', hidden);   // his toy hides too
      if (hidden) {
        window.Polaroid.close();
        W.blockCalm('hidden');         // no work while nobody can see him
      } else {
        W.unblockCalm('hidden');
      }
    }
    updateMenu();
  }

  /* ==========================================================
     Moving around. "pos" is how far he is from his home spot.
     ========================================================== */
  let pos = { x: 0, y: 0 };
  let moveAnim = null;   // the walk in progress, if any
  let walkId = 0;        // bumps every time a new walk starts (cancels older ones)

  function translate(p) {
    return 'translate(' + p.x + 'px, ' + p.y + 'px)';
  }

  function applyPos() {
    home.style.transform = (pos.x || pos.y) ? translate(pos) : '';
  }

  // Stop wherever he is right now (mid-walk)
  function stopMoving() {
    if (!moveAnim) return;
    const m = new DOMMatrix(getComputedStyle(home).transform);
    pos = { x: m.m41, y: m.m42 };
    applyPos();
    moveAnim.cancel();
    moveAnim = null;
  }

  // Walk to a spot. Resolves true if he got there, false if interrupted.
  async function walkTo(target, speed, useFade) {
    const id = ++walkId;
    stopMoving();
    const dx = target.x - pos.x;
    const dy = target.y - pos.y;
    const distance = Math.hypot(dx, dy);
    if (distance < 4) return true;

    if (!canWalk() || useFade) return fadeTo(target, id);

    // Face the way he's going, and switch to the walking picture
    winnie.style.setProperty('--face', dx < 0 ? -1 : 1);
    W.setPose('walk', false, true);
    winnie.classList.add('is-walking');
    await wait(300);
    if (id !== walkId) return false;

    moveAnim = home.animate(
      [{ transform: translate(pos) }, { transform: translate(target) }],
      { duration: distance / (speed || WALK_SPEED) * 1000, easing: 'cubic-bezier(.42, 0, .58, 1)', fill: 'forwards' }
    );
    try {
      await moveAnim.finished;
    } catch (e) {
      return false;                    // interrupted by a newer walk
    }
    if (id !== walkId) return false;

    pos = { x: target.x, y: target.y };
    applyPos();
    moveAnim.cancel();
    moveAnim = null;

    // Arrived: sit down
    winnie.classList.remove('is-walking');
    W.setPose('loaf', false, true);
    return true;
  }

  // The gentle alternative to walking: fade out here, fade in there
  async function fadeTo(target, id) {
    winnie.classList.remove('is-walking');
    try {
      const out = home.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 600, easing: 'ease-in-out', fill: 'forwards' });
      await out.finished;
      if (id !== walkId) { out.cancel(); return false; }
      pos = { x: target.x, y: target.y };
      applyPos();
      if (W.pose !== 'loaf') W.setPose('loaf', true);
      const back = home.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 600, easing: 'ease-in-out' });
      out.cancel();
      await back.finished;
    } catch (e) {
      return false;
    }
    return id === walkId;
  }

  // The window's normal place on screen (even while it's minimized)
  function windowBox() {
    return {
      left: appWindow.offsetLeft,
      top: appWindow.offsetTop,
      right: appWindow.offsetLeft + appWindow.offsetWidth,
      bottom: appWindow.offsetTop + appWindow.offsetHeight,
    };
  }

  function overlaps(a, b) {
    return a.left < b.right && a.right > b.left && a.top < b.bottom && a.bottom > b.top;
  }

  function windowIsShowing() {
    return window.Desktop.state === 'open' || window.Desktop.state === 'fullscreen';
  }

  // Pick a new spot on the empty desktop: in the lower part of the screen,
  // mostly to the side of where he is now, never on the window.
  function pickSpot() {
    const homeLeft = home.offsetLeft;
    const homeTop = home.offsetTop;
    const w = home.offsetWidth;
    const h = home.offsetHeight;
    const minLeft = 40;
    const maxLeft = window.innerWidth - w - 40;
    const minTop = Math.max(60, window.innerHeight * 0.38);
    const maxTop = homeTop;                     // never lower than home (keeps clear of the Dock)
    const avoid = windowIsShowing() ? windowBox() : null;

    let fallback = null;
    for (let i = 0; i < 40; i++) {
      const left = randomBetween(minLeft, maxLeft);
      const top = randomBetween(minTop, maxTop);
      const box = { left: left, top: top, right: left + w, bottom: top + h };
      if (avoid && overlaps(box, avoid)) continue;
      const spot = { x: Math.round(left - homeLeft), y: Math.round(top - homeTop) };
      const across = Math.abs(spot.x - pos.x);
      const upDown = Math.abs(spot.y - pos.y);
      // mostly sideways (he's seen from the side when walking), a calm distance
      if (across >= 260 && across <= 700 && upDown <= across * 0.45) return spot;
      if (!fallback && across >= 120) fallback = spot;
    }
    return fallback || { x: 0, y: 0 };
  }

  /* ==========================================================
     Roaming (scene 5)
     ========================================================== */
  let roaming = false;
  let forcedRoam = false;     // "Let Winnie roam" from the menu
  let roamTimer = null;
  let roamDelayTimer = null;

  function startRoam() {
    if (roaming) return;
    roaming = true;
    W.blockCalm('roam');
    updateMenu();
    roamStep();
  }

  async function roamStep() {
    if (!roaming) return;
    // Wait while he's hidden or showing a polaroid
    if (isHidden() || window.Polaroid.isOpen || window.Polaroid.isBusy) {
      roamTimer = setTimeout(roamStep, 1500);
      return;
    }
    await walkTo(pickSpot());
    if (!roaming) return;
    roamTimer = setTimeout(roamStep, randomBetween(SIT_MIN_MS, SIT_MAX_MS));
  }

  async function stopRoam() {
    clearTimeout(roamDelayTimer);
    if (!roaming) return;
    roaming = false;
    clearTimeout(roamTimer);
    updateMenu();
    await goHome();
    if (!roaming) W.unblockCalm('roam');
  }

  // Head home. If he's sitting where the window is coming back, or very
  // far away, he returns quickly (a soft fade) instead of walking.
  async function goHome() {
    const atHome = !pos.x && !pos.y && !moveAnim;
    if (atHome) return;

    if (isHidden()) {           // nobody can see him: just be home
      walkId++;
      stopMoving();
      winnie.classList.remove('is-walking');
      pos = { x: 0, y: 0 };
      applyPos();
      W.setPose('loaf', true);
      return;
    }

    stopMoving();
    const r = home.getBoundingClientRect();
    const overWindow = overlaps({ left: r.left, top: r.top, right: r.right, bottom: r.bottom }, windowBox());
    const farAway = Math.hypot(pos.x, pos.y) > 1100;
    await walkTo({ x: 0, y: 0 }, HOME_SPEED, overWindow || farAway);
  }

  // Be at home right now, no walking (used when jumping between scenes)
  function goHomeNow() {
    walkId++;
    stopMoving();
    clearTimeout(roamTimer);
    clearTimeout(roamDelayTimer);
    if (roaming) {
      roaming = false;
      W.unblockCalm('roam');
    }
    winnie.classList.remove('is-walking');
    pos = { x: 0, y: 0 };
    applyPos();
    updateMenu();
  }

  // React to the window: minimized/closed → roam soon; back → go home
  document.addEventListener('desktop:window', function (event) {
    const state = event.detail.state;
    clearTimeout(roamDelayTimer);

    if (state === 'fullscreen') hide('fullscreen');
    else show('fullscreen');

    if (state === 'minimized' || state === 'closed') {
      roamDelayTimer = setTimeout(startRoam, ROAM_DELAY_MS);
    } else if (!forcedRoam) {
      stopRoam();
    }
  });

  /* ==========================================================
     Screen sharing (scene 7)
     ========================================================== */
  const pill = document.getElementById('share-pill');
  const callsApp = document.querySelector('.dock-app[data-app="calls"]');
  let sharing = false;

  function startSharing() {
    if (sharing) return;
    sharing = true;
    pill.classList.add('is-visible');
    pill.setAttribute('aria-hidden', 'false');
    callsApp.classList.add('is-running');
    setTimeout(function () { if (sharing) hide('sharing'); }, SHARE_HIDE_DELAY_MS);
  }

  function stopSharing() {
    if (!sharing) return;
    sharing = false;
    pill.classList.remove('is-visible');
    pill.setAttribute('aria-hidden', 'true');
    callsApp.classList.remove('is-running');
    show('sharing');
  }

  callsApp.addEventListener('click', startSharing);
  document.getElementById('share-stop').addEventListener('click', stopSharing);

  /* ==========================================================
     Paw menu items
     ========================================================== */
  const hideItem = document.querySelector('[data-menu="hide"]');
  const roamItem = document.querySelector('[data-menu="roam"]');
  const menuStatus = document.querySelector('#paw-menu .dropdown-sub');

  function updateMenu() {
    // first bit of text in the item (before the shortcut)
    hideItem.firstChild.nodeValue = hideReasons.has('menu') ? 'Show Winnie ' : 'Hide Winnie ';
    roamItem.classList.toggle('is-checked', forcedRoam);
    if (isHidden()) menuStatus.textContent = 'Winnie is taking a break';
    else if (roaming) menuStatus.textContent = 'Winnie is exploring';
    else menuStatus.textContent = 'Winnie is home';
  }

  document.addEventListener('desktop:menu', function (event) {
    const item = event.detail.item;
    if (item === 'hide') {
      if (hideReasons.has('menu')) show('menu');
      else hide('menu');
    }
    if (item === 'roam') {
      forcedRoam = !forcedRoam;
      if (forcedRoam) startRoam();
      else if (windowIsShowing()) stopRoam();
      updateMenu();
    }
  });

  updateMenu();

  // ---------- Controls for presenter mode ----------
  window.Behavior = {
    startRoam: startRoam,
    stopRoam: stopRoam,
    goHomeNow: goHomeNow,
    hide: hide,
    show: show,
    startSharing: startSharing,
    stopSharing: stopSharing,
    get roaming() { return roaming; },
    get sharing() { return sharing; },
    get hidden() { return isHidden(); },
  };
})();
