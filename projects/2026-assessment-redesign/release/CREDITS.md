# 출처와 이용 조건

## 영상·웹에 들어간 것
| 자산 | 출처 | 이용 조건 | 확인 |
|---|---|---|---|
| 화면 그래픽·문서·3D 장면 | 본 프로젝트 코드로 직접 생성(`app/`, `frames/`) | 제작자 소유 · 외부 이미지 없음 | — |
| 배경음악 | `tools/audio/make_music.py`로 직접 합성(사인파 배음 피아노·패드·박) | 제작자 소유 · 외부 샘플·음원 없음 | — |
| 효과음 | 같은 스크립트로 직접 합성 | 제작자 소유 | — |
| three.js r170 | npm `three@0.170.0` | MIT | 패키지 LICENSE (2026-11-30) |
| Pretendard | npm `pretendard@1.3.9` (Kil Hyung-jin) | SIL OFL 1.1 — `vendor/fonts/OFL-Pretendard.txt` | 패키지 LICENSE.txt (2026-11-30) |
| Noto Serif KR | npm `@fontsource/noto-serif-kr@5` (Google) | SIL OFL 1.1 — `vendor/fonts/OFL-NotoSerifKR.txt` | 패키지 LICENSE (2026-11-30) |
| 문서 속 수치 | 가상 데이터(재현 화면). 운영 기록 4개(642·515·57·57/57)만 2026.11.28. 조회 실제 집계값 | — | — |

## AI 내레이션(AI내레이션판에만 사용 · 임시 검토용)
| 자산 | 출처 | 이용 조건 | 확인 |
|---|---|---|---|
| MeloTTS 코드 | github.com/myshell-ai/MeloTTS | MIT | 저장소 LICENSE (2026-11-30) |
| MeloTTS-Korean 음성 모델(화자 KR 1종) | huggingface.co/myshell-ai/MeloTTS-Korean | MIT | 모델 카드 (2026-11-30) |
| kykim/bert-kor-base(한국어 문맥 특징) | huggingface.co/kykim/bert-kor-base · 원 저장소 github.com/kiyoungkim1/LMkor | Apache-2.0(원 저장소 README·LICENSE 기준, 모델 카드에는 표기 없음) | 2026-11-30 |
- 실제 사람의 목소리를 복제하지 않았다(모델에 든 기본 화자 KR 1종만 사용, 참조 음성 입력 없음).
- 공개하게 되면 영상 설명에 "내레이션: AI 합성 음성(MeloTTS-Korean, MIT)"을 표시한다. 영상 안 엔딩 표기는 아직 넣지 않았다(새 화면 요소는 체크포인트 5 승인 뒤).
- 내레이션 없는 판·웹 본편에는 AI 음성이 들어 있지 않다.

## AI 내레이션 남성판(확정: M2 · 2026-12-01 / M3는 비교용 보존)
| 항목 | 출처 | 라이선스 | 확인 |
|---|---|---|---|
| Supertonic 3 음성 모델(남성 프리셋 M2 · M3, 한국어) | huggingface.co/Supertone/supertonic-3 | BigScience Open RAIL-M | 모델 LICENSE (2026-11-30) |
| Supertonic Python SDK 1.3.1 | pypi.org/project/supertonic (Supertone Inc.) | MIT | 패키지 메타데이터 (2026-11-30) |

- 라이선스 조건: 공개할 때 AI가 만든 음성임을 밝힌다((e)항). 사칭·허위정보 등 금지 용도에 쓰지 않는다. 생성 음성에 대한 권리는 주장되지 않는다.
- 공개하게 되면 영상 설명에 "내레이션: AI 합성 음성(Supertonic 3)"을 표시한다.
- 로컬 CPU에서 합성했다. API 키·결제·외부 호출 없음.
