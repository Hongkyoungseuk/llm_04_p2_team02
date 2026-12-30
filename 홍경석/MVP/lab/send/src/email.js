// 화면에서 적은 계정으로 메일 서버에 로그인해 이메일을 보낸다. 비밀번호는 저장하지 않는다.
import nodemailer from 'nodemailer';

// 정해 둔 메일 서버에만 접속한다. 비밀번호가 엉뚱한 곳으로 가지 않게 한다.
export const SERVERS = {
  gmail: { host: 'smtp.gmail.com', port: 465, secure: true },
  naver: { host: 'smtp.naver.com', port: 465, secure: true },
};
// 메일 서비스마다 부르는 이름과, 로그인이 안 될 때 확인할 것이 다르다.
const PASSWORD_NAME = { gmail: '앱 비밀번호', naver: '애플리케이션 비밀번호' };
const LOGIN_CHECK = { gmail: '', naver: ' 네이버 메일 환경설정에서 IMAP/SMTP가 "사용함"인지도 확인해 주세요.' };
export const MAX_NAME = 50;
const WAIT_MS = 10_000;

const fail = (status, text) => Object.assign(new Error(text), { status });

// 주소 하나만 받는다. 쉼표 등으로 여러 명에게 보내지 못하게 한다.
function cleanAddress(value, message) {
  const address = typeof value === 'string' ? value.trim() : '';
  if (address.length > 254 || !/^[^\s@,;:<>()"]+@[^\s@,;:<>()"]+\.[^\s@,;:<>()"]+$/.test(address)) throw fail(400, message);
  return address;
}

// "홍두깨 <주소>"처럼 적어도 이름만 남긴다. 주소까지 이름에 들어가면 받는 쪽에 이름이 제대로 보이지 않는다.
// 한 줄이어야 해서 줄바꿈은 빈칸으로 바꾼다.
const cleanName = (value) => (typeof value === 'string' ? value.trim().replace(/\s+/g, ' ').replace(/ ?<[^<>]*>?$/, '').replace(/^"(.*)"$/, '$1') : '');

export function readEmail(input) {
  const service = input?.service;
  if (typeof service !== 'string' || !Object.hasOwn(SERVERS, service)) throw fail(400, '메일 서비스를 골라 주세요.');
  // 이름은 비워 둘 수 있다.
  const name = cleanName(input.name);
  if (name.length > MAX_NAME) throw fail(400, `보내는 이름을 ${MAX_NAME}자까지 적어 주세요.`);
  const from = cleanAddress(input.from, '보내는 주소를 확인해 주세요.');
  // 앱 비밀번호는 네 글자씩 띄어 보여주므로 빈칸을 지운다.
  const password = typeof input.password === 'string' ? input.password.replace(/\s/g, '') : '';
  if (!password || password.length > 100) throw fail(400, `${PASSWORD_NAME[service]}를 적어 주세요.`);
  const to = cleanAddress(input.to, '받는 주소를 확인해 주세요. 한 명에게만 보낼 수 있어요.');
  return { service, name, from, password, to };
}

// 테스트에서는 servers에 가짜 메일 서버를 넣는다.
export async function sendEmail({ service, name, from, password, to, subject, text }, servers = SERVERS) {
  const transport = nodemailer.createTransport({
    ...servers[service],
    auth: { user: from, pass: password },
    connectionTimeout: WAIT_MS,
    greetingTimeout: WAIT_MS,
    socketTimeout: WAIT_MS,
  });
  try {
    await transport.sendMail({ from: name ? { name, address: from } : from, to, subject, text });
  } catch (error) {
    if (error.code === 'EAUTH') throw fail(400, `로그인하지 못했어요. 메일 서비스, 보내는 주소, ${PASSWORD_NAME[service]}를 확인해 주세요.${LOGIN_CHECK[service]}`);
    throw error;
  } finally {
    transport.close();
  }
}
