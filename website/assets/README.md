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
              sweater.png  Winnie in his costume, sitting (weekly reveal)
              sweater-sleep.png, sweater-groom.png, sweater-walk.png,
              sweater-blink.png  (optional) other poses in costume.
                           In costume he only uses the poses you provide.
  toys/     transparent cutout of a toy (PNG), e.g. toy.png
            (a file with "toy" in its name is used first)
  raw-clips/ your green-screen video clips of Winnie (MP4 or MOV), named by pose:
            loaf, groom, sleep, walk, blink, sweater, sweater-sleep…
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

1. Export each clip from your AI video tool on a **solid green background** (blue works too). 3–6 seconds, calm motion, same lighting in every clip.
2. Name each one after the pose and put it in `website/assets/raw-clips/`:
   - `loaf.mp4` (sitting, breathing, the default), `groom.mp4`, `sleep.mp4`
   - `walk.mp4`: walking **on the spot**, seen from the side (like on a treadmill). The page moves him across the desktop itself.
   - `blink.mp4` (optional): a slow blink. Plays once when you click him.
   - `sweater.mp4`, `sweater-sleep.mp4`… (optional): the costume look.
   Looping clips look best when the first and last frames match.
3. Double-click **convert-clips.command** in the `website` folder. A Terminal window shows each clip being converted (about 10–30 seconds each) and says "Done". Refresh Chrome (⌘R).

If you see a green fringe around his fur, run it again with a stronger key: open Terminal, drag the `website` folder onto it after typing `cd ` and press Return, then run `SIMILARITY=0.17 ./convert-clips.command`. If parts of his fur disappear, use a lower number (e.g. `0.10`).

Size and walking speed are set at the top of `js/winnie.js` (`CLIP_HEIGHT`, `WALK_STRIDE`, `WALK_CLIP_FACES`).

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
