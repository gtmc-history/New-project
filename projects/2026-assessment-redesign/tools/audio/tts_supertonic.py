#!/usr/bin/env python3
"""Supertonic 3(로컬 CPU · 무료 · API 키 없음)로 문장별 음성 만들기 — tts_cloud.py와 같은 출력 형식
사용: python3 tools/audio/tts_supertonic.py <화자 M1~M5> <출력폴더> <subs.json> [sample:4,19,30,31 | all]
모델: Hugging Face Supertone/supertonic-3 (가중치 BigScience Open RAIL-M · SDK `pip install supertonic` MIT)
  SUPERTONIC_DIR(기본 /home/user/models/supertonic-3)에 내려받은 파일을 쓴다.
라이선스 조건: 공개할 때 AI 생성 음성임을 밝힐 것((e)항), 타인 사칭 금지((g)항).
"""
import sys, os, json, re, subprocess, wave
import numpy as np
from supertonic import TTS

VOICE, OUT, SUBS_JSON = sys.argv[1:4]
MODE = sys.argv[4] if len(sys.argv) > 4 else 'sample:4,19,30,31'
os.makedirs(OUT, exist_ok=True)
SR = 48000
# 숫자·약어 읽기는 Gemini 샘플과 같게(tts_cloud.py의 READ와 동일)
READ = [(r'11월 28일', '십일월 이십팔일'), (r'642건', '육백사십이 건'), (r'515행', '오백십오 행'), (r'57개', '오십칠 개'),
        (r'\bAI\b', '에이아이'), (r'AI와', '에이아이와'), (r'AI의', '에이아이의'), (r'AI가', '에이아이가')]
def reading(s):
    for a, b in READ: s = re.sub(a, b, s)
    return s

tts = TTS(model_dir=os.environ.get('SUPERTONIC_DIR', '/home/user/models/supertonic-3'), auto_download=False)
style = tts.get_voice_style(voice_name=VOICE)
subs = json.load(open(SUBS_JSON, encoding='utf-8'))
idx = list(range(len(subs))) if MODE == 'all' else [int(x) for x in MODE.split(':', 1)[1].split(',')]
clips = []
for i in idx:
    p = os.path.join(OUT, f'line_{i + 1:02d}.wav')
    if not os.path.exists(p):
        wav, _ = tts.synthesize(reading(subs[i][2]), voice_style=style, lang='ko')
        raw = np.clip(np.asarray(wav, np.float32).reshape(-1), -1, 1)
        subprocess.run(['ffmpeg', '-loglevel', 'error', '-y', '-f', 'f32le', '-ar', str(tts.sample_rate), '-ac', '1', '-i', 'pipe:0', '-af',
                        'silenceremove=start_periods=1:start_threshold=-50dB,areverse,silenceremove=start_periods=1:start_threshold=-50dB,areverse',
                        '-ar', str(SR), '-ac', '1', '-sample_fmt', 's16', p], input=raw.tobytes(), check=True)
    with wave.open(p) as w: x = np.frombuffer(w.readframes(w.getnframes()), '<i2').astype(np.float32) / 32768
    clips.append(x); print(f'{VOICE} {i + 1:02d} {len(x) / SR:5.2f}s / slot {subs[i][1] - subs[i][0]:5.2f}s  {subs[i][2]}', flush=True)

if MODE != 'all':
    gap = np.zeros(int(SR * 0.9), np.float32); x = np.concatenate([c for x_ in clips for c in (x_, gap)])
    x = x / (np.max(np.abs(x)) or 1) * 0.85; st = np.stack([x, x], 1)
    with wave.open(os.path.join(OUT, 'sample.wav'), 'wb') as w:
        w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR); w.writeframes((st * 32767).astype('<i2').tobytes())
    print('sample.wav', round(len(x) / SR, 2), 's')
