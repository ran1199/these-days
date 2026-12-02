/* ==========================================================
   These Days — Winnie
   winnie.js: puts Winnie in his home spot and keeps him calm
   while you work (scene 3): he breathes (CSS), and every
   10–20 seconds gently changes pose: loaf ↔ groom ↔ sleep.

   Where his pictures come from, for each pose:
     1. a clip in assets/clips/<pose>.webm, if there is one
     2. otherwise a cutout in assets/winnie/<pose>.png
     3. if there are NO real cutouts at all yet, a drawn placeholder

   Other parts of the prototype control him through window.Winnie.
   ========================================================== */

(function () {
  'use strict';

  // ---------- Settings you can change ----------
  const CALM_MIN_MS = 10000;   // shortest wait before changing pose
  const CALM_MAX_MS = 20000;   // longest wait before changing pose
  const FADE_MS = 1600;        // crossfade length (matches .pose in winnie.css)
  const CALM_POSES = ['loaf', 'groom', 'sleep'];

  // ---------- What's in the assets folder (from assets/manifest.js) ----------
  const manifest = window.MANIFEST || {};
  const cutouts = manifest.winnie || {};
  const clips = manifest.clips || {};
  const hasRealAssets = Object.keys(cutouts).length + Object.keys(clips).length > 0;

  const winnie = document.getElementById('winnie');
  const stage = document.getElementById('winnie-poses');

  // ---------- Placeholder drawings (used until real cutouts exist) ----------
  // Same canvas for every pose (220 × 180), with the floor at the bottom.
  const FUR = '<defs><linearGradient id="fur-PID" x1="0" y1="0" x2="0" y2="1">' +
    '<stop offset="0" stop-color="#c8b4a2"/><stop offset="1" stop-color="#8e7867"/></linearGradient></defs>';

  const PLACEHOLDERS = {
    // Sitting loaf, facing us, eyes softly closed
    loaf:
      '<svg viewBox="0 0 220 180" preserveAspectRatio="xMidYMax meet">' + FUR.replace('PID', 'loaf') +
      '<path d="M160 172c22 0 26-20 12-26" fill="none" stroke="#9a8472" stroke-width="12" stroke-linecap="round"/>' +
      '<path d="M46 178c-6-44 22-74 64-74s70 30 64 74z" fill="url(#fur-loaf)"/>' +
      '<path d="M74 98l6-36 22 20z M146 98l-6-36-22 20z" fill="#b7a291"/>' +
      '<ellipse cx="110" cy="108" rx="40" ry="33" fill="#c3af9d"/>' +
      // open amber eyes (hidden during a slow blink)…
      '<g class="eyes-open">' +
      '<ellipse cx="99" cy="108" rx="5.6" ry="4.8" fill="#c99a45"/><ellipse cx="121" cy="108" rx="5.6" ry="4.8" fill="#c99a45"/>' +
      '<ellipse cx="99" cy="108" rx="1.7" ry="4" fill="#2e2620"/><ellipse cx="121" cy="108" rx="1.7" ry="4" fill="#2e2620"/>' +
      '<circle cx="100.8" cy="106.4" r="1.1" fill="#fff" opacity=".85"/><circle cx="122.8" cy="106.4" r="1.1" fill="#fff" opacity=".85"/></g>' +
      // …and closed eyes (shown during a slow blink)
      '<path class="eyes-closed" opacity="0" d="M93 109q6 5 12 0M115 109q6 5 12 0" fill="none" stroke="#4a3d35" stroke-width="2.4" stroke-linecap="round"/>' +
      '<path d="M107 120h6l-3 3z" fill="#8a6a60"/></svg>',

    // Sitting up, head tipped down toward a raised paw (grooming)
    groom:
      '<svg viewBox="0 0 220 180" preserveAspectRatio="xMidYMax meet">' + FUR.replace('PID', 'groom') +
      '<path d="M146 174c26 2 34-18 20-30" fill="none" stroke="#9a8472" stroke-width="12" stroke-linecap="round"/>' +
      '<path d="M76 178c-10-46 4-86 34-92 30 6 44 46 34 92z" fill="url(#fur-groom)"/>' +
      '<path d="M78 66l0-32 20 20z M120 52l12-26 4 32z" fill="#b7a291"/>' +
      '<ellipse cx="104" cy="74" rx="31" ry="26" transform="rotate(-14 104 74)" fill="#c3af9d"/>' +
      '<path d="M90 74q6 5 12 0M108 70q6 5 12 0" fill="none" stroke="#4a3d35" stroke-width="2.4" stroke-linecap="round"/>' +
      '<path d="M118 126c8-16 4-30-8-36" fill="none" stroke="#bfa996" stroke-width="14" stroke-linecap="round"/>' +
      '</svg>',

    // Curled up asleep, head tucked, tail wrapped around
    sleep:
      '<svg viewBox="0 0 220 180" preserveAspectRatio="xMidYMax meet">' + FUR.replace('PID', 'sleep') +
      '<ellipse cx="118" cy="150" rx="70" ry="29" fill="url(#fur-sleep)"/>' +
      '<path d="M52 140l-6-22 18 12z M68 132l2-22 14 18z" fill="#b7a291"/>' +
      '<circle cx="66" cy="152" r="25" fill="#c3af9d"/>' +
      '<path d="M54 154q7 5 14 0" fill="none" stroke="#4a3d35" stroke-width="2.4" stroke-linecap="round"/>' +
      '<path d="M182 160c-8 18-80 22-104 10" fill="none" stroke="#9a8472" stroke-width="12" stroke-linecap="round"/>' +
      '</svg>',

    // Side view, walking to the RIGHT (flipped by the page to walk left).
    // The legs swing while he walks (see .leg-a / .leg-b in winnie.css).
    walk:
      '<svg viewBox="0 0 220 180" preserveAspectRatio="xMidYMax meet">' + FUR.replace('PID', 'walk') +
      '<path d="M54 112c-22-6-30-30-18-50" fill="none" stroke="#9a8472" stroke-width="10" stroke-linecap="round"/>' +
      '<rect class="leg-b" x="74" y="126" width="13" height="50" rx="6.5" fill="#86705f"/>' +   // far back leg
      '<rect class="leg-a" x="150" y="126" width="13" height="50" rx="6.5" fill="#86705f"/>' +  // far front leg
      '<ellipse cx="110" cy="118" rx="62" ry="30" fill="url(#fur-walk)"/>' +
      '<rect class="leg-a" x="60" y="126" width="14" height="52" rx="7" fill="#9c8775"/>' +     // near back leg
      '<rect class="leg-b" x="136" y="126" width="14" height="52" rx="7" fill="#9c8775"/>' +    // near front leg
      '<path d="M156 78l2-26 16 18z M176 70l14-20 2 28z" fill="#b7a291"/>' +
      '<circle cx="172" cy="92" r="26" fill="#c3af9d"/>' +
      '<ellipse cx="182" cy="88" rx="4.2" ry="3.6" fill="#c99a45"/><ellipse cx="182.6" cy="88" rx="1.4" ry="3" fill="#2e2620"/>' +
      '<path d="M195 98l3 2-3 2z" fill="#8a6a60"/>' +
      '</svg>',
  };

  // ---------- Build one stacked layer per pose ----------
  const layers = {};   // pose name → its layer element

  function makeMedia(pose) {
    if (clips[pose]) {
      const video = document.createElement('video');
      video.src = encodeURI(clips[pose]);
      video.muted = true;          // never any sound
      video.loop = true;
      video.playsInline = true;
      video.preload = 'auto';
      return video;
    }
    if (cutouts[pose]) {
      const img = new Image();
      img.src = encodeURI(cutouts[pose]);
      img.alt = '';
      img.draggable = false;
      return img;
    }
    if (!hasRealAssets && PLACEHOLDERS[pose]) {
      const holder = document.createElement('div');
      holder.innerHTML = PLACEHOLDERS[pose];
      return holder.firstElementChild;
    }
    return null;                   // this pose isn't available
  }

  function addPose(pose) {
    const media = makeMedia(pose);
    if (!media) return;
    const layer = document.createElement('div');
    layer.className = 'pose';
    layer.dataset.pose = pose;
    const breathe = document.createElement('div');
    breathe.className = 'pose-breathe';
    breathe.appendChild(media);
    layer.appendChild(breathe);
    stage.appendChild(layer);
    layers[pose] = layer;
  }

  CALM_POSES.forEach(addPose);
  addPose('blink');   // optional: assets/winnie/blink.png (Winnie with his eyes closed)
  addPose('walk');    // optional: assets/winnie/walk.png (side view, facing right)
  const available = CALM_POSES.filter(function (p) { return layers[p]; });   // poses we can show

  // ---------- Switching pose (a soft crossfade) ----------
  let current = null;

  // instant: no fade at all · fast: a quicker fade (used when he starts/stops walking)
  let fastTimer = null;

  function setPose(pose, instant, fast) {
    const next = layers[pose];
    if (!next || pose === current) return;
    const previous = current && layers[current];

    if (instant) winnie.classList.add('no-fade');
    if (fast) {
      winnie.classList.add('fast-fade');
      clearTimeout(fastTimer);
      fastTimer = setTimeout(function () { winnie.classList.remove('fast-fade'); }, 600);
    }
    Object.keys(layers).forEach(function (name) {
      layers[name].classList.toggle('is-active', name === pose);
    });
    winnie.dataset.pose = pose;
    current = pose;

    // Only the visible clip plays (saves battery); the old one stops after the fade
    const nextVideo = next.querySelector('video');
    if (nextVideo) nextVideo.play().catch(function () {});
    if (previous) {
      const oldVideo = previous.querySelector('video');
      if (oldVideo) setTimeout(function () { if (current !== oldVideo.closest('.pose').dataset.pose) oldVideo.pause(); }, FADE_MS);
    }

    if (instant) {
      winnie.offsetWidth;                   // apply the change right now…
      winnie.classList.remove('no-fade');   // …then turn fades back on
    }
  }

  // ---------- Slow blink (a cat's "I love you") ----------
  // He settles down a little while his eyes slowly close and reopen.
  //  • placeholder drawing: the eyes really close
  //  • real cutouts: if there's a blink.png, it fades in over him and back out
  // Returns a Promise, so other code can wait for the blink to finish.
  const BLINK_MS = 1500;

  function slowBlink() {
    return new Promise(function (resolve) {
      const blink = layers.blink;
      winnie.classList.add('is-blinking');
      if (blink) blink.classList.add('is-active');
      setTimeout(function () {
        winnie.classList.remove('is-blinking');
        if (blink) blink.classList.remove('is-active');
        setTimeout(resolve, 500);     // let the eyes finish opening
      }, BLINK_MS - 500);
    });
  }

  // ---------- Calm at work: change pose every 10–20 seconds ----------
  let calmTimer = null;

  function randomBetween(min, max) {
    return min + Math.random() * (max - min);
  }

  // From the loaf he drifts into grooming or sleep; from those, back to the loaf.
  function pickNextPose() {
    const others = available.filter(function (p) { return p !== current; });
    if (current !== 'loaf' && layers.loaf) return 'loaf';
    return others[Math.floor(Math.random() * others.length)];
  }

  function scheduleNext() {
    clearTimeout(calmTimer);
    calmTimer = setTimeout(function () {
      setPose(pickNextPose());
      scheduleNext();
    }, randomBetween(CALM_MIN_MS, CALM_MAX_MS));
  }

  // Other moments (a polaroid, roaming, being hidden) pause the calm pose
  // changes. Each one "blocks" calm with its own name, and calm only
  // resumes once nothing is blocking it.
  const calmBlockers = new Set();

  function startCalm() {
    if (calmBlockers.size || available.length < 2) return;
    scheduleNext();
  }

  function stopCalm() {
    clearTimeout(calmTimer);
    calmTimer = null;
  }

  function blockCalm(reason) {
    calmBlockers.add(reason);
    stopCalm();
  }

  function unblockCalm(reason) {
    if (!calmBlockers.delete(reason)) return;
    startCalm();
  }

  // ---------- Start: sitting in his loaf, calm ----------
  if (available.length) {
    setPose(layers.loaf ? 'loaf' : available[0], true);
    startCalm();
  }

  // ---------- Controls for other parts of the prototype ----------
  window.Winnie = {
    setPose: setPose,
    slowBlink: slowBlink,
    startCalm: startCalm,
    stopCalm: stopCalm,
    blockCalm: blockCalm,
    unblockCalm: unblockCalm,
    hasPose: function (pose) { return !!layers[pose]; },
    get pose() { return current; },
    poses: available,
    element: winnie,
    usingPlaceholders: !hasRealAssets,
    // The drawn placeholder of a pose, as SVG text (used for placeholder photos)
    placeholderSvg: function (pose) { return PLACEHOLDERS[pose]; },
  };
})();
