// 고른 답을 이 기기의 브라우저(localStorage)에만 둔다. 밖으로 보내지 않는다.
// 다문화 가족인지와 "더 고르기"의 답은 Answers.toJSON에서 빠지므로 저장되지 않는다.
import { Answers } from './rules/answers.js';
import { firstMissing } from './rules/steps.js';

const KEY = 'gwangcle.web.v1';

// 저장해 둔 { answers, todos }. 없거나 읽을 수 없으면 null이고, 그러면 처음부터 시작한다.
export function read(storage = globalThis.localStorage) {
  try {
    const saved = JSON.parse(storage.getItem(KEY));
    const answers = Answers.fromJSON(saved.answers);
    return firstMissing(answers) === null ? { answers, todos: new Set(saved.todos) } : null;
  } catch {
    return null;
  }
}

// 다 고른 답만 저장한다. 브라우저가 저장을 막아 두었으면 저장 없이 쓴다.
export function write({ answers, todos }, storage = globalThis.localStorage) {
  if (firstMissing(answers) !== null) return;
  try {
    storage.setItem(KEY, JSON.stringify({ answers, todos: [...todos] }));
  } catch (error) {
    console.warn('저장하지 못함', error);
  }
}

export function clear(storage = globalThis.localStorage) {
  try {
    storage.removeItem(KEY);
  } catch (error) {
    console.warn('지우지 못함', error);
  }
}
