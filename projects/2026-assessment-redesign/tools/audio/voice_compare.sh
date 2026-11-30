#!/usr/bin/env bash
# 남성 화자 비교 샘플 한 번에 만들기 (Gemini TTS · Charon / Algieba / Sadaltager / Schedar / Orus)
#   tools/audio/voice_compare.sh            # 프로젝트 폴더(projects/2026-assessment-redesign)에서 실행
# 결과: media/voices/*.mp3(같은 음량 -18 LUFS) · release/voice_compare/(문장별 wav, 호출량) · voices.html(비교 청취 페이지)
# 영상·디자인은 건드리지 않는다. 전체 33문장 합성은 화자 선택 뒤에 따로 한다.
set -euo pipefail
cd "$(dirname "$0")/../.."
[ -n "${GEMINI_API_KEY:-}" ] || { echo "GEMINI_API_KEY 없음 — 환경 변수 등록 후 새 세션에서 실행"; exit 1; }
echo "GEMINI_API_KEY: 있음(값은 출력하지 않음)"

W=release/voice_compare; mkdir -p "$W" media/voices
node -e "import('./app/script.js').then(m=>console.log(JSON.stringify(m.SUBS)))" > "$W/subs.json"
MODEL=$(python3 tools/audio/gemini_models.py 2> "$W/models.txt") || { cat "$W/models.txt"; echo "쓸 수 있는 TTS 모델 없음"; exit 1; }
cat "$W/models.txt"; echo "선택 모델: $MODEL"; echo "$MODEL" > "$W/model.txt"
export GEMINI_TTS_MODEL="$MODEL"
VOICES="Charon Algieba Sadaltager Schedar Orus"

for V in $VOICES; do
  python3 tools/audio/tts_cloud.py gemini "$V" "$W/gemini_$V" "$W/subs.json" sample:4,19,30,31
done

# 같은 음량으로 맞춰 비교(기존 여성 샘플 포함)
# 통합 음량을 재서 -18 LUFS가 되도록 같은 방식으로 이득만 준다(압축·속도 변경 없음)
level() { # <입력> <출력>
  local I; I=$(ffmpeg -hide_banner -i "$1" -af ebur128 -f null - 2>&1 | awk '/Integrated loudness/{f=1} f&&/I:/{print $2; exit}')
  ffmpeg -loglevel error -y -i "$1" -af "volume=$(python3 -c "print(-18-($I))")dB" -ar 48000 -b:a 160k "$2"
  echo "$2: $I LUFS → -18 LUFS"
}
level release/ai_narration/AI내레이션_샘플.m4a media/voices/melotts_female.mp3
for V in $VOICES; do level "$W/gemini_$V/sample.wav" "media/voices/gemini_$V.mp3"; done
python3 tools/audio/make_voice_page.py "$W" voices.html
echo "완료: voices.html"
