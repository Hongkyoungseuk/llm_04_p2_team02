// 챗봇1이 뽑은 조건을 모아 되묻거나 검색한다.
import { DISTRICTS } from './extract.js';
import { search } from './search.js';

export const QUESTIONS = {
  tags: '어떤 지원을 찾으세요? 예: 월세, 취업, 대출, 교통비',
  age: '나이를 알려주시면 더 정확하게 찾을 수 있어요. 만 나이로 몇 살인가요?',
};

const NOTICE = '저는 광주광역시 청년 정책을 찾아 주는 챗봇이에요. 나이와 필요한 지원을 알려주세요. 예: "북구 사는 27살인데 월세 지원 있어?"';
const OUTSIDE = '지금은 광주광역시에 살거나 광주로 이사 올 분이 받을 수 있는 정책만 찾아드려요. 다른 지역 정책은 온통청년(youthcenter.go.kr)에서 찾아보세요.';
const CHECK = '조건이 맞을 수 있는 정책이에요. 실제로 받을 수 있는지는 공식 페이지에서 꼭 확인하세요.';
const NOTHING = '조건에 맞는 정책을 찾지 못했어요. 찾는 지원을 바꿔서 물어봐 주세요.';

export const newState = () => ({ district: null, age: null, tags: [], asked: [], lastAsked: null });

// 브라우저가 보내온 조건은 믿지 않고 쓸 수 있는 값만 남긴다.
export function cleanState(input, tagNames) {
  const slots = Object.keys(QUESTIONS);
  return {
    district: DISTRICTS.includes(input?.district) ? input.district : null,
    age: Number.isInteger(input?.age) && input.age > 0 && input.age < 120 ? input.age : null,
    tags: Array.isArray(input?.tags) ? input.tags.filter((tag) => tagNames.includes(tag)) : [],
    asked: Array.isArray(input?.asked) ? input.asked.filter((slot) => slots.includes(slot)) : [],
    lastAsked: slots.includes(input?.lastAsked) ? input.lastAsked : null,
  };
}

export function reply(found, state, policies, today) {
  const next = { ...state, asked: [...state.asked], lastAsked: null };
  if (found.elsewhere) return { type: 'notice', text: OUTSIDE, state };
  const hasNew = found.district || found.age !== null || found.tags.length > 0;
  if (!found.onTopic && !hasNew && !found.declined) {
    return { type: 'notice', text: NOTICE, state };
  }

  if (found.district) next.district = found.district;
  if (found.age !== null && found.age > 0 && found.age < 120) next.age = found.age;
  if (found.tags.length) next.tags = found.tags;

  const missing = [
    !next.tags.length && 'tags',
    next.age === null && 'age',
  ].find((slot) => slot && !next.asked.includes(slot));
  if (missing && !found.declined) {
    next.asked.push(missing);
    next.lastAsked = missing;
    return { type: 'ask', slot: missing, text: QUESTIONS[missing], state: next };
  }

  const result = search(policies, next, today);
  next.asked = [];
  return { type: 'results', text: result.total ? CHECK : NOTHING, ...result, state: next };
}
