var SHEET_ID = '1-IrBGbuQmcQ9Za1LCZKfV6XUaGIV5gtut5npHw0Gu_E';

// 매체 · 목적 · 상품명 대응표가 들어가는 탭. 없으면 기본값으로 만들어 준다.
var CONFIG_SHEET_NAME = '설정';

// 앱이 columns 를 함께 보내므로, 열이 늘어나도 이 스크립트는 다시 배포하지 않아도 된다.
var FALLBACK_COLUMNS = [
  { key: 'filename', label: '파일명' },
  { key: 'media', label: '매체' },
  { key: 'eventDate', label: '행사일자' },
  { key: 'product', label: '상품명' },
  { key: 'channel', label: '행사채널' }
];

// 파일명 뒤에 붙는 열. utm-builder 시트와 같은 차례로 둔다.
//   url → LINK(GA) · NT · FM → 캠페인명 · 광고그룹명 · 광고명 → utm_*
// 랜딩링크 · 목적 · 타겟팅 · 담당자는 사람이 채우는 칸이다. (담당자는 앱에서도 보낸다)
// URL유형은 UTM 빌더가 적는다 — 'FM(라이브예고)' 로 적힌 줄만 워크스페이스 전용 칸을 채운다.
var INPUT_HEADERS = ['랜딩링크', '목적', '타겟팅', '담당자', 'URL유형'];
var LIVE_PREVIEW_TYPE = 'FM(라이브예고)';
// FM(라이브예고) 는 예고 주소(http~) 없이 랜딩링크 뒤에 파라미터만 잇는다.
// 예고 주소까지 붙인 완성 링크는 워크스페이스 전용 칸에 따로 둔다.
var LIVE_PREVIEW_WS = 'FM(라이브예고)_워크스페이스';
var FORMULA_HEADERS = ['LINK(GA)', 'NT(일반)', 'NT(쇼핑스토리)', 'FM(쇼핑라이브)', 'FM(라이브예고)', LIVE_PREVIEW_WS,
  '캠페인명', '광고그룹명', '광고명'];

// 라이브예고는 쇼핑라이브 예고 페이지 주소로 늘 시작한다 — 랜딩링크에는 그 뒤 토막(라이브 번호)만 적는다.
// 주소를 통째로 적어 두어도 앞부분이 두 번 붙지 않게 떼고 붙인다 (UTM 빌더 화면과 같은 규칙).
var LIVE_PREVIEW_BASE = 'https://view.shoppinglive.naver.com/lives/';
var UTM_HEADERS = INPUT_HEADERS.concat(FORMULA_HEADERS);

// 파트별 탭. 앱이 sheet 이름을 함께 보내면 그 탭에 적재한다.
var PART_SHEETS = ['세일즈마케팅', '더플렌더_파트', '생활가전_파트'];

// 그 탭에만 두는 사람 입력 칸. 타겟팅 바로 뒤에 놓는다.
//   소재유형 → LINK(GA) 의 utm_term (검색광고는 예전처럼 {keyword})
var SHEET_INPUT_HEADERS = { '세일즈마케팅': ['소재유형'] };

// 맨 앞에 두는 열. 이 차례대로 왼쪽에 놓는다 (이미 있는 열도 여기로 끌어온다).
// 세팅명 → 행사명 → 상품명 차례다. 시트를 열면 '어느 세팅의 무슨 행사, 무슨 제품' 이
// 왼쪽 세 칸에서 한눈에 보여야 한다. 세팅명은 사람이 적는 칸이라 앱은 비운 채로 만든다.
var FRONT_HEADERS = ['세팅명', '행사명', '상품명'];

// 더 쓰지 않는 열. 값이 비어 있으면 지운다. (사람이 적은 값이 남아 있으면 손대지 않는다)
var OBSOLETE_HEADERS = ['쇼핑라이브링크', '메시지 유형', '최종행사명', '연령'];

// 수식으로 만들던 열. 링크 · 광고명 안에 이미 들어 있어 값이 있어도 지운다.
var DROP_HEADERS = ['발번시각', 'NT', 'utm_source', 'utm_medium', 'utm_campaign', 'utm_content', 'utm_term'];

// 세로 소재는 가로와 같은 소재라 UTM 을 따로 만들지 않는다. (앱도 적재에서 뺀다)
var VERTICAL_MARK = '(세로)';

// 수식이 참조하는 열. 하나라도 없으면 UTM 을 만들지 않는다.
var SOURCE_HEADERS = ['파일명', '매체'];

// 설정 탭의 열 자리. B열에 utm_campaign 이 끼어 들어가 뒤 표가 한 칸씩 밀렸다.
//   A:D 매체 · utm_campaign · utm_source · utm_medium
//   F:G 목적 · 목적(영문)
//   I:K 상품명 · 제품코드 · 제품 정식명
//   L:M 행사채널 · 매출채널
var CFG_MEDIA_COL = 1;
var CFG_PURPOSE_COL = 6;
var CFG_PRODUCT_COL = 9;
var CFG_SALES_COL = 12;
var CFG_HEADERS = ['매체', 'utm_campaign', 'utm_source', 'utm_medium', '', '목적', '목적(영문)', '',
  '상품명', '제품코드', '제품 정식명', '행사채널', '매출채널'];

// 매체 대응표 — 매체 · utm_campaign · utm_source · utm_medium. 시트에서 직접 고친 값을 옮겨 둔 것이다.
// utm_campaign 은 GA 링크(LINK(GA))의 utm_campaign 에 그대로 들어간다.
// utm_medium 에 지면을 적어 두면 쇼핑라이브의 sn 도 같은 값을 쓴다.
var DEFAULT_MEDIA = [
  ['메타', 'facebook', 'facebook', 'display'],
  ['GFA-피드', 'naver', 'gfa', 'feed'],
  ['GFA-쇼핑소식', 'naver', 'gfa', 'shopping'],
  ['GFA-스마트채널', 'naver', 'gfa', 'smart'],
  ['카카오-비즈보드', 'kakao', 'kakao', 'bizboard'],
  ['카카오-디스플레이', 'kakao', 'kakao', 'display'],
  ['구글-디멘드젠', 'google', 'google', 'demandgen'],
  ['인플루언서-인스타', 'influencer', 'instagram', 'affiliate'],
  ['인플루언서-유튜브', 'influencer', 'youtube', 'affiliate'],
  ['인플루언서', 'influencer', 'influencer', 'affiliate']
];

var DEFAULT_PURPOSE = [
  ['구매', 'purchase'], ['트래픽', 'traffic'], ['참여', 'participation'], ['잠재고객', 'prospect'],
  ['브랜딩', 'branding'], ['도달', 'reach'], ['가입', 'sign-up'], ['메시지', 'message'],
  ['친구추가', 'friend'], ['재생', 'view']
];

// 행사채널 → 매출채널 (광고그룹명 마지막 토막)
var DEFAULT_SALES = [
  ['자사몰', 'officialWebsite'], ['네이버', 'naver'], ['오늘의집', 'ohouse'], ['카카오', 'kakao'],
  ['CJ', 'cj'], ['G마켓', 'gmarket'], ['29CM', '29cm'], ['컬리', 'kurly'], ['이마트', 'emart'],
  ['11번가', '11st'], ['하이마트', 'himart'], ['전자랜드', 'etland'], ['현대홈쇼핑', 'hyundai'],
  ['롯데홈쇼핑', 'lotte'], ['롯데', 'lotte'], ['쿠팡', 'coupang'], ['공구', 'groupbuy'],
  ['오프라인', 'offline'], ['이벤트', 'event'], ['KOL 라이브', 'kolLive']
];

// 상품명 → 제품코드(광고명용) · 제품 정식명(캠페인명용). 정식명은 index 탭 J열 그대로다.
var DEFAULT_PRODUCT = [
  ['더플렌더', 'flender', '미닉스 더 플렌더'],
  ['더플렌더mini', 'flender-mini', '미닉스 더 플렌더(mini)'],
  ['더플렌더PLUS', 'flender-plus', '미닉스 더 플렌더_더 플렌더(PLUS)'],
  ['더플렌더MAX', 'flender-max', '미닉스 더 플렌더_더 플렌더(MAX)'],
  ['더슬림', 'theslim', '미닉스 더 슬림_더 슬림'],
  ['더시프트', 'theshift', '미닉스 더 시프트_더 시프트'],
  ['더에어드라이', 'theairdry', '미닉스 미니건조기_더 에어드라이'],
  ['식기세척기', 'dishwasher', '미닉스 미니 식기세척기'],
  ['건조기', 'dryer', '미닉스 미니건조기'],
  ['건조기필터', 'dryerfilter', '미닉스 리필상품'],
  ['건조기시트', 'dryersheets', '미닉스 리필상품'],
  ['하드필터', 'hardfilter', '미닉스 리필상품'],
  ['하드락필터', 'hardfilter-rock', '미닉스 리필상품'],
  ['푸드컨테이너', 'foodcontainer', '미닉스 리필상품'],
  ['식기세제', 'dishdetergent', '미닉스 리필상품'],
  ['악세사리', 'accessories', '미닉스 리필상품']
];

// ── 앱 → 시트 적재 ──────────────────────────────────────────────
// ── 로그인 확인 (미닉스 구글 계정만) ───────────────────────────────────
// 화면(파이어베이스 호스팅)은 정적 파일이라 그 자체로 문을 걸 수 없다. 그래서 여기서 막는다 —
// 웹 앱 주소가 새어도, 로그인 표(ID 토큰) 없이는 시트를 읽지도 쓰지도 못한다.
//
//   사람    화면이 구글 로그인으로 받은 ID 토큰을 payload.token 에 실어 보낸다.
//   기계    내 PC 에서 도는 네이버 적재 스크립트는 payload.key 에 스크립트 속성
//           PUSH_KEY 와 같은 글자를 실어 보낸다 (그 PC 에만 두는 값이다).
//
// 급할 때 끄는 법: 스크립트 속성 REQUIRE_LOGIN 을 off 로 둔다 (다시 배포할 것 없다).
var LOGIN_DOMAINS = ['athomecorp.com'];
var LOGIN_API_KEY = 'AIzaSyB6ce9On5hjmyB_5Gz-uSljpZAryWtwBo8';   // 파이어베이스 웹 키 (공개돼도 되는 값)

function loginCheck_(payload) {
  var props = PropertiesService.getScriptProperties();
  if (String(props.getProperty('REQUIRE_LOGIN') || '').toLowerCase() === 'off') return '';

  var key = String((payload && payload.key) || '');
  if (key) {
    var want = String(props.getProperty('PUSH_KEY') || '');
    if (want && key === want) return '적재도구';
    throw new Error('적재 열쇠가 맞지 않습니다.');
  }

  var token = String((payload && payload.token) || '');
  if (!token) throw new Error('로그인이 필요합니다 — 화면을 새로 고쳐 미닉스 계정으로 들어와 주세요.');

  // 요청마다 구글에 물으면 느리다. 같은 표는 5분간 기억한다.
  var cache = CacheService.getScriptCache();
  var slot = 'login:' + Utilities.base64EncodeWebSafe(
    Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, token));
  var kept = cache.get(slot);
  if (kept) return kept;

  var answer = UrlFetchApp.fetch(
    'https://identitytoolkit.googleapis.com/v1/accounts:lookup?key=' + LOGIN_API_KEY,
    { method: 'post', contentType: 'application/json',
      payload: JSON.stringify({ idToken: token }), muteHttpExceptions: true });
  if (answer.getResponseCode() !== 200) {
    throw new Error('로그인이 만료됐습니다 — 화면을 새로 고쳐 주세요.');
  }
  var body = JSON.parse(answer.getContentText() || '{}');
  var who = (body.users && body.users[0]) || null;
  var mail = String((who && who.email) || '').toLowerCase();
  var ok = false;
  for (var i = 0; i < LOGIN_DOMAINS.length; i++) {
    if (mail.slice(-(LOGIN_DOMAINS[i].length + 1)) === '@' + LOGIN_DOMAINS[i]) ok = true;
  }
  if (!ok) throw new Error(mail ? mail + ' 은 미닉스 계정이 아닙니다.' : '로그인을 확인하지 못했습니다.');
  cache.put(slot, mail, 300);
  return mail;
}

function doPost(e) {
  try {
    var payload = JSON.parse(e.postData.contents);
    var who = loginCheck_(payload);             // 로그인 표를 먼저 본다
    if (who && !payload.by) payload.by = who;   // 누가 고쳤는지 시트에 남긴다

    // action 이 있으면 시트 적재가 아니라 조회 요청이다 (매체별 성과 화면)
    if (payload.action) return json(handleAction_(payload));

    var columns = (payload.columns && payload.columns.length) ? payload.columns : FALLBACK_COLUMNS;
    var rows = payload.rows || [];

    var book = SpreadsheetApp.openById(SHEET_ID);
    var sheet = targetSheet_(book, payload.sheet);
    ensureConfigSheet_(book);
    var map = ensureColumns_(sheet, columns);

    // 앱이 보낸 열 차례가 아니라 시트의 헤더 자리에 맞춰 넣는다.
    var firstRow = sheet.getLastRow() + 1;
    if (rows.length) {
      var width = sheet.getLastColumn();
      var grid = rows.map(function (row) {
        var line = [];
        for (var i = 0; i < width; i += 1) line.push('');
        columns.forEach(function (column) {
          var at = map[column.label];
          if (!at) return;
          var value = row[column.key];
          if (column.key === 'createdAt') value = value ? new Date(value) : new Date();
          line[at - 1] = value === undefined || value === null ? '' : value;
        });
        return line;
      });
      sheet.getRange(firstRow, 1, grid.length, width).setValues(grid);
      writeUtm_(sheet, map, firstRow, rows.length);
    }

    return json({ ok: true, added: rows.length });
  } catch (error) {
    return json({ ok: false, error: String(error) });
  }
}

// 카페24 가 승인 뒤 인증코드를 붙여 이 주소로 돌려보낸다 (?code=...&state=...). 그 외에는 예전 그대로.
function doGet(e) {
  var p = (e && e.parameter) || {};
  if (p.state && (p.code || p.error)) return cafe24Callback_(p);
  // build — 웹앱 주소를 브라우저로 열면 지금 배포된 판이 보인다 (배포가 됐는지 확인용)
  return json({ ok: true, message: 'minix filename endpoint', build: META_MAKE_BUILD });
}

function json(payload) {
  return ContentService.createTextOutput(JSON.stringify(payload))
    .setMimeType(ContentService.MimeType.JSON);
}

// 파트 이름으로 탭을 고른다. 없으면 만들고, 이름이 없으면 첫 파트 탭.
function targetSheet_(book, name) {
  var wanted = String(name || '').trim();
  if (wanted && PART_SHEETS.indexOf(wanted) >= 0) {
    return book.getSheetByName(wanted) || book.insertSheet(wanted, 0);
  }
  return book.getSheetByName(PART_SHEETS[0]) || book.getSheets()[0];
}

// UTM 을 붙이는 탭인가 (설정 탭은 건드리지 않는다)
function isPartSheet_(sheet) {
  var name = sheet.getName();
  if (name === CONFIG_SHEET_NAME) return false;
  return PART_SHEETS.indexOf(name) >= 0 || sheet.getIndex() === 1;
}

// ── 시트에서 직접 입력했을 때 ───────────────────────────────────
// 파일명을 손으로 적거나 붙여넣어도 같은 UTM 이 붙는다.
function onEdit(e) {
  if (!e || !e.range) return;
  var sheet = e.range.getSheet();
  if (!isPartSheet_(sheet)) return;

  var map = headerMap_(sheet);
  if (!hasSources_(map)) {
    // UTM 열이 아직 없는 시트라면 여기서 만들어 준다. (앱 적재를 기다리지 않아도 되게)
    try {
      ensureConfigSheet_(sheet.getParent());
      map = ensureColumns_(sheet, FALLBACK_COLUMNS);
    } catch (error) {
      return;
    }
    if (!hasSources_(map)) return;
  }
  // 손으로 고친 UTM 값을 곧바로 되돌리지 않도록, 입력 칸을 건드렸을 때만 다시 만든다.
  if (!touchesInput_(map, e.range)) return;

  var first = Math.max(e.range.getRow(), 2);
  var last = e.range.getRow() + e.range.getNumRows() - 1;
  if (last < first) return;
  writeUtm_(sheet, map, first, last - first + 1);
}

function onOpen() {
  SpreadsheetApp.getUi().createMenu('UTM')
    .addItem('전체 행 다시 계산', 'fillAllUtm')
    .addItem('FM(라이브예고) 칸만 채우기', 'fillLivePreview')
    .addItem('설정 시트 만들기 · 확인', 'openConfigSheet')
    .addItem('메타 연결 확인', 'checkMetaToken')
    .addItem('구글 연결 확인', 'checkGoogleAds')
    .addItem('카카오 연결 확인', 'checkKakaoToken')
    .addItem('Clarity 연결 확인', 'checkClarity')
    .addItem('미닉스 밀어넣기 확인', 'checkMediaPush')
    .addSeparator()
    .addSubMenu(SpreadsheetApp.getUi().createMenu('월별 예산')
      .addItem('지금 한 번 올리기', 'budgetDailyRun')
      .addItem('아침 자동 올리기 켜기', 'budgetDailyInstall')
      .addItem('아침 자동 올리기 끄기', 'budgetDailyRemove')
      .addItem('자동 올리기 확인', 'budgetDailyCheck')
      .addItem('판매채널 매체 확인 (메타 · 구글)', 'budgetChannelCheck')
      .addItem('손으로 건 트리거 표시하기', 'budgetDailyMarkOn'))
    .addSubMenu(SpreadsheetApp.getUi().createMenu('카페24')
      .addItem('연결하기', 'cafe24Connect')
      .addItem('연결 확인', 'cafe24Check')
      .addItem('지금 한 번 적재 (최근 7일)', 'cafe24DailyRun')
      .addItem('기간 정해 적재', 'cafe24LoadRange')
      .addItem('아침 자동 적재 켜기', 'cafe24DailyInstall')
      .addItem('아침 자동 적재 끄기', 'cafe24DailyRemove')
      .addItem('응답 모양 보기', 'cafe24Probe'))
    .addSubMenu(SpreadsheetApp.getUi().createMenu('네이버 GFA')
      .addItem('지금 적재 요청', 'gfaJobAsk')
      .addItem('적재 상태 보기', 'gfaJobCheck')
      .addItem('요청 지우기', 'gfaJobCancel'))
    .addSubMenu(SpreadsheetApp.getUi().createMenu('브랜드검색 검수 알림')
      .addItem('지금 한 번 확인', 'bsInspectCheck')
      .addItem('1시간마다 켜기', 'bsInspectInstall')
      .addItem('끄기', 'bsInspectRemove'))
    .addSubMenu(SpreadsheetApp.getUi().createMenu('카카오모먼트 반려 알림')
      .addItem('지금 한 번 확인', 'kakaoInspectCheck')
      .addItem('1시간마다 켜기', 'kakaoInspectInstall')
      .addItem('끄기', 'kakaoInspectRemove'))
    .addSubMenu(SpreadsheetApp.getUi().createMenu('메타 일일성과 슬랙')
      .addItem('지금 한 번 보내기', 'metaDailySend')
      .addItem('매일 아침 켜기', 'metaDailyInstall')
      .addItem('끄기', 'metaDailyRemove'))
    .addSubMenu(SpreadsheetApp.getUi().createMenu('주간미팅 작성 안내 슬랙')
      .addItem('지금 한 번 보내기', 'weeklyRemindSend')
      .addItem('매주 화요일 11시 켜기', 'weeklyRemindInstall')
      .addItem('끄기', 'weeklyRemindRemove'))
    .addToUi();
}

// 파트 탭을 모두 돌며 이미 쌓여 있던 행까지 채운다.
// 소재문구-* 탭도 함께 훑는다 — 거기엔 UTM 수식이 없어 머리글만 맞춰 준다.
// (그 탭은 적재할 때 tndFlatSheet_ 가 고치는데, 요즘은 GFA · 카카오만 적재해서
//  나머지 탭은 아무도 건드리지 않는다. 그래서 여기서 한 번에 맞춘다)
function fillAllUtm() {
  var book = SpreadsheetApp.openById(SHEET_ID);
  ensureConfigSheet_(book);
  var fixed = 0;
  book.getSheets().forEach(function (sheet) {
    if (String(sheet.getName()).indexOf(TND_FLAT_PREFIX) === 0) {
      tndFlatFix_(sheet);
      fixed += 1;
      return;
    }
    if (!isPartSheet_(sheet)) return;
    var map = ensureColumns_(sheet, FALLBACK_COLUMNS);
    if (sheet.getLastRow() < 2) return;
    writeUtm_(sheet, map, 2, sheet.getLastRow() - 1);
  });
  return fixed;
}

/* FM(라이브예고) 칸 · 워크스페이스 전용 칸만 채운다. '전체 행 다시 계산' 은 광고명 · 링크까지
   모두 다시 써서, 규칙이 바뀐 뒤(광고명에 타겟팅)에는 이미 집행 중인 옛 줄의 광고명이 바뀐다.
   이 두 칸만 채울 때는 이걸 쓴다. */
function fillLivePreview() {
  var book = SpreadsheetApp.openById(SHEET_ID);
  ensureConfigSheet_(book);
  var labels = ['FM(라이브예고)', LIVE_PREVIEW_WS];
  var filled = 0;
  book.getSheets().forEach(function (sheet) {
    if (String(sheet.getName()).indexOf(TND_FLAT_PREFIX) === 0 || !isPartSheet_(sheet)) return;
    var map = ensureColumns_(sheet, FALLBACK_COLUMNS);
    var last = sheet.getLastRow();
    if (last < 2 || !hasSources_(map)) return;
    var names = sheet.getRange(2, map['파일명'], last - 1, 1).getValues();
    var rows = names.map(function (line, i) {
      var name = String(line[0]).trim();
      if (name === '' || name.indexOf(VERTICAL_MARK) >= 0) return null;
      filled += 1;
      return utmFormulas_(map, i + 2);
    });
    labels.forEach(function (label) {
      var at = FORMULA_HEADERS.indexOf(label);
      sheet.getRange(2, map[label], rows.length, 1).setFormulas(rows.map(function (one) {
        return [one ? one[at] : ''];
      }));
    });
  });
  var message = 'FM(라이브예고) · 워크스페이스 칸을 ' + filled + '줄 채웠습니다 (다른 칸은 그대로 둡니다).';
  Logger.log(message);
  try { SpreadsheetApp.getUi().alert(message); } catch (ignore) { /* 로그로만 */ }
  return message;
}

function openConfigSheet() {
  var book = SpreadsheetApp.openById(SHEET_ID);
  book.setActiveSheet(ensureConfigSheet_(book));
}

// ── 열 맞추기 ───────────────────────────────────────────────────
function headerMap_(sheet) {
  var width = Math.max(sheet.getLastColumn(), 1);
  var header = sheet.getRange(1, 1, 1, width).getValues()[0];
  var map = {};
  header.forEach(function (label, i) {
    var key = String(label).trim();
    if (key && !map[key]) map[key] = i + 1;
  });
  return map;
}

function hasSources_(map) {
  return SOURCE_HEADERS.concat(UTM_HEADERS).every(function (label) { return !!map[label]; });
}

// 없는 열은 만들고, 정해진 차례대로 놓는다.
//   행사명(수기) → 앱이 보내는 열 → 랜딩링크 · 목적 · 타겟팅 → 링크 · 이름
// 목록에 없는 옛 열은 오른쪽 끝으로 밀린다.
function ensureColumns_(sheet, columns) {
  dropObsolete_(sheet);

  // 어떤 화면이 보내든 차례는 늘 같다. 이번에 안 보낸 열도 제자리를 지킨다.
  var wanted = [];
  var extra = SHEET_INPUT_HEADERS[sheet.getName()] || [];
  var inputs = INPUT_HEADERS.slice();
  inputs.splice.apply(inputs, [inputs.indexOf('타겟팅') + 1, 0].concat(extra));
  FRONT_HEADERS
    .concat(FALLBACK_COLUMNS.map(function (column) { return column.label; }))
    .concat(columns.map(function (column) { return column.label; }))
    .concat(inputs, FORMULA_HEADERS)
    .forEach(function (label) {
      if (OBSOLETE_HEADERS.indexOf(label) >= 0) return;   // 옛 앱이 보내도 다시 만들지 않는다
      if (wanted.indexOf(label) < 0) wanted.push(label);
    });

  var map = headerMap_(sheet);
  var next = sheet.getLastColumn() + 1;
  wanted.forEach(function (label) {
    if (map[label]) return;
    sheet.getRange(1, next).setValue(label);
    map[label] = next;
    next += 1;
  });

  map = orderColumns_(sheet, wanted);
  applyPurposeRule_(sheet, map);
  clearFormulaRules_(sheet, map);
  return map;
}

// 수식 칸에는 고르기 규칙(데이터 확인)을 두지 않는다. 열을 옮기다 옆 칸(소재유형 img · video)의
// 규칙이 수식 칸으로 넘어오면, 수식을 쓸 때 '데이터 확인 규칙을 위반합니다' 로 통째로 멈춘다.
function clearFormulaRules_(sheet, map) {
  var rows = Math.max(sheet.getMaxRows() - 1, 1);
  FORMULA_HEADERS.forEach(function (label) {
    if (map[label]) sheet.getRange(2, map[label], rows, 1).clearDataValidations();
  });
}

// 수식으로 만들던 열은 값이 있어도 지운다. (다시 만들 수 있는 값이다)
function dropObsolete_(sheet) {
  DROP_HEADERS.forEach(function (label) {
    var column = headerMap_(sheet)[label];
    if (column) sheet.deleteColumn(column);
  });

  OBSOLETE_HEADERS.forEach(function (label) {
    var column = headerMap_(sheet)[label];
    if (!column) return;
    var lastRow = sheet.getLastRow();
    var used = lastRow > 1 && sheet.getRange(2, column, lastRow - 1, 1).getValues().some(function (line) {
      return String(line[0]).trim() !== '';
    });
    if (!used) sheet.deleteColumn(column);
  });
}

// 정해진 차례대로 앞에서부터 끌어온다. 왼쪽으로만 옮기므로 순서가 꼬이지 않는다.
function orderColumns_(sheet, wanted) {
  wanted.forEach(function (label, i) {
    var at = headerMap_(sheet)[label];
    if (!at || at <= i + 1) return;
    sheet.moveColumns(sheet.getRange(1, at, 1, 1), i + 1);
  });
  return headerMap_(sheet);
}

// 목적 칸은 설정 시트의 목록에서 고르게 한다.
function applyPurposeRule_(sheet, map) {
  var config = sheet.getParent().getSheetByName(CONFIG_SHEET_NAME);
  if (!config || !map['목적']) return;
  var rule = SpreadsheetApp.newDataValidation()
    .requireValueInRange(config.getRange(2, CFG_PURPOSE_COL, 199, 1), true)
    .setAllowInvalid(true)
    .build();
  sheet.getRange(2, map['목적'], Math.max(sheet.getMaxRows() - 1, 1)).setDataValidation(rule);
}

// ── UTM 수식 쓰기 ───────────────────────────────────────────────
// 수식 열이 아닌 칸(행사명 · 파일명 · 매체 · 상품명 · 랜딩링크 · 목적 …) 을 건드렸는가
function touchesInput_(map, range) {
  var formulaColumns = {};
  FORMULA_HEADERS.forEach(function (label) { formulaColumns[map[label]] = true; });
  var first = range.getColumn();
  var last = first + range.getNumColumns() - 1;
  for (var column = first; column <= last; column += 1) {
    if (!formulaColumns[column]) return true;
  }
  return false;
}

function writeUtm_(sheet, map, startRow, numRows) {
  if (!hasSources_(map) || numRows < 1) return;

  var names = sheet.getRange(startRow, map['파일명'], numRows, 1).getValues();
  var blank = FORMULA_HEADERS.map(function () { return ''; });
  var grid = [];
  for (var i = 0; i < numRows; i += 1) {
    var name = String(names[i][0]).trim();
    var wanted = name !== '' && name.indexOf(VERTICAL_MARK) < 0;
    grid.push(wanted ? utmFormulas_(map, startRow + i) : blank);
  }

  // 붙어 있는 열끼리 묶어 한 번에 쓴다. 자리를 못 찾은 열이 있어도 나머지는 그대로 쓴다.
  var columns = FORMULA_HEADERS.map(function (label) { return map[label]; });
  var run = [];
  var flush = function () {
    if (!run.length) return;
    sheet.getRange(startRow, columns[run[0]], numRows, run.length).setFormulas(grid.map(function (line) {
      return run.map(function (index) { return line[index]; });
    }));
    run = [];
  };
  for (var k = 0; k < columns.length; k += 1) {
    if (!columns[k]) { flush(); continue; }
    if (run.length && columns[k] !== columns[run[run.length - 1]] + 1) flush();
    run.push(k);
  }
  flush();
}

function colLetter_(index) {
  var letter = '';
  var n = index;
  while (n > 0) {
    var rest = (n - 1) % 26;
    letter = String.fromCharCode(65 + rest) + letter;
    n = Math.floor((n - rest - 1) / 26);
  }
  return letter;
}

// utm-builder 탭의 규칙을 그 행 안에서 그대로 계산한다.
//   LINK(GA)     = 랜딩링크 ? utm 파라미터              ← 랜딩링크를 채우면 그때 만들어진다
//                  utm_campaign = 설정 탭 B열 (매체로 찾는다) — 비어 있으면 목적(영문)
//                  utm_term = 소재유형 (검색광고는 {keyword}) — 소재유형이 비면 빠진다
//   NT(일반)      = 랜딩링크 ?nt_source(소스_미디엄) · nt_medium(광고명)
//   NT(쇼핑스토리) = 랜딩링크 &nt_source · nt_medium · nt_detail  ← 파라미터가 이미 붙은 주소 뒤에 잇는다
//   FM(쇼핑라이브) = 랜딩링크 ?fm · sn · ea               ← 랜딩링크가 비면 파라미터만 남는다
//   FM(라이브예고) = 랜딩링크(라이브 번호) ?fm · sn · ea   ← 예고 주소(http~)는 붙이지 않는다
//   FM(라이브예고)_워크스페이스 = 예고 주소(LIVE_PREVIEW_BASE) + 위와 같은 꼬리
//                  워크스페이스 UTM 빌더에서 라이브예고로 만든 줄(URL유형 = FM(라이브예고))만 채운다.
//   캠페인명      = 소스_제품정식명_목적(영문)           ← utm-builder 캠페인 열과 같은 규칙
//   광고그룹명    = [행사명]_타겟팅_매출채널              ← 빈 칸도 자리를 지킨다 ([a]_none_naver)
//   광고명        = 행사일자 _ 제품코드 _ 파일명 _ 타겟팅 _ 담당자 (= utm_content)
//                  타겟팅(non · retarget …)이 비면 그 자리는 빠진다
// utm_source · utm_medium · utm_campaign · utm_term 은 열로 두지 않는다.
// 링크 안에 이미 들어 있어 그 자리에서 계산한다.
function utmFormulas_(map, row) {
  var cell = function (label) { return '$' + colLetter_(map[label]) + row; };
  var file = cell('파일명');
  var media = cell('매체');
  var url = cell('랜딩링크');
  var purpose = cell('목적');
  var age = map['연령'] ? cell('연령') : '""';
  var targeting = map['타겟팅'] ? cell('타겟팅') : '""';
  var creative = map['소재유형'] ? cell('소재유형') : '""';
  var owner = map['담당자'] ? cell('담당자') : '""';
  var cfg = "'" + CONFIG_SHEET_NAME + "'!";
  // utm 낱개 열은 두지 않는다. 링크 안에 들어가는 값이라 그 자리에서 계산한다.
  // 설정 탭의 표 범위 ('설정'!$A:$D 꼴). 열 자리는 CFG_*_COL 한 군데서만 고친다.
  var range = function (first, width) {
    return cfg + '$' + colLetter_(first) + ':$' + colLetter_(first + width - 1);
  };
  var mediaRange = range(CFG_MEDIA_COL, 4);
  var source = 'IF(' + media + '="","",IFERROR(VLOOKUP(' + media + ',' + mediaRange + ',3,FALSE),""))';
  var medium = 'IF(' + media + '="","",IFERROR(VLOOKUP(' + media + ',' + mediaRange + ',4,FALSE),""))';
  var campaign = 'IF(' + purpose + '="","",IFERROR(VLOOKUP(' + purpose + ',' + range(CFG_PURPOSE_COL, 2) + ',2,FALSE),' + purpose + '))';
  // GA 링크의 utm_campaign — 설정 탭 B열에서 매체로 찾는다. 비어 있으면 예전처럼 목적(영문)을 쓴다.
  var gaFound = 'IFERROR(VLOOKUP(' + media + ',' + mediaRange + ',2,FALSE)&"","")';
  var gaCampaign = 'IF(' + gaFound + '="",' + campaign + ',' + gaFound + ')';
  // 검색광고는 {keyword}, 그 밖에는 소재유형 (세일즈마케팅 탭에만 있는 칸이다)
  var term = 'IF(REGEXMATCH(' + medium + '&"","sa"),"{keyword}",' + creative + ')';
  var content = cell('광고명');
  // 행사일자는 날짜 · 글자 어느 쪽으로 들어와도 YYYYMMDD 로 만든다
  var dateCell = map['행사일자'] ? cell('행사일자') : '';
  var stamp = dateCell
    ? 'IF(' + dateCell + '="","",IF(ISNUMBER(' + dateCell + '),TEXT(' + dateCell + ',"yyyymmdd"),SUBSTITUTE(' + dateCell + '&"","-","")))'
    : '""';
  var productKo = map['상품명'] ? cell('상품명') : '""';
  var product = 'IFERROR(VLOOKUP(' + productKo + ',' + range(CFG_PRODUCT_COL, 3) + ',2,FALSE),' + productKo + ')';
  // 캠페인명에는 index 탭의 제품 정식명을 쓴다 (미닉스 더 플렌더(mini) …)
  // 상품명 칸에는 앱이 **영어 제품코드**(flender-max)를 넣는다. 그래서 한글로 못 찾으면
  // 제품코드(I열)로 한 번 더 찾는다. 사람이 한글로 적어 둔 옛 줄도 그대로 계산된다.
  var productFull = 'IFERROR(VLOOKUP(' + productKo + ',' + range(CFG_PRODUCT_COL, 3) + ',3,FALSE),'
    + 'IFERROR(VLOOKUP(' + productKo + ',' + range(CFG_PRODUCT_COL + 1, 2) + ',2,FALSE),' + productKo + '))';
  // 메시지코드는 번호까지가 한 덩어리다. (파일명 = 메시지코드-순번)
  var code = 'IFERROR(REGEXEXTRACT(' + file + ',"^[A-Za-z0-9]+-\\d+"),' + file + ')';
  var param = function (name, value) { return 'IF(' + value + '="","","' + name + '="&' + value + ')'; };
  var channelKo = map['행사채널'] ? cell('행사채널') : '""';
  var sales = 'IFERROR(VLOOKUP(' + channelKo + ',' + range(CFG_SALES_COL, 2) + ',2,FALSE),' + channelKo + ')';
  var promo = map['행사명'] ? cell('행사명') : '""';
  // NT 는 소스 자리에 소스+미디엄을, 미디엄 자리에 콘텐츠를 넣는다.
  var sourceMedium = 'TEXTJOIN("_",TRUE,' + source + ',' + medium + ')';
  // 랜딩링크가 있으면 그 뒤에 이어 붙이고, 없으면 ? 로 시작하는 파라미터만 남긴다.
  var head = 'IF(' + url + '="","?",' + url + '&IF(ISNUMBER(FIND("?",' + url + ')),"&","?"))';
  // 라이브예고 — 예고 주소 뒤에 랜딩링크(앞에 붙은 예고 주소 · 슬래시는 뗀다)를 잇는다
  var liveTail = 'REGEXREPLACE(' + url + '&"","^(https?://view[.]shoppinglive[.]naver[.]com/lives/|/+)","")';
  // 워크스페이스 UTM 빌더가 URL유형에 라이브예고라고 적은 줄만 라이브예고 줄이다 (그 밖의 줄은 빈칸)
  var urlType = map['URL유형'] ? cell('URL유형') : '""';
  var isLive = 'TRIM(' + urlType + '&"")="' + LIVE_PREVIEW_TYPE + '"';
  var liveJoin = '&IF(ISNUMBER(FIND("?",' + url + ')),"&","?")';
  var liveParams = 'TEXTJOIN("&",TRUE,' + param('fm', source) + ',' + param('sn', medium) + ',' + param('ea', content) + ')';

  return [
    '=IF(OR(' + url + '="",' + source + '=""),"",' + head + '&TEXTJOIN("&",TRUE,'
      + param('utm_source', source) + ',' + param('utm_medium', medium) + ',' + param('utm_campaign', gaCampaign) + ','
      + param('utm_content', content) + ',' + param('utm_term', term) + '))',
    '=IF(' + source + '="","",' + head + '&TEXTJOIN("&",TRUE,'
      + param('nt_source', sourceMedium) + ',' + param('nt_medium', content) + '))',
    '=IF(' + source + '="","",' + url + '&"&"&TEXTJOIN("&",TRUE,'
      + param('nt_source', source) + ',' + param('nt_medium', medium) + ',' + param('nt_detail', content) + '))',
    '=IF(' + source + '="","",' + head + '&TEXTJOIN("&",TRUE,'
      + param('fm', source) + ',' + param('sn', medium) + ',' + param('ea', content) + '))',
    '=IF(' + source + '="","",' + liveTail + liveJoin + '&' + liveParams + ')',
    '=IF(OR(' + source + '="",NOT(' + isLive + ')),"","' + LIVE_PREVIEW_BASE + '"&' + liveTail + liveJoin
      + '&' + liveParams + ')',
    '=IF(' + source + '="","",TEXTJOIN("_",TRUE,' + source + ',' + productFull + ',' + campaign + '))',
    '=IF(TEXTJOIN("",TRUE,' + promo + ',' + age + ',' + targeting + ',' + sales + ')="","",'
      + '"["&' + promo + '&"]"&' + age + '&"_"&' + targeting + '&"_"&' + sales + ')',
    '=IF(' + file + '="","",TEXTJOIN("_",TRUE,' + stamp + ',' + product + ',' + code + ',' + targeting + ',' + owner + '))'
  ];
}

// ── 설정 시트 ───────────────────────────────────────────────────
// 대응표를 코드가 아니라 시트에 두어, 매체나 상품이 늘어도 재배포 없이 고칠 수 있게 한다.
function ensureConfigSheet_(book) {
  var config = book.getSheetByName(CONFIG_SHEET_NAME);
  if (!config) {
    config = book.insertSheet(CONFIG_SHEET_NAME, book.getNumSheets());
    config.getRange(1, 1, 1, CFG_HEADERS.length).setValues([CFG_HEADERS]).setFontWeight('bold');
    config.setFrozenRows(1);
  }

  // 새 매체 · 목적 · 상품이 늘면 빠진 줄만 덧붙인다. 사람이 고쳐 둔 값은 손대지 않는다.
  addMissingRows_(config, CFG_MEDIA_COL, DEFAULT_MEDIA);
  addMissingRows_(config, CFG_PURPOSE_COL, DEFAULT_PURPOSE);
  addMissingRows_(config, CFG_PRODUCT_COL, DEFAULT_PRODUCT);
  addMissingRows_(config, CFG_SALES_COL, DEFAULT_SALES);
  // 머리글이 빈 칸만 채운다 (사람이 적어 둔 머리글은 그대로 둔다)
  var heads = config.getRange(1, 1, 1, CFG_HEADERS.length).getValues()[0];
  CFG_HEADERS.forEach(function (label, i) {
    if (label && !String(heads[i]).trim()) config.getRange(1, i + 1).setValue(label).setFontWeight('bold');
  });
  config.autoResizeColumns(1, CFG_HEADERS.length);
  return config;
}

function addMissingRows_(config, column, rows) {
  var last = config.getLastRow();
  var have = {};
  var end = 1;
  if (last > 1) {
    config.getRange(2, column, last - 1, 1).getValues().forEach(function (line, i) {
      var key = String(line[0]).trim();
      if (!key) return;
      have[key] = true;
      end = i + 2;
    });
  }
  // 이미 있는 줄에 새로 생긴 칸(예: 제품 정식명)이 비어 있으면 기본값으로 채운다
  if (last > 1) {
    var width = rows[0].length;
    var block = config.getRange(2, column, last - 1, width).getValues();
    var touched = false;
    block.forEach(function (line) {
      var known = null;
      rows.forEach(function (row) { if (row[0] === String(line[0]).trim()) known = row; });
      if (!known) return;
      for (var i = 1; i < width; i += 1) {
        if (String(line[i]).trim() === '' && known[i]) { line[i] = known[i]; touched = true; }
      }
    });
    if (touched) config.getRange(2, column, last - 1, width).setValues(block);
  }

  var missing = rows.filter(function (row) { return !have[row[0]]; });
  if (!missing.length) return;
  config.getRange(end + 1, column, missing.length, rows[0].length).setValues(missing);
}

// ── 설정 탭 대응표 읽기 · 쓰기 (워크스페이스 'UTM 빌더' 화면) ──────────
// 설정 탭이 시트 수식의 기준표다. 빌더에서 매체 · 상품을 새로 만들면 여기에도 넣어야
// 적재된 줄의 UTM 수식이 값을 찾는다. 반대로 빌더는 이 표를 읽어 드롭다운을 채운다.

function configRead_(config, column, width) {
  var last = config.getLastRow();
  if (last < 2) return [];
  var out = [];
  config.getRange(2, column, last - 1, width).getValues().forEach(function (line) {
    var name = String(line[0]).trim();
    if (!name) return;
    out.push(line.map(function (value) { return String(value).trim(); }));
  });
  return out;
}

// ── 주간 소재요청 (광고소재 기획) ─────────────────────────────────────────
// 브라우저마다 따로 갖고 있으면 다른 PC 에서 안 보인다. 그래서 시트에 담는다.
// 주차마다 한 줄 · 카드는 한 칸에 JSON (한 칸에 5만 자까지 들어간다).
var WEEKS_SHEET_NAME = '주간소재요청';
var WEEKS_HEADERS = ['차례', 'ID', '년도', '월', '주차', '카드(JSON)', '수정자', '수정시각'];

// 목록 전체를 받아 시트를 맞추는 저장(주간소재요청 · 퍼포먼스일정 · UTM대기)에 함께 쓴다.
// 화면이 보내온 base(그 화면이 아는 ID) 와 rows(지금 저장할 줄) 를 놓고,
// 시트에만 있고 둘 다에 없는 줄을 찾아 준다 — 그 화면이 본 적 없는 줄이라 지우면 안 된다.
//
// 이걸 안 하면 오래된 화면이 저장할 때마다 그 뒤에 남이 만든 줄이 사라진다.
// base 를 안 보내는 옛 화면(배포 전 브라우저)은 아무 것도 못 지우게 둔다 — 안전한 쪽이다.
function keepUnseen_(sheet, width, idColumn, rows, base) {
  var last = sheet.getLastRow();
  if (last < 2) return [];
  var known = {};
  (base || []).forEach(function (id) { known[String(id)] = true; });
  (rows || []).forEach(function (one) { known[String(one && one.id)] = true; });

  var grid = sheet.getRange(2, 1, last - 1, width).getValues();
  var kept = [];
  grid.forEach(function (line) {
    var id = String(line[idColumn - 1] || '').trim();
    if (!id || known[id]) return;
    kept.push(line);
  });
  return kept;
}

function weeksSheet_() {
  var book = SpreadsheetApp.openById(SHEET_ID);
  var sheet = book.getSheetByName(WEEKS_SHEET_NAME);
  if (!sheet) {
    sheet = book.insertSheet(WEEKS_SHEET_NAME, book.getNumSheets());
    sheet.getRange(1, 1, 1, WEEKS_HEADERS.length).setValues([WEEKS_HEADERS]).setFontWeight('bold');
    sheet.setFrozenRows(1);
    sheet.setColumnWidth(1, 50);
    sheet.setColumnWidth(2, 240);
    sheet.setColumnWidth(6, 520);
  }
  return sheet;
}

function weeksGet_() {
  var sheet = weeksSheet_();
  var grid = sheet.getDataRange().getValues();
  var weeks = [];
  for (var at = 1; at < grid.length; at++) {
    var line = grid[at];
    var id = String(line[1] || '').trim();
    if (!id) continue;
    var rows = [];
    try { rows = JSON.parse(String(line[5] || '[]')) || []; } catch (error) { rows = []; }
    weeks.push({
      order: Number(line[0] || at),
      id: id,
      year: String(line[2] || ''),
      month: String(line[3] || ''),
      week: String(line[4] || ''),
      rows: rows,
      updatedBy: String(line[6] || ''),
      updatedAt: line[7] instanceof Date ? line[7].toISOString() : String(line[7] || '')
    });
  }
  weeks.sort(function (a, b) { return a.order - b.order; });
  return {
    ok: true,
    weeks: weeks,
    url: 'https://docs.google.com/spreadsheets/d/' + SHEET_ID + '/edit',
    fetchedAt: new Date().toISOString()
  };
}

/* 주간소재요청 카드는 여럿이 같이 고친다. 저장은 주차 전체를 통째로 보내므로, 그대로 쓰면
   뒤에 저장한 사람이 앞사람이 고친 것을 옛 값으로 덮는다 — 카드째 사라지기도 했다
   (11월 1주차 더 시프트 카드 5장이 그렇게 날아갔다).
   그래서 칸마다 셋을 견준다 (git 의 병합과 같은 셈이다).
     mine   = 지금 보낸 카드
     base   = 그 화면이 시트에서 마지막으로 받은 카드 (화면이 baseCards 로 보낸다)
     theirs = 지금 시트에 있는 카드 (그 사이 남이 저장한 것)
   mine 이 base 와 같은 칸 = 이 사람은 안 고친 칸 → 시트 것을 둔다.
   theirs 가 base 와 같은 칸 = 남은 안 고친 칸 → 보낸 것을 쓴다.
   둘 다 고친 칸은 글이면 줄 단위로 합치고, 그래도 겹치면 보낸 쪽을 두되 시트 쪽 값을
   카드의 conflicts 에 남긴다 (화면이 띄워 사람이 고른다). 매체별 메모처럼 칸 안에 칸이 있으면
   한 겹 더 들어가 보고, 매체 · 담당자 · SKU 같은 목록은 넣은 것 · 뺀 것을 각각 반영한다. */
function weeksSame_(a, b) { return weeksCanon_(a) === weeksCanon_(b); }

function weeksCanon_(value) {
  if (value === undefined) return '~';
  if (value === null || typeof value !== 'object') return JSON.stringify(value);
  if (Array.isArray(value)) return '[' + value.map(weeksCanon_).join(',') + ']';
  return '{' + Object.keys(value).filter(function (key) { return value[key] !== undefined; }).sort()
    .map(function (key) { return JSON.stringify(key) + ':' + weeksCanon_(value[key]); }).join(',') + '}';
}

/* 글 칸(메모 · 비고)은 **줄 단위로** 합친다 — 한 사람은 첫 줄, 다른 사람은 셋째 줄을 고쳤으면
   둘 다 남는다. 같은 줄을 둘 다 고쳤을 때만 못 합친다 (null 을 돌려준다).
   셈은 git 의 diff3 과 같다: base 와 양쪽에서 그대로 남은 줄을 기둥 삼아, 기둥 사이 토막마다
   한쪽만 바뀌었으면 그쪽을, 둘 다 같게 바뀌었으면 그것을 쓴다. */
function weeksLcs_(a, b) {
  var rows = a.length;
  var cols = b.length;
  var table = [];
  for (var i = 0; i <= rows; i += 1) {
    table.push([]);
    for (var j = 0; j <= cols; j += 1) table[i].push(0);
  }
  for (var x = rows - 1; x >= 0; x -= 1) {
    for (var y = cols - 1; y >= 0; y -= 1) {
      table[x][y] = a[x] === b[y] ? table[x + 1][y + 1] + 1 : Math.max(table[x + 1][y], table[x][y + 1]);
    }
  }
  var pair = {};
  var p = 0;
  var q = 0;
  while (p < rows && q < cols) {
    if (a[p] === b[q]) { pair[p] = q; p += 1; q += 1; }
    else if (table[p + 1][q] >= table[p][q + 1]) p += 1;
    else q += 1;
  }
  return pair;
}

function weeksMergeText_(mine, base, theirs) {
  var was = String(base).split('\n');
  var me = String(mine).split('\n');
  var you = String(theirs).split('\n');
  if (was.length * Math.max(me.length, you.length) > 250000) return null;   // 너무 길면 줄 셈을 하지 않는다
  var toMe = weeksLcs_(was, me);
  var toYou = weeksLcs_(was, you);
  var out = [];
  var i = 0;
  var j = 0;
  var k = 0;
  while (true) {
    var s = i;
    while (s < was.length && !(toMe[s] !== undefined && toYou[s] !== undefined && toMe[s] >= j && toYou[s] >= k)) s += 1;
    var endMe = s < was.length ? toMe[s] : me.length;
    var endYou = s < was.length ? toYou[s] : you.length;
    var partWas = was.slice(i, s).join('\n');
    var partMe = me.slice(j, endMe);
    var partYou = you.slice(k, endYou);
    if (partMe.join('\n') === partWas && partMe.length === s - i) out = out.concat(partYou);
    else if (partYou.join('\n') === partWas && partYou.length === s - i) out = out.concat(partMe);
    else if (partMe.join('\n') === partYou.join('\n')) out = out.concat(partMe);
    else return null;
    if (s >= was.length) break;
    out.push(was[s]);
    i = s + 1;
    j = endMe + 1;
    k = endYou + 1;
  }
  return out.join('\n');
}

/* 칸 하나를 합친다. 둘 다 같은 칸을 다르게 고쳐 못 합치면 **보낸 쪽을 칸에 두고**
   시트에 있던 값(남이 고친 것)을 clash 에 적어 둔다 — 말없이 버리지 않는다.
   path 는 그 칸의 자리 ('note' · 'mediaNotes.메타'). */
function weeksMergeValue_(mine, base, theirs, path, clash) {
  if (weeksSame_(mine, base)) return theirs;
  if (weeksSame_(theirs, base)) return mine;
  if (weeksSame_(mine, theirs)) return mine;
  var has = function (list, item) {
    return list.some(function (one) { return weeksSame_(one, item); });
  };
  if (Array.isArray(mine) && Array.isArray(theirs)) {
    var was = Array.isArray(base) ? base : [];
    var out = theirs.filter(function (item) { return !(has(was, item) && !has(mine, item)); });
    mine.forEach(function (item) { if (!has(was, item) && !has(out, item)) out.push(item); });
    return out;
  }
  var isObject = function (value) { return value && typeof value === 'object' && !Array.isArray(value); };
  if (isObject(mine) && isObject(theirs)) {
    var from = isObject(base) ? base : {};
    var merged = {};
    Object.keys(mine).concat(Object.keys(theirs), Object.keys(from)).forEach(function (key) {
      if (key in merged) return;
      var value = weeksMergeValue_(mine[key], from[key], theirs[key], path ? path + '.' + key : key, clash);
      if (value !== undefined) merged[key] = value;
    });
    return merged;
  }
  if (typeof mine === 'string' && typeof theirs === 'string' && typeof base === 'string') {
    var text = weeksMergeText_(mine, base, theirs);
    if (text !== null) return text;
  }
  if (clash && path) clash.push({ path: path, theirs: theirs === undefined ? '' : theirs });
  return mine;
}

// 카드에 겹친 칸을 적어 둔다 (화면이 상세창 위에 띄우고, 사람이 고르면 지운다)
var WEEKS_CLASH_MAX = 10;
// by = 시트에 있던 값을 저장한 사람 · keptBy = 지금 저장해 칸에 값이 들어간 사람.
// 화면은 보는 사람이 누구든 이 둘로 문구를 만든다 ('내 내용' 처럼 보는 쪽에 따라 뜻이 바뀌는 말을 담지 않는다).
function weeksNoteClash_(card, clash, by, at, keptBy) {
  if (!clash.length) return card;
  var list = Array.isArray(card.conflicts) ? card.conflicts.slice() : [];
  clash.forEach(function (one) {
    if (one.path === 'conflicts' || one.path.indexOf('conflicts.') === 0) return;
    list = list.filter(function (old) { return old.path !== one.path; });
    list.push({ path: one.path, theirs: one.theirs, by: by, keptBy: keptBy || '', at: at });
  });
  card.conflicts = list.slice(-WEEKS_CLASH_MAX);
  return card;
}

/* ── 지우기는 '지우라고 한 것' 만 ─────────────────────────────────────
   예전에는 '화면이 보낸 목록에 없으면 지운 것' 으로 봤다. 그러면 화면이 무엇을 빠뜨리기만 해도
   시트에서 지워진다 — 탭을 둘 열어 둔 채 옛 탭에서 저장, 저장이 실패한 채 새로고침,
   오래 열어 둔 화면에서 저장 … 그렇게 주차째(11월 3주차) · 카드째 자꾸 사라졌다.
   그래서 이제는 화면이 [삭제] 를 누른 주차 · 카드 ID 를 payload.drops 에 따로 실어 보내고,
   서버는 거기 적힌 것만 지운다. 보낸 목록에 빠졌을 뿐인 주차 · 카드는 그대로 둔다.
     payload.drops = { weeks: [주차 ID], cards: [카드 ID] }
   drops 를 안 보내는 옛 화면(캐시된 app.js)은 **아무 것도 못 지운다** — 안전한 쪽이다.
   지우라고 했어도 그 사이 남이 고쳤거나, 지운 사람이 본 적 없는 카드(그 뒤 남이 적은 것)는 남긴다.
   그리고 실제로 지운 것은 전부 '주간소재요청_휴지통' 시트에 한 줄씩 남긴다 (되살릴 수 있게). */
var WEEKS_TRASH_NAME = '주간소재요청_휴지통';
var WEEKS_TRASH_HEADERS = ['지운 시각', '지운 사람', '종류', '주차', '주차 ID', '카드 ID', '카드 이름', '내용(JSON)'];

function weeksDrops_(payload) {
  var drops = payload && payload.drops;
  if (!drops || typeof drops !== 'object') return null;   // 옛 화면 — 아무 것도 안 지운다
  var out = { weeks: {}, cards: {} };
  (Array.isArray(drops.weeks) ? drops.weeks : []).forEach(function (id) { out.weeks[String(id)] = true; });
  (Array.isArray(drops.cards) ? drops.cards : []).forEach(function (id) { out.cards[String(id)] = true; });
  return out;
}

function weeksTrashLine_(when, who, kind, line, card) {
  var weekName = [line[2], line[3], line[4]].map(function (one) { return String(one || ''); }).join(' ');
  var body = JSON.stringify(card || null);
  return [when, who, kind, weekName, String(line[1] || ''), String((card && card.id) || ''),
    String((card && card.name) || ''), body.length > 49000 ? body.slice(0, 49000) : body];
}

function weeksTrash_(lines) {
  if (!lines.length) return;
  var book = SpreadsheetApp.openById(SHEET_ID);
  var sheet = book.getSheetByName(WEEKS_TRASH_NAME);
  if (!sheet) {
    sheet = book.insertSheet(WEEKS_TRASH_NAME, book.getNumSheets());
    sheet.getRange(1, 1, 1, WEEKS_TRASH_HEADERS.length).setValues([WEEKS_TRASH_HEADERS]).setFontWeight('bold');
    sheet.setFrozenRows(1);
    sheet.setColumnWidth(4, 160);
    sheet.setColumnWidth(7, 240);
    sheet.setColumnWidth(8, 520);
  }
  sheet.getRange(sheet.getLastRow() + 1, 1, lines.length, WEEKS_TRASH_HEADERS.length).setValues(lines);
}

function weeksParseCards_(text) {
  try {
    var cards = JSON.parse(String(text || '[]'));
    return Array.isArray(cards) ? cards : [];
  } catch (error) { return []; }
}

/* 30분마다 '주간소재요청' 탭 전체를 '주간소재요청_기록' 탭에 떠 둔다 (저장이 들어올 때 잰다).
   휴지통은 카드 한 장씩이고, 이건 그 시각의 판 전체다 — 무엇이 어떻게 바뀌었든 그 시각으로 되돌릴 수 있다.
   한 줄 = 그 시각의 주차 하나 (주간소재요청 줄 그대로 + 맨 앞에 기록 시각). 14일 지난 것은 지운다.
   기록이 실패해도 저장은 막지 않는다. */
var WEEKS_SNAP_NAME = '주간소재요청_기록';
var WEEKS_SNAP_EVERY_MIN = 30;
var WEEKS_SNAP_KEEP_DAYS = 14;

function weeksSnapshot_(sheetLines, now) {
  try {
    if (!sheetLines.length) return;
    var props = PropertiesService.getScriptProperties();
    var lastAt = Number(props.getProperty('WEEKS_SNAP_AT') || 0);
    if (now.getTime() - lastAt < WEEKS_SNAP_EVERY_MIN * 60 * 1000) return;
    var book = SpreadsheetApp.openById(SHEET_ID);
    var sheet = book.getSheetByName(WEEKS_SNAP_NAME);
    var width = WEEKS_HEADERS.length + 1;
    if (!sheet) {
      sheet = book.insertSheet(WEEKS_SNAP_NAME, book.getNumSheets());
      sheet.getRange(1, 1, 1, width).setValues([['기록 시각'].concat(WEEKS_HEADERS)]).setFontWeight('bold');
      sheet.setFrozenRows(1);
    }
    var lines = sheetLines.filter(function (line) { return String(line[1] || '').trim(); })
      .map(function (line) { return [now].concat(line.slice(0, WEEKS_HEADERS.length)); });
    if (lines.length) sheet.getRange(sheet.getLastRow() + 1, 1, lines.length, width).setValues(lines);
    props.setProperty('WEEKS_SNAP_AT', String(now.getTime()));
    // 오래된 기록 지우기 — 시각 순으로 쌓이므로 앞에서부터 센다
    var last = sheet.getLastRow();
    if (last < 2) return;
    var cutoff = now.getTime() - WEEKS_SNAP_KEEP_DAYS * 24 * 60 * 60 * 1000;
    var times = sheet.getRange(2, 1, last - 1, 1).getValues();
    var old = 0;
    while (old < times.length && times[old][0] instanceof Date && times[old][0].getTime() < cutoff) old += 1;
    if (old) sheet.deleteRows(2, old);
  } catch (error) {
    console.warn('주간소재요청 기록 실패: ' + (error && error.message));
  }
}

/* 보낸 주차들의 카드를 시트 것과 합친다 (weeks 의 rows 를 바꿔 둔다).
   payload.baseIds   = 그 화면이 시트에서 받은 적 있는 카드 ID 전부
   payload.baseCards = 그중 지금 보낸 것과 다른 카드의 받은 모습 (같은 카드는 안 보낸다 — 보낸 것이 곧 base)
   - 시트에만 있고 보낸 목록에 없는 카드 → 지우라고 한 카드(drops.cards)이고 그 사이 아무도
     안 고쳤을 때만 지운다 (휴지통에 남긴다). 그 밖에는 모두 살린다.
   - 다른 주차로 옮긴 카드(보낸 다른 주차에 들어 있다) → 이 주차에서는 빼도 된다.
   - 그 화면이 알던 카드가 시트에 없다 → 남이 지웠다. 이 사람도 안 고쳤으면 따라 지운다. */
function weeksMerge_(sheetLines, weeks, payload, ctx) {
  var stats = { merged: 0, revived: 0, clashed: 0, dropped: 0 };
  if (!sheetLines.length) return stats;
  var fresh = Array.isArray(payload && payload.baseIds);
  var baseCards = (payload && payload.baseCards && !Array.isArray(payload.baseCards)) ? payload.baseCards : {};
  var known = ctx.known;
  var baseOf = function (id, mine) {
    if (!known[id]) return null;
    if (baseCards[id]) return baseCards[id];
    return fresh ? mine : null;
  };

  var sheetWeeks = {};
  // 시트 전체의 카드 (주차를 가리지 않고). 다른 주차로 옮긴 카드는 이 주차 줄에는 없어도 시트에는 있다 —
  // 이 주차 줄만 보면 '남이 지웠다' 로 잘못 보고 빼 버렸다.
  var anyWeek = {};
  sheetLines.forEach(function (line) {
    var cards = weeksParseCards_(line[5]);
    cards.forEach(function (card) { if (card && card.id) anyWeek[String(card.id)] = card; });
    sheetWeeks[String(line[1] || '').trim()] = {
      line: line,
      cards: cards,
      by: String(line[6] || ''),
      at: line[7] instanceof Date ? line[7].toISOString() : String(line[7] || '')
    };
  });

  weeks.forEach(function (week) {
    var sheetWeek = sheetWeeks[String(week.id || '')];
    if (!sheetWeek) return;   // 새 주차 — 보낸 그대로
    var there = sheetWeek.cards;
    var thereById = {};
    there.forEach(function (card) { if (card && card.id) thereById[String(card.id)] = card; });
    var out = [];
    var seen = {};
    (week.rows || []).forEach(function (mine) {
      var id = String((mine && mine.id) || '');
      seen[id] = true;
      var theirs = thereById[id] || anyWeek[id];   // 옮겨 온 카드는 원래 주차의 것과 견준다
      var base = baseOf(id, mine);
      if (theirs && base) {
        var clash = [];
        var merged = weeksMergeValue_(mine, base, theirs, '', clash);
        weeksNoteClash_(merged, clash, sheetWeek.by, sheetWeek.at, String((payload && payload.by) || ''));
        stats.clashed += clash.length;
        if (!weeksSame_(merged, mine)) stats.merged += 1;
        out.push(merged);
        return;
      }
      if (!theirs && base && weeksSame_(mine, base)) return;   // 남이 지웠고 이 사람은 안 고쳤다
      out.push(mine);
    });
    there.forEach(function (theirs) {
      var id = String((theirs && theirs.id) || '');
      if (!id || seen[id]) return;
      if (ctx.sentCards[id]) return;   // 다른 주차로 옮겼다 — 거기 들어 있다
      if (ctx.drops && ctx.drops.cards[id] && baseCards[id] && weeksSame_(baseCards[id], theirs)) {
        ctx.trash.push(weeksTrashLine_(ctx.now, ctx.who, '카드', sheetWeek.line, theirs));
        stats.dropped += 1;
        return;   // 이 사람이 지웠고, 그 사이 아무도 안 고쳤다
      }
      out.push(theirs);   // 지우라고 안 한 카드 · 본 적 없는 카드 · 지운 뒤 남이 고친 카드
      stats.revived += 1;
    });
    week.rows = out;
  });
  return stats;
}

// 화면이 가진 목록을 받아 시트를 맞춘다 (차례까지 그대로). 단, 지우라고 한 것(drops)만 지운다.
// 여러 사람이 같은 순간에 저장하면 자물쇠로 줄을 세우고, 카드는 칸마다 합친다 (weeksMerge_).
function weeksPut_(payload) {
  var weeks = (payload && payload.weeks) || [];
  var drops = weeksDrops_(payload);
  var dropsSomething = drops && (Object.keys(drops.weeks).length || Object.keys(drops.cards).length);
  if (!weeks.length && !(payload && payload.allowEmpty) && !dropsSomething) {
    throw new Error('빈 목록으로는 덮어쓰지 않습니다 (실수로 다 지우는 것을 막습니다).');
  }
  var who = String((payload && payload.by) || '');
  var lock = LockService.getScriptLock();
  lock.waitLock(20000);
  try {
    var sheet = weeksSheet_();
    var now = new Date();
    var last = sheet.getLastRow();
    var sheetLines = last > 1 ? sheet.getRange(2, 1, last - 1, WEEKS_HEADERS.length).getValues() : [];
    var ctx = { known: {}, sentCards: {}, drops: drops, trash: [], who: who, now: now };
    var ids = Array.isArray(payload && payload.baseIds) ? payload.baseIds
      : (Array.isArray(payload && payload.baseCards) ? payload.baseCards : []);
    ids.forEach(function (id) { ctx.known[String(id)] = true; });
    var sent = {};
    weeks.forEach(function (week) {
      sent[String(week.id || '')] = true;
      (week.rows || []).forEach(function (card) { if (card && card.id) ctx.sentCards[String(card.id)] = true; });
    });
    var baseCards = (payload && payload.baseCards && !Array.isArray(payload.baseCards)) ? payload.baseCards : {};

    // 카드는 칸마다 시트 것과 합친다 — 남이 그 사이 고친 칸 · 적은 카드를 지킨다
    var stats = weeksMerge_(sheetLines, weeks, payload, ctx);

    var out = weeks.map(function (one) {
      return [0, String(one.id || ''), String(one.year || ''), String(one.month || ''), String(one.week || ''),
        JSON.stringify(one.rows || []), who, now];
    });
    // 시트에 있는데 보낸 목록에 없는 주차
    var keptWeeks = 0;
    var droppedWeeks = 0;
    sheetLines.forEach(function (line, at) {
      var id = String(line[1] || '').trim();
      if (!id || sent[id]) return;
      var cards = weeksParseCards_(line[5]);
      var stay = cards.filter(function (card) {
        var cardId = String((card && card.id) || '');
        return cardId && !ctx.sentCards[cardId];   // 다른 주차로 옮긴 카드는 뺀다
      });
      if (drops && drops.weeks[id]) {
        // 지운 사람이 본 그대로인 카드만 지운다. 그 뒤 남이 적거나 고친 카드는 주차째 남긴다.
        var left = stay.filter(function (card) {
          var cardId = String(card.id);
          return !(ctx.known[cardId] && baseCards[cardId] && weeksSame_(baseCards[cardId], card));
        });
        stay.forEach(function (card) {
          if (left.indexOf(card) < 0) ctx.trash.push(weeksTrashLine_(now, who, '카드 (주차 삭제)', line, card));
        });
        if (!left.length) {
          ctx.trash.push(weeksTrashLine_(now, who, '주차', line, null));
          droppedWeeks += 1;
          return;
        }
        stay = left;
      }
      var copy = line.slice();
      copy[5] = JSON.stringify(stay);
      keptWeeks += 1;
      out.splice(Math.min(at, out.length), 0, copy);   // 원래 있던 자리 근처에 둔다
    });
    out.forEach(function (line, at) { line[0] = at + 1; });

    /* 안전망 — **어떤 길로든** 시트에서 빠지는 카드는 휴지통에 남긴다.
       위의 [삭제] 말고도 '남이 지웠고 이 사람은 안 고쳤다'(weeksMerge_) 같은 길로 빠질 수 있다.
       맞는 판단이어도 되살릴 자리는 있어야 한다. 다른 주차로 옮긴 카드는 빠진 것이 아니다. */
    var afterIds = {};
    out.forEach(function (line) {
      weeksParseCards_(line[5]).forEach(function (card) { if (card && card.id) afterIds[String(card.id)] = true; });
    });
    var trashedIds = {};
    ctx.trash.forEach(function (row) { if (row[5]) trashedIds[String(row[5])] = true; });
    sheetLines.forEach(function (line) {
      weeksParseCards_(line[5]).forEach(function (card) {
        var cardId = String((card && card.id) || '');
        if (!cardId || afterIds[cardId] || trashedIds[cardId]) return;
        ctx.trash.push(weeksTrashLine_(now, who, '카드 (저장 중 빠짐)', line, card));
        trashedIds[cardId] = true;
      });
    });

    // 휴지통을 먼저 적는다 — 거기서 실패하면 시트는 건드리지 않는다
    weeksTrash_(ctx.trash);
    weeksSnapshot_(sheetLines, now);
    if (last > 1) sheet.getRange(2, 1, last - 1, WEEKS_HEADERS.length).clearContent();
    if (out.length) sheet.getRange(2, 1, out.length, WEEKS_HEADERS.length).setValues(out);

    // 합친 결과를 돌려준다 — 화면이 남이 고친 것 · 남겨 둔 주차를 받아 보여 주고, 다음 저장의 base 로 쓴다
    return { ok: true, saved: weeks.length, kept: keptWeeks,
      merged: stats.merged, revived: stats.revived, clashed: stats.clashed,
      dropped: stats.dropped, droppedWeeks: droppedWeeks, trashed: ctx.trash.length,
      weeks: out.map(function (line) {
        return { id: String(line[1] || ''), year: String(line[2] || ''), month: String(line[3] || ''),
          week: String(line[4] || ''), rows: weeksParseCards_(line[5]) };
      }),
      savedAt: new Date().toISOString() };
  } finally {
    lock.releaseLock();
  }
}

// ── 퍼포먼스일정 (마케팅팀 일정표) ────────────────────────────────────
// 주간소재요청과 같은 이유로 시트에 담는다 — 브라우저마다 따로 갖고 있으면 다른 PC 에서
// 안 보인다. 일정 하나가 한 줄이고, 칸을 그대로 펼쳐 둔다 (사람이 시트에서도 읽게).
var SCHED_SHEET_NAME = '퍼포먼스일정';
/* 수급일자는 **맨 뒤에** 붙인다. 종료일 옆에 끼워 넣으면 이미 쌓인 줄의 SKU 부터
   수정시각까지가 두 칸씩 밀려 엉뚱하게 읽힌다 (단계날짜에서 겪은 것과 같다). */
var SCHED_HEADERS = ['차례', 'ID', '일정명', '시작일', '종료일', 'SKU', '판매채널', '매체',
  '세팅완료', '수정자', '수정시각', '수급시작일', '수급종료일'];

function schedSheet_() {
  var book = SpreadsheetApp.openById(SHEET_ID);
  var sheet = book.getSheetByName(SCHED_SHEET_NAME);
  if (!sheet) {
    sheet = book.insertSheet(SCHED_SHEET_NAME, book.getNumSheets());
    sheet.getRange(1, 1, 1, SCHED_HEADERS.length).setValues([SCHED_HEADERS]).setFontWeight('bold');
    sheet.setFrozenRows(1);
    sheet.setColumnWidth(1, 50);
    sheet.setColumnWidth(2, 240);
    sheet.setColumnWidth(3, 320);
    return sheet;
  }
  // 수급일자 칸이 생기기 전에 만든 시트면 머리글만 이어 붙인다 (쌓인 줄은 그대로 둔다)
  var width = sheet.getLastColumn();
  if (width < SCHED_HEADERS.length) {
    sheet.getRange(1, width + 1, 1, SCHED_HEADERS.length - width)
      .setValues([SCHED_HEADERS.slice(width)]).setFontWeight('bold');
  }
  return sheet;
}

// 목록 칸(SKU · 판매채널 · 매체)은 쉼표로 이어 적는다. 읽을 때 다시 나눈다.
function schedList_(value) {
  return String(value === null || value === undefined ? '' : value)
    .split(',')
    .map(function (one) { return String(one).trim(); })
    .filter(function (one) { return one !== ''; });
}

function schedGet_() {
  var sheet = schedSheet_();
  var grid = sheet.getDataRange().getValues();
  var rows = [];
  for (var at = 1; at < grid.length; at++) {
    var line = grid[at];
    var id = String(line[1] || '').trim();
    if (!id) continue;
    var start = naverDay_(line[3]);
    var supply = naverDay_(line[11]);
    rows.push({
      order: Number(line[0] || at),
      id: id,
      name: String(line[2] || ''),
      date: start ? { start: start, end: naverDay_(line[4]) } : null,
      supply: supply ? { start: supply, end: naverDay_(line[12]) } : null,
      sku: schedList_(line[5]),
      channel: schedList_(line[6]),
      media: schedList_(line[7]),
      done: line[8] === true || String(line[8]).trim() === 'TRUE' || String(line[8]).trim() === 'O',
      updatedBy: String(line[9] || ''),
      updatedAt: line[10] instanceof Date ? line[10].toISOString() : String(line[10] || '')
    });
  }
  rows.sort(function (a, b) { return a.order - b.order; });
  return {
    ok: true,
    rows: rows,
    url: 'https://docs.google.com/spreadsheets/d/' + SHEET_ID + '/edit',
    fetchedAt: new Date().toISOString()
  };
}

// 화면이 가진 목록 전체를 그대로 받아 시트를 그 모양으로 맞춘다 (차례까지 그대로).
// 날짜는 글자로 넣는다 — 시트가 날짜로 바꿔 두면 읽을 때 naverDay_ 가 다시 펴 준다.
function schedPut_(payload) {
  var result = schedPutCore_(payload);
  // 저장이 끝나면 미닉스 워크스페이스(행사 리스트 '광고세팅일정' 칸)에도 수급일자를 넘긴다.
  // 넘기기가 실패해도 저장은 이미 됐다 — 화면에는 저장 성공으로 두고 까닭만 붙인다.
  try { result.minix = schedPushMinix_(); } catch (error) { result.minixError = String(error.message || error); }
  return result;
}

/* 퍼포먼스일정 → 미닉스 워크스페이스 (12/24)
   미닉스 행사 리스트의 '광고세팅일정' 칸이 이 카드들의 **수급일자**를 보여 준다.
   짝짓기(판매채널 · 행사명 · 날짜로 얼추)는 미닉스 화면이 한다 — 여기서는 수급일자가 있는
   카드만 가볍게 추려 보낸다. 열쇠 · 주소는 매체결과 밀어넣기와 같은 길(myPagesCall_). */
function schedPushMinix_() {
  var rows = schedGet_().rows.filter(function (one) {
    return one.supply && one.supply.start && String(one.name || '').trim();
  }).map(function (one) {
    return {
      id: one.id, name: one.name, channel: one.channel, sku: one.sku,
      start: (one.date && one.date.start) || '', end: (one.date && one.date.end) || '',
      supply: { start: one.supply.start, end: one.supply.end || '' },
      done: !!one.done
    };
  });
  var got = myPagesCall_('post', '/api/ad-setting-schedule', { rows: rows, at: new Date().toISOString() });
  return { ok: true, sent: rows.length, stored: (got && got.count) || 0 };
}

function schedPutCore_(payload) {
  var rows = (payload && payload.rows) || [];
  if (!rows.length && !(payload && payload.allowEmpty)) {
    throw new Error('빈 목록으로는 덮어쓰지 않습니다 (실수로 다 지우는 것을 막습니다).');
  }
  var who = String((payload && payload.by) || '');
  var lock = LockService.getScriptLock();
  lock.waitLock(20000);
  try {
    var sheet = schedSheet_();
    // 이 화면이 본 적 없는 일정은 지우지 않고 뒤에 살려 둔다
    var kept = keepUnseen_(sheet, SCHED_HEADERS.length, 2, rows, payload && payload.base);
    var last = sheet.getLastRow();
    if (last > 1) sheet.getRange(2, 1, last - 1, SCHED_HEADERS.length).clearContent();
    if (rows.length) {
      var now = new Date();
      var lines = rows.map(function (one, at) {
        var date = one.date || {};
        var supply = one.supply || {};
        return [
          at + 1,
          String(one.id || ''),
          String(one.name || ''),
          String(date.start || ''),
          String(date.end || ''),
          (one.sku || []).join(', '),
          (one.channel || []).join(', '),
          (one.media || []).join(', '),
          one.done ? true : false,
          who,
          now,
          String(supply.start || ''),
          String(supply.end || '')
        ];
      });
      sheet.getRange(2, 1, lines.length, SCHED_HEADERS.length).setValues(lines);
    }
    if (kept.length) {
      sheet.getRange(sheet.getLastRow() + 1, 1, kept.length, SCHED_HEADERS.length).setValues(kept);
    }
    return { ok: true, saved: rows.length, kept: kept.length, savedAt: new Date().toISOString() };
  } finally {
    lock.releaseLock();
  }
}

// ── 단계 날짜 (매체별 성과 · 전매체 찾기) ──────────────────────────────
// 사전 · 당일 · 사후를 가르는 날짜다. 이 날짜로 광고비와 결과가 갈리므로 사람마다
// 다르면 같은 행사인데 숫자가 달라진다. 그래서 시트에 담아 함께 쓴다.
// 열쇠는 **검색어(행사)** 다 — 날짜는 그 행사의 것이라 하나로 뭉치면 서로 덮어쓴다.
// 줄마다 따로 고치므로(끼워넣기) 다른 행사 줄은 건드리지 않는다.
var PHASE_SHEET_NAME = '단계날짜';
var PHASE_NAMES = ['사전', '당일', '사후', '상시'];
/* 상시 칸은 **맨 뒤에** 붙인다. 사후 뒤에 끼워 넣으면 이미 쌓인 줄의
   수정자 · 수정시각이 한 칸씩 밀려 엉뚱하게 읽힌다.
   그래서 칸 자리를 이름으로 못 박아 둔다 (차례로 세지 않는다). */
var PHASE_HEADERS = ['검색어', '사전 시작', '사전 종료', '당일 시작', '당일 종료',
  '사후 시작', '사후 종료', '수정자', '수정시각', '상시 시작', '상시 종료'];
var PHASE_AT = { '사전': 1, '당일': 3, '사후': 5, '상시': 9 };   // 시작 칸 (종료는 그 다음)

function phaseSheet_() {
  var book = SpreadsheetApp.openById(SHEET_ID);
  var sheet = book.getSheetByName(PHASE_SHEET_NAME);
  if (!sheet) {
    sheet = book.insertSheet(PHASE_SHEET_NAME, book.getNumSheets());
    sheet.getRange(1, 1, 1, PHASE_HEADERS.length).setValues([PHASE_HEADERS]).setFontWeight('bold');
    sheet.setFrozenRows(1);
    sheet.setColumnWidth(1, 260);
    return sheet;
  }
  // 상시 칸이 생기기 전에 만든 시트면 머리글만 이어 붙인다
  var width = sheet.getLastColumn();
  if (width < PHASE_HEADERS.length) {
    sheet.getRange(1, width + 1, 1, PHASE_HEADERS.length - width)
      .setValues([PHASE_HEADERS.slice(width)]).setFontWeight('bold');
  }
  return sheet;
}

function phaseRow_(line) {
  var spans = {};
  PHASE_NAMES.forEach(function (name) {
    var at = PHASE_AT[name];
    spans[name] = { since: naverDay_(line[at]), until: naverDay_(line[at + 1]) };
  });
  return {
    word: String(line[0] || ''),
    spans: spans,
    updatedBy: String(line[7] || ''),
    updatedAt: line[8] instanceof Date ? line[8].toISOString() : String(line[8] || '')
  };
}

function phaseGet_() {
  var sheet = phaseSheet_();
  var grid = sheet.getDataRange().getValues();
  var rows = [];
  for (var at = 1; at < grid.length; at++) {
    if (!String(grid[at][0] || '').trim()) continue;
    rows.push(phaseRow_(grid[at]));
  }
  return {
    ok: true,
    rows: rows,
    url: 'https://docs.google.com/spreadsheets/d/' + SHEET_ID + '/edit',
    fetchedAt: new Date().toISOString()
  };
}

// 한 검색어의 날짜만 고친다. 날짜가 모두 비면 그 줄을 지운다.
// 날짜는 글자로 넣는다 (시트가 날짜로 바꿔 두어도 naverDay_ 가 다시 펴 준다).
function phasePut_(payload) {
  var word = String((payload && payload.word) || '').trim();
  if (!word) throw new Error('검색어가 비어 있습니다.');
  var spans = (payload && payload.spans) || {};
  var who = String((payload && payload.by) || '');

  var lock = LockService.getScriptLock();
  lock.waitLock(20000);
  try {
    var sheet = phaseSheet_();
    var last = sheet.getLastRow();
    var at = 0;
    if (last > 1) {
      var have = sheet.getRange(2, 1, last - 1, 1).getValues();
      for (var i = 0; i < have.length; i++) {
        if (String(have[i][0]).trim().toLowerCase() === word.toLowerCase()) { at = i + 2; break; }
      }
    }

    // 칸 자리를 못 박아 채운다 (상시가 맨 뒤라 차례로 밀어 넣을 수 없다)
    var line = [];
    for (var k = 0; k < PHASE_HEADERS.length; k++) line.push('');
    line[0] = word;
    var any = false;
    PHASE_NAMES.forEach(function (name) {
      var one = spans[name] || {};
      var since = String(one.since || '').slice(0, 10);
      var until = String(one.until || '').slice(0, 10);
      if (since || until) any = true;
      line[PHASE_AT[name]] = since;
      line[PHASE_AT[name] + 1] = until;
    });
    line[7] = who;
    line[8] = new Date();

    if (!any) {
      // 날짜를 다 지운 것이다. 줄도 없앤다 (모두에게 지워진다).
      if (at) sheet.deleteRow(at);
      return { ok: true, word: word, removed: !!at };
    }
    if (!at) at = sheet.getLastRow() + 1;
    sheet.getRange(at, 1, 1, PHASE_HEADERS.length).setValues([line]);
    return { ok: true, word: word, savedAt: new Date().toISOString() };
  } finally {
    lock.releaseLock();
  }
}

// ── 주간미팅 작성 ─────────────────────────────────────────────────────
// 미닉스 워크스페이스의 '주간 리포트(팀)' 와 같은 짜임새다: 한 주 안에 파트가 여럿,
// 파트 하나는 한 사람이 적는다. 그래서 한 주 × 한 파트가 한 줄이고,
// 저장은 그 줄만 덮어쓴다 (동시에 같은 줄을 고칠 일이 없다).
//
// 주(週) 는 그 주 월요일 날짜(2026-09-07)로 적어 둔다 — 이름표는 화면에서 만든다.
// 빈 줄도 지우지 않는다. 줄이 있으면 '그 주가 열려 있다'는 뜻이다.
var WEEKLY_SHEET_NAME = '주간미팅';
var WEEKLY_HEADERS = ['주', '파트', '이름', '내용', '상태', '수정자', '수정시각'];

function weeklySheet_() {
  var book = SpreadsheetApp.openById(SHEET_ID);
  var sheet = book.getSheetByName(WEEKLY_SHEET_NAME);
  if (!sheet) {
    sheet = book.insertSheet(WEEKLY_SHEET_NAME, book.getNumSheets());
    sheet.getRange(1, 1, 1, WEEKLY_HEADERS.length).setValues([WEEKLY_HEADERS]).setFontWeight('bold');
    sheet.setFrozenRows(1);
    sheet.setColumnWidth(1, 100);
    sheet.setColumnWidth(2, 90);
    sheet.setColumnWidth(3, 90);
    sheet.setColumnWidth(4, 520);
  }
  return sheet;
}

function weeklyDay_(value) {
  if (value instanceof Date) {
    return Utilities.formatDate(value, 'Asia/Seoul', 'yyyy-MM-dd');
  }
  return String(value || '').trim().slice(0, 10);
}

function weeklyGet_() {
  var sheet = weeklySheet_();
  var grid = sheet.getDataRange().getValues();
  var rows = [];
  for (var at = 1; at < grid.length; at++) {
    var week = weeklyDay_(grid[at][0]);
    var part = String(grid[at][1] || '').trim();
    if (!week || !part) continue;
    rows.push({
      week: week,
      part: part,
      name: String(grid[at][2] || ''),
      text: String(grid[at][3] || ''),
      status: String(grid[at][4] || 'wip'),
      by: String(grid[at][5] || ''),
      at: grid[at][6] instanceof Date ? grid[at][6].toISOString() : String(grid[at][6] || '')
    });
  }
  return {
    ok: true,
    rows: rows,
    url: 'https://docs.google.com/spreadsheets/d/' + SHEET_ID + '/edit',
    fetchedAt: new Date().toISOString()
  };
}

// 한 주 · 한 파트의 글만 고친다 (없으면 새로 넣는다). 빈 글도 그대로 둔다.
function weeklyPut_(payload) {
  var week = weeklyDay_((payload && payload.week) || '');
  var part = String((payload && payload.part) || '').trim();
  if (!week || !part) throw new Error('주와 파트가 있어야 합니다.');
  var name = String((payload && payload.name) || '');
  var text = String((payload && payload.text) || '');
  var status = String((payload && payload.status) || 'wip');
  var who = String((payload && payload.by) || '');

  var lock = LockService.getScriptLock();
  lock.waitLock(20000);
  var finished = false;   // 이번 저장으로 '작성 중 → 작성완료' 가 되었나
  var grid = [];
  try {
    var sheet = weeklySheet_();
    var last = sheet.getLastRow();
    var at = 0;
    var was = '';
    if (last > 1) {
      grid = sheet.getRange(2, 1, last - 1, WEEKLY_HEADERS.length).getValues();
      for (var i = 0; i < grid.length; i++) {
        if (weeklyDay_(grid[i][0]) === week && String(grid[i][1]).trim() === part) {
          at = i + 2; was = String(grid[i][4] || ''); grid[i][4] = status; break;
        }
      }
    }
    if (!at) {
      at = sheet.getLastRow() + 1;
      grid.push([week, part, name, text, status, who, '']);
    }
    sheet.getRange(at, 1, 1, WEEKLY_HEADERS.length)
      .setValues([[week, part, name, text, status, who, new Date()]]);
    finished = status === 'done' && was !== 'done' && week !== '__roster';
  } finally {
    lock.releaseLock();
  }
  var notice = finished ? weeklyDoneNotify_(week, part, name, grid) : '';
  return { ok: true, week: week, part: part, savedAt: new Date().toISOString(), notice: notice };
}

/* 이번 주에 써야 할 사람 · 쓴 사람 · 안 쓴 사람 (작성완료 알림 · 작성 안내가 같이 쓴다).
   사람 명단은 화면(app.js 주간미팅)과 같게 센다 —
     정해 둔 셋 + 시트 어느 주에든 줄이 있는 사람 − 뺀 인원(__roster · hidden)
   '전체 공유'(notice) 는 공지 칸이라 사람으로 세지 않는다.
   예전에는 그 주에 줄이 있는 칸만 세서, 아직 한 번도 저장 안 한 사람이 명단에서 빠졌고
   '전체 공유' 가 '남은 사람' 으로 나왔다 (12/16 고침). */
var WEEKLY_SHARED_PART = 'notice';
var WEEKLY_FIXED_PEOPLE = [['jinbin', '김진빈'], ['jungmin', '이정민'], ['seoyoung', '김서영']];

function weeklyRoster_(grid, week) {
  var hidden = {};
  grid.forEach(function (row) {
    if (String(row[0]).trim() === '__roster' && String(row[1]).trim() === 'hidden') {
      String(row[3] || '').split(',').forEach(function (key) { if (key.trim()) hidden[key.trim()] = true; });
    }
  });
  var order = [];
  var names = {};
  WEEKLY_FIXED_PEOPLE.forEach(function (one) { order.push(one[0]); names[one[0]] = one[1]; });
  var state = {};   // 이번 주 — 'done' 작성완료 · 그 밖의 값은 작성 중 (저장은 했다)
  grid.forEach(function (row) {
    var day = String(row[0]).trim();
    var key = String(row[1] || '').trim();
    if (!key || day === '__roster' || key === WEEKLY_SHARED_PART) return;
    if (order.indexOf(key) < 0) order.push(key);
    if (String(row[2] || '').trim()) names[key] = String(row[2]).trim();
    if (weeklyDay_(row[0]) === week) state[key] = String(row[4]) === 'done' ? 'done' : 'wip';
  });
  var people = order.filter(function (key) { return !hidden[key]; });
  var nameOf = function (key) { return names[key] || key; };
  // writing = 이번 주에 저장은 했지만 작성완료를 안 누른 사람 · none = 이번 주에 아직 아무것도 안 쓴 사람
  var writing = people.filter(function (key) { return state[key] === 'wip'; }).map(nameOf);
  var none = people.filter(function (key) { return !state[key]; }).map(nameOf);
  return { total: people.length, done: people.length - writing.length - none.length,
    left: writing.concat(none), writing: writing, none: none };
}

// '작성 중: A · 안 씀: B' — 비어 있는 쪽은 뺀다
function weeklyLeftText_(roster, gap) {
  var parts = [];
  if (roster.writing.length) parts.push('작성 중: ' + roster.writing.join(', '));
  if (roster.none.length) parts.push('아직 안 쓴 사람: ' + roster.none.join(', '));
  return parts.join(gap);
}

// ── 주간미팅 작성완료 알림 (슬랙) ─────────────────────────────────────
// 누가 '작성완료' 를 누르면(작성 중 → 완료로 바뀔 때만) 슬랙으로 한 줄 보낸다.
// 웹훅 주소는 스크립트 속성 SLACK_WEBHOOK_WEEKLY 에 둔다 — 이 파일은 공개 저장소에 올라간다.
// 웹훅이 없거나 슬랙이 실패해도 저장은 그대로 성공으로 둔다 (알림은 덤이다).
function weeklyDoneNotify_(week, part, name, grid) {
  try {
    var hook = cleanToken_(PropertiesService.getScriptProperties().getProperty('SLACK_WEBHOOK_WEEKLY'));
    if (!/^https:\/\/hooks\.slack\.com\//.test(hook)) return 'SLACK_WEBHOOK_WEEKLY 없음 — 알림 안 보냄';

    var roster = weeklyRoster_(grid, week);
    var total = roster.total, done = roster.done, left = roster.left;
    var leftText = weeklyLeftText_(roster, ' · ');

    var start = new Date(week + 'T00:00:00+09:00');
    var end = new Date(start.getTime() + 6 * 86400000);
    var fmt = function (d) { return Utilities.formatDate(d, 'Asia/Seoul', 'M/d'); };
    var text = ':white_check_mark: *' + (name || part) + '* 님이 주간미팅 작성을 완료했습니다'
      + ' (' + fmt(start) + '~' + fmt(end) + ' 주)'
      + '\n완료 ' + done + '/' + total
      + (left.length ? ' · ' + leftText : ' · 모두 완료 :tada:');
    var response = UrlFetchApp.fetch(hook, { method: 'post', contentType: 'application/json',
      payload: JSON.stringify({ text: text }), muteHttpExceptions: true });
    if (response.getResponseCode() >= 400) {
      return '슬랙 웹훅 (HTTP ' + response.getResponseCode() + '): ' + response.getContentText();
    }
    return '슬랙 알림 보냄';
  } catch (error) {
    return '슬랙 알림 실패 — ' + error.message;
  }
}

// ── 주간미팅 작성 안내 (슬랙 · 화 15시 · 수 11시 · @channel) ─────────────────
// 작성완료 알림과 같은 웹훅(SLACK_WEBHOOK_WEEKLY)으로 보낸다 — 같은 채널에 뜬다.
// 이번 주(월요일 시작) 줄이 이미 있으면 아직 안 쓴 사람도 함께 적는다.
var WEEKLY_REMIND_FN = 'weeklyRemindRun';
var WEEKLY_REMIND_URL = 'https://minix-salemarketing.web.app/#weekly';
// [요일, 시] — 화요일 오후 3시 · 수요일 오전 11시 (12/16 정정)
var WEEKLY_REMIND_TIMES = [['TUESDAY', 15], ['WEDNESDAY', 11]];

function weeklyRemindText_() {
  var now = new Date();
  var dow = Number(Utilities.formatDate(now, 'Asia/Seoul', 'u'));   // 1 = 월요일
  var start = new Date(now.getTime() - (dow - 1) * 86400000);
  var week = Utilities.formatDate(start, 'Asia/Seoul', 'yyyy-MM-dd');
  var end = new Date(start.getTime() + 6 * 86400000);
  var fmt = function (d) { return Utilities.formatDate(d, 'Asia/Seoul', 'M/d'); };

  var leftText = '';
  try {
    var sheet = weeklySheet_();
    var grid = sheet.getLastRow() > 1
      ? sheet.getRange(2, 1, sheet.getLastRow() - 1, WEEKLY_HEADERS.length).getValues() : [];
    leftText = weeklyLeftText_(weeklyRoster_(grid, week), '\n');
  } catch (ignore) { /* 못 읽어도 안내는 보낸다 */ }

  // 맨 앞에 @channel — 채널 전체 인원에게 알림이 가게 (12/22 요청)
  return '<!channel> :memo: *주간미팅 작성 안내*\n이번 주(' + fmt(start) + '~' + fmt(end) + ') 주간미팅을 작성해 주세요.'
    + (leftText ? '\n' + leftText : '')
    + '\n<' + WEEKLY_REMIND_URL + '|주간미팅 작성 열기>';
}

function weeklyRemindPost_() {
  var hook = cleanToken_(PropertiesService.getScriptProperties().getProperty('SLACK_WEBHOOK_WEEKLY'));
  if (!/^https:\/\/hooks\.slack\.com\//.test(hook)) throw new Error('SLACK_WEBHOOK_WEEKLY 스크립트 속성이 없습니다.');
  var response = UrlFetchApp.fetch(hook, { method: 'post', contentType: 'application/json',
    payload: JSON.stringify({ text: weeklyRemindText_() }), muteHttpExceptions: true });
  if (response.getResponseCode() >= 400) {
    throw new Error('슬랙 웹훅 (HTTP ' + response.getResponseCode() + '): ' + response.getContentText());
  }
  return '주간미팅 작성 안내를 슬랙으로 보냈습니다.';
}

// 트리거가 부른다. 오류를 던지면 구글이 트리거를 꺼 버리므로 로그로만 남긴다.
function weeklyRemindRun(event) {
  try {
    var message = weeklyRemindPost_();
    Logger.log(message + (event ? ' (트리거)' : ''));
    return message;
  } catch (error) {
    Logger.log('주간미팅 안내 실패: ' + String((error && error.message) || error));
    return String((error && error.message) || error);
  }
}

function weeklyRemindSend() {
  try { return bsInspectAlert_(weeklyRemindPost_()); }
  catch (error) { return bsInspectAlert_(String((error && error.message) || error)); }
}

function weeklyRemindClear_() {
  var gone = 0;
  ScriptApp.getProjectTriggers().forEach(function (trigger) {
    if (trigger.getHandlerFunction() === WEEKLY_REMIND_FN) { ScriptApp.deleteTrigger(trigger); gone += 1; }
  });
  return gone;
}

function weeklyRemindInstall() {
  try {
    weeklyRemindClear_();
    WEEKLY_REMIND_TIMES.forEach(function (one) {
      ScriptApp.newTrigger(WEEKLY_REMIND_FN).timeBased()
        .onWeekDay(ScriptApp.WeekDay[one[0]]).atHour(one[1]).nearMinute(0).inTimezone('Asia/Seoul').create();
    });
  } catch (error) {
    return bsInspectAlert_('트리거를 걸지 못했습니다.' + BR2 + String((error && error.message) || error) + BR2
      + 'Apps Script 왼쪽 ⏰ 트리거 → 트리거 추가 에서 손으로 두 개 걸어 주세요.' + BR1
      + '  실행할 함수 : ' + WEEKLY_REMIND_FN + BR1
      + '  이벤트 소스 : 시간 기반' + BR1
      + '  트리거 유형 : 주 단위 타이머 · 매주 화요일 · 오후 3시~4시' + BR1
      + '  (하나 더) 주 단위 타이머 · 매주 수요일 · 오전 11시~정오');
  }
  return bsInspectAlert_('주간미팅 작성 안내를 켰습니다.' + BR2
    + '매주 화요일 오후 3시 · 수요일 오전 11시쯤(한국 시간) 작성완료 알림과 같은 채널로 보냅니다.');
}

function weeklyRemindRemove() {
  var gone;
  try { gone = weeklyRemindClear_(); }
  catch (error) {
    return bsInspectAlert_('트리거를 지우지 못했습니다. Apps Script 의 ⏰ 트리거 화면에서 '
      + WEEKLY_REMIND_FN + ' 을 직접 지워 주세요.');
  }
  return bsInspectAlert_(gone ? '주간미팅 작성 안내를 껐습니다.' : '켜져 있는 주간미팅 안내가 없습니다.');
}

// 한 주를 통째로 지운다 (그 주의 모든 파트 줄).
function weeklyDrop_(payload) {
  var week = weeklyDay_((payload && payload.week) || '');
  if (!week) throw new Error('지울 주가 비어 있습니다.');

  var lock = LockService.getScriptLock();
  lock.waitLock(20000);
  try {
    var sheet = weeklySheet_();
    var last = sheet.getLastRow();
    if (last < 2) return { ok: true, week: week, removed: 0 };
    var have = sheet.getRange(2, 1, last - 1, 1).getValues();
    var gone = 0;
    for (var i = have.length - 1; i >= 0; i--) {      // 아래에서부터 지운다 (줄 번호가 밀리지 않게)
      if (weeklyDay_(have[i][0]) === week) { sheet.deleteRow(i + 2); gone++; }
    }
    return { ok: true, week: week, removed: gone };
  } finally {
    lock.releaseLock();
  }
}

// ── 붙여넣은 그림 담기 (주간미팅 작성) ─────────────────────────────────
// 시트 칸에는 글자만 담긴다 (한 칸 5만 자). 화면에서 붙인 그림은 그보다 훨씬 크므로
// 드라이브에 파일로 두고, 글에는 ![그림](주소) 한 줄만 남긴다.
//
// 처음 부를 때 드라이브 권한을 새로 묻는다 (스크립트를 다시 배포한 뒤 한 번 승인해야 한다).
// 폴더는 한 번 만들어 그 ID 를 스크립트 속성 IMAGE_FOLDER_ID 에 적어 둔다.
// 나눔 설정은 **회사 도메인 안에서 링크로 보기**를 먼저 시도한다 (개인 계정이면 링크 공개로 물러선다).
var IMAGE_FOLDER_NAME = '미닉스 워크스페이스 그림';
var IMAGE_MAX_BASE64 = 14 * 1000 * 1000;   // 밑글자 1,400만 자 ≒ 파일 10MB

function imageFolder_() {
  var store = PropertiesService.getScriptProperties();
  var id = store.getProperty('IMAGE_FOLDER_ID');
  if (id) {
    try { return DriveApp.getFolderById(id); } catch (error) { /* 지워졌으면 다시 만든다 */ }
  }
  var found = DriveApp.getFoldersByName(IMAGE_FOLDER_NAME);
  var folder = found.hasNext() ? found.next() : DriveApp.createFolder(IMAGE_FOLDER_NAME);
  store.setProperty('IMAGE_FOLDER_ID', folder.getId());
  return folder;
}

function imageSave_(payload) {
  var data = String((payload && payload.data) || '');      // 밑글자(base64) 만 온다
  var mime = String((payload && payload.mime) || 'image/png');
  var name = String((payload && payload.name) || '붙인 그림');
  if (!data) throw new Error('그림이 비어 있습니다.');
  if (data.length > IMAGE_MAX_BASE64) throw new Error('그림이 너무 큽니다 (10MB 넘음). 크기를 줄여 주세요.');
  if (mime.indexOf('image/') !== 0) throw new Error('그림 파일이 아닙니다: ' + mime);

  var blob = Utilities.newBlob(Utilities.base64Decode(data), mime, name);
  var file = imageFolder_().createFile(blob);

  // 화면(<img>)에서 바로 보이게 나눔을 열어 준다. 회사 도메인 안으로 먼저 시도한다.
  var access = '';
  try {
    file.setSharing(DriveApp.Access.DOMAIN_WITH_LINK, DriveApp.Permission.VIEW);
    access = 'domain';
  } catch (error) {
    try {
      file.setSharing(DriveApp.Access.ANYONE_WITH_LINK, DriveApp.Permission.VIEW);
      access = 'anyone';
    } catch (deeper) {
      access = 'private';   // 나눔을 못 열었다 — 만든 사람만 보인다
    }
  }

  return {
    ok: true,
    id: file.getId(),
    // <img> 로 바로 보이는 주소. uc?export=view 는 큰 파일에서 안내 페이지를 주기도 해 썸네일 주소를 쓴다.
    url: 'https://drive.google.com/thumbnail?id=' + file.getId() + '&sz=w1600',
    open: file.getUrl(),
    name: file.getName(),
    bytes: blob.getBytes().length,
    access: access,
    savedAt: new Date().toISOString()
  };
}

// 그림을 화면 안에서 그리려면 바이트가 필요하다.
// 드라이브 주소(thumbnail?id=…)를 <img> 에 그대로 걸면 보는 사람이 회사 구글 계정으로
// 로그인돼 있어야 하고, 여러 계정을 함께 쓰면 엉뚱한 계정으로 물어 깨진 그림이 된다.
// 그래서 이 길로 바이트를 받아 화면에서 data: 로 그린다 (웹앱이 소유자 권한으로 읽는다).
//
// **우리 그림 폴더 안의 파일만 준다.** 이 웹앱은 누구나 부를 수 있어서, 아무 파일 번호나
// 받아 주면 소유자의 드라이브를 통째로 읽는 창구가 되어 버린다.
function imageGet_(payload) {
  var id = String((payload && payload.id) || '').trim();
  if (!id) throw new Error('그림 번호가 비어 있습니다.');

  var file;
  try {
    file = DriveApp.getFileById(id);
  } catch (error) {
    throw new Error('그림을 찾지 못했습니다.');
  }

  var folderId = imageFolder_().getId();
  var mine = false;
  var parents = file.getParents();
  while (parents.hasNext()) {
    if (parents.next().getId() === folderId) { mine = true; break; }
  }
  if (!mine) throw new Error('워크스페이스 그림 폴더의 파일이 아닙니다.');

  var blob = file.getBlob();
  var mime = String(blob.getContentType() || '');
  if (mime.indexOf('image/') !== 0) throw new Error('그림 파일이 아닙니다: ' + mime);
  var bytes = blob.getBytes();

  return {
    ok: true,
    id: id,
    mime: mime,
    name: file.getName(),
    bytes: bytes.length,
    data: Utilities.base64Encode(bytes)
  };
}

// 한 사람(파트)을 통째로 뺀다 — 모든 주의 그 사람 줄을 지운다.
function weeklyPartDrop_(payload) {
  var part = String((payload && payload.part) || '').trim();
  if (!part) throw new Error('뺄 파트가 비어 있습니다.');

  var lock = LockService.getScriptLock();
  lock.waitLock(20000);
  try {
    var sheet = weeklySheet_();
    var last = sheet.getLastRow();
    if (last < 2) return { ok: true, part: part, removed: 0 };
    var have = sheet.getRange(2, 2, last - 1, 1).getValues();      // 파트 칸
    var gone = 0;
    for (var i = have.length - 1; i >= 0; i--) {                    // 아래에서부터 (줄 번호가 밀리지 않게)
      if (String(have[i][0]).trim() === part) { sheet.deleteRow(i + 2); gone++; }
    }
    return { ok: true, part: part, removed: gone };
  } finally {
    lock.releaseLock();
  }
}

// 드라이브 권한 승인용. 편집기에서 이 함수를 실행하면 권한 창이 뜬다.
// **일부러 try/catch 를 두지 않는다.** 오류를 붙잡으면 Apps Script 가 권한 창을 띄우지 못하고
// 우리 코드가 오류만 로그로 적어 버린다 (checkImageSave 가 그래서 안 먹혔다).
// getUi() 도 부르지 않는다 — 편집기에서는 알림창을 띄울 수 없어 실행이 멈춘다.
function grantDrive() {
  var folder = imageFolder_();
  var line = '드라이브 권한 OK · 폴더: ' + folder.getName() + ' · ' + folder.getUrl();
  Logger.log(line);
  return line;
}

// 그림 담을 폴더 확인 — 편집기에서 한 번 실행해 드라이브 권한을 승인해 두면 된다.
// (새 권한은 스크립트를 다시 배포한 뒤 한 번 승인해야 붙여넣기가 된다)
function checkImageSave() {
  var message;
  try {
    var folder = imageFolder_();
    message = '드라이브 권한이 있습니다.\n\n폴더: ' + folder.getName()
      + '\n주소: ' + folder.getUrl()
      + '\n\n이제 주간미팅 작성에서 그림을 붙여넣을 수 있습니다.';
  } catch (error) {
    message = '드라이브를 쓸 수 없습니다.\n\n' + (error && error.message ? error.message : error);
  }
  Logger.log(message);
  try { SpreadsheetApp.getUi().alert(message); } catch (ignore) { /* 로그로만 */ }
  return message;
}

// ── 팀 메모 (대시보드 홈) ─────────────────────────────────────────────
// 이름이 '팀 메모' 인데 그 브라우저에만 있었다. 시트에 한 칸으로 담는다.
// 여러 사람이 같은 순간에 고치면 뒤에 온 것이 이긴다 — 자물쇠로 겹쳐 쓰는 것만 막는다.
var NOTE_SHEET_NAME = '팀메모';
var NOTE_HEADERS = ['메모', '수정자', '수정시각'];

function noteSheet_() {
  var book = SpreadsheetApp.openById(SHEET_ID);
  var sheet = book.getSheetByName(NOTE_SHEET_NAME);
  if (!sheet) {
    sheet = book.insertSheet(NOTE_SHEET_NAME, book.getNumSheets());
    sheet.getRange(1, 1, 1, NOTE_HEADERS.length).setValues([NOTE_HEADERS]).setFontWeight('bold');
    sheet.setFrozenRows(1);
    sheet.setColumnWidth(1, 620);
    sheet.getRange('A2').setWrap(true);
  }
  return sheet;
}

function noteGet_() {
  var sheet = noteSheet_();
  var line = sheet.getRange(2, 1, 1, NOTE_HEADERS.length).getValues()[0];
  var when = line[2];
  return {
    ok: true,
    text: String(line[0] === null || line[0] === undefined ? '' : line[0]),
    updatedBy: String(line[1] || ''),
    updatedAt: when instanceof Date ? when.toISOString() : String(when || ''),
    url: 'https://docs.google.com/spreadsheets/d/' + SHEET_ID + '/edit',
    fetchedAt: new Date().toISOString()
  };
}

function notePut_(payload) {
  var text = String((payload && payload.text) || '');
  var who = String((payload && payload.by) || '');
  var lock = LockService.getScriptLock();
  lock.waitLock(20000);
  try {
    var sheet = noteSheet_();
    var now = new Date();
    sheet.getRange(2, 1, 1, NOTE_HEADERS.length).setValues([[text, who, now]]);
    sheet.getRange('A2').setWrap(true);
    return { ok: true, saved: text.length, savedAt: now.toISOString() };
  } finally {
    lock.releaseLock();
  }
}

// ── UTM 대기 줄 (UTM 빌더에서 아직 적재하지 않은 줄) ─────────────────────
// 적재를 누르기 전의 줄이 그 브라우저에만 있었다. 그 PC 를 안 켜면 아무도 모르고,
// 브라우저를 비우면 잃는다. 그래서 여기에 담는다. **적재된 줄은 담지 않는다** —
// 그건 이미 파트 탭에 들어가 있다.
// 한 줄이 대기 한 건이고 값은 한 칸에 JSON 으로 둔다 (칸이 늘어도 시트를 안 고치게).
var UTM_WAIT_SHEET_NAME = 'UTM대기';
var UTM_WAIT_HEADERS = ['차례', 'ID', '파트', '파일명', '행사명', '담당자', '내용(JSON)', '수정자', '수정시각'];

function utmWaitSheet_() {
  var book = SpreadsheetApp.openById(SHEET_ID);
  var sheet = book.getSheetByName(UTM_WAIT_SHEET_NAME);
  if (!sheet) {
    sheet = book.insertSheet(UTM_WAIT_SHEET_NAME, book.getNumSheets());
    sheet.getRange(1, 1, 1, UTM_WAIT_HEADERS.length).setValues([UTM_WAIT_HEADERS]).setFontWeight('bold');
    sheet.setFrozenRows(1);
    sheet.setColumnWidth(1, 50);
    sheet.setColumnWidth(2, 240);
    sheet.setColumnWidth(7, 520);
  }
  return sheet;
}

function utmWaitGet_() {
  var sheet = utmWaitSheet_();
  var grid = sheet.getDataRange().getValues();
  var rows = [];
  for (var at = 1; at < grid.length; at++) {
    var line = grid[at];
    var id = String(line[1] || '').trim();
    if (!id) continue;
    var one = null;
    try { one = JSON.parse(String(line[6] || 'null')); } catch (error) { one = null; }
    if (!one || typeof one !== 'object') continue;
    one.id = id;
    one.sent = false;              // 대기 탭에는 안 보낸 줄만 담는다
    rows.push(one);
  }
  return {
    ok: true,
    rows: rows,
    url: 'https://docs.google.com/spreadsheets/d/' + SHEET_ID + '/edit',
    fetchedAt: new Date().toISOString()
  };
}

// 화면이 가진 대기 목록 그대로 시트를 맞춘다.
// 여기는 **빈 목록도 받는다** — 적재하거나 비우면 대기 줄이 없어지는 것이 정상이다.
function utmWaitPut_(payload) {
  var rows = (payload && payload.rows) || [];
  var who = String((payload && payload.by) || '');
  var lock = LockService.getScriptLock();
  lock.waitLock(20000);
  try {
    var sheet = utmWaitSheet_();
    // 이 화면이 본 적 없는 대기 줄은 지우지 않고 뒤에 살려 둔다
    var kept = keepUnseen_(sheet, UTM_WAIT_HEADERS.length, 2, rows, payload && payload.base);
    var last = sheet.getLastRow();
    if (last > 1) sheet.getRange(2, 1, last - 1, UTM_WAIT_HEADERS.length).clearContent();
    if (rows.length) {
      var now = new Date();
      var lines = rows.map(function (one, at) {
        return [
          at + 1,
          String(one.id || ''),
          String(one.part || ''),
          String(one.filename || ''),
          String(one.event || ''),
          String(one.owner || ''),
          JSON.stringify(one),
          who,
          now
        ];
      });
      sheet.getRange(2, 1, lines.length, UTM_WAIT_HEADERS.length).setValues(lines);
    }
    if (kept.length) {
      sheet.getRange(sheet.getLastRow() + 1, 1, kept.length, UTM_WAIT_HEADERS.length).setValues(kept);
    }
    return { ok: true, saved: rows.length, kept: kept.length, savedAt: new Date().toISOString() };
  } finally {
    lock.releaseLock();
  }
}

// ── 소재 수급 일정 (일정관리 · 콘텐츠 일정) ────────────────────────────
// 노션 '[콘마] 소재 수급 일정' 의 '행사 광고 일정' 표를 그대로 옮긴 것이다.
// 칸 이름도 노션과 같게 둔다 — 옮겨 적을 때 헷갈리지 않게.
//   이름 · SKU · 전달 일자 · 수급 일자 · 광고 매체 · 참고사항 · 담당자
// 달력은 **전달 일자**에 놓고 카드에는 수급 일자를 적는다 (노션 보기와 같다).
// 아이콘 · 색은 노션 카드에 보이던 것이라 함께 담는다.
var SUPPLY_SHEET_NAME = '소재수급일정';
var SUPPLY_HEADERS = ['차례', 'ID', '아이콘', '이름', 'SKU', '전달 일자', '수급 일자',
  '광고 매체', '참고사항', '담당자', '색', '수정자', '수정시각'];

function supplySheet_() {
  var book = SpreadsheetApp.openById(SHEET_ID);
  var sheet = book.getSheetByName(SUPPLY_SHEET_NAME);
  if (!sheet) {
    sheet = book.insertSheet(SUPPLY_SHEET_NAME, book.getNumSheets());
    sheet.getRange(1, 1, 1, SUPPLY_HEADERS.length).setValues([SUPPLY_HEADERS]).setFontWeight('bold');
    sheet.setFrozenRows(1);
    sheet.setColumnWidth(1, 50);
    sheet.setColumnWidth(2, 240);
    sheet.setColumnWidth(3, 60);
    sheet.setColumnWidth(4, 300);
    sheet.setColumnWidth(5, 200);
    sheet.setColumnWidth(8, 200);
    sheet.setColumnWidth(9, 260);
  }
  return sheet;
}

function supplyGet_() {
  var sheet = supplySheet_();
  var grid = sheet.getDataRange().getValues();
  var rows = [];
  for (var at = 1; at < grid.length; at++) {
    var line = grid[at];
    var id = String(line[1] || '').trim();
    if (!id) continue;
    rows.push({
      order: Number(line[0] || at),
      id: id,
      icon: String(line[2] || ''),
      name: String(line[3] || ''),
      sku: schedList_(line[4]),
      hand: naverDay_(line[5]),       // 전달 일자 (달력에 놓는 날)
      take: naverDay_(line[6]),       // 수급 일자 (카드에 적는 날)
      media: schedList_(line[7]),
      note: String(line[8] || ''),
      owners: schedList_(line[9]),
      color: String(line[10] || ''),
      updatedBy: String(line[11] || ''),
      updatedAt: line[12] instanceof Date ? line[12].toISOString() : String(line[12] || '')
    });
  }
  rows.sort(function (a, b) { return a.order - b.order; });
  return {
    ok: true,
    rows: rows,
    url: 'https://docs.google.com/spreadsheets/d/' + SHEET_ID + '/edit',
    fetchedAt: new Date().toISOString()
  };
}

// 화면이 가진 목록 전체를 그대로 받아 맞춘다. 본 적 없는 줄은 지우지 않는다 (keepUnseen_).
function supplyPut_(payload) {
  var rows = (payload && payload.rows) || [];
  if (!rows.length && !(payload && payload.allowEmpty)) {
    throw new Error('빈 목록으로는 덮어쓰지 않습니다 (실수로 다 지우는 것을 막습니다).');
  }
  var who = String((payload && payload.by) || '');
  var lock = LockService.getScriptLock();
  lock.waitLock(20000);
  try {
    var sheet = supplySheet_();
    var kept = keepUnseen_(sheet, SUPPLY_HEADERS.length, 2, rows, payload && payload.base);
    var last = sheet.getLastRow();
    if (last > 1) sheet.getRange(2, 1, last - 1, SUPPLY_HEADERS.length).clearContent();
    if (rows.length) {
      var now = new Date();
      var lines = rows.map(function (one, at) {
        return [
          at + 1,
          String(one.id || ''),
          String(one.icon || ''),
          String(one.name || ''),
          (one.sku || []).join(', '),
          String(one.hand || ''),
          String(one.take || ''),
          (one.media || []).join(', '),
          String(one.note || ''),
          (one.owners || []).join(', '),
          String(one.color || ''),
          who,
          now
        ];
      });
      sheet.getRange(2, 1, lines.length, SUPPLY_HEADERS.length).setValues(lines);
    }
    if (kept.length) {
      sheet.getRange(sheet.getLastRow() + 1, 1, kept.length, SUPPLY_HEADERS.length).setValues(kept);
    }
    return { ok: true, saved: rows.length, kept: kept.length, savedAt: new Date().toISOString() };
  } finally {
    lock.releaseLock();
  }
}

// **읽기만 할 때는 표를 손보지 않는다.**
// ensureConfigSheet_ 는 빠진 줄을 채우고 autoResizeColumns 까지 부르는데, 그 한 줄이
// 6~12초를 잡아먹는다 (직접 재 봤다). 고르개를 채우려고 읽는 길에서는 그만큼이 통째로
// 사람이 기다리는 시간이 된다. 표가 아예 없을 때만 만들어 준다.
function configList_() {
  var book = SpreadsheetApp.openById(SHEET_ID);
  var config = book.getSheetByName(CONFIG_SHEET_NAME) || ensureConfigSheet_(book);
  return {
    ok: true,
    // 매체 · utm_source · utm_medium · utm_campaign — 화면은 앞 세 칸을 예전 차례로 읽는다
    media: configRead_(config, CFG_MEDIA_COL, 4).map(function (line) { return [line[0], line[2], line[3], line[1]]; }),
    purpose: configRead_(config, CFG_PURPOSE_COL, 2),  // 목적 · 목적(영문)
    product: configRead_(config, CFG_PRODUCT_COL, 2),  // 상품명 · 제품코드
    sales: configRead_(config, CFG_SALES_COL, 2)       // 행사채널 · 매출채널(영문)
  };
}

function configAdd_(payload) {
  var kind = String(payload.kind || '').trim();
  var name = String(payload.name || '').trim();
  if (!name) return { ok: false, error: '이름이 비어 있습니다.' };

  var column;
  var row;
  if (kind === 'media') {
    var source = String(payload.source || '').trim();
    if (!source) return { ok: false, error: 'utm_source 가 비어 있습니다.' };
    column = CFG_MEDIA_COL;
    row = [name, String(payload.campaign || '').trim(), source, String(payload.medium || '').trim()];
  } else if (kind === 'product') {
    var code = String(payload.code || '').trim();
    if (!code) return { ok: false, error: '제품코드가 비어 있습니다.' };
    column = CFG_PRODUCT_COL;
    row = [name, code];
  } else {
    return { ok: false, error: '모르는 종류입니다: ' + kind };
  }

  var config = ensureConfigSheet_(SpreadsheetApp.openById(SHEET_ID));

  // 이미 있으면 덮어쓰지 않는다. 사람이 시트에서 고쳐 둔 값을 지우면 안 된다.
  var last = config.getLastRow();
  if (last > 1) {
    var have = config.getRange(2, column, last - 1, 1).getValues();
    for (var i = 0; i < have.length; i += 1) {
      if (String(have[i][0]).trim() === name) return { ok: true, added: false, reason: '이미 있음' };
    }
  }

  addMissingRows_(config, column, [row]);
  return { ok: true, added: true };
}

// ── 발번 기록 조회 (워크스페이스 '광고소재 검수' 화면) ──────────────────
// 여러 명이 쓰는 워크스페이스다. 브라우저에 남은 값은 그 사람 것뿐이라 기준이 될 수 없다.
// 파일명 화면이 적재해 둔 이 시트가 팀이 함께 보는 기준이므로 여기서 행사명 · 매체를 읽는다.
var RECENT_LIMIT = 80;

// ── 파일명 순번 ────────────────────────────────────────────────────
// 발번은 브라우저에서 하지만, 다음 번호를 그 브라우저 기록으로만 세면 PC 마다 같은 번호가
// 나온다. 적재 시트가 원본이다 — 파트 탭들의 '파일명' 칸을 훑어 코드마다 가장 큰 번호를
// 알려 주고, 화면은 그 위에서 이어 쓴다.
//
// 파일명은 `코드-순번` 이고 코드 안에도 붙임표가 있다 (promotion-2, 1miniute-secondaryUse).
// 그래서 앞은 길게 먹고 맨 뒤의 `-숫자` 만 순번으로 본다. 뒤에 (세로) 가 붙어 있어도 된다.
var SEQ_RULE = /^([A-Za-z0-9][A-Za-z0-9_-]*)-(\d+)/;

function filenameSeq_() {
  var book = SpreadsheetApp.openById(SHEET_ID);
  var top = {};
  var read = 0;
  PART_SHEETS.forEach(function (name) {
    var sheet = book.getSheetByName(name);
    if (!sheet) return;
    var last = sheet.getLastRow();
    if (last < 2) return;
    var at = headerMap_(sheet)['파일명'];
    if (!at) return;
    sheet.getRange(2, at, last - 1, 1).getValues().forEach(function (line) {
      var found = SEQ_RULE.exec(String(line[0]).trim());
      if (!found) return;
      read += 1;
      var code = found[1];
      top[code] = Math.max(top[code] || 0, Number(found[2]));
    });
  });
  return { ok: true, top: top, read: read };
}

function filenameRecent_(payload) {
  var book = SpreadsheetApp.openById(SHEET_ID);
  var want = String((payload && payload.sheet) || '').trim();
  var tabs = (want && PART_SHEETS.indexOf(want) >= 0) ? [want] : PART_SHEETS;

  var out = [];
  tabs.forEach(function (name) {
    var sheet = book.getSheetByName(name);
    if (!sheet) return;
    var last = sheet.getLastRow();
    if (last < 2) return;
    var map = headerMap_(sheet);
    var width = sheet.getLastColumn();
    // 뒤에 붙는 시트라 아래쪽이 최신이다. 끝에서부터 필요한 만큼만 읽는다.
    var from = Math.max(2, last - RECENT_LIMIT + 1);
    sheet.getRange(from, 1, last - from + 1, width).getValues().forEach(function (line, i) {
      var get = function (label) { return map[label] ? String(line[map[label] - 1]).trim() : ''; };
      var campaign = get('행사명');
      var filename = get('파일명');
      if (!campaign && !filename) return;
      out.push({
        part: name,
        row: from + i,
        campaign: campaign,
        filename: filename,
        media: get('매체'),
        product: get('상품명'),
        channel: get('행사채널')
      });
    });
  });

  // 최신이 앞으로 오게 뒤집는다
  return { ok: true, rows: out.reverse().slice(0, RECENT_LIMIT) };
}

/* ── 파트 탭의 번호(gid) ───────────────────────────────────────────
   화면이 적재 시트를 읽을 때는 구글의 gviz 라는 빠른 길을 쓴다 (시트를 CSV 로 그냥 준다).
   그런데 그 길은 **탭을 이름으로 못 고른다** — sheet=더플렌더_파트 라고 적어도 조용히
   첫 탭을 준다 (없는 이름을 넣어 봐도 똑같이 첫 탭이 왔다). 그래서 엉뚱한 파트를 읽고도
   아무 말이 없었다. gid=번호 로는 제대로 골라진다.

   번호는 시트만 아는 값이라 여기서 알려 준다. 탭이 새로 생기지 않는 한 바뀌지 않아
   6시간 담아 둔다. */
var PART_TAB_CACHE_SECONDS = 21600;

function partTabs_() {
  var cache = CacheService.getScriptCache();
  var hit = cache.get('partTabs');
  if (hit) {
    try { return { ok: true, tabs: JSON.parse(hit), cached: true }; } catch (ignore) { /* 깨졌으면 다시 읽는다 */ }
  }

  var book = SpreadsheetApp.openById(SHEET_ID);
  var out = [];
  PART_SHEETS.forEach(function (name) {
    var sheet = book.getSheetByName(name);
    if (sheet) out.push({ name: name, gid: String(sheet.getSheetId()) });
  });

  try { cache.put('partTabs', JSON.stringify(out), PART_TAB_CACHE_SECONDS); } catch (ignore) { /* 거들기다 */ }
  return { ok: true, tabs: out };
}

// ── 콘텐츠 T&D 적재 (워크스페이스 '광고소재 T&D' 화면) ─────────────────
// 대상: "[통합] 콘텐츠 T&D" 시트의 매체별 탭. 탭마다 형식이 달라 [DA] 계열만 다룬다.
// 한 행사 = 한 블록이고, 블록은 위에서부터 최신순으로 쌓인다. 그래서 맨 위에 끼워 넣는다.
//
//   🔴{행사명}
//   행사명 | 구좌 | 파일명 | 광고문구 (피드65) (쇼핑57)
//   {행사명} | 피드     | 소재 전체 | {문구}
//           | 스마트채널 | new-9    | {문구}      ← 구좌는 바뀔 때만 적는다
var TND_SHEET_ID = '1dTWgLMwhFwitX4h7yXMJiCteO9n9IwqZfoApNLnp2J0';
var TND_HEADER = ['행사명', '구좌', '파일명', '광고문구 (피드65) (쇼핑57)'];
var TND_TABS = ['[DA] GFA', '[DA] 메타', '[DA] 카카오', '[DA] 구글 디맨드젠', '[DA] 당근'];

function tndAppend_(payload) {
  var tab = String(payload.tab || TND_TABS[0]).trim();
  var campaign = String(payload.campaign || '').trim();
  var rows = payload.rows || [];

  if (!campaign) return { ok: false, error: '행사명이 비어 있습니다.' };
  if (!rows.length) return { ok: false, error: '적재할 줄이 없습니다.' };
  // 형식이 다른 탭에 잘못 넣으면 되돌리기 어렵다. 아는 탭만 받는다.
  if (TND_TABS.indexOf(tab) < 0) return { ok: false, error: '적재할 수 없는 탭입니다: ' + tab };

  var sheet = SpreadsheetApp.openById(TND_SHEET_ID).getSheetByName(tab);
  if (!sheet) return { ok: false, error: '탭을 찾을 수 없습니다: ' + tab };

  var grid = [];
  grid.push(['🔴' + campaign, '', '', '']);
  grid.push(TND_HEADER);
  var lastSlot = '';
  rows.forEach(function (row, i) {
    var slot = String(row.slot || '').trim();
    grid.push([
      i === 0 ? campaign : '',
      slot && slot !== lastSlot ? slot : '',
      String(row.filename || '').trim(),
      String(row.copy || '')
    ]);
    if (slot) lastSlot = slot;
  });

  sheet.insertRowsBefore(1, grid.length);
  sheet.getRange(1, 2, grid.length, 4).setValues(grid); // A열은 비워 두는 시트다
  sheet.getRange(1, 2, grid.length, 4).setVerticalAlignment('top');
  sheet.getRange(1, 5, grid.length, 1).setWrap(true);

  return { ok: true, tab: tab, campaign: campaign, added: rows.length };
}

// 적재 전에 그 탭 맨 위 블록을 보여 준다 (같은 행사를 두 번 넣지 않도록)
function tndTop_(payload) {
  var tab = String(payload.tab || TND_TABS[0]).trim();
  if (TND_TABS.indexOf(tab) < 0) return { ok: false, error: '모르는 탭입니다: ' + tab };
  var sheet = SpreadsheetApp.openById(TND_SHEET_ID).getSheetByName(tab);
  if (!sheet) return { ok: false, error: '탭을 찾을 수 없습니다: ' + tab };
  if (sheet.getLastRow() < 1) return { ok: true, tab: tab, campaign: '' };
  var head = String(sheet.getRange(1, 2).getValue()).trim();
  return { ok: true, tab: tab, campaign: head.replace(/^🔴\s*/, '') };
}

/* ── 매체결과 밀어넣기 (여기 → 미닉스 워크스페이스) ────────────────────
   행사별 결과에서 전매체 파일을 붙이면, 같은 파일을 미닉스 워크스페이스의
   '행사별 결과 → 매체결과' 에도 넣어 준다. 예전에는 사람이 내려받아 두 화면에
   각각 올렸고, 한쪽만 올리고 잊으면 두 화면이 다른 숫자를 말했다.

   **왜 앱 스크립트를 거치나.** 화면(워크스페이스)은 정적 사이트라 열쇠를 코드에
   넣으면 누구나 본다. 그래서 브라우저는 열쇠를 모르고 여기로만 보내고, 열쇠는
   스크립트 속성에만 둔다. 서버끼리 부르는 길이라 CORS 도 필요 없다.

   넣을 곳: MEDIA_PUSH_KEY (미닉스 쪽 환경변수와 **같은 값**) · MY_PAGES_URL (주소).
   둘 중 하나라도 없으면 무엇을 넣어야 하는지 그대로 알려 준다 — 조용히 실패하면
   보내는 사람은 들어간 줄 안다. */
var MY_PAGES_URL_DEFAULT = 'https://minix-workspace.onrender.com';

function mediaPushKey_() {
  var key = cleanToken_(PropertiesService.getScriptProperties().getProperty('MEDIA_PUSH_KEY'));
  if (!key) {
    throw new Error('MEDIA_PUSH_KEY 스크립트 속성이 없습니다. '
      + 'Apps Script 편집기 → 프로젝트 설정 → 스크립트 속성에 넣어 주세요 '
      + '(미닉스 워크스페이스 Render 환경변수와 같은 값이어야 합니다).');
  }
  return key;
}

function myPagesUrl_() {
  var url = cleanToken_(PropertiesService.getScriptProperties().getProperty('MY_PAGES_URL'))
    || MY_PAGES_URL_DEFAULT;
  url = String(url);
  while (url.length && url.charAt(url.length - 1) === '/') url = url.slice(0, -1);
  return url;
}

/* 행사 하나에 파일을 밀어넣는다.
   payload: { promoId, product, files: [{ name, body }], extra: { 단계: [수기 매체] }, manual, by }
   extra 는 세일즈마케팅에서 손으로 적은 매체다 — 보내면 미닉스 수기 매체 칸의 밀어넣은 줄을 갈아 끼운다.
   파일 없이 extra 만 보내도 된다 (수기 매체만 고쳤을 때).
   promoId 는 **미닉스 행사 캘린더의 ID 칸** 값이다 — 이름이 아니라 번호로 짝지어야
   미닉스에서 행사명을 고쳐도 안 끊긴다. */
function mediaPush_(payload) {
  var promoId = String((payload && payload.promoId) || '').trim();
  var product = String((payload && payload.product) || '').trim();
  var files = (payload && payload.files) || [];
  var extra = (payload && payload.extra && typeof payload.extra === 'object') ? payload.extra : null;
  // 세팅명 — 세일즈마케팅 행사별 결과에 적은 이름. 미닉스 매체결과 카드 맨 앞에 들어간다 (빈 글자면 지운다)
  var setting = (payload && typeof payload.setting === 'string') ? payload.setting : null;
  // 총판매수 · 총매출 — 세일즈마케팅에 적은 수기 값. 매체 전환은 어트리뷰션이 붙어 실제 판매와
  // 다르니, 이 숫자를 보내 미닉스 매체결과가 같은 값으로 CPS · ROAS 를 낸다 ({} 면 밀어넣은 값을 뺀다).
  var manual = (payload && payload.manual && typeof payload.manual === 'object') ? payload.manual : null;
  if (!promoId) throw new Error('행사 ID 가 비어 있습니다 (미닉스 행사 캘린더의 ID 칸).');
  if (!product) throw new Error('제품이 비어 있습니다.');
  if (!files.length && !extra && setting === null && !manual) throw new Error('보낼 파일이 없습니다.');

  var url = myPagesUrl_() + '/api/promos/' + encodeURIComponent(promoId) + '/media-push';
  var answer = UrlFetchApp.fetch(url, {
    method: 'post',
    contentType: 'application/json; charset=utf-8',
    muteHttpExceptions: true,
    headers: { 'x-media-key': mediaPushKey_() },
    payload: JSON.stringify({
      product: product,
      files: files,
      extra: extra || undefined,
      setting: setting === null ? undefined : setting,
      manual: manual || undefined,
      by: String((payload && payload.by) || ''),
      at: new Date().toISOString()
    })
  });

  var code = answer.getResponseCode();
  var text = answer.getContentText() || '';
  var body = null;
  try { body = JSON.parse(text); } catch (error) { body = null; }

  if (code === 401 && /not logged in/i.test(text)) {
    throw new Error('미닉스 워크스페이스가 로그인 검사에서 막았습니다 — 밀어넣기 창구가 로그인 검사 뒤에 있는 옛 서버입니다 (미닉스 쪽 배포가 필요합니다).');
  }
  if (code === 401) {
    throw new Error('미닉스 워크스페이스가 열쇠를 거절했습니다 — 양쪽 MEDIA_PUSH_KEY 가 같은 값인지 확인해 주세요.');
  }
  if (code === 503) {
    throw new Error('미닉스 워크스페이스에 MEDIA_PUSH_KEY 가 아직 없습니다 (Render 환경변수에 넣고 다시 배포해 주세요).');
  }
  if (code === 404) {
    throw new Error('미닉스 워크스페이스에서 그 행사를 찾지 못했습니다 (행사 ID ' + promoId + ').');
  }
  if (code >= 400 || !body || !body.ok) {
    throw new Error('미닉스 워크스페이스 (HTTP ' + code + '): '
      + ((body && body.error) || text.slice(0, 300)));
  }
  return { ok: true, source: 'mediaPush', promoId: promoId, product: product,
    promo: body.promo || '', done: body.done || [], bad: body.bad || [], hand: body.hand || 0,
    setting: body.setting || '', manual: body.manual || 0 };
}

/* 미닉스 창구를 부르는 길 한 벌. 밀어넣기 · 빼기 · 믹스가 다 이 길을 쓴다 —
   오류 말이 한 벌이어야 무엇이 잘못됐는지 늘 같은 말로 알 수 있다.
   method 는 'get' 또는 'post', body 는 post 일 때만 쓴다. */
function myPagesCall_(method, path, body) {
  var options = {
    method: method,
    muteHttpExceptions: true,
    headers: { 'x-media-key': mediaPushKey_() }
  };
  if (method === 'post') {
    options.contentType = 'application/json; charset=utf-8';
    options.payload = JSON.stringify(body || {});
  }
  var answer = UrlFetchApp.fetch(myPagesUrl_() + path, options);
  var code = answer.getResponseCode();
  var text = answer.getContentText() || '';
  var got = null;
  try { got = JSON.parse(text); } catch (error) { got = null; }

  if (code === 401 && /not logged in/i.test(text)) {
    throw new Error('미닉스 워크스페이스가 로그인 검사에서 막았습니다 — 창구가 로그인 검사 뒤에 있는 옛 서버입니다 (미닉스 쪽 배포가 필요합니다).');
  }
  if (code === 401) {
    throw new Error('미닉스 워크스페이스가 열쇠를 거절했습니다 — 양쪽 MEDIA_PUSH_KEY 가 같은 값인지 확인해 주세요.');
  }
  if (code === 503) {
    throw new Error('미닉스 워크스페이스에 MEDIA_PUSH_KEY 가 아직 없습니다 (Render 환경변수에 넣고 다시 배포해 주세요).');
  }
  if (code === 404 && path.indexOf('/api/promo-list') !== 0) {
    throw new Error('미닉스 워크스페이스에서 그 행사를 찾지 못했습니다.');
  }
  if (code === 404) {
    throw new Error('미닉스 워크스페이스에 아직 그 창구가 없습니다 (미닉스 쪽 배포가 필요합니다).');
  }
  if (code >= 400 || !got || !got.ok) {
    throw new Error('미닉스 워크스페이스 (HTTP ' + code + '): '
      + ((got && got.error) || text.slice(0, 300)));
  }
  return got;
}

/* ── 매체믹스 (월별 예산 ↔ 미닉스) ──────────────────────────────

   믹스는 **한 자리에만** 담는다 — 미닉스의 ops.mixByProduct[제품].mixPlan.
   여기에 또 담으면 두 벌이 되어 곧 서로 어긋난다. 그래서 읽기도 쓰기도
   미닉스에 물어보고, 세일즈마케팅 시트에는 **행사 ID 와 제품**만 적어 둔다.

   행사 목록은 고르개에 쓴다. 자주 안 바뀌고 부를 때마다 행사를 전부 읽으므로
   5분 담아 둔다 (미닉스 쪽도 5분 캐시다). */
var MINIX_PROMOS_CACHE_SECONDS = 300;

function minixPromos_(payload) {
  var cache = CacheService.getScriptCache();
  var fresh = !!(payload && payload.refresh);
  if (!fresh) {
    var kept = cache.get('minixPromos');
    if (kept) {
      try { return { ok: true, promos: JSON.parse(kept), kept: true }; }
      catch (ignore) { /* 깨졌으면 다시 묻는다 */ }
    }
  }
  var got = myPagesCall_('get', '/api/promo-list');
  var promos = got.promos || [];
  try { cache.put('minixPromos', JSON.stringify(promos), MINIX_PROMOS_CACHE_SECONDS); }
  catch (ignore) { /* 너무 길면 못 담는다 — 그래도 돌려는 준다 */ }
  return { ok: true, promos: promos, kept: false };
}

/* 그 행사의 믹스를 읽는다. product 를 주면 그 제품 하나만.
   담아 두지 않는다 — 두 화면이 같은 값을 말해야 하므로 늘 지금 것을 읽는다. */
function minixMixGet_(payload) {
  var promoId = String((payload && payload.promoId) || '').trim();
  if (!promoId) throw new Error('행사 ID 가 비어 있습니다 (미닉스 행사를 고르면 채워집니다).');
  var product = String((payload && payload.product) || '').trim();
  var path = '/api/promos/' + encodeURIComponent(promoId) + '/media-mix'
    + (product ? '?product=' + encodeURIComponent(product) : '');
  var got = myPagesCall_('get', path);
  return { ok: true, promoId: promoId, promo: got.promo || '',
    products: got.products || [], mix: got.mix || {} };
}

/* 그 행사·그 제품의 믹스를 쓴다. 미닉스는 그 제품 칸만 겹쳐 쓴다. */
function minixMixPut_(payload) {
  var promoId = String((payload && payload.promoId) || '').trim();
  var product = String((payload && payload.product) || '').trim();
  if (!promoId) throw new Error('행사 ID 가 비어 있습니다 (미닉스 행사를 고르면 채워집니다).');
  if (!product) throw new Error('제품이 비어 있습니다.');
  if (!payload || !payload.plan) throw new Error('보낼 믹스가 비어 있습니다.');
  var got = myPagesCall_('post', '/api/promos/' + encodeURIComponent(promoId) + '/media-mix',
    { product: product, plan: payload.plan, by: String((payload && payload.by) || '') });
  return { ok: true, promoId: promoId, product: product, promo: got.promo || '' };
}

/* 짝을 풀 때 — 그 행사에 밀어넣었던 파일의 숫자를 미닉스에서 뺀다.
   payload: { promoId, product, files: ['파일명', …], by }
   미닉스는 그 파일이 넣은 줄만 빼고, 손으로 올린 파일은 건드리지 않는다. */
function mediaUnpush_(payload) {
  var promoId = String((payload && payload.promoId) || '').trim();
  var product = String((payload && payload.product) || '').trim();
  var files = ((payload && payload.files) || []).map(function (one) { return String(one || ''); })
    .filter(function (one) { return !!one; });
  if (!promoId) throw new Error('행사 ID 가 비어 있습니다.');
  if (!product) throw new Error('제품이 비어 있습니다.');
  // 파일 이름이 없어도 보낸다 — 미닉스가 밀어넣은 수기 매체는 이름 없이도 뺀다

  var url = myPagesUrl_() + '/api/promos/' + encodeURIComponent(promoId) + '/media-unpush';
  var answer = UrlFetchApp.fetch(url, {
    method: 'post',
    contentType: 'application/json; charset=utf-8',
    muteHttpExceptions: true,
    headers: { 'x-media-key': mediaPushKey_() },
    payload: JSON.stringify({ product: product, files: files, by: String((payload && payload.by) || '') })
  });
  var code = answer.getResponseCode();
  var text = answer.getContentText() || '';
  var body = null;
  try { body = JSON.parse(text); } catch (error) { body = null; }
  if (code === 404 && !body) {
    throw new Error('미닉스 워크스페이스에 빼기 창구가 아직 없습니다 (미닉스 쪽 배포가 필요합니다).');
  }
  if (code === 401) throw new Error('미닉스 워크스페이스가 열쇠를 거절했습니다.');
  if (code >= 400 || !body || !body.ok) {
    throw new Error('미닉스 워크스페이스 (HTTP ' + code + '): ' + ((body && body.error) || text.slice(0, 300)));
  }
  return { ok: true, source: 'mediaUnpush', promoId: promoId, product: product,
    removed: body.removed || 0, gone: !!body.gone, promo: body.promo || '' };
}

// 밀어넣기 연결 확인 — 시트 UTM 메뉴에서 부른다 (열쇠 · 주소가 제대로 들어갔는지)
function checkMediaPush() {
  var lines = [];
  try {
    var key = mediaPushKey_();
    lines.push('넣어 둔 값');
    lines.push('');
    lines.push('· MY_PAGES_URL : ' + myPagesUrl_());
    lines.push('· MEDIA_PUSH_KEY : ' + key.length + '자, ' + key.slice(0, 4) + '… 로 시작');
    lines.push('');
    /* 지문(SHA-256) — 열쇠를 되돌려 알 수 없는 값이라 남에게 보여도 된다.
       미닉스 Render 에 열쇠를 넣을 수 없을 때 이 지문을 미닉스 코드에 적어 두면 열린다. */
    var digest = Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, key, Utilities.Charset.UTF_8);
    var hex = digest.map(function (b) { return ('0' + (b & 255).toString(16)).slice(-2); }).join('');
    lines.push('· 지문 (SHA-256) : ' + hex);
    lines.push('');
    lines.push('미닉스 워크스페이스에 같은 열쇠가 있거나, 위 지문이 미닉스 코드에 적혀 있어야 합니다.');
  } catch (error) {
    lines.push('아직 쓸 수 없습니다.');
    lines.push('');
    lines.push(String(error && error.message ? error.message : error));
  }
  var message = lines.join(BR1);
  Logger.log(message);
  try { SpreadsheetApp.getUi().alert(message); } catch (ignore) { /* 로그로만 */ }
  return message;
}

// ── 메타 광고 성과 조회 (워크스페이스 '매체별 성과' 화면) ──────────────
// 액세스 토큰은 스크립트 속성 META_ACCESS_TOKEN 에 둔다. 브라우저로는 내려보내지 않는다.
//   Apps Script 편집기 → 프로젝트 설정(톱니) → 스크립트 속성 → META_ACCESS_TOKEN 추가
var GRAPH_URL = 'https://graph.facebook.com/v21.0';

// 결과로 세는 행동 (구매 · 장바구니 · 리드).
// 한 묶음에서는 먼저 잡히는 것 하나만 센다. omni_* 와 픽셀 이벤트가 겹쳐 두 번 세지 않게 한다.
var RESULT_GROUPS = [
  /* (12/15) 협력광고 계정은 이 목록을 catalog_segment_actions 에 대고 센다 (metaCounts_).
     구매는 **purchase** 를 맨 앞에 둔다 — 메타 관리자 화면에서
     보는 그 칸이다. 광고 게시물이 공유돼 일어난 구매까지 든다.
     omni_purchase 를 먼저 보면 그 몫이 빠져 화면보다 적게 나온다.
     purchaseValue_ 도 이 차례를 그대로 쓰므로 전환값(구매매출)도 같은 자리에서 온다. */
  { key: 'purchase', types: ['purchase', 'omni_purchase', 'offsite_conversion.fb_pixel_purchase', 'onsite_web_purchase'] },
  /* 장바구니도 구매와 같은 까닭으로 **'공유 항목이 포함된 장바구니 담기'(add_to_cart)** 를 맨 앞에 둔다.
     omni_add_to_cart 를 먼저 보면 공유된 게시물로 일어난 담기가 빠져 관리자 화면보다 적게 나왔다 (11/18). */
  { key: 'addToCart', types: ['add_to_cart', 'omni_add_to_cart', 'offsite_conversion.fb_pixel_add_to_cart'] },
  { key: 'lead', types: ['lead', 'offsite_conversion.fb_pixel_lead', 'onsite_conversion.lead_grouped'] },
  /* 커스텀 이벤트 (맞춤 이벤트). 광고세트가 promoted_object 의 custom_event_str 로
     최적화하는 캠페인들이 여기 걸린다 — lead_Alarm 계열이 그렇다. 이걸 안 세면
     그 캠페인은 리드가 0 으로 잡히고 결과가 구매+장바구니 합으로만 남는다.

     **메타 화면의 '결과' 와 딱 맞지는 않는다.** API 가 낱개로 주는 것은 계정에
     '맞춤 전환' 을 만들어 둔 것뿐이고(지금은 mini_restock_event 하나), 나머지는
     offsite_conversion.fb_pixel_custom 하나에 **그 줄의 커스텀 이벤트가 다 합쳐** 온다.
     이벤트마다 맞춤 전환을 만들어 두면 offsite_conversion.custom.<번호> 로 낱개가 와
     그때 정확히 맞출 수 있다. */
  { key: 'custom', types: ['offsite_conversion.fb_pixel_custom'] }
];

/* 결과는 **그 줄이 최적화하는 전환 하나**만 센다.
   구매 목표면 구매, 맞춤 이벤트 목표면 커스텀 — 장바구니 · 가입은 더하지 않는다.
   더해 두면 목표가 다른 줄끼리 CPA 를 견줄 수가 없다 (구매 캠페인은 장바구니가 얹혀
   싸 보이고, 알람 신청 캠페인은 구매가 0 이라 비싸 보인다).

   무엇으로 최적화하는지는 **광고세트**의 promoted_object 에 적혀 있다.
   custom_event_type 이 OTHER 면 맞춤 이벤트이고 그 이름은 custom_event_str 에 있다
   (lead_Alarm 계열이 그렇다). 캠페인 · 소재에는 그 칸이 없어 광고세트에서 물려받는다. */
var META_GOAL_SLOT = {
  PURCHASE: 'purchase',
  ADD_TO_CART: 'addToCart',
  LEAD: 'lead',
  COMPLETE_REGISTRATION: 'lead',
  OTHER: 'custom'
};

/* 못 읽으면 **구매**로 본다. 전환 목표가 아닌 줄(트래픽 · 도달 · 참여)도 여기로 온다 —
   그런 줄은 구매가 대개 0 이라 결과도 0 이 되는데, 그게 맞다. 결과는 목표를 센 값이고
   트래픽 캠페인의 목표는 클릭이지 전환이 아니다. */
function metaSlotOf_(promoted) {
  var type = String(((promoted || {}).custom_event_type) || '');
  return META_GOAL_SLOT[type] || 'purchase';
}

// 목표에 맞는 전환 하나를 결과로 다시 적는다
function metaPick_(entry, slot) {
  entry.slot = slot || entry.slot || 'purchase';
  entry.results = Number(entry[entry.slot] || 0);
  Object.keys(entry.windows || {}).forEach(function (w) {
    entry.windows[w].results = Number(entry.windows[w][entry.slot] || 0);
  });
  return entry;
}

// 조회 결과를 담아 두는 시간(초). 같은 계정 · 같은 기간을 다시 물으면 그 안에서는 메타를 부르지 않는다.
var META_CACHE_SECONDS = 300;

// 광고 계정 목록은 몇 달에 한 번 바뀐다. 10분만 담아 두면 그 10분마다 누군가
// 계정 목록 때문에 10~17초를 기다린다. 6시간 담아 둔다 —
// 계정을 새로 만든 날은 시트 메뉴의 '연결 확인' 이 이 값을 지우고 다시 읽는다.
var ACCOUNT_CACHE_SECONDS = 21600;

// 결과 옆에 따로 보여 줄 어트리뷰션 기간. 기본 결과(value)는 계정 설정을 그대로 쓴다.
// (조회 기준 7일 · 28일은 2026년 1월부터 값을 주지 않는다)
var META_WINDOWS = ['1d_click', '7d_click'];

// 앱이 action 을 담아 보내면 시트 적재 대신 이쪽으로 온다.
function handleAction_(payload) {
  try {
    // 메타 계정별 토큰을 고르려고 계정번호를 적어 둔다 (metaToken_)
    META_TOKEN_ACCOUNT = String((payload && payload.account) || '').replace(/^act_/, '').replace(/[^0-9]/g, '');
    if (payload.action === 'metaAccounts') return { ok: true, accounts: metaAccounts_() };
    if (payload.action === 'metaCampaigns') return metaCampaigns_(payload);
    if (payload.action === 'metaMake') return metaMake_(payload);
    if (payload.action === 'metaAd') return metaAd_(payload);
    if (payload.action === 'metaVideoStart') return metaVideoStart_(payload);
    if (payload.action === 'metaVideoChunk') return metaVideoChunk_(payload);
    if (payload.action === 'metaVideoFinish') return metaVideoFinish_(payload);
    if (payload.action === 'metaVideoReady') return metaVideoReady_(payload);
    if (payload.action === 'metaReport') return metaReport_(payload);
    if (payload.action === 'metaPeek') return metaPeek_(payload);
    if (payload.action === 'googleAccounts') return { ok: true, accounts: adsAccounts_() };
    if (payload.action === 'googleReport') return adsReport_(payload);
    if (payload.action === 'kakaoAccounts') return { ok: true, accounts: kakaoAccounts_() };
    if (payload.action === 'kakaoReport') return kakaoReport_(payload);
    if (payload.action === 'metaCreatives') return metaCreatives_(payload);
    if (payload.action === 'manyCreatives') return manyCreatives_(payload);
    if (payload.action === 'findCreatives') return findCreatives_(payload);
    if (payload.action === 'googleCreatives') return adsCreatives_(payload);
    if (payload.action === 'kakaoCreatives') return kakaoCreatives_(payload);
    if (payload.action === 'metaBreakdown') return metaBreakdown_(payload);
    if (payload.action === 'googleBreakdown') return adsBreakdown_(payload);
    if (payload.action === 'kakaoBreakdown') return kakaoBreakdown_(payload);
    if (payload.action === 'kakaoTree') return kakaoTree_(payload);
    if (payload.action === 'kakaoSpec') return kakaoSpec_(payload);
    if (payload.action === 'kakaoDefaults') return kakaoDefaults_(payload);
    if (payload.action === 'kakaoMake') return kakaoMake_(payload);
    if (payload.action === 'kakaoCreative') return kakaoCreative_(payload);
    // 네이버 GFA 는 공개 API 가 없어 PC 의 스크래퍼가 적재하고, 화면은 그 시트를 읽는다.
    if (payload.action === 'naverAccounts') return { ok: true, accounts: naverAccounts_() };
    if (payload.action === 'naverReport') return naverReport_(payload);
    if (payload.action === 'naverCreatives') return naverCreatives_(payload);
    if (payload.action === 'naverAppend') return naverAppend_(payload);
    // 적재가 멈췄는지만 가볍게 — 화면이 팝업을 띄울지 가리는 데 쓴다
    if (payload.action === 'naverFresh') return naverFresh_();
    // 시트에서 '지금 적재' 를 누르면 쪽지가 남고, PC 가 이 둘로 집어 가고 결과를 적는다
    if (payload.action === 'naverJobPeek') return naverJobPeek_();
    if (payload.action === 'naverJobDone') return naverJobDone_(payload);
    // GFA 소재 검수상태 — PC(gfa_inspect.py)가 한 시간마다 넘기면 지난번과 비교해 슬랙으로
    if (payload.action === 'gfaInspectPush') return gfaInspectPush_(payload);
    // 카카오 반려 알림 미리보기 — 웹에서는 dry 만 (시트 · 슬랙 안 건드림). 실제 확인은 트리거가 한다.
    if (payload.action === 'kakaoInspectDry') return kakaoInspectCore_(true);
    // 네이버 검색광고(브랜드검색) — GFA 와 달리 공개 API 가 있어 여기서 바로 부른다
    if (payload.action === 'naverSaAccounts') return { ok: true, accounts: naverSaAccounts_() };
    if (payload.action === 'naverSaReport') return naverSaReport_(payload);
    if (payload.action === 'naverSaCreatives') return naverSaCreatives_(payload);
    if (payload.action === 'naverSaCostGet') return naverSaCostGet_();
    if (payload.action === 'naverSaCostPut') return naverSaCostPut_(payload);
    if (payload.action === 'saPeek') return saPeek_(payload);
    if (payload.action === 'budgetFixedSpend') return budgetFixedSpend_(payload);
    // 페이지 결과 (Microsoft Clarity)
    if (payload.action === 'clarityReport') return clarityReport_(payload);
    if (payload.action === 'clarityPages') return clarityPages_(payload);
    if (payload.action === 'clarityPage') return clarityPage_(payload);
    if (payload.action === 'budgetGet') return budgetGet_(payload);
    if (payload.action === 'budgetTrend') return budgetTrend_(payload);
    if (payload.action === 'trendChannelPut') return trendChannelPut_(payload);
    if (payload.action === 'eventFilesGet') return eventFilesGet_(payload);
    if (payload.action === 'eventFilesPut') return eventFilesPut_(payload);
    if (payload.action === 'budgetPut') return budgetPut_(payload);
    if (payload.action === 'budgetDrop') return budgetDrop_(payload);
    if (payload.action === 'budgetTrash') return budgetTrashGet_(payload);
    if (payload.action === 'promoCalendar') return promoCalendar_(payload);
    if (payload.action === 'kolGet') return kolGet_();
    if (payload.action === 'kolPut') return kolPut_(payload);
    if (payload.action === 'kolDrop') return kolDrop_(payload);
    if (payload.action === 'weeksGet') return weeksGet_();
    if (payload.action === 'weeksPut') return weeksPut_(payload);
    if (payload.action === 'scheduleGet') return schedGet_();
    if (payload.action === 'schedulePut') return schedPut_(payload);
    if (payload.action === 'schedulePushMinix') return schedPushMinix_();
    if (payload.action === 'phaseGet') return phaseGet_();
    if (payload.action === 'phasePut') return phasePut_(payload);
    if (payload.action === 'weeklyGet') return weeklyGet_();
    if (payload.action === 'weeklyPut') return weeklyPut_(payload);
    if (payload.action === 'weeklyDrop') return weeklyDrop_(payload);
    if (payload.action === 'weeklyPartDrop') return weeklyPartDrop_(payload);
    if (payload.action === 'imageSave') return imageSave_(payload);
    if (payload.action === 'imageGet') return imageGet_(payload);
    if (payload.action === 'noteGet') return noteGet_();
    if (payload.action === 'notePut') return notePut_(payload);
    if (payload.action === 'utmWaitGet') return utmWaitGet_();
    if (payload.action === 'utmWaitPut') return utmWaitPut_(payload);
    if (payload.action === 'supplyGet') return supplyGet_();
    if (payload.action === 'supplyPut') return supplyPut_(payload);
    if (payload.action === 'configList') return configList_();
    if (payload.action === 'configAdd') return configAdd_(payload);
    if (payload.action === 'tndAppend') return tndAppend_(payload);
    if (payload.action === 'tndTop') return tndTop_(payload);
    if (payload.action === 'tndFilenames') return tndFilenames_(payload);
    if (payload.action === 'filenameRecent') return filenameRecent_(payload);
    if (payload.action === 'filenameSeq') return filenameSeq_();
    if (payload.action === 'partTabs') return partTabs_();
    if (payload.action === 'mediaPush') return mediaPush_(payload);
    if (payload.action === 'mediaUnpush') return mediaUnpush_(payload);
    if (payload.action === 'minixPromos') return minixPromos_(payload);
    if (payload.action === 'minixMixGet') return minixMixGet_(payload);
    if (payload.action === 'minixMixPut') return minixMixPut_(payload);
    // 카페24 — 아침에 쌓아 둔 카페24주문 탭을 읽어 상품별 주문 건수를 센다
    if (payload.action === 'cafe24Lookup') return cafe24Lookup_(payload);
    if (payload.action === 'cafe24CaAppend') return cafe24CaAppend_(payload);
    // 카페24 30일 적재가 멈췄는지만 가볍게 — naverFresh 처럼 화면이 팝업을 띄울지 가린다
    if (payload.action === 'cafe24Fresh') return cafe24Fresh_();
    // 개인프로젝트 · 이정민 — 비밀특가 광고세트 일별 추이 (메타 + 카페24)
    if (payload.action === 'secretTrack') return secretTrack_(payload);
    return { ok: false, error: '모르는 요청입니다: ' + payload.action };
  } catch (error) {
    return { ok: false, error: String(error && error.message ? error.message : error) };
  }
}

/* 계정별 토큰 — 스크립트 속성 META_ACCESS_TOKEN_<계정번호> 가 있으면 그 계정 요청만 그 토큰을 쓴다.
   CJ 처럼 남의 픽셀을 쓰는 계정은 시스템 사용자 「자동화」 토큰으로는 픽셀 권한이 없어 광고세트를
   못 만든다 (복사도 막힌다). 11/27 전처럼 그 픽셀 권한이 있는 사람에게서 나온 토큰을 그 계정에만 쓴다.
   handleAction_ 가 요청의 account 로 정해 둔다 (실행마다 새로 시작하므로 다른 요청에 새지 않는다). */
var META_TOKEN_ACCOUNT = '';
// 영상 올리기가 계정 토큰으로 막혀 다른 토큰(속성 이름)으로 올렸을 때 그 이름 (metaVideoStart_)
var META_TOKEN_OVERRIDE = '';

function metaToken_() {
  var props = PropertiesService.getScriptProperties();
  if (META_TOKEN_OVERRIDE) {
    var picked = cleanToken_(props.getProperty(META_TOKEN_OVERRIDE));
    if (picked) return picked;
  }
  if (META_TOKEN_ACCOUNT) {
    var own = cleanToken_(props.getProperty('META_ACCESS_TOKEN_' + META_TOKEN_ACCOUNT));
    if (own) return own;
  }
  var raw = props.getProperty('META_ACCESS_TOKEN');
  var token = cleanToken_(raw);
  if (!token) {
    throw new Error('META_ACCESS_TOKEN 스크립트 속성이 없습니다. '
      + 'Apps Script 편집기 → 프로젝트 설정 → 스크립트 속성에 토큰을 넣어 주세요.');
  }
  return token;
}

// 붙여넣기 사고를 걸러 낸다 — 줄바꿈 · 공백 · 따옴표 · 'META_ACCESS_TOKEN=' 까지 같이 붙은 경우.
// 토큰 자체에는 공백이 없다.
function cleanToken_(raw) {
  var token = String(raw === null || raw === undefined ? '' : raw).trim();
  var at = token.indexOf('META_ACCESS_TOKEN=');
  if (at >= 0) token = token.slice(at + 'META_ACCESS_TOKEN='.length);
  token = token.replace(/^\s*["']|["']\s*$/g, '');   // 앞뒤 따옴표
  return token.replace(/\s+/g, '');                  // 줄바꿈 · 공백
}

// 토큰을 드러내지 않고 모양만 알려 준다 (길이 · 앞 4글자)
function tokenShape_() {
  var token = cleanToken_(PropertiesService.getScriptProperties().getProperty('META_ACCESS_TOKEN'));
  if (!token) return '스크립트 속성이 비어 있습니다';
  return token.length + '자, ' + token.slice(0, 4) + '… 로 시작';
}

/* 지금 **스크립트 속성에 들어 있는** 토큰이 어떤 것인지 편집기에서 바로 본다.

   내 PC 의 env 파일과 스크립트 속성이 다를 수 있다. 실제로 광고를 만드는 건
   스크립트 속성 쪽이므로, 까닭을 따질 때는 이쪽을 봐야 한다.
   편집기에서 이 함수를 고르고 실행 → 실행 기록(로그)에 나온다.
   토큰 값은 찍지 않는다 — 길이와 앞 4글자뿐이다. */
function 메타토큰확인() {
  var out = ["토큰 모양 : " + tokenShape_()];
  var info = {};
  try {
    info = graph_('/debug_token', { input_token: metaToken_() }).data || {};
  } catch (error) {
    out.push('토큰을 물어보지 못했습니다 : ' + (error && error.message));
    Logger.log(out.join('\n'));
    return out.join('\n');
  }
  out.push('종류     : ' + (info.type || '(모름)'));
  out.push('앱       : ' + (info.app_id || '(모름)'));
  out.push('살아있나 : ' + (info.is_valid === false ? '아니요' : '예'));
  out.push('만료     : ' + (info.expires_at ? new Date(info.expires_at * 1000) : '없음'));
  out.push('권한     : ' + ((info.scopes || []).join(', ') || '(없음)'));
  if (String(info.type || '') === 'PAGE') {
    var who = info.profile_id || '';
    var name = '';
    try { name = String(graph_('/' + who, { fields: 'name' }).name || ''); } catch (ignore) { }
    out.push('');
    out.push('→ 이 토큰은 **페이지 토큰** 입니다 — 페이지 「' + (name || who) + '」(' + who + ') 로만 광고를 만들 수 있습니다.');
    out.push('   다른 페이지로 내보내려면 시스템 사용자 토큰으로 바꾸셔야 합니다.');
  } else {
    out.push('');
    out.push('→ 페이지 토큰이 아닙니다. 자산으로 받은 페이지라면 어느 쪽으로든 게시할 수 있습니다.');
  }
  Logger.log(out.join('\n'));
  return out.join('\n');
}

/* 토큰을 바꾼 뒤 **기억해 둔 옛 결과**를 지운다 (편집기에서 실행).
   옛 판(11/27-6 전)은 '이 토큰이 어느 페이지 것인가' 를 열쇠 하나(metaTokenPage)에
   6시간 담아 둬서, 토큰을 시스템 사용자 것으로 바꿔도 그동안 미닉스 페이지 토큰으로 보고 막았다.
   스크립트 캐시는 배포 판과 상관없이 한 벌이라, 여기서 지우면 돌고 있는 웹앱에도 바로 먹는다. */
function 메타캐시비우기() {
  var cache = CacheService.getScriptCache();
  cache.removeAll(['metaTokenPage', 'metaAccounts']);
  var line = '메타 토큰 기억을 지웠습니다 — 다시 세팅해 보세요.';
  Logger.log(line);
  return line;
}

// path 가 http 로 시작하면 (다음 쪽 주소) 그대로 부른다.
function graph_(path, params) {
  var url = path;
  if (path.indexOf('http') !== 0) {
    var query = ['access_token=' + encodeURIComponent(metaToken_())];
    Object.keys(params || {}).forEach(function (key) {
      var value = params[key];
      if (value === undefined || value === null || value === '') return;
      query.push(encodeURIComponent(key) + '=' + encodeURIComponent(value));
    });
    url = GRAPH_URL + path + '?' + query.join('&');
  }
  var response = UrlFetchApp.fetch(url, { muteHttpExceptions: true });
  var body = {};
  try { body = JSON.parse(response.getContentText() || '{}'); } catch (error) { body = {}; }
  if (body.error) {
    throw new Error('메타 API: ' + (body.error.error_user_msg || body.error.message || JSON.stringify(body.error)));
  }
  if (response.getResponseCode() >= 400) {
    throw new Error('메타 API 오류 (HTTP ' + response.getResponseCode() + ')');
  }
  return body;
}

function graphAll_(path, params, maxPages) {
  var rows = [];
  var body = graph_(path, params);
  var pages = 1;
  while (body && body.data) {
    rows = rows.concat(body.data);
    var next = body.paging && body.paging.next;
    if (!next || pages >= (maxPages || 5)) break;
    body = graph_(next, null);
    pages += 1;
  }
  return rows;
}

/* 여러 길을 **한꺼번에** 묻는다.
   UrlFetchApp 은 하나씩 부르면 그때마다 메타를 한 번 다녀온다. 소재별 결과는 광고 번호를
   50개씩 끊어 네댓 번, 미리보기까지 치면 열 번 가까이 다녀오는데 그 기다림이 그대로 쌓인다.
   fetchAll 은 한 번에 보내고 한 번에 받는다 (카카오 쪽 kakaoMany_ 와 같은 길이다).
   실패한 것은 조용히 빠진다 — 부르는 쪽에서 없으면 없는 대로 그린다. */
function graphMany_(jobs) {
  var out = {};
  if (!jobs || !jobs.length) return out;
  var token = metaToken_();
  for (var at = 0; at < jobs.length; at += 20) {
    var chunk = jobs.slice(at, at + 20);
    var answers = [];
    try {
      answers = UrlFetchApp.fetchAll(chunk.map(function (job) {
        var query = ['access_token=' + encodeURIComponent(token)];
        Object.keys(job.params || {}).forEach(function (key) {
          var value = job.params[key];
          if (value === undefined || value === null || value === '') return;
          query.push(encodeURIComponent(key) + '=' + encodeURIComponent(value));
        });
        return { url: GRAPH_URL + job.path + '?' + query.join('&'),
          method: 'get', muteHttpExceptions: true };
      }));
    } catch (error) {
      answers = [];   /* 이 묶음은 통째로 못 보냈다 */
    }
    chunk.forEach(function (job, i) {
      var response = answers[i];
      if (!response || response.getResponseCode() >= 400) return;
      var body = null;
      try { body = JSON.parse(response.getContentText() || 'null'); } catch (ignore) { body = null; }
      if (body && !body.error) out[job.key] = body;
    });
  }
  return out;
}

/* 번호 여러 개를 50개씩 끊어 묻고 한 덩이로 합친다.
   한꺼번에 보내기가 통째로 실패하면 예전처럼 하나씩 다녀온다 — 그래야 토큰 · 권한처럼
   진짜 막힌 까닭이 조용히 묻히지 않고 화면까지 올라간다. */
function graphIds_(ids, fields) {
  var jobs = [];
  for (var at = 0; at < ids.length; at += 50) {
    jobs.push({ key: 'k' + at, path: '/',
      params: { ids: ids.slice(at, at + 50).join(','), fields: fields } });
  }
  var out = {};
  if (!jobs.length) return out;
  var packs = graphMany_(jobs);
  var got = 0;
  Object.keys(packs).forEach(function (key) {
    got += 1;
    var body = packs[key];
    Object.keys(body).forEach(function (id) { out[id] = body[id]; });
  });
  if (got) return out;
  jobs.forEach(function (job) {
    var body = graph_('/', job.params);
    Object.keys(body).forEach(function (id) { out[id] = body[id]; });
  });
  return out;
}

// 계정 목록을 못 읽는 토큰일 때 쓰는 목록 (메타 광고 세팅 화면과 같은 8개).
// 페이지 토큰은 /me 가 페이지라 adaccounts 를 못 준다. 그때는 이 id 로 하나씩 물어본다.
// 스크립트 속성 META_AD_ACCOUNTS 에 쉼표로 적어 두면 그 목록이 우선한다.
var DEFAULT_AD_ACCOUNTS = [
  ['미닉스', 'act_370223898721955'], ['컬리', 'act_876846528408565'],
  ['CJ', 'act_1467742828251405'], ['오늘의집', 'act_1194498995371808'],
  ['네이버', 'act_1010891704382690'], ['쿠팡', 'act_1182774429560123'],
  ['무신사', 'act_996624009865646'], ['29cm', 'act_1019016880920556']
];

// 토큰으로 볼 수 있는 광고 계정 목록
function metaAccounts_() {
  var cache = CacheService.getScriptCache();
  var hit = cache.get('metaAccounts');
  if (hit) return JSON.parse(hit);

  var list = null;
  // 사용자 토큰이면 목록을 그대로 읽는다.
  try {
    list = graphAll_('/me/adaccounts', { fields: 'name,account_id,currency,account_status', limit: 100 }, 3)
      .map(function (row) {
        return {
          id: row.id,
          accountId: row.account_id || String(row.id || '').replace('act_', ''),
          name: row.name || row.id,
          currency: row.currency || 'KRW',
          disabled: Number(row.account_status) !== 1
        };
      });
  } catch (error) {
    list = null;   // 페이지 토큰 등 목록을 못 주는 토큰
  }

  if (!list || !list.length) {
    list = listedAccounts_();
  } else {
    /* /me/adaccounts 는 **토큰에 직접 붙은 계정만** 준다. 시스템 사용자 토큰이면
       비즈니스에서 그 사용자에게 할당한 계정뿐이라, 할당이 빠진 계정(29CM 이 그랬다)은
       목록에 아예 안 나와 매체별 성과에서 고를 수조차 없었다.
       그래서 정해 둔 계정 중 빠진 것은 하나씩 직접 물어 덧붙인다. 읽히면 그대로 쓰고,
       못 읽으면 '토큰 권한 없음' 으로 붙여 까닭을 보여 준다 (조용히 사라지지 않게). */
    var have = {};
    list.forEach(function (one) { have[String(one.id)] = true; });
    list = list.concat(listedAccounts_(have, true));
  }
  cache.put('metaAccounts', JSON.stringify(list), ACCOUNT_CACHE_SECONDS);
  return list;
}

// 정해 둔 id 로 계정을 물어본다. 볼 수 없는 계정은 건너뛴다.
// **한꺼번에 부른다.** 하나씩 차례로 부르면 계정 8개에 17초가 걸렸다.
// ids= 로 묶어 한 번에 물어보는 방법을 먼저 썼다가 되돌렸다 — 볼 수 없는 계정이 하나라도
// 섞이면 묶음이 통째로 빈 답을 주고, 그래서 계정 목록이 0개가 됐다.
// fetchAll 은 계정마다 따로 답을 주므로 하나가 막혀도 나머지는 그대로 온다.
// skip = 이미 목록에 있는 계정 (건너뛴다) · extra = 덧붙이는 길 — 하나도 못 읽어도 던지지 않고,
// 못 읽은 계정은 '토큰 권한 없음'(disabled) 으로 돌려준다 (다른 화면의 계정 순회에서는 빠진다)
function listedAccounts_(skip, extra) {
  var raw = PropertiesService.getScriptProperties().getProperty('META_AD_ACCOUNTS');
  var ids = raw ? String(raw).split(',') : DEFAULT_AD_ACCOUNTS.map(function (row) { return row[1]; });
  var names = {};
  DEFAULT_AD_ACCOUNTS.forEach(function (row) { names[row[1]] = row[0]; });

  var wanted = [];
  ids.forEach(function (value) {
    var id = String(value).trim();
    if (!id) return;
    if (id.indexOf('act_') !== 0) id = 'act_' + id;
    if (skip && skip[id]) return;
    if (wanted.indexOf(id) < 0) wanted.push(id);
  });
  if (!wanted.length) return [];

  var token = metaToken_();
  var requests = wanted.map(function (id) {
    return {
      url: GRAPH_URL + '/' + id + '?fields=name,currency,account_status'
        + '&access_token=' + encodeURIComponent(token),
      method: 'get',
      muteHttpExceptions: true
    };
  });

  var answers = [];
  try {
    answers = UrlFetchApp.fetchAll(requests);
  } catch (error) {
    answers = [];
  }

  var out = [];
  var trouble = '';
  wanted.forEach(function (id, i) {
    var response = answers[i];
    if (!response) return;
    var body = {};
    try { body = JSON.parse(response.getContentText() || '{}'); } catch (ignore) { body = {}; }
    if (response.getResponseCode() >= 400 || body.error) {
      // 볼 수 없는 계정. 무엇이 막혔는지는 하나만 적어 둔다 (전부 막혔을 때 알려 주려고)
      var why = (body.error && (body.error.message || body.error.type)) || ('HTTP ' + response.getResponseCode());
      if (!trouble) trouble = why;
      if (extra) {
        out.push({ id: id, accountId: id.replace('act_', ''),
          name: (names[id] || id) + ' (토큰 권한 없음)', currency: 'KRW', disabled: true, blocked: why });
      }
      return;
    }
    out.push({
      id: id,
      accountId: id.replace('act_', ''),
      name: body.name || names[id] || id,
      currency: body.currency || 'KRW',
      disabled: Number(body.account_status) !== 1
    });
  });

  // 하나도 못 읽었으면 토큰 · 권한 문제다. 이유를 그대로 올려 보낸다.
  if (!out.length && !extra) throw new Error('메타 광고 계정을 하나도 읽지 못했습니다' + (trouble ? ' — ' + trouble : ''));
  return out;
}

/* 켜져 있는 캠페인 목록 (메타 광고 세팅의 캠페인명 고르개가 쓴다) ──────────
   캠페인명을 손으로 적다 보면 이미 도는 캠페인과 한 글자가 달라 같은 캠페인이 하나 더 생긴다.
   그래서 계정에서 **지금 켜져 있는** 캠페인 이름을 그대로 가져와 고르게 한다.
   담아 두는 까닭: 목록은 자주 바뀌지 않는데 Apps Script 는 팀이 실행 줄 하나를 같이 쓴다.
   방금 만든 캠페인이 안 보이면 화면의 [다시 읽기] 가 refresh 로 담아 둔 것을 버린다. */
var META_CAMPAIGN_CACHE_SECONDS = 300;

function metaCampaigns_(payload) {
  var account = String(payload.account || '').trim();
  if (!account) throw new Error('광고 계정을 고르지 않았습니다.');
  if (account.indexOf('act_') !== 0) account = 'act_' + account;

  var cache = CacheService.getScriptCache();
  var key = 'metaCampaigns:' + account;
  if (!payload.refresh) {
    var hit = cache.get(key);
    if (hit) {
      try { return { ok: true, campaigns: JSON.parse(hit), cached: true }; } catch (ignore) { /* 담아 둔 값이 깨졌으면 다시 읽는다 */ }
    }
  }

  // status 가 ACTIVE 여도 캠페인 기간이 지났거나 계정이 막히면 돌지 않는다.
  // 그래서 status 가 아니라 effective_status(실제 상태)로 거른다.
  var rows = graphAll_('/' + account + '/campaigns', {
    fields: 'name,objective,status,effective_status,updated_time',
    effective_status: JSON.stringify(['ACTIVE']),
    limit: 200
  }, 5);

  var out = [];
  rows.forEach(function (row) {
    var name = String(row.name || '').trim();
    if (!name) return;
    out.push({
      id: row.id,
      name: name,
      objective: row.objective || '',
      updated: row.updated_time || ''
    });
  });

  // 최근에 손댄 것이 위로 온다 (대개 지금 쓰는 캠페인이다)
  out.sort(function (a, b) { return String(b.updated).localeCompare(String(a.updated)); });

  // 담아 두다 실패해도(캐시 한 칸은 100KB) 목록은 그대로 준다
  try { cache.put(key, JSON.stringify(out), META_CAMPAIGN_CACHE_SECONDS); } catch (ignore) { /* 너무 길면 담지 않는다 */ }
  return { ok: true, campaigns: out };
}

/* ── 메타 광고 만들기 ─────────────────────────────────────────────
   예전에는 화면이 PowerShell(.ps1) 을 만들어 주고 사람이 내려받아 돌렸다. 브라우저가
   NAS 를 마운트하지 못하고 토큰을 맡길 곳도 없어서였다. 이제 소재는 사람이 화면에
   끌어다 놓고(브라우저가 base64 로 실어 보낸다), 메타 API 는 여기서 부른다.
   카카오 광고 세팅과 같은 길이다 — 토큰은 스크립트 속성에만 있다.

   .ps1 이 하던 일을 그대로 옮겼다:
     metaMake_  캠페인 · 광고세트 조회/생성 (Step 5-0 · 5)
     metaAd_    소재 업로드 → 크리에이티브 → 광고 (Step 4 · 6)
   만든 것은 모두 **PAUSED** 다. Ads Manager 에서 보고 사람이 켠다.                  */

// 화면이 보낸 값이 이 목록에 있어야 받는다. 엉뚱한 값을 그대로 넘기면
// 메타가 알아듣기 어려운 오류를 돌려주고, 무엇이 틀렸는지 화면에서 알 수 없다.
var META_OBJECTIVES = ['OUTCOME_SALES', 'OUTCOME_TRAFFIC', 'OUTCOME_AWARENESS',
  'OUTCOME_ENGAGEMENT', 'OUTCOME_LEADS'];
var META_OPT_GOALS = ['OFFSITE_CONVERSIONS', 'LINK_CLICKS', 'REACH', 'IMPRESSIONS',
  'LANDING_PAGE_VIEWS', 'POST_ENGAGEMENT'];
var META_BILL_EVENTS = ['IMPRESSIONS', 'LINK_CLICKS', 'POST_ENGAGEMENT'];

/* 물려받은 promoted_object 에서 **베낄 자리만** 골라 담는다
   (모르는 자리가 생겨도 새어 나가지 않게 고르는 쪽으로 둔다).

   제품 세트(product_set_id)는 따로 다룬다 — keepSet 을 줄 때만 담는다.
   CJ 계정처럼 캠페인의 광고세트가 **모두** 제품 세트를 달고 있는 캠페인이 있다.
   그 캠페인에 제품 세트 없이 광고세트를 넣으면 메타가 '선택된 제품 세트가 유효하지
   않습니다' 로 되돌려준다 (보내지도 않은 제품 세트를 탓하는 말이라 헷갈린다).
   같은 캠페인 옆 광고세트의 제품 세트를 그대로 쓰면 들어간다 — 소재는 일반 이미지
   광고 그대로 된다 (9/30 CJ 행사 광고세트가 그렇게 만들어져 돌고 있다).
   반대로 제품 세트를 붙이면 막히는 캠페인도 있을 수 있어, 없는 쪽도 함께 써 본다. */
var META_PROMOTED_KEEP = ['pixel_id', 'custom_event_type', 'custom_event_str',
  'page_id', 'application_id', 'object_store_url', 'offline_conversion_data_set_id'];
function metaPromotedClean_(one, keepSet) {
  if (!one || typeof one !== 'object') return null;
  var out = {};
  var has = false;
  META_PROMOTED_KEEP.concat(keepSet ? ['product_set_id'] : []).forEach(function (key) {
    if (one[key] === undefined || one[key] === null || one[key] === '') return;
    out[key] = String(one[key]);
    has = true;
  });
  return has ? out : null;
}
// 제품 세트를 붙여도 · 떼어도 안 들어갈 때 멈추며 보여 줄 말
function metaCatalogStop_(campaignId) {
  return '이름이 같은 캠페인 ' + campaignId + ' 은 광고세트마다 제품 세트를 요구하는 캠페인인데, '
    + '옆 광고세트의 제품 세트로도 넣지 못했습니다 — '
    + '캠페인명을 다르게 적어 새 캠페인으로 만들어 주세요 (또는 Ads Manager 에서 직접 추가해 주세요).';
}
/* 메타 조회를 한도 초과(429 · code 4/17/32/613 · 'too many calls')면 잠깐 쉬고 다시 묻는다.
   예전에는 한 번 막히면 조용히 버려서, 물려받을 픽셀을 못 보고 빈 홍보 개체로 보냈다. */
function metaGraphRetry_(call) {
  var last = null;
  for (var at = 0; at < 3; at += 1) {
    try { return call(); } catch (error) {
      last = error;
      var text = String((error && error.message) || error);
      if (!/429|too many|limit|한도|요청 수|code (4|17|32|613)\b/i.test(text)) throw error;
      Utilities.sleep(2000 * (at + 1));
    }
  }
  throw last;
}

// 광고세트 만들기 코드의 판 — 고칠 때마다 올린다 (오류 문구에 찍혀 배포 여부를 알 수 있다)
var META_MAKE_BUILD = '12/24-1';

// 카탈로그 광고세트인가 (제품 세트 · 카탈로그 번호가 붙어 있으면)
function metaHasCatalog_(one) {
  return !!(one && typeof one === 'object' && (one.product_set_id || one.product_catalog_id));
}
var META_CTAS = ['SHOP_NOW', 'APPLY_NOW', 'LEARN_MORE', 'SIGN_UP', 'GET_OFFER',
  'ORDER_NOW', 'SUBSCRIBE', 'CONTACT_US'];

// 게시 주체(페이지 · 인스타 계정). 스크립트 속성에 적어 두면 그것을 쓰고,
// 없으면 그 계정이 이미 쓰고 있는 크리에이티브에서 찾아 온다 — 손으로 적을 것을 줄인다.
var META_IG_FALLBACK = '17841446818074113';   // @minix_official
var META_STORY_CACHE_SECONDS = 21600;         // 6시간

function metaOneOf_(value, list, what) {
  var picked = String(value || '').trim().toUpperCase();
  if (list.indexOf(picked) < 0) {
    throw new Error(what + ' 값이 올바르지 않습니다: ' + (value || '(비어 있음)'));
  }
  return picked;
}

function metaAccountId_(value) {
  var account = String(value || '').trim();
  if (!account) throw new Error('광고 계정을 고르지 않았습니다.');
  return account.indexOf('act_') === 0 ? account : 'act_' + account;
}

/* 'YYYY-MM-DDTHH:mm' 을 유닉스 초로. 광고 계정 시간대(한국)로 읽는다.
   읽지 못하면 **0 을 준다** (비어 있는 것과 같게 본다). 예전에는 던졌는데,
   그러면 날짜 하나 때문에 만들기가 통째로 멈춘다 — 종료일시는 없어도 되는 값이다.
   시작일시는 부르는 쪽에서 0 인지 따로 본다. */
function metaTime_(value) {
  var text = String(value || '').trim();
  if (!text) return 0;
  var found = text.match(/^(\d{4})-(\d{2})-(\d{2})[T ](\d{2}):(\d{2})/);
  if (!found) return 0;
  var when = new Date(found[1] + '-' + found[2] + '-' + found[3]
    + 'T' + found[4] + ':' + found[5] + ':00+09:00');
  var stamp = when.getTime();
  if (!stamp || isNaN(stamp)) return 0;
  return Math.floor(stamp / 1000);
}

// 폼(application/x-www-form-urlencoded)으로 보낸다. 빈 칸은 아예 보내지 않는다.
// 값은 **글자로 굳혀서** 보낸다. 숫자가 아닌 숫자(NaN · Infinity)가 섞이면
// 메타는 'Must be a unixtime…' 같은 말을 돌려주는데, 그것만 봐서는 어느 값이
// 어쩌다 그렇게 됐는지 알 수 없다. 그런 값은 여기서 아예 빼 버린다.
function graphPost_(path, params) {
  var payload = { access_token: metaToken_() };
  Object.keys(params || {}).forEach(function (key) {
    var value = params[key];
    if (value === undefined || value === null || value === '') return;
    if (typeof value === 'number' && !isFinite(value)) return;
    var text = String(value);
    if (text === 'NaN' || text === 'Infinity' || text === '-Infinity' || text === 'undefined') return;
    payload[key] = text;
  });
  var response = UrlFetchApp.fetch(GRAPH_URL + path, {
    method: 'post', payload: payload, muteHttpExceptions: true
  });
  return metaAnswer_(response, 'POST ' + path);
}

function metaAnswer_(response, where) {
  var text = response.getContentText() || '';
  var body = {};
  try { body = JSON.parse(text || '{}'); } catch (error) { body = {}; }
  var code = response.getResponseCode();
  if (body.error) {
    var reason = body.error.error_user_msg || body.error.message || JSON.stringify(body.error);
    /* 메타의 error_user_msg 는 「문제가 발생했습니다. 나중에 다시 시도하세요」 처럼
       아무것도 안 알려 줄 때가 있다. 그럴 때 속의 말과 번호를 함께 적어 둔다 —
       그 번호(code/subcode)가 찾아볼 수 있는 유일한 끈이다. */
    if (body.error.error_user_msg && body.error.message
      && body.error.message !== body.error.error_user_msg) {
      reason += ' [' + body.error.message
        + ' · code ' + (body.error.code === undefined ? '-' : body.error.code)
        + ' · subcode ' + (body.error.error_subcode || '-') + ']';
    }
    // 토큰에 만들기 권한이 없을 때가 가장 흔하다. 무엇을 하면 되는지 함께 적는다.
    if (/permission|ads_management|OAuth/i.test(reason)) {
      reason += ' — 광고를 만들려면 토큰에 ads_management 권한이 있어야 합니다 '
        + '(지금 토큰은 읽기만 되는 것일 수 있습니다).';
    }
    throw new Error('메타 API ' + where + ': ' + reason);
  }
  if (code >= 400) throw new Error('메타 API ' + where + ' (HTTP ' + code + '): ' + text.slice(0, 300));
  return body;
}

/* 이 토큰으로 그 페이지로 게시할 수 있나.

   지금 쓰는 토큰이 **페이지 토큰**이면 제 페이지로만 게시할 수 있다. 다른 페이지를
   고르면 메타는 크리에이티브를 안 만들어 주는데, 돌려주는 말이
   「문제가 발생했습니다. 나중에 다시 시도하세요」 뿐이라 까닭을 알 수가 없다
   (2026-11-19 에 소재 다섯이 모두 이 말로 실패했다 — 고른 페이지가 가사노동해방소였고
    토큰은 미닉스 페이지의 것이었다).

   그래서 **묻기 전에** 가른다. 토큰이 사용자 · 시스템 사용자 것이면 여러 페이지를
   다룰 수 있으므로 그냥 보낸다 — 막아야 할 것은 페이지 토큰일 때 하나뿐이다. */
function metaPageAllowed_(pageId) {
  var mine = metaTokenPage_();
  if (!mine.id || String(mine.id) === String(pageId)) return;
  throw new Error('이 토큰으로는 그 페이지로 광고를 만들 수 없습니다. '
    + '지금 토큰은 페이지 「' + (mine.name || mine.id) + '」(' + mine.id + ') 의 것인데, '
    + '화면에서 고른 게시 주체는 ' + pageId + ' 입니다. '
    + '— 그 페이지로 그대로 내보내려면 화면에서 대표 계정을 「' + (mine.name || mine.id) + '」 로 바꾸시고, '
    + '두 페이지를 다 쓰시려면 스크립트 속성 META_ACCESS_TOKEN 을 '
    + '두 페이지가 다 들어 있는 **시스템 사용자 토큰**(ads_management)으로 바꿔 주세요.');
}

/* 토큰이 어느 페이지 것인가. 페이지 토큰이 아니면 빈 값을 돌려준다.
   소재마다 물으면 왕복이 늘어나니 잠깐 담아 둔다. */
function metaTokenPage_() {
  var cache = CacheService.getScriptCache();
  /* 담아 두는 열쇠에 **토큰 지문**을 넣는다. 예전에는 열쇠가 하나라 토큰을 시스템 사용자
     토큰으로 바꿔도 6시간 동안 옛 결과(미닉스 페이지 토큰)를 믿고 다른 페이지를 막았다. */
  var digest = Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, String(metaToken_()));
  var mark = digest.slice(0, 8).map(function (b) { return ((b + 256) % 256).toString(16); }).join('');
  var cacheKey = 'metaTokenPage:' + mark;
  var kept = cache.get(cacheKey);
  if (kept) { try { return JSON.parse(kept); } catch (ignore) { /* 깨졌으면 다시 */ } }
  var out = { id: '', name: '' };
  try {
    var info = (graph_('/debug_token', { input_token: metaToken_() }).data) || {};
    if (String(info.type || '') === 'PAGE' && info.profile_id) {
      out.id = String(info.profile_id);
      try { out.name = String(graph_('/' + out.id, { fields: 'name' }).name || ''); }
      catch (ignore) { /* 이름은 없어도 된다 */ }
    }
  } catch (error) { return out; }   // 못 물어보면 막지 않는다 (되던 일을 막는 쪽이 더 나쁘다)
  try { cache.put(cacheKey, JSON.stringify(out), META_STORY_CACHE_SECONDS); }
  catch (ignore) { /* 거들기다 */ }
  return out;
}

/* 게시 주체를 찾는다.
   스크립트 속성 META_PAGE_ID · META_IG_USER_ID 가 있으면 그것을 쓴다.
   없으면 계정이 이미 만들어 둔 크리에이티브에서 page_id · instagram_user_id 를 꺼낸다 —
   지금 쓰고 있는 페이지라 가장 틀릴 일이 없다. */
function metaStory_(account, payload) {
  /* 화면에서 대표 계정(페이지 · 인스타)을 골라 보냈으면 그것을 쓴다.
     옛 화면은 안 보내므로 아래 길(스크립트 속성 → 토큰 → 기존 소재)로 찾는다. */
  var chosenPage = String((payload && payload.pageId) || '').replace(/[^0-9]/g, '');
  if (chosenPage) {
    metaPageAllowed_(chosenPage);
    var chosenIg = String((payload && payload.igId) || '').replace(/[^0-9]/g, '');
    return { pageId: chosenPage, igId: chosenIg, from: '화면에서 고른 대표 계정' };
  }
  var store = PropertiesService.getScriptProperties();
  var page = cleanToken_(store.getProperty('META_PAGE_ID'));
  var insta = cleanToken_(store.getProperty('META_IG_USER_ID'));
  if (page) return { pageId: page, igId: insta || META_IG_FALLBACK, from: '스크립트 속성' };

  var cache = CacheService.getScriptCache();
  var key = 'metaStory:' + account;
  var hit = cache.get(key);
  if (hit) {
    try {
      var kept = JSON.parse(hit);
      if (kept && kept.pageId) return kept;
    } catch (ignore) { /* 깨졌으면 다시 찾는다 */ }
  }

  var found = { pageId: '', igId: insta || META_IG_FALLBACK, from: '' };

  /* ① 토큰 자신에게 물어본다.
     지금 쓰는 토큰은 **페이지 토큰**이다 — 그러면 토큰이 곧 그 페이지의 것이라
     따로 적어 둘 필요가 없다. debug_token 이 type: PAGE · profile_id 로 알려 준다.
     사용자 토큰이면 type 이 USER 라 여기서 걸러지고 아래로 내려간다. */
  try {
    var token = metaToken_();
    var body = graph_('/debug_token', { input_token: token });
    var info = body.data || {};
    if (String(info.type || '') === 'PAGE' && info.profile_id) {
      found.pageId = String(info.profile_id);
      found.from = '토큰(페이지 토큰)';
    }
  } catch (error) { /* 못 물어보면 아래 길로 간다 */ }

  // ② 계정이 이미 만들어 둔 크리에이티브에서 꺼낸다 (사용자 토큰일 때의 길)
  if (!found.pageId) {
    try {
      var rows = graphAll_('/' + account + '/adcreatives',
        { fields: 'object_story_spec{page_id,instagram_user_id}', limit: 25 }, 1);
      for (var i = 0; i < rows.length && !found.pageId; i += 1) {
        var spec = (rows[i] || {}).object_story_spec || {};
        if (spec.page_id) { found.pageId = String(spec.page_id); found.from = '계정의 기존 소재'; }
        if (!insta && spec.instagram_user_id) found.igId = String(spec.instagram_user_id);
      }
    } catch (error) { /* 못 읽으면 아래에서 알려 준다 */ }
  }

  if (!found.pageId) {
    throw new Error('광고를 게시할 페이지(page_id)를 찾지 못했습니다. '
      + 'Apps Script 편집기 → 프로젝트 설정 → 스크립트 속성에 META_PAGE_ID 를 넣어 주세요 '
      + '(공유 폴더 .env 의 META_PAGE_ID 와 같은 값입니다).');
  }
  try { cache.put(key, JSON.stringify(found), META_STORY_CACHE_SECONDS); } catch (ignore) { /* 거들기다 */ }
  return found;
}

/* 캠페인 · 광고세트를 찾거나 만든다.
   **이름이 같으면 이미 있는 것을 쓴다** — 두 번 눌러도 캠페인이 겹치지 않게.
   새 광고세트는 같은 캠페인의 기존 광고세트에서 promoted_object(픽셀 · 전환 이벤트)와
   최적화 · 과금 기준을 물려받는다. 물려받을 것이 없으면 계정의 픽셀을 찾아 붙인다. */
function metaMake_(payload) {
  var account = metaAccountId_(payload.account);
  var campaignName = String(payload.campaignName || '').trim();
  var adsetName = String(payload.adsetName || '').trim();
  if (!campaignName) throw new Error('캠페인명이 비어 있습니다.');
  if (!adsetName) throw new Error('광고그룹명이 비어 있습니다.');

  var objective = metaOneOf_(payload.objective, META_OBJECTIVES, '캠페인 목적');
  var optGoal = metaOneOf_(payload.optGoal, META_OPT_GOALS, '최적화 기준');
  var billEvent = metaOneOf_(payload.billEvent, META_BILL_EVENTS, '과금 기준');
  var budgetType = String(payload.budgetType || 'daily') === 'lifetime' ? 'lifetime' : 'daily';
  var budget = Math.round(Number(payload.budget) || 0);
  if (budget <= 0) throw new Error('예산이 0원입니다.');

  var start = metaTime_(payload.startAt);
  if (!(start > 0)) throw new Error('시작일시를 읽지 못했습니다: ' + JSON.stringify(String(payload.startAt || '')));
  var end = metaTime_(payload.endAt);
  // 적어 두었는데 못 읽었으면 조용히 버리지 않는다 — 무엇이 들어왔는지 그대로 알려 준다
  if (String(payload.endAt === undefined || payload.endAt === null ? '' : payload.endAt).trim() && !(end > 0)) {
    throw new Error('종료일시를 읽지 못했습니다: ' + JSON.stringify(String(payload.endAt)));
  }
  if (budgetType === 'lifetime' && !(end > 0)) throw new Error('총예산을 쓰려면 종료일시가 있어야 합니다.');
  if (end > 0 && end <= start) throw new Error('종료일시가 시작일시보다 빠르거나 같습니다.');

  // 맨 첫 줄에 서버 판을 적는다 — 진행 상자만 보고도 웹앱이 새 버전으로 배포됐는지 알 수 있게
  var log = ['서버 판 ' + META_MAKE_BUILD];

  /* 게시 주체(대표 계정)를 **무엇이든 만들기 전에** 가린다.
     예전에는 캠페인 · 광고세트를 다 만든 뒤에 물어서, 토큰이 그 페이지를 못 쓰면
     (미닉스 페이지 토큰으로 가사노동해방소를 고른 때) 빈 캠페인 · 광고세트만 남기고 멈췄다. */
  var story = metaStory_(account, payload);

  // ① 캠페인 — 이름이 같은 것이 있으면 그것을 쓴다
  var campaignId = '';
  var campaignCatalog = false;
  /* promoted_object 를 못 읽는 계정이 있어도 **이름 찾기까지 같이 넘어가면 안 된다** —
     그러면 이미 있는 캠페인을 못 보고 같은 이름으로 하나 더 만들게 된다.
     그래서 자리를 못 읽으면 이름만 다시 읽는다. */
  var already = [];
  try {
    already = graphAll_('/' + account + '/campaigns',
      { fields: 'id,name,promoted_object', limit: 200 }, 3);
  } catch (error) {
    try { already = graphAll_('/' + account + '/campaigns', { fields: 'id,name', limit: 200 }, 3); }
    catch (again) { already = []; }   /* 그래도 못 읽으면 새로 만든다 */
  }
  for (var i = 0; i < already.length && !campaignId; i += 1) {
    if (String(already[i].name || '') !== campaignName) continue;
    campaignId = String(already[i].id);
    campaignCatalog = metaHasCatalog_(already[i].promoted_object);
  }
  /* 캠페인에 카탈로그가 걸려 있어도 여기서 멈추지 않는다 — 옆 광고세트의 제품 세트를
     물려받아 넣어 본다. 그래도 안 되면 아래에서 까닭을 말하고 멈춘다. */

  /* 이미 있는 캠페인이 **캠페인 예산(CBO)** 이면 광고세트에 예산을 넣으면 안 된다 —
     메타가 '광고 세트 예산 또는 캠페인 예산만 설정할 수 있습니다' 로 되돌려준다. */
  var campaignBudget = '';
  /* 이미 있는 캠페인이면 **그 캠페인의 목적**을 쓴다 — 화면에서 고른 목적과 다를 수 있다.
     판매(OUTCOME_SALES) 캠페인은 최적화가 무엇이든 광고세트에 픽셀(홍보 개체)을 요구한다. */
  var campaignObjective = objective;
  if (campaignId) {
    try {
      var cb = metaGraphRetry_(function () {
        return graph_('/' + campaignId, { fields: 'daily_budget,lifetime_budget,objective' });
      });
      if (Number(cb.daily_budget) > 0) campaignBudget = '일예산 ' + cb.daily_budget + '원';
      else if (Number(cb.lifetime_budget) > 0) campaignBudget = '총예산 ' + cb.lifetime_budget + '원';
      if (cb.objective) campaignObjective = String(cb.objective);
    } catch (error) { /* 못 읽으면 아래에서 메타 답을 보고 한 번 더 해 본다 */ }
  }

  if (campaignId) {
    log.push('캠페인은 이미 있는 것을 씁니다 (' + campaignId + ')'
      + (campaignCatalog ? ' — 카탈로그가 걸린 캠페인입니다' : '')
      + (campaignBudget ? ' — 캠페인 예산(' + campaignBudget + ')이라 광고세트 예산은 넣지 않습니다' : ''));
  } else {
    var made = graphPost_('/' + account + '/campaigns', {
      name: campaignName, objective: objective, status: 'PAUSED',
      special_ad_categories: JSON.stringify([]),
      is_adset_budget_sharing_enabled: 'false'
    });
    campaignId = String(made.id || '');
    if (!campaignId) throw new Error('캠페인을 만들었는데 번호를 못 받았습니다.');
    log.push('캠페인을 만들었습니다 (' + campaignId + ' · ' + objective + ')');
  }

  // ② 광고세트 — 이름이 같은 것이 있으면 그것을 쓴다
  var adsetId = '';
  try {
    var groups = graphAll_('/' + campaignId + '/adsets', { fields: 'id,name', limit: 200 }, 3);
    for (var k = 0; k < groups.length && !adsetId; k += 1) {
      if (String(groups[k].name || '') === adsetName) adsetId = String(groups[k].id);
    }
  } catch (error) { /* 못 읽으면 새로 만든다 */ }

  if (adsetId) {
    log.push('광고세트는 이미 있는 것을 씁니다 (' + adsetId + ')');
  } else {
    var promoted = '';
    var productSet = '';   // 같은 캠페인 광고세트가 쓰는 제품 세트
    var sawCatalog = false;
    var sawPlain = false;  // 제품 세트 없는 광고세트가 하나라도 있나
    var siblingId = '';    // 막히면 통째로 복사할 옆 광고세트
    var siblingBest = -1;
    try {
      /* 하나만 보지 않는다 — 먼저 잡히는 광고세트에 픽셀이 없을 수 있다.
         여럿을 보고 **픽셀이 붙은 광고세트**를 고른다. */
      var sample = metaGraphRetry_(function () {
        return graphAll_('/' + campaignId + '/adsets',
          { fields: 'id,promoted_object,optimization_goal,billing_event', limit: 25 }, 1);
      });
      var pick = null;
      for (var s = 0; s < sample.length; s += 1) {
        var raw = sample[s].promoted_object || {};
        /* 통째로 복사할 옆 광고세트 — 계정을 가리지 않는다 (CJ · 29CM · 컬리 · 오늘의집 …).
           점수가 높은 것을 고른다: 픽셀+제품 세트 3 · 픽셀 2 · 제품 세트 1 · 아무것도 없음 0 */
        var siblingRank = (raw.pixel_id ? 2 : 0) + (raw.product_set_id ? 1 : 0);
        if (sample[s].id && (!siblingId || siblingRank > siblingBest)) {
          siblingId = String(sample[s].id);
          siblingBest = siblingRank;
        }
        if (metaHasCatalog_(raw)) sawCatalog = true;
        else sawPlain = true;
        if (!productSet && raw.product_set_id) productSet = String(raw.product_set_id);
        var clean = metaPromotedClean_(raw);
        if (clean && clean.pixel_id && !(pick && pick.promoted && pick.promoted.pixel_id)) {
          pick = { row: sample[s], promoted: clean };
        }
        if (!pick) pick = { row: sample[s], promoted: clean };
      }
      if (pick) {
        if (pick.promoted) promoted = JSON.stringify(pick.promoted);
        if (pick.row.optimization_goal) optGoal = pick.row.optimization_goal;
        if (pick.row.billing_event) billEvent = pick.row.billing_event;
        log.push('기존 광고세트 설정을 물려받았습니다 (최적화 ' + optGoal
          + ' · 픽셀 ' + (promoted ? '있음' : '없음') + ')');
      }
    } catch (error) { /* 물려받을 것이 없으면 아래에서 픽셀을 찾는다 */ }

    /* 붙여 볼 promoted_object 를 **여러 개** 모은다.
       광고계정마다 쓸 수 있는 픽셀이 다르고, 목록에 보인다고 다 쓸 수 있는 것도 아니다 —
       제휴사 계정에 남의 픽셀이 섞여 있으면 메타가 '픽셀 ID가 유효하지 않거나 픽셀 ID를
       사용할 권한이 없습니다' 로 되돌려준다. 그래서 하나만 보고 포기하지 않는다.
       차례는 ① 물려받은 것 ② 계정에 붙어 있는 픽셀들.
       옆 광고세트가 제품 세트를 쓰면 픽셀마다 **제품 세트를 붙인 것**도 함께 써 본다.
       옆이 모두 제품 세트를 쓰면 붙인 쪽을 먼저, 섞여 있으면 뗀 쪽을 먼저 보낸다. */
    var bases = [];
    var pixelName = {};
    var pixelMiss = [];   // 픽셀을 못 찾은 까닭 (멈출 때 함께 알려 준다)
    if (promoted) bases.push(JSON.parse(promoted));
    /* 판매 캠페인이면 최적화가 전환이 아니어도 픽셀을 붙여야 한다
       ('광고 세트의 홍보 개체를 선택하세요' · subcode 1815430). */
    /* CJ 처럼 옆 광고세트가 **제품 세트만** 달고 픽셀은 안 보이는 카탈로그 캠페인
       (목적 PRODUCT_CATALOG_SALES · 최적화 VALUE 등)도 픽셀을 함께 보내야 들어간다 —
       픽셀 없이 제품 세트만 보내면 '홍보 개체 ID 일부가 개체와 맞지 않습니다'
       (subcode 1885015) 로 되돌려준다. 그래서 이런 때도 픽셀을 찾아 붙여 본다. */
    var needPixel = optGoal === 'OFFSITE_CONVERSIONS' || optGoal === 'VALUE'
      || /SALES|CONVERSIONS/.test(campaignObjective)
      || !!productSet || sawCatalog;
    if (needPixel) {
      var want = bases[0] || {};
      var addPixel = function (id, name) {
        id = String(id || '');
        if (!id) return;
        if (name && !pixelName[id]) pixelName[id] = String(name);
        var mine = { pixel_id: id, custom_event_type: want.custom_event_type || 'PURCHASE' };
        if (want.custom_event_str) mine.custom_event_str = want.custom_event_str;
        bases.push(mine);
      };
      // 손으로 적어 둔 픽셀(스크립트 속성 META_PIXEL_<계정번호>)이 있으면 그것도 써 본다
      var fixedPixel = String(PropertiesService.getScriptProperties()
        .getProperty('META_PIXEL_' + account.replace(/^act_/, '')) || '').trim();
      if (/^\d+$/.test(fixedPixel)) addPixel(fixedPixel, '스크립트 속성');
      try {
        var pixels = metaGraphRetry_(function () {
          return graphAll_('/' + account + '/adspixels', { fields: 'id,name', limit: 10 }, 1);
        });
        pixels.forEach(function (one) { if (one && one.id) addPixel(one.id, one.name); });
        if (!pixels.length) pixelMiss.push('계정에 연결된 픽셀 목록이 비어 있음');
      } catch (error) {
        pixelMiss.push('픽셀 목록을 못 읽음 (' + String((error && error.message) || error) + ')');
      }
      /* 계정 픽셀 목록에 안 보여도(비즈니스에서 공유받은 픽셀 등) 다른 캠페인 광고세트가
         쓰고 있는 픽셀은 쓸 수 있다 — 계정 전체 광고세트에서 픽셀을 모은다. */
      if (!bases.some(function (one) { return one && one.pixel_id; })) {
        try {
          var seen = {};
          metaGraphRetry_(function () {
            return graphAll_('/' + account + '/adsets', { fields: 'promoted_object', limit: 100 }, 2);
          }).forEach(function (one) {
            var raw = (one && one.promoted_object) || {};
            /* 29cm 처럼 공유받은 픽셀은 **제품 세트와 함께여야** 받아 준다 (픽셀만 보내면
               '픽셀 ID를 사용할 권한이 없습니다'). 그래서 제품 세트도 같이 물려받는다. */
            if (!productSet && raw.pixel_id && raw.product_set_id) productSet = String(raw.product_set_id);
            if (!raw.pixel_id || seen[raw.pixel_id]) return;
            seen[raw.pixel_id] = true;
            if (!bases.length) want = metaPromotedClean_(raw) || {};
            addPixel(raw.pixel_id, '');
          });
          if (!Object.keys(seen).length) pixelMiss.push('계정의 다른 광고세트에도 픽셀이 없음');
        } catch (error) {
          pixelMiss.push('계정 광고세트를 못 읽음 (' + String((error && error.message) || error) + ')');
        }
      }
    }
    var setFirst = !!productSet && !sawPlain;
    var tries = [];
    var addTry = function (one) {
      var text = one ? JSON.stringify(one) : '';
      if (tries.indexOf(text) < 0) tries.push(text);
    };
    var withSet = function (one) {
      var copy = {};
      Object.keys(one || {}).forEach(function (key) { copy[key] = one[key]; });
      copy.product_set_id = productSet;
      return copy;
    };
    if (productSet && !bases.length) bases.push(null);   // 픽셀이 없어도 제품 세트만은 써 본다
    bases.forEach(function (one) {
      if (!productSet) { addTry(one); return; }
      if (setFirst) { addTry(withSet(one)); if (one) addTry(one); }
      else { if (one) addTry(one); addTry(withSet(one)); }
    });
    if (!tries.length) tries.push('');   // 전환 목표가 아니면 붙일 것이 없다

    // 어느 픽셀 · 제품 세트를 썼는지 사람이 알아볼 수 있게 이름을 함께 적는다
    var pixelOf = function (text) {
      if (!text) return '(없음)';
      var one = {};
      try { one = JSON.parse(text); } catch (ignore) { one = {}; }
      var set = one.product_set_id ? ' +제품세트 ' + one.product_set_id : '';
      if (!one.pixel_id) return '(픽셀 없음)' + set;
      var name = pixelName[String(one.pixel_id)] || '';
      return one.pixel_id + (name ? ' ' + name : '') + set;
    };

    var targeting = {
      geo_locations: { countries: ['KR'] },
      age_min: Math.max(Number(payload.ageMin) || 0, 13),
      age_max: Math.min(Number(payload.ageMax) || 65, 65),
      targeting_automation: { advantage_audience: 0 }
    };
    var gender = String(payload.gender || '전체');
    if (gender === '여성') targeting.genders = [2];
    else if (gender === '남성') targeting.genders = [1];

    var params = {
      name: adsetName, campaign_id: campaignId,
      optimization_goal: optGoal, billing_event: billEvent,
      bid_strategy: 'LOWEST_COST_WITHOUT_CAP',
      targeting: JSON.stringify(targeting), status: 'PAUSED',
      promoted_object: tries[0]   // 아래 고리에서 차례로 바꿔 넣는다
    };
    // 시각은 **0보다 큰 수일 때만** 넣는다. 숫자가 아닌 값이 새어 나가지 않게
    // 글자로 굳혀서 넣는다 (메타는 유닉스 초를 받는다).
    if (start > 0) params.start_time = String(start);
    if (end > 0) params.end_time = String(end);
    /* 기여 설정 — 클릭 후 7일 · 조회 후 1일 · 참여한 조회 후 1일 (기존 29cm 광고세트와 같은 값).
       전환 최적화에서만 이 조합을 받아 준다. 링크클릭 등은 메타가 '클릭 1일'만 허용해
       '조회 기여 기간 오류'(subcode 1885501)로 돌려주므로 넣지 않는다. */
    // 모든 계정 공통 (12/10 요청). 전환값(VALUE) 최적화도 같은 조합을 받는다.
    var attribution = '';
    if (optGoal === 'OFFSITE_CONVERSIONS' || optGoal === 'VALUE') {
      attribution = JSON.stringify([
        { event_type: 'CLICK_THROUGH', window_days: 7 },
        { event_type: 'VIEW_THROUGH', window_days: 1 },
        { event_type: 'ENGAGED_VIDEO_VIEW', window_days: 1 }
      ]);
      params.attribution_spec = attribution;
    }
    var budgetKey = budgetType === 'lifetime' ? 'lifetime_budget' : 'daily_budget';
    // 캠페인 예산이면 예산과 입찰 전략은 캠페인 것을 따른다
    if (campaignBudget) delete params.bid_strategy;
    else params[budgetKey] = budget;

    /* 픽셀 · 제품 세트 때문에 막히면 **다음 후보로 다시 해 본다.**
       실패한 POST 는 아무것도 만들지 않으므로 다시 보내도 광고세트가 겹치지 않는다.
       그 밖의 까닭이면 더 볼 것이 없으니 그 자리에서 멈춘다. */
    var group = null;
    var trouble = '';
    var usedPixel = '';
    var tried = 0;   // 실제로 보내 본 수 (안 써 본 픽셀까지 적어 주면 헷갈린다)
    var whyEach = [];   // 후보마다 메타가 돌려준 말 (마지막 것만 보면 원인을 못 가린다)
    for (var t = 0; t < tries.length && !group; t += 1) {
      params.promoted_object = tries[t];
      tried += 1;
      try {
        group = graphPost_('/' + account + '/adsets', params);
        usedPixel = tries[t];
      } catch (error) {
        trouble = String((error && error.message) || error);
        whyEach[tried - 1] = trouble;
        // 캠페인 예산을 못 읽었는데 메타가 예산이 겹친다고 하면 광고세트 예산을 빼고 같은 후보로 다시
        if (!campaignBudget && /캠페인 예산|campaign budget/i.test(trouble)) {
          campaignBudget = '캠페인 예산';
          delete params[budgetKey];
          delete params.bid_strategy;
          t -= 1; tried -= 1;
          continue;
        }
        // 기여 설정이 막히면 빼고 같은 후보로 다시 (광고세트는 만들고, 빠진 것을 알려 준다)
        if (params.attribution_spec && /기여|attribution|1885501/i.test(trouble)) {
          delete params.attribution_spec;
          attribution = '';
          log.push('기여 설정(클릭 7일 · 조회 1일 · 참여 1일)을 메타가 받지 않아 기본값으로 만듭니다 — ' + trouble);
          t -= 1; tried -= 1;
          continue;
        }
        if (!/픽셀|pixel|제품 세트|product set|홍보 개체|promoted.?object|1815430/i.test(trouble)) break;
      }
    }
    /* 값을 베껴 보내도 막히면(남의 픽셀이라 토큰 권한이 없는 CJ 캠페인 등)
       옆 광고세트를 **메타의 복사 기능으로 통째로** 복제하고 이름 · 기간 · 예산 · 타겟만 바꾼다.
       픽셀 번호를 우리가 보내지 않으므로 픽셀 권한을 따로 묻지 않는다. */
    var copyNote = '';
    if (!group && siblingId && /픽셀|pixel|제품 세트|product set|홍보 개체|promoted.?object|1815430|1885015|1487429/i.test(trouble)) {
      try {
        group = metaCopyAdset_(siblingId, campaignId, params, budgetKey, campaignBudget, attribution);
        usedPixel = '';
        log.push('옆 광고세트(' + siblingId + ')를 복사해 만들었습니다 — 픽셀 · 제품 세트는 그 광고세트 것 그대로입니다');
        if (group.attributionDropped) {
          log.push('기여 설정(클릭 7일 · 조회 1일 · 참여 1일)을 메타가 받지 않아 옆 광고세트 값 그대로 둡니다 — ' + group.attributionDropped);
          attribution = '';
        }
      } catch (error) {
        copyNote = ' | 옆 광고세트 복사도 실패: ' + String((error && error.message) || error).slice(0, 300);
      }
    }
    // 제품 세트를 붙여도 떼어도 안 됐다 — 자동세팅으로는 넣을 수 없는 캠페인이다
    if (!group && /제품 세트|product set/i.test(trouble)) {
      throw new Error(metaCatalogStop_(campaignId) + ' [서버 ' + META_MAKE_BUILD + ' · 메타가 돌려준 말 — '
        + tries.slice(0, tried).map(function (text, n) {
          return (n + 1) + ') ' + pixelOf(text) + ' → '
            + String(whyEach[n] || '(말 없음)').replace(/^메타 API POST [^:]*: /, '').slice(0, 220);
        }).join(' | ') + copyNote + ']');
    }
    if (!group) {
      // 홍보 개체(픽셀)가 없어서 막혔으면 왜 못 찾았는지를 먼저 말한다
      var noPixel = /홍보 개체|promoted.?object|1815430/i.test(trouble)
        && !tries.some(function (text) { return text.indexOf('pixel_id') >= 0; });
      // 메타가 어느 값을 물고 늘어지는지 알 수 있게, 써 본 픽셀과 보낸 시각을 함께 적는다.
      throw new Error((noPixel ? '광고세트에 붙일 픽셀을 찾지 못했습니다 ('
          + (pixelMiss.join(' · ') || '물려받을 광고세트 없음') + ') — '
          + '스크립트 속성 META_PIXEL_' + account.replace(/^act_/, '')
          + ' 에 픽셀 ID 를 적어 주거나, 이 계정에 픽셀을 연결해 주세요. ' : '')
        + trouble
        + (tried > 1 ? ' [써 본 픽셀 — '
          + tries.slice(0, tried).map(pixelOf).join(' · ') + ']' : '')
        + ' [보낸 값 — 시작 ' + (params.start_time || '(없음)')
        + ' · 종료 ' + (params.end_time || '(없음)')
        + ' · 받은 값 ' + JSON.stringify(String(payload.startAt || '')) + ' ~ '
        + JSON.stringify(String(payload.endAt || '')) + ']'
        // 배포가 새 버전인지 오류 문구만 보고 알 수 있게 (이 표시가 없으면 옛 버전이 돌고 있는 것)
        + ' [서버 ' + META_MAKE_BUILD + ' · 써 본 값 ' + tried + '개: '
        + tries.slice(0, tried).map(pixelOf).join(' · ') + copyNote + ']');
    }
    if (usedPixel) log.push('픽셀을 붙였습니다 (' + pixelOf(usedPixel) + ')');
    if (attribution) log.push('기여 설정: 클릭 후 7일 · 조회 후 1일 · 참여한 조회 후 1일');
    if (sawCatalog && !copyNote && usedPixel && usedPixel.indexOf('product_set_id') < 0) {
      log.push('옆 광고세트의 제품 세트는 붙이지 않았습니다 (없이도 들어갔습니다)');
    }
    adsetId = String(group.id || '');
    if (!adsetId) throw new Error('광고세트를 만들었는데 번호를 못 받았습니다.');
    log.push('광고세트를 만들었습니다 (' + adsetId + ' · '
      + (campaignBudget ? '예산은 캠페인 것(' + campaignBudget + ')을 씁니다'
        : (budgetType === 'lifetime' ? '총예산 ' : '일예산 ') + budget + '원') + ')');
  }

  // ③ 이미 있는 광고 이름 — 같은 이름으로 두 번 만들지 않게 화면에 알려 준다
  var names = [];
  try {
    graphAll_('/' + adsetId + '/ads', { fields: 'name', limit: 200 }, 3).forEach(function (one) {
      if (one && one.name) names.push(String(one.name));
    });
    if (names.length) log.push('광고세트에 이미 있는 광고 ' + names.length + '건은 건너뜁니다');
  } catch (error) { /* 못 읽으면 그냥 만든다 */ }

  log.push('게시 주체: 페이지 ' + story.pageId
    + (story.igId ? ' · 인스타 ' + story.igId : '') + ' (' + story.from + ')');

  return { ok: true, source: 'meta', account: account,
    campaign: campaignId, adset: adsetId, adNames: names,
    page: story.pageId, instagram: story.igId, log: log };
}

/* 옆 광고세트를 같은 캠페인에 복사하고(꺼진 채로, 광고는 빼고) 이름 · 기간 · 예산 · 타겟을 바꾼다.
   바꾸다 막히면 복사본을 지운다 — 엉뚱한 이름 · 기간의 광고세트가 남지 않게. */
function metaCopyAdset_(siblingId, campaignId, params, budgetKey, campaignBudget, attribution) {
  var made = graphPost_('/' + siblingId + '/copies', {
    campaign_id: campaignId, deep_copy: 'false', status_option: 'PAUSED'
  });
  var copyId = String(made.copied_adset_id || made.id || '');
  if (!copyId) throw new Error('복사했는데 번호를 못 받았습니다: ' + JSON.stringify(made).slice(0, 200));
  var change = { name: params.name, targeting: params.targeting };
  if (params.start_time) change.start_time = params.start_time;
  if (params.end_time) change.end_time = params.end_time;
  if (!campaignBudget && params[budgetKey]) change[budgetKey] = params[budgetKey];
  if (attribution) change.attribution_spec = attribution;
  var dropped = '';
  try {
    try {
      graphPost_('/' + copyId, change);
    } catch (first) {
      // 기여 설정만 막혔으면 그것만 빼고 다시 (옆 광고세트 값이 남는다)
      var why = String((first && first.message) || first);
      if (!change.attribution_spec || !/기여|attribution|1885501/i.test(why)) throw first;
      delete change.attribution_spec;
      dropped = why;
      graphPost_('/' + copyId, change);
    }
  } catch (error) {
    try { graphPost_('/' + copyId, { status: 'DELETED' }); } catch (ignore) { /* 지우기도 못 하면 이름으로 알린다 */ }
    throw new Error('복사본(' + copyId + ')의 이름 · 기간 · 예산을 못 바꿔 지웠습니다 — '
      + String((error && error.message) || error));
  }
  return { id: copyId, attributionDropped: dropped };
}

// 그림 한 장을 올려 해시를 받는다. 해시는 크리에이티브가 소재를 가리키는 번호다.
function metaUpload_(account, fileName, base64) {
  var name = String(fileName || 'creative.jpg');
  var mime = /\.png$/i.test(name) ? 'image/png' : 'image/jpeg';
  var blob = Utilities.newBlob(Utilities.base64Decode(String(base64 || '')), mime, name);
  var response = UrlFetchApp.fetch(GRAPH_URL + '/' + account + '/adimages', {
    method: 'post',
    payload: { access_token: metaToken_(), filename: blob },
    muteHttpExceptions: true
  });
  var body = metaAnswer_(response, 'POST /adimages (' + name + ')');
  var images = body.images || {};
  var keys = Object.keys(images);
  if (!keys.length || !images[keys[0]].hash) {
    throw new Error('소재를 올렸는데 해시를 못 받았습니다: ' + name);
  }
  return images[keys[0]].hash;
}

/* ── 영상 올리기 (쪼개서 보낸다) ──────────────────────────────────
   그림은 한 번에 올리면 되지만 영상은 수십~수백 MB다. Apps Script 는 한 번에 6분 · 50MB 가
   끝이라 통째로는 못 넘긴다. 그래서 메타가 마련해 둔 **나눠 올리기**를 쓴다.

     start     크기를 알려 주고 자리(세션)를 받는다 → video_id 도 이때 나온다
     transfer  브라우저가 4MB씩 잘라 보내면 그 조각을 그대로 메타에 넘긴다 (요청 하나에 조각 하나)
     finish    다 보냈다고 알린다

   조각마다 요청이 따로라 6분 제한에 걸리지 않는다. 올린 뒤에도 메타가 인코딩하는 동안은
   쓸 수 없어서, 다 됐는지(video_status) 화면이 몇 초씩 물어본다.                      */

function metaVideoStart_(payload) {
  var account = metaAccountId_(payload.account);
  var size = Math.round(Number(payload.fileSize) || 0);
  if (size <= 0) throw new Error('영상 크기를 알 수 없습니다.');
  var target = '/' + account + '/advideos';
  var note = '';
  var body = null;
  var used = '';     // 다른 토큰으로 올렸으면 그 속성 이름
  var why = [];
  var short = function (error) {
    return String((error && error.message) || error).replace(/ — 광고를 만들려면[^]*$/, '').slice(0, 200);
  };
  try {
    body = graphPost_(target, { upload_phase: 'start', file_size: size });
  } catch (error) {
    why.push('계정 토큰 → 광고 계정 영상함: ' + short(error));
  }
  /* 페이지 토큰(옛 토큰)은 광고 계정 영상함에 못 올린다 — 'An unknown error' 로만 돌아온다 (12/10).
     ① 스크립트 속성에 있는 **다른 메타 토큰**(META_ACCESS_TOKEN · META_ACCESS_TOKEN_<계정>)으로 광고 계정 영상함에 올려 본다.
        시스템 사용자(자동화) 토큰이면 들어간다. 광고 계정 영상함에 있으면 어느 토큰으로 광고를 만들어도 쓸 수 있다.
     ② 그래도 안 되면 그 페이지 영상함에 게시 안 함으로 올린다 — 페이지 토큰에 영상 게시 권한이 있어야 한다
        (없으면 '(#100) No permission to publish the video', 12/16 네이버 계정). */
  if (!body) {
    var props = PropertiesService.getScriptProperties().getProperties();
    var seen = {};
    seen[metaToken_()] = true;
    Object.keys(props).filter(function (name) { return /^META_ACCESS_TOKEN(_\d+)?$/.test(name); })
      .forEach(function (name) {
        if (body) return;
        var value = cleanToken_(props[name]);
        if (!value || seen[value]) return;
        seen[value] = true;
        META_TOKEN_OVERRIDE = name;
        try {
          body = graphPost_(target, { upload_phase: 'start', file_size: size });
          used = name;
          note = '계정 토큰으로는 영상을 못 올려 ' + name + ' 토큰으로 광고 계정 영상함에 올립니다';
        } catch (error) {
          why.push(name + ' → 광고 계정 영상함: ' + short(error));
        }
        META_TOKEN_OVERRIDE = '';
      });
  }
  if (!body) {
    var page = metaTokenPage_();
    if (page.id) {
      try {
        target = '/' + page.id + '/videos';
        body = graphPost_(target, { upload_phase: 'start', file_size: size });
        note = '광고 계정에 못 올려 페이지 「' + (page.name || page.id) + '」 영상함에 게시 안 함으로 올립니다';
      } catch (error) {
        why.push('페이지 「' + (page.name || page.id) + '」 영상함: ' + short(error));
      }
    }
  }
  if (!body) {
    throw new Error('영상을 올릴 곳이 없습니다 — 이 계정(' + account + ')에 쓰는 토큰은 '
      + '광고 계정 영상함에도, 페이지 영상함에도 영상을 올릴 권한이 없습니다 (그림 광고는 그대로 됩니다). '
      + '영상까지 하려면 스크립트 속성 META_ACCESS_TOKEN_' + account.replace(/^act_/, '')
      + ' 에 이 광고 계정 권한이 있는 시스템 사용자(자동화) 토큰 또는 사용자 토큰(ads_management)을 넣어 주세요. '
      + '[서버 ' + META_MAKE_BUILD + ' · 써 본 길 — ' + why.join(' | ') + ']');
  }
  if (!body.upload_session_id || !body.video_id) {
    throw new Error('영상 올릴 자리를 받지 못했습니다: ' + JSON.stringify(body).slice(0, 200));
  }
  // 조각 · 마무리도 같은 곳 · 같은 토큰으로 보내야 한다. 화면은 몰라도 되게 세션으로 기억해 둔다.
  var cache = CacheService.getScriptCache();
  cache.put('metaVideoTarget:' + body.upload_session_id, target, 21600);
  if (used) {
    cache.put('metaVideoToken:' + body.upload_session_id, used, 21600);
    cache.put('metaVideoToken:v' + body.video_id, used, 21600);
  }
  return { ok: true, source: 'meta', session: String(body.upload_session_id),
    video: String(body.video_id), start: Number(body.start_offset || 0),
    end: Number(body.end_offset || 0), note: note };
}

// 그 세션이 올라가는 곳 (광고 계정 영상함 또는 페이지 영상함)
function metaVideoTarget_(account, session) {
  return CacheService.getScriptCache().get('metaVideoTarget:' + session) || ('/' + account + '/advideos');
}

function metaVideoChunk_(payload) {
  var account = metaAccountId_(payload.account);
  var session = String(payload.session || '').trim();
  var offset = String(payload.offset === undefined ? '' : payload.offset).trim();
  if (!session) throw new Error('영상 올리는 자리(세션)가 없습니다.');
  if (offset === '') throw new Error('보낼 자리(offset)가 없습니다.');
  if (!payload.chunk) throw new Error('영상 조각이 실려 오지 않았습니다.');
  META_TOKEN_OVERRIDE = CacheService.getScriptCache().get('metaVideoToken:' + session) || '';

  var blob = Utilities.newBlob(Utilities.base64Decode(String(payload.chunk)),
    'application/octet-stream', String(payload.fileName || 'video.mp4'));
  var response = UrlFetchApp.fetch(GRAPH_URL + metaVideoTarget_(account, session), {
    method: 'post',
    payload: {
      access_token: metaToken_(), upload_phase: 'transfer',
      upload_session_id: session, start_offset: offset, video_file_chunk: blob
    },
    muteHttpExceptions: true
  });
  var body = metaAnswer_(response, 'POST /advideos (transfer ' + offset + ')');
  return { ok: true, source: 'meta',
    start: Number(body.start_offset || 0), end: Number(body.end_offset || 0) };
}

function metaVideoFinish_(payload) {
  var account = metaAccountId_(payload.account);
  var session = String(payload.session || '').trim();
  if (!session) throw new Error('영상 올리는 자리(세션)가 없습니다.');
  var target = metaVideoTarget_(account, session);
  META_TOKEN_OVERRIDE = CacheService.getScriptCache().get('metaVideoToken:' + session) || '';
  var done = { upload_phase: 'finish', upload_session_id: session, title: String(payload.title || '') };
  // 페이지 영상함으로 올린 것은 **페이지 피드에 게시하지 않는다** (광고 소재로만 쓴다)
  if (target.indexOf('/advideos') < 0) done.published = 'false';
  graphPost_(target, done);
  return { ok: true, source: 'meta', session: session };
}

/* 인코딩이 끝났는지 · 표지(썸네일)가 나왔는지 본다.
   표지를 따로 주지 않으면 메타가 뽑아 준 것을 쓴다 — 그것도 인코딩이 끝나야 나온다. */
function metaVideoReady_(payload) {
  var video = String(payload.video || '').replace(/[^0-9]/g, '');
  if (!video) throw new Error('영상 번호가 없습니다.');
  META_TOKEN_OVERRIDE = CacheService.getScriptCache().get('metaVideoToken:v' + video) || '';
  var body = graph_('/' + video, { fields: 'status,thumbnails{uri,is_preferred}' });
  var status = String(((body.status || {}).video_status) || '');
  var thumb = '';
  var list = ((body.thumbnails || {}).data) || [];
  for (var i = 0; i < list.length && !thumb; i += 1) {
    if (list[i] && list[i].is_preferred && list[i].uri) thumb = String(list[i].uri);
  }
  if (!thumb && list.length && list[0].uri) thumb = String(list[0].uri);
  if (status === 'error') {
    throw new Error('메타가 영상을 처리하지 못했습니다 (형식 · 길이를 확인해 주세요).');
  }
  return { ok: true, source: 'meta', video: video,
    ready: status === 'ready', status: status, thumb: thumb };
}

/* 소재 하나로 크리에이티브와 광고를 만든다 (둘 다 PAUSED).
   세로 소재를 함께 보내면 asset_feed_spec 으로 묶어 **피드는 기본 소재 · 스토리와 릴스는
   세로 소재**가 나가게 한다 — .ps1 이 하던 것과 같은 규칙이다. */
function metaAd_(payload) {
  var account = metaAccountId_(payload.account);
  var adsetId = String(payload.adset || '').replace(/[^0-9]/g, '');
  var name = String(payload.name || '').trim();
  var landing = String(payload.landing || '').trim();
  if (!adsetId) throw new Error('광고세트 번호가 없습니다.');
  if (!name) throw new Error('광고명이 비어 있습니다.');
  if (!landing) throw new Error('랜딩 URL 이 없습니다: ' + name);
  var videoId = String(payload.video || '').replace(/[^0-9]/g, '');
  if (!payload.image && !videoId) throw new Error('소재가 실려 오지 않았습니다: ' + name);

  var cta = metaOneOf_(payload.cta || 'LEARN_MORE', META_CTAS, '행동 유도 버튼');
  var headline = String(payload.headline || '');
  var body = String(payload.body || '');
  var story = metaStory_(account, payload);

  // 이미 같은 이름의 광고가 있으면 그것을 그대로 돌려준다.
  // 되묻기(구글이 답을 흘렸을 때)로 같은 요청이 두 번 와도 광고가 둘이 되지 않게 하는 자리다.
  try {
    var made = graphAll_('/' + adsetId + '/ads', { fields: 'id,name', limit: 200 }, 3);
    for (var i = 0; i < made.length; i += 1) {
      if (String(made[i].name || '') === name) {
        return { ok: true, source: 'meta', name: name, ad: String(made[i].id),
          creative: '', vertical: false, skipped: true };
      }
    }
  } catch (error) { /* 못 읽으면 그냥 만든다 */ }

  // 영상이면 payload.image 는 소재가 아니라 **표지**다 (같은 이름의 jpg 를 끌어다 놓았을 때)
  var hash = payload.image ? metaUpload_(account, payload.fileName, payload.image) : '';
  var vertical = (!videoId && payload.story)
    ? metaUpload_(account, payload.storyFileName, payload.story) : '';

  var spec = { page_id: story.pageId };
  if (story.igId) spec.instagram_user_id = story.igId;

  var params = { name: name };
  if (videoId) {
    /* 영상 광고. 그림과 칸 이름이 다르다 —
       랜딩 URL 이 link 가 아니라 call_to_action.value.link 에 들어가고, 표지가 반드시 필요하다.
       끌어다 놓은 표지가 있으면 그 해시를, 없으면 메타가 뽑아 준 표지 주소를 쓴다. */
    var data = {
      video_id: videoId, message: body, title: headline,
      call_to_action: { type: cta, value: { link: landing } }
    };
    if (hash) data.image_hash = hash;
    else if (payload.thumbUrl) data.image_url = String(payload.thumbUrl);
    else throw new Error('영상 표지를 찾지 못했습니다: ' + name
      + ' (같은 이름의 jpg 를 함께 끌어다 놓으면 그것을 표지로 씁니다)');
    spec.video_data = data;
  } else if (vertical) {
    // 게재위치마다 다른 소재를 쓴다. 이름표(img_feed · img_story)로 짝지어 준다.
    params.asset_feed_spec = JSON.stringify({
      ad_formats: ['SINGLE_IMAGE'],
      images: [
        { hash: hash, adlabels: [{ name: 'img_feed' }] },
        { hash: vertical, adlabels: [{ name: 'img_story' }] }
      ],
      bodies: [{ text: body }],
      titles: [{ text: headline }],
      link_urls: [{ website_url: landing }],
      call_to_action_types: [cta],
      asset_customization_rules: [
        { customization_spec: { publisher_platforms: ['facebook', 'instagram'],
          facebook_positions: ['feed'], instagram_positions: ['stream'] },
          image_label: { name: 'img_feed' } },
        { customization_spec: { publisher_platforms: ['facebook', 'instagram'],
          facebook_positions: ['story', 'facebook_reels'], instagram_positions: ['story', 'reels'] },
          image_label: { name: 'img_story' } }
      ]
    });
  } else {
    spec.link_data = { link: landing, message: body, name: headline,
      image_hash: hash, call_to_action: { type: cta } };
  }
  params.object_story_spec = JSON.stringify(spec);

  var creative = graphPost_('/' + account + '/adcreatives', params);
  var creativeId = String(creative.id || '');
  if (!creativeId) throw new Error('크리에이티브를 만들었는데 번호를 못 받았습니다: ' + name);

  var ad = graphPost_('/' + account + '/ads', {
    name: name, adset_id: adsetId,
    creative: JSON.stringify({ creative_id: creativeId }), status: 'PAUSED'
  });
  var adId = String(ad.id || '');
  if (!adId) throw new Error('광고를 만들었는데 번호를 못 받았습니다: ' + name);

  return { ok: true, source: 'meta', name: name, creative: creativeId, ad: adId,
    vertical: !!vertical, video: videoId };
}

function metaReport_(payload) {
  var account = String(payload.account || '').trim();
  if (!account) throw new Error('광고 계정을 고르지 않았습니다.');
  if (account.indexOf('act_') !== 0) account = 'act_' + account;

  var since = String(payload.since || '');
  var until = String(payload.until || '');
  if (!/^\d{4}-\d{2}-\d{2}$/.test(since) || !/^\d{4}-\d{2}-\d{2}$/.test(until)) {
    throw new Error('조회 기간이 올바르지 않습니다.');
  }

  // 고른 어트리뷰션 기간. 비우면 계정 기본 설정이다.
  var window = META_WINDOWS.indexOf(String(payload.attribution || '')) >= 0
    ? String(payload.attribution) : '';

  var cache = CacheService.getScriptCache();
  var key = ['meta', account, since, until, window || 'default'].join('|');
  if (!payload.refresh) {
    var hit = cacheGet_(cache, key);
    if (hit) {
      var cached = JSON.parse(hit);
      cached.cached = true;
      return cached;
    }
  }

  var range = JSON.stringify({ since: since, until: until });
  var fields = 'account_id,campaign_id,campaign_name,objective,spend,impressions,clicks,inline_link_clicks,'
    + 'reach,frequency,'
    + 'actions,catalog_segment_actions,action_values,catalog_segment_value';

  var info = graph_('/' + account, { fields: 'name,currency,account_status,timezone_name' });
  var campaignRows = graphAll_('/' + account + '/insights',
    { level: 'campaign', fields: fields, time_range: range, limit: 200, use_unified_attribution_setting: 'true', action_attribution_windows: META_WINDOWS.join(',') }, 8);
  var adsetRows = graphAll_('/' + account + '/insights',
    { level: 'adset', fields: 'adset_id,adset_name,' + fields, time_range: range, limit: 300, use_unified_attribution_setting: 'true', action_attribution_windows: META_WINDOWS.join(',') }, 8);
  var liveCampaigns = graphAll_('/' + account + '/campaigns',
    { fields: 'id,name,objective,effective_status,daily_budget,lifetime_budget', effective_status: '["ACTIVE"]', limit: 200 }, 5);
  var liveAdsets = graphAll_('/' + account + '/adsets',
    { fields: 'id,name,campaign_id,effective_status,daily_budget,lifetime_budget,optimization_goal,'
      + 'promoted_object,start_time,end_time', effective_status: '["ACTIVE"]', limit: 300 }, 5);

  // 기간 안에 돈을 쓴 것 + 지금 켜져 있는 것을 합친다.
  // (기간에는 돌았지만 지금 꺼진 캠페인도 광고비에는 들어가야 하므로 목록에서 빼지 않는다)
  var campaigns = {};
  campaignRows.forEach(function (row) {
    campaigns[row.campaign_id] = metrics_(row, {
      id: row.campaign_id,
      name: row.campaign_name || row.campaign_id,
      objective: row.objective || '',
      active: false, status: '', budget: 0, budgetKind: ''
    }, window);
  });
  liveCampaigns.forEach(function (row) {
    var entry = campaigns[row.id];
    if (!entry) {
      entry = metrics_(null, {
        id: row.id, name: row.name || row.id, objective: row.objective || '',
        active: false, status: '', budget: 0, budgetKind: ''
      }, window);
      campaigns[row.id] = entry;
    }
    entry.active = true;
    entry.status = row.effective_status || 'ACTIVE';
    if (!entry.objective) entry.objective = row.objective || '';
    if (row.daily_budget) { entry.budget = Number(row.daily_budget); entry.budgetKind = 'daily'; }
    else if (row.lifetime_budget) { entry.budget = Number(row.lifetime_budget); entry.budgetKind = 'lifetime'; }
  });

  var adsets = {};
  adsetRows.forEach(function (row) {
    adsets[row.adset_id] = metrics_(row, {
      id: row.adset_id,
      name: row.adset_name || row.adset_id,
      campaignId: row.campaign_id || '',
      objective: row.objective || '',
      active: false, status: '', budget: 0, budgetKind: '', goal: '', begin: '', end: ''
    }, window);
  });
  liveAdsets.forEach(function (row) {
    var entry = adsets[row.id];
    if (!entry) {
      entry = metrics_(null, {
        id: row.id, name: row.name || row.id, campaignId: row.campaign_id || '',
        objective: '', active: false, status: '', budget: 0, budgetKind: '', goal: '', begin: '', end: ''
      }, window);
      adsets[row.id] = entry;
    }
    entry.active = true;
    entry.status = row.effective_status || 'ACTIVE';
    entry.campaignId = entry.campaignId || row.campaign_id || '';
    entry.goal = row.optimization_goal || '';
    metaPick_(entry, metaSlotOf_(row.promoted_object));   // 결과를 목표 전환 하나로
    entry.begin = metaDay_(row.start_time);
    entry.end = metaDay_(row.end_time);
    if (row.daily_budget) { entry.budget = Number(row.daily_budget); entry.budgetKind = 'daily'; }
    else if (row.lifetime_budget) { entry.budget = Number(row.lifetime_budget); entry.budgetKind = 'lifetime'; }
  });
  // 기간에는 돌았지만 지금 꺼져 있는 광고세트는 위 목록에 없다. 그 줄만 id 로 물어 채운다.
  metaFillAdsets_(adsets);

  /* 캠페인 줄의 결과는 **그 아래 광고세트 결과의 합**이다.
     캠페인 하나에 목표가 다른 광고세트가 섞여 있을 수 있어 캠페인 단위로는 하나를 못 고른다.
     광고세트를 하나도 못 받은 캠페인은 구매로 둔다 (metrics_ 이 적어 둔 값 그대로). */
  var byCampaign = {};
  Object.keys(adsets).forEach(function (id) {
    var one = adsets[id];
    if (!one.campaignId) return;
    byCampaign[one.campaignId] = (byCampaign[one.campaignId] || 0) + Number(one.results || 0);
  });
  Object.keys(campaigns).forEach(function (id) {
    if (byCampaign[id] === undefined) return;
    campaigns[id].results = byCampaign[id];
  });

  var result = {
    ok: true,
    account: {
      id: account,
      name: info.name || account,
      currency: info.currency || 'KRW',
      timezone: info.timezone_name || ''
    },
    range: { since: since, until: until },
    attribution: window,
    campaigns: sortBySpend_(campaigns),
    adsets: sortBySpend_(adsets),
    fetchedAt: new Date().toISOString()
  };

  var text = JSON.stringify(result);
  // 캐시 한 칸은 100KB 다. 넘치는 것은 여러 칸에 나눠 담는다 (cachePut_).
  // 이걸 안 하면 구글 · 카카오처럼 캠페인이 많은 계정은 한 번도 담기지 않아
  // 화면을 열 때마다 매체를 새로 불러 매번 7~24초가 걸린다.
  cachePut_(cache, key, text, META_CACHE_SECONDS);
  return result;
}

function sortBySpend_(map) {
  return Object.keys(map).map(function (id) { return map[id]; }).sort(function (a, b) {
    if (b.spend !== a.spend) return b.spend - a.spend;
    return String(a.name).localeCompare(String(b.name));
  });
}

// 구글은 종료일을 안 잡은 캠페인에 2037-12-30 을 넣어 준다. 날짜로 그리면
// '12/30 까지' 로 보여 엉뚱하다. 아주 먼 날짜는 종료일이 없는 것으로 둔다.
var ADS_NO_END_FROM = '2037-01-01';

// v23 부터 캠페인 기간이 '2026-10-20 00:00:00' 처럼 시각까지 온다. 날짜만 쓴다.
function adsDay_(text) {
  var raw = String(text || '').trim().slice(0, 10);
  if (!raw) return '';
  return raw >= ADS_NO_END_FROM ? '' : raw;
}

// 메타가 주는 시각은 '2026-08-19T00:00:00+0900' 처럼 계정 시간대로 온다.
// 앞 열 자리가 이미 그 시간대의 날짜라 그대로 잘라 쓴다.
function metaDay_(text) {
  var raw = String(text || '').trim();
  return /^\d{4}-\d{2}-\d{2}/.test(raw) ? raw.slice(0, 10) : '';
}

// 지금 꺼져 있는 광고세트의 집행 기간과 **목표 전환**을 채운다.
// 켜진 것만 목록으로 받기 때문에, 기간에 돌고 지금은 꺼진 줄은 둘 다 비어 있다.
// 돈을 쓴 줄만, 50개씩 묶어 물어본다. (한 묶음이 실패해도 나머지는 채운다)
// 여기서 못 채운 줄의 결과는 구매로 남는다 — 알 수 없는 것을 지어내지 않는다.
var META_SCHEDULE_LOOKUP = 150;

function metaFillAdsets_(adsets) {
  var need = Object.keys(adsets)
    .filter(function (id) { return !adsets[id].begin && adsets[id].spend > 0; })
    .sort(function (a, b) { return adsets[b].spend - adsets[a].spend; })
    .slice(0, META_SCHEDULE_LOOKUP);
  if (!need.length) return;

  for (var at = 0; at < need.length; at += 50) {
    var chunk = need.slice(at, at + 50);
    try {
      var body = graph_('/', { ids: chunk.join(','), fields: 'start_time,end_time,promoted_object' });
      chunk.forEach(function (id) {
        var found = body[id];
        if (!found) return;
        adsets[id].begin = metaDay_(found.start_time);
        adsets[id].end = metaDay_(found.end_time);
        metaPick_(adsets[id], metaSlotOf_(found.promoted_object));
      });
    } catch (error) { /* 이 묶음은 볼 수 없다 */ }
  }
}

// window 를 주면 그 어트리뷰션 칸(1d_click · 7d_click)을 읽는다.
// 비워 두면 계정 기본 설정(value 칸) 그대로다.
// **한 줄의 구매 · 장바구니 · 리드 · 구매매출이 모두 같은 칸에서 나와야 한다.**
// 개수는 1일 클릭인데 매출만 기본값이면 ROAS 가 실제보다 후하게 잡힌다.
function metrics_(row, base, window) {
  base.spend = row ? Number(row.spend || 0) : 0;
  base.impressions = row ? Number(row.impressions || 0) : 0;
  base.clicks = row ? Number(row.clicks || 0) : 0;
  base.linkClicks = row ? Number(row.inline_link_clicks || 0) : 0;
  /* 도달 = 한 번이라도 본 사람 수 · 빈도 = 그 사람들이 평균 몇 번 봤나 (노출 ÷ 도달).
     빈도는 **매체가 준 값을 그대로** 쓴다 — 우리가 노출 ÷ 도달로 다시 세면 매체가
     반올림해 준 도달로 나누게 되어 관리자 화면과 소수점이 어긋난다.
     도달은 **더할 수 없는 값**이다. 캠페인 둘을 같은 사람이 봤으면 그 사람이 두 번
     세어진다. 그래서 화면도 줄마다만 보여 주고 합계 칸에는 넣지 않는다. */
  base.reach = row ? Number(row.reach || 0) : 0;
  base.frequency = row ? Number(row.frequency || 0) : 0;

  var field = window || null;
  var picked = metaCounts_(row, field);
  base.purchase = picked.purchase;
  base.addToCart = picked.addToCart;
  base.lead = picked.lead;
  base.custom = picked.custom;
  /* 결과는 목표 전환 하나다 (metaPick_). 여기서는 구매로 두고, 광고세트의 목표를
     읽은 뒤 그 줄의 전환으로 다시 적는다. 쪼개기(게재지면 · 연령 · 성별)처럼
     목표를 알 수 없는 줄은 이 값 그대로 남는다. */
  base.slot = 'purchase';
  base.results = base.purchase;
  base.revenue = purchaseValue_(row, field);
  base.attribution = window || '';
  base.windows = metaWindows_(row);

  // 어트리뷰션 기간별 결과. 계정 기본 설정을 쓰는 중이라 칸이 안 오면 null 로 둔다.
  return base;
}

/* 1일 클릭 · 7일 클릭 값을 **둘 다** 담는다 (행사별 결과에서 골라 보려고).
   고른 기준 하나만 담으면 파일을 받은 뒤에는 다른 기준으로 볼 길이 없다.
   결과(results)는 metaPick_ 이 목표 전환으로 다시 적는다. */
function metaWindows_(row) {
  var out = {};
  META_WINDOWS.forEach(function (w) {
    var picked = metaCounts_(row, w);
    var one = {
      purchase: picked.purchase,
      addToCart: picked.addToCart,
      lead: picked.lead,
      custom: picked.custom,
      revenue: purchaseValue_(row, w)
    };
    one.results = one.purchase;
    out[w.replace('_click', '')] = one;
  });
  return out;
}

/* 구매 · 장바구니를 어느 칸에서 세나 — **계정으로 가른다** (12/15).
   미닉스 계정   우리 픽셀이라 actions 의 purchase(구매) 를 쓴다.
   그 밖의 계정  모두 협력광고(CPAS)다. 판매처(CJ · 컬리 …) 픽셀로 재서 actions 에는 그 사이트의
                **모든 구매**가 든다. 그래서 catalog_segment_actions — 관리자 화면의
                '공유 항목이 포함된 구매' — 만 쓴다 (없으면 0, 판매처 전체 구매로 대신하지 않는다).
   미닉스도 카탈로그 광고를 돌리면 catalog_segment_actions 가 오는데, 그건 카탈로그 상품이 든
   구매만이라 구매보다 적다. 그래서 '그 칸이 있으면 쓴다' 로 가르지 않고 계정으로 가른다.
   줄의 계정은 insights 의 account_id 로 안다 (없으면 요청의 계정). 둘 다 모르면 예전처럼
   공유 항목 칸이 있으면 그것을 쓴다. */
var META_OWN_ACCOUNTS = { '370223898721955': true };   // 미닉스
var META_SHARED_KEYS = { purchase: true, addToCart: true };

// 협력광고 계정 줄인가 — true · false · null(모름)
function metaShared_(row) {
  var id = String((row && row.account_id) || META_TOKEN_ACCOUNT || '').replace(/^act_/, '');
  if (!id) return null;
  return !META_OWN_ACCOUNTS[id];
}

function metaCounts_(row, field) {
  var counted = countResults_(row ? row.actions : null, field);
  var catalog = countResults_(row ? row.catalog_segment_actions : null, field);
  var shared = metaShared_(row);
  var out = {};
  RESULT_GROUPS.forEach(function (group) {
    var key = group.key;
    if (META_SHARED_KEYS[key] && shared === true) { out[key] = catalog[key]; return; }
    if (META_SHARED_KEYS[key] && shared === null && catalog.has[key]) { out[key] = catalog[key]; return; }
    out[key] = counted.has[key] ? counted[key] : catalog[key];
  });
  return out;
}

// field 를 주면 그 어트리뷰션 칸(1d_click · 7d_click)을 읽는다. 없으면 value(계정 기본).
function countResults_(actions, field) {
  var out = { purchase: 0, addToCart: 0, lead: 0, custom: 0, found: false, has: {} };
  if (!actions || !actions.length) return out;
  RESULT_GROUPS.forEach(function (group) {
    for (var i = 0; i < group.types.length; i += 1) {
      var value = pickAction_(actions, group.types[i], field);
      if (value !== null) { out[group.key] = value; out.found = true; out.has[group.key] = true; break; }
    }
  });
  return out;
}

// 구매전환값. 구매 수를 센 것과 **같은 자리(action_type)** 의 금액을 읽는다.
// 자리를 달리 잡으면 구매수와 전환값이 어긋나 ROAS 가 틀린다.
// 한 묶음에서 먼저 잡히는 하나만 쓴다 — omni_* 와 픽셀 값이 같은 구매를 두 번 세지 않게.
function purchaseValue_(row, field) {
  if (!row) return 0;
  var name = field || 'value';
  var types = [];
  RESULT_GROUPS.forEach(function (group) { if (group.key === 'purchase') types = group.types; });
  // 개수와 같은 자리 — 개수를 공유 항목 쪽에서 셌으면 금액도 그쪽(catalog_segment_value)부터 (metaCounts_)
  var shared = metaShared_(row);
  var lists = shared === true ? [row.catalog_segment_value]
    : (shared === null && countResults_(row.catalog_segment_actions, field).has.purchase)
      ? [row.catalog_segment_value, row.action_values] : [row.action_values, row.catalog_segment_value];
  for (var at = 0; at < lists.length; at += 1) {
    var list = lists[at];
    if (!list || !list.length) continue;
    for (var i = 0; i < types.length; i += 1) {
      for (var k = 0; k < list.length; k += 1) {
        if (list[k].action_type !== types[i]) continue;
        // 고른 칸이 안 오면 (그 기간에 전환이 없었던 것) 0 으로 둔다.
        // 다른 칸 값을 대신 쓰면 개수와 매출의 기준이 어긋난다.
        return Number(list[k][name] || 0);
      }
    }
  }
  return 0;
}

function pickAction_(actions, type, field) {
  var name = field || 'value';
  for (var i = 0; i < actions.length; i += 1) {
    if (actions[i].action_type !== type) continue;
    // 고른 어트리뷰션 칸이 안 오면 (계정 기본 설정을 쓰는 중이면) 없는 것으로 둔다
    if (actions[i][name] === undefined) return null;
    return Number(actions[i][name] || 0);
  }
  return null;
}

/* 확인용 (12/15) — 캠페인 이름에 word 가 든 줄의 **메타 원본 전환 값**을 그대로 돌려준다.
   관리자 화면의 '공유 항목이 포함된 구매' 가 API 의 어느 칸(actions · catalog_segment_actions)으로
   오는지 맞춰 보려고 둔다. 읽기만 한다. 계정을 주지 않으면 모든 계정을 한꺼번에 묻는다. */
function metaPeek_(payload) {
  var word = String((payload && payload.word) || '').trim();
  var since = String((payload && payload.since) || '').slice(0, 10);
  var until = String((payload && payload.until) || '').slice(0, 10);
  if (!word) throw new Error('캠페인 이름에 든 말(word)을 주세요.');
  if (!/^\d{4}-\d{2}-\d{2}$/.test(since) || !/^\d{4}-\d{2}-\d{2}$/.test(until)) {
    throw new Error('조회 기간이 올바르지 않습니다.');
  }
  var accounts = payload.account ? [metaAccountId_(payload.account)]
    : metaAccounts_().filter(function (one) { return !one.disabled; })
      .map(function (one) { return metaAccountId_(one.accountId || one.id); });
  var got = graphMany_(accounts.map(function (id) {
    return { key: id, path: '/' + id + '/insights', params: {
      level: 'campaign', limit: 20, time_range: JSON.stringify({ since: since, until: until }),
      fields: 'account_id,campaign_name,spend,actions,catalog_segment_actions,action_values,catalog_segment_value',
      filtering: JSON.stringify([{ field: 'campaign.name', operator: 'CONTAIN', value: word }]),
      use_unified_attribution_setting: 'true', action_attribution_windows: META_WINDOWS.join(',') } };
  }));
  var keep = function (list) {
    return (list || []).filter(function (one) { return /purchase|cart/i.test(String(one.action_type)); });
  };
  var rows = [];
  accounts.forEach(function (id) {
    ((got[id] && got[id].data) || []).forEach(function (row) {
      rows.push({ account: id, campaign: row.campaign_name, spend: row.spend,
        actions: keep(row.actions), catalog: keep(row.catalog_segment_actions),
        values: keep(row.action_values), catalogValues: keep(row.catalog_segment_value),
        shared: metaShared_(row), counted: metaCounts_(row, null).purchase, revenue: purchaseValue_(row, null) });
    });
  });
  return { ok: true, word: word, since: since, until: until, build: META_MAKE_BUILD, rows: rows };
}

// 메타 연결 확인 — 스크립트 속성의 토큰으로 광고 계정을 불러와 본다.
// 처음 실행할 때 외부 요청 권한을 묻는다. (Apps Script 는 _ 로 끝나는 함수를 실행 목록에 보여주지 않아 이 함수를 둔다)
function checkMetaToken() {
  var message;
  try {
    // 담아 둔 목록 말고 지금 토큰으로 진짜 물어본다
    CacheService.getScriptCache().remove('metaAccounts');
    var accounts = metaAccounts_();
    // 서버 판을 맨 위에 적는다 — 새 판이 배포됐는지 이 창만 보고 알 수 있게
    var raw = PropertiesService.getScriptProperties().getProperty('META_AD_ACCOUNTS');
    message = '연결됐습니다. 광고 계정 ' + accounts.length + '개 (서버 판 ' + META_MAKE_BUILD + ')\n\n'
      + accounts.map(function (account) {
        return '· ' + account.name + ' (' + account.accountId + ')'
          + (account.blocked ? ' · 못 읽음: ' + String(account.blocked).slice(0, 120)
            : (account.disabled ? ' · 중지됨' : ''));
      }).join('\n')
      + (raw ? '\n\n※ 스크립트 속성 META_AD_ACCOUNTS 목록을 씁니다: ' + raw : '');
  } catch (error) {
    // 토큰 모양을 함께 알려 준다. 잘렸는지 · 엉뚱한 값이 들어갔는지 바로 보인다.
    message = '연결하지 못했습니다.\n\n' + (error && error.message ? error.message : error)
      + '\n\n넣어 둔 토큰: ' + tokenShape_()
      + '\n(정상이라면 EAA… 로 시작하고 150자가 넘습니다)';
  }
  Logger.log(message);
  // 편집기에서 실행하면 알림창이 없다. 그때는 실행 로그로 본다.
  try { SpreadsheetApp.getUi().alert(message); } catch (ignore) { /* 로그로만 */ }
  return message;
}

// ── 구글 광고 성과 조회 (매체별 성과 화면의 Google Ads 탭) ─────────────
// 스크립트 속성 5개가 필요하다 (env.txt 의 GOOGLE_ADS_* 와 같은 값):
//   GOOGLE_ADS_DEVELOPER_TOKEN · GOOGLE_ADS_CLIENT_ID · GOOGLE_ADS_CLIENT_SECRET
//   GOOGLE_ADS_REFRESH_TOKEN · GOOGLE_ADS_LOGIN_CUSTOMER_ID (MCC 번호)
// 리프레시 토큰으로 액세스 토큰을 받아 REST(GAQL)로 부른다.
var ADS_URL = 'https://googleads.googleapis.com/v26';

// 전환 카테고리 → 메타와 같은 묶음 (구매 · 장바구니 · 리드)
var ADS_RESULT_CATEGORIES = {
  PURCHASE: 'purchase',
  ADD_TO_CART: 'addToCart',
  SUBMIT_LEAD_FORM: 'lead'
};

// 소재 미리보기로 쓸 이미지 자리. 앞에 있는 것을 먼저 쓴다.
// LOGO 는 여기 없다 — 로고를 소재로 보여 주면 어떤 광고인지 알 수 없다.
var ADS_IMAGE_FIELDS = ['SQUARE_MARKETING_IMAGE', 'MARKETING_IMAGE', 'PORTRAIT_MARKETING_IMAGE'];

// CPA 에서 빼는 캠페인 유형. 메타의 트래픽 목적에 해당하는 자리다. (앱도 같은 목록을 쓴다)
var ADS_TRAFFIC_TYPES = ['VIDEO'];

// GOOGLE_ADS_CLIENT_ID 로 넣든 CLIENT_ID 로 넣든 받는다. (짧은 이름으로 적어 둔 경우가 있다)
function adsNames_(name) {
  var short = name.replace(/^GOOGLE_ADS_/, '');
  return [name, 'GOOGLE_' + short, short];
}

function adsProperty_(name) {
  var all = PropertiesService.getScriptProperties().getProperties();
  var names = adsNames_(name);
  for (var i = 0; i < names.length; i += 1) {
    var value = cleanToken_(all[names[i]]);
    if (value) return value;
  }
  throw new Error(name + ' 스크립트 속성이 없습니다 (' + names.join(' · ') + ' 중 아무 이름이나 됩니다). '
    + 'Apps Script 편집기 → 프로젝트 설정 → 스크립트 속성에 넣어 주세요.');
}

// 리프레시 토큰으로 액세스 토큰을 받는다. 한 시간짜리라 50분만 담아 둔다.
function adsAccessToken_() {
  var cache = CacheService.getScriptCache();
  var hit = cache.get('adsAccessToken');
  if (hit) return hit;

  var response = UrlFetchApp.fetch('https://oauth2.googleapis.com/token', {
    method: 'post',
    muteHttpExceptions: true,
    payload: {
      client_id: adsProperty_('GOOGLE_ADS_CLIENT_ID'),
      client_secret: adsProperty_('GOOGLE_ADS_CLIENT_SECRET'),
      refresh_token: adsProperty_('GOOGLE_ADS_REFRESH_TOKEN'),
      grant_type: 'refresh_token'
    }
  });
  var body = {};
  try { body = JSON.parse(response.getContentText() || '{}'); } catch (error) { body = {}; }
  if (!body.access_token) {
    throw new Error('구글 인증: ' + (body.error_description || body.error || 'access_token 을 받지 못했습니다'));
  }
  cache.put('adsAccessToken', body.access_token, 3000);
  return body.access_token;
}

// 구글이 준 오류에 어디서 났는지를 붙인다.
// 'Request contains an invalid argument.' 만 보면 무엇이 잘못됐는지 알 수 없다.
function adsError_(error, query, customerId) {
  var message = error.message || JSON.stringify(error);
  var from = (String(query).match(/FROM\s+([a-z_]+)/i) || [])[1] || '';
  var detail = '';

  // 구글이 어느 자리가 틀렸는지 알려 주면 그대로 옮긴다
  var details = error.details || [];
  details.forEach(function (item) {
    (item.errors || []).forEach(function (one) {
      if (!one) return;
      var code = one.errorCode ? JSON.stringify(one.errorCode).replace(/[{}"]/g, '') : '';
      detail += ' · ' + (one.message || '') + (code ? ' [' + code + ']' : '');
    });
  });

  // 관리자(MCC) 계정에는 광고가 없다. 이 오류가 가장 자주 나는 경우다.
  var mcc = '';
  try { mcc = adsProperty_('GOOGLE_ADS_LOGIN_CUSTOMER_ID').replace(/[^0-9]/g, ''); } catch (ignore) { mcc = ''; }
  if (mcc && String(customerId) === mcc) {
    detail += ' · 관리자(MCC) 계정에는 광고가 없습니다. 하위 광고 계정을 고르세요.';
  }

  return '구글 광고 API: ' + message + (from ? ' (' + from + ' 조회' : ' (')
    + ' · 계정 ' + customerId + ')' + detail;
}

// GAQL 질의. 쪽이 나뉘면 이어서 받는다.
function adsQuery_(customerId, query, maxPages) {
  var id = String(customerId).replace(/[^0-9]/g, '');
  var rows = [];
  var token = null;
  var pages = 0;
  do {
    var payload = { query: query };
    if (token) payload.pageToken = token;
    var response = UrlFetchApp.fetch(ADS_URL + '/customers/' + id + '/googleAds:search', {
      method: 'post',
      contentType: 'application/json',
      muteHttpExceptions: true,
      headers: {
        Authorization: 'Bearer ' + adsAccessToken_(),
        'developer-token': adsProperty_('GOOGLE_ADS_DEVELOPER_TOKEN'),
        'login-customer-id': adsProperty_('GOOGLE_ADS_LOGIN_CUSTOMER_ID').replace(/[^0-9]/g, '')
      },
      payload: JSON.stringify(payload)
    });
    var body = {};
    try { body = JSON.parse(response.getContentText() || '{}'); } catch (error) { body = {}; }
    if (body.error) throw new Error(adsError_(body.error, query, id));
    if (response.getResponseCode() >= 400) throw new Error('구글 광고 API 오류 (HTTP ' + response.getResponseCode() + ')');
    rows = rows.concat(body.results || []);
    token = body.nextPageToken || null;
    pages += 1;
  } while (token && pages < (maxPages || 8));
  return rows;
}

// MCC 아래 광고 계정 목록 (관리자 계정은 뺀다)
function adsAccounts_() {
  var cache = CacheService.getScriptCache();
  var hit = cache.get('adsAccounts');
  if (hit) return JSON.parse(hit);

  var mcc = adsProperty_('GOOGLE_ADS_LOGIN_CUSTOMER_ID');
  var rows = adsQuery_(mcc, 'SELECT customer_client.id, customer_client.descriptive_name, '
    + 'customer_client.manager, customer_client.currency_code, customer_client.status '
    + 'FROM customer_client', 3);

  var list = [];
  rows.forEach(function (row) {
    var client = row.customerClient || {};
    if (client.manager) return;   // 관리자(MCC) 계정에는 광고가 없다
    list.push({
      id: String(client.id),
      accountId: String(client.id),
      name: client.descriptiveName || String(client.id),
      currency: client.currencyCode || 'KRW',
      disabled: client.status && client.status !== 'ENABLED'
    });
  });
  cache.put('adsAccounts', JSON.stringify(list), ACCOUNT_CACHE_SECONDS);
  return list;
}

function adsReport_(payload) {
  var customer = String(payload.account || '').replace(/[^0-9]/g, '');
  if (!customer) throw new Error('광고 계정을 고르지 않았습니다.');

  var since = String(payload.since || '');
  var until = String(payload.until || '');
  if (!/^\d{4}-\d{2}-\d{2}$/.test(since) || !/^\d{4}-\d{2}-\d{2}$/.test(until)) {
    throw new Error('조회 기간이 올바르지 않습니다.');
  }

  var cache = CacheService.getScriptCache();
  var key = ['ads', customer, since, until].join('|');
  if (!payload.refresh) {
    var hit = cacheGet_(cache, key);
    if (hit) {
      var cached = JSON.parse(hit);
      cached.cached = true;
      return cached;
    }
  }

  var period = ' WHERE segments.date BETWEEN "' + since + '" AND "' + until + '"';

  var info = adsQuery_(customer,
    'SELECT customer.id, customer.descriptive_name, customer.currency_code, customer.time_zone FROM customer', 1);
  var account = (info[0] && info[0].customer) || {};

  var campaignRows = adsQuery_(customer,
    'SELECT campaign.id, campaign.name, campaign.status, campaign.advertising_channel_type, '
    + 'campaign.start_date_time, campaign.end_date_time, '
    + 'metrics.cost_micros, metrics.impressions, metrics.clicks, metrics.conversions, metrics.conversions_value FROM campaign' + period, 8);

  // 결과는 전환 카테고리로 나눠 받는다 (구매 · 장바구니 · 리드)
  var categoryRows = adsQuery_(customer,
    'SELECT campaign.id, segments.conversion_action_category, metrics.conversions FROM campaign'
    + period + ' AND metrics.conversions > 0', 8);

  var adGroupRows = adsQuery_(customer,
    'SELECT ad_group.id, ad_group.name, ad_group.status, campaign.id, '
    + 'metrics.cost_micros, metrics.impressions, metrics.clicks, metrics.conversions, metrics.conversions_value FROM ad_group' + period, 8);

  // 광고그룹 줄의 결과도 카테고리로 나눠 받는다.
  // 이걸 안 물으면 광고그룹의 구매 수가 늘 0 이라 CVR(구매) 이 전부 0% 로 보인다.
  var groupCategoryRows = adsQuery_(customer,
    'SELECT ad_group.id, segments.conversion_action_category, metrics.conversions FROM ad_group'
    + period + ' AND metrics.conversions > 0', 8);

  // 기간에 안 돌았어도 지금 켜져 있으면 목록에 넣는다
  var liveCampaigns = adsQuery_(customer,
    'SELECT campaign.id, campaign.name, campaign.status, campaign.advertising_channel_type, '
    + 'campaign.start_date_time, campaign.end_date_time, '
    + 'campaign_budget.amount_micros FROM campaign WHERE campaign.status = "ENABLED"', 5);
  var liveAdGroups = adsQuery_(customer,
    'SELECT ad_group.id, ad_group.name, ad_group.status, ad_group.cpc_bid_micros, campaign.id '
    + 'FROM ad_group WHERE ad_group.status = "ENABLED" AND campaign.status = "ENABLED"', 5);

  var byCategory = adsCategories_(categoryRows, function (row) {
    return String((row.campaign || {}).id);
  });
  var byGroupCategory = adsCategories_(groupCategoryRows, function (row) {
    return String((row.adGroup || {}).id);
  });

  var campaigns = {};
  campaignRows.forEach(function (row) {
    var campaign = row.campaign || {};
    var id = String(campaign.id);
    campaigns[id] = adsMetrics_(row, byCategory[id], {
      id: id,
      name: campaign.name || id,
      objective: campaign.advertisingChannelType || '',
      active: campaign.status === 'ENABLED',
      status: campaign.status || '',
      budget: 0, budgetKind: '',
      begin: adsDay_(campaign.startDateTime), end: adsDay_(campaign.endDateTime)
    });
  });
  liveCampaigns.forEach(function (row) {
    var campaign = row.campaign || {};
    var id = String(campaign.id);
    var entry = campaigns[id];
    if (!entry) {
      entry = adsMetrics_(null, null, {
        id: id, name: campaign.name || id, objective: campaign.advertisingChannelType || '',
        active: false, status: '', budget: 0, budgetKind: '',
        begin: adsDay_(campaign.startDateTime), end: adsDay_(campaign.endDateTime)
      });
      campaigns[id] = entry;
    }
    entry.active = true;
    entry.status = 'ENABLED';
    entry.begin = entry.begin || adsDay_(campaign.startDateTime);
    entry.end = entry.end || adsDay_(campaign.endDateTime);
    var budget = Number(((row.campaignBudget || {}).amountMicros) || 0) / 1000000;
    if (budget) { entry.budget = budget; entry.budgetKind = 'daily'; }
  });

  var adsets = {};
  adGroupRows.forEach(function (row) {
    var group = row.adGroup || {};
    var id = String(group.id);
    adsets[id] = adsMetrics_(row, byGroupCategory[id], {
      id: id,
      name: group.name || id,
      campaignId: String((row.campaign || {}).id || ''),
      objective: '',
      active: group.status === 'ENABLED',
      status: group.status || '',
      budget: 0, budgetKind: '', goal: ''
    });
  });
  liveAdGroups.forEach(function (row) {
    var group = row.adGroup || {};
    var id = String(group.id);
    var entry = adsets[id];
    if (!entry) {
      entry = adsMetrics_(null, null, {
        id: id, name: group.name || id, campaignId: String((row.campaign || {}).id || ''),
        objective: '', active: false, status: '', budget: 0, budgetKind: '', goal: ''
      });
      adsets[id] = entry;
    }
    entry.active = true;
    entry.status = 'ENABLED';
  });

  // 구글 광고그룹에는 집행 기간이 없다. 기간은 캠페인에만 있어 그 값을 물려받는다.
  // (그래서 같은 캠페인 아래 광고그룹은 모두 같은 날짜로 보인다)
  Object.keys(adsets).forEach(function (id) {
    var parent = campaigns[adsets[id].campaignId];
    adsets[id].begin = parent ? parent.begin : '';
    adsets[id].end = parent ? parent.end : '';
  });

  var result = {
    ok: true,
    source: 'google',
    account: {
      id: String(account.id || customer),
      name: account.descriptiveName || customer,
      currency: account.currencyCode || 'KRW',
      timezone: account.timeZone || ''
    },
    range: { since: since, until: until },
    campaigns: sortBySpend_(campaigns),
    adsets: sortBySpend_(adsets),
    fetchedAt: new Date().toISOString()
  };

  var text = JSON.stringify(result);
  cachePut_(cache, key, text, META_CACHE_SECONDS);
  return result;
}

// 전환 카테고리 줄(구매 · 장바구니 · 리드)을 id 별로 더한다. 캠페인 · 광고그룹 · 상세가 같이 쓴다.
function adsCategories_(rows, keyOf) {
  var out = {};
  (rows || []).forEach(function (row) {
    var id = keyOf(row);
    var slot = ADS_RESULT_CATEGORIES[(row.segments || {}).conversionActionCategory];
    if (!id || !slot) return;
    if (!out[id]) out[id] = { purchase: 0, addToCart: 0, lead: 0 };
    out[id][slot] += Number((row.metrics || {}).conversions || 0);
  });
  return out;
}

// 메타 쪽과 같은 모양으로 맞춘다. 화면이 두 매체를 같은 코드로 그린다.
// 구글의 클릭은 링크 클릭이라 linkClicks 에 그대로 넣는다.
function adsMetrics_(row, categories, base) {
  var metrics = (row && row.metrics) || {};
  base.spend = Number(metrics.costMicros || 0) / 1000000;
  base.impressions = Number(metrics.impressions || 0);
  base.clicks = Number(metrics.clicks || 0);
  base.linkClicks = base.clicks;
  base.purchase = categories ? categories.purchase : 0;
  base.addToCart = categories ? categories.addToCart : 0;
  base.lead = categories ? categories.lead : 0;
  base.custom = 0;                     // 구글은 커스텀 이벤트를 따로 주지 않는다
  base.reach = 0;                      // 도달 · 빈도는 보고서에 없다 (화면은 — 로 그린다)
  base.frequency = 0;
  /* 결과는 구매 하나만 센다 (메타와 같은 규칙 — 장바구니 · 리드는 칸으로만 남는다).
     구글은 캠페인이 무슨 전환으로 최적화하는지를 보고서에서 주지 않아 구매로 둔다. */
  base.slot = 'purchase';
  base.results = base.purchase;
  /* 전환 액션 분류가 비어 있는 계정은 구매 · 장바구니 · 리드가 다 0 으로 온다.
     그때만 전환수를 그대로 쓴다 — 구매가 0 인 것과 분류가 없는 것은 다르다. */
  if (!categories && metrics.conversions) base.results = Number(metrics.conversions);
  // 구매전환값 = 구글의 '전환 가치'. 구글도 이 값으로 ROAS 를 센다.
  base.revenue = Number(metrics.conversionsValue || 0);
  return base;
}

// 넣어 둔 속성이 무엇인지 이름만 보여 준다 (값은 길이만).
// 이름을 한 글자라도 다르게 적으면 '없습니다' 가 나오므로, 무엇이 들어와 있는지 보여 준다.
var ADS_PROPERTIES = [
  'GOOGLE_ADS_DEVELOPER_TOKEN', 'GOOGLE_ADS_CLIENT_ID', 'GOOGLE_ADS_CLIENT_SECRET',
  'GOOGLE_ADS_REFRESH_TOKEN', 'GOOGLE_ADS_LOGIN_CUSTOMER_ID'
];

function adsShape_() {
  var all = PropertiesService.getScriptProperties().getProperties();
  var used = {};
  var lines = ADS_PROPERTIES.map(function (name) {
    var names = adsNames_(name);
    for (var i = 0; i < names.length; i += 1) {
      var value = cleanToken_(all[names[i]]);
      if (!value) continue;
      used[names[i]] = true;
      return '  O ' + names[i] + ' (' + value.length + '자)';
    }
    return '  X ' + name;
  });
  var others = Object.keys(all).filter(function (key) {
    return !used[key] && key !== 'META_ACCESS_TOKEN';
  });
  if (others.length) lines.push('\n쓰이지 않는 속성: ' + others.join(', '));
  return lines.join('\n');
}

// 구글 연결 확인 — 시트 UTM 메뉴에서 부른다.
function checkGoogleAds() {
  var message;
  try {
    CacheService.getScriptCache().remove('adsAccounts');
    CacheService.getScriptCache().remove('adsAccessToken');
    var accounts = adsAccounts_();
    message = '연결됐습니다. 광고 계정 ' + accounts.length + '개\n\n'
      + accounts.map(function (account) {
        return '· ' + account.name + ' (' + account.accountId + ')' + (account.disabled ? ' · 중지됨' : '');
      }).join('\n');
  } catch (error) {
    message = '연결하지 못했습니다.\n\n' + (error && error.message ? error.message : error)
      + '\n\n넣어 둔 스크립트 속성\n' + adsShape_();
  }
  Logger.log(message);
  try { SpreadsheetApp.getUi().alert(message); } catch (ignore) { /* 로그로만 */ }
  return message;
}

/* ── 여러 광고그룹의 소재를 한 번에 ───────────────────────────────────
   행사별 결과의 [소재 보기] 는 붙인 파일에 실린 광고그룹마다 하나씩 물었다.
   한 행사에 광고그룹이 열댓 개면 이 웹앱을 열댓 번 다녀오는 셈인데,
   **아무 일도 안 하는 왕복 하나가 1.5~4초**다 (직접 재 봤다). 기다림의 대부분이
   매체가 아니라 그 왕복이었다.

   그래서 한 번에 받는다. 같은 매체 · 같은 계정끼리 묶어 **계정마다 한 번만**
   매체에 묻는다 — 광고그룹 열두 개가 한 계정이면 매체 호출도 열둘에서 하나가 된다.
   카카오처럼 보고서에 5.5초 간격이 걸린 매체는 그 간격도 한 번으로 끝난다.

   한 매체가 넘어져도 나머지는 그대로 준다 (까닭은 note 에 적어 올린다).        */
var MANY_CREATIVE_JOBS = 60;     // 한 번에 받을 광고그룹 수 (6분 제한 안에 들게)

// payload.adsets(목록) 또는 payload.adset(하나) 을 같은 모양으로 편다
function manyIds_(payload) {
  var raw = (payload && payload.adsets) || null;
  if (!raw || Object.prototype.toString.call(raw) !== '[object Array]') return [];
  var out = [];
  raw.forEach(function (one) {
    var id = String(one === null || one === undefined ? '' : one).trim();
    if (id && out.indexOf(id) < 0) out.push(id);
  });
  return out;
}

// 고른 id 만 남긴다. 매체가 거르기를 못 알아들어도 엉뚱한 줄이 섞이지 않게 하는 빗장이다.
function manyKeep_(rows, ids, field) {
  if (!ids.length) return rows;
  var want = {};
  ids.forEach(function (id) { want[String(id)] = true; });
  return rows.filter(function (row) { return !!want[String(row && row[field])]; });
}

function manyCreatives_(payload) {
  var jobs = (payload && payload.jobs) || [];
  if (!jobs.length) throw new Error('물어볼 광고그룹이 없습니다.');
  var since = String((payload && payload.since) || '');
  var until = String((payload && payload.until) || '');

  // 매체 × 계정으로 묶는다 (한 묶음이 매체 호출 한 번이다)
  var packs = {};
  var order = [];
  var asked = 0;
  jobs.forEach(function (one) {
    var source = String((one && one.source) || '').trim();
    var account = String((one && one.account) || '').trim();
    var adset = String((one && one.adset) || '').trim();
    if (!source || !adset) return;
    if (asked >= MANY_CREATIVE_JOBS) return;
    var key = source + '|' + account;
    if (!packs[key]) {
      packs[key] = { source: source, account: account, adsets: [],
        name: String((one && one.sourceName) || source) };
      order.push(key);
    }
    if (packs[key].adsets.indexOf(adset) < 0) { packs[key].adsets.push(adset); asked += 1; }
  });

  var rows = [];
  var notes = [];
  if (asked < jobs.length) {
    notes.push('광고그룹이 너무 많아 앞의 ' + asked + '개만 물었습니다 (' + jobs.length + '개 중).');
  }

  order.forEach(function (key) {
    var pack = packs[key];
    var ask = { account: pack.account, adsets: pack.adsets,
      since: since, until: until, refresh: !!(payload && payload.refresh),
      attribution: payload && payload.attribution };
    var body = null;
    try {
      if (pack.source === 'meta') body = metaCreatives_(ask);
      else if (pack.source === 'google') body = adsCreatives_(ask);
      else if (pack.source === 'kakao') body = kakaoCreatives_(ask);
      else if (pack.source === 'naver') body = naverCreatives_(ask);
      else if (pack.source === 'naverSa') body = naverSaCreatives_(ask);
      else { notes.push(pack.name + ' — 모르는 매체입니다: ' + pack.source); return; }
    } catch (error) {
      notes.push(pack.name + ' — ' + String((error && error.message) || error));
      return;
    }
    ((body && body.creatives) || []).forEach(function (one) {
      one.sourceName = pack.name;
      one.source = pack.source;
      rows.push(one);
    });
    if (body && body.notice) notes.push(pack.name + ' — ' + body.notice);
  });

  return { ok: true, rows: rows, notes: notes, packs: order.length, adsets: asked,
    range: { since: since, until: until }, fetchedAt: new Date().toISOString() };
}

/* ── 모든 계정에서 소재 찾기 (소재별 결과 · 전매체) ─────────────────────
   화면이 계정마다 보고서를 따로 부르면 그 왕복(1.5~4초)이 계정 수 × 매체 수만큼 쌓인다
   (메타 계정이 여덟이라 그것만 수십 초). 그래서 **매체 하나를 한 번에** 여기서 끝낸다:
     ① 계정을 다 훑어 광고그룹 이름에 검색어가 든 광고그룹을 찾고
     ② 걸린 계정만 그 광고그룹의 소재를 받는다.

   **고르는 규칙은 매체별 성과 전매체와 같다** — 광고그룹 이름만 본다 (브랜드검색만 소재 이름 ·
   광고그룹 이름 둘 다). 예전에는 캠페인 이름도 봤더니, 캠페인 이름에 검색어가 든 남의 광고그룹까지
   걸려 두 화면이 다른 숫자를 말했다.

   빨리 찾는 길 (보고서를 통째로 받지 않는다):
     메타    인사이트를 이름 조건(CONTAIN)으로 걸러 모든 계정을 한꺼번에(fetchAll)
     구글    계정마다 광고그룹 이름 한 줄짜리 질의를 한꺼번에(fetchAll) — 보고서는 질의가 일곱 번이다
     GFA     적재 시트를 **한 번만** 훑는다 (계정마다 두 번씩 훑던 것)
     브랜드검색 짜임새 · 숫자를 담아 둔 것에서 바로 거른다
     카카오   보고서로 찾는다 (이름으로 거르는 길이 없다) */
var FIND_LIMIT_GROUPS = 150;     // 매체 하나에서 받을 광고그룹 수
var FIND_CREATIVE_LIMIT = 300;   // 계정 하나에서 받을 소재 수 (보통은 120 — 찾을 때만 넉넉히)

function findHit_(words, name) {
  var text = String(name || '').toLowerCase();
  return words.some(function (w) { return text.indexOf(w) >= 0; });
}

function findMetaGroups_(accounts, words, since, until) {
  var range = JSON.stringify({ since: since, until: until });
  var jobs = [];
  accounts.forEach(function (acc) {
    var id = String(acc.id || '');
    if (id.indexOf('act_') !== 0) id = 'act_' + String(acc.accountId || id);
    words.forEach(function (w, wi) {
      jobs.push({ key: id + '|' + wi, account: id, path: '/' + id + '/insights',
        params: { level: 'adset', fields: 'adset_id,adset_name,spend', time_range: range,
          limit: 500, filtering: JSON.stringify([{ field: 'adset.name', operator: 'CONTAIN', value: w }]) } });
    });
  });
  var got = graphMany_(jobs);
  var out = {};
  var answered = 0;
  jobs.forEach(function (job) {
    var body = got[job.key];
    if (!body) return;
    answered += 1;
    (body.data || []).forEach(function (row) {
      // 메타가 대소문자를 어떻게 견주든 화면과 같은 규칙으로 한 번 더 본다
      if (!findHit_(words, row.adset_name)) return;
      if (!out[job.account]) out[job.account] = [];
      var id = String(row.adset_id || '');
      if (id && out[job.account].indexOf(id) < 0) out[job.account].push(id);
    });
  });
  return { groups: out, answered: answered, asked: jobs.length };
}

// 구글 — 계정마다 광고그룹 이름만 묻는 질의 하나를 한꺼번에 보낸다 (한 쪽 = 1만 줄까지)
function findAdsGroups_(accounts, words, since, until) {
  var token = adsAccessToken_();
  var dev = adsProperty_('GOOGLE_ADS_DEVELOPER_TOKEN');
  var login = adsProperty_('GOOGLE_ADS_LOGIN_CUSTOMER_ID').replace(/[^0-9]/g, '');
  var query = 'SELECT ad_group.id, ad_group.name FROM ad_group WHERE segments.date BETWEEN "'
    + since + '" AND "' + until + '" AND metrics.impressions > 0';
  var ids = accounts.map(function (acc) { return String(acc.accountId || acc.id).replace(/[^0-9]/g, ''); })
    .filter(function (id) { return !!id; });
  var answers = [];
  try {
    answers = UrlFetchApp.fetchAll(ids.map(function (id) {
      return { url: ADS_URL + '/customers/' + id + '/googleAds:search', method: 'post',
        contentType: 'application/json', muteHttpExceptions: true,
        headers: { Authorization: 'Bearer ' + token, 'developer-token': dev, 'login-customer-id': login },
        payload: JSON.stringify({ query: query }) };
    }));
  } catch (error) { answers = []; }
  var out = {};
  var notes = [];
  ids.forEach(function (id, i) {
    var response = answers[i];
    var rows = null;
    if (response && response.getResponseCode() < 400) {
      try {
        var body = JSON.parse(response.getContentText() || '{}');
        if (!body.nextPageToken) rows = body.results || [];
      } catch (ignore) { rows = null; }
    }
    if (rows === null) {
      // 한 쪽에 다 안 들어왔거나 실패했으면 그 계정만 예전 길로 (쪽을 넘기며) 받는다
      try { rows = adsQuery_(id, query, 8); }
      catch (error) { notes.push(id + ' — ' + String((error && error.message) || error)); return; }
    }
    rows.forEach(function (row) {
      var group = row.adGroup || {};
      if (!findHit_(words, group.name)) return;
      if (!out[id]) out[id] = [];
      var gid = String(group.id || '');
      if (gid && out[id].indexOf(gid) < 0) out[id].push(gid);
    });
  });
  return { groups: out, notes: notes };
}

// GFA — 시트를 한 번만 훑어 광고그룹(애셋그룹)을 고르고 그 소재를 바로 준다
function findNaver_(words, since, until, refresh) {
  // 시트를 통째로 훑는 일이라 담아 둔다 (적재하면 판 번호가 바뀌어 옛 값은 안 쓴다)
  var cache = CacheService.getScriptCache();
  var key = ['naverFind', naverStamp_(false), words.join(','), since, until].join('|');
  if (!refresh) {
    var hit0 = cacheGet_(cache, key);
    if (hit0) { try { return JSON.parse(hit0); } catch (ignore) { /* 다시 훑는다 */ } }
  }
  var result = findNaverScan_(words, since, until);
  cachePut_(cache, key, JSON.stringify(result), META_CACHE_SECONDS);
  return result;
}

function findNaverScan_(words, since, until) {
  var found = naverGather_('', since, until);
  var hit = {};
  ['AD_SET', 'ASSET_GROUP'].forEach(function (level) {
    var bucket = found.levels[level] || {};
    Object.keys(bucket).forEach(function (id) {
      if (findHit_(words, bucket[id].name)) hit[id] = true;
    });
  });
  var bucket = found.levels.CREATIVE || {};
  var rows = Object.keys(bucket).map(function (id) { return bucket[id]; })
    .filter(function (row) { return !!hit[String(row.adsetId)]; })
    .sort(function (a, b) { return b.spend - a.spend; });
  rows.forEach(function (row) { row.video = ''; row.source = 'naver'; });
  return { rows: rows, groups: Object.keys(hit).length };
}

// 브랜드검색 — 매체별 성과와 같게 소재 이름 · 광고그룹 이름 둘 다 본다 (꺼진 것도)
function findNaverSa_(words, since, until, refresh) {
  var body = naverSaCreatives_({ since: since, until: until, refresh: refresh, all: true });
  var groups = {};
  var rows = (body.creatives || []).filter(function (row) {
    if (!findHit_(words, row.name) && !findHit_(words, row.adsetName)) return false;
    groups[String(row.adsetId)] = true;
    return true;
  });
  rows.forEach(function (row) { row.source = 'naverSa'; });
  return { rows: rows, groups: Object.keys(groups).length };
}

function findCreatives_(payload) {
  var source = String((payload && payload.source) || '');
  var words = ((payload && payload.words) || []).map(function (w) { return String(w || '').trim().toLowerCase(); })
    .filter(function (w) { return !!w; });
  var since = String((payload && payload.since) || '');
  var until = String((payload && payload.until) || '');
  var refresh = !!(payload && payload.refresh);
  if (!words.length) throw new Error('찾을 말이 없습니다.');

  if (source === 'naver' || source === 'naverSa') {
    var quick = source === 'naver' ? findNaver_(words, since, until, refresh)
      : findNaverSa_(words, since, until, refresh);
    return { ok: true, source: source, rows: quick.rows, groups: quick.groups, accounts: 0,
      notes: [], fetchedAt: new Date().toISOString() };
  }

  var fns = {
    meta: [metaAccounts_, metaReport_, metaCreatives_],
    google: [adsAccounts_, adsReport_, adsCreatives_],
    kakao: [kakaoAccounts_, kakaoReport_, kakaoCreatives_]
  }[source];
  if (!fns) throw new Error('모르는 매체입니다: ' + source);

  var accounts = (fns[0]() || []).filter(function (one) { return one && !one.disabled; });
  var notes = [];
  var groups = {};          // 계정 → [광고그룹 id]
  var done = false;

  if (source === 'meta') {
    var fast = findMetaGroups_(accounts, words, since, until);
    groups = fast.groups;
    done = fast.answered === fast.asked;   // 하나라도 못 받았으면 보고서로 다시 찾는다
    if (!done) { groups = {}; notes.push('메타 이름 거르기가 일부 안 돼 보고서로 찾았습니다.'); }
  } else if (source === 'google') {
    var g = findAdsGroups_(accounts, words, since, until);
    groups = g.groups;
    notes = notes.concat(g.notes);
    done = true;
  }
  if (!done) {
    accounts.forEach(function (acc) {
      var id = String(acc.accountId || acc.id);
      try {
        var body = fns[1]({ account: id, since: since, until: until, refresh: refresh });
        (body.adsets || []).forEach(function (row) {
          if (!findHit_(words, row.name)) return;
          if (!groups[id]) groups[id] = [];
          if (groups[id].indexOf(String(row.id)) < 0) groups[id].push(String(row.id));
        });
      } catch (error) {
        notes.push((acc.name || id) + ' — ' + String((error && error.message) || error));
      }
    });
  }

  var rows = [];
  var count = 0;
  Object.keys(groups).forEach(function (id) {
    var ids = groups[id].slice(0, Math.max(FIND_LIMIT_GROUPS - count, 0));
    if (!ids.length) return;
    count += ids.length;
    /* 메타는 광고그룹 번호를 주소(filtering)에 싣는다. UrlFetchApp 은 주소를 2KB 까지만 보내므로
       20개씩 나눠 받는다. 구글은 본문(POST)이라, 카카오는 안에서 40개씩 나눠 묻는다. */
    var size = source === 'meta' ? 20 : ids.length;
    for (var at = 0; at < ids.length; at += size) {
      try {
        var body = fns[2]({ account: id, adsets: ids.slice(at, at + size), since: since, until: until,
          refresh: refresh, limit: FIND_CREATIVE_LIMIT });
        ((body && body.creatives) || []).forEach(function (one) { one.source = source; rows.push(one); });
        if (body && body.notice) notes.push(body.notice);
      } catch (error) {
        notes.push(id + ' — ' + String((error && error.message) || error));
      }
    }
  });
  var total = Object.keys(groups).reduce(function (n, id) { return n + groups[id].length; }, 0);
  if (total > count) notes.push('광고그룹이 많아 앞의 ' + count + '개만 받았습니다 (' + total + '개 중).');
  return { ok: true, source: source, rows: rows, groups: total, accounts: Object.keys(groups).length,
    notes: notes, fetchedAt: new Date().toISOString() };
}

// ── 소재별 결과 ────────────────────────────────────────────────────
// 캠페인 · 광고그룹을 고르면 그 안의 광고(소재)를 성과와 함께 돌려준다.
// 두 매체가 같은 모양으로 답한다: { id, name, thumbnail, spend, impressions, clicks, linkClicks, results … }

// 소재를 몇 개까지 돌려줄지. 광고비 순으로 자른다.
var CREATIVE_LIMIT = 120;

/* 동영상 평균 재생시간(초). 메타는 action_type 별로 나눠 주는데 우리가 볼 것은
   video_view 하나다. 이미지 소재는 이 칸이 아예 안 와서 0 이 된다. */
/* 동영상 재생 유지. 25 · 50 · 75 · 100% 지점까지 본 수를 그대로 담는다.
   평균 재생시간 하나로는 "어디서 떨어져 나가는지" 를 알 수 없다 —
   3초 평균이 앞에서 다 나간 것인지 고르게 본 것인지 가려야 소재를 고칠 수 있다.
   같은 조회에 함께 오는 칸이라 부르는 횟수는 늘지 않는다. */
var META_PLAY_FIELDS = [['p25', 'video_p25_watched_actions'],
  ['p50', 'video_p50_watched_actions'], ['p75', 'video_p75_watched_actions'],
  ['p100', 'video_p100_watched_actions']];

function metaPlays_(row) {
  var out = null;
  META_PLAY_FIELDS.forEach(function (pair) {
    var list = (row && row[pair[1]]) || [];
    var value = 0;
    for (var i = 0; i < list.length; i += 1) {
      if (String(list[i].action_type || '') === 'video_view') { value = Number(list[i].value || 0); break; }
    }
    if (!value && list.length) value = Number(list[0].value || 0);
    if (!value) return;
    if (!out) out = { p25: 0, p50: 0, p75: 0, p100: 0 };
    out[pair[0]] = value;
  });
  return out;   // 이미지 소재는 null 이다 (칸 자체를 안 그린다)
}

function metaWatch_(row) {
  var list = (row && row.video_avg_time_watched_actions) || [];
  for (var i = 0; i < list.length; i += 1) {
    if (String(list[i].action_type || '') === 'video_view') return Number(list[i].value || 0);
  }
  return list.length ? Number(list[0].value || 0) : 0;
}

function metaCreatives_(payload) {
  var account = String(payload.account || '').trim();
  if (!account) throw new Error('광고 계정을 고르지 않았습니다.');
  if (account.indexOf('act_') !== 0) account = 'act_' + account;

  var since = String(payload.since || '');
  var until = String(payload.until || '');
  if (!/^\d{4}-\d{2}-\d{2}$/.test(since) || !/^\d{4}-\d{2}-\d{2}$/.test(until)) {
    throw new Error('조회 기간이 올바르지 않습니다.');
  }

  // 고른 자리로 좁혀 묻는다. 광고그룹 > 캠페인 > 계정 차례.
  /* 광고그룹을 여럿 받으면 **계정에 한 번만** 묻고 거르기(filtering)로 좁힌다.
     하나씩 물으면 그 수만큼 메타를 다녀온다. */
  var many = manyIds_(payload);
  var scope = many.length ? account
    : String(payload.adset || payload.campaign || account).trim();
  var window = META_WINDOWS.indexOf(String(payload.attribution || '')) >= 0
    ? String(payload.attribution) : '';
  var cache = CacheService.getScriptCache();
  var cap = Math.min(Number(payload.limit) || CREATIVE_LIMIT, 500);
  var key = ['metaAds', scope, many.join(','), since, until, window || 'default', cap].join('|');
  if (!payload.refresh) {
    var hit = cacheGet_(cache, key);
    if (hit) {
      var cached = JSON.parse(hit);
      cached.cached = true;
      return cached;
    }
  }

  var range = JSON.stringify({ since: since, until: until });
  var ask = {
    level: 'ad',
    fields: 'account_id,ad_id,ad_name,adset_id,adset_name,campaign_id,campaign_name,spend,impressions,clicks,'
      + 'reach,frequency,'
      + 'inline_link_clicks,actions,catalog_segment_actions,action_values,catalog_segment_value,'
      + 'video_avg_time_watched_actions,video_p25_watched_actions,'
      + 'video_p50_watched_actions,video_p75_watched_actions,video_p100_watched_actions',
    time_range: range,
    limit: 200,
    use_unified_attribution_setting: 'true', action_attribution_windows: META_WINDOWS.join(',')
  };
  if (many.length) {
    ask.filtering = JSON.stringify([{ field: 'adset.id', operator: 'IN', value: many }]);
  }
  var rows = graphAll_('/' + scope + '/insights', ask, 8);
  /* 거르기를 못 알아들었을 때를 대비해 여기서 한 번 더 거른다 —
     조용히 계정 전체가 오면 남의 행사 소재가 섞인다. */
  rows = manyKeep_(rows, many, 'adset_id');

  var creatives = rows.map(function (row) {
    return metrics_(row, {
      id: String(row.ad_id),
      name: row.ad_name || String(row.ad_id),
      campaignId: row.campaign_id || '',
      campaignName: row.campaign_name || '',
      adsetId: row.adset_id || '',
      adsetName: row.adset_name || '',
      objective: '', active: false, status: '', thumbnail: '', video: '',
      // 동영상 평균 재생시간(초) · 소재노출위치 · 연령. 뒤의 둘은 아래에서 채운다.
      watch: metaWatch_(row), plays: metaPlays_(row)
    }, window);
  }).sort(function (a, b) { return b.spend - a.spend; }).slice(0, cap);

  // 돈을 쓴 광고의 소재만 가져온다 (한 번에 50개씩 id 로 물어본다)
  //   thumbnail_url 은 64x64 라 화면에서 뭉개진다. 그래서 큰 이미지를 차례로 찾는다.
  //     image_url → 인스타 미디어(1080px, 실제 소재) → 동영상 표지 → 게시물 이미지 → thumbnail_url
  //   게시물 이미지(full_picture)를 뒤로 둔 이유: 링크 게시물이면 소재가 아니라
  //   랜딩 페이지 미리보기 이미지가 온다.
  var ids = creatives.map(function (row) { return row.id; });
  var instagram = {};   // 광고 id → 인스타 미디어 id
  var videos = {};      // 광고 id → 동영상 id
  var stories = {};     // 광고 id → 게시물 id
  var made = graphIds_(ids, 'name,effective_status,creative{thumbnail_url,image_url,'
    + 'object_type,video_id,effective_instagram_media_id,effective_object_story_id}');
  creatives.forEach(function (row) {
    var found = made[row.id];
    if (!found) return;
    var creative = found.creative || {};
    row.thumbnail = creative.image_url || '';
    row.small = creative.thumbnail_url || '';
    row.video = creative.video_id || '';
    row.status = found.effective_status || '';
    row.active = found.effective_status === 'ACTIVE';
    if (found.name) row.name = found.name;
    if (creative.effective_instagram_media_id) instagram[row.id] = creative.effective_instagram_media_id;
    if (creative.video_id) videos[row.id] = creative.video_id;
    if (creative.effective_object_story_id) stories[row.id] = creative.effective_object_story_id;
  });

  /* 소재 줄의 결과도 **그 광고세트의 목표**를 따른다 (매체별 성과와 같은 규칙).
     소재에는 promoted_object 가 없어 광고세트에 물어 물려받는다. */
  var wantSets = [];
  creatives.forEach(function (row) {
    var one = String(row.adsetId || '');
    if (one && wantSets.indexOf(one) < 0) wantSets.push(one);
  });
  var slotOf = {};
  try {
    var goals = graphIds_(wantSets, 'promoted_object');
    wantSets.forEach(function (one) {
      if (goals[one]) slotOf[one] = metaSlotOf_(goals[one].promoted_object);
    });
  } catch (error) { /* 못 읽으면 구매로 둔다 */ }
  creatives.forEach(function (row) { metaPick_(row, slotOf[String(row.adsetId || '')]); });

  /* 동영상 소재는 인스타 media_url 이 **영상 파일(mp4)** 이라 <img> 에 넣으면 깨진 그림 아이콘이 뜬다 (12/15).
     그래서 동영상은 표지부터 찾는다 — 동영상 picture → 인스타 thumbnail_url → 게시물 full_picture. */
  var igPhoto = {};
  var igVideo = {};
  Object.keys(instagram).forEach(function (id) {
    if (videos[id]) igVideo[id] = instagram[id]; else igPhoto[id] = instagram[id];
  });
  fillBigPictures_(creatives, igPhoto, 'media_url');
  fillBigPictures_(creatives, videos, 'picture');
  fillBigPictures_(creatives, igVideo, 'thumbnail_url');
  fillBigPictures_(creatives, stories, 'full_picture');

  // 큰 이미지를 못 찾은 줄은 작은 썸네일이라도 쓴다
  creatives.forEach(function (row) {
    if (!row.thumbnail) row.thumbnail = row.small || '';
    delete row.small;
  });

  var result = {
    ok: true,
    source: 'meta',
    scope: scope,
    range: { since: since, until: until },
    attribution: window,
    creatives: creatives,
    fetchedAt: new Date().toISOString()
  };
  var text = JSON.stringify(result);
  // 소재가 하나도 없는 답은 짧게만 담아 둔다. 매체가 이따금 빈 목록을 주는데,
  // 그것을 5분 담아 두면 그 사이 화면에는 '소재 없음' 만 보인다 (구글에서 그랬다).
  var keep = creatives.length ? META_CACHE_SECONDS : 30;
  cachePut_(cache, key, text, keep);
  return result;
}

// 광고 id → (게시물 id · 동영상 id) 를 받아 큰 이미지 주소를 채운다.
// 볼 수 없는 게시물이 섞여 있어도 나머지는 채운다.
function fillBigPictures_(creatives, map, field) {
  // 아직 큰 이미지를 못 찾은 줄만 물어본다. 앞 단계에서 다 채웠으면 한 번도 부르지 않는다.
  var need = {};
  creatives.forEach(function (row) {
    if (!row.thumbnail && map[row.id]) need[map[row.id]] = true;
  });
  var ids = Object.keys(need);
  if (!ids.length) return;

  var pictures = {};
  var packs = [];
  var jobs = [];
  for (var at = 0; at < ids.length; at += 50) {
    packs.push(ids.slice(at, at + 50));
    jobs.push({ key: 'p' + packs.length, path: '/',
      params: { ids: packs[packs.length - 1].join(','), fields: field } });
  }
  var got = graphMany_(jobs);
  var again = [];
  packs.forEach(function (chunk, i) {
    var body = got['p' + (i + 1)];
    if (!body) {
      /* 볼 수 없는 게시물(다른 페이지 것)이 하나라도 섞이면 묶음이 통째로 실패한다.
         그럴 때는 하나씩 되짚되 이것도 한꺼번에 보낸다 — 하나씩 다녀오면 40번이다.
         너무 커지지 않게 앞쪽 40개까지만 본다. */
      chunk.slice(0, 40).forEach(function (id) {
        again.push({ key: id, path: '/' + id, params: { fields: field } });
      });
      return;
    }
    Object.keys(body).forEach(function (id) {
      if (body[id] && body[id][field]) pictures[id] = body[id][field];
    });
  });
  if (again.length) {
    var one = graphMany_(again);
    Object.keys(one).forEach(function (id) {
      if (one[id] && one[id][field]) pictures[id] = one[id][field];
    });
  }

  creatives.forEach(function (row) {
    if (row.thumbnail) return;
    var found = pictures[map[row.id]];
    if (found) row.thumbnail = found;
  });
}

function adsCreatives_(payload) {
  var customer = String(payload.account || '').replace(/[^0-9]/g, '');
  if (!customer) throw new Error('광고 계정을 고르지 않았습니다.');

  var since = String(payload.since || '');
  var until = String(payload.until || '');
  if (!/^\d{4}-\d{2}-\d{2}$/.test(since) || !/^\d{4}-\d{2}-\d{2}$/.test(until)) {
    throw new Error('조회 기간이 올바르지 않습니다.');
  }

  var campaign = String(payload.campaign || '').replace(/[^0-9]/g, '');
  var adGroup = String(payload.adset || '').replace(/[^0-9]/g, '');
  // 광고그룹을 여럿 받으면 한 질의로 묶는다 (GAQL 의 IN)
  var many = manyIds_(payload).map(function (one) {
    return String(one).replace(/[^0-9]/g, '');
  }).filter(function (one) { return !!one; });
  var cache = CacheService.getScriptCache();
  var cap = Math.min(Number(payload.limit) || CREATIVE_LIMIT, 500);
  var key = ['adsAds', customer, campaign, adGroup, many.join(','), since, until, cap].join('|');
  if (!payload.refresh) {
    var hit = cacheGet_(cache, key);
    if (hit) {
      var cached = JSON.parse(hit);
      cached.cached = true;
      return cached;
    }
  }

  var where = ' WHERE segments.date BETWEEN "' + since + '" AND "' + until + '"'
    + (campaign ? ' AND campaign.id = ' + campaign : '')
    + (many.length ? ' AND ad_group.id IN (' + many.join(',') + ')'
      : (adGroup ? ' AND ad_group.id = ' + adGroup : ''));

  // 그 기간에 실제로 돈 광고만 본다. (노출 0 인 줄까지 오면 목록이 빈 카드로 덮인다)
  var rows = adsQuery_(customer,
    'SELECT ad_group_ad.ad.id, ad_group_ad.ad.name, ad_group_ad.ad.type, ad_group_ad.status, '
    + 'ad_group_ad.ad.video_responsive_ad.videos, '
    + 'ad_group.id, ad_group.name, campaign.id, campaign.name, '
    + 'metrics.cost_micros, metrics.impressions, metrics.clicks, metrics.conversions, metrics.conversions_value FROM ad_group_ad'
    + where + ' AND metrics.impressions > 0', 8);

  var categoryRows = adsQuery_(customer,
    'SELECT ad_group_ad.ad.id, segments.conversion_action_category, metrics.conversions FROM ad_group_ad'
    + where + ' AND metrics.conversions > 0', 8);

  var assetRows = adsQuery_(customer,
    'SELECT ad_group_ad.ad.id, ad_group_ad_asset_view.field_type, asset.type, '
    + 'asset.image_asset.full_size.url, asset.image_asset.full_size.width_pixels, '
    + 'asset.youtube_video_asset.youtube_video_id FROM ad_group_ad_asset_view'
    + where + ' AND asset.type IN ("IMAGE","YOUTUBE_VIDEO")', 8);

  var byCategory = {};
  categoryRows.forEach(function (row) {
    var id = String((((row.adGroupAd || {}).ad) || {}).id);
    var slot = ADS_RESULT_CATEGORIES[(row.segments || {}).conversionActionCategory];
    if (!slot) return;
    if (!byCategory[id]) byCategory[id] = { purchase: 0, addToCart: 0, lead: 0 };
    byCategory[id][slot] += Number((row.metrics || {}).conversions || 0);
  });

  // 광고마다 미리보기 이미지 하나를 고른다.
  // 반응형 광고에는 **로고**도 애셋으로 들어 있어서, 먼저 잡히는 것을 쓰면 로고가 뜬다.
  // 그래서 소재 이미지 자리(field_type)만 쓰고 로고는 아예 뺀다.
  var thumbs = {};
  assetRows.forEach(function (row) {
    var id = String((((row.adGroupAd || {}).ad) || {}).id);
    var asset = row.asset || {};
    var field = String((row.adGroupAdAssetView || {}).fieldType || '');
    if (!thumbs[id]) thumbs[id] = { thumbnail: '', video: '', rank: 99 };

    if (asset.type === 'YOUTUBE_VIDEO' && !thumbs[id].video) {
      thumbs[id].video = (asset.youtubeVideoAsset || {}).youtubeVideoId || '';
      return;
    }
    if (asset.type !== 'IMAGE') return;
    if (field.indexOf('LOGO') >= 0) return;   // 로고는 소재가 아니다

    var rank = ADS_IMAGE_FIELDS.indexOf(field);
    if (rank < 0) rank = ADS_IMAGE_FIELDS.length;   // 모르는 자리는 뒤로
    if (rank >= thumbs[id].rank) return;
    var url = ((asset.imageAsset || {}).fullSize || {}).url || '';
    if (!url) return;
    thumbs[id].thumbnail = url;
    thumbs[id].rank = rank;
  });

  // 동영상 캠페인(VIDEO_RESPONSIVE_AD)은 애셋 뷰에 안 잡히는 일이 많다.
  // 광고에 적힌 영상 애셋 id 로 직접 물어 유튜브 id 와 제목을 받는다.
  var videoAssets = {};
  rows.forEach(function (row) {
    var ad = ((row.adGroupAd || {}).ad) || {};
    var list = ((ad.videoResponsiveAd || {}).videos) || [];
    var ids = list.map(function (item) {
      return String(item.asset || '').split('/').pop();
    }).filter(Boolean);
    if (ids.length) videoAssets[String(ad.id)] = ids;
  });

  var missing = [];
  Object.keys(videoAssets).forEach(function (adId) {
    var found = thumbs[adId];
    if (found && (found.thumbnail || found.video)) return;
    videoAssets[adId].forEach(function (assetId) {
      if (missing.indexOf(assetId) < 0) missing.push(assetId);
    });
  });

  var videoById = {};
  if (missing.length) {
    adsQuery_(customer, 'SELECT asset.id, asset.youtube_video_asset.youtube_video_id, '
      + 'asset.youtube_video_asset.youtube_video_title FROM asset WHERE asset.id IN ('
      + missing.slice(0, 200).join(',') + ')', 3).forEach(function (row) {
      var asset = row.asset || {};
      var youtube = asset.youtubeVideoAsset || {};
      if (youtube.youtubeVideoId) {
        videoById[String(asset.id)] = { video: youtube.youtubeVideoId, title: youtube.youtubeVideoTitle || '' };
      }
    });
  }

  var creatives = rows.map(function (row) {
    var ad = ((row.adGroupAd || {}).ad) || {};
    var id = String(ad.id);
    var thumb = thumbs[id] || { thumbnail: '', video: '' };

    // 애셋 뷰에 없던 동영상을 여기서 채운다
    var title = '';
    if (!thumb.thumbnail && !thumb.video) {
      (videoAssets[id] || []).forEach(function (assetId) {
        var found = videoById[assetId];
        if (!found || thumb.video) return;
        thumb = { thumbnail: thumb.thumbnail, video: found.video };
        title = found.title;
      });
    }

    // 반응형 광고는 이름이 비어 있는 일이 많다. 영상 제목 → 유형 + id 차례로 적는다.
    var name = ad.name || title || (ad.type ? ad.type + ' ' + id : id);
    var entry = adsMetrics_(row, byCategory[id], {
      id: id,
      name: name,
      campaignId: String((row.campaign || {}).id || ''),
      campaignName: (row.campaign || {}).name || '',
      adsetId: String((row.adGroup || {}).id || ''),
      adsetName: (row.adGroup || {}).name || '',
      objective: ad.type || '',
      active: (row.adGroupAd || {}).status === 'ENABLED',
      status: (row.adGroupAd || {}).status || '',
      thumbnail: thumb.thumbnail,
      video: thumb.video
    });
    // 유튜브 영상뿐이면 유튜브 썸네일을 쓴다
    if (!entry.thumbnail && entry.video) {
      entry.thumbnail = 'https://img.youtube.com/vi/' + entry.video + '/mqdefault.jpg';
    }
    return entry;
  }).sort(function (a, b) { return b.spend - a.spend; }).slice(0, cap);

  var result = {
    ok: true,
    source: 'google',
    scope: adGroup || campaign || customer,
    range: { since: since, until: until },
    creatives: creatives,
    fetchedAt: new Date().toISOString()
  };
  var text = JSON.stringify(result);
  // 소재가 하나도 없는 답은 짧게만 담아 둔다. 매체가 이따금 빈 목록을 주는데,
  // 그것을 5분 담아 두면 그 사이 화면에는 '소재 없음' 만 보인다 (구글에서 그랬다).
  var keep = creatives.length ? META_CACHE_SECONDS : 30;
  cachePut_(cache, key, text, keep);
  return result;
}

// ── 광고비에서 부가세 빼기 (네이버 GFA · 브랜드검색) ──────────────────────
// 네이버 GFA 의 보고서 광고비와, 사람이 적는 브랜드검색 광고비는 부가세를 포함한 금액이다.
// 화면에는 **공급가**(부가세 별도)를 쓴다 — 다른 매체가 그 기준이라 그래야 견줄 수 있다.
//
//   포함액 = 공급가 × 1.1   →   공급가 = 포함액 ÷ 1.1
//
// 10% 를 '곱해서 빼면' 90% 가 되는데 공급가는 90.909…% 다. 1% 가 어긋나므로 나눈다.
// (110,000원짜리의 공급가는 99,000원이 아니라 100,000원이다)
//
// **빼는 건 읽을 때만 한다.** 시트에는 적힌 값이 그대로 남아 매체 화면 · 계약서와
// 맞춰 볼 수 있다. 메타 · 구글 · 카카오모먼트는 손대지 않는다 — 매체가 준 값 그대로다.
var SPEND_VAT_RATE = 1.1;

function netSpend_(value) {
  return Number(value || 0) / SPEND_VAT_RATE;
}

// ── 카카오모먼트 성과 조회 (매체별 성과 · 소재별 결과의 카카오 탭) ──────────
// 어드민 키로는 부를 수 없다. 카카오모먼트는 '비즈니스 토큰' 만 받는다.
//   get_kakao_business_token.py 로 한 번 받아
//   Apps Script 편집기 → 프로젝트 설정 → 스크립트 속성 → KAKAO_BUSINESS_TOKEN 에 넣는다.
// 비즈니스 토큰에는 리프레시가 없다. 한 번 넣어 두면 계속 쓴다. (자주 재발급하면 막힌다)
var KAKAO_URL = 'https://apis.moment.kakao.com/openapi/v4';

// 보고서에 담아 달라고 할 지표 묶음.
//   BASIC                노출 · 클릭 · 비용
//   MESSAGE              카카오톡 채널 메시지(CRM) 의 열람 · 클릭 — 이걸 빼면 메시지 캠페인이
//                        광고비만 있고 노출 · 클릭이 0 으로 보인다 (메시지는 노출 개념이 없다)
//   PIXEL_SDK_CONVERSION 픽셀 전환
var KAKAO_METRICS = 'BASIC,MESSAGE,PIXEL_SDK_CONVERSION';

// 카카오는 보고서를 한 번에 31일까지만 준다.
var KAKAO_MAX_DAYS = 31;

// 한 번에 물어볼 수 있는 개수 (카카오가 정해 둔 값)
var KAKAO_CAMPAIGN_CHUNK = 5;    // campaigns/report 의 campaignId
var KAKAO_ADGROUP_CHUNK = 40;    // adGroups/report 의 adGroupId

// 광고그룹까지 파고들 캠페인 수. 광고비가 큰 쪽부터 본다. (호출 제한 때문에 끝을 둔다)
// 보고서는 5초에 한 번이라 이 수가 곧 기다리는 시간이다. 5개면 보고서 한 번으로 끝난다.
var KAKAO_CAMPAIGN_LIMIT = 5;
// 소재 미리보기 이미지 · 문구를 물어볼 개수. 소재마다 한 번 부른다.
// 60개까지 물었더니 카카오가 호출량으로 막아 전부 비어 돌아왔다.
// 화면에서 실제로 보는 건 광고비 위쪽 몇 개라 그만큼만 본다.
var KAKAO_CREATIVE_LOOKUP = 40;
// 소재의 미리보기 · 문구는 기간과 상관없는 값이다. 한 번 받아 두면 다시 물을 이유가 없어
// 길게 담아 둔다. 담아 둔 것은 조회 개수에서 세지 않으므로, 두어 번 돌면 소재 전부가 채워진다.
// (첫 조회가 90초 가까이 걸리던 것도 이 캐시로 짧아진다)
var KAKAO_CREATIVE_CACHE_SECONDS = 21600;   // 6시간

// 캠페인 목록(/campaigns)은 id · 이름 · 상태만 준다. **유형(campaignType)과 예산은 없다.**
// 그 두 값은 단건 조회(/campaigns/{id})에만 있다. 계정에 캠페인이 260개가 넘어
// 전부 물을 수는 없으니, 광고비가 큰 쪽만 채운다. (목록에 유형 필터를 붙여도 무시된다)
var KAKAO_TYPE_LOOKUP = 12;
// 카카오톡 채널 메시지(CRM) 캠페인의 유형. 소재별 결과에서는 이 캠페인을 뺀다.
var KAKAO_MESSAGE_TYPE = 'TALK_CHANNEL';
// 캠페인 이름에 이 낱말이 들어가면 CRM 으로 본다. 팀이 이름에 CRM 을 붙여 쓰고 있어
// 유형을 물어보지 않아도 가려낼 수 있다 — 유형은 광고비 큰 12개만 채우므로 이 규칙이 더 넓다.
// 계정의 261개 캠페인 중 이름에 crm 이 든 16개가 모두 TALK_CHANNEL 이었다 (헛걸림 없음).
var KAKAO_CRM_MARK = 'crm';
// 광고그룹에 설정해 둔 집행 기간은 목록(/adGroups)에 없다. 단건 조회에만 있어
// 광고비가 있는 쪽만 정해 둔 수만큼 물어본다. 기간은 자주 안 바뀌어 길게 담아 둔다.
var KAKAO_SCHEDULE_LOOKUP = 20;
var KAKAO_SCHEDULE_CACHE_SECONDS = 21600;   // 6시간

// 이 캠페인이 카카오톡 채널 메시지(CRM)인가. 세 가지로 본다.
//   1. 이름에 CRM  ← 가장 넓다. 유형을 안 물어봐도 걸린다
//   2. 유형이 TALK_CHANNEL  ← 이름에 CRM 을 안 붙인 것 (moment_..._250404message 같은 줄)
//   3. 노출 없이 열람(msg_open)만 온 줄  ← 위 둘을 다 못 잡았을 때의 대비
function kakaoIsCrm_(row) {
  if (!row) return false;
  if (String(row.name || '').toLowerCase().indexOf(KAKAO_CRM_MARK) >= 0) return true;
  if (row.objective === KAKAO_MESSAGE_TYPE) return true;
  return !!row.message;
}

// 결과로 세는 전환. 카카오는 같은 전환을 어트리뷰션 기간별로 나눠서 준다.
//   conv_purchase_1d · conv_purchase_7d   구매 수
//   conv_add_to_cart_1d · _7d             장바구니 수
//   conv_signup_1d · _7d                  가입 수
// 뒤에 _q_ 가 붙으면 수량, _p_ 가 붙으면 금액, _rate 는 전환율이라 개수로 세지 않는다.
var KAKAO_RESULT_FIELDS = {
  purchase: 'conv_purchase_',
  addToCart: 'conv_add_to_cart_',
  lead: 'conv_signup_'
};

// 구매전환값. 개수(conv_purchase_1d)와 같은 전환의 **금액** 자리다.
//   _p_ 금액 · _q_ 수량 · _per_cost 광고비 대비(=ROAS, 카카오가 이미 %로 준다)
// ROAS 는 우리가 전환값 ÷ 광고비 로 다시 센다 — 매체마다 같은 방법으로 세야 견줄 수 있다.
var KAKAO_VALUE_FIELD = 'conv_purchase_p_';

// 화면에서 고를 수 있는 어트리뷰션 기간 (1일 클릭 · 7일 클릭)
var KAKAO_ATTRIBUTIONS = ['1d', '7d'];
var KAKAO_DEFAULT_ATTRIBUTION = '7d';

function kakaoWindow_(value) {
  var wanted = String(value || '');
  return KAKAO_ATTRIBUTIONS.indexOf(wanted) >= 0 ? wanted : KAKAO_DEFAULT_ATTRIBUTION;
}

function kakaoToken_() {
  var token = cleanToken_(PropertiesService.getScriptProperties().getProperty('KAKAO_BUSINESS_TOKEN'));
  if (!token) {
    throw new Error('KAKAO_BUSINESS_TOKEN 스크립트 속성이 없습니다. '
      + 'get_kakao_business_token.py 로 비즈니스 토큰을 받아 '
      + 'Apps Script 편집기 → 프로젝트 설정 → 스크립트 속성에 넣어 주세요. (어드민 키로는 부를 수 없습니다)');
  }
  return token;
}

// 카카오는 자주 부르면 막는다. **보고서는 앱 기준 5초에 한 번**이라 그 간격을 코드가 지킨다.
// 목록(/campaigns · /adGroups · /creatives)은 그 제한을 받지 않아 짧게만 쉰다.
var KAKAO_REPORT_GAP = 5500;
var KAKAO_LIST_GAP = 200;
var kakaoLastCall = 0;
var kakaoLastReport = 0;

// 보고서 간격은 **앞선 보고서** 기준으로만 잰다.
// 앞서는 아무 호출이나 기준으로 삼았는데, 그러면 목록을 한 번 부를 때마다 다음 보고서가
// 5초 뒤로 밀렸다. 목록 · 단건은 보고서 제한과 무관하다 (29개를 동시에 불러도 안 막힌다).
// 이 한 줄이 매체별 성과에서 10초쯤을 그냥 잡아먹고 있었다.
function kakaoWait_(gap, isReport) {
  var since = isReport ? kakaoLastReport : kakaoLastCall;
  var rest = (gap || 0) - (Date.now() - since);
  if (rest > 0) Utilities.sleep(rest);
  kakaoLastCall = Date.now();
  if (isReport) kakaoLastReport = kakaoLastCall;
}

// adAccountId 는 쿼리가 아니라 헤더로 보낸다. (계정 목록만 헤더 없이 부른다)
function kakao_(path, params, adAccountId, gap, tried) {
  // 보고서는 5.5초, 목록은 0.2초를 지킨다. (gap 을 주면 그 값을 쓴다)
  var isReport = String(path).indexOf('/report') >= 0;
  kakaoWait_(gap === undefined ? (isReport ? KAKAO_REPORT_GAP : KAKAO_LIST_GAP) : gap, isReport);

  var query = [];
  Object.keys(params || {}).forEach(function (key) {
    var value = params[key];
    if (value === undefined || value === null || value === '') return;
    query.push(encodeURIComponent(key) + '=' + encodeURIComponent(value));
  });
  var headers = { Authorization: 'Bearer ' + kakaoToken_() };
  if (adAccountId) headers.adAccountId = String(adAccountId);

  var response = UrlFetchApp.fetch(KAKAO_URL + path + (query.length ? '?' + query.join('&') : ''),
    { method: 'get', muteHttpExceptions: true, headers: headers });
  var body = {};
  try { body = JSON.parse(response.getContentText() || '{}'); } catch (error) { body = {}; }
  var code = response.getResponseCode();

  // 너무 자주 불렀다. 한 번만 쉬었다가 다시 물어본다.
  // 그래도 막히면 점점 길게 쉬며 세 번까지 되짚는다.
  var turn = (tried || 0) + 1;
  if (code === 429 && turn <= 3) return kakao_(path, params, adAccountId, KAKAO_REPORT_GAP * turn, turn);

  if (code >= 400) {
    // 카카오는 'KakaoMomentException' 처럼 뭉뚱그린 이름만 줄 때가 있다.
    // 어느 요청이 왜 막혔는지 알 수 있게 부른 자리와 응답을 그대로 실어 보낸다.
    var reason = body.msg || body.message || (body.extras && body.extras.msg) || '';
    var detail = JSON.stringify(body).slice(0, 400);
    if (!reason || reason === 'KakaoMomentException') reason = detail;
    else if (detail.indexOf(reason) < 0 || detail.length > reason.length + 20) reason += ' · ' + detail;
    if (code === 401) reason += ' (비즈니스 토큰이 만료됐거나 잘못됐습니다)';
    if (code === 403) reason += ' (앱에 카카오모먼트 권한이 없거나, 인가한 계정이 이 광고계정의 멤버가 아닙니다)';
    throw new Error('카카오모먼트 API (HTTP ' + code + ') ' + path + ': ' + reason);
  }
  return body;
}

// 주소 만들기 — 한꺼번에 부를 때도 같은 규칙을 쓴다.
function kakaoUrl_(path, params) {
  var query = [];
  Object.keys(params || {}).forEach(function (key) {
    var value = params[key];
    if (value === undefined || value === null || value === '') return;
    query.push(encodeURIComponent(key) + '=' + encodeURIComponent(value));
  });
  return KAKAO_URL + path + (query.length ? '?' + query.join('&') : '');
}

// 목록 · 단건 조회를 **한꺼번에** 부른다. 직접 재 본 값이다:
//   소재 단건 29개를 하나씩 → 0.16초 × 29 + 우리가 넣은 간격 0.6초 × 29 = 22초
//   소재 단건 29개를 한꺼번에 → 0.33초
// 카카오가 막는 건 **보고서뿐**이다. 보고서는 1초 뒤에 다시 부르면 429 를 준다
// ('허용된 API 요청을 초과하였습니다'). 그래서 보고서만 5.5초 간격을 지키고,
// 목록 · 단건은 이 함수로 한꺼번에 부른다.
var KAKAO_FETCH_CHUNK = 25;

function kakaoMany_(jobs, account) {
  var out = {};
  var token = kakaoToken_();
  for (var at = 0; at < jobs.length; at += KAKAO_FETCH_CHUNK) {
    var chunk = jobs.slice(at, at + KAKAO_FETCH_CHUNK);
    var requests = chunk.map(function (job) {
      var headers = { Authorization: 'Bearer ' + token };
      if (account) headers.adAccountId = String(account);
      return {
        url: kakaoUrl_(job.path, job.params),
        method: 'get',
        muteHttpExceptions: true,
        headers: headers
      };
    });
    var answers = [];
    try {
      answers = UrlFetchApp.fetchAll(requests);
    } catch (error) {
      answers = [];   // 한 묶음이 통째로 실패해도 나머지 묶음은 시도한다
    }
    chunk.forEach(function (job, i) {
      var response = answers[i];
      if (!response || response.getResponseCode() >= 400) return;
      try {
        out[job.key] = JSON.parse(response.getContentText() || 'null');
      } catch (ignore) { /* 이 줄만 건너뛴다 */ }
    });
    kakaoLastCall = Date.now();
  }
  return out;
}

// 목록 응답은 content · data · 배열 중 하나로 온다.
function kakaoList_(body) {
  if (!body) return [];
  if (Array.isArray(body)) return body;
  if (Array.isArray(body.content)) return body.content;
  if (Array.isArray(body.data)) return body.data;
  return [];
}

// 보고서 한 줄에서 결과 수를 센다. window 는 '1d' · '7d'.
function kakaoResults_(metrics, window) {
  var suffix = kakaoWindow_(window);
  var out = { purchase: 0, addToCart: 0, lead: 0 };
  if (!metrics) return out;
  Object.keys(KAKAO_RESULT_FIELDS).forEach(function (key) {
    var stem = KAKAO_RESULT_FIELDS[key];
    var value = metrics[stem + suffix];
    // 고른 기간이 안 담겨 오면 다른 기간이라도 쓴다
    if (typeof value !== 'number') {
      for (var i = 0; i < KAKAO_ATTRIBUTIONS.length; i += 1) {
        var other = metrics[stem + KAKAO_ATTRIBUTIONS[i]];
        if (typeof other === 'number') { value = other; break; }
      }
    }
    out[key] = typeof value === 'number' ? value : 0;
  });
  return out;
}

function kakaoValue_(metrics, window) {
  if (!metrics) return 0;
  var value = metrics[KAKAO_VALUE_FIELD + kakaoWindow_(window)];
  if (typeof value !== 'number') {
    for (var i = 0; i < KAKAO_ATTRIBUTIONS.length; i += 1) {
      var other = metrics[KAKAO_VALUE_FIELD + KAKAO_ATTRIBUTIONS[i]];
      if (typeof other === 'number') { value = other; break; }
    }
  }
  return typeof value === 'number' ? value : 0;
}

// 메타 · 구글과 같은 모양으로 맞춘다. 카카오의 클릭은 한 가지라 linkClicks 에 그대로 넣는다.
function kakaoMetrics_(metrics, base, window) {
  var found = metrics || {};
  // 카카오모먼트는 매체가 준 값을 그대로 쓴다 (메타 · 구글과 같게)
  base.spend = Number(found.cost || 0);
  base.impressions = Number(found.imp || 0);
  base.clicks = Number(found.click || 0);
  // 카카오톡 채널 메시지(CRM) 캠페인은 노출 · 클릭이 없고 열람(msg_open) · 클릭(msg_click) 으로 온다.
  // 그대로 두면 광고비만 있고 노출 0 인 줄이 되어 CTR · CPC 가 빈칸이 된다.
  // 한 줄에 둘이 함께 오지는 않으므로, 없을 때만 메시지 값을 그 자리에 넣는다.
  base.message = !base.impressions && Number(found.msg_open || 0) > 0;
  if (base.message) {
    base.impressions = Number(found.msg_open || 0);
    base.clicks = Number(found.msg_click || 0);
  }
  base.linkClicks = base.clicks;
  // 어트리뷰션 기간별 결과도 함께 담는다 (화면에서 결과 옆에 붙여 보여 준다)
  base.attribution = kakaoWindow_(window);
  var counted = kakaoResults_(found, window);
  base.purchase = counted.purchase;
  base.addToCart = counted.addToCart;
  base.lead = counted.lead;
  base.custom = 0;                     // 카카오는 커스텀 이벤트를 따로 주지 않는다
  base.reach = 0;                      // 도달 · 빈도는 보고서에 없다 (화면은 — 로 그린다)
  base.frequency = 0;
  /* 결과는 구매 하나만 센다 (메타와 같은 규칙). 카카오모먼트는 전환 목표가 'CONVERSION'
     하나뿐이라 무슨 이벤트로 최적화하는지를 알려 주지 않는다 — 구매로 둔다. */
  base.slot = 'purchase';
  base.results = base.purchase;
  base.revenue = kakaoValue_(found, window);
  // 1일 · 7일을 둘 다 담는다 (행사별 결과에서 골라 보려고 — 메타 metaWindows_ 와 같은 모양)
  base.windows = {};
  KAKAO_ATTRIBUTIONS.forEach(function (w) {
    var each = kakaoResults_(found, w);
    base.windows[w] = { purchase: each.purchase, addToCart: each.addToCart, lead: each.lead,
      custom: 0, results: each.purchase, revenue: kakaoValue_(found, w) };
  });
  return base;
}

// 보고서 줄을 id 로 모은다. 같은 id 가 여러 줄로 나뉘어 오면 더한다.
// 카카오가 dimensions 의 키를 campaign_id 로 줄 때도 campaignId 로 줄 때도 있어 둘 다 받는다.
function kakaoDimension_(dimensions, idField) {
  var camel = idField.replace(/_([a-z])/g, function (all, letter) { return letter.toUpperCase(); });
  var value = dimensions[idField] || dimensions[camel];
  if (value) return String(value);
  // 그래도 못 찾으면 id 로 끝나는 칸을 찾아 쓴다 (키 이름이 또 바뀌어도 버티게)
  var keys = Object.keys(dimensions);
  for (var i = 0; i < keys.length; i += 1) {
    if (/(_id|Id)$/.test(keys[i]) && dimensions[keys[i]]) return String(dimensions[keys[i]]);
  }
  return '';
}

function kakaoRollUp_(rows, idField) {
  var out = {};
  rows.forEach(function (row) {
    var id = kakaoDimension_(row.dimensions || {}, idField);
    if (!id) return;
    var metrics = row.metrics || {};
    if (!out[id]) out[id] = {};
    Object.keys(metrics).forEach(function (key) {
      if (typeof metrics[key] !== 'number') return;
      out[id][key] = (out[id][key] || 0) + metrics[key];
    });
  });
  return out;
}

function kakaoDates_(payload) {
  var since = String(payload.since || '');
  var until = String(payload.until || '');
  if (!/^\d{4}-\d{2}-\d{2}$/.test(since) || !/^\d{4}-\d{2}-\d{2}$/.test(until)) {
    throw new Error('조회 기간이 올바르지 않습니다.');
  }

  var days = Math.round((new Date(until) - new Date(since)) / 86400000) + 1;
  if (days > KAKAO_MAX_DAYS) {
    throw new Error('카카오는 한 번에 ' + KAKAO_MAX_DAYS + '일까지만 봅니다. 기간을 줄여 주세요.');
  }

  // 카카오는 start/end 에 **오늘**이 들어가면 기간이 잘못됐다며 400 을 준다.
  //   detailCode 60008 · '조회하는 기간의 시작일, 종료일이 유효하지 않습니다.'
  // 당일은 start/end 대신 datePreset=TODAY 로만 받을 수 있다 (전환 지표 · 쪼개기 다 온다).
  // 그래서 오늘이 걸린 기간은 '어제까지'와 '오늘'을 따로 불러 합친다. (kakaoReportRows_)
  var today = Utilities.formatDate(new Date(), 'Asia/Seoul', 'yyyy-MM-dd');
  var yesterday = Utilities.formatDate(new Date(Date.now() - 86400000), 'Asia/Seoul', 'yyyy-MM-dd');
  var hasToday = until >= today;
  var plainEnd = hasToday ? yesterday : until;

  return {
    since: since, until: until,
    start: since.replace(/-/g, ''), end: until.replace(/-/g, ''),
    hasToday: hasToday,                 // 오늘이 기간에 들어 있는가
    onlyToday: since >= today,          // 오늘 하루만 보는가 (start/end 요청은 아예 하지 않는다)
    plainStart: since.replace(/-/g, ''),
    plainEnd: plainEnd.replace(/-/g, '')
  };
}

// 오늘이 걸린 기간은 두 번 불러 합친다. 합치는 건 kakaoRollUp_ 이 id 로 더해 주므로
// 줄을 이어 붙이기만 하면 된다.
function kakaoReportRows_(path, params, when, account) {
  var rows = [];
  if (!when.onlyToday) {
    var past = { start: when.plainStart, end: when.plainEnd };
    Object.keys(params).forEach(function (key) { past[key] = params[key]; });
    rows = rows.concat(kakaoList_(kakao_(path, past, account, 5000)));
  }
  if (when.hasToday) {
    var now = { datePreset: 'TODAY' };
    Object.keys(params).forEach(function (key) { now[key] = params[key]; });
    rows = rows.concat(kakaoList_(kakao_(path, now, account, 5000)));
  }
  return rows;
}

function kakaoChunks_(list, size) {
  var out = [];
  for (var at = 0; at < list.length; at += size) out.push(list.slice(at, at + size));
  return out;
}

// 토큰으로 볼 수 있는 광고계정 목록
function kakaoAccounts_() {
  var cache = CacheService.getScriptCache();
  var hit = cache.get('kakaoAccounts');
  if (hit) return JSON.parse(hit);

  // 파라미터를 붙이지 않는다. 기본값이 이미 'ON, OFF · 첫 쪽' 이고,
  // config 를 쉼표로 붙여 보내면 400 을 주는 경우가 있다.
  var list = kakaoList_(kakao_('/adAccounts/pages', null, null, 0))
    .map(function (row) {
      return {
        id: String(row.id),
        accountId: String(row.id),
        name: row.name || String(row.id),
        currency: 'KRW',
        disabled: !!(row.config && row.config !== 'ON')
      };
    });
  cache.put('kakaoAccounts', JSON.stringify(list), ACCOUNT_CACHE_SECONDS);
  return list;
}

// 계정 이름은 목록에서 찾아 쓴다. 목록을 못 받으면 번호를 그대로 쓴다.
function kakaoAccountName_(account) {
  try {
    var found = null;
    kakaoAccounts_().forEach(function (row) { if (row.id === String(account)) found = row.name; });
    return found || String(account);
  } catch (error) {
    return String(account);
  }
}

function kakaoCache_(cache, key, result) {
  var text = JSON.stringify(result);
  cachePut_(cache, key, text, META_CACHE_SECONDS);
  return result;
}

function kakaoReport_(payload) {
  var account = String(payload.account || '').replace(/[^0-9]/g, '');
  if (!account) throw new Error('광고 계정을 고르지 않았습니다.');
  var when = kakaoDates_(payload);

  var window = kakaoWindow_(payload.attribution);
  var cache = CacheService.getScriptCache();
  var key = ['kakao', account, when.since, when.until, window].join('|');
  if (!payload.refresh) {
    var hit = cacheGet_(cache, key);
    if (hit) {
      var cached = JSON.parse(hit);
      cached.cached = true;
      return cached;
    }
  }

  // 캠페인 이름 · 유형 · 예산은 목록에서, 숫자는 보고서에서 온다. (보고서에는 id 만 담겨 온다)
  // 지워진 캠페인도 이름을 알아야 한다. 보고서에는 그 캠페인의 광고비가 그대로 남아 있어서,
  // ON,OFF 만 물으면 '(지워진 캠페인) 1488536' 처럼 번호만 뜬다.
  var campaignRows = kakaoList_(kakao_('/campaigns', { config: 'ON,OFF,DEL' }, account, 0));
  var campaignReport = kakaoRollUp_(kakaoReportRows_('/adAccounts/report', {
    adAccountId: account, metricsGroup: KAKAO_METRICS, level: 'CAMPAIGN'
  }, when, account), 'campaign_id');

  var campaigns = {};
  campaignRows.forEach(function (row) {
    var id = String(row.id);
    var goal = row.campaignTypeGoal || {};
    campaigns[id] = kakaoMetrics_(campaignReport[id], {
      id: id,
      name: row.name || id,
      objective: goal.campaignType || '',
      active: row.config === 'ON' && row.systemConfig !== 'ADMIN_STOP',
      status: row.config || '',
      budget: Number(row.dailyBudgetAmount || 0),
      budgetKind: row.dailyBudgetAmount ? 'daily' : ''
    }, window);
  });
  // 목록에 없지만 보고서에는 있는 캠페인. 광고비에서 빠지면 안 된다.
  // 카카오톡 채널 메시지(TALK_CHANNEL) 캠페인이 여기 걸린다 — /campaigns 목록에 안 나오고,
  // 단건 조회(/campaigns/{id})로는 이름이 나온다. 광고비가 큰 쪽 몇 개만 이름을 찾아 온다.
  var strangers = Object.keys(campaignReport).filter(function (id) { return !campaigns[id]; })
    .sort(function (a, b) {
      return Number((campaignReport[b] || {}).cost || 0) - Number((campaignReport[a] || {}).cost || 0);
    });
  strangers.forEach(function (id, at) {
    var name = '(목록에 없는 캠페인) ' + id;
    var objective = '';
    var live = false;
    if (at < KAKAO_CAMPAIGN_LIMIT) {
      try {
        var one = kakao_('/campaigns/' + id, null, account);
        if (one && one.name) {
          name = one.name;
          objective = (one.campaignTypeGoal || {}).campaignType || '';
          live = one.config === 'ON';
        }
      } catch (error) { /* 지워졌거나 볼 수 없는 캠페인 */ }
    }
    campaigns[id] = kakaoMetrics_(campaignReport[id], {
      id: id, name: name, objective: objective,
      active: live, status: live ? 'ON' : 'DEL', budget: 0, budgetKind: ''
    }, window);
  });

  // 유형 · 예산은 목록에 없다. 광고비가 큰 캠페인만 단건으로 물어 채운다.
  // 이 값이 있어야 목적별 보기가 되고, 소재별 결과에서 카카오톡 채널 메시지(CRM)를 가려낼 수 있다.
  var typeWanted = Object.keys(campaigns)
    .filter(function (id) { return !campaigns[id].objective && campaigns[id].spend > 0; })
    .sort(function (a, b) { return campaigns[b].spend - campaigns[a].spend; })
    .slice(0, KAKAO_TYPE_LOOKUP);
  var typeAnswers = kakaoMany_(typeWanted.map(function (id) {
    return { key: id, path: '/campaigns/' + id };
  }), account);
  typeWanted.forEach(function (id) {
    var one = typeAnswers[id];
    if (!one) return;   // 지워졌거나 볼 수 없는 캠페인
    var goal = one.campaignTypeGoal || {};
    campaigns[id].objective = goal.campaignType || '';
    if (one.dailyBudgetAmount) {
      campaigns[id].budget = Number(one.dailyBudgetAmount);
      campaigns[id].budgetKind = 'daily';
    }
  });

  // 광고그룹은 캠페인을 5개씩 묶어 물어본다. 광고비가 큰 캠페인부터 정해 둔 수만큼만 본다.
  var digging = Object.keys(campaigns)
    .filter(function (id) { return campaigns[id].spend > 0 || campaigns[id].active; })
    .sort(function (a, b) { return campaigns[b].spend - campaigns[a].spend; })
    .slice(0, KAKAO_CAMPAIGN_LIMIT);

  var adsetReport = {};
  kakaoChunks_(digging, KAKAO_CAMPAIGN_CHUNK).forEach(function (chunk) {
    var rolled = kakaoRollUp_(kakaoReportRows_('/campaigns/report', {
      campaignId: chunk.join(','), metricsGroup: KAKAO_METRICS, level: 'AD_GROUP'
    }, when, account), 'ad_group_id');
    Object.keys(rolled).forEach(function (id) { adsetReport[id] = rolled[id]; });
  });

  // 광고그룹 이름 · 상태는 목록에서 따로 받는다 (캠페인마다 한 번)
  // 보고서에는 지워진 캠페인도 들어 있다. 그 id 로 목록을 물으면
  // '캠페인이 존재하지 않습니다' 로 400 이 나므로, 그 캠페인만 건너뛴다.
  var adsets = {};
  var groupAnswers = kakaoMany_(digging.map(function (campaignId) {
    return { key: campaignId, path: '/adGroups', params: { campaignId: campaignId, config: 'ON,OFF' } };
  }), account);
  digging.forEach(function (campaignId) {
    // 답이 없으면 지워졌거나 볼 수 없는 캠페인이다
    var groupRows = kakaoList_(groupAnswers[campaignId]);
    groupRows.forEach(function (row) {
      var id = String(row.id);
      adsets[id] = kakaoMetrics_(adsetReport[id], {
        id: id,
        name: row.name || id,
        campaignId: String(campaignId),
        objective: campaigns[campaignId] ? campaigns[campaignId].objective : '',
        active: row.config === 'ON' && row.systemConfig !== 'ADMIN_STOP',
        status: row.config || '',
        budget: Number(row.dailyBudgetAmount || 0),
        budgetKind: row.dailyBudgetAmount ? 'daily' : '',
        goal: row.bidStrategy || row.pricingType || '',
        begin: '', end: ''
      }, window);
    });
  });
  // 목록에 없는데 숫자만 있는 광고그룹 (지워졌지만 기간 안에는 돈을 쓴 것)
  Object.keys(adsetReport).forEach(function (id) {
    if (adsets[id]) return;
    adsets[id] = kakaoMetrics_(adsetReport[id], {
      id: id, name: '(지워진 광고그룹) ' + id, campaignId: '', objective: '',
      active: false, status: 'DEL', budget: 0, budgetKind: '', goal: '',
      begin: '', end: ''
    }, window);
  });

  kakaoFillSchedule_(adsets, account);

  return kakaoCache_(cache, key, {
    ok: true,
    source: 'kakao',
    account: { id: account, name: kakaoAccountName_(account), currency: 'KRW', timezone: 'Asia/Seoul' },
    range: { since: when.since, until: when.until },
    attribution: window,
    campaigns: sortBySpend_(campaigns),
    adsets: sortBySpend_(adsets),
    fetchedAt: new Date().toISOString()
  });
}

// 광고그룹에 설정해 둔 집행 기간(schedule.beginDate ~ endDate).
// 목록에는 안 오고 단건 조회에만 있어서, 광고비가 있는 쪽부터 정해 둔 수만큼만 물어본다.
// 담아 둔 것은 조회 개수에서 세지 않으므로 두어 번 열어 보면 나머지도 채워진다.
function kakaoFillSchedule_(adsets, account) {
  var store = CacheService.getScriptCache();
  var need = [];
  Object.keys(adsets)
    .filter(function (id) { return adsets[id].spend > 0; })
    .sort(function (a, b) { return adsets[b].spend - adsets[a].spend; })
    .forEach(function (id) {
      var saved = store.get('kakaoSchedule|' + id);
      if (saved) {
        var kept = String(saved).split('~');
        adsets[id].begin = kept[0] || '';
        adsets[id].end = kept[1] || '';
        return;
      }
      if (need.length < KAKAO_SCHEDULE_LOOKUP) need.push(id);
    });
  if (!need.length) return;

  var answers = kakaoMany_(need.map(function (id) {
    return { key: id, path: '/adGroups/' + id };
  }), account);
  var keep = {};
  need.forEach(function (id) {
    var one = answers[id];
    if (!one) return;   // 지워졌거나 볼 수 없는 광고그룹
    var schedule = one.schedule || {};
    adsets[id].begin = String(schedule.beginDate || '');
    adsets[id].end = String(schedule.endDate || '');
    keep['kakaoSchedule|' + id] = adsets[id].begin + '~' + adsets[id].end;
  });
  try { store.putAll(keep, KAKAO_SCHEDULE_CACHE_SECONDS); } catch (error) { /* 담아 두기는 거들기다 */ }
}

function kakaoCreatives_(payload) {
  var account = String(payload.account || '').replace(/[^0-9]/g, '');
  if (!account) throw new Error('광고 계정을 고르지 않았습니다.');
  var when = kakaoDates_(payload);

  var campaign = String(payload.campaign || '').replace(/[^0-9]/g, '');
  var adGroup = String(payload.adset || '').replace(/[^0-9]/g, '');
  // 광고그룹을 여럿 받으면 한 번에 본다 (보고서는 원래 40개까지 묶어 묻는다)
  var many = manyIds_(payload);
  var wantMany = {};
  many.forEach(function (one) { wantMany[String(one)] = true; });
  var window = kakaoWindow_(payload.attribution);
  var cache = CacheService.getScriptCache();
  var cap = Math.min(Number(payload.limit) || CREATIVE_LIMIT, 500);
  var key = ['kakaoAds', account, campaign, adGroup, many.join(','), cap,
    when.since, when.until, window].join('|');
  if (!payload.refresh) {
    var hit = cacheGet_(cache, key);
    if (hit) {
      var cached = JSON.parse(hit);
      cached.cached = true;
      return cached;
    }
  }

  // 어느 광고그룹을 볼지는 매체별 성과와 같은 보고서에서 고른다.
  // (그 화면이 먼저 부르고 담아 두므로 대개 다시 묻지 않는다)
  var report = kakaoReport_({ account: account, since: when.since, until: when.until, attribution: window });

  // 카카오톡 채널 메시지(CRM)는 소재별 결과에서 보지 않는다. 문구 · 이미지가 광고 소재와
  // 성격이 달라 나란히 두면 비교가 안 된다. **광고비(매체별 성과)에는 그대로 들어간다.**
  // 캠페인 쪽에서 가린다. 광고그룹 이름으로는 못 가리기 때문이다 — CRM 광고그룹 이름도
  // '[kimsinyoung-0818]25-65__cj' 처럼 행사명이라 일반 광고와 구별되지 않는다.
  var crmCampaign = {};
  report.campaigns.forEach(function (row) {
    if (kakaoIsCrm_(row)) crmCampaign[row.id] = true;
  });

  var picked = report.adsets.filter(function (row) {
    if (crmCampaign[row.campaignId]) return false;
    if (row.message) return false;
    if (many.length) return !!wantMany[String(row.id)];
    if (adGroup) return row.id === adGroup;
    if (campaign) return row.campaignId === campaign;
    return true;
  }).sort(function (a, b) { return b.spend - a.spend; }).slice(0, many.length ? 200 : KAKAO_ADGROUP_CHUNK);

  var empty = {
    ok: true, source: 'kakao', scope: adGroup || campaign || account,
    range: { since: when.since, until: when.until }, creatives: [], fetchedAt: new Date().toISOString()
  };
  if (!picked.length) return empty;

  var byAdset = {};
  picked.forEach(function (row) { byAdset[row.id] = row; });

  var rows = [];
  kakaoChunks_(picked, KAKAO_ADGROUP_CHUNK).forEach(function (chunk) {
    rows = rows.concat(kakaoReportRows_('/adGroups/report', {
      adGroupId: chunk.map(function (row) { return row.id; }).join(','),
      metricsGroup: KAKAO_METRICS, level: 'CREATIVE'
    }, when, account));
  });

  // 소재 줄에 광고그룹 id 도 함께 오면 어느 그룹 것인지 이어 둔다.
  var owner = {};
  rows.forEach(function (row) {
    var dimensions = row.dimensions || {};
    var creative = dimensions.creative_id || dimensions.creativeId;
    var group = dimensions.ad_group_id || dimensions.adGroupId;
    if (creative && group) owner[String(creative)] = String(group);
  });

  var rolled = kakaoRollUp_(rows, 'creative_id');
  var campaignName = {};
  report.campaigns.forEach(function (row) { campaignName[row.id] = row.name; });

  var creatives = Object.keys(rolled).map(function (id) {
    var parent = byAdset[owner[id]] || {};
    return kakaoMetrics_(rolled[id], {
      id: id,
      name: id,
      campaignId: parent.campaignId || campaign,
      campaignName: campaignName[parent.campaignId] || '',
      adsetId: owner[id] || adGroup,
      adsetName: parent.name || '',
      objective: parent.objective || '',
      active: false, status: '', thumbnail: '', video: ''
    }, window);
  }).filter(function (row) {
    return !row.message;   // 메시지 소재는 위와 같은 이유로 뺀다
  }).sort(function (a, b) { return b.spend - a.spend; }).slice(0, cap);

  var filled = kakaoFillCreatives_(creatives, account, picked.map(function (row) { return row.id; }));
  // 광고그룹 이름은 위에서 되짚은 adsetId 로 채운다 (보고서에는 안 실려 온다)
  creatives.forEach(function (row) {
    if (!row.adsetName && byAdset[row.adsetId]) {
      row.adsetName = byAdset[row.adsetId].name;
      row.campaignId = row.campaignId || byAdset[row.adsetId].campaignId;
      row.campaignName = row.campaignName || campaignName[byAdset[row.adsetId].campaignId] || '';
    }
  });
  return kakaoCache_(cache, key, {
    ok: true, source: 'kakao', scope: adGroup || campaign || account,
    range: { since: when.since, until: when.until },
    notice: (filled && filled.note) || '',
    creatives: creatives, fetchedAt: new Date().toISOString()
  });
}

// 소재 이름 · 상태는 광고그룹마다 한 번, 미리보기 이미지는 소재마다 한 번 물어본다.
// 보고서에는 이름도 이미지도 담겨 오지 않는다. 호출이 늘어나므로 위쪽부터 정해 둔 수만큼만 본다.
// groups 는 보고서를 물어본 광고그룹 id 목록이다.
// 소재 단위 보고서의 dimensions 에는 creative_id 만 오고 광고그룹이 안 실려 온다.
// 그래서 소재가 어느 그룹 것인지 여기서 되짚어 이름 · 상태 · 이미지를 채운다.
// (이 값이 없으면 화면에 소재 번호만 뜨고 미리보기도 안 붙는다)
function kakaoFillCreatives_(creatives, account, groups) {
  // 광고그룹마다 소재 목록을 하나씩 부르던 것을 한꺼번에 부른다
  var listAnswers = kakaoMany_((groups || []).map(function (adGroupId) {
    return { key: adGroupId, path: '/creatives', params: { adGroupId: adGroupId, config: 'ON,OFF' } };
  }), account);

  var known = {};
  var owner = {};
  (groups || []).forEach(function (adGroupId) {
    kakaoList_(listAnswers[adGroupId]).forEach(function (row) {
      known[String(row.id)] = row;
      owner[String(row.id)] = String(adGroupId);
    });
  });

  creatives.forEach(function (row) {
    if (!row.adsetId && owner[row.id]) row.adsetId = owner[row.id];
    var found = known[row.id];
    if (!found) return;
    row.name = found.name || row.name;
    row.status = found.config || '';
    row.active = found.config === 'ON';
  });

  // 미리보기 · 문구는 소재마다 한 번 물어야 한다. 이것도 한꺼번에 부른다 —
  // 하나씩 0.6초씩 쉬며 부르던 것이 소재별 결과 40초의 대부분이었다 (40개면 24초).
  // 담아 둔 것은 묻지 않으므로 두 번째부터는 부를 것이 거의 없다.
  var store = CacheService.getScriptCache();
  var need = [];
  creatives.forEach(function (row) {
    var saved = store.get('kakaoCreative|' + row.id);
    if (saved) {
      try {
        var kept = JSON.parse(saved);
        row.thumbnail = kept.image || '';
        row.copy = kept.copy || '';
        return;
      } catch (ignore) { /* 담아 둔 값이 깨졌으면 다시 묻는다 */ }
    }
    if (need.length < KAKAO_CREATIVE_LOOKUP) need.push(row);
  });
  if (!need.length) return { note: '', asked: 0 };

  var answers = kakaoMany_(need.map(function (row) {
    return { key: row.id, path: '/creatives/' + row.id };
  }), account);

  // 하나도 못 받았으면 까닭을 알려 준다. 화면에 '이미지 없음' 만 남으면 원인을 알 수 없다.
  var keep = {};
  var asked = 0;
  need.forEach(function (row) {
    var one = answers[row.id];
    if (!one) return;
    row.thumbnail = kakaoImage_(one) || '';
    row.copy = kakaoCopy_(one);
    keep['kakaoCreative|' + row.id] = JSON.stringify({ image: row.thumbnail, copy: row.copy });
    asked += 1;
  });
  try { store.putAll(keep, KAKAO_CREATIVE_CACHE_SECONDS); } catch (error) { /* 거들기다 */ }

  var trouble = asked ? '' : ('소재 미리보기를 ' + need.length + '개 모두 받지 못했습니다. '
    + '카카오가 호출을 막았거나 소재가 지워진 것일 수 있습니다.');
  return { note: trouble, asked: asked };
}

// 광고 문구. 소재 유형마다 들어 있는 자리가 다르다.
//   BASIC_TEXT_MESSAGE    messageElement.title
//   CAROUSEL_FEED_MESSAGE messageElement.itemAssetGroups[].title · description  ← 카드마다 따로 있다
//   IMAGE_BANNER          altText (비즈보드 배너)
// opinionProof.opinion 은 쓰지 않는다 — 검수자에게 보내는 증빙 메모지 광고 문구가 아니다.
function kakaoCopy_(one) {
  var element = (one && one.messageElement) || one || {};
  var title = String(element.title || '').trim();
  if (title) return title;

  var alt = String((one && one.altText) || element.altText || '').trim();
  if (alt) return alt;

  var items = element.itemAssetGroups || [];
  for (var i = 0; i < items.length; i += 1) {
    var card = items[i] || {};
    var parts = [];
    if (String(card.title || '').trim()) parts.push(String(card.title).trim());
    if (String(card.description || '').trim()) parts.push(String(card.description).trim());
    if (parts.length) return parts.join(' · ');
  }
  return '';
}

// 소재 응답 어디에 이미지 주소가 들어 있는지는 소재 유형마다 다르다.
// 정해진 칸을 먼저 보고, 없으면 응답을 훑는다.
//   메시지 소재: messageElement.image.url · messageElement.thumbnailUrl
// 주소가 프로토콜 없이 온다 — '//t1.kakaocdn.net/…' 꼴이라 그대로 쓰면 화면에서 안 열린다.
// 확장자(.png)가 안 붙는 주소도 있어서 확장자로 걸러서도 안 된다.
function kakaoImage_(node) {
  if (!node || typeof node !== 'object') return '';
  var element = node.messageElement || node;
  var direct = ((element.image || {}).url) || element.thumbnailUrl
    || ((node.image || {}).url) || node.thumbnailUrl || '';
  return kakaoImageUrl_(direct || kakaoFindImage_(node, 0));
}

// 프로토콜이 빠진 주소에 https: 를 붙인다. 그림이 아닌 주소(랜딩 링크)는 버린다.
function kakaoImageUrl_(url) {
  var text = String(url || '').trim();
  if (!text) return '';
  if (text.indexOf('//') === 0) text = 'https:' + text;
  if (!/^https?:\/\//.test(text)) return '';
  // 랜딩 링크가 섞여 들어오지 않게, 카카오 이미지 서버이거나 그림 확장자인 것만 쓴다
  return /kakaocdn|daumcdn|\.(jpg|jpeg|png|gif|webp)(\?|$)/i.test(text) ? text : '';
}

function kakaoFindImage_(node, depth) {
  if (!node || depth > 4) return '';
  if (typeof node === 'string') return kakaoImageUrl_(node);
  if (typeof node !== 'object') return '';
  var keys = Object.keys(node);
  for (var i = 0; i < keys.length; i += 1) {
    var found = kakaoFindImage_(node[keys[i]], depth + 1);
    if (found) return found;
  }
  return '';
}

// 카카오 연결 확인 — 시트 UTM 메뉴에서 부른다.
// 전환 지표 이름이 계정마다 달라서, 어떤 이름으로 오는지 그대로 보여 준다.
// (KAKAO_RESULT_FIELDS 를 그 이름에 맞춰 고치면 결과 수가 정확해진다)
function checkKakaoToken() {
  var message;
  try {
    CacheService.getScriptCache().remove('kakaoAccounts');
    var accounts = kakaoAccounts_();
    message = '연결됐습니다. 광고계정 ' + accounts.length + '개\n\n'
      + accounts.map(function (account) {
        return '· ' + account.name + ' (' + account.accountId + ')' + (account.disabled ? ' · 중지됨' : '');
      }).join('\n');

    if (accounts.length) {
      var yesterday = new Date();
      yesterday.setDate(yesterday.getDate() - 1);
      var day = Utilities.formatDate(yesterday, 'Asia/Seoul', 'yyyyMMdd');
      var rows = kakaoList_(kakao_('/adAccounts/report', {
        adAccountId: accounts[0].accountId, start: day, end: day,
        metricsGroup: KAKAO_METRICS, level: 'CAMPAIGN'
      }, accounts[0].accountId, 5000));
      var metrics = (rows[0] && rows[0].metrics) || {};
      var names = Object.keys(metrics).sort();
      message += '\n\n어제(' + day + ') ' + accounts[0].name + ' 보고서 줄 ' + rows.length + '개'
        + '\n\n[보고서 첫 줄 원문]\n' + JSON.stringify(rows[0] || {}).slice(0, 900)
        + '\n\n받은 지표 이름 ' + names.length + '개:\n' + (names.join(', ') || '(없음)')
        + '\n\n결과로 센 값 (1일 클릭): ' + JSON.stringify(kakaoResults_(metrics, '1d'))
        + '\n결과로 센 값 (7일 클릭): ' + JSON.stringify(kakaoResults_(metrics, '7d'));

      // 캠페인 목록의 칸 이름도 함께 본다 (유형 · 예산이 비어 보이는 이유를 찾으려고)
      var one = kakaoList_(kakao_('/campaigns', null, accounts[0].accountId, 0))[0];
      message += '\n\n[캠페인 목록 첫 줄 원문]\n' + JSON.stringify(one || {}).slice(0, 700);
    }
  } catch (error) {
    message = '연결하지 못했습니다.\n\n' + (error && error.message ? error.message : error)
      + '\n\n넣어 둔 토큰: ' + kakaoTokenShape_()
      + '\n(비즈니스 토큰이어야 합니다. 어드민 키로는 부를 수 없습니다)';
  }
  Logger.log(message);
  try { SpreadsheetApp.getUi().alert(message); } catch (ignore) { /* 로그로만 */ }
  return message;
}

// 캠페인 · 광고그룹을 한 번에 훑어 준다 (카카오 광고 세팅의 '틀' 고르개).
// 목록 응답에는 유형 · 목표가 없어서 캠페인 단건을 한꺼번에 더 부른다 (kakaoMany_ 는 묶음 조회).
var KAKAO_TREE_CACHE_SECONDS = 1800;   // 30분. 새로 만든 캠페인은 새로고침으로 다시 읽는다.

function kakaoTree_(payload) {
  var account = String(payload.account || '').replace(/[^0-9]/g, '');
  if (!account) throw new Error('광고 계정을 고르지 않았습니다.');

  var cache = CacheService.getScriptCache();
  var key = 'kakaoTree:' + account;
  if (!payload.refresh) {
    var hit = cacheGet_(cache, key);
    if (hit) return JSON.parse(hit);
  }

  var campaigns = kakaoList_(kakao_('/campaigns', { config: 'ON,OFF' }, account, 0));

  var detailJobs = campaigns.map(function (one) {
    return { key: 'c' + one.id, path: '/campaigns/' + one.id };
  });
  var groupJobs = campaigns.map(function (one) {
    return { key: 'g' + one.id, path: '/adGroups', params: { campaignId: one.id, config: 'ON,OFF' } };
  });
  // 한꺼번에 물으면 카카오가 일부를 '너무 잦다(429)' 로 돌려보낸다. kakaoMany_ 는 그것을 조용히 버리므로
  // 빠진 것만 하나씩 다시 묻는다 (kakao_ 는 429 를 쉬었다 되묻는다).
  // 안 그러면 종류를 모르는 캠페인이 '비즈보드가 아닌 것' 으로 걸러져 켜진 캠페인이 목록에서 빠진다.
  /* 다시 묻는 것은 **켜진 캠페인만** 한다. 꺼진 캠페인까지 하나씩 되물으면 계정에 캠페인이
     수백 개라 그것만으로 카카오 한도를 다 쓰고, 바로 뒤의 기준 광고그룹 조회가 거절된다. */
  var live = {};
  campaigns.forEach(function (one) { if (one.config === 'ON') live['c' + one.id] = live['g' + one.id] = true; });
  var details = kakaoManySure_(detailJobs, account, live);
  var groups = kakaoManySure_(groupJobs, account, live);
  var missing = 0;

  var rows = campaigns.map(function (one) {
    var detail = details['c' + one.id] || {};
    var goal = detail.campaignTypeGoal || one.campaignTypeGoal || {};
    if (one.config === 'ON' && (!goal.campaignType || !groups['g' + one.id])) missing += 1;
    return {
      id: String(one.id),
      name: one.name || String(one.id),
      config: one.config || '',
      type: goal.campaignType || '',
      goal: goal.goal || '',
      groups: kakaoList_(groups['g' + one.id]).map(function (group) {
        return { id: String(group.id), name: group.name || String(group.id), config: group.config || '' };
      })
    };
  });

  var result = { ok: true, source: 'kakao', account: account, campaigns: rows, missing: missing };
  /* 덜 읽은 목록은 **2분만** 담아 둔다 — 30분 담으면 빠진 채로 오래 보이고,
     아예 안 담으면 부를 때마다 수백 번을 다시 물어 카카오 한도를 다 쓴다. */
  cachePut_(cache, key, JSON.stringify(result), missing ? 120 : KAKAO_TREE_CACHE_SECONDS);
  return result;
}

// kakaoMany_ 로 한꺼번에 묻고, 답이 안 온 것만 하나씩 다시 묻는다.
// only 를 주면 그 열쇠만 다시 묻는다 (나머지는 빈 채로 둔다).
function kakaoManySure_(jobs, account, only) {
  var out = kakaoMany_(jobs, account);
  jobs.forEach(function (job) {
    if (out[job.key]) return;
    if (only && !only[job.key]) return;
    try {
      out[job.key] = kakao_(job.path, job.params, account);
    } catch (error) { /* 지워졌거나 볼 수 없는 것 — 비워 둔다 */ }
  });
  return out;
}

// 틀로 고른 캠페인 · 광고그룹의 설정을 그대로 돌려준다 (타겟팅 · 게재지면 · 입찰까지).
function kakaoSpec_(payload) {
  var account = String(payload.account || '').replace(/[^0-9]/g, '');
  var campaignId = String(payload.campaign || '').replace(/[^0-9]/g, '');
  var groupId = String(payload.group || '').replace(/[^0-9]/g, '');
  if (!account) throw new Error('광고 계정을 고르지 않았습니다.');
  if (!campaignId || !groupId) throw new Error('본뜰 캠페인과 광고그룹을 고르지 않았습니다.');

  var got = kakaoMany_([
    { key: 'campaign', path: '/campaigns/' + campaignId },
    { key: 'group', path: '/adGroups/' + groupId },
    { key: 'creatives', path: '/creatives', params: { adGroupId: groupId, config: 'ON,OFF' } }
  ], account);

  if (!got.campaign) throw new Error('캠페인 설정을 못 읽었습니다 (번호 ' + campaignId + ').');
  if (!got.group) throw new Error('광고그룹 설정을 못 읽었습니다 (번호 ' + groupId + ').');

  // 소재 하나를 같이 준다 — 프로필 이름 · 프로필 이미지 · 행동버튼처럼
  // 화면에서 일일이 적기 번거로운 값을 그대로 물려받기 위해서다.
  var sample = null;
  var made = kakaoList_(got.creatives);
  for (var i = 0; i < made.length; i += 1) {
    var one = kakaoMany_([{ key: 'one', path: '/creatives/' + made[i].id }], account).one;
    if (one) { sample = one; break; }
  }

  return { ok: true, source: 'kakao', account: account,
    campaign: got.campaign, group: got.group, sample: sample };
}

// ── 카카오 광고 만들기 ───────────────────────────────────────────
// 화면에서 [만들기] 를 누르면 여기가 캠페인 · 광고그룹 · 소재를 실제로 만든다.
// 소재 파일은 브라우저가 골라 base64 로 실어 보낸다 — 예전처럼 PowerShell 을 거치지 않는다.
// 카카오는 광고계정마다 1초에 한 번만 받아 주므로 쓰기 앞에서는 꼭 쉰다.
var KAKAO_WRITE_GAP = 1200;

function kakaoSend_(method, path, body, account) {
  kakaoWait_(KAKAO_WRITE_GAP, false);
  var response = UrlFetchApp.fetch(KAKAO_URL + path, {
    method: method,
    contentType: 'application/json; charset=utf-8',
    payload: JSON.stringify(body),
    muteHttpExceptions: true,
    headers: { Authorization: 'Bearer ' + kakaoToken_(), adAccountId: String(account) }
  });
  return kakaoAnswer_(response, method.toUpperCase() + ' ' + path);
}

function kakaoAnswer_(response, where) {
  var text = response.getContentText() || '';
  var body = {};
  try { body = JSON.parse(text || '{}'); } catch (error) { body = {}; }
  var code = response.getResponseCode();
  if (code >= 400) {
    var extras = body.extras || {};
    var reason = extras.detailMsg || body.msg || body.message || text.slice(0, 300);
    if (code === 401) reason += ' (비즈니스 토큰이 만료됐거나 잘못됐습니다)';
    if (code === 403) reason += ' (이 광고계정에 광고를 만들 권한이 없습니다)';
    throw new Error('카카오모먼트 (HTTP ' + code + ') ' + where + ': ' + reason);
  }
  return body;
}

// 응답은 { id: 123 } 이기도 하고 숫자 하나이기도 하다. 번호만 뽑는다.
function kakaoNewId_(body) {
  if (body === null || body === undefined) return '';
  if (typeof body === 'number' || typeof body === 'string') return String(body);
  if (body.id) return String(body.id);
  if (Array.isArray(body) && body.length && body[0].id) return String(body[0].id);
  return '';
}

// 유형 × 목표에 맞는 **가장 최근** 캠페인 · 광고그룹을 찾는다.
// 사람이 고르지 않아도 되도록, 같은 종류로 마지막에 집행한 것을 기준으로 삼는다.
// (번호가 클수록 나중에 만든 것이다 — 카카오는 만든 차례로 번호를 준다)
var KAKAO_TYPE_OF = { bizboard: 'TALK_BIZ_BOARD', display: 'DISPLAY' };

function kakaoBase_(account, kind, goal, refresh) {
  var want = KAKAO_TYPE_OF[String(kind || 'bizboard')] || 'TALK_BIZ_BOARD';
  var tree = kakaoTree_({ account: account, refresh: refresh });
  var mine = (tree.campaigns || []).filter(function (one) {
    return one.type === want && one.groups.length;
  });
  if (!mine.length) {
    throw new Error('계정에 ' + want + ' 캠페인이 하나도 없습니다. '
      + '모먼트에서 같은 종류의 캠페인을 한 번 만들어 두면 그 설정을 본떠 만듭니다.');
  }
  // 목표까지 같은 것이 있으면 그것을, 없으면 같은 유형 아무거나 쓴다
  var same = goal ? mine.filter(function (one) { return one.goal === goal; }) : [];
  var pool = same.length ? same : mine;
  pool.sort(function (a, b) { return Number(b.id) - Number(a.id); });

  /* 기준은 **하나씩 직접** 묻는다 (kakao_ 는 '너무 잦다(429)' 면 쉬었다 되묻는다).
     예전에는 한꺼번에 물어 거절된 답을 조용히 버리고 '못 읽었습니다' 만 띄웠다 —
     캠페인 목록을 읽느라 요청을 많이 보낸 직후라 자주 그랬다.
     가장 최근 것을 못 읽으면(지워졌거나 권한이 없으면) 그다음 최근 것을 본뜬다. */
  var tried = 0;
  var reason = '';
  for (var c = 0; c < pool.length && tried < KAKAO_BASE_TRIES; c += 1) {
    var campaign = pool[c];
    var groups = campaign.groups.slice().sort(function (a, b) { return Number(b.id) - Number(a.id); });
    var campaignBody = null;
    try { campaignBody = kakao_('/campaigns/' + campaign.id, null, account); }
    catch (error) { reason = String((error && error.message) || error); tried += 1; continue; }
    for (var g = 0; g < groups.length && tried < KAKAO_BASE_TRIES; g += 1) {
      tried += 1;
      try {
        var groupBody = kakao_('/adGroups/' + groups[g].id, null, account);
        return { campaign: campaignBody, group: groupBody, groupName: groups[g].name,
          campaignName: campaign.name, matchedGoal: same.length > 0 };
      } catch (error) { reason = String((error && error.message) || error); }
    }
  }
  throw new Error('기준 광고그룹 설정을 못 읽었습니다 (' + tried + '개 시도) — ' + reason);
}
var KAKAO_BASE_TRIES = 6;

/* 화면에서 고를 수 있는 게재지면 · 입찰형태를 모은다.
   카카오 문서의 코드를 외워 박아 두면 캠페인 유형마다 되고 안 되고가 갈려 400 이 난다.
   그래서 **같은 유형으로 이미 만든 광고그룹**을 훑어, 이 계정에서 실제로 통한 값만 모아 준다.
   (화면은 여기 없는 지면도 보여 주되 '미사용' 이라고 적어 둔다) */
var KAKAO_SCAN_GROUPS = 12;

function kakaoChoices_(account, kind) {
  var want = KAKAO_TYPE_OF[String(kind || 'bizboard')] || 'TALK_BIZ_BOARD';
  var tree = kakaoTree_({ account: account, refresh: false });
  var ids = [];
  (tree.campaigns || []).forEach(function (one) {
    if (one.type !== want) return;
    one.groups.forEach(function (group) { ids.push(Number(group.id)); });
  });
  // 번호가 클수록 나중에 만든 것이다 — 요즘 쓰는 설정부터 본다
  ids.sort(function (a, b) { return b - a; });
  ids = ids.slice(0, KAKAO_SCAN_GROUPS);
  if (!ids.length) return { placements: [], deviceTypes: [], bids: [] };

  var got = kakaoMany_(ids.map(function (id) {
    return { key: 'g' + id, path: '/adGroups/' + id };
  }), account);

  var placements = [];
  var devices = [];
  var bids = [];
  ids.forEach(function (id) {
    var group = got['g' + id];
    if (!group) return;
    (group.placements || []).forEach(function (one) {
      if (one && placements.indexOf(one) < 0) placements.push(one);
    });
    (group.deviceTypes || []).forEach(function (one) {
      if (one && devices.indexOf(one) < 0) devices.push(one);
    });
    var strategy = String(group.bidStrategy || '');
    var pricing = String(group.pricingType || '');
    if (!strategy && !pricing) return;
    var key = strategy + '|' + pricing;
    for (var i = 0; i < bids.length; i += 1) if (bids[i].key === key) return;
    bids.push({ key: key, bidStrategy: strategy, pricingType: pricing });
  });
  return { placements: placements, deviceTypes: devices, bids: bids };
}

/* 이 계정에서 고를 수 있는 맞춤타겟 목록 (화면의 맞춤타겟 고르개가 쓴다).
   광고반응 · 고객데이터 · 고객파일 · 카카오톡 채널 네 가지를 한꺼번에 묻는다.
   픽셀&SDK 는 픽셀마다 따로 물어야 해서 여기서는 묻지 않는다 — 기준 광고그룹 값을 그대로 쓴다.
   하나를 못 받아도 나머지는 그대로 준다 (빈 목록으로 둔다). */
var KAKAO_AUDIENCE_PATHS = {
  cohort: '/adGroups/targetings/cohort/availables',
  customerData: '/adGroups/targetings/customerData/availables',
  customerFile: '/adGroups/targetings/customerFiles/availables',
  talkChannel: '/adGroups/targetings/talkChannels/availables'
};

function kakaoAudiences_(account) {
  var out = { cohort: [], customerData: [], customerFile: [], talkChannel: [] };
  var got = {};
  try {
    got = kakaoMany_(Object.keys(KAKAO_AUDIENCE_PATHS).map(function (key) {
      return { key: key, path: KAKAO_AUDIENCE_PATHS[key] };
    }), account);
  } catch (error) { return out; }
  Object.keys(out).forEach(function (key) {
    out[key] = kakaoList_(got[key]).map(function (one) {
      return {
        id: String(one.id),
        name: String(one.name || one.searchId || one.id),
        status: String(one.status || ''),
        size: one.populationScore === undefined ? '' : String(one.populationScore),
        kind: String(one.audienceType || '')
      };
    });
  });
  return out;
}

// 데모그래픽 · 맞춤타겟에 받아 주는 값 (카카오 문서 그대로)
var KAKAO_AGES = ['15', '20', '25', '30', '35', '40', '45', '50', '55', '60', '65', '70'];
var KAKAO_AUDIENCE_FIELDS = {
  cohortTargetings: 'cohortId',
  customerDataTargetings: 'customerDataId',
  customerFileTargetings: 'customerFileId',
  talkChannelTargetings: 'profileId'
};

/* 화면에서 고른 데모그래픽 · 맞춤타겟을 기준 광고그룹의 타겟팅 위에 덮는다.
   payload.demo 를 안 보내면(옛 화면) 기준 값 그대로, payload.audiences 도 마찬가지다.
   맞춤타겟은 보낸 종류만 바꾼다 — 빈 목록을 보내면 그 종류는 빼는 것이다. */
function kakaoApplyTarget_(targeting, payload) {
  var demo = payload && payload.demo;
  if (demo && typeof demo === 'object') {
    var genders = (demo.genders || []).filter(function (one) { return one === 'M' || one === 'F'; });
    var ages = (demo.ages || []).map(String).filter(function (one) { return KAKAO_AGES.indexOf(one) >= 0; });
    // 둘 다 고르면 전체와 같다. 하나도 안 고른 것도 전체로 본다.
    if (genders.length && genders.length < 2) { targeting.genderType = 'NOT_ALL'; targeting.genders = genders; }
    else { targeting.genderType = 'ALL'; delete targeting.genders; }
    if (ages.length && ages.length < KAKAO_AGES.length) { targeting.ageType = 'NOT_ALL'; targeting.ages = ages; }
    else { targeting.ageType = 'ALL'; delete targeting.ages; }
  }
  var picked = payload && payload.audiences;
  if (picked && typeof picked === 'object') {
    Object.keys(KAKAO_AUDIENCE_FIELDS).forEach(function (field) {
      if (!Array.isArray(picked[field])) return;
      var idKey = KAKAO_AUDIENCE_FIELDS[field];
      targeting[field] = picked[field].map(function (one) {
        var row = { inclusionType: one && one.inclusionType === 'EXCLUDE' ? 'EXCLUDE' : 'INCLUDE' };
        var id = String((one && one[idKey]) || '').trim();
        row[idKey] = idKey === 'profileId' ? id : Number(id);
        return row;
      }).filter(function (row) { return !!row[idKey]; });
    });
  }
  return targeting;
}

/* 지역 — '국내 전체(ALL)' 라도 시/도 코드(A, B …)를 **전부** 담고 알 수 없음(U)도 넣어야 한다
   (해외 Z 는 뺀다). 기준 광고그룹을 읽으면 ALL 일 때 locations 가 비어 오는 일이 있어,
   그대로 보내면 '국내전체(ALL) 선택 시 locations 전체 코드값 … 포함해야 합니다' 로 400 이 난다.
   시/도 목록은 카카오에 묻고(/targetings/location/depth1), 못 받으면 아래 표를 쓴다.
   지역을 골라 둔(AREA) 기준이면 손대지 않는다. */
var KAKAO_DEPTH1_FALLBACK = [
  ['A', '강원특별자치도'], ['B', '경기도'], ['C', '경상남도'], ['D', '경상북도'], ['E', '광주광역시'],
  ['F', '대구광역시'], ['G', '대전광역시'], ['H', '부산광역시'], ['I', '서울특별시'], ['J', '울산광역시'],
  ['K', '인천광역시'], ['L', '전라남도'], ['M', '전북특별자치도'], ['N', '제주특별자치도'], ['O', '충청남도'],
  ['P', '충청북도'], ['Q', '세종특별자치시']
];

function kakaoFillLocations_(targeting, account) {
  if (String(targeting.locationType || 'ALL') !== 'ALL') return targeting;
  var list = [];
  try {
    list = kakaoList_(kakao_('/targetings/location/depth1', {}, account, 0)).map(function (one) {
      return { value: String(one.value), description: String(one.description || one.depth1Name || one.value),
        depth1Name: String(one.depth1Name || one.description || one.value) };
    });
  } catch (error) { list = []; }
  if (!list.length) {
    list = KAKAO_DEPTH1_FALLBACK.map(function (one) {
      return { value: one[0], description: one[1], depth1Name: one[1] };
    });
  }
  list = list.filter(function (one) { return one.value && one.value !== 'Z'; });
  if (!list.some(function (one) { return one.value === 'U'; })) {
    list.push({ value: 'U', description: '알 수 없음', depth1Name: '알 수 없음' });
  }
  targeting.locationType = 'ALL';
  targeting.locations = list;
  return targeting;
}

/* 화면에 보여 줄 기준값 — 무엇을 본떠 만들지 한 줄로 알려 주고,
   음성 안내(altText) · 프로필 이름 · 행동 버튼처럼 적기 번거로운 값을 미리 채워 준다. */
function kakaoDefaults_(payload) {
  var account = String(payload.account || '').replace(/[^0-9]/g, '');
  if (!account) throw new Error('광고 계정을 고르지 않았습니다.');
  var base = kakaoBase_(account, payload.kind, payload.goal, !!payload.refresh);

  var sample = null;
  var made = kakaoList_(kakaoManySure_([{ key: 'list', path: '/creatives',
    params: { adGroupId: base.group.id, config: 'ON,OFF' } }], account).list);
  for (var i = 0; i < made.length; i += 1) {
    var one = kakaoMany_([{ key: 'one', path: '/creatives/' + made[i].id }], account).one;
    if (one) { sample = one; break; }
  }

  // 기준을 새로 읽었다면 캠페인 나무도 방금 갱신됐다 — 여기서는 담아 둔 것을 쓴다
  var choices = { placements: [], deviceTypes: [], bids: [] };
  try { choices = kakaoChoices_(account, payload.kind); } catch (error) { /* 고를거리는 없어도 만들 수 있다 */ }

  return { ok: true, source: 'kakao', account: account,
    campaign: base.campaign, group: base.group, sample: sample, choices: choices,
    audiences: kakaoAudiences_(account),
    basedOn: { campaign: base.campaignName, group: base.groupName, matchedGoal: base.matchedGoal } };
}

/* 캠페인과 광고그룹을 만든다.
   - 캠페인은 이름이 같은 것이 있으면 그것을 쓴다 (두 번 눌러도 캠페인이 겹치지 않게)
   - 광고그룹은 '틀' 로 고른 기존 광고그룹의 타겟팅 · 요일시간표를 그대로 본뜨고
     이름 · 기간 · 예산과 **화면에서 고른 게재지면 · 입찰형태**를 새로 넣는다
     (게재지면 · 입찰형태를 안 보내면 예전처럼 틀의 값을 그대로 쓴다)
   - 만든 광고그룹은 바로 끈다. 심사가 끝나고 사람이 켜야 한다. */
function kakaoMake_(payload) {
  var account = String(payload.account || '').replace(/[^0-9]/g, '');
  var campaignName = String(payload.campaignName || '').trim();
  var groupName = String(payload.groupName || '').trim();
  var budget = Math.round(Number(payload.budget) || 0);
  var bid = Math.round(Number(payload.bid) || 0);
  var beginDate = String(payload.beginDate || '').trim();
  var endDate = String(payload.endDate || '').trim();
  // 화면에서 고른 게재지면 · 입찰형태. 안 보내면 틀의 값을 쓴다.
  var placements = (Array.isArray(payload.placements) ? payload.placements : [])
    .map(function (one) { return String(one || '').trim(); })
    .filter(function (one) { return !!one; });
  var bidStrategy = String(payload.bidStrategy || '').trim();
  var pricingType = String(payload.pricingType || '').trim();

  if (!account) throw new Error('광고 계정을 고르지 않았습니다.');
  if (!campaignName) throw new Error('캠페인명이 비어 있습니다.');
  if (!groupName) throw new Error('광고그룹명이 비어 있습니다.');
  if (!beginDate) throw new Error('시작일이 비어 있습니다.');
  if (budget < 10000) throw new Error('일예산은 10,000원 이상이어야 합니다.');

  // ① 캠페인 — 이름이 같은 것이 있으면 그것을 쓴다
  var campaignId = '';
  var already = kakaoList_(kakao_('/campaigns', { config: 'ON,OFF' }, account, 0));
  for (var i = 0; i < already.length; i += 1) {
    if (String(already[i].name || '') === campaignName) { campaignId = String(already[i].id); break; }
  }

  /* ② 광고그룹 — 캠페인 안에 **이름이 같은 광고그룹이 있으면 그것을 쓰고 소재만 넣는다**
     (메타 광고 세팅과 같은 규칙). 그 광고그룹의 설정 · 켜짐 상태는 건드리지 않는다.
     이때는 새로 만들 것이 없으니 기준 광고그룹도 읽지 않는다. */
  if (campaignId) {
    var reusedGroup = '';
    try {
      var sameGroups = kakaoList_(kakao_('/adGroups', { campaignId: campaignId, config: 'ON,OFF' }, account, 0));
      for (var g = 0; g < sameGroups.length; g += 1) {
        if (String(sameGroups[g].name || '') === groupName) { reusedGroup = String(sameGroups[g].id); break; }
      }
    } catch (error) { /* 못 읽으면 새로 만든다 */ }
    if (reusedGroup) {
      return { ok: true, source: 'kakao', account: account, campaign: campaignId, group: reusedGroup,
        off: false, reused: true,
        log: ['캠페인은 이미 있는 것을 씁니다 (' + campaignId + ')',
          '광고그룹은 이미 있는 것을 씁니다 (' + reusedGroup + ') — 설정은 그대로 두고 소재만 넣습니다'] };
    }
  }

  // 새로 만들 것이 있을 때만 — 같은 종류 × 목표로 마지막에 만든 광고그룹을 기준으로 삼는다
  var base = kakaoBase_(account, payload.kind, payload.goal, false);
  var tpl = { campaign: base.campaign, group: base.group };

  var log = ['기준: ' + base.groupName + ' (' + base.campaignName + ')'
    + (base.matchedGoal ? '' : ' — 같은 목표가 없어 같은 유형에서 가져왔습니다')];

  if (campaignId) {
    log.push('캠페인은 이미 있는 것을 씁니다 (' + campaignId + ')');
  } else {
    var goal = tpl.campaign.campaignTypeGoal || {};
    var campaignBody = { name: campaignName,
      campaignTypeGoal: { campaignType: goal.campaignType, goal: goal.goal } };
    if (tpl.campaign.objective) campaignBody.objective = tpl.campaign.objective;
    if (tpl.campaign.trackId) campaignBody.trackId = tpl.campaign.trackId;
    if (tpl.campaign.kclid !== null && tpl.campaign.kclid !== undefined) campaignBody.kclid = tpl.campaign.kclid;
    campaignId = kakaoNewId_(kakaoSend_('post', '/campaigns', campaignBody, account));
    if (!campaignId) throw new Error('캠페인을 만들었는데 번호를 못 받았습니다.');
    log.push('캠페인을 만들었습니다 (' + campaignId + ' · '
      + goal.campaignType + ' × ' + goal.goal + ')');
  }

  // ③ 광고그룹 새로 만들기 — 기준 그대로, 이름 · 기간 · 예산만 새로
  var from = tpl.group;
  var targeting = {};
  Object.keys(from.targeting || {}).forEach(function (key) {
    // adAccountId 는 그 광고그룹에만 붙는 값이라 뗀다
    if (key === 'adAccountId') return;
    if (from.targeting[key] === null) return;
    targeting[key] = from.targeting[key];
  });
  // 화면에서 고른 성별 · 나이 · 맞춤타겟을 덮는다 (안 보냈으면 기준 그대로)
  kakaoApplyTarget_(targeting, payload);
  kakaoFillLocations_(targeting, account);

  var schedule = { beginDate: beginDate };
  if (endDate) schedule.endDate = endDate;
  ['mondayTime', 'tuesdayTime', 'wednesdayTime', 'thursdayTime',
    'fridayTime', 'saturdayTime', 'sundayTime'].forEach(function (day) {
    if ((from.schedule || {})[day]) schedule[day] = from.schedule[day];
  });
  if ((from.schedule || {}).detailTime !== undefined && from.schedule.detailTime !== null) {
    schedule.detailTime = from.schedule.detailTime;
  }

  var usePlacements = placements.length ? placements : (from.placements || []);
  var useStrategy = bidStrategy || from.bidStrategy;
  var usePricing = pricingType || from.pricingType;

  /* 디바이스는 **늘 목록으로 콕 집어** 보낸다 (allAvailableDeviceType: false).
     안 보내면 카카오가 '가능한 모든 디바이스' 로 받는데, 유형 × 목표에 따라서는 그게 막혀
     '모든 디바이스 노출을 허용(true)으로 설정할 수 없습니다' 로 400 이 난다.
     기준 광고그룹이 '모든 디바이스' 로 돼 있어 목록이 비어 오면 유형에 맞는 기본값을 쓴다
     (비즈보드는 카카오톡 안이라 모바일만). */
  var useDevices = (from.deviceTypes || []).filter(function (one) { return !!one; });
  if (!useDevices.length) {
    useDevices = String(payload.kind || 'bizboard') === 'display'
      ? ['ANDROID', 'IOS', 'PC'] : ['ANDROID', 'IOS'];
  }

  var groupBody = {
    campaign: { id: Number(campaignId) },
    name: groupName,
    placements: usePlacements,
    allAvailableDeviceType: false,
    deviceTypes: useDevices,
    targeting: targeting,
    pricingType: usePricing,
    bidStrategy: useStrategy,
    bidAmount: bid,
    dailyBudgetAmount: budget,
    pacing: from.pacing,
    schedule: schedule
  };
  var groupId = kakaoNewId_(kakaoSend_('post', '/adGroups', groupBody, account));
  if (!groupId) throw new Error('광고그룹을 만들었는데 번호를 못 받았습니다.');
  log.push('광고그룹을 만들었습니다 (' + groupId + ') — 게재지면 '
    + usePlacements.join(' · ') + (placements.length ? ' (고른 값)' : ' (기준 그대로)')
    + ' / 디바이스 ' + useDevices.join(' · ')
    + ' / 입찰 ' + useStrategy + ' ' + usePricing
    + (bidStrategy || pricingType ? ' (고른 값)' : ' (기준 그대로)'));
  var audienceCount = 0;
  Object.keys(KAKAO_AUDIENCE_FIELDS).forEach(function (field) {
    audienceCount += (targeting[field] || []).length;
  });
  log.push('타겟 — 성별 ' + (targeting.genderType === 'NOT_ALL' ? (targeting.genders || []).join('·') : '전체')
    + ' / 나이 ' + (targeting.ageType === 'NOT_ALL' ? (targeting.ages || []).join('·') : '전체')
    + ' / 맞춤타겟 ' + audienceCount + '개'
    + (payload.demo || payload.audiences ? ' (고른 값)' : ' (기준 그대로)'));

  // ③ 바로 끈다. 심사를 통과한 뒤 사람이 켠다.
  var off = false;
  try {
    kakaoSend_('put', '/adGroups/onOff', { adGroupId: Number(groupId), config: 'OFF' }, account);
    off = true;
  } catch (error) {
    try {
      kakaoSend_('put', '/adGroups/onOff', { id: Number(groupId), config: 'OFF' }, account);
      off = true;
    } catch (second) {
      log.push('[주의] 광고그룹을 끄지 못했습니다 — 모먼트에서 직접 꺼 주세요. ' + second.message);
    }
  }
  if (off) log.push('광고그룹을 꺼 두었습니다 (OFF)');

  return { ok: true, source: 'kakao', account: account,
    campaign: campaignId, group: groupId, off: off, log: log };
}

/* 소재 하나를 만든다. 그림은 브라우저가 base64 로 보낸다.
   UrlFetchApp 은 payload 안에 Blob 이 있으면 multipart/form-data 로 보낸다 —
   카카오가 요구하는 모양이 그것이다. */
function kakaoCreative_(payload) {
  var account = String(payload.account || '').replace(/[^0-9]/g, '');
  var groupId = String(payload.group || '').replace(/[^0-9]/g, '');
  var format = String(payload.format || '').trim();
  var name = String(payload.name || '').trim();
  var altText = String(payload.altText || '').trim();
  var landing = String(payload.landing || '').trim();
  var fileName = String(payload.fileName || 'creative.png').trim();
  var mime = /\.png$/i.test(fileName) ? 'image/png' : 'image/jpeg';

  if (!account) throw new Error('광고 계정을 고르지 않았습니다.');
  if (!groupId) throw new Error('광고그룹 번호가 없습니다.');
  if (!format) throw new Error('소재 형식이 없습니다.');
  if (!landing) throw new Error('랜딩 URL 이 없습니다: ' + name);
  if (!payload.image) throw new Error('그림이 실려 오지 않았습니다: ' + name);

  /* 같은 이름의 소재가 이미 그 광고그룹에 있으면 만들지 않는다 (메타와 같은 규칙).
     이미 있는 광고그룹을 쓸 때 같은 소재를 또 올리지 않게 하는 자리다. */
  try {
    var have = kakaoList_(kakao_('/creatives', { adGroupId: groupId, config: 'ON,OFF' }, account, 0));
    for (var h = 0; h < have.length; h += 1) {
      if (String(have[h].name || '') === name) {
        return { ok: true, source: 'kakao', creative: String(have[h].id), name: name,
          images: 0, skipped: true, note: '' };
      }
    }
  } catch (error) { /* 못 읽으면 그냥 만든다 */ }

  var bytes = Utilities.base64Decode(String(payload.image));
  var blob = Utilities.newBlob(bytes, mime, fileName);

  var form = {
    adGroupId: groupId,
    format: format,
    name: name,
    altText: altText,
    imageFile: blob
  };
  if (format === 'IMAGE_BANNER') {
    /* 비즈보드도 이제 **반응형 랜딩 URL(rspvLandingUrl)** 하나로 보낸다.
       2026-10 개정 뒤 모바일 랜딩 URL 만 보내면 '반응형 랜딩 URL 이 필요합니다' 로 400 이 난다.
       랜딩 칸은 하나만 보낸다 — 둘 이상 보내면 '랜딩 URL 과 다른 랜딩 유형은 동시에 요청할 수
       없습니다' 로 400 이 난다 (landingInfo.* 를 같이 보냈을 때 겪었다).
       옛 방식만 받는 계정이 있을 수 있어, 반응형이 막히면 모바일 랜딩으로 한 번 더 해 본다. */
    form.rspvLandingUrl = landing;
  } else {
    // 반응형 랜딩은 다른 URL 과 같이 못 쓴다 — 이것 하나만 보낸다
    form.rspvLandingUrl = landing;
    form.title = String(payload.title || '').trim();
    form.description = String(payload.description || '').trim();
    form.profileName = String(payload.profileName || '').trim();
    form.actionButton = String(payload.actionButton || 'PURCHASE').trim();
    /* 프로필 이미지는 **파일로** 붙인다. 카카오 문서: multipart 방식은 profileImageFile,
       json 방식은 profileImageFileUrl 이 필수다. 소재 그림을 파일로 보내니 multipart 이고,
       URL 로 보내면 '프로필 이미지 URL을 전달해야 합니다' 로 400 이 난다.
       그래서 기준 소재의 프로필 이미지 주소를 여기서 받아 파일로 바꿔 넣는다. */
    form.profileImageFile = kakaoProfileBlob_(payload.profileImageUrl);
  }

  /* 같은 이름의 다른 사이즈(파일명(세로) 같은 것)는 **소재를 따로** 만든다.
     카카오 API 의 imageFile 은 한 장짜리 칸이다 (여러 장 칸은 Multipart File[] 로 따로 적혀 있다).
     같은 칸 이름으로 두 장을 보내 봤더니 오류 없이 한 장만 들어갔다 — 그래서 묶어 보내지 않는다.
     세로 소재는 이름 뒤에 파일명의 (세로) 같은 꼬리를 붙여 짝을 알아보게 한다. */
  var extras = format === 'IMAGE_NATIVE' && Array.isArray(payload.extras)
    ? payload.extras.filter(function (one) { return one && one.image; }) : [];
  var first;
  try {
    first = kakaoCreativeOne_(form, account, name);
  } catch (error) {
    // 반응형 랜딩을 안 받는 비즈보드면 예전 길(모바일 랜딩)로 한 번 더
    if (format !== 'IMAGE_BANNER' || !/랜딩|landing/i.test(String(error && error.message))) throw error;
    delete form.rspvLandingUrl;
    form.mobileLandingUrl = landing;
    first = kakaoCreativeOne_(form, account, name);
  }
  var ids = [first];
  var failed = [];
  extras.forEach(function (one, at) {
    var extraName = String(one.fileName || '');
    var tail = (extraName.match(/([^)]*)/) || [])[0] || ' ' + (at + 2);
    var copy = {};
    Object.keys(form).forEach(function (key) { copy[key] = form[key]; });
    copy.name = name + tail;
    copy.imageFile = Utilities.newBlob(Utilities.base64Decode(String(one.image)),
      /.png$/i.test(extraName) ? 'image/png' : 'image/jpeg', extraName || 'creative.jpg');
    try {
      ids.push(kakaoCreativeOne_(copy, account, copy.name));
    } catch (error) {
      failed.push(copy.name + ' — ' + String((error && error.message) || error));
    }
  });
  return { ok: true, source: 'kakao', creative: ids.join(', '), name: name,
    images: ids.length, note: failed.length ? '실패: ' + failed.join(' / ') : '' };
}

function kakaoCreativeOne_(form, account, name) {
  kakaoWait_(KAKAO_WRITE_GAP, false);
  var response = UrlFetchApp.fetch(KAKAO_URL + '/creatives', {
    method: 'post',
    payload: form,
    muteHttpExceptions: true,
    headers: { Authorization: 'Bearer ' + kakaoToken_(), adAccountId: String(account) }
  });
  return kakaoNewId_(kakaoAnswer_(response, 'POST /creatives (' + name + ')'));
}

// 프로필 이미지 주소 → 파일. 소재마다 같은 그림이라 한 번 받은 것은 이 실행 안에서 다시 쓴다.
var kakaoProfileKept = {};
function kakaoProfileBlob_(url) {
  var link = String(url || '').trim();
  if (link.indexOf('//') === 0) link = 'https:' + link;
  if (!/^https?:\/\//.test(link)) {
    throw new Error('프로필 이미지를 못 가져왔습니다 — 기준 광고그룹 소재에 프로필 이미지가 없습니다.');
  }
  if (kakaoProfileKept[link]) return kakaoProfileKept[link];
  var response = UrlFetchApp.fetch(link, { muteHttpExceptions: true, followRedirects: true });
  if (response.getResponseCode() >= 400) {
    throw new Error('프로필 이미지를 받지 못했습니다 (HTTP ' + response.getResponseCode() + '): ' + link);
  }
  var blob = response.getBlob();
  var type = String(blob.getContentType() || '');
  var png = /png/i.test(type) || /\.png(\?|$)/i.test(link);
  blob.setContentType(png ? 'image/png' : 'image/jpeg');
  blob.setName(png ? 'profile.png' : 'profile.jpg');
  kakaoProfileKept[link] = blob;
  return blob;
}

function kakaoTokenShape_() {
  var token = cleanToken_(PropertiesService.getScriptProperties().getProperty('KAKAO_BUSINESS_TOKEN'));
  if (!token) return '스크립트 속성이 비어 있습니다';
  return token.length + '자, ' + token.slice(0, 4) + '… 로 시작';
}

// ── 상세 보기 (게재지면 · 연령대 · 성별 · 위치) ────────────────────────
// 매체마다 부르는 이름이 달라서 화면이 쓰는 한 낱말로 맞춰 둔다.
//   placement 게재지면 · age 연령대 · gender 성별 · region 위치
// 한 번에 하나씩만 쪼갠다. (여러 개를 겹치면 줄 수가 폭발하고 매체마다 되는 조합이 다르다)
var META_BREAKDOWNS = {
  placement: 'publisher_platform,platform_position',
  age: 'age',
  gender: 'gender',
  ageGender: 'age,gender',
  region: 'region'
};

var KAKAO_BREAKDOWNS = {
  placement: 'PLACEMENT',
  age: 'AGE_BAND',
  gender: 'GENDER',
  ageGender: 'AGE_BAND_GENDER',
  region: 'LOCATION'
};

// 구글은 쪼개기마다 보는 자리(리소스)가 다르다. 위치는 지역 번호만 와서 아직 붙이지 않았다.
// 광고그룹으로 좁힐 때는 게재지면도 ad_group 에서 읽는다 (campaign 리소스로는 못 거른다).
var ADS_BREAKDOWNS = {
  placement: { from: 'campaign', adGroupFrom: 'ad_group', field: 'segments.ad_network_type', pick: function (row) { return (row.segments || {}).adNetworkType; } },
  age: { from: 'age_range_view', field: 'ad_group_criterion.age_range.type', pick: function (row) { return ((row.adGroupCriterion || {}).ageRange || {}).type; } },
  gender: { from: 'gender_view', field: 'ad_group_criterion.gender.type', pick: function (row) { return ((row.adGroupCriterion || {}).gender || {}).type; } }
};

var BREAKDOWN_CACHE_SECONDS = 600;

// 상세 한 줄도 캠페인 줄과 같은 칸을 쓴다. 화면이 같은 코드로 그린다.
// 연령 × 성별처럼 두 가지로 쪼갤 때는 series 에 둘째 값을 담는다.
function breakdownRow_(label, base, series) {
  base.id = series ? label + '|' + series : label;
  base.name = label || '(알 수 없음)';
  base.series = series || '';
  return base;
}

function breakdownSort_(rows) {
  return rows.sort(function (a, b) {
    if (b.spend !== a.spend) return b.spend - a.spend;
    return String(a.name).localeCompare(String(b.name));
  });
}

// ── 메타 ────────────────────────────────────────────────────────
/* 쪼갤 것을 **여러 개** 받는다 (breakdowns=placement,age).
   소재별 결과의 [상세] 는 게재지면 · 연령을 같이 보는데, 하나씩 부르면 Apps Script 를
   그 수만큼 다녀온다 — 그 왕복 하나하나가 그대로 사람이 기다리는 시간이다.
   옛 화면이 보내는 breakdown(하나) 도 그대로 받는다. */
function metaWant_(payload) {
  var raw = payload.breakdowns;
  var list = [];
  if (Object.prototype.toString.call(raw) === '[object Array]') list = raw;
  else if (raw) list = String(raw).split(',');
  if (!list.length && payload.breakdown) list = [payload.breakdown];
  var out = [];
  list.forEach(function (one) {
    var name = String(one || '').trim();
    if (!name || out.indexOf(name) >= 0) return;
    if (!META_BREAKDOWNS[name]) throw new Error('모르는 상세 항목입니다: ' + name);
    out.push(name);
  });
  if (!out.length) throw new Error('쪼갤 것을 고르지 않았습니다.');
  return out;
}

// 받아 온 줄을 화면이 쓰는 모양으로 (쪼갠 종류마다 이름 자리가 다르다)
function metaBreakdownRows_(rows, name, window) {
  return breakdownSort_(rows.map(function (row) {
    if (name === 'placement') {
      var place = [row.publisher_platform, row.platform_position]
        .filter(function (part) { return !!part; }).join(' · ');
      return breakdownRow_(place, metrics_(row, {}, window));
    }
    if (name === 'ageGender') {
      return breakdownRow_(row.age || '', metrics_(row, {}, window), row.gender || '');
    }
    return breakdownRow_(row[name] || '', metrics_(row, {}, window));
  }));
}

var META_BREAKDOWN_FIELDS = 'account_id,spend,impressions,clicks,inline_link_clicks,reach,frequency,'
  + 'actions,catalog_segment_actions,action_values,catalog_segment_value';

/* 상세는 **여러 소재를 한꺼번에** 받는다 (ads=번호,번호,…).
   재어 보니 기다림의 절반 넘게가 메타가 아니라 Apps Script 를 한 번 다녀오는 값이다 —
   아무 일도 안 하는 doGet 이 1.5~4초 걸린다. 메타 쪽은 소재 하나가 1.2~1.8초인데,
   열두 개를 한꺼번에 보내도 2.2초밖에 안 걸렸다 (fetchAll 이라 같이 간다).
   그래서 화면은 지금 보이는 소재들을 **미리** 한 번에 받아 두고, [상세] 를 누르면
   메타에 묻지 않고 그 자리에서 그린다.
   담아 두는 열쇠는 소재마다 따로라, 예전처럼 하나씩 물어 담아 둔 값도 그대로 맞는다. */
var META_BREAKDOWN_JOBS = 24;   // 한 번에 보낼 (소재 × 쪼개기) 수

function metaBreakdown_(payload) {
  var account = String(payload.account || '').trim();
  if (account && account.indexOf('act_') !== 0) account = 'act_' + account;
  var scope = String(payload.adset || payload.campaign || account).trim();
  if (!scope) throw new Error('광고 계정을 고르지 않았습니다.');

  var since = String(payload.since || '');
  var until = String(payload.until || '');
  if (!/^\d{4}-\d{2}-\d{2}$/.test(since) || !/^\d{4}-\d{2}-\d{2}$/.test(until)) {
    throw new Error('조회 기간이 올바르지 않습니다.');
  }

  var window = META_WINDOWS.indexOf(String(payload.attribution || '')) >= 0
    ? String(payload.attribution) : '';
  var cache = CacheService.getScriptCache();
  var wanted = metaWant_(payload);

  /* 받아 올 소재들. **맨 앞은 늘 지금 누른 것**이다 — 개수가 넘치면 뒤가 잘리는데,
     사람이 기다리는 것은 맨 앞 하나뿐이라 그것만은 꼭 받아야 한다. */
  var scopes = [scope];
  String(payload.ads || '').split(',').forEach(function (one) {
    var id = String(one || '').trim();
    if (id && scopes.indexOf(id) < 0) scopes.push(id);
  });

  var slot = function (who, name) {
    return ['metaBd', who, name, since, until, window || 'default'].join('|');
  };

  /* 담아 둔 것은 그대로 쓰고, 남은 것만 **한꺼번에** 메타에 묻는다. */
  var many = {};
  var jobs = [];
  scopes.forEach(function (who) {
    many[who] = {};
    wanted.forEach(function (name) {
      if (!payload.refresh) {
        var hit = cacheGet_(cache, slot(who, name));
        if (hit) {
          try { many[who][name] = JSON.parse(hit).rows; return; } catch (ignore) { /* 깨졌으면 다시 읽는다 */ }
        }
      }
      if (jobs.length >= META_BREAKDOWN_JOBS) return;   // 너무 많이는 받지 않는다
      jobs.push({ key: who + '|' + name, who: who, name: name,
        path: '/' + who + '/insights',
        params: {
          breakdowns: META_BREAKDOWNS[name],
          fields: META_BREAKDOWN_FIELDS,
          time_range: JSON.stringify({ since: since, until: until }),
          limit: 300,
          use_unified_attribution_setting: 'true',
          action_attribution_windows: META_WINDOWS.join(',')
        } });
    });
  });

  if (jobs.length) {
    var packs = graphMany_(jobs);
    jobs.forEach(function (job) {
      var body = packs[job.key];
      var rows = null;
      if (body && body.data && !(body.paging && body.paging.next)) {
        rows = body.data;
      } else if (job.who === scope) {
        /* 한꺼번에 보내기는 한 쪽만 받는다. 소재 하나를 쪼개면 줄이 스무 개 안팎이라
           한 쪽으로 끝나지만, 쪽이 더 있거나 못 받았으면 제대로 다시 받는다.
           **지금 누른 소재만** 그렇게 한다 — 미리 받아 두는 것까지 하나씩 다시 받으면
           빨라지자고 한 일이 도로 느려진다. */
        rows = graphAll_(job.path, job.params, 5);
      } else {
        return;   // 미리 받는 것은 못 받으면 조용히 건너뛴다 (누를 때 다시 묻는다)
      }
      many[job.who][job.name] = metaBreakdownRows_(rows, job.name, window);
      breakdownCache_(cache, slot(job.who, job.name),
        { ok: true, source: 'meta', breakdown: job.name, rows: many[job.who][job.name] });
    });
  }

  // rows 는 옛 화면을 위한 자리다 (고른 것 중 첫 하나). 새 화면은 sets · many 를 본다.
  var out = many[scope] || {};
  return { ok: true, source: 'meta', breakdown: wanted[0],
    rows: out[wanted[0]] || [], sets: out, many: many };
}

// ── 카카오 ──────────────────────────────────────────────────────
function kakaoBreakdown_(payload) {
  var dimension = KAKAO_BREAKDOWNS[payload.breakdown];
  if (!dimension) throw new Error('모르는 상세 항목입니다: ' + payload.breakdown);

  var account = String(payload.account || '').replace(/[^0-9]/g, '');
  if (!account) throw new Error('광고 계정을 고르지 않았습니다.');
  var when = kakaoDates_(payload);
  var window = kakaoWindow_(payload.attribution);
  var campaign = String(payload.campaign || '').replace(/[^0-9]/g, '');
  var adGroup = String(payload.adset || '').replace(/[^0-9]/g, '');

  var cache = CacheService.getScriptCache();
  var key = ['kakaoBd', account, campaign, adGroup, payload.breakdown, when.since, when.until, window].join('|');
  if (!payload.refresh) {
    var hit = cacheGet_(cache, key);
    if (hit) return JSON.parse(hit);
  }

  // 광고그룹을 고르면 그 그룹만, 캠페인을 고르면 그 캠페인만, 아니면 계정 전체를 쪼갠다.
  var rows;
  if (adGroup) {
    rows = kakaoReportRows_('/adGroups/report', {
      adGroupId: adGroup, metricsGroup: KAKAO_METRICS, dimension: dimension, level: 'AD_GROUP'
    }, when, account);
  } else if (campaign) {
    rows = kakaoReportRows_('/campaigns/report', {
      campaignId: campaign, metricsGroup: KAKAO_METRICS, dimension: dimension, level: 'CAMPAIGN'
    }, when, account);
  } else {
    rows = kakaoReportRows_('/adAccounts/report', {
      adAccountId: account, metricsGroup: KAKAO_METRICS, dimension: dimension
    }, when, account);
  }

  // dimensions 에는 id 칸과 쪼갠 칸이 함께 온다. id 가 아닌 쪽이 우리가 볼 이름이다.
  // 연령 × 성별은 두 칸으로 오기도 하고 한 칸에 붙여 오기도 해서 둘 다 받는다.
  var merged = {};
  var labels = {};
  rows.forEach(function (row) {
    var dimensions = row.dimensions || {};
    var found = [];
    Object.keys(dimensions).forEach(function (name) {
      if (/(_id|Id)$/.test(name)) return;
      found.push(String(dimensions[name]));
    });
    if (payload.breakdown === 'ageGender' && found.length === 1) {
      found = found[0].split(/\s*[|/,_]\s*/);
    }
    var key = found.join('|');
    if (!labels[key]) labels[key] = { name: found[0] || '', series: found[1] || '' };
    if (!merged[key]) merged[key] = {};
    var metrics = row.metrics || {};
    Object.keys(metrics).forEach(function (name) {
      if (typeof metrics[name] !== 'number') return;
      merged[key][name] = (merged[key][name] || 0) + metrics[name];
    });
  });

  var out = Object.keys(merged).map(function (key) {
    return breakdownRow_(labels[key].name, kakaoMetrics_(merged[key], {}, window), labels[key].series);
  });

  return breakdownCache_(cache, key, { ok: true, source: 'kakao', breakdown: payload.breakdown, rows: breakdownSort_(out) });
}

// ── 구글 ────────────────────────────────────────────────────────
function adsBreakdown_(payload) {
  var spec = ADS_BREAKDOWNS[payload.breakdown];
  if (!spec) {
    throw new Error('구글은 이 항목을 아직 볼 수 없습니다: ' + payload.breakdown
      + ' (게재지면 · 연령대 · 성별만 됩니다)');
  }

  var customer = String(payload.account || '').replace(/[^0-9]/g, '');
  if (!customer) throw new Error('광고 계정을 고르지 않았습니다.');
  var since = String(payload.since || '');
  var until = String(payload.until || '');
  if (!/^\d{4}-\d{2}-\d{2}$/.test(since) || !/^\d{4}-\d{2}-\d{2}$/.test(until)) {
    throw new Error('조회 기간이 올바르지 않습니다.');
  }
  var campaign = String(payload.campaign || '').replace(/[^0-9]/g, '');
  var adGroup = String(payload.adset || '').replace(/[^0-9]/g, '');

  var cache = CacheService.getScriptCache();
  var key = ['adsBd', customer, campaign, adGroup, payload.breakdown, since, until].join('|');
  if (!payload.refresh) {
    var hit = cacheGet_(cache, key);
    if (hit) return JSON.parse(hit);
  }

  var from = adGroup ? (spec.adGroupFrom || spec.from) : spec.from;
  var where = ' WHERE segments.date BETWEEN "' + since + '" AND "' + until + '"'
    + (campaign ? ' AND campaign.id = ' + campaign : '')
    + (adGroup ? ' AND ad_group.id = ' + adGroup : '');
  var rows = adsQuery_(customer, 'SELECT ' + spec.field + ', '
    + 'metrics.cost_micros, metrics.impressions, metrics.clicks, metrics.conversions, metrics.conversions_value '
    + 'FROM ' + from + where, 8);

  // 쪼갠 줄의 결과도 카테고리로 나눠 받는다 (구매 · 장바구니 · 리드).
  // 게재지면 · 연령 · 성별 모두 이 조각을 함께 준다 — 직접 물어보고 확인했다.
  var byCategory = adsCategories_(adsQuery_(customer, 'SELECT ' + spec.field + ', '
    + 'segments.conversion_action_category, metrics.conversions '
    + 'FROM ' + from + where + ' AND metrics.conversions > 0', 8), function (row) {
    return String(spec.pick(row) || '');
  });

  // 같은 값이 광고그룹마다 나뉘어 오므로 이름으로 모은다.
  var merged = {};
  rows.forEach(function (row) {
    var label = String(spec.pick(row) || '');
    if (!merged[label]) {
      merged[label] = { costMicros: 0, impressions: 0, clicks: 0, conversions: 0, conversionsValue: 0 };
    }
    var metrics = row.metrics || {};
    merged[label].costMicros += Number(metrics.costMicros || 0);
    merged[label].impressions += Number(metrics.impressions || 0);
    merged[label].clicks += Number(metrics.clicks || 0);
    merged[label].conversions += Number(metrics.conversions || 0);
    merged[label].conversionsValue += Number(metrics.conversionsValue || 0);
  });

  var out = Object.keys(merged).map(function (label) {
    return breakdownRow_(label, adsMetrics_({ metrics: merged[label] }, byCategory[label], {}));
  });

  return breakdownCache_(cache, key, { ok: true, source: 'google', breakdown: payload.breakdown, rows: breakdownSort_(out) });
}

function breakdownCache_(cache, key, result) {
  var text = JSON.stringify(result);
  cachePut_(cache, key, text, BREAKDOWN_CACHE_SECONDS);
  return result;
}

// ── 네이버 GFA 성과 (매체별 성과 화면의 네이버 탭) ────────────────────────
// GFA 에는 공개 API 가 없다. 그래서 이 매체만 흐름이 거꾸로다.
//   PC 에서 get_gfa_report.py 가 관리 화면 내부 API 로 성과를 받아 → naverAppend 로 여기에 쌓고
//   화면은 naverReport 로 그 시트를 읽는다. (다른 매체처럼 실시간 조회가 아니다)
// **하루 단위로 쌓는다.** 그래야 화면이 아무 기간이나 골라도 합쳐서 답할 수 있다.
var NAVER_SHEET_NAME = '네이버성과';

// 시트 열. 날짜 · 계정 · 단위 · ID 네 칸이 한 줄을 가리키는 열쇠다.
// cpc · ctr · roas 는 두지 않는다. 더하면 틀리는 값이라 합계에서 다시 계산한다.
// 상태 · 예산은 '적재한 그 시각의 값' 이라 날짜별 값이 아니다. 그래서 맨 뒤에 두었고,
// 합칠 때는 가장 늦은 날짜의 줄에 적힌 값을 쓴다. (이미 쌓인 줄을 밀지 않으려고 뒤에 붙였다)
var NAVER_HEADERS = ['날짜', '계정', '계정명', '단위', 'ID', '이름',
  '캠페인ID', '캠페인명', '광고그룹ID', '광고그룹명', '목적',
  '광고비', '노출', '클릭', '구매', '장바구니', '가입', '결과', '전환매출', '적재시각',
  '상태', '예산', '썸네일', '문구', '짧은문구', '집행시작', '집행종료'];

function naverSheet_() {
  var book = SpreadsheetApp.openById(SHEET_ID);
  var sheet = book.getSheetByName(NAVER_SHEET_NAME);
  if (!sheet) {
    sheet = book.insertSheet(NAVER_SHEET_NAME, book.getNumSheets());
    sheet.getRange(1, 1, 1, NAVER_HEADERS.length).setValues([NAVER_HEADERS]).setFontWeight('bold');
    sheet.setFrozenRows(1);
    return sheet;
  }
  // 열이 늘어난 뒤 처음 열렸으면 머리글만 채운다. 쌓여 있던 줄은 그대로 둔다.
  var width = sheet.getLastColumn();
  if (width < NAVER_HEADERS.length) {
    sheet.getRange(1, width + 1, 1, NAVER_HEADERS.length - width)
      .setValues([NAVER_HEADERS.slice(width)]).setFontWeight('bold');
  }
  return sheet;
}

// 날짜 칸은 시트가 날짜로 바꿔 둘 수도, 글자로 남을 수도 있다. 늘 YYYY-MM-DD 로 읽는다.
function naverDay_(value) {
  if (value instanceof Date) return Utilities.formatDate(value, 'Asia/Seoul', 'yyyy-MM-dd');
  return String(value || '').trim().slice(0, 10);
}

function naverKey_(row) {
  return [row.date, row.accountId, row.level, row.id].join('|');
}

// ── 적재 (PC 의 스크래퍼가 부른다) ──────────────────────────────────
// 같은 날짜 · 같은 줄이 다시 오면 덮어쓴다. 어제 값이 나중에 바뀌어도 두 줄로 남지 않는다.
function naverAppend_(payload) {
  var rows = payload.rows || [];
  if (!rows.length) return { ok: false, error: '적재할 줄이 없습니다.' };

  // 적재는 여러 PC 에서 올 수 있다. 두 번이 겹치면 둘 다 '새 줄' 로 보고 같은 줄을 두 개 붙여
  // 숫자가 두 배가 된다. 그래서 한 번에 한 사람만 쓰게 한다.
  var lock = LockService.getScriptLock();
  if (!lock.tryLock(60000)) {
    return { ok: false, error: '다른 곳에서 적재하는 중입니다. 잠시 뒤 다시 시도해 주세요.' };
  }
  try {
    var done = naverWrite_(rows);
    naverStamp_(true);   // 담아 둔 조회를 버린다
    return done;
  } finally {
    lock.releaseLock();
  }
}

function naverWrite_(rows) {
  var sheet = naverSheet_();
  var stamp = new Date();

  // 이미 있는 줄의 자리를 열쇠로 찾아 둔다.
  // 썸네일 · 문구도 함께 읽어 둔다 — 적재가 미리보기를 광고그룹 몇 개까지만 물어보므로,
  // 이번에 못 받은 소재를 빈 값으로 덮으면 이미 채워 둔 미리보기가 사라진다.
  var at = {};
  var kept = {};   // 행번호 → [썸네일, 문구, 짧은문구]
  var lastRow = sheet.getLastRow();
  if (lastRow > 1) {
    var have = sheet.getRange(2, 1, lastRow - 1, 5).getValues();
    var side = sheet.getRange(2, 23, lastRow - 1, 3).getValues();
    have.forEach(function (line, i) {
      var key = [naverDay_(line[0]), String(line[1]), String(line[3]), String(line[4])].join('|');
      at[key] = i + 2;
      kept[i + 2] = side[i];
    });
  }

  var fresh = [];
  var updates = [];   // [행번호, 한 줄]
  rows.forEach(function (row) {
    var line = [
      String(row.date || '').slice(0, 10),
      String(row.accountId || ''),
      String(row.accountName || ''),
      String(row.level || ''),
      String(row.id || ''),
      String(row.name || ''),
      String(row.campaignId || ''),
      String(row.campaignName || ''),
      String(row.adsetId || ''),
      String(row.adsetName || ''),
      String(row.objective || ''),
      Number(row.spend || 0),
      Number(row.impressions || 0),
      Number(row.clicks || 0),
      Number(row.purchase || 0),
      Number(row.addToCart || 0),
      Number(row.lead || 0),
      Number(row.results || 0),
      Number(row.revenue || 0),
      stamp,
      String(row.status || ''),
      Number(row.budget || 0),
      String(row.thumbnail || ''),
      String(row.copy || ''),
      String(row.altCopy || ''),
      String(row.begin || ''),
      String(row.end || '')
    ];
    var found = at[naverKey_(row)];
    if (found) {
      // 빈 값은 이미 있는 값을 지우지 않는다 (썸네일 · 문구 · 짧은문구)
      var side = kept[found] || ['', '', ''];
      if (!line[22] && side[0]) line[22] = String(side[0]);
      if (!line[23] && side[1]) line[23] = String(side[1]);
      if (!line[24] && side[2]) line[24] = String(side[2]);
      updates.push([found, line]);
    } else {
      fresh.push(line);
    }
  });

  // 고칠 줄은 한 줄씩, 새 줄은 한 번에 붙인다
  updates.forEach(function (pair) {
    sheet.getRange(pair[0], 1, 1, NAVER_HEADERS.length).setValues([pair[1]]);
  });
  if (fresh.length) {
    sheet.getRange(sheet.getLastRow() + 1, 1, fresh.length, NAVER_HEADERS.length).setValues(fresh);
  }

  return { ok: true, added: fresh.length, updated: updates.length };
}

// ── 조회 (화면이 부른다) ────────────────────────────────────────────
// 시트에 쌓인 하루치 줄을 고른 기간만큼 합쳐 준다.
// 모양은 metaReport_ · kakaoReport_ 와 같다. 화면이 같은 코드로 표를 그린다.
// 시트를 한 번만 훑어, 고른 계정 · 기간의 줄을 단위별로 합쳐 둔다.
// (성과 화면과 소재 화면이 같은 함수를 쓴다. 시트 읽기가 가장 느린 일이라 한 번에 끝낸다)
function naverGather_(account, since, until) {
  var sheet = naverSheet_();
  var lastRow = sheet.getLastRow();
  if (lastRow < 2) {
    throw new Error('네이버 성과가 아직 적재되지 않았습니다. PC 에서 get_gfa_report.py 를 돌려 주세요.');
  }

  var grid = sheet.getRange(2, 1, lastRow - 1, NAVER_HEADERS.length).getValues();
  var found = { levels: {}, days: {}, names: {}, newest: '' };
  var latest = {};   // 단위|ID → 그 줄에서 본 가장 늦은 날짜 (상태 · 예산을 그 날 값으로 쓴다)

  grid.forEach(function (line) {
    var day = naverDay_(line[0]);
    var accountId = String(line[1]);
    if (account && accountId !== account) return;
    found.names[accountId] = String(line[2]) || accountId;
    if (day < since || day > until) return;

    var level = String(line[3]);
    if (!found.levels[level]) found.levels[level] = {};
    var into = found.levels[level];

    found.days[day] = true;
    var id = String(line[4]);
    var entry = into[id];
    if (!entry) {
      entry = {
        id: id,
        name: String(line[5]) || id,
        campaignId: String(line[6]),
        campaignName: String(line[7]),
        adsetId: String(line[8]),
        adsetName: String(line[9]),
        objective: String(line[10]),
        spend: 0, impressions: 0, clicks: 0, linkClicks: 0,
        purchase: 0, addToCart: 0, lead: 0, custom: 0, results: 0, revenue: 0,
        active: false, status: '', budget: 0, budgetKind: '', goal: '',
        thumbnail: '', copy: '', altCopy: '', begin: '', end: ''
      };
      into[id] = entry;
    }

    // 상태 · 예산은 적재한 시각의 값이다. 가장 늦은 날짜의 줄에 적힌 것을 쓴다.
    var mark = level + '|' + id;
    if (!latest[mark] || day >= latest[mark]) {
      latest[mark] = day;
      entry.status = String(line[20] || '');
      entry.active = entry.status === 'ON';
      entry.budget = Number(line[21] || 0);
      entry.budgetKind = entry.budget ? 'daily' : '';
      entry.thumbnail = String(line[22] || '');
      entry.copy = String(line[23] || '');
      entry.altCopy = String(line[24] || '');
      entry.begin = naverDay_(line[25]);
      entry.end = naverDay_(line[26]);
    }
    entry.spend += netSpend_(line[11]);
    entry.impressions += Number(line[12] || 0);
    entry.clicks += Number(line[13] || 0);
    entry.purchase += Number(line[14] || 0);
    entry.addToCart += Number(line[15] || 0);
    entry.lead += Number(line[16] || 0);
    /* 결과는 **구매완료 수**(14번 칸)만 센다.
       시트의 '결과' 칸(17번)은 GFA 화면이 센 전환 합(convCount)이라 위시리스트 ·
       페이지뷰처럼 우리가 안 보는 전환까지 들어가 있다. 그대로 쓰면 GFA 만 결과가
       부풀고 CPA 가 싸 보인다.
       시트에는 매체가 센 값이 그 칸에 그대로 남는다 — 바꿔 보는 것은 읽을 때뿐이다. */
    entry.results += Number(line[14] || 0);
    // 전환값도 구매완료 전환매출액이다 (적재가 purchaseConvSales 를 넣는다)
    entry.revenue += Number(line[18] || 0);
    entry.linkClicks = entry.clicks;   // GFA 는 클릭이 한 가지다

    var loaded = line[19] instanceof Date ? line[19].toISOString() : String(line[19] || '');
    if (loaded > found.newest) found.newest = loaded;
  });
  return found;
}

// 여러 단위를 한 표에 합친다. 애드부스트는 광고그룹이 없고 애셋그룹을 쓰기 때문이다.
function naverMerge_(found, levels) {
  var out = {};
  levels.forEach(function (level) {
    var bucket = found.levels[level] || {};
    Object.keys(bucket).forEach(function (id) { out[id] = bucket[id]; });
  });
  return out;
}

function naverDates_(payload) {
  var since = String(payload.since || '');
  var until = String(payload.until || '');
  if (!/^\d{4}-\d{2}-\d{2}$/.test(since) || !/^\d{4}-\d{2}-\d{2}$/.test(until)) {
    throw new Error('조회 기간이 올바르지 않습니다.');
  }
  return { since: since, until: until };
}

// 적재하면 담아 둔 조회를 버려야 한다. 열쇠에 계정 · 기간이 들어 있어 하나씩 지울 수 없으니,
// 열쇠에 '판 번호' 를 함께 넣고 적재할 때 그 번호를 올린다. 번호가 바뀌면 옛 열쇠는
// 아무도 찾지 않으므로 곧바로 새로 읽는다. (적재하고 화면을 열었을 때 옛 숫자가 보이면 안 된다)
function naverStamp_(bump) {
  var store = PropertiesService.getScriptProperties();
  var now = Number(store.getProperty('NAVER_STAMP') || 0);
  if (bump) {
    now += 1;
    store.setProperty('NAVER_STAMP', String(now));
  }
  return now;
}

// GFA 는 시트를 통째로 훑는다 — 줄이 만 개 넘어가면 그것만 30초가 넘는다.
// 다른 매체와 같이 담아 둔다. 적재는 하루 세 번이라 5분 담아 두어도 값이 어긋나지 않는다.
function naverReport_(payload) {
  var account = String(payload.account || '').replace(/[^0-9]/g, '');
  var when = naverDates_(payload);

  var cache = CacheService.getScriptCache();
  var key = ['naver', naverStamp_(false), account, when.since, when.until].join('|');
  if (!payload.refresh) {
    var hit = cacheGet_(cache, key);
    if (hit) {
      try {
        var cached = JSON.parse(hit);
        cached.cached = true;
        return cached;
      } catch (error) { /* 깨졌으면 다시 읽는다 */ }
    }
  }

  var found = naverGather_(account, when.since, when.until);

  var result = {
    ok: true,
    source: 'naver',
    account: {
      id: account,
      name: found.names[account] || account,
      currency: 'KRW',
      timezone: 'Asia/Seoul'
    },
    range: when,
    campaigns: sortBySpend_(naverMerge_(found, ['CAMPAIGN'])),
    adsets: sortBySpend_(naverMerge_(found, ['AD_SET', 'ASSET_GROUP'])),
    // 적재가 빠진 날을 알려 준다. 화면이 '이 기간은 일부만 적재됨' 을 띄울 수 있게.
    coverage: naverCoverage_(when.since, when.until, found.days),
    fetchedAt: found.newest || new Date().toISOString()
  };

  cachePut_(cache, key, JSON.stringify(result), META_CACHE_SECONDS);
  return result;
}

// 소재별 결과. 적재할 때 --level CREATIVE 를 함께 넣어야 값이 있다.
// 미리보기 이미지는 적재할 때 소재 목록에서 받아 함께 쌓는다 (썸네일 열).
function naverCreatives_(payload) {
  var account = String(payload.account || '').replace(/[^0-9]/g, '');
  var when = naverDates_(payload);
  var campaign = String(payload.campaign || '').replace(/[^0-9]/g, '');
  var adset = String(payload.adset || '').replace(/[^0-9]/g, '');
  // 광고그룹을 여럿 받으면 시트를 한 번만 훑어 그것들을 다 준다
  var many = manyIds_(payload);
  var wantMany = {};
  many.forEach(function (one) { wantMany[String(one)] = true; });

  // 성과 쪽과 같이 담아 둔다. 여기도 시트를 통째로 훑어 10초쯤 걸린다.
  var cache = CacheService.getScriptCache();
  var cap = CREATIVE_LIMIT;
  var key = ['naverAds', naverStamp_(false), account, campaign, adset, many.join(','),
    when.since, when.until].join('|');
  if (!payload.refresh) {
    var hit = cacheGet_(cache, key);
    if (hit) {
      try {
        var cached = JSON.parse(hit);
        cached.cached = true;
        return cached;
      } catch (error) { /* 깨졌으면 다시 읽는다 */ }
    }
  }

  var found = naverGather_(account, when.since, when.until);
  var bucket = naverMerge_(found, ['CREATIVE']);
  var creatives = Object.keys(bucket).map(function (id) {
    var row = bucket[id];
    row.video = '';   // GFA 소재는 이미지만 적재한다 (동영상 소재도 표지 이미지가 온다)
    return row;
  }).filter(function (row) {
    if (many.length) return !!wantMany[String(row.adsetId)];
    if (adset) return row.adsetId === adset;
    if (campaign) return row.campaignId === campaign;
    return true;
  }).sort(function (a, b) { return b.spend - a.spend; }).slice(0, cap);

  var result = {
    ok: true,
    source: 'naver',
    scope: adset || campaign || account,
    range: when,
    creatives: creatives,
    coverage: naverCoverage_(when.since, when.until, found.days),
    fetchedAt: found.newest || new Date().toISOString()
  };

  cachePut_(cache, key, JSON.stringify(result), META_CACHE_SECONDS);
  return result;
}

// 기간 안에서 적재된 날 · 빠진 날을 센다.
function naverCoverage_(since, until, days) {
  var missing = [];
  var at = new Date(since + 'T00:00:00+09:00');
  var end = new Date(until + 'T00:00:00+09:00');
  var loaded = 0;
  while (at <= end && missing.length < 40) {
    var day = Utilities.formatDate(at, 'Asia/Seoul', 'yyyy-MM-dd');
    if (days[day]) loaded += 1;
    else missing.push(day);
    at.setDate(at.getDate() + 1);
  }
  return { loaded: loaded, missing: missing };
}

// ── GFA 적재가 멈췄는지 (화면이 열릴 때마다 묻는다) ──────────────────────
// 성과를 통째로 읽는 naverReport_ 는 10초가 걸린다. 화면을 열 때마다 그걸 부를 수는 없으니
// 여기서는 **적재시각 한 칸만** 훑는다 (열 하나라 몇 백 밀리초다).
//
// 왜 두는가: GFA 만 공개 API 가 없어 어느 PC 가 하루 세 번 받아 와야 하는데, 그 PC 의
// 크롬이 닫히거나 네이버 로그인이 풀리면 **조용히** 멈춘다. 예약 작업은 꼬박꼬박 도는데
// 매번 실패만 한다. 2026-10 에 일주일을 그렇게 흘렸다 — 아무도 로그를 안 열어 봤다.
var NAVER_FRESH_CACHE_SECONDS = 600;   // 10분

function naverFresh_() {
  var cache = CacheService.getScriptCache();
  // 적재하면 판 번호가 올라가 옛 열쇠는 아무도 안 찾는다 (naverStamp_ 와 같은 방법)
  var key = ['naverFresh', naverStamp_(false)].join('|');
  var hit = cacheGet_(cache, key);
  if (hit) {
    try { return JSON.parse(hit); } catch (error) { /* 깨졌으면 다시 읽는다 */ }
  }

  var sheet = naverSheet_();
  var last = sheet.getLastRow();
  var newest = 0;
  if (last > 1) {
    // 20번째 칸이 적재시각이다 (NAVER_HEADERS). 고친 줄에도 그때 시각을 다시 적으므로
    // 가장 큰 값이 곧 '마지막으로 적재가 성공한 때' 다.
    sheet.getRange(2, 20, last - 1, 1).getValues().forEach(function (line) {
      var when = line[0] instanceof Date ? line[0].getTime() : 0;
      if (when > newest) newest = when;
    });
  }

  var result = {
    ok: true,
    source: 'naver',
    loadedAt: newest ? new Date(newest).toISOString() : '',
    hours: newest ? Math.floor((Date.now() - newest) / 3600000) : null,
    rows: Math.max(last - 1, 0),
    checkedAt: new Date().toISOString()
  };
  cachePut_(cache, key, JSON.stringify(result), NAVER_FRESH_CACHE_SECONDS);
  return result;
}

/* ── GFA 적재 요청 (시트에서 버튼으로 부른다) ─────────────────────────
   GFA 는 공개 API 가 없어 **PC 의 크롬**이 관리 화면을 읽어야 한다. Apps Script 는
   크롬을 띄울 수 없으니, 시트에서 바로 적재할 길은 없다.

   그래서 **쪽지를 남긴다.** 시트에서 메뉴를 누르면 여기에 '적재해 달라' 고 적히고,
   PC 가 몇 분마다 들여다보다가 쪽지가 있으면 평소 예약 작업과 똑같은 적재를 돌린다.
   끝나면 결과를 여기에 적어 두므로, 시트에서 '적재 상태 보기' 로 확인할 수 있다.

   누르고 나서 **바로** 되는 게 아니다 (PC 가 들여다보는 동안만큼 기다린다).
   PC 가 꺼져 있거나 크롬 로그인이 풀려 있으면 그대로 멈춘다 — 그때는 결과에 그 까닭이 적힌다. */
var GFA_JOB_PROP = 'GFA_JOB';

function gfaJobRead_() {
  var raw = PropertiesService.getScriptProperties().getProperty(GFA_JOB_PROP);
  try {
    var got = JSON.parse(raw || 'null');
    return (got && typeof got === 'object') ? got : {};
  } catch (error) {
    return {};
  }
}

function gfaJobWrite_(job) {
  PropertiesService.getScriptProperties().setProperty(GFA_JOB_PROP, JSON.stringify(job || {}));
}

function gfaJobWhen_(value) {
  if (!value) return '';
  return Utilities.formatDate(new Date(value), 'Asia/Seoul', 'M/d HH:mm');
}

// PC 가 몇 분마다 묻는다 — '지금 적재해 달라는 쪽지가 있나?'
function naverJobPeek_() {
  var job = gfaJobRead_();
  return {
    ok: true,
    wanted: job.state === '대기',
    askedAt: job.askedAt || '',
    by: job.by || ''
  };
}

/* PC 가 적재를 마치고 결과를 적는다. 쪽지는 여기서 지운다 —
   PC 가 집어 갈 때가 아니라 **끝낸 뒤에** 지워야, 도중에 PC 가 죽어도 쪽지가 남아 다시 걸린다. */
function naverJobDone_(payload) {
  var job = gfaJobRead_();
  job.state = payload.good ? '끝남' : '실패';
  job.note = String(payload.note || '').slice(0, 500);
  job.doneAt = new Date().toISOString();
  gfaJobWrite_(job);
  return { ok: true };
}

function gfaJobAsk() {
  var ui = SpreadsheetApp.getUi();
  var job = gfaJobRead_();
  if (job.state === '대기') {
    ui.alert('GFA 적재 요청',
      gfaJobWhen_(job.askedAt) + ' 에 이미 요청해 두었습니다.\n\n'
      + 'PC 가 아직 집어 가지 않았습니다. 그 PC 가 켜져 있는지 봐 주세요.',
      ui.ButtonSet.OK);
    return;
  }
  var answer = ui.alert('GFA 적재 요청',
    'PC 에게 지금 적재해 달라고 적어 둘까요?\n\n'
    + 'GFA 는 공개 API 가 없어 PC 의 크롬이 읽어야 합니다. 시트가 직접 받아 올 수는 없습니다.\n'
    + '그 PC 가 몇 분 안에 집어 가 적재합니다 — 끝나면 [적재 상태 보기] 에 결과가 뜹니다.\n\n'
    + '그 PC 가 꺼져 있으면 아무 일도 일어나지 않습니다.',
    ui.ButtonSet.OK_CANCEL);
  if (answer !== ui.Button.OK) return;

  gfaJobWrite_({
    state: '대기',
    askedAt: new Date().toISOString(),
    by: Session.getActiveUser().getEmail() || '',
    note: '',
    doneAt: ''
  });
  ui.alert('적어 두었습니다.\n\nPC 가 집어 가면 적재합니다. 잠시 뒤 [적재 상태 보기] 로 확인해 주세요.');
}

function gfaJobCheck() {
  var ui = SpreadsheetApp.getUi();
  var job = gfaJobRead_();
  var fresh = naverFresh_();
  var lines = [];

  if (!job.state) {
    lines.push('요청해 둔 것이 없습니다.');
  } else if (job.state === '대기') {
    lines.push('· 요청: ' + gfaJobWhen_(job.askedAt) + ' — 아직 PC 가 집어 가지 않았습니다.');
  } else {
    lines.push('· 요청: ' + gfaJobWhen_(job.askedAt) + (job.by ? ' (' + job.by + ')' : ''));
    lines.push('· 결과: ' + job.state + ' · ' + gfaJobWhen_(job.doneAt));
    if (job.note) lines.push('    ' + job.note);
  }

  lines.push('');
  if (fresh.loadedAt) {
    lines.push('마지막으로 적재된 때: ' + gfaJobWhen_(fresh.loadedAt)
      + ' (' + fresh.hours + '시간 전) · 쌓인 줄 ' + fresh.rows);
    if (fresh.hours >= 24) lines.push('하루가 넘었습니다 — 그 PC 의 크롬 · 네이버 로그인을 봐 주세요.');
  } else {
    lines.push('아직 적재된 것이 없습니다.');
  }
  ui.alert('GFA 적재 상태', lines.join('\n'), ui.ButtonSet.OK);
}

function gfaJobCancel() {
  gfaJobWrite_({});
  SpreadsheetApp.getUi().alert('요청을 지웠습니다.');
}

// ── 네이버 검색광고 (브랜드검색) ──────────────────────────────────
// 지금은 **브랜드검색만** 본다 (캠페인 유형 BRAND_SEARCH).
// GFA 와 달리 공개 API 가 있어 여기서 바로 부른다 (적재 시트를 거치지 않는다).
//
// 인증은 토큰이 아니라 **요청마다 서명**이다 — 만료도 재발급도 없다.
//   X-API-KEY   = 액세스 라이선스 (NAVER_SA_API_KEY)
//   X-Customer  = 고객 ID        (NAVER_SA_CUSTOMER_ID)
//   X-Timestamp = 밀리초
//   X-Signature = base64(HMAC-SHA256(비밀키, '<timestamp>.<METHOD>.<경로>'))
// 서명에 쓰는 경로는 **쿼리를 뺀** 경로다 ('/ncc/campaigns?x=1' → '/ncc/campaigns').
var SA_URL = 'https://api.searchad.naver.com';

// 받아 올 지표. 전환(ccnt · convAmt)은 프리미엄로그분석이 붙어 있어야 온다 —
// 없으면 400 이 오므로 그때는 핵심 지표만 다시 부른다.
var SA_FIELDS = ['impCnt', 'clkCnt', 'salesAmt', 'ctr', 'cpc', 'ccnt', 'crto', 'convAmt', 'ror'];
var SA_FIELDS_PLAIN = ['impCnt', 'clkCnt', 'salesAmt', 'ctr', 'cpc'];
// /stats 는 id 를 여러 개 받지만, UrlFetchApp 은 **주소를 2KB 까지만** 보낸다
// (넘으면 '제한 초과 : url fetch url 길이'). 검색광고 id 는 길어서 개수로 자르면 넘친다.
// 그래서 주소 길이를 재어 나누고, 개수로도 넉넉한 끝을 둔다.
var SA_URL_LIMIT = 1800;
var SA_ID_CHUNK = 30;
var SA_CACHE_SECONDS = 600;       // 10분 (숫자)
// 캠페인 · 광고그룹 · 소재의 짜임새는 기간과 상관없다. 길게 담아 둔다 —
// 기간을 바꿀 때마다 이걸 다시 훑어 브랜드검색 조회가 3분을 넘겼다.
var SA_TREE_CACHE_SECONDS = 3600;

function saProp_(name) {
  var value = String(PropertiesService.getScriptProperties().getProperty(name) || '').trim();
  if (!value) {
    throw new Error(name + ' 스크립트 속성이 없습니다. 검색광고 관리자센터 → 도구 → API 사용 관리에서 '
      + '발급한 값을 Apps Script 프로젝트 설정 → 스크립트 속성에 넣어 주세요.');
  }
  return value;
}

function saHeaders_(method, path) {
  var stamp = String(Date.now());
  var message = stamp + '.' + method.toUpperCase() + '.' + path;
  var sign = Utilities.base64Encode(
    Utilities.computeHmacSha256Signature(message, saProp_('NAVER_SA_SECRET_KEY')));
  return {
    'X-Timestamp': stamp,
    'X-API-KEY': saProp_('NAVER_SA_API_KEY'),
    'X-Customer': saProp_('NAVER_SA_CUSTOMER_ID'),
    'X-Signature': sign
  };
}

// 값이 목록이면 **같은 이름을 여러 번** 적는다 (ids=A&ids=B).
// 네이버 검색광고의 ids 가 그 모양이다 — JSON 글자로 보내면
// '["grp-…"]' 통째를 id 하나로 읽어 '유효하지 않은 ID 형식입니다' 로 막는다.
function saQuery_(params) {
  var query = [];
  var add = function (key, value) {
    if (value === undefined || value === null || value === '') return;
    query.push(encodeURIComponent(key) + '=' + encodeURIComponent(value));
  };
  Object.keys(params || {}).forEach(function (key) {
    var value = params[key];
    if (Object.prototype.toString.call(value) === '[object Array]') {
      value.forEach(function (one) { add(key, one); });
      return;
    }
    add(key, value);
  });
  return query.length ? '?' + query.join('&') : '';
}

function saAsk_(path, params) {
  var url = SA_URL + path + saQuery_(params);
  if (url.length > 2000) {
    throw new Error('네이버 검색광고 요청 주소가 너무 깁니다 (' + url.length + '자, ' + path + '). '
      + '한 번에 묻는 개수를 줄여야 합니다.');
  }
  var response = UrlFetchApp.fetch(url, {
    method: 'get',
    muteHttpExceptions: true,
    contentType: 'application/json; charset=UTF-8',
    headers: saHeaders_('GET', path)
  });
  return saAnswer_(response, path);
}

// 여러 개를 한꺼번에 부른다 (서명은 경로마다 따로 만든다)
function saMany_(jobs) {
  var out = {};
  for (var at = 0; at < jobs.length; at += 25) {
    var chunk = jobs.slice(at, at + 25);
    var answers = [];
    try {
      answers = UrlFetchApp.fetchAll(chunk.map(function (job) {
        return {
          url: SA_URL + job.path + saQuery_(job.params),   // 목록 조회는 id 하나씩이라 짧다
          method: 'get',
          muteHttpExceptions: true,
          contentType: 'application/json; charset=UTF-8',
          headers: saHeaders_('GET', job.path)
        };
      }));
    } catch (error) {
      answers = [];
    }
    chunk.forEach(function (job, i) {
      var response = answers[i];
      if (!response || response.getResponseCode() >= 400) return;
      try { out[job.key] = JSON.parse(response.getContentText() || 'null'); } catch (ignore) { /* 이 줄만 건너뛴다 */ }
    });
  }
  return out;
}

function saAnswer_(response, where) {
  var text = response.getContentText() || '';
  var code = response.getResponseCode();
  var body = null;
  try { body = JSON.parse(text || 'null'); } catch (error) { body = null; }
  if (code >= 400) {
    var reason = (body && (body.title || body.detail || body.message)) || text.slice(0, 300);
    if (code === 401 || code === 403) {
      reason += ' (액세스 라이선스 · 비밀키 · 고객 ID 를 확인하세요. 세 값이 같은 계정의 것이어야 합니다)';
    }
    if (code === 400 && /ID/i.test(reason)) {
      reason += ' (/stats 는 한 번에 한 종류의 id 만 받습니다 — 캠페인 · 광고그룹 · 소재를 섞으면 막힙니다)';
    }
    throw new Error('네이버 검색광고 (HTTP ' + code + ') ' + where + ': ' + reason);
  }
  return body;
}

/* id 를 주소 길이에 맞춰 나눈다.
   한 묶음의 주소가 SA_URL_LIMIT 을 넘지 않게 하고, 개수도 SA_ID_CHUNK 를 넘기지 않는다.
   id 하나가 혼자서도 길면 그것만 담아 보낸다 (더 쪼갤 수 없다). */
function saStatChunks_(ids, fields, since, until) {
  var tail = saQuery_({
    fields: JSON.stringify(fields),
    timeRange: JSON.stringify({ since: since, until: until })
  });
  var fixed = SA_URL.length + '/stats'.length + tail.length;
  var room = Math.max(SA_URL_LIMIT - fixed, 60);

  var out = [];
  var now = [];
  var used = 0;
  ids.forEach(function (id) {
    var cost = ('&ids=' + encodeURIComponent(id)).length;
    if (now.length && (used + cost > room || now.length >= SA_ID_CHUNK)) {
      out.push(now);
      now = [];
      used = 0;
    }
    now.push(id);
    used += cost;
  });
  if (now.length) out.push(now);
  return out;
}

/* /stats 는 id 목록과 지표 이름을 JSON 글자로 받는다.
   **한 번에 한 종류의 id 만 받는다** — 광고그룹과 소재를 섞으면
   '유효하지 않은 ID 형식입니다' 로 막힌다. 그래서 부르는 쪽에서 종류별로 갈라 부른다.
   want 를 주면 그 지표로 먼저 묻는다 (앞 호출에서 전환이 안 온 것을 알았을 때 쓴다). */
function saStats_(ids, since, until, want) {
  var got = {};
  var fields = want || SA_FIELDS;
  var chunks = saStatChunks_(ids, fields, since, until);
  for (var at = 0; at < chunks.length; at += 1) {
    var chunk = chunks[at];
    var body = null;
    try {
      body = saAsk_('/stats', { ids: chunk, fields: JSON.stringify(fields),
        timeRange: JSON.stringify({ since: since, until: until }) });
    } catch (error) {
      // 전환 지표를 안 주는 계정이면 핵심 지표만 다시 묻는다
      if (fields === SA_FIELDS) {
        // 지표를 줄이면 주소도 짧아지므로 같은 묶음으로 다시 물어도 넘치지 않는다
        fields = SA_FIELDS_PLAIN;
        body = saAsk_('/stats', { ids: chunk, fields: JSON.stringify(fields),
          timeRange: JSON.stringify({ since: since, until: until }) });
      } else {
        throw error;
      }
    }
    var rows = (body && (body.data || body)) || [];
    if (!Array.isArray(rows)) rows = [];
    rows.forEach(function (row) { if (row && row.id) got[String(row.id)] = row; });
  }
  return { stats: got, fields: fields };
}

// 두 덩이를 합친다 (Object.assign 을 쓰지 않는다 — 이 파일은 ES5 로 맞춰 둔다)
function saJoin_(base, more) {
  var out = {};
  Object.keys(base || {}).forEach(function (key) { out[key] = base[key]; });
  Object.keys(more || {}).forEach(function (key) { out[key] = more[key]; });
  return out;
}

function saNums_(stat) {
  var one = stat || {};
  var num = function (value) { return Number(value) || 0; };
  return {
    spend: num(one.salesAmt),          // 광고비 (부가세 별도)
    impressions: num(one.impCnt),
    clicks: num(one.clkCnt),
    conv: num(one.ccnt),
    revenue: num(one.convAmt)
  };
}

// 브랜드검색은 **광고그룹 · 소재** 두 단으로 본다 (매체별 성과의 캠페인 · 광고그룹 자리에 넣는다).
//   캠페인 자리 = 광고그룹   ·   광고그룹 자리 = 소재
// 브랜드검색 캠페인은 계정에 한두 개뿐이라 층을 하나 줄여 보여 주는 게 읽기 좋다.
var SA_AD_LIMIT = 60;             // 광고그룹 하나에서 볼 소재 수 (브랜드검색은 몇 개뿐이다)

// 소재 이름 · 미리보기. 실제 응답을 받아 보고 맞춘 자리다:
//   { nccAdId, name: '미로 맑음 공기청정기', ad: { thumbnail: 'https://ssl.pstatic.net/…' }, adAttr: {} }
// 이름은 맨 위 name, 그림은 ad.thumbnail 에 있다. adAttr 은 비어 오는 계정이 많아 뒤로 둔다.
var SA_NAME_KEYS = ['headline', 'title', 'mainTitle', 'subTitle', 'description', 'name', 'brandName'];
var SA_IMAGE_KEYS = ['imageUrl', 'image', 'mainImageUrl', 'thumbnailUrl', 'logoImageUrl'];

function saAttr_(ad) {
  var raw = (ad && (ad.adAttr || ad.adAttrJson)) || null;
  if (!raw) return {};
  if (typeof raw === 'string') {
    try { return JSON.parse(raw) || {}; } catch (error) { return {}; }
  }
  return raw;
}

function saPick_(attr, keys) {
  for (var i = 0; i < keys.length; i += 1) {
    var value = attr[keys[i]];
    if (typeof value === 'string' && value.trim()) return value.trim();
  }
  return '';
}

function saAdName_(ad, at) {
  var plain = String((ad && ad.name) || '').trim();
  if (plain) return plain;
  var found = saPick_(saAttr_(ad), SA_NAME_KEYS);
  if (found) return found;
  return '소재 ' + (at + 1);
}

function saAdImage_(ad) {
  var inside = (ad && ad.ad) || {};
  var found = String(inside.thumbnail || inside.imageUrl || '').trim()
    || saPick_(saAttr_(ad), SA_IMAGE_KEYS);
  return /^https?:\/\//.test(found) ? found : '';
}

/* 표에 올릴 줄인가. 계정에는 몇 해 전에 멈춘 광고그룹 · 소재가 잔뜩 남아 있다
   (광고그룹 130 · 소재 457 중 실제로 도는 것은 열 몇 개뿐이었다).
   숫자가 있거나 지금 돌고 있는 줄만 보여 준다. */
function saAlive_(row) {
  return row.impressions > 0 || row.clicks > 0 || row.results > 0 || row.spend > 0 || row.active;
}

/* 브랜드검색은 정액(CPT) 이라 광고비(salesAmt)가 늘 0 으로 온다 — 파워링크는 제대로 온다.
   광고비로 줄을 세우면 뜻이 없으므로 클릭 · 노출 차례로 세운다. */
function saSort_(rows) {
  return rows.sort(function (a, b) {
    if (b.spend !== a.spend) return b.spend - a.spend;
    if (b.clicks !== a.clicks) return b.clicks - a.clicks;
    if (b.impressions !== a.impressions) return b.impressions - a.impressions;
    return String(a.name).localeCompare(String(b.name));
  });
}

/* 브랜드검색의 짜임새 — 캠페인 · 광고그룹 · 소재. 숫자는 담지 않는다.
   기간과 상관없는 값이라 따로 담아 두고, 기간이 바뀌면 숫자만 다시 묻는다. */
// ── 실사용비 받기 (고정비 + 판매채널로 잡히는 프로모션 줄) ─────────────────
/* 월별 예산의 고정비 줄 중 **검색광고로 나가는 것**을 네이버에서 바로 받아 채운다.
   두 곳에서 받는다:
     · 파워링크 · 쇼핑검색 — 네이버 검색광고 API 를 바로 부른다.
     · 애드부스트   — 검색광고가 아니라 GFA(성과형 디스플레이) 라 공개 API 가 없다.
                      PC 의 get_gfa_report.py 가 쌓아 둔 네이버성과 시트를 읽는다.
   브랜드검색은 넣지 않는다 — 정액(CPT) 이라 salesAmt 가 늘 0 으로 온다. 계약서 보고 손으로 적는다.

   캠페인 이름은 '[미닉스 더 플렌더]naversa_traffic' 꼴이라 대괄호 안이 제품이다.
   대괄호가 없거나 '미닉스' 가 안 붙은 캠페인(경쟁사 · 리퍼제품 같은 것)은 제품을
   못 가리므로 product 를 비워 보낸다 — 화면에서 '못 붙인 것' 으로 따로 보여 준다. */
var BUDGET_FIXED_SEARCH = [
  { item: '파워링크', type: 'WEB_SITE' },
  { item: '쇼핑검색', type: 'SHOPPING' }
];

// '[미닉스 더 플렌더]naversa_traffic' → '더 플렌더'
function budgetFixedProduct_(name) {
  var text = String(name || '');
  var at = text.indexOf('[');
  var to = text.indexOf(']', at + 1);
  if (at !== 0 || to < 0) return '';          // 대괄호로 시작하지 않으면 규칙 밖이다
  var inside = text.slice(at + 1, to).replace(/\s+/g, ' ').trim();
  if (inside.indexOf('미닉스') !== 0) return '';   // [레거시] · [키첸] 같은 것
  return inside.slice('미닉스'.length).trim();
}

/* 판매채널로 실사용비를 받아 오는 규칙.
   프로모션 줄의 **판매채널 이름**이 왼쪽과 같으면, 그 매체 계정에서 광고그룹 이름에
   match 가 들어간 것들의 광고비를 더해 그 줄의 실사용비로 넣는다.

   광고그룹 이름은 '[260901-charlesenter-secret]25-54_none_officialwebsite' 처럼
   앞에 날짜가, 뒤에 타겟팅이 붙는다. 그래서 **들어 있는지**로 견준다 (똑같은지가 아니다).
   같은 조각이 여러 광고그룹에 걸리면 그것들을 다 더한다 (한 행사를 소재별로 쪼갠 경우다).

   새 채널을 붙일 때는 이 표에 한 줄만 더하면 된다. */
var BUDGET_CHANNEL_ADS = [
  { channel: '찰스엔터 비밀특가', media: 'meta',
    account: 'act_370223898721955', match: 'charlesenter-secret' },
  { channel: '고기남자 어필리에잇', media: 'google',
    account: '4112908407', match: 'goginamja' },
  { channel: '아가리어터 비밀특가', media: 'meta',
    account: 'act_370223898721955', match: 'agariutter-260910' }
];

function budgetChannelSpend_(since, until) {
  var out = [];
  var notes = [];

  // 같은 계정을 여러 번 부르지 않는다 (메타 두 채널이 같은 계정이다)
  var seen = {};
  BUDGET_CHANNEL_ADS.forEach(function (rule) {
    var key = rule.media + '|' + rule.account;
    if (!seen[key]) seen[key] = { media: rule.media, account: rule.account, rules: [] };
    seen[key].rules.push(rule);
  });

  Object.keys(seen).forEach(function (key) {
    var group = seen[key];
    var adsets = [];
    try {
      var body = group.media === 'meta'
        ? metaReport_({ account: group.account, since: since, until: until })
        : adsReport_({ account: group.account, since: since, until: until });
      adsets = (body && body.adsets) || [];
    } catch (error) {
      notes.push(group.media + ' ' + group.account + ' — '
        + String((error && error.message) || error));
      return;
    }
    group.rules.forEach(function (rule) {
      var want = rule.match.toLowerCase();
      var spend = 0;
      var names = [];
      adsets.forEach(function (one) {
        var name = String((one && one.name) || '');
        if (name.toLowerCase().indexOf(want) < 0) return;
        spend += Number(one.spend) || 0;
        if (names.indexOf(name) < 0) names.push(name);
      });
      out.push({ channel: rule.channel, media: rule.media, match: rule.match,
        spend: Math.round(spend), adsets: names });
    });
  });

  return { rows: out, notes: notes };
}

/* 프로젝트비용 — 항목 이름이 item 인 줄의 실사용비를 메타에서 받는다 (12/16).
   그 계정에서 광고세트 이름에 word 가 든 것만 더하고, 캠페인 이름에 든 상세 SKU 로 줄을 가른다.
   캠페인은 'facebook_미닉스 더 플렌더(mini)_purchase' · 'facebook_미닉스 더 시프트_더 시프트_purchase' 꼴이다.
   새 항목을 붙일 때는 이 표에 한 줄만 더하면 된다. */
var BUDGET_PROJECT_ADS = [
  { item: '비밀특가', account: 'act_370223898721955', word: '비밀특가' }
];

// 캠페인 이름 → { category, sku }. 가장 긴 상세 SKU 이름이 든 것을 고른다 (더 플렌더 < 더 플렌더mini).
// 상세 SKU 가 없고 카테고리 이름만 들어 있으면 그 카테고리의 공통(sku '') 으로 둔다.
function budgetCampaignSpot_(name) {
  var key = budgetNameKey_(name);
  var best = null;
  var size = 0;
  BUDGET_SKU_TREE.forEach(function (pair) {
    pair[1].forEach(function (sku) {
      var one = budgetNameKey_(sku);
      if (one && key.indexOf(one) >= 0 && one.length > size) {
        best = { category: pair[0], sku: sku };
        size = one.length;
      }
    });
  });
  if (best) return best;
  BUDGET_SKU_TREE.forEach(function (pair) {
    var one = budgetNameKey_(pair[0]);
    if (!best && one && key.indexOf(one) >= 0) best = { category: pair[0], sku: '' };
  });
  return best;
}

function budgetProjectSpend_(since, until) {
  var rows = [];
  var notes = [];
  BUDGET_PROJECT_ADS.forEach(function (rule) {
    var keep = META_TOKEN_ACCOUNT;
    META_TOKEN_ACCOUNT = rule.account.replace(/^act_/, '');
    try {
      graphAll_('/' + rule.account + '/insights', {
        level: 'adset', fields: 'campaign_name,adset_name,spend', limit: 500,
        time_range: JSON.stringify({ since: since, until: until }),
        filtering: JSON.stringify([{ field: 'adset.name', operator: 'CONTAIN', value: rule.word }])
      }, 10).forEach(function (row) {
        var name = String(row.adset_name || '');
        if (name.indexOf(rule.word) < 0) return;     // 메타가 거르기를 못 알아들었을 때를 대비해 한 번 더
        var spend = Math.round(Number(row.spend) || 0);
        if (!spend) return;
        var spot = budgetCampaignSpot_(row.campaign_name);
        rows.push({ item: rule.item, campaign: String(row.campaign_name || ''), adset: name, spend: spend,
          category: spot ? spot.category : '', sku: spot ? spot.sku : '', matched: !!spot });
      });
    } catch (error) {
      notes.push(rule.item + ' — ' + String((error && error.message) || error));
    } finally {
      META_TOKEN_ACCOUNT = keep;
    }
  });
  return { rows: rows, notes: notes };
}

function budgetFixedSpend_(payload) {
  var since = String((payload && payload.since) || '').slice(0, 10);
  var until = String((payload && payload.until) || '').slice(0, 10);
  if (!since || !until) throw new Error('기간(since · until)이 없습니다.');

  var rows = [];
  var ids = [];
  var whose = {};        // 캠페인 id → { item, name, product }

  BUDGET_FIXED_SEARCH.forEach(function (kind) {
    var list = saAsk_('/ncc/campaigns', { campaignType: kind.type }) || [];
    if (!Array.isArray(list)) list = [];
    list.forEach(function (one) {
      var id = String(one.nccCampaignId || '');
      if (!id) return;
      whose[id] = { item: kind.item, name: one.name || id, product: budgetFixedProduct_(one.name) };
      ids.push(id);
    });
  });

  // 광고비만 묻는다. 지표를 줄이면 주소가 짧아져 한 번에 묶이는 캠페인 수도 는다.
  var got = ids.length ? saStats_(ids, since, until, ['salesAmt']).stats : {};

  Object.keys(whose).forEach(function (id) {
    var spend = Number((got[id] || {}).salesAmt) || 0;
    if (!spend) return;                        // 안 쓴 캠페인은 보낼 것이 없다
    var one = whose[id];
    rows.push({ item: one.item, campaign: one.name, product: one.product, spend: spend });
  });

  /* 애드부스트 — GFA 라 검색광고 API 에 없다. 스크래퍼가 쌓아 둔 네이버성과 시트를 읽는다.
     naverReport_ 가 이미 부가세를 빼(÷1.1) 공급가로 내려 주므로 위 검색광고와 기준이 같다.
     시트가 아직 안 쌓였으면 그것만 건너뛴다 — 검색광고까지 같이 죽이지 않는다. */
  var gfaNote = '';
  var gfaLoadedAt = '';   // 성과 시트에 마지막으로 쌓인 시각 (스크래퍼가 언제 돌았나)
  try {
    var gfa = naverReport_({ since: since, until: until });
    // naverReport_ 의 fetchedAt 은 그 기간 줄들의 **가장 늦은 적재시각**이다.
    gfaLoadedAt = String(gfa.fetchedAt || '');
    (gfa.campaigns || []).forEach(function (one) {
      if (String(one.objective) !== 'PMAX') return;   // PMAX 가 애드부스트다
      var spend = Math.round(Number(one.spend) || 0);
      if (!spend) return;
      rows.push({ item: '애드부스트', campaign: one.name || '',
        product: budgetFixedProduct_(one.name), spend: spend });
    });
  } catch (error) {
    gfaNote = String((error && error.message) || error);
  }

  rows.sort(function (a, b) { return b.spend - a.spend; });

  // 판매채널로 잡히는 프로모션 줄 (메타 · 구글 광고그룹 이름으로 찾는다)
  var channel = budgetChannelSpend_(since, until);
  // 프로젝트비용 (비밀특가 …) — 메타 광고세트 이름으로 찾는다
  var project = budgetProjectSpend_(since, until);
  // 광고비는 모두 **부가세를 뺀 공급가**다 (검색광고는 salesAmt 가 원래 별도,
  // GFA 는 naverReport_ 가 ÷1.1 해서 준다). 매체별 성과와 같은 기준이다.
  return { ok: true, since: since, until: until, vat: 'exclusive',
    campaigns: ids.length, rows: rows, gfaNote: gfaNote, gfaLoadedAt: gfaLoadedAt,
    channels: channel.rows, channelNotes: channel.notes,
    project: project.rows, projectNotes: project.notes,
    fetchedAt: new Date().toISOString() };
}

function saTree_(refresh) {
  var cache = CacheService.getScriptCache();
  if (!refresh) {
    var hit = cacheGet_(cache, 'saTree');
    if (hit) {
      try { return JSON.parse(hit); } catch (error) { /* 깨졌으면 다시 읽는다 */ }
    }
  }

  var campaigns = saAsk_('/ncc/campaigns', { campaignType: 'BRAND_SEARCH' }) || [];
  if (!Array.isArray(campaigns)) campaigns = [];

  var campaignOf = {};
  campaigns.forEach(function (one) {
    campaignOf[String(one.nccCampaignId)] = {
      id: String(one.nccCampaignId),
      name: one.name || String(one.nccCampaignId),
      begin: String(one.periodStartDt || '').slice(0, 10),
      end: String(one.periodEndDt || '').slice(0, 10)
    };
  });

  // 광고그룹은 **캠페인마다** 묻는다.
  // 파라미터 없이 /ncc/adgroups 를 부르면 계정의 광고그룹이 전부 온다 — 검색광고 계정에는
  // 그게 수천 개라 그 한 번으로 3분을 넘겼다. 브랜드검색 캠페인은 한두 개뿐이다.
  var groups = [];
  if (campaigns.length) {
    var lists = saMany_(campaigns.map(function (one) {
      return { key: String(one.nccCampaignId), path: '/ncc/adgroups',
        params: { nccCampaignId: one.nccCampaignId } };
    }));
    campaigns.forEach(function (one) {
      var list = lists[String(one.nccCampaignId)];
      if (!Array.isArray(list)) return;
      list.forEach(function (group) {
        // 브랜드검색 캠페인의 것만 담는다 (목록이 다른 캠페인 것을 섞어 주더라도)
        if (!campaignOf[String(group.nccCampaignId)]) return;
        groups.push({
          id: String(group.nccAdgroupId),
          name: group.name || String(group.nccAdgroupId),
          campaignId: String(group.nccCampaignId),
          status: String(group.status || ''),
          type: String(group.adgroupType || '')
        });
      });
    });
  }

  // 소재는 광고그룹마다 부른다 (한꺼번에 묶어 부른다)
  var ads = [];
  if (groups.length) {
    var packs = saMany_(groups.map(function (one) {
      return { key: one.id, path: '/ncc/ads', params: { nccAdgroupId: one.id } };
    }));
    groups.forEach(function (group) {
      var list = packs[group.id];
      if (!Array.isArray(list)) return;
      list.slice(0, SA_AD_LIMIT).forEach(function (ad, at) {
        ads.push({
          id: String(ad.nccAdId),
          groupId: group.id,
          name: saAdName_(ad, at),
          thumbnail: saAdImage_(ad),
          status: String(ad.status || ''),
          inspect: String(ad.inspectStatus || '')
        });
      });
    });
  }

  var tree = { campaignOf: campaignOf, groups: groups, ads: ads };
  cachePut_(cache, 'saTree', JSON.stringify(tree), SA_TREE_CACHE_SECONDS);
  return tree;
}

// 짜임새에 기간별 숫자를 붙여 담아 둔다 (매체별 성과 · 소재별 결과가 같이 쓴다)
function saGather_(since, until, refresh) {
  var cache = CacheService.getScriptCache();
  var key = ['saAll', since, until].join('|');
  if (!refresh) {
    var hit = cacheGet_(cache, key);
    if (hit) {
      try { return JSON.parse(hit); } catch (error) { /* 깨졌으면 다시 읽는다 */ }
    }
  }

  var tree = saTree_(refresh);
  var campaignOf = tree.campaignOf;
  var groups = tree.groups;
  var ads = tree.ads;

  // 광고그룹과 소재는 id 종류가 달라 따로 묻는다 (섞으면 400 이 온다)
  var groupIds = groups.map(function (one) { return one.id; });
  var adIds = ads.map(function (one) { return one.id; });
  var stats = {};
  var fields = SA_FIELDS_PLAIN;
  if (groupIds.length) {
    var gotGroups = saStats_(groupIds, since, until);
    fields = gotGroups.fields;
    Object.keys(gotGroups.stats).forEach(function (id) { stats[id] = gotGroups.stats[id]; });
  }
  if (adIds.length) {
    // 광고그룹에서 쓴 지표를 그대로 쓴다 (전환이 안 오는 계정에서 두 번 헛걸음하지 않게)
    var gotAds = saStats_(adIds, since, until, groupIds.length ? fields : null);
    if (!groupIds.length) fields = gotAds.fields;
    Object.keys(gotAds.stats).forEach(function (id) { stats[id] = gotAds.stats[id]; });
  }
  var got = { stats: stats, fields: fields };

  var result = {
    campaignOf: campaignOf,
    groups: groups,
    ads: ads,
    stats: got.stats,
    fields: got.fields
  };
  cachePut_(cache, key, JSON.stringify(result), SA_CACHE_SECONDS);
  return result;
}

// 매체별 성과가 쓰는 줄 모양으로 맞춘다 (다른 매체와 칸 이름이 같아야 화면이 그린다)
function saRow_(base, stat) {
  var num = saNums_(stat);
  return saJoin_(base, {
    spend: num.spend,
    impressions: num.impressions,
    clicks: num.clicks,
    linkClicks: num.clicks,          // 검색광고는 클릭이 곧 링크 클릭이다
    purchase: num.conv,
    addToCart: 0,
    lead: 0,
    custom: 0,
    results: num.conv,
    revenue: num.revenue,
    budget: 0,
    budgetKind: '',
    goal: ''
  });
}

function naverSaAccounts_() {
  var id = saProp_('NAVER_SA_CUSTOMER_ID');
  return [{ id: id, accountId: id, name: '네이버 검색광고 (' + id + ')', currency: 'KRW', disabled: false }];
}

// ── 브랜드검색 검수상태 알림 (슬랙) ─────────────────────────────────
// 한 시간마다 브랜드검색 소재의 검수상태(inspectStatus)를 읽어, 지난번과 달라진 것만
// #미닉스_마케팅팀_소재알림 으로 보낸다. 지난번 상태는 「브랜드검색검수」 탭에 둔다.
// 웹훅 주소는 스크립트 속성 SLACK_WEBHOOK_BS_INSPECT 에 둔다 — 이 파일은 공개 저장소에 올라간다.
var BS_INSPECT_FN = 'bsInspectRun';
var BS_INSPECT_SHEET = '브랜드검색검수';
var BS_INSPECT_HEADERS = ['소재ID', '캠페인', '광고그룹', '소재', '검수상태', '마지막 확인'];
var BS_INSPECT_KEEP_DAYS = 30;     // 이만큼 안 보인 소재는 탭에서 지운다
var BS_INSPECT_LABEL = {
  UNDER_REVIEW: ':hourglass_flowing_sand: 검수중',
  PENDING: ':hourglass_flowing_sand: 대기',
  APPROVED: ':white_check_mark: 승인',
  LIMITED_APPROVED: ':white_check_mark: 제한 승인',
  REJECTED: ':no_entry: 소재 보류(반려)'
};

function bsInspectLabel_(code) {
  return BS_INSPECT_LABEL[code] || code || '(없음)';
}

function bsInspectSheet_() {
  var book = SpreadsheetApp.openById(SHEET_ID);
  var sheet = book.getSheetByName(BS_INSPECT_SHEET);
  if (!sheet) {
    sheet = book.insertSheet(BS_INSPECT_SHEET, book.getNumSheets());
    sheet.getRange(1, 1, 1, BS_INSPECT_HEADERS.length).setValues([BS_INSPECT_HEADERS]).setFontWeight('bold');
    sheet.setFrozenRows(1);
  }
  return sheet;
}

/* 트리거가 부른다. 처음 돌 때(탭이 비었을 때)는 지금 상태만 적고 보내지 않는다 —
   안 그러면 계정의 소재가 전부 '바뀐 것' 으로 한꺼번에 나간다.
   처음 보는 소재가 검수중이면 적기만 하고, 이미 승인 · 반려로 처음 보이면 그대로 알린다.
   목록에서 잠깐 빠진 소재(조회 한 번 실패)는 지우지 않는다 — 다시 나타날 때 새 소재로 오인하지 않게. */
function bsInspectRun(event) {
  var lock = LockService.getScriptLock();
  // 스크립트 잠금은 시트 저장(주간소재요청 · 일정 …)과 GFA 검수 넘기기가 같이 쓴다.
  // 0초로 두면 누가 저장하는 순간과 겹치기만 해도 그 시간 확인을 통째로 건너뛰어, 30초까지 기다린다.
  if (!lock.tryLock(30000)) return '다른 저장이 30초 넘게 잠금을 잡고 있어 이번 확인은 건너뜁니다.';
  try {
    var hook = cleanToken_(PropertiesService.getScriptProperties().getProperty('SLACK_WEBHOOK_BS_INSPECT'));
    if (!/^https:\/\/hooks\.slack\.com\//.test(hook)) {
      throw new Error('SLACK_WEBHOOK_BS_INSPECT 스크립트 속성이 없거나 슬랙 웹훅 주소가 아닙니다. '
        + 'Apps Script 프로젝트 설정(톱니) → 스크립트 속성 → 속성 추가 에서 '
        + '이름 SLACK_WEBHOOK_BS_INSPECT · 값 https://hooks.slack.com/services/… 로 넣어 주세요.');
    }
    var tree = saTree_(true);
    var groupOf = {};
    tree.groups.forEach(function (one) { groupOf[one.id] = one; });

    var sheet = bsInspectSheet_();
    var rows = sheet.getLastRow() > 1
      ? sheet.getRange(2, 1, sheet.getLastRow() - 1, BS_INSPECT_HEADERS.length).getValues() : [];
    var first = !rows.length;
    var before = {};
    rows.forEach(function (row) { before[String(row[0])] = row; });

    var now = new Date();
    var changes = [];
    tree.ads.forEach(function (ad) {
      var group = groupOf[ad.groupId] || {};
      var campaign = tree.campaignOf[group.campaignId] || {};
      var old = before[ad.id];
      var was = old ? String(old[4]) : '';
      if (!first && was !== ad.inspect && (old || ad.inspect !== 'UNDER_REVIEW')) {
        changes.push({ campaign: campaign.name || '', group: group.name || '', ad: ad.name,
          from: was, to: ad.inspect });
      }
      before[ad.id] = [ad.id, campaign.name || '', group.name || '', ad.name, ad.inspect, now];
    });

    var cutoff = now.getTime() - BS_INSPECT_KEEP_DAYS * 86400000;
    var keep = Object.keys(before).map(function (id) { return before[id]; })
      .filter(function (row) { return new Date(row[5]).getTime() >= cutoff; });
    if (rows.length) sheet.getRange(2, 1, rows.length, BS_INSPECT_HEADERS.length).clearContent();
    if (keep.length) sheet.getRange(2, 1, keep.length, BS_INSPECT_HEADERS.length).setValues(keep);

    if (changes.length) {
      var text = ':bell: *브랜드검색 검수상태 변경*\n' + changes.map(function (one) {
        var result = one.from ? bsInspectLabel_(one.from) + ' → ' + bsInspectLabel_(one.to)
          : bsInspectLabel_(one.to);
        return '캠페인명 : ' + one.campaign + '\n- 광고그룹명 : ' + one.group
          + '\n- 소재명 : ' + one.ad + '  |  검수결과 : ' + result;
      }).join('\n\n');
      var response = UrlFetchApp.fetch(hook, { method: 'post', contentType: 'application/json',
        payload: JSON.stringify({ text: text }), muteHttpExceptions: true });
      if (response.getResponseCode() >= 400) {
        throw new Error('슬랙 웹훅 (HTTP ' + response.getResponseCode() + '): ' + response.getContentText());
      }
    }
    var message = first ? '처음이라 지금 상태 ' + tree.ads.length + '건만 적었습니다 (알림 없음).'
      : '소재 ' + tree.ads.length + '건 확인 · 바뀐 것 ' + changes.length + '건' + (changes.length ? ' 보냄' : '');
    Logger.log(message + (event ? ' (트리거)' : ''));
    return message;
  } finally {
    lock.releaseLock();
  }
}

// ── GFA 검수상태 알림 (슬랙) ───────────────────────────────────────
// GFA 는 공개 API 가 없어 Apps Script 가 직접 못 읽는다. 상시 켜 둔 PC 의 gfa_inspect.py 가
// 띄워 둔 크롬으로 소재 목록을 읽어 한 시간마다 넘기면, 여기서 「GFA검수」 탭과 비교해
// 반려가 된 것만(12/22) 브랜드검색과 같은 채널(SLACK_WEBHOOK_BS_INSPECT)로 보낸다.
var GFA_INSPECT_SHEET = 'GFA검수';
var GFA_INSPECT_LABEL = {
  PENDING: ':hourglass_flowing_sand: 검수중',
  REJECT: ':no_entry: 반려',
  ACCEPT: ':white_check_mark: 승인',
  PENDING_IN_OPERATION: ':hourglass_flowing_sand: 승인 (수정사항 검수중)',
  REJECT_IN_OPERATION: ':warning: 승인 (수정사항 반려)',
  DELETED: ':wastebasket: 삭제'
};

function gfaInspectLabel_(code) {
  return GFA_INSPECT_LABEL[code] || code || '(없음)';
}

/* 브랜드검색(bsInspectRun)과 같은 규칙:
   처음(탭이 비었을 때)은 지금 상태만 적고 보내지 않는다. 처음 보는 소재가 검수중이면 적기만 한다.
   이번에 안 넘어온 소재(광고그룹을 껐거나 한 번 못 읽음)는 지우지 않고, 30일 안 보이면 지운다. */
function gfaInspectPush_(payload) {
  var list = (payload && payload.rows) || [];
  if (!list.length) return { ok: false, error: '소재가 비어 왔습니다' };
  var hook = cleanToken_(PropertiesService.getScriptProperties().getProperty('SLACK_WEBHOOK_BS_INSPECT'));
  if (!/^https:\/\/hooks\.slack\.com\//.test(hook)) {
    return { ok: false, error: 'SLACK_WEBHOOK_BS_INSPECT 스크립트 속성이 없거나 슬랙 웹훅 주소가 아닙니다' };
  }
  var lock = LockService.getScriptLock();
  if (!lock.tryLock(20000)) return { ok: false, error: '앞선 확인이 아직 도는 중입니다' };
  try {
    var book = SpreadsheetApp.openById(SHEET_ID);
    var sheet = book.getSheetByName(GFA_INSPECT_SHEET);
    if (!sheet) {
      sheet = book.insertSheet(GFA_INSPECT_SHEET, book.getNumSheets());
      sheet.getRange(1, 1, 1, BS_INSPECT_HEADERS.length).setValues([BS_INSPECT_HEADERS]).setFontWeight('bold');
      sheet.setFrozenRows(1);
    }
    var width = BS_INSPECT_HEADERS.length;
    var rows = sheet.getLastRow() > 1 ? sheet.getRange(2, 1, sheet.getLastRow() - 1, width).getValues() : [];
    var first = !rows.length;
    var before = {};
    rows.forEach(function (row) { before[String(row[0])] = row; });

    var now = new Date();
    var changes = [];
    list.forEach(function (one) {
      var id = String(one.id || '');
      var to = String(one.status || '');
      if (!id || !to) return;
      var old = before[id];
      var was = old ? String(old[4]) : '';
      // 12/17 "GFA 검토중에서 변경된 것만 알림" — 검수중(PENDING · 수정사항 검수중)이던 소재가 다른 상태가 될 때만.
      // 처음 보는 소재는 적기만. 단, 방금 올려(fresh) 다음 확인 전에 이미 승인 · 반려된 것은 검수중을 거친 것이라 알린다.
      // 12/22 "소재알림 GFA 반려일때만 보내줘" — 반려(REJECT) · 수정사항 반려(REJECT_IN_OPERATION)가 됐을 때만 보낸다.
      // 한 시간마다 보므로 검수중을 못 보고 지나칠 수 있어, 검수중을 거쳤는지는 따지지 않고 '반려가 아니던 것이 반려로' 만 본다.
      var rejected = function (code) { return code === 'REJECT' || code === 'REJECT_IN_OPERATION'; };
      var send = rejected(to) && (old ? !rejected(was) : one.fresh === true);
      if (!old && send) was = 'PENDING';
      if (!first && send) {
        changes.push({ campaign: String(one.campaign || ''), group: String(one.adset || ''),
          ad: String(one.name || ''), from: was, to: to });
      }
      before[id] = [id, String(one.campaign || ''), String(one.adset || ''), String(one.name || ''), to, now];
    });

    if (payload.dry) {
      // 미리보기(12/17 — 테스트 중에는 슬랙에 보내지 말 것): 시트도 슬랙도 건드리지 않고 무엇이 나갈지만 돌려준다
      return { ok: true, dry: true, changed: changes.length, changes: changes,
        message: '미리보기 · 소재 ' + list.length + '건 · 보낼 것 ' + changes.length + '건 (안 보냄)' };
    }
    var cutoff = now.getTime() - BS_INSPECT_KEEP_DAYS * 86400000;
    var keep = Object.keys(before).map(function (id) { return before[id]; })
      .filter(function (row) { return new Date(row[5]).getTime() >= cutoff; });
    if (rows.length) sheet.getRange(2, 1, rows.length, width).clearContent();
    if (keep.length) sheet.getRange(2, 1, keep.length, width).setValues(keep);

    if (changes.length) {
      var text = ':no_entry: *GFA 소재 반려*\n' + changes.map(function (one) {
        var result = one.from ? gfaInspectLabel_(one.from) + ' → ' + gfaInspectLabel_(one.to)
          : gfaInspectLabel_(one.to);
        return '캠페인명 : ' + one.campaign + '\n- 광고그룹명 : ' + one.group
          + '\n- 소재명 : ' + one.ad + '  |  검수결과 : ' + result;
      }).join('\n\n');
      var response = UrlFetchApp.fetch(hook, { method: 'post', contentType: 'application/json',
        payload: JSON.stringify({ text: text }), muteHttpExceptions: true });
      if (response.getResponseCode() >= 400) {
        return { ok: false, error: '슬랙 웹훅 (HTTP ' + response.getResponseCode() + '): '
          + response.getContentText() };
      }
    }
    var message = first ? '처음이라 지금 상태 ' + list.length + '건만 적었습니다 (알림 없음)'
      : '소재 ' + list.length + '건 확인 · 바뀐 것 ' + changes.length + '건' + (changes.length ? ' 보냄' : '');
    return { ok: true, message: message, changed: changes.length };
  } finally {
    lock.releaseLock();
  }
}

// ── 카카오모먼트 소재 반려 알림 (슬랙) ─────────────────────────────
// 12/22 "카카오모먼트도 GFA처럼 반려일때만 알림" — 카카오는 공개 API 가 있어 PC 없이 여기서 한 시간마다 읽는다.
// 켜진 캠페인 · 켜진 광고그룹의 켜진 소재 단건(/creatives/{id})에서 심사상태(reviewStatus)를 보고,
// 반려가 아니던 소재가 반려(REJECTED · MODIFICATION_REJECTED)가 됐을 때만 GFA 와 같은 채널로 보낸다.
// 지난번 상태는 「카카오검수」 탭에 둔다 (열은 브랜드검색 · GFA 와 같다).
var KAKAO_INSPECT_FN = 'kakaoInspectRun';
var KAKAO_INSPECT_SHEET = '카카오검수';
var KAKAO_INSPECT_FRESH_DAYS = 3;   // 처음 보는 소재라도 이 안에 만든 것이 반려면 알린다
var KAKAO_INSPECT_LABEL = {
  WAITING: ':hourglass_flowing_sand: 심사중',
  APPROVED: ':white_check_mark: 승인',
  REJECTED: ':no_entry: 심사보류(반려)',
  MODIFICATION_WAITING: ':hourglass_flowing_sand: 승인 (수정사항 심사중)',
  MODIFICATION_REJECTED: ':warning: 승인 (수정사항 심사보류)',
  UNAPPROVED: ':no_entry: 미승인'
};

function kakaoInspectLabel_(code) {
  return KAKAO_INSPECT_LABEL[code] || code || '(없음)';
}

function kakaoInspectRejected_(code) {
  return code === 'REJECTED' || code === 'MODIFICATION_REJECTED' || code === 'UNAPPROVED';
}

// 반려 사유는 문자열 배열이거나 {title, description} 배열로 온다 — 어느 쪽이든 한 줄로
function kakaoInspectReason_(reason) {
  var list = Array.isArray(reason) ? reason : (reason ? [reason] : []);
  return list.map(function (one) {
    if (one && typeof one === 'object') {
      return [one.title, one.description || one.reason || one.message].filter(Boolean).join(' — ');
    }
    return String(one || '');
  }).filter(Boolean).join(' / ').slice(0, 300);
}

/* 켜진 캠페인 → 켜진 광고그룹 → 켜진 소재의 심사상태를 모은다. (메시지 · 비즈보드 · 디스플레이 다)
   돌려주는 줄: { id, campaign, group, name, status, reason, created } */
function kakaoInspectRead_() {
  var rows = [];
  kakaoAccounts_().forEach(function (acc) {
    if (acc.disabled) return;
    var tree = kakaoTree_({ account: acc.id });
    var groups = [];
    tree.campaigns.forEach(function (camp) {
      if (camp.config !== 'ON') return;
      camp.groups.forEach(function (group) {
        if (group.config === 'ON') groups.push({ campaign: camp.name, id: group.id, name: group.name });
      });
    });
    var only = {};
    var lists = kakaoManySure_(groups.map(function (group) {
      only['l' + group.id] = true;
      return { key: 'l' + group.id, path: '/creatives', params: { adGroupId: group.id, config: 'ON' } };
    }), acc.id, only);
    var made = [];
    groups.forEach(function (group) {
      kakaoList_(lists['l' + group.id]).forEach(function (one) {
        if (one.config && one.config !== 'ON') return;
        made.push({ id: String(one.id), group: group, list: one });
      });
    });
    var want = {};
    var details = kakaoManySure_(made.map(function (one) {
      want['d' + one.id] = true;
      return { key: 'd' + one.id, path: '/creatives/' + one.id };
    }), acc.id, want);
    made.forEach(function (one) {
      var detail = details['d' + one.id];
      if (!detail) return;   // 못 읽은 소재는 이번엔 건너뛴다 (탭의 지난 상태는 그대로 둔다)
      var status = String(detail.reviewStatus || '');
      if (!status && detail.creativeStatus === 'UNAPPROVED') status = 'UNAPPROVED';
      if (!status) return;   // 심사상태가 없는 소재는 볼 것이 없다
      rows.push({ id: one.id, campaign: one.group.campaign, group: one.group.name,
        name: String(detail.name || one.list.name || one.id), status: status,
        reason: kakaoInspectReason_(detail.rejectedReason), created: detail.createdDate || '' });
    });
  });
  return rows;
}

/* 트리거가 부른다. 규칙은 GFA(gfaInspectPush_)와 같다:
   처음(탭이 비었을 때)은 지금 상태만 적고 보내지 않는다. 반려가 아니던 것이 반려로 바뀔 때만 보낸다.
   처음 보는 소재는 적기만 하되, 최근 3일 안에 만든 소재가 이미 반려면 알린다.
   dry 면(테스트 — 12/17 테스트 중에는 슬랙에 보내지 말 것) 시트도 슬랙도 건드리지 않고 보낼 것만 돌려준다. */
function kakaoInspectCore_(dry) {
  var hook = cleanToken_(PropertiesService.getScriptProperties().getProperty('SLACK_WEBHOOK_BS_INSPECT'));
  if (!dry && !/^https:\/\/hooks\.slack\.com\//.test(hook)) {
    throw new Error('SLACK_WEBHOOK_BS_INSPECT 스크립트 속성이 없거나 슬랙 웹훅 주소가 아닙니다.');
  }
  var lock = LockService.getScriptLock();
  if (!lock.tryLock(30000)) return { ok: false, error: '다른 저장이 30초 넘게 잠금을 잡고 있어 이번 확인은 건너뜁니다.' };
  try {
    var list = kakaoInspectRead_();
    var book = SpreadsheetApp.openById(SHEET_ID);
    var sheet = book.getSheetByName(KAKAO_INSPECT_SHEET);
    var width = BS_INSPECT_HEADERS.length;
    var rows = sheet && sheet.getLastRow() > 1 ? sheet.getRange(2, 1, sheet.getLastRow() - 1, width).getValues() : [];
    var first = !rows.length;
    var before = {};
    rows.forEach(function (row) { before[String(row[0])] = row; });

    var now = new Date();
    var freshFrom = now.getTime() - KAKAO_INSPECT_FRESH_DAYS * 86400000;
    var changes = [];
    var rejectedNow = 0;
    list.forEach(function (one) {
      var old = before[one.id];
      var was = old ? String(old[4]) : '';
      var to = one.status;
      if (kakaoInspectRejected_(to)) rejectedNow += 1;
      var fresh = !old && new Date(one.created).getTime() >= freshFrom;
      var send = kakaoInspectRejected_(to) && (old ? !kakaoInspectRejected_(was) : fresh);
      if (!old && send) was = 'WAITING';
      if (!first && send) {
        changes.push({ campaign: one.campaign, group: one.group, ad: one.name, from: was, to: to, reason: one.reason });
      }
      before[one.id] = [one.id, one.campaign, one.group, one.name, to, now];
    });

    if (dry) {
      return { ok: true, dry: true, total: list.length, rejectedNow: rejectedNow, first: first,
        changed: changes.length, changes: changes,
        message: '미리보기 · 소재 ' + list.length + '건 (지금 반려 ' + rejectedNow + '건) · 보낼 것 '
          + changes.length + '건' + (first ? ' · 탭이 비어 처음 실행은 적기만 함' : '') + ' (안 보냄)' };
    }
    if (!list.length) return { ok: false, error: '켜진 카카오 소재를 하나도 못 읽었습니다' };

    if (!sheet) {
      sheet = book.insertSheet(KAKAO_INSPECT_SHEET, book.getNumSheets());
      sheet.getRange(1, 1, 1, width).setValues([BS_INSPECT_HEADERS]).setFontWeight('bold');
      sheet.setFrozenRows(1);
    }
    var cutoff = now.getTime() - BS_INSPECT_KEEP_DAYS * 86400000;
    var keep = Object.keys(before).map(function (id) { return before[id]; })
      .filter(function (row) { return new Date(row[5]).getTime() >= cutoff; });
    if (rows.length) sheet.getRange(2, 1, rows.length, width).clearContent();
    if (keep.length) sheet.getRange(2, 1, keep.length, width).setValues(keep);

    if (changes.length) {
      var text = ':no_entry: *카카오모먼트 소재 반려*\n' + changes.map(function (one) {
        return '캠페인명 : ' + one.campaign + '\n- 광고그룹명 : ' + one.group
          + '\n- 소재명 : ' + one.ad + '  |  검수결과 : '
          + kakaoInspectLabel_(one.from) + ' → ' + kakaoInspectLabel_(one.to)
          + (one.reason ? '\n- 사유 : ' + one.reason : '');
      }).join('\n\n');
      var response = UrlFetchApp.fetch(hook, { method: 'post', contentType: 'application/json',
        payload: JSON.stringify({ text: text }), muteHttpExceptions: true });
      if (response.getResponseCode() >= 400) {
        throw new Error('슬랙 웹훅 (HTTP ' + response.getResponseCode() + '): ' + response.getContentText());
      }
    }
    var message = first ? '처음이라 지금 상태 ' + list.length + '건만 적었습니다 (알림 없음).'
      : '카카오 소재 ' + list.length + '건 확인 · 반려된 것 ' + changes.length + '건' + (changes.length ? ' 보냄' : '');
    return { ok: true, message: message, changed: changes.length };
  } finally {
    lock.releaseLock();
  }
}

function kakaoInspectRun(event) {
  var result = kakaoInspectCore_(false);
  var message = result.ok ? result.message : result.error;
  Logger.log(message + (event ? ' (트리거)' : ''));
  if (!result.ok && event) throw new Error(message);   // 트리거 실패 메일이 오게
  return message;
}

function kakaoInspectInstall() {
  try {
    ScriptApp.getProjectTriggers().forEach(function (trigger) {
      if (trigger.getHandlerFunction() === KAKAO_INSPECT_FN) ScriptApp.deleteTrigger(trigger);
    });
    ScriptApp.newTrigger(KAKAO_INSPECT_FN).timeBased().everyHours(1).create();
  } catch (error) {
    return bsInspectAlert_('트리거를 걸지 못했습니다.' + BR2 + String((error && error.message) || error) + BR2
      + 'Apps Script 왼쪽 ⏰ 트리거 → 트리거 추가 에서 손으로 걸어 주세요.' + BR1
      + '  실행할 함수 : ' + KAKAO_INSPECT_FN + BR1
      + '  이벤트 소스 : 시간 기반' + BR1
      + '  트리거 유형 : 시간 단위 타이머 · 1시간마다');
  }
  var first;
  try { first = kakaoInspectRun(); } catch (error) { first = String((error && error.message) || error); }
  return bsInspectAlert_('카카오모먼트 반려 알림을 켰습니다.' + BR2
    + '한 시간마다 소재 심사상태를 확인해, 반려된 소재만 슬랙으로 보냅니다.' + BR2 + first);
}

function kakaoInspectCheck() {
  try {
    return bsInspectAlert_(kakaoInspectRun());
  } catch (error) {
    return bsInspectAlert_(String((error && error.message) || error));
  }
}

function kakaoInspectRemove() {
  var gone = 0;
  try {
    ScriptApp.getProjectTriggers().forEach(function (trigger) {
      if (trigger.getHandlerFunction() === KAKAO_INSPECT_FN) { ScriptApp.deleteTrigger(trigger); gone += 1; }
    });
  } catch (error) {
    return bsInspectAlert_('트리거를 지우지 못했습니다. Apps Script 의 ⏰ 트리거 화면에서 '
      + KAKAO_INSPECT_FN + ' 을 직접 지워 주세요.' + BR2 + budgetDailyHelp_(error));
  }
  return bsInspectAlert_(gone ? '카카오모먼트 반려 알림을 껐습니다.' : '켜져 있는 카카오 반려 알림이 없습니다.');
}

function bsInspectClear_() {
  var gone = 0;
  ScriptApp.getProjectTriggers().forEach(function (trigger) {
    if (trigger.getHandlerFunction() === BS_INSPECT_FN) {
      ScriptApp.deleteTrigger(trigger);
      gone += 1;
    }
  });
  return gone;
}

function bsInspectAlert_(message) {
  Logger.log(message);
  try { SpreadsheetApp.getUi().alert(message); } catch (ignore) { /* 로그로만 */ }
  return message;
}

function bsInspectInstall() {
  try {
    bsInspectClear_();
    ScriptApp.newTrigger(BS_INSPECT_FN).timeBased().everyHours(1).create();
  } catch (error) {
    return bsInspectAlert_('트리거를 걸지 못했습니다.' + BR2 + String((error && error.message) || error) + BR2
      + 'Apps Script 왼쪽 ⏰ 트리거 → 트리거 추가 에서 손으로 걸어 주세요.' + BR1
      + '  실행할 함수 : ' + BS_INSPECT_FN + BR1
      + '  이벤트 소스 : 시간 기반' + BR1
      + '  트리거 유형 : 시간 단위 타이머 · 1시간마다');
  }
  return bsInspectAlert_('브랜드검색 검수 알림을 켰습니다.' + BR2
    + '한 시간마다 검수상태를 확인해, 바뀐 소재만 슬랙으로 보냅니다.' + BR2 + bsInspectRun());
}

// 시트 메뉴의 '지금 한 번 확인' — 결과를 창으로 보여 준다
function bsInspectCheck() {
  try {
    return bsInspectAlert_(bsInspectRun());
  } catch (error) {
    return bsInspectAlert_(String((error && error.message) || error));
  }
}

function bsInspectRemove() {
  var gone;
  try {
    gone = bsInspectClear_();
  } catch (error) {
    return bsInspectAlert_('트리거를 지우지 못했습니다. Apps Script 의 ⏰ 트리거 화면에서 '
      + BS_INSPECT_FN + ' 을 직접 지워 주세요.' + BR2 + budgetDailyHelp_(error));
  }
  return bsInspectAlert_(gone ? '브랜드검색 검수 알림을 껐습니다.' : '켜져 있는 검수 알림이 없습니다.');
}

// ── 메타 일일성과 슬랙 알림 ─────────────────────────────────────────
// 오늘(보내는 날) 광고세트별 지출을 매일 아침 슬랙으로 보낸다 — 보내는 시각까지 쓴 금액 (캠페인명 · 광고세트명 · 지출만).
// 예전에는 claude.ai 클라우드 루틴이 했는데, 그 실행 환경이 바깥 연결을 막아 9월 말부터
// 조용히 실패했고 토큰도 프롬프트에 적어 둬야 했다. 그래서 여기로 옮겼다.
// 토큰은 META_ACCESS_TOKEN, 웹훅은 스크립트 속성 SLACK_WEBHOOK_META_DAILY 에서 읽는다.
var META_DAILY_FN = 'metaDailyRun';
var META_DAILY_HOUR = 10;          // 한국 시간 오전 10시쯤
var META_DAILY_ACCOUNTS = [
  ['act_370223898721955', '미닉스'], ['act_1010891704382690', '미닉스(네이버)'],
  ['act_1467742828251405', '미닉스(CJ)'], ['act_1194498995371808', '미닉스(오늘의집)'],
  ['act_876846528408565', '미닉스(컬리)'], ['act_1182774429560123', '미닉스(쿠팡)']
];
var META_DAILY_LINE = '━━━━━━━━━━━━━━━━';

function metaDailyHook_() {
  var hook = cleanToken_(PropertiesService.getScriptProperties().getProperty('SLACK_WEBHOOK_META_DAILY'));
  if (!/^https:\/\/hooks\.slack\.com\//.test(hook)) {
    throw new Error('SLACK_WEBHOOK_META_DAILY 스크립트 속성이 없거나 슬랙 웹훅 주소가 아닙니다. '
      + 'Apps Script 프로젝트 설정(톱니) → 스크립트 속성 → 속성 추가 에서 '
      + '이름 SLACK_WEBHOOK_META_DAILY · 값 https://hooks.slack.com/services/… 로 넣어 주세요.');
  }
  return hook;
}

function metaDailyWon_(value) {
  return String(Math.round(Number(value) || 0)).replace(/\B(?=(\d{3})+(?!\d))/g, ',');
}

// 오늘이 공휴일인가 (공휴일에는 보내지 않는다 — 클라우드 루틴 때와 같다). 못 물으면 평일로 본다.
function metaDailyHoliday_() {
  var today = Utilities.formatDate(new Date(), 'Asia/Seoul', 'yyyy-MM-dd');
  try {
    var response = UrlFetchApp.fetch('https://date.nager.at/api/v3/PublicHolidays/'
      + today.slice(0, 4) + '/KR', { muteHttpExceptions: true });
    if (response.getResponseCode() !== 200) return false;
    return JSON.parse(response.getContentText()).some(function (one) { return one.date === today; });
  } catch (error) {
    return false;
  }
}

/* 매체마다 계정 목록과 그날 줄({ campaign, adset, spend })을 주는 법.
   메타는 지출 세 칸만 바로 묻는다 (metaReport_ 는 무거워서). 나머지는 매체별 성과 화면이
   쓰는 보고서를 그대로 부른다 — 모두 campaigns · adsets(campaignId · name · spend) 모양이다.
   네이버 GFA 는 적재 시트에서 읽으므로 그날 적재가 아직이면 빈다.
   네이버 검색광고(브랜드검색)는 정액이라 「광고비」 시트에 적어 둔 금액을 나눈 값이다. */
/* 광고그룹을 다 못 읽으면(카카오는 광고비 큰 캠페인부터 정해 둔 수만 판다) 그 몫이 조용히 빠진다.
   캠페인 지출이 광고그룹 합보다 크면 남는 금액을 '(광고그룹 미확인)' 줄로 붙여 합계를 맞춘다. */
function metaDailyFromReport_(body) {
  var names = {};
  var under = {};
  ((body && body.campaigns) || []).forEach(function (one) { names[one.id] = one.name; under[one.id] = 0; });
  var rows = ((body && body.adsets) || []).map(function (one) {
    var spend = Number(one.spend) || 0;
    if (under[one.campaignId] !== undefined) under[one.campaignId] += spend;
    return { campaign: names[one.campaignId] || one.campaignName || '', adset: one.name || '', spend: spend };
  });
  ((body && body.campaigns) || []).forEach(function (one) {
    var left = (Number(one.spend) || 0) - under[one.id];
    if (left >= 1) rows.push({ campaign: one.name || one.id, adset: '(광고그룹 미확인)', spend: left });
  });
  return rows;
}

/* 네이버 GFA 는 API 가 없어 PC 가 하루 세 번 적재 시트에 올린다. 그날 적재가 아직이면 빈 채로
   '지출 없음' 처럼 보이므로, 그때는 전날 것을 꼬리표를 달아 보낸다 (전날도 없으면 못 읽은 곳으로). */
function metaDailyGfa_(id, day) {
  var got = naverReport_({ account: id, since: day, until: day, refresh: true });
  if (!((got.coverage || {}).missing || []).length) return metaDailyFromReport_(got);
  var before = Utilities.formatDate(new Date(new Date(day + 'T00:00:00+09:00').getTime() - 86400000),
    'Asia/Seoul', 'yyyy-MM-dd');
  var prev = naverReport_({ account: id, since: before, until: before, refresh: true });
  if (((prev.coverage || {}).missing || []).length) throw new Error(day + ' · ' + before + ' 적재가 아직 없습니다');
  var rows = metaDailyFromReport_(prev);
  rows.note = day + ' 적재 전 — 전일(' + before + ') 하루치';
  return rows;
}

var META_DAILY_MEDIA = [
  { label: '메타', accounts: function () {
      return META_DAILY_ACCOUNTS.map(function (pair) { return { id: pair[0], name: pair[1] }; });
    },
    rows: function (id, day) {
      return graphAll_('/' + id + '/insights', { level: 'adset',
        fields: 'campaign_name,adset_name,spend', time_range: JSON.stringify({ since: day, until: day }),
        limit: 500 }, 10).map(function (row) {
          return { campaign: row.campaign_name || '', adset: row.adset_name || '', spend: Number(row.spend) || 0 };
        });
    } },
  // 꺼진(OFF) 계정도 묻는다 — 그날 끄기 전에 쓴 돈이 있을 수 있다. 지출 0 인 계정은 어차피 빠진다.
  { label: '구글', accounts: function () { return adsAccounts_(); },
    rows: function (id, day) {
      return metaDailyFromReport_(adsReport_({ account: id, since: day, until: day, refresh: true }));
    } },
  { label: '카카오', accounts: function () { return kakaoAccounts_(); },
    rows: function (id, day) {
      return metaDailyFromReport_(kakaoReport_({ account: id, since: day, until: day, refresh: true }));
    } },
  { label: '네이버 GFA', accounts: function () { return naverAccounts_(); },
    rows: function (id, day) { return metaDailyGfa_(id, day); } },
  { label: '네이버 검색광고', accounts: function () { return naverSaAccounts_(); },
    rows: function (id, day) {
      return metaDailyFromReport_(naverSaReport_({ since: day, until: day }));
    } }
];

// 지출이 있는 줄만 싣는다 — 안 돌아간 계정 · 매체는 아예 빼고, 못 읽은 곳만 맨 아래 한 줄로 알린다.
function metaDailyText_(day) {
  var total = 0;
  var parts = ['*📊 앳홈 미닉스 전체 매체 일별 지출 (' + day + ')*'];
  var trouble = [];
  var shortly = function (error) { return String((error && error.message) || error).slice(0, 150); };

  META_DAILY_MEDIA.forEach(function (media) {
    var accounts;
    try { accounts = media.accounts() || []; }
    catch (error) { trouble.push(media.label + ' — ' + shortly(error)); return; }

    var block = [];
    var mediaSum = 0;
    accounts.forEach(function (account) {
      var rows;
      try { rows = media.rows(account.id, day) || []; }
      catch (error) { trouble.push(media.label + ' ' + (account.name || account.id) + ' — ' + shortly(error)); return; }
      var note = rows.note;
      rows = rows.filter(function (row) { return row.spend > 0; })
        .sort(function (a, b) { return b.spend - a.spend; });
      if (!rows.length) return;
      var mine = 0;
      var lines = ['*[' + media.label + ' · ' + (account.name || account.id) + ']*' + (note ? ' _(' + note + ')_' : '')];
      rows.forEach(function (row) {
        mine += row.spend;
        lines.push(META_DAILY_LINE, '*' + row.campaign + '*',
          '광고세트: ' + row.adset, '지출: ' + metaDailyWon_(row.spend) + '원');
      });
      lines.push(META_DAILY_LINE, '[계정 합계] 지출: ' + metaDailyWon_(mine) + '원');
      mediaSum += mine;
      block.push(lines.join('\n'));
    });
    if (!block.length) return;
    parts = parts.concat(block);
    parts.push('*[' + media.label + ' 합계] ' + metaDailyWon_(mediaSum) + '원*');
    total += mediaSum;
  });

  if (parts.length === 1) parts.push('지출이 잡힌 광고가 없습니다.');
  parts.push(META_DAILY_LINE + '\n*[전체 합계]* 총 지출: ' + metaDailyWon_(total) + '원');
  if (trouble.length) parts.push('⚠ 못 읽은 곳\n' + trouble.join('\n'));
  return parts.join('\n\n');
}

// day 를 안 주면 오늘(한국 시간)
function metaDailyPost_(day) {
  var hook = metaDailyHook_();
  var when = day || Utilities.formatDate(new Date(), 'Asia/Seoul', 'yyyy-MM-dd');
  var response = UrlFetchApp.fetch(hook, { method: 'post', contentType: 'application/json',
    payload: JSON.stringify({ text: metaDailyText_(when) }), muteHttpExceptions: true });
  if (response.getResponseCode() >= 400) {
    throw new Error('슬랙 웹훅 (HTTP ' + response.getResponseCode() + '): ' + response.getContentText());
  }
  return when + ' 메타 일일성과를 슬랙으로 보냈습니다.';
}

// 트리거가 부른다. 오류를 밖으로 던지면 구글이 트리거를 꺼 버리므로 로그로만 남긴다.
function metaDailyRun(event) {
  try {
    if (metaDailyHoliday_()) {
      Logger.log('오늘은 공휴일이라 메타 일일성과를 보내지 않습니다.');
      return '공휴일 — 건너뜀';
    }
    var message = metaDailyPost_();
    Logger.log(message + (event ? ' (트리거)' : ''));
    return message;
  } catch (error) {
    Logger.log('메타 일일성과 실패: ' + String((error && error.message) || error));
    return String((error && error.message) || error);
  }
}

// 시트 메뉴 '지금 한 번 보내기' — 날짜를 비우면 오늘 것을 보낸다 (공휴일이어도 보낸다)
function metaDailySend() {
  var day = '';
  try {
    var ui = SpreadsheetApp.getUi();
    var answer = ui.prompt('메타 일일성과 보내기', '보낼 날짜 (YYYY-MM-DD). 비우면 오늘 것을 보냅니다.',
      ui.ButtonSet.OK_CANCEL);
    if (answer.getSelectedButton() !== ui.Button.OK) return '';
    day = (answer.getResponseText().match(/\d{4}-\d{2}-\d{2}/) || [''])[0];
  } catch (ignore) { /* 편집기에서 돌리면 오늘 것 */ }
  try {
    return bsInspectAlert_(metaDailyPost_(day));
  } catch (error) {
    return bsInspectAlert_(String((error && error.message) || error));
  }
}

function metaDailyClear_() {
  var gone = 0;
  ScriptApp.getProjectTriggers().forEach(function (trigger) {
    if (trigger.getHandlerFunction() === META_DAILY_FN) {
      ScriptApp.deleteTrigger(trigger);
      gone += 1;
    }
  });
  return gone;
}

function metaDailyInstall() {
  try {
    metaDailyHook_();   // 웹훅부터 확인한다 — 없으면 켜 봐야 매일 실패한다
    metaDailyClear_();
    ScriptApp.newTrigger(META_DAILY_FN).timeBased()
      .atHour(META_DAILY_HOUR).nearMinute(0).everyDays(1).inTimezone('Asia/Seoul').create();
  } catch (error) {
    return bsInspectAlert_('켜지 못했습니다.' + BR2 + String((error && error.message) || error) + BR2
      + '트리거 권한이 없으면 Apps Script 왼쪽 ⏰ 트리거 → 트리거 추가 에서 손으로 걸어 주세요.' + BR1
      + '  실행할 함수 : ' + META_DAILY_FN + BR1
      + '  이벤트 소스 : 시간 기반' + BR1
      + '  트리거 유형 : 일 단위 타이머 · 오전 10시~11시');
  }
  return bsInspectAlert_('메타 일일성과 슬랙 알림을 켰습니다.' + BR2
    + '한국 시간 매일 오전 ' + META_DAILY_HOUR + '시쯤 오늘(보내는 시각까지) 광고세트별 지출을 보냅니다 (공휴일은 건너뜁니다).');
}

function metaDailyRemove() {
  var gone;
  try {
    gone = metaDailyClear_();
  } catch (error) {
    return bsInspectAlert_('트리거를 지우지 못했습니다. Apps Script 의 ⏰ 트리거 화면에서 '
      + META_DAILY_FN + ' 을 직접 지워 주세요.' + BR2 + budgetDailyHelp_(error));
  }
  return bsInspectAlert_(gone ? '메타 일일성과 슬랙 알림을 껐습니다.' : '켜져 있는 메타 일일성과 알림이 없습니다.');
}

// ── 브랜드검색 광고비 (사람이 적는다) ──────────────────────────────
// 브랜드검색은 정액(CPT) 이라 검색광고 API 가 광고비를 주지 않는다 — 직접 물어보고 확인했다
// (노출 · 클릭 · 전환은 오는데 salesAmt 만 늘 0 이다. 같은 계정의 파워링크는 제대로 온다).
// 계약 금액이라 사람만 아는 값이다. 그래서 시트에 적어 두고 여기서 붙인다.
//
//   대상    광고그룹명 · 캠페인명 · id 아무거나 적으면 된다.
//           캠페인명을 적으면 그 아래 광고그룹에 클릭 비중으로 나눈다.
//   기간    그 금액을 산 기간. **조회한 기간과 겹친 날수만큼만** 넣는다 —
//           9/1~9/30 에 330만원을 적어 두고 9/1~9/10 을 보면 100만원이 잡힌다
//           (330만 ÷ 1.1 × 10/30 — 부가세를 뺀 뒤 겹친 날수로 나눈다).
//   광고비  **부가세 포함**으로 적는다 (계약서 · 세금계산서에 적힌 그 금액).
//           표에 넣을 때 공급가로 바꾼다 (÷1.1) — 네이버 GFA 와 같은 기준이다.
//           바꾸는 건 읽을 때만 한다. 시트에는 적은 값이 그대로 남아 계약서와 맞춰 볼 수 있다.
var SA_COST_SHEET_NAME = '브랜드검색비용';
var SA_COST_HEADERS = ['대상(광고그룹명 · 캠페인명 · ID)', '시작일', '종료일',
  '광고비(VAT 포함)', '메모', '수정자', '수정시각'];

function saCostSheet_() {
  var book = SpreadsheetApp.openById(SHEET_ID);
  var sheet = book.getSheetByName(SA_COST_SHEET_NAME);
  if (!sheet) {
    sheet = book.insertSheet(SA_COST_SHEET_NAME, book.getNumSheets());
    sheet.getRange(1, 1, 1, SA_COST_HEADERS.length).setValues([SA_COST_HEADERS]).setFontWeight('bold');
    sheet.setFrozenRows(1);
    sheet.setColumnWidth(1, 300);
    sheet.setColumnWidth(2, 100);
    sheet.setColumnWidth(3, 100);
    sheet.setColumnWidth(4, 140);
    sheet.setColumnWidth(5, 260);
    // 날짜 칸은 글자로 둔다. 시트가 날짜로 바꿔 두어도 naverDay_ 가 다시 펴 주지만,
    // 사람이 2026-09-01 로 적은 그대로 보이는 편이 헷갈리지 않는다.
    sheet.getRange('B:C').setNumberFormat('@');
    return sheet;
  }
  // 머리글이 바뀌었으면 (부가세 별도 → 포함) 그 칸만 고쳐 준다. 적어 둔 줄은 그대로 둔다.
  var head = String(sheet.getRange(1, 4).getValue() || '');
  if (head && head !== SA_COST_HEADERS[3]) sheet.getRange(1, 4).setValue(SA_COST_HEADERS[3]);
  return sheet;
}

function saCostRows_() {
  var sheet = saCostSheet_();
  var last = sheet.getLastRow();
  if (last < 2) return [];
  var out = [];
  sheet.getRange(2, 1, last - 1, SA_COST_HEADERS.length).getValues().forEach(function (line) {
    var target = String(line[0] || '').trim();
    if (!target) return;
    out.push({
      target: target,
      since: naverDay_(line[1]),
      until: naverDay_(line[2]),
      cost: Number(String(line[3] === null || line[3] === undefined ? '' : line[3])
        .replace(/[,\s\u20a9원]/g, '')) || 0,
      note: String(line[4] || ''),
      updatedBy: String(line[5] || ''),
      updatedAt: line[6] instanceof Date ? line[6].toISOString() : String(line[6] || '')
    });
  });
  return out;
}

// 시트 주소. 못 열어도 조회가 죽지 않게 빈 글자를 준다.
function saCostUrl_() {
  try {
    return 'https://docs.google.com/spreadsheets/d/' + SHEET_ID
      + '/edit#gid=' + saCostSheet_().getSheetId();
  } catch (error) {
    return '';
  }
}

function naverSaCostGet_() {
  return {
    ok: true,
    rows: saCostRows_(),
    url: saCostUrl_(),
    fetchedAt: new Date().toISOString()
  };
}

// 화면이 가진 목록 그대로 시트를 맞춘다. **빈 목록도 받는다** — 다 지우는 것이 정상일 수 있다.
function naverSaCostPut_(payload) {
  var rows = (payload && payload.rows) || [];
  var who = String((payload && payload.by) || '');
  var lock = LockService.getScriptLock();
  lock.waitLock(20000);
  try {
    var sheet = saCostSheet_();
    var last = sheet.getLastRow();
    if (last > 1) sheet.getRange(2, 1, last - 1, SA_COST_HEADERS.length).clearContent();
    if (rows.length) {
      var now = new Date();
      sheet.getRange(2, 1, rows.length, SA_COST_HEADERS.length).setValues(rows.map(function (one) {
        return [
          String(one.target || ''),
          String(one.since || '').slice(0, 10),
          String(one.until || '').slice(0, 10),
          Number(one.cost) || 0,
          String(one.note || ''),
          who,
          now
        ];
      }));
    }
    return { ok: true, saved: rows.length, savedAt: new Date().toISOString() };
  } finally {
    lock.releaseLock();
  }
}

function saDayCount_(since, until) {
  if (!since || !until || until < since) return 0;
  var a = new Date(since + 'T00:00:00+09:00').getTime();
  var b = new Date(until + 'T00:00:00+09:00').getTime();
  if (!a || !b) return 0;
  return Math.round((b - a) / 86400000) + 1;
}

// 두 기간이 겹친 날수 (글자 날짜는 그대로 견줘도 된다 — YYYY-MM-DD 라서)
function saOverlapDays_(aSince, aUntil, bSince, bUntil) {
  var since = aSince > bSince ? aSince : bSince;
  var until = aUntil < bUntil ? aUntil : bUntil;
  return since > until ? 0 : saDayCount_(since, until);
}

// 대상 이름을 견줄 수 있는 꼴로 (공백 · 대소문자를 무시한다)
function saCostKey_(text) {
  return String(text || '').trim().toLowerCase().replace(/\s+/g, '');
}

// 여러 줄에 금액을 나눠 넣는다. 클릭 비중으로 나누고, 클릭이 하나도 없으면 고르게 나눈다.
function saSpread_(rows, money) {
  if (!rows.length || !money) return;
  var clicks = 0;
  rows.forEach(function (one) { clicks += Number(one.clicks) || 0; });
  rows.forEach(function (one) {
    var part = clicks ? (Number(one.clicks) || 0) / clicks : 1 / rows.length;
    one.spend += money * part;
  });
}

/* ── 월별 예산에서 브랜드검색 광고비 가져오기 ──────────────────────────
   월별 예산 고정비에 '브랜드검색' 이 든 항목(브랜드검색-mo · 필터_브랜드검색-pc · 시프트 브랜드검색-mo …)
   이 있는 달은 **그 금액을 쓴다** — 같은 돈을 두 곳에 적지 않게. 그 달에는 「브랜드검색비용」 탭을 안 본다.
   월별 예산에 그런 줄이 없는 달(예전 달)만 탭에 적어 둔 금액을 쓴다 (두 번 세지 않는다).

   금액은 실사용비, 비어 있으면 사용예정. 월별 예산은 이미 **공급가**라 ÷1.1 을 안 한다.
   한 달 금액을 조회 기간과 겹친 날수만큼 나눈다 (12/1~12/10 을 보면 12월 금액의 10/31).

   어느 광고그룹 몫인지는 이름으로 맞춘다 — 세 가지가 다 맞는 광고그룹에 클릭 비중으로 나눈다.
     제품    줄의 상세 SKU(없으면 카테고리 · 항목 이름) ↔ 광고그룹 · 캠페인 이름 (플렌더 · 시프트 · 건조기)
     기기    항목에 pc · mo ↔ 광고그룹 이름의 [PC] · [MO] (항목에 없으면 둘 다)
     필터    항목에 필터 · 소비재 ↔ 광고그룹 이름에 필터 (없으면 필터 아닌 광고그룹만)
   못 붙인 줄은 화면에 따로 적어 사람이 항목 이름을 고칠 수 있게 한다. */
var SA_BUDGET_PRODUCTS = [
  ['blender', /플렌더|blender/i],
  ['shift', /시프트|shift/i],
  ['dryer', /건조기|에어드라이|airdry/i]
];

function saBudgetProduct_(text) {
  var found = '';
  SA_BUDGET_PRODUCTS.forEach(function (pair) {
    if (!found && pair[1].test(String(text || ''))) found = pair[0];
  });
  return found;
}

function saBudgetDevice_(text) {
  var t = String(text || '');
  if (/(^|[^a-z])pc([^a-z]|$)/i.test(t)) return 'pc';
  if (/(^|[^a-z])mo([^a-z]|$)|모바일/i.test(t)) return 'mo';
  return '';
}

function saBudgetSub_(text) {
  return /필터|소비재|filter/i.test(String(text || '')) ? 'filter' : '';
}

// 'YYYY-MM' 의 첫날 · 끝날
function saMonthEdge_(month) {
  var y = Number(month.slice(0, 4));
  var m = Number(month.slice(5, 7));
  var last = new Date(y, m, 0).getDate();
  return { since: month + '-01', until: month + '-' + ('0' + last).slice(-2), days: last };
}

// 기간에 걸친 달 ('2026-11' …)
function saMonthsBetween_(since, until) {
  var out = [];
  if (!since || !until || until < since) return out;
  var y = Number(since.slice(0, 4));
  var m = Number(since.slice(5, 7));
  var endKey = until.slice(0, 7);
  for (var guard = 0; guard < 60; guard++) {
    var key = y + '-' + ('0' + m).slice(-2);
    out.push(key);
    if (key >= endKey) break;
    m += 1;
    if (m > 12) { m = 1; y += 1; }
  }
  return out;
}

// 그 달들의 월별 예산 고정비 중 브랜드검색 줄 (시트를 한 번만 읽는다)
function saBudgetLines_(months) {
  var want = {};
  months.forEach(function (one) { want[one] = true; });
  var sheet = monthBudgetSheet_();
  var last = sheet.getLastRow();
  var out = [];
  if (last < 2) return out;
  var seen = {};
  sheet.getRange(2, 1, last - 1, MONTH_BUDGET_HEADERS.length).getValues().forEach(function (line) {
    var month = monthBudgetKey_(line[0]);
    if (!want[month] || seen[month]) return;
    seen[month] = true;
    var plan = monthBudgetParse_(line[2], {}) || {};
    ((plan && plan.fixed) || []).forEach(function (one) {
      var item = String(one.item || '');
      if (item.indexOf('브랜드검색') < 0) return;
      var used = Number(one.used) || 0;
      var money = used > 0 ? used : (Number(one.plan) || 0);
      if (!money) return;
      out.push({
        month: month,
        item: item,
        category: String(one.category || ''),
        sku: String(one.sku || ''),
        amount: money,
        from: used > 0 ? 'used' : 'plan'
      });
    });
  });
  return out;
}

// 브랜드검색 광고그룹인가 (같은 계정의 파워링크 · 앳홈 홈페이지 같은 것은 빼고)
function saIsBrandGroup_(row) {
  return /naverbs|브랜드검색/i.test(String(row.name || '') + ' ' + String(row.campaignName || ''));
}

// 날수 — 기간 중 덮인 달(covered)에 든 날은 빼고 센다
function saFreeDays_(since, until, covered) {
  var total = 0;
  saMonthsBetween_(since, until).forEach(function (month) {
    if (covered[month]) return;
    var edge = saMonthEdge_(month);
    total += saOverlapDays_(since, until, edge.since, edge.until);
  });
  return total;
}

/* 적어 둔 광고비를 줄에 붙인다.
   광고그룹에 붙인 금액은 그 안의 소재에 클릭 비중으로 한 번 더 나눈다.
   adKey 는 소재 줄에서 '어느 광고그룹 것인지' 가 적힌 칸 이름이다
   (매체별 성과는 campaignId, 소재별 결과는 adsetId 에 광고그룹 번호를 담는다). */
function saApplyCost_(groupRows, adRows, adKey, since, until) {
  var out = { rows: 0, used: 0, total: 0,
    budget: { months: [], total: 0, lines: [], missed: [] } };

  // ① 월별 예산 — 그 달에 브랜드검색 고정비가 있으면 그것이 원본이다
  var covered = {};
  try {
    var months = saMonthsBetween_(since, until);
    var lines = saBudgetLines_(months);
    var brandRows = groupRows.filter(saIsBrandGroup_);
    lines.forEach(function (line) {
      covered[line.month] = true;
      var edge = saMonthEdge_(line.month);
      var share = saOverlapDays_(edge.since, edge.until, since, until);
      var money = line.amount * (share / edge.days);
      var product = saBudgetProduct_(line.sku) || saBudgetProduct_(line.item)
        || saBudgetProduct_(line.category);
      var device = saBudgetDevice_(line.item);
      var sub = saBudgetSub_(line.item);
      var targets = brandRows.filter(function (row) {
        var text = String(row.name || '') + ' ' + String(row.campaignName || '');
        if (!product || saBudgetProduct_(text) !== product) return false;
        if (device && saBudgetDevice_(row.name) !== device) return false;
        return saBudgetSub_(row.name) === sub;
      });
      var record = { month: line.month, item: line.item, sku: line.sku || line.category,
        amount: line.amount, from: line.from, applied: Math.round(money),
        targets: targets.map(function (row) { return row.name; }) };
      if (!share) return;
      if (!targets.length) {
        out.budget.missed.push(record);
        return;
      }
      saSpread_(targets, money);
      out.budget.lines.push(record);
      out.budget.total += money;
      out.total += money;
    });
    out.budget.months = Object.keys(covered).sort();
  } catch (error) {
    out.budget.error = String(error && error.message ? error.message : error);
  }

  // ② 「브랜드검색비용」 탭 — 월별 예산이 덮지 않은 달만
  var costs = [];
  try {
    costs = saCostRows_();
  } catch (error) {
    out.error = String(error && error.message ? error.message : error);
    costs = [];
  }
  out.rows = costs.length;

  var byKey = {};
  var add = function (key, one) {
    if (!key) return;
    if (!byKey[key]) byKey[key] = [];
    if (byKey[key].indexOf(one) < 0) byKey[key].push(one);
  };
  groupRows.forEach(function (one) {
    add(saCostKey_(one.id), one);
    add(saCostKey_(one.name), one);
    add(saCostKey_(one.campaignId), one);
    add(saCostKey_(one.campaignName), one);
  });

  costs.forEach(function (row) {
    if (!row.cost || !row.since) return;
    // 종료일을 안 적었으면 '아직 도는 중' 으로 보고 조회 끝날까지로 친다
    var end = row.until || until;
    var span = saDayCount_(row.since, end);
    var from = row.since > since ? row.since : since;
    var to = end < until ? end : until;
    var share = from > to ? 0 : saFreeDays_(from, to, covered);
    if (!span || !share) return;
    var targets = byKey[saCostKey_(row.target)];
    if (!targets || !targets.length) return;
    // 적은 값은 부가세 포함이다. 표에는 공급가(÷1.1)를 넣는다 (GFA 와 같은 기준).
    var money = netSpend_(row.cost) * (share / span);
    saSpread_(targets, money);
    out.used += 1;
    out.total += money;
  });

  // 광고그룹에 붙은 광고비를 그 안의 소재에 나눈다
  groupRows.forEach(function (group) {
    if (!group.spend) return;
    var mine = adRows.filter(function (one) { return String(one[adKey]) === group.id; });
    saSpread_(mine, group.spend);
  });
  return out;
}

/* 브랜드검색 성과. 캠페인 자리에 **광고그룹**, 광고그룹 자리에 **소재** 를 넣는다.
   광고비는 부가세 별도이고, 브랜드검색은 정액(CPT) 이라 고른 기간에 걸친 금액이다. */
/* all 을 주면 **꺼진 줄 · 숫자 없는 줄도 그대로 준다.**
   브랜드검색 광고그룹은 행사가 끝나면 곧 꺼진다. 전매체 검색은 지나간 행사를 찾는
   자리라, 꺼졌다고 빼면 정작 찾으려는 줄이 안 나온다.
   그쪽은 검색어로 한 번 더 걸러지므로 빈 줄이 쏟아지지 않는다.
   브랜드검색 탭(매체별 성과)은 안 준다 — 계정에 몇 해 전 줄이 수백 개라 표가 덮인다. */
function naverSaReport_(payload) {
  var when = naverDates_(payload);
  var all = !!(payload && payload.all);
  var keep = function (row) { return all || saAlive_(row); };
  var got = saGather_(when.since, when.until, !!payload.refresh);
  var id = saProp_('NAVER_SA_CUSTOMER_ID');

  var groupOf = {};
  got.groups.forEach(function (one) { groupOf[one.id] = one; });

  var groupRows = got.groups.map(function (one) {
    var camp = got.campaignOf[one.campaignId] || {};
    return saRow_({
      id: one.id,
      name: one.name,
      campaignId: one.campaignId,
      campaignName: camp.name || '',
      objective: 'BRAND_SEARCH',
      status: one.status,
      active: one.status === 'ELIGIBLE',
      begin: camp.begin || '',
      end: camp.end || ''
    }, got.stats[one.id]);
  });

  var adRows = got.ads.map(function (one) {
    var group = groupOf[one.groupId] || {};
    var camp = got.campaignOf[group.campaignId] || {};
    return saRow_({
      id: one.id,
      name: one.name,
      // 캠페인 자리에 광고그룹을 넣었으므로, 소재의 '캠페인' 은 광고그룹이다
      campaignId: one.groupId,
      campaignName: group.name || '',
      objective: 'BRAND_SEARCH',
      status: one.status,
      active: one.status === 'ELIGIBLE',
      thumbnail: one.thumbnail,
      inspect: one.inspect,
      begin: camp.begin || '',
      end: camp.end || ''
    }, got.stats[one.id]);
  });

  // 사람이 적어 둔 광고비를 기간에 맞춰 붙인다 (매체는 정액이라 광고비를 안 준다)
  var money = saApplyCost_(groupRows, adRows, 'campaignId', when.since, when.until);

  return {
    ok: true,
    source: 'naverSa',
    account: { id: id, name: '네이버 검색광고 (' + id + ')', currency: 'KRW', timezone: 'Asia/Seoul' },
    range: when,
    fields: got.fields,
    hasConv: got.fields.indexOf('ccnt') >= 0,
    cost: money,
    // 광고비가 어디서 온 값인지 화면이 알 수 있게 함께 보낸다
    notice: money.budget && money.budget.lines.length
      ? ('광고비는 월별 예산 고정비의 브랜드검색 금액(공급가)을 조회 기간에 걸친 날수만큼 나눈 값입니다'
        + (money.used ? ' · 월별 예산에 없는 달은 「' + SA_COST_SHEET_NAME + '」 에 적어 둔 금액을 씁니다' : '')
        + ' (브랜드검색은 정액이라 매체가 광고비를 주지 않습니다).')
      : money.used
      ? ('광고비는 「' + SA_COST_SHEET_NAME + '」 에 적어 둔 금액을 기간에 맞춰 나눈 값입니다 '
        + '(브랜드검색은 정액이라 매체가 광고비를 주지 않습니다). 적은 값은 부가세 포함이고, '
        + '표에는 공급가(÷1.1)가 들어갑니다.')
      : ('브랜드검색은 정액(CPT) 상품이라 검색광고 API 가 광고비를 주지 않습니다 — '
        + '「' + SA_COST_SHEET_NAME + '」 에 대상 · 기간 · 금액(부가세 포함)을 적어 두면 여기에 넣어 드립니다.'),
    costUrl: saCostUrl_(),
    campaigns: saSort_(groupRows.filter(keep)),
    adsets: saSort_(adRows.filter(keep)),
    fetchedAt: new Date().toISOString()
  };
}

// 소재별 결과. 브랜드검색 소재를 그대로 준다 (미리보기는 소재 속 이미지가 있을 때만).
function naverSaCreatives_(payload) {
  var when = naverDates_(payload);
  var all = !!(payload && payload.all);   // 꺼진 소재도 볼지 (naverSaReport_ 와 같은 뜻)
  var got = saGather_(when.since, when.until, !!payload.refresh);
  var wantGroup = String((payload && payload.adset) || '');
  var wantCampaign = String((payload && payload.campaign) || '');
  // 광고그룹을 여럿 받으면 한 번에 본다 (짜임새는 이미 담아 둔 것을 쓴다)
  var many = manyIds_(payload);
  var wantMany = {};
  many.forEach(function (one) { wantMany[String(one)] = true; });

  var groupOf = {};
  got.groups.forEach(function (one) { groupOf[one.id] = one; });

  // 광고비를 나누려면 광고그룹 줄도 있어야 한다 (숫자는 위에서 받아 둔 것을 쓴다)
  var groupRows = got.groups.map(function (one) {
    return saRow_({
      id: one.id,
      name: one.name,
      campaignId: one.campaignId,
      campaignName: (got.campaignOf[one.campaignId] || {}).name || ''
    }, got.stats[one.id]);
  });

  var rows = got.ads.map(function (one) {
    var group = groupOf[one.groupId] || {};
    var camp = got.campaignOf[group.campaignId] || {};
    return saRow_({
      id: one.id,
      name: one.name,
      campaignId: group.campaignId || '',
      campaignName: camp.name || '',
      adsetId: one.groupId,
      adsetName: group.name || '',
      objective: 'BRAND_SEARCH',
      status: one.status,
      active: one.status === 'ELIGIBLE',
      thumbnail: one.thumbnail,
      copy: one.name,
      altCopy: '',
      kind: 'image',
      begin: camp.begin || '',
      end: camp.end || ''
    }, got.stats[one.id]);
  });

  // 사람이 적어 둔 광고비를 소재까지 나눠 붙인다 (매체별 성과와 같은 값이다)
  var money = saApplyCost_(groupRows, rows, 'adsetId', when.since, when.until);

  rows = saSort_(rows.filter(function (row) {
    if (!all && !saAlive_(row)) return false;   // 몇 해 전에 멈춘 소재는 빼고 본다
    if (many.length) return !!wantMany[String(row.adsetId)];
    // 매체별 성과에서 넘어올 때는 광고그룹(= 그쪽 화면의 캠페인) 번호로 걸러 준다
    if (wantGroup) return row.adsetId === wantGroup;
    if (wantCampaign) return row.adsetId === wantCampaign || row.campaignId === wantCampaign;
    return true;
  }));

  return {
    ok: true,
    source: 'naverSa',
    scope: wantGroup || wantCampaign || saProp_('NAVER_SA_CUSTOMER_ID'),
    range: when,
    fields: got.fields,
    cost: money,
    creatives: rows,
    fetchedAt: new Date().toISOString()
  };
}

// 확인용으로 부를 수 있는 길. **읽기(GET)만** 하고, 이 앞자리로 시작하는 길만 받는다.
var SA_PEEK_PATHS = ['/ncc/', '/stats', '/master-reports', '/stat-reports'];

function saPeekOne_(one) {
  var path = String((one && one.path) || '');
  var ok = false;
  SA_PEEK_PATHS.forEach(function (head) { if (path.indexOf(head) === 0) ok = true; });
  if (!ok) return { ok: false, path: path, error: '확인용으로 열어 둔 길이 아닙니다.' };
  try {
    return { ok: true, path: path, params: one.params || null, body: saAsk_(path, one.params) };
  } catch (error) {
    return { ok: false, path: path, params: one.params || null,
      error: String(error && error.message ? error.message : error) };
  }
}

/* 맨 처음 붙일 때 쓰는 확인용. 응답을 손대지 않고 그대로 돌려준다 —
   필드 이름이 문서와 다르면 이걸로 바로 안다.
   tries 를 주면 그 길들을 차례로 읽어 본다 (한 번 배포해 두면 모양 확인에 다시 안 고쳐도 된다). */
function saPeek_(payload) {
  var tries = (payload && payload.tries) || null;
  if (tries && tries.length) {
    return { ok: true, source: 'naverSa', tries: tries.map(saPeekOne_) };
  }
  var since = String((payload && payload.since) || '').slice(0, 10);
  var until = String((payload && payload.until) || '').slice(0, 10);
  var out = { ok: true, source: 'naverSa' };
  var campaigns = saAsk_('/ncc/campaigns', { campaignType: 'BRAND_SEARCH' }) || [];
  out.campaignCount = Array.isArray(campaigns) ? campaigns.length : 0;
  out.campaignFirst = Array.isArray(campaigns) ? campaigns[0] : campaigns;
  if (out.campaignCount) {
    var groups = saAsk_('/ncc/adgroups',
      { nccCampaignId: campaigns[0].nccCampaignId }) || [];
    if (!Array.isArray(groups)) groups = [];
    out.groupCount = groups.length;
    out.groupFirst = groups[0] || null;
    if (out.groupCount) {
      var ads = saAsk_('/ncc/ads', { nccAdgroupId: groups[0].nccAdgroupId }) || [];
      out.adCount = Array.isArray(ads) ? ads.length : 0;
      out.adFirst = Array.isArray(ads) ? ads[0] : ads;
    }
    if (since && until) {
      try {
        out.stats = saAsk_('/stats', { ids: [String(campaigns[0].nccCampaignId)],
          fields: JSON.stringify(SA_FIELDS),
          timeRange: JSON.stringify({ since: since, until: until }) });
        out.statFields = SA_FIELDS;
      } catch (error) {
        out.statsError = error.message;
        out.stats = saAsk_('/stats', { ids: [String(campaigns[0].nccCampaignId)],
          fields: JSON.stringify(SA_FIELDS_PLAIN),
          timeRange: JSON.stringify({ since: since, until: until }) });
        out.statFields = SA_FIELDS_PLAIN;
      }
    }
  }
  return out;
}

// ── 페이지 결과 (Microsoft Clarity) ──────────────────────────────────
// Clarity 대시보드는 iframe 을 막아 둔다. 그래서 데이터 내보내기 API 로 숫자만 받아
// 매체별 성과와 같은 카드 · 표로 그린다.
//
// 넣을 곳: Apps Script 편집기 → 프로젝트 설정(톱니) → 스크립트 속성
//   CLARITY_API_TOKEN    Clarity → Settings → Data export → Generate new API token
//   CLARITY_PROJECT_ID   화면에 'Clarity 에서 열기' 링크를 걸 때만 쓴다 (조회에는 안 쓴다)
//
// **토큰이 프로젝트 하나에 묶여 있다.** 그래서 API 를 부를 때 프로젝트 ID 를 보내지 않는다.
// 프로젝트가 여러 개면 토큰도 여러 개다.
//
// 이 API 에는 두 가지 굵은 제약이 있다. 화면을 짤 때 이걸 먼저 고려해야 한다.
//   1. **프로젝트마다 하루 10번**만 부를 수 있다 (넘으면 429).
//   2. 한 번에 **최대 3일치**만 준다. 시작일 · 종료일 파라미터가 없어 '지난 N일' 로만 물을 수 있다.
//      (그래서 화면의 기간 고르개도 1 · 2 · 3일뿐이다. 지난주 같은 지나간 기간은 볼 수 없다)
// 그래서 받은 값을 6시간 담아 두고, 오늘 몇 번 불렀는지 세어 화면에 같이 알려 준다.
var CLARITY_URL = 'https://www.clarity.ms/export-data/api/v1/project-live-insights';
var CLARITY_MAX_DAYS = 3;
var CLARITY_DAILY_CALLS = 10;
var CLARITY_CACHE_SECONDS = 21600;   // 6시간

// 쪼개서 볼 수 있는 기준. 한 번에 세 개까지 겹칠 수 있다.
var CLARITY_DIMENSIONS = ['URL', 'Source', 'Medium', 'Campaign', 'Channel',
  'Browser', 'Device', 'OS', 'Country/Region', 'ReferrerURL'];

function clarityToken_() {
  var token = cleanToken_(PropertiesService.getScriptProperties().getProperty('CLARITY_API_TOKEN'));
  if (!token) {
    throw new Error('CLARITY_API_TOKEN 스크립트 속성이 없습니다. '
      + 'Clarity → Settings → Data export → Generate new API token 으로 받아 '
      + 'Apps Script 편집기 → 프로젝트 설정 → 스크립트 속성에 넣어 주세요.');
  }
  return token;
}

// 오늘 몇 번 불렀는지. 하루 10번이 끝이라 세어 두지 않으면 까닭 모르고 막힌다.
function clarityCalls_(add) {
  var store = PropertiesService.getScriptProperties();
  var today = Utilities.formatDate(new Date(), 'Asia/Seoul', 'yyyy-MM-dd');
  var raw = String(store.getProperty('CLARITY_CALLS') || '');
  var parts = raw.split('|');
  var count = parts[0] === today ? Number(parts[1] || 0) : 0;
  if (add) {
    count += 1;
    store.setProperty('CLARITY_CALLS', today + '|' + count);
  }
  return count;
}

function clarityReport_(payload) {
  var days = Math.min(Math.max(Number(payload.days || 1), 1), CLARITY_MAX_DAYS);
  var picked = (payload.dimensions || []).filter(function (name) {
    return CLARITY_DIMENSIONS.indexOf(name) >= 0;
  }).slice(0, 3);

  var cache = CacheService.getScriptCache();
  var key = ['clarity', days, picked.join(',')].join('|');
  if (!payload.refresh) {
    var hit = cacheGet_(cache, key);
    if (hit) {
      var kept = JSON.parse(hit);
      kept.cached = true;
      return kept;
    }
  }

  var used = clarityCalls_(false);
  if (used >= CLARITY_DAILY_CALLS) {
    throw new Error('Clarity 는 하루 ' + CLARITY_DAILY_CALLS + '번까지만 부를 수 있습니다. '
      + '오늘 ' + used + '번 불렀습니다. 담아 둔 값은 6시간 동안 그대로 보실 수 있고, '
      + '한국 시간 자정에 횟수가 초기화됩니다.');
  }

  var query = ['numOfDays=' + days];
  picked.forEach(function (name, at) {
    query.push('dimension' + (at + 1) + '=' + encodeURIComponent(name));
  });

  var response = UrlFetchApp.fetch(CLARITY_URL + '?' + query.join('&'), {
    method: 'get',
    muteHttpExceptions: true,
    headers: { Authorization: 'Bearer ' + clarityToken_() }
  });
  clarityCalls_(true);

  var code = response.getResponseCode();
  var text = response.getContentText() || '';
  if (code === 401 || code === 403) {
    throw new Error('Clarity API (HTTP ' + code + '): 토큰이 잘못됐거나 만료됐습니다. '
      + 'Clarity → Settings → Data export 에서 다시 발급해 주세요.');
  }
  if (code === 429) {
    throw new Error('Clarity API (HTTP 429): 하루 조회 횟수를 넘었습니다. '
      + '한국 시간 자정에 초기화됩니다.');
  }
  if (code >= 400) {
    throw new Error('Clarity API (HTTP ' + code + '): ' + text.slice(0, 300));
  }

  var body = null;
  try { body = JSON.parse(text); } catch (error) { body = null; }
  if (!body) throw new Error('Clarity 응답을 읽지 못했습니다: ' + text.slice(0, 200));

  var result = {
    ok: true,
    source: 'clarity',
    projectId: cleanToken_(PropertiesService.getScriptProperties().getProperty('CLARITY_PROJECT_ID')),
    days: days,
    dimensions: picked,
    calls: { used: clarityCalls_(false), limit: CLARITY_DAILY_CALLS },
    metrics: body,
    fetchedAt: new Date().toISOString()
  };

  var kept = JSON.stringify(result);
  cachePut_(cache, key, kept, CLARITY_CACHE_SECONDS);
  return result;
}

// ── 페이지 목록 담아 두기 ────────────────────────────────────────────
// 캐시 한 칸은 100KB 다. Clarity 의 페이지 목록은 한 칸에 안 들어간다 —
// 주소에 한글이 %EB%AF%B8… 로 늘어나 있어서 1,500개면 460KB 쯤 된다.
// 그래서 여러 칸에 나눠 담고, 몇 조각인지 따로 적어 둔다.
// 이게 없으면 화면을 열 때마다 API 를 부르게 되고, 하루 10번이 끝인 API 라 곧 막힌다.
var CACHE_SLOT = 80000;
var CACHE_MAX_SLOTS = 20;

function cachePut_(cache, key, text, seconds) {
  var count = Math.ceil(text.length / CACHE_SLOT);
  if (count > CACHE_MAX_SLOTS) return false;
  var slots = {};
  for (var i = 0; i < count; i += 1) {
    slots[key + '#' + i] = text.slice(i * CACHE_SLOT, (i + 1) * CACHE_SLOT);
  }
  slots[key + '#n'] = String(count);
  // 담아 두기는 **거들기**다. 여기서 실패해도 조회 자체는 이미 끝났으니 그대로 돌려준다.
  // (캐시가 꽉 차거나 칸이 너무 크면 던진다. 그때 화면까지 죽으면 안 된다)
  try {
    cache.putAll(slots, seconds);
    return true;
  } catch (error) {
    return false;
  }
}

function cacheGet_(cache, key) {
  var count = 0;
  try { count = Number(cache.get(key + '#n') || 0); } catch (error) { return null; }
  if (!count) return null;
  var names = [];
  for (var i = 0; i < count; i += 1) names.push(key + '#' + i);
  var slots = {};
  try { slots = cache.getAll(names); } catch (error) { return null; }
  var text = '';
  for (var k = 0; k < count; k += 1) {
    var piece = slots[key + '#' + k];
    // 한 조각이라도 사라졌으면 (칸마다 따로 만료된다) 통째로 버린다
    if (piece === undefined || piece === null) return null;
    text += piece;
  }
  return text;
}

// 페이지마다 필요한 두 값만 남긴다.
//   url 주소 · sessions 세션 · scroll 평균 스크롤 깊이(%)
// 지표 아홉 가지를 그대로 내려보내면 1MB 가 넘어 브라우저까지 무겁다.
function clarityAll_(days, refresh) {
  var cache = CacheService.getScriptCache();
  var key = 'clarityAll|' + days;
  if (!refresh) {
    var hit = cacheGet_(cache, key);
    if (hit) {
      try { return JSON.parse(hit); } catch (error) { /* 깨졌으면 다시 받는다 */ }
    }
  }

  var body = clarityReport_({ days: days, dimensions: ['URL'], refresh: true });
  var found = {};
  (body.metrics || []).forEach(function (one) {
    var name = one.metricName;
    (one.information || []).forEach(function (row) {
      var url = String(row.Url || '').trim();
      // Traffic 의 첫 줄은 주소가 없다 — 계정 전체 합계다. 페이지 목록에 넣지 않는다.
      if (!url) return;
      if (!found[url]) found[url] = { url: url, sessions: 0, scroll: null };
      if (name === 'Traffic') found[url].sessions = Number(row.totalSessionCount || 0);
      if (name === 'ScrollDepth') found[url].scroll = Number(row.averageScrollDepth || 0);
    });
  });

  // http · https · www · 끝 슬래시만 다른 주소는 **같은 페이지**다. Clarity 는 이걸 따로 센다
  //   https://minix.life/ 4,177 · https://www.minix.life/ 367 · http://minix.life/ 12
  // 합치지 않으면 어느 하나만 보게 되고 세션이 실제보다 적어 보인다.
  // 스크롤 깊이는 세션 수로 가중 평균한다 (그냥 평균하면 12세션짜리가 4,177세션과 같은 무게가 된다).
  // 담아 두는 줄에는 **주소 하나만** 남긴다. key · path 는 주소에서 그때그때 만들 수 있는데,
  // 함께 담아 두면 긴 주소를 세 번 적는 셈이라 캐시가 세 배로 커지고 그만큼 읽기가 느려진다.
  var merged = {};
  Object.keys(found).forEach(function (url) {
    var row = found[url];
    var key = clarityKey_(url);
    if (!merged[key]) {
      merged[key] = { url: url, sessions: 0, scroll: null, top: -1 };
    }
    var into = merged[key];
    into.sessions += row.sessions;
    if (row.sessions > into.top) { into.top = row.sessions; into.url = url; }
    if (row.scroll !== null) {
      var weight = row.sessions || 1;
      into.scrollSum = (into.scrollSum || 0) + row.scroll * weight;
      into.scrollWeight = (into.scrollWeight || 0) + weight;
    }
  });

  var rows = Object.keys(merged).map(function (key) {
    var one = merged[key];
    one.scroll = one.scrollWeight ? Math.round((one.scrollSum / one.scrollWeight) * 100) / 100 : null;
    delete one.scrollSum;
    delete one.scrollWeight;
    delete one.top;
    return one;
  }).sort(function (a, b) { return b.sessions - a.sessions; });

  var out = {
    projectId: body.projectId,
    days: days,
    calls: body.calls,
    rows: rows,
    fetchedAt: new Date().toISOString()
  };
  cachePut_(cache, key, JSON.stringify(out), CLARITY_CACHE_SECONDS);
  return out;
}

// 주소를 견줄 수 있는 꼴로 바꾼다.
// 사람은 브라우저에서 복사한 주소를 붙여넣는다 — 한글이 그대로 보이는 주소다.
// Clarity 는 %EB%AF%B8… 로 준다. 그래서 둘 다 풀어서 견준다.
// http/https · www · 끝 슬래시 · #조각은 같은 페이지로 본다.
function clarityKey_(url) {
  var text = String(url || '').trim().toLowerCase();
  text = text.replace(/^https?:[/][/]/, '').replace(/^www[.]/, '');
  text = text.replace(/#.*$/, '');
  // 끝 슬래시는 **물음표 앞부분에서만** 뗀다.
  // 광고 링크는 '/436/?utm_source=gfa' 꼴로 오는데, 통째로 떼면 슬래시가 남아
  // 파라미터 없는 '/436' 과 다른 페이지로 갈린다.
  var at = text.indexOf('?');
  var head = (at >= 0 ? text.slice(0, at) : text).replace(/[/]+$/, '');
  var out = head + (at >= 0 ? text.slice(at) : '');
  try { out = decodeURIComponent(out); } catch (error) { /* 못 풀면 그대로 */ }
  return out;
}

// 물음표 뒤(utm 같은 파라미터)를 뗀 주소. 사람이 광고 링크를 그대로 붙여넣어도
// 같은 페이지로 찾아 주려면 이 자리가 필요하다.
function clarityPath_(url) {
  return clarityKey_(url).replace(/[?].*$/, '');
}

var CLARITY_PICK_LIMIT = 60;
// 넣은 말이 들어간 페이지를 몇 개까지 돌려줄지. '436' 처럼 짧은 말은 수십 개가 걸린다.
var CLARITY_HIT_LIMIT = 60;

function clarityPages_(payload) {
  var days = Math.min(Math.max(Number(payload.days || 3), 1), CLARITY_MAX_DAYS);
  var all = clarityAll_(days, Boolean(payload.refresh));
  return {
    ok: true, source: 'clarity', projectId: all.projectId, days: all.days,
    calls: all.calls, total: all.rows.length,
    pages: all.rows.slice(0, CLARITY_PICK_LIMIT),
    fetchedAt: all.fetchedAt
  };
}

// 링크 하나를 넣으면 그 페이지의 스크롤 깊이 · 세션을 돌려준다.
// 딱 맞는 줄이 없으면 (주소에 붙은 파라미터가 다를 때가 많다) 비슷한 줄을 후보로 준다.
function clarityPage_(payload) {
  var wanted = clarityKey_(payload.url);
  if (!wanted) throw new Error('페이지 링크를 넣어 주세요.');
  var days = Math.min(Math.max(Number(payload.days || 3), 1), CLARITY_MAX_DAYS);
  var all = clarityAll_(days, Boolean(payload.refresh));

  var wantedPath = clarityPath_(payload.url);
  var exact = null;
  var samePath = [];
  var hits = [];
  all.rows.forEach(function (row) {
    var key = clarityKey_(row.url);
    // 넣은 말이 주소 어디에든 들어가면 걸린다. 주소를 통째로 붙여넣어도 되고
    // '플렌더-max' 나 '436' 처럼 한 토막만 넣어도 된다.
    if (key.indexOf(wanted) >= 0) hits.push(row);
    if (key === wanted) { if (!exact) exact = row; return; }
    // 파라미터만 다른 주소 (광고 링크에 utm 이 붙어 온 경우)
    if (key.replace(/[?].*$/, '') === wantedPath) samePath.push(row);
  });

  var page = exact;
  var how = 'exact';
  if (!page && samePath.length) {
    // 파라미터만 다른 줄이 여럿이면 합쳐서 한 페이지로 본다
    var sessions = 0;
    var sum = 0;
    var weight = 0;
    samePath.forEach(function (row) {
      sessions += row.sessions;
      if (row.scroll !== null) { sum += row.scroll * (row.sessions || 1); weight += row.sessions || 1; }
    });
    page = {
      url: samePath[0].url, sessions: sessions,
      scroll: weight ? Math.round((sum / weight) * 100) / 100 : null
    };
    how = 'path';
  }

  return {
    ok: true, source: 'clarity', projectId: all.projectId, days: all.days,
    calls: all.calls, total: all.rows.length,
    matched: page ? how : (hits.length ? 'some' : 'none'),
    page: page || null,
    hits: hits.sort(function (a, b) { return b.sessions - a.sessions; }).slice(0, CLARITY_HIT_LIMIT),
    hitCount: hits.length,
    fetchedAt: all.fetchedAt
  };
}

// Clarity 연결 확인 — 시트 UTM 메뉴에서 부른다.
// 응답 모양(지표 이름 · 칸 이름)이 문서와 달라질 수 있어, 받은 원문을 그대로 보여 준다.
function checkClarity() {
  var message;
  try {
    var body = clarityReport_({ days: 1, dimensions: [], refresh: true });
    var names = (body.metrics || []).map(function (one) { return one.metricName || '(이름 없음)'; });
    message = '연결됐습니다.' + '\n\n지표 ' + names.length + '개: ' + names.join(', ')
      + '\n\n오늘 부른 횟수: ' + body.calls.used + '/' + body.calls.limit
      + '\n\n[응답 원문 앞부분]\n' + JSON.stringify(body.metrics).slice(0, 1200);
  } catch (error) {
    message = '연결하지 못했습니다.' + '\n\n' + (error && error.message ? error.message : error);
  }
  Logger.log(message);
  try { SpreadsheetApp.getUi().alert(message); } catch (ignore) { /* 로그로만 */ }
  return message;
}

// 적재된 광고계정 목록. 다른 매체의 계정 고르기와 같은 모양으로 답한다.
function naverAccounts_() {
  var sheet = naverSheet_();
  var lastRow = sheet.getLastRow();
  if (lastRow < 2) return [];
  var seen = {};
  var out = [];
  sheet.getRange(2, 2, lastRow - 1, 2).getValues().forEach(function (line) {
    var id = String(line[0]).trim();
    if (!id || seen[id]) return;
    seen[id] = true;
    out.push({ id: id, accountId: id, name: String(line[1]).trim() || id, currency: 'KRW', disabled: false });
  });
  return out;
}

// ── 시트 표 읽기 (여러 화면이 함께 쓴다) ────────────────────────────
// 사람이 손으로 짠 시트는 달마다 줄이 늘고 준다. 그래서 줄 · 열 번호로 잡지 않고
// 머리글 낱말로 찾아 표 하나를 { columns, groups, rows, total } 로 읽는다.
// 지금은 KOL 라이브 · 프로모션 캘린더가 쓴다.
// (월별 예산도 이 길로 시트를 읽었으나, 화면 안에서 짜는 형태로 바뀌어 떼어 냈다)
function budgetText_(value) {
  if (value instanceof Date) return Utilities.formatDate(value, 'Asia/Seoul', 'M/d');
  return String(value === null || value === undefined ? '' : value).trim();
}

// 숫자 칸. '-' 와 빈 칸은 **값이 없는 것**으로 둔다 (0 과 다르다 — 0 은 '안 쓴다'고 적어 둔 것이다).
function budgetNumber_(value) {
  if (typeof value === 'number') return value;
  var text = budgetText_(value).replace(/[,\s\u20a9원]/g, '');
  if (!text || text === '-') return null;
  if (/^-?\d+(\.\d+)?%$/.test(text)) return Number(text.slice(0, -1)) / 100;
  return /^-?\d+(\.\d+)?$/.test(text) ? Number(text) : null;
}

function budgetFirst_(line) {
  for (var c = 0; c < line.length; c += 1) {
    if (budgetText_(line[c])) return c;
  }
  return -1;
}

function budgetFindRow_(grid, from, test) {
  for (var r = Math.max(from, 0); r < grid.length; r += 1) {
    if (test(grid[r] || [], r)) return r;
  }
  return -1;
}

// 머리글 줄 위에 얹혀 있는 묶음 이름(플랜 · Actial · 세일즈팀 · 마케팅팀 FU).
// 병합된 칸이라 첫 칸에만 값이 있다. 오른쪽으로 이어 붙인다.
function budgetGroups_(line, first, count) {
  var out = [];
  var now = '';
  for (var i = 0; i < count; i += 1) {
    var found = budgetText_((line || [])[first + i]);
    if (found) now = found;
    out.push(now);
  }
  return out;
}

// 머리글 한 줄 아래로 표를 읽는다. 값이 있는 칸까지가 열이고,
// 빈 줄이 두 번 이어지거나 다음 덩어리 머리가 나오면 끝이다.
// (빈 줄 하나로 끊지 않는 이유: 프로모션 표에는 '-' 만 적힌 빈 줄이 종합 앞에 끼어 있다)
function budgetTable_(grid, headRow) {
  var head = grid[headRow] || [];
  var first = budgetFirst_(head);
  if (first < 0) return null;

  var columns = [];
  for (var c = first; c < head.length; c += 1) {
    var name = budgetText_(head[c]);
    if (!name) break;
    columns.push(name);
  }
  // 묶음 이름은 **두 군데 이상**에 적혀 있을 때만 묶음으로 본다.
  // 한 군데만 있으면 그건 덩어리 제목이다 ('상세) SKU별 …' 처럼).
  var above = grid[headRow - 1] || [];
  var marks = 0;
  for (var m = first; m < first + columns.length; m += 1) {
    if (budgetText_(above[m])) marks += 1;
  }
  var groups = marks >= 2 ? budgetGroups_(above, first, columns.length) : null;
  if (groups) groups[0] = '';   // 첫 칸은 이름 칸이다 (SKU · 구분)

  var rows = [];
  var total = null;
  var blanks = 0;
  for (var r = headRow + 1; r < grid.length; r += 1) {
    var line = grid[r] || [];
    var label = budgetText_(line[first]);
    if (/^[(*]/.test(label) || label.indexOf('상세)') === 0) break;   // 다음 덩어리

    var cells = [];
    var any = false;
    for (var k = 0; k < columns.length; k += 1) {
      var raw = line[first + k];
      var number = budgetNumber_(raw);
      var text = budgetText_(raw);
      cells.push(number === null ? text : number);
      if (text && text !== '-') any = true;
    }
    if (!any) {
      blanks += 1;
      if (blanks >= 2 && (rows.length || total)) break;
      continue;
    }
    var words = 0;
    var numbers = 0;
    cells.forEach(function (one) {
      if (typeof one === 'number') numbers += 1;
      else if (one !== '' && one !== '-') words += 1;
    });
    if (!numbers && words >= 3 && (rows.length || total)) break;   // 다음 표의 머리글
    blanks = 0;
    if (/^(종합|합계|총합|소계|total|전체[^]*total)$/i.test(label)) { total = cells; continue; }
    rows.push(cells);
  }

  return { columns: columns, groups: groups, rows: rows, total: total };
}

// ── 월별 예산 (화면 안에서 짠다) ───────────────────────────────────
// 예전에는 사람이 짜 둔 '퍼포먼스 마스터 시트' 를 읽어 그림으로만 보여 줬다. 그래서
// 고칠 일은 늘 시트에서 하고, 시트 모양이 조금만 바뀌어도 화면이 못 읽었다.
// 이제는 **화면에서 짜고 여기에 담는다.** 시트는 담아 두는 곳일 뿐이라 모양을 지킨다.
//
// 한 달이 한 줄이다. 값은 칸 하나에 JSON 으로 둔다 (칸이 늘어도 시트를 안 고치게).
//   총예산   그 달에 받은 퍼포먼스 예산 (사람이 맨 위에 적는다)
//   내용     SKU 배정 · 행사 줄 — 화면이 짜는 것 전부
//   사용액   매체별 성과에서 긁어 온 실제 광고비 (화면이 계정을 차례로 불러 모아 보낸다)
//
// 사용액을 여기에 함께 담는 까닭: 매체를 다 부르면 몇 분이 걸린다. 한 사람이 한 번 받아
// 두면 나머지 사람은 그 값을 그냥 본다. '언제 받은 값' 인지도 같이 적어 둔다.
var MONTH_BUDGET_SHEET_NAME = '월별예산';
var MONTH_BUDGET_HEADERS = ['월', '총예산', '내용(JSON)', '사용액(JSON)', '수정자', '수정시각'];

function monthBudgetSheet_(book) {
  book = book || SpreadsheetApp.openById(SHEET_ID);
  var sheet = book.getSheetByName(MONTH_BUDGET_SHEET_NAME);
  if (!sheet) {
    sheet = book.insertSheet(MONTH_BUDGET_SHEET_NAME, book.getNumSheets());
    sheet.getRange(1, 1, 1, MONTH_BUDGET_HEADERS.length)
      .setValues([MONTH_BUDGET_HEADERS]).setFontWeight('bold');
    sheet.setFrozenRows(1);
    // 월 칸은 글자로 둔다. 그냥 두면 시트가 '2026-09' 를 날짜로 바꿔 버려,
    // 시간대가 어긋나는 순간 앞 달로 읽히는 일이 생긴다.
    sheet.getRange('A:A').setNumberFormat('@');
    sheet.setColumnWidth(1, 90);
    sheet.setColumnWidth(2, 120);
    sheet.setColumnWidth(3, 520);
    sheet.setColumnWidth(4, 320);
  }
  return sheet;
}

// 월 칸은 시트가 날짜로 바꿔 둘 수도 있다. 늘 YYYY-MM 으로 읽는다.
function monthBudgetKey_(value) {
  if (value instanceof Date) return Utilities.formatDate(value, 'Asia/Seoul', 'yyyy-MM');
  return String(value || '').trim().slice(0, 7);
}

function monthBudgetParse_(text, fallback) {
  try {
    var found = JSON.parse(String(text || 'null'));
    return found && typeof found === 'object' ? found : fallback;
  } catch (error) {
    return fallback;
  }
}

/* ── 사람이 읽는 거울 (월별 예산 시트) ─────────────────────────────────
   '월별예산' 탭은 앱이 읽는 자리라 한 달이 한 줄이고, 내용은 JSON 한 칸에 들어 있다.
   시트를 열어도 사람은 못 읽는다. 그래서 저장할 때마다 그 판을 **펴서** 옮겨 적는다.

   옮겨 적는 곳은 적재 시트가 아니라 **따로 만든 월별 예산 문서**다.
   앱의 적재 시트를 열지 않아도 되게 갈라 두었다.
   주소가 바뀌면 스크립트 속성 BUDGET_TABLE_SHEET_ID 에 새 주소(또는 ID)만 넣으면 된다.

   **탭 하나에 달을 쌓는다.** 예전에는 달마다 탭을 따로 만들었는데, 그러면 달이 늘수록
   탭이 늘고 여러 달을 한눈에 견주거나 피벗을 돌릴 수가 없다. 년 · 월 칸이 있으니
   한 판에 쌓아 두고 거르는 편이 낫다 — 다음 달이 생기면 아래에 이어 붙고,
   지난달 줄은 그 자리에 그대로 남는다.
   (예전에 만들어 둔 달별 탭은 **건드리지 않는다.** 지우지도 않고 더 만들지도 않는다)

   읽기 전용 거울이다 — 앱은 이 문서를 **절대 읽지 않는다.**
   여기서 고쳐도 앱에는 안 돌아가고, 다음 저장 때 덮인다.
   (두 곳에서 같은 값을 고칠 수 있게 두면 어느 쪽이 맞는지 아무도 모르게 된다.
    시트에서 고친 것을 앱으로 되돌리려면 어느 쪽이 이기는지부터 정해야 한다.)             */
var MONTH_TABLE_BOOK_ID = '1rWiV6YKrfB3MNvM7Kv7Alm3hmCquknpBOBeT-rxi2U8';
/* 탭 이름이 그 달이지만 **년 · 월 칸을 따로 둔다** — 탭을 여럿 모아 놓고 거르거나
   피벗을 돌릴 때 탭 이름은 값이 아니라서 쓸 수가 없다. 숫자로 넣는다 (2026 · 9). */
var MONTH_TABLE_HEADERS = ['년', '월', '구분', '카테고리', '상세 SKU', '판매채널 · 항목',
  '유형', '라이브일정', '광고시작', '광고종료', '목표수량', '목표 CPS',
  '브랜드검색비', '사용예정', '실사용비', '잔여비', '진행광고매체', '수정시각'];
// 돈 · 개수 칸 (위 차례에서 1부터 센다). 이 칸만 천 단위로 끊어 준다.
// 년 · 월은 여기 없다 — 끊어 주면 2026 이 '2,026' 으로 보인다.
var MONTH_TABLE_NUMS = [11, 12, 13, 14, 15, 16];
// 달을 쌓아 두는 탭. 없으면 맨 앞에 만든다 (늘 여는 탭이라 앞에 있어야 찾기 쉽다).
var MONTH_TABLE_TAB = '전체';

function monthTableBookId_() {
  var found = cleanToken_(PropertiesService.getScriptProperties().getProperty('BUDGET_TABLE_SHEET_ID'));
  var picked = found || MONTH_TABLE_BOOK_ID;
  var inside = String(picked).match(/\/d\/([a-zA-Z0-9_-]{20,})/);
  return inside ? inside[1] : picked;
}

function monthTableUrl_() {
  return 'https://docs.google.com/spreadsheets/d/' + monthTableBookId_() + '/edit';
}

/* 쌓아 두는 탭. 없으면 맨 앞에 만든다. */
function budgetTableSheet_(book) {
  var sheet = book.getSheetByName(MONTH_TABLE_TAB);
  if (sheet) return { sheet: sheet, made: false };
  return { sheet: book.insertSheet(MONTH_TABLE_TAB, 0), made: true };
}

// 쌓여 있는 줄에서 그 줄이 어느 달인지 읽는다 (년 · 월 칸이 곧 열쇠다).
function budgetTableMonth_(line) {
  var year = Number(line[0]) || 0;
  var mon = Number(line[1]) || 0;
  if (!year || mon < 1 || mon > 12) return '';
  return year + '-' + ('0' + mon).slice(-2);
}

// 판 하나를 사람이 읽는 줄로 편다. 고정비를 먼저, 프로모션을 뒤에 둔다 (화면 차례와 같다).
function budgetTableRows_(month, plan, stamp) {
  var out = [];
  // '2026-09' → 2026 · 9. 숫자로 넣어야 거르기 · 피벗에서 그대로 쓴다.
  var year = Number(String(month).slice(0, 4)) || '';
  var mon = Number(String(month).slice(5, 7)) || '';
  var catOf = {};
  ((plan && plan.skus) || []).forEach(function (one) {
    catOf[String(one.name || '')] = String(one.category || '');
  });

  // 고정비 · 프로젝트비용(12/16) 은 같은 모양이다 — 구분 칸 이름만 다르다
  [['fixed', '고정비'], ['project', '프로젝트비용']].forEach(function (kind) {
    ((plan && plan[kind[0]]) || []).forEach(function (one) {
      var want = Number(one.plan) || 0;
      var used = Number(one.used) || 0;
      out.push([year, mon, kind[1], String(one.category || ''),
        String(one.sku || '') || '공통', String(one.item || ''),
        '', '', '', '', '', '', '',
        want, used, want - used, '', stamp]);
    });
  });

  ((plan && plan.rows) || []).forEach(function (one) {
    var goal = Number(one.goal) || 0;
    var cps = Number(one.cps) || 0;
    /* 광고비는 목표수량 × 목표 CPS. 그 줄에 금액을 직접 적어 두었으면 그것이 이긴다
       (정액 상품 · 협찬비처럼 수량으로 안 떨어지는 줄이 있다). 화면과 같은 셈이다.
       브랜드검색비는 더하지 않는다 — 고정비의 '브랜드검색' 에 이미 들어 있다.        */
    var want = (Number(one.cost) || 0) > 0 ? Number(one.cost) : goal * cps;
    var used = Number(one.used) || 0;
    out.push([year, mon, String(one.group || '') || '(구분 없음)',
      catOf[String(one.sku || '')] || '', String(one.sku || ''),
      String(one.channel || ''), String(one.kind || ''), String(one.live || ''),
      String(one.since || ''), String(one.until || ''),
      goal || '', cps || '', Number(one.brand) || '',
      want, used, want - used,
      ((one.media || []).join(' · ')), stamp]);
  });
  return out;
}

/* 쌓아 두는 탭을 그린다. 머리글 그대로 (년 · 월까지) 넣는다.
   **우리가 쓰는 칸만** 지운다 — 오른쪽에 사람이 적어 둔 메모가 있으면 살려 둔다. */
function budgetTableDraw_(sheet, rows) {
  var head = MONTH_TABLE_HEADERS;
  var grid = rows;
  var width = head.length;

  if (sheet.getMaxColumns() < width) {
    sheet.insertColumnsAfter(sheet.getMaxColumns(), width - sheet.getMaxColumns());
  }
  var need = grid.length + 1;
  if (sheet.getMaxRows() < need) sheet.insertRowsAfter(sheet.getMaxRows(), need - sheet.getMaxRows());

  /* **쓰던 만큼만 지운다.** getMaxRows() 는 손 안 댄 탭도 1000줄이라, 그만큼을
     지우는 것이 탭마다 한 번씩 그대로 기다리는 시간이 됐다. */
  var used = Math.max(sheet.getLastRow(), grid.length + 1);
  sheet.getRange(1, 1, used, width).clearContent();
  sheet.getRange(1, 1, 1, width).setValues([head]).setFontWeight('bold');
  if (grid.length) sheet.getRange(2, 1, grid.length, width).setValues(grid);
  sheet.setFrozenRows(1);
  /* 돈 · 개수 칸은 붙어 있다. 한 칸씩 여섯 번 부르던 것을 한 번에 건다
     (서식 걸기는 부를 때마다 시트를 한 번 다녀오는 일이다). */
  var from = MONTH_TABLE_NUMS[0];
  var span = MONTH_TABLE_NUMS[MONTH_TABLE_NUMS.length - 1] - from + 1;
  sheet.getRange(2, from, Math.max(grid.length, 1), span).setNumberFormat('#,##0');
  return grid.length;
}

/* 월별예산 탭을 거울 문서의 **탭 하나**에 쌓는다.
   onlyMonth 를 주면 그 달 줄만 새로 펴고, 나머지 달은 **시트에 있던 줄을 그대로** 옮겨 적는다.
   저장은 늘 한 달만 고치므로 나머지 달을 다시 펼 이유가 없다 — 그게 저장이 느린 까닭이었다.
   안 주면 보낸 달을 모두 다시 편다 (아침 자동 올리기 · [지금 한 번 올리기] 가 그 길로 온다).

   줄은 년 · 월 오름차순으로 놓는다. 그래서 다음 달이 생기면 맨 아래에 이어 붙고,
   지난달 줄은 있던 자리에 그대로 남는다.

   앱에서 지운 달은 여기서 지워지지 않는다 — 보낸 목록에 없으면 '이번에 안 고친 달' 로 보고
   시트에 있던 줄을 살려 둔다. 지나간 달을 기록으로 남겨 두는 것이 이 문서의 쓸모라서다. */
function budgetTableSync_(lines, onlyMonth) {
  var want = monthBudgetKey_(onlyMonth || '');
  var book = SpreadsheetApp.openById(monthTableBookId_());
  var found = budgetTableSheet_(book);
  var sheet = found.sheet;
  var width = MONTH_TABLE_HEADERS.length;

  // ① 이번에 새로 펼 달
  var fresh = {};
  lines.forEach(function (line) {
    var month = monthBudgetKey_(line[0]);
    if (!month) return;
    if (want && month !== want) return;
    var plan = monthBudgetParse_(line[2], null);
    if (!plan) return;
    var when = line[5] instanceof Date
      ? Utilities.formatDate(line[5], 'Asia/Seoul', 'yyyy-MM-dd HH:mm') : String(line[5] || '');
    fresh[month] = budgetTableRows_(month, plan, when);
  });

  // ② 시트에 쌓여 있던 줄 — 이번에 새로 펴는 달이 아니면 그대로 살린다
  var kept = {};
  var last = sheet.getLastRow();
  if (last > 1) {
    sheet.getRange(2, 1, last - 1, width).getValues().forEach(function (line) {
      var month = budgetTableMonth_(line);
      if (!month || fresh[month]) return;   // 달을 못 읽는 줄은 버린다 (빈 줄 · 메모 같은 것)
      if (!kept[month]) kept[month] = [];
      kept[month].push(line);
    });
  }

  // ③ 달 오름차순으로 이어 붙인다
  var months = [];
  Object.keys(fresh).forEach(function (month) { months.push(month); });
  Object.keys(kept).forEach(function (month) { if (!fresh[month]) months.push(month); });
  months.sort();

  var grid = [];
  months.forEach(function (month) {
    (fresh[month] || kept[month] || []).forEach(function (line) { grid.push(line); });
  });

  var total = budgetTableDraw_(sheet, grid);
  return { rows: total, tabs: 1, months: months.length,
    made: found.made ? [MONTH_TABLE_TAB] : [], url: monthTableUrl_() };
}

function monthBudgetRow_(line) {
  return {
    month: monthBudgetKey_(line[0]),
    total: Number(line[1] || 0),
    plan: monthBudgetParse_(line[2], { skus: [], rows: [] }),
    spend: monthBudgetParse_(line[3], null),
    updatedBy: String(line[4] || ''),
    updatedAt: line[5] instanceof Date ? line[5].toISOString() : String(line[5] || '')
  };
}

/* ── 행사별 결과에 올린 파일 (팀이 같이 본다) ──────────────────────────
   전매체 검색에서 내려받은 파일을 화면에 붙이면 그 브라우저에만 담겼다.
   그래서 붙인 사람 PC 가 아니면 아무것도 안 보였다 — 적은 값(판매수 · 매출 ·
   사전알림)은 시트에 담겨 잘 보이는데 파일만 그랬다.

   그래서 여기에 담는다. 한 칸에 5만 자까지 들어가므로 파일을 **조각내어** 여러 줄에
   나눠 적고, 읽을 때 도로 잇는다 (캐시를 나눠 담는 cachePut_ 과 같은 방법이다).

   달마다 따로 담는다 — 파일은 그 달 행사의 것이라, 달을 바꾸면 그 달 파일이 보여야 한다.
   프로모션명이 비어 있으면 **공용 파일**이다 (여러 행사에 걸쳐 쓴다).

   **화면이 가진 목록 그대로 그 달을 맞춘다.** 파일은 한 사람이 붙였다 뺐다 하는 값이라,
   마지막에 저장한 사람이 이긴다 (판매수 · 매출처럼 줄마다 임자가 다른 값이 아니다). */
var EVENT_FILE_SHEET_NAME = '행사별파일';
var EVENT_FILE_HEADERS = ['달', '프로모션명', '파일명', '조각', '내용', '수정자', '수정시각'];
var EVENT_FILE_CHUNK = 45000;    // 한 칸 5만 자 — 여유를 둔다
var EVENT_FILE_MAX = 60;         // 한 달에 담을 조각 수 (≒ 2.7MB)

function eventFileSheet_(book) {
  book = book || SpreadsheetApp.openById(SHEET_ID);
  var sheet = book.getSheetByName(EVENT_FILE_SHEET_NAME);
  if (!sheet) {
    sheet = book.insertSheet(EVENT_FILE_SHEET_NAME, book.getNumSheets());
    sheet.getRange(1, 1, 1, EVENT_FILE_HEADERS.length)
      .setValues([EVENT_FILE_HEADERS]).setFontWeight('bold');
    sheet.setFrozenRows(1);
    // 달 칸은 글자로 둔다 (시트가 '2026-09' 를 날짜로 바꾸면 앞 달로 읽힐 수 있다)
    sheet.getRange('A:A').setNumberFormat('@');
    sheet.setColumnWidth(1, 90);
    sheet.setColumnWidth(2, 220);
    sheet.setColumnWidth(3, 260);
    sheet.setColumnWidth(5, 420);
  }
  return sheet;
}

/* 그 달 파일을 돌려준다. 조각을 차례대로 이어 붙여 한 덩이로 만든다.
   조각이 하나라도 깨져 있으면 그 파일만 건너뛴다 — 반쪽짜리를 주면 받는 쪽이
   그것으로 숫자를 세게 된다 (없는 것만 못하다). */
function eventFilesGet_(payload) {
  var month = monthBudgetKey_((payload && payload.month) || '');
  if (!month) throw new Error('달이 비어 있습니다.');

  var sheet = eventFileSheet_();
  var last = sheet.getLastRow();
  var out = { ok: true, month: month, files: [], byChannel: {}, note: '' };
  if (last < 2) return out;

  var grid = sheet.getRange(2, 1, last - 1, EVENT_FILE_HEADERS.length).getValues();
  var packs = {};      // 프로모션|파일명 → { promo, name, parts: [], at }
  var order = [];
  grid.forEach(function (line) {
    if (monthBudgetKey_(line[0]) !== month) return;
    var promo = String(line[1] || '').trim();
    var name = String(line[2] || '').trim();
    if (!name) return;
    var key = promo + '|' + name;
    if (!packs[key]) {
      packs[key] = { promo: promo, name: name, parts: [], at: line[6] };
      order.push(key);
    }
    packs[key].parts[Number(line[3]) || 0] = String(line[4] === null || line[4] === undefined ? '' : line[4]);
  });

  var broken = [];
  order.forEach(function (key) {
    var one = packs[key];
    var text = '';
    var ok = true;
    for (var i = 0; i < one.parts.length; i++) {
      if (one.parts[i] === undefined) { ok = false; break; }   // 조각이 빠졌다
      text += one.parts[i];
    }
    var body = ok ? monthBudgetParse_(text, null) : null;
    if (!body) { broken.push(one.name); return; }
    var got = { name: one.name, body: body };
    if (one.promo) {
      if (!out.byChannel[one.promo]) out.byChannel[one.promo] = [];
      out.byChannel[one.promo].push(got);
    } else {
      out.files.push(got);
    }
  });
  if (broken.length) out.note = '조각이 깨져 읽지 못한 파일: ' + broken.join(' · ');
  out.fetchedAt = new Date().toISOString();
  return out;
}

/* 화면이 가진 목록 그대로 그 달을 맞춘다 (빈 목록이면 그 달 파일을 다 지운다 —
   '지우기' 가 그 길로 온다). 다른 달은 건드리지 않는다. */
function eventFilesPut_(payload) {
  var month = monthBudgetKey_((payload && payload.month) || '');
  if (!month) throw new Error('달이 비어 있습니다.');
  var files = (payload && payload.files) || [];
  var who = String((payload && payload.by) || '');

  // 먼저 조각으로 쪼개 본다. 너무 크면 **시트를 건드리기 전에** 멈춘다.
  var lines = [];
  var now = new Date();
  files.forEach(function (one) {
    var name = String((one && one.name) || '').trim();
    if (!name || !one.body) return;
    var promo = String((one && one.promo) || '').trim();
    var text = JSON.stringify(one.body);
    var count = Math.ceil(text.length / EVENT_FILE_CHUNK) || 1;
    for (var i = 0; i < count; i++) {
      lines.push([month, promo, name, i,
        text.slice(i * EVENT_FILE_CHUNK, (i + 1) * EVENT_FILE_CHUNK), who, now]);
    }
  });
  if (lines.length > EVENT_FILE_MAX) {
    throw new Error('파일이 너무 큽니다 (' + lines.length + '조각 · 한 달에 '
      + EVENT_FILE_MAX + '조각까지). 안 쓰는 파일을 빼고 다시 저장해 주세요.');
  }

  var lock = LockService.getScriptLock();
  lock.waitLock(30000);
  try {
    var sheet = eventFileSheet_();
    var last = sheet.getLastRow();
    if (last > 1) {
      var have = sheet.getRange(2, 1, last - 1, 1).getValues();
      // 아래에서부터 지운다 (줄 번호가 밀리지 않게)
      for (var i = have.length - 1; i >= 0; i--) {
        if (monthBudgetKey_(have[i][0]) === month) sheet.deleteRow(i + 2);
      }
    }
    if (lines.length) {
      sheet.getRange(sheet.getLastRow() + 1, 1, lines.length, EVENT_FILE_HEADERS.length)
        .setValues(lines);
    }
    return { ok: true, month: month, files: files.length, chunks: lines.length,
      savedAt: new Date().toISOString() };
  } finally {
    lock.releaseLock();
  }
}

/* ── 추이 판매채널 (사람이 손으로 넣는다) ─────────────────────────────
   월별 예산의 프로모션 줄 이름('찰스엔터 비밀특가' · 'KOL 라이브')은 **행사 이름**이지
   판매채널이 아니다. 그 행사가 어느 채널에서 도는지는 예산에 적는 칸이 없어 사람만 안다.
   그래서 추이 화면에서 손으로 적고, 그 값을 여기에 담는다.

   브라우저에 두지 않는 까닭: 적은 사람 PC 에서만 보이면 팀이 같이 볼 수가 없다.
   달마다 따로 담는다 — 같은 이름으로 다른 채널을 돌린 달이 있을 수 있어서다.
   (화면은 지난달 값을 미리 채워 보여 준다. 그대로 두면 그 달 값으로 굳는다) */
var TREND_CHANNEL_SHEET_NAME = '추이판매채널';
/* 판매수 · 매출과 사전알림 칸은 **맨 뒤에** 붙인다. 수정자 · 수정시각 사이에 끼워 넣으면
   이미 쌓인 줄이 밀려 엉뚱하게 읽힌다 (단계날짜 · 퍼포먼스일정에서 겪은 것과 같다). */
var TREND_CHANNEL_HEADERS = ['달', '프로모션명', '판매채널', '수정자', '수정시각',
  '총판매수', '총매출', '사전알림', '알림신청수', '알림구매수', '단계별(JSON)',
  '세션수', '신청폼진입', '줄'];

/* '줄' 은 행사별 결과의 **그 줄 번호**다 (월별 예산 프로모션 줄의 id).
   같은 판매채널로 적힌 줄이 여럿일 때(더 플렌더MAX · mini 가 다 카카오) 판매수 ·
   매출을 줄마다 가르려고 둔다 — 판매처에서 센 수는 SKU 마다 다르기 때문이다.

   비어 있으면 **그 판매채널 전체 값**이다 (줄로 가르기 전에 적어 둔 것과,
   판매채널 추이 화면에서 적는 값이 그렇다). 읽는 쪽에서 이렇게 가른다:
     · 줄 번호가 붙은 줄이 하나라도 있으면 그것들만 본다 (빈 줄은 옛 총합이라 버린다)
     · 하나도 없으면 빈 줄을 그 채널 값으로 본다
   이렇게 두지 않으면 옛 총합과 줄별 값이 같이 세어져 두 배가 된다. */

/* 단계(사전 · 당일 · 사후 · 상시)마다 손으로 적은 판매수 · 매출.
   칸을 여덟 개 더 붙이는 대신 한 칸에 JSON 으로 둔다 — 단계가 늘어도 시트를 안 고친다.
     { '사전': { sales: 12, rev: 340000 }, '당일': { … } }
   빈 값은 담지 않는다 (0 과 '아직 안 적었다' 는 다르다). */
function trendPhases_(found) {
  var out = {};
  if (!found || typeof found !== 'object') return out;
  Object.keys(found).forEach(function (name) {
    var one = found[name] || {};
    var sales = trendNum_(one.sales);
    var rev = trendNum_(one.rev);
    var media = trendPhaseMedia_(one.media);
    if (sales === '' && rev === '' && !media.length) return;
    out[String(name)] = { sales: sales, rev: rev, media: media };
  });
  return out;
}

/* 단계마다 손으로 적어 넣은 매체.
   전매체 파일에 안 잡히는 매체가 있다 — 제휴 · 인플루언서 · 오프라인처럼 API 가 없어
   사람이 적을 수밖에 없는 것들이다. 그 광고비를 못 적으면 행사 총광고비가 비고
   CPS · ROAS 가 실제보다 좋아 보인다.

   **적는 칸만 담는다.** 화면이 보낸 것을 통째로 담으면 시트 칸(5만 자)이 금방 차고,
   단계 JSON 하나가 넘치면 그 줄의 판매수 · 매출까지 같이 날아간다. 그래서 칸을 추리고
   이름 길이도 끊는다. 서른 줄이면 손으로 적기에 넉넉하다. */
function trendPhaseMedia_(found) {
  if (!found || !found.length) return [];
  var out = [];
  for (var i = 0; i < found.length && i < 30; i++) {
    var one = found[i] || {};
    var name = String(one.media || '').trim().slice(0, 40);
    if (!name) continue;                       // 이름이 없으면 표에서 가릴 수가 없다
    out.push({
      media: name,
      campaign: String(one.campaign || '').trim().slice(0, 60),
      spend: Number(trendNum_(one.spend)) || 0,
      imp: Number(trendNum_(one.imp)) || 0,
      clk: Number(trendNum_(one.clk)) || 0,
      conv: Number(trendNum_(one.conv)) || 0,
      rev: Number(trendNum_(one.rev)) || 0,
      by: String(one.by || '').slice(0, 60),
      at: String(one.at || '').slice(0, 30)
    });
  }
  return out;
}

// 빈 칸은 '' 로 둔다 — 0 (안 팔렸다) 과 '아직 안 적었다' 는 다르다.
function trendNum_(value) {
  var text = String(value === null || value === undefined ? '' : value).replace(/[,\s\u20a9원]/g, '');
  if (text === '') return '';
  return isNaN(Number(text)) ? '' : Number(text);
}

function trendChannelSheet_(book) {
  book = book || SpreadsheetApp.openById(SHEET_ID);
  var sheet = book.getSheetByName(TREND_CHANNEL_SHEET_NAME);
  if (!sheet) {
    sheet = book.insertSheet(TREND_CHANNEL_SHEET_NAME, book.getNumSheets());
    sheet.getRange(1, 1, 1, TREND_CHANNEL_HEADERS.length)
      .setValues([TREND_CHANNEL_HEADERS]).setFontWeight('bold');
    sheet.setFrozenRows(1);
    // 달 칸은 글자로 둔다 (시트가 '2026-09' 를 날짜로 바꿔 두면 앞 달로 읽힐 수 있다)
    sheet.getRange('A:A').setNumberFormat('@');
    sheet.setColumnWidth(1, 90);
    sheet.setColumnWidth(2, 280);
    sheet.setColumnWidth(3, 160);
    return sheet;
  }
  // 칸이 늘어난 뒤 처음 열렸으면 머리글만 채운다 (쌓여 있던 줄은 그대로 둔다)
  var width = sheet.getLastColumn();
  if (width < TREND_CHANNEL_HEADERS.length) {
    sheet.getRange(1, width + 1, 1, TREND_CHANNEL_HEADERS.length - width)
      .setValues([TREND_CHANNEL_HEADERS.slice(width)]).setFontWeight('bold');
  }
  return sheet;
}

function trendChannelRows_(book) {
  var sheet = trendChannelSheet_(book);
  var last = sheet.getLastRow();
  if (last < 2) return [];
  var out = [];
  sheet.getRange(2, 1, last - 1, TREND_CHANNEL_HEADERS.length).getValues().forEach(function (line) {
    var month = monthBudgetKey_(line[0]);
    var promo = String(line[1] || '').trim();
    if (!month || !promo) return;
    out.push({
      month: month, promo: promo,
      channel: String(line[2] || '').trim(),
      sales: trendNum_(line[5]),        // 총 판매수 (사람이 적는다)
      rev: trendNum_(line[6]),          // 총 매출
      alarm: line[7] === true || String(line[7]).trim().toUpperCase() === 'TRUE',
      ask: trendNum_(line[8]),          // 사전알림 신청수
      buy: trendNum_(line[9]),          // 사전알림 유저 구매수
      phases: trendPhases_(monthBudgetParse_(line[10], null)),  // 단계별로 적은 판매수 · 매출
      /* 사전알림 행사의 앞단 숫자. 매체가 주지 않는 값이라(GA4 · 신청폼) 사람이 적는다.
         신청완료 · 구매수는 위의 알림신청수(ask) · 알림구매수(buy) 를 그대로 쓴다 —
         같은 것을 두 칸에 두면 어느 쪽이 맞는지 알 수 없게 된다. */
      sessions: trendNum_(line[11]),    // 사전알림 페이지 세션수
      formIn: trendNum_(line[12]),      // 신청폼 진입
      rowId: String(line[13] || '').trim()   // 그 줄의 것인가 (비면 판매채널 전체)
    });
  });
  return out;
}

/* 한 칸만 고친다. 빈 값을 보내면 그 줄을 지운다 —
   비워 두는 것과 '지난달 값을 이어받는 것' 은 다르다. 줄이 있으면 '이 달은 비었다' 는 뜻이다.
   (줄을 지우면 화면이 다시 지난달 값을 이어받아 채운다) */
/* 화면은 그 프로모션의 **적은 값 전부**를 한 번에 보낸다 (판매채널 · 총판매수 · 총매출 ·
   사전알림 세 칸). 칸 하나만 받으면 나머지를 읽어 와 다시 써야 하는데, 그 사이에 남이
   고치면 그 값을 덮는다. 통째로 받으면 마지막에 보낸 사람이 이긴다 — 한 줄은 한 사람이
   적는 값이라 그게 맞다. */
function trendChannelPut_(payload) {
  var month = monthBudgetKey_((payload && payload.month) || '');
  var promo = String((payload && payload.promo) || '').trim();
  if (!month) throw new Error('달이 비어 있습니다.');
  if (!promo) throw new Error('프로모션명이 비어 있습니다.');
  var channel = String((payload && payload.channel) || '').trim();
  var who = String((payload && payload.by) || '');
  var sales = trendNum_(payload && payload.sales);
  var rev = trendNum_(payload && payload.rev);
  var alarm = !!(payload && payload.alarm);
  var ask = trendNum_(payload && payload.ask);
  var buy = trendNum_(payload && payload.buy);
  var sessions = trendNum_(payload && payload.sessions);
  var formIn = trendNum_(payload && payload.formIn);
  var rowId = String((payload && payload.rowId) || '').trim();
  var phases = trendPhases_(payload && payload.phases);
  var anyPhase = Object.keys(phases).length > 0;

  var lock = LockService.getScriptLock();
  lock.waitLock(20000);
  try {
    var sheet = trendChannelSheet_();
    var last = sheet.getLastRow();
    var at = 0;
    if (last > 1) {
      /* 자리는 **달 · 프로모션명 · 줄** 셋이 다 같아야 그 줄이다.
         줄을 안 보면 줄별 값이 판매채널 전체 값을 덮어쓴다. */
      var have = sheet.getRange(2, 1, last - 1, TREND_CHANNEL_HEADERS.length).getValues();
      for (var i = 0; i < have.length; i++) {
        if (monthBudgetKey_(have[i][0]) !== month) continue;
        if (String(have[i][1]).trim() !== promo) continue;
        if (String(have[i][13] || '').trim() !== rowId) continue;
        at = i + 2;
        break;
      }
    }
    // 적은 것이 하나도 없으면 줄을 지운다 (그래야 화면이 다시 지난달 값을 이어받는다)
    if (!channel && sales === '' && rev === '' && !alarm && ask === '' && buy === ''
      && sessions === '' && formIn === '' && !anyPhase) {
      if (at) sheet.deleteRow(at);
      budgetStamp_(true);
      return { ok: true, month: month, promo: promo, rowId: rowId, removed: !!at };
    }
    if (!at) at = sheet.getLastRow() + 1;
    sheet.getRange(at, 1, 1, TREND_CHANNEL_HEADERS.length)
      .setValues([[month, promo, channel, who, new Date(), sales, rev, alarm, ask, buy,
        anyPhase ? JSON.stringify(phases) : '', sessions, formIn, rowId]]);
    budgetStamp_(true);            // 담아 둔 추이를 버린다 (다음에 열면 새로 읽는다)
    return { ok: true, month: month, promo: promo, channel: channel, rowId: rowId,
      sales: sales, rev: rev, alarm: alarm, ask: ask, buy: buy, phases: phases,
      sessions: sessions, formIn: formIn,
      savedAt: new Date().toISOString() };
  } finally {
    lock.releaseLock();
  }
}

/* 판매채널별 달 추이.
   월별예산 탭을 **한 번만** 훑어 달 × 판매채널로 모아 준다.
   달마다 budgetGet 을 부르면 달이 늘어난 만큼 요청이 늘고, 이 웹앱은 팀 전체가
   실행 줄 하나를 같이 쓰기 때문에 그만큼 남의 화면이 밀린다. 그래서 한 번에 모은다.

   SKU 가 달라도 **판매채널이 같으면 한 줄로 합친다** — 채널 하나가 행사 하나라서다
   (같은 행사에 더 플렌더mini 와 MAX 를 함께 태우면 예산에는 두 줄로 적힌다).
   합칠 때 광고기간은 **가장 이른 시작 ~ 가장 늦은 종료**로 잡고,
   라이브일정은 적힌 것을 모아 둔다 (줄마다 다를 수 있다).

   매출채널 표(설정 탭 K:L)도 함께 준다 — 화면이 전매체 파일의 광고그룹 이름
   ('[행사]_타겟팅_**매출채널**') 을 판매채널에 붙일 때 쓴다. */
/* 담아 두는 시간. 예산을 고치면 아래 budgetStamp_ 가 번호를 올려 곧바로 새로 읽으므로,
   길게 담아 두어도 옛 숫자를 보는 일이 없다. */
var TREND_CACHE_SECONDS = 1800;   // 30분

/* 담아 둔 것을 버리는 **판 번호**. 열쇠에 이 번호를 넣어 두고, 예산 · 판매채널을 고칠 때
   번호를 올린다 — 번호가 바뀌면 옛 열쇠는 아무도 찾지 않으므로 그 자리에서 새로 읽는다.
   (네이버 적재가 쓰는 naverStamp_ 와 같은 방법이다) */
function budgetStamp_(bump) {
  var store = PropertiesService.getScriptProperties();
  var now = Number(store.getProperty('BUDGET_STAMP') || 0);
  if (bump) {
    now += 1;
    store.setProperty('BUDGET_STAMP', String(now));
  }
  return now;
}

function budgetTrend_(payload) {
  var cache = CacheService.getScriptCache();
  var key = 'budgetTrend|' + budgetStamp_(false);
  if (!(payload && payload.refresh)) {
    var hit = cacheGet_(cache, key);
    if (hit) {
      try {
        var kept = JSON.parse(hit);
        kept.cached = true;
        return kept;
      } catch (error) { /* 깨졌으면 다시 읽는다 */ }
    }
  }

  // 시트는 **한 번만 연다.** 달력 · 추이 판매채널 · 설정이 모두 같은 책이라,
  // 따로 열면 그만큼 고스란히 기다리는 시간이 된다.
  var book = SpreadsheetApp.openById(SHEET_ID);
  var sheet = monthBudgetSheet_(book);
  var last = sheet.getLastRow();
  var months = [];
  var cells = {};        // '달|채널' → 모은 값
  var channels = {};

  if (last > 1) {
    /* 앞 세 칸(월 · 총예산 · 내용)만 읽는다. 뒤의 **사용액(JSON)** 은 여기서 안 쓰는데
       달마다 수십~수백 KB라, 같이 읽으면 읽는 양이 곱절이 된다. */
    sheet.getRange(2, 1, last - 1, 3).getValues().forEach(function (line) {
      var month = monthBudgetKey_(line[0]);
      if (!month) return;
      if (months.indexOf(month) < 0) months.push(month);
      var plan = monthBudgetParse_(line[2], null);
      var rows = (plan && plan.rows) || [];
      if (!rows.length) return;

      rows.forEach(function (row) {
        if (row.off) return;   // 월별 예산에서 「예산 미포함」 을 켠 줄은 안 센다 (12/23)
        var name = String(row.channel || '').trim() || '(판매채널 없음)';
        var key = month + '|' + name;
        if (!cells[key]) {
          cells[key] = { month: month, channel: name, plan: 0, used: 0, goal: 0, rows: 0,
            skus: [], live: [], since: '', until: '' };
          channels[name] = true;
        }
        var one = cells[key];
        var typed = Number(row.cost) || 0;
        one.plan += typed > 0 ? typed : (Number(row.goal) || 0) * (Number(row.cps) || 0);
        one.used += Number(row.used) || 0;
        one.goal += Number(row.goal) || 0;
        one.rows += 1;

        var sku = String(row.sku || '').trim();
        if (sku && one.skus.indexOf(sku) < 0) one.skus.push(sku);
        var live = String(row.live || '').trim();
        if (live && one.live.indexOf(live) < 0) one.live.push(live);

        // 광고기간은 합친 줄 전체를 감싸는 기간으로 잡는다
        var since = String(row.since || '').slice(0, 10);
        var until = String(row.until || '').slice(0, 10);
        if (since && (!one.since || since < one.since)) one.since = since;
        if (until && (!one.until || until > one.until)) one.until = until;
      });
    });
  }

  months.sort();
  var out = [];
  Object.keys(cells).forEach(function (key) { out.push(cells[key]); });

  // 사람이 손으로 적어 둔 판매채널. 못 읽어도 추이는 그대로 보여 준다.
  var manual = [];
  try { manual = trendChannelRows_(book); } catch (error) { manual = []; }

  // 행사채널 → 매출채널 (광고그룹 이름 마지막 토막). 못 읽어도 추이는 그대로 보여 준다.
  var sales = [];
  try {
    var config = book.getSheetByName(CONFIG_SHEET_NAME);
    if (config) sales = configRead_(config, CFG_SALES_COL, 2);
  } catch (error) { sales = []; }

  var result = {
    ok: true,
    months: months,
    channels: Object.keys(channels).sort(),
    cells: out,
    sales: sales,
    manual: manual,
    // 제휴처럼 한글 판매채널이 영문 광고그룹으로 도는 것은 규칙으로 못 붙는다.
    // 실사용비를 받을 때 쓰는 그 표를 그대로 준다 (한 군데서만 고치게).
    channelAds: BUDGET_CHANNEL_ADS.map(function (one) {
      return { channel: one.channel, match: one.match };
    }),
    url: 'https://docs.google.com/spreadsheets/d/' + SHEET_ID + '/edit',
    fetchedAt: new Date().toISOString()
  };

  cachePut_(cache, key, JSON.stringify(result), TREND_CACHE_SECONDS);
  return result;
}

// 고른 달 하나를 준다. 어떤 달이 있는지도 함께 준다 (화면의 달 고르개가 쓴다).
function budgetGet_(payload) {
  var want = monthBudgetKey_((payload && payload.month) || '')
    || Utilities.formatDate(new Date(), 'Asia/Seoul', 'yyyy-MM');
  var sheet = monthBudgetSheet_();
  var last = sheet.getLastRow();
  var months = [];
  var found = null;
  if (last > 1) {
    sheet.getRange(2, 1, last - 1, MONTH_BUDGET_HEADERS.length).getValues().forEach(function (line) {
      var month = monthBudgetKey_(line[0]);
      if (!month) return;
      if (months.indexOf(month) < 0) months.push(month);
      if (month === want && !found) found = monthBudgetRow_(line);
    });
  }
  months.sort();
  return {
    ok: true,
    month: want,
    months: months,
    // 그 달을 아직 안 짰으면 빈 판을 준다 (화면이 바로 적기 시작할 수 있게)
    budget: found || { month: want, total: 0, plan: { skus: [], rows: [] }, spend: null,
      updatedBy: '', updatedAt: '' },
    url: 'https://docs.google.com/spreadsheets/d/' + SHEET_ID + '/edit',
    // 사람이 보는 월별 예산 문서 (달마다 탭 하나). [시트 열기] 가 이쪽으로 간다.
    tableUrl: monthTableUrl_(),
    // 아침 자동 올리기 — 켜져 있나 · 마지막으로 언제 돌았나
    auto: { on: budgetDailyOn_(), hour: BUDGET_DAILY_HOUR, last: budgetDailyLast_() },
    fetchedAt: new Date().toISOString()
  };
}

/* 행사별 결과가 줄에 다는 칸(세팅명 · 미닉스 짝)은 월별 예산 화면이 모른다.
   월별 예산 화면이 예전에 읽어 둔 판으로 저장하면 그 칸이 없는 줄이 와서 지워졌다.
   그래서 **보낸 줄에 그 칸이 아예 없으면** 시트에 있던 값을 살려 둔다.
   지울 때는 행사별 결과가 빈 값('' · null)을 실어 보내므로 여기서 되살아나지 않는다. */
var BUDGET_ROW_KEEP = ['setting', 'minix', 'usedFrom', 'adsNote'];
function budgetKeepRowFields_(plan, before) {
  if (!plan || !before || !plan.rows || !before.rows) return;
  var old = {};
  before.rows.forEach(function (row) { if (row && row.id) old[String(row.id)] = row; });
  plan.rows.forEach(function (row) {
    var was = row && old[String(row.id)];
    if (!was) return;
    BUDGET_ROW_KEEP.forEach(function (key) {
      if (row[key] === undefined && was[key] !== undefined) row[key] = was[key];
    });
  });
}

/* ── 월별 예산 휴지통 (12/7) ──────────────────────────────────────────
   프로모션 줄 [×] 를 잘못 눌러 '카카오 행사' 줄이 사라졌는데, 판을 통째로 덮어 쓰는 저장이라
   무엇이 있었는지 남은 곳이 시트 버전 기록뿐이었다.

   그래서 **저장할 때 시트에 있던 판과 견주어, 빠진 줄을 전부 여기에 한 줄씩 남긴다.**
   [×] 로 지운 것만이 아니라 SKU 빼기 · 옛 탭에서 덮어 쓴 것 · 이 달 지우기까지 —
   어느 길로 빠지든 남는다. 화면의 [휴지통] 이 이 탭을 읽어 [되살리기] 로 다시 넣는다.
   휴지통에 못 적으면 저장도 안 한다 (지운 흔적 없이 사라지는 일이 없게). */
var BUDGET_TRASH_NAME = '월별예산_휴지통';
var BUDGET_TRASH_HEADERS = ['지운 시각', '지운 사람', '월', '종류', '줄 ID', '카테고리', '상세 SKU',
  '행사명 · 항목', '광고기간', '내용(JSON)'];
var BUDGET_TRASH_SHOW = 200;     // 화면에 보여 줄 최근 줄 수 (그 달 것만)

// 시트에 있던 판(before)에는 있는데 새 판(after)에는 없는 줄 → 휴지통 줄
function budgetTrashLines_(month, who, before, after, now) {
  if (!before) return [];
  var catOf = {};
  (before.skus || []).forEach(function (one) { catOf[String(one.name || '')] = String(one.category || ''); });
  var left = {};
  ((after && after.rows) || []).concat((after && after.fixed) || [], (after && after.project) || [])
    .forEach(function (row) {
    if (row && row.id) left[String(row.id)] = true;
  });
  var out = [];
  var push = function (kind, row, name, span) {
    var body = JSON.stringify(row);
    out.push([now, who, month, kind, String(row.id || ''),
      catOf[String(row.sku || '')] || String(row.category || ''), String(row.sku || ''),
      name, span, body.length > 49000 ? body.slice(0, 49000) : body]);
  };
  (before.rows || []).forEach(function (row) {
    if (!row || !row.id || left[String(row.id)]) return;
    var span = row.since || row.until ? String(row.since || '?') + ' ~ ' + String(row.until || '?') : '';
    push('프로모션', row, String(row.event || row.channel || ''), span);
  });
  (before.fixed || []).forEach(function (row) {
    if (!row || !row.id || left[String(row.id)]) return;
    push('고정비', row, String(row.item || ''), '');
  });
  (before.project || []).forEach(function (row) {
    if (!row || !row.id || left[String(row.id)]) return;
    push('프로젝트비용', row, String(row.item || ''), '');
  });
  return out;
}

function budgetTrashSheet_(book) {
  book = book || SpreadsheetApp.openById(SHEET_ID);
  var sheet = book.getSheetByName(BUDGET_TRASH_NAME);
  if (!sheet) {
    sheet = book.insertSheet(BUDGET_TRASH_NAME, book.getNumSheets());
    sheet.getRange(1, 1, 1, BUDGET_TRASH_HEADERS.length).setValues([BUDGET_TRASH_HEADERS]).setFontWeight('bold');
    sheet.setFrozenRows(1);
    sheet.getRange('C:C').setNumberFormat('@');   // 월 칸이 날짜로 바뀌지 않게
    sheet.setColumnWidth(8, 240);
    sheet.setColumnWidth(10, 520);
  }
  return sheet;
}

function budgetTrashWrite_(lines) {
  if (!lines.length) return;
  var sheet = budgetTrashSheet_();
  sheet.getRange(sheet.getLastRow() + 1, 1, lines.length, BUDGET_TRASH_HEADERS.length).setValues(lines);
}

// 그 달 휴지통 — 최근 것부터
function budgetTrashGet_(payload) {
  var month = monthBudgetKey_((payload && payload.month) || '');
  if (!month) throw new Error('달이 비어 있습니다.');
  var sheet = budgetTrashSheet_();
  var last = sheet.getLastRow();
  var items = [];
  if (last > 1) {
    sheet.getRange(2, 1, last - 1, BUDGET_TRASH_HEADERS.length).getValues().forEach(function (line, i) {
      if (monthBudgetKey_(line[2]) !== month) return;
      var row = monthBudgetParse_(line[9], null);
      if (!row) return;
      items.push({
        at: i + 2,
        when: line[0] instanceof Date ? line[0].toISOString() : String(line[0] || ''),
        who: String(line[1] || ''), kind: String(line[3] || ''), id: String(line[4] || ''),
        category: String(line[5] || ''), row: row
      });
    });
  }
  items.reverse();
  return { ok: true, month: month, items: items.slice(0, BUDGET_TRASH_SHOW),
    url: 'https://docs.google.com/spreadsheets/d/' + SHEET_ID + '/edit#gid=' + sheet.getSheetId() };
}

// 한 달의 줄만 고친다. 다른 달은 건드리지 않는다 (달마다 짜는 사람이 다르다).
// spend 를 안 보내면 이미 담아 둔 사용액을 그대로 살려 둔다 — 예산을 고칠 때마다
// 몇 분 걸려 받아 둔 사용액이 지워지면 안 된다.
function budgetPut_(payload) {
  var month = monthBudgetKey_((payload && payload.month) || '');
  if (!month) throw new Error('저장할 달이 비어 있습니다.');
  var who = String((payload && payload.by) || '');

  var lock = LockService.getScriptLock();
  lock.waitLock(20000);
  try {
    var sheet = monthBudgetSheet_();
    var last = sheet.getLastRow();
    var at = 0;
    var kept = null;
    /* 자리를 찾을 때는 **월 칸만** 읽는다. 여섯 칸을 다 읽으면 달마다 수십~수백 KB인
       내용 · 사용액 JSON 을 열두 달치 끌어오게 된다 — 찾는 데는 쓰지도 않는 값이다. */
    if (last > 1) {
      var months = sheet.getRange(2, 1, last - 1, 1).getValues();
      for (var i = 0; i < months.length; i++) {
        if (monthBudgetKey_(months[i][0]) !== month) continue;
        at = i + 2;
        kept = monthBudgetRow_(sheet.getRange(at, 1, 1, MONTH_BUDGET_HEADERS.length).getValues()[0]);
        break;
      }
    }

    var plan = (payload && payload.plan) || (kept ? kept.plan : { skus: [], rows: [] });
    budgetKeepRowFields_(plan, kept && kept.plan);
    var total = payload && payload.total !== undefined && payload.total !== null
      ? Number(payload.total) || 0 : (kept ? kept.total : 0);
    var spend = payload && payload.spend !== undefined ? payload.spend : (kept ? kept.spend : null);

    // 빠지는 줄은 휴지통에 먼저 적는다 — 거기서 실패하면 저장하지 않는다
    budgetTrashWrite_(budgetTrashLines_(month, who, kept && kept.plan, plan, new Date()));

    if (!at) at = sheet.getLastRow() + 1;
    var line = [month, total, JSON.stringify(plan), spend ? JSON.stringify(spend) : '', who, new Date()];
    sheet.getRange(at, 1, 1, MONTH_BUDGET_HEADERS.length).setValues([line]);

    /* 사람이 읽는 거울 탭도 다시 그린다 — **방금 고친 달 하나만.**
       시트를 다시 읽지 않고 방금 쓴 줄을 그대로 넘긴다 (막 쓴 값이라 같은 값이다).
       거울이 안 되더라도 저장은 성공이다 — 앱이 읽는 자리는 위의 '월별예산' 탭이고,
       거울은 시트를 열어 보는 사람을 위한 것이라서다. */
    var tableNote = '';
    var table = { rows: 0, tabs: 0, months: 0, made: [], url: monthTableUrl_() };
    try {
      table = budgetTableSync_([line], month);
    } catch (error) {
      tableNote = String((error && error.message) || error);
    }

    budgetStamp_(true);            // 예산이 바뀌었으니 담아 둔 추이를 버린다
    return { ok: true, month: month, savedAt: new Date().toISOString(),
      tableRows: table.rows, tableTabs: table.tabs, tableMonths: table.months,
      tableMade: table.made, tableUrl: table.url, tableNote: tableNote };
  } finally {
    lock.releaseLock();
  }
}
/* ── 아침마다 저절로 올리기 (시간 트리거) ──────────────────────────────
   사람이 [구글시트 받기] 를 누르는 것과 **같은 일**을 서버가 혼자 한다 —
   이 달 실사용비를 매체에서 받아 채우고, 적재 시트에 담고, 월별 예산 문서를 다시 그린다.

   켜는 법: 시트 메뉴 UTM → '월별 예산 · 아침 자동 올리기 켜기'.
   (트리거는 **켠 사람의 권한**으로 돈다. 그 사람이 월별 예산 문서에 편집 권한이 있어야 한다)

   화면에서 하던 '어느 줄에 넣을지 고르는 규칙' 을 여기로 옮겨 왔다. 같은 규칙이 두 곳에
   있으면 언젠가 갈라지므로, 고칠 때는 app.js 의 fixedPull 과 **함께** 고쳐야 한다.
   화면 쪽을 없애지 않은 까닭: 사람이 아무 때나 눌러 지금 값을 보고 싶어 하기 때문이다.   */
var BUDGET_DAILY_FN = 'budgetDailyRun';
var BUDGET_DAILY_HOUR = 11;                 // 한국 시간 오전 11시
var BUDGET_DAILY_MARK = 'BUDGET_DAILY_LAST';
var BUDGET_DAILY_ON = 'BUDGET_DAILY_ON';

// 화면(app.js) 의 SKU_TREE 와 같아야 한다
var BUDGET_SKU_TREE = [
  ['더 플렌더', ['더 플렌더mini', '더 플렌더MAX', '더 플렌더PRO']],
  ['생활가전', ['더 에어드라이', '더 시프트']]
];

// 제품 이름은 곳마다 조금씩 다르게 적힌다 — '더 플렌더MAX' 와 '더 플렌더(MAX)'.
// 띄어쓰기 · 괄호 · 대소문자를 지워 같은 열쇠로 만든다.
function budgetNameKey_(name) {
  return String(name || '').toLowerCase().replace(/[\s()_·\-.]/g, '');
}

/* 캠페인에서 발라낸 제품 이름이 갈 자리를 정한다.
     상세 SKU 와 같으면 그 줄로, 카테고리와 같으면 그 카테고리의 **공통** 줄로.
   둘 다 아니면 null — 못 붙였다고 남기고 사람이 손으로 옮긴다. */
function budgetSpotOf_(product) {
  var want = budgetNameKey_(product);
  if (!want) return null;
  var found = null;
  BUDGET_SKU_TREE.forEach(function (pair) {
    if (found) return;
    pair[1].forEach(function (sku) {
      if (!found && budgetNameKey_(sku) === want) found = { category: pair[0], sku: sku };
    });
  });
  if (found) return found;
  BUDGET_SKU_TREE.forEach(function (pair) {
    if (!found && budgetNameKey_(pair[0]) === want) found = { category: pair[0], sku: '' };
  });
  return found;
}

function budgetUid_() {
  return 'a' + Utilities.getUuid().replace(/-/g, '').slice(0, 10);
}

// 받아 온 광고비를 판에 채운다. 화면의 fixedPull 과 같은 규칙이다.
function budgetFillSpend_(plan, body) {
  var note = { filled: 0, made: 0, missed: [], channels: [], many: [], none: [] };
  if (!plan.fixed) plan.fixed = [];
  if (!plan.rows) plan.rows = [];

  // 고정비 — 항목 × 카테고리 × 상세SKU 한 칸에 모아 넣는다
  var found = {};
  (body.rows || []).forEach(function (row) {
    var spot = budgetSpotOf_(row.product);
    if (!spot) { note.missed.push(row.campaign); return; }
    var key = row.item + '|' + spot.category + '|' + spot.sku;
    // salesAmt 는 부가세 별도다 — 그대로 쓴다 (공급가 기준)
    found[key] = (found[key] || 0) + Math.round(row.spend);
  });
  plan.fixedAt = { at: new Date().toISOString(), gfa: body.gfaLoadedAt || '' };

  Object.keys(found).forEach(function (key) {
    var parts = key.split('|');
    var line = null;
    plan.fixed.forEach(function (one) {
      if (line) return;
      if (String(one.item) === parts[0] && String(one.category || '') === parts[1]
        && String(one.sku || '') === parts[2]) line = one;
    });
    if (!line) {
      line = { id: budgetUid_(), category: parts[1], sku: parts[2], item: parts[0], plan: 0, used: 0 };
      plan.fixed.push(line);
      note.made += 1;
    }
    line.used = found[key];
    note.filled += 1;
  });

  /* 판매채널 — 규칙에 걸린 줄의 실사용비를 채운다.
     같은 판매채널 줄이 여럿이면 **건드리지 않는다.** 어느 줄 몫인지 알 수 없어서다
     (사람이 손으로 나눠 적는다). 조용히 한 줄에 몰아 넣으면 나머지가 0 으로 남는다. */
  (body.channels || []).forEach(function (one) {
    var want = String(one.channel || '').trim();
    var mine = plan.rows.filter(function (row) {
      return String(row.channel || '').trim() === want;
    });
    if (!mine.length) { if (one.spend) note.none.push(want); return; }
    if (mine.length > 1) { note.many.push(want); return; }
    mine[0].used = one.spend;
    note.channels.push(want);
  });

  var project = budgetFillProject_(plan, body.project || []);
  note.project = project.filled;
  note.projectMade = project.made;
  note.projectMissed = project.missed;
  return note;
}

/* 프로젝트비용 줄에 메타 광고비를 채운다 (화면의 projectFill 과 같은 규칙 — 고칠 때 함께 고친다).
   줄은 항목 · 카테고리 · 상세 SKU 가 같은 것. 없으면 같은 항목 · 카테고리의 **공통**(상세 SKU 빈) 줄이
   하나뿐일 때 그 줄에 얹고, 그것도 없으면 줄을 새로 만든다.
   한 줄에 여러 SKU 가 모이면 더한다 (공통 줄에 mini · MAX 가 같이 얹히는 경우). */
function budgetFillProject_(plan, rows) {
  var out = { filled: 0, made: 0, missed: [] };
  if (!plan.project) plan.project = [];
  var found = {};
  rows.forEach(function (row) {
    if (!row.matched) {
      if (out.missed.indexOf(row.campaign) < 0) out.missed.push(row.campaign);
      return;
    }
    var key = row.item + '|' + row.category + '|' + row.sku;
    found[key] = (found[key] || 0) + Math.round(row.spend);
  });
  var sums = {};
  var lines = {};
  Object.keys(found).forEach(function (key) {
    var parts = key.split('|');
    var line = null;
    plan.project.forEach(function (one) {
      if (!line && String(one.item || '') === parts[0] && String(one.category || '') === parts[1]
        && String(one.sku || '') === parts[2]) line = one;
    });
    if (!line) {
      var loose = plan.project.filter(function (one) {
        return String(one.item || '') === parts[0] && String(one.category || '') === parts[1] && !one.sku;
      });
      if (loose.length === 1) line = loose[0];
    }
    if (!line) {
      // 사람이 '비밀특가_위닝소재발굴_개인프젝' 처럼 뒤를 붙여 둔 줄 — 앞이 같고 제품이 같은 줄이 하나면 거기 넣는다
      var head = plan.project.filter(function (one) {
        return String(one.item || '').indexOf(parts[0] + '_') === 0 && String(one.category || '') === parts[1]
          && String(one.sku || '') === parts[2];
      });
      if (head.length === 1) line = head[0];
    }
    if (!line) {
      line = { id: budgetUid_(), category: parts[1], sku: parts[2], item: parts[0], plan: 0, used: 0 };
      plan.project.push(line);
      out.made += 1;
    }
    sums[line.id] = (sums[line.id] || 0) + found[key];
    lines[line.id] = line;
  });
  Object.keys(lines).forEach(function (id) {
    lines[id].used = sums[id];
    out.filled += 1;
  });
  plan.projectAt = { at: new Date().toISOString() };
  return out;
}

// 그 달의 말일 (2월 · 31일 달을 손으로 세지 않는다)
function budgetLastDay_(month) {
  var year = Number(String(month).slice(0, 4));
  var at = Number(String(month).slice(5, 7));
  return new Date(year, at, 0).getDate();
}

/* 한 달을 받아 채우고 담고 거울까지 그린다.
   매체를 부르는 동안에는 **자물쇠를 잡지 않는다** — 몇 초에서 몇십 초가 걸리는데
   그동안 다른 사람의 저장까지 멈추기 때문이다. 잠그는 것은 읽고 쓰는 순간뿐이다. */
function budgetDaily_(want) {
  var month = monthBudgetKey_(want || '')
    || Utilities.formatDate(new Date(), 'Asia/Seoul', 'yyyy-MM');
  var sheet = monthBudgetSheet_();

  // ① 아직 짜 두지 않은 달이면 매체를 부르지 않는다.
  //    없는 달을 만들어 두면 달 고르개에 '짜다 만 달' 이 생긴다. 거울만 다시 그린다.
  var last = sheet.getLastRow();
  var planned = false;
  if (last > 1) {
    sheet.getRange(2, 1, last - 1, 1).getValues().forEach(function (line) {
      if (monthBudgetKey_(line[0]) === month) planned = true;
    });
  }
  if (!planned) {
    var only = budgetTableSync_(last > 1
      ? sheet.getRange(2, 1, last - 1, MONTH_BUDGET_HEADERS.length).getValues() : []);
    return { ok: true, month: month, planned: false, ranAt: new Date().toISOString(),
      tabs: only.tabs, rows: only.rows, url: only.url,
      note: month + ' 은 아직 짜 두지 않아 실사용비는 받지 않았습니다 (거울만 다시 그렸습니다).' };
  }

  // ② 매체에서 이 달 실사용비를 받는다 (자물쇠 밖에서)
  var body = budgetFixedSpend_({ since: month + '-01',
    until: month + '-' + ('0' + budgetLastDay_(month)).slice(-2) });

  // ③ 읽고 · 채우고 · 쓰고 · 거울까지 (여기만 잠근다)
  var lock = LockService.getScriptLock();
  lock.waitLock(30000);
  try {
    var rows = sheet.getLastRow() > 1
      ? sheet.getRange(2, 1, sheet.getLastRow() - 1, MONTH_BUDGET_HEADERS.length).getValues() : [];
    var at = 0;
    var kept = null;
    for (var i = 0; i < rows.length; i++) {
      if (monthBudgetKey_(rows[i][0]) !== month) continue;
      at = i + 2;
      kept = monthBudgetRow_(rows[i]);
      break;
    }
    if (!at) throw new Error(month + ' 줄이 사라졌습니다 (받는 사이에 지워진 듯합니다).');

    var plan = kept.plan || { skus: [], rows: [] };
    var note = budgetFillSpend_(plan, body);

    sheet.getRange(at, 1, 1, MONTH_BUDGET_HEADERS.length).setValues([[
      month, kept.total, JSON.stringify(plan),
      kept.spend ? JSON.stringify(kept.spend) : '', '자동 올리기', new Date()
    ]]);

    rows[at - 2] = sheet.getRange(at, 1, 1, MONTH_BUDGET_HEADERS.length).getValues()[0];
    var table = budgetTableSync_(rows);

    return { ok: true, month: month, planned: true, ranAt: new Date().toISOString(),
      filled: note.filled, made: note.made, channels: note.channels,
      many: note.many, none: note.none, missed: note.missed.length,
      gfaNote: body.gfaNote || '', channelNotes: body.channelNotes || [],
      project: note.project, projectMade: note.projectMade,
      projectMissed: note.projectMissed, projectNotes: body.projectNotes || [],
      tabs: table.tabs, rows: table.rows, made2: table.made, url: table.url };
  } finally {
    lock.releaseLock();
  }
}

/* 한 매체만 넘어졌을 때의 까닭. budgetFixedSpend_ 는 메타 · 구글 · GFA 가 각각
   넘어져도 **나머지는 올린다** — 한 매체 때문에 그 달 전체를 비울 수는 없어서다.
   그런데 그 까닭이 돌려주는 값 안에만 있어서(channelNotes · gfaNote), 기록 탭에는
   '성공' 만 남았다. 메타가 몇 날 며칠 안 들어와도 아침에는 아무 표가 없었다.
   여기서 한 줄로 모아, 적어 두는 자리와 기록 탭이 같이 쓴다. */
function budgetDailyGaps_(found) {
  var gaps = [];
  (found && found.channelNotes || []).forEach(function (one) {
    gaps.push('판매채널 매체를 못 읽음 — ' + String(one));
  });
  if (found && found.gfaNote) gaps.push('애드부스트(GFA)를 못 받음 — ' + String(found.gfaNote));
  (found && found.projectNotes || []).forEach(function (one) {
    gaps.push('프로젝트비용(메타)을 못 읽음 — ' + String(one));
  });
  if (found && found.projectMissed && found.projectMissed.length) {
    gaps.push('프로젝트비용 — 상세 SKU 를 못 찾은 캠페인: ' + found.projectMissed.slice(0, 3).join(', '));
  }
  return gaps;
}

// 마지막으로 돈 결과를 적어 둔다. 화면이 '언제 올라갔나' 를 보여 줄 수 있게.
// 스크립트 속성은 9KB 까지라 짧게만 남긴다.
function budgetDailyMark_(found) {
  var gaps = budgetDailyGaps_(found);
  var slim = {
    at: found.ranAt || new Date().toISOString(),
    ok: found.ok !== false,
    month: found.month || '',
    tabs: found.tabs || 0,
    rows: found.rows || 0,
    // 다 올렸어도 못 읽은 매체가 있으면 그것까지 적는다 (화면이 이 한 줄을 보여 준다)
    gaps: gaps.length,
    note: [String(found.note || found.error || ''), gaps.join(' / ')]
      .filter(function (one) { return !!one; }).join(' · ').slice(0, 300)
  };
  slim.how = found.how || '';
  try {
    PropertiesService.getScriptProperties().setProperty(BUDGET_DAILY_MARK, JSON.stringify(slim));
  } catch (error) { /* 적어 두기는 거들기다 */ }
  return slim;
}

function budgetDailyLast_() {
  try {
    var raw = PropertiesService.getScriptProperties().getProperty(BUDGET_DAILY_MARK);
    return raw ? JSON.parse(raw) : null;
  } catch (error) {
    return null;
  }
}

/* 자동 올리기가 돌 때마다 한 줄씩 적어 둔다.
   이게 없으면 '돌았는데 실패' 인지 '아예 안 돌았는지' 를 가릴 수가 없다 —
   트리거는 조용히 돌고 조용히 죽어서, 시트만 봐서는 둘이 똑같아 보인다.
   Apps Script 의 실행 기록으로도 볼 수 있지만, 시트를 보는 사람은 거기까지 안 간다.
   줄이 끝없이 쌓이지 않게 마지막 몇 백 줄만 남긴다.                                   */
var BUDGET_LOG_SHEET_NAME = '자동올리기기록';
var BUDGET_LOG_HEADERS = ['시각', '결과', '달', '탭', '줄', '어떻게', '메모'];
var BUDGET_LOG_KEEP = 300;

function budgetLogSheet_() {
  var book = SpreadsheetApp.openById(SHEET_ID);
  var sheet = book.getSheetByName(BUDGET_LOG_SHEET_NAME);
  if (!sheet) {
    sheet = book.insertSheet(BUDGET_LOG_SHEET_NAME, book.getNumSheets());
    sheet.getRange(1, 1, 1, BUDGET_LOG_HEADERS.length)
      .setValues([BUDGET_LOG_HEADERS]).setFontWeight('bold');
    sheet.setFrozenRows(1);
    sheet.setColumnWidth(1, 150);
    sheet.setColumnWidth(7, 520);
  }
  return sheet;
}

// how 는 '자동(트리거)' 또는 '손으로' — 아침에 저절로 돈 것인지 가릴 수 있어야 한다.
function budgetDailyLog_(slim, how) {
  try {
    var sheet = budgetLogSheet_();
    sheet.appendRow([
      new Date(), slim.ok ? (slim.gaps ? '일부 못 읽음' : '성공') : '실패', slim.month || '',
      slim.tabs || 0, slim.rows || 0, how || '', String(slim.note || '').slice(0, 500)
    ]);
    // 오래된 줄은 지운다 (머리글 한 줄 + 남길 줄)
    var over = sheet.getLastRow() - (BUDGET_LOG_KEEP + 1);
    if (over > 0) sheet.deleteRows(2, over);
  } catch (error) { /* 기록은 거들기다. 여기서 넘어져도 올리기는 이미 끝났다 */ }
}

// 트리거가 부르는 자리. **오류를 밖으로 던지지 않는다** — 던지면 구글이 트리거를 몇 번
// 실패시킨 뒤 통째로 꺼 버린다. 대신 까닭을 적어 두고 다음 날 다시 시도한다.
function budgetDailyRun(event) {
  var found;
  try {
    found = budgetDaily_();
  } catch (error) {
    found = { ok: false, error: String((error && error.message) || error),
      ranAt: new Date().toISOString() };
  }
  // 트리거가 부르면 event 가 들어온다. 메뉴에서 누르면 안 들어온다.
  // 이 한 칸이 '아침에 진짜 돌았나' 를 가리는 유일한 표다.
  found.how = event ? '자동(트리거)' : '손으로';
  var slim = budgetDailyMark_(found);
  budgetDailyLog_(slim, slim.how);
  Logger.log(JSON.stringify(found));

  /* 매달 1~3일에는 **지난달도 한 번 더** 받아 마감한다.
     아침 한 번만 돌아서 말일 오후에 쓴 광고비 · 늦게 잡히는 GFA 값이 지난달에 안 들어간다.
     여기서 넘어져도 이번 달 올리기는 이미 끝났다 — 따로 붙잡아 기록만 남긴다.
     화면이 보는 '마지막 실행' 표시는 이번 달 것으로 둔다 (지난달 마감은 기록 탭에만 남긴다). */
  var day = Number(Utilities.formatDate(new Date(), 'Asia/Seoul', 'd'));
  if (day <= BUDGET_CLOSE_DAYS) {
    var close;
    try {
      close = budgetDaily_(budgetPrevMonth_());
    } catch (error) {
      close = { ok: false, month: budgetPrevMonth_(), error: String((error && error.message) || error) };
    }
    var how = (event ? '자동(트리거)' : '손으로') + ' · 지난달 마감';
    var closeGaps = budgetDailyGaps_(close);
    budgetDailyLog_({ ok: close.ok !== false, month: close.month || '', tabs: close.tabs || 0,
      rows: close.rows || 0, gaps: closeGaps.length,
      note: [String(close.note || close.error || ''), closeGaps.join(' / ')]
        .filter(function (one) { return !!one; }).join(' · ') }, how);
    Logger.log(JSON.stringify(close));
  }
  return slim;
}

/* 판매채널 광고비를 **지금 이 자리에서** 받아 본다 (시트 메뉴).
   아침 자동 올리기가 메타 · 구글을 부르는 길과 똑같은 길이다 — 넘어지면 그 까닭이
   돌려주는 값 안에만 있어서(channelNotes), 전에는 다음 날 아침까지 기다려야
   무엇이 틀어졌는지 알 수 있었다. 여기서 바로 본다. */
function budgetChannelCheck() {
  /* 달을 물어본다. 그냥 [확인] 하면 이번 달이다 — 지난달에는 들어왔는데 이번 달만 0 인지
     가리려면 달을 바꿔 볼 수 있어야 한다 (이번 달만 보면 월초에는 늘 0 이라 알 수가 없다). */
  var month = Utilities.formatDate(new Date(), 'Asia/Seoul', 'yyyy-MM');
  try {
    var ui = SpreadsheetApp.getUi();
    var answer = ui.prompt('판매채널 매체 확인',
      '볼 달을 YYYY-MM 으로 적어 주세요 (비우면 이번 달 ' + month + ').', ui.ButtonSet.OK_CANCEL);
    if (answer.getSelectedButton() !== ui.Button.OK) return '';
    var typed = (String(answer.getResponseText() || '').match(/\d{4}-\d{2}/) || [])[0];
    if (typed) month = typed;
  } catch (ignore) { /* 편집기에서 실행하면 창이 없다 — 이번 달로 본다 */ }
  var since = month + '-01';
  var until = month + '-' + ('0' + budgetLastDay_(month)).slice(-2);
  var message;
  try {
    var got = budgetChannelSpend_(since, until);
    var lines = (got.rows || []).map(function (one) {
      return '· ' + one.channel + ' (' + one.media + ') — ' + Math.round(one.spend).toLocaleString() + '원'
        + (one.adsets && one.adsets.length ? ' · 광고그룹 ' + one.adsets.length + '개' : ' · 걸린 광고그룹 없음');
    });
    message = month + ' 판매채널 광고비 (' + since + ' ~ ' + until + ')\n\n'
      + (lines.length ? lines.join('\n') : '규칙에 걸린 줄이 없습니다.');
    if ((got.notes || []).length) {
      message += '\n\n못 읽은 매체\n' + got.notes.map(function (one) { return '· ' + one; }).join('\n')
        + '\n\n(이 줄들은 월별 예산에서 0 으로 남습니다. 메타면 [메타 연결 확인] 을 먼저 눌러 보세요.)';
    }
  } catch (error) {
    message = '판매채널 광고비를 받지 못했습니다.\n\n' + String((error && error.message) || error);
  }
  Logger.log(message);
  try { SpreadsheetApp.getUi().alert(message); } catch (ignore) { /* 로그로만 */ }
  return message;
}

// 지난달 마감을 다시 받는 날 (매달 1일부터 이 날까지)
var BUDGET_CLOSE_DAYS = 3;

// 한국 시간 기준 지난달 'YYYY-MM'
function budgetPrevMonth_() {
  var now = Utilities.formatDate(new Date(), 'Asia/Seoul', 'yyyy-MM').split('-');
  var year = Number(now[0]);
  var month = Number(now[1]) - 1;
  if (month < 1) { month = 12; year -= 1; }
  return year + '-' + ('0' + month).slice(-2);
}

// 이 스크립트가 걸어 둔 자동 올리기 트리거들
function budgetDailyTriggers_() {
  return ScriptApp.getProjectTriggers().filter(function (one) {
    return one.getHandlerFunction() === BUDGET_DAILY_FN;
  });
}

function budgetDailyClear_() {
  var gone = 0;
  budgetDailyTriggers_().forEach(function (one) { ScriptApp.deleteTrigger(one); gone += 1; });
  return gone;
}

/* 켜져 있나. **트리거를 직접 세지 않는다** — 트리거를 읽으려면 권한이 하나 더 필요해서,
   승인 전에는 그 한 줄 때문에 월별 예산 화면이 통째로 못 열린다.
   켜고 끌 때 여기 적어 두고, 화면은 이것만 읽는다. */
function budgetDailyOn_(value) {
  var store = PropertiesService.getScriptProperties();
  if (value !== undefined) store.setProperty(BUDGET_DAILY_ON, value ? '1' : '');
  return String(store.getProperty(BUDGET_DAILY_ON) || '') === '1';
}

/* 트리거를 다루려면 권한(scope)이 하나 더 있어야 한다 —
     https://www.googleapis.com/auth/script.scriptapp
   Apps Script 는 보통 쓰는 코드를 보고 권한을 알아서 붙이는데, 이 프로젝트처럼
   appsscript.json 에 oauthScopes 를 **손으로 적어 둔** 경우에는 안 붙는다.
   그때 '지정된 권한으로는 ScriptApp.getProjectTriggers 를 호출할 수 없습니다' 가 뜬다.

   메뉴가 통째로 죽지 않게 붙잡아, 무엇을 하면 되는지 그대로 알려 준다.
   권한을 못 넣는 상황도 있으므로 손으로 트리거를 거는 길도 함께 적어 둔다 —
   그 길은 budgetDailyRun 만 부르므로 이 권한이 아예 필요 없다.                        */
var BR1 = String.fromCharCode(10);   // 줄바꿈 하나 (알림창 줄 나누기)
var BR2 = "\n\n";   // 줄바꿈 둘 (알림창 문단 나누기)
var BUDGET_DAILY_SCOPE = 'https://www.googleapis.com/auth/script.scriptapp';

function budgetDailyHelp_(error) {
  return '트리거를 다루려면 권한이 하나 더 필요합니다.\n\n'
    + (error ? String((error && error.message) || error) + '\n\n' : '')
    + '── 둘 중 하나만 하시면 됩니다 ──\n\n'
    + '① 권한 한 줄 넣기 (메뉴로 켜고 끌 수 있게 됩니다)\n'
    + '   Apps Script → 프로젝트 설정(톱니)\n'
    + '   → "appsscript.json 매니페스트 파일을 편집기에 표시" 켜기\n'
    + '   → 편집기에서 appsscript.json 을 열고 oauthScopes 목록에 이 줄을 더합니다\n'
    + '       "' + BUDGET_DAILY_SCOPE + '"\n'
    + '   → 저장하고 이 메뉴를 다시 누르면 권한 창이 한 번 뜹니다 (승인)\n\n'
    + '② 손으로 트리거 걸기 (권한을 안 건드리는 길)\n'
    + '   Apps Script 왼쪽 ⏰ 트리거 → 트리거 추가\n'
    + '     실행할 함수 : budgetDailyRun\n'
    + '     이벤트 소스 : 시간 기반\n'
    + '     트리거 유형 : 일 단위 타이머\n'
    + '     시간       : 오전 11시~정오\n'
    + '   → 저장한 뒤 UTM → 월별 예산 → "손으로 건 트리거 표시하기" 를 한 번 눌러 주세요.\n'
    + '     (화면에 "아침 11시에 저절로 올라갑니다" 가 뜨게 하는 표시일 뿐입니다)\n\n'
    + '   ※ ② 로 걸면 프로젝트 시간대를 따릅니다. 프로젝트 설정에서 시간대가\n'
    + '     (GMT+09:00) 서울 인지 확인해 주세요.';
}

// 손으로 건 트리거를 화면에 알려 주기 위한 표시. 트리거를 만들지는 않는다.
function budgetDailyMarkOn() {
  budgetDailyOn_(true);
  var message = '켜짐으로 표시했습니다.\n\n'
    + '월별 예산 화면에 "아침 ' + BUDGET_DAILY_HOUR + '시에 저절로 올라갑니다" 가 뜹니다.\n'
    + '표시일 뿐이라, Apps Script 트리거 화면에 budgetDailyRun 이 실제로 걸려 있어야 합니다.\n\n'
    + '끄실 때는 트리거를 지우고 "아침 자동 올리기 끄기" 를 눌러 주세요.';
  Logger.log(message);
  try { SpreadsheetApp.getUi().alert(message); } catch (ignore) { /* 로그로만 */ }
  return message;
}

/* 아침 자동 올리기를 켠다 (시트 메뉴에서 부른다).
   두 번 눌러도 트리거가 겹치지 않게 먼저 지우고 하나만 건다.
   구글의 일별 트리거는 '정각' 이 아니라 **그 시각 앞뒤로 조금 흔들린다** —
   nearMinute(0) 을 붙여도 10:45~11:15 사이다. 하루 한 번이면 그 정도로 충분하다. */
function budgetDailyInstall() {
  var message;
  try {
    budgetDailyClear_();
    ScriptApp.newTrigger(BUDGET_DAILY_FN).timeBased()
      .atHour(BUDGET_DAILY_HOUR).nearMinute(0).everyDays(1).inTimezone('Asia/Seoul').create();
  } catch (error) {
    // 권한이 없으면 무엇을 하면 되는지 알려 준다 (날것의 예외를 그대로 보여 주지 않는다)
    message = budgetDailyHelp_(error);
    Logger.log(message);
    try { SpreadsheetApp.getUi().alert(message); } catch (ignore) { /* 로그로만 */ }
    return message;
  }
  budgetDailyOn_(true);
  message = '아침 자동 올리기를 켰습니다.\n\n'
    + '한국 시간 매일 오전 ' + BUDGET_DAILY_HOUR + '시쯤(10:45~11:15) 이 달 실사용비를 매체에서 받아\n'
    + '월별 예산 문서에 올립니다.\n\n' + monthTableUrl_()
    + '\n\n· 트리거는 켠 사람' + (budgetDailyWho_() ? '(' + budgetDailyWho_() + ')' : '') + '의 권한으로 돕니다.\n'
    + '· 그 계정이 월별 예산 문서에 편집 권한이 있어야 합니다.\n'
    + '· 아직 짜 두지 않은 달은 건드리지 않습니다.';
  Logger.log(message);
  try { SpreadsheetApp.getUi().alert(message); } catch (ignore) { /* 로그로만 */ }
  return message;
}

function budgetDailyRemove() {
  var message;
  var gone = 0;
  try {
    gone = budgetDailyClear_();
  } catch (error) {
    // 권한이 없어 못 지운다. 표시만 끄고 손으로 지우는 길을 알려 준다.
    budgetDailyOn_(false);
    message = '표시는 껐습니다. 트리거는 Apps Script 의 ⏰ 트리거 화면에서 '
      + 'budgetDailyRun 을 직접 지워 주세요.' + BR2 + budgetDailyHelp_(error);
    Logger.log(message);
    try { SpreadsheetApp.getUi().alert(message); } catch (ignore) { /* 로그로만 */ }
    return message;
  }
  budgetDailyOn_(false);
  message = gone ? ('아침 자동 올리기를 껐습니다 (트리거 ' + gone + '개).')
    : '켜져 있는 자동 올리기가 없습니다.';
  Logger.log(message);
  try { SpreadsheetApp.getUi().alert(message); } catch (ignore) { /* 로그로만 */ }
  return message;
}

/* 담아 둘 때는 UTC(ISO) 로 둔다 — 화면이 그걸 받아 브라우저 시간으로 그린다.
   알림창은 사람이 바로 읽는 자리라 한국 시간으로 편다.
   ('…T05:56:51Z' 를 아침 11시와 견주려면 머릿속으로 9시간을 더해야 한다) */
/* 이메일을 읽으려면 권한이 또 하나 필요하다 (userinfo.email).
   알림창에 '누구 권한으로 돕니다' 를 적자고 권한을 늘릴 이유가 없다 — 못 읽으면 안 적는다.
   이것 하나 때문에 [켜기] 가 통째로 막혔었다. */
function budgetDailyWho_() {
  try {
    return String(Session.getEffectiveUser().getEmail() || '');
  } catch (error) {
    return '';
  }
}

function budgetDailyWhen_(iso) {
  if (!iso) return '';
  var when = new Date(iso);
  if (!when || isNaN(when.getTime())) return String(iso);
  return Utilities.formatDate(when, 'Asia/Seoul', 'yyyy-MM-dd HH:mm') + ' (한국)';
}

// 지금 켜져 있나 · 마지막으로 언제 돌았나 (메뉴에서 확인용)
function budgetDailyCheck() {
  var on = -1;                     // -1 = 권한이 없어 트리거를 못 읽었다
  try {
    on = budgetDailyTriggers_().length;
    budgetDailyOn_(on > 0);        // 편집기에서 손으로 지웠을 수도 있다 — 여기서 맞춰 둔다
  } catch (error) { on = -1; }
  var last = budgetDailyLast_();
  var message = (on < 0
    ? ('트리거를 읽을 권한이 없습니다. 표시는 ' + (budgetDailyOn_() ? '켜짐' : '꺼짐') + ' 입니다. '
      + '(Apps Script → ⏰ 트리거 에서 budgetDailyRun 이 걸려 있는지 직접 보실 수 있습니다)')
    : on ? '켜져 있습니다 (트리거 ' + on + '개 · 매일 오전 ' + BUDGET_DAILY_HOUR + '시쯤).'
      : '꺼져 있습니다. UTM 메뉴 → 월별 예산 → 아침 자동 올리기 켜기.')
    + '\n\n' + (last
      ? ('마지막 실행 ' + budgetDailyWhen_(last.at)
        + (last.how ? ' · ' + last.how : '') + '\n'
        + last.month + ' · 탭 ' + last.tabs + '개 · ' + last.rows + '줄'
        + (last.ok ? '' : ' · 실패') + (last.note ? '\n' + last.note : ''))
      : '아직 한 번도 돌지 않았습니다.')
    + '\n\n' + monthTableUrl_();
  Logger.log(message);
  try { SpreadsheetApp.getUi().alert(message); } catch (ignore) { /* 로그로만 */ }
  return message;
}

// 한 달을 통째로 지운다. 줄을 없애므로 달 고르개에서도 사라진다.
// (빈 값으로 덮지 않고 줄을 지우는 까닭: 남겨 두면 '짜다 만 달' 처럼 보인다)
function budgetDrop_(payload) {
  var month = monthBudgetKey_((payload && payload.month) || '');
  if (!month) throw new Error('지울 달이 비어 있습니다.');

  var lock = LockService.getScriptLock();
  lock.waitLock(20000);
  try {
    var sheet = monthBudgetSheet_();
    var last = sheet.getLastRow();
    if (last < 2) return { ok: true, month: month, removed: 0 };
    var have = sheet.getRange(2, 1, last - 1, 1).getValues();
    // 지우기 전에 그 달 줄을 모두 휴지통에 남긴다 (같은 달을 다시 열면 [휴지통] 에서 되살린다)
    var now = new Date();
    var who = String((payload && payload.by) || '');
    var trash = [];
    for (var j = 0; j < have.length; j++) {
      if (monthBudgetKey_(have[j][0]) !== month) continue;
      var old = monthBudgetRow_(sheet.getRange(j + 2, 1, 1, MONTH_BUDGET_HEADERS.length).getValues()[0]);
      trash = trash.concat(budgetTrashLines_(month, who, old.plan, null, now));
    }
    budgetTrashWrite_(trash);
    var gone = 0;
    for (var i = have.length - 1; i >= 0; i--) {      // 아래에서부터 (줄 번호가 밀리지 않게)
      if (monthBudgetKey_(have[i][0]) === month) { sheet.deleteRow(i + 2); gone++; }
    }
    if (gone) budgetStamp_(true);
    return { ok: true, month: month, removed: gone };
  } finally {
    lock.releaseLock();
  }
}

// ── 프로모션 (세일즈팀 미닉스 워크스페이스 · 행사 캘린더 시트 미러) ──────────
// 프로모션 등록·수정은 세일즈팀 도구(미닉스)에서 한다. 그쪽이 저장할 때마다
// 이 시트에 월별 탭(YYYY-MM)으로 그대로 복사해 두므로, 여기서는 읽기만 한다.
var PROMO_CAL_SHEET_ID = '1H-UF2HBQD9sv-g81eCQ61lgdfK6TTHuEwsviVYkO1lw';
var PROMO_CAL_CACHE_SECONDS = 300;
var PROMO_CAL_UNDATED = '미정';   // 시작일 없는 행사가 모이는 탭

// 달이 바뀌어 시트를 새로 만들면 스크립트 속성 PROMO_CAL_SHEET_ID 에 새 주소만 넣으면 된다.
function promoCalSheetId_() {
  var found = cleanToken_(PropertiesService.getScriptProperties().getProperty('PROMO_CAL_SHEET_ID'));
  var picked = found || PROMO_CAL_SHEET_ID;
  var inside = String(picked).match(/\/d\/([a-zA-Z0-9_-]{20,})/);
  return inside ? inside[1] : picked;
}

function promoCalendar_(payload) {
  var month = (payload && payload.month) || Utilities.formatDate(new Date(), 'Asia/Seoul', 'yyyy-MM');
  var cache = CacheService.getScriptCache();
  var key = 'promoCal|' + promoCalSheetId_() + '|' + month;
  if (!payload || !payload.refresh) {
    var hit = cacheGet_(cache, key);
    if (hit) {
      try {
        var kept = JSON.parse(hit);
        kept.cached = true;
        return kept;
      } catch (error) { /* 깨졌으면 다시 읽는다 */ }
    }
  }

  var book = SpreadsheetApp.openById(promoCalSheetId_());
  var months = book.getSheets()
    .map(function (sheet) { return sheet.getName(); })
    .filter(function (name) { return /^\d{4}-\d{2}$/.test(name) || name === PROMO_CAL_UNDATED; })
    .sort();

  var sheet = book.getSheetByName(month);
  var columns = [];
  var rows = [];
  if (sheet) {
    var grid = sheet.getDataRange().getValues();
    columns = (grid[0] || []).map(budgetText_);
    rows = grid.slice(1)
      .map(function (line) { return line.map(budgetText_); })
      .filter(function (line) { return line.some(function (cell) { return cell !== ''; }); });
  }

  var result = {
    ok: true,
    source: 'promoCalendar',
    month: month,
    months: months,
    bookName: book.getName(),
    url: 'https://docs.google.com/spreadsheets/d/' + promoCalSheetId_() + '/edit',
    columns: columns,
    rows: rows,
    fetchedAt: new Date().toISOString()
  };

  cachePut_(cache, key, JSON.stringify(result), PROMO_CAL_CACHE_SECONDS);
  return result;
}

// ── KOL 라이브 (이 화면에서 직접 적는다) ───────────────────────────────
// 예전에는 '라이브 & 행사 결과' 시트를 읽어다 그렸다. 라이브마다 표 모양이 달라
// 머리글 낱말로 더듬어 찾아야 했고, 시트를 조금만 손대도 읽는 쪽이 비어 버렸다.
// 이제는 앱에서 적는다. 적은 값은 적재 시트의 KOL라이브 탭에 담겨 팀이 같이 본다.
//
//   한 달이 한 줄이다 — 월 | 내용(JSON) | 수정자 | 수정시각
//   내용 JSON = { day: '라이브 일자', promo: '프로모션명',
//                phases: { pre: {…}, day: {…}, post: {…} } }
//   프로모션명은 사람이 적는 이름이라 칸을 따로 두지 않고 내용 JSON 안에 둔다 —
//   칸을 늘리면 이미 쌓인 줄의 수정자 · 수정시각이 밀린다.
//   한 단계에 적는 칸은 다섯이다:
//     spend 광고비 · revenue 매출 · orders 주문수 · alerts 사전알림수 ·
//     sessions 세션수 · clicks 클릭수
//
//   매체별 결과(media)는 사람이 적지 않는다. 매체별 성과에서 받은 .json 을 올리면
//   화면이 Phase × 매체로 더해 보낸다 — 파일을 통째로 담지 않는 까닭은 한 달치가
//   광고그룹 수백 줄이라 시트 한 칸(5만 자)에 들어가지 않아서다.
//
//   CPS · CPA · ROAS · 사전알림구매률 · 사전알림신청률은 **담지 않는다.**
//   이 다섯 칸에서 바로 나오는 값이라, 함께 담아 두면 한 쪽만 고쳐졌을 때 어느 것이
//   맞는지 알 수 없게 된다. 세는 자리는 화면 한 곳뿐이다.
var KOL_SHEET_NAME = 'KOL라이브';
var KOL_HEADERS = ['월', '내용(JSON)', '수정자', '수정시각'];
var KOL_PHASES = ['pre', 'day', 'post'];
var KOL_FIELDS = ['spend', 'revenue', 'orders', 'alerts', 'sessions', 'clicks'];
var KOL_MEDIA_FIELDS = ['spend', 'imp', 'clk', 'conv'];
var KOL_MEDIA_MAX = 300;          // 담아 둘 줄의 끝 (시트 한 칸을 넘지 않게)

/* 사전 리포트 — 'KOL 라이브 결과' 시트의 (2)사전 블록. 내용 JSON 안에 함께 담는다
   (칸을 늘리면 이미 쌓인 줄의 수정자 · 수정시각이 밀린다).
   비율은 담지 않는다 — 아래 다섯 칸과 목록에서 바로 나오는 값이라 화면에서 센다. */
var KOL_PRE_FIELDS = ['sessions', 'users', 'formIn', 'signups', 'buyers'];
var KOL_PRE_LISTS = ['wish', 'routes', 'ga'];
var KOL_PRE_MAX = 80;             // 목록 한 개의 줄 끝

// 빈 칸은 '' 로 둔다 (0 과 '아직 안 적었다' 는 다르다 — 이 파일의 다른 곳과 같은 규칙)
function kolNum_(value) {
  var text = String(value === null || value === undefined ? '' : value).replace(/[,s₩원]/g, '');
  if (text === '') return '';
  return isNaN(Number(text)) ? '' : Number(text);
}

function kolPre_(found) {
  var one = (found && found.pre) || {};
  var out = {};
  KOL_PRE_FIELDS.forEach(function (name) { out[name] = kolNum_(one[name]); });
  KOL_PRE_LISTS.forEach(function (name) {
    var list = one[name];
    if (Object.prototype.toString.call(list) !== '[object Array]') { out[name] = []; return; }
    out[name] = list.slice(0, KOL_PRE_MAX).map(function (each) {
      return { name: String((each && each.name) || ''), count: kolNum_(each && each.count) };
    }).filter(function (each) { return each.name !== '' || each.count !== ''; });
  });
  return out;
}

function kolSheet_(book) {
  book = book || SpreadsheetApp.openById(SHEET_ID);
  var sheet = book.getSheetByName(KOL_SHEET_NAME);
  if (!sheet) {
    sheet = book.insertSheet(KOL_SHEET_NAME, book.getNumSheets());
    sheet.getRange(1, 1, 1, KOL_HEADERS.length).setValues([KOL_HEADERS]).setFontWeight('bold');
    sheet.setFrozenRows(1);
    // 월 칸은 글자로 둔다. 그냥 두면 시트가 '2026-09' 를 날짜로 바꿔 버려,
    // 시간대가 어긋나는 순간 앞 달로 읽히는 일이 생긴다. (월별예산 탭과 같은 까닭)
    sheet.getRange('A:A').setNumberFormat('@');
    sheet.setColumnWidth(1, 90);
    sheet.setColumnWidth(2, 560);
  }
  return sheet;
}

// 단계 하나. 칸이 늘어도 옛 줄이 그대로 읽히게, 늘 같은 모양으로 편다.
function kolPhase_(found) {
  var one = {};
  KOL_FIELDS.forEach(function (name) {
    var value = found ? Number(found[name]) : 0;
    one[name] = isFinite(value) ? value : 0;
  });
  return one;
}

function kolPhases_(found) {
  var phases = (found && found.phases) || {};
  var out = {};
  KOL_PHASES.forEach(function (name) { out[name] = kolPhase_(phases[name]); });
  return out;
}

// 매체별 결과. 화면이 보낸 것을 그대로 믿지 않고 숫자 · 글자만 남긴다.
function kolMedia_(found) {
  var list = (found && found.media) || [];
  if (Object.prototype.toString.call(list) !== '[object Array]') return [];
  return list.slice(0, KOL_MEDIA_MAX).map(function (one) {
    var out = { phase: String((one && one.phase) || ''), name: String((one && one.name) || '') };
    KOL_MEDIA_FIELDS.forEach(function (name) {
      var value = one ? Number(one[name]) : 0;
      out[name] = isFinite(value) ? value : 0;
    });
    /* 손으로 적은 줄이라는 표. 이걸 안 담으면 다시 읽을 때 파일에서 온 줄과
       구별할 수가 없어, 적는 칸이 닫히고 [파일 다시 올리기] 에 조용히 지워진다. */
    if (one && one.hand) out.hand = 1;
    return out;
  });
}

// 어느 파일에서 언제 읽었나 (화면이 그대로 적어 보여 준다)
function kolFrom_(found) {
  var from = found && found.mediaFrom;
  if (!from) return null;
  var files = (from.files || []).slice(0, 20).map(function (one) { return String(one || ''); });
  return { files: files, at: String(from.at || '') };
}

function kolRow_(line) {
  var found = monthBudgetParse_(line[1], null);
  return {
    month: monthBudgetKey_(line[0]),
    day: String((found && found.day) || '').slice(0, 10),
    promo: String((found && found.promo) || ''),
    phases: kolPhases_(found),
    pre: kolPre_(found),
    media: kolMedia_(found),
    mediaFrom: kolFrom_(found),
    updatedBy: String(line[2] || ''),
    updatedAt: line[3] ? new Date(line[3]).toISOString() : ''
  };
}

// 적어 둔 달을 모두 준다. 한 달이 숫자 열다섯 개라 다 보내도 가볍다 —
// 목록 화면이 달마다 따로 물어보지 않아도 되게.
function kolGet_() {
  var sheet = kolSheet_();
  var last = sheet.getLastRow();
  var months = [];
  if (last > 1) {
    sheet.getRange(2, 1, last - 1, KOL_HEADERS.length).getValues().forEach(function (line) {
      if (!monthBudgetKey_(line[0])) return;
      months.push(kolRow_(line));
    });
  }
  // 새 달이 위로 온다 (대개 지금 적고 있는 달이다)
  months.sort(function (one, two) {
    return one.month < two.month ? 1 : (one.month > two.month ? -1 : 0);
  });
  return {
    ok: true,
    months: months,
    url: 'https://docs.google.com/spreadsheets/d/' + SHEET_ID + '/edit',
    fetchedAt: new Date().toISOString()
  };
}

// 한 달만 고친다. 다른 달은 건드리지 않는다.
function kolPut_(payload) {
  var month = monthBudgetKey_((payload && payload.month) || '');
  if (!month) throw new Error('저장할 달이 비어 있습니다.');
  var who = String((payload && payload.by) || '');
  var day = String((payload && payload.day) || '').slice(0, 10);
  var promo = String((payload && payload.promo) || '');
  var phases = kolPhases_({ phases: (payload && payload.phases) || {} });
  var pre = kolPre_(payload);
  var media = kolMedia_(payload);
  var from = kolFrom_(payload);

  var lock = LockService.getScriptLock();
  lock.waitLock(20000);
  try {
    var sheet = kolSheet_();
    var last = sheet.getLastRow();
    var at = 0;
    // 자리를 찾을 때는 월 칸만 읽는다 (내용 JSON 은 찾는 데 쓰지 않는다)
    if (last > 1) {
      var months = sheet.getRange(2, 1, last - 1, 1).getValues();
      for (var i = 0; i < months.length; i += 1) {
        if (monthBudgetKey_(months[i][0]) !== month) continue;
        at = i + 2;
        break;
      }
    }
    if (!at) at = sheet.getLastRow() + 1;
    sheet.getRange(at, 1, 1, KOL_HEADERS.length)
      .setValues([[month,
        JSON.stringify({ day: day, promo: promo, phases: phases, pre: pre,
          media: media, mediaFrom: from }),
        who, new Date()]]);
    return { ok: true, month: month, promo: promo, savedAt: new Date().toISOString() };
  } finally {
    lock.releaseLock();
  }
}

// 한 달을 통째로 지운다 (줄을 없앤다 — 목록에서도 사라진다).
function kolDrop_(payload) {
  var month = monthBudgetKey_((payload && payload.month) || '');
  if (!month) throw new Error('지울 달이 비어 있습니다.');

  var lock = LockService.getScriptLock();
  lock.waitLock(20000);
  try {
    var sheet = kolSheet_();
    var last = sheet.getLastRow();
    if (last > 1) {
      var months = sheet.getRange(2, 1, last - 1, 1).getValues();
      for (var i = months.length - 1; i >= 0; i -= 1) {
        if (monthBudgetKey_(months[i][0]) === month) sheet.deleteRow(i + 2);
      }
    }
    return { ok: true, month: month, droppedAt: new Date().toISOString() };
  } finally {
    lock.releaseLock();
  }
}

// ── 소재문구 탭 (발번한 파일명 · 광고문구) ─────────────────────────────
// 사람이 쓰던 '콘텐츠 T&D' 시트는 한 행사가 [🔴행사명 · 머리글 · 소재 줄들] 한 덩어리이고
// 매체 · 구좌 칸을 병합해 비워 두는 표다. 사람 눈에는 읽기 좋지만 프로그램이 넣기에는 나쁘다 —
// 블록을 찾아야 하고, 없으면 만들어야 하고, 색(🔴🔵)과 머리글(매체/구좌)이 블록마다 다르다.
//
// 그래서 **적재 시트 안에 판판한 탭**을 매체 계열마다 하나씩 둔다. 한 줄이 소재 하나다.
//   소재문구-메타 · 소재문구-GFA · 소재문구-카카오 · 소재문구-구글 · 소재문구-인플루언서 …
//   세팅명 | 행사명 | 매체 | 파일명 | 광고문구 | 글자수 | 적재시각
//
// 계열은 매체 이름의 **첫 토막**이다 (GFA-피드 → GFA · 카카오-비즈보드 → 카카오).
// 표를 손대지 않고도 새 매체가 늘면 그 계열 탭이 저절로 생긴다. 지면(피드 · 쇼핑소식 …)은
// 탭을 더 쪼개지 않고 매체 열에 그대로 남긴다 — T&D 시트가 쓰던 방식과 같다.
//
// 열쇠는 행사명|매체|파일명 세 칸이다. 같은 열쇠가 다시 오면 문구만 채우고(적혀 있으면 그대로),
// 없으면 아래에 붙인다. 그래서 최종완료를 몇 번 눌러도 줄이 겹치지 않는다.
// 글자수는 수식으로 둔다 — 문구를 시트에서 고쳐도 알아서 다시 센다. (피드 65자 · 쇼핑 57자)
var TND_FLAT_PREFIX = '소재문구-';
// 파트 탭과 같은 차례로 세팅명이 맨 앞이다. 아래 쓰기가 칸 번호로 읽고 쓰므로
// 자리를 외워 박지 않고 이 목록에서 찾아 쓴다 (tndCol_).
var TND_FLAT_HEADERS = ['세팅명', '행사명', '매체', '파일명', '광고문구', '글자수', '적재시각'];

// 머리글 이름 → 칸 번호 (1부터). 차례를 바꿔도 아래가 따라온다.
function tndCol_(label) {
  return TND_FLAT_HEADERS.indexOf(label) + 1;
}
var TND_FLAT_ETC = '기타';

// 매체 → 계열 이름. 첫 '-' 앞을 쓴다. 시트 탭 이름에 쓸 수 없는 글자는 뺀다.
function tndFamily_(media) {
  var name = String(media || '').trim();
  var at = name.indexOf('-');
  var head = (at > 0 ? name.slice(0, at) : name).trim();
  head = head.replace(/[:\\\/\?\*\[\]]/g, '').trim();
  return head || TND_FLAT_ETC;
}

/* 이미 있는 탭의 머리글을 맞춘다.
   세팅명은 **맨 앞에 끼워 넣는다** — 오른쪽에 붙이면 파트 탭과 차례가 달라지고,
   무엇보다 아래 쓰기가 칸 번호로 읽고 쓰기 때문에 자리가 정해져 있어야 한다.
   칸을 끼우면 쌓여 있던 값은 열째로 같이 밀리고, 글자수 수식도 시트가 알아서 따라간다.
   이미 있으면 아무 것도 하지 않는다 (두 번 눌러도 칸이 겹치지 않는다). */
function tndFlatFix_(sheet) {
  var width = Math.max(sheet.getLastColumn(), 1);
  var head = sheet.getRange(1, 1, 1, width).getValues()[0].map(function (one) {
    return String(one).trim();
  });

  if (head.indexOf('세팅명') < 0) {
    sheet.insertColumnBefore(1);
    sheet.getRange(1, 1).setValue('세팅명').setFontWeight('bold');
    sheet.setColumnWidth(1, 200);
    head.unshift('세팅명');
  }

  // 뒤에 늘어난 칸(글자수 · 적재시각처럼 나중에 생긴 것)은 이어 붙인다
  TND_FLAT_HEADERS.forEach(function (label) {
    if (head.indexOf(label) >= 0) return;
    sheet.getRange(1, head.length + 1).setValue(label).setFontWeight('bold');
    head.push(label);
  });
  return sheet;
}

function tndFlatSheet_(book, family) {
  var name = TND_FLAT_PREFIX + family;
  var sheet = book.getSheetByName(name);
  if (sheet) return tndFlatFix_(sheet);

  sheet = book.insertSheet(name, book.getNumSheets());
  sheet.getRange(1, 1, 1, TND_FLAT_HEADERS.length).setValues([TND_FLAT_HEADERS]).setFontWeight('bold');
  sheet.setFrozenRows(1);
  sheet.setColumnWidth(tndCol_('세팅명'), 200);
  sheet.setColumnWidth(tndCol_('행사명'), 260);
  sheet.setColumnWidth(tndCol_('매체'), 130);
  sheet.setColumnWidth(tndCol_('파일명'), 130);
  sheet.setColumnWidth(tndCol_('광고문구'), 520);
  sheet.getRange(1, tndCol_('광고문구'), sheet.getMaxRows(), 1).setWrap(true);
  return sheet;
}

function tndFlatKey_(campaign, media, filename) {
  return [String(campaign || '').trim(), String(media || '').trim(), String(filename || '').trim()].join('|');
}

// 한 탭에 그 계열 줄을 넣는다. { added, filled, kept } 를 돌려준다.
function tndFlatWrite_(sheet, campaign, rows) {
  var lastRow = sheet.getLastRow();
  var at = {};
  var copies = {};
  // 행사명 · 매체 · 파일명 · 광고문구 네 칸은 붙어 있다. 그 자리부터 한 번에 읽는다.
  var head = tndCol_('행사명');
  if (lastRow > 1) {
    sheet.getRange(2, head, lastRow - 1, 4).getValues().forEach(function (line, i) {
      at[tndFlatKey_(line[0], line[1], line[2])] = i + 2;
      copies[i + 2] = String(line[3] || '');
    });
  }

  var fresh = [];
  var filled = 0;
  var kept = 0;
  var stamp = new Date();

  rows.forEach(function (row) {
    var key = tndFlatKey_(campaign, row.media, row.filename);
    var found = at[key];
    if (found) {
      // 이미 있는 줄. 문구를 새로 보냈고 그 칸이 비어 있으면 채운다.
      // **적혀 있는 문구는 덮지 않는다** — 사람이 시트에서 다듬어 둔 값이다.
      if (row.copy && !copies[found]) {
        sheet.getRange(found, tndCol_('광고문구')).setValue(row.copy);
        copies[found] = row.copy;
        filled += 1;
      } else {
        kept += 1;
      }
      return;
    }
    if (fresh.some(function (one) { return one.key === key; })) return;   // 한 요청 안의 중복
    // 세팅명은 비워 둔다 — 사람이 시트에서 적는 칸이다
    fresh.push({ key: key, line: ['', campaign, row.media, row.filename, row.copy, '', stamp] });
    at[key] = -1;
  });

  if (fresh.length) {
    var start = sheet.getLastRow() + 1;
    sheet.getRange(start, 1, fresh.length, TND_FLAT_HEADERS.length)
      .setValues(fresh.map(function (one) { return one.line; }));
    // 글자수는 수식으로 둔다 (시트에서 문구를 고쳐도 알아서 다시 센다)
    var copyAt = colLetter_(tndCol_('광고문구'));
    sheet.getRange(start, tndCol_('글자수'), fresh.length, 1).setFormulas(fresh.map(function (one, i) {
      return ['=IF(' + copyAt + (start + i) + '="","",LEN(' + copyAt + (start + i) + '))'];
    }));
    sheet.getRange(start, tndCol_('광고문구'), fresh.length, 1).setWrap(true);
  }

  return { added: fresh.length, filled: filled, kept: kept };
}

// 파일명 화면의 '최종완료' 가 부른다. 문구를 함께 보내면 그 칸도 채운다.
function tndFilenames_(payload) {
  var campaign = String(payload.campaign || '').trim();
  var rows = payload.rows || [];
  if (!campaign) return { ok: false, error: '행사명이 비어 있습니다.' };
  if (!rows.length) return { ok: false, error: '넣을 줄이 없습니다.' };

  // 계열별로 갈라 모은다
  var byFamily = {};
  rows.forEach(function (row) {
    var filename = String(row.filename || '').trim();
    if (!filename) return;
    var media = String(row.media || '').trim();
    var family = tndFamily_(media);
    if (!byFamily[family]) byFamily[family] = [];
    byFamily[family].push({ media: media, filename: filename, copy: String(row.copy || '') });
  });

  // 여러 사람이 같은 순간에 누를 수 있다. 겹치면 같은 줄이 두 개 붙는다.
  var lock = LockService.getScriptLock();
  if (!lock.tryLock(30000)) {
    return { ok: false, error: '다른 곳에서 적재하는 중입니다. 잠시 뒤 다시 눌러 주세요.' };
  }

  try {
    var book = SpreadsheetApp.openById(SHEET_ID);
    var added = [];
    var kept = 0;
    var filled = 0;
    var tabs = [];

    Object.keys(byFamily).forEach(function (family) {
      var sheet = tndFlatSheet_(book, family);
      var done = tndFlatWrite_(sheet, campaign, byFamily[family]);
      kept += done.kept;
      filled += done.filled;
      if (done.added) added.push(sheet.getName() + ' ' + done.added + '줄');
      tabs.push({
        name: sheet.getName(),
        url: 'https://docs.google.com/spreadsheets/d/' + SHEET_ID + '/edit#gid=' + sheet.getSheetId()
      });
    });

    return {
      ok: true,
      matched: true,
      campaign: campaign,
      added: added,          // ['소재문구-GFA 3줄', '소재문구-메타 1줄']
      filled: filled,
      kept: kept,
      tabs: tabs,
      url: tabs.length ? tabs[0].url : ('https://docs.google.com/spreadsheets/d/' + SHEET_ID + '/edit')
    };
  } finally {
    lock.releaseLock();
  }
}

// ── 카페24 (자사몰 주문 · 상품별 판매량 · 접속통계) ───────────────────────
// 카페24 는 공식 API 가 있다. 그래서 GFA 와 달리 PC 없이 여기서 바로 받아 시트에 쌓는다.
//
//   처음 한 번   시트 메뉴 UTM → 카페24 → 연결하기 → 쇼핑몰 대표운영자가 승인
//               → 카페24 가 인증코드를 이 웹 앱 주소(doGet)로 돌려보내고, 여기서 토큰으로 바꿔 둔다.
//   그다음       아침 트리거(cafe24DailyRun)가 최근 7일을 다시 받아 덮어쓴다.
//               (취소 · 반품으로 지난 주문의 상태가 바뀌기 때문에 오늘 하루만 받지 않는다)
//
// 스크립트 속성
//   CAFE24_MALL_ID         쇼핑몰 ID (xxx.cafe24.com 의 xxx)          ← 사람이 넣는다
//   CAFE24_CLIENT_SECRET   개발자센터 앱의 Client Secret             ← 사람이 넣는다
//   CAFE24_ACCESS_TOKEN · CAFE24_REFRESH_TOKEN · *_UNTIL                ← 스크립트가 쓴다
//
// 토큰: 접속 2시간 · 갱신 14일. 갱신할 때마다 갱신 토큰도 새로 받는다.
// **14일 넘게 한 번도 돌지 않으면 끊긴다** → 연결하기를 다시 누르면 된다.
var CAFE24_CLIENT_ID = '7Wx4jKDhDdbljPqMEOxtuD';   // 앱 ID (공개돼도 되는 값)
var CAFE24_REDIRECT_URI = 'https://script.google.com/macros/s/'
  + 'AKfycbwWEYRTgiY7g5Hoz1U5Y9HGauaSjuZal5AQmO4vU8lN-SrU2xwc17wszUpPypHBixbV/exec';
// 개발자센터 앱에 켜 둔 권한과 같아야 한다. 더 달라고 하면 승인 화면에서 거절된다.
var CAFE24_SCOPES = ['mall.read_order', 'mall.read_salesreport', 'mall.read_analytics'];
var CAFE24_DATA_URL = 'https://ca-api.cafe24data.com';   // 접속통계 (Analytics API)
var CAFE24_DAYS = 7;          // 아침 적재가 다시 받는 날 수 (오늘 포함)
var CAFE24_RANGE_MAX = 31;    // '기간 정해 적재' 한 번의 최대 일수 (6분 제한)
var CAFE24_DATA_GAP = 2100;   // 접속통계는 2초에 한 번꼴로만 부를 수 있다
var CAFE24_DAILY_HOUR = 7;
var CAFE24_DAILY_FN = 'cafe24DailyRun';

var CAFE24_ORDER_SHEET = '카페24주문';
var CAFE24_VISIT_SHEET = '카페24접속';
var CAFE24_PRODUCT_SHEET = '카페24상품판매';
var CAFE24_CONNECT_SHEET = '카페24연결';   // 승인 창을 못 띄울 때 링크를 적어 두는 탭

// 주문은 품목 한 줄씩. '주문 결제금액' 은 주문의 첫 품목 줄에만 적는다 — 그래야 열을 더해도 겹치지 않는다.
// 구매자 이름 · 연락처 · 주소는 받지 않는다.
var CAFE24_ORDER_HEADERS = ['주문일', '주문시각', '결제일', '주문번호', '품목주문번호',
  '상품번호', '상품코드', '상품명', '옵션', '수량', '판매가', '판매가×수량',
  '상태코드', '상태', '결제여부', '주문경로', '주문 결제금액', '적재시각'];
var CAFE24_VISIT_HEADERS = ['날짜', '기기', '방문수', '처음방문', '재방문', '순방문자', '페이지뷰', '적재시각'];
var CAFE24_PRODUCT_HEADERS = ['날짜', '상품번호', '상품명', '주문건수', '판매수량', '매출', '적재시각'];
// 주문 한 건마다 어느 광고 · UTM 으로 들어왔는지 (애널리틱스 '광고채널분석 → UTM 세부항목별 분석' 의 주문 쪽).
// 광고매체는 utm_source, 검색어는 utm_term 자리다. 매출액은 애널리틱스가 센 값이라 주문 탭의 결제금액과 조금 다를 수 있다.
var CAFE24_UTM_SHEET = '카페24UTM주문';
var CAFE24_UTM_HEADERS = ['주문일', '주문번호', '광고매체', '매체', '캠페인', '콘텐츠', '검색어',
  '결제수단', '매출액', '적재시각'];
var CAFE24_DEVICES = [['total', '전체'], ['pc', 'PC'], ['mobile', '모바일']];

// 품목 상태코드 앞글자 → 뜻. 자세한 코드(N10 · C40 …)는 옆 칸에 그대로 둔다.
var CAFE24_STATUS = { N00: '입금전', N10: '상품준비중', N20: '배송준비중', N21: '배송대기',
  N22: '배송보류', N30: '배송중', N40: '배송완료', C40: '취소완료', R40: '반품완료', E40: '교환완료' };
var CAFE24_STATUS_HEAD = { N: '정상', C: '취소', R: '반품', E: '교환' };

// ── 값 · 토큰 ──────────────────────────────────────────────────────
function cafe24Prop_(name) {
  var raw = PropertiesService.getScriptProperties().getProperty(name);
  return String(raw === null || raw === undefined ? '' : raw).trim().replace(/^["']|["']$/g, '');
}

// 'minix', 'minix.cafe24.com', 'https://minix.cafe24.com/' 무엇을 넣어도 ID 만 남긴다.
function cafe24Mall_() {
  var mall = cafe24Prop_('CAFE24_MALL_ID').replace(/^https?:\/\//, '').split(/[./]/)[0];
  if (!mall) {
    throw new Error('CAFE24_MALL_ID 스크립트 속성이 없습니다. '
      + 'Apps Script 편집기 → 프로젝트 설정 → 스크립트 속성에 쇼핑몰 ID 를 넣어 주세요.');
  }
  return mall;
}

function cafe24Secret_() {
  var secret = cafe24Prop_('CAFE24_CLIENT_SECRET');
  if (!secret) {
    throw new Error('CAFE24_CLIENT_SECRET 스크립트 속성이 없습니다. '
      + '카페24 개발자센터 앱 정보의 Client Secret 을 스크립트 속성에 넣어 주세요.');
  }
  return secret;
}

// 카페24 시각은 '2026-10-07T14:00:00.000' 처럼 시간대 없이 한국 시각으로 온다.
function cafe24Time_(text) {
  var t = Date.parse(String(text || '').slice(0, 19) + '+09:00');
  return isNaN(t) ? 0 : t;
}

// form: { grant_type: 'authorization_code', code, redirect_uri } 또는 { grant_type: 'refresh_token', refresh_token }
function cafe24TokenAsk_(form) {
  var clientId = cafe24Prop_('CAFE24_CLIENT_ID') || CAFE24_CLIENT_ID;
  var response = UrlFetchApp.fetch('https://' + cafe24Mall_() + '.cafe24api.com/api/v2/oauth/token', {
    method: 'post',
    headers: { Authorization: 'Basic ' + Utilities.base64Encode(clientId + ':' + cafe24Secret_()) },
    contentType: 'application/x-www-form-urlencoded',
    payload: form,
    muteHttpExceptions: true
  });
  var text = response.getContentText() || '';
  var body = {};
  try { body = JSON.parse(text); } catch (ignore) { /* 아래에서 글자 그대로 보여 준다 */ }
  if (response.getResponseCode() !== 200 || !body.access_token) {
    throw new Error('카페24 토큰 (HTTP ' + response.getResponseCode() + '): '
      + (body.error_description || body.error || text.slice(0, 300)));
  }
  var now = Date.now();
  PropertiesService.getScriptProperties().setProperties({
    CAFE24_ACCESS_TOKEN: body.access_token,
    CAFE24_ACCESS_UNTIL: String((cafe24Time_(body.expires_at) || now + 2 * 3600000) - 5 * 60000),
    CAFE24_REFRESH_TOKEN: body.refresh_token || cafe24Prop_('CAFE24_REFRESH_TOKEN'),
    CAFE24_REFRESH_UNTIL: String(cafe24Time_(body.refresh_token_expires_at) || now + 14 * 86400000)
  });
  return body.access_token;
}

function cafe24Token_(force) {
  var access = cafe24Prop_('CAFE24_ACCESS_TOKEN');
  if (!force && access && Number(cafe24Prop_('CAFE24_ACCESS_UNTIL')) > Date.now()) return access;
  var refresh = cafe24Prop_('CAFE24_REFRESH_TOKEN');
  if (!refresh) throw new Error('카페24 연결이 아직 안 됐습니다 — 시트 메뉴 UTM → 카페24 → 연결하기.');
  if (Number(cafe24Prop_('CAFE24_REFRESH_UNTIL')) < Date.now()) {
    throw new Error('카페24 연결이 끊겼습니다 (14일 넘게 적재가 돌지 않았습니다) — 연결하기를 다시 눌러 주세요.');
  }
  return cafe24TokenAsk_({ grant_type: 'refresh_token', refresh_token: refresh });
}

// ── 연결하기 (처음 한 번 · 끊겼을 때) ──────────────────────────────────
function cafe24Connect() {
  var url;
  try {
    var mall = cafe24Mall_();
    cafe24Secret_();   // 승인까지 받고 나서 비밀값이 없어 실패하지 않게 먼저 본다
    var state = Utilities.getUuid();
    CacheService.getScriptCache().put('cafe24state:' + state, '1', 1800);
    url = 'https://' + mall + '.cafe24api.com/api/v2/oauth/authorize'
      + '?response_type=code'
      + '&client_id=' + encodeURIComponent(cafe24Prop_('CAFE24_CLIENT_ID') || CAFE24_CLIENT_ID)
      + '&state=' + encodeURIComponent(state)
      + '&redirect_uri=' + encodeURIComponent(CAFE24_REDIRECT_URI)
      + '&scope=' + encodeURIComponent(CAFE24_SCOPES.join(','));
  } catch (error) {
    var message = String(error && error.message ? error.message : error);
    Logger.log(message);
    try { SpreadsheetApp.getUi().alert(message); } catch (ignore) { /* 로그로만 */ }
    return message;
  }
  Logger.log(url);
  var html = '<div style="font:14px sans-serif;line-height:1.6">'
    + '<p><b>카페24 쇼핑몰 대표운영자 계정</b>으로 로그인된 브라우저에서 아래를 눌러 승인해 주세요.</p>'
    + '<p><a href="' + url + '" target="_blank" style="font-size:16px">카페24 승인 화면 열기 →</a></p>'
    + '<p style="color:#666">승인하면 "연결됐습니다" 화면이 뜹니다. 이 링크는 30분 동안만 쓸 수 있습니다.<br>'
    + '다른 분이 승인해야 하면 아래 주소를 복사해 전달해 주세요.</p>'
    + '<textarea readonly style="width:100%;height:80px">' + url + '</textarea></div>';
  try {
    SpreadsheetApp.getUi().showModalDialog(
      HtmlService.createHtmlOutput(html).setWidth(520).setHeight(300), '카페24 연결하기');
  } catch (error) {
    /* 창을 못 띄우는 프로젝트가 있다 — appsscript.json 에 oauthScopes 를 손으로 적어 두어
       script.container.ui 가 빠져 있으면 showModalDialog 가 막힌다 (알림창은 뜬다).
       그때는 시트 탭에 누를 수 있는 링크를 적어 두고 그 탭을 연다. */
    try {
      var book = SpreadsheetApp.openById(SHEET_ID);
      var tab = book.getSheetByName(CAFE24_CONNECT_SHEET) || book.insertSheet(CAFE24_CONNECT_SHEET);
      tab.clear();
      tab.getRange('A1').setValue('카페24 대표운영자 계정으로 로그인된 브라우저에서 아래 링크를 눌러 승인해 주세요 (30분 안에).');
      tab.getRange('A2').setFormula('=HYPERLINK("' + url.replace(/"/g, '""') + '","카페24 승인 화면 열기 →")');
      tab.getRange('A4').setValue('다른 분이 승인해야 하면 이 주소를 복사해 전달해 주세요:');
      tab.getRange('A5').setValue(url);
      tab.setColumnWidth(1, 900);
      SpreadsheetApp.getActive() && SpreadsheetApp.getActive().setActiveSheet(tab);
      cafe24Alert_('「' + CAFE24_CONNECT_SHEET + '」 탭에 승인 링크를 적어 두었습니다.'
        + BR1 + 'A2 칸의 링크를 눌러 승인해 주세요 (30분 안에).');
    } catch (again) {
      // 시트에도 못 적으면 마지막 길 — 편집기 실행 로그의 주소를 쓴다
      cafe24Alert_('승인 창을 띄우지 못했습니다: ' + String(error && error.message ? error.message : error)
        + BR2 + 'Apps Script 편집기에서 cafe24Connect 를 실행하면 실행 로그에 승인 주소가 찍힙니다.'
        + BR1 + '그 주소를 카페24 대표운영자로 로그인된 브라우저에 붙여넣어 승인해 주세요 (30분 안에).');
    }
  }
  return url;
}

// doGet 이 부른다. 카페24 가 붙여 보낸 인증코드를 토큰으로 바꿔 둔다.
function cafe24Callback_(p) {
  var ok = false;
  var message;
  try {
    var cache = CacheService.getScriptCache();
    var slot = 'cafe24state:' + String(p.state);
    if (!cache.get(slot)) throw new Error('연결 링크가 만료됐거나 이미 쓰였습니다 — 시트에서 연결하기를 다시 눌러 주세요.');
    cache.remove(slot);
    if (p.error) throw new Error('카페24 가 승인하지 않았습니다: ' + (p.error_description || p.error));
    cafe24TokenAsk_({ grant_type: 'authorization_code', code: String(p.code), redirect_uri: CAFE24_REDIRECT_URI });
    ok = true;
    // 승인 링크는 한 번 쓰면 끝이다. 적어 둔 탭이 있으면 치운다.
    try {
      var book = SpreadsheetApp.openById(SHEET_ID);
      var tab = book.getSheetByName(CAFE24_CONNECT_SHEET);
      if (tab) book.deleteSheet(tab);
    } catch (ignore) { /* 못 지워도 연결은 끝났다 */ }
    message = '카페24 연결됐습니다. 이 창은 닫으셔도 됩니다.<br>'
      + '시트 메뉴 UTM → 카페24 → "지금 한 번 적재" 로 바로 받아 볼 수 있습니다.';
  } catch (error) {
    message = String(error && error.message ? error.message : error)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  }
  return HtmlService.createHtmlOutput('<div style="font:15px sans-serif;padding:24px;line-height:1.7">'
    + '<h3>' + (ok ? '✅' : '⚠️') + ' 카페24</h3><p>' + message + '</p></div>');
}

// ── 부르기 ─────────────────────────────────────────────────────────
function cafe24Query_(params) {
  return Object.keys(params).filter(function (k) {
    return params[k] !== undefined && params[k] !== null && params[k] !== '';
  }).map(function (k) {
    return encodeURIComponent(k) + '=' + encodeURIComponent(params[k]);
  }).join('&');
}

// 401 이면 토큰을 한 번 새로 받아 다시, 429 면 조금 쉬었다 다시 부른다.
// '사용할 수 없는 주소' 같은 일시적인 연결 끊김은 응답 없이 예외로 온다. 몇 초 쉬고 다시 부른다.
var CAFE24_FETCH_TRIES = 4;

function cafe24Get_(url, tried) {
  tried = tried || 0;
  var response = null;
  for (var at = 1; !response; at += 1) {
    try {
      response = UrlFetchApp.fetch(url, {
        headers: { Authorization: 'Bearer ' + cafe24Token_(tried === 1) },
        muteHttpExceptions: true
      });
    } catch (error) {
      if (at >= CAFE24_FETCH_TRIES) throw error;
      Utilities.sleep(2000 * at);
    }
  }
  var code = response.getResponseCode();
  var text = response.getContentText() || '';
  if (code === 401 && tried === 0) return cafe24Get_(url, 1);
  if (code === 429 && tried < 4) {
    Utilities.sleep(3000 * (tried + 1));
    return cafe24Get_(url, tried + 2);
  }
  var body = {};
  try { body = JSON.parse(text); } catch (ignore) { /* 아래 */ }
  if (code !== 200) {
    var why = (body.error && (body.error.message || body.error)) || text.slice(0, 300);
    throw new Error('카페24 (HTTP ' + code + ') ' + url.split('?')[0].replace(/^https:\/\/[^/]+/, '') + ': ' + why);
  }
  return body;
}

// 주문 API 는 초당 2번꼴이 한도다. 하루씩 쪽을 넘기며 연달아 부르므로 사이를 조금 띄운다.
var CAFE24_ADMIN_GAP = 500;
var cafe24LastAdmin = 0;
function cafe24Admin_(path, params) {
  var wait = cafe24LastAdmin + CAFE24_ADMIN_GAP - Date.now();
  if (wait > 0) Utilities.sleep(wait);
  cafe24LastAdmin = Date.now();
  return cafe24Get_('https://' + cafe24Mall_() + '.cafe24api.com/api/v2/admin/' + path + '?' + cafe24Query_(params));
}

var cafe24LastData = 0;
function cafe24Data_(path, params) {
  var wait = cafe24LastData + CAFE24_DATA_GAP - Date.now();
  if (wait > 0) Utilities.sleep(wait);
  cafe24LastData = Date.now();
  params.mall_id = cafe24Mall_();
  return cafe24Get_(CAFE24_DATA_URL + path + '?' + cafe24Query_(params));
}

// 응답의 뿌리 이름(orders · view · sales …)이 API 마다 달라서, 처음 나오는 배열을 목록으로 본다.
function cafe24List_(body) {
  if (Array.isArray(body)) return body;
  var keys = Object.keys(body || {});
  for (var i = 0; i < keys.length; i += 1) if (Array.isArray(body[keys[i]])) return body[keys[i]];
  return [];
}

function cafe24DataAll_(path, params) {
  var all = [];
  for (var page = 0; page < 20; page += 1) {
    params.limit = 1000;
    params.offset = page * 1000;
    var rows = cafe24List_(cafe24Data_(path, params));
    all = all.concat(rows);
    if (rows.length < 1000) break;
  }
  return all;
}

function cafe24Num_(value) {
  var n = Number(value);
  return isNaN(n) ? 0 : n;
}

// ── 날짜 ───────────────────────────────────────────────────────────
function cafe24Day_(time) {
  return Utilities.formatDate(new Date(time), 'Asia/Seoul', 'yyyy-MM-dd');
}

function cafe24Days_(since, until) {
  var days = [];
  var t = Date.parse(since + 'T12:00:00+09:00');
  var end = Date.parse(until + 'T12:00:00+09:00');
  while (t <= end && days.length < 400) {
    days.push(cafe24Day_(t));
    t += 86400000;
  }
  return days;
}

// ── 받기 ───────────────────────────────────────────────────────────
// 주문은 하루씩 받는다. 한 번에 100건 · 건너뛰기 15000 까지라 긴 기간을 한 번에 받으면 잘린다.
function cafe24Orders_(since, until, stamp) {
  var lines = [];
  cafe24Days_(since, until).forEach(function (day) {
    for (var offset = 0; offset <= 15000; offset += 100) {
      var orders = cafe24List_(cafe24Admin_('orders', {
        start_date: day, end_date: day, date_type: 'order_date', embed: 'items', limit: 100, offset: offset
      }));
      orders.forEach(function (order) {
        var paidAmount = (order.actual_order_amount && order.actual_order_amount.payment_amount !== undefined)
          ? order.actual_order_amount.payment_amount : order.payment_amount;
        (order.items || []).forEach(function (item, i) {
          var code = String(item.order_status || '');
          var price = cafe24Num_(item.product_price) + cafe24Num_(item.option_price);
          var quantity = cafe24Num_(item.quantity);
          lines.push([
            String(order.order_date || day).slice(0, 10),
            String(order.order_date || '').slice(11, 19),
            String(order.payment_date || '').slice(0, 10),
            String(order.order_id || ''),
            String(item.order_item_code || ''),
            String(item.product_no || ''),
            String(item.product_code || ''),
            String(item.product_name || ''),
            String(item.option_value || ''),
            quantity,
            price,
            price * quantity,
            code,
            CAFE24_STATUS[code] || CAFE24_STATUS_HEAD[code.charAt(0)] || code,
            order.paid === 'T' ? '결제' : '미결제',
            String(order.order_place_name || ''),
            i === 0 ? cafe24Num_(paidAmount) : '',
            stamp
          ]);
        });
      });
      if (orders.length < 100) break;
    }
  });
  return lines;
}

// 접속통계는 기간을 한 번에, 기기(전체 · PC · 모바일)별로 받아 날짜로 합친다.
function cafe24Visits_(since, until, stamp) {
  var lines = [];
  CAFE24_DEVICES.forEach(function (device) {
    var byDay = {};
    function slot(row) {
      var day = String(row.date || '').slice(0, 10);
      if (!byDay[day]) byDay[day] = { visit: 0, first: 0, again: 0, unique: 0, pv: 0 };
      return byDay[day];
    }
    var base = { start_date: since, end_date: until, device_type: device[0], format_type: 'day' };
    cafe24DataAll_('/visitors/view', JSON.parse(JSON.stringify(base))).forEach(function (row) {
      var s = slot(row);
      s.visit += cafe24Num_(row.visit_count);
      s.first += cafe24Num_(row.first_visit_count);
      s.again += cafe24Num_(row.re_visit_count);
    });
    cafe24DataAll_('/visitors/unique', JSON.parse(JSON.stringify(base))).forEach(function (row) {
      slot(row).unique += cafe24Num_(row.unique_visit_count);
    });
    cafe24DataAll_('/visitors/pageview', JSON.parse(JSON.stringify(base))).forEach(function (row) {
      slot(row).pv += cafe24Num_(row.page_view !== undefined ? row.page_view : row.pageview_count);
    });
    Object.keys(byDay).sort().forEach(function (day) {
      if (!day) return;
      var s = byDay[day];
      lines.push([day, device[1], s.visit, s.first, s.again, s.unique, s.pv, stamp]);
    });
  });
  return lines;
}

// 상품별 판매는 기간 합계로만 오므로 하루씩 물어 날짜를 붙인다.
function cafe24ProductSales_(since, until, stamp) {
  var lines = [];
  cafe24Days_(since, until).forEach(function (day) {
    cafe24DataAll_('/products/sales', { start_date: day, end_date: day }).forEach(function (row) {
      lines.push([day, String(row.product_no || ''), String(row.product_name || ''),
        cafe24Num_(row.order_count), cafe24Num_(row.order_product_count), cafe24Num_(row.order_amount), stamp]);
    });
  });
  return lines;
}

// 주문별 UTM. 기간을 한 번에 물어 1000건씩 넘긴다. 주문일이 비어 오면 그 줄은 버린다 (날짜로 갈아 끼우기 때문).
function cafe24UtmOrders_(since, until, stamp) {
  var lines = [];
  cafe24DataAll_('/sales/orderdetails', {
    start_date: since, end_date: until, device_type: 'total', sort: 'order_id', order: 'asc'
  }).forEach(function (row) {
    var day = String(row.order_date || '').slice(0, 10);
    if (!day) return;
    lines.push([day, String(row.order_id || ''), String(row.ad || ''), String(row.medium || ''),
      String(row.campaign || ''), String(row.content || ''), String(row.keyword || ''),
      String(row.payment_method || ''), cafe24Num_(row.order_amount), stamp]);
  });
  return lines;
}

// ── 시트에 쓰기 ────────────────────────────────────────────────────
// 받은 기간의 줄은 지우고 새로 받은 줄로 바꾼다 (첫 칸이 날짜). 그 밖의 날짜는 그대로 둔다.
// 이 탭들은 스크립트가 통째로 다시 쓴다 — 손으로 적은 칸은 남지 않는다.
function cafe24Replace_(name, headers, since, until, lines) {
  var book = SpreadsheetApp.openById(SHEET_ID);
  var sheet = book.getSheetByName(name) || book.insertSheet(name, book.getNumSheets());
  var width = headers.length;
  var keep = [];
  var last = sheet.getLastRow();
  if (last > 1) {
    keep = sheet.getRange(2, 1, last - 1, width).getValues().filter(function (line) {
      var day = naverDay_(line[0]);
      return day && (day < since || day > until);
    });
  }
  var all = keep.map(function (line) {
    line[0] = naverDay_(line[0]);
    return line;
  }).concat(lines);
  all.sort(function (a, b) { return a[0] < b[0] ? -1 : (a[0] > b[0] ? 1 : 0); });

  sheet.getRange(1, 1, 1, width).setValues([headers]).setFontWeight('bold');
  sheet.setFrozenRows(1);
  if (last > 1) sheet.getRange(2, 1, last - 1, Math.max(width, sheet.getLastColumn())).clearContent();
  if (all.length) {
    sheet.getRange(2, 1, all.length, 1).setNumberFormat('@');   // 날짜를 글자로 둔다 (시트가 바꾸지 않게)
    sheet.getRange(2, 1, all.length, width).setValues(all);
  }
  return lines.length;
}

// ── 적재 ───────────────────────────────────────────────────────────
// 셋 중 하나가 실패해도 나머지는 쌓는다. 무엇이 안 됐는지는 결과 글에 남긴다.
function cafe24Load_(since, until) {
  var lock = LockService.getScriptLock();
  if (!lock.tryLock(30000)) throw new Error('다른 카페24 적재가 도는 중입니다. 잠시 뒤 다시 시도해 주세요.');
  try {
    var stamp = new Date();
    var done = [];
    var failed = [];
    [
      ['주문', CAFE24_ORDER_SHEET, CAFE24_ORDER_HEADERS, cafe24Orders_],
      ['접속통계', CAFE24_VISIT_SHEET, CAFE24_VISIT_HEADERS, cafe24Visits_],
      ['상품별 판매', CAFE24_PRODUCT_SHEET, CAFE24_PRODUCT_HEADERS, cafe24ProductSales_],
      ['UTM 주문', CAFE24_UTM_SHEET, CAFE24_UTM_HEADERS, cafe24UtmOrders_]
    ].forEach(function (job) {
      try {
        var lines = job[3](since, until, stamp);
        cafe24Replace_(job[1], job[2], since, until, lines);
        done.push(job[0] + ' ' + lines.length + '줄');
      } catch (error) {
        failed.push(job[0] + ': ' + String(error && error.message ? error.message : error));
      }
    });
    var message = '카페24 ' + since + ' ~ ' + until + BR1 + '· 받음: ' + (done.join(', ') || '없음')
      + (failed.length ? BR1 + '· 안 됨: ' + failed.join(BR1 + '  ') : '');
    PropertiesService.getScriptProperties().setProperty('CAFE24_LAST_RUN',
      Utilities.formatDate(stamp, 'Asia/Seoul', 'yyyy-MM-dd HH:mm') + ' ' + message);
    if (!done.length) throw new Error(message);
    return message;
  } finally {
    lock.releaseLock();
  }
}

function cafe24Alert_(message) {
  Logger.log(message);
  try { SpreadsheetApp.getUi().alert(message); } catch (ignore) { /* 트리거 · 편집기에서는 로그로만 */ }
  return message;
}

// 아침 트리거가 부른다 (메뉴의 '지금 한 번 적재' 도 같다). 오늘 포함 최근 7일.
function cafe24DailyRun() {
  var now = Date.now();
  var message = cafe24Load_(cafe24Day_(now - (CAFE24_DAYS - 1) * 86400000), cafe24Day_(now));
  return cafe24Alert_(message);
}

// 지난 기간을 채울 때. 한 번에 31일까지 (Apps Script 한 번 실행은 6분까지라).
function cafe24LoadRange() {
  var ui = SpreadsheetApp.getUi();
  var answer = ui.prompt('카페24 기간 정해 적재',
    '시작일과 종료일을 띄어 적어 주세요 (최대 ' + CAFE24_RANGE_MAX + '일)' + BR1 + '예: 2026-09-01 2026-09-30',
    ui.ButtonSet.OK_CANCEL);
  if (answer.getSelectedButton() !== ui.Button.OK) return '';
  var parts = answer.getResponseText().match(/\d{4}-\d{2}-\d{2}/g) || [];
  if (parts.length !== 2 || parts[0] > parts[1]) return cafe24Alert_('날짜를 YYYY-MM-DD YYYY-MM-DD 로 적어 주세요.');
  if (cafe24Days_(parts[0], parts[1]).length > CAFE24_RANGE_MAX) {
    return cafe24Alert_('한 번에 ' + CAFE24_RANGE_MAX + '일까지입니다. 나눠서 적재해 주세요.');
  }
  try {
    return cafe24Alert_(cafe24Load_(parts[0], parts[1]));
  } catch (error) {
    return cafe24Alert_(String(error && error.message ? error.message : error));
  }
}

// ── 아침 자동 적재 ──────────────────────────────────────────────────
// 갱신 토큰이 14일이라, 이게 매일 돌아야 연결이 끊기지 않는다.
function cafe24DailyClear_() {
  var gone = 0;
  ScriptApp.getProjectTriggers().forEach(function (trigger) {
    if (trigger.getHandlerFunction() === CAFE24_DAILY_FN) {
      ScriptApp.deleteTrigger(trigger);
      gone += 1;
    }
  });
  return gone;
}

function cafe24DailyInstall() {
  try {
    cafe24DailyClear_();
    ScriptApp.newTrigger(CAFE24_DAILY_FN).timeBased()
      .atHour(CAFE24_DAILY_HOUR).nearMinute(0).everyDays(1).inTimezone('Asia/Seoul').create();
  } catch (error) {
    return cafe24Alert_(budgetDailyHelp_(error));
  }
  return cafe24Alert_('카페24 아침 자동 적재를 켰습니다.' + BR2
    + '한국 시간 매일 오전 ' + CAFE24_DAILY_HOUR + '시쯤 최근 ' + CAFE24_DAYS + '일 주문 · 접속통계 · 상품별 판매를' + BR1
    + CAFE24_ORDER_SHEET + ' · ' + CAFE24_VISIT_SHEET + ' · ' + CAFE24_PRODUCT_SHEET
    + ' · ' + CAFE24_UTM_SHEET + ' 탭에 다시 씁니다.');
}

function cafe24DailyRemove() {
  var gone;
  try {
    gone = cafe24DailyClear_();
  } catch (error) {
    return cafe24Alert_('트리거를 지우지 못했습니다. Apps Script 의 ⏰ 트리거 화면에서 '
      + CAFE24_DAILY_FN + ' 을 직접 지워 주세요.' + BR2 + budgetDailyHelp_(error));
  }
  return cafe24Alert_(gone ? '카페24 아침 자동 적재를 껐습니다.'
    + BR2 + '14일 넘게 적재가 돌지 않으면 연결이 끊겨 연결하기를 다시 해야 합니다.'
    : '켜져 있는 카페24 자동 적재가 없습니다.');
}

// ── 확인 ───────────────────────────────────────────────────────────
function cafe24Check() {
  var lines = ['카페24 연결 상태', ''];
  var mall = cafe24Prop_('CAFE24_MALL_ID');
  var secret = cafe24Prop_('CAFE24_CLIENT_SECRET');
  lines.push('· CAFE24_MALL_ID : ' + (mall || '(비어 있음)'));
  lines.push('· Client ID : ' + (cafe24Prop_('CAFE24_CLIENT_ID') || CAFE24_CLIENT_ID));
  lines.push('· CAFE24_CLIENT_SECRET : ' + (secret ? secret.length + '자, ' + secret.slice(0, 3) + '… 로 시작' : '(비어 있음)'));
  var until = Number(cafe24Prop_('CAFE24_REFRESH_UNTIL'));
  lines.push('· 연결 : ' + (!cafe24Prop_('CAFE24_REFRESH_TOKEN') ? '아직 안 됨 (연결하기)'
    : until < Date.now() ? '끊김 (연결하기를 다시)'
      : Utilities.formatDate(new Date(until), 'Asia/Seoul', 'yyyy-MM-dd HH:mm') + ' 까지 유지 (적재가 돌 때마다 늘어남)'));
  var auto = ScriptApp.getProjectTriggers().some(function (t) { return t.getHandlerFunction() === CAFE24_DAILY_FN; });
  lines.push('· 아침 자동 적재 : ' + (auto ? '켜짐' : '꺼짐'));
  lines.push('');
  lines.push('마지막 적재: ' + (cafe24Prop_('CAFE24_LAST_RUN') || '없음'));
  return cafe24Alert_(lines.join(BR1));
}

// 응답 모양 보기 — 어제 하루치를 API 마다 조금씩 받아 열 이름과 첫 줄을 로그에 남긴다.
// 주문은 구매자 정보가 섞여 있어 열 이름만 남긴다. (매출통계 API 를 붙일 때 모양을 보려고 둔다)
function cafe24Probe() {
  var day = cafe24Day_(Date.now() - 86400000);
  var out = ['카페24 응답 모양 (' + day + ')'];
  function note(label, run) {
    try {
      out.push('', '■ ' + label, run());
    } catch (error) {
      out.push('', '■ ' + label, '  안 됨: ' + String(error && error.message ? error.message : error));
    }
  }
  note('주문 orders', function () {
    var orders = cafe24List_(cafe24Admin_('orders',
      { start_date: day, end_date: day, date_type: 'order_date', embed: 'items', limit: 1 }));
    if (!orders.length) return '  (그날 주문 없음)';
    return '  주문 열: ' + Object.keys(orders[0]).join(', ')
      + BR1 + '  품목 열: ' + Object.keys((orders[0].items || [])[0] || {}).join(', ');
  });
  [['매출통계 reports/salesvolume', 'reports/salesvolume'],
    ['매출통계 financials/dailysales', 'financials/dailysales']].forEach(function (pair) {
    note(pair[0], function () {
      return '  ' + JSON.stringify(cafe24Admin_(pair[1], { start_date: day, end_date: day })).slice(0, 800);
    });
  });
  [['/visitors/view', {}], ['/visitors/unique', {}], ['/visitors/pageview', {}], ['/products/sales', {}],
    ['/sales/orderdetails', {}], ['/adeffect/addetails', {}], ['/visitpaths/domains', {}]].forEach(function (pair) {
    note('접속통계 ' + pair[0], function () {
      var params = { start_date: day, end_date: day, limit: 50 };
      return '  ' + JSON.stringify(cafe24Data_(pair[0], params)).slice(0, 600);
    });
  });
  var message = out.join(BR1);
  Logger.log(message);
  try {
    SpreadsheetApp.getUi().showModalDialog(HtmlService.createHtmlOutput(
      '<pre style="white-space:pre-wrap;font:12px monospace">'
      + message.replace(/&/g, '&amp;').replace(/</g, '&lt;') + '</pre>').setWidth(760).setHeight(560), '카페24 응답 모양');
  } catch (ignore) { /* 로그로만 */ }
  return message;
}

// ── 카페24 결과 (워크스페이스 '카페24 결과' 화면) ─────────────────────────
// 상품명 · 상품번호를 넣으면 고른 기간의 주문 건수 · 판매 수량을 센다.
// 카페24 를 바로 부르지 않고 아침 적재가 쌓아 둔 카페24주문 탭을 읽는다 — 그래야 빠르고,
// 카페24 호출 한도를 화면이 갉아먹지 않는다. (그래서 오늘 숫자는 마지막 적재 시각까지다)
//
// 세는 법
//   주문 건수   같은 주문번호는 한 번만 센다 (한 주문에 같은 상품 옵션 두 개여도 1건)
//   정상        품목 상태코드가 N 으로 시작하는 것 (입금전 · 배송준비 · 배송완료 …)
//   취소 · 반품  C · R · E 로 시작하는 것. 정상 숫자에는 넣지 않고 옆에 따로 센다
//   매출        판매가(옵션가 포함) × 수량. 쿠폰 · 적립금 할인 전 금액이다
var CAFE24_LOOKUP_PRODUCTS = 200;

// 12/11 속도: 화면 탭마다 필요한 쪽만 센다 (part = 'order' 주문서 · 'ca' 애널리틱스 · 비우면 둘 다).
// 같은 조건은 10분 담아 둔다. 적재 시각이 열쇠에 들어 있어 새로 적재되면 바로 새로 센다.
function cafe24Lookup_(payload) {
  var part = String((payload && payload.part) || '');
  var cache = CacheService.getScriptCache();
  var key = 'c24l|' + Utilities.base64EncodeWebSafe(Utilities.computeDigest(Utilities.DigestAlgorithm.MD5,
    [part, String((payload && payload.q) || ''), String((payload && payload.since) || ''),
      String((payload && payload.until) || ''), cafe24Prop_('CAFE24_LAST_RUN'),
      cafe24Prop_('CAFE24_CA_LAST_RUN'), META_MAKE_BUILD].join('|'), Utilities.Charset.UTF_8));
  if (!(payload && payload.fresh)) {
    var kept = cacheGet_(cache, key);
    if (kept) {
      var old = JSON.parse(kept);
      old.cached = true;
      return old;
    }
  }
  var body = cafe24LookupRun_(payload, part);
  cachePut_(cache, key, JSON.stringify(body), 600);
  return body;
}

function cafe24LookupRun_(payload, part) {
  var since = String((payload && payload.since) || '').slice(0, 10);
  var until = String((payload && payload.until) || '').slice(0, 10);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(since) || !/^\d{4}-\d{2}-\d{2}$/.test(until)) {
    throw new Error('조회 기간이 올바르지 않습니다.');
  }
  if (since > until) throw new Error('시작일이 종료일보다 뒤입니다.');

  // 쉼표로 여러 개를 넣을 수 있다 (하나라도 맞으면 걸린다). 띄어쓰기 · 대소문자는 무시한다.
  var squash = function (text) { return String(text || '').toLowerCase().replace(/\s+/g, ''); };
  var words = String((payload && payload.q) || '').split(',')
    .map(squash).filter(function (one) { return !!one; });
  var hit = function (number, name, code) {
    if (!words.length) return true;
    var plainName = squash(name);
    var plainCode = squash(code);
    return words.some(function (one) {
      if (/^\d+$/.test(one) && one === String(number)) return true;   // 상품번호는 똑같아야
      // 상품코드(P0000BCD)는 한 토막만 넣어도 걸린다 (12/11)
      return plainName.indexOf(one) >= 0 || (plainCode && plainCode.indexOf(one) >= 0);
    });
  };

  var book = SpreadsheetApp.openById(SHEET_ID);
  var sheet = book.getSheetByName(CAFE24_ORDER_SHEET);
  var lastRun = cafe24Prop_('CAFE24_LAST_RUN');
  var empty = { ok: true, since: since, until: until, q: words.join(','), lastRun: lastRun,
    dataSince: '', dataUntil: '', total: { orders: 0, qty: 0, amount: 0, cancelOrders: 0, cancelQty: 0 },
    products: [], url: SHEET_URL_ };
  if (part === 'ca') {
    empty.ca = cafe24LookupCa_(book, since, until);
    return empty;
  }
  if (!sheet || sheet.getLastRow() < 2) {
    empty.notice = '카페24주문 탭이 아직 없습니다 — 시트 메뉴 UTM → 카페24 → "지금 한 번 적재" 를 먼저 눌러 주세요.';
    return empty;
  }

  // 날짜 칸만 먼저 읽어 기간에 걸친 줄만 읽는다. 쓰는 칸은 A~M (날짜 · 주문번호 · 상품번호 · 코드 · 이름 · 수량 · 금액 · 상태)
  var span = cafe24Span_(sheet, since, until);
  var dataSince = span.dataSince;
  var dataUntil = span.dataUntil;
  var grid = span.first < 0 ? [] : sheet.getRange(span.first + 2, 1, span.last - span.first + 1,
    Math.min(13, CAFE24_ORDER_HEADERS.length)).getValues();
  var orders = {};        // 정상 주문번호
  var cancels = {};       // 취소 · 반품 주문번호
  var total = { orders: 0, qty: 0, amount: 0, cancelOrders: 0, cancelQty: 0 };
  var byProduct = {};

  grid.forEach(function (line) {
    var day = naverDay_(line[0]);
    if (!day || day < since || day > until) return;

    var number = String(line[5] || '').trim();
    var name = String(line[7] || '').trim();
    if (!hit(number, name, line[6])) return;

    var orderId = String(line[3] || '');
    var qty = Number(line[9]) || 0;
    var amount = Number(line[11]) || 0;
    var normal = String(line[12] || '').charAt(0) === 'N';

    var key = number || name;
    if (!byProduct[key]) {
      byProduct[key] = { number: number, code: String(line[6] || '').trim(), name: name, orders: {}, qty: 0,
        amount: 0, cancels: {}, cancelQty: 0 };
    }
    var product = byProduct[key];

    if (normal) {
      orders[orderId] = true;
      total.qty += qty;
      total.amount += amount;
      product.orders[orderId] = true;
      product.qty += qty;
      product.amount += amount;
    } else {
      cancels[orderId] = true;
      total.cancelQty += qty;
      product.cancels[orderId] = true;
      product.cancelQty += qty;
    }
  });

  total.orders = Object.keys(orders).length;
  total.cancelOrders = Object.keys(cancels).length;

  var products = Object.keys(byProduct).map(function (key) {
    var one = byProduct[key];
    return { number: one.number, code: one.code, name: one.name, orders: Object.keys(one.orders).length,
      qty: one.qty, amount: one.amount, cancelOrders: Object.keys(one.cancels).length, cancelQty: one.cancelQty };
  }).sort(function (a, b) { return b.qty - a.qty || b.orders - a.orders; });

  // UTM(2시간) 표 · 날짜별 추이는 화면에서 뺐으므로 더는 세지 않는다 (12/11)
  var ca = part === 'order' ? null : cafe24LookupCa_(book, since, until);

  return { ok: true, since: since, until: until, q: words.join(','), lastRun: lastRun,
    dataSince: dataSince, dataUntil: dataUntil, total: total,
    products: products.slice(0, CAFE24_LOOKUP_PRODUCTS), productCount: products.length,
    ca: ca, url: SHEET_URL_ + '#gid=' + sheet.getSheetId(), fetchedAt: new Date().toISOString() };
}

/* 걸린 주문을 카페24UTM주문 탭과 주문번호로 잇는다.
   매출은 UTM 탭의 주문 전체 금액이 아니라 **걸린 상품 몫**(판매가 × 수량)을 쓴다 —
   한 주문에 다른 상품이 같이 담겨 있어도 위 타일 숫자와 맞게 하려고.
   UTM 탭에 없는 주문(적재 전 · 애널리틱스가 못 잡은 주문)은 따로 센다. */
var CAFE24_LOOKUP_UTM_ORDERS = 300;

function cafe24LookupUtm_(book, mine) {
  var ids = Object.keys(mine);
  var out = { groups: [], orders: [], orderCount: ids.length, missing: 0, loaded: false };
  if (!ids.length) return out;
  var sheet = book.getSheetByName(CAFE24_UTM_SHEET);
  if (!sheet || sheet.getLastRow() < 2) return out;
  out.loaded = true;

  var info = {};
  sheet.getRange(2, 1, sheet.getLastRow() - 1, CAFE24_UTM_HEADERS.length).getValues().forEach(function (line) {
    var id = String(line[1] || '').trim();
    if (id && mine[id]) {
      info[id] = { ad: String(line[2] || ''), medium: String(line[3] || ''), campaign: String(line[4] || ''),
        content: String(line[5] || ''), keyword: String(line[6] || '') };
    }
  });

  var groups = {};
  ids.forEach(function (id) {
    var one = mine[id];
    var found = info[id];
    if (!found) out.missing += 1;
    var tag = found || { ad: '', medium: '', campaign: '', content: '', keyword: '' };
    var key = [tag.ad, tag.medium, tag.campaign, tag.content, tag.keyword].join('|');
    if (!groups[key]) {
      groups[key] = { ad: tag.ad, medium: tag.medium, campaign: tag.campaign, content: tag.content,
        keyword: tag.keyword, known: !!found, orders: 0, qty: 0, amount: 0 };
    }
    groups[key].orders += 1;
    groups[key].qty += one.qty;
    groups[key].amount += one.amount;
    out.orders.push({ id: id, day: one.day, products: one.names.join(' · '), qty: one.qty, amount: one.amount,
      ad: tag.ad, medium: tag.medium, campaign: tag.campaign, content: tag.content, keyword: tag.keyword,
      known: !!found });
  });

  out.groups = Object.keys(groups).map(function (key) { return groups[key]; })
    .sort(function (a, b) { return b.orders - a.orders || b.amount - a.amount; });
  out.orders.sort(function (a, b) { return a.day < b.day ? 1 : (a.day > b.day ? -1 : (a.id < b.id ? 1 : -1)); });
  out.orders = out.orders.slice(0, CAFE24_LOOKUP_UTM_ORDERS);
  return out;
}

// ── 카페24 애널리틱스 (기여기간 30일) ─────────────────────────────────
// 카페24 API(/sales/orderdetails)는 같은 방문 안에서 산 주문만 광고에 붙여, 애널리틱스 화면의
// '기여기간 30일' 숫자보다 적다. 30일 숫자는 API 에 없어서 PC 의 get_cafe24_utm.py 가
// 애널리틱스 화면(광고 유입 상세 분석 · 일 단위)이 부르는 내부 API 를 읽어 이 탭에 쌓는다.
// 한 줄 = 날짜 × 채널 × 유형 × 캠페인 × 세부항목 × 키워드. 엑셀 다운로드와 같은 칸이다.
var CAFE24_CA_SHEET = '카페24UTM30일';
var CAFE24_CA_HEADERS = ['날짜', '채널', '채널명', '유형', '캠페인', '세부항목', '키워드',
  '매출액', '배송비', '구매건수', '유입수', '구매전환율', '적재시각'];

// 30일 기여는 지난 날짜 숫자도 나중에 바뀐다. 그래서 받은 날짜는 통째로 지우고 새로 쓴다.
// 스크립트는 날짜 묶음의 첫 조각에 clear(그 날짜들)를 실어 보낸다.
function cafe24CaAppend_(payload) {
  var rows = payload.rows || [];
  var clear = (payload.clear || []).map(function (day) { return String(day).slice(0, 10); });
  if (!rows.length && !clear.length) return { ok: false, error: '적재할 줄이 없습니다.' };

  var lock = LockService.getScriptLock();
  if (!lock.tryLock(60000)) {
    return { ok: false, error: '다른 곳에서 적재하는 중입니다. 잠시 뒤 다시 시도해 주세요.' };
  }
  try {
    var book = SpreadsheetApp.openById(SHEET_ID);
    var sheet = book.getSheetByName(CAFE24_CA_SHEET);
    if (!sheet) {
      sheet = book.insertSheet(CAFE24_CA_SHEET, book.getNumSheets());
      sheet.getRange(1, 1, 1, CAFE24_CA_HEADERS.length).setValues([CAFE24_CA_HEADERS]).setFontWeight('bold');
      sheet.setFrozenRows(1);
      sheet.getRange('A:A').setNumberFormat('@');   // 날짜를 글자로 둔다 (시간대에 밀리지 않게)
    }

    var removed = 0;
    if (clear.length && sheet.getLastRow() > 1) {
      var drop = {};
      clear.forEach(function (day) { drop[day] = true; });
      var days = sheet.getRange(2, 1, sheet.getLastRow() - 1, 1).getValues();
      // 이어진 줄끼리 묶어 아래부터 지운다 (위부터 지우면 줄 번호가 밀린다)
      var runs = [];
      days.forEach(function (line, i) {
        if (!drop[naverDay_(line[0])]) return;
        var row = i + 2;
        var last = runs[runs.length - 1];
        if (last && last[0] + last[1] === row) last[1] += 1;
        else runs.push([row, 1]);
      });
      for (var r = runs.length - 1; r >= 0; r -= 1) {
        sheet.deleteRows(runs[r][0], runs[r][1]);
        removed += runs[r][1];
      }
    }

    if (rows.length) {
      var stamp = new Date();
      var grid = rows.map(function (row) {
        return [String(row.date || '').slice(0, 10), String(row.channel || ''), String(row.channelName || ''),
          String(row.medium || ''), String(row.campaign || ''), String(row.content || ''), String(row.term || ''),
          Number(row.amount || 0), Number(row.deliveryFee || 0), Number(row.orders || 0), Number(row.inflow || 0),
          Number(row.purchaseRate || 0), stamp];
      });
      grid.sort(function (a, b) { return a[0] < b[0] ? -1 : a[0] > b[0] ? 1 : 0; });
      // 날짜 차례로 둔다 — 카페24 결과가 기간에 걸친 줄만 읽을 수 있게 (cafe24Span_)
      // 보통은 최근 날짜를 지우고 뒤에 붙이므로 이미 차례가 맞다. 시트 전체(5만 줄) 정렬은
      // 붙일 줄이 맨 끝 날짜보다 앞설 때만 한다 (매번 하던 것이 적재를 느리게 했다).
      var tail = sheet.getLastRow();
      var unsorted = tail > 1 && naverDay_(sheet.getRange(tail, 1).getValue()) > grid[0][0];
      sheet.getRange(tail + 1, 1, grid.length, CAFE24_CA_HEADERS.length).setValues(grid);
      if (unsorted) {
        sheet.getRange(2, 1, sheet.getLastRow() - 1, CAFE24_CA_HEADERS.length).sort(1);
      }
    }
    PropertiesService.getScriptProperties().setProperty('CAFE24_CA_LAST_RUN', new Date().toISOString());
    return { ok: true, added: rows.length, removed: removed };
  } finally {
    lock.releaseLock();
  }
}

/* 카페24 30일 적재가 멈췄는지 (화면이 열릴 때마다 묻는다).
   GFA 와 같은 까닭이다 — PC 의 크롬이 닫히거나 카페24 관리자 로그인이 풀리면 조용히 멈춘다.
   2026-10-08 부터 두 달을 그렇게 흘렸다. 탭을 훑지 않고 적재 때 남기는 속성 한 칸만 본다. */
function cafe24Fresh_() {
  var last = cafe24Prop_('CAFE24_CA_LAST_RUN');
  var when = last ? new Date(last).getTime() : 0;
  if (!when || isNaN(when)) when = 0;
  return {
    ok: true,
    source: 'cafe24',
    loadedAt: when ? new Date(when).toISOString() : '',
    hours: when ? Math.floor((Date.now() - when) / 3600000) : null,
    checkedAt: new Date().toISOString()
  };
}

/* 카페24 결과 화면용 — 고른 기간의 30일 기여 숫자를 UTM 조합별로 더한다.
   애널리틱스는 상품을 모르므로 상품 검색과는 상관없이 기간 전체를 준다.
   (유입수는 날짜별 값을 더한 것이라 화면의 '조회 기간 전체' 와 조금 다를 수 있다 — 같은 사람이
   여러 날 들어오면 화면은 한 번, 여기는 날마다 센다) */
var CAFE24_CA_GROUPS = 500;

function cafe24LookupCa_(book, since, until) {
  var out = { groups: [], loaded: false, dataSince: '', dataUntil: '', lastRun: cafe24Prop_('CAFE24_CA_LAST_RUN'),
    total: { orders: 0, amount: 0, inflow: 0 }, groupCount: 0 };
  var sheet = book.getSheetByName(CAFE24_CA_SHEET);
  if (!sheet || sheet.getLastRow() < 2) return out;
  out.loaded = true;

  var groups = {};
  var span = cafe24Span_(sheet, since, until);
  out.dataSince = span.dataSince;
  out.dataUntil = span.dataUntil;
  (span.first < 0 ? [] : sheet.getRange(span.first + 2, 1, span.last - span.first + 1, 11).getValues())
    .forEach(function (line) {
    var day = naverDay_(line[0]);
    if (!day || day < since || day > until) return;
    var tag = { channel: String(line[1] || ''), medium: String(line[3] || ''), campaign: String(line[4] || ''),
      content: String(line[5] || ''), term: String(line[6] || '') };
    var key = [tag.channel, tag.medium, tag.campaign, tag.content, tag.term].join('|');
    if (!groups[key]) {
      groups[key] = { channel: tag.channel, medium: tag.medium, campaign: tag.campaign, content: tag.content,
        term: tag.term, orders: 0, amount: 0, inflow: 0 };
    }
    var one = groups[key];
    one.amount += Number(line[7]) || 0;
    one.orders += Number(line[9]) || 0;
    one.inflow += Number(line[10]) || 0;
    out.total.amount += Number(line[7]) || 0;
    out.total.orders += Number(line[9]) || 0;
    out.total.inflow += Number(line[10]) || 0;
  });

  var list = Object.keys(groups).map(function (key) { return groups[key]; })
    .filter(function (one) { return one.orders > 0 || one.inflow > 0; })
    .sort(function (a, b) { return b.orders - a.orders || b.amount - a.amount || b.inflow - a.inflow; });
  out.groupCount = list.length;
  out.groups = list.slice(0, CAFE24_CA_GROUPS);
  return out;
}

/* 12/11 속도: 날짜 칸(A) 하나만 읽어 기간에 걸친 첫 줄 · 끝 줄을 찾는다.
   카페24주문 · 카페24UTM30일 탭은 날짜 차례로 쌓이므로 그 사이만 읽으면 된다
   (차례가 섞여 있어도 첫 · 끝 사이를 읽고 줄마다 날짜를 다시 보니 숫자는 맞다). */
function cafe24Span_(sheet, since, until) {
  var out = { first: -1, last: -1, dataSince: '', dataUntil: '' };
  var count = sheet.getLastRow() - 1;
  if (count < 1) return out;
  var days = sheet.getRange(2, 1, count, 1).getValues();
  for (var i = 0; i < days.length; i += 1) {
    var day = naverDay_(days[i][0]);
    if (!day) continue;
    if (!out.dataSince || day < out.dataSince) out.dataSince = day;
    if (!out.dataUntil || day > out.dataUntil) out.dataUntil = day;
    if (day < since || day > until) continue;
    if (out.first < 0) out.first = i;
    out.last = i;
  }
  return out;
}

var SHEET_URL_ = 'https://docs.google.com/spreadsheets/d/' + SHEET_ID + '/edit';

// ── 개인프로젝트 · 이정민 — 광고소재 트래킹 (12/11) ─────────────────────
// 미닉스 메타 계정에서 캠페인 이름에 campaignWord(기본 '플렌더' · 김서영 화면은 '시프트', 화면에서 바꿈)가 들어 있고
// 광고세트 이름에 adsetWords(기본 '비밀특가' · 'secret') 중 하나가 든 광고세트를
// **날짜별로** 받는다 (time_increment=1). 같은 기간 카페24주문 탭에서 상품명 · 코드에
// product(기본 상품코드 P0000BHI)가 든 주문을 날짜별로 센다. 일 · 주 · 월로 묶는 것은 화면이 한다.
var SECRET_TRACK_ACCOUNT = 'act_370223898721955';

function secretTrack_(payload) {
  var since = String((payload && payload.since) || '').slice(0, 10);
  var until = String((payload && payload.until) || '').slice(0, 10);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(since) || !/^\d{4}-\d{2}-\d{2}$/.test(until)) {
    throw new Error('조회 기간이 올바르지 않습니다.');
  }
  if (since > until) throw new Error('시작일이 종료일보다 뒤입니다.');
  var account = String((payload && payload.account) || SECRET_TRACK_ACCOUNT);
  if (account.indexOf('act_') !== 0) account = 'act_' + account;
  var campaignWord = String((payload && payload.campaignWord) || '플렌더').trim();
  var adsetWords = ((payload && payload.adsetWords) || ['비밀특가', 'secret'])
    .map(function (one) { return String(one || '').toLowerCase().replace(/\s+/g, ''); })
    .filter(function (one) { return !!one; });
  var product = String((payload && payload.product) || 'P0000BHI');

  // 미리 받아 두기 (12/15) — 마지막으로 본 조건을 적어 두면 30분마다 뒤에서 새로 받아 담아 둔다
  if (!payload.warm) secretWarmNote_({ account: account, since: since, until: until, product: product,
    campaignWord: campaignWord, adsetWords: adsetWords });

  var cache = CacheService.getScriptCache();
  var key = 'secret|' + Utilities.base64EncodeWebSafe(Utilities.computeDigest(Utilities.DigestAlgorithm.MD5,
    [account, since, until, campaignWord, adsetWords.join(','), product, cafe24Prop_('CAFE24_LAST_RUN'),
      META_MAKE_BUILD].join('|'), Utilities.Charset.UTF_8));
  if (!payload.refresh) {
    var hit = cacheGet_(cache, key);
    if (hit) {
      var old = JSON.parse(hit);
      old.cached = true;
      return old;
    }
  }

  var took = {};
  var clock = Date.now();
  var lap = function (name) { took[name] = Date.now() - clock; clock = Date.now(); };

  // 메타는 넓은 기간을 한 번 받아 두고 고른 날짜만 잘라 쓴다 (12/15) — 기간을 바꿔도 메타는 다시 안 묻는다
  var meta = secretMeta_(account, campaignWord, adsetWords, since, until, !!payload.refresh);
  var days = meta.days;
  var setAds = meta.setAds;
  var adNames = {};
  Object.keys(setAds).forEach(function (id) { setAds[id].forEach(function (name) { adNames[name] = true; }); });
  took.metaCached = meta.cached;
  lap('meta');

  // 카페24 두 탭도 메타처럼 넓은 기간을 날짜별로 담아 두고 잘라 쓴다 (12/15 속도 — 한 번에 15초 넘게 걸렸다)
  var book = null;
  var openBook = function () { if (!book) book = SpreadsheetApp.openById(SHEET_ID); return book; };
  var fresh = !!payload.warm;   // 30분마다 미리 받기만 시트를 새로 읽는다. 카페24가 새로 쌓이면 열쇠가 바뀌어 저절로 새로 읽는다
  var cafe = secretCafe24Wide_(since, until, product, openBook, fresh);
  lap('cafe24');
  // 카페24 애널리틱스 유입수 — 이 광고세트들의 광고명이 utm_content 인 줄만 (12/11)
  try {
    cafe.inflow = secretInflowWide_(meta.allAds, adNames, since, until, openBook, fresh);
  } catch (error) {
    cafe.inflow = { days: [], byAd: {}, ads: 0, error: String((error && error.message) || error) };
  }
  cafe.setAds = setAds;
  lap('inflow');
  var result = { ok: true, account: account, since: since, until: until,
    campaignWord: campaignWord, adsetWords: adsetWords, product: product,
    meta: days, cafe24: cafe, took: took, fetchedAt: new Date().toISOString() };
  // 30분마다 뒤에서 새로 받으므로 1시간 담아 둔다 — 화면을 열면 늘 담아 둔 값이 바로 나온다 (12/15)
  cachePut_(cache, key, JSON.stringify(result), days.length ? 3600 : 30);
  return result;
}

/* 메타 광고세트 날짜별 숫자 — **넓은 기간**(오늘부터 SECRET_WIDE_DAYS 일 전 ~ 오늘)을 한 번 받아 담아 두고
   고른 기간만 잘라 준다 (12/15). 열쇠는 계정 · 캠페인명 · 광고세트명뿐이라 누가 어떤 기간을 골라도 같은 값을 쓴다.
   30분마다 미리 받기(secretWarm)가 refresh 로 새로 받는다. 너무 커서 못 담으면 그때그때 받는다. */
var SECRET_WIDE_DAYS = 150;

function secretMeta_(account, campaignWord, adsetWords, since, until, refresh) {
  var cache = CacheService.getScriptCache();
  var key = 'secretMeta|' + Utilities.base64EncodeWebSafe(Utilities.computeDigest(Utilities.DigestAlgorithm.MD5,
    [account, campaignWord, adsetWords.join(','), META_MAKE_BUILD].join('|'), Utilities.Charset.UTF_8));
  var today = Utilities.formatDate(new Date(), 'Asia/Seoul', 'yyyy-MM-dd');
  var wide = null;
  if (!refresh) {
    var hit = cacheGet_(cache, key);
    if (hit) {
      try { wide = JSON.parse(hit); } catch (ignore) { wide = null; }
      if (wide && !(wide.from <= since && wide.to >= until)) wide = null;
    }
  }
  var cached = !!wide;
  if (!wide) {
    var from = Utilities.formatDate(new Date(Date.now() - SECRET_WIDE_DAYS * 86400000), 'Asia/Seoul', 'yyyy-MM-dd');
    if (since < from) from = since;
    var to = until > today ? until : today;
    var got = secretMetaFetch_(account, campaignWord, adsetWords, from, to);
    wide = { from: from, to: to, at: Date.now(), days: got.days, setAds: got.setAds };
    cachePut_(cache, key, JSON.stringify(wide), 3600);
  }
  var days = wide.days.filter(function (one) { return one.day >= since && one.day <= until; });
  var live = {};
  days.forEach(function (one) { live[one.adsetId] = true; });
  var setAds = {};
  var allAds = {};
  Object.keys(wide.setAds || {}).forEach(function (id) {
    if (live[id]) setAds[id] = wide.setAds[id];
    (wide.setAds[id] || []).forEach(function (name) { allAds[name] = true; });
  });
  return { days: days, setAds: setAds, allAds: allAds, cached: cached };
}

/* 카페24 넓게 담아 두기 (12/15) — 오늘부터 SECRET_WIDE_DAYS 일 전 ~ 오늘을 날짜별로 한 번 세어 담아 두고
   고른 기간만 잘라 준다. 열쇠에 카페24 마지막 적재 시각이 들어 있어 새로 쌓이면 저절로 다시 센다.
   담아 둔 날짜별 숫자를 더하는 것이라 기간마다 시트를 읽은 것과 숫자가 같다. */
function secretWideRange_(since, until) {
  var today = Utilities.formatDate(new Date(), 'Asia/Seoul', 'yyyy-MM-dd');
  var from = Utilities.formatDate(new Date(Date.now() - SECRET_WIDE_DAYS * 86400000), 'Asia/Seoul', 'yyyy-MM-dd');
  return { from: since < from ? since : from, to: until > today ? until : today };
}

function secretWideKey_(name, parts) {
  return name + '|' + Utilities.base64EncodeWebSafe(Utilities.computeDigest(Utilities.DigestAlgorithm.MD5,
    parts.concat([META_MAKE_BUILD]).join('|'), Utilities.Charset.UTF_8));
}

function secretCafe24Wide_(since, until, product, openBook, fresh) {
  var cache = CacheService.getScriptCache();
  var key = secretWideKey_('secretC24', [product, cafe24Prop_('CAFE24_LAST_RUN')]);
  var wide = null;
  if (!fresh) {
    try { wide = JSON.parse(cacheGet_(cache, key) || 'null'); } catch (ignore) { wide = null; }
    if (wide && !(wide.from <= since && wide.to >= until)) wide = null;
  }
  if (!wide) {
    var range = secretWideRange_(since, until);
    wide = secretCafe24Days_(range.from, range.to, product, openBook());
    wide.from = range.from;
    wide.to = range.to;
    cachePut_(cache, key, JSON.stringify(wide), 21600);
  }
  return { days: wide.days.filter(function (one) { return one.day >= since && one.day <= until; }),
    lastRun: wide.lastRun, dataSince: wide.dataSince, dataUntil: wide.dataUntil, notice: wide.notice };
}

// allAds — 넓은 기간 광고세트들의 광고명 전부 (담아 둘 때 쓴다) · adNames — 고른 기간 광고세트의 광고명 (잘라 낼 때 쓴다)
function secretInflowWide_(allAds, adNames, since, until, openBook, fresh) {
  var names = Object.keys(allAds || {}).sort();
  Object.keys(adNames).forEach(function (name) { if (!allAds || !allAds[name]) names.push(name); });
  var cache = CacheService.getScriptCache();
  var key = secretWideKey_('secretCA', [names.join(','), cafe24Prop_('CAFE24_CA_LAST_RUN')]);
  var wide = null;
  if (!fresh) {
    try { wide = JSON.parse(cacheGet_(cache, key) || 'null'); } catch (ignore) { wide = null; }
    if (wide && !(wide.from <= since && wide.to >= until)) wide = null;
  }
  if (!wide) {
    var range = secretWideRange_(since, until);
    var every = {};
    names.forEach(function (name) { every[name] = true; });
    wide = secretInflow_(every, range.from, range.to, openBook(), true);
    wide.from = range.from;
    wide.to = range.to;
    delete wide.byAd;
    delete wide.days;
    cachePut_(cache, key, JSON.stringify(wide), 21600);
  }
  var out = { days: [], byAd: {}, ads: Object.keys(adNames).length, lastRun: wide.lastRun,
    dataSince: wide.dataSince, dataUntil: wide.dataUntil };
  Object.keys(wide.dayAd || {}).sort().forEach(function (day) {
    if (day < since || day > until) return;
    var sum = null;
    var row = wide.dayAd[day];
    Object.keys(row).forEach(function (name) {
      if (!adNames[name]) return;
      var v = row[name];   // [유입수, 구매건수, 매출액]
      if (!sum) sum = { day: day, inflow: 0, caOrders: 0, caAmount: 0 };
      sum.inflow += v[0]; sum.caOrders += v[1]; sum.caAmount += v[2];
      if (!out.byAd[name]) out.byAd[name] = { inflow: 0, caOrders: 0, caAmount: 0 };
      out.byAd[name].inflow += v[0]; out.byAd[name].caOrders += v[1]; out.byAd[name].caAmount += v[2];
    });
    if (sum) out.days.push(sum);
  });
  return out;
}

function secretMetaFetch_(account, campaignWord, adsetWords, since, until) {
  META_TOKEN_ACCOUNT = account.replace(/^act_/, '');
  var squash = function (text) { return String(text || '').toLowerCase().replace(/\s+/g, ''); };

  /* 12/11 속도 — 예전에는 계정 전체를 날짜별로 31일씩 차례로 물어 2분이 넘었다.
     ① 기간 합계(날짜 쪼개기 없이) 한 번으로 광고세트만 찾고
     ② 걸린 광고세트마다 날짜별 숫자 · 광고명을 **한꺼번에**(fetchAll) 묻는다. */
  var found = graphAll_('/' + account + '/insights', {
    level: 'adset', fields: 'adset_id,adset_name,campaign_name', limit: 500,
    time_range: JSON.stringify({ since: since, until: until }),
    filtering: campaignWord
      ? JSON.stringify([{ field: 'campaign.name', operator: 'CONTAIN', value: campaignWord }]) : ''
  }, 10);
  var ids = [];
  found.forEach(function (row) {
    if (campaignWord && squash(row.campaign_name).indexOf(squash(campaignWord)) < 0) return;
    var name = squash(row.adset_name);
    if (adsetWords.length && !adsetWords.some(function (one) { return name.indexOf(one) >= 0; })) return;
    var id = String(row.adset_id || '');
    if (id && ids.indexOf(id) < 0) ids.push(id);
  });

  var fields = 'account_id,adset_id,adset_name,campaign_id,campaign_name,spend,impressions,clicks,reach,frequency,'
    + 'inline_link_clicks,actions,catalog_segment_actions,action_values,catalog_segment_value';
  var daily = function (id) {
    return { fields: fields, time_range: JSON.stringify({ since: since, until: until }), time_increment: 1,
      limit: 500, use_unified_attribution_setting: 'true', action_attribution_windows: META_WINDOWS.join(',') };
  };
  var jobs = [];
  ids.forEach(function (id) {
    jobs.push({ key: 'd' + id, path: '/' + id + '/insights', params: daily(id) });
    jobs.push({ key: 'a' + id, path: '/' + id + '/ads', params: { fields: 'name', limit: 500 } });
  });
  var got = graphMany_(jobs);
  var rows = [];
  var adNames = {};
  var setAds = {};   // 광고세트 → 그 안의 광고명 (카페24 UTM 세부항목과 맞춰 광고세트별로 더한다)
  ids.forEach(function (id) {
    var body = got['d' + id];
    var part = (body && body.data && !(body.paging && body.paging.next)) ? body.data
      : graphAll_('/' + id + '/insights', daily(id), 20);   // 못 받았거나 쪽이 더 있으면 제대로 다시
    rows = rows.concat(part);
    var ads = got['a' + id];
    var list = (ads && ads.data && !(ads.paging && ads.paging.next)) ? ads.data
      : graphAll_('/' + id + '/ads', { fields: 'name', limit: 500 }, 10);
    list.forEach(function (one) {
      var name = String(one.name || '').trim().toLowerCase();
      if (name) adNames[name] = true;
      if (name) {
        if (!setAds[id]) setAds[id] = [];
        if (setAds[id].indexOf(name) < 0) setAds[id].push(name);
      }
    });
  });

  var days = rows.map(function (row) {
    var one = metrics_(row, {
      day: String(row.date_start || '').slice(0, 10),
      adsetId: String(row.adset_id || ''),
      adsetName: row.adset_name || '',
      campaignId: String(row.campaign_id || ''),
      campaignName: row.campaign_name || ''
    }, '');
    delete one.windows;
    return one;
  }).sort(function (a, b) { return a.day < b.day ? -1 : (a.day > b.day ? 1 : 0); });
  return { days: days, setAds: setAds };
}

/* ── 이정민 — 미리 받아 두기 (12/15) ──────────────────────────────────
   처음 열 때 메타 광고세트 날짜별 숫자 · 카페24 두 탭을 새로 읽느라 오래 걸렸다.
   화면이 마지막으로 물은 조건(계정 · 기간 · 상품)을 적어 두고, 30분마다 트리거가
   같은 조건으로 새로 받아 캐시에 담는다. 종료일이 '오늘'이었으면 날이 바뀌면 오늘로 민다.
   트리거는 처음 물을 때 저절로 하나 켠다 (이미 있으면 그대로). */
var SECRET_WARM_FN = 'secretWarm';

function secretWarmNote_(ask) {
  try {
    var props = PropertiesService.getScriptProperties();
    var today = Utilities.formatDate(new Date(), 'Asia/Seoul', 'yyyy-MM-dd');
    ask.toToday = ask.until >= today;
    ask.at = Date.now();
    // 화면(캠페인 · 광고세트 기준)마다 마지막 조건 하나씩 — 이정민 · 김서영 (12/15). 오래된 것부터 4개만 남긴다
    var asks = {};
    try { asks = JSON.parse(props.getProperty('SECRET_WARM_ASKS') || '{}') || {}; } catch (ignore) { asks = {}; }
    asks[ask.campaignWord + '|' + ask.adsetWords.join(',')] = ask;
    var names = Object.keys(asks).sort(function (a, b) { return asks[b].at - asks[a].at; });
    names.slice(4).forEach(function (name) { delete asks[name]; });
    props.setProperty('SECRET_WARM_ASKS', JSON.stringify(asks));
    if (props.getProperty('SECRET_WARM_ON') === '1') return;
    var has = ScriptApp.getProjectTriggers().some(function (one) { return one.getHandlerFunction() === SECRET_WARM_FN; });
    if (!has) ScriptApp.newTrigger(SECRET_WARM_FN).timeBased().everyMinutes(30).create();
    props.setProperty('SECRET_WARM_ON', '1');
  } catch (error) { /* 거들기다 — 못 켜도 조회는 그대로 */ }
}

function secretWarm() {
  var asks = {};
  try { asks = JSON.parse(PropertiesService.getScriptProperties().getProperty('SECRET_WARM_ASKS') || '{}') || {}; } catch (ignore) { return; }
  var today = Utilities.formatDate(new Date(), 'Asia/Seoul', 'yyyy-MM-dd');
  Object.keys(asks).forEach(function (name) {
    var ask = asks[name];
    try {
      secretTrack_({ account: ask.account, since: ask.since, until: ask.toToday ? today : ask.until, product: ask.product,
        campaignWord: ask.campaignWord, adsetWords: ask.adsetWords, refresh: true, warm: true });
    } catch (error) { /* 하나가 실패해도 나머지는 받는다 */ }
  });
}

function secretWarmRemove() {
  ScriptApp.getProjectTriggers().forEach(function (one) {
    if (one.getHandlerFunction() === SECRET_WARM_FN) ScriptApp.deleteTrigger(one);
  });
  PropertiesService.getScriptProperties().deleteProperty('SECRET_WARM_ON');
}

/* 카페24 애널리틱스(카페24UTM30일 탭)의 유입수를 날짜별로 센다 (12/11).
   메타 광고 링크의 utm_content 는 광고명이다. 그래서 고른 광고세트의 광고명(adNames)과
   콘텐츠 칸이 똑같은 줄만 더한다 (대소문자 · 앞뒤 띄어쓰기는 무시).
   함께 오는 구매건수 · 매출액은 애널리틱스가 30일 기여로 센 값이다.
   탭이 5만 줄이 넘어 **쓰는 칸만** 따로 읽는다 (11칸을 통째로 읽으면 20초 걸렸다). */
function secretInflow_(adNames, since, until, book, withDayAd) {
  // byAd — 세부항목(= 광고명, 소문자)마다 기간 합계. 광고세트별 표의 소재 줄 · 광고세트 줄에 쓴다 (12/11)
  var out = { days: [], byAd: {}, ads: Object.keys(adNames).length, lastRun: cafe24Prop_('CAFE24_CA_LAST_RUN'),
    dataSince: '', dataUntil: '' };
  var sheet = (book || SpreadsheetApp.openById(SHEET_ID)).getSheetByName(CAFE24_CA_SHEET);
  if (!out.ads || !sheet || sheet.getLastRow() < 2) return out;
  var span = cafe24Span_(sheet, since, until);
  out.dataSince = span.dataSince;
  out.dataUntil = span.dataUntil;
  if (span.first < 0) return out;
  var top = span.first + 2;
  var count = span.last - span.first + 1;
  var content = sheet.getRange(top, 6, count, 1).getValues();
  var hits = [];
  var hitName = {};
  content.forEach(function (line, i) {
    var name = String(line[0] || '').trim().toLowerCase();
    if (adNames[name]) { hits.push(i); hitName[i] = name; }
  });
  if (!hits.length) return out;
  // 걸린 줄이 있는 구간만 날짜 · 매출 · 구매 · 유입 칸을 읽는다
  var lo = hits[0];
  var hi = hits[hits.length - 1];
  var dates = sheet.getRange(top + lo, 1, hi - lo + 1, 1).getValues();
  var nums = sheet.getRange(top + lo, 8, hi - lo + 1, 4).getValues();   // 매출액 · 배송비 · 구매건수 · 유입수
  var byDay = {};
  hits.forEach(function (i) {
    var at = i - lo;
    var day = naverDay_(dates[at][0]);
    if (!day || day < since || day > until) return;
    if (!byDay[day]) byDay[day] = { day: day, inflow: 0, caOrders: 0, caAmount: 0 };
    byDay[day].inflow += Number(nums[at][3]) || 0;
    byDay[day].caOrders += Number(nums[at][2]) || 0;
    byDay[day].caAmount += Number(nums[at][0]) || 0;
    var name = hitName[i];
    if (!out.byAd[name]) out.byAd[name] = { inflow: 0, caOrders: 0, caAmount: 0 };
    out.byAd[name].inflow += Number(nums[at][3]) || 0;
    out.byAd[name].caOrders += Number(nums[at][2]) || 0;
    out.byAd[name].caAmount += Number(nums[at][0]) || 0;
    if (withDayAd) {   // 날짜 · 광고명마다 [유입수, 구매건수, 매출액] — 넓게 담아 두고 기간만 잘라 쓸 때 (12/15)
      if (!out.dayAd) out.dayAd = {};
      if (!out.dayAd[day]) out.dayAd[day] = {};
      var cell = out.dayAd[day][name] || (out.dayAd[day][name] = [0, 0, 0]);
      cell[0] += Number(nums[at][3]) || 0;
      cell[1] += Number(nums[at][2]) || 0;
      cell[2] += Number(nums[at][0]) || 0;
    }
  });
  out.days = Object.keys(byDay).sort().map(function (day) { return byDay[day]; });
  return out;
}

// 카페24주문 탭 — 상품명 · 상품코드에 product 가 든 주문(또는 상품번호가 같은 주문)을 날짜별로 센다.
// 쉼표로 여러 말을 넣을 수 있다. 찾는 법 · 세는 법은 카페24 결과(cafe24LookupRun_)와 같다 (12/11).
function secretCafe24Days_(since, until, product, book) {
  var out = { days: [], lastRun: cafe24Prop_('CAFE24_LAST_RUN'), dataSince: '', dataUntil: '', notice: '' };
  var squash = function (text) { return String(text || '').toLowerCase().replace(/\s+/g, ''); };
  var words = String(product || '').split(',').map(squash).filter(function (one) { return !!one; });
  var sheet = (book || SpreadsheetApp.openById(SHEET_ID)).getSheetByName(CAFE24_ORDER_SHEET);
  if (!sheet || sheet.getLastRow() < 2) {
    out.notice = '카페24주문 탭이 아직 없습니다.';
    return out;
  }
  var span = cafe24Span_(sheet, since, until);
  out.dataSince = span.dataSince;
  out.dataUntil = span.dataUntil;
  if (span.first < 0) return out;
  var grid = sheet.getRange(span.first + 2, 1, span.last - span.first + 1, 13).getValues();
  var byDay = {};
  grid.forEach(function (line) {
    var day = naverDay_(line[0]);
    if (!day || day < since || day > until) return;
    var name = squash(line[7]);
    var code = squash(line[6]);
    var number = String(line[5] || '').trim();
    if (words.length && !words.some(function (one) {
      if (/^\d+$/.test(one) && one === number) return true;   // 상품번호는 똑같아야
      return name.indexOf(one) >= 0 || (code && code.indexOf(one) >= 0);
    })) return;
    if (!byDay[day]) byDay[day] = { day: day, orders: {}, qty: 0, amount: 0, cancels: {}, cancelQty: 0 };
    var one = byDay[day];
    var orderId = String(line[3] || '');
    var qty = Number(line[9]) || 0;
    if (String(line[12] || '').charAt(0) === 'N') {
      one.orders[orderId] = true;
      one.qty += qty;
      one.amount += Number(line[11]) || 0;
    } else {
      one.cancels[orderId] = true;
      one.cancelQty += qty;
    }
  });
  out.days = Object.keys(byDay).sort().map(function (day) {
    var one = byDay[day];
    return { day: day, orders: Object.keys(one.orders).length, qty: one.qty, amount: one.amount,
      cancelOrders: Object.keys(one.cancels).length, cancelQty: one.cancelQty };
  });
  return out;
}
