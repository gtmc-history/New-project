#!/usr/bin/env python3
"""검토용 표 생성: 장면표 · 최종 내레이션 대본 · 문장별 시간 배분표(본인 녹음용) · AI판 실제 시각
사용: python3 tools/make-review-tables.py <subs.json> <narration_ai_timing.json> <출력.md>"""
import sys, json, re
subs = json.load(open(sys.argv[1], encoding='utf-8')); ai = json.load(open(sys.argv[2]))
SC = [('01', '교무실의 반복되는 일', 0, 30, '이미 있는 정보를 사람이 계속 다시 입력한다는 문제의식', 'scene01_0m22.0s.jpg'),
      ('02', '검토에서 예방으로', 30, 70, '오류를 담당자가 찾던 방식에서 제출자가 먼저 확인하는 방식으로(원본 95% → 수정 100%)', 'scene02_1m04.0s.jpg'),
      ('03', '점수에도 규칙이 있었다', 70, 100, 'AI가 학생을 다시 평가하는 것이 아니라 교사의 기준이 반영됐는지 확인(17점 발견)', 'scene03_1m28.0s.jpg'),
      ('04', '도구가 시스템이 되다', 100, 145, '도구가 연결돼 업무 흐름이 됨 · 운영 기록 642 · 515 · 57/57(2026.11.28. 기준)', 'scene04_2m12.0s.jpg'),
      ('05', '숫자는 프로그램이, 의미는 교사가', 145, 185, '집계는 프로그램, 해석과 개선은 교사 · 오류는 발견·수정·재검증 중', 'scene05_2m56.0s.jpg'),
      ('06', '다시, 교사의 일', 185, 220, '반복은 시스템에게, 판단은 교사에게 — 교사이기 때문에 코딩을 시작했다', 'scene06_3m28.0s.jpg')]
mm = lambda x: f'{int(x // 60)}:{x % 60:04.1f}'
READ = [('11월 28일', '십일월 이십팔일'), ('642건', '육백사십이 건'), ('515행', '오백십오 행'), ('57개', '오십칠 개'), ('AI', '에이아이')]  # make_narration.py와 같은 읽기 표기
def syl(s):
    for a, b in READ: s = s.replace(a, b)
    return len(re.findall(r'[가-힣]', s))
L = ['# 검토용 표 — 장면 · 대본 · 시간 배분', '', '자동 생성: `python3 tools/make-review-tables.py` (원래 시간표 `app/script.js`, AI판 실제 시각 `release/ai_narration/narration_ai_timing.json`)', '',
     '## 1. 장면별 시작·끝과 핵심 메시지', '', '| 장면 | 제목 | 시작 | 끝 | 길이 | 핵심 메시지 | 대표 프레임 |', '|---|---|---|---|---|---|---|']
for n, t, a, b, k, f in SC: L.append(f'| {n} | {t} | {mm(a)} | {mm(b)} | {b - a}초 | {k} | `scenes/{f}` |')
L += ['', '대표 프레임 6장을 모은 한 장: `scenes_contact_sheet.jpg`', '',
      '## 2. 최종 내레이션 대본과 문장별 시간 배분표', '',
      '- **배정 시작·끝**: 본인 녹음 기준(내레이션 없는 판·웹 본편 자막과 같은 시간표). 시작 시각에 말하기 시작해 끝 시각 안에 마치면 화면과 맞는다.',
      '- **권장 속도**: 배정 시간 안에 읽으려면 필요한 초당 음절 수. 보통 낭독은 초당 약 5~6음절이며 6.5를 넘으면 빠듯하다(숫자는 읽는 음절로 셈).',
      '- **AI판 실제**: AI 음성이 실제로 놓인 시각. 속도를 높이지 않고 앞뒤 무음을 써서 자리를 넓혔기 때문에 일부 문장이 늦게 시작·끝난다.',
      '- 비고 **화면 문구**: 자막에는 없고 화면에 큰 글자로 보이는 문장 — 녹음에는 포함.', '',
      '| # | 장면 | 문장 | 배정 시작 | 배정 끝 | 배정 길이 | 음절 | 권장 속도 | AI판 실제 | AI 길이 | 비고 |', '|---|---|---|---|---|---|---|---|---|---|---|']
for i, ((a, b, text, *o), (s, e)) in enumerate(zip(subs, ai)):
    sc = next(n for n, _, x, y, *_ in SC if x <= a < y); n = syl(text); d = b - a
    note = '**화면 문구**' if (o and o[0] and o[0].get('onScreen')) else ''
    if abs(s - a) > 0.3 or e > b + 0.3: note = (note + ' · ' if note else '') + f'AI판 시작 {s - a:+.1f}초 · 끝 {e - b:+.1f}초'
    L.append(f'| {i + 1} | {sc} | {text} | {mm(a)} | {mm(b)} | {d:.1f}초 | {n} | {n / d:.1f} | {mm(s)}–{mm(e)} | {e - s:.1f}초 | {note} |')
open(sys.argv[3], 'w', encoding='utf-8').write('\n'.join(L) + '\n'); print(sys.argv[3], len(subs), 'lines')
