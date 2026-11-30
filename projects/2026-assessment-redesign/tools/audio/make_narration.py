#!/usr/bin/env python3
"""AI 내레이션 생성·배치 (MeloTTS-Korean, MIT · 사용자 목소리 복제 없음)

1) app/script.js의 문장 33개를 문장별로 합성한다(속도 조절·압축 없음).
2) 각 문장을 원래 시작 시각에 놓고, 길면 뒤의 무음 → 앞의 무음 순서로 자리를 넓힌다.
3) 결과: narration_ai.wav(48kHz 스테레오, 220초) · narration_timing.json(문장별 실제 시작·끝)
사용: python make_narration.py <MeloTTS 소스 폴더> <출력폴더> <문장 JSON(SUBS)>
"""
import sys, os, json, re, wave, subprocess
import numpy as np
MELO, OUT, SUBS_JSON = sys.argv[1:4]
sys.path.insert(0, MELO)
os.makedirs(OUT, exist_ok=True)

# 한국어 이외 언어 모듈을 불러오지 않도록(일본어 사전 등 불필요한 다운로드 방지) 정리 모듈을 한국어 전용으로 바꾼다
import melo.text.cleaner as cleaner_mod  # noqa
from melo.text import korean
cleaner_mod.language_module_map = {'KR': korean}
from melo.api import TTS

READ = [  # 화면·자막은 원문, 음성만 읽기용 표기
    (r'11월 28일', '십일월 이십팔일'), (r'642건', '육백사십이 건'), (r'515행', '오백십오 행'), (r'57개', '오십칠 개'),
    (r'\bAI\b', '에이아이'), (r'AI와', '에이아이와'), (r'AI의', '에이아이의'), (r'AI가', '에이아이가'),
]
def reading(s):
    for a, b in READ: s = re.sub(a, b, s)
    return s

subs = json.load(open(SUBS_JSON, encoding='utf-8'))  # [[start, end, text, opts], ...]
model = TTS(language='KR', device='cpu'); spk = model.hps.data.spk2id['KR']; SR_IN = model.hps.data.sampling_rate
SR = 48000; TOTAL = 220.0
clips = []
for i, (a, b, text, *_) in enumerate(subs):
    p = os.path.join(OUT, f'line_{i + 1:02d}.wav')
    if not os.path.exists(p):
        tmp = p + '.raw.wav'; model.tts_to_file(reading(text), spk, tmp, speed=0.97, quiet=True)
        # 48kHz로 변환 + 앞뒤 무음 정리(문장 사이 여백은 배치 단계에서 준다)
        subprocess.run(['ffmpeg', '-loglevel', 'error', '-y', '-i', tmp, '-af', 'silenceremove=start_periods=1:start_threshold=-50dB,areverse,silenceremove=start_periods=1:start_threshold=-50dB,areverse',
                        '-ar', str(SR), '-ac', '1', p], check=True); os.remove(tmp)
    with wave.open(p) as w: x = np.frombuffer(w.readframes(w.getnframes()), '<i2').astype(np.float32) / 32768
    clips.append(x); print(f'{i + 1:02d} {len(x) / SR:5.2f}s / slot {b - a:5.2f}s  {text}', flush=True)

# 배치: 원래 시작 시각을 지키되, 길면 뒤 무음(다음 문장 0.35초 전까지) → 앞 무음(이전 문장 끝 0.35초 뒤까지)을 쓴다
GAP = 0.35; MIN_PAUSE = {  # 사용자 지정: 마지막 두 핵심 문장 앞뒤 여백
    '저는 개발자가 되기 위해 코딩을 시작한 것이 아닙니다.': 0.9, '교사이기 때문에 코딩을 시작했습니다.': 0.9 }
timing = []; prev_end = 0.0
for i, (a, b, text, *_) in enumerate(subs):
    d = len(clips[i]) / SR
    nxt = subs[i + 1][0] if i + 1 < len(subs) else TOTAL - 3.0
    pre = MIN_PAUSE.get(text, GAP)
    start = max(a, prev_end + pre)
    if start + d > nxt - GAP:                       # 뒤 무음이 모자라면 앞으로 당긴다
        start = max(prev_end + pre, nxt - GAP - d)
    end = start + d
    timing.append([round(start, 2), round(end, 2)]); prev_end = end + (MIN_PAUSE.get(text, 0) - GAP if text in MIN_PAUSE else 0)

N = int(SR * TOTAL); mono = np.zeros(N, np.float32)
for (s, e), x in zip(timing, clips):
    i = int(s * SR); mono[i:i + len(x)] += x[:max(0, min(len(x), N - i))]
peak = np.max(np.abs(mono)) or 1; mono = mono / peak * 0.85
st = np.stack([mono, mono], 1); pcm = (np.clip(st, -1, 1) * 32767).astype('<i2')
with wave.open(os.path.join(OUT, 'narration_ai.wav'), 'wb') as w: w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR); w.writeframes(pcm.tobytes())
json.dump(timing, open(os.path.join(OUT, 'narration_timing.json'), 'w'))
over = [(i + 1, subs[i][2][:20], round(timing[i][0] - subs[i][0], 2), round(timing[i][1] - subs[i][1], 2)) for i in range(len(subs)) if abs(timing[i][0] - subs[i][0]) > 0.05 or timing[i][1] > subs[i][1] + 0.05]
print('moved/extended lines:', over)
