# Winnie's folder

These Days reads everything about Winnie from this folder. Nothing here
ever leaves your Mac.

```
~/Winnie/
  looks/
    01-everyday/          ← the default look (every clip should exist here)
    02-holiday-sweater/   ← (example) a costume look — needs at least
                            idle.mov + sleep.mov; any missing clip falls
                            back to 01-everyday
  toys/                   ← transparent PNG cutouts; the newest one is used
  photos-cache/           ← managed by the app, leave it alone
```

## The clips in a look

| File            | What Winnie does                               | Loops? |
|-----------------|------------------------------------------------|--------|
| `idle.mov`      | loaf + breathe + blink                         | yes    |
| `groom.mov`     | grooming                                       |        |
| `tailflick.mov` | tail flick / shift position                    |        |
| `sleep.mov`     | curled up asleep                               | yes    |
| `slowblink.mov` | response to a click                            |        |
| `stretch.mov`   | wake up + stretch (arrival)                    |        |
| `walk.mov`      | walking one direction (app flips it for the other) | yes |
| `sitdown.mov`   | sit / lie down at the end of a roam            |        |
| `pawbat.mov`    | playing toward a toy                           |        |

**Clip rules:** 3–6 seconds · calm motion only · same markings in every
clip · looping clips start and end on the same frame · transparent
background.

## Adding a real clip

1. Export your clip **with a transparent background** as either a
   **ProRes 4444 `.mov`** or a **folder of PNG frames**.
2. In Terminal, inside the `these-days` project folder, run:

   ```
   ./convert-clip.sh ~/Downloads/my-export.mov idle
   ```

   That converts it to the app's format (HEVC with transparency) and
   saves it as `~/Winnie/looks/01-everyday/idle.mov`.
   To put it in another look, add the look's folder name at the end:

   ```
   ./convert-clip.sh ~/Downloads/sweater-idle.mov idle 02-holiday-sweater
   ```

The app only plays `.mov` files made this way (HEVC with alpha), since
the Mac's video chip plays them with very little battery.

## Adding a new look or toy

- **New look:** create a new folder in `looks/` whose name starts with the
  next number (e.g. `02-holiday-sweater`) and put its clips inside.
  The app treats it as this week's reveal.
- **New toy:** drop a transparent `.png` into `toys/`.

## Placeholders

Until real clips are ready, the `01-everyday` folder holds simple
placeholder clips (a soft breathing shape). Replace them one at a
time with real clips. Same file name, same place.
