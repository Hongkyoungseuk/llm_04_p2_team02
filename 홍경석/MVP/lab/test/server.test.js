// 서버를 잠깐 켜서 화면과 요청을 검사한다. 메일은 보내지 않는다.
import assert from 'node:assert/strict';
import test from 'node:test';
import { createApp } from '../server.js';

async function open(t, email) {
  const server = createApp({ email }).listen(0, '127.0.0.1');
  await new Promise((resolve) => server.once('listening', resolve));
  t.after(() => server.close());
  const base = `http://127.0.0.1:${server.address().port}`;
  const post = (body) => fetch(`${base}/api/send/email`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body });
  return { base, post };
}

const good = { service: 'gmail', from: 'me@example.com', password: 'abcd efgh', to: ' a@example.com ', subject: '제목', text: '내용' };

test('시험 화면은 열리고 서버 파일은 열리지 않는다', async (t) => {
  const { base } = await open(t);
  for (const path of ['/', '/index.html', '/style.css', '/send/public/email.html', '/send/public/share.js', '/send/public/email.js']) {
    assert.equal((await fetch(base + path)).status, 200, path);
  }
  for (const path of ['/server.js', '/package.json', '/.env', '/.env.example', '/send/src/email.js', '/send/public/..%2fsrc/email.js']) {
    assert.notEqual((await fetch(base + path)).status, 200, path);
  }
});

test('확인을 마친 값만 발송 함수로 넘긴다', async (t) => {
  const sent = [];
  const { post } = await open(t, async (mail) => sent.push(mail));
  const response = await post(JSON.stringify({ ...good, bcc: 'b@example.com' }));
  assert.equal(response.status, 200);
  assert.deepEqual(sent, [{ service: 'gmail', name: '', from: 'me@example.com', password: 'abcdefgh', to: 'a@example.com', subject: '제목', text: '내용' }]);
});

test('잘못 적은 요청은 이유를 알려주고 보내지 않는다', async (t) => {
  let count = 0;
  const { post } = await open(t, async () => { count += 1; });
  const cases = [
    [{ ...good, to: '' }, /받는 주소/],
    [{ ...good, password: '' }, /앱 비밀번호/],
    [{ ...good, subject: '' }, /제목/],
    [{ ...good, text: '' }, /내용/],
  ];
  for (const [body, message] of cases) {
    const response = await post(JSON.stringify(body));
    assert.equal(response.status, 400);
    assert.match((await response.json()).error, message);
  }
  const broken = await post('{');
  assert.deepEqual([broken.status, await broken.json()], [400, { error: '요청을 읽을 수 없어요.' }]);
  assert.equal(count, 0);
});

test('발송에 실패하면 자세한 오류는 숨기고, 기록에 주소를 남기지 않는다', async (t) => {
  const log = t.mock.method(console, 'error', () => {});
  const { post } = await open(t, async () => { throw Object.assign(new Error('a@example.com 거부'), { code: 'EAUTH' }); });
  const response = await post(JSON.stringify(good));
  assert.equal(response.status, 502);
  assert.doesNotMatch((await response.json()).error, /example|EAUTH/);
  assert.deepEqual(log.mock.calls[0].arguments, ['이메일 발송 실패:', 'EAUTH']);
});
