// 화면에서 적은 제목과 내용을 확인하고 다듬는다. 이메일과 Slack이 같이 쓴다.
export const MAX_SUBJECT = 100;
export const MAX_TEXT = 2000;

// 사용자가 고칠 수 있는 잘못이라 서버가 그대로 안내할 수 있게 400을 단다.
const badRequest = (text) => Object.assign(new Error(text), { status: 400 });

const clean = (value) => (typeof value === 'string' ? value.trim() : '');

// Slack 메시지는 제목이 없어 내용만 쓴다.
export function readText(input) {
  const text = clean(input?.text);
  if (!text || text.length > MAX_TEXT) throw badRequest(`내용을 1~${MAX_TEXT}자로 적어 주세요.`);
  return text;
}

export function buildMessage(input) {
  // 메일 제목은 한 줄이어야 해서 줄바꿈을 빈칸으로 바꾼다.
  const subject = clean(input?.subject).replace(/\s+/g, ' ');
  if (!subject || subject.length > MAX_SUBJECT) throw badRequest(`제목을 1~${MAX_SUBJECT}자로 적어 주세요.`);
  return { subject, text: readText(input) };
}
