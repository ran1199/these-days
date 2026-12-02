# These Days — Winnie on the Desktop (working prototype)

You are helping me build a fully working macOS prototype of **These Days**: a near-photoreal desktop companion of my cat, **Winnie**, that "keeps up" with his real life through new costumes and toys.

This file is the project brief. Read it fully before every phase. The full PRD is the source of truth; this file summarizes what you need to build.

---

## 1. Who I am and how to work with me

- I am a product/UX designer and a **complete beginner at coding**. I use a Mac.
- Explain what you're doing in **plain language**, one short paragraph per step. No jargon without a one-line explanation.
- When I need to do something by hand (in Terminal, System Settings, Finder, Photos), give me **exact click-by-click steps**.
- Work **one phase at a time** (see Section 6). Do not start the next phase until I confirm the current phase's gate has passed.
- Build in **small steps**. After each step: build, run, and tell me exactly what I should see on screen. If something fails, read the error, fix it, and explain what went wrong in one sentence.
- Before any big or hard-to-undo decision (architecture change, new dependency, new macOS permission), **ask me first** and recommend an option.
- Use **git**: initialize a repo at the start and commit after every working step with a clear message, so we can always go back.
- At the end of each phase, give me a **test checklist** that matches the phase's acceptance criteria, so I can verify it myself.
- Keep the code simple and readable over clever. Add short comments explaining what each part does.

---

## 2. Product in one paragraph

A see-through, near-photoreal Winnie lives in a corner of my desktop. He stays calm while I work, roams when the desktop is showing, hides when I go full screen or present, slow-blinks and shows me a polaroid of an older photo of him when I click him, and gets a "weekly reveal" of a new costume or toy. In this prototype, everything on the desktop is **real**; the AI generation of new looks is **simulated** — I make the clips by hand and drop them into a folder, and the app treats them as if they were generated automatically.

**Positioning:** the desktop pet that keeps up with your real pet.

**Principles (apply to every decision):**
- **Calm at work, playful on breaks.** Winnie never gets in my way.
- **Warmth, never guilt.** No messages like "Winnie misses you."
- **Private by default.** Photos are read on this Mac only. No accounts, no cloud, no analytics, no network calls.
- **Silent.** No sounds.
- **Invisible in cost.** Very low CPU and battery use.

**Winnie:** a male cat. All copy uses "he/him" and his name, never "it" or "she."

---

## 3. Technical direction

- **Native macOS app** in **Swift**. Use AppKit for windows and SwiftUI where it makes UI simpler.
- **No Xcode (decision):** I can't install Xcode, so build with Apple's free **Command Line Tools** only (`xcode-select --install`, with my OK first). Use a **Swift package** plus a simple, well-commented **build script** (e.g. `./build.sh`) that compiles the app, assembles a proper `These Days.app` bundle with an `Info.plist` (including `NSPhotoLibraryUsageDescription` and `LSUIElement` so there's no Dock icon), signs it locally (ad-hoc), and launches it. "Build and run" means running that script. Tell me if macOS asks for Photos permission again after a rebuild and why.
- **Target:** macOS 14 Sonoma or later, Apple silicon MacBook.
- **Menu bar app:** the app lives in the menu bar (no Dock icon). The menu bar is the control center for the prototype.
- **Winnie's window:** a borderless, transparent, always-on-top window, shown on all Spaces, sized tightly to Winnie so that clicks on empty desktop areas pass through to whatever is below.
- **Video with transparency:** Winnie's clips are videos with a transparent background. Recommend and verify the best approach for smooth, battery-light playback with transparency on macOS (for example HEVC with alpha played through AVFoundation, or PNG image sequences). Explain the trade-off to me before choosing.
- **Photos:** use Apple's PhotoKit to read photos from a regular album in Photos named **"Winnie"**. Read-only. Include a clear `NSPhotoLibraryUsageDescription` string.
- **Persistence:** save home spot, size, current look, current toy and settings (UserDefaults is fine).
- **No third-party dependencies** unless you ask me first and explain why.
- Prefer approaches that **don't require extra macOS permissions**. If a feature truly needs one (for example to detect windows or register a global shortcut), tell me which permission, why, and offer a fallback.

---

## 4. Assets (I prepare these; you help me convert them)

I generate Winnie's clips with an AI image-to-video tool from 10–20 photos of him, remove the backgrounds, and you help me convert them into the format the app plays.

**Folder structure** (the app reads from here; create it and a README inside it):

```
~/Winnie/
  looks/
    01-everyday/          ← the default look
      idle.mov            ← loaf + breathe + blink (loops)
      groom.mov
      tailflick.mov       ← tail flick / shift position
      sleep.mov           ← curled up asleep (loops)
      slowblink.mov       ← response to a click
      stretch.mov         ← wake up + stretch (arrival)
      walk.mov            ← walking one direction (flip for the other; loops)
      sitdown.mov         ← sit down / lie down at the end of a roam
      pawbat.mov          ← playing toward a toy
    02-holiday-sweater/   ← a costume look (at least idle.mov + sleep.mov;
                            missing clips fall back to 01-everyday)
  toys/
    yarn-ball.png         ← transparent cutout of a toy
  photos-cache/           ← optional, app-managed
```

**Clip rules:** 3–6 seconds, calm motion only, same markings in every clip, looping clips have matching first and last frames, transparent background.

**If my real clips aren't ready yet:** create simple placeholder assets (e.g. a colored rounded shape that breathes) so we can build and test every phase without waiting on me. Make swapping in real clips a matter of dropping files into the folder.

**Help me with conversion:** write a small, well-commented script I can run to convert my exported clips (with transparent background) into the app's playback format, and tell me exactly how to run it.

---

## 5. Features and acceptance criteria

### P0 — must work for the demo

**F1 · Floating Winnie**
- See-through window showing Winnie's current clip, with no visible background, border or shadow box.
- Stays in a **home spot** I choose by dragging him (hold ⌥ while dragging so normal clicks still reach him); size adjustable from the menu bar (Small / Medium / Large).
- Clicks on areas outside Winnie pass through to apps below.
- Home spot, size and current look are restored after quitting and relaunching.

**F2 · Calm companion**
- Default clip is `idle` (looping). At random intervals of 20–90 seconds, plays one of `groom`, `tailflick`, or switches to `sleep` for a while, then returns to `idle`.
- No visible jump between clips. Stays inside his home spot.

**F3 · Hide in full screen**
- When any app goes full screen, Winnie hides within ~1 second and returns within ~1 second after leaving full screen.

**F4 · Hide when presenting**
- Hides automatically when the display is mirrored (e.g. to a projector), and when screen sharing or recording can be detected.
- A keyboard shortcut **⌥⌘W** toggles Winnie hidden/visible from any app.
- Menu bar item "Hide Winnie / Show Winnie" reflects the current state.
- If reliably detecting screen sharing in apps like Zoom isn't possible, tell me; the shortcut and menu item are the fallback.

**F5 · Free roam**
- When the desktop is showing (no app windows covering the screen, e.g. after "Show Desktop" or all windows minimized) for **2–3 seconds**, Winnie walks across the empty desktop, sits/lies down in new spots, and occasionally walks again.
- Uses `walk` (flipped horizontally for the other direction), then `sitdown` and `idle`.
- Never walks over open windows. When any window comes forward, he walks back to his home spot (or returns quickly if far away).
- Fallback: menu bar toggle **"Let Winnie roam"** forces roam mode, in case automatic desktop detection is unreliable.

**F6 · Slow blink + polaroid**
- Clicking Winnie plays `slowblink`, then shows a **polaroid** next to him: an older photo from my "Winnie" album in Photos, in a white polaroid frame, with a caption like **"2 years ago · a slow Sunday"** (use the photo's date; for the second part, a day-of-week + time-of-day phrase like "a slow Sunday", "a Tuesday evening").
- Prefer photos older than 30 days; don't repeat a photo until most have been shown.
- Polaroid closes when clicked or after 15 seconds.
- A small "Don't show this again" option hides that photo from future polaroids.
- First time: request Photos access (see F11 copy). If access is denied or the album is missing, show a gentle message and how to fix it.

**F7 · Weekly reveal (simulated)**
- When a new look folder appears in `~/Winnie/looks/`, or when I choose **"Simulate weekly reveal"** in the menu bar, Winnie transitions to the next look:
  - the current look softens (blur + fade), the new look sharpens in — a **2–4 second "coming into focus"** transition;
  - a small, warm caption appears near him, e.g. **"Winnie has a new outfit this week"** (costume look) or **"Winnie has a new toy this week 🧶"** (new toy).
- The new look persists after relaunch. Missing clips in a costume look fall back to the everyday look.

**F8 · New toy**
- The newest image in `~/Winnie/toys/` appears as its own small transparent object next to Winnie.
- Every few minutes (not more often), Winnie plays `pawbat` facing the toy, then returns to calm behavior.
- Adding a new toy image triggers the reveal caption "Winnie has a new toy this week 🧶".

### P1 — next

**F9 · Play with the toy:** I can drag the toy within his home area; clicking the toy makes Winnie play within ~1 second.

**F10 · Silhouette arrival:** on first launch, a soft blurred silhouette in Winnie's colors appears and sharpens in stages (silhouette → colors → details → full Winnie), then he plays `stretch`. Menu bar "Replay arrival" for demos. Caption: **"There he is."**

**F11 · Setup screens:** a short welcome window before the Photos permission prompt. Copy: **"We'll look for Winnie on this Mac. Photos without him stay right here."** Then a step explaining how to create the "Winnie" album (and the Smart Album, see F12).

**F12 · Smart Album test:** a menu bar debug item "Test Smart Album" that tries to read a Photos Smart Album named **"Winnie (smart)"** (I'll create it in Photos with the rule "Person/Pet is Winnie") and logs: number of photos read, or the exact error. This answers whether third-party apps can read pet-based Smart Albums.

### P2 — later (don't build until I ask)

F13 toy box (swap older toys) · F14 look history + "Bring back the old look" · F15 pause updates switch · F16 memorial mode (owner-only quiet mode: no roaming, softer clips, favorite photos; one tap to turn off).

---

## 6. Build phases (one at a time, each ends with a gate)

| Phase | Build | Gate — done when… |
|---|---|---|
| 0 · Setup + assets | Command Line Tools, Swift package + build script, git repo, menu bar app shell, `~/Winnie` folder + README, placeholder assets, clip conversion script | App launches into the menu bar; my converted test clip plays with a transparent background |
| 1 · Winnie on the desktop | F1 | Runs a full workday on my Mac without getting in the way |
| 2 · Behavior | F2, F3, F4, F5 | Calm rotation feels natural; hiding works; roaming triggers reliably or the fallback toggle works |
| 3 · Memories + reveal | F6, F7, F8 | All P0 features work → I run demo tests with 5–8 people |
| 4 · P1 | F9, F10, F11, F12 | Smart Album test answered (Plan A vs Plan B) |
| 5 · P2 | F13–F16 | Only when I ask |

---

## 7. Non-functional requirements

| Area | Requirement |
|---|---|
| Performance | Smooth playback, no visible stutter; no noticeable slowdown of other apps. Tell me how to check CPU/energy in Activity Monitor. |
| Battery | Pause animation (hold a still frame) in Low Power Mode; keep clips short and decoding light; no work when Winnie is hidden. |
| Privacy | Read-only Photos access; nothing leaves the Mac; no network calls at all. |
| Sound | None. |
| Accessibility | Respect "Reduce motion" (slow or pause animation, use a simple fade instead of blur for the reveal); all menu items usable by keyboard. |
| Reliability | No crashes over a full workday; handles missing clips/folders gracefully with a clear message in the menu. |
| Compatibility | macOS 14 Sonoma or later. |

---

## 8. Menu bar (prototype control center)

- Hide Winnie / Show Winnie (⌥⌘W)
- Size ▸ Small · Medium · Large
- Let Winnie roam (toggle)
- Simulate weekly reveal
- Replay arrival (P1)
- Open Winnie folder
- Test Smart Album (P1, debug)
- Quit

---

## 9. Copy (use exactly; warm, short, never guilt-tripping)

| Moment | Copy |
|---|---|
| Before Photos access | "We'll look for Winnie on this Mac. Photos without him stay right here." |
| Arrival | "There he is." |
| Costume reveal | "Winnie has a new outfit this week" |
| Toy reveal | "Winnie has a new toy this week 🧶" |
| Polaroid caption | "2 years ago · a slow Sunday" (computed from the photo date) |
| Album missing | "I couldn't find a "Winnie" album in Photos yet. Make one and add a few favorites — I'll pick it up." |

---

## 10. Out of scope for this prototype

Real AI generation of looks, automatic quality checks, accounts, payments, the "Stay in sync" pass, cloud services, multiple pets, dogs, Windows, iPhone app, sounds, notifications.
