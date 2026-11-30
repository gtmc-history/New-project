#!/usr/bin/env python3
"""클라우드 TTS로 문장별 음성 만들기 (남성 화자 비교 · 전체 적용 공용)

문장별로 합성해 앞뒤 무음을 자르고 48kHz·모노·16비트 line_XX.wav로 저장한다.
이 파일 이름은 make_narration.py의 배치 단계가 그대로 읽는다(모델 없이 배치만 실행).

사용:
  python3 tools/audio/tts_cloud.py <제공자> <화자> <출력폴더> <subs.json> [sample:4,19,30,31 | all]
    제공자: gemini | azure | openai
    예: python3 tools/audio/tts_cloud.py gemini Charon /home/user/render/voice/gemini_Charon subs.json sample:4,19,30,31
  sample 모드는 고른 문장을 0.9초 간격으로 이은 sample.wav도 만든다(기존 23초 샘플과 같은 구성).

인증: 키는 대화나 코드에 적지 않는다. 환경 설정의 네트워크 비밀(요청 헤더 자동 추가) 또는 환경 변수로 둔다.
  gemini  GEMINI_API_KEY        (호스트 generativelanguage.googleapis.com) · 모델 GEMINI_TTS_MODEL(기본 gemini-2.5-flash-preview-tts)
  azure   AZURE_SPEECH_KEY, AZURE_SPEECH_REGION(예: koreacentral)  (호스트 <region>.tts.speech.microsoft.com)
  openai  OPENAI_API_KEY        (호스트 api.openai.com) · 모델 OPENAI_TTS_MODEL(기본 gpt-4o-mini-tts)
"""
import sys, os, json, re, base64, subprocess, urllib.request, wave
import numpy as np

PROV, VOICE, OUT, SUBS_JSON = sys.argv[1:5]
MODE = sys.argv[5] if len(sys.argv) > 5 else 'sample:4,19,30,31'
os.makedirs(OUT, exist_ok=True)
SR = 48000

# 연출 지시(사용자 지정 방향): 화면·자막 원문은 그대로, 음성 쪽에만 쓴다
STYLE = ('30~40대 한국인 남성 현직 교사가 동료 교사들에게 자신의 경험을 차분하게 이야기하듯 읽는다. '
         '신뢰감 있는 중저음, 자연스러운 한국어 억양. 광고 성우처럼 과장하지 않고, 뉴스 앵커처럼 딱딱하지 않으며, '
         '지나치게 감성적이지 않게. 숫자와 용어는 또박또박.')
STYLE_EN = ('Read the Korean transcript below aloud. Speak only the transcript, exactly once; never read these notes and never repeat the transcript.\n'
            "### DIRECTOR'S NOTES\n"
            'Speaker: a Korean male schoolteacher in his 30s-40s, calmly telling fellow teachers about his own experience.\n'
            'Voice: trustworthy, warm mid-low pitch, natural Korean intonation.\n'
            'Avoid: exaggerated commercial voice-actor delivery, stiff news-anchor delivery, overly sentimental tone.\n'
            'Numbers and terms: clear and distinct.')
READ = [(r'11월 28일', '십일월 이십팔일'), (r'642건', '육백사십이 건'), (r'515행', '오백십오 행'), (r'57개', '오십칠 개'),
        (r'\bAI\b', '에이아이'), (r'AI와', '에이아이와'), (r'AI의', '에이아이의'), (r'AI가', '에이아이가')]
def reading(s):
    for a, b in READ: s = re.sub(a, b, s)
    return s

def post(url, body, headers, tries=6):
    import time, urllib.error
    for k in range(tries):
        try:
            req = urllib.request.Request(url, data=body, headers=headers, method='POST')
            with urllib.request.urlopen(req, timeout=180) as r: return r.read()
        except urllib.error.HTTPError as e:  # 429(분당 한도)·5xx는 안내된 대기 뒤 다시 시도
            if e.code not in (429, 500, 503) or k == tries - 1: raise
            t = e.read().decode('utf-8', 'replace'); m = re.search(r'"retryDelay":\s*"(\d+)', t)
            wait = int(m.group(1)) + 2 if m else 20 * (k + 1)
            print(f'  HTTP {e.code} — {wait}초 뒤 다시 시도', flush=True); time.sleep(wait)

def synth(text):
    """원본 오디오 바이트와 ffmpeg 입력 형식 인자를 돌려준다"""
    if PROV == 'gemini':
        model = os.environ.get('GEMINI_TTS_MODEL', 'gemini-2.5-flash-preview-tts')
        h = {'Content-Type': 'application/json'}
        if os.environ.get('GEMINI_API_KEY'): h['x-goog-api-key'] = os.environ['GEMINI_API_KEY']
        # 지시문과 대본을 머리글로 나눈다(지시문이 음성으로 읽히지 않게)
        # 한국어 지시문은 한국어 대본과 섞여 그대로 읽히는 문제가 있어(3.8 Flash TTS·lite 모두 확인) 같은 내용을 영어 연출 노트로 준다
        prompt = f'{STYLE_EN}\n\n#### TRANSCRIPT\n{text}'
        body = {'contents': [{'parts': [{'text': prompt}]}],
                'generationConfig': {'responseModalities': ['AUDIO'],
                                     'speechConfig': {'voiceConfig': {'prebuiltVoiceConfig': {'voiceName': VOICE}}}}}
        r = json.loads(post(f'https://generativelanguage.googleapis.com/v1beta/models/{model}:generateContent', json.dumps(body).encode(), h))
        u = r.get('usageMetadata', {})  # 호출량 기록(비용 계산용) — 키 값은 기록하지 않는다
        with open(os.path.join(OUT, 'usage.jsonl'), 'a') as f:
            f.write(json.dumps({'model': model, 'voice': VOICE, 'chars': len(text), 'prompt_tokens': u.get('promptTokenCount'),
                                'output_tokens': u.get('candidatesTokenCount'), 'total_tokens': u.get('totalTokenCount')}) + '\n')
        d = r['candidates'][0]['content']['parts'][0]['inlineData']
        rate = int(re.search(r'rate=(\d+)', d.get('mimeType', '')).group(1)) if 'rate=' in d.get('mimeType', '') else 24000
        return base64.b64decode(d['data']), ['-f', 's16le', '-ar', str(rate), '-ac', '1']
    if PROV == 'azure':
        region = os.environ['AZURE_SPEECH_REGION']
        h = {'Content-Type': 'application/ssml+xml', 'X-Microsoft-OutputFormat': 'riff-48khz-16bit-mono-pcm', 'User-Agent': 'tts-review'}
        if os.environ.get('AZURE_SPEECH_KEY'): h['Ocp-Apim-Subscription-Key'] = os.environ['AZURE_SPEECH_KEY']
        ssml = f'<speak version="1.0" xml:lang="ko-KR"><voice name="{VOICE}">{text}</voice></speak>'
        return post(f'https://{region}.tts.speech.microsoft.com/cognitiveservices/v1', ssml.encode('utf-8'), h), []
    if PROV == 'openai':
        h = {'Content-Type': 'application/json'}
        if os.environ.get('OPENAI_API_KEY'): h['Authorization'] = 'Bearer ' + os.environ['OPENAI_API_KEY']
        body = {'model': os.environ.get('OPENAI_TTS_MODEL', 'gpt-4o-mini-tts'), 'voice': VOICE, 'input': text,
                'instructions': STYLE, 'response_format': 'wav'}
        return post('https://api.openai.com/v1/audio/speech', json.dumps(body).encode(), h), []
    sys.exit('제공자는 gemini | azure | openai')

subs = json.load(open(SUBS_JSON, encoding='utf-8'))
idx = list(range(len(subs))) if MODE == 'all' else [int(x) for x in MODE.split(':', 1)[1].split(',')]
clips = []
for i in idx:
    p = os.path.join(OUT, f'line_{i + 1:02d}.wav')
    if not os.path.exists(p):
        raw, fmt = synth(reading(subs[i][2]))
        subprocess.run(['ffmpeg', '-loglevel', 'error', '-y', *fmt, '-i', 'pipe:0', '-af',
                        'silenceremove=start_periods=1:start_threshold=-50dB,areverse,silenceremove=start_periods=1:start_threshold=-50dB,areverse',
                        '-ar', str(SR), '-ac', '1', '-sample_fmt', 's16', p], input=raw, check=True)
    with wave.open(p) as w: x = np.frombuffer(w.readframes(w.getnframes()), '<i2').astype(np.float32) / 32768
    clips.append(x); print(f'{i + 1:02d} {len(x) / SR:5.2f}s / slot {subs[i][1] - subs[i][0]:5.2f}s  {subs[i][2]}', flush=True)

if MODE != 'all':
    gap = np.zeros(int(SR * 0.9), np.float32); x = np.concatenate([c for x_ in clips for c in (x_, gap)])
    x = x / (np.max(np.abs(x)) or 1) * 0.85; st = np.stack([x, x], 1)
    with wave.open(os.path.join(OUT, 'sample.wav'), 'wb') as w:
        w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR); w.writeframes((st * 32767).astype('<i2').tobytes())
    print('sample.wav', round(len(x) / SR, 2), 's')
