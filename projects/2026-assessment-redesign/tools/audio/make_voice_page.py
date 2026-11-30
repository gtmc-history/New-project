#!/usr/bin/env python3
"""내레이션 화자 통합 비교 청취 페이지(voices.html) 만들기 — 남성 7종(Supertonic 5 · Gemini 2) + 기존 여성 1종
사용: python3 tools/audio/make_voice_page.py <release/voice_compare> <출력 html>
Gemini 호출량은 각 폴더의 usage.jsonl(API 응답의 usageMetadata)에서 센다. Supertonic은 로컬 CPU라 호출·비용 없음."""
import sys, os, json, glob, html, subprocess
W, OUT = sys.argv[1:3]
ROOT = os.path.dirname(os.path.abspath(OUT))
model = open(os.path.join(W, 'model.txt')).read().strip()
subs = json.load(open(os.path.join(W, 'subs.json'), encoding='utf-8'))
LINES = [4, 19, 30, 31]
e = html.escape
# 단가(USD / 100만 토큰, 2026-12-31까지): 3.8 Flash TTS 입력 0.50 · 음성 출력 9.00, lite 출력 6.00, 받아 적기(flash-lite) 입력 1.00 · 출력 2.50 가정
RATE_IN, RATE_OUT, RATE_LITE_OUT, RATE_STT_IN, RATE_STT_OUT, KRW = 0.50, 9.00, 6.00, 1.00, 2.50, 1400
def jl(p): return [json.loads(l) for l in open(p)] if os.path.exists(p) else []
def sm(us, k): return sum(u.get(k) or 0 for u in us)
def dur(p): return float(subprocess.run(['ffprobe', '-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', p], capture_output=True, text=True).stdout or 0) if os.path.exists(p) else 0

# ── 호출량·비용(Gemini만 · 이번 작업 전체)
gem = sum((jl(f) for f in glob.glob(os.path.join(W, 'gemini_*', 'usage.jsonl'))), [])
lite = sum((jl(f) for f in glob.glob(os.path.join(W, 'failed_lite', '*.jsonl'))), [])
trial = sum((jl(f) for f in glob.glob(os.path.join(W, 'trials', 'usage_prompt_*.jsonl'))), [])
stt = sum((jl(f) for f in glob.glob(os.path.join(W, '**', 'transcribe_usage.jsonl'), recursive=True)), [])
U = [('비교 샘플(Charon · Algieba)', gem, RATE_IN, RATE_OUT), ('lite 모델 오선택 시도', lite, RATE_IN, RATE_LITE_OUT),
     ('프롬프트 시험', trial, RATE_IN, RATE_OUT), ('받아 적기 점검(flash-lite)', stt, RATE_STT_IN, RATE_STT_OUT)]
usage = [(n, len(us), sm(us, 'prompt_tokens'), sm(us, 'output_tokens'), sm(us, 'prompt_tokens') / 1e6 * ri + sm(us, 'output_tokens') / 1e6 * ro) for n, us, ri, ro in U]
grand = sum(u[4] for u in usage)
json.dump({'gemini_model': model, 'rates_usd_per_1m': {'in': RATE_IN, 'out': RATE_OUT, 'lite_out': RATE_LITE_OUT},
           'gemini_calls': {n: {'calls': c, 'in': i, 'out': o, 'usd': round(u, 5)} for n, c, i, o, u in usage},
           'gemini_calls_total': sum(u[1] for u in usage), 'est_cost_usd_all': round(grand, 4), 'billed': 'free tier, 0 KRW',
           'supertonic': {'calls': 0, 'cost': 0, 'runtime': 'local CPU, onnxruntime'}},
          open(os.path.join(W, 'usage_summary.json'), 'w'), ensure_ascii=False, indent=1)

# ── 음성 목록: (파일 id, 이름, 엔진, 문장 폴더, 점검 메모, 이용 조건 키)
V = [(f'supertonic_M{k}', f'Supertonic M{k}', 'Supertonic 3 · 로컬 CPU · 무료', f'supertonic_M{k}', '받아 적기 4문장 모두 원문과 일치', 'st') for k in range(1, 6)]
V += [('gemini_Charon', 'Gemini Charon', f'Gemini TTS · {model}', 'gemini_Charon', '숫자 문장을 두 번 읽음 · 첫 문장 "입력해야"가 뭉개짐', 'gm'),
      ('gemini_Algieba', 'Gemini Algieba', f'Gemini TTS · {model}', 'gemini_Algieba', '숫자 문장이 18.5초로 길게 읽힘(반복 의심)', 'gm'),
      ('melotts_female', 'MeloTTS 여성(기존)', 'MeloTTS-Korean · 비교 기준', None, '현재 검토판에 쓰인 음성', 'mt')]
def card(fid, name, eng, d, note, lic):
    per = ''
    if d:
        xs = [dur(os.path.join(W, d, f'line_{i + 1:02d}.wav')) for i in LINES]
        per = '<div class="lens">' + ''.join(f'<span class="{"over" if x > subs[i][1] - subs[i][0] + 0.3 else ""}">{x:.1f}<small>/{subs[i][1] - subs[i][0]:.1f}초</small></span>' for x, i in zip(xs, LINES)) + '</div>'
    warn = ' warn' if lic == 'gm' else ''
    return (f'<section class="card {lic}"><div class="top"><h3>{e(name)}</h3><span class="tag">{e(eng)}</span></div>'
            f'<audio id="a-{fid}" src="media/voices/{fid}.mp3" controls preload="metadata"></audio>{per}<p class="note{warn}">{e(note)}</p></section>')
groups = [('무료 · 로컬 합성', 'Supertonic 3 남성 프리셋 5종. API 키와 결제 없이 이 컴퓨터의 CPU에서 만들었습니다.', V[:5]),
          ('Gemini API(중단)', '무료 등급 하루 한도로 2종만 만들고 추가 호출을 멈췄습니다.', V[5:7]),
          ('비교 기준', '지금 AI 내레이션 검토판에 들어 있는 여성 음성입니다.', V[7:])]
body = ''.join(f'<section class="group"><header><h2>{t}</h2><p class="m">{d}</p></header><div class="grid">{"".join(card(*v) for v in vs)}</div></section>' for t, d, vs in groups)
script = ''.join(f'<li><span>{["도입 질문", "숫자·용어", "마지막 문장 1", "마지막 문장 2"][k]}</span>{e(subs[i][2])}</li>' for k, i in enumerate(LINES))
usage_rows = ''.join(f'<tr><td>{n}</td><td>{c}</td><td>{i:,}</td><td>{o:,}</td><td>${u:.4f}</td></tr>' for n, c, i, o, u in usage)

page = f'''<title>남성 화자 비교</title>
<meta name="claude:viewport-fit-sides" content="cover">
<style>
/* 레이아웃: 한 줄 세로 카드(휴대폰) → 두 줄(태블릿·PC). 카드마다 플레이어와 문장 길이 */
:root {{ --bg:#16181a; --panel:#1f2225; --ink:#ece6da; --muted:#a29c91; --rule:#34383c; --accent:#6cc2b8; --warn:#e0a458; --over:#e07a5f; color-scheme:dark;
  --sans:Pretendard,-apple-system,'Apple SD Gothic Neo','Malgun Gothic',sans-serif; --serif:'Nanum Myeongjo','AppleMyungjo',serif; }}
@media (prefers-color-scheme: light) {{ :root:not([data-theme="dark"]) {{ --bg:#f3efe7; --panel:#fffbf4; --ink:#1c1b19; --muted:#6a645b; --rule:#dcd3c5; --accent:#1d7a72; --warn:#9a5c12; --over:#b4452b; color-scheme:light; }} }}
:root[data-theme="light"] {{ --bg:#f3efe7; --panel:#fffbf4; --ink:#1c1b19; --muted:#6a645b; --rule:#dcd3c5; --accent:#1d7a72; --warn:#9a5c12; --over:#b4452b; color-scheme:light; }}
body {{ background:var(--bg); color:var(--ink); font:400 16px/1.65 var(--sans); margin:0; }}
.wrap {{ max-width:980px; margin:0 auto; padding-block:36px 72px; padding-left:max(16px, env(safe-area-inset-left, 0px)); padding-right:max(16px, env(safe-area-inset-right, 0px)); display:grid; gap:36px; }}
h1 {{ font:700 clamp(26px,5vw,40px)/1.2 var(--serif); margin:0; letter-spacing:-.02em; text-wrap:balance; }}
h2 {{ font:700 21px/1.3 var(--serif); margin:0; }} h3 {{ font:700 18px/1.3 var(--sans); margin:0; }}
.m {{ color:var(--muted); font-size:14.5px; margin:6px 0 0; max-width:65ch; }}
.wrap > * {{ min-width:0; }} .group {{ display:grid; gap:14px; }}
.grid {{ display:grid; grid-template-columns:repeat(2,minmax(0,1fr)); gap:12px; }} @media (max-width:700px) {{ .grid {{ grid-template-columns:1fr; }} }}
.card {{ background:var(--panel); border:1px solid var(--rule); border-radius:6px; padding:16px; min-width:0; display:grid; gap:10px; }}
.card.st {{ border-left:3px solid var(--accent); }}
.top {{ display:flex; flex-wrap:wrap; align-items:baseline; justify-content:space-between; gap:4px 10px; }}
.tag {{ font-size:12.5px; color:var(--muted); }}
audio {{ width:100%; height:48px; }}
.lens {{ display:flex; flex-wrap:wrap; gap:6px; font-variant-numeric:tabular-nums; }}
.lens span {{ font-size:13px; padding:2px 8px; border:1px solid var(--rule); border-radius:999px; }}
.lens span.over {{ color:var(--over); border-color:var(--over); }} .lens small {{ color:var(--muted); }}
.note {{ font-size:13.5px; color:var(--muted); margin:0; }} .note.warn {{ color:var(--warn); }}
ol {{ margin:10px 0 0; padding-left:1.3em; display:grid; gap:6px; }} li span {{ color:var(--accent); font-size:12.5px; margin-right:8px; letter-spacing:.02em; }}
.tbl {{ overflow-x:auto; margin-top:10px; }} table {{ border-collapse:collapse; width:100%; font-size:14px; min-width:520px; }}
th,td {{ text-align:left; padding:9px 8px; border-top:1px solid var(--rule); vertical-align:top; }} th {{ color:var(--muted); font-weight:500; }}
td:first-child {{ white-space:nowrap; font-weight:600; }}
</style>
<div class="wrap">
<header><p class="m">5단계 · 내레이션 화자 선택</p><h1>내레이션 남성 화자 비교</h1>
<p class="m">남성 7종과 기존 여성 1종을 같은 대본으로 들어 봅니다. 모든 음성은 같은 음량(−18 LUFS)으로 맞췄고 문장 사이는 0.9초입니다. 하나를 재생하면 다른 음성은 자동으로 멈춥니다. 마지막 두 문장의 전달력을 중점적으로 들어 주세요.</p></header>
<section><h2>대본</h2><ol>{script}</ol>
<p class="m">카드 아래 숫자는 문장별 길이 / 영상 자막에 배정된 시간입니다. 배정보다 길면 붉게 표시합니다.</p></section>
{body}
<section><h2>음성별 이용 조건</h2><div class="tbl"><table>
<tr><th>음성</th><th>비용</th><th>외부 공개 · 수업 활용</th><th>지켜야 할 조건</th></tr>
<tr><td>Supertonic 3 M1~M5</td><td>무료(로컬 CPU)</td><td>가능. 모델 라이선스는 생성 음성에 대한 권리를 주장하지 않으며 상업 이용도 막지 않음</td><td>BigScience Open RAIL-M: 공개할 때 <b>AI로 만든 음성임을 밝힐 것</b>, 타인 사칭·허위 정보·차별 등 금지 용도에 쓰지 않을 것. 실행 SDK는 MIT</td></tr>
<tr><td>Gemini Charon · Algieba</td><td>무료 등급(청구 0원)</td><td>가능. Google 생성형 AI 약관상 생성물은 이용자가 사용</td><td>Gemini API 약관·금지 용도 정책 준수. 무료 등급 입력·출력은 Google 제품 개선에 쓰일 수 있음. AI 음성 표기 권장</td></tr>
<tr><td>MeloTTS 여성</td><td>무료(로컬)</td><td>가능</td><td>MIT 라이선스. AI 음성 표기 권장</td></tr>
</table></div>
<p class="m">지금은 파일 이름과 검토 페이지에만 "AI 내레이션" 표기가 있습니다. 영상을 공개할 때 게시글 소개 문구에 "내레이션은 AI 합성 음성"이라고 한 줄 적으면 세 음성의 조건을 모두 충족합니다(영상 재렌더링 불필요).</p></section>
<section><h2>API 사용량과 비용</h2><div class="tbl"><table><tr><th>Gemini 호출</th><th>횟수</th><th>입력 토큰</th><th>출력 토큰</th><th>유료 단가 환산</th></tr>{usage_rows}
<tr><td>합계</td><td>{sum(u[1] for u in usage)}</td><td>{sum(u[2] for u in usage):,}</td><td>{sum(u[3] for u in usage):,}</td><td>${grand:.4f}</td></tr></table></div>
<p class="m">Gemini는 무료 등급으로 호출해 <b>실제 청구는 0원</b>입니다(유료로 환산하면 약 ${grand:.3f}, 약 {grand*KRW:,.0f}원). 사용자 지시에 따라 추가 호출은 멈췄습니다. Supertonic 5종과 받아 적기 재점검(로컬 Whisper)은 API를 쓰지 않아 비용이 없습니다.</p></section>
</div>
<script>document.addEventListener('play',e=>{{document.querySelectorAll('audio').forEach(a=>{{if(a!==e.target)a.pause()}})}},true)</script>
'''
open(OUT, 'w', encoding='utf-8').write(page); print(OUT, f'gemini_calls={sum(u[1] for u in usage)} est=${grand:.4f}')
