#!/bin/zsh
# ─────────────────────────────────────────────────────────────
# update-assets.command — lists everything in assets/ so the
# web page can find it (browsers can't look inside folders).
#
# Run it after you add, rename or remove files in assets/:
#   • double-click this file in Finder, or
#   • in Terminal, inside the website folder:  ./update-assets.command
#
# It writes assets/manifest.js. Don't edit that file by hand:
# it's rewritten every time this script runs.
# ─────────────────────────────────────────────────────────────

cd "${0:A:h}"                  # work inside the website folder (where this file lives)
setopt null_glob nocase_glob   # empty folders are fine; .PNG and .png both match

out="assets/manifest.js"

# Turn text into a safe JavaScript string, e.g.  "assets/photos/cat.jpg"
js() {
  local s=${1//\\/\\\\}
  s=${s//\"/\\\"}
  print -rn -- "\"$s\""
}

# Work out when a photo was taken, as 2023-05-14T18:22:03 (local time)
photo_date() {
  local f=$1 name=${1:t} d
  # 1) A date at the start of the file name wins: "2023-05-14 garden.jpg"
  if [[ $name =~ '^([0-9]{4}-[0-9]{2}-[0-9]{2})' ]]; then
    print -r -- "${match[1]}T12:00:00"; return
  fi
  # 2) The date the photo was taken (macOS reads it from inside the photo)
  d=$(mdls -raw -name kMDItemContentCreationDate "$f" 2>/dev/null)
  if [[ $d == [0-9][0-9][0-9][0-9]-* ]]; then
    date -j -f '%Y-%m-%d %H:%M:%S %z' "$d" '+%Y-%m-%dT%H:%M:%S' 2>/dev/null && return
  fi
  # 3) Otherwise, when the file was last changed
  stat -f '%Sm' -t '%Y-%m-%dT%H:%M:%S' "$f"
}

cutouts=(assets/winnie/*.png)
clips=(assets/clips/*.webm)
toys=(assets/toys/*.png)
photos=(assets/photos/*.(jpg|jpeg|png|webp))
shots=(assets/desktop/desktop-*.(png|jpg|jpeg))   # your Mac screenshots (not the stand-ins)

{
  print "// Made by update-assets.command on $(date '+%Y-%m-%d %H:%M'). Don't edit by hand."
  print "window.MANIFEST = {"

  # Winnie's poses: the file name (without .png) is the pose name
  print "  winnie: {"
  for f in $cutouts; do print "    $(js ${f:t:r:l}): $(js $f),"; done
  print "  },"

  # Optional video clips, named like the poses
  print "  clips: {"
  for f in $clips; do print "    $(js ${f:t:r:l}): $(js $f),"; done
  print "  },"

  print "  toys: ["
  for f in $toys; do print "    $(js $f),"; done
  print "  ],"

  # Your desktop screenshots: desktop-app, desktop-empty, desktop-fullscreen
  print "  desktop: {"
  for f in $shots; do print "    $(js ${f:t:r:l}): $(js $f),"; done
  print "  },"

  # Photos for the polaroids, with the date each was taken
  print "  photos: ["
  for f in $photos; do print "    { src: $(js $f), date: $(js "$(photo_date $f)") },"; done
  print "  ],"

  print "};"
} > $out

print ""
print "  Winnie poses: ${#cutouts}   ${(j:, :)cutouts[@]:t}"
print "  Clips:        ${#clips}   ${(j:, :)clips[@]:t}"
print "  Toys:         ${#toys}   ${(j:, :)toys[@]:t}"
print "  Photos:       ${#photos}"
print "  Screenshots:  ${#shots}   ${(j:, :)shots[@]:t}"
if (( ${#shots} > 0 && ${#shots} < 3 )); then
  print "                (all three are needed: desktop-app, desktop-empty, desktop-fullscreen)"
fi
print ""
print "  Done. Refresh the page in Chrome (⌘R)."
print ""
