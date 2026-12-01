#!/usr/bin/env python3
"""문장별 자동 검증: 발음·반복·누락 (로컬 Whisper small, API 호출 없음)
사용: HF_HUB_DISABLE_XET=1 python3 tools/audio/verify_lines.py <subs.json> <문장 폴더> <출력 csv>
판정
- 일치율: 원문과 받아 적은 글을 공백·문장부호를 빼고 글자 단위로 비교(difflib)
- 반복 의심: 받아 적은 글이 원문보다 25% 이상 길거나, 음성 길이가 배정 시간을 넘음
- 누락 의심: 받아 적은 글이 원문보다 25% 이상 짧음
- 확인 필요: 일치율 0.90 미만(받아 적기 오류일 수도 있어 사람이 들어 확인)"""
import sys, json, re, csv, wave, subprocess, difflib, numpy as np
from faster_whisper import WhisperModel
SUBS, DIR, OUT = sys.argv[1:4]
subs = json.load(open(SUBS, encoding='utf-8'))
norm = lambda t: re.sub(r'[\s.,?!·“”"\'’]', '', t)
m = WhisperModel('small', device='cpu', compute_type='int8')
rows, bad = [], 0
for i, (a, b, text, *_) in enumerate(subs):
    p = f'{DIR}/line_{i + 1:02d}.wav'
    with wave.open(p) as w: dur = w.getnframes() / w.getframerate()
    x = np.frombuffer(subprocess.run(['ffmpeg', '-loglevel', 'error', '-i', p, '-ac', '1', '-ar', '16000', '-f', 'f32le', 'pipe:1'], capture_output=True, check=True).stdout, np.float32)
    segs, _ = m.transcribe(x, language='ko', beam_size=5, condition_on_previous_text=False)
    hyp = ''.join(s.text for s in segs).strip()
    r = difflib.SequenceMatcher(None, norm(text), norm(hyp)).ratio(); L = len(norm(hyp)) / max(1, len(norm(text)))
    flags = [f for f, c in [('반복 의심', L > 1.25 or dur > b - a), ('누락 의심', L < 0.75), ('확인 필요', r < 0.90)] if c]
    bad += bool(flags)
    rows.append([i + 1, f'{dur:.2f}', f'{b - a:.1f}', f'{r:.3f}', ' / '.join(flags) or '통과', text, hyp])
    print(f'{i + 1:02d} {r:.3f} {" / ".join(flags) or "통과":10s} {hyp if r < 1 else ""}', flush=True)
with open(OUT, 'w', newline='', encoding='utf-8-sig') as f:
    csv.writer(f).writerows([['문장', '음성 길이(초)', '배정(초)', '일치율', '판정', '원문', '받아 적은 글']] + rows)
print(f'{DIR}: {len(rows) - bad}/{len(rows)} 통과')
