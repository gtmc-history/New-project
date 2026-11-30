#!/usr/bin/env python3
"""Gemini API에서 쓸 수 있는 TTS 모델을 확인하고 하나를 고른다(키 값은 출력하지 않음).
우선순위(사용자 지정): Gemini 3.8 Flash TTS → Gemini 2.5 Flash Preview TTS
출력: 표준오류에 TTS 모델 목록, 표준출력에 고른 모델 이름 한 줄(없으면 종료 코드 1)
"""
import os, sys, json, urllib.request
key = os.environ.get('GEMINI_API_KEY')
if not key: sys.exit('GEMINI_API_KEY 없음')
names, token = [], ''
while True:
    url = 'https://generativelanguage.googleapis.com/v1beta/models?pageSize=1000' + (f'&pageToken={token}' if token else '')
    with urllib.request.urlopen(urllib.request.Request(url, headers={'x-goog-api-key': key}), timeout=60) as r: d = json.load(r)
    names += [m['name'].split('/', 1)[1] for m in d.get('models', []) if 'tts' in m['name'].lower()]
    token = d.get('nextPageToken')
    if not token: break
print('TTS 모델:', ', '.join(names) or '(없음)', file=sys.stderr)
# 정확히 3.8 Flash TTS를 고른다(이름순 정렬로 lite가 먼저 잡히던 문제 수정 · lite는 지시문까지 읽어 제외)
c38 = [n for n in names if n == 'gemini-3.8-flash-tts'] or sorted(n for n in names if '3.8' in n and 'flash' in n and 'lite' not in n)
c25 = sorted(n for n in names if n.startswith('gemini-2.5-flash-preview-tts'))
pick = c38 or c25
if not pick: sys.exit(1)
print(pick[0])
