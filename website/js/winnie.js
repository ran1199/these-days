/* ==========================================================
   These Days — Winnie
   winnie.js: puts Winnie in his home spot and keeps him calm
   while you work (scene 3): he breathes (CSS), and every
   10–20 seconds gently changes pose: loaf ↔ groom ↔ sleep.

   Where his pictures come from, for each pose:
     1. a clip in assets/clips/<pose>.webm, if there is one (real footage:
        no CSS breathing or sway; clips crossfade into each other)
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
  const CALM_POSES = ['loaf', 'stand', 'groom', 'sleep'];   // whichever of these exist are used

  // Real video clips (assets/clips/*.webm, made by convert-clips.command)
  const CLIP_HEIGHT = 170;          // how tall (in page pixels) he is in his loaf clip; other clips use the same scale
  const CLIP_SIZE = {};             // optional per-clip size fix, e.g. { sleep: 1.1 } if one clip looks too small
  // Where his paws are in each clip, so he stands right on his home spot:
  //   x      = middle of his paws, as a share of the clip's width (0 = left edge, 1 = right edge)
  //   shadow = how wide his contact shadow is, as a share of the clip's width
  // (Clips not listed here are centered.)
  const CLIP_ANCHOR = {
    loaf:  { x: 0.69, shadow: 0.56 },   // sitting, facing you, tail out to the left
    stand: { x: 0.46, shadow: 0.62 },   // standing side-on, looking right
    costume: { x: 0.72, shadow: 0.56 }, // sitting in this week's outfit (the AI clip)
  };
  const WALK_CLIP_FACES = 'right';  // which way he walks in walk.webm ('right' or 'left'); the page flips it as needed
  const WALK_STRIDE = 0.55;         // walking speed in body lengths per second. If his paws seem to
                                    // slide forward, lower it; if they slide backward, raise it.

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

  // A cosy knitted sweater (for the costume look): red knit with cream
  // zig-zag stripes, cut to the shape of his body.
  function sweater(id, bodyShape, stripeYs) {
    let stripes = '';
    stripeYs.forEach(function (y) {
      let zig = 'M20 ' + (y + 6);
      for (let x = 20; x < 200; x += 10) zig += ' l5 -5 l5 5';
      stripes += '<rect x="20" y="' + y + '" width="180" height="3" fill="#f3e6d3"/>' +
        '<path d="' + zig + '" fill="none" stroke="#f3e6d3" stroke-width="2.2" stroke-linejoin="round"/>' +
        '<rect x="20" y="' + (y + 10) + '" width="180" height="3" fill="#f3e6d3"/>';
    });
    return '<clipPath id="knit-' + id + '">' + bodyShape + '</clipPath>' +
      '<g clip-path="url(#knit-' + id + ')"><rect x="0" y="0" width="220" height="180" fill="#c4473f"/>' + stripes + '</g>';
  }

  const LOAF_BODY = '<path d="M46 178c-6-44 22-74 64-74s70 30 64 74z"/>';
  const SLEEP_BODY = '<ellipse cx="118" cy="150" rx="70" ry="29"/>';

  // Sitting loaf, facing us (withSweater: the costume version)
  function loafArt(id, withSweater) {
    return '<svg viewBox="0 0 220 180" preserveAspectRatio="xMidYMax meet">' + FUR.replace('PID', id) +
      '<path d="M160 172c22 0 26-20 12-26" fill="none" stroke="#9a8472" stroke-width="12" stroke-linecap="round"/>' +
      LOAF_BODY.replace('/>', ' fill="url(#fur-' + id + ')"/>') +
      (withSweater
        ? sweater(id, LOAF_BODY, [146, 164]) + '<ellipse cx="110" cy="141" rx="32" ry="8" fill="#efe2cf"/>'
        : '') +
      '<path d="M74 98l6-36 22 20z M146 98l-6-36-22 20z" fill="#b7a291"/>' +
      '<ellipse cx="110" cy="108" rx="40" ry="33" fill="#c3af9d"/>' +
      // open amber eyes (hidden during a slow blink)…
      '<g class="eyes-open">' +
      '<ellipse cx="99" cy="108" rx="5.6" ry="4.8" fill="#c99a45"/><ellipse cx="121" cy="108" rx="5.6" ry="4.8" fill="#c99a45"/>' +
      '<ellipse cx="99" cy="108" rx="1.7" ry="4" fill="#2e2620"/><ellipse cx="121" cy="108" rx="1.7" ry="4" fill="#2e2620"/>' +
      '<circle cx="100.8" cy="106.4" r="1.1" fill="#fff" opacity=".85"/><circle cx="122.8" cy="106.4" r="1.1" fill="#fff" opacity=".85"/></g>' +
      // …and closed eyes (shown during a slow blink)
      '<path class="eyes-closed" opacity="0" d="M93 109q6 5 12 0M115 109q6 5 12 0" fill="none" stroke="#4a3d35" stroke-width="2.4" stroke-linecap="round"/>' +
      '<path d="M107 120h6l-3 3z" fill="#8a6a60"/></svg>';
  }

  // Curled up asleep, head tucked, tail wrapped around
  function sleepArt(id, withSweater) {
    return '<svg viewBox="0 0 220 180" preserveAspectRatio="xMidYMax meet">' + FUR.replace('PID', id) +
      SLEEP_BODY.replace('/>', ' fill="url(#fur-' + id + ')"/>') +
      (withSweater ? sweater(id, SLEEP_BODY, [138, 156]) : '') +
      '<path d="M52 140l-6-22 18 12z M68 132l2-22 14 18z" fill="#b7a291"/>' +
      '<circle cx="66" cy="152" r="25" fill="#c3af9d"/>' +
      (withSweater ? '<path d="M86 136c6 8 6 24 0 32" fill="none" stroke="#efe2cf" stroke-width="7" stroke-linecap="round"/>' : '') +
      '<path d="M54 154q7 5 14 0" fill="none" stroke="#4a3d35" stroke-width="2.4" stroke-linecap="round"/>' +
      '<path d="M182 160c-8 18-80 22-104 10" fill="none" stroke="#9a8472" stroke-width="12" stroke-linecap="round"/>' +
      '</svg>';
  }

  const PLACEHOLDERS = {
    loaf: loafArt('loaf', false),
    sleep: sleepArt('sleep', false),
    // The costume look (weekly reveal): same poses, wearing a sweater
    'costume': loafArt('costume', true),
    'costume-sleep': sleepArt('costume-sleep', true),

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

  // Clips are all shown at one shared scale (set from the loaf clip), so
  // Winnie is the same size in every clip.
  let clipScale = 0.5;              // page pixels per video pixel
  const clipVideos = [];

  function sizeClips() {
    const ref = (clips.loaf && clipVideos.find(function (v) { return v.dataset.name === 'loaf' && v.videoHeight; })) ||
                clipVideos.find(function (v) { return v.videoHeight; });
    if (!ref) return;
    clipScale = CLIP_HEIGHT / ref.videoHeight;
    clipVideos.forEach(function (v) {
      if (!v.videoWidth) return;
      const k = clipScale * (CLIP_SIZE[v.dataset.name] || 1);
      v.style.width = Math.round(v.videoWidth * k) + 'px';
      v.style.height = Math.round(v.videoHeight * k) + 'px';
      const anchor = CLIP_ANCHOR[v.dataset.name.replace(COSTUME + '-', '')];
      v.style.transform = 'translateX(' + (-100 * (anchor ? anchor.x : 0.5)) + '%)';
    });
    updateShadow();
  }

  function makeMedia(pose) {
    if (clips[pose]) {
      const video = document.createElement('video');
      video.src = encodeURI(clips[pose]);
      video.className = 'clip';
      video.dataset.name = pose;
      video.muted = true;          // never any sound
      video.loop = !/blink/.test(pose);   // the blink plays once; everything else loops
      video.playsInline = true;
      video.preload = 'auto';
      video.disablePictureInPicture = true;
      video.addEventListener('loadedmetadata', sizeClips);
      clipVideos.push(video);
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

  // name: the picture's name ("sleep", "costume-sleep"…); pose: what he's doing ("sleep")
  function addPose(name, pose) {
    const media = makeMedia(name);
    if (!media) return;
    const layer = document.createElement('div');
    layer.className = 'pose' + (media.tagName === 'VIDEO' ? ' is-clip' : '');
    layer.dataset.pose = pose || name;
    const breathe = document.createElement('div');
    breathe.className = 'pose-breathe';
    breathe.appendChild(media);
    layer.appendChild(breathe);
    stage.appendChild(layer);
    layers[name] = layer;
  }

  // Everyday look
  CALM_POSES.forEach(function (p) { addPose(p); });
  addPose('blink');   // optional: assets/winnie/blink.png (Winnie with his eyes closed)
  addPose('walk');    // optional: assets/winnie/walk.png (side view, facing right)

  // Costume look (weekly reveal): costume.mp4 (or .png) is him sitting in this week's outfit;
  // costume-stand, costume-sleep, costume-groom, costume-walk, costume-blink are optional.
  const COSTUME = 'costume';
  addPose(COSTUME, 'loaf');
  ['stand', 'groom', 'sleep', 'blink', 'walk'].forEach(function (p) { addPose(COSTUME + '-' + p, p); });

  // ---------- Looks: everyday, or wearing this week's costume ----------
  let look = 'everyday';

  // Which picture shows a pose in the current look (null = not available)
  function layerName(pose) {
    const name = look === 'costume' ? (pose === 'loaf' ? COSTUME : COSTUME + '-' + pose) : pose;
    return layers[name] ? name : null;
  }

  // The calm poses he can use in the current look
  function availablePoses() {
    return CALM_POSES.filter(function (p) { return layerName(p); });
  }

  // ---------- Switching pose (a soft crossfade) ----------
  let current = null;       // the pose he's in ("loaf", "sleep"…)
  let activeName = null;    // the picture that's showing

  // instant: no fade at all · fast: a quicker fade (used when he starts/stops walking)
  let fastTimer = null;

  function setPose(pose, instant, fast) {
    const name = layerName(pose);
    if (!name || name === activeName) return;
    const next = layers[name];
    const previous = activeName && layers[activeName];

    if (instant) winnie.classList.add('no-fade');
    if (fast) {
      winnie.classList.add('fast-fade');
      clearTimeout(fastTimer);
      fastTimer = setTimeout(function () { winnie.classList.remove('fast-fade'); }, 600);
    }
    Object.keys(layers).forEach(function (n) {
      layers[n].classList.toggle('is-active', n === name);
    });
    winnie.dataset.pose = pose;
    current = pose;
    activeName = name;
    // Real footage moves on its own: no CSS breathing/sway/squash while a clip shows
    winnie.classList.toggle('is-clip', next.classList.contains('is-clip'));
    updateShadow();

    // Only the visible clip plays (saves battery); the old one stops after the fade.
    // The new clip starts from its first frame while it fades in over the old one.
    const nextVideo = next.querySelector('video');
    if (nextVideo) {
      if (nextVideo.paused) nextVideo.currentTime = 0;
      if (!document.body.classList.contains('winnie-hidden')) nextVideo.play().catch(function () {});
    }
    if (previous) {
      const oldVideo = previous.querySelector('video');
      if (oldVideo) setTimeout(function () { if (previous !== layers[activeName]) oldVideo.pause(); }, FADE_MS);
    }

    if (instant) {
      winnie.offsetWidth;                   // apply the change right now…
      winnie.classList.remove('no-fade');   // …then turn fades back on
    }
  }

  // Switch look straight away (the reveal hides the switch behind a blur).
  // If his pose doesn't exist in the new look, he sits in the loaf.
  function setLook(newLook) {
    look = newLook;
    const pose = layerName(current) ? current : 'loaf';
    activeName = null;                 // force the switch
    setPose(pose, true);
  }

  function hasCostume() {
    return !!layers[COSTUME];
  }

  // ---------- Slow blink (a cat's "I love you") ----------
  // He settles down a little while his eyes slowly close and reopen.
  //  • placeholder drawing: the eyes really close
  //  • real cutouts: if there's a blink.png, it fades in over him and back out
  // Returns a Promise, so other code can wait for the blink to finish.
  const BLINK_MS = 1500;

  function slowBlink() {
    const clipName = layerName('blink');
    const clipLayer = clipName && layers[clipName];
    const clip = clipLayer && clipLayer.querySelector('video');
    if (clip) return blinkClip(clipLayer, clip);
    return new Promise(function (resolve) {
      const name = layerName('blink');          // blink picture for this look, if any
      const blink = name && layers[name];
      winnie.classList.add('is-blinking');
      if (blink) blink.classList.add('is-active');
      setTimeout(function () {
        winnie.classList.remove('is-blinking');
        if (blink) blink.classList.remove('is-active');
        setTimeout(resolve, 500);     // let the eyes finish opening
      }, BLINK_MS - 500);
    });
  }

  // With a blink clip: it fades in over him, plays once, and fades back out
  function blinkClip(layer, video) {
    return new Promise(function (resolve) {
      video.currentTime = 0;
      video.play().catch(function () {});
      layer.classList.add('is-active');
      const length = (video.duration && isFinite(video.duration) ? video.duration : 3) * 1000;
      setTimeout(function () {
        layer.classList.remove('is-active');
        setTimeout(function () { video.pause(); resolve(); }, 500);
      }, Math.max(800, length - 500));
    });
  }

  // ---------- Soft contact shadow, sized to the pose that's showing ----------
  const shadow = winnie.querySelector('.winnie-shadow');
  const SHADOW_SHARE = { loaf: 0.72, stand: 0.62, groom: 0.62, sleep: 0.86, walk: 0.7, blink: 0.72 };

  function updateShadow() {
    const layer = activeName && layers[activeName];
    const video = layer && layer.querySelector('video');
    if (!video || !video.offsetWidth) { shadow.style.removeProperty('--shadow-w'); return; }
    const anchor = CLIP_ANCHOR[video.dataset.name.replace(COSTUME + '-', '')];
    const share = anchor ? anchor.shadow : (SHADOW_SHARE[current] || 0.72);
    shadow.style.setProperty('--shadow-w', Math.round(video.offsetWidth * share) + 'px');
  }

  // ---------- Walking with the walk clip ----------
  // How fast he moves (page pixels per second) so his steps match the ground,
  // and how to play the clip for a quicker walk home.
  function clipWalkSpeed() {
    const layer = layers[layerName('walk')];
    const video = layer && layer.querySelector('video');
    if (!video || !video.offsetWidth) return null;
    return video.offsetWidth * WALK_STRIDE * Desktop.pet;   // he's scaled with the screen, so are his steps
  }
  function setWalkRate(rate) {
    const layer = layers[layerName('walk')];
    const video = layer && layer.querySelector('video');
    if (video) video.playbackRate = Math.max(0.5, Math.min(2, rate));
  }

  // ---------- No playing while he's hidden (saves battery) ----------
  new MutationObserver(function () {
    const hidden = document.body.classList.contains('winnie-hidden');
    const layer = activeName && layers[activeName];
    const video = layer && layer.querySelector('video');
    if (!video) return;
    if (hidden) video.pause();
    else video.play().catch(function () {});
  }).observe(document.body, { attributes: true, attributeFilter: ['class'] });

  // Chrome pauses videos while the tab is in the background; resume when it's back
  document.addEventListener('visibilitychange', function () {
    const layer = activeName && layers[activeName];
    const video = layer && layer.querySelector('video');
    if (video && document.visibilityState === 'visible' && !document.body.classList.contains('winnie-hidden')) {
      video.play().catch(function () {});
    }
  });

  // ---------- Calm at work: change pose every 10–20 seconds ----------
  let calmTimer = null;

  function randomBetween(min, max) {
    return min + Math.random() * (max - min);
  }

  // From the loaf he drifts into grooming or sleep; from those, back to the loaf.
  function pickNextPose() {
    const others = availablePoses().filter(function (p) { return p !== current; });
    if (current !== 'loaf' && layerName('loaf')) return 'loaf';
    return others[Math.floor(Math.random() * others.length)];
  }

  function scheduleNext() {
    clearTimeout(calmTimer);
    calmTimer = setTimeout(function () {
      const next = pickNextPose();
      if (next) setPose(next);
      scheduleNext();
    }, randomBetween(CALM_MIN_MS, CALM_MAX_MS));
  }

  // Other moments (a polaroid, roaming, being hidden) pause the calm pose
  // changes. Each one "blocks" calm with its own name, and calm only
  // resumes once nothing is blocking it.
  const calmBlockers = new Set();

  function startCalm() {
    if (calmBlockers.size || availablePoses().length < 2) return;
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
  if (availablePoses().length) {
    setPose(layerName('loaf') ? 'loaf' : availablePoses()[0], true);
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
    setLook: setLook,
    hasCostume: hasCostume,
    hasPose: function (pose) { return !!layerName(pose); },   // in the current look
    clipWalkSpeed: clipWalkSpeed,      // null if there's no walk clip
    setWalkRate: setWalkRate,
    walkFacesRight: WALK_CLIP_FACES !== 'left',
    get hasClips() { return clipVideos.length > 0; },
    get pose() { return current; },
    get look() { return look; },
    get poses() { return availablePoses(); },
    element: winnie,
    usingPlaceholders: !hasRealAssets,
    // The drawn placeholder of a pose, as SVG text (used for placeholder photos)
    placeholderSvg: function (pose) { return PLACEHOLDERS[pose]; },
  };
})();
