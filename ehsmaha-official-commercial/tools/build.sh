#!/usr/bin/env bash
# Full export pipeline:  bash tools/build.sh [master|vertical|square|mux|all]
set -euo pipefail; cd "$(dirname "$0")/.."; mkdir -p renders exports
COMMON=(--codec=h264 --crf=15 --pixel-format=yuv420p --color-space=bt709 --concurrency=4 --log=error --muted)
render(){ npx remotion render src/index.jsx "$1" "renders/$2.mp4" "${COMMON[@]}"; }
mux(){ # $1 video  $2 audio  $3 out  [$4 ass]
  local vf=(); [[ -n "${4:-}" ]] && vf=(-vf "subtitles=$4:fontsdir=public/fonts")
  ffmpeg -y -loglevel error -i "$1" -i "$2" "${vf[@]}" -map 0:v -map 1:a -c:v libx264 -crf 16 -preset slow -pix_fmt yuv420p -colorspace bt709 -color_primaries bt709 -color_trc bt709 \
    -af "alimiter=limit=0.88:level=false,loudnorm=I=-14:TP=-1.5:LRA=9" -ar 48000 -c:a aac -b:a 256k -movflags +faststart -t 60 "$3"; }
case "${1:-all}" in master|all) render Master master_silent;; esac
case "${1:-all}" in vertical|all) render Vertical vertical_silent;; esac
case "${1:-all}" in square|all) render Square square_silent;; esac
case "${1:-all}" in mux|all)
  mux renders/master_silent.mp4 audio/mix_with_vo.wav exports/ehsmaha-commercial-4k.mp4 audio/subs.ass
  mux renders/master_silent.mp4 audio/mix_with_vo.wav exports/ehsmaha-commercial-clean.mp4
  mux renders/master_silent.mp4 audio/ehsmaha-sound-design.wav exports/ehsmaha-commercial-no-voiceover.mp4
  mux renders/vertical_silent.mp4 audio/mix_with_vo.wav exports/ehsmaha-commercial-vertical.mp4
  mux renders/square_silent.mp4 audio/mix_with_vo.wav exports/ehsmaha-commercial-square.mp4;; esac
