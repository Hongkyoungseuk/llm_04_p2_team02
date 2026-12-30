// 화면: 고른 메일 서비스의 안내와, 보내질 편지 모양을 보여준다. 보내는 일은 share.js가 한다.
const letter = document.querySelector('#form');
const preview = document.querySelector('#preview');

// 비어 있는 칸은 예시 글로 채운다.
const valueOf = (name) => {
  const field = letter.elements[name];
  return field.value.trim() || field.placeholder.replace('예: ', '');
};

function showPreview() {
  preview.textContent = `From: ${valueOf('from')}\nTo: ${valueOf('to')}\nSubject: ${valueOf('subject')}\n\n${valueOf('text')}`;
}

// 비밀번호 예시. 네이버는 만들어진 모양을 확인하지 못해 글로 안내한다.
const PASSWORD_EXAMPLE = { gmail: '예: abcd efgh ijkl mnop', naver: '네이버에서 만든 비밀번호를 그대로 붙여 넣기' };

function showGuide() {
  const service = letter.elements.service.value;
  for (const guide of document.querySelectorAll('[data-service]')) guide.hidden = guide.dataset.service !== service;
  letter.elements.from.placeholder = `예: lab-test@${service}.com`;
  letter.elements.password.placeholder = PASSWORD_EXAMPLE[service];
}

function refresh() {
  showGuide();
  showPreview();
}

letter.addEventListener('input', refresh);
refresh();
