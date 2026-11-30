#!/usr/bin/env bash
# 영상 조립: 한 번 렌더링한 무음·무자막 원본(video_master.mp4)에 자막과 음향을 입혀 판별 MP4를 만든다.
# 영상 전체를 다시 렌더링하지 않는다. 음성만 바꾸려면 4)만 다시 실행한다.
#
#   tools/build-video.sh master   <프레임폴더> <release폴더>                 # 1) PNG 프레임 → video_master.mp4
#   tools/build-video.sh nonarr   <release폴더>                              # 2) 내레이션 없는 판
#   tools/build-video.sh narrated <release폴더> <내레이션.wav> <자막.ass> <출력.mp4>   # 3·4) 내레이션판(AI 또는 본인 음성)
#
# 공통: 1920×1080 · 30fps · H.264 yuv420p · AAC 48kHz · faststart(웹 스트리밍) · 음량 -16 LUFS
set -euo pipefail
HERE="$(cd "$(dirname "$0")" && pwd)"; FONTS="$HERE/../vendor/fonts/otf"
mode="$1"; shift

if [ "$mode" = master ]; then
  FR="$1"; REL="$2"; mkdir -p "$REL"
  n=$(ls "$FR"/f*.png | wc -l); [ "$n" -eq 6600 ] || { echo "프레임 수 $n (6600이어야 함)"; exit 1; }
  ffmpeg -hide_banner -loglevel error -y -framerate 30 -i "$FR/f%05d.png" -c:v libx264 -preset slow -crf 14 -pix_fmt yuv420p -r 30 -movflags +faststart "$REL/video_master.mp4"
  exit 0
fi

REL="$1"; M="$REL/video_master.mp4"; MUS="$REL/background_music.wav"; SFX="$REL/sound_effects.wav"
VF="subtitles=filename='%s':fontsdir='$FONTS'"
ENC=(-c:v libx264 -preset slow -crf 19 -pix_fmt yuv420p -r 30 -c:a aac -b:a 192k -ar 48000 -ac 2 -movflags +faststart -t 220)

if [ "$mode" = nonarr ]; then
  OUT="${2:-$REL/2026_교사가_학교의_일을_다시_설계하다_내레이션없음.mp4}"; ASS="${3:-$REL/subtitles_burn.ass}"
  ffmpeg -hide_banner -loglevel error -y -i "$M" -i "$MUS" -i "$SFX" \
    -filter_complex "[0:v]$(printf "$VF" "$ASS")[v];[1:a]volume=1.0[m];[2:a]volume=0.9[s];[m][s]amix=inputs=2:normalize=0,loudnorm=I=-16:TP=-1.5:LRA=11[a]" \
    -map "[v]" -map "[a]" "${ENC[@]}" "$OUT"
  echo "$OUT"; exit 0
fi

if [ "$mode" = narrated ]; then
  NAR="$2"; ASS="$3"; OUT="$4"
  # 내레이션 중심 혼합: 내레이션 > 효과음 > 음악
  #  - 음악: 목소리 대역(2.5kHz)을 3dB 비우고, 내레이션이 나올 때 크게 낮춘다(사이드체인 6:1)
  #  - 효과음: 내레이션과 겹칠 때만 가볍게 낮춘다(3:1) — 목소리를 가리지 않게
  ffmpeg -hide_banner -loglevel error -y -i "$M" -i "$NAR" -i "$MUS" -i "$SFX" \
    -filter_complex "[0:v]$(printf "$VF" "$ASS")[v];[1:a]asplit=3[n][sc][sc2];[2:a]volume=0.55,equalizer=f=2500:t=q:w=1:g=-3[m0];[m0][sc]sidechaincompress=threshold=0.02:ratio=6:attack=30:release=500[m];[3:a]volume=0.7[s0];[s0][sc2]sidechaincompress=threshold=0.03:ratio=3:attack=20:release=300[s];[n][m][s]amix=inputs=3:normalize=0,loudnorm=I=-16:TP=-1.5:LRA=11[a]" \
    -map "[v]" -map "[a]" "${ENC[@]}" "$OUT"
  echo "$OUT"; exit 0
fi
echo "알 수 없는 모드: $mode"; exit 1
