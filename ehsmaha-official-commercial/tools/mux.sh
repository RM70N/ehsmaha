#!/usr/bin/env bash
# Mux silent renders + audio (+ burned Arabic subtitles for the main cut). Size-capped so every file stays <100MB (git-friendly).
set -euo pipefail; cd "$(dirname "$0")/.."; mkdir -p exports
mux(){ # video audio out cap [ass]
  local vf=(); [[ -n "${5:-}" ]] && vf=(-vf "subtitles=$5:fontsdir=public/fonts")
  ffmpeg -y -loglevel error -i "$1" -i "$2" "${vf[@]}" -map 0:v -map 1:a -c:v libx264 -crf 18 -maxrate "$4" -bufsize "$4" -preset medium -pix_fmt yuv420p -colorspace bt709 -color_primaries bt709 -color_trc bt709 \
    -af "alimiter=limit=0.88:level=false,loudnorm=I=-14:TP=-1.5:LRA=9,alimiter=limit=0.89:level=false" -ar 48000 -c:a aac -b:a 256k -movflags +faststart -t 60 "$3"; }
M=renders/master_silent.mp4; V=renders/vertical_silent.mp4; Q=renders/square_silent.mp4
case "${1:-all}" in master|all)
  mux $M audio/mix_with_vo.wav exports/ehsmaha-commercial-4k.mp4 12M audio/subs.ass
  mux $M audio/mix_with_vo.wav exports/ehsmaha-commercial-clean.mp4 12M
  mux $M audio/ehsmaha-sound-design.wav exports/ehsmaha-commercial-no-voiceover.mp4 12M;; esac
case "${1:-all}" in vertical|all) mux $V audio/mix_with_vo.wav exports/ehsmaha-commercial-vertical.mp4 10M;; esac
case "${1:-all}" in square|all) mux $Q audio/mix_with_vo.wav exports/ehsmaha-commercial-square.mp4 8M;; esac
