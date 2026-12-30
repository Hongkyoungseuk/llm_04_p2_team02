// 화면에서 적은 웹훅 주소로 Slack 메시지를 보낸다. 웹훅 주소는 저장하지 않는다.
const WAIT_MS = 10_000;

const fail = (status, text) => Object.assign(new Error(text), { status });

export function readSlack(input) {
  const webhook = typeof input?.webhook === 'string' ? input.webhook.trim() : '';
  // Slack의 웹훅 주소에만 접속한다. 서버가 다른 사이트로 요청을 보내지 못하게 한다.
  if (webhook.length > 200 || !/^https:\/\/hooks\.slack\.com\/services\/\w+\/\w+\/\w+$/.test(webhook)) {
    throw fail(400, '웹훅 주소를 확인해 주세요. https://hooks.slack.com/services/로 시작해요.');
  }
  return { webhook };
}

// Slack이 특별하게 읽는 세 글자를 바꾼다. <!channel>을 적어도 모두에게 알림이 가지 않는다.
const escape = (text) => text.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;');

// 테스트에서는 request에 실제로 보내지 않는 함수를 넣는다.
export async function sendSlack({ webhook, text }, request = fetch) {
  let response;
  try {
    response = await request(webhook, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ text: escape(text) }),
      redirect: 'error',
      signal: AbortSignal.timeout(WAIT_MS),
    });
  } catch {
    // 원래 오류에는 웹훅 주소가 들어 있을 수 있어 넘기지 않는다.
    throw Object.assign(new Error('Slack에 접속하지 못함'), { code: 'SLACK_CONNECT' });
  }
  if (response.ok) return;
  if ([403, 404, 410].includes(response.status)) throw fail(400, 'Slack이 받지 않았어요. 웹훅 주소가 맞는지, 웹훅이나 채널이 없어지지 않았는지 확인해 주세요.');
  if (response.status === 429) throw fail(429, '짧은 시간에 너무 많이 보냈어요. 잠시 뒤 다시 보내 주세요.');
  throw Object.assign(new Error('Slack 오류'), { code: `SLACK_${response.status}` });
}
