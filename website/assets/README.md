# Winnie's assets

Drop your files into these folders, then run **update-assets.command** (see the bottom of this page) so the page knows they're there.

```
assets/
  photos/   real photos of Winnie, for the polaroids (JPG or PNG)
  winnie/   transparent cutouts of Winnie (PNG), named by pose:
              loaf.png     sitting / loaf pose (the default)
              sleep.png    curled up asleep
              groom.png    (optional) grooming
              walk.png     (optional) side view, standing or walking,
                           FACING RIGHT. If he faces left: open it in
                           Preview → Tools → Flip Horizontal → Save.
                           Without it, he moves by softly fading instead.
              blink.png    (optional) loaf pose with his eyes closed, used
                           for the slow blink when you click him
              costume.png  Winnie in his costume, sitting (weekly reveal)
              costume-sleep.png, costume-groom.png, costume-walk.png,
              costume-blink.png  (optional) other poses in costume.
                           In costume he only uses the poses you provide.
  toys/     transparent cutout of a toy (PNG), e.g. toy.png
            (a file with "toy" in its name is used first)
  raw-clips/ your green-screen video clips of Winnie (MP4 or MOV), named by pose:
            loaf, stand, groom, sleep, walk, blink, costume, costume-sleep…
  clips/    the see-through versions (WebM), made from raw-clips/ by
            convert-clips.command. A clip is used instead of the PNG.
  desktop/  your real Mac screenshots (all three are needed):
              desktop-app.png         the app window open
              desktop-empty.png       same desktop, window minimized
              desktop-fullscreen.png  the app in full screen
            (stand-in/ holds the placeholders used until then)
```

Until you add cutouts, the page shows a simple drawn placeholder cat.
Once **any** real cutout is in `winnie/`, the placeholders switch off and only your poses are used.

## How to make a cutout (about 1 minute each)

1. Open the photo in **Preview** (or Photos).
2. **Right-click on Winnie** → choose **Copy Subject**. (You'll see a quick glow around him.)
3. Open **Preview** if it isn't open, then in the menu bar choose **File → New from Clipboard**. A new window shows Winnie on a transparent (checkerboard) background.
4. Choose **File → Save…** (or **Export…**). Set **Format** to **PNG**.
5. Name it after the pose (for example `loaf.png`) and save it into `website/assets/winnie/`.

Tips for cutouts that look good together:
- Pick photos with similar lighting and a similar camera distance.
- Choose photos where all of Winnie is visible (no paws cut off at the edge).
- Bigger is better: the page shrinks images but never stretches them.

## Video clips of Winnie (real footage)

Two kinds of clips work, and the converter tells them apart by itself:
- **Phone videos of Winnie at home.** Keep the phone still (lean it on something), film him from his eye level, 3–7 seconds of calm moments. Winnie is cut out of every frame with Apple's built-in "Copy Subject" engine, and the camera is steadied so he doesn't drift. Nothing leaves your Mac.
- **AI clips on a solid green (or blue) background.** The green is removed, including the green glow on his fur.

1. Name each clip after the pose and put it in `website/assets/raw-clips/`:
   - `loaf.mov`: sitting, the main one he always comes back to
   - `stand.mov`, `groom.mov`, `sleep.mov`: calm poses he drifts into now and then (any you have)
   - `walk.mov`: walking **sideways past the camera** (not toward it). For AI clips: walking on the spot, like on a treadmill. The page moves him across the desktop itself.
   - `blink.mov` (optional): a slow blink. Plays once when you click him.
   - `costume.mp4` (optional): Winnie sitting in this week's outfit, for the weekly reveal. `costume-stand.mp4`, `costume-sleep.mp4`… are optional extras.
   Clips that don't fit a pose yet can wait in `raw-clips/not-used/` (the converter skips that folder).
2. Double-click **convert-clips.command** in the `website` folder. A Terminal window shows each clip being converted (about 20–60 seconds each) and says "Done". Refresh Chrome (⌘R).

Each clip loops by playing forward, then backward, so there's never a jump. If a clip starts with him walking into the shot, skip those seconds: in `convert-clips.command`, add the clip to the `START` line, e.g. `typeset -A START=( stand 1.2 loaf 0.5 )`.

Green-screen only: if you see a green fringe around his fur, run it again with a stronger key: open Terminal, type `cd `, drag the `website` folder onto the window, press Return, then run `SIMILARITY=0.17 ./convert-clips.command`. If parts of his fur disappear, use a lower number (e.g. `0.10`).

Size, where his paws are in each clip, and walking speed are set at the top of `js/winnie.js` (`CLIP_HEIGHT`, `CLIP_ANCHOR`, `WALK_STRIDE`, `WALK_CLIP_FACES`).

## Desktop screenshots

1. Pick one app for the demo and one wallpaper. Keep the bottom-right corner of the desktop empty (that's Winnie's home) and leave a gap in the menu bar icons for the paw.
2. Press **⌘⇧3** for each screenshot: once with the window open, once after minimizing it (yellow button), once in full screen (green button). Don't move anything in between.
3. Rename them `desktop-app.png`, `desktop-empty.png`, `desktop-fullscreen.png` and move them into `website/assets/desktop/`.
4. Run **update-assets.command**, refresh Chrome, and press **D**. Point at each window button, the app's Dock icon and the gap for the paw; type the numbers into the `mine:` part of `website/js/config.js`.

## Photos for polaroids

- Export 15–30 photos from Photos: select them → **File → Export → Export N Photos…** → **JPEG** → save into `website/assets/photos/`.
- HEIC files don't show in Chrome, so always export as JPEG.
- The polaroid caption uses the date each photo was taken. To set a date yourself, start the file name with it, like `2023-05-14 garden.jpg`.

## Update the list after adding files

Browsers can't look inside folders, so a small script writes `assets/manifest.js` listing every file.

**Easiest:** in Finder, double-click **update-assets.command** in the `website` folder. A Terminal window opens, prints what it found, and says "Done". Close it and refresh Chrome (⌘R).

The very first time, macOS may say it can't verify the file. If so: right-click **update-assets.command** → **Open** → **Open**.
