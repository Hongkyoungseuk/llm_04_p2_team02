// Slack에 접속하지 않고 가짜 응답으로 검사한다.
import assert from 'node:assert/strict';
import test from 'node:test';
import { readSlack, sendSlack } from '../src/slack.js';

const webhook = 'https://hooks.slack.com/services/T1/B1/abc';
const answer = (status) => async () => new Response('', { status });

test('Slack 웹훅 주소만 받는다', () => {
  assert.deepEqual(readSlack({ webhook: ` ${webhook} ` }), { webhook });
  const wrong = [
    undefined, '', [webhook],
    'http://hooks.slack.com/services/T1/B1/abc',
    'https://hooks.slack.com/services/T1/B1',
    'https://hooks.slack.com.example.com/services/T1/B1/abc',
    'https://hooks.slack.com@example.com/services/T1/B1/abc',
    'https://example.com/https://hooks.slack.com/services/T1/B1/abc',
    `${webhook}/../../x`,
    `${webhook}\nhttps://example.com`,
  ];
  for (const value of wrong) assert.throws(() => readSlack({ webhook: value }), { status: 400, message: /웹훅 주소/ });
});

test('내용을 Slack 형식으로 보내고, 특별한 글자는 바꾼다', async () => {
  const calls = [];
  await sendSlack({ webhook, text: '*안녕* <!channel>\nA & B' }, async (...args) => { calls.push(args); return new Response('ok'); });
  const [[url, { method, headers, body }]] = calls;
  assert.deepEqual([calls.length, url, method, headers], [1, webhook, 'POST', { 'Content-Type': 'application/json' }]);
  assert.deepEqual(JSON.parse(body), { text: '*안녕* &lt;!channel&gt;\nA &amp; B' });
});

test('Slack이 거절하면 무엇을 확인할지 알려준다', async () => {
  for (const status of [403, 404, 410]) await assert.rejects(sendSlack({ webhook, text: '내용' }, answer(status)), { status: 400, message: /웹훅/ });
  await assert.rejects(sendSlack({ webhook, text: '내용' }, answer(429)), { status: 429 });
  await assert.rejects(sendSlack({ webhook, text: '내용' }, answer(500)), { code: 'SLACK_500' });
});

test('접속하지 못했을 때 오류에 웹훅 주소를 남기지 않는다', async () => {
  const error = await sendSlack({ webhook, text: '내용' }, async () => { throw new TypeError(`fetch ${webhook}`); }).catch((e) => e);
  assert.equal(error.code, 'SLACK_CONNECT');
  assert.ok(!`${error.stack}${error.cause}`.includes('hooks.slack.com'));
});
