const log = document.querySelector('#log');
const intro = document.querySelector('#intro');
const known = document.querySelector('#known');
const form = document.querySelector('#form');
const input = document.querySelector('#message');
const send = document.querySelector('#send');
const reset = document.querySelector('#reset');

// 대화는 저장하지 않는다. 새로고침하면 사라진다.
let state = null;
let knownAge = null;
const PLACEHOLDER = input.placeholder;

function make(tag, className, text) {
  const element = document.createElement(tag);
  if (className) element.className = className;
  if (text !== undefined) element.textContent = text;
  return element;
}

function picture(name) {
  const image = make('img');
  image.src = `images/${name}.png`;
  image.alt = '';
  return image;
}

// 광클이 하는 말. 수달 얼굴 옆에 말풍선으로 보여준다.
function say(className, text) {
  const row = make('div', `say ${className}`);
  row.append(picture('otter-face'), make('p', '', text));
  return row;
}

function foundCard(count, text) {
  const card = make('section', 'found');
  card.append(make('strong', '', `${count}개를 찾았어요.`), make('p', '', text), picture('otter-search'));
  return card;
}

function pairs(list, entries) {
  for (const { label, value, check } of entries) {
    const row = make('div');
    const cell = make('dd');
    cell.append(make('span', check ? 'check' : '', value));
    row.append(make('dt', '', label), cell);
    list.append(row);
  }
  return list;
}

function policyItem({ title, onlyFor, fields, benefit, links }) {
  const item = make('li', 'policy');
  item.append(make('h2', '', title));
  // 모두 광주 정책이라 구 이름만 적는다. 예: 광주 북구 → 북구
  if (onlyFor) item.append(make('p', 'only', onlyFor.replaceAll('광주 ', '')));
  item.append(pairs(make('dl', 'fields'), fields));
  if (benefit) item.append(make('p', 'benefit short', benefit));
  const row = make('p', 'links');
  for (const { label, url } of links) {
    if (!/^https?:\/\//.test(url)) continue;
    const link = make('a', '', label);
    link.href = url;
    link.target = '_blank';
    link.rel = 'noopener noreferrer';
    row.append(link);
  }
  item.append(row);
  return item;
}

// 지원 내용이 세 줄을 넘을 때만 펼치기 버튼을 단다.
function addToggles(items) {
  for (const item of items) {
    const benefit = item.querySelector('.benefit');
    if (!benefit || benefit.scrollHeight <= benefit.clientHeight + 1) continue;
    const button = make('button', 'plain', '지원 내용 모두 보기');
    button.type = 'button';
    button.setAttribute('aria-expanded', 'false');
    button.addEventListener('click', () => {
      const short = benefit.classList.toggle('short');
      button.textContent = short ? '지원 내용 모두 보기' : '지원 내용 접기';
      button.setAttribute('aria-expanded', String(!short));
    });
    benefit.after(button);
  }
}

function showPolicies(items, more) {
  const sheet = make('ol', 'policies');
  const first = items.map(policyItem);
  sheet.append(...first);
  log.append(sheet);
  addToggles(first);
  if (!more.length) return;
  const button = make('button', 'more', `${more.length}개 더 보기`);
  button.type = 'button';
  button.addEventListener('click', () => {
    const rest = more.map(policyItem);
    sheet.append(...rest);
    button.remove();
    addToggles(rest);
    rest[0].querySelector('a')?.focus({ preventScroll: true });
  });
  sheet.after(button);
}

function showKnown() {
  const { district, tags } = state ?? {};
  const entries = [
    district && { label: '지역', value: `광주 ${district}` },
    knownAge && { label: '나이', value: knownAge },
    tags?.length && { label: '찾는 지원', value: tags.join(', ') },
  ].filter(Boolean);
  known.replaceChildren();
  pairs(known, entries);
  known.hidden = !entries.length;
}

async function submit(message) {
  intro.hidden = true;
  reset.hidden = false;
  send.disabled = true;
  const mine = make('p', 'mine', message);
  const waiting = say('', '찾고 있어요…');
  log.append(mine, waiting);
  mine.scrollIntoView({ block: 'start' });
  try {
    const response = await fetch('/api/chat', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ message, state }),
    });
    const data = await response.json();
    if (!response.ok) throw new Error(data.error);
    state = data.state;
    knownAge = data.knownAge;
    waiting.replaceWith(data.items.length ? foundCard(data.items.length + data.more.length, data.text) : say('', data.text));
    if (data.items.length) showPolicies(data.items, data.more);
    if (data.followUp) log.append(say('follow', data.followUp));
    // 목록이 길어 질문이 화면 밖에 있어도 보이도록 입력창에도 적는다.
    input.placeholder = data.followUp ? '나이를 알려주세요. 예: 27살' : PLACEHOLDER;
    showKnown();
    mine.scrollIntoView({ block: 'start' });
  } catch (error) {
    const reason = error instanceof TypeError ? '서버에 연결할 수 없어요. 서버가 켜져 있는지 확인해 주세요.' : error.message;
    waiting.replaceWith(say('failed', reason));
    // 다시 보내기 쉽게 질문을 돌려놓는다.
    if (!input.value) input.value = message;
  } finally {
    send.disabled = false;
    input.focus({ preventScroll: true });
  }
}

form.addEventListener('submit', (event) => {
  event.preventDefault();
  const message = input.value.trim();
  if (!message || send.disabled) return;
  input.value = '';
  submit(message);
});

document.querySelector('#examples').addEventListener('click', ({ target }) => {
  if (target.matches('button') && !send.disabled) submit(target.textContent);
});

reset.addEventListener('click', () => {
  if (send.disabled) return;
  state = null;
  knownAge = null;
  input.placeholder = PLACEHOLDER;
  log.replaceChildren(intro);
  intro.hidden = false;
  reset.hidden = true;
  showKnown();
  input.focus();
});
