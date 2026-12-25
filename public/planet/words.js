'use strict'
// 행성 페이지의 말. 원본은 한국어이고, 기기 언어가 한국어가 아니면 아래 영어로 바꾼다. {0}은 들어갈 값이다.
// 한국어 문구를 고치면 여기의 왼쪽도 같이 고친다(tests/planet.test.mjs가 빠진 문구를 찾는다).
const EN = {
  '고양이 행성': 'Cat Planet',
  '내 고양이 바로가기': 'Go to my cat',
  '신고': 'Report',
  '개인정보·문의': 'Privacy & contact',
  '내 고양이': 'My cat',
  '아직 저장하지 않은 내용이 있습니다.': 'You have unsaved changes.',
  '내 고양이 찾기': 'Find my cat',
  '고치기': 'Edit',
  '내 고양이 꾸미기': 'Dress up my cat',
  '접기': 'Close',
  '별명': 'Nickname',
  '한마디': 'Message',
  '털색': 'Coat',
  '무늬': 'Pattern',
  '무늬 색': 'Pattern color',
  '별명과 한마디는 개발자가 확인한 뒤 모두에게 보입니다.': 'Your nickname and message appear to everyone after the developer reviews them.',
  '다 됐어요': 'Done',
  '내 고양이 지우기': 'Delete my cat',
  '한눈에 보기': 'See the whole planet',
  '크림': 'Cream', '하양': 'White', '치즈': 'Ginger', '갈색': 'Brown', '회색': 'Gray', '먹색': 'Charcoal', '분홍': 'Pink', '하늘': 'Sky blue', '주황': 'Orange', '파랑': 'Blue', '초록': 'Green',
  '민무늬': 'Plain', '줄무늬': 'Tabby', '얼룩': 'Patch', '턱시도': 'Tuxedo', '샴': 'Siamese',
  '개발자네 치즈': 'Ginger', '개발자네 까망': 'Inky', '개발자네 얼룩이': 'Patches',
  '이 브라우저에서는 고양이를 그릴 수 없습니다.': 'This browser cannot draw the cats.',
  '별명 없는 고양이': 'Unnamed cat',
  '앱의 개발자 후원 화면에서 들어오면 내 고양이를 만날 수 있습니다.': 'Open this planet from the support screen in the app to meet your cat.',
  '{0}원': '₩{0}',
  '{0}마리가 살고 있습니다': 'Cats living here: {0}',
  '첫 고양이를 기다리고 있습니다': 'Waiting for the first cat',
  '{0}. 행성을 지키는 고양이입니다': '{0}, a cat who looks after the planet',
  '고양이 행성. 고양이 {0}마리.': 'Cat Planet. Cats: {0}.',
  '지금까지 {0}, 처음 키의 {1}배입니다.': '{0} so far, {1}x the starting height.',
  '월 후원 중이라 매달 저절로 자랍니다.': 'Your monthly support makes it grow every month.',
  '월 후원 고양이는 매달 자라고, 한마디를 남길 수 있습니다.': 'With monthly support, your cat grows every month and can leave a message.',
  '시간이 지났습니다. 앱에서 다시 들어와 주세요.': 'Your visit timed out. Please open the planet from the app again.',
  '연결하지 못했습니다. 잠시 뒤 다시 해 주세요.': 'Could not connect. Please try again in a moment.',
  '글자가 너무 깁니다.': 'That is too long.',
  '쓸 수 없는 글자가 있습니다.': 'Some characters cannot be used.',
  '고를 수 없는 모습입니다.': 'That look is not available.',
  '저장했습니다. 새 별명과 한마디는 확인한 뒤 모두에게 보입니다.': 'Saved. Your new nickname and message appear to everyone after review.',
  '정말 지울까요? 별명과 모습이 모두 사라집니다': 'Really delete? The nickname and look will be gone',
  '내 고양이를 지웠습니다.': 'Your cat was deleted.',
  '신고했습니다': 'Reported',
  '고양이를 불러오지 못했습니다. 새로 고쳐 주세요.': 'Could not load the cats. Please refresh.',
}
const LANG = /^ko/i.test(navigator.language) ? 'ko' : 'en'
const say = (text, ...values) => (LANG === 'ko' ? text : EN[text] ?? text).replace(/\{(\d)\}/g, (_, i) => values[i])

// 개인정보 안내는 들어온 앱의 것을 연다. 앱은 주소 뒤에 ?app=이름을 붙인다.
const APP = { callninja: 'callninja' }[new URLSearchParams(location.search).get('app')] ?? 'spamcall070'
document.getElementById('about').href = `https://homeninja.vercel.app/${LANG}/privacy/${APP}`

if (LANG !== 'ko') {
  document.documentElement.lang = LANG; document.title = say(document.title)
  const walk = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT)
  while (walk.nextNode()) { const text = walk.currentNode.data.trim(); if (EN[text]) walk.currentNode.data = walk.currentNode.data.replace(text, say(text)) }
  for (const e of document.querySelectorAll('[aria-label]')) e.setAttribute('aria-label', say(e.getAttribute('aria-label')))
}
