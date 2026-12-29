// AI를 쓰지 않는 검색. 조건에 맞는 정책을 골라 순서를 정한다.
export const MAX_RESULTS = 5;

export const todayInKorea = () => new Date().toLocaleDateString('sv-SE', { timeZone: 'Asia/Seoul' });

function regionMatches(policy, { sido, district }) {
  if (!sido) return true;
  return policy.region.some((region) => {
    if (region === '전국' || region === sido) return true;
    if (!region.startsWith(`${sido} `)) return false;
    return !district || region === `${sido} ${district}`;
  });
}

function ageMatches(policy, age) {
  if (age === null || policy.ageStatus !== 'limited') return true;
  return age >= (policy.ageMin ?? 0) && age <= (policy.ageMax ?? Infinity);
}

const isOpen = (policy, today) => !policy.closed && !(policy.applyEnd && policy.applyEnd < today);

function unknownFields(policy) {
  return [
    policy.ageStatus === 'unknown' && '나이',
    policy.incomeStatus === 'unknown' && '소득',
    policy.applyStatus === 'unknown' && '신청 기간',
  ].filter(Boolean);
}

export function search(policies, { sido = null, district = null, age = null, tags = [] }, today = todayInKorea()) {
  const found = policies
    .filter((policy) => regionMatches(policy, { sido, district }))
    .filter((policy) => ageMatches(policy, age))
    .filter((policy) => isOpen(policy, today))
    .map((policy) => ({
      policy,
      matchedTags: policy.tags.filter((tag) => tags.includes(tag)),
      local: !policy.region.includes('전국'),
      unknown: unknownFields(policy),
      // 구를 말하지 않았는데 구 전용 정책이면 화면에 알려준다.
      onlyFor: !district && policy.region.every((region) => region.includes(' ')) ? policy.region.join(', ') : null,
    }))
    .filter(({ matchedTags }) => tags.length === 0 || matchedTags.length > 0)
    .sort((a, b) =>
      b.matchedTags.length - a.matchedTags.length ||
      Number(b.local) - Number(a.local) ||
      a.unknown.length - b.unknown.length ||
      a.policy.id.localeCompare(b.policy.id));
  return { total: found.length, items: found.slice(0, MAX_RESULTS), more: found.slice(MAX_RESULTS) };
}
