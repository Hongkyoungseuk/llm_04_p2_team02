// 챗봇1이 뽑은 조건을 모아 되묻거나 검색한다.
import { SIDO } from './extract.js';
import { search } from './search.js';

export const QUESTIONS = {
  gwangju: '어느 광주인가요? 광주광역시인지 경기도 광주시인지 알려주세요.',
  region: '어느 지역에 살고 있거나 살 예정인가요?',
  tags: '어떤 지원을 찾으세요? 예: 월세, 취업, 대출, 교통비',
  age: '나이를 알려주시면 더 정확하게 찾을 수 있어요. 만 나이로 몇 살인가요?',
};

const NOTICE = '저는 청년 정책을 찾아 주는 챗봇이에요. 지역, 나이, 필요한 지원을 알려주세요. 예: "광주광역시 사는 27살인데 월세 지원 있어?"';
const CHECK = '조건이 맞을 수 있는 정책이에요. 실제로 받을 수 있는지는 공식 페이지에서 꼭 확인하세요.';
const NOTHING = '조건에 맞는 정책을 찾지 못했어요. 지역이나 찾는 지원을 바꿔서 물어봐 주세요.';

export const newState = () => ({ sido: null, district: null, age: null, tags: [], asked: [], lastAsked: null });

// 브라우저가 보내온 조건은 믿지 않고 쓸 수 있는 값만 남긴다.
export function cleanState(input, tagNames) {
  const text = (value) => (typeof value === 'string' && value.length <= 20 ? value : null);
  const slots = Object.keys(QUESTIONS);
  return {
    sido: SIDO.includes(input?.sido) ? input.sido : null,
    district: text(input?.district),
    age: Number.isInteger(input?.age) && input.age > 0 && input.age < 120 ? input.age : null,
    tags: Array.isArray(input?.tags) ? input.tags.filter((tag) => tagNames.includes(tag)) : [],
    asked: Array.isArray(input?.asked) ? input.asked.filter((slot) => slots.includes(slot)) : [],
    lastAsked: slots.includes(input?.lastAsked) ? input.lastAsked : null,
  };
}

// "광주"만으로는 광주광역시와 경기도 광주시를 구분할 수 없다. AI에게 맡기지 않고 코드로 확인한다.
const GWANGJU_CLEAR = /광주\s*광역시|전남\s*광주|경기|동구|서구|남구|북구|광산구/;
const gwangjuUnclear = (message) => message.includes('광주') && !GWANGJU_CLEAR.test(message);

export function reply(message, found, state, policies, today) {
  const next = { ...state, asked: [...state.asked], lastAsked: null };
  const hasNew = found.sido || found.district || found.age !== null || found.tags.length > 0;
  if (!found.onTopic && !hasNew && !found.declined) {
    return { type: 'notice', text: NOTICE, state };
  }

  const unclear = gwangjuUnclear(message) && !(state.sido === '광주' || state.district === '광주시');
  if (found.sido && !unclear) {
    next.sido = found.sido;
    next.district = found.district;
  } else if (found.district && state.sido) {
    next.district = found.district;
  }
  if (found.age !== null && found.age > 0 && found.age < 120) next.age = found.age;
  if (found.tags.length) next.tags = found.tags;

  const missing = [
    unclear && 'gwangju',
    !next.sido && !unclear && 'region',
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
