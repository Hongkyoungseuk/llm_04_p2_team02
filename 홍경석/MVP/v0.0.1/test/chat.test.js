import assert from 'node:assert/strict';
import test from 'node:test';
import { newState, reply } from '../src/chat.js';
import { search } from '../src/search.js';

const TODAY = '2026-12-29';
const policy = (id, over = {}) => ({
  id, region: ['광주'], tags: ['월세'], ageStatus: 'limited', ageMin: 19, ageMax: 39,
  incomeStatus: 'none', applyStatus: 'none', applyEnd: null, closed: false, ...over,
});
const none = { onTopic: true, elsewhere: false, district: null, age: null, tags: [], declined: false };
const ids = (policies, conditions) => search(policies, conditions, TODAY).items.map(({ policy: p }) => p.id);
const user = { age: 27, tags: ['월세'] };

test('광주와 전국만 남기고 다른 지역은 뺀다', () => {
  const list = [policy('A'), policy('B', { region: ['전국'] }), policy('C', { region: ['부산'] }), policy('D', { region: ['전남 강진군'] }), policy('F', { region: ['경기 광주시'] }), policy('E', { region: ['광주', '전남'] })];
  assert.deepEqual(ids(list, user), ['A', 'E', 'B']);
});

test('구를 말하면 다른 구 정책을 빼고, 말하지 않으면 대상 구를 알려준다', () => {
  const list = [policy('A', { region: ['광주 북구'] }), policy('B', { region: ['광주 서구'] })];
  assert.deepEqual(ids(list, { ...user, district: '북구' }), ['A']);
  assert.equal(search(list, user, TODAY).items[0].onlyFor, '광주 북구');
});

test('나이가 안 맞으면 빼고, 모르면 남겨서 확인 필요로 표시한다', () => {
  const list = [policy('A'), policy('B', { ageStatus: 'unknown', ageMin: null, ageMax: null }), policy('C', { ageStatus: 'none', ageMin: null, ageMax: null })];
  const { items } = search(list, { ...user, age: 50 }, TODAY);
  assert.deepEqual(items.map(({ policy: p, unknown }) => [p.id, unknown]), [['C', []], ['B', ['나이']]]);
});

test('마감된 정책을 빼고 오늘까지인 정책은 남긴다', () => {
  const list = [policy('A', { closed: true }), policy('B', { applyEnd: '2026-12-28' }), policy('C', { applyEnd: TODAY })];
  assert.deepEqual(ids(list, user), ['C']);
});

test('태그가 많이 맞는 순서로 최대 5개', () => {
  const list = [...'ABCDEF'].map((id) => policy(id)).concat(policy('Z', { tags: ['월세', '대출'] }), policy('X', { tags: ['취업'] }));
  assert.deepEqual(ids(list, { ...user, tags: ['월세', '대출'] }), ['Z', 'A', 'B', 'C', 'D']);
});

test('지역은 묻지 않고 태그, 나이 순서로 하나씩 묻는다', () => {
  const ask = (found, state = newState()) => reply({ ...none, ...found }, state, [policy('A')], TODAY);
  const first = ask({ district: '북구' });
  assert.deepEqual([first.slot, first.state.district], ['tags', '북구']);
  const second = ask({ tags: ['월세'] }, first.state);
  assert.deepEqual([second.slot, second.state.district], ['age', '북구']);
  const third = ask({ age: 27 }, second.state);
  assert.deepEqual([third.type, third.total], ['results', 1]);
});

test('광주 밖에 살면 안내하고 이전 조건을 유지한다', () => {
  const state = { ...newState(), age: 27 };
  const out = reply({ ...none, elsewhere: true, tags: ['월세'] }, state, [policy('A')], TODAY);
  assert.deepEqual([out.type, out.state], ['notice', state]);
});

test('답하지 않으려 하면 있는 조건만으로 찾는다', () => {
  const state = { ...newState(), tags: ['월세'], asked: ['age'], lastAsked: 'age' };
  assert.equal(reply({ ...none, declined: true }, state, [policy('A')], TODAY).type, 'results');
});

test('관계없는 말에는 안내하고 이전 조건을 유지한다', () => {
  const state = { ...newState(), district: '북구', age: 27 };
  const out = reply({ ...none, onTopic: false }, state, [], TODAY);
  assert.deepEqual([out.type, out.state], ['notice', state]);
});
