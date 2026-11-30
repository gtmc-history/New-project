#!/usr/bin/env python3
"""합성 음성 자동 점검: Gemini 텍스트 모델로 받아 적어 원문과 비교한다(Whisper 대체 · 키 값은 출력하지 않음)
사용: python3 tools/audio/check_transcribe.py <wav> [<wav> ...]
출력: 파일별 받아 적은 문장. 호출량은 같은 폴더의 transcribe_usage.jsonl에 기록."""
import os, sys, json, base64, subprocess, urllib.request, time, urllib.error
MODEL = os.environ.get('GEMINI_STT_MODEL', 'gemini-flash-lite-latest')
key = os.environ['GEMINI_API_KEY']
for p in sys.argv[1:]:
    mp3 = subprocess.run(['ffmpeg', '-loglevel', 'error', '-i', p, '-ac', '1', '-b:a', '48k', '-f', 'mp3', 'pipe:1'], capture_output=True, check=True).stdout
    body = {'contents': [{'parts': [{'inlineData': {'mimeType': 'audio/mp3', 'data': base64.b64encode(mp3).decode()}},
            {'text': '이 한국어 음성을 들리는 그대로 받아 적어라. 숫자는 들린 대로 한글로 적고, 설명이나 따옴표 없이 받아 적은 문장만 출력한다.'}]}],
            'generationConfig': {'temperature': 0}}
    for k in range(5):
        try:
            req = urllib.request.Request(f'https://generativelanguage.googleapis.com/v1beta/models/{MODEL}:generateContent',
                                         json.dumps(body).encode(), {'Content-Type': 'application/json', 'x-goog-api-key': key})
            r = json.load(urllib.request.urlopen(req, timeout=180)); break
        except urllib.error.HTTPError as e:
            if e.code not in (429, 500, 503) or k == 4: raise
            print(f'  HTTP {e.code} — 다시 시도', file=sys.stderr); time.sleep(20 * (k + 1))
    t = ''.join(x.get('text', '') for x in r['candidates'][0]['content']['parts']).strip()
    u = r.get('usageMetadata', {})
    with open(os.path.join(os.path.dirname(p), 'transcribe_usage.jsonl'), 'a') as f:
        f.write(json.dumps({'model': MODEL, 'file': os.path.basename(p), 'prompt_tokens': u.get('promptTokenCount'),
                            'output_tokens': (u.get('candidatesTokenCount') or 0) + (u.get('thoughtsTokenCount') or 0)}) + '\n')
    print(f'{os.path.basename(p)}\t{t}', flush=True)
