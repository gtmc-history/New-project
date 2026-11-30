#!/usr/bin/env python3
"""AI 내레이션판 자막 시간 만들기: 실제 음성 시작에 자막을 띄우고, 읽을 시간이 남도록 끝을 정한다.
- 시작 = 음성 시작
- 끝 = max(음성 끝 + 0.3초, 원래 자막 끝) — 단, 다음 문장 음성 시작 0.1초 전까지
원래 시간표(app/script.js)는 바꾸지 않는다(내레이션 없는 판·본인 녹음 기준표 유지).
사용: python subs_from_voice.py <subs.json> <narration_timing.json> <출력 json>
"""
import sys, json
subs = json.load(open(sys.argv[1], encoding='utf-8')); tm = json.load(open(sys.argv[2]))
out = []
for i, ((a, b, *_), (s, e)) in enumerate(zip(subs, tm)):
    nxt = tm[i + 1][0] - 0.1 if i + 1 < len(tm) else 219.5
    out.append([round(s, 2), round(min(max(e + 0.3, b), nxt), 2)])
json.dump(out, open(sys.argv[3], 'w'))
print('\n'.join(f'{i + 1:02d} {o[0]:7.2f}–{o[1]:7.2f}  (원래 {s[0]:7.2f}–{s[1]:7.2f})' for i, (o, s) in enumerate(zip(out, subs))))
