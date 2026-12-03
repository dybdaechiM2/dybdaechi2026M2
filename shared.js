/* 2026 M2 Christmas Village — 공용 규칙 (사이트와 Apps Script가 같이 씀) */
var SHARED = (function () {
  var S = {};
  S.VERSION = 22;                                   // 그림·파일을 바꾸면 1씩 올리기
  S.PROD_HOST = 'dybdaechim2.github.io';           // 이 주소에서만 진짜 서버 사용
  S.API_URL = 'https://script.google.com/macros/s/AKfycbws6HWkRqAcVTJAZoJkC4_BY-tcwDM-WSdOQqx7KpLG5KOk21sZrLxgOh5IYiPZNpnj/exec';                                  // Apps Script 웹 앱 주소 (2단계에서 넣음)
  S.TIMEOUT_MS = 25000;
  S.TEST_ACCOUNT = { name: '산타', code: '1225' };

  // 이름 가리기: 김덕배 → 김*배, 홍길 → 홍*
  S.maskName = function (name) {
    name = String(name || '').trim();
    if (name.length <= 1) return name;
    if (name.length === 2) return name[0] + '*';
    return name[0] + '*'.repeat(name.length - 2) + name[name.length - 1];
  };
  S.classLabel = function (s) { return s.grade ? s.grade + '학년 ' + s.teacher + ' 선생님 반' : (s.teacher || ''); };
  S.studentKey = function (s) { return [s.name, s.grade || '', s.teacher || ''].join('|'); };

  // ---------- 추억 트리 ----------
  S.TREE = {
    perStudent: 3,      // 1인 최대 장식 수
    minPeople: 5,       // 오늘 이 인원 이상 들어오고, 들어온 친구가 모두 달면 '오늘 트리 완성!'
    maxLen: 80,         // 메시지 최대 글자 수
    types: [
      { key: 'star', name: '별', sub: '나의 소원', ph: '예) 중3 때도 지금처럼 웃으면서 지내기!' },
      { key: 'ribbon', name: '리본', sub: '행복했던 순간', ph: '예) 시험 끝나고 다 같이 떡볶이 먹은 날!' },
      { key: 'bell', name: '종', sub: '선생님께', ph: '예) 선생님 1년 동안 감사했어요! 🎄' },
      { key: 'heart', name: '하트', sub: '친구들에게', ph: '예) 다들 중3 가서도 파이팅!!' },
      { key: 'gift', name: '선물', sub: '소중했던 것', ph: '예) 우리 반 친구들이랑 보낸 시간' },
      { key: 'snow', name: '눈송이', sub: '중3의 나에게', ph: '예) 중3의 나야, 포기하지 말고 끝까지!' }
    ]
  };
  // 오늘 진행도: joined = 오늘 로그인한 학생 수, done = 그중 장식을 1개 이상 단 학생 수
  S.treeProgress = function (today) {
    var j = (today && today.joined) || 0, d = Math.min(j, (today && today.done) || 0);
    return { joined: j, done: d, ratio: j ? d / j : 0, complete: j >= S.TREE.minPeople && d >= j };
  };
  S.todayKey = function (date) {
    var t = date || new Date();
    return t.getFullYear() + '-' + ('0' + (t.getMonth() + 1)).slice(-2) + '-' + ('0' + t.getDate()).slice(-2);
  };
  S.treeType = function (key) {
    for (var i = 0; i < S.TREE.types.length; i++) if (S.TREE.types[i].key === key) return S.TREE.types[i];
    return null;
  };

  // ---------- 비밀 우체국 ----------
  S.LETTER = { min: 10, max: 500, points: 1000 };   // 선생님께 편지: 1인 1통, 1,000포인트
  S.checkLetter = function (text, extra) {
    text = String(text || '').trim();
    if (text.length < S.LETTER.min) return S.LETTER.min + '자 이상 써 줘!';
    if (text.length > S.LETTER.max) return S.LETTER.max + '자까지만 쓸 수 있어!';
    if (S.findBadWord(text, extra)) return '바르고 고운 말로 다시 써 줘!';
    return '';
  };

  // ---------- 방명록 (다음 중2에게 한마디) ----------
  S.GUESTBOOK = { max: 40, perStudent: 1, points: 500 };
  S.checkGuestbook = function (text, extra) {
    text = String(text || '').trim();
    if (text.length < 2) return '한마디를 적어 줘!';
    if (text.length > S.GUESTBOOK.max) return S.GUESTBOOK.max + '자까지만 쓸 수 있어!';
    if (S.findBadWord(text, extra)) return '바르고 고운 말로 다시 써 줘!';
    if (S.findPersonalInfo(text)) return '전화번호나 주소는 쓸 수 없어!';
    if (/(.)\1{7,}/.test(text.replace(/\s/g, ''))) return '같은 글자는 조금만 반복해 줘!';
    return '';
  };

  // ---------- 중3으로 향하는 문: 선생님 마지막 메시지 ----------
  // 문단마다 한 줄씩. '**'로 감싼 줄은 크게 강조돼요.
  S.FINAL_MESSAGE = [
    '얘들아, 중2 마지막 수업까지 정말 수고 많았어.',
    '올해 우리는 작년과 다르게 4번이나 내신 시험을 보고, 숙제 때문에 혼나고, 학원 가기도 싫었을 테고, 단어 재시 때문에 스트레스도 많이 받았을 거야. 그래도 매주 이 교실에서 같이 웃었어. 그 시간들이 선생님한테는 2026년 가장 큰 선물이었어.',
    '이제 이 문 너머엔 중3이 기다리고 있어. 더 바빠지고, 가끔은 지치는 날도 올 거야. 그럴 땐 기억해 줘. 너희는 이미 한 해를 끝까지 해낸 사람들이라는 걸.',
    '빨리 가지 않아도 괜찮아. 멈추지만 않으면 돼.',
    '**LEVEL UP! M2 → M3**',
    '선생님은 언제나 너희 편이야.\n메리 크리스마스, 그리고 새해 복 많이 받아! 🎄'
  ];
  S.FINAL_SIGN = '— 너희를 응원하는 선생님이';

  // ---------- 히든 게임: 사라진 선물 ----------
  S.HIDDEN = { total: 7, each: 100, bonus: 500 };

  // ---------- 산타 가챠 (포인트 내고 포인트 뽑기) ----------
  S.GACHA = {
    cost: 500, daily: 5,
    prizes: [
      { amount: 0, w: 25, name: '꽝', msg: '눈덩이가 나왔어… 꽝!', color: '#9AA5B1' },
      { amount: 100, w: 20, name: '작은 선물', msg: '작은 선물이야!', color: '#74C0FC' },
      { amount: 300, w: 20, name: '선물', msg: '선물 당첨!', color: '#63E6BE' },
      { amount: 500, w: 17, name: '본전!', msg: '휴, 본전이야!', color: '#FFD43B' },
      { amount: 1000, w: 12, name: '럭키!', msg: '럭키! 두 배야!', color: '#FF922B' },
      { amount: 2000, w: 5, name: '대박!', msg: '대박!! 네 배!', color: '#F06595' },
      { amount: 5000, w: 1, name: '잭팟!!!', msg: '잭팟!!! 산타가 왔다!', color: '#E03131' }
    ]
  };
  S.rollGacha = function (r) {
    var list = S.GACHA.prizes, total = 0, i;
    for (i = 0; i < list.length; i++) total += list[i].w;
    var x = (r == null ? Math.random() : r) * total;
    for (i = 0; i < list.length; i++) { if (x < list[i].w) return i; x -= list[i].w; }
    return 0;
  };

  // ---------- 랜덤박스 (1인 1번, 무료, 실제 상품) ----------
  // w = 확률(%), qty = 처음 수량. 수량이 0이 된 상품은 빼고 남은 상품끼리 비율대로 다시 뽑아요.
  S.RANDOMBOX = {
    prizes: [
      { rank: 1, name: '배달의 민족 3만원권', w: 1, qty: 1, color: '#E03131' },
      { rank: 2, name: '한과목 숙제 면제권', w: 9, qty: 100, color: '#F06595' },
      { rank: 3, name: '이브의 랜덤 짭짤 과자', w: 10, qty: 100, color: '#FF922B' },
      { rank: 4, name: '크리스마스 사탕', w: 10, qty: 100, color: '#FAB005' },
      { rank: 5, name: '재시험 면제권', w: 10, qty: 100, color: '#40C057' },
      { rank: 6, name: '랜덤 필기구', w: 10, qty: 100, color: '#15AABF' },
      { rank: 7, name: '단어커트 +5', w: 20, qty: 100, color: '#4C6EF5' },
      { rank: 8, name: '담라 젤리', w: 30, qty: 100, color: '#9775FA' }
    ]
  };
  // stock: 등수별 남은 수량 배열. 뽑힌 상품의 인덱스를 돌려줌 (남은 게 없으면 -1)
  S.rollRandomBox = function (stock, r) {
    var list = S.RANDOMBOX.prizes, total = 0, i;
    for (i = 0; i < list.length; i++) if (stock[i] > 0) total += list[i].w;
    if (!total) return -1;
    var x = (r == null ? Math.random() : r) * total;
    for (i = 0; i < list.length; i++) {
      if (!(stock[i] > 0)) continue;
      if (x < list[i].w) return i;
      x -= list[i].w;
    }
    return -1;
  };

  // ---------- 크리스마스 마켓 ----------
  // limit: 1인 최대 개수 (기본 종류별 1개), stock: 처음 재고, sale: 'Y' 판매 / 'N' 매진 표시 / '숨김'
  // options: 랜덤 묶음일 때 안에 든 것 (돋보기로 보여줌)
  S.CATEGORIES = [
    { key: 'ticket', name: 'Game Tickets', char: 'posu', bubble: '이기면 특별 간식!' },
    { key: 'coupon', name: 'Coupons', char: 'dibi', bubble: '선생님 허락 받고 사용해줘!' },
    { key: 'snack', name: 'Snack', char: 'wabi', bubble: '간식은 친구에게 선물 가능!' },
    { key: 'stationery', name: 'Stationery', char: 'kkomi', bubble: '중3 준비는 필기구부터!' },
    { key: 'goods', name: 'Christmas Goods', char: 'bora', bubble: '크리스마스 한정이야!' }
  ];
  S.PRODUCTS = [
    { id: 'rps', cat: 'ticket', name: '선생님과 가위바위보 참가권', price: 500, icon: 'rps', desc: '이기면 특별 간식' },
    { id: 'cut5', cat: 'coupon', name: '단어커트 +5', price: 2500, icon: 'coupon', tint: '#4C6EF5' },
    { id: 'oral', cat: 'coupon', name: '구두 면제권', price: 3000, icon: 'coupon', tint: '#40C057' },
    { id: 'retest', cat: 'coupon', name: '재시험 면제권', price: 4500, icon: 'coupon', tint: '#F76707' },
    { id: 'hwone', cat: 'coupon', name: '한과목 숙제 면제권', price: 0, icon: 'coupon', tint: '#E64980', sale: '숨김', desc: '뽑기 전용' },
    { id: 'salty', cat: 'snack', name: '이브의 랜덤 짭짤 과자', price: 1500, icon: 'sack', char: 'sora', options: ['차카니', '꼬꼬스낵'] },
    { id: 'sweet', cat: 'snack', name: '와비의 랜덤 달콤 과자', price: 1500, icon: 'sack', char: 'wabi', options: ['초코 팅촉', '꾸돌이'] },
    { id: 'candy', cat: 'snack', name: '디비의 랜덤 사탕과 젤리', price: 500, icon: 'sack', char: 'dibi', options: ['하리보', '새콤짱'] },
    { id: 'pen4', cat: 'stationery', name: '크리스마스 4색 볼펜', price: 5000, icon: 'pen4' },
    { id: 'hl', cat: 'stationery', name: '형광펜', price: 3000, icon: 'highlighter' },
    { id: 'tape', cat: 'stationery', name: '수정테이프', price: 4500, icon: 'tape' },
    { id: 'pen', cat: 'stationery', name: '볼펜', price: 2500, icon: 'pen' },
    { id: 'pencil', cat: 'stationery', name: '꼬미의 랜덤 연필', price: 3000, icon: 'sack', char: 'kkomi', options: ['크리스마스 연필', 'DYB 연필'] },
    { id: 'ring', cat: 'goods', name: '크리스마스 불빛 반지', price: 5000, icon: 'ring' },
    { id: 'squishy', cat: 'goods', name: '크리스마스 스쿨시', price: 4000, icon: 'squishy' },
    { id: 'eraser', cat: 'goods', name: '포스의 랜덤 지우개', price: 3000, icon: 'sack', char: 'posu', options: ['치이카와', '짱구', 'DYB'] }
  ];
  S.product = function (id) { for (var i = 0; i < S.PRODUCTS.length; i++) if (S.PRODUCTS[i].id === id) return S.PRODUCTS[i]; return null; };
  S.productLimit = function (p) { return p.limit || 1; };
  // 주문 검사: items = [{id, qty}], bought = {id: 이미 산 개수}, stock = {id: 남은 재고}
  S.checkOrder = function (items, bought, stock, points) {
    var total = 0, seen = {};
    if (!items || !items.length) return { err: '장바구니가 비어 있어!' };
    for (var i = 0; i < items.length; i++) {
      var it = items[i], p = S.product(it.id), q = Math.floor(Number(it.qty) || 0);
      if (!p || p.sale === '숨김' || p.sale === 'N') return { err: (p ? p.name : '상품') + '은(는) 지금 살 수 없어!' };
      if (q < 1) return { err: '수량을 확인해 줘!' };
      seen[it.id] = (seen[it.id] || 0) + q;
      if (seen[it.id] + (bought[it.id] || 0) > S.productLimit(p)) return { err: p.name + '은(는) 1인 ' + S.productLimit(p) + '개까지야!' };
      if (stock && stock[it.id] != null && seen[it.id] > stock[it.id]) return { err: p.name + ' 재고가 모자라!' };
      total += p.price * q;
    }
    if (total > points) return { err: '포인트가 ' + (total - points).toLocaleString() + '원 모자라!' };
    return { total: total };
  };

  // ---------- 룰렛 (1번에 1,000원, 1인 2번) ----------
  // 칸 크기와 확률은 별개. narrow: 그림 없이 세로 글씨의 좁은 칸
  S.ROULETTE = {
    cost: 1000, perStudent: 2, narrowDeg: 14,
    slots: [
      { label: '랜덤 연필', name: '꼬미의 랜덤 연필', w: 10, kind: 'item', icon: 'pencilS', color: '#FFF3BF' },
      { label: '랜덤 사탕', name: '디비의 랜덤 사탕과 젤리', w: 10, kind: 'item', icon: 'candyS', color: '#FFDEEB' },
      { label: '꼽', name: '꼽', w: 19, kind: 'miss', icon: 'snowball', color: '#E9ECEF' },
      { label: '구두 면제권', name: '구두 면제권', w: 10, kind: 'item', icon: 'coupon', color: '#D3F9D8' },
      { label: '랜덤 달콤과자', name: '와비의 랜덤 달콤 과자', w: 10, kind: 'item', icon: 'cookie', color: '#FFE8CC' },
      { label: '한번 더', name: '한번 더', w: 10, kind: 'again', icon: 'again', color: '#D0EBFF' },
      { label: '재시험 면제권', name: '재시험 면제권', w: 10, kind: 'item', icon: 'coupon', color: '#FFE3E3' },
      { label: '랜덤 지우개', name: '포스의 랜덤 지우개', w: 10, kind: 'item', icon: 'eraserS', color: '#E5DBFF' },
      { label: '단어 커트 +5', name: '단어커트 +5', w: 10, kind: 'item', icon: 'coupon', color: '#C5F6FA' },
      { label: '전체 숙제 면제권', name: '전체 숙제 면제권', w: 1, kind: 'item', narrow: true, color: '#FFD43B' }
    ]
  };
  S.rollRoulette = function (r) {
    var list = S.ROULETTE.slots, total = 0, i;
    for (i = 0; i < list.length; i++) total += list[i].w;
    var x = (r == null ? Math.random() : r) * total;
    for (i = 0; i < list.length; i++) { if (x < list[i].w) return i; x -= list[i].w; }
    return 0;
  };

  // ---------- 방탈출: 산타 마을 탈출 ----------
  // ※ 문제·정답은 선생님이 여기서 바꾸면 돼요 (나중엔 시트에서).
  //   c = 정답 보기 번호(0부터), fixed: true = 보기 순서를 섞지 않음
  S.ESCAPE = {
    mode: 'team',           // 'solo' = 개인전(각자 이름으로), 'team' = 팀전(팀 코드 + 팀원 2명)
    teamSize: 2,
    // 등급제 포인트 (1인당). 실수 = 자물쇠·퀴즈 오답 + 게임 실패 + 직접 본 힌트 + 넘어가기
    //   (4분 뒤 산타가 공짜로 보내 주는 힌트는 실수가 아님)
    grades: [
      { max: 0, amount: 10000, label: '완벽 탈출' },
      { max: 2, amount: 8000, label: '멋진 탈출' },
      { max: 5, amount: 6000, label: '탈출 성공' },
      { max: 9999, amount: 4000, label: '간신히 탈출' }
    ],
    minutes: 45,            // 자정까지 남은 시간(분)
    roomMinutes: 7,         // 방마다 제한 시간(분). 방에 minutes가 있으면 그게 우선
    autoHintMinutes: 4,     // 이 시간이 지나면 산타가 힌트를 공짜로 보내 줌
    hintPenalty: 60,        // 직접 본 힌트 1번당 기록에 더해지는 시간(초)
    skipPenalty: 120,       // 제한 시간 뒤 '넘어가기' 1번당 더해지는 시간(초)
    teams: [
      { id: 't1', name: '루돌프 팀', char: 'posu', code: '3817' },
      { id: 't2', name: '눈사람 팀', char: 'wabi', code: '5240' },
      { id: 't3', name: '진저쿠키 팀', char: 'kkomi', code: '7163' },
      { id: 't4', name: '썰매 팀', char: 'dibi', code: '2958' },
      { id: 't5', name: '선물상자 팀', char: 'sora', code: '6402' },
      { id: 't6', name: '양말 팀', char: 'bora', code: '9135' },
      { id: 't7', name: '종소리 팀', char: 'posu', code: '4726' },
      { id: 't8', name: '별빛 팀', char: 'wabi', code: '1589' },
      { id: 't9', name: '트리 팀', char: 'kkomi', code: '8361' },
      { id: 't10', name: '눈꽃 팀', char: 'dibi', code: '5097' }
    ],
    rooms: [
      { id: 'quiz', building: 'quizhouse', title: '퀴즈하우스', sub: '선생님 TMI 영역', type: 'digits', pick: 6,
        intro: '산타가 선생님 TMI 문제를 남겼어. 문제 순서대로 정답 번호를 금고에 맞추면 열려! 틀리면 실수 +1이니까 신중하게!',
        questions: [
          { q: '선생님이 제일 좋아하는 음식은?', a: ['한식', '양식', '중식', '일식'], c: 0 },
          { q: '선생님이 제일 싫어하는(못 먹는) 음식은?', a: ['생선', '오이', '가지', '당근'], c: 0 },
          { q: '선생님의 MBTI는?', a: ['ISTJ', 'ENFP', 'INFJ', 'ESTP'], c: 0 },
          { q: '선생님은 하루에 커피를 몇 잔 마실까?', a: ['0잔', '1잔', '2잔', '4잔'], c: 2, fixed: true },
          { q: '선생님이 수업 중에 제일 많이 하는 말은?', a: ['조용히 해! 숙제 왜 못했어?', '단어 외웠어?', '다시 해 와!', '잘했어~'], c: 0 },
          { q: '선생님이 제일 좋아하는 계절은?', a: ['봄', '여름', '가을', '겨울'], c: 1, fixed: true },
          { q: '선생님이 학생 때 제일 좋아했던 과목은?', a: ['영어', '역사', '수학', '체육'], c: 1 },
          { q: '선생님이 쉬는 날 제일 많이 하는 것은?', a: ['운동', '여행', '쉬기', '쇼핑'], c: 2 },
          { q: '선생님은 학원에 뭘 타고 올까?', a: ['지하철', '버스', '자동차', '걸어서'], c: 2 },
          { q: '선생님이 키우는(키우고 싶은) 동물은?', a: ['고양이', '강아지', '햄스터', '앵무새'], c: 1 },
          { q: '선생님이 제일 가 보고 싶은 나라는?', a: ['스페인', '일본', '미국', '스위스'], c: 0 },
          { q: '선생님이 제일 무서워하는 것은?', a: ['벌레', '귀신', '숙제 안 한 너희들', '높은 곳'], c: 2 },
          { q: '선생님이 올해 크리스마스에 받고 싶은 선물은?', a: ['휴가', '명품 가방', '새 휴대폰', '꽃다발'], c: 0 },
          { q: '선생님이 제일 좋아하는 아이스크림 맛은?', a: ['바닐라', '딸기', '민트초코', '초코'], c: 2 },
          { q: '선생님이 제일 좋아하는 DYB 캐릭터는?', a: ['꼬미', '디비', '와비', '포수'], c: 1 }
        ],
        hint: '1번 문제의 정답 보기 번호가 비밀번호의 첫 번째 숫자야. 보기 번호는 화면에 보이는 번호 그대로! 틀린 자리는 안 알려 주니까 하나씩 다시 생각해 봐.' },
      { id: 'post', building: 'post', title: '비밀 우체국', sub: '산타의 영어 암호 편지', type: 'letters', perTeam: 2,
        intro: '산타가 영어 암호 편지를 보냈어. 편지를 끝까지 읽고 규칙을 찾아서 숨은 단어를 자물쇠에 넣어 봐!',
        // kind: caesar(알파벳 밀기) / anagram(글자 섞기) / number(숫자 암호) / riddle(영어 수수께끼) / acrostic(첫 글자 모으기) / blank(문법 빈칸)
        // ※ 두 개씩 짝지어 팀에 나눠 줘요 (1·2번, 3·4번 …). 종류가 겹치지 않게 순서를 섞어 두었어요.
        letters: [
          { kind: 'caesar', title: '알파벳 밀기 암호', answer: 'SLEIGH',
            letter: 'Dear M2,\nRudolph hid my password with a secret rule:\nevery letter was moved THREE steps forward in the alphabet. (A → D, B → E ...)\nMove each letter BACK three steps, and you will find what I ride on!\n— Santa',
            code: 'V O H L J K',
            hint: 'V에서 알파벳을 세 칸 거꾸로 가면 S야. 아래 알파벳 줄을 보면서 하나씩 바꿔 봐!' },
          { kind: 'anagram', title: '뒤죽박죽 편지', answer: 'CHIMNEY',
            letter: 'Dear M2,\nOh no! My elves dropped the letters and mixed them up.\nPut them back in the right order.\nClue: I come down THIS into your house on Christmas Eve.\n— Santa',
            code: 'Y M N H I C E',
            hint: '지붕 위에 있는 "굴뚝"! C로 시작해.' },
          { kind: 'number', title: '숫자 암호 (함정 주의)', answer: 'WISH',
            letter: 'Dear M2,\nIn my code, A = 1, B = 2, C = 3 ... Z = 26.\nBut wait! I added 2 to every number to trick you.\nWhat do you make when you blow out the candles?\n— Santa',
            code: '25 · 11 · 21 · 10',
            hint: '숫자마다 2를 먼저 빼 봐. 25 − 2 = 23 → W!' },
          { kind: 'riddle', title: '영어 수수께끼', answer: 'TOWEL',
            letter: 'Dear M2,\nOnly smart students can solve my riddle:\n"What gets WETTER the more it DRIES?"\nThink about what you use after a shower.\n— Santa',
            clue: '샤워하고 몸을 닦는 것 (5글자)',
            hint: '몸을 말릴수록 자기는 젖는 것! T로 시작해.' },
          { kind: 'acrostic', title: '첫 글자 모으기', answer: 'WINTER',
            letter: 'Dear M2,\nFind the English word for each clue below.\nPut the FIRST letters together, and you will find my favorite season!\n— Santa',
            clues: [{ k: '지혜', w: 'wisdom' }, { k: '발명하다', w: 'invent' }, { k: '자연', w: 'nature' }, { k: '전통', w: 'tradition' }, { k: '에너지', w: 'energy' }, { k: '책임', w: 'responsibility' }],
            hint: '첫 번째 단어는 W로 시작해. "지혜" = wisdom' },
          { kind: 'blank', title: '문법 빈칸', answer: 'FLEW',
            letter: 'Dear M2,\nLast night, I ____ over your academy with my reindeer.\nWrite the right form of the verb "fly"!\n— Santa',
            clue: 'Last night(어젯밤) → 과거형! fly의 과거형 (4글자)',
            hint: 'fly - ____ - flown. F로 시작해!' },
          { kind: 'caesar', title: '알파벳 밀기 암호', answer: 'CANDLE',
            letter: 'Dear M2,\nThis time every letter was moved TWO steps forward. (A → C, B → D ...)\nMove each letter BACK two steps.\nIt gives light on a cake and on the table.\n— Santa',
            code: 'E C P F N G',
            hint: 'E에서 두 칸 거꾸로 가면 C야. 아래 알파벳 줄을 보면서 하나씩!' },
          { kind: 'anagram', title: '뒤죽박죽 편지', answer: 'COOKIES',
            letter: 'Dear M2,\nThe elves mixed up the letters again!\nPut them back in the right order.\nClue: Kids leave these with a glass of milk for me.\n— Santa',
            code: 'S K I O C O E',
            hint: '우유랑 같이 먹는 과자! C로 시작해.' },
          { kind: 'number', title: '거꾸로 숫자 암호', answer: 'ANGEL',
            letter: 'Dear M2,\nMy code is upside down this time: Z = 1, Y = 2, X = 3 ... A = 26.\nWho sits on top of some Christmas trees?\n— Santa',
            code: '26 · 13 · 20 · 22 · 15',
            hint: '27에서 숫자를 빼면 보통 순서가 돼. 27 − 26 = 1 → A!' },
          { kind: 'riddle', title: '영어 수수께끼', answer: 'CLOCK',
            letter: 'Dear M2,\nHere is a riddle for you:\n"I have HANDS, but I cannot clap.\nI have a FACE, but I cannot smile."\nWhat am I?\n— Santa',
            clue: '벽에 걸려 있어 (5글자)',
            hint: '시침·분침이 "손"이야. C로 시작해!' },
          { kind: 'acrostic', title: '첫 글자 모으기', answer: 'GLOVES',
            letter: 'Dear M2,\nFind the English word for each clue below.\nPut the FIRST letters together. You wear them on cold days!\n— Santa',
            clues: [{ k: '정부', w: 'government' }, { k: '언어', w: 'language' }, { k: '기회', w: 'opportunity' }, { k: '방문하다', w: 'visit' }, { k: '환경', w: 'environment' }, { k: '해결책', w: 'solution' }],
            hint: '첫 번째 단어는 G로 시작해. "정부" = government' },
          { kind: 'blank', title: '문법 빈칸', answer: 'FASTER',
            letter: 'Dear M2,\nRudolph is ______ than all the other reindeer.\nWrite the right form of "fast"!\n— Santa',
            clue: 'than이 있으면 비교급! fast의 비교급 (6글자)',
            hint: 'fast - ______ - fastest. 끝에 -er!' }
        ] },
      { id: 'game', building: 'gameland', title: '게임랜드', sub: '4개 게임 연속 도전', type: 'games', minutes: 12,
        intro: '게임 4개를 차례로 다 깨야 열쇠가 나와! 게임마다 번갈아 가면서 한 사람씩 도전해. 실패하면 실수 +1, 다시 도전!',
        games: [
          { game: 'run', name: '달려라 포스', goal: 150, rule: '눈덩이·눈사람을 피해서 <b>150점</b>까지 달리기! (두 번 누르면 더 높이 점프)',
            hint: '선물을 먹으면 10점씩! 장애물이 가까이 왔을 때 점프해. 두 번 연속 누르면 더 높이 뛰어.' },
          { game: 'stack', name: '선물 쌓기', goal: 10, lives: 2, rule: '선물을 <b>10층</b>까지 쌓기! 목숨은 2개.',
            hint: '선물이 아래 선물과 딱 겹칠 때 눌러. 옆 친구가 "지금!" 하고 외쳐 주면 쉬워져!' },
          { game: 'whack', name: '캐릭터를 잡아라', goal: 25, rule: '30초 안에 <b>25점</b> 넘기기! 눈덩이를 누르면 -2점.',
            hint: '눈덩이는 절대 누르지 마! 황금 포스는 +3점이야.' },
          { game: 'memory', name: '메모리 카드', limit: 50, rule: '카드 짝 8개를 <b>50초 안에</b> 다 찾기! (첫 카드를 뒤집으면 시작)',
            hint: '옆 친구가 카드 위치를 같이 외워 주면 훨씬 빨라!' }
        ],
        hint: '게임마다 힌트가 달라.' },
      { id: 'tree', building: 'tree', title: '추억 트리', sub: '선생님께 한 줄', type: 'relay',
        intro: '트리에 불을 켜야 열쇠가 보여! 두 사람 모두 선생님께 한 줄씩 써 줘. 다 쓰면 트리에 불이 켜지고, 선생님께 그대로 전달돼!',
        prompt: '올해 선생님께 꼭 하고 싶었던 말 한 줄!',
        hint: '거창하지 않아도 돼. "숙제 늦게 내서 죄송했어요. 1년 동안 감사했어요!"처럼 짧게!' },
      { id: 'gb', building: 'guestbook', title: '방명록', sub: '우리 반 고인물 테스트', type: 'quiz',
        intro: '우리 반을 진짜 아는 사람만 풀 수 있는 문제야. 모두 맞혀야 열쇠가 나와! 틀리면 실수 +1.',
        questions: [
          { q: '올해 우리 반이 본 내신 시험은 몇 번?', a: ['2번', '3번', '4번', '5번'], c: 2, fixed: true },
          { q: '단어 재시가 제일 많았던 달은?', a: ['3월', '6월', '9월', '11월'], c: 1, fixed: true },
          { q: '우리 반 수업 시작 전에 꼭 하는 것은?', a: ['단어 시험', '출석 부르기', '숙제 검사', '노래 듣기'], c: 0 }
        ],
        hint: '1번은 중3 문 편지에도 나와. 작년이랑 다르게 ○번이나!' }
    ]
  };
  // 팀마다 똑같이 나오는 섞기 (새로고침해도 순서가 안 바뀜)
  S.seeded = function (str) {
    var h = 1779033703 ^ str.length;
    for (var i = 0; i < str.length; i++) { h = Math.imul(h ^ str.charCodeAt(i), 3432918353); h = (h << 13) | (h >>> 19); }
    return function () {
      h = Math.imul(h ^ (h >>> 16), 2246822507); h = Math.imul(h ^ (h >>> 13), 3266489909); h ^= h >>> 16;
      return (h >>> 0) / 4294967296;
    };
  };
  S.shuffle = function (arr, rnd) {
    var a = arr.slice();
    for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(rnd() * (i + 1)), t = a[i]; a[i] = a[j]; a[j] = t; }
    return a;
  };
  // 팀별 방 문제 만들기 (문제·보기 섞기, 편지 나눠 주기)
  S.escRoomFor = function (teamId, room) {
    var E = S.ESCAPE, rnd = S.seeded(teamId + ':' + room.id);
    if (room.type === 'digits' || room.type === 'quiz') {
      var qs = S.shuffle(room.questions, rnd).slice(0, room.pick || room.questions.length).map(function (q) {
        var idx = q.a.map(function (_, i) { return i; });
        if (!q.fixed) idx = S.shuffle(idx, rnd);
        return { q: q.q, a: idx.map(function (i) { return q.a[i]; }), c: idx.indexOf(q.c) };
      });
      return { qs: qs, answer: qs.map(function (q) { return q.c + 1; }).join('') };
    }
    if (room.type === 'letters') {
      var k = 0, n = room.perTeam || 1, out = [];
      var tid = String(teamId).split(':').pop();
      E.teams.forEach(function (t, i) { if (t.id === tid) k = i; });
      if (String(teamId).indexOf('p:') === 0) k = Math.floor(rnd() * 100);
      for (var j = 0; j < n; j++) out.push(room.letters[(k * n + j) % room.letters.length]);
      return { letters: S.shuffle(out, rnd) };
    }
    return {};
  };
  // 탈출 기록 = 걸린 시간 + 직접 본 힌트 + 넘어가기 / 실수 = 오답·게임 실패 + 직접 본 힌트 + 넘어가기
  S.escRecord = function (st) {
    var E = S.ESCAPE;
    if (!st || !st.startedAt) return { elapsed: 0, paid: 0, skips: 0, wrong: 0, mistakes: 0, total: 0 };
    var el = Math.max(0, Math.floor(((st.finishedAt || Date.now()) - st.startedAt) / 1000));
    var free = st.free || {}, paid = Object.keys(st.hints || {}).filter(function (k) { return !free[k]; }).length;
    var sk = Object.keys(st.skips || {}).length, wrong = Number(st.miss) || 0;
    return { elapsed: el, paid: paid, skips: sk, wrong: wrong, mistakes: wrong + paid + sk, total: el + paid * E.hintPenalty + sk * E.skipPenalty };
  };
  S.escGrade = function (mistakes) {
    var G = S.ESCAPE.grades;
    for (var i = 0; i < G.length; i++) if (mistakes <= G[i].max) return { amount: G[i].amount, label: G[i].label, rank: i };
    return { amount: G[G.length - 1].amount, label: G[G.length - 1].label, rank: G.length - 1 };
  };
  // 예전 이름 (호환): 열쇠 수는 안 씀
  S.escReward = function (keys, order, st) { return S.escGrade(S.escRecord(st || {}).mistakes).amount; };
  S.escDay = function (d) {
    d = d || new Date();
    var k = new Date(d.getTime() + (9 * 60 + d.getTimezoneOffset()) * 60000);   // 한국 날짜
    return k.getFullYear() + '-' + ('0' + (k.getMonth() + 1)).slice(-2) + '-' + ('0' + k.getDate()).slice(-2);
  };
  S.escCurrent = function (st) {
    var R = S.ESCAPE.rooms;
    for (var i = 0; i < R.length; i++) if ((st.keys || []).indexOf(R[i].id) < 0) return i;
    return R.length;
  };

  // ---------- 금지어 검사 (띄어쓰기·특수문자·숫자 끼워넣기 우회도 잡기) ----------
  S.BAD_WORDS = [
    '시발', '씨발', '씨바', '시바', '씨빨', '시벌', '씨벌', '쓰발', '슈발', 'ㅅㅂ', 'ㅆㅂ', 'ㅅㅃ', 'ㅆㅃ', 'sibal', 'tlqkf',
    '병신', '븅신', '빙신', '병쉰', 'ㅂㅅ', 'ㅄ', '좆', '존나', '졸라', '조낸', 'ㅈㄴ', 'ㅈㄹ', '지랄', '염병', '옘병',
    '개새', '개색', '개세', '새끼', '색기', '쌔끼', 'ㅅㄲ', '미친', '미쳤냐', 'ㅁㅊ', '닥쳐', '꺼져', '엿먹',
    '등신', '멍청', '찐따', '애미', '애비', '느금', '니미', '느개비', '패드립', '죽어', '죽을래', '뒤져', '뒈져',
    '꼴통', '돼지새', '틀딱', '한남', '김치녀', '섹스', '야동', 'ㅗ', '엿같', '개같', '개빡', '쓰레기같', '루저',
    '장애인같', '정신병', '발암', '극혐', '꺼지', '닥치', 'fuck', 'shit', 'bitch', 'damn'
  ];
  S.normalize = function (t) {
    return String(t || '').toLowerCase().replace(/[^0-9a-z가-힣ㄱ-ㅎㅏ-ㅣ]/g, '').replace(/[0-9]/g, '');
  };
  S.findBadWord = function (text, extra) {
    var n = S.normalize(text), list = S.BAD_WORDS.concat(extra || []);
    var squeeze = n.replace(/(.)\1+/g, '$1');                         // 씨이이발 → 씨이발, ㅅㅅㅂ → ㅅㅂ
    var noFill = squeeze.replace(/[이으아어ㅣㅡㅏㅓ]/g, '');             // 씨이발 → 씨발 (끼워넣은 모음 빼기)
    for (var i = 0; i < list.length; i++) {
      var w = S.normalize(list[i]);
      if (!w) continue;
      if (n.indexOf(w) >= 0 || squeeze.indexOf(w) >= 0) return list[i];
      var wf = w.replace(/[이으아어ㅣㅡㅏㅓ]/g, '');
      if (wf.length >= 2 && noFill.indexOf(wf) >= 0) return list[i];
    }
    return null;
  };
  S.findPersonalInfo = function (text) {
    var t = String(text || '');
    if (/01[016789][\s.\-]?\d{3,4}[\s.\-]?\d{4}/.test(t)) return '전화번호';
    if (/https?:|www\.|\.(com|net|kr|co)\b|@[a-z0-9_]{3,}/i.test(t)) return '주소';
    return null;
  };
  S.checkTreeMessage = function (msg, extra) {
    msg = String(msg || '').trim();
    if (!msg) return '메시지를 적어 줘!';
    if (msg.length > S.TREE.maxLen) return S.TREE.maxLen + '자까지만 쓸 수 있어!';
    if (S.findBadWord(msg, extra)) return '바르고 고운 말로 다시 써 줘!';
    return '';
  };

  return S;
})();
if (typeof module !== 'undefined') module.exports = SHARED;
