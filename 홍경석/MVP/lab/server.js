// 서버: 모든 기능이 같이 쓴다. 시험 화면을 보여주고 기능별 요청을 받는다.
import express from 'express';
import { fileURLToPath } from 'node:url';
import { readEmail, sendEmail } from './send/src/email.js';
import { buildMessage, readText } from './send/src/message.js';
import { readSlack, sendSlack } from './send/src/slack.js';

// v0.0.1(3000)과 함께 켤 수 있게 다른 번호를 쓴다.
const PORT = Number(process.env.PORT) || 3001;
const pathOf = (name) => fileURLToPath(new URL(name, import.meta.url));

// 보내기 요청을 처리하고 결과를 화면에 알려준다. run이 확인과 발송을 한다.
const handle = (label, run) => async (req, res) => {
  try {
    await run(req.body);
    res.json({ ok: true });
  } catch (error) {
    if (error.status) return res.status(error.status).json({ error: error.message });
    // 주소, 비밀번호, 내용은 기록하지 않는다.
    console.error(`${label} 발송 실패:`, error.code ?? error.name);
    res.status(502).json({ error: '보내지 못했어요. 잠시 뒤 다시 보내 주세요.' });
  }
};

// 테스트에서는 실제로 보내지 않는 함수를 대신 넣는다.
export function createApp({ email = sendEmail, slack = sendSlack } = {}) {
  const app = express();
  app.disable('x-powered-by');
  app.use((req, res, next) => {
    res.set('Content-Security-Policy', "default-src 'self'");
    next();
  });

  // 화면 파일만 하나씩 연다. lab 폴더를 통째로 열면 서버 코드까지 보인다.
  app.get(['/', '/index.html'], (req, res) => res.sendFile(pathOf('./index.html')));
  app.get('/style.css', (req, res) => res.sendFile(pathOf('./style.css')));
  app.use('/send/public', express.static(pathOf('./send/public')));

  app.use(express.json({ limit: '10kb' }));

  app.post('/api/send/email', handle('이메일', (body) => email({ ...readEmail(body), ...buildMessage(body) })));
  app.post('/api/send/slack', handle('Slack', (body) => slack({ ...readSlack(body), text: readText(body) })));

  app.use((error, req, res, next) => {
    res.status(error.status ?? 500).json({ error: '요청을 읽을 수 없어요.' });
  });
  return app;
}

// npm start로 켤 때만 연다. 이 컴퓨터에서만 접속할 수 있다.
if (process.argv[1] === fileURLToPath(import.meta.url)) {
  createApp().listen(PORT, '127.0.0.1', (error) => {
    if (error) throw error;
    console.log(`http://localhost:${PORT} 에서 열렸습니다.`);
  });
}
