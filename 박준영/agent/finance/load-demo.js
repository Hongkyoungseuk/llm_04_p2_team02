/* 홍경석/MVP/v0.1/demo.html에서 지원 데이터(S)와 판정 규칙(judge, stateOf)을 꺼내 옵니다. Node 전용.
 * 규칙을 베껴 오지 않고 시연 화면의 것을 그대로 쓰기 위한 파일입니다.
 * demo.html의 구조(주석 "5. 화면 그리기" 앞까지가 데이터와 규칙)가 바뀌면 여기서 오류가 납니다.
 */
const fs = require('fs');
const path = require('path');
const vm = require('vm');

const DEMO = path.join(__dirname, '..', '..', '..', '홍경석', 'MVP', 'v0.1', 'demo.html');

function loadDemo(file = DEMO) {
  const html = fs.readFileSync(file, 'utf8');
  const start = html.indexOf('<script>');
  const end = html.indexOf('5. 화면 그리기');
  if (start < 0 || end < 0 || end < start) throw new Error('demo.html에서 데이터와 규칙 부분을 찾지 못했습니다.');
  const code = html.slice(start + '<script>'.length, html.lastIndexOf('/*', end));
  const out = vm.runInNewContext(code + '\n;({ S, judge, stateOf, CHECKED_AT, DEFAULTS, EXAMPLES, STAGES })', {}, { filename: 'demo.html' });
  if (!Array.isArray(out.S) || typeof out.judge !== 'function') throw new Error('demo.html에 S 또는 judge가 없습니다.');
  return { supports: out.S, judge: out.judge, stateOf: out.stateOf, checkedAt: out.CHECKED_AT, defaults: out.DEFAULTS, examples: out.EXAMPLES, stages: out.STAGES };
}

module.exports = { loadDemo, DEMO };
