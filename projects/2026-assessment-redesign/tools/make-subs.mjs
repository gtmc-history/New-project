// 자막 파일 생성: app/script.js(또는 --timing JSON)에서 SRT(배포용)와 ASS(영상에 입히는 스타일)를 만든다.
// 사용: node tools/make-subs.mjs <출력폴더> [문장별 시간 JSON(선택: [[start,end],...] 순서는 SUBS와 같음)]
import fs from 'node:fs';
import { SUBS } from '../app/script.js';
const [OUT = 'release', TIMING] = process.argv.slice(2); fs.mkdirSync(OUT, { recursive: true });
const tm = TIMING ? JSON.parse(fs.readFileSync(TIMING, 'utf8')) : null;
const lines = SUBS.map((l, i) => tm && tm[i] ? [tm[i][0], tm[i][1], l[2], l[3]] : l).filter(l => !(l[3] && l[3].onScreen)); // 화면 문구로 대체된 문장은 자막 제외
const ts = (x, sep) => { const h = Math.floor(x / 3600), m = Math.floor(x % 3600 / 60), s = Math.floor(x % 60), ms = Math.round((x - Math.floor(x)) * 1000);
  return sep === ',' ? `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')},${String(ms).padStart(3, '0')}` : `${h}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}.${String(Math.round(ms / 10)).padStart(2, '0')}`; };
fs.writeFileSync(`${OUT}/subtitles.srt`, lines.map(([a, b, t], i) => `${i + 1}\n${ts(a, ',')} --> ${ts(b, ',')}\n${t}\n`).join('\n'));
// 영상용 스타일: 웹 본편 자막과 같은 모양(어두운 상자, Pretendard, 왼쪽 정렬), 휴대폰 가로 화면에서 읽히도록 40px
const ass = `[Script Info]
ScriptType: v4.00+
PlayResX: 1920
PlayResY: 1080
WrapStyle: 0
ScaledBorderAndShadow: yes

[V4+ Styles]
Format: Name, Fontname, Fontsize, PrimaryColour, SecondaryColour, OutlineColour, BackColour, Bold, Italic, Underline, StrikeOut, ScaleX, ScaleY, Spacing, Angle, BorderStyle, Outline, Shadow, Alignment, MarginL, MarginR, MarginV, Encoding
Style: CC,Pretendard Medium,40,&H00E7F1F6,&H00E7F1F6,&H2A1C1918,&H2A1C1918,0,0,0,0,100,100,-0.5,0,3,12,0,1,124,124,42,1

[Events]
Format: Layer, Start, End, Style, Name, MarginL, MarginR, MarginV, Effect, Text
${lines.map(([a, b, t]) => `Dialogue: 0,${ts(a)},${ts(b)},CC,,0,0,0,,{\\fad(150,150)}${t}`).join('\n')}
`;
fs.writeFileSync(`${OUT}/subtitles_burn.ass`, ass);
console.log(`subtitles: ${lines.length} lines → ${OUT}`);
