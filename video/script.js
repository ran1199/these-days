/* ==========================================================
   These Days — case-study video: the script
   ----------------------------------------------------------
   One entry per part of the video, in order.
     id     → also the name of its voiceover file (build/voice/<id>.aiff)
     mode   → 'card' (a full-screen slide) or 'demo' (the live prototype,
              with the chapter text on the left)
     vo     → what the voice says (also used for the subtitles)
     min    → shortest this part may last, in seconds (room for the demo)
     card / chapter → what's on screen
     actions → what happens in the prototype, at seconds from the start
               of this part (see stage.js for what each action does)

   Edit the words here, then run make-video.command again.
   ========================================================== */

const SCRIPT = [
  {
    id: '01-title', mode: 'card',
    card: {
      layout: 'title',
      eyebrow: 'Case study · Product design',
      title: 'These Days',
      sub: 'The desktop pet that keeps up with your real pet.',
      meta: 'Concept, UX design and working prototype',
      clip: 'loaf',
    },
    vo: 'This is These Days: a desktop companion for people who spend their days at a computer, while the pet they love waits at home.',
  },
  {
    id: '02-need', mode: 'card', tail: 2.3,   // a little longer, to read the slide
    card: {
      layout: 'need',
      eyebrow: '01 · The need',
      title: 'We spend our days at a desk, away from the pets we love.',
      points: [
        'Our photos of them sit buried in the camera roll.',
        'Desktop pets exist, but they’re generic cartoons.',
        'And they compete for attention when we need to focus.',
      ],
    },
    vo: 'Many of us spend most of the day at a desk, away from the animals we love. Our photos of them sit buried in a camera roll. Desktop pets do exist, but they’re generic cartoons, and they compete for attention when we need to focus.',
  },
  {
    id: '03-idea', mode: 'card', tail: 2.3,   // a little longer, to read the slide
    card: {
      layout: 'idea',
      eyebrow: '02 · The idea',
      title: 'Your own pet, near-photoreal, living quietly on your desktop.',
      principles: [
        ['Calm at work,', 'playful on breaks'],
        ['Warmth,', 'never guilt'],
        ['Private', 'by default'],
        ['Silent,', 'always'],
      ],
    },
    vo: 'The idea: a near-photoreal version of your own pet, made from your own photos and videos, who lives quietly in a corner of your screen. Four principles shaped every decision. Calm at work, playful on breaks. Warmth, never guilt. Private by default. And silent.',
  },
  {
    id: '04-setup', mode: 'demo', min: 12,
    chapter: { n: '03', title: 'Setup that earns trust', body: 'Photos are read on this Mac only. You choose one album, and that’s it.', tag: 'Private by default' },
    vo: 'Meet Winnie, my cat. Setup starts with a promise: photos are read on this Mac only, and photos without him stay right here. You pick one album, and that’s it.',
    actions: [
      [0, 'setup'],
      [4.2, 'click', '#setup-choose'],
      [12.2, 'click', '#setup-continue'],   // starts his arrival (next part)
    ],
  },
  {
    id: '05-arrival', mode: 'demo', min: 9,
    chapter: { n: '04', title: 'A gentle arrival', body: 'He comes into focus in stages: a soft silhouette, then his colors, then Winnie.', tag: 'Warmth, never guilt' },
    vo: 'He doesn’t pop in. He comes into focus in stages, from a soft silhouette in his colors to the real Winnie, cut out from my own videos of him.',
    actions: [[0, 'cursorAway']],
  },
  {
    id: '06-calm', mode: 'demo', min: 11,
    chapter: { n: '05', title: 'Calm at work', body: 'He keeps to his corner, never covers your work, and never asks for attention.', tag: 'Calm at work' },
    vo: 'While you work, he keeps to his corner. He sits, stands, and shifts a little, the way a real cat does. He never covers your windows, and he never asks for attention.',
    actions: [
      [2.5, 'pose', 'stand'],
      [8.0, 'pose', 'loaf'],
    ],
  },
  {
    id: '07-polaroid', mode: 'demo', min: 15,
    chapter: { n: '06', title: 'A memory, on click', body: 'A slow blink, then an older photo develops as an instant-film polaroid, captioned from its date.', tag: 'Warmth, never guilt' },
    vo: 'Click him, and he answers with a slow blink. Then an older photo of him develops beside him, like instant film, captioned from the day it was taken. Every click brings back a different memory.',
    actions: [
      [1.0, 'click', '#winnie'],
      [9.6, 'click', '#polaroid'],          // close it…
      [11.0, 'click', '#winnie'],           // …and a different memory
    ],
  },
  {
    id: '08-roam', mode: 'demo', min: 15,
    chapter: { n: '07', title: 'Playful on breaks', body: 'When the desktop is showing, he explores the empty space. When work comes back, so does he.', tag: 'Playful on breaks' },
    vo: 'Take a break and show the desktop, and after a moment he gets up and explores the empty space. Bring your work back, and he heads home.',
    actions: [
      [0, 'closePolaroid'],
      [1.2, 'click', '[data-hotspot="minimize"]'],
      [9.6, 'click', '[data-hotspot="appInDock"]'],
    ],
  },
  {
    id: '09-hide', mode: 'demo', min: 12,
    chapter: { n: '08', title: 'Out of the way', body: 'Full screen or screen sharing: he steps out of sight, and comes back when you’re done.', tag: 'Calm at work' },
    vo: 'Go full screen, or share your screen in a meeting, and Winnie quietly steps out of sight. He’s back the moment you’re done.',
    actions: [
      [1.0, 'click', '[data-hotspot="fullscreen"]'],
      [4.0, 'click', '[data-hotspot="exitFullscreen"]'],
      [6.2, 'share'],
      [9.6, 'click', '#share-stop'],
    ],
  },
  {
    id: '10-reveal', mode: 'demo', min: 18,
    chapter: { n: '09', title: 'Keeps up with his real life', body: 'Each week, new photos become a new look: an outfit, or a new toy.', note: 'Looks are simulated in this prototype.', tag: 'Warmth, never guilt' },
    vo: 'And he keeps up with his real life. Every week, new photos become a new look. On Monday morning, he comes into focus in this week’s outfit. Got him a new toy? It appears beside him, and he plays with it.',
    actions: [
      [0, 'cursorAway'],
      [0.6, 'outfit'],
      [10.4, 'toy'],
    ],
  },
  {
    id: '11-how', mode: 'card', tail: 2.3,   // a little longer, to read the slide
    card: {
      layout: 'how',
      eyebrow: '10 · How it works',
      title: 'From camera roll to desktop, all on this Mac.',
      steps: [
        ['Your album', 'Photos and short videos you choose'],
        ['Cut out on this Mac', 'Apple Vision finds him in every frame'],
        ['See-through clips', 'Calm moments that loop seamlessly'],
        ['On your desktop', 'He responds to what you’re doing'],
      ],
    },
    vo: 'Here’s how it works. You choose one album of photos and short videos. On your Mac, Apple’s Vision framework finds Winnie in every frame and cuts him out. Those become calm, see-through clips that loop seamlessly, right on your desktop.',
  },
  {
    id: '12-built', mode: 'card', tail: 2.3,   // a little longer, to read the slide
    card: {
      layout: 'built',
      eyebrow: '11 · The prototype and next steps',
      title: 'A working prototype, built on real footage.',
      points: [
        'A web page that recreates my real Mac desktop from screenshots',
        'Every moment plays on cue, for demos and testing',
        'Real footage of Winnie, cut out on this Mac',
        'Real photos from his album, cleaned of location data',
      ],
      next: 'Next: test with 5–8 pet owners. Does he feel like company, not a distraction?',
    },
    vo: 'The prototype itself is a web page built from screenshots of my real Mac desktop, so every moment plays on cue. It runs on real footage of Winnie and real photos from his album. Next, I’ll test it with five to eight pet owners, to learn whether he feels like company, not a distraction.',
  },
  {
    id: '13-close', mode: 'card', tail: 2.2,
    card: {
      layout: 'title',
      eyebrow: '',
      title: 'These Days',
      sub: 'The desktop pet that keeps up with your real pet.',
      meta: '',
      clip: 'costume',
    },
    vo: 'These Days. The desktop pet that keeps up with your real pet.',
  },
];

// Works in the browser (stage.html) and in Node (make-voice.js)
if (typeof module !== 'undefined') module.exports = SCRIPT;
else window.SCRIPT = SCRIPT;
