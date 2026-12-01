#!/usr/bin/env python3
"""완성 영상 동기화 점검(로컬 · API 호출 없음)
1) 내레이션 트랙 ↔ 완성 영상 음향: 소리 세기 곡선(10ms)의 상호상관으로 전체 어긋남을 잰다.
2) 문장별: 내레이션 트랙에서 각 문장 배치 구간의 실제 소리 시작(에너지 -40dB 초과)을 찾아 배치 시각·자막 시작·원래 시간표와 비교한다.
사용: python3 tools/audio/check_sync.py <subs.json> <narration_timing.json> <자막 시간 json> <내레이션.wav> <영상.mp4>"""
import sys, json, subprocess, numpy as np
subs, tm, st = (json.load(open(p, encoding='utf-8')) for p in sys.argv[1:4]); NAR, MP4 = sys.argv[4:6]
SR = 16000; H = 160  # 10ms
def pcm(p): return np.frombuffer(subprocess.run(['ffmpeg', '-loglevel', 'error', '-i', p, '-vn', '-ac', '1', '-ar', str(SR), '-f', 'f32le', 'pipe:1'], capture_output=True, check=True).stdout, np.float32)
def env(x): n = len(x) // H; return np.sqrt((x[:n * H].reshape(n, H) ** 2).mean(1) + 1e-12)
n, v = pcm(NAR), pcm(MP4); en, ev = env(n), env(v)
# 목소리 대역 강조 없이 로그 세기 변화량으로 비교(음악 영향 줄임)
a = np.diff(np.log(en[:len(ev)])); b = np.diff(np.log(ev[:len(en)])); a -= a.mean(); b -= b.mean()
lags = range(-50, 51); c = [np.dot(a[max(0, -l):len(a) - max(0, l)], b[max(0, l):len(b) - max(0, -l)]) for l in lags]
lag = list(lags)[int(np.argmax(c))] * 10
print(f'내레이션 트랙 ↔ 완성 영상 어긋남: {lag:+d} ms')
th = 10 ** (-40 / 20); worst = 0
for i, (s, e) in enumerate(tm):
    seg = en[int(s * 100) - 20:int(e * 100) + 1]; k = int(np.argmax(seg > th)) - 20
    on = s + k / 100; worst = max(worst, abs(on - s), abs(on - st[i][0]))
    if i in (19, 20, 21) or abs(on - s) > 0.05: print(f'  {i + 1:02d} 소리 시작 {on:7.2f} · 배치 {s:7.2f} · 자막 {st[i][0]:7.2f} · 원래 {subs[i][0]:7.2f} ({on - subs[i][0]:+.2f})')
print(f'문장 33개: 소리 시작과 배치·자막 시작의 최대 차이 {worst * 1000:.0f} ms')
