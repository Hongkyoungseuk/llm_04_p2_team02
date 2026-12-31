// 옮긴 규칙이 앱의 정답 40개와 같은 답을 내는지 대조한다. (app/test/rules_match_test.dart를 옮김)
// 정답(cases.json)은 박홍 님의 조건 고르기 시안을 2026-12-29로 돌려 뽑은 것이다.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { Answers, tagsOf } from '../public/rules/answers.js';
import { makeCatalog } from '../public/rules/catalog.js';
import { Result } from '../public/rules/result.js';
import { day, ids, readData, readFixture } from './helpers.js';

const today = day(2026, 12, 29);
// 시안을 뽑은 뒤에 원문을 다시 확인해 고친 자료는, 고치기 전의 것으로 되돌려서 규칙만 대조한다.
const before = new Map(readFixture('before_fix').map((s) => [s.id, s]));
const { closed, ...guide } = readData('guide');
const catalog = makeCatalog({ youth: readData('youth').map((s) => before.get(s.id) ?? s), senior: readData('senior'), guide });

function answersOf({ kid, none, ...json }) {
  const [kidYear, kidMonth] = kid?.split('-').map(Number) ?? [null, null];
  return new Answers({ ...json, kidYear, kidMonth, noFamily: none });
}

// 정답에 적힌 칸 이름으로 바꾼다.
const plain = (x) => ({
  id: x.id, f: x.field, name: x.name, short: x.short, icon: x.icon, v: x.verdict, yes: x.yes, ask: x.ask,
  get: x.get, when: x.when, quote: x.quote, url: x.url, src: x.source, amt: x.amount, tag: x.tag, pay: x.pay, fund: x.fund,
  g: x.group, who: x.who, near: Number(x.elsewhere), open: Number(x.open), end: Number(x.endsSoon(today)), loan: x.loan, month: x.month,
});

// 시안을 뽑은 뒤 앱에서 일부러 바꾼 곳
function expected(x, a) {
  const want = { ...x };
  if (x.url) want.url = x.url.replace('www.광주아이키움.kr', 'www.xn--hc0by27bu6atul3dc6t.kr');
  // 모시는 부모님이 다른 곳에 산다고 골랐으면, "부모와 따로 사나요?"를 다시 묻지 않는다.
  if (a.has('parent') && a.pick.parentSame === 'no' && ['a5', 'a30'].includes(x.id)) {
    want.yes = [...x.yes, '부모님과 따로 삽니다.'];
    want.ask = x.ask
      .filter((t) => t !== '부모와 따로 살고 있나요?')
      .map((t) => (t === '부모와 따로 살고, 주 28시간 이상 일하나요?' ? '주 28시간 이상 일하나요?' : t));
  }
  // 이미 끝난 지원은 "곧 끝나는 지원"에 넣지 않는다.
  if (x.open === 0 && 'end' in x) want.end = 0;
  return want;
}

const cases = readFixture('cases');

test('정답은 40개다', () => assert.equal(cases.length, 40));

for (const [i, c] of cases.entries()) {
  test(`상황 ${i + 1}: ${c.tags.join(', ')}`, () => {
    const a = answersOf(c.answers), r = new Result(a, catalog, today);
    assert.deepEqual(ids(r.supports), ids(c.items), '지원');
    for (const [k, x] of c.items.entries()) {
      // 정답의 대부분은 주요 칸(판정, 맞는 조건, 확인할 것 등)만 적혀 있어, 적힌 칸만 비교한다.
      const got = plain(r.supports[k]);
      assert.deepEqual(Object.fromEntries(Object.keys(x).map((key) => [key, got[key]])), expected(x, a), x.id);
    }
    assert.deepEqual(tagsOf(a), c.tags, '소개');
    assert.deepEqual(r.rank.map((x) => [x.field, x.percent, x.why, x.bySituation]), c.rank, '비율');
    assert.deepEqual(r.recommended.map((x) => x.field), c.rec, '추천');
    assert.deepEqual(r.others, c.others, '다른 분야');
    for (const [field, want] of Object.entries(c.fields)) assert.deepEqual(ids(r.inField(field)), want, field);
  });
}
