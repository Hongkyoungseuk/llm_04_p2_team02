/* 금융·혜택 에이전트를 터미널에서 돌려 보는 파일. AI 없이 미리 정한 설명으로 답합니다.
 *
 * 쓰는 법 (저장소 맨 위 폴더에서):
 *   node 박준영/agent/finance/run.js --example 1
 *   node 박준영/agent/finance/run.js --age 27 --gu 북구 --stage 1 --job work --company sme --income 0-3600
 *   node 박준영/agent/finance/run.js --example 1 --today 2027-01-08 --prompt
 *
 * 값: stage 0 이사 전, 1 이사 직후, 2 첫 달, 3 3개월 안 / job work, seek, student, self
 *     company sme, big, unknown / income·med는 "아래-위" 범위 (demo.html의 선택지와 같음)
 */
const { createFinanceAgent } = require('./finance-agent.js');
const { loadDemo } = require('./load-demo.js');

const args = {};
for (let i = 2; i < process.argv.length; i++) {
  const k = process.argv[i].replace(/^--/, '');
  const next = process.argv[i + 1];
  if (next === undefined || next.startsWith('--')) args[k] = true; else { args[k] = next; i++; }
}

const demo = loadDemo();
const agent = createFinanceAgent(demo);

const base = args.example ? demo.examples[Number(args.example) - 1] : { age: 27, gu: '북구', stage: '0', job: 'work', rent: '월세' };
if (!base) { console.error(`예시는 1부터 ${demo.examples.length}까지 있습니다.`); process.exit(1); }
const user = { ...demo.defaults, ...base };
for (const k of ['gu', 'stage', 'job', 'company', 'income', 'rent', 'house', 'med']) if (typeof args[k] === 'string') user[k] = args[k];
if (args.age) user.age = Number(args.age);

const today = typeof args.today === 'string' ? new Date(args.today + 'T12:00:00') : new Date();
const result = agent.consult(user, { today });

console.log(`조건: ${JSON.stringify(user)}`);
console.log(`보는 날: ${today.toISOString().slice(0, 10)} / 데이터 확인일: ${demo.checkedAt}\n`);
console.log(agent.explain(result));

if (args.prompt) {
  const m = agent.buildMessages(result, typeof args.question === 'string' ? args.question : '');
  console.log('\n──────── AI에게 보낼 지시문 ────────\n' + m.system);
  console.log('\n──────── AI에게 보낼 자료와 질문 ────────\n' + m.user);
}
