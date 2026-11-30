#!/usr/bin/env python3
"""남성 화자 비교 청취 페이지(voices.html) 만들기
사용: python3 tools/audio/make_voice_page.py <release/voice_compare> <출력 html>
호출량은 각 화자 폴더의 usage.jsonl(API 응답의 usageMetadata)에서 센다."""
import sys, os, json, wave, html, subprocess
W, OUT = sys.argv[1:3]
model = open(os.path.join(W, 'model.txt')).read().strip()
subs = json.load(open(os.path.join(W, 'subs.json'), encoding='utf-8'))
LINES = [4, 19, 30, 31]
# 단가(USD / 100만 토큰, 2026-12-31까지 · 2027-01-01부터 두 배): 3.8 Flash TTS 입력 0.50 · 음성 출력 9.00,
# 3.8 Flash-Lite TTS 출력 6.00(입력은 0.50으로 가정). 받아 적기(gemini-flash-latest)는 입력 1.00(음성) · 출력 2.50으로 가정
RATE_IN, RATE_OUT = 0.50, 9.00
RATE_LITE_OUT, RATE_STT_IN, RATE_STT_OUT = 6.00, 1.00, 2.50
def jl(p): return [json.loads(l) for l in open(p)] if os.path.exists(p) else []
import glob

def dur(p):
    return float(subprocess.run(['ffprobe', '-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', p], capture_output=True, text=True).stdout or 0)

rows, tot = [], {'calls': 0, 'in': 0, 'out': 0, 'chars': 0}
for v in ['Charon', 'Algieba', 'Sadaltager', 'Schedar', 'Orus']:
    d = os.path.join(W, f'gemini_{v}'); us = [json.loads(l) for l in open(os.path.join(d, 'usage.jsonl'))] if os.path.exists(os.path.join(d, 'usage.jsonl')) else []
    c = {'calls': len(us), 'in': sum(u['prompt_tokens'] or 0 for u in us), 'out': sum(u['output_tokens'] or 0 for u in us), 'chars': sum(u['chars'] for u in us)}
    for k in tot: tot[k] += c[k]
    per = []
    for i in LINES:
        p = os.path.join(d, f'line_{i + 1:02d}.wav')
        per.append(dur(p) if os.path.exists(p) else 0)
    rows.append((v, c, per))
cost = tot['in'] / 1e6 * RATE_IN + tot['out'] / 1e6 * RATE_OUT
# 비교 샘플 외 호출: 실패한 lite 시도(지시문 낭독), 프롬프트 시험, 받아 적기 점검
lite = sum((jl(f) for f in glob.glob(os.path.join(W, 'failed_lite', '*.jsonl'))), [])
trial = sum((jl(f) for f in glob.glob(os.path.join(W, 'trials', 'usage_prompt_*.jsonl'))), [])
stt = sum((jl(f) for f in glob.glob(os.path.join(W, '**', 'transcribe_usage.jsonl'), recursive=True)), [])
def sm(us, k): return sum(u.get(k) or 0 for u in us)
extra = {'failed_lite': {'calls': len(lite), 'in': sm(lite, 'prompt_tokens'), 'out': sm(lite, 'output_tokens'),
                         'usd': sm(lite, 'prompt_tokens') / 1e6 * RATE_IN + sm(lite, 'output_tokens') / 1e6 * RATE_LITE_OUT},
         'prompt_trials': {'calls': len(trial), 'in': sm(trial, 'prompt_tokens'), 'out': sm(trial, 'output_tokens'),
                           'usd': sm(trial, 'prompt_tokens') / 1e6 * RATE_IN + sm(trial, 'output_tokens') / 1e6 * RATE_OUT},
         'transcribe_check': {'calls': len(stt), 'in': sm(stt, 'prompt_tokens'), 'out': sm(stt, 'output_tokens'),
                              'usd': sm(stt, 'prompt_tokens') / 1e6 * RATE_STT_IN + sm(stt, 'output_tokens') / 1e6 * RATE_STT_OUT}}
grand = cost + sum(x['usd'] for x in extra.values())
json.dump({'model': model, 'usage_total': tot, 'est_cost_usd_samples': round(cost, 4), 'other_calls': extra,
           'est_cost_usd_all': round(grand, 4), 'rates_usd_per_1m': {'in': RATE_IN, 'out': RATE_OUT, 'lite_out': RATE_LITE_OUT},
           'per_voice': {v: c for v, c, _ in rows}}, open(os.path.join(W, 'usage_summary.json'), 'w'), ensure_ascii=False, indent=1)
KRW = 1400  # 환산 참고값

e = html.escape
script = ''.join(f'<li><b>{["도입 질문", "숫자·용어", "마지막 문장 1", "마지막 문장 2"][k]}</b> {e(subs[i][2])}</li>' for k, i in enumerate(LINES))
cards = [('melotts_female', 'MeloTTS 여성(기존 · 비교용)', '오픈소스 MeloTTS-Korean 기본 화자 KR', None)]
cards += [(f'gemini_{v}', f'{v}', f'Gemini TTS · {e(model)}', per) for v, _, per in rows]
def card(fid, name, sub, per):
    t = ''
    if per: t = '<p class="m">문장 길이 ' + ' · '.join(f'{x:.1f}초' for x in per) + f' <span>(배정 {" · ".join(f"{subs[i][1]-subs[i][0]:.1f}" for i in LINES)}초)</span></p>'
    if not os.path.exists(os.path.join(os.path.dirname(os.path.abspath(OUT)), f'media/voices/{fid}.mp3')):
        return f'<section class="card wait"><h2>{name}</h2><p class="m">{sub}</p><p class="m">생성 대기 — 무료 등급 일일 한도(모델당 10회) 소진으로 다음 초기화 뒤 제작</p></section>'
    return f'<section class="card"><h2>{name}</h2><p class="m">{sub}</p><audio src="media/voices/{fid}.mp3" controls preload="metadata"></audio>{t}</section>'
usage_rows = ''.join(f'<tr><td>{v}</td><td>{c["calls"]}</td><td>{c["chars"]}</td><td>{c["in"]:,}</td><td>{c["out"]:,}</td></tr>' for v, c, _ in rows)
notes = open(os.path.join(W, 'notes.html'), encoding='utf-8').read() if os.path.exists(os.path.join(W, 'notes.html')) else ''
page = f'''<title>남성 화자 비교</title>
<style>
:root {{ --bg:#17181b; --panel:#1f2024; --ink:#efe8da; --muted:#a39d92; --rule:#34353a; --teal:#5cc6bc; color-scheme: dark; }}
@media (prefers-color-scheme: light) {{ :root:not([data-theme="dark"]) {{ --bg:#f4efe6; --panel:#fffaf2; --ink:#1d1c1a; --muted:#6b655c; --rule:#ddd4c6; --teal:#1f7f77; color-scheme: light; }} }}
:root[data-theme="light"] {{ --bg:#f4efe6; --panel:#fffaf2; --ink:#1d1c1a; --muted:#6b655c; --rule:#ddd4c6; --teal:#1f7f77; color-scheme: light; }}
body {{ background:var(--bg); color:var(--ink); font:400 16px/1.65 Pretendard,-apple-system,'Apple SD Gothic Neo','Malgun Gothic',sans-serif; margin:0; }}
.wrap {{ max-width:960px; margin:0 auto; padding:40px 16px 72px; display:grid; gap:28px; }}
h1 {{ font:700 clamp(26px,4vw,40px)/1.2 serif; margin:0; letter-spacing:-.02em; }}
h2 {{ font:700 20px/1.3 serif; margin:0; }}
.m {{ color:var(--muted); font-size:14px; margin:4px 0 0; }} .m span {{ opacity:.8; }}
.grid {{ display:grid; grid-template-columns:repeat(2,minmax(0,1fr)); gap:14px; }} @media (max-width:700px) {{ .grid {{ grid-template-columns:1fr; }} }}
.card {{ background:var(--panel); border:1px solid var(--rule); border-radius:4px; padding:18px; min-width:0; }}
.card audio {{ width:100%; height:48px; margin-top:12px; }}
ol {{ margin:8px 0 0; padding-left:1.2em; }} li {{ margin:4px 0; }} li b {{ color:var(--teal); font-size:13px; margin-right:6px; }}
table {{ border-collapse:collapse; width:100%; font-size:14px; }} th,td {{ text-align:left; padding:8px; border-top:1px solid var(--rule); }} th {{ color:var(--muted); }}
.tbl {{ overflow-x:auto; }} .wait {{ opacity:.55; border-style:dashed; }}
</style>
<div class="wrap">
<header><p class="m">5단계 · 내레이션 화자 선택</p><h1>남성 화자 비교 샘플</h1>
<p class="m">남성 5종 + 기존 여성 1종. 같은 대본 · 같은 낭독 지시 · 같은 음량(−18 LUFS). 하나를 재생하면 다른 음성은 자동으로 멈춥니다. 문장 사이 0.9초. 마지막 두 문장의 전달력을 중점적으로 들어 주세요.</p></header>
<section><h2>대본</h2><ol>{script}</ol>
<p class="m">낭독 지시(다섯 화자 공통 · 모델에는 같은 내용을 영어 연출 노트로 전달): 30~40대 한국인 남성 현직 교사가 동료 교사들에게 경험을 차분하게 이야기하듯 · 신뢰감 있는 중저음 · 과장·딱딱함·과한 감성 없이 · 숫자와 용어는 또박또박</p></section>
<div class="grid">{''.join(card(*c) for c in cards)}</div>
{notes}<section><h2>API 호출량과 비용</h2><div class="tbl"><table><tr><th>화자</th><th>호출</th><th>글자</th><th>입력 토큰</th><th>출력(음성) 토큰</th></tr>{usage_rows}
<tr><td><b>합계</b></td><td>{tot["calls"]}</td><td>{tot["chars"]}</td><td>{tot["in"]:,}</td><td>{tot["out"]:,}</td></tr></table></div>
<p class="m">비교 샘플 {tot["calls"]}회: 약 ${cost:.4f}. 그 밖에 실패한 lite 모델 시도 {extra["failed_lite"]["calls"]}회 · 프롬프트 시험 {extra["prompt_trials"]["calls"]}회 · 받아 적기 점검 {extra["transcribe_check"]["calls"]}회를 더한 이번 작업 전체 예상 비용은 <b>약 ${grand:.4f}(약 {grand*KRW:,.0f}원)</b>입니다.</p>
<p class="m">모델 {e(model)} · 단가 입력 $0.50 · 음성 출력 $9.00 / 100만 토큰(2026년 말까지, 2027년부터 두 배) · 음성 1초 ≈ 25토큰. 무료 등급 안에서 호출했다면 실제 청구는 0원이며, 실제 청구액은 Google AI Studio 사용량 화면에서 확인해 주세요.</p></section>
</div>
<script>document.addEventListener('play',e=>{{document.querySelectorAll('audio').forEach(a=>{{if(a!==e.target)a.pause()}})}},true)</script>
'''
open(OUT, 'w', encoding='utf-8').write(page); print(OUT, f'calls={tot["calls"]} est=${cost:.4f}')
