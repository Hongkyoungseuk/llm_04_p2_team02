/* 금융·혜택 에이전트 시험. 저장소 맨 위 폴더에서: node --test 박준영/agent/finance/test.js */
const test = require('node:test');
const assert = require('node:assert/strict');
const { createFinanceAgent, FINANCE_IDS, CLOSING } = require('./finance-agent.js');
const { loadDemo } = require('./load-demo.js');

const demo = loadDemo();
const agent = createFinanceAgent(demo);
const DEC28 = new Date('2026-12-28T12:00:00');
const JAN08 = new Date('2027-01-08T12:00:00');
const person = over => ({ ...demo.defaults, age: 27, gu: '북구', stage: '1', job: 'work', company: 'sme', income: '0-3600', rent: '월세', ...over });
const all = r => [...r.now, ...r.later, ...r.notFit];
const find = (r, id) => all(r).find(i => i.id === id);

test('금융·혜택 9건만 다룬다', () => {
  assert.deepEqual(agent.ids, FINANCE_IDS);
  const r = agent.consult(person(), { today: DEC28 });
  assert.deepEqual(all(r).map(i => i.id).sort((a, b) => a - b), FINANCE_IDS);
});

test('판정은 demo.html의 judge 결과와 같다 (에이전트가 바꾸지 않는다)', () => {
  const u = person();
  const r = agent.consult(u, { today: DEC28 });
  for (const s of demo.supports.filter(s => FINANCE_IDS.includes(s.id))) {
    assert.equal(find(r, s.id).verdict, demo.judge(s, u).verdict, `${s.id}번`);
  }
});

test('북구에 사는 27세 직장인: 교통비 환급은 대상일 수 있음, 지금 알아볼 지원에 들어간다', () => {
  const r = agent.consult(person(), { today: DEC28 });
  const g = r.now.find(i => i.id === 12);
  assert.ok(g, '12번이 지금 알아볼 지원에 있어야 함');
  assert.equal(g.verdict, 'ok');
});

test('이사 전이면 광주 거주 조건이 있는 지원은 확인 필요', () => {
  const r = agent.consult(person({ stage: '0' }), { today: DEC28 });
  assert.equal(find(r, 12).verdict, 'check');
  assert.equal(find(r, 10).verdict, 'check');
});

test('13번과 18번은 함께 받을 수 없다고 알린다', () => {
  const r = agent.consult(person(), { today: DEC28 });
  assert.equal(r.conflicts.length, 1);
  assert.deepEqual([r.conflicts[0].a.id, r.conflicts[0].b.id], [13, 18]);
  assert.match(agent.explain(r), /함께 받을 수 없어요/);
});

test('구직자는 13번·18번이 대상 아님이라 함께 받을 수 없다는 안내가 나오지 않는다', () => {
  const r = agent.consult(person({ job: 'seek' }), { today: DEC28 });
  assert.equal(find(r, 13).verdict, 'no');
  assert.equal(find(r, 18).verdict, 'no');
  assert.equal(r.conflicts.length, 0);
});

test('45세는 나이 제한이 있는 지원이 모두 대상 아님이고 이유가 붙는다', () => {
  const r = agent.consult(person({ age: 45 }), { today: DEC28 });
  for (const id of [10, 11, 12, 13, 14, 15, 17, 18]) {
    const i = find(r, id);
    assert.equal(i.verdict, 'no', `${id}번`);
    assert.ok(i.no.length > 0, `${id}번 이유`);
  }
});

test('12월 31일에 끝나는 10번·11번은 1월에는 지금 알아볼 지원에서 빠진다', () => {
  const dec = agent.consult(person(), { today: DEC28 });
  const jan = agent.consult(person(), { today: JAN08 });
  assert.ok(dec.now.some(i => i.id === 10) && dec.now.some(i => i.id === 11));
  assert.ok(!jan.now.some(i => i.id === 10) && !jan.now.some(i => i.id === 11));
  assert.ok(jan.now.some(i => i.id === 12), '상시인 12번은 남는다');
});

test('설명에는 모든 지원의 링크와 확인일, 마지막 안내 문장이 있다', () => {
  const r = agent.consult(person(), { today: DEC28 });
  const text = agent.explain(r);
  for (const i of [...r.now, ...r.later]) assert.ok(text.includes(i.url), `${i.id}번 링크`);
  assert.ok(text.includes(`확인일 ${demo.checkedAt}`));
  assert.ok(text.trim().endsWith(CLOSING));
});

test('AI가 없으면 미리 정한 설명으로 답한다', async () => {
  const a = await agent.answer(person(), '저축 지원 알려 주세요', { today: DEC28 });
  assert.equal(a.source, 'template');
});

test('AI 답에 자료에 없는 숫자가 있으면 버리고 미리 정한 설명으로 답한다', async () => {
  const callModel = async () => `청년13통장은 250만 원을 더 줘요.\n${CLOSING}`;
  const a = await agent.answer(person(), '', { today: DEC28, callModel });
  assert.equal(a.source, 'template');
  assert.ok(a.problems.some(p => p.includes('250')));
});

test('AI 답이 자격을 확정하면 버린다', async () => {
  const callModel = async () => `교통비 환급은 무조건 받을 수 있어요.\n${CLOSING}`;
  const a = await agent.answer(person(), '', { today: DEC28, callModel });
  assert.equal(a.source, 'template');
});

test('AI 답이 자료 안의 값만 쓰면 그대로 내보낸다', async () => {
  const callModel = async () => `입력한 내용으로 보면 교통비 환급은 대상일 수 있어요. K-패스 카드를 등록하고 월 15회 이상 이용하면 청년 환급률 30%가 적용돼요.\n${CLOSING}`;
  const a = await agent.answer(person(), '', { today: DEC28, callModel });
  assert.equal(a.source, 'ai', a.problems.join(', '));
});

test('AI 호출이 실패해도 답이 나온다', async () => {
  const callModel = async () => { throw new Error('연결 안 됨'); };
  const a = await agent.answer(person(), '', { today: DEC28, callModel });
  assert.equal(a.source, 'template');
  assert.ok(a.text.includes(CLOSING));
});
