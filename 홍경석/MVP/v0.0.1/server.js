import express from 'express';
import { fileURLToPath } from 'node:url';
import { ask, tagNames } from './src/ask.js';
import { cleanState } from './src/chat.js';
import { toItem } from './src/present.js';

const PORT = Number(process.env.PORT) || 3000;
const MAX_LENGTH = 300;
const apiKey = process.env.GEMINI_API_KEY;
if (!apiKey) {
  console.error('.env에 GEMINI_API_KEY가 없습니다.');
  process.exit(1);
}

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
  try {
    const { type, text, items = [], more = [], followUp = null, state } = await ask(message, cleanState(req.body.state, tagNames), apiKey);
    res.json({ type, text, items: items.map(toItem), more: more.map(toItem), followUp, state });
  } catch (error) {
    // 질문 내용은 기록하지 않는다.
    console.error('답변 실패:', error.message);
    res.status(503).json({ error: 'AI 서버가 붐벼 답을 받지 못했어요. 잠시 뒤 다시 보내 주세요.' });
  }
});

app.use((error, req, res, next) => {
  res.status(error.status ?? 500).json({ error: '요청을 읽을 수 없어요.' });
});

// 이 컴퓨터에서만 접속할 수 있다.
app.listen(PORT, '127.0.0.1', () => console.log(`http://localhost:${PORT} 에서 열렸습니다.`));
