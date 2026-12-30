// 이 컴퓨터 안에 가짜 메일 서버를 켜서 검사한다. 실제 메일은 보내지 않는다.
import assert from 'node:assert/strict';
import { createServer } from 'node:net';
import test from 'node:test';
import { MAX_NAME, readEmail, sendEmail } from '../src/email.js';

const good = { service: 'gmail', from: 'me@example.com', password: 'abcd efgh ijkl mnop', to: ' you@example.com ' };

test('주소를 다듬고 앱 비밀번호의 빈칸을 지운다', () => {
  assert.deepEqual(readEmail(good), { service: 'gmail', name: '', from: 'me@example.com', password: 'abcdefghijklmnop', to: 'you@example.com' });
});

test('보내는 이름은 한 줄로 만들고 정해진 길이까지만 받는다', () => {
  assert.equal(readEmail({ ...good, name: ' 광주\r\nBcc: a@example.com ' }).name, '광주 Bcc: a@example.com');
  assert.equal(readEmail({ ...good, name: '가'.repeat(MAX_NAME) }).name.length, MAX_NAME);
  assert.throws(() => readEmail({ ...good, name: '가'.repeat(MAX_NAME + 1) }), { status: 400, message: /보내는 이름/ });
});

test('이름 칸에 주소까지 적어도 이름만 쓴다', () => {
  for (const name of ['홍두깨', '홍두깨 <me@example.com>', '홍두깨<me@example.com>', '"홍두깨" <me@example.com>', '홍두깨 <me@exam']) {
    assert.equal(readEmail({ ...good, name }).name, '홍두깨');
  }
  assert.equal(readEmail({ ...good, name: '<me@example.com>' }).name, '');
});

test('필요한 값이 없거나 잘못되면 무엇을 고칠지 알려준다', () => {
  const cases = [
    [undefined, /메일 서비스/],
    [{ ...good, service: 'smtp.example.com' }, /메일 서비스/],
    [{ ...good, service: 'toString' }, /메일 서비스/],
    [{ ...good, from: 'me' }, /보내는 주소/],
    [{ ...good, password: '  ' }, /^앱 비밀번호/],
    [{ ...good, service: 'naver', password: '' }, /^애플리케이션 비밀번호/],
    [{ ...good, to: '' }, /받는 주소/],
    [{ ...good, to: ['you@example.com'] }, /받는 주소/],
    [{ ...good, to: 'a@example.com, b@example.com' }, /받는 주소/],
  ];
  for (const [input, message] of cases) assert.throws(() => readEmail(input), { status: 400, message });
});

// 로그인을 받고 편지를 모아 두는 가장 단순한 메일 서버.
async function fakeServer(t, password) {
  const got = { commands: [], letter: '' };
  const server = createServer((socket) => {
    let reading = false;
    let rest = '';
    socket.on('error', () => {});
    socket.write('220 fake\r\n');
    socket.on('data', (data) => {
      const lines = (rest + data).split('\r\n');
      rest = lines.pop();
      for (const line of lines) {
        if (reading) {
          if (line !== '.') { got.letter += `${line}\n`; continue; }
          reading = false;
          socket.write('250 ok\r\n');
          continue;
        }
        got.commands.push(line);
        if (line.startsWith('EHLO')) socket.write('250-fake\r\n250 AUTH PLAIN\r\n');
        else if (line.startsWith('AUTH PLAIN')) {
          const [, , pass] = Buffer.from(line.split(' ')[2], 'base64').toString().split('\0');
          socket.write(pass === password ? '235 ok\r\n' : '535 no\r\n');
        } else if (line === 'DATA') { reading = true; socket.write('354 go\r\n'); }
        else if (line === 'QUIT') socket.end('221 bye\r\n');
        else socket.write('250 ok\r\n');
      }
    });
  });
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  t.after(() => server.close());
  const fake = { host: '127.0.0.1', port: server.address().port, secure: false };
  return { got, servers: { gmail: fake, naver: fake } };
}

const mail = { ...readEmail(good), subject: '시험 메일', text: '첫 줄\n둘째 줄' };

test('로그인한 뒤 받는 사람 한 명에게 제목과 내용을 보낸다', async (t) => {
  const { got, servers } = await fakeServer(t, 'abcdefghijklmnop');
  await sendEmail(mail, servers);
  assert.deepEqual(got.commands.filter((line) => /^(MAIL|RCPT)/.test(line)), ['MAIL FROM:<me@example.com>', 'RCPT TO:<you@example.com>']);
  assert.match(got.letter, /^From: me@example.com$/m);
  assert.match(got.letter, /^To: you@example.com$/m);
  // 한글은 메일 안에서 base64 글자로 바뀐다.
  const [head, body] = got.letter.split('\n\n');
  assert.equal(Buffer.from(head.match(/^Subject: =\?UTF-8\?B\?(.+)\?=$/m)[1], 'base64').toString(), '시험 메일');
  assert.equal(Buffer.from(body, 'base64').toString().replaceAll('\r\n', '\n').trim(), '첫 줄\n둘째 줄');
  assert.ok(!got.letter.includes('abcdefghijklmnop'));
});

test('이름을 적으면 이름과 주소를 함께 보내고, 로그인은 주소로 한다', async (t) => {
  const { got, servers } = await fakeServer(t, 'abcdefghijklmnop');
  await sendEmail({ ...mail, name: 'hi' }, servers);
  assert.match(got.letter, /^From: hi <me@example.com>$/m);
  // 이름에 다른 주소를 적어도 실제 보내는 주소는 바뀌지 않는다.
  await sendEmail({ ...mail, name: 'x <other@example.com>' }, servers);
  assert.match(got.letter, /^From: "x <other@example.com>" <me@example.com>$/m);
  assert.deepEqual(got.commands.filter((line) => line.startsWith('MAIL')), ['MAIL FROM:<me@example.com>', 'MAIL FROM:<me@example.com>']);
});

test('비밀번호가 틀리면 보내지 않고 로그인 문제라고 알려준다', async (t) => {
  const { got, servers } = await fakeServer(t, '다른 비밀번호');
  await assert.rejects(sendEmail(mail, servers), { status: 400, message: /로그인하지 못했어요.* 앱 비밀번호를 확인해 주세요\.$/ });
  await assert.rejects(sendEmail({ ...mail, service: 'naver' }, servers), { status: 400, message: /애플리케이션 비밀번호.*IMAP\/SMTP/ });
  assert.equal(got.letter, '');
});
