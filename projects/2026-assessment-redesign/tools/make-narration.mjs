// 녹음용 대본 생성: app/script.js(화면·자막과 같은 시간표)에서 NARRATION.md를 만든다
import { SUBS, T } from '../app/script.js';
import fs from 'node:fs';
const fmt = (x) => `${Math.floor(x / 60)}:${(x % 60).toFixed(1).padStart(4, '0')}`;
const names = { s1: '교무실의 반복되는 일', s2: '검토에서 예방으로', s3: '점수에도 규칙이 있었다', s4: '도구가 시스템이 되다', s5: '숫자는 프로그램이, 의미는 교사가', s6: '다시, 교사의 일' };
const syl = (s) => (s.match(/[가-힣A-Za-z0-9]/g) || []).length;
let md = `# 녹음용 내레이션 대본

「2026, 교사가 학교의 일을 다시 설계하다」 · 전체 3:40

- 이 표는 \`app/script.js\`에서 자동으로 만든다(\`node tools/make-narration.mjs\`). 화면 연출과 자막이 같은 시간표를 쓴다.
- **시작 시각**에 문장을 시작하고, **끝 시각** 안에 마치면 화면과 맞는다. 칸의 '여유'는 문장을 읽고 남는 시간이다(보통 속도의 낭독(초당 약 5.5음절) 기준 추정).
- 문장이 길어 시간이 모자라면 문장을 고치지 말고 알려 주면 해당 구간의 시간표를 조정한다.
- 비고가 **화면 문구**인 문장은 자막에는 나오지 않지만(화면에 큰 글자로 보임) **녹음에는 반드시 포함**한다.

## 녹음과 동기화 방법
1. 아래 순서대로 한 파일로 녹음한다. 문장 사이는 무음으로 두고, 각 문장의 시작이 표의 시작 시각에 오도록 편집한다(오차 ±0.3초 이내 권장).
2. 전체 길이를 3:40(220초)으로 맞춰 \`app/audio/narration.mp3\`로 저장한다.
3. \`app/script.js\`의 \`NARRATION_FILE\`을 \`'audio/narration.mp3'\`로 바꾼다.
4. 그러면 본편은 음성의 재생 위치를 기준 시계로 써서 화면·자막과 맞춘다(일시정지·장면 이동·진행 막대 이동도 음성과 함께 움직인다).
5. 영상 추출(5단계)에서는 같은 음성 파일을 ffmpeg로 영상에 합친다.

`;
for (const [k, [a, b]] of Object.entries(T)) {
  md += `\n## SCENE 0${k[1]} · ${names[k]} (${fmt(a)}–${fmt(b)})\n\n| 시작 | 끝 | 문장 | 비고 | 여유 |\n|---|---|---|---|---|\n`;
  SUBS.filter(([s]) => s >= a && s < b).forEach(([s, e, txt, o]) => { const need = syl(txt) / 5.5, slack = (e - s) - need;
    md += `| ${fmt(s)} | ${fmt(e)} | ${txt} | ${o && o.onScreen ? '**화면 문구** · 자막 생략 · 녹음 포함' : '자막 표시'} | ${slack >= 0 ? '+' : ''}${slack.toFixed(1)}초 |\n`; });
}
fs.writeFileSync(new URL('../NARRATION.md', import.meta.url), md);
console.log('NARRATION.md written,', SUBS.length, 'lines');
