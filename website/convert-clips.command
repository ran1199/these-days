#!/bin/zsh
# ─────────────────────────────────────────────────────────────
# convert-clips.command — cuts Winnie out of your videos and saves
# see-through clips the page can play.
#
#   IN:  assets/raw-clips/loaf.mov   (any .mp4 / .mov / .m4v / .webm)
#   OUT: assets/clips/loaf.webm      (VP9 video with a transparent background)
#
# Name each raw clip after the pose it shows:
#   loaf (sitting, the main one) · stand · groom · sleep · walk · blink
#   costume, costume-sleep… for this week's outfit (the weekly reveal).
#
# How to run it:
#   • double-click this file in Finder, or
#   • in Terminal, inside the website folder:  ./convert-clips.command
# It converts every clip in raw-clips/, then updates the asset list.
#
# Two kinds of clips work, and it tells them apart by itself:
#   • GREEN SCREEN (e.g. AI clips): the green is keyed out, with despill
#     (removes green glow on light fur) and a slightly softened edge.
#   • REAL FOOTAGE (e.g. phone videos of Winnie at home): each frame is
#     cut out with Apple's Vision engine — the same one as "Copy Subject"
#     in Photos — after steadying the camera so he doesn't drift.
#     Nothing leaves this Mac.
# Then for both:
#   • the edge is tidied and softened
#   • it's cropped to Winnie (plus a small margin), paws at the bottom
#   • looping clips play forward then backward, so the loop never jumps
#   • saved as a small VP9 WebM with transparency, no sound
#
# Fine-tuning (optional), e.g.:  SIMILARITY=0.16 ./convert-clips.command
#   SIMILARITY  green screen: how much green is removed (default 0.13;
#               higher = removes more, too high eats into his fur)
#   BLEND       green screen: how soft the key edge is  (default 0.07)
#   KEY_COLOR   force the screen color, e.g. 00ff00     (default: auto)
#   SIZE        frame's short side before cropping, in pixels (default 720)
#   ONLY        convert just one clip, e.g. ONLY=loaf
# ─────────────────────────────────────────────────────────────

# ---------- Per-clip settings (edit these) ----------
# Skip the first seconds of a clip (e.g. while he walks into the shot)
typeset -A START=( stand 1.2 )
# Clips that keep their loop as filmed (they play once, or must keep moving forward)
NO_LOOP_FIX=(blink costume-blink walk costume-walk)

cd "${0:A:h}"                                   # the website folder (where this file lives)
# Look for ffmpeg where MacPorts (/opt/local) and Homebrew put it
export PATH="/opt/local/bin:/opt/homebrew/bin:/usr/local/bin:$PATH"
for d in /opt/local/libexec/ffmpeg*/bin(N); do PATH="$PATH:$d"; done
setopt null_glob nocase_glob

SIMILARITY=${SIMILARITY:-0.13}
BLEND=${BLEND:-0.07}
SIZE=${SIZE:-720}
MARGIN=12                                       # pixels kept around him after cropping…
BOTTOM=3                                        # …except under his paws, so he stands right on the floor
FPS=30

if ! command -v ffmpeg >/dev/null; then
  print "\n  ffmpeg isn't installed. Install MacPorts (macports.org), then in Terminal run:  sudo port install ffmpeg\n"
  exit 1
fi

mkdir -p assets/raw-clips assets/clips
raw=(assets/raw-clips/*.(mp4|mov|m4v|webm))
if (( ${#raw} == 0 )); then
  print "\n  No clips in assets/raw-clips/ yet. Add some (named loaf.mov, walk.mp4…) and run this again.\n"
  exit 0
fi

# Scale so the frame's SHORT side is $SIZE pixels (works for portrait phone videos and landscape clips)
scaler="scale='if(gt(iw,ih),-2,${SIZE})':'if(gt(iw,ih),${SIZE},-2)':flags=lanczos"

for in in $raw; do
  name=${in:t:r:l}                              # "Loaf.MOV" → "loaf"
  [[ -n $ONLY && $name != ${ONLY:l} ]] && continue
  out="assets/clips/$name.webm"
  start=${START[$name]:-0}
  print "\n  ▸ $name"

  tmp=$(mktemp -d)                              # a scratch folder for this clip's frames
  mkdir -p "$tmp/f" "$tmp/m"                    # f = color frames, m = masks (white = Winnie)

  # 1. Look at the top-left corner of the first frame: green or blue screen, or a real room?
  key=${KEY_COLOR:-$(ffmpeg -v error -ss $start -i "$in" -an -vf "crop=24:24:6:6,scale=1:1" -frames:v 1 \
                      -f rawvideo -pix_fmt rgb24 - | xxd -p)}
  r=$((16#${key[1,2]})); g=$((16#${key[3,4]})); b=$((16#${key[5,6]}))
  if (( g > r + 40 && g > b + 40 )); then screen=green
  elif (( b > r + 40 && b > g + 40 )); then screen=blue
  else screen=none; fi

  if [[ $screen != none ]]; then
    # 2a. GREEN/BLUE SCREEN: key out the color, remove the glow, pull the edge in 1px
    print "    green screen (#$key)"
    ffmpeg -v error -y -ss $start -i "$in" -an -filter_complex \
      "[0:v]fps=${FPS},${scaler},format=yuv444p,chromakey=0x${key}:${SIMILARITY}:${BLEND},format=rgba,despill=type=${screen}:mix=0.6:expand=0.1,split[c][a];[c]format=rgb24[cc];[a]alphaextract,erosion[aa]" \
      -map "[cc]" "$tmp/f/%04d.png" -map "[aa]" "$tmp/m/%04d.png"
    edge="gblur=sigma=0.7"                                   # soften the keyed edge a little
  else
    # 2b. REAL FOOTAGE: steady the camera (keeps the floor still), then cut him out of every frame
    print "    real footage: steadying the camera…"
    ffmpeg -v error -y -ss $start -i "$in" -an -vf "vidstabdetect=tripod=1:shakiness=6:accuracy=15:result=$tmp/motion.trf" -f null -
    ffmpeg -v error -y -ss $start -i "$in" -an \
      -vf "fps=${FPS},vidstabtransform=tripod=1:input=$tmp/motion.trf:optzoom=0:crop=black:interpol=bicubic,${scaler}" \
      "$tmp/f/%04d.png"
    print "    finding Winnie in each frame…"
    print "    $(osascript -l JavaScript tools/cutout-frames.js "$tmp/f" "$tmp/m")"

    # Sharper second pass. In the whole frame Winnie is fairly small, so the cutout
    # is coarse and can pick up things right behind him (e.g. an object above his head).
    # So: find roughly where he is, crop that area from the FULL-resolution video,
    # and cut him out again — now he fills the picture and the edge follows his fur.
    rough=$(ffmpeg -v info -framerate $FPS -i "$tmp/m/%04d.png" \
              -vf "format=gray,lut=y=gt(val\,40)*255,cropdetect=limit=0.003:round=2:reset=0" \
              -f null - 2>&1 | grep -o 'crop=[0-9:]*' | tail -1)
    if [[ -n $rough ]]; then
      r=(${(s/:/)${rough#crop=}}); rw=$r[1]; rh=$r[2]; rx=$r[3]; ry=$r[4]
      sdims=$(ffprobe -v error -show_entries stream=width,height -of csv=p=0 "$tmp/f/0001.png")
      sw=${sdims%,*}; sh=${sdims#*,}
      pad=30                                     # room around him, so nothing gets clipped
      rx=$(( rx > pad ? rx - pad : 0 )); ry=$(( ry > pad ? ry - pad : 0 ))
      rw=$(( rw + 2 * pad )); rh=$(( rh + 2 * pad ))
      (( rx + rw > sw )) && rw=$(( sw - rx )); (( ry + rh > sh )) && rh=$(( sh - ry ))
      rw=$(( rw / 2 * 2 )); rh=$(( rh / 2 * 2 ))
      # the same area in the full-size video
      vd=(${(s:,:)$(ffprobe -v error -select_streams v:0 -show_entries stream=width,height -of csv=p=0 "$in")})
      vshort=$(( vd[1] < vd[2] ? vd[1] : vd[2] ))
      k=$(( vshort / (1.0 * (sw < sh ? sw : sh)) ))
      typeset -i X=$(( rx * k )) Y=$(( ry * k )) W=$(( rw * k / 2 )) H=$(( rh * k / 2 ))
      W=$(( W * 2 )); H=$(( H * 2 ))
      print "    sharper cutout around Winnie…"
      mkdir -p "$tmp/cf" "$tmp/cm"
      ffmpeg -v error -y -ss $start -i "$in" -an \
        -vf "fps=${FPS},vidstabtransform=tripod=1:input=$tmp/motion.trf:optzoom=0:crop=black:interpol=bicubic,crop=${W}:${H}:${X}:${Y}" \
        "$tmp/cf/%04d.png"
      osascript -l JavaScript tools/cutout-frames.js "$tmp/cf" "$tmp/cm" >/dev/null
      # back to the shared size (so every clip keeps the same scale), replacing the first pass
      rm -f "${tmp:?}"/f/*.png "${tmp:?}"/m/*.png
      ffmpeg -v error -y -i "$tmp/cf/%04d.png" -vf "scale=${rw}:${rh}:flags=lanczos" "$tmp/f/%04d.png"
      ffmpeg -v error -y -i "$tmp/cm/%04d.png" -vf "format=gray,scale=${rw}:${rh}:flags=bicubic" "$tmp/m/%04d.png"
    fi
    edge="lut=y=clip((val-128)*2\\,0\\,255),gblur=sigma=0.8"   # tighten the edge (drops room-colored fringe), then soften
  fi

  frames=($tmp/f/*.png); count=${#frames}
  if (( count < 10 )); then
    print "    ⚠ couldn't read this clip. Skipped."; rm -rf "${tmp:?}"; continue
  fi

  # 3. Find the area Winnie uses over the whole clip (every pixel that is part of him, even the tail tip)
  box=$(ffmpeg -v info -framerate $FPS -i "$tmp/m/%04d.png" \
          -vf "format=gray,lut=y=gt(val\,40)*255,cropdetect=limit=0.003:round=2:reset=0" \
          -f null - 2>&1 | grep -o 'crop=[0-9:]*' | tail -1)
  box=${box#crop=}
  if [[ -z $box ]]; then
    print "    ⚠ couldn't find Winnie in this clip. Skipped."; rm -rf "${tmp:?}"; continue
  fi
  parts=(${(s/:/)box}); cw=$parts[1]; ch=$parts[2]; cx=$parts[3]; cy=$parts[4]
  dims=$(ffprobe -v error -show_entries stream=width,height -of csv=p=0 "$frames[1]")
  fw=${dims%,*}; fh=${dims#*,}
  # add a margin, keep it inside the frame, keep sizes even
  left=$(( cx > MARGIN ? MARGIN : cx )); top=$(( cy > MARGIN ? MARGIN : cy ))
  cx=$(( cx - left )); cy=$(( cy - top ))
  cw=$(( cw + left + MARGIN )); ch=$(( ch + top + BOTTOM ))
  (( cx + cw > fw )) && cw=$(( fw - cx ))
  (( cy + ch > fh )) && ch=$(( fh - cy ))
  cw=$(( cw / 2 * 2 )); ch=$(( ch / 2 * 2 ))

  # 4. Seamless loop: play forward, then backward back to the start ("ping-pong").
  #    A real cat's small movements (tail, head, breathing) look natural both ways,
  #    and the loop never jumps or shows a double image.
  if (( ${NO_LOOP_FIX[(Ie)$name]} )); then
    loop=""
  else
    loop=",split[fw][bw];[bw]reverse,trim=start_frame=1:end_frame=$(( count - 1 )),setpts=PTS-STARTPTS[back];[fw][back]concat=n=2:v=1"
  fi

  # 5. Combine color + mask (edge tidied and softened), crop, loop, encode
  ffmpeg -v error -y -framerate $FPS -i "$tmp/f/%04d.png" -framerate $FPS -i "$tmp/m/%04d.png" -filter_complex \
    "[1:v]format=gray,${edge}[m];[0:v]format=rgba[c];[c][m]alphamerge,crop=${cw}:${ch}:${cx}:${cy}${loop},format=yuva420p[v]" \
    -map "[v]" -c:v libvpx-vp9 -pix_fmt yuva420p -b:v 0 -crf 30 -row-mt 1 -deadline good -cpu-used 2 -auto-alt-ref 0 \
    "$out" && print "    ✓ saved $out (${cw}×${ch}, $(du -h "$out" | cut -f1 | tr -d ' '))"

  rm -rf "${tmp:?}"                             # remove the scratch frames
done

print ""
./update-assets.command
