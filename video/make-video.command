#!/bin/zsh
# ─────────────────────────────────────────────────────────────
# make-video.command — makes the These Days case-study video
#
# Double-click it in Finder (or run ./make-video.command in Terminal).
# It takes about 4 minutes and needs nothing installed beyond what's
# already on this Mac (Google Chrome, ffmpeg, the "Zoe (Premium)" voice).
#
#   1. the voiceover: voice/narration.wav if it's there (cut into parts),
#      otherwise script.js read aloud by the Mac's voice → build/voice/
#   2. plays the video stage in an invisible Chrome window and records it
#   3. puts picture + voice together               → output/
#        "These Days – case study.mp4"  (subtitles already in the picture)
#        "These Days – case study.srt"  (subtitles as a separate file)
#
# To change the words: edit script.js, then run this again.
# ─────────────────────────────────────────────────────────────
set -e
cd "${0:A:h}"                       # this folder (video/)
PORT=8766

echo "1/3  Voiceover"
# A recorded voiceover (AI voice or your own) in voice/narration.* is used if there is one;
# otherwise the Mac's built-in voice reads script.js.
narration=( voice/narration.(wav|mp3|m4a|aiff)(N) )
if (( ${#narration} )); then
  echo "     using ${narration[1]}"
  node tools/split-voice.js "${narration[1]}"
else
  node tools/make-voice.js
fi

# A tiny local web server for the stage page (only reachable from this Mac)
started_server=0
if ! curl -s -o /dev/null "http://localhost:$PORT/video/stage.html"; then
  python3 -m http.server $PORT --bind 127.0.0.1 --directory .. >/dev/null 2>&1 &
  server_pid=$!
  started_server=1
  sleep 1
fi

echo "2/3  Recording (about 3 minutes, nothing will appear on screen)"
node tools/record.js "http://localhost:$PORT/video/stage.html" build/recording

[ $started_server = 1 ] && kill $server_pid

echo "3/3  Putting picture and voice together"
node tools/assemble.js build/recording "output/These Days – case study"

open output
echo "Done."
