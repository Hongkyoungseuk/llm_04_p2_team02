import express from 'express';
import { fileURLToPath } from 'node:url';
import { ask, needsAi, tagNames } from './src/ask.js';
import { cleanState, failText } from './src/chat.js';
import { PER_MINUTE, createLimiter } from './src/limit.js';
import { knownAgeText, toItem } from './src/present.js';

const PORT = Number(process.env.PORT) || 3000;
const MAX_LENGTH = 300;
// 버셀에서는 버셀이 서버를 켜고, public 폴더와 보안 헤더는 vercel.json이 맡는다.
const onVercel = Boolean(process.env.VERCEL);
const allow = createLimiter();

const app = express();
app.disable('x-powered-by');
app.use((req, res, next) => {
  res.set('Content-Security-Policy', "default-src 'self'");
  next();
});
app.use(express.static(fileURLToPath(new URL('./public', import.meta.url))));
app.use(express.json({ limit: '10kb' }));

app.post('/api/chat', async (req, res) => {
  const message = typeof req.body?.message === 'string' ? req.body.message.trim() : '';
  if (!message || message.length > MAX_LENGTH) {
    return res.status(400).json({ error: `질문을 1~${MAX_LENGTH}자로 적어 주세요.` });
  }
  const before = cleanState(req.body.state, tagNames);
  // 접속 주소 헤더는 버셀이 직접 넣은 것만 믿는다.
  const address = (onVercel && req.get('x-real-ip')) || req.socket.remoteAddress;
  if (needsAi(message, before) && !allow(address)) {
    return res.status(429).json({ error: `새 질문은 1분에 ${PER_MINUTE}번까지 할 수 있어요. 잠시 뒤에 다시 보내 주세요.` });
  }
  try {
    const { type, text, items = [], more = [], followUp = null, state } = await ask(message, before);
    res.json({ type, text, items: items.map(toItem), more: more.map(toItem), followUp, knownAge: knownAgeText(state), state });
  } catch (error) {
    // 질문 내용은 기록하지 않는다.
    console.error('답변 실패:', error.status ?? error.message, error.daily ? '(하루 한도)' : '');
    res.status(error.status === 429 ? 429 : 503).json({ error: failText(error) });
  }
});

app.use((error, req, res, next) => {
  res.status(error.status ?? 500).json({ error: '요청을 읽을 수 없어요.' });
});

if (!process.env.GEMINI_API_KEY) {
  console.error('GEMINI_API_KEY가 없습니다. 예시 질문만 답할 수 있습니다.');
}
// 내 컴퓨터에서는 이 컴퓨터에서만 접속할 수 있게 연다.
if (!onVercel) {
  app.listen(PORT, '127.0.0.1', () => console.log(`http://localhost:${PORT} 에서 열렸습니다.`));
}

export default app;
