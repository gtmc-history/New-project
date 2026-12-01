# 「2026, 교사가 학교의 일을 다시 설계하다」 영상 배포 묶음

## 들어 있는 것
| 파일 | 내용 |
|---|---|
| `2026_교사가_학교의_일을_다시_설계하다_내레이션없음.mp4` | 완성 영상(자막 · 배경음악 · 효과음, 음성 없음) |
| `2026_교사가_학교의_일을_다시_설계하다_AI내레이션_남성M2.mp4` | **AI 내레이션 확정판**(Supertonic 3 남성 화자 M2 · 1080p · 2026-12-01 사용자 확정) |
| `ai_narration_M2/` | 확정판 개별 트랙: `narration_M2.flac`(음성만, 220초) · `lines/`(문장별) · `subtitles_M2.srt`/`subtitles_M2_burn.ass` · `narration_timing.json` · `verify_lines.csv`(자동 검증표) |
| `2026_교사가_학교의_일을_다시_설계하다_AI내레이션_남성M3.mp4` · `ai_narration_M3/` | 비교용 보존(Supertonic 3 M3, 채택 안 함) |
| `2026_교사가_학교의_일을_다시_설계하다_AI내레이션.mp4` | 비교용 보존(MeloTTS-Korean 여성 화자, 채택 안 함 · SCENE 04 음성 지연 있음) |
| `ai_narration/` | AI판 개별 트랙: `narration_ai.flac`(음성만, 220초) · `AI내레이션_샘플.m4a`(문장 3유형 샘플) · `subtitles_ai.srt`/`subtitles_ai_burn.ass`(AI 음성에 맞춘 자막) · `narration_ai_timing.json`(문장별 실제 시각) |
| `scenes/`, `scenes_contact_sheet.jpg` | 장면 6개 대표 프레임(개별 1280×720)과 한 장 모음 |
| `REVIEW_TABLES.md` | 장면별 시작·끝·핵심 메시지 · 최종 대본 · 문장별 시간 배분표(본인 녹음용)와 AI판 실제 시각 |
| `video_master.mp4` | 자막·음향 없는 영상 원본(1920×1080, 30fps, 220초, 6,600프레임) |
| `background_music.flac`, `sound_effects.flac` | 배경음악·효과음 개별 음원(48kHz 스테레오, 직접 합성) |
| `sound_effects_cues.txt` | 효과음이 들어간 시각 |
| `subtitles.srt` | 자막(배포·업로드용) |
| `subtitles_burn.ass` | 영상에 입히는 자막 스타일(Pretendard, 40px, 어두운 상자) |
| `../NARRATION.md` | 녹음용 대본과 문장별 시작·끝 시각 |
| `thumbnail.jpg`, `og-image.jpg` | 썸네일(1280×720) · 링크 미리보기 이미지(1200×630) |
| `CREDITS.md` | 음원·글꼴·라이브러리 출처와 이용 조건 |

## 본인 목소리로 바꾸는 방법(영상 다시 렌더링 없음)
1. **녹음**: `NARRATION.md`의 표 순서대로 읽는다. 문장마다 한 파일로 녹음해도 되고, 전체를 한 파일로 녹음해도 된다.
2. **맞추기**: 각 문장의 시작이 표의 시작 시각에 오도록 편집해 220초짜리 한 파일(`narration_teacher.wav`, 48kHz)로 만든다. 문장이 표의 끝 시각보다 길어지면 3)으로 시간표를 고친다.
3. **자막 시간 고치기**(필요할 때만): `app/script.js`의 해당 문장 `[시작, 끝, …]` 두 숫자를 실제 녹음에 맞게 바꾼 뒤
   ```bash
   node tools/make-narration.mjs          # NARRATION.md 갱신
   node tools/make-subs.mjs release       # subtitles.srt / subtitles_burn.ass 갱신
   ```
   화면 연출은 바뀌지 않는다. 한 문장이 장면 안의 핵심 화면(예: 95%, 17, 642)보다 크게 늦어질 때만 장면 시간을 손본다.
4. **출력**:
   ```bash
   tools/build-video.sh narrated release narration_teacher.wav release/subtitles_burn.ass "release/2026_교사가_학교의_일을_다시_설계하다_본인내레이션.mp4"
   ```
   `video_master.mp4`에 자막과 음향만 입히므로 몇 분 안에 끝난다(내레이션이 나오는 동안 음악은 자동으로 낮아진다).
5. **웹 본편에도 쓰기**: 같은 파일을 `app/audio/narration.mp3`로 변환해 두고 `app/script.js`의 `NARRATION_FILE`을 `'audio/narration.mp3'`로 바꾸면, 웹 본편도 그 음성을 재생 시계로 써서 화면·자막과 맞춘다.

## 외부에서 만든 음성 파일을 가져올 때(본인 녹음 · 다른 TTS 공통)
| 항목 | 규격 |
|---|---|
| 형식 | WAV(PCM 16 또는 24비트) 권장, FLAC·M4A도 가능 — 압축 손실이 적은 것 |
| 표본화 | 48kHz(44.1kHz도 가능: 조립 때 48kHz로 바뀜) |
| 채널 | 모노 또는 스테레오(같은 소리) |
| 길이 | 한 파일 220.0초(3:40) — 0초에서 시작, 문장 위치는 `REVIEW_TABLES.md`의 배정 시작 시각 |
| 음량 | 문장 최고점 -3 dBFS 안팎, 잡음 바닥 -55 dBFS 이하. 음악·효과음은 넣지 않은 음성만 |
| 처리 | 속도 변경·음 높이 변경·과한 압축을 하지 않는다. 문장 사이는 무음 |

문장별 파일만 있으면: 앞뒤 무음을 잘라 48kHz·모노·16비트 WAV로 바꾸고(`ffmpeg -i 원본 -af silenceremove=start_periods=1:start_threshold=-50dB,areverse,silenceremove=start_periods=1:start_threshold=-50dB,areverse -ar 48000 -ac 1 -sample_fmt s16 line_01.wav`) 파일 이름을 `line_01.wav`…`line_33.wav`(표의 # 순서)로 맞춰 한 폴더에 두고 `tools/audio/make_narration.py`의 배치 단계만 쓰면 된다(그 폴더에 같은 이름의 파일이 있으면 합성을 건너뛰고 그 파일을 쓴다). 그다음
```bash
python3 tools/audio/subs_from_voice.py <subs.json> <폴더>/narration_timing.json <폴더>/subs_timing.json   # 자막을 음성 시각에 맞춤
node tools/make-subs.mjs <폴더>/subs <폴더>/subs_timing.json
tools/build-video.sh narrated <release 작업폴더> <폴더>/narration_ai.wav <폴더>/subs/subtitles_burn.ass "<출력.mp4>"
```
`<subs.json>`은 `app/script.js`의 SUBS를 JSON으로 내보낸 것이다(`node -e "import('./app/script.js').then(m=>console.log(JSON.stringify(m.SUBS)))" > subs.json`). 음악·효과음 WAV는 `background_music.flac`·`sound_effects.flac`을 WAV로 바꿔 같은 작업폴더에 둔다.

## 처음부터 다시 만들 때
```bash
node tools/render-master.mjs /경로/frames 0 6600         # 시간 고정 프레임(여러 갈래로 나눠 동시에 돌려도 됨)
tools/build-video.sh master /경로/frames release          # video_master.mp4
python3 tools/audio/make_music.py release                  # 배경음악·효과음
node tools/make-subs.mjs release                           # 자막
tools/build-video.sh nonarr release                        # 내레이션 없는 판
```
