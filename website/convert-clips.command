#!/bin/zsh
# ─────────────────────────────────────────────────────────────
# convert-clips.command — turns your green-screen clips of Winnie
# into see-through videos the page can play.
#
#   IN:  assets/raw-clips/loaf.mp4   (any .mp4 / .mov / .m4v / .webm)
#   OUT: assets/clips/loaf.webm      (VP9 video with a transparent background)
#
# Name each raw clip after the pose it shows: loaf, groom, sleep, walk,
# blink, and sweater, sweater-sleep… for the costume look.
#
# How to run it:
#   • double-click this file in Finder, or
#   • in Terminal, inside the website folder:  ./convert-clips.command
# It converts every clip in raw-clips/, then updates the asset list.
#
# What it does to each clip:
#   1. finds the green: it samples the top-left corner of the first
#      frame, so any shade of green (or blue) screen works
#   2. chroma key: makes that color transparent, with a soft edge
#   3. despill: removes the green glow that leaks onto light fur
#   4. edge feather: pulls the edge in by 1 pixel and softens it,
#      so the fur blends into the desktop instead of looking cut out
#   5. crops to Winnie (plus a small margin), keeping his paws at the bottom
#   6. saves a small VP9 WebM with transparency, no sound
#
# Fine-tuning (optional), e.g.:  SIMILARITY=0.16 ./convert-clips.command
#   SIMILARITY  how much of the green is removed   (default 0.13;
#               higher = removes more, too high eats into his fur)
#   BLEND       how soft the key edge is           (default 0.07)
#   KEY_COLOR   force the screen color, e.g. 00ff00 (default: auto)
#   HEIGHT      frame height before cropping        (default 720)
#   ONLY        convert just one clip, e.g. ONLY=walk
# ─────────────────────────────────────────────────────────────

cd "${0:A:h}"                                   # the website folder (where this file lives)
# Look for ffmpeg where MacPorts (/opt/local) and Homebrew put it
export PATH="/opt/local/bin:/opt/homebrew/bin:/usr/local/bin:$PATH"
for d in /opt/local/libexec/ffmpeg*/bin(N); do PATH="$PATH:$d"; done
setopt null_glob nocase_glob

SIMILARITY=${SIMILARITY:-0.13}
BLEND=${BLEND:-0.07}
HEIGHT=${HEIGHT:-720}
MARGIN=12                                       # pixels kept around him after cropping

if ! command -v ffmpeg >/dev/null; then
  print "\n  ffmpeg isn't installed. Install MacPorts (macports.org), then in Terminal run:  sudo port install ffmpeg\n"
  exit 1
fi

mkdir -p assets/raw-clips assets/clips
raw=(assets/raw-clips/*.(mp4|mov|m4v|webm))
if (( ${#raw} == 0 )); then
  print "\n  No clips in assets/raw-clips/ yet. Add some (named loaf.mp4, walk.mp4…) and run this again.\n"
  exit 0
fi

for in in $raw; do
  name=${in:t:r:l}                              # "Loaf.MP4" → "loaf"
  [[ -n $ONLY && $name != ${ONLY:l} ]] && continue
  out="assets/clips/$name.webm"
  print "\n  ▸ $name"

  # 1. Find the screen color: average of a small patch near the top-left corner
  key=${KEY_COLOR:-$(ffmpeg -v error -i "$in" -vf "crop=24:24:6:6,scale=1:1" -frames:v 1 \
                      -f rawvideo -pix_fmt rgb24 - | xxd -p)}
  r=$((16#${key[1,2]})); g=$((16#${key[3,4]})); b=$((16#${key[5,6]}))
  spill=green; (( b > g )) && spill=blue
  print "    screen color #$key ($spill)"

  # The key + despill + feather steps, shared by both passes below
  keyer="scale=-2:${HEIGHT}:flags=lanczos,format=yuv444p,chromakey=0x${key}:${SIMILARITY}:${BLEND},format=rgba,despill=type=${spill}:mix=0.6:expand=0.1"

  # 2. Find the area Winnie uses over the whole clip (so every frame fits)
  box=$(ffmpeg -v info -i "$in" -vf "${keyer},alphaextract,cropdetect=limit=0.08:round=2:reset=0" \
          -f null - 2>&1 | grep -o 'crop=[0-9:]*' | tail -1)
  box=${box#crop=}
  if [[ -z $box ]]; then
    print "    ⚠ couldn't find Winnie in this clip (is the background a solid green?). Skipped."
    continue
  fi
  parts=(${(s/:/)box}); cw=$parts[1]; ch=$parts[2]; cx=$parts[3]; cy=$parts[4]
  fw=$(ffprobe -v error -select_streams v:0 -show_entries stream=width,height -of csv=p=0 "$in")
  sw=${fw%,*}; sh=${fw#*,}
  fullw=$(( (sw * HEIGHT / sh) / 2 * 2 ))     # frame width after scaling to HEIGHT
  # add a margin, keep it inside the frame, keep sizes even
  cx=$(( cx > MARGIN ? cx - MARGIN : 0 )); cy=$(( cy > MARGIN ? cy - MARGIN : 0 ))
  cw=$(( cw + 2 * MARGIN )); ch=$(( ch + 2 * MARGIN ))
  (( cx + cw > fullw )) && cw=$(( fullw - cx ))
  (( cy + ch > HEIGHT )) && ch=$(( HEIGHT - cy ))
  cw=$(( cw / 2 * 2 )); ch=$(( ch / 2 * 2 ))
  print "    crop ${cw}×${ch}"

  # 3. Key, despill, feather the edge (alpha shrinks 1px then softens), crop, encode
  ffmpeg -v error -y -i "$in" -an \
    -filter_complex "[0:v]${keyer},split[c][a];[a]alphaextract,erosion,gblur=sigma=0.8[m];[c][m]alphamerge,crop=${cw}:${ch}:${cx}:${cy},fps=30,format=yuva420p[v]" \
    -map "[v]" -c:v libvpx-vp9 -pix_fmt yuva420p -b:v 0 -crf 32 -row-mt 1 -deadline good -cpu-used 2 -auto-alt-ref 0 \
    "$out" && print "    ✓ saved $out ($(du -h "$out" | cut -f1 | tr -d ' '))"
done

print ""
./update-assets.command
