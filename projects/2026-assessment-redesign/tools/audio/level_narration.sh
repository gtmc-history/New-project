#!/usr/bin/env bash
# 내레이션 트랙 음량 맞춤: 통합 음량 -16 LUFS가 되도록 이득을 주고, 피크는 -1.5 dB에서 제한(두 화자에 같은 조건)
#   tools/audio/level_narration.sh <입력.wav> <출력.wav>
set -euo pipefail
I=$(ffmpeg -hide_banner -i "$1" -af ebur128 -f null - 2>&1 | awk '/Integrated loudness/{f=1} f&&/I:/{print $2; exit}')
ffmpeg -loglevel error -y -i "$1" -af "volume=$(python3 -c "print(-16-($I))")dB,alimiter=limit=0.84:attack=5:release=50:level=false" -ar 48000 -ac 2 -c:a pcm_s16le "$2"
echo "$2: $I LUFS → $(ffmpeg -hide_banner -i "$2" -af ebur128=peak=true -f null - 2>&1 | awk '/Integrated loudness/{f=1} f&&/I:/{i=$2} f&&/Peak:/{p=$2} END{print i" LUFS · peak "p" dBTP"}')"
