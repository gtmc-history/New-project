#!/usr/bin/env python3
"""배경음악·효과음 생성(직접 합성 · 외부 음원 없음 · 48kHz 스테레오 WAV)

하나의 곡이 장면을 따라 발전한다(D장조 / B단조, 72bpm).
  01 반복(0–30)      : 같은 4음 동기가 되풀이되고 작은 박 소리 — 반복되는 업무
  02 예방(30–70)     : 화음이 진행하며 패드가 들어옴 — 정돈되기 시작
  03 규칙(70–100)    : 짧고 분명한 8분음 — 대조
  04 시스템(100–145) : 화음·저음·아르페지오가 넓어지는 절정
  05 성찰(145–185)   : 밀도를 낮춤
  06 교사(185–220)   : 따뜻한 D장조, 마지막 화음 뒤 여운으로 끝
효과음은 장면의 시각적 사건 시각(app/s*.js 기준)에만 절제해서 넣는다.
사용: python3 make_music.py <출력폴더>
"""
import sys, os, wave, math
import numpy as np

SR = 48000; DUR = 220.0; N = int(SR * DUR)
OUT = sys.argv[1] if len(sys.argv) > 1 else '.'
os.makedirs(OUT, exist_ok=True)
rng = np.random.default_rng(2026)
BPM = 72; BEAT = 60 / BPM; BAR = 4 * BEAT

def midi(n): return 440.0 * 2 ** ((n - 69) / 12)
def env_adsr(n, a, d, s, r, sustain_len):
    a, d, r = int(a * SR), int(d * SR), int(r * SR); sl = max(0, int(sustain_len * SR))
    e = np.concatenate([np.linspace(0, 1, max(1, a), endpoint=False), np.linspace(1, s, max(1, d), endpoint=False), np.full(sl, s), np.linspace(s, 0, max(1, r))])
    return e[:n] if len(e) >= n else np.pad(e, (0, n - len(e)))

def piano(freq, dur, vel=0.5):
    """부드러운 피아노 느낌: 배음별로 다른 감쇠 + 망치 소리 약간"""
    n = int(SR * (dur + 2.5)); t = np.arange(n) / SR; y = np.zeros(n)
    for h, amp in enumerate([1.0, 0.42, 0.22, 0.12, 0.06, 0.03], start=1):
        f = freq * h * (1 + 0.0004 * h * h)
        y += amp * np.sin(2 * np.pi * f * t + rng.random() * 6.28) * np.exp(-t * (1.1 + 0.9 * h) / (1 + freq / 600))
    att = np.minimum(1, t / 0.004); rel = np.where(t > dur, np.exp(-(t - dur) * 4.0), 1.0)
    ham = rng.normal(0, 1, n) * np.exp(-t * 90) * 0.02
    return (y * att * rel + ham) * vel * 0.25

def pad(freqs, dur, vol=0.12, bright=0.3):
    n = int(SR * dur); t = np.arange(n) / SR; y = np.zeros(n)
    for f in freqs:
        for det in (-0.12, 0.0, 0.11):
            ff = f * 2 ** (det / 12)
            y += np.sin(2 * np.pi * ff * t + rng.random() * 6.28) + bright * 0.5 * np.sin(4 * np.pi * ff * t) + bright * 0.2 * np.sin(6 * np.pi * ff * t)
    y /= (len(freqs) * 3)
    e = env_adsr(n, min(2.5, dur * 0.35), 0.5, 0.9, min(2.5, dur * 0.35), dur - min(2.5, dur * 0.35) * 2 - 0.5)
    lfo = 1 + 0.06 * np.sin(2 * np.pi * 0.17 * t)
    return y * e * lfo * vol

def tick(vol=0.05, tone=2400):
    n = int(SR * 0.08); t = np.arange(n) / SR
    y = rng.normal(0, 1, n) * np.exp(-t * 220) * 0.12 + np.sin(2 * np.pi * tone * t) * np.exp(-t * 70) * 0.6  # 거친 잡음을 줄인 부드러운 박
    return y * vol

def place(buf, x, at, gain=1.0, pan=0.0):
    i = int(at * SR); j = min(len(buf), i + len(x))
    if i >= len(buf) or j <= i: return
    l, r = math.cos((pan + 1) * math.pi / 4), math.sin((pan + 1) * math.pi / 4)
    buf[i:j, 0] += x[:j - i] * gain * l * 1.41; buf[i:j, 1] += x[:j - i] * gain * r * 1.41

def lowpass(x, cutoff):
    a = math.exp(-2 * math.pi * cutoff / SR); y = np.empty_like(x); s = 0.0
    # 블록 단위 단극 저역통과(빠르게: scipy 없이)
    from itertools import accumulate
    for k in range(len(x)):
        s = (1 - a) * x[k] + a * s; y[k] = s
    return y

music = np.zeros((N, 2)); sfx = np.zeros((N, 2))
# 화음(근음 기준 MIDI): D=62 계열
CH = { 'Bm': [59, 62, 66], 'G': [55, 59, 62], 'D': [62, 66, 69], 'A': [57, 61, 64], 'Em': [52, 55, 59], 'Gmaj7': [55, 59, 62, 66], 'F#m': [54, 57, 61], 'Dadd9': [62, 64, 66, 69] }

def section(t0, t1, chords, *, motif=None, motif_vel=0.35, pad_vol=0.0, bass=0.0, arp=0.0, pulse=0.0, stacc=0.0, bright=0.3):
    t = t0; k = 0
    while t < t1 - 0.01:
        c = CH[chords[k % len(chords)]]; d = min(BAR, t1 - t)
        if pad_vol: place(music, pad([midi(n - 12) for n in c], d + 1.0, pad_vol, bright), t, 1.0, (-0.3 if k % 2 else 0.3))
        if bass: place(music, piano(midi(c[0] - 24), d * 0.9, bass), t, 1.0, 0)
        if motif:  # 4음 동기(반복)
            for i, step in enumerate(motif):
                nn = c[step % len(c)] + 12 * (step // len(c))
                place(music, piano(midi(nn), BEAT * 0.9, motif_vel * (0.85 + 0.15 * rng.random())), t + i * BEAT, 1.0, -0.2 + 0.1 * i)
        if arp:  # 8분 아르페지오
            for i in range(8):
                nn = c[i % len(c)] + 12 * (1 if i >= 4 else 0)
                place(music, piano(midi(nn), BEAT * 0.45, arp * (0.8 + 0.2 * rng.random())), t + i * BEAT / 2, 1.0, 0.35 * math.sin(i))
        if stacc:  # 짧은 8분음(규칙)
            for i in range(8):
                nn = c[0] + 12 if i % 2 == 0 else c[2]
                place(music, piano(midi(nn), 0.12, stacc), t + i * BEAT / 2, 1.0, 0.2 if i % 2 else -0.2)
        if pulse:
            for i in range(8): place(music, tick(pulse, 900 + 120 * (i % 2)), t + i * BEAT / 2, 1.0, 0.4 if i % 2 else -0.4)
        t += BAR; k += 1

# 01 반복되는 일
section(0.6, 26.0, ['Bm', 'Bm', 'G', 'Bm'], motif=[0, 1, 2, 1], motif_vel=0.30, pulse=0.022, pad_vol=0.05)
section(26.0, 30.0, ['D'], pad_vol=0.08, bright=0.2)                                    # 제목: 잠깐 머무름
# 02 검토에서 예방으로
section(30.0, 48.0, ['Bm', 'G', 'D', 'A'], motif=[0, 2, 1, 2], motif_vel=0.26, pad_vol=0.08)
section(48.0, 63.0, ['Em', 'G', 'A', 'A'], pad_vol=0.09, motif=[0, 1, 2, 3], motif_vel=0.22)  # 오류 발견 → 긴장
section(63.0, 70.0, ['D', 'A'], pad_vol=0.10, arp=0.16, bright=0.4)                     # 수정 → 해결
# 03 점수에도 규칙이 있었다
section(70.0, 86.0, ['Bm', 'D', 'G', 'A'], stacc=0.20, pad_vol=0.05, pulse=0.015)
section(86.0, 100.0, ['F#m', 'G', 'D', 'D'], pad_vol=0.09, motif=[2, 1, 0, 1], motif_vel=0.2)  # 17만 남음: 리듬을 비움
# 04 도구가 시스템이 되다(절정: 점점 넓어짐)
section(100.0, 116.0, ['D', 'A', 'Bm', 'G'], pad_vol=0.09, arp=0.14, bass=0.18, bright=0.4)
section(116.0, 132.0, ['D', 'A', 'Bm', 'G'], pad_vol=0.12, arp=0.18, bass=0.24, bright=0.55)
section(132.0, 145.0, ['Gmaj7', 'A', 'D', 'D'], pad_vol=0.12, arp=0.14, bass=0.2, bright=0.5)
# 05 숫자는 프로그램이, 의미는 교사가(밀도 낮춤)
section(145.0, 185.0, ['Bm', 'G', 'D', 'A', 'Bm', 'G', 'Em', 'A'], pad_vol=0.06, motif=[0, 2], motif_vel=0.18)
# 06 다시, 교사의 일(따뜻하게, 여운)
section(185.0, 205.0, ['D', 'Gmaj7', 'Bm', 'A'], pad_vol=0.08, motif=[0, 1, 2, 3], motif_vel=0.22, bright=0.35)
section(205.0, 213.0, ['Gmaj7', 'Dadd9'], pad_vol=0.09, motif=[0, 2, 3, 2], motif_vel=0.2, bright=0.35)
place(music, pad([midi(n - 12) for n in CH['Dadd9']], 7.0, 0.09, 0.3), 213.0)        # 마지막 화음 → 220초에 사라짐
for n in [62, 66, 69, 74]: place(music, piano(midi(n), 3.0, 0.13), 213.0 + 0.08 * (n % 5), 1.0, 0.1)

# ---- 효과음(사건 시각: app/s*.js 기준) ----
def chime(freqs, vol=0.18, dur=2.0):
    y = sum(piano(midi(f), dur, 1.0) for f in freqs); return y * vol
def low_tone(vol=0.22):  # 오류 발견: 낮고 짧은 두 음
    n = int(SR * 1.2); t = np.arange(n) / SR
    y = (np.sin(2 * np.pi * 110 * t) + 0.6 * np.sin(2 * np.pi * 116.5 * t)) * np.exp(-t * 3.2) * np.minimum(1, t / 0.01)
    return y * vol
def whoosh(dur=1.2, vol=0.06):
    n = int(SR * dur); t = np.arange(n) / SR; x = rng.normal(0, 1, n)
    y = np.convolve(x, np.ones(40) / 40, mode='same') * np.sin(np.pi * t / dur) ** 2
    return y * vol * 3
def swell(dur=1.6, vol=0.12):
    n = int(SR * dur); t = np.arange(n) / SR
    y = (np.sin(2 * np.pi * 73.4 * t) + 0.5 * np.sin(2 * np.pi * 146.8 * t)) * np.sin(np.pi * t / dur) ** 1.5
    return y * vol

EV = []  # (시각, 종류) — 기록용
def ev(t, kind, x, gain=1.0, pan=0.0): place(sfx, x, t, gain, pan); EV.append((round(t, 2), kind))
for k, t in enumerate([1.6, 2.5, 3.4, 4.3, 5.0, 5.8, 6.6]): ev(t + 0.6, '문서 등장', tick(0.05, 1500), 1.0, -0.3 + 0.1 * k)
ev(39.4, '정보 추출(분해)', whoosh(1.6))
ev(47.6, '규칙 검사 완료', tick(0.06, 2600))
ev(48.8, '오류 발견(95%)', low_tone())
ev(63.0, '작성자 수정 · 다시 통과', chime([74, 78, 81]))
for i in range(12):
    if i == 5: continue
    ev(70 + 8.0 + i * 0.62 + 0.5, '점수 대조', tick(0.035, 1800 + 60 * i), 1.0, -0.5 + i * 0.09)
ev(86.0, '17점 발견', low_tone(0.18))
for i in range(3): ev(100 + 3.6 + i * 1.4, '업무 흐름 연결', tick(0.04, 1200))
ev(116.9, '운영 기록 642 등장', swell())
ev(205.6, '마지막 문구 전환', chime([69, 74], 0.12, 3.0))

def norm_write(path, x, peak):
    m = np.max(np.abs(x)) or 1; x = x / m * peak
    pcm = (np.clip(x, -1, 1) * 32767).astype('<i2')
    with wave.open(path, 'wb') as w: w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR); w.writeframes(pcm.tobytes())
# 마지막 여운: 213초부터 220초까지 천천히 사라짐
fade = np.ones(N); i0 = int(214.0 * SR); fade[i0:] = np.linspace(1, 0, N - i0) ** 1.6
music *= fade[:, None]
fi = int(0.6 * SR); music[:fi] *= np.linspace(0, 1, fi)[:, None]
norm_write(os.path.join(OUT, 'background_music.wav'), music, 0.5)   # 약 -6 dBFS 최고점
norm_write(os.path.join(OUT, 'sound_effects.wav'), sfx, 0.45)
with open(os.path.join(OUT, 'sound_effects_cues.txt'), 'w') as f:
    for t, k in EV: f.write(f'{int(t // 60)}:{t % 60:05.2f}\t{k}\n')
print('ok', len(EV), 'cues')
