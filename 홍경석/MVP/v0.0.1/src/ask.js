// 질문 한 번을 처리한다: 챗봇1 → 되묻기 또는 검색.
import { readFile } from 'node:fs/promises';
import { EXTRACT_THINKING, MODELS } from '../config/models.js';
import { QUESTIONS, reply } from './chat.js';
import { EXTRACT_SYSTEM, buildExtractPrompt, extractSchema } from './extract.js';
import { askJson } from './gemini.js';

const readJson = async (path) => JSON.parse(await readFile(new URL(path, import.meta.url), 'utf8'));
const tagConfig = await readJson('../config/tags.json');
const policies = await readJson('../data/policies.json');
export const tagNames = Object.keys(tagConfig.tags);
const schema = extractSchema(tagNames);

export async function ask(message, state, apiKey) {
  const found = await askJson({
    model: MODELS.extract,
    system: EXTRACT_SYSTEM,
    prompt: buildExtractPrompt(message, QUESTIONS[state.lastAsked], tagConfig),
    schema,
    apiKey,
    thinkingLevel: EXTRACT_THINKING,
    // 사용자가 기다리므로 오래 끌지 않는다.
    maxTries: 2,
    timeoutMs: 15_000,
  });
  return { found, ...reply(message, found, state, policies) };
}
