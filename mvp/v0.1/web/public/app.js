// 화면을 바꾸고 다시 그리는 곳. 고른 답은 이 기기에만 저장한다(store.js). 채팅 화면에는 나이와 구만 넘긴다.
import { loadCatalog } from './data.js';
import { closedScreen, endingScreen, itemScreen, listScreen, mineScreen, priorityContent } from './results.js';
import { Answers } from './rules/answers.js';
import { Result } from './rules/result.js';
import { FLOW, QUESTION_NAMES, SEGMENTS, STEPS, firstMissing } from './rules/steps.js';
import { dateOnly } from './rules/util.js';
import { contentOf } from './setup.js';
import * as store from './store.js';
import { h, icon, lines } from './ui/dom.js';

const RESULT_SCREENS = { list: listScreen, item: itemScreen, ending: endingScreen, closed: closedScreen, mine: mineScreen };
const root = document.querySelector('#app');
const saved = store.read();
let answers = saved?.answers ?? new Answers();
let todosDone = saved?.todos ?? new Set(); // 마친 이사 할 일. "이사 단계-번호"
let catalog = null; // 지원 자료. 받는 동안은 null
let failed = false; // 자료를 받지 못했는지
let shownDay = null; // 마지막으로 그린 날
const opened = new Set(); // 목록에서 "더 보기"를 누른 분야

// 지금 보는 화면. step: 화면 이름, id: 지원 번호, edit: 내 조건에서 고치러 온 화면이면 몇 번째로 연 것인지
let here = { step: 'start' };

const still = matchMedia('(prefers-reduced-motion: reduce)');
const complete = () => firstMissing(answers) === null;
const missing = () => STEPS[here.step].missing(answers);
const buttonText = () => (here.edit ? '이렇게 바꾸기' : STEPS[here.step].button?.(answers) ?? '다음');
const save = () => store.write({ answers, todos: todosDone });

function showQuestion(key) {
  root.querySelector(`[data-q="${key}"]`)?.scrollIntoView({ block: 'nearest', behavior: still.matches ? 'auto' : 'smooth' });
}

// ── 화면 옮기기 ──

const places = new Map(); // 화면마다 보던 자리와 누르던 줄. 뒤로 왔을 때 그대로 보여준다.
const nameOf = ({ step, id }) => (id ? `${step} ${id}` : step);

function go(next) {
  history.pushState(next, '');
  show(next);
}

function show(next, { back = false } = {}) {
  places.set(nameOf(here), { scroll: root.querySelector('.body')?.scrollTop ?? 0, key: document.activeElement?.dataset?.key });
  // 뒤로 갔다가 답을 바꾸고 앞으로 오면 앞의 답이 비어 있을 수 있다. 그때는 비어 있는 화면을 먼저 보여준다.
  const gap = firstMissing(answers), at = FLOW.indexOf(next.step);
  // 내 조건에서 고치는 동안은 비어 있어도 된다. 모두 지운 뒤에 뒤로 온 것이면 처음부터 묻는다.
  const fixing = (next.edit || next.step === 'mine') && Object.keys(answers.pick).length > 0;
  const early = gap !== null && !fixing && (at < 0 || at > FLOW.indexOf(gap));
  here = early ? { step: gap } : next;
  if (early) history.replaceState(here, '');
  render();
  save();
  const place = back ? places.get(nameOf(here)) : null;
  root.querySelector('.body').scrollTop = place?.scroll ?? 0;
  const pressed = place?.key && root.querySelector(`[data-key="${place.key}"]`);
  (pressed || root.querySelector('h1')).focus({ preventScroll: true });
}

function goNext(event) {
  event.preventDefault();
  const left = missing();
  if (left.length) {
    const names = [...new Set(left.map((key) => QUESTION_NAMES[key]))];
    root.querySelector('.error').textContent = `아직 안 고른 항목: ${names.join(', ')}`;
    showQuestion(left[0]);
    return;
  }
  if (here.edit) finishEdit();
  else go({ step: FLOW[FLOW.indexOf(here.step) + 1] ?? 'list' });
}

// 내 조건에서 하나를 바꿔 새로 물을 것이 생기면 그 화면까지 이어서 열고, 다 답하면 내 조건으로 돌아간다.
function finishEdit() {
  const gap = firstMissing(answers);
  if (gap) go({ step: gap, edit: here.edit + 1 });
  else history.go(-here.edit);
}

function finishMine() {
  const gap = firstMissing(answers);
  if (gap) go({ step: gap, edit: 1 });
  else history.back(); // 내 조건은 목록에서만 연다
}

function forget() {
  store.clear();
  answers = new Answers();
  todosDone = new Set();
  opened.clear();
  places.clear();
  go({ step: 'start' });
}

// ── 답 바꾸기 ──

function refreshButton() {
  const button = root.querySelector('.big');
  button.textContent = buttonText();
  button.classList.toggle('waiting', missing().length > 0);
  root.querySelector('.error').textContent = '';
}

function touch(edit) {
  edit();
  save();
  refreshButton();
}

// 답을 바꾸고 내용을 다시 그린다. 누르던 칸과 보던 자리는 그대로 둔다.
function change(edit) {
  const before = new Set(missing()), { name, value } = document.activeElement ?? {};
  edit();
  save();
  root.querySelector('.content').replaceChildren(...content());
  refreshButton();
  if (name) {
    const same = [...root.querySelectorAll(`[name="${name}"]`)];
    (same.find((input) => input.tagName === 'SELECT' || input.value === value))?.focus({ preventScroll: true });
  }
  // 답을 골라 새로 열린 질문이 보이게
  const asked = missing().find((key) => !before.has(key));
  if (asked) showQuestion(asked);
}

const resultNow = () => new Result(answers, catalog, new Date());
const content = () => (here.step === 'priority' ? priorityContent({ a: answers, r: resultNow(), change }) : contentOf(here.step, { a: answers, now: new Date(), change, touch }));

const todos = {
  get done() { return todosDone; },
  set(key, on) {
    if (on) todosDone.add(key);
    else todosDone.delete(key);
    save();
  },
};

// 접어 둔 지원을 펼친다. first는 새로 보이는 첫 지원.
function openMore(field, first) {
  opened.add(field);
  redraw();
  root.querySelector(`[data-key="${first}"]`).focus({ preventScroll: true });
}

// ── 그리기 ──

const heading = (text) => h('h1', { id: 'title', tabindex: -1 }, lines(text));

function progress() {
  const at = SEGMENTS.findIndex((segment) => segment.steps.includes(here.step));
  const { name, steps } = SEGMENTS[at];
  const bars = SEGMENTS.map((_, i) => {
    const bar = h('i');
    bar.style.setProperty('--done', i < at ? 1 : i > at ? 0 : (steps.indexOf(here.step) + 1) / steps.length);
    return bar;
  });
  return h('header', { class: 'top' },
    !here.edit && h('div', { class: 'bars', 'aria-hidden': 'true' }, bars),
    h('div', { class: 'top-row' },
      h('button', { type: 'button', class: 'back', onclick: () => history.back() }, icon('back'), here.edit ? '내 조건' : '이전'),
      !here.edit && h('span', {}, `${name} ${at + 1} / ${SEGMENTS.length}`)));
}

function startScreen() {
  const { title, subtitle, button } = STEPS.start;
  return h('form', { class: 'page start', onsubmit: goNext },
    h('div', { class: 'body' },
      h('p', { class: 'brand' }, h('b', {}, '광클'), ' 광주청년클릭'),
      h('section', { class: 'hello' },
        h('div', {}, heading(title(answers)), h('p', {}, lines(subtitle))),
        h('img', { src: '/images/otter_hello.webp', alt: '', width: 493, height: 480 }))),
    h('footer', { class: 'bottom' }, h('button', { class: 'big' }, button())));
}

function questionScreen() {
  const { title, subtitle } = STEPS[here.step], waiting = missing().length > 0;
  return h('form', { class: 'page', novalidate: true, onsubmit: goNext },
    progress(),
    h('div', { class: 'body' },
      h('div', { class: 'title' }, heading(title(answers)), h('p', {}, subtitle)),
      h('div', { class: 'content' }, content())),
    h('footer', { class: 'bottom' }, h('p', { class: 'error', role: 'alert' }), h('button', { class: `big${waiting ? ' waiting' : ''}` }, buttonText())));
}

// 결과를 보여줄 수 없을 때: 자료를 받는 중이거나, 받지 못했거나, 결과를 만들지 못했을 때
function noticeScreen(title, button, onPress) {
  return h('div', { class: 'page' },
    h('div', { class: 'body' }, h('div', { class: 'title notice' }, heading(title))),
    button && h('footer', { class: 'bottom' }, h('button', { type: 'button', class: 'big', onclick: onPress }, button)));
}

function screen() {
  const make = RESULT_SCREENS[here.step];
  if (!make && here.step !== 'priority') return here.step === 'start' ? startScreen() : questionScreen();
  if (failed) return noticeScreen('지원 자료를\n불러오지 못했어요', '다시 불러오기', () => { load(); redraw(); });
  if (!catalog) return noticeScreen('지원을\n찾고 있어요');
  try {
    if (!make) return questionScreen();
    const r = complete() ? resultNow() : null;
    return make({ a: answers, r, id: here.id, go, heading, todos, opened, openMore, edit: (step) => go({ step, edit: 1 }), finish: finishMine, forget });
  } catch (error) {
    console.error(error);
    return noticeScreen('결과를\n만들지 못했어요', '처음부터 다시 고르기', forget);
  }
}

function render() {
  root.replaceChildren(screen());
  // 65세가 넘으면 결과 화면의 글자를 키운다.
  document.documentElement.classList.toggle('large', here.step in RESULT_SCREENS && answers.age >= 65);
  shownDay = dateOnly(new Date()).getTime();
}

// 보던 자리를 그대로 두고 다시 그린다.
function redraw() {
  const { scrollTop } = root.querySelector('.body');
  render();
  root.querySelector('.body').scrollTop = scrollTop;
}

async function load() {
  failed = false;
  try {
    catalog = await loadCatalog();
  } catch (error) {
    console.error(error);
    failed = true;
  }
  if (here.step in RESULT_SCREENS || here.step === 'priority') redraw();
}

addEventListener('popstate', ({ state }) => show(state?.step ? state : { step: 'start' }, { back: true }));
// 열어 둔 채 날이 바뀌었으면 오늘 날짜로 다시 판정한다.
document.addEventListener('visibilitychange', () => {
  if (!document.hidden && here.step in RESULT_SCREENS && shownDay !== dateOnly(new Date()).getTime()) redraw();
});

// 전에 다 골라 두었으면 보던 화면이나 목록부터, 아니면 시작 화면부터
here = saved ? (history.state?.step ? history.state : { step: 'list' }) : { step: 'start' };
history.replaceState(here, '');
render();
load();
