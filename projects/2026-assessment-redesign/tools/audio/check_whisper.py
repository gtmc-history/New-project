#!/usr/bin/env python3
"""로컬 Whisper(faster-whisper small, CPU)로 받아 적기 점검 — API 호출 없음
사용: HF_HUB_DISABLE_XET=1 python3 tools/audio/check_whisper.py <wav> [...]"""
import sys, subprocess, numpy as np
from faster_whisper import WhisperModel
m = WhisperModel('small', device='cpu', compute_type='int8')
for f in sys.argv[1:]:
    a = np.frombuffer(subprocess.run(['ffmpeg', '-loglevel', 'error', '-i', f, '-ac', '1', '-ar', '16000', '-f', 'f32le', 'pipe:1'],
                                     capture_output=True, check=True).stdout, np.float32)
    segs, _ = m.transcribe(a, language='ko', beam_size=5)
    print(f.split('/')[-2], f.split('/')[-1][:-4], '|', ''.join(s.text for s in segs).strip(), flush=True)
