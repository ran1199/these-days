# These Days — Winnie prototype website

You are helping me build a **prototype website** for **These Days**: a near-photoreal desktop companion of my cat, **Winnie**, that "keeps up" with his real life through new costumes and toys.

The website **simulates a Mac desktop in the browser** with Winnie living on it. I will screen-record it to make a **3-minute video** that introduces the product. So the most important qualities are: it looks polished on camera, every moment can be triggered on cue, and nothing breaks while recording.

---

## 1. Who I am and how to work with me

- I'm a product/UX designer and a **complete beginner at coding**. I use a Mac and Chrome.
- Explain each step in **plain language**, briefly. Give me **exact click-by-click steps** whenever I need to do something myself.
- Build in **small steps**. After each step, tell me how to open/refresh the page and exactly what I should see.
- Use **plain HTML, CSS and JavaScript** — no frameworks, no build tools, no installs, unless you ask me first. I should be able to run it with one simple command or by opening a file.
- Use **git** and commit after each working step.
- Ask me before big decisions. Recommend an option.
- Keep code simple and commented.

---

## 2. The product in one paragraph

A see-through, near-photoreal Winnie lives in a corner of the desktop. He stays calm while I work, roams when the desktop is showing, hides when an app goes full screen or I present, slow-blinks and shows me a polaroid of an older photo of him when I click him, and gets a "weekly reveal" of a new costume or toy — all from my real photos, with no effort after setup.

**Positioning:** *the desktop pet that keeps up with your real pet.*
**Principles:** calm at work, playful on breaks · warmth, never guilt · private by default · silent.
**Winnie** is a male cat. Copy always uses "he/him" and his name.

---

## 3. Assets (I provide these)

```
assets/
  photos/        ← 15–30 real photos of Winnie (JPG/PNG/HEIC exported as JPG), used for polaroids
  winnie/        ← transparent cutouts of Winnie (PNG), made with macOS "Copy Subject"
    loaf.png       ← sitting/loaf pose (default)
    sleep.png      ← curled up asleep
    groom.png      ← (optional) grooming pose
    walk.png       ← (optional) side view, standing/walking
    sweater.png    ← Winnie in a costume (for the weekly reveal)
  toys/
    toy.png        ← transparent cutout of a toy
  clips/         ← OPTIONAL: short transparent videos (WebM with alpha) named like the PNGs,
                   e.g. loaf.webm. If a clip exists, use it instead of the PNG.
```

- Browsers can't list a folder's files, so write a tiny script that scans `assets/` and writes a `manifest.js` listing the files. Tell me how to rerun it when I add photos.
- **Until my assets are ready, use placeholders** so we can build everything now.
- Tell me exactly how to make a cutout: open the photo in Photos or Preview → right-click Winnie → Copy Subject → paste into Preview → File > New from Clipboard → save as PNG.

**Bringing still cutouts to life (when there's no clip):** subtle CSS animation only — slow breathing (tiny vertical scale), a gentle idle sway, a soft shadow under him, crossfades between poses. For walking, move the cutout across the screen with a slight bob, flipped to face the walking direction. Never jerky; calm and believable.

---

## 4. The simulated desktop

A full-screen page that convincingly looks like a macOS desktop:
- **Menu bar** at the top (Apple logo, an app name, a clock showing a fixed demo time) with a **These Days menu bar icon** (a small paw) that opens a menu.
- **A pleasant wallpaper** (soft gradient is fine).
- **A Dock** at the bottom with a few generic app icons (simple shapes; no real brand logos).
- **One fake app window** (e.g. a design tool or notes app with placeholder content) that can be shown, minimized ("show desktop"), or made full screen.
- Winnie in his **home spot** at the bottom-right, above the Dock.

Keep the look clean and modern, close to macOS, without copying Apple's or any brand's logos.

---

## 5. Scenes (each must be triggerable on cue)

| # | Scene | What happens | Copy |
|---|---|---|---|
| 1 | **Setup** | A small welcome window: "These Days" + privacy line → "Choose Winnie's album" (shows a fake Photos album with real photo thumbnails) → Continue | "We'll look for Winnie on this Mac. Photos without him stay right here." |
| 2 | **Arrival** | A soft blurred silhouette in Winnie's colors appears in the home spot and sharpens in stages (blur → colors → full Winnie) over ~4 seconds, then a tiny stretch/settle | "There he is." |
| 3 | **Calm at work** | The app window is open. Winnie breathes, and every ~10–20s gently changes pose (loaf ↔ groom ↔ sleep). Never covers the app content. | — |
| 4 | **Click → polaroid** | Click Winnie: he does a "slow blink" (brief soft fade/squint effect or crossfade), then a white polaroid of one of my real photos floats up next to him, slightly tilted, with a caption. Closes on click or after 10s. Next click shows a different photo. | "2 years ago · a slow Sunday" (generated from a date I can set per photo in the manifest, or a sensible fake date) |
| 5 | **Desktop showing → roam** | Minimize the app window ("show desktop"). After ~2 seconds Winnie walks across the empty desktop, sits somewhere new, then wanders again. When the window comes back, he walks home. | — |
| 6 | **Full screen → hides** | Make the app full screen: Winnie fades out. Exit full screen: he fades back in. | — |
| 7 | **Presenting → hides** | A fake "You're sharing your screen" pill appears at the top: Winnie hides. Stop sharing: he returns. | — |
| 8 | **Weekly reveal: costume** | A tiny "Monday morning" cue, then the current look softens (blur + fade) and Winnie in his costume sharpens in (~3 seconds), with a small warm caption near him | "Winnie has a new outfit this week" |
| 9 | **Weekly reveal: toy** | The toy appears next to him with the same focus effect; occasionally he leans toward it / bats at it (a small playful motion) | "Winnie has a new toy this week 🧶" |
| 10 | **Closing card** | Desktop softly dims; centered title card | "These Days — the desktop pet that keeps up with your real pet." |

All scenes must also work by **real interaction** (clicking Winnie, clicking the minimize / full-screen buttons on the fake window, the menu bar menu), so the prototype feels real when someone tries it.

---

## 6. Presenter mode (for recording)

- **Keyboard shortcuts:** keys **1–0** jump to / trigger scenes 1–10. **R** resets to the start. **H** hides/shows the presenter help.
- A small **presenter help panel** listing the shortcuts, hidden by default (press H), never visible while recording unless I open it.
- No cursor-dependent surprises: animations don't start until triggered, and every scene resets cleanly.
- Optional **Auto-play** (key **A**): runs scenes 1→10 automatically with sensible timing that fits a ~3-minute video (see Section 7), so I can record in one take and narrate over it.

---

## 7. Target timing for the 3-minute video

| Time | Scene |
|---|---|
| 0:00–0:20 | Closing-card style title + problem (I'll narrate over the desktop) |
| 0:20–0:45 | 1 Setup → 2 Arrival |
| 0:45–1:10 | 3 Calm at work |
| 1:10–1:35 | 4 Click → polaroid (2–3 clicks) |
| 1:35–2:00 | 5 Roam |
| 2:00–2:20 | 6 Full screen, 7 Presenting |
| 2:20–2:50 | 8 Costume reveal, 9 Toy reveal |
| 2:50–3:00 | 10 Closing card |

---

## 8. Quality bar

- Looks great at **1920×1080 in Chrome full screen** (that's how I'll record). Also fine on a laptop screen.
- All motion is **smooth and calm** (ease-in-out, nothing faster than needed). Respect `prefers-reduced-motion` with simple fades.
- Typography and UI feel modern and refined (system font stack is fine). Polaroid has a real white border, soft shadow, slight tilt.
- No console errors. Works fully offline from the local folder. No sounds.
- Winnie should look **grounded** on the desktop (soft contact shadow) and never pixelated — scale cutouts down, never up beyond their resolution.

---

## 9. Build order

1. Project setup, git, the simulated desktop (menu bar, wallpaper, Dock, app window) with placeholders.
2. Winnie in his home spot with breathing + pose changes (scene 3), manifest script.
3. Click → slow blink → polaroid (scene 4).
4. Window controls: show desktop → roam (5), full screen (6), presenting (7).
5. Setup + arrival (1, 2), reveals (8, 9), closing card (10).
6. Presenter mode + auto-play.
7. Swap in my real assets; polish pass for recording.

Stop after each step, tell me what to check, and wait for my "next."

---

## 10. Out of scope

A real Mac app, real Photos access, real AI generation, accounts, payments, sound, mobile layout.
