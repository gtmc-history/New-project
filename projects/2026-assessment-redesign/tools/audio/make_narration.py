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

def load_tts():
    """MeloTTS를 필요할 때만 불러온다(문장 파일이 모두 있으면 — 예: 외부 녹음 — 모델 없이 배치만 한다)"""
    # 한국어 이외 언어 모듈을 불러오지 않도록(일본어 사전 등 불필요한 다운로드 방지) 정리 모듈을 한국어 전용으로 바꾼다
    import types
    def _unused(*a, **k): raise RuntimeError('한국어 이외 언어는 사용하지 않음')
    for _m in ['chinese', 'japanese', 'english', 'chinese_mix', 'french', 'spanish',
               'chinese_bert', 'english_bert', 'spanish_bert', 'french_bert']:  # 한국어만 쓰므로 다른 언어 모듈은 빈 모듈로 대신한다
        _mod = types.ModuleType('melo.text.' + _m); _mod.get_bert_feature = _unused
        sys.modules['melo.text.' + _m] = _mod
    # 영어 발음 사전(cmudict)은 쓰지 않는다: 읽기용 표기에서 영문·숫자를 모두 한글로 바꾸므로 빈 사전으로 대신한다
    import nltk.corpus
    nltk.corpus.cmudict = types.SimpleNamespace(dict=lambda: {})
    import melo.text.cleaner as cleaner_mod  # noqa
    from melo.text import korean
    cleaner_mod.language_module_map = {'KR': korean}
    from melo.api import TTS
    return TTS

READ = [  # 화면·자막은 원문, 음성만 읽기용 표기
    (r'11월 28일', '십일월 이십팔일'), (r'642건', '육백사십이 건'), (r'515행', '오백십오 행'), (r'57개', '오십칠 개'),
    (r'\bAI\b', '에이아이'), (r'AI와', '에이아이와'), (r'AI의', '에이아이의'), (r'AI가', '에이아이가'),
]
def reading(s):
    for a, b in READ: s = re.sub(a, b, s)
    return s

subs = json.load(open(SUBS_JSON, encoding='utf-8'))  # [[start, end, text, opts], ...]
# 샘플 모드: 네 번째 인자 'sample:4,19,30,31' → 해당 문장만 합성해 0.9초 간격으로 이은 sample.wav를 만든다
SAMPLE = [int(x) for x in sys.argv[4].split(':', 1)[1].split(',')] if len(sys.argv) > 4 and sys.argv[4].startswith('sample:') else None
model = None
SR = 48000; TOTAL = 220.0
clips = []
for i, (a, b, text, *_) in enumerate(subs):
    if SAMPLE is not None and i not in SAMPLE: clips.append(None); continue
    p = os.path.join(OUT, f'line_{i + 1:02d}.wav')
    if not os.path.exists(p):
        if model is None: model = load_tts()(language='KR', device='cpu'); spk = model.hps.data.spk2id['KR']
        tmp = p + '.raw.wav'; model.tts_to_file(reading(text), spk, tmp, speed=0.97, quiet=True)
        # 48kHz로 변환 + 앞뒤 무음 정리(문장 사이 여백은 배치 단계에서 준다)
        subprocess.run(['ffmpeg', '-loglevel', 'error', '-y', '-i', tmp, '-af', 'silenceremove=start_periods=1:start_threshold=-50dB,areverse,silenceremove=start_periods=1:start_threshold=-50dB,areverse',
                        '-ar', str(SR), '-ac', '1', p], check=True); os.remove(tmp)
    with wave.open(p) as w: x = np.frombuffer(w.readframes(w.getnframes()), '<i2').astype(np.float32) / 32768
    clips.append(x); print(f'{i + 1:02d} {len(x) / SR:5.2f}s / slot {b - a:5.2f}s  {text}', flush=True)

if SAMPLE is not None:
    gap = np.zeros(int(SR * 0.9), np.float32); parts = []
    for i in SAMPLE: parts += [clips[i], gap]
    x = np.concatenate(parts); x = x / (np.max(np.abs(x)) or 1) * 0.85; st = np.stack([x, x], 1)
    with wave.open(os.path.join(OUT, 'sample.wav'), 'wb') as w: w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR); w.writeframes((st * 32767).astype('<i2').tobytes())
    print('sample.wav', round(len(x) / SR, 2), 's'); sys.exit(0)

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
