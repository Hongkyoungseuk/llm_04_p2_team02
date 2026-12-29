// AI를 쓰지 않는 검색. 조건에 맞는 정책을 골라 순서를 정한다.
export const MAX_RESULTS = 5;

export const todayInKorea = () => new Date().toLocaleDateString('sv-SE', { timeZone: 'Asia/Seoul' });

// 광주에 사는 사람이 받을 수 있는 정책만 남긴다. 구를 말했으면 다른 구 전용 정책은 뺀다.
function regionMatches(policy, district) {
  return policy.region.some((region) => {
    if (region === '전국' || region === '광주') return true;
    return district ? region === `광주 ${district}` : region.startsWith('광주 ');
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

export function search(policies, { district = null, age = null, tags = [] }, today = todayInKorea()) {
  const found = policies
    .filter((policy) => regionMatches(policy, district))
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
