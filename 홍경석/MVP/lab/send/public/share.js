// 화면: 적은 내용을 서버로 보내고, 성공이나 실패를 안내한다. 이메일과 Slack 화면이 같이 쓴다.
// 보낼 곳은 form의 action에, 성공했을 때 안내는 data-done에 적는다.
const form = document.querySelector('#form');
const send = document.querySelector('#send');
const status = document.querySelector('#status');

let sending = false;
// 마지막으로 보낸 뒤에 고친 것이 있는지. 같은 내용을 두 번 보내지 않게 한다.
let changed = true;

function show(text, className = '') {
  status.className = `status ${className}`;
  status.textContent = text;
}

form.addEventListener('input', () => {
  changed = true;
  // 보내는 중에 고치면 버튼은 끝난 뒤에 켠다.
  if (sending || !send.disabled) return;
  send.disabled = false;
  show('');
});

form.addEventListener('submit', async (event) => {
  event.preventDefault();
  if (send.disabled) return;
  sending = true;
  changed = false;
  send.disabled = true;
  show('보내고 있어요…');
  try {
    const response = await fetch(form.action, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(Object.fromEntries(new FormData(form))),
    });
    // 서버가 안내문을 주지 않아도 화면이 멈추지 않게 한다.
    const data = await response.json().catch(() => ({}));
    if (!response.ok) throw new Error(data.error ?? `보내지 못했어요. (오류 ${response.status})`);
    show(`${form.dataset.done} 내용을 고치면 다시 보낼 수 있어요.`, 'done');
  } catch (error) {
    // 보내지 못했으면 고치지 않아도 바로 다시 보낼 수 있다.
    changed = true;
    show(error instanceof TypeError ? '서버에 연결할 수 없어요. 서버가 켜져 있는지 확인해 주세요.' : error.message, 'failed');
  } finally {
    sending = false;
    send.disabled = !changed;
  }
});
