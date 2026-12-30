# lab 기능 참조

"lab 폴더에서 OO 기능을 참조해서 넣어 줘"라는 말을 들었을 때 보는 문서다. 아래 표에서 기능을 찾고, **그 기능 카드에 적힌 파일만** 읽는다. 원리가 궁금할 때만 설명 문서를 연다.

| 기능 | 이렇게도 부름 | 카드 | 원리 |
|---|---|---|---|
| 이메일 보내기 | 메일, 공유, Gmail, 네이버 메일 | [이메일](#이메일-보내기) | [send/email.md](send/email.md) |
| Slack 메시지 보내기 | 슬랙, 웹훅, 채널 알림 | [Slack](#slack-메시지-보내기) | [send/slack.md](send/slack.md) |

## 옮기는 순서

1. 어느 버전 폴더에 넣을지 확인한다. 그 폴더의 `CLAUDE.md`가 있으면 그 규칙이 먼저다. `v0.0.1`은 사용자가 직접 말할 때만 고친다.
2. 카드의 "먼저 물을 것"을 사용자에게 확인한다.
3. 카드의 파일을 대상 폴더로 **복사**한다. `../lab/...`을 `import`하지 않는다. 배포할 때 버전 폴더만 올라가면 lab 파일이 없어서 멈춘다.
4. "공통으로 바꿀 것"과 카드의 "바꿀 것"을 적용한다.
5. 테스트도 같이 복사해 `import` 경로를 고치고 `npm test`를 돌린다. 테스트는 실제로 보내지 않는다.
6. 실제 발송은 사용자가 직접 확인한다. 비밀번호와 웹훅 주소는 묻거나 채팅에 적게 하지 않고, 사용자가 `.env`에 적게 한다.

lab의 파일은 시험용 원본이므로 옮기면서 고치지 않는다.

## 공통으로 바꿀 것

lab은 내 컴퓨터에서 혼자 쓰는 시험용이라 공개된 챗봇과 다르다.

| lab | 챗봇 |
|---|---|
| 계정, 비밀번호, 웹훅 주소를 화면에서 적음 | 서버의 `.env`에서 읽음. `.env.example`에는 이름만 적음 |
| 제목과 내용을 화면에서 적음 | 화면은 무엇을 보낼지(정책 `id` 등)만 보내고, 글은 서버가 저장된 값으로 만듦 |
| 발송 오류를 자세히 알려줌 | "보내지 못했어요"만 보여줌. lab의 안내는 앱 비밀번호 등을 말하는 관리자용이다 |
| 횟수 제한 없음 | 접속 주소마다 제한함. `v0.0.1/src/limit.js`의 `createLimiter`를 쓸 수 있음 |

### 부딪히는 곳

- **`send/public/share.js`를 챗봇 화면에 그대로 넣지 않는다.** `v0.0.1/public/app.js`와 `form`, `send` 이름이 겹쳐 화면이 멈춘다. 보내는 동안과 성공한 뒤에 버튼을 끄는 방법(`sending`, `changed`)만 참고해 `app.js`에 넣는다.
- 서버 요청은 `express.json()`보다 뒤, 오류를 처리하는 `app.use((error, ...))`보다 앞에 넣는다.
- HTML 안에 스크립트를 쓰지 않는다. 보안 헤더(`default-src 'self'`)가 막는다.
- `createLimiter`는 서버 메모리에 횟수를 센다. 버셀처럼 서버가 여러 개 켜지는 곳에서는 서버마다 따로 센다.

### 서버 요청의 틀

입력이 틀린 것(400)과 발송에 실패한 것(502)을 나눈다. `src`의 함수는 사용자가 고칠 수 있는 잘못에 `error.status`를 단다.

```js
// 한 접속 주소에서 1분에 3번까지. 질문 횟수와 따로 센다.
const allowSend = createLimiter(3);

const handleSend = (label, read, send) => async (req, res) => {
  let message;
  try {
    message = read(req.body);
  } catch (error) {
    if (!error.status) throw error;
    return res.status(error.status).json({ error: error.message });
  }
  // 접속 주소 헤더는 버셀이 직접 넣은 것만 믿는다.
  const address = (onVercel && req.get('x-real-ip')) || req.socket.remoteAddress;
  if (!allowSend(address)) return res.status(429).json({ error: '잠시 뒤에 다시 보내 주세요.' });
  try {
    await send(message);
    res.json({ ok: true });
  } catch (error) {
    // 주소, 비밀번호, 내용은 기록하지 않는다.
    console.error(`${label} 발송 실패:`, error.code ?? error.status ?? error.name);
    res.status(502).json({ error: '보내지 못했어요. 잠시 뒤 다시 보내 주세요.' });
  }
};
```

## 이메일 보내기

사용자가 적은 주소로 메일 한 통을 보낸다. Gmail과 네이버를 쓸 수 있다. 2026-12-30에 실제 발송을 확인했다.

**먼저 물을 것:** 무슨 내용을 보낼지, 보내는 계정은 Gmail인지 네이버인지, 보내는 이름을 무엇으로 할지.

| 복사할 파일 | 쓰는 것 |
|---|---|
| `send/src/email.js` | `readEmail({ service, name, from, password, to })`: 값을 확인하고 다듬어 돌려줌<br>`sendEmail({ ...readEmail 결과, subject, text })`: 메일 서버에 맡김 |
| `send/test/email.test.js` | 가짜 메일 서버로 하는 검사 |

설치: `npm install nodemailer@^11.4.1`

`.env`: `EMAIL_SERVICE`(`gmail` 또는 `naver`), `EMAIL_NAME`, `EMAIL_FROM`, `EMAIL_PASSWORD`(앱 비밀번호)

```js
const account = {
  service: process.env.EMAIL_SERVICE,
  name: process.env.EMAIL_NAME,
  from: process.env.EMAIL_FROM,
  password: process.env.EMAIL_PASSWORD,
};

// 화면에서는 받는 주소와 정책 id만 받는다. subject와 text는 서버가 만든다.
app.post('/api/send/email', handleSend('이메일', (body) => ({
  ...readEmail({ ...account, to: body?.to }),
  ...makeMessage(body?.ids),
}), sendEmail));
```

**바꿀 것**
- `makeMessage(ids)`는 새로 만든다. 저장된 정책에서 `id`를 찾아 `{ subject, text }`를 돌려주고, 없는 `id`면 `status`가 400인 오류를 던진다. `v0.0.1`이라면 `src/present.js`의 `toItem`으로 화면과 같은 값을 쓴다.
- `.env`에 계정이 없으면 이메일 기능을 끄고 버튼도 숨긴다. 그대로 두면 사용자에게 "메일 서비스를 골라 주세요"가 보인다.
- 화면에 받는 주소를 어디에 쓰는지 알린다. `v0.0.1`의 "연락처를 입력하지 마세요" 안내와 어긋나지 않게 문구를 고친다.
- 성공 문구에 스팸함도 확인하라고 적는다. 성공은 메일 서버가 접수했다는 뜻이고, 도착했다는 뜻은 아니다.
- 받는 주소는 한 번에 한 명만 받는다. 남의 주소로 반복해서 보내는 데 쓰이지 않게 횟수 제한을 꼭 넣는다.

## Slack 메시지 보내기

웹훅 주소에 연결된 채널 **하나**에 메시지를 올린다. 2026-12-30에 실제 발송을 확인했다.

**먼저 물을 것:** 누구의 Slack으로 보낼지. 이 방식은 **우리가 정한 채널**로만 보낸다. 사용자가 자기 Slack으로 공유하는 기능은 앱 설치(OAuth)를 따로 만들어야 하고 lab에는 없다.

| 복사할 파일 | 쓰는 것 |
|---|---|
| `send/src/slack.js` | `readSlack({ webhook })`: Slack 웹훅 주소인지 확인<br>`sendSlack({ webhook, text })`: 채널에 올림. `& < >`는 함수가 알아서 바꿈 |
| `send/test/slack.test.js` | 가짜 응답으로 하는 검사 |

설치: 없음

`.env`: `SLACK_WEBHOOK`

```js
// 화면에서는 정책 id만 받는다. text는 서버가 만든다.
app.post('/api/send/slack', handleSend('Slack', (body) => ({
  ...readSlack({ webhook: process.env.SLACK_WEBHOOK }),
  text: makeMessage(body?.ids).text,
}), sendSlack));
```

**바꿀 것**
- `.env`에 웹훅 주소가 없으면 Slack 기능을 끄고 버튼도 숨긴다.
- 제목이 없으므로 정책 이름을 첫 줄에 `*굵게*` 적는다.
- 보낸 메시지는 지울 수 없다. 처음에는 시험용 채널의 웹훅으로 확인한다.

## 새 기능을 lab에 더할 때

기능이 실제로 되는 것을 확인하면 맨 위 표에 한 줄, 아래에 카드 하나를 더한다. 카드에는 **먼저 물을 것, 복사할 파일과 함수, 설치, `.env`, 바꿀 것**을 적는다. 함수 이름이나 받는 값을 바꾸면 카드도 같이 고친다.
