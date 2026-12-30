// 실제로 보내지 않고 제목과 내용 확인을 검사한다.
import assert from 'node:assert/strict';
import test from 'node:test';
import { MAX_SUBJECT, MAX_TEXT, buildMessage } from '../src/message.js';

test('앞뒤 빈칸만 지우고 내용의 줄바꿈은 그대로 둔다', () => {
  assert.deepEqual(buildMessage({ subject: ' 시험 메일 ', text: '\n첫 줄\n\n둘째 줄 ' }), { subject: '시험 메일', text: '첫 줄\n\n둘째 줄' });
});

test('제목은 한 줄로 만든다', () => {
  assert.equal(buildMessage({ subject: '시험\r\nBcc: a@example.com', text: '내용' }).subject, '시험 Bcc: a@example.com');
});

test('정해진 길이까지만 받는다', () => {
  const longest = { subject: '가'.repeat(MAX_SUBJECT), text: '나'.repeat(MAX_TEXT) };
  assert.deepEqual(buildMessage(longest), longest);
  assert.throws(() => buildMessage({ ...longest, subject: `${longest.subject}가` }), { status: 400, message: /제목/ });
  assert.throws(() => buildMessage({ ...longest, text: `${longest.text}나` }), { status: 400, message: /내용/ });
});

test('제목이나 내용이 없거나 글자가 아니면 만들지 않는다', () => {
  for (const input of [undefined, null, {}, { subject: '제목' }, { text: '내용' }, { subject: ' ', text: '내용' }, { subject: '제목', text: ['내용'] }]) {
    assert.throws(() => buildMessage(input), { status: 400 });
  }
});
