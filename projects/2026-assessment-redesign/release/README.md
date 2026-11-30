# 「2026, 교사가 학교의 일을 다시 설계하다」 영상 배포 묶음

## 들어 있는 것
| 파일 | 내용 |
|---|---|
| `2026_교사가_학교의_일을_다시_설계하다_내레이션없음.mp4` | 완성 영상(자막 · 배경음악 · 효과음, 음성 없음) |
| `2026_교사가_학교의_일을_다시_설계하다_AI내레이션.mp4` | AI 내레이션판 — **아직 만들지 않음**(PROJECT_LOG 14장) |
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

## 처음부터 다시 만들 때
```bash
node tools/render-master.mjs /경로/frames 0 6600         # 시간 고정 프레임(여러 갈래로 나눠 동시에 돌려도 됨)
tools/build-video.sh master /경로/frames release          # video_master.mp4
python3 tools/audio/make_music.py release                  # 배경음악·효과음
node tools/make-subs.mjs release                           # 자막
tools/build-video.sh nonarr release                        # 내레이션 없는 판
```
