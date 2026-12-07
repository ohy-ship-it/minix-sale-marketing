lucide.createIcons();

const creativeBoard = document.querySelector('#creative-board');
if (creativeBoard) {
  const STATUS_OPTIONS = [
    ['요청', 'green'],
    ['진행 중', 'blue'],
    ['전달 완료', 'yellow'],
    ['최종 완료(세팅)', 'default'],
    ['홀딩/리터치', 'brown'],
  ];
  const MEDIA_OPTIONS = [
    ['브랜드검색', 'yellow'], ['메타', 'green'], ['GFA-피드', 'pink'], ['GFA-스마트채널', 'gray'],
    ['GFA-쇼핑소식', 'blue'], ['구글-디맨드젠', 'red'], ['카카오-비즈보드', 'brown'], ['카카오-디스플레이', 'purple'],
    ['자사몰-페이지(썸네일+행사배너)', 'orange'], ['카카오-친구채널(프로필+홈소식)', 'default'], ['토스-쇼핑라이브', 'yellow'],
    ['토스-머니알림', 'yellow'], ['카카오-CRM', 'orange'], ['네이버톡톡-CRM', 'blue'], ['당근-이미지', 'yellow'],
    ['웹푸시-CRM', 'green'], ['신제품', 'purple'],
  ];
  const CHANNEL_OPTIONS = [
    ['네이버', 'green'], ['오늘의집', 'blue'], ['컬리', 'purple'], ['이마트', 'yellow'], ['CJ', 'purple'],
    ['하이마트', 'red'], ['G마켓', 'green'], ['CJ홈쇼핑', 'purple'], ['현대홈쇼핑', 'green'], ['토스', 'blue'],
    ['29CM', 'gray'], ['롯데홈쇼핑', 'default'], ['자사몰', 'orange'], ['카카오', 'pink'], ['쿠팡', 'brown'],
    ['11번가', 'default'],
  ];
  const OWNER_OPTIONS = [['오해영', 'orange'], ['이정민', 'blue'], ['김진빈', 'yellow'], ['김서영', 'purple']];
  const SKU_OPTIONS = [
    ['더플렌더mini', 'orange'], ['더플렌더max', 'orange'], ['더 에어드라이', 'green'],
    ['더 시프트', 'blue'], ['하드필터', 'pink'], ['하드락필터', 'brown'],
  ];

  const SCHEMA = [
    { key: 'name', name: '이름', type: 'title', icon: 'type' },
    // SKU 도 손으로 적어 넣을 수 있다 (custom) — 새 제품이 나오면 목록에 없으니까 (매체와 같은 방식).
    { key: 'sku', name: 'SKU', type: 'multi_select', icon: 'tag', options: SKU_OPTIONS, custom: true },
    { key: 'status', name: '상태', type: 'status', icon: 'loader', options: STATUS_OPTIONS },
    // 행사채널은 값은 보관하되 화면에는 내보내지 않는다
    { key: 'channel', name: '행사채널', type: 'select', icon: 'circle-chevron-down', options: CHANNEL_OPTIONS, hidden: true },
    { key: 'event', name: '행사명', type: 'text', icon: 'align-left' },
    { key: 'owners', name: '담당자', type: 'multi_select', icon: 'users', options: OWNER_OPTIONS },
    { key: 'eventDate', name: '행사일정', type: 'date', icon: 'calendar' },
    { key: 'dueDate', name: '전달희망일정', type: 'date', icon: 'calendar' },
    /* 매체는 **손으로 적어 넣을 수 있다** (custom). 새 매체는 자꾸 생기는데
       (토스-머니알림 · 당근-이미지 …) 그때마다 코드를 고쳐 배포할 수는 없다. */
    { key: 'media', name: '매체', type: 'multi_select', icon: 'list', options: MEDIA_OPTIONS, custom: true },
    { key: 'creativeCount', name: '소재 갯수', type: 'computed', icon: 'hash' },
  ];
  // 보드 카드에 노출할 속성 (요청받은 순서)
  const CARD_PROPS = ['sku', 'owners', 'dueDate', 'creativeCount'];
  const propByKey = Object.fromEntries(SCHEMA.map((prop) => [prop.key, prop]));
  const colorOf = (prop, value) => (prop.options || []).find(([option]) => option === value)?.[1] || 'default';

  /* 손으로 적어 넣은 매체 이름을 **목록에 남겨 둔다.**
     카드에 붙인 이름은 시트로 올라가 팀 모두에게 보인다 (아래에서 weeks 를 훑는다).
     그런데 아직 아무 카드에도 안 붙인 이름은 어디에도 없어서, 적어 놓고 다른 카드로
     옮기면 목록에서 사라졌다. 그 사이를 이 브라우저가 메운다 —
     한 번이라도 카드에 붙는 순간부터는 시트 쪽이 맡는다 (그때부터 팀 전체가 본다). */
  const CUSTOM_KEY = { media: 'minix-creative-media-custom', sku: 'minix-creative-sku-custom' };
  const customRead = (key) => {
    try {
      const kept = JSON.parse(localStorage.getItem(CUSTOM_KEY[key]) || '[]');
      return Array.isArray(kept) ? kept.filter((one) => typeof one === 'string' && one.trim()) : [];
    } catch { return []; }
  };
  const customNames = { media: customRead('media'), sku: customRead('sku') };
  const customWrite = (key) => {
    try { localStorage.setItem(CUSTOM_KEY[key], JSON.stringify(customNames[key])); } catch { /* 거들기다 */ }
  };

  /* 고를 수 있는 값 — 정해 둔 목록 + 어딘가 카드에 붙어 있는 이름 + 적어 둔 이름.
     빛깔은 'default' 다 — 정해 둔 것과 손으로 적은 것이 한눈에 갈린다. */
  const optionsOf = (prop) => {
    const known = prop.options || [];
    if (!prop.custom) return known;
    const more = [];
    const seen = (list, name) => list.some(([option]) => option === name);
    const add = (name) => {
      if (!name || seen(known, name) || seen(more, name)) return;
      more.push([name, 'default']);
    };
    weeks.forEach((week) => (week.rows || []).forEach((row) => {
      (row[prop.key] || []).forEach(add);
    }));
    (customNames[prop.key] || []).forEach(add);
    return known.concat(more);
  };

  // 카드에 붙어 있는 이름인가 (아니면 이 브라우저에만 적어 둔 것이라 지울 수 있다)
  const inUse = (key, name) => weeks.some((week) => (week.rows || [])
    .some((row) => (row[key] || []).includes(name)));
  // 정해 둔 목록에 없는 이름인가 (손으로 적은 것)
  const isCustom = (prop, name) => !(prop.options || []).some(([option]) => option === name);

  const COLUMN_CLASS = {
    '요청': 'request-column',
    '진행 중': 'progress-column',
    '전달 완료': 'delivered-column',
    '최종 완료(세팅)': 'final-column',
    '홀딩/리터치': 'hold-column',
  };


  const NOTE_TEMPLATE = '소재 소구 : ';
  const STORAGE_KEY = 'minix-creative-weeks-v1';
  const LEGACY_KEY = 'minix-creative-requests-v2';
  const newId = () => (window.crypto?.randomUUID ? window.crypto.randomUUID() : `id-${Date.now()}-${Math.random().toString(16).slice(2)}`);

  const normalize = (row) => ({
    id: row.id || newId(),
    name: row.name || '',
    event: row.event || '',
    status: STATUS_OPTIONS.some(([option]) => option === row.status) ? row.status : '요청',
    media: Array.isArray(row.media) ? row.media : [],
    channel: row.channel || '',
    owners: Array.isArray(row.owners) ? row.owners : [],
    eventDate: row.eventDate?.start ? { start: row.eventDate.start, end: row.eventDate.end || '' } : null,
    dueDate: row.dueDate?.start ? { start: row.dueDate.start, end: row.dueDate.end || '' } : null,
    sku: Array.isArray(row.sku) ? row.sku : [],
    note: typeof row.note === 'string' ? row.note : '',
    mediaNotes: row.mediaNotes && typeof row.mediaNotes === 'object' ? { ...row.mediaNotes } : {},
    mediaCounts: row.mediaCounts && typeof row.mediaCounts === 'object' ? { ...row.mediaCounts } : {},
    mediaDue: row.mediaDue && typeof row.mediaDue === 'object' ? { ...row.mediaDue } : {},
    // 여럿이 같은 칸을 동시에 고쳐 못 합친 것 (상대 값). 비어 있으면 칸을 아예 두지 않는다.
    ...(Array.isArray(row.conflicts) && row.conflicts.length ? { conflicts: row.conflicts.map((one) => ({ ...one })) } : {}),
  });

  const MONTH_CHOICES = Array.from({ length: 12 }, (unused, index) => `${index + 1}월`);
  const WEEK_CHOICES = ['1주차', '2주차', '3주차', '4주차', '5주차'];

  const yearFor = (date) => `${date.getFullYear()}년`;
  const monthFor = (date) => `${date.getMonth() + 1}월`;
  const weekNoFor = (date) => WEEK_CHOICES[Math.min(Math.ceil(date.getDate() / 7), WEEK_CHOICES.length) - 1];

  const normalizeWeek = (week) => {
    // 예전 구조("8월 4주차" 한 덩어리)를 월/주차로 나눠 받는다
    const [, oldMonth, oldWeek] = /^\s*(\d+월)\s*(.*)$/.exec(week.label || '') || [];
    return {
      id: week.id || newId(),
      year: week.year || yearFor(new Date()),
      month: week.month || oldMonth || monthFor(new Date()),
      week: week.week || oldWeek || weekNoFor(new Date()),
      rows: Array.isArray(week.rows) ? week.rows.map(normalize) : [],
    };
  };

  const weekName = (week) => `${week.year} ${week.month} ${week.week}`;
  // 요청 건수는 SKU 단위로 센다 (카드 하나에 SKU 2개면 2건, SKU 미지정 카드는 1건)
  const skuCount = (week) => week.rows.reduce((sum, row) => sum + Math.max(row.sku.length, 1), 0);
  const shareLink = (week) => `${window.location.origin}${window.location.pathname}#creative-planning/${week.id}`;
  // 카드 한 장으로 가는 링크 — 주차 링크 뒤에 카드 번호를 붙인다 (열면 그 카드가 펼쳐진다)
  const cardLink = (weekId, cardId) => `${window.location.origin}${window.location.pathname}#creative-planning/${weekId}/${cardId}`;

  /* 처음 여는 브라우저는 **빈 목록**으로 시작한다 — 시트가 원본이다.
     예전에 만들어 두던 보기용 주차를 여기서 만들면, 새 브라우저마다 그 주차가 생겨
     시트로 올라간다 (지운 사람은 되살아난 것으로 본다).
     예전 구조(minix-creative-requests-v2)가 남아 있으면 그것만 한 주차로 옮겨 준다. */
  const firstWeek = () => {
    let legacy = null;
    try { legacy = JSON.parse(localStorage.getItem(LEGACY_KEY) || 'null'); } catch { legacy = null; }
    if (!Array.isArray(legacy) || !legacy.length) return [];
    return [normalizeWeek({ year: '2026년', month: '8월', week: '4주차', rows: legacy })];
  };

  let weeks;
  try {
    const stored = JSON.parse(localStorage.getItem(STORAGE_KEY) || 'null');
    weeks = Array.isArray(stored) && stored.length ? stored.map(normalizeWeek) : firstWeek();
  } catch {
    weeks = firstWeek();
  }

  let currentWeekId = null;
  let rows = [];
  const currentWeek = () => weeks.find((week) => week.id === currentWeekId) || null;
  /* 시트가 원본이다. localStorage 는 사본 — 화면을 바로 띄우고, 시트를 못 읽을 때 버틴다.
     저장은 한 박자 모아 한 번만 보낸다 (칸마다 두드릴 때마다 보내면 느리다). */
  let weekSaveWait = null;
  let weekNote = '';                 // 화면 위에 적어 주는 상태 (불러오는 중 · 저장됨 · 실패)
  /* 시트가 한 번이라도 갖고 있던 주차 ID. 이 목록에 있던 주차가 시트에서 사라졌으면
     **남이 지운 것**이라 되살리지 않는다. */
  const KNOWN_KEY = 'minix-creative-weeks-known';
  const knownRead = () => {
    try {
      const kept = JSON.parse(localStorage.getItem(KNOWN_KEY) || '[]');
      return Array.isArray(kept) ? kept : [];
    } catch { return []; }
  };
  const knownWrite = (ids) => { try { localStorage.setItem(KNOWN_KEY, JSON.stringify(ids)); } catch { /* 거들기다 */ } };
  /* **[삭제] 를 누른 주차 · 카드 ID.** 서버는 이 목록에 있는 것만 지운다 (Code.gs weeksPut_).
     예전에는 '보낸 목록에 없으면 지운 것' 이라, 탭 두 개 · 실패한 저장 뒤 새로고침 · 오래 열어 둔 화면에서
     저장하면 남의 주차 · 카드가 통째로 사라졌다 (11월 3주차). 보내서 시트가 받으면 비운다.
     새로고침해도 안 잃게 localStorage 에도 둔다. */
  const DROP_KEY = 'minix-creative-drops';
  let drops = (() => {
    try {
      const kept = JSON.parse(localStorage.getItem(DROP_KEY) || '{}') || {};
      return { weeks: Array.isArray(kept.weeks) ? kept.weeks : [], cards: Array.isArray(kept.cards) ? kept.cards : [] };
    } catch { return { weeks: [], cards: [] }; }
  })();
  const dropsWrite = () => { try { localStorage.setItem(DROP_KEY, JSON.stringify(drops)); } catch { /* 거들기다 */ } };
  const markDrop = (kind, id) => {
    if (!id || drops[kind].includes(id)) return;
    drops[kind] = drops[kind].concat(id).slice(-500);
    dropsWrite();
  };
  const isDropped = (kind, id) => drops[kind].includes(id);
  /* 카드는 여럿이 같이 고친다. 이 화면이 시트에서 **마지막으로 받은 카드의 모습**을 둔다 (base).
     저장할 때 같이 보내면 서버가 칸마다 견줘, 이 사람이 안 고친 칸은 시트(남이 고친) 것을 지킨다.
     견주는 셈은 Code.gs weeksMergeValue_ 와 같다 — 한쪽을 고치면 다른 쪽도 고칠 것. */
  const CARD_BASE_KEY = 'minix-creative-cards-base';
  let cardBase = (() => {
    try {
      const kept = JSON.parse(localStorage.getItem(CARD_BASE_KEY) || '{}');
      return kept && typeof kept === 'object' && !Array.isArray(kept) ? kept : {};
    } catch { return {}; }
  })();
  const cardBaseWrite = (list) => {
    cardBase = {};
    list.forEach((one) => one.rows.forEach((row) => { cardBase[row.id] = JSON.parse(JSON.stringify(row)); }));
    try { localStorage.setItem(CARD_BASE_KEY, JSON.stringify(cardBase)); } catch { /* 거들기다 */ }
  };
  const canon = (value) => {
    if (value === undefined) return '~';
    if (value === null || typeof value !== 'object') return JSON.stringify(value);
    if (Array.isArray(value)) return `[${value.map(canon).join(',')}]`;
    return `{${Object.keys(value).filter((key) => value[key] !== undefined).sort()
      .map((key) => `${JSON.stringify(key)}:${canon(value[key])}`).join(',')}}`;
  };
  const same = (a, b) => canon(a) === canon(b);
  const isPlain = (value) => value && typeof value === 'object' && !Array.isArray(value);
  // 글 칸은 줄 단위로 합친다 (Code.gs weeksMergeText_ 와 같은 셈). 같은 줄을 둘 다 고쳤으면 null.
  const lcsPairs = (a, b) => {
    const table = Array.from({ length: a.length + 1 }, () => new Array(b.length + 1).fill(0));
    for (let x = a.length - 1; x >= 0; x -= 1) {
      for (let y = b.length - 1; y >= 0; y -= 1) {
        table[x][y] = a[x] === b[y] ? table[x + 1][y + 1] + 1 : Math.max(table[x + 1][y], table[x][y + 1]);
      }
    }
    const pair = {};
    let p = 0;
    let q = 0;
    while (p < a.length && q < b.length) {
      if (a[p] === b[q]) { pair[p] = q; p += 1; q += 1; }
      else if (table[p + 1][q] >= table[p][q + 1]) p += 1;
      else q += 1;
    }
    return pair;
  };
  const mergeText = (mine, base, theirs) => {
    const was = String(base).split('\n');
    const me = String(mine).split('\n');
    const you = String(theirs).split('\n');
    if (was.length * Math.max(me.length, you.length) > 250000) return null;
    const toMe = lcsPairs(was, me);
    const toYou = lcsPairs(was, you);
    let out = [];
    let i = 0;
    let j = 0;
    let k = 0;
    for (;;) {
      let s = i;
      while (s < was.length && !(toMe[s] !== undefined && toYou[s] !== undefined && toMe[s] >= j && toYou[s] >= k)) s += 1;
      const endMe = s < was.length ? toMe[s] : me.length;
      const endYou = s < was.length ? toYou[s] : you.length;
      const partWas = was.slice(i, s).join('\n');
      const partMe = me.slice(j, endMe);
      const partYou = you.slice(k, endYou);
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
  };
  // mine 이 base 와 같으면 theirs, theirs 가 base 와 같으면 mine, 둘 다 고쳤으면 한 겹 더 들어가 본다.
  // 그래도 못 합친 칸은 mine 을 두고 theirs 를 clash 에 적는다.
  const mergeValue = (mine, base, theirs, path = '', clash = null) => {
    if (same(mine, base)) return theirs;
    if (same(theirs, base)) return mine;
    if (same(mine, theirs)) return mine;
    const has = (list, item) => list.some((one) => same(one, item));
    if (Array.isArray(mine) && Array.isArray(theirs)) {
      const was = Array.isArray(base) ? base : [];
      const out = theirs.filter((item) => !(has(was, item) && !has(mine, item)));
      mine.forEach((item) => { if (!has(was, item) && !has(out, item)) out.push(item); });
      return out;
    }
    if (isPlain(mine) && isPlain(theirs)) {
      const from = isPlain(base) ? base : {};
      const merged = {};
      [...Object.keys(mine), ...Object.keys(theirs), ...Object.keys(from)].forEach((key) => {
        if (key in merged) return;
        const value = mergeValue(mine[key], from[key], theirs[key], path ? `${path}.${key}` : key, clash);
        if (value !== undefined) merged[key] = value;
      });
      return merged;
    }
    if (typeof mine === 'string' && typeof theirs === 'string' && typeof base === 'string') {
      const text = mergeText(mine, base, theirs);
      if (text !== null) return text;
    }
    if (clash && path && path !== 'conflicts' && !path.startsWith('conflicts.')) {
      clash.push({ path, theirs: theirs === undefined ? '' : theirs });
    }
    return mine;
  };
  // 못 합친 칸을 카드에 적어 둔다 (Code.gs weeksNoteClash_ 와 같다)
  const noteClash = (card, clash, by, at, keptBy = '') => {
    if (!clash.length) return card;
    let list = Array.isArray(card.conflicts) ? card.conflicts.slice() : [];
    clash.forEach((one) => {
      list = list.filter((old) => old.path !== one.path);
      list.push({ path: one.path, theirs: one.theirs, by, keptBy, at });
    });
    card.conflicts = list.slice(-10);
    return card;
  };
  const weekCache = () => { try { localStorage.setItem(STORAGE_KEY, JSON.stringify(weeks)); } catch { /* 거들기다 */ } };

  /* 시트 것으로 바꿔 그리기 **직전의 모습**을 한 벌 남겨 둔다.
     덮어써서 잃는 일이 또 생겨도 되찾을 자리가 있어야 한다.
     F12 → 콘솔에서 꺼낸다: localStorage.getItem('minix-creative-weeks-backup') */
  const BACKUP_KEY = 'minix-creative-weeks-backup';
  const weekBackup = () => {
    if (!weeks.length) return;
    try {
      localStorage.setItem(BACKUP_KEY, JSON.stringify({ at: new Date().toISOString(), weeks }));
    } catch { /* 거들기다 */ }
  };

  let weekSending = null;   // 지금 보내고 있는 저장 (끝나야 시트 값을 믿을 수 있다)

  /* 저장 답으로 온 **합친 결과**를 화면에 들인다. 답이 오는 사이에 또 고친 칸은 지킨다
     (보낸 모습 sent 를 base 로 놓고 같은 셈으로 견준다). */
  const takeMerged = (sent, merged) => {
    if (!Array.isArray(merged)) { cardBaseWrite(sent); return; }   // 옛 서버 — 보낸 것이 곧 시트다
    const got = merged.map((one) => ({ id: one.id, year: one.year, month: one.month, week: one.week,
      rows: (one.rows || []).map(normalize) }));
    const sentById = new Map(sent.flatMap((one) => one.rows.map((row) => [row.id, row])));
    let changed = false;
    got.forEach((there, at) => {
      const week = weeks.find((one) => one.id === there.id);
      if (!week) {
        /* 이 화면에 없는 주차를 시트가 남겨 두었다 (남이 만든 주차 · 이 화면이 놓친 주차).
           [삭제] 를 누른 것이 아니면 받아 들인다 — 다음 저장에서 빠뜨려 지우는 일이 없게. */
        if (isDropped('weeks', there.id) || !there.month) return;
        weeks.splice(Math.min(at, weeks.length), 0, normalizeWeek(there));
        changed = true;
        return;
      }
      const byId = new Map(there.rows.map((row) => [row.id, row]));
      const out = [];
      week.rows.forEach((now) => {
        const was = sentById.get(now.id);
        const theirs = byId.get(now.id);
        if (!was) { out.push(now); return; }                          // 보낸 뒤 새로 만든 카드
        if (!theirs) { if (!same(now, was)) out.push(now); else changed = true; return; }   // 남이 지웠다
        const clash = [];
        const next = normalize(noteClash(mergeValue(now, was, theirs, '', clash), clash, '다른 사람',
          new Date().toISOString(), firebase.auth().currentUser?.email || ''));
        if (same(next, now)) out.push(now);
        else { out.push(next); changed = true; }
      });
      there.rows.forEach((theirs) => {
        if (week.rows.some((row) => row.id === theirs.id) || sentById.has(theirs.id)) return;
        out.push(theirs);   // 남이 적은 카드 (보낸 뒤 이 화면에서 지운 것은 다시 들이지 않는다)
        changed = true;
      });
      week.rows = out;
    });
    cardBaseWrite(got);
    /* 위에서 week.rows 를 **새 배열로 바꿨다.** 보드(rows)는 꼭 새 배열을 다시 쥐어야 한다.
       예전에는 바뀐 것이 없으면(대부분의 저장) 여기서 그냥 돌아가, 보드가 옛 배열을 쥔 채 남았다.
       그 뒤 [+ 새로 만들기] 로 넣은 카드는 옛 배열에만 들어가 화면에는 보이는데 저장 · 캐시에서
       빠졌고, 새로고침하면 사라졌다 (11/4 v321 부터 — '카드가 자주 사라진다' 의 큰 원인). */
    const open = currentWeek();
    if (open) rows = open.rows;
    if (!changed) return;
    weekCache();
    if (open) {
      renderBoard();
      // 적고 있는 칸이 있으면 상세창은 다시 그리지 않는다 (글자가 끊긴다). 고친 값은 카드에 이미 들어 있다.
      if (openId && !peek.contains(document.activeElement)) renderPeek();
    }
  };

  /* 저장은 **한 번에 하나만** 보낸다. 앞 저장의 답이 오기 전에 다음 저장을 보내면, 다음 저장의
     base 가 아직 옛 값이라 서버가 방금 내가 저장한 값을 '남이 고친 값' 으로 보고 겹쳤다고 적었다
     (글자를 치는 동안 0.7초마다 저장이 나가서 혼자 쳐도 그랬다). 보내는 중이면 끝난 뒤 한 번 더 보낸다. */
  let weekAgain = false;

  const sendWeeks = () => {
    if (weekSending) {
      weekAgain = true;
      return weekSending;
    }
    // base = 이 화면이 아는 주차 ID. 시트에만 있고 여기에도 없는 주차는 서버가 살려 둔다.
    // baseIds · baseCards = 이 화면이 받은 카드 모습. 서버가 칸마다 견줘 남이 고친 칸을 지킨다.
    // 보낸 모습을 한 벌 떠 둔다 — 답이 오는 사이에 또 고칠 수 있다.
    const sent = JSON.parse(JSON.stringify(weeks));
    const sentById = new Map(sent.flatMap((one) => one.rows.map((row) => [row.id, row])));
    const baseIds = Object.keys(cardBase);
    const baseCards = {};   // 보낸 것과 같은 카드는 안 보낸다 (그 카드는 보낸 것이 곧 base)
    baseIds.forEach((id) => { if (!same(sentById.get(id), cardBase[id])) baseCards[id] = cardBase[id]; });
    const sentDrops = { weeks: drops.weeks.slice(), cards: drops.cards.slice() };
    const mine = askSheet({ action: 'weeksPut', weeks: sent, base: knownRead(), baseIds, baseCards, drops: sentDrops, by: '' })
      .then((body) => {
        // 시트가 받은 삭제는 목록에서 뺀다 (보내는 사이에 새로 누른 것은 남는다)
        drops = {
          weeks: drops.weeks.filter((id) => !sentDrops.weeks.includes(id)),
          cards: drops.cards.filter((id) => !sentDrops.cards.includes(id)),
        };
        dropsWrite();
        knownWrite(((body && body.weeks) || sent).map((one) => one.id));   // 시트가 이제 이 주차들을 안다
        takeMerged(sent, body && body.weeks);
        const at = new Date().toLocaleTimeString('ko-KR', { hour: '2-digit', minute: '2-digit' });
        const theirs = (body && (body.merged || 0) + (body.revived || 0)) || 0;
        const clashed = (body && body.clashed) || 0;
        weekNote = clashed
          ? `저장됨 ${at} — 다른 사람과 같은 칸을 동시에 고친 곳이 ${clashed}군데 있습니다. ⚠ 표시된 카드를 열어 확인해 주세요`
          : theirs
            ? `저장됨 ${at} — 다른 사람이 그 사이 고친 카드 ${theirs}장과 합쳐 저장했습니다`
            : `저장됨 ${at}`;
      })
      .catch((reason) => { weekNote = `시트에 저장 못 함 — ${reason.message} (이 브라우저에는 남아 있습니다)`; })
      .then(() => {
        if (weekSending === mine) weekSending = null;
        if (weekList && !weekList.hidden) renderWeekList();
        tellPeek();
        // 보내는 사이에 또 고쳤으면 이어서 보낸다 (이 약속은 그것까지 끝나야 풀린다 — flushWeeks 가 기다린다)
        if (weekAgain) {
          weekAgain = false;
          return sendWeeks();
        }
        return undefined;
      });
    weekSending = mine;
    return mine;
  };

  /* 카드 상세창에도 저장 상태를 적는다. 칸을 고치면 0.7초 뒤 저절로 저장되는데,
     그 소식이 주차 목록에만 떠서 카드를 연 채로는 저장됐는지 알 수 없었다. */
  const tellPeek = () => {
    // peek 은 아래에서 만든다 — 그 전에 불리면(처음 읽을 때) 조용히 넘어간다
    try {
      const box = peek.querySelector('.peek-save-note');
      if (box) box.textContent = weekNote;
    } catch { /* 아직 상세창이 없다 */ }
  };

  /* 보드가 쥔 배열(rows)이 열린 주차의 배열과 갈라져 있으면 다시 붙인다 — 보드에만 있는 카드는
     주차로 옮겨 담는다. 갈라진 채 저장하면 보드에만 있는 카드가 시트 · 캐시에서 빠진다. */
  const reattachRows = () => {
    const open = currentWeek();
    if (!open || open.rows === rows) return;
    rows.forEach((row) => { if (!open.rows.some((one) => one.id === row.id)) open.rows.push(row); });
    rows = open.rows;
  };

  const save = () => {
    reattachRows();
    weekCache();
    if (weekSaveWait) window.clearTimeout(weekSaveWait);
    weekNote = '저장 중…';
    if (weekList && !weekList.hidden) renderWeekList();
    tellPeek();
    weekSaveWait = window.setTimeout(() => {
      weekSaveWait = null;
      sendWeeks();
    }, 700);
  };

  /* 아직 안 보낸 저장을 **지금** 보낸다. 시트를 읽기 전에 꼭 부른다.
     이걸 안 하면 방금 적은 것이 시트의 옛 값으로 덮인다 — 저장은 한 박자(0.7초) 모았다
     보내는데 그 요청이 오가는 데 또 2~4초가 걸린다. 그 사이에 [새로고침] 을 누르거나
     화면을 다시 열면, 아직 시트에 없는 카드가 통째로 사라졌다. */
  const flushWeeks = () => {
    if (weekSaveWait) {
      window.clearTimeout(weekSaveWait);
      weekSaveWait = null;
      return sendWeeks();
    }
    return weekSending || Promise.resolve();
  };

  /* 시트에서 받아 온다.
     처음 받을 때는 이 브라우저에만 있던 주차를 **버리지 않고 합친다** — 시트에 담기 전에
     만들어 둔 주차(다른 PC 에서 안 보이던 그것)를 잃지 않게, 그리고 시트로 올려 준다.
     사람이 새로고침을 누른 때는 시트를 그대로 따른다 — 남이 지운 주차가 되살아나면 안 된다. */
  let weekPulled = false;
  const pullWeeks = (mine) => flushWeeks()
    .then(() => askSheet({ action: 'weeksGet' }))
    .then((body) => {
      // raw = 시트에 있는 그대로. 받은 기록(known · cardBase)은 이것으로 적는다 —
      // 아래에서 got 에 살려 넣는 카드는 아직 시트에 없으니 '받은 카드' 로 적으면 안 된다
      // (적으면 서버가 '남이 지운 카드' 로 보고 지운다).
      const raw = (body.weeks || []).map(normalizeWeek);
      const got = raw.map((one) => ({ ...one, rows: one.rows.slice() }));
      const first = !weekPulled;
      weekPulled = true;
      let push = false;
      let told = false;   // 없어진 주차를 이미 알렸나 (아래 기본 알림이 그 말을 덮지 않게)
      /* 아직 시트에 못 보낸 [삭제] 가 있으면 시트 것에서도 빼 두고 다시 보낸다
         (안 그러면 지운 것이 되살아난 것처럼 보인다). */
      const pending = drops.weeks.length + drops.cards.length > 0;
      for (let at = got.length - 1; at >= 0; at -= 1) {
        if (isDropped('weeks', got[at].id)) got.splice(at, 1);
        else got[at].rows = got[at].rows.filter((row) => !isDropped('cards', row.id));
      }
      if (pending) push = true;
      /* **시트에 한 번도 못 올라간 카드는 버리지 않는다.** 저장이 실패한 채(로그인 만료 · 네트워크)
         새로고침하면, 시트 것으로 바꿔 그리면서 그 카드가 말없이 사라졌다.
         시트에서 받은 적 있는 카드(cardBase)가 시트에 없으면 남이 지운 것이라 따른다. */
      const gotIds = new Set(got.flatMap((one) => one.rows.map((row) => row.id)));
      let rescued = 0;
      weeks.forEach((old) => {
        const there = got.find((one) => one.id === old.id);
        if (!there) return;
        old.rows.forEach((row) => {
          if (gotIds.has(row.id) || cardBase[row.id] || isDropped('cards', row.id)) return;
          there.rows.push(row);
          gotIds.add(row.id);
          rescued += 1;
        });
      });
      if (rescued) push = true;
      if (first && !mine) {
        const sameWeek = (a, b) => a.year === b.year && a.month === b.month && a.week === b.week;
        const known = knownRead();
        const onlyHere = weeks.filter((one) => {
          if (isDropped('weeks', one.id)) return false;               // 이 화면에서 지운 주차
          if (known.includes(one.id)) return false;                    // 시트가 알던 주차 — 남이 지운 것이다
          if (got.some((there) => there.id === one.id)) return false;   // 시트에 이미 있다
          /* 년 · 월 · 주차가 같은 주차가 시트에 있어도 **카드가 들어 있으면 버리지 않는다.**
             예전에는 이름만 같으면 통째로 버렸다 — 그래서 주차를 고쳐 이름이 시트의 다른
             주차와 같아지는 순간, 이쪽에서 적어 둔 카드가 말없이 사라졌다.
             빈 주차만 겹치는 것으로 보고 접는다 (그건 잃을 것이 없다). */
          if (one.rows.length) return true;
          return !got.some((there) => sameWeek(there, one));
        });
        weekBackup();
        weeks = got.concat(onlyHere);
        if (onlyHere.length || rescued) {
          weekNote = `이 브라우저에만 있던 ${onlyHere.length ? `주차 ${onlyHere.length}개` : ''}`
            + `${onlyHere.length && rescued ? ' · ' : ''}${rescued ? `카드 ${rescued}장` : ''}을 시트에 올립니다`;
        }
        push = push || onlyHere.length > 0;
      } else {
        /* 시트에 없는데 여기에는 카드가 들어 있는 주차.
           시트에 한 번도 못 올라간 카드가 들어 있으면(저장 실패) 버리지 않고 다시 올린다.
           시트에서 받은 카드뿐이면 남이 지운 것이라 따르되, 조용히 지우지 않고 알려 준다. */
        const missing = weeks.filter((one) => one.rows.length && !isDropped('weeks', one.id)
          && !got.some((there) => there.id === one.id));
        const unsent = missing.filter((one) => one.rows.some((row) => !cardBase[row.id]));
        const lost = missing.filter((one) => !unsent.includes(one));
        weekBackup();
        weeks = got.concat(unsent);
        if (unsent.length) push = true;
        if (unsent.length || rescued) {
          weekNote = `시트에 아직 없던 ${unsent.length ? `주차 ${unsent.length}개` : ''}`
            + `${unsent.length && rescued ? ' · ' : ''}${rescued ? `카드 ${rescued}장` : ''}을 다시 올립니다`;
          told = true;
        }
        if (lost.length) {
          weekNote = `시트에 없어 ${lost.length}개 주차(${lost.map(weekName).join(" · ")})를 내렸습니다`
            + ' — 되살리려면 F12 콘솔에서 localStorage.getItem(\'minix-creative-weeks-backup\')';
          told = true;
        }
      }
      weekCache();
      knownWrite(raw.map((one) => one.id));
      cardBaseWrite(raw);
      if (!push && !told) weekNote = weeks.length ? '' : '시트에 주차가 없습니다';
      if (push) save();               // 올려 준다 (save 가 알림도 갈아 준다)
      if (weekList && !weekList.hidden) renderWeekList();
      if (currentWeekId) {
        const still = weeks.find((one) => one.id === currentWeekId);
        if (still) { rows = still.rows; renderBoard(); }
        else backToList();
      }
    })
    .catch((reason) => {
      weekNote = `시트를 못 읽었습니다 — ${reason.message} (이 브라우저에 있던 것으로 보여 줍니다)`;
      if (weekList && !weekList.hidden) renderWeekList();
    });

  /* ── 자동 저장 안전망 ────────────────────────────────────────────────
     칸을 고치면 0.7초 뒤 저장하지만, 그 저장이 실패하거나(로그인 만료 · 네트워크) 빠지면
     다시 고치기 전까지 아무도 안 보냈다. 시트와 다른 것이 남아 있으면 20초마다 다시 보낸다.
     '다르다' = 시트에서 받은 모습(cardBase)과 다른 카드 · 아직 시트에 없는 카드 · 못 보낸 [삭제]. */
  const unsyncedCount = () => {
    reattachRows();
    let count = drops.weeks.length + drops.cards.length;
    weeks.forEach((week) => week.rows.forEach((row) => { if (!same(row, cardBase[row.id])) count += 1; }));
    return count;
  };
  /* 보냈는데도 같은 수가 남으면(서버가 다르게 돌려주는 칸이 있다) 20초마다 시트 전체를 다시 쓰게 된다.
     같은 수로 세 번 남으면 5분에 한 번으로 늦춘다. 수가 바뀌면(새로 고쳤다) 다시 20초. */
  let autoSame = 0;
  let autoLast = -1;
  let autoAt = 0;
  window.setInterval(() => {
    if (!weekPulled || weekSaveWait || weekSending) return;   // 처음 받기 전 · 이미 저장 중이면 기다린다
    const count = unsyncedCount();
    if (!count) { autoSame = 0; autoLast = -1; return; }
    autoSame = count === autoLast ? autoSame + 1 : 0;
    autoLast = count;
    if (autoSame >= 3 && Date.now() - autoAt < 5 * 60 * 1000) return;
    autoAt = Date.now();
    sendWeeks();
  }, 20000);
  // 탭을 닫거나 다른 데로 가면 모아 둔 저장을 바로 보낸다
  const flushNow = () => { if (weekSaveWait || (weekPulled && !weekSending && unsyncedCount())) flushWeeks(); };
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden') flushNow(); });
  window.addEventListener('pagehide', flushNow);
  // 아직 시트에 안 간 것이 있으면 닫기 전에 묻는다 (브라우저가 '나가시겠습니까?' 를 띄운다)
  window.addEventListener('beforeunload', (event) => {
    // 보내도 안 맞춰지는 칸(autoSame ≥ 3)만 남았으면 묻지 않는다 — 닫을 때마다 묻게 된다
    if (!weekSaveWait && !weekSending && !(weekPulled && autoSame < 3 && unsyncedCount())) return;
    flushNow();
    event.preventDefault();
    event.returnValue = '';
  });

  const escapeHtml = (value) => String(value ?? '').replace(/[&<>"']/g, (character) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[character]));
  const WEEKDAYS = ['일', '월', '화', '수', '목', '금', '토'];
  const isIsoDay = (value) => /^\d{4}-\d{2}-\d{2}$/.test(value || '');
  const weekdayOf = (value) => {
    if (!isIsoDay(value)) return '';
    const at = new Date(`${value}T00:00:00`);
    return Number.isNaN(at.getTime()) ? '' : WEEKDAYS[at.getDay()];
  };
  const formatDay = (value) => {
    if (!value) return '';
    const [year, month, day] = value.split('-');
    const weekday = weekdayOf(value);
    return `${year}년 ${Number(month)}월 ${Number(day)}일${weekday ? ` (${weekday})` : ''}`;
  };
  const formatDate = (date) => {
    if (!date?.start) return '';
    return date.end ? `${formatDay(date.start)} → ${formatDay(date.end)}` : formatDay(date.start);
  };
  const sumOfDigits = (text) => (String(text ?? '').match(/\d+/g) || []).reduce((sum, part) => sum + Number(part), 0);
  const creativeTotal = (row) => row.media.reduce((sum, name) => sum + sumOfDigits(row.mediaCounts[name]), 0);

  const chip = (prop, value) => `<span class="chip chip-${colorOf(prop, value)}">${escapeHtml(value)}</span>`;
  const filterChip = (key, value) => `<span class="chip chip-${colorOf(propByKey[key], value)} chip-filter" data-facet="${key}" data-value="${escapeHtml(value)}" role="button" tabindex="0" title="${escapeHtml(value)} 카드만 보기">${escapeHtml(value)}</span>`;

  const board = document.createElement('div');
  board.className = 'notion-board';
  const peek = document.createElement('div');
  peek.className = 'peek';
  creativeBoard.innerHTML = '';
  const weekList = document.createElement('div');
  weekList.className = 'week-list';
  const boardView = document.createElement('div');
  boardView.className = 'board-view';
  boardView.hidden = true;
  boardView.innerHTML = `
    <div class="board-head">
      <button class="back-to-list" type="button"><i data-lucide="chevron-left"></i>주간 목록</button>
      <h2 class="board-title"></h2>
    </div>
    <div class="notion-toolbar">
      <label class="creative-search"><i data-lucide="search"></i><input type="search" class="board-search-input"
        placeholder="이 주차에서 찾기 (이름 · 행사명 · SKU · 매체 · 담당자 · 메모)" autocomplete="off"></label>
      <button class="new-page-button" type="button"><i data-lucide="plus"></i>요청하기</button>
    </div>`;
  const filters = document.createElement('div');
  filters.className = 'board-filters';
  boardView.appendChild(filters);
  boardView.appendChild(board);
  boardView.appendChild(peek);
  creativeBoard.appendChild(weekList);
  creativeBoard.appendChild(boardView);

  const FACETS = [
    { key: 'owners', label: '담당자', icon: 'users', options: OWNER_OPTIONS },
    { key: 'sku', label: 'SKU', icon: 'tag', options: SKU_OPTIONS },
  ];
  const active = { owners: [], sku: [] };
  let openId = null;

  /* ── 검색 ─────────────────────────────────────────────────────────
     카드의 글자란 글자는 다 본다 (이름 · 행사명 · 상태 · 행사채널 · SKU · 담당자 · 매체 ·
     메모 · 매체별 메모/갯수 · 날짜). 띄어쓰기 · 대소문자는 가리지 않는다 ('선물 하기' 로도
     '선물하기' 가 나온다). 낱말을 여럿 적으면 **모두 들어 있는** 카드만 (AND). */
  const searchKey = (text) => String(text ?? '').toLowerCase().replace(/\s+/g, '');
  const searchWords = (query) => String(query || '').trim().split(/\s+/).map(searchKey).filter(Boolean);
  const cardText = (row) => searchKey([
    row.name, row.event, row.status, row.channel, row.note,
    ...row.sku, ...row.owners, ...row.media,
    ...Object.values(row.mediaNotes || {}), ...Object.values(row.mediaCounts || {}),
    row.eventDate?.start, row.eventDate?.end, row.dueDate?.start, row.dueDate?.end,
  ].filter((part) => part !== undefined && part !== null).join(' '));
  const cardMatches = (row, words) => {
    if (!words.length) return true;
    const text = cardText(row);
    return words.every((word) => text.includes(word));
  };
  let boardQuery = '';   // 주차 보드 안의 찾기 칸

  const anyFilter = () => FACETS.some((facet) => active[facet.key].length > 0) || searchWords(boardQuery).length > 0;
  const visibleRows = () => {
    if (!anyFilter()) return rows;
    const words = searchWords(boardQuery);
    return rows.filter((row) => cardMatches(row, words) && FACETS.every((facet) => !active[facet.key].length
      || row[facet.key].some((value) => active[facet.key].includes(value))));
  };

  const renderTally = (label, icon, tally, colorFor, emptyText = '요청 없음') => {
    const entries = [...tally.entries()];
    if (!entries.length) return `<div class="sku-summary"><span class="sku-summary-label"><i data-lucide="${icon}"></i>${escapeHtml(label)}</span><span class="sku-summary-empty">${escapeHtml(emptyText)}</span></div>`;
    const total = entries.reduce((sum, [, count]) => sum + count, 0);
    return `<div class="sku-summary">
      <span class="sku-summary-label"><i data-lucide="${icon}"></i>${escapeHtml(label)}</span>
      ${entries.map(([name, count]) => `<span class="sku-tally"><span class="chip chip-${colorFor(name)}">${escapeHtml(name)}</span><b>${count}건</b></span>`).join('')}
      <span class="sku-summary-total">합계 ${total}건</span>
    </div>`;
  };

  const renderSkuSummary = () => {
    const counts = new Map();
    visibleRows().forEach((row) => {
      const names = row.sku.length ? row.sku : ['미지정'];
      names.forEach((name) => counts.set(name, (counts.get(name) || 0) + 1));
    });
    const ordered = new Map([...optionsOf(propByKey.sku).map(([name]) => name), '미지정']
      .filter((name) => counts.has(name))
      .map((name) => [name, counts.get(name)]));
    return renderTally('SKU 건수', 'layers', ordered, (name) => (name === '미지정' ? 'gray' : colorOf(propByKey.sku, name)));
  };

  // 담당자별 소재 갯수 (매체별 입력 합계를 담당자에게 붙인다)
  const renderOwnerSummary = () => {
    const counts = new Map();
    visibleRows().forEach((row) => {
      const total = creativeTotal(row);
      if (!total) return;
      const names = row.owners.length ? row.owners : ['미지정'];
      names.forEach((name) => counts.set(name, (counts.get(name) || 0) + total));
    });
    const order = [...OWNER_OPTIONS.map(([name]) => name), '미지정'];
    const ordered = new Map(order.filter((name) => counts.has(name)).map((name) => [name, counts.get(name)]));
    return renderTally('담당자별 소재 갯수', 'users', ordered, (name) => (name === '미지정' ? 'gray' : colorOf(propByKey.owners, name)), '소재 갯수 입력 없음');
  };

  const renderFilters = () => {
    filters.innerHTML = `<div class="board-summaries">${renderSkuSummary()}${renderOwnerSummary()}</div>` + FACETS.map((facet) => `<div class="filter-row${active[facet.key].length ? ' is-active' : ''}">
        <span class="filter-label"><i data-lucide="${facet.icon}"></i>${escapeHtml(facet.label)}</span>
        <span class="filter-options">${optionsOf(propByKey[facet.key]).map(([name, color]) => `<button type="button" class="filter-chip chip chip-${color}${active[facet.key].includes(name) ? ' is-on' : ''}" data-facet="${facet.key}" data-value="${escapeHtml(name)}" aria-pressed="${active[facet.key].includes(name)}">${escapeHtml(name)}</button>`).join('')}</span>
      </div>`).join('')
      + (anyFilter()
        ? `<div class="filter-summary"><button type="button" class="filter-clear">전체 보기</button><span class="filter-count">${visibleRows().length}개 표시</span></div>`
        : '');
    lucide.createIcons();
  };

  const toggleFilter = (key, value) => {
    active[key] = active[key].includes(value) ? active[key].filter((entry) => entry !== value) : [...active[key], value];
    renderBoard();
  };

  const DATE_LABEL = { eventDate: '행사', dueDate: '전달 희망' };
  const cardLine = (row, key) => {
    const prop = propByKey[key];
    if (prop.type === 'computed') {
      const total = creativeTotal(row);
      return total ? `<p><span class="card-key">${escapeHtml(prop.name)}</span>${total}개</p>` : '';
    }
    const value = row[key];
    if (prop.type === 'multi_select') {
      if (!value.length) return '';
      const marks = value.map((item) => (FACETS.some((facet) => facet.key === key) ? filterChip(key, item) : chip(prop, item)));
      return `<div class="chips">${marks.join('')}</div>`;
    }
    if (prop.type === 'status' || prop.type === 'select') {
      return value ? `<div class="chips">${chip(prop, value)}</div>` : '';
    }
    if (prop.type === 'date') {
      return value ? `<p><span class="card-key">${DATE_LABEL[key]}</span>${escapeHtml(formatDate(value))}</p>` : '';
    }
    return value ? `<p>${escapeHtml(value)}</p>` : '';
  };

  const filterDefaults = () => Object.fromEntries(FACETS.map((facet) => [facet.key, [...active[facet.key]]]));

  const renderBoard = () => {
    const shown = visibleRows();
    board.innerHTML = STATUS_OPTIONS.map(([status]) => {
      const group = shown.filter((row) => row.status === status);
      const cards = group.map((row) => `
        <article class="notion-card" draggable="true" data-id="${row.id}"
          title="끌어서 옮기기 (칸 · 차례) · 오른쪽 클릭 — 복제 · 링크 복사 · 삭제">
          <h3>${row.conflicts?.length ? '<span class="card-clash" title="다른 사람과 동시에 고친 칸이 있습니다">⚠</span>' : ''}${escapeHtml(row.name || '제목 없음')}</h3>
          ${CARD_PROPS.map((key) => cardLine(row, key)).join('')}
        </article>`).join('');
      return `<div class="notion-column ${COLUMN_CLASS[status]}" data-status="${escapeHtml(status)}">
        <div class="notion-column-title"><span>● ${escapeHtml(status)}</span><b>${group.length}</b></div>
        ${cards}
        <button class="new-page" type="button"><i data-lucide="plus"></i>새 페이지</button>
      </div>`;
    }).join('');
    lucide.createIcons();
    renderFilters();
  };

  const closePeek = () => { openId = null; peek.innerHTML = ''; peek.classList.remove('is-open'); };

  // 카드를 그대로 한 장 더. 배열 · 날짜는 **새로 만들어** 담는다 —
  // normalize 는 배열을 그대로 물려주므로, 복사본과 원본이 같은 배열을 보게 된다
  // (한쪽에서 매체를 지우면 다른 쪽에서도 사라진다).
  const cloneRow = (row) => normalize({
    ...row,
    id: '',
    name: `${row.name || '제목 없음'} (사본)`,
    media: row.media.slice(),
    owners: row.owners.slice(),
    sku: row.sku.slice(),
    eventDate: row.eventDate ? { ...row.eventDate } : null,
    dueDate: row.dueDate ? { ...row.dueDate } : null,
  });

  const propertyControl = (row, prop) => {
    if (prop.type === 'computed') {
      const total = creativeTotal(row);
      return `<span class="peek-computed" data-computed="${prop.key}">${total ? `${total}개` : '비어 있음'}<small>매체별 입력 합계</small></span>`;
    }
    const value = row[prop.key];
    if (prop.type === 'title' || prop.type === 'text') {
      return `<input class="peek-input" data-edit="${prop.key}" value="${escapeHtml(value)}" placeholder="비어 있음">`;
    }
    if (prop.type === 'date') {
      return `<span class="peek-date">
        <input type="date" data-edit="${prop.key}" data-part="start" value="${escapeHtml(value?.start || '')}">
        <span class="peek-arrow"${value?.end ? '' : ' hidden'}>→</span>
        <input type="date" data-edit="${prop.key}" data-part="end" value="${escapeHtml(value?.end || '')}"${value?.end ? '' : ' hidden'}>
        <button type="button" class="peek-range" data-edit="${prop.key}">${value?.end ? '종료일 제거' : '종료일 추가'}</button>
        ${value?.start ? `<span class="peek-date-text">${escapeHtml(formatDate(value))}</span>` : ''}
      </span>`;
    }
    const selected = prop.type === 'multi_select' ? value : (value ? [value] : []);
    return `<button type="button" class="peek-picker" data-picker="${prop.key}">
        ${selected.length ? selected.map((item) => chip(prop, item)).join('') : '<span class="peek-empty">비어 있음</span>'}
      </button>
      <div class="peek-options" data-options="${prop.key}" hidden>
        ${optionsOf(prop).map(([option]) => {
    const one = `<button type="button" class="peek-option${selected.includes(option) ? ' is-selected' : ''}" data-option="${escapeHtml(option)}">${chip(prop, option)}</button>`;
    /* 카드 어디에도 안 붙은 채 적어만 둔 이름은 목록에서 뺄 수 있게 한다.
       (붙어 있는 이름은 카드에서 빼면 그만이라 지우개를 안 보여 준다 —
        여기서 지워도 시트 쪽이 다시 올려 주니 지워지지 않는 것처럼 보인다) */
    if (!prop.custom || !isCustom(prop, option) || inUse(prop.key, option)) return one;
    return `<span class="peek-option-row">${one}<button type="button" class="peek-option-drop"
      data-drop-option="${escapeHtml(option)}" data-drop-key="${prop.key}"
      title="목록에서 빼기" aria-label="목록에서 빼기">✕</button></span>`;
  }).join('')}
        ${prop.custom ? `<label class="peek-option-add">
          <input type="text" data-add-option="${prop.key}" placeholder="목록에 없는 ${escapeHtml(prop.name)} 직접 적기"
            spellcheck="false" autocomplete="off">
          <button type="button" data-add-go="${prop.key}">추가</button>
        </label>` : ''}
      </div>`;
  };

  const renderMediaNotes = (row) => {
    if (!row.media.length) return '';
    return `<div class="media-notes">
      ${row.media.map((name) => `<section class="media-note note-${colorOf(propByKey.media, name)}" data-media="${escapeHtml(name)}">
        <div class="media-note-head">
          <span class="media-note-name">
            <button type="button" class="media-drag" aria-label="순서 변경" title="끌어서 순서 변경"><i data-lucide="grip-vertical"></i></button>
            <span class="chip chip-${colorOf(propByKey.media, name)}">${escapeHtml(name)}</span>
            <button type="button" class="media-remove" aria-label="칸 삭제" title="이 칸 삭제"><i data-lucide="x"></i></button>
          </span>
          <span class="media-note-fields">
            <label class="media-count">전달 희망일정<input type="date" data-due="${escapeHtml(name)}" value="${isIsoDay(row.mediaDue[name]) ? escapeHtml(row.mediaDue[name]) : ''}"></label>
            ${row.mediaDue[name] ? `<span class="media-due-text">${escapeHtml(isIsoDay(row.mediaDue[name]) ? formatDay(row.mediaDue[name]) : row.mediaDue[name])}</span>` : ''}
            <label class="media-count">소재 갯수<input type="text" data-count="${escapeHtml(name)}" value="${escapeHtml(row.mediaCounts[name] ?? '')}" placeholder="예: 3종"></label>
          </span>
        </div>
        <textarea class="media-note-input" data-note="${escapeHtml(name)}" rows="6" spellcheck="false" placeholder="요청 내용을 자유롭게 적어 주세요.">${escapeHtml(row.mediaNotes[name] ?? NOTE_TEMPLATE)}</textarea>
      </section>`).join('')}
    </div>`;
  };

  /* 같은 칸을 동시에 고쳐 못 합친 것. 칸에는 내 내용이 들어가 있고, 상대 내용을 여기 보여 준다.
     [상대 내용으로 바꾸기] 또는 [내 내용 유지] 를 누르면 사라진다. */
  const clashLabel = (path) => {
    const [head, ...rest] = String(path).split('.');
    const sub = rest.join('.');
    if (head === 'mediaNotes') return `${sub} 요청 내용`;
    if (head === 'mediaCounts') return `${sub} 소재 갯수`;
    if (head === 'mediaDue') return `${sub} 전달 희망일정`;
    if (head === 'note') return '본문 메모';
    const prop = propByKey[head];
    return prop ? `${prop.name}${sub ? ` (${sub})` : ''}` : path;
  };
  const clashText = (value) => {
    if (value === null || value === undefined || value === '') return '(비어 있음)';
    if (typeof value === 'string') return value;
    if (Array.isArray(value)) return value.join(', ');
    if (isPlain(value) && value.start) return formatDate(value);
    return JSON.stringify(value);
  };
  /* 경고는 보는 사람이 누구든 같은 뜻이어야 한다. 먼저 저장한 사람 화면에서는 칸에 이미
     상대 내용이 들어가 있으므로 '내 내용' 같은 말을 쓰면 거꾸로 읽힌다. 그래서 이름으로 적는다. */
  const clashWho = (mail, fallback) => {
    const me = String(firebase.auth().currentUser?.email || '').toLowerCase();
    const who = String(mail || '').toLowerCase();
    if (!who) return fallback;
    if (who === me) return '나';
    return `${who.split('@')[0]}님`;
  };
  const renderClash = (row) => {
    if (!row.conflicts?.length) return '';
    return `<div class="peek-clash">${row.conflicts.map((one, at) => {
      const kept = clashWho(one.keptBy, '나중에 저장한 사람');
      const other = clashWho(one.by, '먼저 저장한 사람');
      const same = kept === other;
      return `
      <section class="peek-clash-one">
        <p><b>⚠ ${escapeHtml(clashLabel(one.path))}</b> — 두 곳에서 같은 때 고쳤습니다.
          지금 칸에는 <b>${escapeHtml(same ? '나중에 저장한' : kept)}</b> 내용이 들어가 있고,
          아래는 <b>${escapeHtml(same ? '먼저 저장한' : other)}</b> 내용입니다.</p>
        <pre>${escapeHtml(clashText(one.theirs))}</pre>
        <div class="peek-clash-actions">
          <button type="button" data-clash-take="${at}">아래 내용으로 바꾸기</button>
          <button type="button" data-clash-keep="${at}">지금 칸 그대로 두기</button>
        </div>
      </section>`;
    }).join('')}</div>`;
  };
  const dropClash = (row, at, take) => {
    const one = row.conflicts?.[at];
    if (!one) return;
    if (take) {
      const [head, ...rest] = String(one.path).split('.');
      const sub = rest.join('.');
      if (sub && isPlain(row[head])) row[head][sub] = one.theirs;
      else if (!sub) row[head] = one.theirs;
    }
    row.conflicts = row.conflicts.filter((unused, index) => index !== at);
    if (!row.conflicts.length) delete row.conflicts;
    commit();
  };

  const renderPeek = () => {
    const row = rows.find((entry) => entry.id === openId);
    if (!row) return closePeek();
    peek.innerHTML = `
      <div class="peek-backdrop"></div>
      <aside class="peek-panel" role="dialog" aria-label="요청 상세">
        <header class="peek-head">
          <button type="button" class="peek-close" aria-label="닫기"><i data-lucide="x"></i></button>
          <button type="button" class="peek-delete"><i data-lucide="trash-2"></i>삭제</button>
        </header>
        ${renderClash(row)}
        <textarea class="peek-title" rows="1" data-edit="name" placeholder="제목 없음">${escapeHtml(row.name)}</textarea>
        <div class="peek-props">
          ${SCHEMA.filter((prop) => prop.key !== 'name' && !prop.hidden).map((prop) => `
            <div class="peek-row">
              <span class="peek-label"><i data-lucide="${prop.icon}"></i>${escapeHtml(prop.name)}</span>
              <div class="peek-value">${propertyControl(row, prop)}</div>
            </div>`).join('')}
        </div>
        <textarea class="peek-body" data-edit="note" rows="5" spellcheck="false" placeholder="매체를 고르지 않아도 여기에 자유롭게 적을 수 있습니다.">${escapeHtml(row.note)}</textarea>
        ${renderMediaNotes(row)}
        <footer class="peek-footer">
          <p class="peek-warning" hidden>제목을 입력해 주세요.</p>
          <span class="peek-save-note" title="칸을 고치면 저절로 저장됩니다">${escapeHtml(weekNote)}</span>
          <button type="button" class="peek-save" title="지금까지 적은 것을 바로 시트에 저장합니다 (창은 그대로 열어 둡니다)"><i data-lucide="save"></i>중간 저장</button>
          <button type="button" class="peek-done">요청 완료하기</button>
        </footer>
      </aside>`;
    peek.classList.add('is-open');
    lucide.createIcons();
  };

  const openPeek = (id) => { openId = id; renderPeek(); peek.querySelector('.peek-title')?.focus(); };

  const commit = ({ redrawPeek = true } = {}) => {
    save();
    renderBoard();
    if (redrawPeek && openId) renderPeek();
  };

  /* 손으로 적어 넣기. 앞뒤 공백을 떼고, 이미 있는 이름이면 새로 만들지 않고
     그것을 고른다 (같은 매체가 두 이름으로 갈리지 않게).
     고르개는 열어 둔다 — 대개 한 번에 두어 개를 적어 넣는다. */
  const addOption = (key) => {
    const box = peek.querySelector(`[data-add-option="${key}"]`);
    const row = rows.find((entry) => entry.id === openId);
    if (!box || !row) return;
    const name = String(box.value || '').trim().replace(/\s+/g, ' ');
    if (!name) return;
    const already = optionsOf(propByKey[key]).find(([option]) => option === name);
    const picked = already ? already[0] : name;
    if (!row[key].includes(picked)) row[key] = [...row[key], picked];
    if (key === 'media' && row.mediaNotes[picked] === undefined) row.mediaNotes[picked] = NOTE_TEMPLATE;
    // 목록에도 남긴다 — 이 카드에서 빼도 다음에 또 고를 수 있게
    if (customNames[key] && isCustom(propByKey[key], picked) && !customNames[key].includes(picked)) {
      customNames[key] = [...customNames[key], picked];
      customWrite(key);
    }
    box.value = '';
    commit();
    const list = peek.querySelector(`[data-options="${key}"]`);
    if (list) list.hidden = false;
    const again = peek.querySelector(`[data-add-option="${key}"]`);
    if (again) again.focus();
  };

  peek.addEventListener('keydown', (event) => {
    const box = event.target.closest('[data-add-option]');
    if (!box || event.key !== 'Enter') return;
    event.preventDefault();   // 엔터로 칸을 닫지 않는다
    addOption(box.dataset.addOption);
  });

  board.addEventListener('click', (event) => {
    const addButton = event.target.closest('.new-page');
    if (addButton) {
      const status = addButton.closest('.notion-column').dataset.status;
      const row = normalize({ status, ...filterDefaults() });
      rows.push(row);
      save();
      renderBoard();
      openPeek(row.id);
      return;
    }
    const tag = event.target.closest('.chip-filter');
    if (tag) return toggleFilter(tag.dataset.facet, tag.dataset.value);
    const card = event.target.closest('.notion-card');
    if (card) openPeek(card.dataset.id);
  });

  filters.addEventListener('click', (event) => {
    const chipButton = event.target.closest('.filter-chip');
    if (chipButton) return toggleFilter(chipButton.dataset.facet, chipButton.dataset.value);
    if (event.target.closest('.filter-clear')) {
      FACETS.forEach((facet) => { active[facet.key] = []; });
      boardQuery = '';
      boardSearch.value = '';
      renderBoard();
    }
  });

  // 주차 보드 찾기 칸 — 칸은 다시 그리지 않으므로 치는 동안 글자가 끊기지 않는다
  const boardSearch = boardView.querySelector('.board-search-input');
  boardSearch.addEventListener('input', () => {
    boardQuery = boardSearch.value;
    renderBoard();
  });
  boardSearch.addEventListener('keydown', (event) => {
    if (event.key !== 'Escape' || !boardSearch.value) return;
    boardSearch.value = '';
    boardQuery = '';
    renderBoard();
  });

  // 카드를 오른쪽 클릭하면 복제 · 링크 복사 · 삭제가 뜬다 (카드 밖에서는 브라우저 메뉴 그대로).
  // 메뉴는 달력들이 쓰는 공용 cardMenu 라 생김새 · 손놀림이 같다.
  board.addEventListener('contextmenu', (event) => {
    const card = event.target.closest('.notion-card');
    if (!card) return;
    const row = rows.find((one) => one.id === card.dataset.id);
    if (!row) return;
    cardMenu(event, [
      { key: 'twin', label: '복제', icon: 'copy' },
      { key: 'link', label: '링크 복사', icon: 'link' },
      { key: 'drop', label: '삭제', icon: 'trash-2', warn: true },
    ], (what) => {
      if (what === 'twin') {
        const at = rows.findIndex((one) => one.id === row.id);
        const twin = cloneRow(row);
        rows.splice(at < 0 ? rows.length : at + 1, 0, twin);   // 원본 바로 뒤에 둔다
        save();
        renderBoard();
        flashNote('복제했습니다');
        return;
      }
      if (what === 'link') {
        copyText(cardLink(currentWeekId, row.id))
          .then(() => flashNote('링크를 복사했습니다'))
          .catch(() => flashNote('복사를 못 했습니다 — 주소창의 주소를 그대로 쓰세요'));
        return;
      }
      if (what === 'drop') {
        if (!window.confirm(`'${row.name || '제목 없음'}' 카드를 지울까요?`)) return;
        const gone = rows.findIndex((one) => one.id === row.id);
        if (gone >= 0) rows.splice(gone, 1);
        markDrop('cards', row.id);
        if (openId === row.id) closePeek();
        save();
        renderBoard();
        flashNote('지웠습니다');
      }
    });
  });

  /* 카드 끌어 옮기기 — 칸(상태)뿐 아니라 **그 칸 안의 차례**까지 바꾼다.
     예전에는 칸만 바꾸고 자리는 rows 에 담긴 차례 그대로였다. 급한 것을 위로 올리려면
     지우고 다시 만드는 수밖에 없었다. */
  let draggingId = null;

  // 커서가 어느 카드의 **위쪽 절반**에 있으면 그 앞에 넣는다. 아무 데도 안 걸리면 맨 뒤.
  // 끌고 있는 카드는 세지 않는다 (자기 자신 앞에 넣는 셈이 되어 자리가 안 움직인다).
  const dropSpot = (column, y) => {
    const cards = [...column.querySelectorAll('.notion-card:not(.is-dragging)')];
    for (let at = 0; at < cards.length; at += 1) {
      const box = cards[at].getBoundingClientRect();
      if (y < box.top + box.height / 2) return cards[at].dataset.id;
    }
    return null;
  };

  const clearMarks = () => {
    board.querySelectorAll('.nc-drop').forEach((one) => one.classList.remove('nc-drop'));
    board.querySelectorAll('.nc-drop-end').forEach((one) => one.classList.remove('nc-drop-end'));
  };

  /* rows 는 week.rows 를 **그대로 가리킨다** — 여기서 splice 하면 시트에도 그 차례로 담긴다.
     새 배열을 만들어 rows 에 넣으면 그 연결이 끊겨 저장이 안 된다.
     바뀐 것이 없으면 false 를 준다 (제자리에 놓았을 때 괜히 저장하지 않으려고). */
  const moveCard = (id, status, beforeId) => {
    const at = rows.findIndex((one) => one.id === id);
    if (at < 0) return false;
    const mark = (list, kind) => list.map((one) => one.id).join('|') + '#' + kind;
    const was = mark(rows, rows[at].status);

    const [row] = rows.splice(at, 1);
    row.status = status;
    let to = beforeId ? rows.findIndex((one) => one.id === beforeId) : -1;
    if (to < 0) {
      // 그 칸의 마지막 뒤에 넣는다. 칸이 비어 있으면 맨 뒤로.
      let last = -1;
      rows.forEach((one, index) => { if (one.status === status) last = index; });
      to = last + 1;
    }
    rows.splice(to, 0, row);
    return was !== mark(rows, status);
  };

  board.addEventListener('dragstart', (event) => {
    const card = event.target.closest('.notion-card');
    if (!card) return;
    draggingId = card.dataset.id;
    card.classList.add('is-dragging');
  });
  board.addEventListener('dragend', (event) => {
    event.target.closest('.notion-card')?.classList.remove('is-dragging');
    draggingId = null;
    clearMarks();
  });
  board.addEventListener('dragover', (event) => {
    const column = event.target.closest('.notion-column');
    if (!column || !draggingId) return;
    event.preventDefault();          // 여기는 받는 자리라고 브라우저에 알린다
    const before = dropSpot(column, event.clientY);
    clearMarks();
    if (before) {
      const card = column.querySelector(`.notion-card[data-id="${CSS.escape(before)}"]`);
      if (card) card.classList.add('nc-drop');
    } else {
      column.classList.add('nc-drop-end');
    }
  });
  board.addEventListener('drop', (event) => {
    const column = event.target.closest('.notion-column');
    if (!column || !draggingId) return;
    event.preventDefault();
    const before = dropSpot(column, event.clientY);
    const id = draggingId;
    draggingId = null;
    clearMarks();
    if (moveCard(id, column.dataset.status, before)) commit();
  });

  peek.addEventListener('click', (event) => {
    if (event.target.closest('.peek-backdrop') || event.target.closest('.peek-close')) return closePeek();
    const row = rows.find((entry) => entry.id === openId);
    if (!row) return;
    const clashTake = event.target.closest('[data-clash-take]');
    if (clashTake) return dropClash(row, Number(clashTake.dataset.clashTake), true);
    const clashKeep = event.target.closest('[data-clash-keep]');
    if (clashKeep) return dropClash(row, Number(clashKeep.dataset.clashKeep), false);
    if (event.target.closest('.peek-delete')) {
      const index = rows.findIndex((entry) => entry.id === row.id);
      if (index >= 0) rows.splice(index, 1);
      markDrop('cards', row.id);
      closePeek();
      save();
      renderBoard();
      return;
    }
    const removeMedia = event.target.closest('.media-remove');
    if (removeMedia) {
      const name = removeMedia.closest('.media-note').dataset.media;
      row.media = row.media.filter((entry) => entry !== name);
      delete row.mediaNotes[name];
      delete row.mediaCounts[name];
      delete row.mediaDue[name];
      commit();
      return;
    }
    if (event.target.closest('.peek-save')) {
      // 기다리는 저장이 있으면 지금 보내고, 없으면 한 번 더 보낸다 (제목이 비어 있어도 저장은 된다)
      weekCache();
      weekNote = '저장 중…';
      tellPeek();
      if (weekSaveWait) flushWeeks();
      else sendWeeks();
      return;
    }
    if (event.target.closest('.peek-done')) {
      if (!row.name.trim()) {
        peek.querySelector('.peek-warning').hidden = false;
        peek.querySelector('.peek-title').focus();
        return;
      }
      return closePeek();
    }
    const picker = event.target.closest('.peek-picker');
    if (picker) {
      const list = peek.querySelector(`[data-options="${picker.dataset.picker}"]`);
      peek.querySelectorAll('.peek-options').forEach((other) => { if (other !== list) other.hidden = true; });
      list.hidden = !list.hidden;
      return;
    }
    const option = event.target.closest('.peek-option');
    if (option) {
      const key = option.closest('.peek-options').dataset.options;
      const prop = propByKey[key];
      const picked = option.dataset.option;
      if (prop.type === 'multi_select') {
        row[key] = row[key].includes(picked) ? row[key].filter((item) => item !== picked) : [...row[key], picked];
        if (key === 'media' && row.media.includes(picked) && row.mediaNotes[picked] === undefined) row.mediaNotes[picked] = NOTE_TEMPLATE;
      } else {
        row[key] = row[key] === picked ? '' : picked;
      }
      commit();
      if (prop.type === 'multi_select') peek.querySelector(`[data-options="${key}"]`).hidden = false;
      return;
    }
    const dropOption = event.target.closest('[data-drop-option]');
    if (dropOption) {
      const gone = dropOption.dataset.dropOption;
      const dropKey = dropOption.dataset.dropKey;
      if (customNames[dropKey]) {
        customNames[dropKey] = customNames[dropKey].filter((one) => one !== gone);
        customWrite(dropKey);
      }
      renderPeek();
      const list = peek.querySelector(`[data-options="${dropOption.dataset.dropKey}"]`);
      if (list) list.hidden = false;
      return;
    }
    const addGo = event.target.closest('[data-add-go]');
    if (addGo) { addOption(addGo.dataset.addGo); return; }
    const range = event.target.closest('.peek-range');
    if (range) {
      const key = range.dataset.edit;
      const current = row[key] || { start: '' };
      row[key] = current.end ? { start: current.start, end: '' } : { start: current.start || new Date().toISOString().slice(0, 10), end: current.start || new Date().toISOString().slice(0, 10) };
      if (!row[key].start) row[key] = null;
      commit();
      return;
    }
    if (!event.target.closest('.peek-options')) peek.querySelectorAll('.peek-options').forEach((list) => { list.hidden = true; });
  });

  peek.addEventListener('input', (event) => {
    const count = event.target.closest('[data-count]');
    if (count) {
      const row = rows.find((entry) => entry.id === openId);
      if (!row) return;
      if (count.value === '') delete row.mediaCounts[count.dataset.count];
      else row.mediaCounts[count.dataset.count] = count.value;
      save();
      renderBoard();
      const totalField = peek.querySelector('[data-computed="creativeCount"]');
      if (totalField) {
        const total = creativeTotal(row);
        totalField.firstChild.textContent = total ? `${total}개` : '비어 있음';
      }
      return;
    }
    const note = event.target.closest('[data-note]');
    if (note) {
      const row = rows.find((entry) => entry.id === openId);
      if (!row) return;
      row.mediaNotes[note.dataset.note] = note.value;
      save();
      return;
    }
    const field = event.target.closest('[data-edit]');
    if (!field || field.type === 'date') return;
    const row = rows.find((entry) => entry.id === openId);
    if (!row) return;
    row[field.dataset.edit] = field.value;
    commit({ redrawPeek: false });
  });

  peek.addEventListener('change', (event) => {
    const due = event.target.closest('[data-due]');
    if (due) {
      const row = rows.find((entry) => entry.id === openId);
      if (!row) return;
      if (due.value === '') delete row.mediaDue[due.dataset.due];
      else row.mediaDue[due.dataset.due] = due.value;
      commit();
      return;
    }
    const field = event.target.closest('[data-edit]');
    if (!field) return;
    const row = rows.find((entry) => entry.id === openId);
    if (!row) return;
    const key = field.dataset.edit;
    if (field.type === 'date') {
      const current = row[key] || { start: '', end: '' };
      const next = { ...current, [field.dataset.part]: field.value };
      row[key] = next.start ? next : null;
    } else return;
    commit();
  });

  let draggingMedia = null;
  const clearMediaDrag = () => {
    peek.querySelectorAll('.media-note').forEach((section) => {
      section.draggable = false;
      section.classList.remove('is-dragging', 'is-drop-target');
    });
  };
  peek.addEventListener('mousedown', (event) => {
    const handle = event.target.closest('.media-drag');
    if (handle) handle.closest('.media-note').draggable = true;
  });
  document.addEventListener('mouseup', () => { if (!draggingMedia) clearMediaDrag(); });
  peek.addEventListener('dragstart', (event) => {
    const section = event.target.closest('.media-note');
    if (!section || !section.draggable) return;
    draggingMedia = section.dataset.media;
    section.classList.add('is-dragging');
    event.dataTransfer?.setData('text/plain', draggingMedia);
  });
  peek.addEventListener('dragover', (event) => {
    if (!draggingMedia) return;
    const section = event.target.closest('.media-note');
    if (!section) return;
    event.preventDefault();
    peek.querySelectorAll('.media-note').forEach((entry) => entry.classList.toggle('is-drop-target', entry === section && entry.dataset.media !== draggingMedia));
  });
  peek.addEventListener('drop', (event) => {
    const section = event.target.closest('.media-note');
    if (!section || !draggingMedia) return;
    event.preventDefault();
    const row = rows.find((entry) => entry.id === openId);
    const moved = draggingMedia;
    draggingMedia = null;
    clearMediaDrag();
    if (!row) return;
    const from = row.media.indexOf(moved);
    const to = row.media.indexOf(section.dataset.media);
    if (from < 0 || to < 0 || from === to) return;
    row.media.splice(from, 1);
    row.media.splice(to, 0, moved);
    commit();
  });
  peek.addEventListener('dragend', () => { draggingMedia = null; clearMediaDrag(); });

  document.addEventListener('keydown', (event) => { if (event.key === 'Escape' && openId) closePeek(); });

  creativeBoard.querySelector('.new-page-button').addEventListener('click', () => {
    const row = normalize({ status: '요청', ...filterDefaults() });
    rows.push(row);
    save();
    renderBoard();
    openPeek(row.id);
  });

  let editingWeekId = null;
  const WEEK_FACETS = [
    { key: 'year', label: '년도', icon: 'calendar-range', color: 'blue' },
    { key: 'month', label: '월', icon: 'calendar', color: 'default' },
    { key: 'week', label: '주차', icon: 'calendar-days', color: 'orange', fixed: WEEK_CHOICES },
  ];
  const weekFilter = Object.fromEntries(WEEK_FACETS.map((facet) => [facet.key, []]));
  const byNumber = (a, b) => (parseInt(a, 10) || 0) - (parseInt(b, 10) || 0);
  const weekOptions = (facet) => facet.fixed
    || [...new Set(weeks.map((week) => week[facet.key]).filter(Boolean))].sort(byNumber);
  const anyWeekFilter = () => WEEK_FACETS.some((facet) => weekFilter[facet.key].length > 0);
  const filteredWeeks = () => (anyWeekFilter()
    ? weeks.filter((week) => WEEK_FACETS.every((facet) => !weekFilter[facet.key].length || weekFilter[facet.key].includes(week[facet.key])))
    : weeks);

  /* ── 모든 주차에서 카드 찾기 ─────────────────────────────────────
     찾기 칸은 **한 번만 만들어 두고 다시 그리지 않는다** — 목록은 저장 알림이 올 때마다
     통째로 다시 그려지는데, 칸까지 다시 그리면 치던 글자 · 커서가 날아간다.
     찾는 말이 있으면 주차 표 대신 걸린 카드 표를 보여 준다. 줄을 누르면 그 주차 · 카드가 열린다. */
  let weekQuery = '';
  const weekTop = document.createElement('div');
  const weekSearchBar = document.createElement('div');
  weekSearchBar.className = 'week-search';
  weekSearchBar.innerHTML = `<label class="creative-search"><i data-lucide="search"></i><input type="search" class="week-search-input"
    placeholder="모든 주차에서 카드 찾기 (이름 · 행사명 · SKU · 매체 · 담당자 · 메모)" autocomplete="off"></label>`;
  const weekBody = document.createElement('div');
  weekList.appendChild(weekTop);
  weekList.appendChild(weekSearchBar);
  weekList.appendChild(weekBody);
  const weekSearch = weekSearchBar.querySelector('.week-search-input');

  const searchHits = () => {
    const words = searchWords(weekQuery);
    const hits = [];
    weeks.forEach((week) => week.rows.forEach((row) => {
      if (cardMatches(row, words)) hits.push({ week, row });
    }));
    return hits;
  };
  const renderSearchHits = () => {
    const hits = searchHits();
    const list = hits.slice(0, 200).map(({ week, row }) => `
      <tr class="search-hit" data-week="${week.id}" data-card="${row.id}" title="눌러서 이 카드 열기">
        <td class="search-hit-week">${escapeHtml(weekName(week))}</td>
        <td class="search-hit-name">${escapeHtml(row.name || '제목 없음')}${row.event ? `<small>${escapeHtml(row.event)}</small>` : ''}</td>
        <td>${chip(propByKey.status, row.status)}</td>
        <td><div class="chips">${row.sku.map((one) => chip(propByKey.sku, one)).join('')}</div></td>
        <td><div class="chips">${row.media.map((one) => chip(propByKey.media, one)).join('')}</div></td>
        <td><div class="chips">${row.owners.map((one) => chip(propByKey.owners, one)).join('')}</div></td>
        <td class="search-hit-date">${escapeHtml(row.dueDate?.start || '')}</td>
      </tr>`).join('');
    return `<div class="filter-summary"><button type="button" class="week-search-clear"><i data-lucide="x"></i>찾기 지우기</button>
        <span class="filter-count">카드 ${hits.length}장${hits.length > 200 ? ' (앞 200장만 보입니다)' : ''}</span></div>
      <div class="week-table-wrap"><table class="week-table search-table">
        <thead><tr><th>주차</th><th>이름 · 행사명</th><th>상태</th><th>SKU</th><th>매체</th><th>담당자</th><th>전달희망</th></tr></thead>
        <tbody>${list || '<tr class="week-empty"><td colspan="7">찾는 말이 들어간 카드가 없습니다.</td></tr>'}</tbody>
      </table></div>`;
  };
  weekSearch.addEventListener('input', () => {
    weekQuery = weekSearch.value;
    renderWeekList();
  });
  weekSearch.addEventListener('keydown', (event) => {
    if (event.key !== 'Escape' || !weekSearch.value) return;
    weekSearch.value = '';
    weekQuery = '';
    renderWeekList();
  });

  const renderWeekList = () => {
    weekTop.innerHTML = `
      <div class="week-head">
        <h2>주간 소재요청</h2>
        <span class="week-note">${escapeHtml(weekNote)}</span>
        <button type="button" class="week-pull" title="시트에서 다시 불러옵니다"><i data-lucide="refresh-cw"></i>새로고침</button>
        <button type="button" class="week-add"><i data-lucide="plus"></i>주간 소재요청 추가</button>
      </div>`;
    if (searchWords(weekQuery).length) {
      weekBody.innerHTML = renderSearchHits();
      lucide.createIcons();
      return;
    }
    weekBody.innerHTML = `
      <div class="week-filters">
        ${WEEK_FACETS.map((facet) => `<div class="week-filter-row${weekFilter[facet.key].length ? ' is-active' : ''}">
          <span class="filter-label"><i data-lucide="${facet.icon}"></i>${escapeHtml(facet.label)}</span>
          <span class="filter-options">${weekOptions(facet).map((value) => `<button type="button" class="week-filter-chip chip chip-${facet.color}${weekFilter[facet.key].includes(value) ? ' is-on' : ''}" data-facet="${facet.key}" data-value="${escapeHtml(value)}" aria-pressed="${weekFilter[facet.key].includes(value)}">${escapeHtml(value)}</button>`).join('')}</span>
        </div>`).join('')}
        ${anyWeekFilter() ? `<div class="filter-summary"><button type="button" class="week-filter-clear">전체 보기</button><span class="filter-count">${filteredWeeks().length}건 표시</span></div>` : ''}
      </div>
      <div class="week-table-wrap"><table class="week-table">
        <thead><tr><th class="week-grip-head"></th><th>년도</th><th>월</th><th>주차</th><th>건수</th><th class="week-spacer"></th><th>수정</th><th>공유</th><th>삭제</th></tr></thead>
        <tbody>${filteredWeeks().map((week) => (week.id === editingWeekId ? `
          <tr class="week-row is-editing" data-week="${week.id}">
            <td class="week-grip"></td>
            <td><input class="week-input" data-field="year" value="${escapeHtml(week.year)}" placeholder="2026년"></td>
            <td><select class="week-input" data-field="month">${MONTH_CHOICES.map((name) => `<option${name === week.month ? ' selected' : ''}>${name}</option>`).join('')}</select></td>
            <td><select class="week-input" data-field="week">${WEEK_CHOICES.map((name) => `<option${name === week.week ? ' selected' : ''}>${name}</option>`).join('')}</select></td>
            <td class="week-count">${skuCount(week)}건</td>
            <td class="week-spacer"></td>
            <td colspan="3"><div class="week-edit-actions"><button type="button" class="week-save">저장</button><button type="button" class="week-cancel">취소</button></div></td>
          </tr>` : `
          <tr class="week-row" data-week="${week.id}">
            <td class="week-grip"><button type="button" class="week-drag"
              aria-label="순서 변경" title="끌어서 순서 변경"><i data-lucide="grip-vertical"></i></button></td>
            <td class="week-year">${escapeHtml(week.year)}</td>
            <td class="week-month">${escapeHtml(week.month)}</td>
            <td><span class="chip chip-orange">${escapeHtml(week.week)}</span></td>
            <td class="week-count">${skuCount(week)}건</td>
            <td class="week-spacer"></td>
            <td><button type="button" class="week-edit" aria-label="수정"><i data-lucide="pencil"></i></button></td>
            <td><button type="button" class="week-share" data-link="${escapeHtml(shareLink(week))}"><i data-lucide="link"></i>복사</button></td>
            <td><button type="button" class="week-delete">삭제</button></td>
          </tr>`)).join('') || '<tr class="week-empty"><td colspan="9">해당하는 주차가 없습니다.</td></tr>'}</tbody>
      </table></div>`;
    lucide.createIcons();
  };

  // 끌어서 순서 바꾸기. 걸러 보는 중이라도 실제 배열에서 옮긴다 (놓은 줄의 옆자리로).
  let dragWeekId = null;
  let dragMoved = false;

  const clearWeekMarks = () => weekList.querySelectorAll('.week-row').forEach((one) => {
    one.classList.remove('is-over-top', 'is-over-bottom');
  });

  const moveWeek = (fromId, toId, after) => {
    const from = weeks.findIndex((week) => week.id === fromId);
    if (from < 0) return;
    const [moved] = weeks.splice(from, 1);
    let to = weeks.findIndex((week) => week.id === toId);
    if (to < 0) to = weeks.length;
    else if (after) to += 1;
    weeks.splice(to, 0, moved);
    save();
  };

  const dropAfter = (row, event) => {
    const box = row.getBoundingClientRect();
    return event.clientY > box.top + (box.height / 2);
  };

  // 손잡이를 누른 채 옮긴다. 마우스를 놓을 때까지는 다시 그리지 않는다 (그리면 잡고 있던 것이 사라진다).
  const weekUnder = (x, y) => document.elementFromPoint(x, y)?.closest?.('.week-row') || null;

  weekList.addEventListener('pointerdown', (event) => {
    const handle = event.target.closest('.week-drag');
    if (!handle || event.button !== 0) return;
    const row = handle.closest('.week-row');
    if (!row) return;
    event.preventDefault();
    dragWeekId = row.dataset.week;
    dragMoved = false;
    row.classList.add('is-dragging');
    try { handle.setPointerCapture(event.pointerId); } catch { /* 거들기다 */ }
  });

  weekList.addEventListener('pointermove', (event) => {
    if (!dragWeekId) return;
    dragMoved = true;
    const row = weekUnder(event.clientX, event.clientY);
    clearWeekMarks();
    if (!row || row.dataset.week === dragWeekId) return;
    row.classList.add(dropAfter(row, event) ? 'is-over-bottom' : 'is-over-top');
  });

  const endWeekDrag = (event) => {
    if (!dragWeekId) return;
    const row = dragMoved ? weekUnder(event.clientX, event.clientY) : null;
    if (row && row.dataset.week !== dragWeekId) moveWeek(dragWeekId, row.dataset.week, dropAfter(row, event));
    dragWeekId = null;
    renderWeekList();
  };

  weekList.addEventListener('pointerup', endWeekDrag);
  weekList.addEventListener('pointercancel', endWeekDrag);

  const openWeek = (id) => {
    const week = weeks.find((entry) => entry.id === id);
    if (!week) return;
    currentWeekId = id;
    rows = week.rows;
    FACETS.forEach((facet) => { active[facet.key] = []; });
    boardQuery = '';
    boardSearch.value = '';
    boardView.querySelector('.board-title').textContent = weekName(week);
    weekList.hidden = true;
    boardView.hidden = false;
    window.history.replaceState(null, '', `#creative-planning/${week.id}`);
    renderBoard();
  };

  const backToList = () => {
    closePeek();
    currentWeekId = null;
    rows = [];
    boardView.hidden = true;
    weekList.hidden = false;
    window.history.replaceState(null, '', '#creative-planning');
    renderWeekList();
  };

  weekList.addEventListener('click', (event) => {
    if (event.target.closest('.week-search-clear')) {
      weekSearch.value = '';
      weekQuery = '';
      renderWeekList();
      weekSearch.focus();
      return;
    }
    const hit = event.target.closest('.search-hit');
    if (hit) {
      // 찾던 말은 남겨 둔다 — [주간 목록] 으로 돌아오면 같은 결과가 그대로 있다
      openWeek(hit.dataset.week);
      if (rows.some((row) => row.id === hit.dataset.card)) openPeek(hit.dataset.card);
      return;
    }
    if (event.target.closest('.week-pull')) {
      weekNote = '시트에서 불러오는 중…';
      renderWeekList();
      pullWeeks(true);      // 누른 것은 '시트 그대로' 다 (합치지 않는다)
      return;
    }
    if (event.target.closest('.week-add')) {
      const week = normalizeWeek({ year: yearFor(new Date()), month: monthFor(new Date()), week: weekNoFor(new Date()) });
      // 같은 주차가 이미 있으면 물어본다. 빈 주차가 목록 맨 위에 하나 더 생기면
      // 그 줄을 열게 되어 '적어 둔 내용이 사라진' 것처럼 보인다.
      const twin = weeks.find((one) => one.year === week.year && one.month === week.month && one.week === week.week);
      if (twin && !window.confirm(`'${weekName(week)}'가 이미 있습니다 (카드 ${twin.rows.length}건).`
        + '\n\n빈 주차를 하나 더 만들까요? [취소] 를 누르면 있는 주차를 엽니다.')) {
        editingWeekId = null;
        renderWeekList();
        openWeek(twin.id);
        return;
      }
      weeks.unshift(week);
      editingWeekId = week.id;
      // 필터 · 찾기가 켜져 있으면 새 행이 걸러져 보이지 않으므로 해제한다
      WEEK_FACETS.forEach((facet) => { weekFilter[facet.key] = []; });
      weekSearch.value = '';
      weekQuery = '';
      save();
      renderWeekList();
      weekList.querySelector('.week-input')?.focus();
      return;
    }
    const copyButton = event.target.closest('.week-share');
    if (copyButton) {
      const link = copyButton.dataset.link;
      const done = () => { copyButton.classList.add('is-copied'); copyButton.lastChild.textContent = '복사됨'; };
      if (window.navigator.clipboard?.writeText) window.navigator.clipboard.writeText(link).then(done, () => window.prompt('링크를 복사하세요', link));
      else window.prompt('링크를 복사하세요', link);
      done();
      return;
    }
    const facetButton = event.target.closest('.week-filter-chip');
    if (facetButton) {
      const { facet, value } = facetButton.dataset;
      weekFilter[facet] = weekFilter[facet].includes(value)
        ? weekFilter[facet].filter((entry) => entry !== value)
        : [...weekFilter[facet], value];
      renderWeekList();
      return;
    }
    if (event.target.closest('.week-filter-clear')) {
      WEEK_FACETS.forEach((facet) => { weekFilter[facet.key] = []; });
      renderWeekList();
      return;
    }
    if (event.target.closest('.week-drag')) return;
    const rowElement = event.target.closest('.week-row');
    if (!rowElement) return;
    const week = weeks.find((entry) => entry.id === rowElement.dataset.week);
    if (!week) return;
    if (event.target.closest('.week-edit')) {
      editingWeekId = week.id;
      renderWeekList();
      weekList.querySelector('.week-input')?.focus();
      return;
    }
    if (event.target.closest('.week-save')) {
      const before = { year: week.year, month: week.month, week: week.week };
      rowElement.querySelectorAll('.week-input').forEach((field) => { week[field.dataset.field] = field.value.trim() || week[field.dataset.field]; });
      /* 이름이 같은 주차가 둘이 되면 목록에서 어느 쪽이 어느 쪽인지 알 수 없다.
         (예전에는 그 상태로 두면 다음에 열 때 한쪽이 말없이 사라지기까지 했다) */
      const twin = weeks.find((one) => one.id !== week.id && one.year === week.year
        && one.month === week.month && one.week === week.week);
      if (twin && !window.confirm(`'${weekName(week)}'가 이미 있습니다 (카드 ${twin.rows.length}건).`
        + '\n\n이름이 같은 주차를 둘로 둘까요? [취소] 를 누르면 되돌립니다.')) {
        week.year = before.year;
        week.month = before.month;
        week.week = before.week;
        renderWeekList();
        return;
      }
      editingWeekId = null;
      save();
      renderWeekList();
      return;
    }
    if (event.target.closest('.week-cancel')) {
      editingWeekId = null;
      renderWeekList();
      return;
    }
    if (event.target.closest('.week-delete')) {
      if (!window.confirm(`'${weekName(week)}'을(를) 삭제할까요? 카드 ${week.rows.length}건이 함께 사라집니다.`)) return;
      weeks = weeks.filter((entry) => entry.id !== week.id);
      markDrop('weeks', week.id);
      editingWeekId = null;
      save();
      renderWeekList();
      return;
    }
    if (editingWeekId === week.id) return;
    openWeek(week.id);
  });

  boardView.querySelector('.back-to-list').addEventListener('click', backToList);

  renderWeekList();

  // 사본으로 먼저 그려 두고, 시트에서 받아 오면 그것으로 바꿔 그린다.
  // 부르는 것은 스크립트가 다 읽힌 뒤에 — askSheet 가 이 아래에 선언돼 있다.
  weekNote = '시트에서 불러오는 중…';
  renderWeekList();
  /* 괄호 없이 넘기면 안 된다 — 브라우저(파이어폭스)가 늦은 정도를 인자로 얹어 줘서
     그 값이 mine 으로 새어 들어간다. 그러면 '처음 읽기' 인데도 합치지 않고
     시트 것으로 통째로 갈아 버린다. */
  window.setTimeout(() => pullWeeks(), 0);

  // '#creative-planning/<주차>' 또는 '#creative-planning/<주차>/<카드>'
  const linked = window.location.hash.startsWith('#creative-planning/')
    ? window.location.hash.slice('#creative-planning/'.length).split('/') : [];
  const linkedId = linked[0] || '';
  if (linkedId && weeks.some((week) => week.id === linkedId)) {
    openWeek(linkedId);
    // 카드까지 적혀 있으면 그 카드를 펼친다 (없는 카드면 주차만 열고 만다)
    if (linked[1] && rows.some((row) => row.id === linked[1])) openPeek(linked[1]);
  }
}

document.querySelectorAll('.tree-group').forEach((group) => {
  group.addEventListener('click', () => {
    group.classList.toggle('is-open');
    const children = group.nextElementSibling;
    children.hidden = !group.classList.contains('is-open');
    group.querySelector('svg')?.style.setProperty('transform', group.classList.contains('is-open') ? 'rotate(0deg)' : 'rotate(-90deg)');
  });
});

// 전용 화면을 가진 메뉴 (그 외에는 대시보드를 보여준다)
const VIEWS = {
  /* 판매채널 추이는 **메뉴에서 내렸다.** 화면 조각(#event-result)도 그 코드도
     그대로 두었고, 시트(추이판매채널)는 손대지 않았다 — 거기 담긴 판매수 · 매출 ·
     사전알림을 **행사별 결과가 지금도 읽고 쓴다.** 다시 올리려면 이 줄과
     index.html 의 메뉴 단추를 되살리면 된다.
       '판매채널 추이': { section: '#event-result', hash: '#event' }, */
  '행사별 결과': { section: '#event-report', hash: '#event-report-view' },
  '콘텐츠 일정': { section: '#content-schedule', hash: '#content-cal' },
  '광고소재 기획': { section: '#creative-board', hash: '#creative-planning' },
  '광고소재 파일명': { section: '#filename-tool', hash: '#filename' },
  '광고소재 검수': { section: '#creative-checker', hash: '#creative-check' },
  // hash 는 섹션 id 와 달라야 한다. 같으면 브라우저가 그 요소로 스크롤해 버린다.
  '메타 광고 세팅': { section: '#ad-setup', hash: '#meta-ad-setup' },
  '카카오 광고 세팅': { section: '#kakao-ad-setup', hash: '#kakao-setup' },
  '소재 제작': { section: '#banner-maker', hash: '#banner' },
  '퍼포먼스일정': { section: '#brand-schedule', hash: '#performance-schedule' },
  '주간미팅 작성': { section: '#weekly-write', hash: '#weekly' },
  '온보딩 자료': { section: '#onboarding', hash: '#onboarding-docs' },
  'UTM 빌더': { section: '#utm-builder', hash: '#utm' },
  '매체별 성과': { section: '#media-performance', hash: '#media-report' },
  '소재별 결과': { section: '#creative-performance', hash: '#creative-result' },
  '카페24 결과': { section: '#cafe24-result', hash: '#cafe24' },
  '페이지 결과': { section: '#page-performance', hash: '#page-result' },
  '월별 예산': { section: '#budget-plan', hash: '#budget' },
  'KOL라이브': { section: '#kol-live', hash: '#kol' },
};
const DASHBOARD_PARTS = ['.content-tabs', '.target-section', '.channel-section', '.notes-section'];

document.querySelectorAll('[data-view]').forEach((item) => {
  item.addEventListener('click', () => {
    const view = VIEWS[item.dataset.view];
    document.querySelectorAll('[data-view]').forEach((entry) => entry.classList.remove('is-active'));
    item.classList.add('is-active');
    document.querySelector('#page-heading').textContent = item.dataset.view;
    DASHBOARD_PARTS.forEach((selector) => { document.querySelector(selector).hidden = Boolean(view); });
    Object.values(VIEWS).forEach((entry) => {
      document.querySelector(entry.section).hidden = !view || entry.section !== view.section;
    });
    const keepDetail = view && location.hash.startsWith(`${view.hash}/`);
    history.replaceState(null, '', view ? (keepDetail ? location.hash : view.hash) : '#dashboard');
  });
});


// ── 행사별 성과 ────────────────────────────────────────────────────
// 미닉스 워크스페이스(my-pages)의 '행사별 결과' 화면을 그대로 끌어다 붙인다.
// 그쪽 껍데기까지 들어오지 않게 **그 화면 파일만** 부른다.
//
// 로그인은 그쪽 쿠키를 쓴다. 그 쿠키가 sameSite=lax 라 **iframe 에는 안 실려 간다** —
// 그래서 로그인 안 된 것처럼 보일 수 있다. 그때는 [새 탭에서 열기] 로 열어 보면 된다.
// (고치려면 my-pages 의 세션 쿠키를 sameSite=none 으로 바꿔야 한다)
// ── 광고소재 검수 ──────────────────────────────────────────────────
// 검수 사이트(ad-creative-checker)를 이 화면 안에 띄운다. 행사명 · 문구는 그 사이트에서
// 직접 적는다 — 워크스페이스에서 값을 넘겨 주지 않는다 (넘기는 다리를 걷어냈다).
const creativeChecker = document.querySelector('#creative-checker');
if (creativeChecker) {
  const frame = creativeChecker.querySelector('iframe');
  const note = creativeChecker.querySelector('.checker-note');
  let waitTimer = null;

  // 검수 사이트는 Render 무료 플랜이라 아무도 안 쓰면 잠든다. 처음 열면 1분쯤 걸리는데
  // 그동안 틀이 하얗기만 해서 '안 뜬다' 로 보인다. 그래서 기다리는 중이라고 적어 준다.
  const tellWait = (text) => {
    if (!note) return;
    note.textContent = text || '';
    note.hidden = !text;
  };

  const loadFrame = () => {
    if (frame.getAttribute('src')) return;
    tellWait('검수 사이트를 불러오는 중…');
    if (waitTimer) window.clearTimeout(waitTimer);
    waitTimer = window.setTimeout(() => {
      tellWait('검수 사이트가 잠에서 깨는 중일 수 있습니다 (처음 열면 1분쯤 걸립니다). '
        + '계속 비어 있으면 [새로고침] 이나 [새 탭으로 열기] 를 눌러 주세요.');
    }, 12000);
    frame.src = frame.dataset.src;
  };

  frame.addEventListener('load', () => {
    if (waitTimer) window.clearTimeout(waitTimer);
    waitTimer = null;
    tellWait('');
  });

  new MutationObserver(() => {
    if (creativeChecker.hidden) return;
    loadFrame();
  }).observe(creativeChecker, { attributes: true, attributeFilter: ['hidden'] });

  if (!creativeChecker.hidden) loadFrame();

  creativeChecker.querySelector('.checker-reload').addEventListener('click', () => {
    frame.removeAttribute('src');
    loadFrame();
  });
  creativeChecker.querySelector('.checker-open').addEventListener('click', () => window.open(frame.dataset.src, '_blank', 'noopener'));

  // 크게 보기 — 이 칸만 화면 전체로 넓힌다 (Esc 로 돌아온다)
  creativeChecker.querySelector('.checker-big')?.addEventListener('click', () => {
    const box = creativeChecker.querySelector('.checker-frame');
    if (document.fullscreenElement) { document.exitFullscreen(); return; }
    box?.requestFullscreen?.().catch(() => tellWait('이 브라우저에서는 크게 보기가 막혀 있습니다.'));
  });
}

// 그 화면이 처음 보일 때 한 번만 부른다 (안 열면 아예 안 부른다).
// 주소에 해시가 붙어 바로 열리는 경우도 있어, 지금 이미 보이면 그 자리에서 부른다.
const openViewOnce = (section, run) => {
  if (!section) return;
  let done = false;
  const go = () => {
    if (done || section.hidden) return;
    done = true;
    run();
  };
  new MutationObserver(go).observe(section, { attributes: true, attributeFilter: ['hidden'] });
  go();
};

const openedView = Object.entries(VIEWS).find(([, entry]) => window.location.hash.startsWith(entry.hash));
if (openedView) document.querySelector(`button[data-view='${openedView[0]}']`)?.click();
/* 주소에 아무것도 없이 들어오면 **월별 예산**을 연다. 예전에는 대시보드가 열리면서
   메뉴는 엉뚱한 곳(판매채널 추이)에 불이 들어와 있었다 — 보이는 화면과 눌린 메뉴가
   달랐다. 대시보드는 주소에 #dashboard 를 달면 그대로 열린다. */
else document.querySelector(`button[data-view='월별 예산']`)?.click();

// 다른 워크스페이스가 이 화면을 틀(iframe)로 끌어다 쓸 때는, 부모가 주소의 해시만 바꿔
// 화면을 옮긴다 (같은 문서라 다시 읽히지 않는다). 그래서 해시가 바뀌면 그 화면으로 옮겨 준다.
// 메뉴를 눌러 바뀌는 해시는 replaceState 라 이 일이 안 일어나므로 서로 부딪히지 않는다.
window.addEventListener('hashchange', () => {
  const want = Object.entries(VIEWS).find(([, entry]) => window.location.hash.startsWith(entry.hash));
  if (!want) return;
  const button = document.querySelector(`button[data-view='${want[0]}']`);
  if (button && !button.classList.contains('is-active')) button.click();
});

document.querySelectorAll('.week-button').forEach((button) => {
  button.addEventListener('click', () => {
    document.querySelectorAll('.week-button').forEach((entry) => entry.classList.remove('active'));
    button.classList.add('active');
  });
});

document.querySelectorAll('.segmented button').forEach((button) => {
  button.addEventListener('click', () => {
    document.querySelectorAll('.segmented button').forEach((entry) => entry.classList.remove('selected'));
    button.classList.add('selected');
  });
});

/* 팀 메모. 이름이 '팀 메모' 인데 그 브라우저에만 있으면 팀이 못 본다 — 시트가 원본이고
   localStorage 는 사본이다 (시트를 못 읽을 때 화면을 바로 띄우려고 남겨 둔다).
   여러 사람이 같은 순간에 고치면 뒤에 저장한 것이 이긴다. 남이 고친 것은 새로고침으로 받는다. */
const teamNote = document.querySelector('#team-note');
const autosaveStatus = document.querySelector('#autosave-status');
const notePull = document.querySelector('#note-pull');
const NOTE_KEY = 'minix-team-note';
let noteTyped = false;          // 이 사람이 이 화면에서 글을 건드렸는가
let noteSaveWait = null;

const noteTell = (icon, words) => {
  autosaveStatus.innerHTML = `<i data-lucide="${icon}"></i>${words}`;
  lucide.createIcons();
};
const noteClock = (value) => {
  const at = value ? new Date(value) : null;
  if (!at || Number.isNaN(at.getTime())) return '';
  return at.toLocaleTimeString('ko-KR', { hour: '2-digit', minute: '2-digit' });
};

try {
  const kept = localStorage.getItem(NOTE_KEY);
  if (kept) teamNote.value = kept;
} catch { /* 거들기다 */ }

const noteLoad = (mine) => {
  noteTell('cloud-download', '불러오는 중…');
  return askSheet({ action: 'noteGet' })
    .then((body) => {
      const there = String(body.text || '');
      // 이 사람이 방금 적고 있는 글은 덮지 않는다. 사람이 새로고침을 누른 때는 시트를 따른다.
      if (!mine && noteTyped) return;
      // 시트가 비어 있는데 이 브라우저에만 글이 있으면 그 글을 올려 준다 (잃지 않게)
      if (!there.trim() && teamNote.value.trim() && !mine) {
        noteTell('cloud-upload', '이 브라우저에만 있던 메모를 시트에 올립니다');
        noteSave();
        return;
      }
      teamNote.value = there;
      try { localStorage.setItem(NOTE_KEY, there); } catch { /* 거들기다 */ }
      const when = noteClock(body.updatedAt);
      noteTell('cloud-check', there.trim() ? `시트에서 불러옴${when ? ` · ${when}` : ''}` : '시트에 메모가 없습니다');
    })
    .catch((reason) => {
      noteTell('cloud-off', `시트에서 못 읽었습니다 — 이 브라우저 값만 보입니다 (${reason.message})`);
    });
};

const noteSave = () => {
  try { localStorage.setItem(NOTE_KEY, teamNote.value); } catch { /* 거들기다 */ }
  if (noteSaveWait) window.clearTimeout(noteSaveWait);
  noteTell('cloud-upload', '저장 중…');
  noteSaveWait = window.setTimeout(() => {
    noteSaveWait = null;
    askSheet({ action: 'notePut', text: teamNote.value, by: '' })
      .then((body) => { noteTell('cloud-check', `저장됨${noteClock(body.savedAt) ? ` · ${noteClock(body.savedAt)}` : ''}`); })
      .catch((reason) => { noteTell('cloud-off', `시트에 저장 못 함 — ${reason.message} (이 브라우저에는 남아 있습니다)`); });
  }, 900);
};

teamNote.addEventListener('input', () => {
  noteTyped = true;
  noteSave();
});
if (notePull) notePull.addEventListener('click', () => noteLoad(true));
// askSheet 는 이 아래에 선언돼 있다. 스크립트를 다 읽은 뒤에 부른다.
window.setTimeout(() => noteLoad(false), 0);

// 파일명 적재 시트와 그 시트에 배포한 Apps Script 웹 앱. 파일명 · UTM 빌더 두 화면이 함께 쓴다.
const SHEET_URL = 'https://docs.google.com/spreadsheets/d/1-IrBGbuQmcQ9Za1LCZKfV6XUaGIV5gtut5npHw0Gu_E/edit';
const SHEET_ENDPOINT = 'https://script.google.com/macros/s/AKfycbwWEYRTgiY7g5Hoz1U5Y9HGauaSjuZal5AQmO4vU8lN-SrU2xwc17wszUpPypHBixbV/exec';

// ── 로그인 (미닉스 구글 계정만) ────────────────────────────────────────
// 이 화면은 파이어베이스 호스팅에 올린 정적 파일이라 그 자체로는 문을 걸 수 없다. 두 겹으로 막는다:
//   ① 여기 — 구글 로그인을 하지 않았으면 화면을 덮어 아무것도 보여 주지 않는다
//   ② 시트 쪽(Code.gs) — 요청마다 로그인 표(ID 토큰)를 확인한다. 주소가 새어도 소용이 없다.
// 아래 값들은 공개돼도 되는 것이다 (누구나 볼 수 있는 웹 키다). 실제 문은 ② 가 지킨다.
const FIREBASE_CONFIG = {
  apiKey: 'AIzaSyB6ce9On5hjmyB_5Gz-uSljpZAryWtwBo8',
  authDomain: 'minix-salemarketing.firebaseapp.com',
  projectId: 'minix-salemarketing',
  appId: '1:1064699147013:web:8a4c30dc7e7142549b7d6c',
};
const LOGIN_DOMAINS = ['athomecorp.com'];
// 내 PC 에서 열어 보는 것(localhost · 파일 열기)은 문을 걸지 않는다. 시트 쪽 검사는 그대로다.
const LOGIN_LOCAL = /^(localhost|127\.0\.0\.1|\[::1\])?$/.test(location.hostname);

const rawFetch = window.fetch.bind(window);
let letIn = null;
const loginOpen = new Promise((done) => { letIn = done; });   // 로그인이 끝나면 풀린다
// 문을 걸지 말지는 파이어베이스에 물어본 뒤에 정해진다. 그때까지 시트 요청을 붙들고 있어야 한다 —
// 안 그러면 화면을 열자마자 나가는 요청들이 로그인 표 없이 먼저 빠져나간다.
let tellPlan = null;
const loginPlan = new Promise((done) => { tellPlan = done; });
const loginGate = document.querySelector('#login-gate');

const loginSay = (text, bad) => {
  const box = document.querySelector('#login-note');
  if (!box) return;
  box.textContent = text || '';
  box.classList.toggle('is-bad', Boolean(bad));
};

const loginMine = (mail) => LOGIN_DOMAINS
  .some((one) => String(mail || '').toLowerCase().endsWith(`@${one}`));

// 시트로 보낼 로그인 표. 로그인 전이면 될 때까지 기다린다 (기다린 요청은 로그인 뒤에 저절로 나간다).
const loginToken = () => loginPlan.then((need) => {
  if (!need) return '';
  if (EMBED_MODE) return loginOpen.then(() => embedMint());
  return loginOpen.then(() => {
    const who = firebase.auth().currentUser;
    return who ? who.getIdToken() : '';
  });
});

// 시트로 가는 모든 요청에 로그인 표를 끼운다.
// 부르는 곳이 열 군데라 하나하나 고치지 않고 여기서 한 번에 붙인다 (앞으로 늘어나도 따라온다).
window.fetch = (url, options) => {
  if (String(url) !== SHEET_ENDPOINT) return rawFetch(url, options);
  return loginToken().then((token) => {
    const next = Object.assign({}, options || {});
    let body = {};
    try { body = JSON.parse(String(next.body || '{}')); } catch { body = {}; }
    if (token) body.token = token;
    next.body = JSON.stringify(body);
    return rawFetch(url, next);
  });
};

// ── 틀(iframe) 안에서 — 우리 사이트의 로그인을 빌려 온다 ──────────────
// 남의 사이트 안에 들어가 있으면 브라우저가 저장 공간을 따로 두어 우리 로그인이 보이지 않는다.
// 우리 사이트로 직접 열리는 작은 창에서 갱신 열쇠를 받아 두고, 그것으로 표를 만들어 쓴다.
const EMBED_MODE = document.documentElement.classList.contains('embed-mode');
const EMBED_KEY = 'minix-embed-login-v1';
let embedTicket = null;                         // { token, until }

const embedHave = () => { try { return localStorage.getItem(EMBED_KEY) || ''; } catch { return ''; } };
const embedKeep = (key) => { try { localStorage.setItem(EMBED_KEY, key); } catch { /* 거들기다 */ } };
const embedDrop = () => { try { localStorage.removeItem(EMBED_KEY); } catch { /* 거들기다 */ } };

// 갱신 열쇠로 로그인 표를 받는다. 표는 한 시간이면 낡으므로 그때마다 새로 받는다.
const embedMint = () => {
  const key = embedHave();
  if (!key) return Promise.resolve('');
  if (embedTicket && embedTicket.until > Date.now() + 60000) return Promise.resolve(embedTicket.token);
  return rawFetch(`https://securetoken.googleapis.com/v1/token?key=${FIREBASE_CONFIG.apiKey}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: `grant_type=refresh_token&refresh_token=${encodeURIComponent(key)}`,
  })
    .then((response) => response.json())
    .then((body) => {
      if (!body || !body.id_token) throw new Error('열쇠가 낡았습니다');
      if (body.refresh_token) embedKeep(body.refresh_token);
      embedTicket = { token: body.id_token, until: Date.now() + (Number(body.expires_in) || 3600) * 1000 };
      return embedTicket.token;
    })
    .catch(() => { embedDrop(); embedTicket = null; return ''; });
};

const loginShut = () => {
  if (loginGate) loginGate.hidden = true;
  document.documentElement.classList.remove('is-gated');
};
const loginShow = () => {
  if (loginGate) loginGate.hidden = false;
  document.documentElement.classList.add('is-gated');
};
let loginTried = false;                         // 이 화면에서 [구글로 로그인] 을 눌렀나

const loginWho = (user) => {
  const line = document.querySelector('#side-who');
  const mail = document.querySelector('#side-mail');
  if (mail) mail.textContent = user ? user.email : '';
  if (line) line.hidden = !user;
};

const loginStart = () => {
  if (LOGIN_LOCAL || !window.firebase || !window.firebase.auth) { loginShut(); tellPlan(false); letIn(); return; }
  // 파이어베이스 콘솔에서 Authentication 을 켰는지 먼저 물어본다.
  // 아직 안 켰으면 문을 걸지 않는다 — 켜는 순간부터 저절로 걸린다 (다시 배포할 것 없다).
  rawFetch(`https://identitytoolkit.googleapis.com/v1/projects?key=${FIREBASE_CONFIG.apiKey}`)
    .then((response) => response.json())
    .then((body) => {
      if (body && body.error) throw new Error('아직 켜지지 않았습니다');
      tellPlan(true);                           // 문을 건다 — 이제부터 요청은 표를 달고 나간다
      if (EMBED_MODE) {                         // 틀 안 — 담아 둔 열쇠가 있으면 아무것도 묻지 않는다
        embedMint().then((token) => {
          if (!token) { loginShow(); return; }
          loginShut();
          letIn();
        });
        return;
      }
      firebase.initializeApp(FIREBASE_CONFIG);
      firebase.auth().onAuthStateChanged((user) => {
        if (user && loginMine(user.email)) {    // 미닉스 계정 — 들여보낸다
          // 방금 로그인한 것이면 화면을 새로 읽는다. 로그인을 기다리며 붙들고 있던 요청들이
          // 60초 시간제한에 걸려 '구글이 답하지 않았습니다' 로 끝나는 것을 막는다.
          if (loginTried) { window.location.reload(); return; }
          loginSay('');
          loginShut();
          loginWho(user);
          letIn();
          return;
        }
        loginWho(null);
        if (user) {                             // 회사 계정이 아니다
          const mail = user.email;
          loginTried = false;
          firebase.auth().signOut();
          loginShow();
          loginSay(`${mail} 은 미닉스 계정이 아닙니다. @${LOGIN_DOMAINS[0]} 계정으로 들어와 주세요.`, true);
          return;
        }
        loginShow();
      });
    })
    .catch(() => {                              // 아직 안 켰거나 물어보지 못했다
      loginShut();
      tellPlan(false);
      letIn();
      console.warn('[로그인] 파이어베이스 Authentication 이 켜져 있지 않아 문을 걸지 않았습니다.');
    });
};

// 로그인이 안 될 때 무엇 때문인지 사람 말로 알려 준다.
// (전에는 창이 그냥 닫히면 아무 말도 하지 않아, '떴다가 사라진다' 로만 보였다)
const LOGIN_WHY = {
  'auth/configuration-not-found': '로그인이 아직 켜지지 않았습니다 — 파이어베이스 콘솔에서 Authentication → Google 을 켜 주세요.',
  'auth/operation-not-allowed': '구글 로그인이 꺼져 있습니다 — 파이어베이스 콘솔에서 Google 을 켜 주세요.',
  'auth/unauthorized-domain': '이 주소가 허용 목록에 없습니다 — 콘솔 Authentication → Settings → 승인된 도메인에 넣어 주세요.',
  'auth/popup-blocked': '팝업이 막혔습니다 — 주소창 오른쪽에서 팝업을 허용하고 다시 눌러 주세요.',
  'auth/popup-closed-by-user': '창이 닫혔습니다. 계정을 고르지 않았거나 로그인이 아직 켜지지 않은 것일 수 있습니다.',
  'auth/cancelled-popup-request': '창이 닫혔습니다. 다시 눌러 주세요.',
  'auth/internal-error': '구글이 로그인을 거절했습니다 — 콘솔에서 Google 로그인이 켜져 있는지 봐 주세요.',
};

const loginBad = (reason) => {
  const code = String((reason && reason.code) || '');
  console.warn('[로그인] 실패', code, reason);
  loginSay(LOGIN_WHY[code] || `로그인이 안 됐습니다 — ${(reason && reason.message) || code}`, true);
};

// 콘솔에서 켰는지 먼저 물어본다 (안 켰으면 창을 열어 봐도 그냥 닫힌다)
const loginLive = () => rawFetch(`https://identitytoolkit.googleapis.com/v1/projects?key=${FIREBASE_CONFIG.apiKey}`)
  .then((response) => response.json())
  .then((body) => !(body && body.error))
  .catch(() => true);

document.querySelector('#login-go')?.addEventListener('click', () => {
  if (!window.firebase) { loginSay('로그인을 준비하지 못했습니다. 새로 고쳐 주세요.', true); return; }
  loginSay('확인하고 있습니다…');
  loginLive().then((live) => {
    if (!live) { loginBad({ code: 'auth/configuration-not-found' }); return; }
    if (!firebase.apps.length) firebase.initializeApp(FIREBASE_CONFIG);
    const maker = new firebase.auth.GoogleAuthProvider();
    maker.setCustomParameters({ hd: LOGIN_DOMAINS[0], prompt: 'select_account' });
    loginTried = true;
    loginSay('구글 창에서 계정을 골라 주세요…');
    firebase.auth().signInWithPopup(maker).catch(loginBad);
  });
});

document.querySelector('#login-embed-go')?.addEventListener('click', () => {
  // 우리 사이트로 직접 열리는 창이라 로그인이 그대로 보인다. 이미 들어와 있으면 곧 저절로 닫힌다.
  const win = window.open('embed-login.html', 'minixLogin',
    'width=430,height=520,menubar=no,toolbar=no,location=no');
  if (!win) { loginSay('창이 막혔습니다 — 주소창 오른쪽에서 팝업을 허용하고 다시 눌러 주세요.', true); return; }
  loginSay('열린 창에서 확인하고 있습니다…');
});

window.addEventListener('message', (event) => {
  if (event.origin !== window.location.origin) return;      // 우리 창에서 온 것만 받는다
  const gift = event.data;
  if (!gift || gift.kind !== 'minix-login' || !gift.refresh) return;
  embedKeep(gift.refresh);
  embedTicket = gift.token ? { token: gift.token, until: Date.now() + 3000000 } : null;
  loginSay(`${gift.mail || ''} 으로 확인했습니다 — 화면을 불러옵니다…`);
  // 로그인을 기다리며 붙들고 있던 요청들이 시간제한에 걸리지 않게 새로 읽는다
  window.setTimeout(() => window.location.reload(), 300);
});

document.querySelector('#side-out')?.addEventListener('click', () => {
  if (!window.firebase || !firebase.apps.length) return;
  firebase.auth().signOut().then(() => window.location.reload());
});

loginStart();

// 광고 계정 — 메타 광고 세팅 · 매체별 성과가 함께 쓴다.
// 매체별 성과는 시트 쪽에서 계정 목록을 받아 오고, 못 받으면 이 목록으로 채운다.
const AD_ACCOUNTS = [
  ['미닉스', 'act_370223898721955'], ['컬리', 'act_876846528408565'],
  ['CJ', 'act_1467742828251405'], ['오늘의집', 'act_1194498995371808'],
  ['네이버', 'act_1010891704382690'], ['쿠팡', 'act_1182774429560123'],
  ['무신사', 'act_996624009865646'], ['29cm', 'act_1019016880920556'],
];

// ── 성과 화면들이 함께 쓰는 것 ────────────────────────────────────────
// 매체별 성과 · 소재별 결과 두 화면이 같은 대응표 · 같은 계산을 쓰도록 여기 모아 둔다.
const GOOGLE_ACCOUNTS = [['앳홈_미닉스', '4112908407']];

// 카카오 광고계정. 목록은 비즈니스 토큰으로 받아 오고, 못 받으면 이 목록으로 채운다.
// (카카오모먼트 화면 왼쪽 위 계정 이름 옆의 숫자가 광고계정 번호다)
const KAKAO_ACCOUNTS = [];


// ── 엑셀처럼 수식 세기 ────────────────────────────────────────────
// 칸에 '=10*2' 라고 적으면 20 으로 센다. 종이에 계산기를 두드려 옮겨 적던 일을 없앤다.
// **Function 에 넘기기 전에 글자를 거른다.** 숫자 · + - * / ( ) · 소수점만 남기므로
// 사람이 무엇을 적어도 그것이 코드가 되어 돌아가지 않는다.
const numFormula = (text) => String(text ?? '').trim().charAt(0) === '=';

// 못 세면 null 을 준다 (적다 만 수식이다 — 앞서 센 값을 그대로 두려고 가른다)
const numValue = (text) => {
  const raw = String(text ?? '').trim();
  if (!raw) return 0;
  if (raw.charAt(0) !== '=') return parseInt(raw.replace(/[^0-9]/g, ''), 10) || 0;
  const body = raw.slice(1).replace(/[,\s\u20a9원]/g, '');
  if (!body || !/^[0-9+\-*/().]+$/.test(body)) return null;
  try {
    // eslint-disable-next-line no-new-func
    const found = Function('"use strict";return (' + body + ')')();
    return Number.isFinite(found) ? Math.round(found) : null;
  } catch (error) {
    return null;
  }
};

// 캠페인명에서 제품을 발라낸다.
// 이름 규칙은 시트의 UTM 수식과 같다 — `소스_제품정식명_목적(영문)_…`
//   google_미닉스 더 플렌더(mini)_purchase              → 더 플렌더(mini)
//   facebook_미닉스 더 플렌더_더 플렌더(MAX)_traffic_…    → 더 플렌더(MAX)
//   google_미닉스 더 플렌더_더 플렌더(MAX)_branding-vvc #2 → 더 플렌더(MAX)
// 제품 정식명 안에도 _ 가 있어서(미닉스 더 플렌더_더 플렌더(MAX)) 목적 낱말을 찾아
// 그 앞까지를 제품으로 보고, 그 **마지막 토막**만 쓴다 ('미닉스 ' 는 뗀다).
// 규칙을 안 따르는 이름(옛 캠페인 · 네이버 수기 이름)은 발라내지 않는다 — 섞이면 더 헷갈린다.
// 목적 낱말은 '-' 앞까지만 보므로 sign-up 은 'sign' 으로 적는다
//
// 매체별 성과(제품별 파일)와 월별 예산(SKU 사용액)이 **같은 규칙**을 써야 한다.
// 따로 두면 같은 캠페인이 화면마다 다른 제품으로 붙어 숫자가 어긋난다.
const PERF_PURPOSE_WORDS = ['purchase', 'traffic', 'branding', 'reach', 'participation', 'prospect',
  'sign', 'signup', 'message', 'friend', 'view', 'engagement', 'conversion', 'lead',
  'awareness', 'install', 'app', 'retarget', 'crm'];
const PERF_NO_PRODUCT = '(제품 미상)';

const perfProductOf = (name) => {
  const parts = String(name || '').split('_').map((one) => one.trim()).filter(Boolean);
  if (parts.length < 3) return '';
  let at = -1;
  for (let i = 1; i < parts.length; i += 1) {
    const head = parts[i].toLowerCase().split(/[-\s#(]/)[0];
    if (PERF_PURPOSE_WORDS.indexOf(head) >= 0) { at = i; break; }
  }
  if (at < 2) return '';                       // 목적을 못 찾았거나 제품 자리가 없다
  const last = parts.slice(1, at).pop() || '';
  return last.replace(/^미닉스\s*/, '').trim();
};
const PERF_SOURCES = {
  meta: {
    name: 'Meta Ads',
    // CPA 에서 빼는 목적. CPA 계산은 화면에서만 한다 (Apps Script 는 목적 이름을 그대로 넘겨준다)
    skip: ['OUTCOME_TRAFFIC', 'LINK_CLICKS'],
    skipLabel: '트래픽',
    clicks: '링크 클릭',
    note: 'CPC · CTR 은 링크 클릭 기준입니다. 구매와 장바구니를 갈라서 보여 주고 '
      + 'CPS(광고비÷구매) · CPB(광고비÷장바구니) 로 봅니다. 어트리뷰션 칸도 구매만 센 값입니다.',
    fallback: AD_ACCOUNTS,
    // 못 불러왔을 때 보여 줄 안내 — Apps Script 스크립트 속성에 넣을 이름
    token: '메타 액세스 토큰',
    properties: ['META_ACCESS_TOKEN'],
    // 구매 옆에 붙여 볼 수 있는 어트리뷰션 기간. 기본값은 계정 설정 그대로다.
    windows: [['1d_click', '1일 클릭'], ['7d_click', '7일 클릭']],
    breakdowns: ['placement', 'age', 'gender', 'ageGender', 'region'],
    // 처음 열 때 걸리는 시간(초). 직접 재 본 값이다 (두 번째부터는 1~2초).
    wait: 10,
    waitNote: '광고 계정 목록과 캠페인 · 광고세트 성과를 따로 받습니다. '
      + '지금 꺼진 광고세트의 집행 기간도 id 로 되짚습니다.',
    // 소재별 결과에서 처음 열 때 걸리는 시간(초). 이것도 직접 재 본 값이다.
    adWait: 6,
    adWaitNote: '광고마다 미리보기 이미지를 따로 물어봅니다 — 인스타 미디어 · 동영상 표지 · '
      + '게시물 이미지를 차례로 찾습니다.',
    // 구매를 따로 떼어 본다. 구매전환광고를 장바구니까지 섞인 '결과' 로 재면
    // 장바구니가 구매보다 몇 배 많아 성과가 실제보다 좋아 보인다.
    splitResults: true,
  },
  google: {
    name: 'Google Ads',
    // 구글에는 캠페인 목적이 없다. 전환을 노리지 않는 동영상(브랜딩)을 CPA 에서 뺀다.
    skip: ['VIDEO'],
    skipLabel: '동영상',
    clicks: '클릭',
    note: '결과는 전환 카테고리(구매 + 장바구니 + 리드), CPA 는 동영상(브랜딩) 캠페인을 뺀 값입니다. '
      + '구글만 결과 · CPA 로 봅니다 — 전환 카테고리를 광고그룹 단위로는 주지 않아 '
      + '구매 · 장바구니를 가를 수 없습니다.',
    fallback: GOOGLE_ACCOUNTS,
    token: '구글 광고 자격 증명',
    properties: ['GOOGLE_ADS_DEVELOPER_TOKEN', 'GOOGLE_ADS_CLIENT_ID', 'GOOGLE_ADS_CLIENT_SECRET',
      'GOOGLE_ADS_REFRESH_TOKEN', 'GOOGLE_ADS_LOGIN_CUSTOMER_ID'],
    // 구글은 어트리뷰션을 기간별로 나눠 주지 않는다. 위치는 지역 번호만 와서 아직 뺐다.
    breakdowns: ['placement', 'age', 'gender'],
    wait: 7,
    waitNote: '캠페인 · 광고그룹 · 전환 카테고리를 각각 질의합니다.',
    adWait: 6,
    adWaitNote: '광고 · 전환 카테고리 · 애셋(이미지 · 유튜브)을 각각 질의합니다. '
      + '반응형 광고는 로고를 빼고 소재 이미지만 고릅니다.',
  },
  kakao: {
    name: '카카오모먼트',
    // 카카오는 캠페인 유형이 목적 자리다. 전환을 노리지 않는 도달 · 동영상을 CPA 에서 뺀다.
    skip: ['TALKCHANNELREACH', 'VIDEO'],
    skipLabel: '도달 · 동영상',
    clicks: '클릭',
    note: '구매와 장바구니를 갈라서 보여 주고 CPS(광고비÷구매) · CPB(광고비÷장바구니) 로 봅니다. '
      + '픽셀&SDK 전환 기준이고, 어트리뷰션 칸도 구매만 센 값입니다. '
      + '카카오는 한 번에 31일까지만 봅니다. '
      + '카카오톡 채널 메시지(CRM) 캠페인은 노출 개념이 없어, 노출 자리에 열람 · 클릭 자리에 메시지 클릭을 넣습니다. '
      + '메시지는 광고비에는 들어가지만 소재별 결과에서는 빼고 보여 줍니다.',
    fallback: KAKAO_ACCOUNTS,
    token: '카카오 비즈니스 토큰',
    properties: ['KAKAO_BUSINESS_TOKEN'],
    // 카카오는 전환을 어트리뷰션 기간별로 따로 준다 (conv_purchase_1d · conv_purchase_7d …)
    windows: [['1d', '1일 클릭'], ['7d', '7일 클릭']],
    breakdowns: ['placement', 'age', 'gender', 'ageGender', 'region'],
    splitResults: true,
    wait: 14,
    waitNote: '카카오가 보고서만 5초에 한 번씩 줍니다 (그 외 조회는 한꺼번에 부릅니다). '
      + '캠페인이 260개가 넘어 유형 · 예산 · 집행 기간을 광고비 큰 쪽부터 따로 물어봅니다.',
    adWait: 9,
    adWaitNote: '매체별 성과를 먼저 받은 뒤 소재 보고서를 한 번 더 부릅니다 — '
      + '보고서 사이의 5초 간격이 이 시간의 대부분입니다. '
      + '미리보기 · 문구는 한꺼번에 받아 6시간 담아 둡니다.',
  },
  naver: {
    name: '네이버 GFA',
    // GFA 의 캠페인 목적. 전환을 노리지 않는 트래픽을 CPA 에서 뺀다.
    skip: ['WEB_SITE_TRAFFIC'],
    skipLabel: '트래픽',
    clicks: '클릭',
    // GFA 만 결과를 구매 · 장바구니로 갈라 본다. GFA 는 두 전환의 수와 매출을 따로 주는데,
    // 합쳐 놓으면 장바구니가 구매를 덮어 CPA 도 ROAS 도 실제보다 좋아 보인다.
    // 그래서 CPA 대신 CPS(광고비÷구매) · CPB(광고비÷장바구니) 를 쓴다.
    splitResults: true,
    // 이 매체만 실시간이 아니다. GFA 에는 공개 API 가 없어서 PC 에서 적재한 값을 읽는다.
    note: '네이버 GFA 는 공개 API 가 없어, 누군가의 PC 가 관리 화면에서 받아 적재한 값을 봅니다. '
      + '실시간이 아니라 마지막 적재 시점 기준입니다 (하루 세 번 · 09시 14시 19시). '
      + 'GFA 로그인이 되는 사람은 누구나 gfa_load.bat 으로 직접 적재할 수 있습니다. '
      + '구매와 장바구니를 갈라서 보여 주고 CPS(광고비÷구매) · CPB(광고비÷장바구니) 로 봅니다. '
      + '구매매출은 장바구니 매출을 뺀 구매만의 매출입니다. '
      + '애드부스트 캠페인은 광고그룹 대신 애셋그룹으로 나옵니다.',
    fallback: [],
    wait: 6,
    waitNote: '적재해 둔 시트를 통째로 훑어 고른 기간만큼 더합니다. 줄이 많으면 그만큼 걸립니다.',
    adWait: 11,
    adWaitNote: '미리보기 · 문구까지 적재해 둔 값이라 시트만 읽습니다.',
    token: '네이버 성과 적재',
    properties: [],
    // 지면 · 연령 · 성별은 적재 쪽에 아직 넣지 않았다. 넣으면 여기에 더한다.
  },
  naverSa: {
    name: '네이버 브랜드검색',
    // 브랜드검색은 목적이 하나다 (정액 노출). CPA 에서 뺄 것이 없다.
    skip: [],
    skipLabel: '',
    clicks: '클릭',
    // 층을 하나 줄여 본다 — 캠페인 자리에 광고그룹, 광고그룹 자리에 소재를 넣는다.
    // 브랜드검색 캠페인은 계정에 한두 개뿐이라 그 층은 볼 것이 없다.
    note: '검색광고 API 로 노출 · 클릭 · 전환을 바로 받습니다. '
      + '**광고비는 매체가 주지 않습니다** — 브랜드검색은 정액(CPT) 이라 계약 금액이라서, '
      + '아래 <b>브랜드검색 광고비</b> 칸에 적어 두면 기간에 맞춰 나눠 넣습니다 '
      + '(<b>부가세 포함</b>으로 적고, 표에는 공급가가 들어갑니다 — 부가세를 뺀 금액). '
      + '캠페인 자리에 **광고그룹**, 광고그룹 자리에 **소재** 를 넣어 두 단으로 봅니다. '
      + '몇 해 전에 멈춘 광고그룹 · 소재는 표에서 뺍니다. '
      + '전환 · 전환값은 프리미엄로그분석이 붙어 있어야 옵니다 — 안 오면 그 칸은 0 으로 보입니다.',
    fallback: [],
    token: '네이버 검색광고 API 키',
    properties: ['NAVER_SA_API_KEY', 'NAVER_SA_SECRET_KEY', 'NAVER_SA_CUSTOMER_ID'],
    // 브랜드검색은 소재가 몇 개뿐이라 상세(지면 · 연령)는 API 에 없다.
    breakdowns: [],
    wait: 8,
    waitNote: '캠페인 · 광고그룹 · 소재를 차례로 읽고 지표를 한 번에 받습니다.',
    adWait: 3,
    adWaitNote: '매체별 성과에서 받아 둔 값을 그대로 씁니다.',
  },
};

// 네이버 GFA 의 보고서 광고비와 브랜드검색에 적어 둔 금액은 부가세를 포함한 값이라,
// Code.gs 가 공급가(÷1.1)로 바꿔 내려 준다. 화면에도 그 사실을 적어 둔다 —
// 매체 화면 숫자와 다르게 보일 때 왜 그런지 알 수 있어야 한다.
// (메타 · 구글 · 카카오모먼트는 매체가 준 값 그대로다)
const PERF_NET_SOURCES = ['naver', 'naverSa'];
const PERF_NET_TEXT = '광고비는 부가세를 뺀 공급가입니다 (÷1.1)';

const PERF_OBJECTIVES = {
  // 메타 — 캠페인 목적
  OUTCOME_SALES: '판매', OUTCOME_TRAFFIC: '트래픽', OUTCOME_ENGAGEMENT: '참여',
  OUTCOME_LEADS: '잠재고객', OUTCOME_AWARENESS: '인지도', OUTCOME_APP_PROMOTION: '앱 홍보',
  LINK_CLICKS: '트래픽', CONVERSIONS: '전환', PRODUCT_CATALOG_SALES: '카탈로그 판매',
  POST_ENGAGEMENT: '게시물 참여', REACH: '도달', BRAND_AWARENESS: '브랜드 인지도',
  VIDEO_VIEWS: '동영상 조회', LEAD_GENERATION: '잠재고객', MESSAGES: '메시지',
  // 구글 — 캠페인 유형
  SEARCH: '검색', DISPLAY: '디스플레이', VIDEO: '동영상', DEMAND_GEN: '디맨드젠',
  PERFORMANCE_MAX: 'P맥스', SHOPPING: '쇼핑', MULTI_CHANNEL: '앱', LOCAL: '지역',
  SMART: '스마트', DISCOVERY: '디스커버리', LOCAL_SERVICES: '지역 서비스', TRAVEL: '여행',
  // 카카오모먼트 — 캠페인 유형 (DISPLAY · VIDEO 는 위 구글 것과 이름이 같아 함께 쓴다)
  // 계정에서 실제로 확인한 이름만 둔다: TALK_BIZ_BOARD · DISPLAY · TALK_CHANNEL
  // TALK_CHANNEL 이 카카오톡 채널 메시지(CRM)다. 소재별 결과에서는 이 캠페인을 빼고 본다.
  TALK_BIZ_BOARD: '비즈보드', TALK_CHANNEL: '채널 메시지',
  DAUM_SHOPPING: '쇼핑', SPONSORED_BOARD: '스폰서드보드', PC_TALK_BOTTOM: '톡 하단',
  // GFA 는 단수 CONVERSION 으로 온다 (메타는 복수 CONVERSIONS)
  CONVERSION: '전환',
  // 네이버 GFA — 캠페인 목적. 적재된 값에서 확인한 이름만 둔다.
  // (SHOPPING · CONVERSION 은 위 구글 · 메타 것과 이름이 같아 함께 쓴다)
  // PMAX 는 애드부스트다. 이 캠페인은 광고그룹이 없고 애셋그룹으로 내려온다.
  WEB_SITE_TRAFFIC: '트래픽', PMAX: '애드부스트',
  // 네이버 검색광고 — 지금은 브랜드검색만 본다 (캠페인 유형이 곧 목적 자리다)
  BRAND_SEARCH: '브랜드검색',
};

// 상세 보기에서 쪼갤 수 있는 항목. 매체마다 부르는 이름이 달라 여기서 한 낱말로 맞춘다.
const PERF_BREAKDOWNS = {
  placement: '게재지면', age: '연령대', gender: '성별', ageGender: '연령 × 성별', region: '위치',
};

// 상세에서 볼 수 있는 지표. 한 번에 하나만 그린다 (축이 다른 둘을 한 그림에 겹치지 않는다)
const PERF_METRICS = [['spend', '광고비'], ['impressions', '노출'], ['linkClicks', '클릭'],
  ['results', '결과'], ['revenue', '구매전환값']];

// 매체가 코드로 주는 값에 한글 이름을 붙인다. 없는 값은 온 그대로 보여 준다.
const PERF_LABELS = {
  male: '남성', female: '여성', unknown: '알 수 없음', MALE: '남성', FEMALE: '여성',
  facebook: 'Facebook', instagram: 'Instagram', messenger: 'Messenger',
  audience_network: 'Audience Network', threads: 'Threads',
  feed: '피드', story: '스토리', reels: '릴스', instream_video: '인스트림',
  SEARCH: '검색', CONTENT: '디스플레이', YOUTUBE_WATCH: '유튜브', YOUTUBE_SEARCH: '유튜브 검색',
  MIXED: '혼합', UNKNOWN: '알 수 없음', UNDETERMINED: '알 수 없음',
};
const perfLabel = (value) => PERF_LABELS[value] || String(value ?? '') || '(알 수 없음)';

// 메타 관리자와 같은 기준 — '최근 N일' 은 오늘을 넣지 않는다 (오늘 수치는 계속 움직이므로)
const PERF_PRESETS = [
  ['today', '오늘'], ['yesterday', '어제'], ['7d', '최근 7일'], ['14d', '최근 14일'],
  ['30d', '최근 30일'], ['month', '이번 달'], ['lastMonth', '지난 달'], ['custom', '직접 지정'],
];

// 광고그룹 이름은 [행사]타겟팅_매출채널 꼴이다 ([cj-260901]_none_cj).
// 매출채널에도 같은 낱말이 들어가서 이름 전체로 찾으면 엉뚱한 것이 걸린다.
//   'naver' → [naver-260831]… (맞음) · [cj-260901]_none_naver (매출채널만 naver)
// 그래서 대괄호 안만 보는 것을 기본으로 둔다. 대괄호가 없는 이름은 그때 걸리지 않는다.
const perfBracket = (name) => {
  const found = String(name || '').match(/\[([^\]]*)\]/);
  return found ? found[1] : '';
};

// wanted 는 소문자로 넣는다. bracketOnly 면 대괄호 안만 본다.
const perfNameHit = (name, wanted, bracketOnly) => {
  if (!wanted) return true;
  const text = String(bracketOnly ? perfBracket(name) : (name || '')).toLowerCase();
  return Boolean(text) && text.indexOf(wanted) >= 0;
};

/* 전매체 검색을 **제품으로 먼저 좁힌다.**
   광고그룹 이름에는 행사만 들어 있고 제품은 **캠페인 이름**에 들어 있다
   ('google_미닉스 더 플렌더(mini)_purchase'). 그래서 제품은 캠페인으로 고르고,
   그 안에서 검색어로 광고그룹을 고른다 — '더 플렌더 체크 → 카카오 검색' 이 그 뜻이다.

   이름을 적는 방식이 사람마다 다르다 — '더 플렌더' · '더플렌더' · '플렌더' · 'Flender'.
   그래서 견줄 때 **띄어쓰기 · 가운뎃점 · 밑줄 · 붙임표를 다 털고** 소문자로 맞춘다.
   찾는 말은 '더' 를 뗀 토막(플렌더 · 시프트)이라 '더' 가 있든 없든 걸린다.
   mini · MAX · PLUS 도 다 '플렌더' 를 품고 있어 한 번에 걸린다.
   제품을 더 넣으려면 여기 한 줄만 보태면 된다. */
/* 제품 대응표 — 한글 이름과 시트에 적히는 영어 코드.
   적재 시트의 상품명 칸에는 광고소재 파일명 도구가 **영어 코드**(flender-max)를 넣는데,
   사람이 손으로 적어 둔 옛 줄에는 한글이 그대로 있다. 그래서 둘 다로 견준다.
   광고소재 파일명 · 메타 광고 세팅 · 카카오 광고 세팅이 이 한 표를 같이 쓴다. */
const PRODUCT_PAIRS = [
  ['더플렌더MAX', 'flender-max'], ['더플렌더mini', 'flender-mini'], ['더플렌더', 'flender'],
  ['더플렌더PLUS', 'flender-plus'], ['더플렌더PRO', 'flender-pro'], ['더슬림', 'theslim'], ['더시프트', 'theshift'],
  ['더에어드라이', 'theairdry'], ['식기세척기', 'dishwasher'], ['건조기', 'dryer'],
  ['건조기필터', 'dryerfilter'], ['건조기시트', 'dryersheets'], ['하드필터', 'hardfilter'],
  ['하드락필터', 'hardfilter-rock'], ['푸드컨테이너', 'foodcontainer'], ['식기세제', 'dishdetergent'],
  ['악세사리', 'accessories'],
];

// 이 줄의 상품명 칸이 고른 제품인가. 안 골랐으면 다 통과시킨다.
// 띄어쓰기는 보지 않는다 ('더 플렌더MAX' = '더플렌더MAX').
// 상품명 칸이 빈 줄은 어느 제품인지 모르니 **빼지 않는다** — 빼면 세팅이 통째로 안 보인다.
const productMatch = (cell, label) => {
  const flat = (value) => String(value ?? '').replace(/\s+/g, '').toLowerCase();
  const want = flat(label);
  if (!want) return true;
  const text = flat(cell);
  if (!text) return true;
  const found = PRODUCT_PAIRS.find(([name]) => flat(name) === want);
  const code = flat((found || [])[1]);
  return text === want || (!!code && text === code);
};

// 고른 제품과 안 맞아 빠진 줄의 상품명을 센다 — "0줄" 안내에 실제로 적힌 이름을 보여 주려고.
const productOthers = (names) => {
  const count = new Map();
  names.forEach((name) => count.set(name, (count.get(name) || 0) + 1));
  return [...count].map(([name, n]) => `${name} ${n}줄`).join(' · ');
};

/* 제품 고르개 (메타 · 카카오 광고 세팅이 같이 쓴다).
   escapeHtml 은 화면 덩어리마다 따로 선언돼 있어 여기서는 못 쓴다. 위 표는 우리가 적어 둔
   고정 목록이라 < > & 같은 글자가 없다 — 사람이 적는 값이 아니어서 그대로 내보내도 된다. */
const productOptions = (picked) => `<option value="">제품 전체</option>${PRODUCT_PAIRS
  .map(([name]) => `<option${name === picked ? ' selected' : ''}>${name}</option>`).join('')}`;

const CROSS_PRODUCTS = [
  { id: 'flender', name: '더 플렌더', words: ['플렌더', 'flender'] },
  { id: 'shift', name: '더 시프트', words: ['시프트', 'shift'] },
  { id: 'dryer', name: '건조기', words: ['건조기', 'dryer'] },
];

const crossTrim = (text) => String(text || '').toLowerCase()
  .replace(/[\s·ㆍ・_\-]/g, '');

// 고른 제품의 찾을 말을 한 벌로 편다 (한 줄마다 다시 펴지 않게 미리 만들어 넘긴다)
const crossProdWords = (picked) => CROSS_PRODUCTS
  .filter((one) => (picked || []).indexOf(one.id) >= 0)
  .reduce((into, one) => into.concat(one.words), [])
  .map(crossTrim);

/* 이 줄이 고른 제품의 것인가. 아무것도 안 골랐으면 다 본다.
   캠페인 이름으로 견주되 두 가지는 광고그룹 이름도 본다.
     · 네이버 검색광고 — 캠페인을 브랜드 키워드로 짓고 제품을 안 적는다
     · 캠페인 이름이 아예 안 온 줄 — 안 그러면 통째로 사라진다 */
const crossProdHit = (key, row, words) => {
  if (!words || !words.length) return true;
  const camp = crossTrim(row.campaignName || '');
  const also = (key === 'naverSa' || !camp) ? crossTrim(row.name || '') : '';
  return words.some((one) => (camp && camp.indexOf(one) >= 0) || (also && also.indexOf(one) >= 0));
};

// 표를 엑셀에서 열 수 있는 파일로 내려 준다. 화면의 '표 복사' 와 같은 내용이다.
// CSV 로 만드는 이유: xlsx 를 만들려면 외부 라이브러리를 받아야 하는데,
// CSV 는 엑셀이 그냥 두 번 눌러 열어 준다. 대신 두 가지를 지켜야 한다.
//   · 맨 앞에 BOM(U+FEFF) — 없으면 엑셀이 UTF-8 을 못 알아보고 한글이 깨진다
//   · 쉼표 · 따옴표 · 줄바꿈이 든 칸은 따옴표로 감싼다 (캠페인 이름에 쉼표가 들어간다)
const perfDownload = (filename, tsv) => {
  const csv = tsv.split('\n').map((line) => line.split('\t').map((cell) => {
    const text = String(cell === undefined || cell === null ? '' : cell);
    return /[",\n]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text;
  }).join(',')).join('\r\n');

  const blob = new Blob([String.fromCharCode(0xFEFF) + csv], { type: 'text/csv;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  link.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
};

const perfEscape = (value) => String(value ?? '').replace(/[&<>"']/g, (ch) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch]));

// toISOString 은 UTC 라 한국 시간 기준 날짜가 하루 밀린다. 로컬 값으로 만든다.
const perfYmd = (date) => `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
const perfDaysAgo = (days) => { const date = new Date(); date.setDate(date.getDate() - days); return date; };

const perfRange = (preset) => {
  const today = new Date();
  if (preset === 'today') return { since: perfYmd(today), until: perfYmd(today) };
  if (preset === 'yesterday') return { since: perfYmd(perfDaysAgo(1)), until: perfYmd(perfDaysAgo(1)) };
  if (preset === '7d') return { since: perfYmd(perfDaysAgo(7)), until: perfYmd(perfDaysAgo(1)) };
  if (preset === '14d') return { since: perfYmd(perfDaysAgo(14)), until: perfYmd(perfDaysAgo(1)) };
  if (preset === '30d') return { since: perfYmd(perfDaysAgo(30)), until: perfYmd(perfDaysAgo(1)) };
  if (preset === 'month') return { since: perfYmd(new Date(today.getFullYear(), today.getMonth(), 1)), until: perfYmd(today) };
  if (preset === 'lastMonth') {
    return {
      since: perfYmd(new Date(today.getFullYear(), today.getMonth() - 1, 1)),
      until: perfYmd(new Date(today.getFullYear(), today.getMonth(), 0)),
    };
  }
  return null;
};

/* 시작일이 종료일보다 뒤면 메타는 거들떠보지도 않고 '(#100) … since must be less
   than or equal to until' 만 돌려준다. 그 말만 보고는 무엇을 고쳐야 할지 알 수 없다.
   그래서 애초에 뒤집히지 않게 한다 — 달력에서 흔히 하듯 한쪽을 옮기면 다른 쪽이
   따라온다. 9/20~9/27 을 보다가 시작일을 10/1 로 바꾸면 종료일도 10/1 이 되고,
   거기서 종료일만 10/7 로 늘리면 된다. (예전에는 시작일을 바꾸는 그 순간
   10/1~9/27 로 물어 버려서, 종료일을 고치기도 전에 오류가 떴다) */
const perfPullDate = (box, field) => {
  if (!box || !box.since || !box.until || box.since <= box.until) return box;
  if (field === 'since') box.until = box.since;
  else box.since = box.until;
  return box;
};

// 이미 뒤집힌 채로 담겨 있던 기간 (지난번에 그렇게 두고 화면을 닫은 경우).
// 매체에 묻기 전에 걸러 내고 사람 말로 알려 준다.
const perfBackwards = (range) => ((range && range.since && range.until && range.since > range.until)
  ? `조회 기간이 뒤집혀 있습니다 — 시작 ${range.since} 이 종료 ${range.until} 보다 뒤입니다. 날짜를 다시 골라 주세요.`
  : '');

// 시트에 붙은 Apps Script 에 물어본다. 토큰은 그쪽에만 있다.
//
// Apps Script 의 /exec 는 이따금 요청을 흘린다. 40초쯤 끌다가 JSON 대신 구글의
// 404 안내 페이지(<!DOCTYPE html…)를 돌려준다 — 다섯 번에 한 번쯤이다.
// 그러면 화면에는 "Unexpected token '<'" 만 뜨고 무엇이 잘못됐는지 알 수 없다.
// 그래서 그런 답은 한 번 더 물어본다.
//
// **읽기 요청에만 다시 묻는다.** 적재(쓰기)는 이 함수를 쓰지 않는다 —
// 이미 들어간 요청을 다시 보내면 같은 줄이 두 번 쌓인다.
const SHEET_TRIES = 3;

// 지금 몇 번째로 묻고 있는지. 화면이 '다시 물어보는 중' 을 띄우는 데 쓴다.
// 되묻기가 화면에 안 보이면 흐르는 시간만 계속 늘어나 멈춘 것처럼 보인다.
const askState = { tries: 1 };

// fetch 에는 시간 제한이 없다. 구글이 답을 아예 안 주면 화면이 영원히 '불러오는 중' 에
// 멈춘다 (흐르는 시간만 계속 늘어난다). 그래서 여기서 끊고, 흘린 요청과 같이 다뤄 다시 묻는다.
const SHEET_TIMEOUT = 60000;

// 무거운 조회는 60초를 넘긴다. 직접 재 보니 구글 소재는 캠페인을 고르면 30초 · 87초 · 127초까지 갔다
// (계정 전체는 4~12초). 60초에서 끊으면 화면은 실패로 보이는데 시트 쪽은 그 요청을 계속 돌리고 있고,
// 다시 물을 때마다 Apps Script 가 같은 사람의 실행을 줄 세워 더 느려진다 — 끊을수록 나빠진다.
// Apps Script 자체 한도가 6분이라 3분까지 기다려 준다.
// 오래 걸리는 요청은 기다려 주는 시간을 늘린다. 소재를 올리는 길(metaAd · metaVideo)도
// 그림 · 영상 조각이 오가서 60초로는 모자랄 수 있다.
const SHEET_SLOW = /(Creatives|Report|Breakdown|promoCalendar|clarity|metaAd|metaVideo|kakaoTree)/;
const askBudget = (payload) => (SHEET_SLOW.test(String((payload && payload.action) || '')) ? 180000 : SHEET_TIMEOUT);

const askSheetOnce = (payload) => {
  const stop = new AbortController();
  const budget = askBudget(payload);
  const timer = window.setTimeout(() => stop.abort(), budget);
  return window.fetch(SHEET_ENDPOINT, {
    method: 'POST',
    headers: { 'Content-Type': 'text/plain;charset=utf-8' },
    body: JSON.stringify(payload),
    signal: stop.signal,
  }).then((response) => response.text().then((text) => {
  if (!response.ok) throw new Error('HTTP ' + response.status);
  var body = null;
  try {
    body = JSON.parse(text);
  } catch (error) {
    // 본문은 구글의 안내 페이지라 사람에게 보여 줄 것이 없다. 흘렸다고만 알린다.
    throw new Error('구글이 응답을 흘렸습니다');
  }
  // POST 가 GET 으로 바뀌어 doGet 의 답이 오는 경우가 있다.
  //   Apps Script 의 /exec 는 302 로 googleusercontent 로 넘기는데,
  //   그 되넘김이 어긋나면 우리가 보낸 action 은 실행되지 않고 doGet 의 인사말이 온다.
  // ok:true 라서 그냥 두면 화면이 '값이 없다' 고 잘못 말한다 ('최근 undefined일 …').
  // 이건 흘린 요청이므로 다시 물어야 한다.
  if (body && body.message === 'minix filename endpoint') {
    throw new Error('구글이 응답을 흘렸습니다 (doGet 이 답했습니다)');
  }
  return body;
}))
    .then((body) => { window.clearTimeout(timer); return body; })
    .catch((reason) => {
      window.clearTimeout(timer);
      throw new Error(reason && reason.name === 'AbortError'
        ? `구글이 ${Math.round(budget / 1000)}초 안에 답하지 않았습니다`
        : ((reason && reason.message) || '알 수 없는 오류'));
    });
};

// 서버가 제대로 답한 오류(토큰 없음 같은 것)는 다시 물어도 같은 답이다. 그건 그대로 올린다.
const askFlaky = (message) => /응답을 흘렸|안에 답하지|HTTP [45]|Failed to fetch|NetworkError|Load failed/.test(message || '');

const askSheet = (payload, left) => {
  const tries = left === undefined ? SHEET_TRIES : left;
  if (left === undefined) askState.tries = 1;
  return askSheetOnce(payload)
    .then((body) => {
      if (!body || !body.ok) throw new Error((body && body.error) || '알 수 없는 오류');
      return body;
    })
    .catch((reason) => {
      const message = (reason && reason.message) || '';
      // 시간이 넘친 것은 **한 번만** 다시 묻는다. 시트 쪽은 아직 그 요청을 돌리고 있어서,
      // 세 번씩 겹쳐 물으면 줄이 밀려 더 느려진다 (구글 소재가 그래서 끝내 안 떴다).
      // 흘린 답(404 안내 페이지)은 서버가 이미 끝낸 것이라 전처럼 세 번까지 묻는다.
      const room = /안에 답하지/.test(message) ? Math.min(tries, 2) : tries;
      if (room <= 1 || !askFlaky(message)) throw reason;
      askState.tries = SHEET_TRIES - room + 2;
      return new Promise((done) => window.setTimeout(done, 1200 * (SHEET_TRIES - room + 1)))
        .then(() => askSheet(payload, room - 1));
    });
};

const perfMoney = (currency) => (value) => new Intl.NumberFormat('ko-KR', {
  style: 'currency', currency: currency || 'KRW',
  maximumFractionDigits: (currency || 'KRW') === 'KRW' ? 0 : 2,
}).format(Number(value) || 0);
const perfCount = (value) => new Intl.NumberFormat('ko-KR').format(Math.round(Number(value) || 0));
const perfPercent = (value) => `${((Number(value) || 0) * 100).toFixed(2)}%`;
// ROAS = 구매전환값 ÷ 광고비. 3.5% 와 1,240% 가 같은 표에 섞이므로 소수 한 자리로 둔다.
const perfRoas = (value) => `${((Number(value) || 0) * 100).toFixed(1)}%`;
const perfRatio = (top, bottom) => (bottom > 0 ? top / bottom : null);

/* 빈도 — 한 사람이 그 기간에 평균 몇 번 봤나 (노출 ÷ 도달).
   같은 사람에게 너무 자주 보이면 클릭은 안 늘고 광고비만 나간다. 소재를 갈아야 할
   때를 이 숫자로 본다.
   **매체가 준 값을 그대로 쓴다** — 노출 ÷ 도달로 우리가 다시 세면 매체가 반올림해
   준 도달로 나누게 되어 관리자 화면과 소수점이 어긋난다.
   도달을 주는 매체는 지금 **메타뿐**이다. 나머지는 값이 없어 — 로 둔다.
   0 을 '0.00' 으로 그리면 '아무도 안 봤다' 는 거짓말이 되므로 빈칸으로 둔다. */
const perfFreqOf = (row) => (Number(row && row.frequency) > 0 ? Number(row.frequency) : null);
const perfFreq = (value) => Number(value).toFixed(2);
const perfReachTip = (row) => (Number(row && row.reach) > 0 ? `도달 ${perfCount(row.reach)}명` : '');

// ── 상세 보기 차트 ──────────────────────────────────────────────────
// 표만으로는 연령 · 성별 쏠림이 안 보여서 막대로도 그린다. 라이브러리 없이 SVG 로 그린다.
// 색은 한 벌만 쓴다 — 한 계열이면 파랑 하나, 여러 계열이면 아래 차례대로.
// (검증 통과: 인접쌍 CVD ΔE 9.2 · 일반 시야 ΔE 27.6. 초록은 배경 대비가 낮아
//  반드시 눈에 보이는 값 라벨이나 표를 함께 둔다)
const VIZ_SERIES = ['#2a78d6', '#eb6834', '#1baf7a'];
const VIZ_INK = '#3d3d39';
const VIZ_MUTED = '#8c8c85';
const VIZ_SURFACE = '#fafaf8';
const VIZ_GRID = '#e8e7e2';

// 막대 끝만 둥글게. 바닥 쪽은 각지게 둔다 (기준선에 붙어 있다는 뜻)
const vizCapPath = (x, y, w, h, side) => {
  const r = Math.min(4, w / 2, h);
  if (h <= 0) return '';
  if (side === 'flat') return `M${x},${y} H${x + w} V${y + h} H${x} Z`;
  if (side === 'right') {
    return `M${x},${y} H${x + w - r} A${r},${r} 0 0 1 ${x + w},${y + r}`
      + ` V${y + h - r} A${r},${r} 0 0 1 ${x + w - r},${y + h} H${x} Z`;
  }
  return `M${x},${y + r} A${r},${r} 0 0 1 ${x + r},${y} H${x + w - r}`
    + ` A${r},${r} 0 0 1 ${x + w},${y + r} V${y + h} H${x} Z`;
};

// 칸을 넘칠 이름은 잘라서 그린다. 잘려 보이느니 줄여 두고 전체는 툴팁에 남긴다.
// 한글은 글자 하나가 영문 두 배쯤 넓다.
const vizFit = (text, room, size) => {
  const wide = (letter) => (/[ㄱ-힝가-힣]/.test(letter) ? 1 : 0.56);
  const budget = room / size;
  let used = 0;
  let out = '';
  for (const letter of String(text)) {
    used += wide(letter);
    if (used > budget - 1) return out + '…';
    out += letter;
  }
  return out;
};

const vizText = (x, y, value, options = {}) => `<text x="${x}" y="${y}"
  text-anchor="${options.anchor || 'middle'}" fill="${options.fill || VIZ_MUTED}"
  font-size="${options.size || 10}" font-weight="${options.weight || 600}">${perfEscape(value)}</text>`;

// 세로 막대 — 연령대처럼 차례가 있고 이름이 짧은 것
const vizColumns = (rows, format, label) => {
  if (!rows.length) return '';
  const band = 64;
  const bar = 24;
  const top = 28;
  const plot = 128;
  const foot = 30;
  const width = rows.length * band + 16;
  const height = top + plot + foot;
  const peak = Math.max(...rows.map((row) => row.value), 0) || 1;

  const marks = rows.map((row, i) => {
    const x = 8 + i * band + (band - bar) / 2;
    const size = Math.max(row.value <= 0 ? 0 : 2, Math.round((row.value / peak) * plot));
    const y = top + plot - size;
    return `<g><title>${perfEscape(row.name)} · ${perfEscape(format(row.value))}</title>
      <path d="${vizCapPath(x, y, bar, size)}" fill="${VIZ_SERIES[0]}"></path>
      ${vizText(x + bar / 2, y - 7, format(row.value), { fill: VIZ_INK })}
      ${vizText(x + bar / 2, top + plot + 15, vizFit(row.name, band - 4, 10))}</g>`;
  }).join('');

  return `<svg class="viz" viewBox="0 0 ${width} ${height}" style="max-width:${width}px"
    role="img" aria-label="${perfEscape(label)}">
    <line x1="8" y1="${top + plot + 0.5}" x2="${width - 8}" y2="${top + plot + 0.5}"
      stroke="${VIZ_GRID}" stroke-width="1"></line>${marks}</svg>`;
};

// 가로 막대 — 게재지면 · 위치처럼 이름이 길고 개수가 많은 것
/* 글자 하나가 대략 몇 칸인가. 한글은 한 칸, 로마자 · 숫자는 그 절반쯤이다.
   vizFit 이 자를지 말지 재는 자와 같은 자를 쓴다. */
const vizWide = (text) => {
  let used = 0;
  for (const letter of String(text)) used += /[ㄱ-힝가-힣]/.test(letter) ? 1 : 0.56;
  return used;
};

const vizBars = (rows, format, label) => {
  if (!rows.length) return '';
  const shown = rows.slice(0, 12);
  /* 이름 칸은 **가장 긴 이름에 맞춘다.** 132px 로 못 박아 두니
     'instagram · instagram_reels' 가 'instagram · instagra…' 로 잘렸다.
     vizFit 은 줄임표 자리로 한 글자를 남기므로 그만큼(+1.2) 더 잡는다.
     너무 길어지면 막대가 눌리므로 위아래로 끝을 둔다. */
  const widest = shown.reduce((big, row) => Math.max(big, vizWide(row.name)), 0);
  const name = Math.round(Math.min(Math.max((widest + 1.2) * 10 + 8, 96), 280));
  const gap = 10;
  const bar = 16;
  const plot = 300;
  const value = 78;
  const width = name + plot + value + 16;
  const height = shown.length * (bar + gap) + 8;
  const peak = Math.max(...shown.map((row) => row.value), 0) || 1;

  const marks = shown.map((row, i) => {
    const y = 4 + i * (bar + gap);
    const size = Math.max(row.value <= 0 ? 0 : 2, Math.round((row.value / peak) * plot));
    return `<g><title>${perfEscape(row.name)} · ${perfEscape(format(row.value))}</title>
      ${vizText(name - 8, y + bar - 4, vizFit(row.name, name - 8, 10), { anchor: 'end' })}
      <path d="${vizCapPath(name, y, size, bar, 'right')}" fill="${VIZ_SERIES[0]}"></path>
      ${vizText(name + size + 7, y + bar - 4, format(row.value), { anchor: 'start', fill: VIZ_INK })}</g>`;
  }).join('');

  return `<svg class="viz" viewBox="0 0 ${width} ${height}" style="max-width:${width}px"
    role="img" aria-label="${perfEscape(label)}">${marks}</svg>`;
};

// 가로 100% 막대 한 줄 — 성별처럼 나눠 갖는 것
const vizShare = (parts, format, label) => {
  const total = parts.reduce((sum, part) => sum + part.value, 0);
  if (!total) return '';
  const width = 520;
  const bar = 26;
  let at = 0;
  const marks = parts.map((part, i) => {
    const size = (part.value / total) * width;
    const x = at;
    at += size;
    const share = Math.round((part.value / total) * 100);
    // 칸이 좁으면 안에 글자를 넣지 않는다 (잘려 보이느니 없는 편이 낫다)
    const inside = size > 42
      ? `<text x="${x + size / 2}" y="${bar / 2 + 4}" text-anchor="middle" fill="#fff"
          font-size="10" font-weight="700">${share}%</text>` : '';
    return `<g><title>${perfEscape(part.name)} · ${perfEscape(format(part.value))} (${share}%)</title>
      <rect x="${x}" y="0" width="${Math.max(size - 2, 0)}" height="${bar}" rx="3"
        fill="${VIZ_SERIES[i % VIZ_SERIES.length]}"></rect>${inside}</g>`;
  }).join('');

  return `<svg class="viz" viewBox="0 0 ${width} ${bar}" style="max-width:${width}px"
    role="img" aria-label="${perfEscape(label)}">${marks}</svg>`;
};

// 쌓은 세로 막대 — 연령 × 성별
const vizStacks = (groups, series, format, label) => {
  if (!groups.length) return '';
  const band = 74;
  const bar = 34;
  const top = 28;
  const plot = 132;
  const foot = 30;
  const width = groups.length * band + 16;
  const height = top + plot + foot;
  const peak = Math.max(...groups.map((group) => group.total), 0) || 1;

  const marks = groups.map((group, i) => {
    const x = 8 + i * band + (band - bar) / 2;
    const size = Math.max(group.total <= 0 ? 0 : 2, Math.round((group.total / peak) * plot));
    // 아래에서 위로 쌓는다. 맨 위 칸만 끝을 둥글게 한다.
    const topPiece = series.reduce((found, name, k) => (group.values[name] ? k : found), -1);
    let at = top + plot;
    const pieces = series.map((name, k) => {
      const value = group.values[name] || 0;
      if (!value) return '';
      const part = Math.round((value / group.total) * size);
      at -= part;
      const share = Math.round((value / group.total) * 100);
      const isTop = k === topPiece;
      // 2px 는 칸 사이를 띄우는 자리다. 테두리를 그리지 않고 바탕색으로 가른다.
      const path = vizCapPath(x, at, bar, Math.max(part - 2, 1), isTop ? 'top' : 'flat');
      const inside = part > 15
        ? `<text x="${x + bar / 2}" y="${at + part / 2 + 3}" text-anchor="middle" fill="#fff"
            font-size="9" font-weight="700">${share}%</text>` : '';
      return `<g><title>${perfEscape(group.name)} · ${perfEscape(name)} · ${perfEscape(format(value))} (${share}%)</title>
        <path d="${path}" fill="${VIZ_SERIES[k % VIZ_SERIES.length]}"></path>${inside}</g>`;
    }).join('');
    return `${pieces}${vizText(x + bar / 2, top + plot - size - 7, format(group.total), { fill: VIZ_INK })}
      ${vizText(x + bar / 2, top + plot + 15, group.name)}`;
  }).join('');

  return `<svg class="viz" viewBox="0 0 ${width} ${height}" style="max-width:${width}px"
    role="img" aria-label="${perfEscape(label)}">
    <line x1="8" y1="${top + plot + 0.5}" x2="${width - 8}" y2="${top + plot + 0.5}"
      stroke="${VIZ_GRID}" stroke-width="1"></line>${marks}</svg>`;
};

// 계열이 둘 이상이면 범례를 반드시 둔다. 색만으로 구분하게 두지 않는다.
const vizLegend = (names) => names.length < 2 ? '' : `<div class="viz-legend">${names.map((name, i) =>
  `<span><i style="background:${VIZ_SERIES[i % VIZ_SERIES.length]}"></i>${perfEscape(name)}</span>`).join('')}</div>`;



const filenameTool = document.querySelector('#filename-tool');
if (filenameTool) {
  // ── 구글시트 "[통합] 콘텐츠 T&D" 의 메시지 유형 → 코드 표 ──────────────
  const MESSAGE_TYPES = [
    ['페인포인트', 'painpoint'], ['베네핏', 'benefit'], ['소셜프루프', 'social'],
    ['한정성/긴급성', 'urgency'], ['브랜딩', 'branding'], ['가격', 'price'],
    ['음쓰usp', 'usp'], ['1분미만', '1miniute'], ['1분미만(2차가공)', '1miniute-secondaryUse'],
    ['라이브', 'live'], ['오프라인이벤트', 'cjthemaisonoff'], ['프로모션', 'promotion'],
    ['피맥스', 'pmax'], ['쇼핑검색', 'ss'], ['자사몰 메시지', 'message'],
    ['플친 메시지', 'crm'], ['시즌', 'seasonal'], ['프로모션딥', 'promotion-2'],
    ['바이럴', 'viral'], ['카카오메시지', 'kaako-message'], ['리뷰', 'review'],
    ['대응', 'defence'], ['오늘의집', 'ozip'], ['관계 중심 소구', 'relationship'],
    ['이마트/트레이더스', 'traders'], ['사회적증거', 'social'], ['세일즈행사', 'sales'],
    ['신뢰성부여', 'trrust'], ['디자인', 'design'], ['사이즈', 'size'],
    ['자동화CMR', 'acrm'], ['신혼부부', 'newlyweds'], ['무게', 'weight'],
    ['자동', 'automatic'], ['전기세', 'electric'], ['신제품', 'new'],
    ['명절', 'holiday'], ['유명인', 'celebrity'], ['사은품', 'gift'],
    ['보관', 'keep'], ['김냉usp', 'usp'], ['더슬림usp', 'usp'],
    ['소음', 'noise'], ['비교', 'comparison'], ['품절', 'comparison'],
    ['분쇄', 'crush'], ['냄새', 'smell'], ['용량', 'volume'],
    ['채널', 'channel'], ['주방', 'kitchen'], ['이유식', 'baby'],
    ['에어드라이usp', 'usp'], ['미니usp', 'usp'], ['1인가구', '1person'],
    ['윤경호', 'muse'], ['슬로건', 'slogan'], ['1등', '1st'],
    ['인기', 'trend'],
  ];

  // 시트에 이미 발번된 마지막 순번 (여기서부터 이어 붙인다)
  const SEQ_BASE = [
    ['painpoint', 287], ['benefit', 535], ['social', 107], ['urgency', 448], ['branding', 38], ['price', 100],
    ['usp', 216], ['1miniute', 1], ['1miniute-secondaryUse', 1], ['live', 64], ['cjthemaisonoff', 1], ['promotion', 50],
    ['pmax', 1], ['ss', 1], ['seasonal', 96], ['promotion-2', 3], ['viral', 48], ['review', 18],
    ['defence', 4], ['ozip', 2], ['relationship', 8], ['traders', 1], ['sales', 30], ['trrust', 5],
    ['design', 14], ['size', 29], ['newlyweds', 13], ['weight', 2], ['automatic', 1], ['electric', 1],
    ['new', 10], ['holiday', 4], ['celebrity', 77], ['gift', 15], ['keep', 1], ['noise', 2],
    ['comparison', 26], ['crush', 4], ['smell', 4], ['volume', 4], ['channel', 6], ['kitchen', 1],
    ['baby', 1], ['1person', 6], ['muse', 2], ['slogan', 1], ['1st', 1], ['trend', 1],
  ];

  // 시트에서 실제로 쓰인 행사채널 → 매출채널(영문). 설정 탭 K:L 과 같은 표다.
  const SALES = [
    ['네이버', 'naver'], ['오늘의집', 'ohouse'], ['카카오', 'kakao'], ['CJ', 'cj'],
    ['G마켓', 'gmarket'], ['29CM', '29cm'], ['컬리', 'kurly'], ['이마트', 'emart'],
    ['11번가', '11st'], ['하이마트', 'himart'], ['전자랜드', 'etland'], ['현대홈쇼핑', 'hyundai'],
    ['롯데홈쇼핑', 'lotte'], ['롯데', 'lotte'], ['쿠팡', 'coupang'], ['자사몰', 'officialWebsite'],
    ['공구', 'groupbuy'], ['오프라인', 'offline'], ['이벤트', 'event'], ['KOL 라이브', 'kolLive'],
  ];
  const CHANNELS = SALES.map(([label]) => label);

  // 상품명 → 제품코드(영문). 설정 탭 H:I 와 같은 표다.
  const PRODUCT_CODES = PRODUCT_PAIRS;
  const PRODUCTS = PRODUCT_CODES.map(([label]) => label);

  // 시트 칸에 넣을 영어값. 짝이 없으면 적은 그대로 둔다.
  const codeFor = (table, name) => (table.find(([label]) => label === name) || [, name])[1] || '';

  const MEDIA_OPTIONS = ['메타', 'GFA-피드', 'GFA-쇼핑소식', 'GFA-스마트채널',
    '카카오-비즈보드', '카카오-디스플레이', '구글-디멘드젠', '인플루언서-인스타', '인플루언서-유튜브'];

  const CUSTOM_OPTION = '__custom__';
  const CODE_RULE = /^[A-Za-z0-9]+$/;

  const VERTICAL_SUFFIX = '(세로)';
  const STORAGE_KEY = 'minix-filename-tool-v3';
  const escapeHtml = (value) => String(value ?? '').replace(/[&<>"']/g, (ch) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch]));
  const newId = () => (window.crypto?.randomUUID ? window.crypto.randomUUID() : `f-${Date.now()}-${Math.random().toString(16).slice(2)}`);
  const todayIso = () => {
    const now = new Date();
    return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
  };

  // 발번 목록에 보이는 정보 그대로 시트에 적재한다
  // 시트는 열 이름을 보고 자리를 찾는다. 합쳐 놓은 최종행사명 대신 원래 값을 그대로 보낸다.
  const SHEET_COLUMNS = [
    { key: 'event', label: '행사명' },
    { key: 'filename', label: '파일명' },
    { key: 'media', label: '매체' },
    { key: 'eventDate', label: '행사일자' },
    { key: 'product', label: '상품명' },
    { key: 'channel', label: '행사채널' },
  ];

  const defaults = { date: todayIso(), channel: CHANNELS[0], product: '', event: '', medias: [], type: MESSAGE_TYPES[0][0], noVertical: false, customTypes: [], customMedia: [], autoEvent: '' };
  let state = { ...defaults };
  let issued = [];
  // 한 번 나간 번호는 목록에서 지워도 다시 쓰지 않는다
  let watermark = {};
  try {
    const stored = JSON.parse(localStorage.getItem(STORAGE_KEY) || 'null');
    if (stored && typeof stored === 'object') {
      state = { ...defaults, ...(stored.state || {}) };
      state.customTypes = (Array.isArray(state.customTypes) ? state.customTypes : [])
        .map((entry) => (typeof entry === 'string' ? { name: entry, code: entry } : entry))
        .filter((entry) => entry && entry.name && entry.code);
      // 매체는 코드가 없어 이름만 담는다 (예전 저장값에는 이 항목이 없다)
      state.customMedia = (Array.isArray(state.customMedia) ? state.customMedia : [])
        .filter((entry) => typeof entry === 'string' && entry.trim());
      // 매체 하나만 담던 때의 저장값(media)을 여럿(medias)으로 옮긴다.
      // **담아 둔 값 자체를 본다** — defaults 에 medias:[] 가 있어 합쳐진 뒤에는 늘 배열이라,
      // 합친 값을 보면 옛 저장값을 절대 못 찾는다.
      const savedState = stored.state || {};
      const savedOne = typeof savedState.media === 'string' ? savedState.media.trim() : '';
      state.medias = (Array.isArray(savedState.medias)
        ? savedState.medias
        : (savedOne ? [savedOne] : []))
        .filter((one) => typeof one === 'string' && one.trim());
      delete state.media;
      issued = Array.isArray(stored.issued) ? stored.issued : [];
      watermark = stored.watermark && typeof stored.watermark === 'object' ? { ...stored.watermark } : {};
    }
  } catch {
    state = { ...defaults };
    issued = [];
    watermark = {};
  }
  const save = () => localStorage.setItem(STORAGE_KEY, JSON.stringify({ state, issued, watermark }));

  const codeOf = (typeName) => {
    const known = MESSAGE_TYPES.find(([name]) => name === typeName);
    if (known) return known[1];
    return (state.customTypes.find((entry) => entry.name === typeName) || {}).code || '';
  };

  // 행사명 = 행사일자(YYMMDD) + '-' + 행사채널(영문). 예) 260909-ohouse
  const eventName = () => {
    const [year, month, day] = (state.date || '').split('-');
    const stamp = year && month && day ? `${year.slice(2)}${month}${day}` : '';
    const code = codeFor(SALES, state.channel);
    return stamp && code ? `${stamp}-${code}` : '';
  };

  // 날짜 · 채널이 바뀌면 행사명을 다시 만든다.
  // 손으로 고쳐 둔 이름은 건드리지 않는다 — 우리가 채워 둔 값과 같을 때만 바꾼다.
  const syncEvent = () => {
    const wanted = eventName();
    if (!wanted) return false;
    const now = (state.event || '').trim();
    if (now && now !== (state.autoEvent || '')) return false;
    state.autoEvent = wanted;
    if (now === wanted) return false;
    state.event = wanted;
    return true;
  };

  // 최종행사명 = 행사일자(YYMMDD) + 상품명 + 행사채널 + 행사명 (시트 표기 순서)
  const finalName = () => {
    const [year, month, day] = (state.date || '').split('-');
    const stamp = year && month && day ? `${year.slice(2)}${month}${day}` : '';
    return [stamp, state.product, state.channel, state.event.trim()].filter(Boolean).join('_');
  };

  /* 시트에 이미 나간 마지막 번호. 이 브라우저 기록만 세면 다른 PC 에서 발번한 번호와
     겹친다 — 적재 시트가 원본이다. 받아 두고 그 위에서 이어 쓴다. */
  let sheetTop = {};          // 코드 → 시트에 있는 가장 큰 번호
  let seqState = 'idle';      // idle · loading · done · fail
  let seqNote = '';
  let seqWait = null;         // 받아 오는 중인 약속 (발번을 여기에 매단다)

  const pullSeq = () => {
    if (seqWait) return seqWait;
    seqState = 'loading';
    seqWait = window.fetch(SHEET_ENDPOINT, {
      method: 'POST',
      headers: { 'Content-Type': 'text/plain;charset=utf-8' },
      body: JSON.stringify({ action: 'filenameSeq' }),
    })
      .then((response) => (response.ok ? response.json() : Promise.reject(new Error(`HTTP ${response.status}`))))
      .then((data) => {
        if (!data || !data.ok) throw new Error((data && data.error) || '순번을 읽지 못했습니다');
        sheetTop = data.top || {};
        seqState = 'done';
        seqNote = '';
      })
      .catch((error) => {
        // 못 읽어도 발번은 막지 않는다. 대신 번호가 이 브라우저 기준이라고 알린다.
        seqState = 'fail';
        seqNote = `시트에서 마지막 번호를 못 읽었습니다 — 이 브라우저 기록으로 번호를 붙입니다 (${error.message})`;
      })
      .then(() => {
        seqWait = null;
        if (!filenameTool.hidden && !modal.open && !typeOpen) render();
      });
    return seqWait;
  };

  // 파일명 = 메시지코드-순번 (시트의 마지막 번호에서 이어서)
  const nextSequence = (code) => {
    const base = (SEQ_BASE.find(([c]) => c === code) || [, 0])[1];
    const mine = issued.filter((entry) => entry.code === code).map((entry) => entry.seq);
    return Math.max(base, sheetTop[code] || 0, watermark[code] || 0, ...mine, 0) + 1;
  };

  const scrollToList = () => {
    const head = filenameTool.querySelector('.tool-list-head');
    if (!head || typeof head.scrollIntoView !== 'function') return;
    try { head.scrollIntoView({ behavior: 'smooth', block: 'nearest' }); } catch { /* 스크롤 미지원 환경 */ }
  };

  /* 시트를 아직 못 읽었으면 기다린 뒤에 붙인다. 겹친 번호를 내주지 않게.
     못 읽는 것으로 끝난 때(fail)는 막지 않고 이 브라우저 기록으로 붙인다. */
  const issueOne = () => {
    const code = codeOf(state.type);
    if (!code) return;
    if (seqState === 'idle' || seqState === 'loading') {
      seqNote = '시트에서 마지막 번호를 확인하는 중…';
      render();
      pullSeq().then(() => issueNumber(code));
      return;
    }
    issueNumber(code);
  };

  const issueNumber = (code) => {
    const seq = nextSequence(code);
    // 시트는 한 줄에 매체 하나다 (설정 탭에서 매체로 utm_source · medium 을 찾는다).
    // 그래서 매체를 여럿 고르면 **파일명은 같고 매체만 다른 줄**을 그만큼 만든다.
    // 하나도 안 골랐으면 전처럼 매체 없이 한 줄만 만든다.
    const picked = state.medias.length ? state.medias : [''];
    const stamp = new Date().toISOString();
    const made = picked.map((media) => ({
      id: newId(),
      code,
      seq,
      media,
      type: state.type,
      campaign: finalName(),
      eventDate: state.date,
      product: state.product,
      channel: state.channel,
      event: state.event.trim(),
      filename: `${code}-${seq}`,
      vertical: false,
      createdAt: stamp,
    }));
    issued = [...made, ...issued];
    watermark[code] = Math.max(watermark[code] || 0, seq);
    syncVertical();
    save();
    render();
    scrollToList();
  };

  /* 세로형은 **메타 줄에만 저절로** 붙는다 — 메타는 피드(가로)와 스토리 · 릴스(세로)를 함께 쓴다.
     다른 매체 줄에는 붙이지 않는다. [세로형 없음] 을 켜면 모두 뗀다. */
  const VERTICAL_MEDIA = ['메타'];
  const wantsVertical = (entry) => !state.noVertical
    && VERTICAL_MEDIA.indexOf(String(entry.media || '').trim()) >= 0;
  const syncVertical = () => {
    const next = [];
    issued.forEach((entry) => {
      if (entry.vertical) return;
      next.push(entry);
      if (!wantsVertical(entry)) return;
      // 매체를 여럿 고르면 파일명이 같은 줄이 여럿이다. 매체까지 보아야 짝이 겹치지 않는다.
      const twin = issued.find((other) => other.vertical
        && other.filename === entry.filename + VERTICAL_SUFFIX
        && (other.media || '') === (entry.media || ''));
      next.push(twin || { ...entry, id: newId(), filename: entry.filename + VERTICAL_SUFFIX, vertical: true, sent: false });
    });
    issued = next;
  };

  // 건수 · 시트 적재는 (세로) 를 뺀 파일명만 센다
  const baseEntries = () => issued.filter((entry) => !entry.vertical);
  const issuedCount = () => baseEntries().length;
  const pending = () => baseEntries().filter((entry) => !entry.sent);

  // 시트 칸에는 상품명 · 행사채널을 **설정 탭의 영어값**으로 넣는다.
  // (화면에서는 한글로 고르고, 시트에는 flender-max · naver 로 들어간다)
  const rowsForSheet = (list) => list.map((entry) => Object.fromEntries(
    SHEET_COLUMNS.map((column) => {
      const value = entry[column.key] || '';
      if (column.key === 'product') return [column.key, codeFor(PRODUCT_CODES, value)];
      if (column.key === 'channel') return [column.key, codeFor(SALES, value)];
      return [column.key, value];
    }),
  ));

  const markSent = (list) => {
    const ids = new Set(list.map((entry) => entry.id));
    issued = issued.map((entry) => (ids.has(entry.id) ? { ...entry, sent: true } : entry));
    save();
    render();
  };

  /* 소재문구 탭은 **GFA 와 카카오만** 만든다. 나머지 매체는 문구를 이 탭에서 쓰지 않아
     (메타는 광고 세팅에서 바로 넣고, 인플루언서 · 구글은 문구를 따로 받는다) 빈 줄만 쌓인다.
     **파트 탭(세일즈마케팅 등) 에는 매체와 상관없이 다 올라간다** — 메타 광고 세팅의
     [시트 조회] 가 그 줄을 읽어 간다. 여기서 거르는 것은 소재문구 탭뿐이다.

     계열은 매체 이름의 첫 토막이다 (GFA-피드 → GFA · 카카오-비즈보드 → 카카오).
     Code.gs 의 tndFamily_ 와 같은 규칙이라, 지면이 늘어도 이 목록은 그대로 둔다. */
  const TND_FAMILIES = ['GFA', '카카오'];
  const familyOf = (entry) => {
    const media = String(entry.media || '').trim();
    const at = media.indexOf('-');
    return (at > 0 ? media.slice(0, at) : media).trim();
  };
  const toTnd = (entry) => TND_FAMILIES.some((one) => one.toLowerCase() === familyOf(entry).toLowerCase());

  // 콘텐츠 T&D 시트에도 파일명을 넣는다. 문구는 비워 둔다 — 그건 T&D 화면에서 채운다.
  // 행사명이 곧 그 시트의 블록 이름이라 행사명별로 나눠 보낸다.
  const sendToTnd = (list) => {
    const groups = new Map();
    list.forEach((entry) => {
      const campaign = String(entry.event || '').trim();
      if (!campaign || !entry.media || !entry.filename) return;
      if (!toTnd(entry)) return;
      if (!groups.has(campaign)) groups.set(campaign, []);
      groups.get(campaign).push({ media: entry.media, filename: entry.filename });
    });
    if (!groups.size) return Promise.resolve([]);
    return Promise.all([...groups].map(([campaign, rows]) => window.fetch(SHEET_ENDPOINT, {
      method: 'POST',
      headers: { 'Content-Type': 'text/plain;charset=utf-8' },
      body: JSON.stringify({ action: 'tndFilenames', campaign, rows }),
    })
      .then((response) => (response.ok ? response.json() : Promise.reject(new Error(`HTTP ${response.status}`))))
      .then((body) => {
        if (!body.ok) throw new Error(body.error || 'T&D 시트에 넣지 못했습니다');
        return body;
      })));
  };

  const sendToSheet = (button) => {
    const list = pending();
    if (!list.length) return;
    button.disabled = true;
    button.classList.add('is-sending');
    tndNote = '';
    window.fetch(SHEET_ENDPOINT, {
      method: 'POST',
      headers: { 'Content-Type': 'text/plain;charset=utf-8' },
      body: JSON.stringify({ columns: SHEET_COLUMNS, rows: rowsForSheet(list) }),
    })
      .then((response) => (response.ok ? response.json().catch(() => ({ ok: true })) : Promise.reject(new Error('HTTP ' + response.status))))
      .then(() => {
        // UTM 시트는 끝났다. T&D 쪽이 실패해도 발번은 이미 적재된 것이라 되돌리지 않는다.
        markSent(list);
        pullSeq();          // 방금 넣은 줄까지 시트 기준으로 다시 받아 둔다
        return sendToTnd(list)
          .then((answers) => {
            // 매체 계열마다 탭이 하나씩이라 여러 탭에 나뉘어 들어간다
            const added = answers.reduce((into, one) => into.concat(one.added || []), []);
            const kept = answers.reduce((sum, one) => sum + (one.kept || 0), 0);
            const parts = [];
            if (added.length) parts.push(`소재문구 탭에 넣었습니다 · ${added.join(' · ')}`);
            if (kept) parts.push(`이미 있던 ${kept}줄은 그대로 뒀습니다`);
            // 안 넣은 매체가 있으면 그대로 적어 준다 (빠뜨린 것이 아니라 규칙이라는 걸 알 수 있게)
            const skipped = [...new Set(list.filter((entry) => entry.media && !toTnd(entry))
              .map((entry) => familyOf(entry)))];
            if (skipped.length) parts.push(`${skipped.join(' · ')} 는 소재문구 탭에 넣지 않았습니다`);
            tndNote = parts.join('  |  ') || '소재문구 탭에 넣을 것이 없었습니다';
            render();
          })
          .catch((error) => {
            tndNote = `UTM 시트는 적재됐지만 소재문구 탭에 못 넣었습니다 — ${error.message}`;
            render();
          });
      })
      .catch((error) => {
        button.disabled = false;
        button.classList.remove('is-sending');
        window.alert('시트 적재에 실패했습니다.\n' + error.message + '\n\n'
          + '잠시 뒤 다시 시도하고, 계속 실패하면 [파일명만 복사] 로 시트에 붙여넣어 주세요.');
      });
  };

  // 기본 목록 뒤에 직접 추가한 매체를 잇는다 (매체는 코드가 없어 이름뿐이다)
  const allMediaOptions = () => [...MEDIA_OPTIONS, ...state.customMedia];

  let modal = { open: false, kind: 'type', name: '', code: '', error: '' };

  const openCustomModal = (kind = 'type') => {
    modal = { open: true, kind, name: '', code: '', error: '' };
    render();
    filenameTool.querySelector('[data-new="name"]')?.focus();
  };

  const closeCustomModal = () => {
    modal = { open: false, kind: 'type', name: '', code: '', error: '' };
    render();
  };

  const registerCustomMedia = () => {
    const name = modal.name.trim();
    if (!name) return (modal.error = '매체명을 적어 주세요.'), render();
    if (allMediaOptions().some((value) => value === name)) return (modal.error = '이미 있는 매체명입니다.'), render();
    state.customMedia = [...state.customMedia, name];
    state.medias = [...state.medias, name];
    modal = { open: false, kind: 'type', name: '', code: '', error: '' };
    save();
    render();
  };

  const removeCustomMedia = (name) => {
    state.customMedia = state.customMedia.filter((value) => value !== name);
    state.medias = state.medias.filter((one) => one !== name);
    save();
    render();
  };

  const registerCustomType = () => {
    const name = modal.name.trim();
    const code = modal.code.trim();
    if (!name) return (modal.error = '메시지 유형명을 적어 주세요.'), render();
    if (!code) return (modal.error = '파일명 코드를 적어 주세요.'), render();
    if (!CODE_RULE.test(code)) {
      modal.error = '파일명 코드는 영문과 숫자만 쓸 수 있습니다. (한글 · 띄어쓰기 · 특수문자 불가)';
      return render();
    }
    const taken = MESSAGE_TYPES.some(([value]) => value === name) || state.customTypes.some((entry) => entry.name === name);
    if (taken) {
      modal.error = '이미 있는 메시지 유형명입니다.';
      return render();
    }
    state.customTypes = [...state.customTypes, { name, code }];
    state.type = name;
    modal = { open: false, kind: 'type', name: '', code: '', error: '' };
    save();
    issueOne();
  };

  const submitModal = () => (modal.kind === 'media' ? registerCustomMedia() : registerCustomType());

  const customModalMarkup = () => {
    if (!modal.open) return '';
    const isMedia = modal.kind === 'media';
    return `
      <div class="tool-modal">
        <div class="tool-modal-backdrop"></div>
        <div class="tool-modal-panel" role="dialog" aria-label="${isMedia ? '매체 직접 추가' : '메시지 유형 직접 추가'}">
          <h3>${isMedia ? '매체 직접 추가' : '메시지 유형 직접 추가'}</h3>
          ${isMedia
            ? `<label><span class="setup-req">매체(국문)</span><input type="text" data-new="name" value="${escapeHtml(modal.name)}" placeholder="예: 네이버-파워링크"></label>
               <p class="tool-modal-hint">이 화면의 매체는 파일명 · 시트 기록에만 쓰여서 영문 코드가 없습니다.<br>이 브라우저에만 저장됩니다.</p>`
            : `<label>메시지 유형명<input type="text" data-new="name" value="${escapeHtml(modal.name)}" placeholder="예: 신년 프로모션"></label>
               <label>파일명<input type="text" data-new="code" value="${escapeHtml(modal.code)}" placeholder="예: newyear"></label>
               <p class="tool-modal-hint">파일명은 영문 · 숫자만 됩니다. 한글 · 띄어쓰기 · 특수문자는 넣을 수 없습니다.</p>`}
          ${modal.error ? `<p class="tool-modal-error">${escapeHtml(modal.error)}</p>` : ''}
          <div class="tool-modal-actions">
            <button type="button" class="tool-modal-cancel">취소</button>
            <button type="button" class="tool-modal-submit">등록</button>
          </div>
        </div>
      </div>`;
  };

  // 직접 추가한 매체는 select 에서 지울 수 없어 칩으로 따로 보여준다
  // 매체는 여럿 고를 수 있다. 고른 만큼 줄이 나가므로 몇 개인지 밑에 적어 준다.
  const mediaPicks = () => `<div class="tool-picks">
      ${allMediaOptions().map((value) => `<button type="button" class="tool-pick${state.medias.indexOf(value) >= 0 ? ' is-on' : ''}"
        data-media="${escapeHtml(value)}">${escapeHtml(value)}</button>`).join('')}
      <button type="button" class="tool-pick is-add" data-media-add="1">+ 직접 추가…</button>
    </div>
    <small class="tool-picks-note">${state.medias.length
    ? `${state.medias.length}개 골랐습니다 — 발번하면 <b>매체마다 한 줄</b>씩 나갑니다 (파일명은 같습니다)`
    : '고르지 않으면 매체 없이 한 줄만 나갑니다'}</small>`;

  const customMediaChips = () => (state.customMedia.length ? `
    <div class="utm-custom-list">
      <span>직접 추가한 매체</span>
      ${state.customMedia.map((value) => `<span class="utm-custom-chip is-media">
        <b>${escapeHtml(value)}</b>
        <button type="button" class="tool-media-remove" data-name="${escapeHtml(value)}" aria-label="${escapeHtml(value)} 삭제" title="삭제"><i data-lucide="x"></i></button>
      </span>`).join('')}
    </div>` : '');

  let typeOpen = false;
  let typeQuery = '';
  // 최종완료 뒤에 소재문구 탭 적재 결과를 한 줄로 알려 준다
  let tndNote = '';

  // 이름과 코드 아무 쪽이나 걸리면 보여 준다. 띄어쓰기 · 대소문자는 무시.
  const matchesType = (name, code) => {
    const query = typeQuery.trim().toLowerCase().replace(/\s+/g, '');
    if (!query) return true;
    return `${name}${code}`.toLowerCase().replace(/\s+/g, '').indexOf(query) >= 0;
  };

  const typeControl = () => `
    <div class="tool-select${typeOpen ? ' is-open' : ''}">
      <button type="button" class="tool-select-button" data-toggle="type">${escapeHtml(state.type || '선택 안 함')}<i data-lucide="chevron-down"></i></button>
      ${typeOpen ? (() => {
        const mine = state.customTypes.filter((entry) => matchesType(entry.name, entry.code));
        const basic = MESSAGE_TYPES.filter(([name, code]) => matchesType(name, code));
        return `<div class="tool-select-panel">
        <div class="tool-select-search">
          <i data-lucide="search"></i>
          <input type="text" data-search="type" value="${escapeHtml(typeQuery)}" placeholder="유형 · 코드로 찾기" autocomplete="off" spellcheck="false">
        </div>
        <button type="button" class="tool-select-option is-action" data-pick="${CUSTOM_OPTION}"><i data-lucide="plus"></i>직접 작성하기…</button>
        ${typeQuery ? '' : `<button type="button" class="tool-select-option${state.type ? '' : ' is-on'}" data-pick="">선택 안 함</button>`}
        ${mine.length ? '<div class="tool-select-divider">직접 추가한 유형</div>' : ''}
        ${mine.map((entry) => `<div class="tool-select-row">
          <button type="button" class="tool-select-option${entry.name === state.type ? ' is-on' : ''}" data-pick="${escapeHtml(entry.name)}">${escapeHtml(entry.name)}<small>${escapeHtml(entry.code)}</small></button>
          <button type="button" class="tool-custom-remove" data-name="${escapeHtml(entry.name)}" aria-label="${escapeHtml(entry.name)} 삭제" title="삭제"><i data-lucide="x"></i></button>
        </div>`).join('')}
        ${basic.length ? '<div class="tool-select-divider">기본 유형</div>' : ''}
        ${basic.map(([name, code]) => `<button type="button" class="tool-select-option${name === state.type ? ' is-on' : ''}" data-pick="${escapeHtml(name)}">${escapeHtml(name)}<small>${escapeHtml(code)}</small></button>`).join('')}
        ${mine.length || basic.length ? '' : `<p class="tool-select-empty">${escapeHtml(typeQuery)} 로 찾은 유형이 없습니다. 위에서 직접 추가할 수 있습니다.</p>`}
      </div>`;
      })() : ''}
    </div>`;

  const pickType = (value) => {
    typeOpen = false;
    typeQuery = '';
    if (value === CUSTOM_OPTION) return openCustomModal();
    state.type = value;
    save();
    if (value) issueOne();
    else render();
  };

  /* ── 퍼포먼스일정에서 불러오기 ─────────────────────────────────────
     달을 고르면 그 달에 걸친 일정을 드롭다운으로 보여 주고, 고르면 행사일자(시작일) ·
     행사채널 · 상품명을 채운다. 행사명은 늘 그렇듯 날짜 · 채널로 다시 만든다.
     일정 쪽 이름은 이 화면 목록과 표기가 조금 다르다 ('더플렌더 MAX' · '마켓컬리') —
     띄어쓰기 · 대소문자를 지우고 견주고, 그래도 다른 것은 아래 짝으로 잇는다.
     짝이 없으면 그 칸은 비워 둔다 (엉뚱한 값을 넣는 것보다 낫다).
     매체는 채우지 않는다 — 일정의 매체(브검 · 페이드 · CRM)는 이 화면의 지면 목록과 다르다. */
  const SCHED_CACHE_KEY = 'minix-brand-schedule-v1';     // 퍼포먼스일정 화면이 담아 두는 사본
  const SCHED_CHANNEL_ALIAS = { '마켓컬리': '컬리', '지마켓': 'G마켓', '카톡딜': '카카오' };
  const SCHED_SKU_ALIAS = { '에어드라이': '더에어드라이' };
  const flat = (text) => String(text || '').toLowerCase().replace(/\s+/g, '');
  const matchIn = (list, name, alias) => {
    const want = alias[String(name || '').trim()] || name;
    return list.find((one) => flat(one) === flat(want)) || '';
  };
  const schedListOf = (value) => (Array.isArray(value) ? value : String(value || '').split(','))
    .map((one) => String(one).trim()).filter(Boolean);
  const schedRow = (row = {}) => ({
    id: String(row.id || ''), name: String(row.name || ''),
    sku: schedListOf(row.sku), channel: schedListOf(row.channel),
    start: (row.date && row.date.start) || '', end: (row.date && (row.date.end || row.date.start)) || '',
  });

  let schedRows = null;          // null = 아직 안 받았다
  let schedState = 'idle';       // idle · loading · done · fail
  let schedNote = '';
  try {
    const kept = JSON.parse(localStorage.getItem(SCHED_CACHE_KEY) || 'null');
    if (Array.isArray(kept)) schedRows = kept.map(schedRow);
  } catch { /* 사본이 없으면 시트에서 받는다 */ }

  const pullSchedules = () => {
    if (schedState === 'loading') return;
    schedState = 'loading';
    askSheet({ action: 'scheduleGet' })
      .then((body) => {
        schedRows = (body.rows || []).map(schedRow);
        schedState = 'done';
        schedNote = '';
      })
      .catch((reason) => {
        schedState = 'fail';
        schedNote = `퍼포먼스일정을 못 불러왔습니다 — ${reason.message}`;
      })
      .then(() => { if (!filenameTool.hidden && !modal.open && !typeOpen) render(); });
  };

  const schedMonth = () => state.schedMonth || String(state.date || todayIso()).slice(0, 7);

  // 고른 달에 하루라도 걸친 일정 (시작일 차례)
  const schedOfMonth = () => {
    const month = schedMonth();
    const first = `${month}-01`;
    const last = `${month}-31`;
    return (schedRows || [])
      .filter((one) => one.start && one.start <= last && (one.end || one.start) >= first)
      .sort((a, b) => (a.start < b.start ? -1 : a.start > b.start ? 1 : a.name.localeCompare(b.name)));
  };

  const schedLabel = (one) => {
    const day = (iso) => (iso ? `${Number(iso.slice(5, 7))}/${Number(iso.slice(8, 10))}` : '');
    const span = one.end && one.end !== one.start ? `${day(one.start)}~${day(one.end)}` : day(one.start);
    const tail = [one.channel.join('·'), one.sku.join('·')].filter(Boolean).join(' / ');
    return `${span} ${one.name || '(이름 없음)'}${tail ? ` — ${tail}` : ''}`;
  };

  const schedControl = () => {
    // 담아 둔 사본이 있어도 화면을 처음 열 때 한 번은 시트에서 새로 받는다 (안 보일 때는 묻지 않는다)
    if (schedState === 'idle' && !filenameTool.hidden) pullSchedules();
    const list = schedOfMonth();
    const waiting = schedRows === null && schedState === 'loading';
    return `<div class="tool-grid tool-sched">
        <label>달<input type="month" data-sched-month value="${escapeHtml(schedMonth())}"></label>
        <label class="tool-wide">퍼포먼스일정에서 불러오기
          <select data-sched-pick${waiting ? ' disabled' : ''}>
            <option value="">${waiting ? '불러오는 중…'
              : list.length ? `일정 ${list.length}개 — 골라서 채우기` : '이 달 일정이 없습니다'}</option>
            ${list.map((one) => `<option value="${escapeHtml(one.id)}"${one.id === state.schedId ? ' selected' : ''}>${escapeHtml(schedLabel(one))}</option>`).join('')}
          </select>
        </label>
      </div>
      ${schedNote ? `<small class="tool-picks-note">${escapeHtml(schedNote)}</small>` : ''}`;
  };

  const fillFromSchedule = (id) => {
    const one = (schedRows || []).find((row) => row.id === id);
    state.schedId = id;
    if (!one) { save(); render(); return; }
    const channel = one.channel.map((name) => matchIn(CHANNELS, name, SCHED_CHANNEL_ALIAS)).find(Boolean) || '';
    const product = one.sku.map((name) => matchIn(PRODUCTS, name, SCHED_SKU_ALIAS)).find(Boolean) || '';
    if (one.start) state.date = one.start;
    state.channel = channel;
    state.product = product;
    // 다른 행사를 고른 것이라 손으로 고쳐 둔 행사명도 새로 만든다
    state.event = '';
    state.autoEvent = '';
    syncEvent();
    const missed = [];
    if (one.channel.length && !channel) missed.push(`판매채널 '${one.channel.join(', ')}'`);
    if (one.sku.length && !product) missed.push(`SKU '${one.sku.join(', ')}'`);
    const many = [];
    if (one.channel.length > 1 && channel) many.push(`판매채널 ${one.channel.length}개 중 ${channel}`);
    if (one.sku.length > 1 && product) many.push(`SKU ${one.sku.length}개 중 ${product}`);
    schedNote = [
      missed.length ? `${missed.join(' · ')} 는 이 화면 목록에 없어 비워 두었습니다 — 직접 골라 주세요.` : '',
      many.length ? `${many.join(' · ')} 를 넣었습니다.` : '',
    ].filter(Boolean).join(' ');
    save();
    render();
  };

  const render = () => {
    const code = codeOf(state.type);
    const seq = code ? nextSequence(code) : 0;
    // 시트를 아직 안 읽었으면 번호를 미리 못 보여 준다 (옛 번호를 띄우면 오해한다)
    const preview = code ? (seqState === 'idle' || seqState === 'loading' ? `${code}-…` : `${code}-${seq}`) : '';
    filenameTool.innerHTML = `
      <div class="tool-head">
        <h2>광고소재 파일명</h2>
        <p>행사 정보를 채우고 메시지 유형을 고르면 파일명이 발번됩니다. 매체가 <b>메타</b>인 줄에는 <b>${escapeHtml(VERTICAL_SUFFIX)}</b> 파일명이 저절로 함께 나옵니다 (필요 없으면 목록의 <b>세로형 없음</b>).</p>
      </div>

      <section class="tool-card">
        ${schedControl()}
        <div class="tool-grid">
          <label>행사일자<input type="date" data-field="date" value="${escapeHtml(state.date)}"></label>
          <label>행사채널<select data-field="channel"><option value=""${state.channel ? '' : ' selected'}>선택 안 함</option>${CHANNELS.map((value) => `<option${value === state.channel ? ' selected' : ''}>${escapeHtml(value)}</option>`).join('')}</select></label>
          <label>상품명<select data-field="product"><option value=""${state.product ? '' : ' selected'}>선택 안 함</option>${PRODUCTS.map((value) => `<option${value === state.product ? ' selected' : ''}>${escapeHtml(value)}</option>`).join('')}</select></label>
          <label class="tool-wide">행사명
            <span class="tool-with-copy">
              <input type="text" data-field="event" value="${escapeHtml(state.event)}" placeholder="예: 260901-naver">
              <button type="button" class="tool-copy tool-copy-inline" data-copy-field="event"
                title="행사명 복사"><i data-lucide="copy"></i>복사</button>
            </span>
          </label>
        </div>
        <div class="tool-grid tool-grid-second">
          <div class="tool-field tool-wide">매체${mediaPicks()}</div>
          <div class="tool-field">메시지 유형${typeControl()}</div>
        </div>
        ${customMediaChips()}
        <div class="tool-issue">
          <span>${code
            ? `다음 파일명 <code class="tool-next">${escapeHtml(preview)}</code>`
            : '메시지 유형을 고르면 발번됩니다.'}</span>
          <button type="button" class="tool-add"${code ? '' : ' disabled'}><i data-lucide="plus"></i>같은 유형 하나 더</button>
        </div>
      </section>

      <section class="tool-card">
        <div class="tool-list-head">
          <h3>발번 목록 <small>${issuedCount()}건</small></h3>
          <div class="tool-list-actions">
            <label class="tool-check"><input type="checkbox" data-field="noVertical"${state.noVertical ? ' checked' : ''}
              title="메타 줄에 저절로 붙는 (세로) 파일명을 모두 뺍니다">세로형 없음</label>
            <button type="button" class="tool-copy-all"${issued.length ? '' : ' disabled'} title="목록의 파일명을 한 줄에 하나씩 복사합니다"><i data-lucide="copy"></i>파일명만 복사</button>
            <button type="button" class="tool-clear"${issued.length ? '' : ' disabled'}>전체 비우기</button>
          </div>
        </div>
        ${issued.length ? `<div class="tool-table-wrap"><table class="tool-table">
          <thead><tr><th>파일명</th><th>매체</th><th>메시지 유형</th><th></th></tr></thead>
          <tbody>${issued.map((entry) => `<tr data-id="${entry.id}"${entry.vertical ? ' class="is-vertical"' : ''}>
            <td><code>${escapeHtml(entry.filename)}</code></td>
            <td>${escapeHtml(entry.media) || '<span class="tool-blank">-</span>'}</td>
            <td>${escapeHtml(entry.type)}</td>
            <td><div class="tool-row-actions">
              ${entry.sent ? '<span class="tool-sent"><i data-lucide="check"></i>적재됨</span>' : ''}
              <button type="button" class="tool-copy" data-copy="${escapeHtml(entry.filename)}"><i data-lucide="copy"></i>복사</button>
              <button type="button" class="tool-remove" aria-label="삭제"><i data-lucide="x"></i></button>
            </div></td>
          </tr>`).join('')}</tbody>
        </table></div>` : '<p class="tool-empty">아직 발번한 파일명이 없습니다.</p>'}
      </section>

      ${customModalMarkup()}

      <div class="tool-footer">
        <button type="button" class="tool-reset"><i data-lucide="eraser"></i>전체 지우기</button>
        <button type="button" class="tool-submit"${pending().length ? '' : ' disabled'}><i data-lucide="upload"></i>최종완료${pending().length ? ` (${pending().length})` : ''}</button>
        <button type="button" class="tool-open-sheet" data-open="utm" title="UTM 적재 시트를 새 탭으로 엽니다">
          <i data-lucide="external-link"></i>적재확인(utm)</button>
        <button type="button" class="tool-open-sheet" data-open="tnd" title="적재 시트를 새 탭으로 엽니다 (소재문구-매체 탭들이 그 안에 있습니다)">
          <i data-lucide="external-link"></i>적재확인(T&amp;D)</button>
        <small>입력값과 발번 목록을 모두 비웁니다. 이미 나간 번호는 다시 쓰지 않습니다.</small>
      </div>
      ${seqNote ? `<p class="tool-seq-note${seqState === 'fail' ? ' is-warn' : ''}">${escapeHtml(seqNote)}</p>` : ''}
      ${tndNote ? `<p class="tool-tnd-note">${escapeHtml(tndNote)}</p>` : ''}`;
    lucide.createIcons();
  };

  const copyText = (text, button) => {
    const done = () => {
      if (!button) return;
      button.classList.add('is-copied');
      window.setTimeout(() => button.classList.remove('is-copied'), 1200);
    };
    if (window.navigator.clipboard?.writeText) window.navigator.clipboard.writeText(text).then(done, () => window.prompt('복사하세요', text));
    else window.prompt('복사하세요', text);
    done();
  };

  // 텍스트 칸은 여기서만 반영한다. change 에서 다시 그리면 blur 직후의 클릭이 삼켜진다.
  // 찾기 칸을 다시 그리고 커서를 끝으로 돌려놓는다
  const redrawSearch = () => {
    render();
    const box = filenameTool.querySelector('[data-search]');
    if (box) {
      box.focus();
      box.setSelectionRange(box.value.length, box.value.length);
    }
  };

  // 한글 조합이 끝나면 그때 그린다 ('사이즈' 를 한 낱말로 받는다)
  filenameTool.addEventListener('compositionend', (event) => {
    const search = event.target.closest('[data-search]');
    if (!search) return;
    typeQuery = search.value;
    redrawSearch();
  });

  filenameTool.addEventListener('input', (event) => {
    const search = event.target.closest('[data-search]');
    if (search) {
      typeQuery = search.value;
      // 조합 중(한글을 만들고 있는 중)에는 그리지 않는다. compositionend 가 받아 그린다.
      if (event.isComposing) return;
      redrawSearch();
      return;
    }
    const newField = event.target.closest('[data-new]');
    if (newField) {
      modal[newField.dataset.new] = newField.value;
      return;
    }
    const field = event.target.closest('[data-field]');
    if (!field || field.tagName === 'SELECT' || field.type === 'date') return;
    state[field.dataset.field] = field.value;
    // 손으로 고친 행사명은 그대로 둔다 (자동으로 다시 만들지 않는다)
    if (field.dataset.field === 'event') state.autoEvent = '';
    save();
  });

  filenameTool.addEventListener('change', (event) => {
    const month = event.target.closest('[data-sched-month]');
    if (month) {
      state.schedMonth = month.value;
      state.schedId = '';
      schedNote = '';
      save();
      render();
      return;
    }
    const schedPick = event.target.closest('[data-sched-pick]');
    if (schedPick) return fillFromSchedule(schedPick.value);
    const field = event.target.closest('[data-field]');
    if (!field || (field.tagName !== 'SELECT' && field.type !== 'date' && field.type !== 'checkbox')) return;
    state[field.dataset.field] = field.type === 'checkbox' ? field.checked : field.value;
    if (field.dataset.field === 'date' || field.dataset.field === 'channel') syncEvent();
    if (field.dataset.field === 'noVertical') {
      syncVertical();
      save();
      render();
      return;
    }
    save();
    // 메시지 유형을 고르는 순간 발번한다
    if (field.dataset.field === 'type') issueOne();
    else render();
  });

  filenameTool.addEventListener('click', (event) => {
    if (event.target.closest('.tool-modal-submit')) return submitModal();
    if (event.target.closest('.tool-modal-cancel') || event.target.closest('.tool-modal-backdrop')) return closeCustomModal();

    const mediaRemove = event.target.closest('.tool-media-remove');
    if (mediaRemove) return removeCustomMedia(mediaRemove.dataset.name);

    if (event.target.closest('[data-media-add]')) return openCustomModal('media');

    const mediaPick = event.target.closest('[data-media]');
    if (mediaPick) {
      const name = mediaPick.dataset.media;
      state.medias = state.medias.indexOf(name) >= 0
        ? state.medias.filter((one) => one !== name)
        : [...state.medias, name];
      save();
      render();
      return;
    }

    if (event.target.closest('[data-toggle="type"]')) {
      typeOpen = !typeOpen;
      typeQuery = '';
      render();
      return;
    }

    const pick = event.target.closest('[data-pick]');
    if (pick) return pickType(pick.dataset.pick);

    const removeCustom = event.target.closest('.tool-custom-remove');
    if (removeCustom) {
      const name = removeCustom.dataset.name;
      state.customTypes = state.customTypes.filter((entry) => entry.name !== name);
      if (state.type === name) state.type = '';
      save();
      render();
      return;
    }

    // 드롭다운 밖을 누르면 닫는다
    if (typeOpen && !event.target.closest('.tool-select')) {
      typeOpen = false;
      render();
    }

    const copy = event.target.closest('.tool-copy');
    if (copy) {
      // 입력 칸 옆의 복사 단추는 **지금 칸에 적힌 값**을 복사한다.
      // data-copy 는 그린 순간의 값이라, 손으로 고친 뒤에는 옛 값이 담겨 있다.
      const from = copy.dataset.copyField
        ? (filenameTool.querySelector(`[data-field="${copy.dataset.copyField}"]`)?.value || '')
        : copy.dataset.copy;
      return copyText(from, copy);
    }

    if (event.target.closest('.tool-add')) return issueOne();

    const openSheet = event.target.closest('.tool-open-sheet');
    if (openSheet) {
      window.open(SHEET_URL, '_blank', 'noopener');
      return;
    }

    const submit = event.target.closest('.tool-submit');
    if (submit) return sendToSheet(submit);

    if (event.target.closest('.tool-reset')) {
      if (issued.length && !window.confirm(`입력값과 발번 목록 ${issuedCount()}건을 모두 지울까요?`)) return;
      state = { date: '', channel: '', product: '', event: '', medias: [], type: '', noVertical: false, customTypes: state.customTypes, customMedia: state.customMedia };
      issued = [];
      save();
      render();
      return;
    }

    // 목록에 보이는 파일명만 한 줄에 하나씩. (세로형도 실제 소재 이름이라 함께 복사한다)
    if (event.target.closest('.tool-copy-all')) {
      const names = issued.map((entry) => entry.filename).join('\n');
      return copyText(names, event.target.closest('.tool-copy-all'));
    }

    if (event.target.closest('.tool-clear')) {
      if (!window.confirm(`발번 목록 ${issued.length}건을 모두 지울까요?`)) return;
      issued = [];
      save();
      render();
      return;
    }

    const remove = event.target.closest('.tool-remove');
    if (remove) {
      const id = remove.closest('tr').dataset.id;
      issued = issued.filter((entry) => entry.id !== id);
      save();
      render();
    }
  });

  document.addEventListener('click', (event) => {
    if (!typeOpen) return;
    // 방금 다시 그리면서 떨어져 나온 요소는 "바깥 클릭"이 아니다
    if (!event.target.isConnected || filenameTool.contains(event.target)) return;
    typeOpen = false;
    render();
  });

  filenameTool.addEventListener('keydown', (event) => {
    if (typeOpen && event.key === 'Enter' && event.target.closest('[data-search]')) {
      event.preventDefault();
      const first = [...filenameTool.querySelectorAll('.tool-select-option[data-pick]')]
        .find((option) => option.dataset.pick && option.dataset.pick !== CUSTOM_OPTION);
      if (first) pickType(first.dataset.pick);
      return;
    }
    if (typeOpen && event.key === 'Escape') {
      typeOpen = false;
      render();
      return;
    }
    if (!modal.open) return;
    if (event.key === 'Escape') closeCustomModal();
    if (event.key === 'Enter' && event.target.closest('[data-new]')) {
      event.preventDefault();
      submitModal();
    }
  });

  // 처음 열 때도 행사명을 채워 둔다 (날짜는 오늘, 채널은 목록 첫 값이 들어가 있다)
  if (syncEvent()) save();
  // 옛 규칙(세로형 토글)으로 쌓인 목록도 지금 규칙(메타 줄만)으로 맞춘다
  delete state.vertical;
  syncVertical();
  save();
  render();
  // 화면을 열 때마다 퍼포먼스일정을 새로 받는다 (그 사이 남이 일정을 더했을 수 있다)
  new MutationObserver(() => {
    if (filenameTool.hidden || schedState === 'loading') return;
    schedState = 'idle';
    pullSchedules();
  }).observe(filenameTool, { attributes: true, attributeFilter: ['hidden'] });
  // 시트의 마지막 번호를 미리 받아 둔다 (발번을 기다리지 않게).
  // 화면을 열 때 받는다 — 페이지가 뜨자마자 받으면 다른 화면이 그 뒤에 줄을 선다.
  openViewOnce(filenameTool, pullSeq);
}


// ── 콘텐츠 일정 · [콘마] 소재 수급 일정 ─────────────────────────────────
// 노션 '[콘마] 소재 수급 일정' 페이지를 그대로 옮긴 화면이다.
//   https://cherry-geometry-59b.notion.site/39c6f442e191806c9d21f146f1e99703
// 칸 이름도 노션과 같다: 이름 · SKU · 전달 일자 · 수급 일자 · 광고 매체 · 참고사항 · 담당자
//   달력은 **전달 일자**에 놓고, 카드에는 수급 일자를 적는다 (노션 보기와 같은 규칙).
//   보기는 둘이다 — 캘린더 보기(읽기) · 표(고치기). 값은 시트 '소재수급일정' 에 있다.
// ── 카드 오른쪽 단추 메뉴 (복제 · 링크 복사 · 삭제) ────────────────
// 퍼포먼스일정 달력과 콘텐츠 일정 달력이 같은 것을 쓴다.
// 부르는 쪽은 무엇을 골랐는지만 받아 제 일을 한다.
const cardMenu = (() => {
  const box = document.createElement('div');
  box.className = 'card-menu';
  document.body.appendChild(box);
  let pick = null;                              // 고르면 부를 함수

  const close = () => { box.classList.remove('is-open'); pick = null; };

  box.addEventListener('mousedown', (event) => event.stopPropagation());
  box.addEventListener('click', (event) => {
    const item = event.target.closest('[data-menu]');
    if (!item) return;
    const run = pick;
    const key = item.dataset.menu;
    close();
    if (run) run(key);
  });
  window.addEventListener('mousedown', (event) => {
    if (box.classList.contains('is-open') && !box.contains(event.target)) close();
  });
  window.addEventListener('keydown', (event) => { if (event.key === 'Escape') close(); });
  window.addEventListener('resize', close);
  window.addEventListener('scroll', close, true);

  return (event, items, run) => {
    event.preventDefault();
    pick = run;
    box.innerHTML = items.map((one) => `<button type="button" class="card-menu-item${one.warn ? ' is-warn' : ''}"
      data-menu="${one.key}"><i data-lucide="${one.icon}"></i>${one.label}</button>`).join('');
    box.classList.add('is-open');
    // 화면 밖으로 나가지 않게 살짝 밀어 준다
    const pad = 8;
    const left = Math.max(pad, Math.min(event.clientX, window.innerWidth - box.offsetWidth - pad));
    const top = Math.max(pad, Math.min(event.clientY, window.innerHeight - box.offsetHeight - pad));
    box.style.left = `${left}px`;
    box.style.top = `${top}px`;
    lucide.createIcons();
  };
})();

// 한 일을 짧게 알려 준다 (2초 뒤 사라진다)
const flashNote = (() => {
  const box = document.createElement('div');
  box.className = 'flash-note';
  document.body.appendChild(box);
  let timer = null;
  return (text) => {
    box.textContent = text;
    box.classList.add('is-open');
    if (timer) window.clearTimeout(timer);
    timer = window.setTimeout(() => box.classList.remove('is-open'), 2000);
  };
})();

// 클립보드. 브라우저가 막으면(예: 권한 없음) 옛 방법으로 한 번 더 해 본다.
const copyText = (text) => {
  if (navigator.clipboard?.writeText) {
    return navigator.clipboard.writeText(text).catch(() => copyOldWay(text));
  }
  return copyOldWay(text);
};
const copyOldWay = (text) => new Promise((done, fail) => {
  const box = document.createElement('textarea');
  box.value = text;
  box.setAttribute('readonly', '');
  box.style.cssText = 'position:fixed;top:-1000px;opacity:0';
  document.body.appendChild(box);
  box.select();
  const ok = document.execCommand('copy');
  box.remove();
  if (ok) done(); else fail(new Error('복사 못 함'));
});

const contentSchedule = document.querySelector('#content-schedule');
if (contentSchedule) {
  const escapeHtml = (value) => String(value ?? '').replace(/[&<>"']/g, (ch) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch]));
  const WEEKDAYS = ['일', '월', '화', '수', '목', '금', '토'];
  const pad = (n) => String(n).padStart(2, '0');
  const iso = (date) => `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
  const dayOf = (value) => new Date(`${value}T00:00:00`);
  const addDays = (date, count) => new Date(date.getFullYear(), date.getMonth(), date.getDate() + count);
  const today = iso(new Date());
  const newId = () => (window.crypto?.randomUUID ? window.crypto.randomUUID() : `s-${Date.now()}-${Math.random().toString(16).slice(2)}`);
  const listOf = (value) => (Array.isArray(value) ? value : String(value || '').split(','))
    .map((one) => String(one).trim()).filter(Boolean);

  // 노션에서 쓰던 칩 색. SKU · 담당자는 정해진 색이 있고, 나머지는 회색이다.
  const SKU_COLOR = [['MAX', 'red'], ['mini', 'brown'], ['에어드라이', 'purple'],
    ['시프트', 'green'], ['슬림', 'blue']];
  const OWNER_COLOR = [['이정민', 'blue'], ['김서영', 'purple'], ['오해영', 'orange'], ['김진빈', 'green']];
  const colorOf = (table, name) => (table.find(([mark]) => String(name).indexOf(mark) >= 0) || [, 'gray'])[1];
  const chip = (name, tone) => `<span class="sup-chip is-${tone}">${escapeHtml(name)}</span>`;

  const KEY = 'minix-supply-v1';               // 사본 (시트를 못 읽을 때 화면을 띄운다)
  const KNOWN_KEY = 'minix-supply-known';
  const knownRead = () => {
    try {
      const kept = JSON.parse(localStorage.getItem(KNOWN_KEY) || '[]');
      return Array.isArray(kept) ? kept : [];
    } catch { return []; }
  };
  const knownWrite = (ids) => { try { localStorage.setItem(KNOWN_KEY, JSON.stringify(ids)); } catch { /* 거들기다 */ } };

  const normalize = (row = {}) => ({
    id: row.id || newId(),
    icon: row.icon || '',
    name: row.name || '',
    sku: listOf(row.sku),
    hand: /^\d{4}-\d{2}-\d{2}$/.test(row.hand || '') ? row.hand : '',
    take: /^\d{4}-\d{2}-\d{2}$/.test(row.take || '') ? row.take : '',
    media: listOf(row.media),
    note: row.note || '',
    owners: listOf(row.owners),
    color: row.color || '',
  });

  let rows = [];
  try {
    const kept = JSON.parse(localStorage.getItem(KEY) || 'null');
    rows = Array.isArray(kept) ? kept.map(normalize) : [];
  } catch { rows = []; }

  let view = 'cal';                            // cal | table
  let cursor = today.slice(0, 7);
  const chosen = { sku: [], owners: [] };      // 걸러 보기 (이 브라우저에서만, 새로 열면 풀린다)
  let note = '';
  let pulled = false;
  let saveWait = null;

  const cache = () => { try { localStorage.setItem(KEY, JSON.stringify(rows)); } catch { /* 거들기다 */ } };

  const save = () => {
    cache();
    if (saveWait) window.clearTimeout(saveWait);
    note = '저장 중…';
    tell();
    saveWait = window.setTimeout(() => {
      saveWait = null;
      askSheet({ action: 'supplyPut', rows: rows, base: knownRead(), by: '' })
        .then(() => {
          knownWrite(rows.map((one) => one.id));
          note = `저장됨 ${new Date().toLocaleTimeString('ko-KR', { hour: '2-digit', minute: '2-digit' })}`;
        })
        .catch((reason) => { note = `시트에 저장 못 함 — ${reason.message} (이 브라우저에는 남아 있습니다)`; })
        .then(tell);
    }, 700);
  };

  const tell = () => {
    const box = contentSchedule.querySelector('.week-note');
    if (box) box.textContent = note;
  };

  /* SKU 는 띄어쓰기만 다른 이름이 갈려 둘로 보인다 ('더 플렌더mini' · '더플렌더mini' —
     광고소재 기획에서 가져온 줄이 붙임 이름을 쓴다). 띄어쓰기 · 대소문자를 지운 열쇠가 같으면
     **가장 많이 쓰인 이름** 하나로 맞춘다 (같으면 먼저 나온 것). 바뀐 줄이 있으면 true. */
  const skuKey = (name) => String(name || '').toLowerCase().replace(/\s+/g, '');
  const unifySku = () => {
    const tally = new Map();
    rows.forEach((row) => row.sku.forEach((name) => {
      const key = skuKey(name);
      if (!tally.has(key)) tally.set(key, new Map());
      const names = tally.get(key);
      names.set(name, (names.get(name) || 0) + 1);
    }));
    const pick = new Map();
    tally.forEach((names, key) => {
      let best = '';
      let most = -1;
      names.forEach((count, name) => { if (count > most) { best = name; most = count; } });
      pick.set(key, best);
    });
    let changed = false;
    rows.forEach((row) => {
      const next = [];
      row.sku.forEach((name) => {
        const one = pick.get(skuKey(name)) || name;
        if (one !== name) changed = true;
        if (!next.includes(one)) next.push(one);
        else changed = true;
      });
      row.sku = next;
    });
    return changed;
  };

  const pull = (mine) => askSheet({ action: 'supplyGet' })
    .then((body) => {
      const got = (body.rows || []).map(normalize);
      const first = !pulled;
      pulled = true;
      let push = false;
      if (first && !mine) {
        const known = knownRead();
        const onlyHere = rows.filter((one) => !known.includes(one.id) && !got.some((there) => there.id === one.id));
        rows = got.concat(onlyHere);
        push = onlyHere.length > 0;
      } else {
        rows = got;
      }
      if (unifySku()) push = true;    // 갈려 있던 SKU 이름을 하나로 맞췄으면 시트에도 올린다
      cache();
      knownWrite(got.map((one) => one.id));
      if (!push) note = rows.length ? '' : '시트에 일정이 없습니다';
      render();
      if (push) save();
    })
    .catch((reason) => {
      note = `시트에서 못 읽었습니다 — ${reason.message} (이 브라우저 값만 보입니다)`;
      render();
    });

  // ── 걸러 보기 (SKU · 담당자) ──────────────────────────────────
  // 퍼포먼스일정 필터와 같은 조작이다 — 칩을 누르면 켜지고, 여러 개는 '또는' 으로 걸린다.
  // 고를 거리는 지금 담긴 줄에서 뽑는다 (많이 나온 것이 앞).
  const FACETS = [
    { key: 'sku', label: 'SKU', icon: 'tag', colors: SKU_COLOR },
    { key: 'owners', label: '담당자', icon: 'users', colors: OWNER_COLOR },
  ];

  const facetOptions = (key) => {
    const tally = new Map();
    rows.forEach((row) => (row[key] || []).forEach((name) => tally.set(name, (tally.get(name) || 0) + 1)));
    return [...tally.entries()]
      .sort((a, b) => (b[1] - a[1]) || a[0].localeCompare(b[0], 'ko'))
      .map(([name]) => name);
  };

  const anyFilter = () => FACETS.some((facet) => chosen[facet.key].length > 0);
  const visibleRows = () => (anyFilter()
    ? rows.filter((row) => FACETS.every((facet) => !chosen[facet.key].length
      || (row[facet.key] || []).some((name) => chosen[facet.key].includes(name))))
    : rows);

  const filters = () => {
    const lines = FACETS.map((facet) => {
      const options = facetOptions(facet.key);
      if (!options.length) return '';
      return `<div class="filter-row${chosen[facet.key].length ? ' is-active' : ''}">
        <span class="filter-label"><i data-lucide="${facet.icon}"></i>${escapeHtml(facet.label)}</span>
        <span class="filter-options">${options.map((name) => {
    const on = chosen[facet.key].includes(name);
    return `<button type="button" class="filter-chip sup-chip is-${colorOf(facet.colors, name)}${on ? ' is-on' : ''}"
            data-facet="${facet.key}" data-value="${escapeHtml(name)}" aria-pressed="${on}">${escapeHtml(name)}</button>`;
  }).join('')}</span>
      </div>`;
    }).join('');
    if (!lines) return '';
    return `<div class="sup-filters">${lines}
      ${anyFilter() ? `<div class="filter-summary">
        <button type="button" class="filter-clear">전체 보기</button>
        <span class="filter-count">${visibleRows().length}개 / ${rows.length}개</span>
      </div>` : ''}</div>`;
  };

  // ── 달력 ──────────────────────────────────────────────────────
  const dayText = (value) => (value
    ? `${Number(value.slice(0, 4))}년 ${Number(value.slice(5, 7))}월 ${Number(value.slice(8, 10))}일`
    : '');

  // 카드 하나가 덮는 기간. 전달 일자와 수급 일자 사이를 덮는다.
  // 어느 쪽이 앞인지는 줄마다 다르다 (사후 소재는 수급이 먼저다) — 그래서 이른 쪽 · 늦은 쪽으로 잡는다.
  const spanOf = (row) => {
    const both = [row.hand, row.take].filter(Boolean).sort();
    if (!both.length) return null;
    const from = both[0];
    const to = both[both.length - 1];
    // 두 날짜가 같은 날이면 왼쪽 끝은 전달, 오른쪽 끝은 수급을 잡는다 (표 칸 차례와 같게)
    if (from === to && row.hand && row.take) return { from: from, to: to, firstKey: 'hand', lastKey: 'take' };
    return { from: from, to: to, firstKey: row.hand === from ? 'hand' : 'take',
      lastKey: row.hand === to ? 'hand' : 'take' };
  };

  const KEY_NAME = { hand: '전달', take: '수급' };
  const shortDay = (value) => `${Number(value.slice(5, 7))}/${Number(value.slice(8, 10))}`;
  // 막대가 덮는 기간을 그대로 적는다 (이른 쪽 → 늦은 쪽). 같은 날이면 한 번만 적는다.
  const spanText = (row, span) => (span.from === span.to
    ? `${row.hand && row.take ? '전달·수급' : KEY_NAME[span.firstKey]} ${dayText(span.from)}`
    : `${KEY_NAME[span.firstKey]} ${shortDay(span.from)} → ${KEY_NAME[span.lastKey]} ${shortDay(span.to)}`);

  const cardHtml = (row, seg) => `<button type="button" class="sup-card${row.color === '주황' ? ' is-warm' : ''}${seg.opens ? ' is-start' : ''}${seg.closes ? ' is-end' : ''}"
    style="grid-column:${seg.start + 1}/span ${seg.end - seg.start + 1};grid-row:${seg.lane + 2}" data-open="${escapeHtml(row.id)}">
    <span class="sup-card-name">${row.icon ? `<em class="sup-icon">${escapeHtml(row.icon)}</em>` : ''}${escapeHtml(row.name) || '제목 없음'}</span>
    ${row.sku.length ? `<span class="sup-line">${row.sku.map((one) => chip(one, colorOf(SKU_COLOR, one))).join('')}</span>` : ''}
    <span class="sup-date">${escapeHtml(spanText(row, seg.span))}</span>
    ${row.note ? `<span class="sup-note">${escapeHtml(row.note)}</span>` : ''}
    ${row.owners.length ? `<span class="sup-line">${row.owners.map((one) => chip(one, colorOf(OWNER_COLOR, one))).join('')}</span>` : ''}
    ${seg.opens ? '<span class="cal-grab cal-grab-start" data-grab="start" title="시작일을 끌어 늘립니다"></span>' : ''}
    ${seg.closes ? '<span class="cal-grab cal-grab-end" data-grab="end" title="종료일을 끌어 늘립니다"></span>' : ''}
  </button>`;

  // 한 주 안에서 겹치지 않게 줄(lane)을 나눠 막대를 놓는다. (퍼포먼스일정 달력과 같은 방법)
  const weekSegments = (weekStart) => {
    const weekEnd = addDays(weekStart, 6);
    const segments = visibleRows()
      .map((row) => ({ row: row, span: spanOf(row) }))
      .filter((one) => one.span)
      .map((one) => ({ row: one.row, span: one.span, from: dayOf(one.span.from), to: dayOf(one.span.to) }))
      .filter((one) => one.to >= weekStart && one.from <= weekEnd)
      .map((one) => ({
        row: one.row,
        span: one.span,
        start: Math.max(0, Math.round((one.from - weekStart) / 86400000)),
        end: Math.min(6, Math.round((one.to - weekStart) / 86400000)),
        opens: one.from >= weekStart,
        closes: one.to <= weekEnd,
      }))
      .sort((a, b) => (a.start - b.start) || ((b.end - b.start) - (a.end - a.start)));

    const lanes = [];
    segments.forEach((seg) => {
      let lane = lanes.findIndex((taken) => taken <= seg.start);
      if (lane < 0) { lanes.push(0); lane = lanes.length - 1; }
      lanes[lane] = seg.end + 1;
      seg.lane = lane;
    });
    return segments;
  };

  const calendar = () => {
    const [year, month] = cursor.split('-').map(Number);
    const first = new Date(year, month - 1, 1);
    const gridStart = addDays(first, -first.getDay());
    const last = new Date(year, month, 0);
    const weekCount = Math.ceil((last.getDate() + first.getDay()) / 7);

    const weeks = [];
    for (let w = 0; w < weekCount; w += 1) {
      const weekStart = addDays(gridStart, w * 7);
      const cells = [];
      const heads = [];
      for (let d = 0; d < 7; d += 1) {
        const date = addDays(weekStart, d);
        const value = iso(date);
        const outside = date.getMonth() !== month - 1;
        const weekend = d === 0 || d === 6;
        const label = date.getDate() === 1 ? `${date.getMonth() + 1}월 1일` : String(date.getDate());
        cells.push(`<div class="cal-cell${outside ? ' is-out' : ''}${weekend ? ' is-weekend' : ''}" data-day="${value}"></div>`);
        heads.push(`<span class="cal-head-cell" data-day="${value}" style="grid-column:${d + 1};grid-row:1">
          <button type="button" class="cal-add" data-day="${value}" aria-label="일정 추가"><i data-lucide="plus"></i></button>
          <span class="cal-num${outside ? ' is-out' : ''}${value === today ? ' is-today' : ''}">${escapeHtml(label)}</span>
        </span>`);
      }
      // 끌고 있는 동안에는 붙잡아 둔 높이를 그대로 쓴다 (칸이 위아래로 밀리지 않게)
      const held = frozen && frozen[iso(weekStart)];
      weeks.push(`<div class="cal-week" data-start="${iso(weekStart)}">
        <div class="cal-cells">${cells.join('')}</div>
        <div class="cal-content"${held ? ` style="min-height:${held}px"` : ''}>
          ${heads.join('')}
          ${weekSegments(weekStart).map((seg) => cardHtml(seg.row, seg)).join('')}
        </div>
      </div>`);
    }

    return `<div class="sup-cal-head">
        ${monthPick(false)}
        <span class="sup-nav">
          <button type="button" class="sup-arrow" data-move="-1" aria-label="지난 달"><i data-lucide="chevron-left"></i></button>
          <button type="button" class="sup-today" data-move="0">오늘</button>
          <button type="button" class="sup-arrow" data-move="1" aria-label="다음 달"><i data-lucide="chevron-right"></i></button>
        </span>
      </div>
      <div class="cal-grid">
        <div class="cal-weekdays">${WEEKDAYS.map((one) => `<span>${one}</span>`).join('')}</div>
        ${weeks.join('')}
      </div>
      <p class="sup-hint">막대는 <b>전달 일자 ~ 수급 일자</b>를 덮습니다.
        몸통을 끌면 두 날짜가 <b>함께</b> 옮겨지고, 막대 <b>끝을 잡아 끌면</b> 그 쪽 날짜만 늘어납니다.
        빈 칸을 누르면 그 날짜로 새 일정을 적습니다.</p>`;
  };

  // ── 표 ────────────────────────────────────────────────────────
  const COLUMNS = [
    ['icon', '아이콘', 'text'],
    ['name', '이름', 'text'],
    ['sku', 'SKU', 'list'],
    ['hand', '전달 일자', 'date'],
    ['take', '수급 일자', 'date'],
    ['media', '광고 매체', 'list'],
    ['note', '참고사항', 'text'],
    ['owners', '담당자', 'list'],
  ];

  /* 달 고르개 — 퍼포먼스일정처럼 년 · 월을 골라 바로 건너뛴다 (◀ 오늘 ▶ 은 그대로 둔다).
     표에서는 '전체' 도 고를 수 있다 — 표는 고치는 자리라 달을 넘나들며 볼 일이 있다. */
  let tableAll = false;
  const yearOptions = () => {
    const years = rows.flatMap((row) => [row.hand, row.take]).filter(Boolean).map((day) => Number(day.slice(0, 4)));
    years.push(Number(today.slice(0, 4)), Number(cursor.slice(0, 4)));
    const list = [];
    for (let year = Math.min(...years) - 1; year <= Math.max(...years) + 1; year += 1) list.push(year);
    return list;
  };
  const monthPick = (allowAll) => `<span class="cal-pick">
      <select class="cal-year" data-jump="year" aria-label="년도">
        ${yearOptions().map((value) => `<option value="${value}"${String(value) === cursor.slice(0, 4) ? ' selected' : ''}>${value}년</option>`).join('')}
      </select>
      <select class="cal-month" data-jump="month" aria-label="월">
        ${allowAll ? `<option value=""${tableAll ? ' selected' : ''}>전체</option>` : ''}
        ${Array.from({ length: 12 }, (unused, i) => i + 1).map((value) => `<option value="${value}"${!(allowAll && tableAll) && value === Number(cursor.slice(5, 7)) ? ' selected' : ''}>${value}월</option>`).join('')}
      </select>
    </span>`;

  // 표에 보일 줄 — 전달 일자 · 수급 일자 중 하나라도 그 달이면 보인다 (날짜가 없는 줄도 놓치지 않게 보인다)
  const tableRows = () => (tableAll ? visibleRows() : visibleRows().filter((row) => {
    const days = [row.hand, row.take].filter(Boolean);
    return !days.length || days.some((day) => day.slice(0, 7) === cursor);
  }));

  const table = () => `<div class="sup-cal-head">
      ${monthPick(true)}
      <span class="sup-nav">
        <button type="button" class="sup-arrow" data-move="-1" aria-label="지난 달"><i data-lucide="chevron-left"></i></button>
        <button type="button" class="sup-today" data-move="0">오늘</button>
        <button type="button" class="sup-arrow" data-move="1" aria-label="다음 달"><i data-lucide="chevron-right"></i></button>
      </span>
      <small>${tableRows().length}개${tableAll ? '' : ' · 날짜가 비어 있는 줄도 함께 보입니다'}</small>
    </div>
    <div class="tool-table-wrap">
      <table class="tool-table sup-table">
        <thead><tr>${COLUMNS.map(([, label]) => `<th>${label}</th>`).join('')}<th>색</th><th></th></tr></thead>
        <tbody>${tableRows().map((row) => `<tr data-id="${escapeHtml(row.id)}">
          ${COLUMNS.map(([key, , kind]) => `<td>${kind === 'date'
            ? `<input type="date" data-cell="${key}" value="${escapeHtml(row[key])}">`
            : `<input type="text" data-cell="${key}" value="${escapeHtml(kind === 'list' ? row[key].join(', ') : row[key])}"${kind === 'list' ? ' placeholder="쉼표로 여러 개"' : ''}>`}</td>`).join('')}
          <td><select data-cell="color"><option value=""${row.color ? '' : ' selected'}>기본</option><option value="주황"${row.color === '주황' ? ' selected' : ''}>주황</option></select></td>
          <td><button type="button" class="tool-row-drop" data-drop="${escapeHtml(row.id)}" title="줄 지우기"><i data-lucide="trash-2"></i></button></td>
        </tr>`).join('')}</tbody>
      </table>
    </div>
    <div class="sup-table-foot">
      <button type="button" class="tool-add" data-add="row"><i data-lucide="plus"></i>새 일정</button>
      <small>달력은 <b>전달 일자</b>에 놓입니다. 카드에는 수급 일자가 적힙니다.</small>
    </div>`;

  const render = () => {
    contentSchedule.innerHTML = `
      <div class="sup-page">
        <div class="sup-title"><span class="sup-title-icon">⏰</span><h1>[콘마] 소재 수급 일정</h1></div>
        <p class="sup-sub">T&amp;D 검수 링크</p>
        <p class="sup-link"><i data-lucide="link"></i><a href="https://ad-creative-checker.onrender.com/" target="_blank" rel="noopener">Ad Review</a></p>

        <div class="sup-db-head">
          <h2>행사 광고 일정</h2>
          <span class="week-note">${escapeHtml(note)}</span>
          <button type="button" class="week-pull" title="시트에서 다시 불러옵니다"><i data-lucide="refresh-cw"></i>새로고침</button>
          <button type="button" class="week-pull" data-import="creative"
            title="광고소재 기획 카드의 전달희망일정을 수급 일자로 넣습니다 (이미 넣은 카드는 수급 일자만 맞춥니다)"><i data-lucide="download"></i>광고소재 기획에서 가져오기</button>
        </div>
        <div class="sup-tabs">
          <button type="button" class="sup-tab${view === 'cal' ? ' is-on' : ''}" data-view="cal"><i data-lucide="calendar"></i>캘린더 보기</button>
          <button type="button" class="sup-tab${view === 'table' ? ' is-on' : ''}" data-view="table"><i data-lucide="table"></i>표</button>
        </div>
        ${filters()}
        ${view === 'cal' ? calendar() : table()}
      </div>`;
    lucide.createIcons();
  };

  /* ── 광고소재 기획 → 콘텐츠 일정 ──────────────────────────────────
     기획 카드의 **전달희망일정**(콘텐츠팀이 소재를 넘겨줄 날 = 우리가 받는 날)을 **수급 일자**로 넣는다.
     카드 하나가 일정 한 줄이다. 줄 번호를 'cr-카드ID' 로 두어, 다시 눌러도 겹치지 않고
     이미 넣은 줄은 **수급 일자만** 카드에 맞춘다 — 이 화면에서 고친 전달 일자 · 참고사항 · 색은 그대로 둔다.
     카드에 날짜가 없으면 매체별 전달희망일정 중 가장 이른 날을 쓰고, 그것도 없으면 건너뛴다.
     참고사항에는 아무것도 적지 않는다 (카드 밑에 빨간 글씨로 길게 붙어 보기 어려웠다). */
  const CREATIVE_PREFIX = 'cr-';
  const isDay = (value) => /^\d{4}-\d{2}-\d{2}$/.test(String(value || ''));

  const fromCard = (card) => {
    const dues = Object.entries(card.mediaDue || {}).filter(([, day]) => isDay(day));
    const main = card.dueDate && isDay(card.dueDate.start) ? card.dueDate.start : '';
    const take = main || dues.map(([, day]) => day).sort()[0] || '';
    if (!take) return null;
    // 참고사항은 비워 둔다 — 콘텐츠팀이 적는 칸이다 (예전에는 '광고소재 기획 · 행사명 · 매체별 수급' 을 적었다)
    return {
      id: CREATIVE_PREFIX + card.id,
      name: String(card.name || card.event || '(이름 없음)'),
      sku: listOf(card.sku), media: listOf(card.media), owners: listOf(card.owners),
      take,
    };
  };
  // 예전에 가져오며 저절로 적어 둔 참고사항인가 (사람이 적은 것은 이렇게 시작하지 않는다)
  const autoNote = (row) => row.id.indexOf(CREATIVE_PREFIX) === 0 && /^광고소재 기획( · |$)/.test(row.note || '');

  /* quiet = 화면을 열 때 저절로 도는 것. 바뀐 게 없으면 아무 말도 하지 않는다.
     (버튼을 누른 때는 늘 몇 개를 넣었는지 알려 준다) */
  let importing = false;
  const importCreative = (quiet) => {
    if (importing) return Promise.resolve();
    importing = true;
    if (!quiet) {
      note = '광고소재 기획 카드를 읽는 중…';
      tell();
    }
    return askSheet({ action: 'weeksGet' })
      .then((body) => {
        let made = 0;
        let moved = 0;
        let skipped = 0;
        (body.weeks || []).forEach((week) => (week.rows || []).forEach((card) => {
          if (!card || !card.id) return;
          const one = fromCard(card);
          if (!one) { skipped += 1; return; }
          const have = rows.find((row) => row.id === one.id);
          if (!have) {
            rows.push(normalize({ ...one, hand: '', icon: '', color: '', note: '' }));
            made += 1;
            return;
          }
          if (have.take !== one.take) { have.take = one.take; moved += 1; }
          // 비어 있는 칸만 채운다 (이 화면에서 적은 값은 덮지 않는다)
          if (!have.name) have.name = one.name;
          ['sku', 'media', 'owners'].forEach((key) => { if (!have[key].length) have[key] = one[key]; });
        }));
        // 예전에 저절로 적어 둔 참고사항을 지운다
        let cleared = 0;
        rows.forEach((row) => { if (autoNote(row)) { row.note = ''; cleared += 1; } });
        const said = `광고소재 기획에서 새로 ${made}개 · 수급 일자 바뀐 ${moved}개`
          + (skipped ? ` · 전달희망일정이 없어 건너뛴 카드 ${skipped}개` : '');
        const unified = unifySku();    // 가져온 줄의 SKU 이름도 있던 이름에 맞춘다
        if (made || moved || unified || cleared) save();     // 저장이 끝나면 알림 줄은 '저장됨' 으로 바뀐다
        if (quiet && !made && !moved) { if (unified || cleared) render(); return; }
        note = said;
        render();
        flashNote(said);
      })
      .catch((reason) => {
        if (quiet) return;             // 저절로 도는 것은 못 읽어도 화면을 어지럽히지 않는다
        note = `광고소재 기획을 못 읽었습니다 — ${reason.message}`;
        tell();
      })
      .then(() => { importing = false; });
  };

  // ── 손대기 ────────────────────────────────────────────────────
  contentSchedule.addEventListener('click', (event) => {
    if (event.target.closest('[data-import="creative"]')) return importCreative();
    if (event.target.closest('.week-pull')) { note = '시트에서 불러오는 중…'; render(); pull(true); return; }

    const tab = event.target.closest('[data-view]');
    if (tab) { view = tab.dataset.view; render(); return; }

    const facet = event.target.closest('[data-facet]');
    if (facet) {
      const key = facet.dataset.facet;
      const value = facet.dataset.value;
      chosen[key] = chosen[key].includes(value)
        ? chosen[key].filter((one) => one !== value)
        : [...chosen[key], value];
      render();
      return;
    }
    if (event.target.closest('.filter-clear')) {
      FACETS.forEach((one) => { chosen[one.key] = []; });
      render();
      return;
    }

    const move = event.target.closest('[data-move]');
    if (move) {
      const step = Number(move.dataset.move);
      tableAll = false;              // 달을 넘기면 '전체' 에서 그 달 보기로 돌아온다
      if (!step) cursor = today.slice(0, 7);
      else {
        const [year, month] = cursor.split('-').map(Number);
        const at = new Date(year, month - 1 + step, 1);
        cursor = `${at.getFullYear()}-${pad(at.getMonth() + 1)}`;
      }
      render();
      return;
    }

    if (event.target.closest('[data-add]')) return addRow(today);

    const drop = event.target.closest('[data-drop]');
    if (drop) {
      rows = rows.filter((row) => row.id !== drop.dataset.drop);
      save();
      render();
      return;
    }

    // 달력에서 카드를 누르면 옆칸에서 바로 고친다. 빈 칸을 누르면 그 날짜로 새로 적는다.
    const open = event.target.closest('[data-open]');
    if (open) return dragged ? undefined : openPeek(open.dataset.open);
    const plus = event.target.closest('.cal-add');
    if (plus) return addRow(plus.dataset.day);
    const cell = event.target.closest('.cal-cell') || event.target.closest('.cal-head-cell');
    if (cell) return addRow(cell.dataset.day);
  });

  // 표에서 고친 값을 담는다. 글자 칸은 input, 날짜 · 색은 change 로 온다.
  const takeCell = (target) => {
    const cell = target.closest('[data-cell]');
    const line = target.closest('tr[data-id]');
    if (!cell || !line) return false;
    const row = rows.find((one) => one.id === line.dataset.id);
    if (!row) return false;
    const key = cell.dataset.cell;
    const kind = (COLUMNS.find(([name]) => name === key) || [, , 'text'])[2];
    row[key] = kind === 'list' ? listOf(cell.value) : cell.value;
    save();
    return true;
  };

  contentSchedule.addEventListener('input', (event) => {
    if (event.target.type === 'date') return;    // 날짜는 change 에서 받는다
    takeCell(event.target);
  });
  contentSchedule.addEventListener('change', (event) => {
    const jump = event.target.closest('[data-jump]');
    if (jump) {
      if (jump.dataset.jump === 'month' && !jump.value) { tableAll = true; render(); return; }
      tableAll = false;
      const year = jump.dataset.jump === 'year' ? jump.value : cursor.slice(0, 4);
      const month = jump.dataset.jump === 'month' ? jump.value : cursor.slice(5, 7);
      cursor = `${year}-${pad(Number(month))}`;
      render();
      return;
    }
    if (takeCell(event.target) && event.target.dataset.cell === 'color') render();
  });

  // ── 옆칸 · 일정 적기 ──────────────────────────────────────────
  // 달력 빈 칸을 누르면 그 날짜로 줄을 하나 만들고 여기서 바로 적는다.
  // 아무것도 적지 않고 닫으면 만들었던 줄을 되돌린다 (빈 줄이 쌓이지 않게).
  const peek = document.createElement('div');
  peek.className = 'peek sup-peek';            // 퍼포먼스일정 옆칸과 구별한다
  document.body.appendChild(peek);

  let openId = null;
  let freshId = null;                          // 방금 만든 줄
  let pushed = false;                           // 그 줄을 시트로 이미 보냈는가

  const blank = (row) => !row.name.trim() && !row.icon.trim() && !row.note.trim()
    && !row.sku.length && !row.media.length && !row.owners.length;

  const FIELDS = [
    ['icon', '아이콘', 'smile', 'text'],
    ['sku', 'SKU', 'package', 'list'],
    ['hand', '전달 일자', 'calendar', 'date'],
    ['take', '수급 일자', 'calendar-check', 'date'],
    ['media', '광고 매체', 'megaphone', 'list'],
    ['owners', '담당자', 'user', 'list'],
    ['color', '색', 'palette', 'color'],
  ];

  const fieldBox = (row, field) => {
    const [key, , , kind] = field;
    if (kind === 'date') return `<span class="peek-date"><input type="date" data-edit="${key}" value="${escapeHtml(row[key])}"></span>`;
    if (kind === 'color') {
      return `<span class="peek-date"><select data-edit="color">
        <option value=""${row.color ? '' : ' selected'}>기본</option>
        <option value="주황"${row.color === '주황' ? ' selected' : ''}>주황</option>
      </select></span>`;
    }
    return `<input class="peek-input" data-edit="${key}" value="${escapeHtml(kind === 'list' ? row[key].join(', ') : row[key])}" placeholder="${kind === 'list' ? '쉼표로 여러 개' : '비어 있음'}">`;
  };

  const renderPeek = () => {
    const row = rows.find((one) => one.id === openId);
    if (!row) return closePeek();
    peek.innerHTML = `
      <div class="peek-backdrop"></div>
      <aside class="peek-panel" role="dialog" aria-label="일정 적기">
        <header class="peek-head">
          <button type="button" class="peek-close" aria-label="닫기"><i data-lucide="x"></i></button>
          <button type="button" class="peek-delete"><i data-lucide="trash-2"></i>삭제</button>
        </header>
        <textarea class="peek-title" rows="1" data-edit="name" placeholder="제목 없음">${escapeHtml(row.name)}</textarea>
        <div class="peek-props">
          ${FIELDS.map((field) => `<div class="peek-row">
            <span class="peek-label"><i data-lucide="${field[2]}"></i>${field[1]}</span>
            <div class="peek-value">${fieldBox(row, field)}</div>
          </div>`).join('')}
        </div>
        <textarea class="peek-body" data-edit="note" rows="4" spellcheck="false" placeholder="참고사항을 적습니다. (예: D-3 검수 필요)">${escapeHtml(row.note)}</textarea>
        <footer class="peek-footer">
          <p class="peek-warning" hidden>이름을 적어 주세요.</p>
          <button type="button" class="peek-done">다 적었습니다</button>
        </footer>
      </aside>`;
    peek.classList.add('is-open');
    lucide.createIcons();
  };

  const shutPeek = () => {
    openId = null;
    freshId = null;
    pushed = false;
    peek.innerHTML = '';
    peek.classList.remove('is-open');
  };

  const closePeek = () => {
    const row = rows.find((one) => one.id === openId);
    if (row && row.id === freshId && blank(row)) {
      rows = rows.filter((one) => one.id !== row.id);
      const send = pushed;
      shutPeek();
      if (send) save();
      render();
      return;
    }
    shutPeek();
  };

  const openPeek = (id) => {
    openId = id;
    renderPeek();
    peek.querySelector('.peek-title')?.focus();
  };

  const addRow = (day) => {
    const value = /^\d{4}-\d{2}-\d{2}$/.test(day || '') ? day : today;
    const row = normalize({ hand: value, take: value });
    // 새 줄은 SKU · 담당자가 비어 있어 걸러 보기에 걸린다. 안 보이면 놀라니 필터를 푼다.
    if (anyFilter()) FACETS.forEach((one) => { chosen[one.key] = []; });
    rows = [...rows, row];
    freshId = row.id;
    pushed = false;
    render();
    openPeek(row.id);
  };

  const takePeek = (target) => {
    const field = target.closest('[data-edit]');
    const row = rows.find((one) => one.id === openId);
    if (!field || !row) return false;
    const key = field.dataset.edit;
    const kind = (FIELDS.find((one) => one[0] === key) || [, , , 'text'])[3];
    row[key] = kind === 'list' ? listOf(field.value) : field.value;
    pushed = true;
    save();
    render();                                   // 달력·표도 같이 새로 그린다 (옆칸은 그대로 둔다)
    return true;
  };

  peek.addEventListener('input', (event) => { takePeek(event.target); });
  peek.addEventListener('change', (event) => { takePeek(event.target); });

  peek.addEventListener('click', (event) => {
    if (event.target.closest('.peek-backdrop') || event.target.closest('.peek-close')) return closePeek();
    if (event.target.closest('.peek-delete')) {
      const id = openId;
      shutPeek();
      rows = rows.filter((one) => one.id !== id);
      save();
      render();
      return;
    }
    if (event.target.closest('.peek-done')) {
      const row = rows.find((one) => one.id === openId);
      if (row && !row.name.trim()) {
        peek.querySelector('.peek-warning').hidden = false;
        peek.querySelector('.peek-title').focus();
        return;
      }
      freshId = null;                           // 적었으니 되돌리지 않는다
      closePeek();
    }
  });

  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape' && openId) closePeek();
  });

  // ── 카드 끌어 옮기기 · 늘리기 ─────────────────────────────────
  // 몸통을 끌면 전달·수급 일자가 같은 날수만큼 함께 움직인다.
  // 막대 끝을 잡아 끌면 그 쪽 날짜만 움직인다 (반대쪽 날짜를 넘지 않는다).
  let drag = null;
  let dragged = false;
  let frozen = null;                            // 끌 동안 붙잡아 둔 주 높이 (주 시작 → px)

  // 막대가 옮겨지면 그 주의 줄 수가 바뀌어 높이가 달라진다. 그러면 끌던 자리가
  // 다른 주로 읽혀 엉뚱한 날에 놓이므로, 끌기 시작할 때의 높이를 붙잡아 둔다.
  const freeze = () => {
    frozen = {};
    contentSchedule.querySelectorAll('.cal-week').forEach((week) => {
      const body = week.querySelector('.cal-content');
      if (body) frozen[week.dataset.start] = Math.round(body.getBoundingClientRect().height);
    });
  };

  const dayFromPoint = (x, y) => {
    const weeks = [...contentSchedule.querySelectorAll('.cal-week')];
    if (!weeks.length) return null;
    let week = weeks.find((one) => {
      const box = one.getBoundingClientRect();
      return y >= box.top && y <= box.bottom;
    });
    if (!week) week = y < weeks[0].getBoundingClientRect().top ? weeks[0] : weeks[weeks.length - 1];
    const box = week.getBoundingClientRect();
    const column = Math.max(0, Math.min(6, Math.floor(((x - box.left) / box.width) * 7)));
    return iso(addDays(dayOf(week.dataset.start), column));
  };

  contentSchedule.addEventListener('mousedown', (event) => {
    dragged = false;                            // 새로 누르면 앞선 끌기 표시를 지운다
    if (event.button !== 0) return;
    const card = event.target.closest('.sup-card');
    if (!card) return;
    const row = rows.find((one) => one.id === card.dataset.open);
    const span = row && spanOf(row);
    if (!span) return;
    const handle = event.target.closest('.cal-grab');
    drag = { id: row.id, mode: handle ? handle.dataset.grab : 'move',
      from: dayFromPoint(event.clientX, event.clientY),
      hand: row.hand, take: row.take, span: span };
    freeze();                                   // 끌 동안 칸이 밀리지 않게 높이를 붙잡는다
    document.body.classList.add(handle ? 'is-resizing' : 'is-dragging-card');
    event.preventDefault();
  });

  window.addEventListener('mousemove', (event) => {
    if (!drag) return;
    const row = rows.find((one) => one.id === drag.id);
    if (!row) { drag = null; return; }
    const at = dayFromPoint(event.clientX, event.clientY);
    if (!at) return;
    let hand = drag.hand;
    let take = drag.take;
    if (drag.mode === 'move') {
      // 몸통 끌기 — 두 날짜가 같은 날수만큼 함께 움직인다
      const shift = Math.round((dayOf(at) - dayOf(drag.from)) / 86400000);
      hand = drag.hand ? iso(addDays(dayOf(drag.hand), shift)) : '';
      take = drag.take ? iso(addDays(dayOf(drag.take), shift)) : '';
    } else if (drag.mode === 'start') {
      // 왼쪽 끝 — 이른 쪽 날짜만 움직인다 (늦은 쪽을 넘지 않는다)
      const value = at > drag.span.to ? drag.span.to : at;
      if (drag.span.firstKey === 'hand') hand = value; else take = value;
    } else {
      // 오른쪽 끝 — 늦은 쪽 날짜만 움직인다 (이른 쪽보다 앞서지 않는다)
      const value = at < drag.span.from ? drag.span.from : at;
      if (drag.span.lastKey === 'hand') hand = value; else take = value;
    }
    if (row.hand === hand && row.take === take) return;
    row.hand = hand;
    row.take = take;
    dragged = true;
    render();
  });

  window.addEventListener('mouseup', () => {
    document.body.classList.remove('is-dragging-card', 'is-resizing');
    if (!drag) return;
    drag = null;
    frozen = null;                              // 붙잡아 둔 높이를 풀어 준다
    if (!dragged) return;
    save();
    render();
    if (openId) renderPeek();
  });

  // ── 오른쪽 단추 메뉴 ─────────────────────────────────────────
  contentSchedule.addEventListener('contextmenu', (event) => {
    const card = event.target.closest('.sup-card');
    if (!card) return;
    const row = rows.find((one) => one.id === card.dataset.open);
    if (!row) return;
    cardMenu(event, [
      { key: 'twin', label: '복제', icon: 'copy' },
      { key: 'link', label: '링크 복사', icon: 'link' },
      { key: 'drop', label: '삭제', icon: 'trash-2', warn: true },
    ], (what) => {
      if (what === 'twin') {
        const twin = normalize({ ...row, id: '' });   // 같은 값 · 새 ID
        rows = [...rows, twin];
        save();
        render();
        flashNote('복제했습니다');
        return;
      }
      if (what === 'link') {
        copyText(`${location.origin}${location.pathname}#content-cal/${row.id}`)
          .then(() => flashNote('링크를 복사했습니다'))
          .catch(() => flashNote('복사를 못 했습니다 — 주소창의 주소를 그대로 쓰세요'));
        return;
      }
      if (openId === row.id) shutPeek();
      rows = rows.filter((one) => one.id !== row.id);
      save();
      render();
      flashNote('삭제했습니다');
    });
  });

  // 링크로 들어왔으면 (#content-cal/<ID>) 그 일정을 찾아 열어 준다
  const openLinked = () => {
    const mark = '#content-cal/';
    if (!location.hash.startsWith(mark)) return;
    const id = decodeURIComponent(location.hash.slice(mark.length));
    const row = rows.find((one) => one.id === id);
    if (!row) return;
    const day = row.hand || row.take;
    if (day) cursor = day.slice(0, 7);
    render();
    openPeek(id);
  };

  // 같은 탭에 링크를 붙여 넣으면 문서를 다시 읽지 않고 해시만 바뀐다 — 그때도 열어 준다
  window.addEventListener('hashchange', () => { if (pulled) openLinked(); });

  /* 화면을 열 때 시트는 한 번만 받아 온다. 광고소재 기획 카드는 **열 때마다** 저절로 가져온다
     (버튼을 안 눌러도 새 카드 · 바뀐 전달희망일정이 들어온다). 버튼은 지금 바로 맞추고 싶을 때 쓴다. */
  new MutationObserver(() => {
    if (contentSchedule.hidden) { closePeek(); return; }
    if (pulled) { importCreative(true); return; }
    note = '시트에서 불러오는 중…';
    render();
    pull(false).then(openLinked).then(() => importCreative(true));
  }).observe(contentSchedule, { attributes: true, attributeFilter: ['hidden'] });
  render();
  if (!contentSchedule.hidden) pull(false).then(openLinked);
}

// ── 주간미팅 작성 ──────────────────────────────────────────────────
// 미닉스 워크스페이스의 '주간 리포트(팀)' 를 이 워크스페이스 몫으로 옮긴 화면이다.
//   · 한 주 안에 파트가 여럿이고, 파트 하나는 한 사람이 적는다 (그래서 겹쳐 쓸 일이 없다)
//   · 파트 = 전체 공유 + 김진빈 · 이정민 · 김서영
//   · 시트가 원본이다 (주간미팅 탭). localStorage 는 사본 — 시트를 못 읽을 때 버틴다.
// 원본에 있는 진행상황 · 이슈 브리핑은 그쪽 세일즈 API 를 모아 만드는 것이라 여기서는 뺐다.
const weeklyWrite = document.querySelector('#weekly-write');
if (weeklyWrite) {
  const escapeHtml = (value) => String(value ?? '').replace(/[&<>"']/g, (ch) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch]));
  const pad = (n) => String(n).padStart(2, '0');
  const iso = (date) => `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
  const dayOf = (value) => new Date(`${value}T00:00:00`);
  const addDays = (date, count) => new Date(date.getFullYear(), date.getMonth(), date.getDate() + count);
  const mondayOf = (date) => addDays(date, -((date.getDay() + 6) % 7));   // 일요일도 그 주 월요일로

  const PARTS = [
    { key: 'notice', name: '전체 공유', note: '모두가 함께 볼 이야기 — 공지 · 일정 · 결정' },
    { key: 'jinbin', name: '김진빈', note: '' },
    { key: 'jungmin', name: '이정민', note: '' },
    { key: 'seoyoung', name: '김서영', note: '' },
  ];
  // 시트 줄에서 찾은 사람 (정해 둔 넷 말고 나중에 넣은 사람들). 열쇠 → 이름
  let more = {};
  // 뺀 인원. 정해 둔 넷은 줄을 지워도 이 목록에서 다시 살아나므로 따로 적어 둔다.
  // 시트의 설정 줄(주 '__roster' · 파트 'hidden')에 담아 다른 사람 화면에서도 같이 빠지게 한다.
  const ROSTER = '__roster';
  let gone = [];
  const goneWait = {};                         // 방금 뺀 사람 (늦게 온 불러오기가 되살리지 않게)
  // 이 브라우저에서 넣은 이름. 시트에 아직 안 올라갔거나 이름이 열쇠뿐일 때 이것을 쓴다.
  // (불러오기가 늦게 도착해 방금 넣은 사람을 덮어써 이름을 잃던 일을 막는다)
  let myNames = {};
  const parts = () => PARTS.concat(Object.keys(more).map((key) => ({ key: key, name: more[key] })))
    .filter((one) => gone.indexOf(one.key) < 0);
  // 뺀 사람들 (되돌리기 단추에 쓴다)
  const goneList = () => gone.map((key) => ({
    key: key,
    name: (PARTS.find((one) => one.key === key) || {}).name || myNames[key] || more[key] || key,
  }));
  const nameOf = (key) => (parts().find((one) => one.key === key) || {}).name
    || (PARTS.find((one) => one.key === key) || {}).name || myNames[key] || more[key] || key;
  const TEMPLATE = ['## 지난 주 한 일', '- ', '', '## 이번 주 할 일', '- ', '', '## 함께 볼 것 · 도움이 필요한 것', '- '].join('\n');
  const TABLE = ['| 항목 | 값 | 비고 |', '| --- | --- | --- |', '|  |  |  |', '|  |  |  |', ''].join('\n');

  const KEY = 'minix-weekly-v1';
  let book = {};                               // 주 → { 파트 → {text,status,at} }
  let week = '';                               // 지금 보는 주 (그 주 월요일)
  let part = 'notice';
  let note = '';
  let pulled = false;
  let raw = false;                           // 참이면 옛 방식(마크다운 원문 + 미리보기)으로 본다
  const waits = {};                            // 파트마다 저장 타이머

  try {
    const kept = JSON.parse(localStorage.getItem(KEY) || 'null');
    if (kept && typeof kept === 'object') {
      book = kept.book || {};
      week = kept.week || '';
      myNames = kept.names || {};
      gone = Array.isArray(kept.gone) ? kept.gone : [];
      more = Object.assign({}, myNames);
    }
  } catch { book = {}; }

  const cache = () => {
    try {
      localStorage.setItem(KEY, JSON.stringify({ book: book, week: week, names: myNames, gone: gone }));
    } catch { /* 거들기다 */ }
  };

  const weekList = () => Object.keys(book).sort().reverse();
  // 이름표는 '2026년 9월 2주차 (9/7~9/11)' 처럼 짓는다.
  // 달은 그 주 수요일이 든 달로 본다 (8/31~9/4 는 9월 1주차 — 주간소재요청 이름과 같은 셈).
  // 주차는 그 달 1일이 든 주의 월요일부터 몇 번째 주인가로 센다.
  const weekLabel = (key) => {
    const start = dayOf(key);
    const end = addDays(start, 4);             // 월~금
    const mid = addDays(start, 2);             // 수요일
    const first = new Date(mid.getFullYear(), mid.getMonth(), 1);
    const nth = Math.round((start - mondayOf(first)) / 604800000) + 1;
    return `${mid.getFullYear()}년 ${mid.getMonth() + 1}월 ${nth}주차`
      + ` (${start.getMonth() + 1}/${start.getDate()}~${end.getMonth() + 1}/${end.getDate()})`;
  };
  const partOf = (key) => (book[week] || {})[key] || { text: '', status: 'wip', at: '' };
  const whenText = (value) => {
    if (!value) return '';
    const at = new Date(value);
    if (Number.isNaN(at.getTime())) return '';
    return `${at.getMonth() + 1}/${at.getDate()} ${pad(at.getHours())}:${pad(at.getMinutes())}`;
  };

  const tell = () => {
    const box = weeklyWrite.querySelector('.week-note');
    if (box) box.textContent = note;
  };

  const save = (key) => {
    cache();
    if (waits[key]) window.clearTimeout(waits[key]);
    note = '저장 중…';
    tell();
    waits[key] = window.setTimeout(() => {
      delete waits[key];
      const mine = partOf(key);
      askSheet({ action: 'weeklyPut', week: week, part: key, name: nameOf(key),
        text: mine.text, status: mine.status, by: '' })
        .then(() => { note = `저장됨 ${new Date().toLocaleTimeString('ko-KR', { hour: '2-digit', minute: '2-digit' })}`; })
        .catch((reason) => { note = `시트에 저장 못 함 — ${reason.message} (이 브라우저에는 남아 있습니다)`; })
        .then(tell);
    }, 700);
  };

  // 뺀 인원 목록을 시트 설정 줄에 담는다 (다른 사람 화면에서도 같이 빠지게)
  const saveGone = () => {
    cache();
    return askSheet({ action: 'weeklyPut', week: ROSTER, part: 'hidden', name: '뺀 인원',
      text: gone.join(','), status: 'wip', by: '' })
      .catch((reason) => { note = `인원 설정을 시트에 못 담았습니다 — ${reason.message}`; tell(); });
  };

  const pull = () => askSheet({ action: 'weeklyGet' })
    .then((body) => {
      pulled = true;
      const got = {};
      const found = {};
      let hidden = null;
      (body.rows || []).forEach((row) => {
        const at = String(row.week || '').slice(0, 10);
        if (!at) return;
        if (at === ROSTER) {                    // 주가 아니라 설정 줄이다
          if (row.part === 'hidden') hidden = String(row.text || '').split(',').map((one) => one.trim()).filter(Boolean);
          return;
        }
        got[at] = got[at] || {};
        got[at][row.part] = { text: String(row.text || ''), status: row.status === 'done' ? 'done' : 'wip', at: row.at || '' };
        // 정해 둔 넷이 아니면 나중에 넣은 사람이다. 이름은 그 줄에 적혀 있다.
        if (!PARTS.some((one) => one.key === row.part)) found[row.part] = String(row.name || row.part);
      });
      // 아직 시트에 못 올린 것은 지킨다 — 저장 대기 중인 파트, 시트에 아직 없는 파트.
      // (불러오기가 늦게 도착해 방금 적은 글 · 방금 넣은 사람을 지우던 일을 막는다)
      Object.keys(book).forEach((one) => {
        Object.keys(book[one] || {}).forEach((key) => {
          const there = (got[one] || {})[key];
          if (there && !waits[key]) return;
          got[one] = got[one] || {};
          got[one][key] = book[one][key];
        });
      });
      book = got;

      // 이름은 시트 값을 쓰되, 비었거나 열쇠뿐이면 이 브라우저에 적어 둔 이름을 쓴다
      const named = Object.assign({}, found);
      Object.keys(myNames).forEach((key) => {
        if (!named[key] || named[key] === key) named[key] = myNames[key];
      });
      more = named;
      // 뺀 인원은 시트 값을 따른다. 단, 지금 이 브라우저에서 막 뺀 사람은 지킨다 (늦게 온 답이 되살리지 않게)
      if (hidden) gone = [...new Set(hidden.concat(gone.filter((key) => goneWait[key])))];
      if (!parts().some((one) => one.key === part)) part = (parts()[0] || PARTS[0]).key;
      if (!book[week]) week = weekList()[0] || '';
      cache();
      note = weekList().length ? '' : '아직 적은 주가 없습니다 — [+ 이번 주] 를 눌러 시작하세요';
      render();
    })
    .catch((reason) => {
      note = `시트에서 못 읽었습니다 — ${reason.message} (이 브라우저 값만 보입니다)`;
      render();
    });

  // ── 글 모양 (마크다운 조금) ───────────────────────────────────
  // ## 제목 · - 불릿 · - [ ] 체크 · **굵게** 만 본다. 원본 리포트도 이 정도만 쓴다.
  const marks = (text) => escapeHtml(text).replace(/\*\*(.+?)\*\*/g, '<b>$1</b>');
  // ── 붙인 그림을 화면 안에서 그리기 ────────────────────────────
  // 드라이브 주소를 <img> 에 그대로 걸면, 보는 사람이 회사 구글 계정으로 로그인돼 있어야 하고
  // 계정을 여러 개 쓰면 엉뚱한 계정으로 물어 깨진 그림이 된다.
  // 그래서 시트 쪽 길(imageGet)로 바이트를 받아 data: 로 그린다. 이 브라우저에서 한 번만 받는다.
  const shots = new Map();                      // 그림 번호 → data: 주소
  const shotWait = new Set();                   // 지금 받고 있는 것

  const driveId = (link) => {
    const found = /[?&]id=([\w-]{20,})/.exec(link) || /\/d\/([\w-]{20,})/.exec(link);
    return found ? found[1] : '';
  };

  const fillShots = () => {
    weeklyWrite.querySelectorAll('img[data-shot]:not([src])').forEach((box) => {
      const id = box.dataset.shot;
      const kept = shots.get(id);
      if (kept) { box.src = kept; return; }
      if (shotWait.has(id)) return;
      shotWait.add(id);
      askSheet({ action: 'imageGet', id: id })
        .then((body) => {
          shots.set(id, `data:${body.mime};base64,${body.data}`);
          weeklyWrite.querySelectorAll(`img[data-shot="${id}"]`).forEach((each) => {
            each.src = shots.get(id);
          });
        })
        .catch((reason) => {
          note = `그림을 못 읽었습니다 — ${reason.message}`;
          tell();
        })
        .then(() => shotWait.delete(id));
    });
  };

  // 표 — | 로 나눈 줄. 둘째 줄이 |---|---| 면 첫 줄을 머리글로 본다.
  const cells = (line) => line.replace(/^\||\|$/g, '').split('|').map((one) => one.trim());
  const isRule = (line) => /^\|?\s*:?-{2,}:?\s*(\|\s*:?-{2,}:?\s*)*\|?$/.test(line.trim());

  // edit=true 면 편집 칸에 쓸 모양으로 그린다.
  //   그림 = 손댈 수 없는 덩어리(contenteditable=false) — 글자 치다 깨지지 않게
  //   체크칸 = 진짜 네모칸(input) — 눌러서 끄고 켠다
  const draw = (text, edit) => {
    const lines = String(text || '').split(/\r?\n/);
    const out = [];
    let open = false;
    const shut = () => { if (open) { out.push('</ul>'); open = false; } };
    const start = () => { if (!open) { out.push('<ul>'); open = true; } };
    for (let at = 0; at < lines.length; at += 1) {
      const one = lines[at].trim();

      // 표 — 이어지는 | 줄을 한 덩어리로 묶는다
      if (one.length > 1 && one.charAt(0) === '|') {
        shut();
        const block = [];
        while (at < lines.length && lines[at].trim().charAt(0) === '|') { block.push(lines[at].trim()); at += 1; }
        at -= 1;
        const head = block.length > 1 && isRule(block[1]) ? cells(block[0]) : null;
        const body = block.filter((line, i) => !(i === 0 && head) && !isRule(line)).map(cells);
        out.push(`<div class="wk-table-wrap"><table class="wk-table">`
          + (head ? `<thead><tr>${head.map((one2) => `<th>${marks(one2)}</th>`).join('')}</tr></thead>` : '')
          + `<tbody>${body.map((row) => `<tr>${row.map((one2) => `<td>${marks(one2)}</td>`).join('')}</tr>`).join('')}</tbody>`
          + `</table></div>`);
        continue;
      }

      // 그림 — ![적을 말](주소). 주소가 비어 있으면 아직 올리는 중이다.
      const shot = /^!\[([^\]]*)\]\(([^)]*)\)$/.exec(one);
      if (shot) {
        shut();
        const link = shot[2].trim();
        if (!/^https?:\/\//.test(link)) {
          out.push(`<p class="wk-wait">${escapeHtml(shot[1] || '그림')}</p>`);
          continue;
        }
        // 드라이브 그림이면 바이트를 받아 화면에서 그린다 (보는 사람의 구글 로그인에 매달리지 않게).
        const id = driveId(link);
        const kept = id ? shots.get(id) : null;
        const tag = `<img${id ? ` data-shot="${escapeHtml(id)}"` : ''}`
          + `${kept || !id ? ` src="${escapeHtml(kept || link)}"` : ''}`
          + ` alt="${escapeHtml(shot[1])}" loading="lazy">`;
        out.push(edit
          ? `<figure class="wk-pic" contenteditable="false" data-url="${escapeHtml(link)}">${tag}`
            + `<button type="button" class="wk-pic-out" data-pic-out="1" title="이 그림을 뺍니다">×</button></figure>`
          : `<a class="wk-shot" href="${escapeHtml(link)}" target="_blank" rel="noopener">${tag}</a>`);
        continue;
      }
      // 제목 — # · ## · ### 모두 받는다 (보여 주는 크기는 같다)
      const title = /^(#{1,6})\s+(.*)$/.exec(one);
      if (title) { shut(); out.push(`<h4>${marks(title[2].trim())}</h4>`); continue; }
      // 체크칸 — '- [ ]' · '- [x]' · 사이 빈칸이 없는 '- []' 도 받는다
      const box = /^[-*]\s*\[([ xX]?)\]\s*(.*)$/.exec(one);
      if (box) {
        start();
        const on = /[xX]/.test(box[1]);
        out.push(edit
          ? `<li class="wk-box${on ? ' is-on' : ''}"><input type="checkbox" contenteditable="false"${on ? ' checked' : ''}><span>${marks(box[2])}</span></li>`
          : `<li class="wk-box${on ? ' is-on' : ''}">${marks(box[2])}</li>`);
        continue;
      }
      // 목록 — 뒤에 글이 없어도(서식이 넣어 주는 '- ' 한 줄) 빈 목록으로 둔다.
      // 전에는 이 줄이 글자 '-' 로 보였다.
      const dot = /^[-*](?:\s+(.*))?$/.exec(one);
      if (dot) { start(); out.push(`<li>${marks((dot[1] || '').trim())}</li>`); continue; }
      // 빈 줄 — 편집 칸에서는 빈 덩어리로 남겨 둔다 (담을 때 빈 줄이 그대로 지켜지게)
      if (!one) { shut(); if (edit) out.push('<p><br></p>'); continue; }
      shut();
      out.push(`<p>${marks(one)}</p>`);
    }
    shut();
    const body = out.join('');
    if (body) return body;
    return edit ? '<p><br></p>' : '<p class="wk-empty">아직 아무것도 적히지 않았습니다.</p>';
  };

  // ── 적은 것을 다시 마크다운으로 (시트에 담는 형식은 그대로 둔다) ──
  const inline = (node) => {
    let out = '';
    node.childNodes.forEach((each) => {
      if (each.nodeType === 3) { out += each.nodeValue; return; }
      if (each.nodeName === 'BR') { out += '\n'; return; }
      if (each.nodeName === 'INPUT') return;                 // 체크칸은 앞에서 따로 적는다
      const inner = inline(each);
      out += (each.nodeName === 'B' || each.nodeName === 'STRONG') && inner.trim()
        ? `**${inner}**` : inner;
    });
    return out;
  };

  const cellsOf = (row) => [...row.children].map((one) => inline(one).replace(/\s+/g, ' ').trim());

  const mdFrom = (root) => {
    const out = [];
    [...root.children].forEach((node) => {
      const name = node.nodeName;
      if (name === 'FIGURE') {
        const link = node.dataset.url || '';
        if (link) out.push(`![그림](${link})`);
        return;
      }
      if (/^H[1-6]$/.test(name)) { out.push(`## ${inline(node).trim()}`); return; }
      if (name === 'UL' || name === 'OL') {
        [...node.children].forEach((item) => {
          const tick = item.querySelector('input[type="checkbox"]');
          const text = inline(item).trim();
          out.push(tick ? `- [${tick.checked ? 'x' : ' '}] ${text}` : `- ${text}`);
        });
        return;
      }
      const table = node.nodeName === 'TABLE' ? node : node.querySelector('table');
      if (table) {
        const head = [...table.querySelectorAll('thead tr')];
        const body = [...table.querySelectorAll('tbody tr')];
        if (head.length) {
          const names = cellsOf(head[0]);
          out.push(`| ${names.join(' | ')} |`);
          out.push(`| ${names.map(() => '---').join(' | ')} |`);
        }
        body.forEach((row) => out.push(`| ${cellsOf(row).join(' | ')} |`));
        return;
      }
      if (!node.textContent.trim()) { out.push(''); return; }   // 빈 줄은 한 줄로
      const text = inline(node).replace(/\u00a0/g, ' ');
      text.split('\n').forEach((line) => out.push(line.trim()));
    });
    // 빈 줄이 셋 이상 이어지면 둘로 줄인다 (편집하다 보면 늘어난다)
    return out.join('\n').replace(/\n{3,}/g, '\n\n').trim();
  };

  // 합본을 그대로 복사할 수 있게 글자로 만든다 (슬랙 · 노션에 붙이기)
  const asText = () => [`# 주간미팅 ${weekLabel(week)}`, ''].concat(parts().flatMap((one) => {
    const mine = partOf(one.key);
    if (!mine.text.trim()) return [];
    return [`## ${one.name}`, mine.text.trim(), ''];
  })).join('\n');

  // ── 그리기 ────────────────────────────────────────────────────
  const tree = () => `<aside class="wk-tree">
      <button type="button" class="wk-node${part === 'all' ? ' is-on' : ''}" data-part="all">
        <i data-lucide="layers"></i>합본 보기</button>
      <div class="wk-tree-label">파트</div>
      ${parts().map((one) => {
    const mine = partOf(one.key);
    const done = mine.status === 'done';
    return `<button type="button" class="wk-node${part === one.key ? ' is-on' : ''}" data-part="${one.key}">
          <i data-lucide="${one.key === 'notice' ? 'megaphone' : 'user'}"></i>
          <span>${escapeHtml(one.name)}
            <small>${done ? '작성완료' : (mine.text.trim() ? '작성 중' : '비어 있음')}${mine.at ? ` · ${whenText(mine.at)}` : ''}</small>
          </span>
          <em class="wk-dot${done ? ' is-done' : (mine.text.trim() ? ' is-wip' : '')}"></em>
          <em class="wk-out" role="button" tabindex="0" data-out="${one.key}"
            title="이 인원을 뺍니다" aria-label="${escapeHtml(one.name)} 빼기">×</em>
        </button>`;
  }).join('')}
      <button type="button" class="wk-add-part"><i data-lucide="user-plus"></i>인원 추가</button>
      ${goneList().length ? `<div class="wk-tree-label">뺀 인원</div>
        ${goneList().map((one) => `<button type="button" class="wk-back" data-back="${one.key}"
          title="다시 넣습니다"><i data-lucide="rotate-ccw"></i>${escapeHtml(one.name)} 되돌리기</button>`).join('')}` : ''}
    </aside>`;

  const pane = () => {
    if (!parts().length) {                      // 인원을 다 뺐다
      return `<section class="wk-pane"><p class="wk-none">인원이 없습니다.
        왼쪽 <b>인원 추가</b> 나 <b>되돌리기</b> 로 한 명을 넣어 주세요.</p></section>`;
    }
    if (part === 'all') {
      return `<section class="wk-pane">
        <div class="wk-phead"><h3>합본 보기</h3>
          <span class="wk-when">${escapeHtml(weekLabel(week))}</span>
          <button type="button" class="week-pull wk-copy"><i data-lucide="copy"></i>글자로 복사</button>
        </div>
        ${parts().map((one) => `<div class="wk-roll">
          <h4 class="wk-roll-name">${escapeHtml(one.name)}
            <small>${partOf(one.key).status === 'done' ? '작성완료' : '작성 중'}</small></h4>
          <div class="wk-read">${draw(partOf(one.key).text)}</div>
        </div>`).join('')}
      </section>`;
    }
    const one = parts().find((entry) => entry.key === part) || PARTS[0];
    const mine = partOf(one.key);
    return `<section class="wk-pane">
      <div class="wk-phead"><h3>${escapeHtml(one.name)}</h3>
        <span class="wk-when">${mine.at ? `${whenText(mine.at)} 에 고침` : '아직 안 적었습니다'}</span>
        <button type="button" class="week-pull wk-status${mine.status === 'done' ? ' is-done' : ''}"
          title="${mine.status === 'done' ? '누르면 작성 중으로 되돌립니다' : '다 적었으면 눌러 주세요'}">
          <i data-lucide="${mine.status === 'done' ? 'square-check-big' : 'square'}"></i>작성완료</button>
      </div>
      ${one.note ? `<p class="wk-hint">${escapeHtml(one.note)}</p>` : ''}
      ${raw
    ? `<textarea class="wk-text" data-text="${one.key}" spellcheck="false"
        placeholder="## 지난 주 한 일&#10;- …&#10;&#10;## 이번 주 할 일&#10;- …">${escapeHtml(mine.text)}</textarea>`
    : `<div class="wk-live${mine.text.trim() ? '' : ' is-blank'}" data-live="${one.key}"
        contenteditable="true" spellcheck="false" role="textbox" aria-multiline="true"
        aria-label="${escapeHtml(one.name)} 주간 보고">${draw(mine.text, true)}</div>`}
      <div class="wk-tools">
        <button type="button" class="wk-mini" data-fill="template">서식 넣기</button>
        <button type="button" class="wk-mini" data-fill="table">표 넣기</button>
        <button type="button" class="wk-mini" data-fill="shot"><i data-lucide="image-plus"></i>그림 넣기</button>
        <input type="file" class="wk-file" accept="image/*" multiple hidden>
        <button type="button" class="wk-mini wk-raw" data-raw="1">${raw ? '적기 칸으로' : '원문 보기'}</button>
        ${raw
    ? '<small>원문(마크다운)입니다 — <b>## 제목</b> · <b>- 목록</b> · <b>- [ ] 체크칸</b> · <b>**굵게**</b></small>'
    : `<small>그냥 적으면 됩니다 — 줄 앞에 <b>## </b> 제목 · <b>- </b> 목록 · <b>- [] </b> 체크칸
          · 굵게는 <b>Ctrl+B</b> · 그림은 <b>Ctrl+V</b> · <b>끌어다 놓기</b></small>`}
      </div>
      ${raw ? `<div class="wk-read">${draw(mine.text)}</div>` : ''}
    </section>`;
  };

  const render = () => {
    const list = weekList();
    weeklyWrite.innerHTML = `
      <div class="board-header">
        <div>
          <div class="eyebrow">오퍼레이션</div>
          <h2>주간미팅 작성</h2>
        </div>
        <span class="week-note">${escapeHtml(note)}</span>
        <button type="button" class="week-pull wk-pull" title="시트에서 다시 불러옵니다"><i data-lucide="refresh-cw"></i>새로고침</button>
      </div>
      <div class="wk-top">
        <select class="wk-week" aria-label="주 고르기"${list.length ? '' : ' disabled'}>
          ${list.map((one) => `<option value="${one}"${one === week ? ' selected' : ''}>${escapeHtml(weekLabel(one))}</option>`).join('')
    || '<option>적은 주가 없습니다</option>'}
        </select>
        <button type="button" class="wk-mini" data-open="0">+ 이번 주</button>
        <button type="button" class="wk-mini" data-open="-1">+ 지난 주</button>
        ${week ? '<button type="button" class="wk-mini is-warn" data-drop="1">이 주 지우기</button>' : ''}
      </div>
      ${week ? `<div class="wk-body">${tree()}${pane()}</div>`
    : '<p class="wk-none">주를 만들면 파트별로 적을 수 있습니다. <b>+ 이번 주</b> 를 눌러 시작하세요.</p>'}`;
    lucide.createIcons();
    fillShots();
  };

  // ── 편집 칸 (적으면서 바로 꾸며지는 칸) ───────────────────────
  const liveBox = () => weeklyWrite.querySelector('.wk-live');

  // 적은 것을 마크다운으로 바꿔 담는다 (화면은 건드리지 않는다 — 한글 조합이 끊기지 않게)
  const keepLive = () => {
    const root = liveBox();
    if (!root) return;
    const mine = partOf(part);
    const value = mdFrom(root);
    book[week] = book[week] || {};
    book[week][part] = { ...mine, text: value };
    root.classList.toggle('is-blank', !value.trim());   // 빈 칸에는 안내를 띄운다
    fillShots();
    save(part);
  };

  const spot = () => {
    const sel = window.getSelection();
    return sel && sel.rangeCount ? sel.getRangeAt(0) : null;
  };

  const putCaret = (node, atEnd) => {
    const range = document.createRange();
    range.selectNodeContents(node);
    range.collapse(!atEnd);
    const sel = window.getSelection();
    sel.removeAllRanges();
    sel.addRange(range);
  };

  // 커서가 놓인 곳 (Selenium · 사람 모두 '고른 자리' 를 보는 것이 맞다 — event.target 은 칸 자체일 수 있다)
  const caretNode = (root) => {
    const range = spot();
    if (!range) return null;
    let node = range.startContainer;
    if (node.nodeType === 3) node = node.parentNode;
    return node && node.nodeType === 1 && root.contains(node) ? node : null;
  };

  // 커서가 있는 '줄' — 목록이면 그 항목, 아니면 칸 바로 밑의 덩어리
  const caretLine = (root) => {
    const node = caretNode(root);
    if (!node) return null;
    const item = node.closest('li');
    if (item && root.contains(item)) return item;
    let one = node;
    while (one && one.parentNode !== root) one = one.parentNode;
    return one && one.nodeType === 1 ? one : null;
  };

  // 줄 앞에서 커서까지의 글자 (## · - · - [] 를 알아보는 데 쓴다)
  const headText = (line) => {
    const range = spot();
    if (!range) return '';
    const cut = range.cloneRange();
    try { cut.setStart(line, 0); } catch (e) { return ''; }
    return cut.toString();
  };

  const blankLine = () => {
    const box = document.createElement('p');
    box.appendChild(document.createElement('br'));
    return box;
  };

  const boxLine = (text, on) => {
    const item = document.createElement('li');
    item.className = `wk-box${on ? ' is-on' : ''}`;
    const tick = document.createElement('input');
    tick.type = 'checkbox';
    tick.contentEditable = 'false';
    tick.checked = !!on;
    const hold = document.createElement('span');
    if (text) hold.textContent = text;
    else hold.appendChild(document.createElement('br'));
    item.appendChild(tick);
    item.appendChild(hold);
    return item;
  };

  // 목록 항목을 앞 목록에 붙이거나 새 목록을 만들어 넣는다
  const intoList = (line, item) => {
    const before = line.previousElementSibling;
    if (before && before.nodeName === 'UL') {
      before.appendChild(item);
      line.remove();
      return;
    }
    const list = document.createElement('ul');
    list.appendChild(item);
    line.replaceWith(list);
  };

  // 줄 앞의 기호를 그 자리에서 모양으로 바꾼다 (칸을 눌렀을 때)
  const reline = (root, line, head) => {
    if (line.nodeName !== 'LI' && line.parentNode !== root) return false;
    const rest = inline(line).slice(head.length).replace(/^\s+/, '');
    // 체크칸 — '- []' 도, 목록 항목 안에서 '[]' 만 쳐도 받는다.
    // ('- ' 를 치는 순간 목록이 되니, 사람이 '- [] ' 를 차례로 치면 여기로 온다)
    if (/^(?:[-*]\s*)?\[[ xX]?\]$/.test(head)) {
      const item = boxLine(rest, /[xX]/.test(head));
      if (line.nodeName === 'LI') line.replaceWith(item);
      else intoList(line, item);
      putCaret(item.querySelector('span'), !!rest);
      keepLive();
      return true;
    }
    if (line.nodeName === 'LI') return false;   // 목록 안에서 제목 · 목록 기호는 그냥 글자로 둔다
    if (/^#{1,6}$/.test(head)) {
      const title = document.createElement('h4');
      if (rest) title.textContent = rest;
      else title.appendChild(document.createElement('br'));
      line.replaceWith(title);
      putCaret(title, !!rest);
      keepLive();
      return true;
    }
    if (/^[-*]$/.test(head)) {
      const item = document.createElement('li');
      if (rest) item.textContent = rest;
      else item.appendChild(document.createElement('br'));
      intoList(line, item);
      putCaret(item, !!rest);
      keepLive();
      return true;
    }
    return false;
  };

  // 커서 자리 다음에 덩어리(그림 · 표)를 끼워 넣는다
  const putBlock = (html) => {
    const root = liveBox();
    if (!root) return [];
    const hold = document.createElement('div');
    hold.innerHTML = html;
    const kids = [...hold.childNodes];
    const line = caretLine(root);
    let anchor = line;
    while (anchor && anchor.parentNode !== root) anchor = anchor.parentNode;
    const empty = anchor && anchor.nodeName === 'P' && !anchor.textContent.trim();
    let at = anchor;
    kids.forEach((one) => {
      if (at) { root.insertBefore(one, at.nextSibling); at = one; } else { root.appendChild(one); }
    });
    if (empty) anchor.remove();
    const last = kids[kids.length - 1];
    const cell = last && last.querySelector ? last.querySelector('td, th') : null;
    if (cell) { putCaret(cell, false); } else if (last) {
      const tail = blankLine();
      root.insertBefore(tail, last.nextSibling);
      putCaret(tail, false);
    }
    keepLive();
    return kids;
  };

  weeklyWrite.addEventListener('keydown', (event) => {
    const root = event.target.closest('.wk-live');
    if (!root) return;

    if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'b') {
      event.preventDefault();
      document.execCommand('bold');
      keepLive();
      return;
    }

    if (event.key === ' ' && !event.isComposing) {
      const line = caretLine(root);
      if (line && reline(root, line, headText(line).trim())) event.preventDefault();
      return;
    }

    if (event.key === 'Tab') {                  // 표 안에서 다음 칸으로 (끝 칸이면 줄을 하나 더)
      const cell = (caretNode(root) || event.target).closest('td, th');
      if (!cell) return;
      event.preventDefault();
      const table = cell.closest('table');
      const all = [...table.querySelectorAll('th, td')];
      const next = all[all.indexOf(cell) + (event.shiftKey ? -1 : 1)];
      if (next) { putCaret(next, false); return; }
      const body = table.querySelector('tbody') || table;
      const row = document.createElement('tr');
      const wide = (table.querySelector('tr') || { children: [] }).children.length || 1;
      for (let n = 0; n < wide; n += 1) {
        const one = document.createElement('td');
        one.appendChild(document.createElement('br'));
        row.appendChild(one);
      }
      body.appendChild(row);
      putCaret(row.firstChild, false);
      keepLive();
      return;
    }

    if (event.key === 'Enter' && !event.shiftKey && !event.isComposing) {
      const line = caretLine(root);
      if (!line) return;
      const bare = !line.textContent.trim();
      if (line.nodeName === 'LI') {
        if (bare) {                             // 빈 항목에서 엔터 = 목록 빠져나오기
          const list = line.parentNode;
          event.preventDefault();
          line.remove();
          const tail = blankLine();
          root.insertBefore(tail, list.nextSibling);
          if (!list.children.length) list.remove();
          putCaret(tail, false);
          keepLive();
          return;
        }
        if (line.classList.contains('wk-box')) { // 체크칸은 체크칸으로 이어 준다
          event.preventDefault();
          const item = boxLine('', false);
          line.parentNode.insertBefore(item, line.nextSibling);
          putCaret(item.querySelector('span'), false);
          keepLive();
        }
        return;
      }
      if (/^H[1-6]$/.test(line.nodeName)) {     // 제목 다음 줄은 보통 글로
        event.preventDefault();
        const tail = blankLine();
        root.insertBefore(tail, line.nextSibling);
        putCaret(tail, false);
        keepLive();
      }
    }
  });

  // 엑셀 · 구글시트에서 복사한 칸 → | 표 줄. 표가 아니면 null.
  // 엑셀은 칸을 복사하면 그림(PNG)도 함께 실어 보낸다. 그래서 그림보다 먼저 봐야 표로 들어간다.
  // HTML 쪽을 먼저 읽는다 — 칸 안 줄바꿈 · 병합이 글자(탭) 쪽보다 덜 깨진다.
  const clipTable = (clip) => {
    if (!clip) return null;
    let rows = [];
    const html = String(clip.getData('text/html') || '');
    if (/<table/i.test(html)) {
      const page = new DOMParser().parseFromString(html, 'text/html');
      const table = page.querySelector('table');
      if (table) {
        rows = [...table.querySelectorAll('tr')].map((tr) => {
          const line = [];
          [...tr.querySelectorAll('td, th')].forEach((td) => {
            line.push(td.textContent);
            const span = Number(td.getAttribute('colspan')) || 1;
            for (let i = 1; i < span; i += 1) line.push('');
          });
          return line;
        });
      }
    }
    if (!rows.length) {
      const text = String(clip.getData('text/plain') || '').replace(/\r?\n$/, '');
      if (text.indexOf('\t') < 0) return null;
      rows = text.split(/\r?\n/).map((line) => line.split('\t'));
    }
    // 칸 안 줄바꿈은 띄어쓰기로, | 는 표를 깨므로 비슷한 글자로 바꾼다
    rows = rows.map((line) => line.map((one) => String(one || '').replace(/\s+/g, ' ').trim().replace(/\|/g, '¦')));
    while (rows.length && rows[rows.length - 1].every((one) => !one)) rows.pop();
    const wide = rows.reduce((most, line) => {
      let end = line.length;
      while (end && !line[end - 1]) end -= 1;
      return Math.max(most, end);
    }, 0);
    if (wide < 2 || !rows.length) return null;   // 한 줄 한 칸 · 한 열이면 그냥 글로 넣는다
    const fit = rows.map((line) => {
      const out = line.slice(0, wide);
      while (out.length < wide) out.push('');
      return `| ${out.map((one) => one || ' ').join(' | ')} |`;
    });
    fit.splice(1, 0, `|${' --- |'.repeat(wide)}`);   // 첫 줄을 머리글로
    return fit.join('\n');
  };

  // 표 붙여넣기 — 그림 붙여넣기보다 먼저 본다 (아래 그림 쪽은 defaultPrevented 면 건너뛴다)
  weeklyWrite.addEventListener('paste', (event) => {
    if (!event.target.closest('.wk-text, .wk-live')) return;
    const table = clipTable(event.clipboardData);
    if (!table) return;
    event.preventDefault();
    if (event.target.closest('.wk-live')) putBlock(draw(table, true));
    else putIn(table);
    flashNote('표로 넣었습니다');
  });

  // 붙여넣기는 글자만 받는다 (남의 서식이 그대로 들어와 어지러워지지 않게)
  weeklyWrite.addEventListener('paste', (event) => {
    if (event.defaultPrevented) return;
    if (!event.target.closest('.wk-live')) return;
    const clip = event.clipboardData;
    const items = [...((clip && clip.items) || [])];
    if (items.some((one) => one.kind === 'file' && String(one.type).indexOf('image/') === 0)) return;
    event.preventDefault();
    document.execCommand('insertText', false, String((clip && clip.getData('text/plain')) || ''));
    keepLive();
  });

  // ── 글칸에 끼워 넣기 ──────────────────────────────────────────
  // 커서 자리에 넣고, 화면을 통째로 다시 그리지 않는다 (커서를 잃지 않게 미리보기만 갈아 준다).
  const putIn = (piece) => {
    const box = weeklyWrite.querySelector('.wk-text');
    if (!box) return;
    const from = box.selectionStart === null ? box.value.length : box.selectionStart;
    const to = box.selectionEnd === null ? from : box.selectionEnd;
    const before = box.value.slice(0, from);
    const after = box.value.slice(to);
    // 앞뒤로 줄바꿈을 채운다. 뒤가 붙어 있으면 '![그림](…)## 공지' 처럼 한 줄이 되어
    // 그림 · 표로 안 그려진다 (글 앞쪽에 넣을 때 그랬다).
    const pad = before && !before.endsWith('\n') ? '\n' : '';
    const tail = after && !after.startsWith('\n') && !piece.endsWith('\n') ? '\n' : '';
    box.value = before + pad + piece + tail + after;
    const at = (before + pad + piece + tail).length;
    box.focus();
    box.setSelectionRange(at, at);
    keepText(box.value);
  };

  const keepText = (value) => {
    const mine = partOf(part);
    book[week] = book[week] || {};
    book[week][part] = { ...mine, text: value };
    const read = weeklyWrite.querySelector('.wk-read');
    if (read) read.innerHTML = draw(value);
    fillShots();
    save(part);
  };

  // 올리는 중 표시를 실제 주소(또는 빈 줄)로 바꿔 끼운다
  const swapMark = (mark, piece) => {
    const mine = partOf(part);
    const value = String(mine.text || '').replace(mark + '\n', piece ? piece + '\n' : '').replace(mark, piece);
    const box = weeklyWrite.querySelector('.wk-text');
    if (box) box.value = value;
    keepText(value);
  };

  // ── 그림 붙여넣기 ─────────────────────────────────────────────
  // 시트 칸에는 그림을 담을 수 없어(글자만, 한 칸 5만 자) 드라이브에 올리고 주소만 글에 남긴다.
  // 올리기 전에 긴 변 1600px 로 줄인다 — 화면 캡처는 원본이 몇 MB 라 그대로 올리면 끊긴다.
  const shrink = (file) => new Promise((done, fail) => {
    const reader = new FileReader();
    const picture = new Image();
    reader.onload = () => { picture.src = String(reader.result); };
    reader.onerror = () => fail(new Error('그림을 읽지 못했습니다'));
    picture.onerror = () => fail(new Error('그림을 읽지 못했습니다'));
    picture.onload = () => {
      const max = 1600;
      const scale = Math.min(1, max / Math.max(picture.width, picture.height));
      const wide = Math.max(1, Math.round(picture.width * scale));
      const tall = Math.max(1, Math.round(picture.height * scale));
      const board = document.createElement('canvas');
      board.width = wide;
      board.height = tall;
      board.getContext('2d').drawImage(picture, 0, 0, wide, tall);
      // 글자가 많은 화면 캡처는 PNG 가 또렷하다. 너무 크면(밑글자 200만 자 ≒ 1.5MB) JPEG 로 바꾼다.
      let out = board.toDataURL('image/png');
      let mime = 'image/png';
      if (out.length > 2000000) { out = board.toDataURL('image/jpeg', 0.92); mime = 'image/jpeg'; }
      done({ data: out.slice(out.indexOf(',') + 1), mime: mime, wide: wide, tall: tall });
    };
    reader.readAsDataURL(file);
  });

  let shotSeq = 0;                              // 올리는 중 표시를 겹치지 않게 하는 번호

  const pasteShot = (file) => {
    shotSeq += 1;
    const tag = `w${shotSeq}`;
    const mark = `![그림 올리는 중… ${new Date().toLocaleTimeString('ko-KR', { hour: '2-digit', minute: '2-digit' })} (${shotSeq})]()`;
    if (liveBox()) putBlock(`<p class="wk-wait" data-wait="${tag}">그림 올리는 중…</p>`);
    else putIn(mark);
    // 올린 뒤 표시를 그림으로 바꿔 끼운다
    const land = (piece) => {
      const hole = weeklyWrite.querySelector(`[data-wait="${tag}"]`);
      if (hole) {
        if (!piece) { hole.remove(); } else {
          const hold = document.createElement('div');
          hold.innerHTML = piece;
          hole.replaceWith(...hold.childNodes);
        }
        keepLive();
        return;
      }
      swapMark(mark, piece ? `![그림](${piece})` : '');
    };
    let mine = null;                            // 방금 만든 data: 주소 (다시 받지 않으려고)
    shrink(file)
      .then((got) => {
        mine = `data:${got.mime};base64,${got.data}`;
        return askSheet({ action: 'imageSave', data: got.data, mime: got.mime,
          name: `주간미팅 ${week} ${nameOf(part)} ${Date.now()}` });
      })
      .then((body) => {
        const id = driveId(body.url) || body.id;
        if (id && mine) shots.set(id, mine);     // 손에 있는 것을 그대로 쓴다 (바로 보인다)
        land(liveBox() ? draw(`![그림](${body.url})`, true) : body.url);
        flashNote('그림을 넣었습니다');
      })
      .catch((reason) => {
        land('');
        note = `그림을 못 올렸습니다 — ${reason.message}`;
        tell();
        flashNote(`그림을 못 올렸습니다 — ${reason.message}`);
      });
  };

  // 그림 파일만 골라 같은 길로 보낸다 (단추 · 끌어다 놓기 · 붙여넣기가 모두 이 함수를 쓴다)
  const takeFiles = (list) => {
    const shots = [...(list || [])].filter((one) => String(one.type).indexOf('image/') === 0);
    if (!shots.length) {
      flashNote('그림 파일만 넣을 수 있습니다');
      return false;
    }
    shots.forEach((one) => pasteShot(one));
    return true;
  };

  weeklyWrite.addEventListener('change', (event) => {
    const box = event.target.closest('.wk-file');
    if (!box) return;
    takeFiles(box.files);
    box.value = '';                             // 같은 파일을 다시 골라도 받게 비운다
  });

  // 글칸에 끌어다 놓기
  weeklyWrite.addEventListener('dragover', (event) => {
    const box = event.target.closest('.wk-text, .wk-live');
    if (!box) return;
    event.preventDefault();
    box.classList.add('is-drop');
  });
  weeklyWrite.addEventListener('dragleave', (event) => {
    const box = event.target.closest('.wk-text, .wk-live');
    if (box) box.classList.remove('is-drop');
  });
  weeklyWrite.addEventListener('drop', (event) => {
    const box = event.target.closest('.wk-text, .wk-live');
    if (!box) return;
    const files = (event.dataTransfer && event.dataTransfer.files) || [];
    if (!files.length) return;                  // 글자를 끌어다 놓은 것은 그대로 둔다
    event.preventDefault();
    box.classList.remove('is-drop');
    box.focus();
    takeFiles(files);
  });

  weeklyWrite.addEventListener('paste', (event) => {
    if (event.defaultPrevented) return;          // 표로 이미 넣었다
    if (!event.target.closest('.wk-text, .wk-live')) return;
    const items = [...((event.clipboardData && event.clipboardData.items) || [])];
    const shot = items.find((one) => one.kind === 'file' && String(one.type).indexOf('image/') === 0);
    if (!shot) return;                          // 글 붙여넣기는 그대로 둔다
    const file = shot.getAsFile();
    if (!file) return;
    event.preventDefault();
    pasteShot(file);
  });

  // ── 손대기 ────────────────────────────────────────────────────
  const openWeek = (step) => {
    const key = iso(mondayOf(addDays(new Date(), Number(step) * 7)));
    if (!book[key]) {
      const first = (parts()[0] || PARTS[0]).key;
      book[key] = { [first]: { text: '', status: 'wip', at: '' } };
      week = key;
      part = first;
      render();
      save(first);                             // 줄을 하나 만들어 그 주를 열어 둔다
      return;
    }
    week = key;
    render();
  };

  weeklyWrite.addEventListener('click', (event) => {
    const tick = event.target.closest('.wk-live input[type="checkbox"]');
    if (tick) {                                 // 체크칸 켜고 끄기
      const item = tick.closest('li');
      if (item) item.classList.toggle('is-on', tick.checked);
      keepLive();
      return;
    }

    const picOut = event.target.closest('[data-pic-out]');
    if (picOut) {                               // 그림 빼기
      picOut.closest('figure')?.remove();
      keepLive();
      return;
    }

    if (event.target.closest('.wk-raw')) { raw = !raw; render(); return; }

    if (event.target.closest('.wk-pull')) { note = '시트에서 불러오는 중…'; render(); pull(); return; }

    const open = event.target.closest('[data-open]');
    if (open) return openWeek(open.dataset.open);

    if (event.target.closest('[data-drop]')) {
      if (!window.confirm(`${weekLabel(week)} 을 지웁니다. 그 주에 적은 글이 모두 없어집니다.`)) return;
      const gone = week;
      delete book[gone];
      week = weekList()[0] || '';
      cache();
      render();
      askSheet({ action: 'weeklyDrop', week: gone })
        .then(() => { note = '주를 지웠습니다'; })
        .catch((reason) => { note = `시트에서 못 지웠습니다 — ${reason.message}`; })
        .then(tell);
      return;
    }

    const out = event.target.closest('[data-out]');
    if (out) {
      event.stopPropagation();                  // 트리 단추까지 번지지 않게
      const key = out.dataset.out;
      const who = nameOf(key);
      const mine = Object.keys(book).filter((one) => (book[one] || {})[key]);
      const written = mine.filter((one) => String(book[one][key].text || '').trim()).length;
      if (!window.confirm(`'${who}' 을(를) 뺍니다.`
        + (written ? `\n\n적어 둔 글 ${written}주치가 함께 지워집니다.` : '')
        + '\n\n계속할까요?')) return;
      mine.forEach((one) => { delete book[one][key]; });
      delete more[key];
      delete myNames[key];
      if (gone.indexOf(key) < 0) gone.push(key);   // 정해 둔 넷도 이렇게 빠진다 (다시 살아나지 않게)
      goneWait[key] = true;                       // 늦게 오는 불러오기가 되살리지 않게
      if (part === key) part = (parts()[0] || PARTS[0]).key;
      cache();
      render();
      Promise.all([
        askSheet({ action: 'weeklyPartDrop', part: key }),
        saveGone(),
      ])
        .then((got) => { note = `${who} 를 뺐습니다 (줄 ${(got[0] || {}).removed || 0}개)`; })
        .catch((reason) => { note = `시트에서 못 뺐습니다 — ${reason.message}`; })
        .then(() => { delete goneWait[key]; tell(); });
      return;
    }

    const back = event.target.closest('[data-back]');
    if (back) {                                 // 뺐던 인원 되돌리기
      const key = back.dataset.back;
      const who = nameOf(key);
      gone = gone.filter((one) => one !== key);
      if (!PARTS.some((one) => one.key === key)) {
        more[key] = who;                        // 나중에 넣었던 사람이면 이름을 되살린다
        myNames[key] = who;
      }
      book[week] = book[week] || {};
      book[week][key] = book[week][key] || { text: '', status: 'wip', at: '' };
      part = key;
      render();
      saveGone().then(() => { note = `${who} 를 되돌렸습니다 (전에 적은 글은 지워졌습니다)`; tell(); });
      save(key);
      return;
    }

    if (event.target.closest('.wk-add-part')) {
      const who = String(window.prompt('넣을 사람 이름을 적어 주세요 (예: 오해영)') || '').trim();
      if (!who) return;
      const twin = parts().find((one) => one.name === who);
      if (twin) { part = twin.key; render(); flashNote(`${who} 는 이미 있습니다`); return; }
      const came = goneList().find((one) => one.name === who);
      if (came) {                               // 뺐던 사람 이름을 다시 적었다 — 되돌린다
        gone = gone.filter((one) => one !== came.key);
        if (!PARTS.some((one) => one.key === came.key)) { more[came.key] = who; myNames[came.key] = who; }
        book[week] = book[week] || {};
        book[week][came.key] = book[week][came.key] || { text: '', status: 'wip', at: '' };
        part = came.key;
        render();
        saveGone();
        save(came.key);
        flashNote(`${who} 를 되돌렸습니다`);
        return;
      }
      const key = `p-${Date.now().toString(36)}`;
      more[key] = who;
      myNames[key] = who;                       // 이 브라우저에 적어 둔다 (불러오기에 지워지지 않게)
      book[week] = book[week] || {};
      book[week][key] = { text: '', status: 'wip', at: '' };
      part = key;
      render();
      save(key);                                // 시트에 줄을 만든다 (그래야 다른 사람 화면에도 나온다)
      flashNote(`${who} 를 넣었습니다`);
      return;
    }

    const node = event.target.closest('.wk-node');
    if (node) {
      if (node.dataset.part === part) return;   // 같은 파트면 다시 그리지 않는다
      part = node.dataset.part;
      render();
      return;
    }

    if (event.target.closest('.wk-copy')) {
      copyText(asText())
        .then(() => flashNote('합본을 복사했습니다'))
        .catch(() => flashNote('복사를 못 했습니다 — 글칸에서 직접 복사해 주세요'));
      return;
    }

    const fill = event.target.closest('[data-fill]');
    if (fill) {
      if (fill.dataset.fill === 'shot') {       // 파일 고르개를 연다 (고르면 change 에서 받는다)
        weeklyWrite.querySelector('.wk-file')?.click();
        return;
      }
      if (fill.dataset.fill === 'table') {      // 표는 커서 자리에 끼워 넣는다 (있는 글을 지우지 않는다)
        if (liveBox()) putBlock(draw(TABLE, true));
        else putIn(TABLE);
        return;
      }
      const mine = partOf(part);
      if (mine.text.trim() && !window.confirm('적어 둔 글을 서식으로 덮어씁니다. 그래도 넣을까요?')) return;
      book[week] = book[week] || {};
      book[week][part] = { ...mine, text: TEMPLATE };
      render();
      save(part);
      return;
    }

    const status = event.target.closest('.wk-status');
    if (status) {
      const mine = partOf(part);
      book[week] = book[week] || {};
      book[week][part] = { ...mine, status: mine.status === 'done' ? 'wip' : 'done' };
      render();
      save(part);
    }
  });

  weeklyWrite.addEventListener('input', (event) => {
    if (event.target.closest('.wk-live')) { keepLive(); return; }
    const box = event.target.closest('.wk-text');
    if (!box) return;
    const key = box.dataset.text;
    const mine = partOf(key);
    book[week] = book[week] || {};
    book[week][key] = { ...mine, text: box.value };
    // 글을 적는 중에는 다시 그리지 않는다 (자리를 잃지 않게). 미리보기만 갈아 준다.
    const read = weeklyWrite.querySelector('.wk-read');
    if (read) read.innerHTML = draw(box.value);
    fillShots();
    save(key);
  });

  weeklyWrite.addEventListener('change', (event) => {
    const pick = event.target.closest('.wk-week');
    if (!pick) return;
    week = pick.value;
    cache();
    render();
  });

  // 화면을 열 때 한 번만 받아 온다
  new MutationObserver(() => {
    if (weeklyWrite.hidden || pulled) return;
    note = '시트에서 불러오는 중…';
    render();
    pull();
  }).observe(weeklyWrite, { attributes: true, attributeFilter: ['hidden'] });
  render();
  if (!weeklyWrite.hidden) pull();
}

// ── 온보딩 자료 ────────────────────────────────────────────────────
// 문서 네 개를 탭으로 두고 틀(iframe)로 띄운다. 고른 탭만 읽어 온다 (안 보는 문서는 안 부른다).
//   미닉스본부 온보딩  받은 HTML 파일. file:// 은 https 화면의 틀에 못 띄우므로 우리 호스팅에 둔다.
//                     (docs/ 는 이 저장소가 공개라 git 에 담지 않는다 — 호스팅에만 있다)
//   나머지 세 개       미닉스 워크스페이스(my-pages)의 그 화면 파일. 그쪽 껍데기는 부르지 않는다.
//                     로그인은 그쪽 쿠키를 쓰는데 sameSite=lax 라 틀에는 안 실려 간다 —
//                     'not logged in' 이 보이면 [새 탭에서 열기] 로 한 번 열어 두면 된다.
const onboarding = document.querySelector('#onboarding');
if (onboarding) {
  const escapeHtml = (value) => String(value ?? '').replace(/[&<>"']/g, (ch) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch]));
  const MINE = 'https://minix-workspace.onrender.com/';
  // 새로 올린 주소는 배포가 퍼지는 몇 분 동안 옛 응답(첫 화면)으로 잡힐 수 있다.
  // 판 번호를 붙이면 그 캐시를 비켜 간다 — 문서를 새로 올릴 때 옛 판이 남는 것도 함께 막는다.
  const stamp = (String((document.querySelector('script[src*="app.js"]') || {}).src || '')
    .split('?v=')[1] || '').replace(/[^0-9]/g, '');
  const DOCS = [
    { key: 'minix', name: '미닉스본부 온보딩', src: 'docs/minix-onboarding.html' + (stamp ? `?v=${stamp}` : '') },
    { key: 'sales', name: '세일즈 팀 온보딩', src: MINE + 'minix/minix_onboarding/minix_salesteam_onboarding.html', away: true },
    { key: 'slack', name: '슬랙 태깅 규칙', src: MINE + 'minix/minix_onboarding/minix_slack_tagging_rules.html', away: true },
    { key: 'rr', name: '세일즈 팀 R&R', src: MINE + 'minix/minix_salesteam_r&r/rr.html', away: true },
  ];
  const KEY = 'minix-onboarding-tab';

  const tabs = onboarding.querySelector('.onboard-tabs');
  const frames = onboarding.querySelector('.onboard-frames');
  const note = onboarding.querySelector('.onboard-note');

  let picked = DOCS[0].key;
  try {
    const kept = localStorage.getItem(KEY);
    if (kept && DOCS.some((one) => one.key === kept)) picked = kept;
  } catch { /* 거들기다 */ }

  const docOf = (key) => DOCS.find((one) => one.key === key) || DOCS[0];

  const renderTabs = () => {
    tabs.innerHTML = DOCS.map((one) => `<button type="button" class="onboard-tab${one.key === picked ? ' is-on' : ''}"
      data-doc="${one.key}">${one.name}${one.away ? '<em>미닉스 워크스페이스</em>' : ''}</button>`).join('');
    note.hidden = true;
    note.innerHTML = '';
  };

  // 그쪽 문서는 로그인이 틀에 실려 가지 않는다. 까닭과 여는 길을 적어 준다.
  const awayCard = (one) => `<div class="onboard-away">
      <i data-lucide="lock"></i>
      <b>${escapeHtml(one.name)}</b>
      <p>미닉스 워크스페이스에 로그인해 두어도 <b>이 틀 안에서는</b> 보이지 않습니다.
        그쪽 로그인 쿠키가 <code>sameSite=lax</code> 라 다른 사이트의 틀에는 실려 가지 않기 때문입니다
        (구글 로그인을 다시 해도 같습니다).</p>
      <button type="button" class="primary-action onboard-open"><i data-lucide="external-link"></i>새 탭에서 열기</button>
      <button type="button" class="onboard-try" data-try="${one.key}">그래도 여기서 열어 보기</button>
    </div>`;

  const forced = {};                            // 안내판을 무르고 틀로 열어 본 문서

  // 고른 문서의 틀을 만들어 두고 나머지는 감춘다 (탭을 오갈 때 다시 안 읽게)
  const show = () => {
    const one = docOf(picked);
    if (one.away && !forced[one.key]) {
      [...frames.querySelectorAll('iframe')].forEach((each) => { each.hidden = true; });
      let card = frames.querySelector('.onboard-away');
      if (card) card.remove();
      frames.insertAdjacentHTML('beforeend', awayCard(one));
      return;
    }
    const card = frames.querySelector('.onboard-away');
    if (card) card.remove();
    let frame = frames.querySelector(`iframe[data-doc="${one.key}"]`);
    if (!frame) {
      frame = document.createElement('iframe');
      frame.dataset.doc = one.key;
      frame.title = one.name;
      frame.setAttribute('referrerpolicy', 'no-referrer-when-downgrade');
      // 우리 호스팅 문서가 아직 안 올라갔으면 파이어베이스가 index.html 을 대신 준다
      // (주소 규칙이 '없는 주소는 첫 화면으로'다). 그러면 틀 안에 이 화면이 다시 뜬다 — 걸러 낸다.
      if (!one.away) {
        frame.addEventListener('load', () => {
          let inner = null;
          try { inner = frame.contentDocument; } catch { inner = null; }
          if (!inner || !inner.querySelector('#page-heading')) return;
          frame.remove();
          note.hidden = false;
          note.innerHTML = '문서를 아직 못 읽었습니다 (배포가 퍼지는 데 1~2분 걸립니다).'
            + ' <b>새로고침</b>을 한 번 눌러 주세요.';
        });
      }
      frame.src = one.src;
      frames.appendChild(frame);
    }
    [...frames.querySelectorAll('iframe')].forEach((each) => { each.hidden = each !== frame; });
  };

  const draw = () => { renderTabs(); show(); lucide.createIcons(); };

  new MutationObserver(() => {
    if (onboarding.hidden) return;
    draw();
  }).observe(onboarding, { attributes: true, attributeFilter: ['hidden'] });
  if (!onboarding.hidden) draw();

  onboarding.addEventListener('click', (event) => {
    const tryIt = event.target.closest('[data-try]');
    if (tryIt) {
      forced[tryIt.dataset.try] = true;
      draw();
      return;
    }
    const tab = event.target.closest('[data-doc]');
    if (tab) {
      picked = tab.dataset.doc;
      try { localStorage.setItem(KEY, picked); } catch { /* 거들기다 */ }
      draw();
      return;
    }
    if (event.target.closest('.onboard-reload')) {
      const frame = frames.querySelector(`iframe[data-doc="${picked}"]`);
      if (frame) frame.remove();
      show();
      return;
    }
    if (event.target.closest('.onboard-open')) window.open(docOf(picked).src, '_blank', 'noopener');
  });
}

// ── 광고자동 세팅 · 메타 광고 세팅 ──────────────────────────────────
// 소재는 사람이 화면에 **파일로 넣고**, 메타 API 는 서버(Apps Script)가 부른다.
// 토큰은 브라우저에 두지 않는다 — 그림만 보낸다.
//
// 소재를 넣는 길은 둘이다 — 파일을 하나씩 넣거나, 폴더를 통째로 넣는다.
// 폴더는 브라우저가 직접 읽는다 (입력칸에 경로를 적는 것이 아니다 — 브라우저는 경로만으로
// 파일을 열지 못한다). PowerShell 을 내려받던 예전 방식은 걷어 냈다.
const adSetup = document.querySelector('#ad-setup');
if (adSetup) {
  const STORAGE_KEY = 'minix-ad-setup-v1';
  const HISTORY_KEY = 'minix-ad-setup-history-v1';
  // 행사명 → 캠페인명 · 광고그룹명 · 광고명 · 랜딩 URL 이 든 적재 시트.
  // 파일명 도구가 적재하는 그 시트다 (카카오 광고 세팅도 같은 곳을 본다).
  const LOAD_SHEET_ID = '1-IrBGbuQmcQ9Za1LCZKfV6XUaGIV5gtut5npHw0Gu_E';
  // 파트 탭. 맨 위에서 고른 파트의 탭만 읽는다.
  const PARTS = ['세일즈마케팅', '더플렌더_파트', '생활가전_파트'];
  // 열은 **이름**으로 찾는다. 적재 시트는 열이 늘었다 줄었다 하므로 자리로 읽으면 어긋난다.
  const COL = { setup: '세팅명', event: '행사명', product: '상품명',
    file: '파일명', media: '매체', purpose: '목적',
    landing: '랜딩링크', linkGA: 'LINK(GA)', nt: 'NT(일반)', ntStory: 'NT(쇼핑스토리)',
    shoplive: 'FM(쇼핑라이브)', campaign: '캠페인명', group: '광고그룹명', ad: '광고명' };
  const TND_SHEET_NAME = '[DA] 메타';

  const ACCOUNTS = AD_ACCOUNTS;
  /* 대표 계정 — 광고를 게시하는 페이지 · 인스타 계정. 광고 계정들이 쓰는 것은 이 둘이다
     (CJ 계정이 가사노동해방소를 함께 쓴다). 고른 값을 서버에 실어 보내면 그 이름으로 게시한다. */
  const IDENTITIES = [
    ['미닉스', { page: '100739869635859', ig: '17841446818074113', handle: '@minix_official' }],
    ['가사노동해방소', { page: '478495155337438', ig: '17841469528834728', handle: '@housework_finish' }],
  ];
  const identityOf = (name) => (IDENTITIES.find(([label]) => label === name) || IDENTITIES[0])[1];
  // 시트의 목적 열에는 영문 코드가 적힌다 (파일명 도구가 그렇게 넣는다). 한글 · 코드 둘 다로 찾는다.
  const PURPOSES = [['구매', 'purchase'], ['트래픽', 'traffic'], ['참여', 'participation'], ['잠재고객', 'prospect']];
  const purposeCode = (label) => (PURPOSES.find(([name]) => name === label) || [])[1] || '';
  const URL_TYPES = [['url', '랜딩링크'], ['linkGA', 'LINK(GA)'], ['nt', 'NT(일반)'],
    ['ntStory', 'NT(쇼핑스토리)'], ['shoplive', 'FM(쇼핑라이브)']];
  const OBJECTIVES = ['구매', '링크클릭', '도달'];
  const CTAS = [['SHOP_NOW', '지금 구매하기'], ['APPLY_NOW', '지금 신청하기'], ['LEARN_MORE', '더 알아보기']];
  const GENDERS = ['전체', '여성', '남성'];
  // 고르개에 함께 적는 캠페인 목적 (메타가 주는 코드 그대로는 알아보기 어렵다)
  const OBJECTIVE_LABEL = {
    OUTCOME_SALES: '판매', OUTCOME_TRAFFIC: '트래픽', OUTCOME_AWARENESS: '인지도',
    OUTCOME_ENGAGEMENT: '참여', OUTCOME_LEADS: '잠재고객', OUTCOME_APP_PROMOTION: '앱 홍보',
  };
  // 캠페인 목적 → 캠페인 objective / 광고세트 최적화·과금 기준
  const CAMPAIGN_OBJECTIVE = { 구매: 'OUTCOME_SALES', 링크클릭: 'OUTCOME_TRAFFIC', 도달: 'OUTCOME_AWARENESS' };
  const OPTIMIZATION = {
    구매: { opt: 'OFFSITE_CONVERSIONS', bill: 'IMPRESSIONS' },
    링크클릭: { opt: 'LINK_CLICKS', bill: 'LINK_CLICKS' },
    도달: { opt: 'REACH', bill: 'IMPRESSIONS' },
  };

  const escapeHtml = (value) => String(value ?? '').replace(/[&<>"']/g, (ch) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch]));
  const tr = (value) => String(value ?? '').trim();

  /* 시작 · 종료 일시. 담아 두는 값은 'YYYY-MM-DDTHH:mm' 한 덩어리다 (메타가 그 꼴로 받는다).
     화면에서는 날짜 칸과 시각 칸을 갈라 놓는다. datetime-local 을 쓰던 것을 걷어 낸 까닭이 둘이다:
       · 브라우저 말을 따라 '오후 2:30' 으로 그려진다. 24시간으로 바꿀 방법이 없다.
       · 숫자판으로 칸을 다 채우는 순간 change 가 터지고, 그때 화면을 다시 그려서
         적던 칸이 통째로 사라졌다 (튕김). 이제 시각은 그냥 글자 칸이라 다 적기 전에는
         아무 일도 일어나지 않고, 모양은 칸에서 빠져나갈 때 한 번만 맞춘다. */
  const pad2 = (value) => String(value).padStart(2, '0');

  const whenParts = (value) => {
    const text = String(value || '');
    const at = text.indexOf('T');
    return at < 0 ? [text.slice(0, 10), ''] : [text.slice(0, at), text.slice(at + 1, at + 6)];
  };

  // 사람이 적는 대로 받는다: '1430' · '14:30' · '930' · '9' → 09:00. 24시를 넘으면 맞춰 자른다.
  const timeFix = (raw) => {
    const text = tr(raw);
    if (!text) return '';
    let hour = 0;
    let min = 0;
    if (text.indexOf(':') >= 0) {
      const parts = text.split(':');
      hour = Number(digitsOf(parts[0]) || 0);
      min = Number(digitsOf(parts[1]) || 0);
    } else {
      const digits = digitsOf(text).slice(0, 4);
      if (!digits) return '';
      if (digits.length <= 2) hour = Number(digits);
      else { hour = Number(digits.slice(0, digits.length - 2)); min = Number(digits.slice(-2)); }
    }
    return `${pad2(Math.min(Math.max(hour, 0), 23))}:${pad2(Math.min(Math.max(min, 0), 59))}`;
  };

  const todayAtMidnight = () => {
    const now = new Date();
    const pad = (n) => String(n).padStart(2, '0');
    return `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}T00:00`;
  };

  const DEFAULT_STATE = {
    acct: '', identity: IDENTITIES[0][0], part: PARTS[0], purpose: '', urlType: 'url',
    setup: '', product: '', sheetUrl: '',
    campaignName: '', adsetName: '',
    budget: '', budgetType: 'daily',
    objective: '구매', cta: 'SHOP_NOW',
    startAt: '', endAt: '',
    gender: '전체', ageMin: '25', ageMax: '54',
  };

  let state = { ...DEFAULT_STATE, startAt: todayAtMidnight() };
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) || 'null');
    if (saved) state = { ...state, ...saved };
  } catch { /* 저장값이 깨졌으면 기본값으로 시작한다 */ }
  // 파트가 없던 때에 저장한 값이면 첫 파트로 돌린다
  if (PARTS.indexOf(state.part) < 0) state.part = PARTS[0];
  // 대표 계정이 없던 때에 저장한 값이면 미닉스로 둔다
  if (!IDENTITIES.some(([label]) => label === state.identity)) state.identity = IDENTITIES[0][0];

  let history = [];
  try { history = JSON.parse(localStorage.getItem(HISTORY_KEY) || '[]') || []; } catch { history = []; }

  // 화면에서만 쓰는 값 (새로고침하면 사라진다)
  let rows = [];          // 시트 조회 결과
  let selectedIdx = -1;
  let lookup = { state: 'idle', message: '' };
  let tnd = null;         // { headline, body } 또는 { error }
  let attempted = false;  // [광고 만들기] 를 한 번이라도 눌렀는가
  // 캠페인명 고르개 — 고른 계정에서 켜져 있는 캠페인. acct 는 그 목록이 어느 계정 것인지다.
  let campaigns = { state: 'idle', list: [], acct: '', message: '', open: false };
  // 세팅명 고르개 — 적재 시트 그 파트 탭에 적힌 세팅명. part 는 그 목록이 어느 탭 것인지다.
  let setups = { state: 'idle', list: [], part: '', message: '', open: false, busy: false };
  // 시각 고르개가 열려 있는 칸 ('startAt' · 'endAt' · 빈 글자)
  let whenOpen = '';
  // 끌어다 놓은 소재 [{ file, name, size, row, story }] · 만드는 중 상황
  let picks = [];
  let work = null;        // { running, done, total, lines: [], failed, adset }
  let pickNote = '';      // 폴더를 통째로 넣었을 때 알려 줄 말

  const save = () => localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  const saveHistory = () => localStorage.setItem(HISTORY_KEY, JSON.stringify(history));

  const acctLabel = () => (ACCOUNTS.find(([, id]) => id === state.acct) || [])[0] || '';

  // ── 숫자 표기 ────────────────────────────────────────────────────
  const digitsOf = (value) => String(value ?? '').replace(/[^0-9]/g, '');
  const commaNum = (n) => String(n).replace(/\B(?=(\d{3})+(?!\d))/g, ',');
  const numToKorean = (value) => {
    let n = parseInt(value, 10) || 0;
    if (n === 0) return '';
    const digits = ['', '일', '이', '삼', '사', '오', '육', '칠', '팔', '구'];
    const small = ['', '십', '백', '천'];
    const big = ['', '만', '억', '조'];
    let out = '';
    let gi = 0;
    while (n > 0) {
      const group = n % 10000;
      if (group > 0) {
        let gs = '';
        let g = group;
        let pos = 0;
        while (g > 0) {
          const d = g % 10;
          if (d > 0) gs = (d === 1 && pos > 0 ? '' : digits[d]) + small[pos] + gs;
          g = Math.floor(g / 10);
          pos += 1;
        }
        if (gi === 1 && gs === '일') gs = '';
        out = gs + big[gi] + out;
      }
      n = Math.floor(n / 10000);
      gi += 1;
    }
    return `${out}원`;
  };
  const budgetKorean = () => {
    const raw = digitsOf(state.budget);
    const kor = raw ? numToKorean(raw) : '';
    return kor ? `(${kor})` : '';
  };

  // ── 구글시트 조회 ────────────────────────────────────────────────
  const parseCsv = (text) => {
    const out = [];
    for (const line of text.replace(/\r/g, '').split('\n')) {
      if (!line) continue;
      const cols = [];
      let col = '';
      let inQuote = false;
      for (let i = 0; i < line.length; i += 1) {
        const ch = line.charAt(i);
        if (ch === '"') {
          if (inQuote && line.charAt(i + 1) === '"') { col += '"'; i += 1; }
          else inQuote = !inQuote;
        } else if (ch === ',' && !inQuote) { cols.push(col); col = ''; }
        else col += ch;
      }
      cols.push(col);
      out.push(cols);
    }
    return out;
  };

  const gvizUrl = (sheetId, sheetName, out) =>
    `https://docs.google.com/spreadsheets/d/${sheetId}/gviz/tq?tqx=out:${out}&headers=0&sheet=${encodeURIComponent(sheetName)}`;

  /* 파트 탭은 **번호(gid)로** 읽는다.
     gviz 는 sheet=이름 을 조용히 무시하고 늘 첫 탭을 준다 — 없는 이름을 넣어도 첫 탭이 온다.
     그래서 파트를 바꿔도 세일즈마케팅만 읽히고 아무 말이 없었다. 번호로는 제대로 골라진다.
     번호는 시트만 아는 값이라 서버에 한 번 물어 담아 둔다 (6시간). */
  /* 탭 번호는 좀처럼 바뀌지 않는데, 물어보는 길이 Apps Script 라 몇 초가 걸린다.
     새로고침할 때마다 그것을 기다리느라 세팅명 보기가 늦게 떴다. 한 번 받아 두면
     이 브라우저에 담아 두고 바로 쓴다 (틀렸으면 그 탭을 못 읽어 바로 드러난다). */
  const GID_KEY = 'minix-ad-setup-gids-v1';
  let partGid = {};
  try { partGid = JSON.parse(localStorage.getItem(GID_KEY) || '{}') || {}; } catch { partGid = {}; }
  const loadPartGid = () => askSheet({ action: 'partTabs' })
    .then((body) => {
      const found = {};
      (body.tabs || []).forEach((one) => { if (one && one.name && one.gid) found[one.name] = one.gid; });
      partGid = found;
      try { localStorage.setItem(GID_KEY, JSON.stringify(found)); } catch { /* 거들기다 */ }
      return found;
    });

  const partUrl = (part) => {
    const gid = partGid[part];
    const base = `https://docs.google.com/spreadsheets/d/${LOAD_SHEET_ID}/gviz/tq?tqx=out:csv&headers=0`;
    return gid ? `${base}&gid=${encodeURIComponent(gid)}` : `${base}&sheet=${encodeURIComponent(part)}`;
  };

  /* 랜딩 URL 을 만든다.
     시트의 NT · FM 칸은 '?nt_source=…' 처럼 **꼬리만** 들어 있다. 그래서 랜딩링크에 이어 붙인다.
     LINK(GA) 처럼 http 로 시작하는 칸은 그 자체가 주소라 그대로 쓴다. */
  const urlOf = (row, type) => {
    const base = tr(row.url);
    if (!type || type === 'url') return base;
    const tail = tr(row[type]);
    if (!tail) return base;
    if (/^https?:\/\//i.test(tail)) return tail;
    if (!base) return '';
    const join = tail.charAt(0) === '?' && base.indexOf('?') >= 0 ? `&${tail.slice(1)}` : tail;
    return base + join;
  };

  const urlTypeLabel = () => (URL_TYPES.find(([value]) => value === state.urlType) || [])[1] || '랜딩링크';

  /* 매체 칸이 메타인가. 시트에는 '메타' · '페이스북' · 'Facebook' 이 섞여 적힌다.
     세팅명 보기와 시트 조회가 **같은 잣대**를 써야 한다 — 보기에 「메타 3줄」 이라
     적어 놓고 눌렀더니 조회가 빈손이면 고르개를 믿을 수 없게 된다. */
  const isMeta = (media) => {
    const one = String(media || '').toLowerCase();
    return one.indexOf('메타') >= 0 || one.indexOf('페이스북') >= 0 || one.indexOf('facebook') >= 0;
  };

  // 머리글 줄에서 열 자리를 찾아 한 줄을 읽기 좋은 모양으로 바꾼다
  const rowOf = (head, cells) => {
    const cell = (name) => { const i = head.indexOf(name); return i >= 0 ? tr(cells[i]) : ''; };
    return { msgCode: cell(COL.file), setup: cell(COL.setup), event: cell(COL.event),
      product: cell(COL.product), media: cell(COL.media),
      purpose: cell(COL.purpose), campaign: cell(COL.campaign), group: cell(COL.group),
      adName: cell(COL.ad), url: cell(COL.landing), linkGA: cell(COL.linkGA),
      nt: cell(COL.nt), ntStory: cell(COL.ntStory), shoplive: cell(COL.shoplive) };
  };

  const lookupSheet = async () => {
    /* 찾는 열쇠는 **세팅명**이다 (예전에는 행사명이었다). 한 행사에 여러 세팅이 붙으면
       행사명만으로는 갈라지지 않아서, 세팅 단위로 적어 둔 이름으로 찾는다.
       제품까지 고르면 그 제품 줄만 남긴다 — 같은 세팅에 제품이 여럿일 때 쓴다. */
    const setup = tr(state.setup);
    if (!setup) { lookup = { state: 'error', message: '세팅명을 입력해주세요.' }; return render(); }
    const want = setup.toLowerCase();

    lookup = { state: 'loading', message: '' };
    rows = [];
    selectedIdx = -1;
    tnd = null;
    render();

    // 맨 위에서 고른 파트의 탭만 읽는다
    const part = PARTS.indexOf(state.part) >= 0 ? state.part : PARTS[0];
    let table;
    try {
      // 탭 번호를 아직 모르면 한 번 물어 온다 (못 받아도 이름으로 시도한다)
      if (!partGid[part]) await loadPartGid().catch(() => ({}));
      const response = await fetch(partUrl(part));
      if (!response.ok) throw new Error(`HTTP ${response.status}`);
      table = parseCsv(await response.text());
    } catch (error) {
      lookup = { state: 'error', message: `[${part}] 탭 조회 실패: ${error.message}` };
      return render();
    }

    /* 번호를 못 받아 이름으로 읽었다면 **엉뚱한 탭을 읽었을 수 있다.**
       조용히 다른 파트의 줄을 보여 주느니, 그럴 수 있다고 알리고 멈춘다. */
    if (!partGid[part] && part !== PARTS[0]) {
      lookup = { state: 'error',
        message: `[${part}] 탭 번호를 못 받았습니다 — 이름만으로는 구글이 첫 탭(${PARTS[0]})을 주기 때문에 `
          + '엉뚱한 파트를 보여 드릴 수 있어 멈췄습니다. 잠시 뒤 다시 눌러 주세요.' };
      return render();
    }

    const head = (table[0] || []).map((one) => tr(one));
    if (head.indexOf(COL.setup) < 0) {
      lookup = { state: 'error',
        message: head.indexOf(COL.event) >= 0
          ? `[${part}] 탭에 '${COL.setup}' 칸이 없습니다 — 시트 메뉴 [UTM → 전체 행 다시 계산] 을 한 번 눌러 칸을 만들어 주세요.`
          : `[${part}] 탭에서 머리글(세팅명 · 행사명 · 파일명 …) 을 찾지 못했습니다 — 시트 공유 설정과 탭 이름을 확인해 주세요.` };
      return render();
    }

    // 1행은 머리글. 세팅명이 같은 메타(페이스북) 줄만 남긴다. 목적 · 제품을 골랐으면 그것도 건다.
    const code = purposeCode(state.purpose);
    const found = [];
    let otherMedia = 0;
    const otherProduct = [];
    for (let i = 1; i < table.length; i += 1) {
      const one = rowOf(head, table[i]);
      if (one.setup.toLowerCase() !== want) continue;
      if (!productMatch(one.product, state.product)) { otherProduct.push(one.product.trim()); continue; }
      if (!isMeta(one.media)) { otherMedia += 1; continue; }
      if (state.purpose) {
        const purpose = one.purpose.toLowerCase();
        if (purpose.indexOf(state.purpose) < 0 && (!code || purpose.indexOf(code) < 0)) continue;
      }
      if (!one.msgCode && !one.adName) continue;
      found.push(one);
    }

    rows = found;
    const mark = setup + (state.product ? ` · ${state.product}` : '');
    lookup = found.length
      ? { state: 'done', message: '' }
      : { state: 'done',
        message: otherMedia
          ? `[${part}] 탭의 '${mark}' 에 메타 줄이 없습니다 (다른 매체로 ${otherMedia}줄 있습니다 — 파트를 확인해 보세요).`
          : otherProduct.length
            ? `[${part}] 탭의 '${setup}' 에 '${state.product}' 줄이 없습니다 — 시트 상품명: ${productOthers(otherProduct)}. 제품을 '제품 전체' 로 두거나 시트 상품명을 맞춰 주세요.`
            : `[${part}] 탭에서 '${mark}' 로 된 메타 줄을 찾지 못했습니다 — 파트 · 세팅명 · 제품 · 목적 필터를 확인하세요.` };
    if (found.length) selectRow(0, false);
    matchPicks();
    render();
    if (found.length) loadTnd();
  };

  const selectRow = (idx, redraw = true) => {
    selectedIdx = idx;
    const row = rows[idx];
    if (!row) return;
    state.campaignName = row.campaign;
    state.adsetName = row.group;
    save();
    if (redraw) render();
  };

  /* 넣어 둔 소재. 탐색기에서 폴더를 열어 그대로 끌어오면 된다.

     이름에 '세로' 가 든 파일은 따로 둔다. 같은 이름의 기본 소재와 짝지어
     **피드는 기본 · 스토리와 릴스는 세로**로 올라간다 (.ps1 이 하던 규칙 그대로). */
  const isStory = (name) => String(name || '').indexOf('세로') >= 0;
  const isVideo = (name) => /\.(mp4|mov|m4v)$/i.test(String(name || ''));
  const baseName = (name) => String(name || '').replace(/\.[^.]+$/, '');
  const storyKey = (name) => baseName(name).replace(/\s*\(?세로\)?\s*/g, '');

  // 영상과 이름이 같은 그림은 소재가 아니라 그 영상의 **표지**다 (소재.mp4 + 소재.jpg)
  const thumbOf = (pick) => picks.find((one) => one.kind === 'image' && !one.story
    && baseName(one.name) === baseName(pick.name));
  const isThumb = (pick) => pick.kind === 'image' && !pick.story
    && picks.some((one) => one.kind === 'video' && baseName(one.name) === baseName(pick.name));

  // 파일 이름에 시트의 '파일명' 이 들어 있으면 그 줄과 짝짓는다.
  // 줄이 하나뿐이면 짝이 없어도 그 줄을 쓴다 (소재 이름만 파일명으로).
  const matchPicks = () => {
    picks.forEach((pick) => {
      const hit = rows.find((row) => row.msgCode
        && pick.name.toLowerCase().indexOf(row.msgCode.toLowerCase()) >= 0);
      pick.row = hit || (rows.length === 1 ? rows[0] : null);
    });
  };

  // 광고 하나가 되는 소재. 세로 소재와 영상 표지는 짝으로 딸려 가므로 여기서 뺀다.
  const adPicks = () => picks.filter((pick) => pick.kind === 'video'
    || (!pick.story && !isThumb(pick)));
  const storyFor = (pick) => (pick.kind === 'video' ? null
    : picks.find((one) => one.story && storyKey(one.name) === storyKey(pick.name)));

  // 광고명 · 랜딩 URL. 시트 줄이 있으면 그 값을, 없으면 파일 이름과 위에서 고른 줄을 쓴다.
  const adNameOf = (pick) => (pick.row && pick.row.adName)
    ? pick.row.adName : pick.name.replace(/\.[^.]+$/, '');
  const landingOf = (pick) => (pick.row ? urlOf(pick.row, state.urlType) : '')
    || urlOf(rows[selectedIdx] || {}, state.urlType);

  const addFiles = (list) => {
    Array.from(list || []).filter((one) => /\.(png|jpe?g|mp4|mov|m4v)$/i.test(one.name)).forEach((file) => {
      if (picks.some((one) => one.name === file.name && one.size === file.size)) return;
      picks.push({ file: file, name: file.name, size: file.size, row: null,
        kind: isVideo(file.name) ? 'video' : 'image',
        story: !isVideo(file.name) && isStory(file.name) });
    });
    matchPicks();
    render();
  };

  // 파일을 밑글자(base64)로. 서버가 그대로 메타에 올린다.
  // 조각(blob)만 넘기면 그 조각만 읽는다 — 영상은 통째로 읽으면 브라우저가 버티지 못한다.
  const readBase64 = (blob, label) => new Promise((done, fail) => {
    const reader = new FileReader();
    reader.onload = () => done(String(reader.result || '').split(',')[1] || '');
    reader.onerror = () => fail(new Error(`파일을 읽지 못했습니다: ${label || blob.name}`));
    reader.readAsDataURL(blob);
  });

  /* 영상 한 조각의 크기. 조각 하나가 요청 하나다 (Apps Script 가 한 번에 오래 못 돈다).
     4MB 였을 때는 조각마다 Apps Script 왕복(1.5~4초)이 붙어 100MB 영상이 25번을 다녀왔다.
     10MB(밑글자로 13MB 남짓)면 왕복이 2.5배 줄고, Apps Script 의 50MB 한도에도 넉넉하다.
     메타가 더 작은 조각을 달라고 하면(end_offset) 그쪽을 따른다. */
  const CHUNK = 10 * 1024 * 1024;
  // 영상을 동시에 몇 개까지 올릴지. Apps Script 는 동시 실행 30개까지라 넉넉하지만,
  // 브라우저가 조각(10MB)을 메모리에 들고 있으므로 셋으로 둔다.
  const VIDEO_LANES = 3;
  // 되묻지 않는 부름. 같은 조각을 두 번 보내면 메타가 자리(offset)가 어긋났다며 막는다.
  const askOnce = (payload) => askSheetOnce(payload).then((body) => {
    if (!body || !body.ok) throw new Error((body && body.error) || '알 수 없는 오류');
    return body;
  });
  const wait = (ms) => new Promise((done) => window.setTimeout(done, ms));

  /* 켜져 있는 캠페인 목록 — 새로 만들지 않고 도는 캠페인에 붙일 때 쓴다.
     토큰은 브라우저에 두지 않으므로 Apps Script 에 물어본다 (매체별 성과와 같은 길).
     서버가 5분 담아 두므로 [다시 읽기] 는 refresh 로 그것을 버린다. */
  const loadCampaigns = async (refresh) => {
    if (!state.acct) {
      campaigns = { state: 'error', list: [], acct: '', message: '광고 계정을 먼저 고르세요.', open: true };
      return render();
    }
    // 같은 계정을 이미 읽었으면 다시 묻지 않는다 (Apps Script 는 팀이 실행 줄 하나를 같이 쓴다)
    if (!refresh && campaigns.state === 'done' && campaigns.acct === state.acct) {
      campaigns.open = true;
      return render();
    }
    const acct = state.acct;
    campaigns = { state: 'loading', list: [], acct: acct, message: '', open: true };
    render();
    try {
      const body = await askSheet({ action: 'metaCampaigns', account: acct, refresh: !!refresh });
      if (state.acct !== acct) return undefined;   // 기다리는 사이에 계정을 바꿨다
      const list = body.campaigns || [];
      campaigns = { state: 'done', list: list, acct: acct, open: true,
        message: list.length ? '' : '이 계정에 켜져 있는 캠페인이 없습니다.' };
    } catch (error) {
      if (state.acct !== acct) return undefined;
      campaigns = { state: 'error', list: [], acct: acct, open: true,
        message: `캠페인을 못 읽었습니다 — ${error.message}` };
    }
    return render();
  };

  /* 시트에 적힌 세팅명을 그대로 가져온다.

     손으로 적으면 시트와 한 글자만 달라도 조회가 빈손으로 왔다 — 띄어쓰기 · 차수 표기
     ('1차' / '-1차')처럼 눈으로는 같아 보이는 차이다. 그때마다 시트를 열어 맞춰야 했다.
     골라 쓰면 그 일이 없어진다.

     파트 탭을 통째로 읽는다. 조회(lookupSheet)가 읽는 바로 그 탭이라 둘이 어긋나지 않는다. */
  // 지난번에 읽은 세팅명을 이 브라우저에 담아 둔다 (다음에 열 때 곧바로 보여 주려고)
  const SETUPS_KEY = 'minix-ad-setup-names-v1';
  const setupsMemo = () => {
    try { return JSON.parse(localStorage.getItem(SETUPS_KEY) || '{}') || {}; } catch { return {}; }
  };
  const setupsKeep = (part, list) => {
    try {
      const memo = setupsMemo();
      memo[part] = { at: Date.now(), list: list };
      localStorage.setItem(SETUPS_KEY, JSON.stringify(memo));
    } catch { /* 거들기다 — 없어도 읽어 오면 된다 */ }
  };

  /* 뒤에서 읽어 온 것으로 바꿔 끼운다.
     적는 중이면 화면을 통째로 다시 그리지 않는다 — 칸이 새로 만들어져 커서를 잃는다. */
  const setupsDraw = () => {
    const now = document.activeElement;
    const typing = now && now.dataset && now.dataset.field === 'setup';
    const box = adSetup.querySelector('.setup-combo-setup .setup-combo-list');
    if (typing && box) { box.innerHTML = setupInner(); return undefined; }
    return render();
  };

  const loadSetups = async (refresh) => {
    const part = PARTS.indexOf(state.part) >= 0 ? state.part : PARTS[0];
    // 이번에 이미 읽어 둔 탭이면 그대로 연다 (열 때마다 시트를 긁지 않는다)
    if (!refresh && setups.state === 'done' && setups.part === part) {
      setups.open = true;
      return render();
    }

    /* 지난번에 읽어 둔 것이 있으면 **먼저 띄우고** 뒤에서 다시 읽는다.
       빈 상자를 보며 기다릴 까닭이 없다 — 거의 늘 같은 목록이고,
       달라지면 조용히 바꿔 끼운다. 그 사이 「다시 읽는 중」 이라고 적어 둔다. */
    const kept = setupsMemo()[part];
    const had = kept && kept.list && kept.list.length ? kept.list : null;
    setups = had
      ? { state: 'done', list: had, part: part, message: '', open: true, busy: true }
      : { state: 'loading', list: [], part: part, message: '', open: true, busy: true };
    render();

    let table;
    try {
      /* 탭 번호를 아직 모르면 한 번 물어 온다 (담아 둔 것이 있으면 안 묻는다).
         첫 파트는 묻지 않는다 — gviz 는 이름을 무시하고 첫 탭을 주는데, 그게 바로 그 탭이다.
         Apps Script 왕복이 몇 초라, 안 기다려도 되는 자리에서는 기다리지 않는다. */
      if (!partGid[part] && part !== PARTS[0]) await loadPartGid().catch(() => ({}));
      /* 번호를 못 받았으면 **엉뚱한 탭**을 읽는다 (gviz 는 이름을 무시하고 첫 탭을 준다).
         다른 파트의 세팅명을 조용히 보여 주느니 그렇다고 말하고 멈춘다 — 조회와 같은 몸가짐이다. */
      if (!partGid[part] && part !== PARTS[0]) {
        throw new Error(`탭 번호를 못 받아 ${PARTS[0]} 탭이 올 수 있어 멈췄습니다. 잠시 뒤 다시 눌러 주세요`);
      }
      // 늘 새 것을 받아 온다 (담아 둔 목록을 먼저 띄우므로 기다리는 느낌이 없다)
      const response = await fetch(`${partUrl(part)}&_=${Date.now()}`);
      if (!response.ok) throw new Error(`HTTP ${response.status}`);
      table = parseCsv(await response.text());
    } catch (error) {
      if (state.part !== part) return undefined;
      /* 담아 둔 목록이 있으면 그대로 두고 왜 못 고쳤는지만 적는다 —
         조금 오래된 목록이 빈 상자보다 쓸모 있다. */
      setups = had
        ? { state: 'done', list: had, part: part, open: setups.open, busy: false,
          message: `다시 읽지 못했습니다 — ${error.message}` }
        : { state: 'error', list: [], part: part, open: true, busy: false,
          message: `[${part}] 탭을 못 읽었습니다 — ${error.message}` };
      return setupsDraw();
    }
    if (state.part !== part) return undefined;   // 기다리는 사이에 파트를 바꿨다

    const head = (table[0] || []).map((one) => tr(one));
    if (head.indexOf(COL.setup) < 0) {
      setups = { state: 'error', list: [], part: part, open: true, busy: false,
        message: head.indexOf(COL.event) >= 0
          ? `[${part}] 탭에 '${COL.setup}' 칸이 없습니다 — 시트 메뉴 [UTM → 전체 행 다시 계산] 을 한 번 눌러 주세요.`
          : `[${part}] 탭에서 머리글을 찾지 못했습니다 — 시트 공유 설정과 탭 이름을 확인해 주세요.` };
      return setupsDraw();
    }

    /* 한 세팅에 줄이 여럿이다 (소재마다 한 줄). 이름으로 묶으면서 **메타 줄이 몇 개인지**만
       센다 — 0 인 것은 골라도 조회가 빈손이라 보기에서 미리 가려 주어야 한다. */
    const seen = {};
    const list = [];
    for (let i = 1; i < table.length; i += 1) {
      const one = rowOf(head, table[i]);
      if (!one.setup) continue;
      const key = one.setup.toLowerCase();
      let hit = seen[key];
      if (!hit) { hit = { name: one.setup, meta: 0, all: 0 }; seen[key] = hit; list.push(hit); }
      hit.all += 1;
      if (isMeta(one.media)) hit.meta += 1;
    }
    list.reverse();   // 시트는 아래쪽이 최근이다 — 방금 적은 것이 맨 위로 온다

    setupsKeep(part, list);
    // 기다리는 사이에 닫았으면 열어 주지 않는다 (보던 것을 가로채지 않는다)
    setups = { state: 'done', list: list, part: part, open: setups.open, busy: false,
      message: list.length ? '' : `[${part}] 탭에 적힌 세팅명이 없습니다.` };
    return setupsDraw();
  };

  // 실행 전에 T&D 시트의 제목/문구를 미리 확인한다 (비어 있으면 광고 문구가 빈 채로 올라간다)
  /* T&D 시트에서 찾을 이름 — **세팅명**이다.
     한 행사에 세팅이 여럿 붙으면 행사명으로는 갈라지지 않아 파트 탭 조회(lookupSheet)를
     이미 세팅명으로 옮겨 두었다. T&D 도 같은 열쇠로 찾아야 두 조회가 어긋나지 않는다.
     세팅명이 비는 일은 없지만(조회 자체가 세팅명으로 돈다) 만약을 위해
     조회해 온 줄의 행사명으로 물러선다. */
  const tndKey = () => tr(state.setup) || tr((rows[selectedIdx] || rows[0] || {}).event);

  /* 어느 시트 · 어느 탭을 읽나 — **아래에 붙여 넣은 링크 그대로**다.
     예전에는 탭 이름을 '[DA] 메타' 로 못 박아 두어, 소재문구-메타처럼 다른 탭을
     가리키는 링크를 넣어도 늘 그 탭만 읽었다.
     링크에 gid(탭 번호)가 붙어 있으면 그 탭을, 없으면 예전처럼 [DA] 메타 를 읽는다.
     (gviz 는 sheet=이름 을 조용히 무시하고 첫 탭을 주기도 해서, 번호가 있으면 번호가 낫다) */
  const tndSource = () => {
    const url = tr(state.sheetUrl);
    const id = (url.match(/\/d\/([^/]+)/) || [])[1] || '';
    if (!id) return null;
    const gid = (url.match(/[#?&]gid=(\d+)/) || [])[1] || '';
    if (!gid) return { url: gvizUrl(id, TND_SHEET_NAME, 'json'), where: `[${TND_SHEET_NAME}] 탭` };
    return {
      url: `https://docs.google.com/spreadsheets/d/${id}/gviz/tq?tqx=out:json&headers=0`
        + `&gid=${encodeURIComponent(gid)}`,
      where: `링크가 가리키는 탭 (gid ${gid})`,
    };
  };

  /* 칸은 **머리글 이름으로** 찾는다. 탭마다 차례가 달라서다 —
       [DA] 메타     (빈칸) · 행사명 · 구좌 · 파일명 · 광고문구
       소재문구-메타   세팅명 · 행사명 · 매체 · 파일명 · 광고문구
     한 칸씩 밀려 있어 자리로 읽으면 세팅명 자리에 행사명이 잡힌다.
     머리글을 못 찾으면 예전 자리(행사명 B · 파일명 D · 광고문구 E)로 물러선다. */
  /* 머리글은 탭마다 조금씩 다르게 적혀 있다 —
       '광고문구 (피드65) (쇼핑57)' · '문구' · '광고 문구'
     그래서 이름을 여러 개 두고, **빈칸을 턴 뒤 앞머리로** 견준다. */
  const TND_COLS = {
    setup: ['세팅명'],
    event: ['행사명'],
    head: ['제목', '헤드라인', '타이틀'],
    file: ['파일명', '소재명'],
    body: ['광고문구', '소재문구', '문구', '카피', '본문'],
  };
  const tndFlat = (text) => String(text === undefined || text === null ? '' : text).replace(/\s/g, '');
  // 0 → A · 4 → E. 화면에 '문구는 E열에서 읽었습니다' 라고 적어 주려고 둔다.
  const tndAt = (at) => (at >= 0 ? String.fromCharCode(65 + at) + '열' : '(못 찾음)');
  const tndHead = (table) => {
    for (const row of table) {
      const cells = (row.c || []).map((one) => tndFlat(one && one.v ? one.v : ''));
      const at = {};
      Object.keys(TND_COLS).forEach((name) => {
        at[name] = cells.findIndex((one) => one
          && TND_COLS[name].some((want) => one.indexOf(tndFlat(want)) === 0));
      });
      if (at.setup >= 0 || at.event >= 0) return at;
    }
    return null;
  };

  const loadTnd = async () => {
    const source = tndSource();
    if (!source) { tnd = null; return render(); }
    tnd = { loading: true };
    render();
    try {
      const response = await fetch(source.url);
      if (!response.ok) throw new Error(`HTTP ${response.status}`);
      const raw = await response.text();
      const json = JSON.parse((raw.match(/\{[\s\S]*\}/) || [''])[0]);
      const table = (json.table && json.table.rows) || [];
      const head = tndHead(table);
      // 열쇠는 세팅명 칸. 그 칸이 없는 탭이면 행사명 칸으로 견준다.
      const keyAt = head ? (head.setup >= 0 ? head.setup : head.event) : 1;
      const keyNames = head && head.setup >= 0 ? TND_COLS.setup : TND_COLS.event;
      /* 문구는 **E열 고정**이다. 머리글 이름으로 찾아 봤더니 탭마다 조금씩 달라
         엉뚱한 칸을 집었다 — 쓰는 시트가 둘 다 E열에 문구를 두고 있어 자리로 못 박는다.
           [DA] 메타     (빈칸) · 행사명 · 구좌 · 파일명 · 광고문구
           소재문구-메타   세팅명 · 행사명 · 매체 · 파일명 · 광고문구
         제목은 이름으로 찾고, 못 찾으면 파일명 칸(대개 D)을 쓴다. */
      const headAt = head && head.head >= 0 ? head.head
        : (head && head.file >= 0 ? head.file : 3);
      const bodyAt = 4;
      /* 덩어리 이름과 세팅명을 견준다.
         ① 딱 맞으면 그것. ② 없으면 **느슨하게** 걸리는 것 —
            덩어리 이름이 세팅명을 품고 있거나(행사명 칸에 세팅명을 함께 적어 둔 경우),
            세팅명이 덩어리 이름으로 **시작**하거나('음쓰해방위크-1차' ⊃ '음쓰해방위크').
         '품고 있는지' 를 양쪽으로 다 보면 '1차' 같은 토막이 엉뚱한 줄에 걸린다.
         그래서 뒤쪽은 **앞에서부터**만 보고, 네 글자부터 본다.
         ③ 느슨하게 걸린 것이 **여럿이면 아무것도 고르지 않는다** — 어느 것이 맞는지
            우리는 모른다. 조용히 하나를 집으면 옆 세팅의 문구가 올라간다. */
      const key = tndKey().replace(/\s/g, '').toLowerCase();
      let hit = null;
      const loose = [];
      for (const row of table) {
        const cells = row.c || [];
        const cell = (at) => (at >= 0 && cells[at] && cells[at].v ? String(cells[at].v) : '');
        const name = cell(keyAt);
        if (!name || keyNames.some((want) => tndFlat(name) === tndFlat(want))) continue;   // 빈 줄 · 머리글 줄
        const bKey = name.replace(/\s/g, '').toLowerCase();
        const found = { headline: cell(headAt), body: cell(bodyAt), row: name.trim(),
          from: { head: tndAt(headAt), body: tndAt(bodyAt) } };
        if (key && bKey === key) { hit = found; break; }
        if (!key) continue;
        if (bKey.length >= 2 && bKey.includes(key)) loose.push(found);
        else if (bKey.length >= 4 && key.indexOf(bKey) === 0) loose.push(found);
      }
      if (hit) tnd = hit;
      else if (loose.length === 1) tnd = loose[0];
      else {
        tnd = { empty: true, where: source.where,
          many: loose.map((one) => one.row).filter((one, at, all) => all.indexOf(one) === at) };
      }
    } catch (error) {
      tnd = { error: error.message };
    }
    render();
  };

  /* 영상을 올린다. 브라우저가 4MB씩 잘라 보내고 서버가 그대로 메타에 넘긴다.
     다 보내면 메타가 인코딩할 때까지 기다린다 — 그 전에는 광고에 쓸 수 없다.
     표지(썸네일)는 같은 이름의 그림이 있으면 그것을, 없으면 메타가 뽑아 준 것을 쓴다. */
  /* 보내기와 기다리기를 나눴다. 예전에는 영상 하나를 보내고 → 인코딩을 기다리고 →
     광고를 만든 뒤에야 다음 영상을 보내기 시작했다. 이제는 영상들을 먼저 (동시에) 보내고,
     광고를 만들 차례가 오면 그때 인코딩이 끝났는지 본다 — 그 사이 메타는 이미 인코딩 중이다. */
  const sendVideo = async (pick, say) => {
    const started = await askOnce({ action: 'metaVideoStart', account: state.acct,
      fileSize: pick.size, fileName: pick.name });

    const piece = (from, upto) => {
      const end = Math.min(from + Math.min(upto > from ? upto - from : CHUNK, CHUNK), pick.size);
      return { end, text: readBase64(pick.file.slice(from, end), pick.name) };
    };
    let sent = 0;
    let at = started.start;
    let now = piece(at, started.end);
    let last = -1;
    while (at < pick.size) {
      const chunk = await now.text;
      const sending = askOnce({ action: 'metaVideoChunk', account: state.acct,
        session: started.session, offset: String(at), chunk: chunk, fileName: pick.name });
      // 보내는 동안 다음 조각을 미리 읽어 둔다 (메타가 다른 자리를 달라고 하면 버린다)
      const guess = now.end < pick.size ? piece(now.end, 0) : null;
      if (guess) guess.text.catch(() => {});   // 안 쓰고 버릴 때 오류가 새지 않게
      const moved = await sending;
      sent += 1;
      const pct = Math.min(Math.round((now.end / pick.size) * 100), 100);
      if (pct - last >= 20 || pct === 100) { say(`  ${pick.name} — ${pct}% 보냈습니다`); last = pct; }
      const next = Number(moved.start) || 0;
      if (next <= at) {
        throw new Error(`영상이 ${at} 바이트에서 더 나아가지 않습니다 — 다시 [광고 만들기] 를 눌러 주세요.`);
      }
      const to = Number(moved.end) || 0;
      at = next;
      if (at >= pick.size) break;
      now = guess && next === now.end && (!to || to - at >= guess.end - at) ? guess : piece(at, to);
    }
    await askOnce({ action: 'metaVideoFinish', account: state.acct,
      session: started.session, title: baseName(pick.name) });
    say(`  ${pick.name} — 다 보냈습니다 (조각 ${sent}개). 메타가 처리하는 중…`);
    return started.video;
  };

  // 인코딩이 끝나야 표지가 나오고 광고에 쓸 수 있다. 2초씩 서른 번(1분)까지 기다린다.
  const waitVideo = async (pick, videoId, say) => {
    let thumb = '';
    for (let turn = 0; turn < 30; turn += 1) {
      const ready = await askOnce({ action: 'metaVideoReady', video: videoId });
      thumb = ready.thumb || thumb;
      if (ready.ready) return { video: videoId, thumb: thumb };
      await wait(2000);
    }
    // 아직 처리 중이어도 광고는 만들어 둔다 (메타가 끝나면 저절로 돈다)
    say(`  ${pick.name} — 메타 처리가 길어집니다. 그대로 광고를 만듭니다.`);
    return { video: videoId, thumb: thumb };
  };

  /* 영상들을 VIDEO_LANES 개씩 동시에 보낸다. 소재마다 '보내기 약속' 을 돌려주고,
     광고를 만들 차례가 오면 그 약속을 기다린다. */
  const sendVideos = (list, say) => {
    const out = new Map();
    const queue = list.slice();
    const lane = async () => {
      while (queue.length) {
        const pick = queue.shift();
        const slot = out.get(pick);
        say(`[영상] ${pick.name} (${kb(pick.size)}) 올리는 중…`);
        try { slot.done(await sendVideo(pick, say)); } catch (error) { slot.fail(error); }
      }
    };
    list.forEach((pick) => {
      const slot = {};
      slot.promise = new Promise((done, fail) => { slot.done = done; slot.fail = fail; });
      slot.promise.catch(() => {});   // 기다리는 쪽에서 받는다 (여기서는 조용히)
      out.set(pick, slot);
    });
    for (let at = 0; at < Math.min(VIDEO_LANES, list.length); at += 1) lane();
    return out;
  };

  /* 광고를 만든다. 캠페인 · 광고세트를 한 번 만들고(metaMake), 소재마다 한 번씩
     크리에이티브 + 광고를 만든다(metaAd). 소재마다 나눠 부르는 까닭은 Apps Script 가
     한 번에 6분까지만 돌기 때문이다 — 카카오 광고 세팅도 같은 이유로 그렇게 한다.
     한 건이 실패해도 멈추지 않고 다음 소재로 간다. 무엇이 됐고 무엇이 안 됐는지 줄줄이 적는다. */
  const make = async () => {
    attempted = true;
    if (problems().length) return render();

    const feeds = adPicks();
    work = { running: true, done: 0, total: feeds.length, lines: [], failed: 0, adset: '' };
    render();

    const say = (line) => { work.lines.push(line); render(); };

    let base;
    try {
      base = await askSheet({
        action: 'metaMake', account: state.acct,
        campaignName: tr(state.campaignName), adsetName: tr(state.adsetName),
        objective: CAMPAIGN_OBJECTIVE[state.objective] || 'OUTCOME_SALES',
        optGoal: (OPTIMIZATION[state.objective] || OPTIMIZATION['구매']).opt,
        billEvent: (OPTIMIZATION[state.objective] || OPTIMIZATION['구매']).bill,
        budget: parseInt(digitsOf(state.budget), 10) || 0,
        budgetType: state.budgetType, startAt: state.startAt, endAt: state.endAt,
        gender: state.gender, ageMin: state.ageMin, ageMax: state.ageMax,
        pageId: identityOf(state.identity).page, igId: identityOf(state.identity).ig,
      });
    } catch (error) {
      work.running = false;
      work.failed = feeds.length;
      return say(`[멈춤] ${error.message}`);
    }

    (base.log || []).forEach(say);
    work.adset = base.adset || '';
    const already = base.adNames || [];

    // 영상은 미리 (동시에) 보내기 시작한다. 이미 있는 광고의 영상은 보내지 않는다.
    const uploads = sendVideos(feeds.filter((pick) => pick.kind === 'video'
      && already.indexOf(adNameOf(pick)) < 0), say);

    for (const pick of feeds) {
      const name = adNameOf(pick);
      if (already.indexOf(name) >= 0) {
        work.done += 1;
        say(`[건너뜀 · 이미 있음] ${name}`);
        continue;
      }
      const vertical = storyFor(pick);
      try {
        // 영상이면 먼저 올린다. 그 사이 표지로 쓸 그림(같은 이름의 jpg)도 함께 싣는다.
        let video = '';
        let thumbUrl = '';
        let source = pick;
        if (pick.kind === 'video') {
          const videoId = await uploads.get(pick).promise;
          const up = await waitVideo(pick, videoId, say);
          video = up.video;
          thumbUrl = up.thumb;
          source = thumbOf(pick) || null;
        }
        const image = source ? await readBase64(source.file) : '';
        const story = vertical ? await readBase64(vertical.file) : '';
        const made = await askSheet({
          action: 'metaAd', account: state.acct, adset: base.adset,
          name: name, landing: landingOf(pick), cta: state.cta,
          headline: (tnd && tnd.headline) || '', body: (tnd && tnd.body) || '',
          fileName: source ? source.name : pick.name, image: image,
          video: video, thumbUrl: thumbUrl,
          storyFileName: vertical ? vertical.name : '', story: story,
          pageId: identityOf(state.identity).page, igId: identityOf(state.identity).ig,
        });
        work.done += 1;
        say(made.skipped
          ? `[건너뜀 · 이미 있음] ${name}`
          : `[완료] ${name}${made.video ? ' (영상)' : (made.vertical ? ' (세로 포함)' : '')} · 광고 ${made.ad}`);
      } catch (error) {
        work.done += 1;
        work.failed += 1;
        say(`[실패] ${name} — ${error.message}`);
      }
    }

    work.running = false;
    const done = work.total - work.failed;
    if (done) addHistory(tr(state.campaignName));
    say(work.failed
      ? `끝났습니다 — ${done}건 성공 · ${work.failed}건 실패. 모두 일시중지(PAUSED) 상태입니다.`
      : `끝났습니다 — ${done}건 모두 만들었습니다. 일시중지(PAUSED) 상태이니 Ads Manager 에서 확인 후 켜 주세요.`);
  };

  // 실행은 다른 곳에서 일어나므로, 원본이 실행 도중에야 냈던 오류를 여기서 미리 잡는다
  const problems = () => {
    const list = [];
    const min = parseInt(state.ageMin, 10);
    const max = parseInt(state.ageMax, 10);
    if (!state.acct) list.push('광고 계정을 선택하세요.');
    if (!tr(state.setup)) list.push('세팅명을 입력하세요.');
    if (!rows.length) list.push('[시트 조회] 를 눌러 소재 대응표를 먼저 만드세요. 없으면 광고명과 랜딩 URL 이 비어 들어갑니다.');
    if (!tr(state.sheetUrl)) list.push('구글시트 URL(T&D) 을 입력하세요. 없으면 제목·문구가 빈 채로 올라갑니다.');
    if (!adPicks().length) {
      list.push("소재 파일을 넣으세요. (이름에 '세로' 가 든 파일만 있으면 짝지을 기본 소재가 없습니다)");
    }
    if (!tr(state.campaignName)) list.push('캠페인명을 입력하세요.');
    if (!tr(state.adsetName)) list.push('광고그룹명을 입력하세요.');
    if (!(parseInt(digitsOf(state.budget), 10) > 0)) list.push('예산을 입력하세요. (0원 불가)');
    if (!state.startAt) list.push('시작일시를 지정하세요.');
    if (state.budgetType === 'lifetime' && !state.endAt) list.push('총예산을 쓰려면 종료일시를 반드시 지정해야 합니다.');
    if (state.startAt && state.endAt && state.endAt <= state.startAt) list.push('종료일시가 시작일시보다 빠르거나 같습니다.');
    if (!(min >= 13) || !(max >= min)) list.push('연령은 13세 이상, 최소 연령 ≤ 최대 연령으로 넣어주세요.');
    return list;
  };

  /* 날짜 칸 + 시각 칸. 둘 다 **마우스로 고르기와 키보드로 적기가 다 된다** —
     날짜는 달력 고르개가 붙어 있고, 시각은 30분 단위 목록(datalist)이 붙어 있다.
     시각을 type="time" 으로 두지 않는 까닭은 그것도 브라우저 말을 따라 오전/오후로
     그려지기 때문이다. 글자 칸 + 목록이면 늘 24시간이면서 고르기도 된다.

     칸 이름은 data-part 가 아니라 **data-when** 이다. data-part 는 파트 버튼
     (세일즈마케팅 · 더플렌더_파트 …)이 이미 쓰고 있어서, 같은 이름을 붙였더니
     칸을 누르는 순간 파트를 바꾼 것으로 보고 화면을 다시 그렸다. */
  const timeChoices = () => {
    const out = [];
    for (let at = 0; at < 24 * 60; at += 30) out.push(`${pad2(Math.floor(at / 60))}:${pad2(at % 60)}`);
    return out;
  };

  /* 시각 고르개. datalist 를 썼더니 화살표가 브라우저마다 안 보여 고르는 길이 있는 줄도
     몰랐다. 그래서 **캠페인명 고르개와 같은 방식**으로 바꾼다 — 화살표를 누르면 목록이
     펼쳐지고, 그냥 칸에 숫자를 쳐도 된다. */
  const whenBox = (key) => {
    const [day, time] = whenParts(state[key]);
    const open = whenOpen === key;
    return `<span class="setup-when">
      <input type="date" data-field="${key}" data-when="day" value="${escapeHtml(day)}">
      <span class="setup-time setup-combo">
        <span class="setup-combo-row">
          <input type="text" data-field="${key}" data-when="time" value="${escapeHtml(time)}"
            inputmode="numeric" maxlength="5" placeholder="14:30"
            title="24시간으로 적거나 화살표를 눌러 고릅니다 (예: 14:30)">
          <button type="button" class="setup-combo-toggle${open ? ' is-open' : ''}"
            data-timepick="${key}" title="시각 고르기"><i data-lucide="chevron-${open ? 'up' : 'down'}"></i></button>
        </span>
        ${open ? `<div class="setup-combo-list"><ul class="setup-combo-items">${timeChoices()
          .map((one) => `<li><button type="button" data-time="${one}" data-timefor="${key}"${one === time ? ' class="is-on"' : ''}><b>${one}</b></button></li>`)
          .join('')}</ul></div>` : ''}
      </span>
    </span>`;
  };

  // 채워야 할 목록. 늘 자리를 두고 안쪽만 바꿔 끼운다 — 일시를 적는 중에 화면을
  // 통째로 다시 그리면 적던 칸이 날아간다.
  const issuesInner = () => {
    const list = attempted ? problems() : [];
    if (!list.length) return '';
    return `<b>아래를 먼저 채워주세요</b><ul>${list.map((issue) => `<li>${escapeHtml(issue)}</li>`).join('')}</ul>`;
  };

  const addHistory = (name) => {
    if (!name) return;
    const at = new Date().toLocaleString('ko-KR');
    const found = history.find((entry) => entry.name === name);
    if (found) found.at = at;
    else history.unshift({ name, at, acct: acctLabel() });
    history = history.slice(0, 50);
    saveHistory();
  };

  // 메타 광고관리자 (열 구성까지 붙은 주소 그대로)
  const ADS_MANAGER = 'https://adsmanager.facebook.com/adsmanager/manage/campaigns'
    + '?act=370223898721955&business_id=717291962829829&global_scope_id=717291962829829'
    + '&columns=name%2Cdelivery%2Crecommendations_guidance%2Cattribution_setting%2Cresults'
    + '%2Ccost_per_result%2Cbudget%2Cspend%2Cimpressions%2Creach%2Cfrequency'
    + '%2Cunique_actions%3Alink_click%2Cactions%3Aoffsite_conversion.fb_pixel_purchase'
    + '%2Cschedule%2Cend_time%2Cbid%2Clast_significant_edit%2Cquality_score_organic'
    + '%2Cquality_score_ectr%2Cquality_score_ecvr%2Ccampaign_name'
    + '&attribution_windows=default';

  // ── 화면 ─────────────────────────────────────────────────────────
  const pills = (attr, items, current) => `<div class="setup-pills">${items
    .map(([label, value]) => `<button type="button" class="setup-pill${value === current ? ' is-on' : ''}" data-${attr}="${escapeHtml(value)}">${escapeHtml(label)}</button>`)
    .join('')}</div>`;

  const textField = (field, label, { hint = '', required = false, placeholder = '', wide = false } = {}) => `
    <label${wide ? ' class="tool-wide"' : ''}><span${required ? ' class="setup-req"' : ''}>${escapeHtml(label)}</span>${hint ? `<small class="setup-hint">${escapeHtml(hint)}</small>` : ''}
      <input type="text" data-field="${field}" value="${escapeHtml(state[field])}" placeholder="${escapeHtml(placeholder)}">
    </label>`;

  /* 캠페인명 고르개 — 화살표를 누르면 고른 계정에서 켜져 있는 캠페인을 보여 준다.
     손으로 적으면 도는 캠페인과 한 글자가 달라 같은 캠페인이 하나 더 생기기 때문이다.
     적어 둔 글자가 있으면 그것으로 목록을 좁힌다 (맞는 것이 없으면 그냥 다 보여 준다). */
  const campaignPicks = () => {
    if (campaigns.acct !== state.acct) return [];
    const typed = tr(state.campaignName).toLowerCase();
    if (!typed) return campaigns.list;
    // 이미 목록에 있는 이름을 그대로 적어 두었다면(골랐다면) 좁히지 않는다 — 나머지도 보여야 바꿔 고른다
    if (campaigns.list.some((one) => tr(one.name).toLowerCase() === typed)) return campaigns.list;
    const near = campaigns.list.filter((one) => tr(one.name).toLowerCase().indexOf(typed) >= 0);
    return near.length ? near : campaigns.list;
  };

  const comboInner = () => {
    if (campaigns.state === 'loading') return '<p class="setup-combo-empty">켜져 있는 캠페인을 읽는 중…</p>';
    if (campaigns.state === 'error') return `<p class="setup-combo-empty is-warn">${escapeHtml(campaigns.message)}</p>`;
    const list = campaignPicks();
    const narrowed = list.length < campaigns.list.length;
    return `<div class="setup-combo-head">
        <b>켜져 있는 캠페인 ${campaigns.list.length}개${narrowed ? ` · 적은 글자에 맞는 것 ${list.length}개` : ''}</b>
        <button type="button" class="setup-combo-refresh">다시 읽기</button>
      </div>
      ${list.length
        ? `<ul class="setup-combo-items">${list.map((one) => `<li><button type="button" data-campaign="${escapeHtml(one.name)}"${tr(one.name) === tr(state.campaignName) ? ' class="is-on"' : ''}><b>${escapeHtml(one.name)}</b><small>${escapeHtml(OBJECTIVE_LABEL[one.objective] || one.objective || '')}</small></button></li>`).join('')}</ul>`
        : `<p class="setup-combo-empty">${escapeHtml(campaigns.message || '켜져 있는 캠페인이 없습니다.')}</p>`}`;
  };

  /* 적는 칸에 들어서기만 해도 보기를 연다. 화살표를 찾아 누르게 하는 것은
     한 번 더 묻는 일이다 — 칸을 고르는 순간 하려던 일이 그것뿐이다.
     다시 그리면 칸이 통째로 새로 만들어져 적던 자리(커서)를 잃으므로 되돌려 둔다. */
  const openSetups = async () => {
    const was = adSetup.querySelector('[data-field="setup"]');
    const at = was ? was.selectionStart : null;
    await loadSetups(false);
    const now = adSetup.querySelector('[data-field="setup"]');
    if (!now || now === document.activeElement) return;
    now.focus();
    if (at !== null) { try { now.setSelectionRange(at, at); } catch (ignore) { /* 못 되돌려도 적을 수는 있다 */ } }
  };

  // 적은 글자에 맞는 것만 좁혀 본다 (캠페인명 고르개와 같은 몸가짐)
  const setupChoices = () => {
    if (setups.part !== state.part) return [];
    const typed = tr(state.setup).toLowerCase();
    if (!typed) return setups.list;
    if (setups.list.some((one) => one.name.toLowerCase() === typed)) return setups.list;
    const near = setups.list.filter((one) => one.name.toLowerCase().indexOf(typed) >= 0);
    return near.length ? near : setups.list;
  };

  /* 보기에는 **세팅명만** 둔다. 행사명까지 적으니 한 줄이 길어 이름이 묻혔다.
     다만 메타 줄이 0인 것은 골라도 조회가 빈손으로 오므로 그것만 짧게 남긴다. */
  const setupNote = (one) => (one.meta ? '' : '메타 줄 없음');

  const setupInner = () => {
    if (setups.state === 'loading') return '<p class="setup-combo-empty">시트의 세팅명을 읽는 중…</p>';
    if (setups.state === 'error') return `<p class="setup-combo-empty is-warn">${escapeHtml(setups.message)}</p>`;
    const list = setupChoices();
    const narrowed = list.length < setups.list.length;
    return `<div class="setup-combo-head">
        <b>[${escapeHtml(setups.part)}] 탭의 세팅명 ${setups.list.length}개${narrowed ? ` · 적은 글자에 맞는 것 ${list.length}개` : ''}${setups.busy ? ' · 다시 읽는 중…' : ''}</b>
        <button type="button" class="setup-combo-refresh" data-setupre>다시 읽기</button>
      </div>
      ${setups.message && setups.list.length ? `<p class="setup-combo-empty is-warn">${escapeHtml(setups.message)}</p>` : ''}
      ${list.length
    ? `<ul class="setup-combo-items">${list.map((one) => `<li><button type="button" data-setupname="${escapeHtml(one.name)}"${one.name.toLowerCase() === tr(state.setup).toLowerCase() ? ' class="is-on"' : ''}><b>${escapeHtml(one.name)}</b><small${one.meta ? '' : ' class="is-none"'}>${escapeHtml(setupNote(one))}</small></button></li>`).join('')}</ul>`
    : `<p class="setup-combo-empty">${escapeHtml(setups.message || '세팅명이 없습니다.')}</p>`}`;
  };

  const campaignField = () => `
    <div class="setup-field tool-wide setup-combo setup-combo-campaign">
      <span class="setup-req">캠페인명<small class="setup-hint">시트 조회 시 자동 입력 · 화살표를 누르면 계정에서 켜져 있는 캠페인을 가져옵니다</small></span>
      <div class="setup-combo-row">
        <input type="text" data-field="campaignName" value="${escapeHtml(state.campaignName)}" placeholder="시트 조회 후 자동 입력 또는 직접 입력">
        <button type="button" class="setup-combo-toggle${campaigns.open ? ' is-open' : ''}" title="켜져 있는 캠페인 고르기"><i data-lucide="chevron-${campaigns.open ? 'up' : 'down'}"></i></button>
      </div>
      ${campaigns.open ? `<div class="setup-combo-list">${comboInner()}</div>` : ''}
    </div>`;

  const sheetTable = () => {
    if (lookup.state === 'loading') return '<p class="tool-empty">시트를 읽는 중…</p>';
    if (lookup.state === 'error') return `<p class="setup-alert">${escapeHtml(lookup.message)}</p>`;
    if (lookup.state === 'idle') return '';
    if (!rows.length) return `<p class="tool-empty">${escapeHtml(lookup.message || '일치하는 데이터 없음')}</p>`;
    return `<div class="tool-table-wrap"><table class="tool-table setup-table">
      <thead><tr><th>파일명</th><th>광고소재명</th><th>${escapeHtml(urlTypeLabel())}</th></tr></thead>
      <tbody>${rows.map((row, i) => `<tr data-row="${i}"${i === selectedIdx ? ' class="is-picked"' : ''}>
        <td><span class="setup-code">${i + 1}. ${escapeHtml(row.msgCode)}</span></td>
        <td>${escapeHtml(row.adName) || '<span class="tool-blank">-</span>'}</td>
        <td class="setup-url">${escapeHtml(urlOf(row, state.urlType)) || '<span class="tool-blank">-</span>'}</td>
      </tr>`).join('')}</tbody>
    </table></div>
    <p class="setup-note">행을 누르면 캠페인명 · 광고그룹명 · 랜딩 URL 이 그 행 값으로 채워집니다. 실제 광고명은 소재 파일 이름에 든 시트 파일명으로 다시 짝지어집니다.</p>`;
  };

  const tndBox = () => {
    if (!tnd) return '';
    if (tnd.loading) return '<div class="setup-tnd">T&amp;D 확인 중…</div>';
    /* 예전에는 '스크립트가 실행할 때 다시 읽는다' 고 적어 두었는데, 지금은 여기서 읽은
       값이 그대로 광고에 올라간다 (make 가 tnd.headline · tnd.body 를 그대로 보낸다).
       못 읽었으면 빈 채로 올라가므로 그렇다고 말해 준다. */
    if (tnd.error) return `<div class="setup-tnd is-warn">T&amp;D 미리보기 실패 (${escapeHtml(tnd.error)}) — 이대로 실행하면 제목·문구가 빈 채로 올라갑니다. 시트 URL·공유 설정을 확인해 주세요.</div>`;
    if (tnd.empty) {
      /* 여럿이 비슷하게 걸리면 어느 것이 맞는지 우리는 모른다 —
         걸린 이름을 그대로 보여 주고 사람이 시트를 맞추게 한다. */
      const many = (tnd.many || []).slice(0, 6);
      const why = many.length
        ? `를 하나로 못 골랐습니다. 비슷하게 걸린 줄 — ${escapeHtml(many.join(' · '))}. 시트의 세팅명을 정확히 맞춰 주세요.`
        : '를 찾지 못했습니다.';
      return `<div class="setup-tnd is-warn"><b>${escapeHtml(tnd.where || TND_SHEET_NAME)}</b> 에서 세팅명 <b>${escapeHtml(tndKey())}</b> ${why} 이대로 실행하면 제목·문구가 빈 채로 올라갑니다.</div>`;
    }
    const from = tnd.from || {};
    const spot = (at) => (at ? `<small class="setup-tnd-at">${escapeHtml(at)}</small>` : '');
    /* 어느 줄 · 어느 칸에서 읽었는지 **늘** 적는다. 값이 이상할 때
       엉뚱한 줄을 봤는지 엉뚱한 칸을 봤는지 화면에서 바로 가려진다. */
    return `<div class="setup-tnd">
      <div><b>제목</b><span>${escapeHtml(tnd.headline) || '<i>비어 있음</i>'}${spot(from.head)}</span></div>
      <div><b>문구</b><span>${escapeHtml(tnd.body.slice(0, 160))}${tnd.body.length > 160 ? '…' : ''}${escapeHtml(tnd.body) ? '' : '<i>비어 있음</i>'}${spot(from.body)}</span></div>
      ${tnd.row ? `<div><b>줄</b><span>${escapeHtml(tnd.row)}</span></div>` : ''}
    </div>`;
  };

  const kb = (size) => (size > 1024 * 1024
    ? `${(size / 1024 / 1024).toFixed(1)}MB` : `${Math.round(size / 1024)}KB`);

  const pickBox = () => {
    const feeds = adPicks();
    return `<div class="setup-drop${picks.length ? ' has-file' : ''}">
        <input type="file" id="setup-files" accept="image/png,image/jpeg,video/mp4,video/quicktime" multiple hidden>
        <label for="setup-files" class="tool-add"><i data-lucide="image-plus"></i>소재 파일 넣기</label>
        <input type="file" id="setup-folder" webkitdirectory directory multiple hidden>
        <label for="setup-folder" class="tool-copy"><i data-lucide="folder-open"></i>폴더 통째로 넣기</label>
        <span>이 칸에 <b>끌어다 놓아도</b> 됩니다 · jpg · png · mp4 · mov</span>
      </div>
      ${pickNote ? `<p class="setup-note">${pickNote}</p>` : ''}
      ${picks.length ? `<ul class="setup-picks">${picks.map((pick, i) => `<li${pick.story || isThumb(pick) ? ' class="is-story"' : ''}>
        <b>${escapeHtml(pick.name)}</b>
        <small>${pick.story ? '세로 — 스토리 · 릴스에 쓰입니다'
          : isThumb(pick) ? '표지 — 같은 이름의 영상에 쓰입니다'
          : (pick.kind === 'video' ? '영상 · ' : '')
            + (pick.row ? `광고명 ${escapeHtml(adNameOf(pick))}` : '<i>시트에서 못 찾음 — 파일 이름이 광고명이 됩니다</i>')}</small>
        <em>${kb(pick.size)}</em>
        <button type="button" class="setup-pick-drop" data-pick="${i}" title="빼기">×</button>
      </li>`).join('')}</ul>
      <p class="setup-note">광고 ${feeds.length}건이 만들어집니다${picks.length - feeds.length
        ? ` (세로 · 표지 ${picks.length - feeds.length}개는 짝지어 함께 올라갑니다)` : ''}.
        영상은 표지가 필요합니다 — 같은 이름의 jpg 를 함께 놓으면 그것을 쓰고, 없으면 메타가 뽑아 줍니다.</p>`
      : ''}`;
  };

  const workBox = () => {
    if (!work) return '';
    const done = work.total ? Math.round((work.done / work.total) * 100) : 0;
    return `<div class="setup-work${work.running ? ' is-running' : (work.failed ? ' is-warn' : ' is-done')}">
      <div class="setup-work-head">
        <b>${work.running ? '만드는 중…' : (work.failed ? `${work.total - work.failed}건 성공 · ${work.failed}건 실패` : '다 만들었습니다')}</b>
        <span>${work.done} / ${work.total}</span>
      </div>
      <div class="setup-work-bar"><i style="width:${done}%"></i></div>
      <ol class="setup-work-lines">${work.lines.map((line) => `<li${/\[실패\]|\[멈춤\]/.test(line) ? ' class="is-bad"' : ''}>${escapeHtml(line)}</li>`).join('')}</ol>
    </div>`;
  };

  const render = () => {
    adSetup.innerHTML = `
      <div class="tool-head">
        <h2>메타 광고 세팅</h2>
        <p>소재를 끌어다 놓고 [광고 만들기] 를 누르면 캠페인 · 광고세트 · 광고가 바로 만들어집니다.
        메타 토큰은 브라우저에 두지 않습니다 — 그림만 보내고 메타 API 는 서버(Apps Script)가 부릅니다.
        광고는 예전과 똑같이 항상 <b>일시중지(PAUSED)</b> 상태로 만들어집니다.</p>
      </div>

      <section class="tool-card">
        <h3>적재 시트 파트<small>[${escapeHtml(state.part)}] 탭에서 찾습니다</small></h3>
        ${pills('part', PARTS.map((value) => [value, value]), state.part)}
        <p class="setup-note">파일명 도구가 적재하는 시트의 파트 탭입니다. 파트를 바꾸면 조회 결과는 지워집니다.</p>
      </section>

      <section class="tool-card">
        <h3><span class="setup-req">광고 계정</span>${state.acct ? `<small>${escapeHtml(acctLabel())} · ${escapeHtml(state.acct)}</small>` : ''}</h3>
        ${pills('acct', ACCOUNTS, state.acct)}
        <div class="setup-field">
          <span>대표 계정<small class="setup-hint">광고를 게시할 페이지 · 인스타 계정 · ${escapeHtml(identityOf(state.identity).handle)}</small></span>
          ${pills('identity', IDENTITIES.map(([label]) => [label, label]), state.identity)}
        </div>
      </section>

      <section class="tool-card">
        <h3>소재 / T&amp;D</h3>
        <div class="setup-row">
          <div class="setup-field"><span>목적<small class="setup-hint">시트 목적열 필터 · 다시 누르면 해제</small></span>${pills('purpose', PURPOSES.map(([label]) => [label, label]), state.purpose)}</div>
          <div class="setup-field"><span>URL 유형<small class="setup-hint">랜딩 URL 로 쓸 열</small></span>${pills('urltype', URL_TYPES.map(([value, label]) => [label, value]), state.urlType)}</div>
        </div>
        <div class="setup-field setup-promo">
          <span class="setup-req">세팅명<small class="setup-hint">칸을 누르면 [${escapeHtml(state.part)}] 탭에 적힌 세팅명을 가져옵니다 · 제품을 고르면 그 제품 줄만 봅니다</small></span>
          <div class="setup-promo-row">
            <select data-field="product" class="setup-product">${productOptions(state.product)}</select>
            <span class="setup-combo setup-combo-setup">
              <span class="setup-combo-row">
                <input type="text" data-field="setup" value="${escapeHtml(state.setup)}" placeholder="고르거나 직접 적습니다 (예: 음쓰해방위크-1차)">
                <button type="button" class="setup-combo-toggle${setups.open ? ' is-open' : ''}" data-setuppick title="시트에 적힌 세팅명 고르기"><i data-lucide="chevron-${setups.open ? 'up' : 'down'}"></i></button>
              </span>
              ${setups.open ? `<div class="setup-combo-list">${setupInner()}</div>` : ''}
            </span>
            <button type="button" class="tool-add setup-lookup"${lookup.state === 'loading' ? ' disabled' : ''}><i data-lucide="search"></i>시트 조회</button>
          </div>
        </div>
        ${sheetTable()}
        ${tndBox()}
        <div class="tool-grid setup-grid">
          ${textField('sheetUrl', '구글시트 URL (T&D)', { required: true, wide: true,
    hint: '링크가 가리키는 탭을 그대로 읽습니다 — 볼 탭을 열어 둔 채 주소창을 복사하세요',
    placeholder: 'https://docs.google.com/spreadsheets/d/…#gid=…' })}
        </div>
      </section>

      <section class="tool-card">
        <h3><span class="setup-req">소재</span>${picks.length ? `<small>${picks.length}개</small>` : ''}</h3>
        ${pickBox()}
      </section>

      <section class="tool-card">
        <h3>광고세트</h3>
        <div class="tool-grid setup-grid">
          ${campaignField()}
          ${textField('adsetName', '광고그룹명', { required: true, hint: '시트 조회 시 자동 입력', placeholder: '[always]30-49_interestTarget_officialWebsite_', wide: true })}
        </div>
        <div class="tool-grid setup-grid">
          <div class="setup-field">
            <span class="setup-req">예산</span>
            <div class="setup-budget">
              <select data-field="budgetType"><option value="daily"${state.budgetType === 'daily' ? ' selected' : ''}>일예산</option><option value="lifetime"${state.budgetType === 'lifetime' ? ' selected' : ''}>총예산</option></select>
              <input type="text" data-field="budget" inputmode="numeric" value="${escapeHtml(state.budget)}" placeholder="1,000,000">
              <em>원</em>
            </div>
            <small class="setup-kor">${escapeHtml(budgetKorean())}</small>
          </div>
          <label>목적<small class="setup-hint">캠페인 최적화 기준</small>
            <select data-field="objective">${OBJECTIVES.map((value) => `<option${value === state.objective ? ' selected' : ''}>${escapeHtml(value)}</option>`).join('')}</select>
          </label>
          <label>행동 유도 버튼
            <select data-field="cta">${CTAS.map(([value, label]) => `<option value="${value}"${value === state.cta ? ' selected' : ''}>${escapeHtml(label)}</option>`).join('')}</select>
          </label>
        </div>
        <div class="tool-grid setup-grid">
          <label><span class="setup-req">시작일시</span>${whenBox('startAt')}</label>
          <label>종료일시<small class="setup-hint">비우면 계속 게재 · 총예산이면 필수</small>${whenBox('endAt')}</label>
        </div>
        <div class="tool-grid setup-grid">
          <label>타겟 성별<select data-field="gender">${GENDERS.map((value) => `<option${value === state.gender ? ' selected' : ''}>${escapeHtml(value)}</option>`).join('')}</select></label>
          <label>최소 연령<input type="number" data-field="ageMin" min="13" max="65" value="${escapeHtml(state.ageMin)}"></label>
          <label>최대 연령<input type="number" data-field="ageMax" min="13" max="65" value="${escapeHtml(state.ageMax)}"></label>
        </div>
      </section>

      <section class="tool-card">
        <h3>만들기</h3>
        <div class="setup-run">
          <button type="button" class="tool-add setup-go"${work && work.running ? ' disabled' : ''}><i data-lucide="rocket"></i>${work && work.running ? '만드는 중…' : '광고 만들기'}</button>
          <small>캠페인 · 광고세트 · 광고를 여기서 바로 만듭니다. 모두 <b>일시중지(PAUSED)</b> 로 만들어지니, Ads Manager 에서 보고 사람이 켭니다.</small>
        </div>
        <div class="setup-issues">${issuesInner()}</div>
        ${workBox()}
      </section>

      <section class="tool-card">
        <div class="tool-list-head">
          <h3>만든 캠페인 <small>${history.length}건</small></h3>
          <div class="tool-list-actions"><button type="button" class="tool-clear setup-hist-clear"${history.length ? '' : ' disabled'}>기록 비우기</button></div>
        </div>
        ${history.length
          ? `<ul class="setup-hist">${history.map((entry) => `<li><a href="${escapeHtml(ADS_MANAGER)}"
            target="_blank" rel="noopener" title="메타 광고관리자에서 열기">
            <span><b>${escapeHtml(entry.name)}</b><small>${escapeHtml(entry.acct || '')}${entry.acct ? ' · ' : ''}${escapeHtml(entry.at)}</small></span>
            <i data-lucide="external-link"></i></a></li>`).join('')}</ul>`
          : '<p class="tool-empty">아직 만든 캠페인이 없습니다.</p>'}
      </section>

      <div class="tool-footer">
        <button type="button" class="tool-reset setup-reset"><i data-lucide="rotate-ccw"></i>입력값 비우기</button>
        <small>파트 · 시트 URL · 행사명은 남겨둡니다. 넣어 둔 소재와 나머지 입력값을 되돌립니다.</small>
      </div>`;
    lucide.createIcons();
  };

  /* 넣은 소재. change 는 파일 · 폴더 칸에서만 오고, 나머지 칸은 아래 리스너가 맡는다.
     폴더 칸(webkitdirectory)은 그 폴더의 **모든 파일**을 준다 — 소재가 아닌 것은
     addFiles 가 걸러내므로, 몇 개를 받아 몇 개를 썼는지만 적어 준다. */
  adSetup.addEventListener('change', (event) => {
    const id = event.target.id;
    if (id !== 'setup-files' && id !== 'setup-folder') return;
    const picked = Array.from(event.target.files || []);
    const before = picks.length;
    addFiles(picked);
    if (id === 'setup-folder') {
      const folder = String((picked[0] || {}).webkitRelativePath || '').split('/')[0];
      const added = picks.length - before;
      pickNote = added
        ? `<b>${escapeHtml(folder)}</b> 폴더에서 소재 ${added}개를 넣었습니다 (파일 ${picked.length}개 중).`
        : `<b>${escapeHtml(folder)}</b> 폴더에는 넣을 소재가 없습니다 — jpg · png · mp4 · mov 만 받습니다 (파일 ${picked.length}개를 봤습니다).`;
      render();
    }
    event.target.value = '';   // 같은 것을 다시 골라도 change 가 오게 비운다
  });

  // 탐색기에서 끌어다 놓기. 기본 동작(파일을 브라우저 탭으로 여는 것)을 막아야 한다.
  adSetup.addEventListener('dragover', (event) => {
    if (!event.target.closest('.setup-drop')) return;
    event.preventDefault();
    event.target.closest('.setup-drop').classList.add('is-over');
  });
  adSetup.addEventListener('dragleave', (event) => {
    const box = event.target.closest('.setup-drop');
    if (box) box.classList.remove('is-over');
  });
  adSetup.addEventListener('drop', (event) => {
    if (!event.target.closest('.setup-drop')) return;
    event.preventDefault();
    addFiles(event.dataTransfer && event.dataTransfer.files);
  });

  /* 날짜 칸 · 시각 칸을 모아 state 에 담는다. 담아 두는 값은 늘 한 덩어리라
     (YYYY-MM-DDTHH:mm) 보내는 쪽은 예전과 똑같다. 날짜를 비우면 통째로 비운다. */
  const whenType = (field) => {
    const box = field.closest('.setup-when');
    if (!box) return;
    const dayAt = box.querySelector('[data-when="day"]');
    const timeAt = box.querySelector('[data-when="time"]');
    const day = tr(dayAt && dayAt.value);
    const time = timeFix(timeAt && timeAt.value);
    state[field.dataset.field] = day ? `${day}T${time || '00:00'}` : '';
    save();
    // 채워야 할 목록만 고쳐 끼운다 (적던 칸은 그대로 둔다)
    const issues = adSetup.querySelector('.setup-issues');
    if (issues) issues.innerHTML = issuesInner();
  };

  // 텍스트 칸은 다시 그리지 않는다 (입력 중 커서가 튀지 않도록)
  adSetup.addEventListener('input', (event) => {
    const field = event.target.closest('[data-field]');
    if (!field) return;
    if (field.dataset.when) return whenType(field);
    if (field.tagName === 'SELECT') return;
    if (field.dataset.field === 'budget') {
      const raw = digitsOf(field.value);
      field.value = raw ? commaNum(parseInt(raw, 10)) : '';
      state.budget = field.value;
      const kor = adSetup.querySelector('.setup-kor');
      if (kor) kor.textContent = budgetKorean();
    } else {
      state[field.dataset.field] = field.value;
    }
    // 캠페인 고르개가 열려 있으면 적는 대로 목록을 좁힌다.
    // 입력칸까지 다시 그리면 적던 자리(커서)가 튀므로 목록 칸만 바꿔 끼운다.
    if (field.dataset.field === 'campaignName' && campaigns.open) {
      const box = adSetup.querySelector('.setup-combo-campaign .setup-combo-list');
      if (box) box.innerHTML = comboInner();
    }
    if (field.dataset.field === 'setup' && setups.open) {
      const box = adSetup.querySelector('.setup-combo-setup .setup-combo-list');
      if (box) box.innerHTML = setupInner();
    }
    save();
  });

  adSetup.addEventListener('change', (event) => {
    const field = event.target.closest('[data-field]');
    if (!field) return;
    if (field.dataset.when) return whenType(field);   // 달력 · 시각 목록에서 골랐을 때
    if (field.tagName !== 'SELECT') return;
    state[field.dataset.field] = field.value;
    save();
    render();
  });

  // 세팅명 칸을 고르면 보기가 열린다 (화살표를 따로 누르지 않아도 된다)
  adSetup.addEventListener('focusin', (event) => {
    const field = event.target.closest('[data-field="setup"]');
    if (!field || setups.open) return;
    openSetups();
  });

  // 시각 칸의 모양은 **빠져나갈 때 한 번만** 맞춘다. 적는 중에 고치면 커서가 튄다.
  adSetup.addEventListener('focusout', (event) => {
    const field = event.target.closest('[data-when="time"]');
    if (!field) return;
    field.value = timeFix(field.value);
  });

  adSetup.addEventListener('click', (event) => {
    // 시각 고르개 — 화살표로 열고 닫고, 목록에서 고르면 그 시각으로 채운다
    const timePick = event.target.closest('[data-timepick]');
    if (timePick) {
      whenOpen = whenOpen === timePick.dataset.timepick ? '' : timePick.dataset.timepick;
      return render();
    }
    const timeHit = event.target.closest('[data-time]');
    if (timeHit) {
      const key = timeHit.dataset.timefor;
      // 날짜를 아직 안 골랐으면 시작일(없으면 오늘)을 가져다 쓴다 — 시각만 남는 값은 없다
      const day = whenParts(state[key])[0] || whenParts(state.startAt)[0] || todayAtMidnight().slice(0, 10);
      state[key] = `${day}T${timeHit.dataset.time}`;
      whenOpen = '';
      save();
      return render();
    }
    // 고르개 바깥을 눌렀으면 닫는다
    if (whenOpen && !event.target.closest('.setup-when')) {
      whenOpen = '';
      render();
    }

    // 세팅명 고르개 — 캠페인 고르개와 같은 모양의 단추라 이쪽을 먼저 가른다
    if (event.target.closest('[data-setuppick]')) {
      if (setups.open) { setups.open = false; return render(); }
      return loadSetups(false);
    }
    if (event.target.closest('[data-setupre]')) return loadSetups(true);
    const setupHit = event.target.closest('[data-setupname]');
    if (setupHit) {
      state.setup = setupHit.dataset.setupname;
      setups.open = false;
      save();
      render();
      return lookupSheet();   // 골랐으면 바로 조회한다 — 다음에 할 일이 그것뿐이다
    }
    if (setups.open && !event.target.closest('.setup-combo-setup')) {
      setups.open = false;
      render();
    }

    // 캠페인명 고르개 먼저 본다 (다른 것을 누르면 닫혀야 한다)
    if (event.target.closest('.setup-combo-toggle')) {
      if (campaigns.open) { campaigns.open = false; return render(); }
      return loadCampaigns(false);
    }
    if (event.target.closest('.setup-combo-refresh')) return loadCampaigns(true);
    const campaign = event.target.closest('[data-campaign]');
    if (campaign) {
      state.campaignName = campaign.dataset.campaign;
      campaigns.open = false;
      save();
      return render();
    }
    // 고르개 바깥을 눌렀으면 닫는다. 아래 처리는 누른 요소로 이어 가므로 여기서 다시 그려도 된다.
    if (campaigns.open && !event.target.closest('.setup-combo-campaign')) {
      campaigns.open = false;
      render();
    }

    const acct = event.target.closest('[data-acct]');
    const part = event.target.closest('[data-part]');
    const purpose = event.target.closest('[data-purpose]');
    const urlType = event.target.closest('[data-urltype]');
    const identity = event.target.closest('[data-identity]');
    const row = event.target.closest('[data-row]');

    if (acct || part || purpose || urlType || identity || row) {
      if (identity) state.identity = identity.dataset.identity;
      if (acct && acct.dataset.acct !== state.acct) {
        state.acct = acct.dataset.acct;
        // 캠페인 목록은 계정마다 다르다. 계정을 바꾸면 버리고 다음에 다시 읽는다.
        campaigns = { state: 'idle', list: [], acct: '', message: '', open: false };
      }
      // 파트를 바꾸면 다른 탭을 보게 된다 — 앞서 읽은 줄은 더 이상 맞지 않으므로 지운다
      if (part && part.dataset.part !== state.part) {
        state.part = part.dataset.part;
        // 세팅명 보기도 탭마다 다르다 — 버리고 다음에 다시 읽는다
        setups = { state: 'idle', list: [], part: '', message: '', open: false, busy: false };
        rows = [];
        selectedIdx = -1;
        lookup = { state: 'idle', message: '' };
        tnd = null;
      }
      if (purpose) state.purpose = state.purpose === purpose.dataset.purpose ? '' : purpose.dataset.purpose;
      if (urlType) state.urlType = urlType.dataset.urltype;
      if (row) return selectRow(Number(row.dataset.row));
      save();
      return render();
    }

    if (event.target.closest('.setup-lookup')) return lookupSheet();
    if (event.target.closest('.setup-go')) return make();
    const drop = event.target.closest('[data-pick]');
    if (drop) {
      picks.splice(Number(drop.dataset.pick), 1);
      if (!picks.length) pickNote = '';
      return render();
    }

    if (event.target.closest('.setup-hist-clear')) {
      if (!window.confirm(`기록 ${history.length}건을 지울까요?`)) return;
      history = [];
      saveHistory();
      return render();
    }

    if (event.target.closest('.setup-reset')) {
      if (!window.confirm('입력값을 비울까요? (파트 · 시트 URL · 행사명은 남습니다)')) return;
      const keep = { part: state.part, sheetUrl: state.sheetUrl, setup: state.setup, product: state.product };
      state = { ...DEFAULT_STATE, ...keep, startAt: todayAtMidnight() };
      rows = [];
      selectedIdx = -1;
      lookup = { state: 'idle', message: '' };
      tnd = null;
      attempted = false;
      campaigns = { state: 'idle', list: [], acct: '', message: '', open: false };
      picks = [];
      work = null;
      pickNote = '';
      save();
      return render();
    }
  });

  adSetup.addEventListener('keydown', (event) => {
    if (event.key === 'Enter' && event.target.dataset.field === 'promo') {
      event.preventDefault();
      lookupSheet();
    }
  });

  render();
}

// ── 광고자동 세팅 · 카카오 광고 세팅 ────────────────────────────────
// 행사명만 적으면 시트에서 캠페인명 · 광고그룹명 · 랜딩 URL 을 가져오고,
// 소재 파일을 골라 [만들기] 를 누르면 여기서 바로 카카오모먼트에 올린다.
// (예전 메타처럼 PowerShell 을 내려받지 않는다 — 그림은 브라우저가 읽어
//  Apps Script 로 보내고, Apps Script 가 카카오 API 를 부른다.)
//
// 캠페인 · 광고그룹에 넣을 값이 많아(타겟팅 · 게재지면 · 입찰 · 요일시간표)
// **같은 종류 × 목표로 마지막에 만든 광고그룹**을 기준 삼아 그대로 본뜨고,
// 이름 · 기간 · 예산만 새로 받는다. 무엇을 본떴는지는 화면에 한 줄로 적어 준다.
// 다만 **게재지면 · 입찰형태**는 행사마다 달라져 화면에서 고른다. 처음에는 기준의 값이
// 켜져 있으므로 손대지 않으면 예전과 똑같이 만들어진다.
// 만든 광고그룹은 바로 꺼 둔다(OFF). 소재는 카카오 심사를 거쳐야 노출된다.
const kakaoSetup = document.querySelector('#kakao-ad-setup');
if (kakaoSetup) {
  const STORAGE_KEY = 'minix-kakao-setup-v2';
  const HISTORY_KEY = 'minix-kakao-setup-history-v2';

  // 행사명 → 캠페인명 · 광고그룹명 · 광고명 · 랜딩 URL 이 든 시트 (파일명 도구가 적재하는 그 시트)
  const SHEET_ID = '1-IrBGbuQmcQ9Za1LCZKfV6XUaGIV5gtut5npHw0Gu_E';
  // 파트 탭 세 개를 다 훑는다 — 행사가 어느 파트에 적혔는지 몰라도 된다.
  const SHEET_TABS = ['세일즈마케팅', '더플렌더_파트', '생활가전_파트'];
  // 열은 **이름**으로 찾는다. 적재 시트는 열이 늘었다 줄었다 하므로 자리로 읽으면 어긋난다.
  const COL = { setup: '세팅명', event: '행사명', file: '파일명', media: '매체', product: '상품명',
    landing: '랜딩링크', purpose: '목적', linkGA: 'LINK(GA)', ntPlain: 'NT(일반)',
    ntStory: 'NT(쇼핑스토리)', fmLive: 'FM(쇼핑라이브)', campaign: '캠페인명',
    group: '광고그룹명', ad: '광고명' };

  const KINDS = [['비즈보드', 'bizboard'], ['디스플레이', 'display']];
  const FORMAT = { bizboard: 'IMAGE_BANNER', display: 'IMAGE_NATIVE' };
  const KIND_MEDIA = { bizboard: '비즈보드', display: '디스플레이' };
  const KIND_SIZE = {
    bizboard: '960 × 300 · PNG · 300KB 이하 (2026-10-20 개정 규격)',
    display: '1:1(500×500 이상) · 2:1(1200×600 이상) · 4:5(800×1000 이상) · 9:16(720×1280 이상) · 500KB 이하 · 사이즈마다 소재를 따로 만듭니다',
  };
  /* 디스플레이(네이티브) 홍보 이미지가 받는 비율 — 카카오 문서(creatives-display)의 imageFile 칸.
     소재 하나에 한 장만 들어가서, 같은 광고의 다른 사이즈는 소재를 따로 만든다. 정사각형을 맨 앞에 둔다. */
  const DISPLAY_RATIOS = [
    { label: '1:1', w: 1, h: 1, minW: 500, minH: 500 },
    { label: '2:1', w: 2, h: 1, minW: 1200, minH: 600 },
    { label: '4:5', w: 4, h: 5, minW: 800, minH: 1000 },
    { label: '9:16', w: 9, h: 16, minW: 720, minH: 1280 },
  ];
  const ratioOf = (pick) => (pick.width && pick.height
    ? DISPLAY_RATIOS.find((one) => Math.abs((pick.width * one.h) / (pick.height * one.w) - 1) < 0.01) || null
    : null);
  const URL_TYPES = [['landing', '랜딩링크'], ['linkGA', 'LINK(GA)'], ['ntPlain', 'NT(일반)'],
    ['ntStory', 'NT(쇼핑스토리)'], ['fmLive', 'FM(쇼핑라이브)']];
  // 게재지면 · 입찰형태는 카카오가 **코드**로 준다. 화면에는 한글로 적고, 모르는 코드는 코드 그대로 적는다.
  const PLACEMENT_LABEL = { KAKAO_TALK: '카카오톡', DAUM: '다음', KAKAO_STORY: '카카오스토리',
    KAKAO_SERVICE: '카카오서비스', NETWORK: '네트워크' };
  // 계정에서 아직 안 쓴 지면도 고를 수 있게 기본 목록을 함께 보여 준다 ('미사용' 이라고 적는다).
  const PLACEMENT_ALL = ['KAKAO_TALK', 'DAUM', 'KAKAO_STORY', 'KAKAO_SERVICE', 'NETWORK'];
  const BID_LABEL = { AUTOBID: '자동입찰', AUTO: '자동입찰', AUTO_BID: '자동입찰', MANUAL: '수동입찰' };

  const ACTIONS = [['PURCHASE', '구매하기'], ['LINK', '바로가기'], ['MORE', '알아보기'],
    ['REQUEST', '신청하기'], ['RESERVATION', '예약하기'], ['JOIN', '가입하기'],
    ['COUPON', '쿠폰 받기'], ['INQUIRE', '문의하기'], ['SUBSCRIBE', '소식 받기'],
    ['ADD_FRIEND', '채널 추가']];

  const escapeHtml = (value) => String(value ?? '').replace(/[&<>"']/g, (ch) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch]));
  const tr = (value) => String(value ?? '').trim();
  const digitsOf = (value) => String(value ?? '').replace(/[^0-9]/g, '');
  const commaNum = (n) => String(n).replace(/\B(?=(\d{3})+(?!\d))/g, ',');
  const todayIso = () => {
    const now = new Date();
    const pad = (n) => String(n).padStart(2, '0');
    return `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;
  };

  const DEFAULT_STATE = {
    account: '', kind: 'bizboard', setup: '', product: '', urlType: 'landing',
    campaignName: '', groupName: '',
    beginDate: '', endDate: '', budget: '', bid: '',
    placements: [], bidStrategy: '', pricingType: '',
    // 데모그래픽 · 맞춤타겟. 비어 있으면 '전체'. targetFrom 은 어느 기준 광고그룹에서 채웠는지다
    genders: [], ages: [], audience: {}, targetFrom: '',
    altText: '', title: '', description: '', profileName: '', action: 'PURCHASE',
  };

  let state = { ...DEFAULT_STATE, beginDate: todayIso() };
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) || 'null');
    if (saved) state = { ...state, ...saved };
  } catch { /* 저장값이 깨졌으면 기본값으로 시작한다 */ }

  let history = [];
  try { history = JSON.parse(localStorage.getItem(HISTORY_KEY) || '[]') || []; } catch { history = []; }

  // 게재지면이 없던 때에 저장한 값이면 배열이 아니다
  if (!Array.isArray(state.placements)) state.placements = [];
  if (!Array.isArray(state.genders)) state.genders = [];
  if (!Array.isArray(state.ages)) state.ages = [];
  if (!state.audience || typeof state.audience !== 'object') state.audience = {};

  let accounts = [];
  let base = null;                 // 기준 광고그룹 (서버가 찾아 준다)
  let choices = { placements: [], deviceTypes: [], bids: [] };   // 계정에서 실제로 쓴 게재지면 · 입찰형태
  let baseState = { state: 'idle', message: '' };
  let rows = [];                 // 시트에서 가져온 줄 (고른 종류만)
  let lookup = { state: 'idle', message: '' };
  // 세팅명 고르개 — 시트 세 탭에 적힌 세팅명. 손으로 적으면 한 글자만 달라도 빈손으로 온다.
  let setups = { state: 'idle', list: [], message: '', open: false, busy: false };
  let picks = [];                // 고른 소재 파일 [{ file, name, size, width, height, row, bad }]
  let work = null;               // { running, done, total, lines: [], failed }
  let attempted = false;
  // 캠페인명 고르개 — 고른 계정 × 종류에서 켜져 있는 캠페인. key 는 그 목록이 어느 계정 · 종류 것인지다.
  let campaigns = { state: 'idle', list: [], key: '', message: '', open: false };

  // 시트의 목적(purchase · traffic …) 을 카카오 목표로 옮긴다.
  // 카카오가 API 로 만들 수 있는 목표는 방문 · 전환뿐이라 둘로만 나눈다.
  const goalOf = () => {
    const purpose = (rows[0] || {}).purpose || '';
    return /purchase|conversion|구매|전환/i.test(purpose) ? 'CONVERSION' : 'VISITING';
  };
  const GOAL_LABEL = { CONVERSION: '전환', VISITING: '방문' };

  const save = () => localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  const saveHistory = () => localStorage.setItem(HISTORY_KEY, JSON.stringify(history));
  const isBoard = () => state.kind === 'bizboard';

  /* 켜져 있는 캠페인 목록 — 메타 자동세팅의 캠페인 고르개와 같다.
     손으로 적으면 도는 캠페인과 한 글자가 달라 같은 캠페인이 하나 더 생긴다.
     서버(kakaoMake_)는 같은 이름의 캠페인이 있으면 그것을 쓰므로, 여기서 고르면 그 캠페인에 붙는다.
     종류가 다른 캠페인 밑에는 광고그룹을 못 만드니 고른 종류(비즈보드 · 디스플레이)만 보여 준다. */
  const KAKAO_TYPE = { bizboard: 'TALK_BIZ_BOARD', display: 'DISPLAY' };
  const campaignKey = () => `${state.account}|${state.kind}`;
  const loadCampaigns = async (refresh) => {
    if (!state.account) {
      campaigns = { state: 'error', list: [], key: '', message: '광고 계정을 먼저 고르세요.', open: true };
      return render();
    }
    const key = campaignKey();
    if (!refresh && campaigns.state === 'done' && campaigns.key === key) {
      campaigns.open = true;
      return render();
    }
    campaigns = { state: 'loading', list: [], key: key, message: '', open: true };
    render();
    try {
      const body = await askSheet({ action: 'kakaoTree', account: state.account, refresh: !!refresh });
      if (campaignKey() !== key) return undefined;   // 기다리는 사이에 계정 · 종류를 바꿨다
      const want = KAKAO_TYPE[state.kind] || 'TALK_BIZ_BOARD';
      // 종류를 못 읽은 캠페인(type 이 빈 것)은 버리지 않고 함께 보여 준다 — 버리면 켜진 캠페인이 빠진다.
      const list = (body.campaigns || [])
        .filter((one) => one.config === 'ON' && (one.type === want || !one.type))
        .sort((a, b) => Number(b.id) - Number(a.id));
      campaigns = { state: 'done', list: list, key: key, open: true,
        message: list.length ? '' : `이 계정에 켜져 있는 ${KIND_MEDIA[state.kind]} 캠페인이 없습니다.` };
    } catch (error) {
      if (campaignKey() !== key) return undefined;
      campaigns = { state: 'error', list: [], key: key, open: true,
        message: `캠페인을 못 읽었습니다 — ${error.message}` };
    }
    return render();
  };

  // ── 시트 ─────────────────────────────────────────────────────────
  const parseCsv = (text) => {
    const out = [];
    for (const line of text.replace(/\r/g, '').split('\n')) {
      if (!line) continue;
      const cols = [];
      let col = '';
      let inQuote = false;
      for (let i = 0; i < line.length; i += 1) {
        const ch = line.charAt(i);
        if (ch === '"') {
          if (inQuote && line.charAt(i + 1) === '"') { col += '"'; i += 1; }
          else inQuote = !inQuote;
        } else if (ch === ',' && !inQuote) { cols.push(col); col = ''; }
        else col += ch;
      }
      cols.push(col);
      out.push(cols);
    }
    return out;
  };

  /* 랜딩 URL 을 만든다.
     시트의 NT · FM 칸은 '?nt_source=…' 처럼 **꼬리만** 들어 있다. 그래서 랜딩링크에 이어 붙인다.
     LINK(GA) 처럼 http 로 시작하는 칸은 그 자체가 주소라 그대로 쓴다. */
  const urlOf = (row) => {
    const base = tr(row.landing);
    if (state.urlType === 'landing') return base;
    const tail = tr(row[state.urlType]);
    if (!tail) return base;
    if (/^https?:\/\//i.test(tail)) return tail;
    if (!base) return '';
    const join = tail.charAt(0) === '?' && base.indexOf('?') >= 0 ? `&${tail.slice(1)}` : tail;
    return base + join;
  };
  const urlTypeLabel = () => (URL_TYPES.find(([value]) => value === state.urlType) || [])[1] || '랜딩링크';

  // 머리글 줄에서 열 자리를 찾아 한 줄을 읽기 좋은 모양으로 바꾼다
  const rowOf = (head, cells) => {
    const at = (name) => head.indexOf(name);
    const cell = (name) => { const i = at(name); return i >= 0 ? tr(cells[i]) : ''; };
    const out = {};
    Object.keys(COL).forEach((key) => { out[key] = cell(COL[key]); });
    return out;
  };

  /* 탭은 **번호(gid)로** 읽는다. gviz 는 sheet=이름 을 조용히 무시하고 늘 첫 탭을 준다 —
     그래서 세 탭을 읽어도 셋 다 세일즈마케팅이었고, 찾은 줄이 세 번씩 겹쳐 보였다.
     번호는 시트만 아는 값이라 스크립트에 물어 온다 (메타 광고 세팅과 같은 길이다). */
  /* 탭 번호는 좀처럼 바뀌지 않는데 물어보는 길이 Apps Script 라 몇 초가 걸린다.
     한 번 받아 두면 이 브라우저에 담아 두고 바로 쓴다. 메타 광고 세팅과 **같은 자리**를
     쓰므로 둘 중 어느 쪽을 먼저 쓰든 다음부터는 기다림이 없다. */
  const GID_KEY = 'minix-ad-setup-gids-v1';
  let tabGid = {};
  try { tabGid = JSON.parse(localStorage.getItem(GID_KEY) || '{}') || {}; } catch { tabGid = {}; }

  const loadTabGid = () => askSheet({ action: 'partTabs' })
    .then((body) => {
      const out = {};
      (body.tabs || []).forEach((one) => { if (one && one.name) out[one.name] = String(one.gid); });
      tabGid = out;
      try { localStorage.setItem(GID_KEY, JSON.stringify(out)); } catch { /* 거들기다 */ }
      return out;
    });

  const readTab = (name) => {
    const gid = tabGid[name];
    // 번호를 모르면 읽지 않는다. 이름으로 부르면 엉뚱한 탭이 와서 조용히 틀린다.
    if (!gid) return Promise.resolve([]);
    const link = `https://docs.google.com/spreadsheets/d/${SHEET_ID}/gviz/tq?tqx=out:csv&headers=0&gid=${gid}`;
    return fetch(link)
      .then((response) => {
        if (!response.ok) throw new Error(`HTTP ${response.status}`);
        return response.text();
      })
      .then((text) => parseCsv(text))
      .catch(() => []);          // 탭 하나가 안 읽혀도 나머지로 찾는다
  };

  const lookupSheet = async () => {
    /* 찾는 열쇠는 **세팅명**이다 (예전에는 행사명이었다). 한 행사에 여러 세팅이 붙으면
       행사명만으로는 갈라지지 않아서, 세팅 단위로 적어 둔 이름으로 찾는다.
       제품까지 고르면 그 제품 줄만 남긴다. */
    const setup = tr(state.setup);
    if (!setup) { lookup = { state: 'error', message: '세팅명을 입력해주세요.' }; return render(); }
    const key = setup.toLowerCase();
    lookup = { state: 'loading', message: '' };
    rows = [];
    render();

    if (!Object.keys(tabGid).length) await loadTabGid().catch(() => ({}));
    if (!Object.keys(tabGid).length) {
      lookup = { state: 'error', message: '시트 탭 번호를 못 받았습니다 — 잠시 뒤 다시 눌러 주세요.' };
      return render();
    }

    const tables = await Promise.all(SHEET_TABS.map(readTab));
    if (!tables.some((table) => table.length)) {
      lookup = { state: 'error', message: '시트를 읽지 못했습니다 — 시트 공유 설정을 확인해 주세요.' };
      return render();
    }

    const want = KIND_MEDIA[state.kind];
    const found = [];
    let otherKind = 0;
    const otherProduct = [];
    let noColumn = 0;
    tables.forEach((table) => {
      if (!table.length) return;
      const head = table[0].map((one) => tr(one));
      if (head.indexOf(COL.setup) < 0) { noColumn += 1; return; }
      for (let i = 1; i < table.length; i += 1) {
        const one = rowOf(head, table[i]);
        if (one.setup.toLowerCase() !== key) continue;
        if (!productMatch(one.product, state.product)) { otherProduct.push(one.product.trim()); continue; }
        if (one.media.indexOf('카카오') < 0) continue;
        if (one.media.indexOf(want) < 0) { otherKind += 1; continue; }
        found.push(one);
      }
    });
    rows = found;
    if (found.length) {
      lookup = { state: 'done', message: '' };
      // 캠페인명 · 광고그룹명은 시트 값으로 채운다 (고쳐 쓸 수 있다)
      if (found[0].campaign) state.campaignName = found[0].campaign;
      if (found[0].group) state.groupName = found[0].group;
      save();
    } else {
      const mark = setup + (state.product ? ` · ${state.product}` : '');
      lookup = { state: 'done',
        message: noColumn === SHEET_TABS.length
          ? `파트 탭에 '${COL.setup}' 칸이 없습니다 — 시트 메뉴 [UTM → 전체 행 다시 계산] 을 한 번 눌러 칸을 만들어 주세요.`
          : otherKind
            ? `'${mark}' 에 카카오-${want} 줄이 없습니다 (다른 종류로 ${otherKind}줄 있습니다 — 위에서 종류를 바꿔 보세요).`
            : otherProduct.length
              ? `'${setup}' 에 '${state.product}' 줄이 없습니다 — 시트 상품명: ${productOthers(otherProduct)}. 제품을 '제품 전체' 로 두거나 시트 상품명을 맞춰 주세요.`
              : `'${mark}' 로 된 카카오 줄을 시트에서 못 찾았습니다.` };
    }
    matchPicks();
    render();
    // 목표(방문 · 전환)가 시트의 목적에서 정해지므로, 읽고 난 뒤 기준을 다시 찾는다
    if (rows.length && state.account) loadBase(false);
  };

  /* ── 세팅명 보기 ──────────────────────────────────────────────

     시트에 적힌 세팅명을 그대로 가져온다. 손으로 적으면 시트와 한 글자만 달라도
     (띄어쓰기 · '1차' / '-1차') 조회가 빈손으로 와서, 그때마다 시트를 열어
     눈으로 맞춰야 했다. 조회가 읽는 **바로 그 세 탭**을 읽으므로 둘이 어긋나지 않는다. */
  const SETUPS_KEY = 'minix-kakao-setup-names-v1';
  const setupsMemo = () => {
    try { return JSON.parse(localStorage.getItem(SETUPS_KEY) || '[]') || []; } catch { return []; }
  };
  const setupsKeep = (list) => {
    try { localStorage.setItem(SETUPS_KEY, JSON.stringify(list)); } catch { /* 거들기다 */ }
  };

  /* 뒤에서 읽어 온 것으로 바꿔 끼운다. 적는 중이면 화면을 통째로 다시 그리지
     않는다 — 칸이 새로 만들어져 적던 자리(커서)를 잃는다. */
  const setupsDraw = () => {
    const now = document.activeElement;
    const typing = now && now.dataset && now.dataset.field === 'setup';
    const box = kakaoSetup.querySelector('.setup-combo-setup .setup-combo-list');
    if (typing && box) { box.innerHTML = setupInner(); return undefined; }
    return render();
  };

  const loadSetups = async (refresh) => {
    // 이번에 이미 읽어 두었으면 그대로 연다
    if (!refresh && setups.state === 'done') {
      setups.open = true;
      return render();
    }

    /* 지난번에 읽어 둔 것이 있으면 **먼저 띄우고** 뒤에서 다시 읽는다.
       빈 상자를 보며 기다릴 까닭이 없다 — 거의 늘 같은 목록이고, 달라지면 조용히 바꿔 끼운다. */
    const had = setupsMemo();
    setups = had.length
      ? { state: 'done', list: had, message: '', open: true, busy: true }
      : { state: 'loading', list: [], message: '', open: true, busy: true };
    render();

    if (!Object.keys(tabGid).length) await loadTabGid().catch(() => ({}));
    if (!Object.keys(tabGid).length) {
      /* 번호를 모르면 readTab 이 빈 탭을 돌려주어 **세팅명이 하나도 없는 것처럼** 보인다.
         없는 것과 못 읽은 것은 다르므로 그렇다고 말한다. */
      setups = had.length
        ? { state: 'done', list: had, open: setups.open, busy: false,
          message: '다시 읽지 못했습니다 — 시트 탭 번호를 못 받았습니다.' }
        : { state: 'error', list: [], open: true, busy: false,
          message: '시트 탭 번호를 못 받았습니다 — 잠시 뒤 다시 눌러 주세요.' };
      return setupsDraw();
    }

    const tables = await Promise.all(SHEET_TABS.map(readTab));
    if (!tables.some((table) => table.length)) {
      setups = had.length
        ? { state: 'done', list: had, open: setups.open, busy: false,
          message: '다시 읽지 못했습니다 — 시트를 읽지 못했습니다.' }
        : { state: 'error', list: [], open: true, busy: false,
          message: '시트를 읽지 못했습니다 — 시트 공유 설정을 확인해 주세요.' };
      return setupsDraw();
    }

    /* 한 세팅에 줄이 여럿이고 탭도 셋이다. 이름으로 묶으면서 **카카오 줄이 몇 개인지**만
       센다 — 0 인 것은 골라도 조회가 빈손이라 보기에서 미리 가려 주어야 한다. */
    const seen = {};
    const list = [];
    tables.forEach((table) => {
      if (!table.length) return;
      const heads = table[0].map((one) => tr(one));
      if (heads.indexOf(COL.setup) < 0) return;
      for (let i = 1; i < table.length; i += 1) {
        const one = rowOf(heads, table[i]);
        if (!one.setup) continue;
        const key = one.setup.toLowerCase();
        let hit = seen[key];
        if (!hit) { hit = { name: one.setup, kakao: 0, all: 0 }; seen[key] = hit; list.push(hit); }
        hit.all += 1;
        if (one.media.indexOf('카카오') >= 0) hit.kakao += 1;
      }
    });
    list.reverse();   // 시트는 아래쪽이 최근이다 — 방금 적은 것이 맨 위로 온다

    setupsKeep(list);
    // 기다리는 사이에 닫았으면 열어 주지 않는다 (보던 것을 가로채지 않는다)
    setups = { state: 'done', list: list, open: setups.open, busy: false,
      message: list.length ? '' : '시트에 적힌 세팅명이 없습니다.' };
    return setupsDraw();
  };

  /* 적는 칸에 들어서기만 해도 보기를 연다. 화살표를 찾아 누르게 하는 것은 한 번 더
     묻는 일이다. 다시 그리면 칸이 새로 만들어지므로 적던 자리를 되돌려 둔다. */
  const openSetups = async () => {
    const was = kakaoSetup.querySelector('[data-field="setup"]');
    const at = was ? was.selectionStart : null;
    await loadSetups(false);
    const now = kakaoSetup.querySelector('[data-field="setup"]');
    if (!now || now === document.activeElement) return;
    now.focus();
    if (at !== null) { try { now.setSelectionRange(at, at); } catch { /* 못 되돌려도 적을 수는 있다 */ } }
  };

  // 적은 글자에 맞는 것만 좁혀 본다 (캠페인명 고르개와 같은 몸가짐)
  const setupChoices = () => {
    const typed = tr(state.setup).toLowerCase();
    if (!typed) return setups.list;
    if (setups.list.some((one) => one.name.toLowerCase() === typed)) return setups.list;
    const near = setups.list.filter((one) => one.name.toLowerCase().indexOf(typed) >= 0);
    return near.length ? near : setups.list;
  };

  // 보기에는 **세팅명만** 둔다. 카카오 줄이 0인 것만 짧게 가려 준다.
  const setupNote = (one) => (one.kakao ? '' : '카카오 줄 없음');

  const setupInner = () => {
    if (setups.state === 'loading') return '<p class="setup-combo-empty">시트의 세팅명을 읽는 중…</p>';
    if (setups.state === 'error') return `<p class="setup-combo-empty is-warn">${escapeHtml(setups.message)}</p>`;
    const list = setupChoices();
    const narrowed = list.length < setups.list.length;
    return `<div class="setup-combo-head">
        <b>시트의 세팅명 ${setups.list.length}개${narrowed ? ` · 적은 글자에 맞는 것 ${list.length}개` : ''}${setups.busy ? ' · 다시 읽는 중…' : ''}</b>
        <button type="button" class="setup-combo-refresh" data-setupre>다시 읽기</button>
      </div>
      ${setups.message && setups.list.length ? `<p class="setup-combo-empty is-warn">${escapeHtml(setups.message)}</p>` : ''}
      ${list.length
    ? `<ul class="setup-combo-items">${list.map((one) => `<li><button type="button" data-setupname="${escapeHtml(one.name)}"${one.name.toLowerCase() === tr(state.setup).toLowerCase() ? ' class="is-on"' : ''}><b>${escapeHtml(one.name)}</b><small${one.kakao ? '' : ' class="is-none"'}>${escapeHtml(setupNote(one))}</small></button></li>`).join('')}</ul>`
    : `<p class="setup-combo-empty">${escapeHtml(setups.message || '세팅명이 없습니다.')}</p>`}`;
  };

  // ── 카카오 조회 ──────────────────────────────────────────────────
  const loadAccounts = () => askSheet({ action: 'kakaoAccounts' })
    .then((body) => {
      accounts = (body.accounts || []).filter((one) => one && one.accountId);
      if (!state.account && accounts.length) state.account = accounts[0].accountId;
      save();
      render();
      if (state.account) loadBase(false);
    })
    .catch((reason) => {
      baseState = { state: 'error', message: `광고 계정을 못 읽었습니다 — ${reason.message}` };
      render();
    });

  /* ── 데모그래픽 · 맞춤타겟 ─────────────────────────────────────────
     카카오가 받는 값 그대로다 (나이는 5세 단위 시작 나이, 성별은 M · F).
     맞춤타겟은 '종류:번호' 를 열쇠로 포함(INCLUDE) · 제외(EXCLUDE) 를 담는다. */
  const AGE_CODES = ['15', '20', '25', '30', '35', '40', '45', '50', '55', '60', '65', '70'];
  const ageLabel = (code) => (code === '70' ? '70+' : `${code}~${Number(code) + 4}`);
  const GENDER_LABEL = { F: '여성', M: '남성' };
  // 화면의 종류 → 카카오 타겟팅 칸 · 번호 칸
  const AUDIENCE_KINDS = [
    { key: 'cohort', label: '광고반응 타겟', field: 'cohortTargetings', id: 'cohortId' },
    { key: 'customerData', label: '고객데이터', field: 'customerDataTargetings', id: 'customerDataId' },
    { key: 'customerFile', label: '고객파일', field: 'customerFileTargetings', id: 'customerFileId' },
  ];
  /* 카카오톡 채널은 고르지 않는다 — 늘 미닉스 채널을 포함으로 넣는다.
     계정에서 미닉스 채널을 못 찾으면 보내지 않는다 (기준 광고그룹 값 그대로). */
  const TALK_CHANNEL = { field: 'talkChannelTargetings', id: 'profileId', match: /미닉스|minix/i };
  const minixChannel = () => (((base || {}).audiences || {}).talkChannel || [])
    .find((one) => TALK_CHANNEL.match.test(one.name || '')) || null;

  const fillTarget = (target, groupId) => {
    state.genders = target.genderType === 'NOT_ALL' ? (target.genders || []).slice() : [];
    state.ages = target.ageType === 'NOT_ALL' ? (target.ages || []).map(String) : [];
    state.audience = {};
    AUDIENCE_KINDS.forEach((kind) => {
      (target[kind.field] || []).forEach((one) => {
        const id = String(one[kind.id] || (one.cohort || {}).id || one.id || '');
        if (id) state.audience[`${kind.key}:${id}`] = one.inclusionType === 'EXCLUDE' ? 'EXCLUDE' : 'INCLUDE';
      });
    });
    state.targetFrom = String(groupId || '');
  };

  // 서버로 보낼 모양 (kakaoApplyTarget_ 이 받는 그대로)
  const targetPayload = () => {
    const audiences = {};
    AUDIENCE_KINDS.forEach((kind) => { audiences[kind.field] = []; });
    Object.keys(state.audience).forEach((key) => {
      const [kindKey, id] = key.split(':');
      const kind = AUDIENCE_KINDS.find((one) => one.key === kindKey);
      if (!kind || !id) return;
      audiences[kind.field].push({ [kind.id]: id, inclusionType: state.audience[key] });
    });
    const minix = minixChannel();
    if (minix) audiences[TALK_CHANNEL.field] = [{ [TALK_CHANNEL.id]: minix.id, inclusionType: 'INCLUDE' }];
    return { demo: { genders: state.genders.slice(), ages: state.ages.slice() }, audiences: audiences };
  };

  const targetSummary = () => {
    const picked = Object.keys(state.audience);
    const inc = picked.filter((key) => state.audience[key] === 'INCLUDE').length;
    return `성별 ${state.genders.length ? state.genders.map((one) => GENDER_LABEL[one] || one).join('·') : '전체'}`
      + ` · 나이 ${state.ages.length ? state.ages.slice().sort((a, b) => a - b).map(ageLabel).join(', ') : '전체'}`
      + ` · 맞춤타겟 ${picked.length ? `포함 ${inc} · 제외 ${picked.length - inc}` : '없음'}`
      + ` · 카카오톡 채널 ${minixChannel() ? '미닉스' : '기준 그대로'}`;
  };

  /* 기준 광고그룹 — 사람이 고르지 않는다.
     같은 종류 × 목표로 마지막에 만든 광고그룹을 서버가 찾아, 그 설정과 본보기 소재를 준다. */
  const loadBase = (refresh) => {
    if (!state.account) return undefined;
    baseState = { state: 'loading', message: '' };
    base = null;
    render();
    return askSheet({ action: 'kakaoDefaults', account: state.account,
      kind: state.kind, goal: goalOf(), refresh: !!refresh })
      .then((body) => {
        base = body;
        baseState = { state: 'done', message: '' };
        const group = body.group || {};
        choices = body.choices || { placements: [], deviceTypes: [], bids: [] };
        // 게재지면 · 입찰형태는 기준 광고그룹의 값으로 채워 둔다 (그대로 두면 예전과 똑같이 만들어진다)
        if (!state.placements.length) state.placements = (group.placements || []).slice();
        if (!state.bidStrategy && !state.pricingType) {
          state.bidStrategy = group.bidStrategy || '';
          state.pricingType = group.pricingType || '';
        }
        // 성별 · 나이 · 맞춤타겟도 기준 광고그룹 값으로 한 번 채워 둔다 (그 뒤로는 사람이 고친 값을 지킨다)
        if (state.targetFrom !== String(group.id || '')) fillTarget(group.targeting || {}, group.id);
        if (!tr(state.budget) && group.dailyBudgetAmount) state.budget = commaNum(group.dailyBudgetAmount);
        if (!tr(state.bid) && group.bidAmount) state.bid = commaNum(group.bidAmount);
        const sample = body.sample || {};
        if (!tr(state.profileName) && sample.profileName) state.profileName = sample.profileName;
        if (!tr(state.altText) && sample.altText) state.altText = sample.altText;
        if (sample.actionButton) state.action = sample.actionButton;
        save();
        render();
      })
      .catch((reason) => {
        baseState = { state: 'error', message: reason.message };
        render();
      });
  };

  const sampleImage = () => {
    const image = ((base || {}).sample || {}).profileImage || null;
    if (!image || !image.url) return '';
    return image.url.indexOf('//') === 0 ? `https:${image.url}` : image.url;
  };

  // ── 소재 파일 ────────────────────────────────────────────────────
  // 파일 이름에 시트의 '파일명' 이 들어 있으면 그 줄과 짝짓는다.
  // 줄이 하나뿐이면 짝이 없어도 그 줄을 쓴다 (소재 이름만 파일명으로).
  const matchPicks = () => {
    picks.forEach((pick) => {
      const hit = rows.find((row) => row.file && pick.name.toLowerCase().indexOf(row.file.toLowerCase()) >= 0);
      pick.row = hit || (rows.length === 1 ? rows[0] : null);
    });
  };

  const sizeOf = (file) => new Promise((done) => {
    const url = URL.createObjectURL(file);
    const image = new Image();
    image.onload = () => { done({ width: image.naturalWidth, height: image.naturalHeight }); URL.revokeObjectURL(url); };
    image.onerror = () => { done({ width: 0, height: 0 }); URL.revokeObjectURL(url); };
    image.src = url;
  });

  const addFiles = async (list) => {
    const files = Array.from(list || []).filter((one) => /\.(png|jpe?g)$/i.test(one.name));
    for (const file of files) {
      if (picks.some((one) => one.name === file.name && one.size === file.size)) continue;
      const box = await sizeOf(file);
      picks.push({ file: file, name: file.name, size: file.size,
        width: box.width, height: box.height, row: null });
    }
    matchPicks();
    render();
  };

  const sizeBad = (pick) => {
    // 2026-10-20 개정 규격 — 소재 제작(banner-maker.js)과 같은 값이다.
    if (isBoard() && (pick.width !== 960 || pick.height !== 300)) {
      return `${pick.width}×${pick.height} — 비즈보드는 960×300 이어야 합니다`;
    }
    if (!pick.width) return '그림을 읽지 못했습니다';
    if (!isBoard()) {
      const ratio = ratioOf(pick);
      if (!ratio) return `${pick.width}×${pick.height} — 디스플레이는 1:1 · 2:1 · 4:5 · 9:16 비율이어야 합니다`;
      if (pick.width < ratio.minW) return `${pick.width}×${pick.height} — ${ratio.label} 은 ${ratio.minW}×${ratio.minH} 이상이어야 합니다`;
    }
    if (pick.size > 500000) return `${Math.round(pick.size / 1024)}KB — 500KB 를 넘습니다`;
    return '';
  };

  const urlFor = (pick) => (pick.row ? urlOf(pick.row) : '');
  const baseName = (pick) => (pick.row && pick.row.ad ? pick.row.ad : pick.name.replace(/\.[^.]+$/, ''));

  /* 디스플레이는 같은 광고(같은 시트 줄)의 여러 사이즈를 **소재 따로** 만든다
     (카카오 API 는 소재 하나에 홍보 이미지 한 장만 받는다).
     이름이 같으면 서버가 '이미 있다' 고 건너뛰므로 둘째 장부터 꼬리를 붙인다:
     정사각형(1:1)이 맨 앞이라 꼬리 없이 광고명 그대로, 나머지는 광고명(2:1) · 광고명(4:5) · 광고명(9:16).
     파일명에 (세로) 가 있으면 예전처럼 광고명(세로). 비즈보드는 한 장짜리라 손대지 않는다. */
  const displayNames = () => {
    const out = new Map();
    const groups = new Map();
    picks.filter((one) => !sizeBad(one) && urlFor(one)).forEach((one) => {
      const key = baseName(one);
      if (!groups.has(key)) groups.set(key, []);
      groups.get(key).push(one);
    });
    const rank = (pick) => {
      const at = DISPLAY_RATIOS.indexOf(ratioOf(pick));
      return (at < 0 ? 9 : at) * 2 + Number(/\(세로\)/.test(pick.name));
    };
    groups.forEach((group, key) => {
      const used = {};
      group.slice().sort((a, b) => rank(a) - rank(b)).forEach((pick, i) => {
        let name = key;
        if (i > 0) {
          const ratio = ratioOf(pick);
          name = key + (/\(세로\)/.test(pick.name) ? '(세로)' : `(${ratio ? ratio.label : `${pick.width}x${pick.height}`})`);
        }
        for (let n = 2; used[name]; n += 1) name = `${key}(${ratioOf(pick) ? ratioOf(pick).label : ''}) ${n}`.replace('() ', ' ');
        used[name] = true;
        out.set(pick, name);
      });
    });
    return out;
  };
  const nameOf = (pick) => (isBoard() ? baseName(pick) : displayNames().get(pick) || baseName(pick));

  const readBase64 = (file) => new Promise((done, fail) => {
    const reader = new FileReader();
    reader.onload = () => {
      const text = String(reader.result || '');
      done(text.slice(text.indexOf(',') + 1));
    };
    reader.onerror = () => fail(new Error('파일을 읽지 못했습니다'));
    reader.readAsDataURL(file);
  });

  // ── 만들기 ───────────────────────────────────────────────────────
  const problems = () => {
    const list = [];
    if (!state.account) list.push('광고 계정을 고르세요.');
    if (!base) list.push('기준 광고그룹을 아직 못 읽었습니다 — 잠시 뒤 다시 해 보세요.');
    if (!tr(state.campaignName)) list.push('캠페인명이 비어 있습니다 — 행사명으로 시트를 조회하거나 직접 적어 주세요.');
    if (!tr(state.groupName)) list.push('광고그룹명이 비어 있습니다.');
    if (!tr(state.beginDate)) list.push('시작일을 입력하세요.');
    if ((parseInt(digitsOf(state.budget), 10) || 0) < 10000) list.push('일예산은 10,000원 이상이어야 합니다.');
    if (!state.placements.length) list.push('게재지면을 하나 이상 고르세요.');
    if (state.bidStrategy && !isAutoBid() && (parseInt(digitsOf(state.bid), 10) || 0) <= 0) {
      list.push('수동입찰은 입찰금액을 1원 이상 넣어야 합니다.');
    }
    if (!tr(state.altText)) list.push('음성 안내 문구를 입력하세요 — 카카오 필수값입니다.');
    if (!isBoard()) {
      if (!tr(state.title)) list.push('제목을 입력하세요 (디스플레이 필수).');
      if (!tr(state.description)) list.push('설명을 입력하세요 (디스플레이 필수).');
      if (!tr(state.profileName)) list.push('프로필 이름을 입력하세요 (디스플레이 필수).');
      if (!sampleImage()) list.push('프로필 이미지를 못 가져왔습니다 — 계정에 프로필 이미지가 든 디스플레이 소재가 있어야 합니다.');
    }
    const good = picks.filter((one) => !sizeBad(one) && urlFor(one));
    if (!picks.length) list.push('소재 파일을 고르세요.');
    else if (!good.length) list.push('올릴 수 있는 소재가 없습니다 — 규격과 랜딩 URL 을 확인하세요.');
    return list;
  };

  const makeAll = async () => {
    attempted = true;
    if (problems().length) return render();
    const good = picks.filter((one) => !sizeBad(one) && urlFor(one));

    work = { running: true, done: 0, total: good.length, lines: [], failed: 0, ids: null };
    render();

    let made;
    try {
      made = await askSheet({
        action: 'kakaoMake',
        account: state.account,
        campaignName: tr(state.campaignName),
        groupName: tr(state.groupName),
        kind: state.kind,
        goal: goalOf(),
        beginDate: tr(state.beginDate),
        endDate: tr(state.endDate),
        budget: parseInt(digitsOf(state.budget), 10) || 0,
        bid: parseInt(digitsOf(state.bid), 10) || 0,
        placements: state.placements.slice(),
        bidStrategy: tr(state.bidStrategy),
        pricingType: tr(state.pricingType),
        ...targetPayload(),
      });
    } catch (reason) {
      work.running = false;
      work.lines.push({ bad: true, text: `캠페인 · 광고그룹을 만들지 못했습니다 — ${reason.message}` });
      return render();
    }

    (made.log || []).forEach((text) => work.lines.push({ bad: /주의/.test(text), text: text }));
    work.ids = { campaign: made.campaign, group: made.group };
    render();

    // 소재는 하나씩 차례로 올린다 (카카오가 1초에 한 번만 받는다).
    // 사이즈마다 이름이 다른 소재 하나씩이다 — 이름은 올리기 전에 정해 둔다.
    const names = isBoard() ? null : displayNames();
    for (const pick of good) {
      const title = names ? (names.get(pick) || baseName(pick)) : baseName(pick);
      try {
        const image = await readBase64(pick.file);
        const answer = await askSheet({
          action: 'kakaoCreative',
          account: state.account,
          group: made.group,
          format: FORMAT[state.kind],
          name: title,
          altText: tr(state.altText),
          landing: urlFor(pick),
          fileName: pick.name,
          image: image,
          title: tr(state.title),
          description: tr(state.description),
          // 요청 이름(action)과 부딪히지 않게 다른 이름으로 보낸다
          actionButton: state.action,
          profileName: tr(state.profileName),
          profileImageUrl: sampleImage(),
          extras: [],
        });
        if (answer.skipped) {
          work.lines.push({ text: `${title} — 같은 이름의 소재가 이미 있어 건너뛰었습니다 (소재 ${answer.creative})` });
          work.done += 1;
          render();
          continue;
        }
        const size = ` · ${pick.width}×${pick.height}`;
        work.lines.push({ bad: !!answer.note,
          text: `${title} — 올렸습니다 (소재 ${answer.creative || '?'}${size} · 심사 대기)${answer.note ? ` — ${answer.note}` : ''}` });
      } catch (reason) {
        work.failed += 1;
        work.lines.push({ bad: true, text: `${title} — 실패: ${reason.message}` });
      }
      work.done += 1;
      render();
    }

    work.running = false;
    history = [{ group: tr(state.groupName), kind: KIND_MEDIA[state.kind],
      at: new Date().toLocaleString('ko-KR'),
      campaignId: made.campaign, groupId: made.group,
      ok: work.total - work.failed, bad: work.failed }, ...history].slice(0, 20);
    saveHistory();
    render();
  };

  // ── 화면 ─────────────────────────────────────────────────────────
  const pills = (attr, items, current) => `<div class="setup-pills">${items
    .map(([label, value]) => `<button type="button" class="setup-pill${value === current ? ' is-on' : ''}" data-${attr}="${escapeHtml(value)}">${escapeHtml(label)}</button>`)
    .join('')}</div>`;

  const textField = (field, label, { hint = '', required = false, placeholder = '', wide = false } = {}) => `
    <label${wide ? ' class="tool-wide"' : ''}><span${required ? ' class="setup-req"' : ''}>${escapeHtml(label)}</span>${hint ? `<small class="setup-hint">${escapeHtml(hint)}</small>` : ''}
      <input type="text" data-field="${field}" value="${escapeHtml(state[field])}" placeholder="${escapeHtml(placeholder)}">
    </label>`;

  // 캠페인명 고르개 — 적어 둔 글자가 있으면 그것으로 목록을 좁힌다 (맞는 것이 없으면 다 보여 준다)
  const campaignPicks = () => {
    if (campaigns.key !== campaignKey()) return [];
    const typed = tr(state.campaignName).toLowerCase();
    if (!typed) return campaigns.list;
    if (campaigns.list.some((one) => tr(one.name).toLowerCase() === typed)) return campaigns.list;
    const near = campaigns.list.filter((one) => tr(one.name).toLowerCase().indexOf(typed) >= 0);
    return near.length ? near : campaigns.list;
  };

  const comboInner = () => {
    if (campaigns.state === 'loading') return '<p class="setup-combo-empty">켜져 있는 캠페인을 읽는 중…</p>';
    if (campaigns.state === 'error') return `<p class="setup-combo-empty is-warn">${escapeHtml(campaigns.message)}</p>`;
    const list = campaignPicks();
    const narrowed = list.length < campaigns.list.length;
    return `<div class="setup-combo-head">
        <b>켜져 있는 ${escapeHtml(KIND_MEDIA[state.kind])} 캠페인 ${campaigns.list.length}개${narrowed ? ` · 적은 글자에 맞는 것 ${list.length}개` : ''}</b>
        <button type="button" class="setup-combo-refresh">다시 읽기</button>
      </div>
      ${list.length
        ? `<ul class="setup-combo-items">${list.map((one) => `<li><button type="button" data-campaign="${escapeHtml(one.name)}"${tr(one.name) === tr(state.campaignName) ? ' class="is-on"' : ''}><b>${escapeHtml(one.name)}</b><small>${escapeHtml(one.type ? (GOAL_LABEL[one.goal] || one.goal || '') : '종류 확인 못함')}</small></button></li>`).join('')}</ul>`
        : `<p class="setup-combo-empty">${escapeHtml(campaigns.message || '켜져 있는 캠페인이 없습니다.')}</p>`}`;
  };

  const campaignField = () => `
    <div class="setup-field tool-wide setup-combo setup-combo-campaign">
      <span class="setup-req">캠페인명<small class="setup-hint">시트 조회 시 자동 입력 · 화살표를 누르면 계정에서 켜져 있는 캠페인을 가져옵니다 · 같은 이름이 있으면 그 캠페인에 붙습니다</small></span>
      <div class="setup-combo-row">
        <input type="text" data-field="campaignName" value="${escapeHtml(state.campaignName)}" placeholder="시트 조회 후 자동 입력 또는 직접 입력">
        <button type="button" class="setup-combo-toggle${campaigns.open ? ' is-open' : ''}" title="켜져 있는 캠페인 고르기"><i data-lucide="chevron-${campaigns.open ? 'up' : 'down'}"></i></button>
      </div>
      ${campaigns.open ? `<div class="setup-combo-list">${comboInner()}</div>` : ''}
    </div>`;

  // 무엇을 본떠 만드는지 한 줄로 보여 준다 (고르는 칸이 아니라 알림이다)
  const baseBox = () => {
    if (baseState.state === 'loading') return '<p class="tool-empty">기준 광고그룹을 찾는 중… (처음 한 번은 10초쯤 걸립니다)</p>';
    if (baseState.state === 'error') return `<p class="setup-alert">${escapeHtml(baseState.message)}</p>`;
    if (!base) return '<p class="tool-empty">광고 계정을 고르면 기준 광고그룹을 찾아 옵니다.</p>';
    const group = base.group || {};
    const target = group.targeting || {};
    const ages = (target.ages || []).slice().sort((a, b) => Number(a) - Number(b));
    const on = base.basedOn || {};
    return `<div class="setup-tnd">
      <div><b>기준</b><span>${escapeHtml(on.group || '')} <small>(${escapeHtml(on.campaign || '')})</small>
        ${on.matchedGoal === false ? '<em class="setup-warn">같은 목표가 없어 같은 종류에서 가져왔습니다</em>' : ''}</span></div>
      <div><b>기준 지면</b><span>${escapeHtml((group.placements || []).join(' · ')) || '<i>없음</i>'} · ${escapeHtml((group.deviceTypes || []).join(' · '))}</span></div>
      <div><b>타겟</b><span>${escapeHtml(target.ageType === 'ALL' ? '나이 전체' : `${ages.join('·')}세`)} · ${escapeHtml(target.genderType === 'ALL' ? '성별 전체' : (target.genders || []).join('·'))} · ${escapeHtml(target.locationType === 'ALL' ? '지역 전체' : '지역 지정')}</span></div>
      <div><b>기준 입찰</b><span>${escapeHtml(group.bidStrategy || '')} · ${escapeHtml(group.pricingType || '')}${group.bidAmount ? ` · ${commaNum(group.bidAmount)}원` : ''}</span></div>
    </div>`;
  };

  const placementLabel = (code) => PLACEMENT_LABEL[code] || code;
  const bidLabel = (one) => `${BID_LABEL[one.bidStrategy] || one.bidStrategy || '?'} · ${one.pricingType || '?'}`;
  const isAutoBid = () => /auto/i.test(state.bidStrategy);

  /* 게재지면 — 여러 곳을 고른다.
     기본 다섯 곳에 더해, 계정이 실제로 쓴 지면 중 목록에 없는 코드도 함께 보여 준다.
     계정에서 쓴 적 없는 지면은 '미사용' 이라고 적는다 — 캠페인 유형에 따라 카카오가 막을 수 있어서다. */
  const placementBox = () => {
    const seen = choices.placements || [];
    const codes = PLACEMENT_ALL.concat(seen.filter((one) => PLACEMENT_ALL.indexOf(one) < 0));
    // 계정을 아직 못 읽었으면 '미사용' 을 달지 않는다 — 안 쓴 것이 아니라 모르는 것이다
    const tag = (code) => (seen.length && seen.indexOf(code) < 0 ? '<em class="setup-pill-tag">미사용</em>' : '');
    return `<div class="setup-field setup-choice"><span><b class="setup-req">게재지면</b>
      <small class="setup-hint">여러 곳을 고를 수 있습니다${seen.length ? ' · <b>미사용</b> 은 이 계정이 이 종류로 아직 쓴 적 없는 지면이라 카카오가 막을 수 있습니다' : ''}</small></span>
      <div class="setup-pills">${codes.map((code) => `<button type="button" class="setup-pill${state.placements.indexOf(code) >= 0 ? ' is-on' : ''}" data-placement="${escapeHtml(code)}">${escapeHtml(placementLabel(code))}${tag(code)}</button>`).join('')}</div>
    </div>`;
  };

  /* 입찰형태 — 계정이 같은 종류로 써 온 조합만 보여 준다.
     되는 조합이 캠페인 유형 · 목표마다 갈려, 문서의 코드를 박아 두면 만들 때 400 이 난다. */
  const bidBox = () => {
    const now = `${state.bidStrategy}|${state.pricingType}`;
    const list = (choices.bids || []).slice();
    if ((state.bidStrategy || state.pricingType) && !list.some((one) => one.key === now)) {
      list.unshift({ key: now, bidStrategy: state.bidStrategy, pricingType: state.pricingType });
    }
    if (!list.length) return '<p class="tool-empty">입찰형태는 기준 광고그룹을 읽은 뒤에 고를 수 있습니다.</p>';
    return `<div class="setup-field setup-choice"><span><b class="setup-req">입찰형태</b>
      <small class="setup-hint">이 계정이 같은 종류로 써 온 조합입니다 — 카카오가 받아 주는 값만 보여 줍니다</small></span>
      <div class="setup-pills">${list.map((one) => `<button type="button" class="setup-pill${one.key === now ? ' is-on' : ''}" data-bid="${escapeHtml(one.key)}">${escapeHtml(bidLabel(one))}</button>`).join('')}</div>
    </div>`;
  };

  /* 데모그래픽 · 맞춤타겟 — 기준 광고그룹 값이 켜져 있다. 지역 · 관심사 · 픽셀 타겟은 기준 그대로 간다. */
  const targetBox = () => {
    if (!base) return '';
    const lists = base.audiences || {};
    const genderPills = [['전체', ''], ['여성', 'F'], ['남성', 'M']].map(([label, code]) => {
      const on = code ? (state.genders.length === 1 && state.genders[0] === code) : state.genders.length !== 1;
      return `<button type="button" class="setup-pill${on ? ' is-on' : ''}" data-tgender="${code}">${label}</button>`;
    }).join('');
    const agePills = `<button type="button" class="setup-pill${state.ages.length ? '' : ' is-on'}" data-tage="">전체</button>`
      + AGE_CODES.map((code) => `<button type="button" class="setup-pill${state.ages.indexOf(code) >= 0 ? ' is-on' : ''}" data-tage="${code}">${ageLabel(code)}</button>`).join('');
    const audienceRows = AUDIENCE_KINDS.map((kind) => {
      const items = lists[kind.key] || [];
      if (!items.length) return '';
      return `<div class="setup-aud-kind"><small class="setup-hint">${escapeHtml(kind.label)}</small><div class="setup-pills">${items.map((one) => {
        const key = `${kind.key}:${one.id}`;
        const mode = state.audience[key] || '';
        const tag = mode === 'INCLUDE' ? '<em class="setup-pill-tag">포함</em>' : (mode === 'EXCLUDE' ? '<em class="setup-pill-tag">제외</em>' : '');
        const size = one.size ? ` · 모수 ${commaNum(one.size)}` : '';
        return `<button type="button" class="setup-pill${mode ? ' is-on' : ''}" data-aud="${escapeHtml(key)}" title="${escapeHtml(one.status + size)}">${escapeHtml(one.name)}${tag}</button>`;
      }).join('')}</div></div>`;
    }).join('');
    return `<div class="setup-field setup-choice"><span><b>성별</b></span><div class="setup-pills">${genderPills}</div></div>
      <div class="setup-field setup-choice"><span><b>나이</b><small class="setup-hint">여러 칸을 고를 수 있습니다 · 아무것도 안 고르면 전체</small></span><div class="setup-pills">${agePills}</div></div>
      <div class="setup-field setup-choice"><span><b>맞춤타겟</b><small class="setup-hint">누를 때마다 포함 → 제외 → 안 씀 · 카카오톡 채널은 늘 미닉스 · 지역 · 관심사 · 픽셀 타겟은 기준 광고그룹 그대로 갑니다</small></span>
        ${audienceRows || '<p class="tool-empty">이 계정에서 고를 수 있는 맞춤타겟이 없습니다.</p>'}</div>
      <p class="setup-note">${escapeHtml(targetSummary())}</p>`;
  };

  const sheetTable = () => {
    if (lookup.state === 'loading') return '<p class="tool-empty">시트를 읽는 중…</p>';
    if (lookup.state === 'error') return `<p class="setup-alert">${escapeHtml(lookup.message)}</p>`;
    if (lookup.state === 'idle') return '';
    if (!rows.length) return `<p class="tool-empty">${escapeHtml(lookup.message || '일치하는 줄 없음')}</p>`;
    const empty = rows.filter((row) => !urlOf(row)).length;
    return `<div class="tool-table-wrap"><table class="tool-table setup-table">
      <thead><tr><th>파일명</th><th>광고명</th><th>${escapeHtml(urlTypeLabel())}</th></tr></thead>
      <tbody>${rows.map((row) => `<tr>
        <td><span class="setup-code">${escapeHtml(row.file)}</span></td>
        <td>${escapeHtml(row.ad) || '<span class="tool-blank">-</span>'}</td>
        <td class="setup-url">${escapeHtml(urlOf(row)) || '<span class="tool-blank">비어 있음</span>'}</td>
      </tr>`).join('')}</tbody>
    </table></div>
    ${empty ? `<p class="setup-alert">랜딩 URL 이 비어 있는 줄이 ${empty}개 있습니다 — 시트의 <b>랜딩링크</b> 칸을 채우거나 URL 유형을 바꿔 주세요.</p>` : ''}`;
  };

  const picksBox = () => {
    if (!picks.length) return '<p class="tool-empty">아직 고른 소재가 없습니다.</p>';
    return `<div class="tool-table-wrap"><table class="tool-table setup-table">
      <thead><tr><th>파일</th><th>크기</th><th>올라갈 이름</th><th>랜딩 URL</th><th></th></tr></thead>
      <tbody>${picks.map((pick, i) => {
    const bad = sizeBad(pick);
    const url = urlFor(pick);
    return `<tr${bad || !url ? ' class="is-bad"' : ''}>
        <td><span class="setup-code">${escapeHtml(pick.name)}</span></td>
        <td>${pick.width}×${pick.height}${!isBoard() && ratioOf(pick) ? ` (${ratioOf(pick).label})` : ''} · ${Math.round(pick.size / 1024)}KB${bad ? `<br><small class="setup-warn">${escapeHtml(bad)}</small>` : ''}</td>
        <td>${escapeHtml(nameOf(pick))}</td>
        <td class="setup-url">${escapeHtml(url) || '<span class="setup-warn">짝지을 줄이 없습니다</span>'}</td>
        <td><button type="button" class="tool-media-remove" data-drop="${i}">×</button></td>
      </tr>`;
  }).join('')}</tbody>
    </table></div>`;
  };

  const workBox = () => {
    if (!work) return '';
    const ids = work.ids;
    return `<div class="setup-done">
      <div class="setup-done-head">
        <span class="setup-done-name"><b>${work.running ? '만드는 중…' : '끝났습니다'}</b>
          <small>${ids ? `캠페인 ${escapeHtml(ids.campaign)} · 광고그룹 ${escapeHtml(ids.group)} · ` : ''}소재 ${work.done}/${work.total}${work.failed ? ` · 실패 ${work.failed}` : ''}</small></span>
      </div>
      <ul class="setup-hist">${work.lines.map((line) => `<li${line.bad ? ' class="is-bad"' : ''}><b>${line.bad ? '⚠' : '✓'}</b><small>${escapeHtml(line.text)}</small></li>`).join('')}</ul>
      ${work.running ? '' : `<p class="setup-note">광고그룹은 <b>꺼진 상태</b>입니다. 카카오모먼트에서 소재 심사 결과를 확인하고 켜 주세요.</p>`}
    </div>`;
  };

  const issuesBox = () => {
    const list = attempted && !work ? problems() : [];
    if (!list.length) return '';
    return `<div class="setup-issues"><b>아래를 먼저 채워주세요</b><ul>${list.map((issue) => `<li>${escapeHtml(issue)}</li>`).join('')}</ul></div>`;
  };

  const render = () => {
    kakaoSetup.innerHTML = `
      <div class="tool-head">
        <h2>카카오 광고 세팅</h2>
        <p>행사명을 적으면 시트에서 <b>캠페인명 · 광고그룹명 · 랜딩 URL</b> 을 가져옵니다.
        이미 있는 광고그룹 하나를 <b>틀</b>로 골라 타겟팅 · 요일시간표를 그대로 본뜨고,
        <b>게재지면 · 입찰형태 · 성별 · 나이 · 맞춤타겟</b>은 아래에서 직접 고릅니다 (기준 광고그룹의 값이 미리 켜져 있습니다).
        소재 파일까지 고른 뒤 <b>만들기</b> 한 번으로 카카오모먼트에 올립니다.
        만든 광고그룹은 <b>꺼진 상태(OFF)</b> 로 두고, 소재는 <b>카카오 심사</b>를 거쳐야 노출됩니다.</p>
      </div>

      <section class="tool-card">
        <h3><span class="setup-req">광고 계정</span>${accounts.length ? `<small>${escapeHtml((accounts.find((one) => one.accountId === state.account) || {}).name || '')}</small>` : ''}</h3>
        ${accounts.length
    ? pills('account', accounts.map((one) => [one.name, one.accountId]), state.account)
    : '<p class="tool-empty">광고 계정을 읽는 중…</p>'}
        <div class="setup-field"><span>소재 종류<small class="setup-hint">${escapeHtml(KIND_SIZE[state.kind])}</small></span>${pills('kind', KINDS, state.kind)}</div>
      </section>

      <section class="tool-card">
        <h3>세팅</h3>
        <div class="setup-field setup-promo">
          <span class="setup-req">세팅명<small class="setup-hint">칸을 누르면 시트에 적힌 세팅명을 가져옵니다 · 제품을 고르면 그 제품 줄만 봅니다</small></span>
          <div class="setup-promo-row">
            <select data-field="product" class="setup-product">${productOptions(state.product)}</select>
            <span class="setup-combo setup-combo-setup">
              <span class="setup-combo-row">
                <input type="text" data-field="setup" value="${escapeHtml(state.setup)}" placeholder="고르거나 직접 적습니다 (예: 음쓰해방위크-1차)">
                <button type="button" class="setup-combo-toggle${setups.open ? ' is-open' : ''}" data-setuppick title="시트에 적힌 세팅명 고르기"><i data-lucide="chevron-${setups.open ? 'up' : 'down'}"></i></button>
              </span>
              ${setups.open ? `<div class="setup-combo-list">${setupInner()}</div>` : ''}
            </span>
            <button type="button" class="tool-add setup-lookup"${lookup.state === 'loading' ? ' disabled' : ''}><i data-lucide="search"></i>시트 조회</button>
          </div>
        </div>
        <div class="setup-field"><span>URL 유형<small class="setup-hint">NT · FM 은 랜딩링크 뒤에 이어 붙입니다</small></span>${pills('urltype', URL_TYPES.map(([value, label]) => [label, value]), state.urlType)}</div>
        ${sheetTable()}
      </section>

      <section class="tool-card">
        <div class="tool-list-head">
          <h3>새로 만들 캠페인 · 광고그룹
            <small>${escapeHtml(GOAL_LABEL[goalOf()])} 목표 · 마지막 ${escapeHtml(KIND_MEDIA[state.kind])} 광고그룹을 본뜹니다</small></h3>
          <div class="tool-list-actions">
            <button type="button" class="tool-copy-all setup-base-refresh"><i data-lucide="refresh-cw"></i>기준 새로고침</button>
          </div>
        </div>
        ${baseBox()}
        ${placementBox()}
        ${bidBox()}
        ${targetBox()}
        <div class="tool-grid setup-grid">
          ${campaignField()}
          ${textField('groupName', '광고그룹명', { required: true, hint: '시트에서 가져옵니다', placeholder: '시트 조회 후 자동 입력', wide: true })}
        </div>
        <div class="tool-grid setup-grid">
          <label><span class="setup-req">시작일</span><input type="date" data-field="beginDate" value="${escapeHtml(state.beginDate)}"></label>
          <label>종료일<small class="setup-hint">비우면 계속 게재</small><input type="date" data-field="endDate" value="${escapeHtml(state.endDate)}"></label>
          <label><span class="setup-req">일예산</span><small class="setup-hint">10,000원 이상</small>
            <input type="text" data-field="budget" inputmode="numeric" value="${escapeHtml(state.budget)}" placeholder="1,000,000"></label>
          <label>입찰금액<small class="setup-hint">${state.bidStrategy ? (isAutoBid() ? '자동입찰 — 0 으로 둡니다' : '수동입찰 — 1원 이상') : '자동입찰이면 0'}</small>
            <input type="text" data-field="bid" inputmode="numeric" value="${escapeHtml(state.bid)}" placeholder="0"></label>
        </div>
      </section>

      <section class="tool-card">
        <div class="tool-list-head">
          <h3>소재 <small>${picks.length}개</small></h3>
          <div class="tool-list-actions">
            <button type="button" class="tool-add setup-pick"><i data-lucide="image-plus"></i>소재 파일 고르기</button>
            <button type="button" class="tool-clear setup-clear-picks"${picks.length ? '' : ' disabled'}>비우기</button>
          </div>
        </div>
        <input type="file" class="setup-file" accept="image/png,image/jpeg" multiple hidden>
        <div class="setup-drop">여기로 파일을 끌어다 놓아도 됩니다 — NAS 폴더를 탐색기에서 열어 그대로 끌어오세요.</div>
        ${picksBox()}
        <div class="tool-grid setup-grid">
          ${textField('altText', '음성 안내', { required: true, hint: '30자 이내 · 카카오 필수값 — 이미지를 소리로 읽어 주는 문구입니다 (모먼트의 \'이미지 설명\')', placeholder: '미닉스 더 플렌더mini 론칭특가', wide: true })}
        </div>
        ${isBoard() ? '' : `<div class="tool-grid setup-grid">
          ${textField('title', '제목', { required: true, hint: '25자 이내', placeholder: '오늘만! 스타벅스 1만원권 이벤트', wide: true })}
          ${textField('description', '설명', { required: true, hint: '45자 이내', placeholder: '미닉스 미니 김치냉장고 파격특가', wide: true })}
          ${textField('profileName', '프로필 이름', { required: true, hint: '20자 이내 · 틀 소재에서 가져옵니다', placeholder: '미닉스' })}
          <label>행동 버튼
            <select data-field="action">${ACTIONS.map(([value, label]) => `<option value="${value}"${value === state.action ? ' selected' : ''}>${escapeHtml(label)}</option>`).join('')}</select></label>
        </div>
        <p class="setup-note">프로필 이미지는 틀 광고그룹의 소재에서 물려받습니다${sampleImage() ? '' : ' — 아직 못 가져왔습니다'}.</p>`}
      </section>

      <section class="tool-card">
        <h3>만들기</h3>
        <div class="setup-run">
          <button type="button" class="tool-add setup-make"${work && work.running ? ' disabled' : ''}>
            <i data-lucide="megaphone"></i>${work && work.running ? '만드는 중…' : '카카오에 만들기'}</button>
          <small>캠페인 · 광고그룹을 만들고 소재를 하나씩 올립니다 (카카오가 1초에 하나만 받습니다).</small>
        </div>
        ${issuesBox()}
        ${workBox()}
      </section>

      <section class="tool-card">
        <div class="tool-list-head">
          <h3>만든 기록 <small>${history.length}건</small></h3>
          <div class="tool-list-actions"><button type="button" class="tool-clear setup-hist-clear"${history.length ? '' : ' disabled'}>기록 비우기</button></div>
        </div>
        ${history.length
    ? `<ul class="setup-hist">${history.map((entry) => `<li><b>${escapeHtml(entry.group)}</b><small>${escapeHtml(entry.kind || '')} · 소재 ${entry.ok}개${entry.bad ? ` (실패 ${entry.bad})` : ''} · 광고그룹 ${escapeHtml(String(entry.groupId || ''))} · ${escapeHtml(entry.at)}</small></li>`).join('')}</ul>`
    : '<p class="tool-empty">아직 만든 것이 없습니다.</p>'}
      </section>`;
    lucide.createIcons();
  };

  kakaoSetup.addEventListener('input', (event) => {
    const field = event.target.closest('[data-field]');
    if (!field || field.tagName === 'SELECT' || field.type === 'date') return;
    if (field.dataset.field === 'budget' || field.dataset.field === 'bid') {
      const raw = digitsOf(field.value);
      field.value = raw ? commaNum(parseInt(raw, 10)) : '';
    }
    state[field.dataset.field] = field.value;
    // 캠페인 고르개가 열려 있으면 적는 대로 목록을 좁힌다 (입력칸은 그대로 두고 목록만 바꿔 끼운다)
    if (field.dataset.field === 'campaignName' && campaigns.open) {
      const box = kakaoSetup.querySelector('.setup-combo-campaign .setup-combo-list');
      if (box) box.innerHTML = comboInner();
    }
    // 적는 대로 세팅명 보기를 좁힌다 (입력칸은 그대로 두고 목록만 바꿔 끼운다)
    if (field.dataset.field === 'setup' && setups.open) {
      const box = kakaoSetup.querySelector('.setup-combo-setup .setup-combo-list');
      if (box) box.innerHTML = setupInner();
    }
    save();
  });

  // 세팅명 칸을 고르면 보기가 열린다 (화살표를 따로 누르지 않아도 된다)
  kakaoSetup.addEventListener('focusin', (event) => {
    const field = event.target.closest('[data-field="setup"]');
    if (!field || setups.open) return;
    openSetups();
  });

  kakaoSetup.addEventListener('change', (event) => {
    const file = event.target.closest('.setup-file');
    if (file) { addFiles(file.files); file.value = ''; return; }
    const field = event.target.closest('[data-field]');
    if (!field || (field.tagName !== 'SELECT' && field.type !== 'date')) return;
    state[field.dataset.field] = field.value;
    save();
    render();
  });

  kakaoSetup.addEventListener('click', (event) => {
    // 세팅명 고르개 — 캠페인 고르개와 같은 모양의 단추라 이쪽을 먼저 가른다
    if (event.target.closest('[data-setuppick]')) {
      if (setups.open) { setups.open = false; return render(); }
      return loadSetups(false);
    }
    if (event.target.closest('[data-setupre]')) return loadSetups(true);
    const setupHit = event.target.closest('[data-setupname]');
    if (setupHit) {
      state.setup = setupHit.dataset.setupname;
      setups.open = false;
      save();
      render();
      return lookupSheet();   // 골랐으면 바로 조회한다 — 다음에 할 일이 그것뿐이다
    }
    if (setups.open && !event.target.closest('.setup-combo-setup')) {
      setups.open = false;
      render();
    }

    // 캠페인명 고르개 먼저 본다 (다른 것을 누르면 닫혀야 한다)
    if (event.target.closest('.setup-combo-toggle')) {
      if (campaigns.open) { campaigns.open = false; return render(); }
      return loadCampaigns(false);
    }
    if (event.target.closest('.setup-combo-refresh')) return loadCampaigns(true);
    const pickedCampaign = event.target.closest('[data-campaign]');
    if (pickedCampaign) {
      state.campaignName = pickedCampaign.dataset.campaign;
      campaigns.open = false;
      save();
      return render();
    }
    if (campaigns.open && !event.target.closest('.setup-combo-campaign')) {
      campaigns.open = false;
      render();
    }

    const account = event.target.closest('[data-account]');
    const kind = event.target.closest('[data-kind]');
    const urlType = event.target.closest('[data-urltype]');
    const drop = event.target.closest('[data-drop]');
    const placement = event.target.closest('[data-placement]');
    const bid = event.target.closest('[data-bid]');
    const tGender = event.target.closest('[data-tgender]');
    const tAge = event.target.closest('[data-tage]');
    const aud = event.target.closest('[data-aud]');

    // 성별은 하나만 (전체 · 여성 · 남성)
    if (tGender) {
      state.genders = tGender.dataset.tgender ? [tGender.dataset.tgender] : [];
      save();
      return render();
    }
    // 나이는 여러 칸을 켰다 껐다 한다. '전체' 는 모두 끈다
    if (tAge) {
      const code = tAge.dataset.tage;
      if (!code) state.ages = [];
      else if (state.ages.indexOf(code) >= 0) state.ages = state.ages.filter((one) => one !== code);
      else state.ages = state.ages.concat(code);
      if (state.ages.length === AGE_CODES.length) state.ages = [];
      save();
      return render();
    }
    // 맞춤타겟은 누를 때마다 포함 → 제외 → 안 씀
    if (aud) {
      const key = aud.dataset.aud;
      const now = state.audience[key];
      if (!now) state.audience[key] = 'INCLUDE';
      else if (now === 'INCLUDE') state.audience[key] = 'EXCLUDE';
      else delete state.audience[key];
      save();
      return render();
    }

    if (drop) { picks.splice(Number(drop.dataset.drop), 1); return render(); }

    // 게재지면은 켰다 껐다 한다 (여러 곳을 동시에 쓴다)
    if (placement) {
      const code = placement.dataset.placement;
      const at = state.placements.indexOf(code);
      if (at >= 0) state.placements.splice(at, 1);
      else state.placements.push(code);
      save();
      return render();
    }
    // 입찰형태는 하나만 고른다
    if (bid) {
      const parts = String(bid.dataset.bid).split('|');
      state.bidStrategy = parts[0] || '';
      state.pricingType = parts[1] || '';
      save();
      return render();
    }

    if (account || kind || urlType) {
      const wasAccount = state.account;
      const wasKind = state.kind;
      if (account) { state.account = account.dataset.account; base = null; }
      if (kind) {
        state.kind = kind.dataset.kind;
        base = null;
        rows = [];
        lookup = { state: 'idle', message: '' };
      }
      if (urlType) state.urlType = urlType.dataset.urltype;
      // 계정 · 종류가 **바뀌면** 되는 게재지면 · 입찰형태도 달라진다 — 새 기준에서 다시 채운다.
      // 이미 고른 것을 또 눌렀을 때는 손대지 않는다 (사람이 고른 지면이 지워지면 안 된다)
      if (state.account !== wasAccount || state.kind !== wasKind) {
        choices = { placements: [], deviceTypes: [], bids: [] };
        state.placements = [];
        state.bidStrategy = '';
        state.pricingType = '';
        // 맞춤타겟은 계정마다 다르다 — 새 기준에서 다시 채운다
        state.genders = [];
        state.ages = [];
        state.audience = {};
        state.targetFrom = '';
      }
      save();
      render();
      if (account || kind) loadBase(false);
      return;
    }

    if (event.target.closest('.setup-pick')) return kakaoSetup.querySelector('.setup-file').click();
    if (event.target.closest('.setup-clear-picks')) { picks = []; return render(); }
    if (event.target.closest('.setup-base-refresh')) return loadBase(true);
    if (event.target.closest('.setup-lookup')) return lookupSheet();
    if (event.target.closest('.setup-make')) {
      if (work && work.running) return undefined;
      const list = problems();
      if (!list.length && !window.confirm(`카카오모먼트에 실제로 만듭니다.\n\n광고그룹: ${tr(state.groupName)}\n게재지면: ${state.placements.map(placementLabel).join(' · ')}\n입찰형태: ${bidLabel({ bidStrategy: state.bidStrategy, pricingType: state.pricingType })}\n타겟: ${targetSummary()}\n소재: ${picks.filter((one) => !sizeBad(one) && urlFor(one)).length}개\n\n진행할까요?`)) return undefined;
      work = null;
      return makeAll();
    }
    if (event.target.closest('.setup-hist-clear')) {
      if (!window.confirm(`기록 ${history.length}건을 지울까요?`)) return undefined;
      history = [];
      saveHistory();
      return render();
    }
    return undefined;
  });

  kakaoSetup.addEventListener('keydown', (event) => {
    if (event.key === 'Enter' && event.target.dataset.field === 'event') {
      event.preventDefault();
      lookupSheet();
    }
  });

  kakaoSetup.addEventListener('dragover', (event) => {
    if (!event.target.closest('.setup-drop')) return;
    event.preventDefault();
    event.target.closest('.setup-drop').classList.add('is-over');
  });
  kakaoSetup.addEventListener('dragleave', (event) => {
    const box = event.target.closest('.setup-drop');
    if (box) box.classList.remove('is-over');
  });
  kakaoSetup.addEventListener('drop', (event) => {
    const box = event.target.closest('.setup-drop');
    if (!box) return;
    event.preventDefault();
    box.classList.remove('is-over');
    addFiles(event.dataTransfer.files);
  });

  render();

  // 계정 · 캠페인은 이 화면을 처음 열 때만 읽는다 (안 쓰는 사람에게 카카오를 부르지 않는다)
  let woke = false;
  const wake = () => {
    if (woke) return;
    woke = true;
    loadAccounts();
  };
  new MutationObserver(() => { if (!kakaoSetup.hidden) wake(); })
    .observe(kakaoSetup, { attributes: true, attributeFilter: ['hidden'] });
  if (!kakaoSetup.hidden) wake();
}

// ── 광고자동 세팅 · UTM 빌더 ────────────────────────────────────────
// 파일명 적재 시트(Code.gs)가 자동으로 붙이는 UTM 을, 시트를 거치지 않고 손으로 만드는 화면.
// 규칙과 대응표는 시트의 `설정` 탭 기본값과 같다. 시트에서 대응표를 고쳤다면 여기도 맞춰야 한다.
const utmBuilder = document.querySelector('#utm-builder');
if (utmBuilder) {
  const STORAGE_KEY = 'minix-utm-builder-v1';
  const FILENAME_KEY = 'minix-filename-tool-v3';

  // 담당자 이니셜. 목록에 없으면 직접 적어도 된다.
  const OWNERS = ['ohy', 'ljm', 'lhj', 'khb', 'cyj'];

  // 적재시트의 파트 탭. 고른 파트의 탭으로 들어간다.
  const PARTS = ['세일즈마케팅', '더플렌더_파트', '생활가전_파트'];

  // 매체 → utm_source · utm_medium (utm_medium 에는 지면을 적는다)
  const MEDIA = [
    ['메타', 'facebook', 'display'],
    ['GFA-피드', 'gfa', 'feed'],
    ['GFA-쇼핑소식', 'gfa', 'shopping'],
    ['GFA-스마트채널', 'gfa', 'smart'],
    ['카카오-비즈보드', 'kakao', 'bizboard'],
    ['카카오-디스플레이', 'kakao', 'display'],
    ['구글-디멘드젠', 'google', 'demandgen'],
    ['인플루언서-인스타', 'influencer-ig', 'affiliate'],
    ['인플루언서-유튜브', 'influencer-youtube', 'affiliate'],
    ['인플루언서', 'influencer', 'affiliate'],
  ];
  const PURPOSES = [
    ['구매', 'purchase'], ['트래픽', 'traffic'], ['참여', 'participation'], ['잠재고객', 'prospect'],
    ['브랜딩', 'branding'], ['도달', 'reach'], ['가입', 'sign-up'], ['메시지', 'message'],
    ['친구추가', 'friend'], ['재생', 'view'],
  ];
  // 광고그룹명을 만들려면 행사채널이 필요하다. (파일명 화면과 같은 목록)
  // 영어값(매출채널)은 설정 탭 K:L 과 같은 표다. 시트에서 고친 값이 오면 그것을 먼저 쓴다.
  const SALES = [
    ['네이버', 'naver'], ['오늘의집', 'ohouse'], ['카카오', 'kakao'], ['CJ', 'cj'],
    ['G마켓', 'gmarket'], ['29CM', '29cm'], ['컬리', 'kurly'], ['이마트', 'emart'],
    ['11번가', '11st'], ['하이마트', 'himart'], ['전자랜드', 'etland'], ['현대홈쇼핑', 'hyundai'],
    ['롯데홈쇼핑', 'lotte'], ['롯데', 'lotte'], ['쿠팡', 'coupang'], ['자사몰', 'officialWebsite'],
    ['공구', 'groupbuy'], ['오프라인', 'offline'], ['이벤트', 'event'], ['KOL 라이브', 'kolLive'],
  ];
  const PRODUCTS = [
    ['더플렌더', 'flender'], ['더플렌더mini', 'flender-mini'], ['더플렌더PLUS', 'flender-plus'],
    ['더플렌더MAX', 'flender-max'], ['더슬림', 'theslim'], ['더시프트', 'theshift'],
    ['더에어드라이', 'theairdry'], ['식기세척기', 'dishwasher'], ['건조기', 'dryer'],
    ['건조기필터', 'dryerfilter'], ['건조기시트', 'dryersheets'], ['하드필터', 'hardfilter'],
    ['하드락필터', 'hardfilter-rock'], ['푸드컨테이너', 'foodcontainer'], ['식기세제', 'dishdetergent'],
    ['악세사리', 'accessories'],
  ];

  // 메타 광고 세팅과 같은 4가지. 고른 것이 목록 · 복사에 쓰인다.
  const URL_TYPES = [['url', 'URL'], ['linkGA', 'LINK(GA)'], ['nt', 'NT(네이버)'], ['fm', 'FM(라이브)'],
    ['fmPreview', 'FM(라이브예고)']];

  /* 라이브예고는 쇼핑라이브 예고 페이지 주소로 **늘 시작**한다 — 랜딩링크 칸에는 그 뒤 토막
     (라이브 번호)만 적는다. 주소를 통째로 붙여 넣어도 앞부분이 두 번 붙지 않게 떼고 붙인다.
     파라미터는 FM(라이브)와 같다 (fm · sn · ea). */
  const LIVE_PREVIEW_BASE = 'https://view.shoppinglive.naver.com/lives/';
  const livePreviewUrl = (url) => LIVE_PREVIEW_BASE
    + tr(url).replace(/^https?:\/\/view\.shoppinglive\.naver\.com\/lives\//i, '').replace(/^\/+/, '');

  // 시트가 이 라벨을 보고 자기 열에 넣는다. 열 차례는 시트가 알아서 맞춘다.
  const SHEET_COLUMNS = [
    { key: 'filename', label: '파일명' },
    { key: 'media', label: '매체' },
    { key: 'eventDate', label: '행사일자' },
    { key: 'product', label: '상품명' },
    { key: 'channel', label: '행사채널' },
    { key: 'event', label: '행사명' },
    { key: 'owner', label: '담당자' },
    { key: 'url', label: '랜딩링크' },
    { key: 'purposeCode', label: '목적' },
    // 시트가 FM(라이브예고) 칸을 채울지 이 값으로 가린다 (라이브예고로 만든 줄만 채운다)
    { key: 'urlType', label: 'URL유형' },
  ];

  const escapeHtml = (value) => String(value ?? '').replace(/[&<>"']/g, (ch) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch]));
  const newId = () => (window.crypto?.randomUUID ? window.crypto.randomUUID() : `u-${Date.now()}-${Math.random().toString(16).slice(2)}`);
  const tr = (value) => String(value ?? '').trim();

  // 목록에 없는 상품 · 매체는 여기에 직접 넣는다 (브라우저에만 남는다)
  const CUSTOM_OPTION = '__custom__';
  const CODE_RULE = /^[A-Za-z0-9][A-Za-z0-9_-]*$/;

  const defaults = { part: PARTS[0], date: '', product: '', channel: '', event: '', owner: '', media: '', purpose: '', filenames: '', url: '', urlType: 'linkGA', customProducts: [], customMedia: [] };
  let state = { ...defaults };
  let entries = [];
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) || 'null');
    if (saved && typeof saved === 'object') {
      state = { ...defaults, ...(saved.state || {}) };
      entries = Array.isArray(saved.entries) ? saved.entries : [];
    }
  } catch { /* 저장값이 깨졌으면 기본값으로 시작한다 */ }
  // 예전 저장값에는 직접 추가 목록이 없다
  state.customProducts = (Array.isArray(state.customProducts) ? state.customProducts : [])
    .filter((entry) => entry && entry.name && entry.code);
  state.customMedia = (Array.isArray(state.customMedia) ? state.customMedia : [])
    .filter((entry) => entry && entry.name && entry.source);
  /* 아직 적재하지 않은 줄은 시트에 함께 담는다. 그 PC 를 안 켜면 아무도 모르고,
     브라우저를 비우면 잃는다. **적재된 줄은 올리지 않는다** — 이미 파트 탭에 있다.
     그 줄은 이 브라우저에만 영수증처럼 남는다. localStorage 는 사본이다. */
  // 아직 안 올렸고 앞으로 올릴 줄 (시트에 담아 두는 대기 줄)
  const waiting = () => entries.filter((entry) => !entry.sent);

  const KNOWN_KEY = 'minix-utm-wait-known';
  const knownRead = () => {
    try {
      const kept = JSON.parse(localStorage.getItem(KNOWN_KEY) || '[]');
      return Array.isArray(kept) ? kept : [];
    } catch { return []; }
  };
  const knownWrite = (ids) => { try { localStorage.setItem(KNOWN_KEY, JSON.stringify(ids)); } catch { /* 거들기다 */ } };

  let waitNote = '';
  let waitSaveWait = null;
  let waitSent = '';        // 시트에 마지막으로 올린 대기 목록 (그대로면 다시 안 보낸다)
  const waitTell = () => {
    const box = utmBuilder.querySelector('.week-note');
    if (box) box.textContent = waitNote;
  };
  const utmCache = () => localStorage.setItem(STORAGE_KEY, JSON.stringify({ state, entries }));

  const save = () => {
    utmCache();
    // 폼 칸을 고칠 때도 save 가 불린다. 대기 줄이 그대로면 시트를 두드리지 않는다.
    if (JSON.stringify(waiting()) === waitSent) return;
    if (waitSaveWait) window.clearTimeout(waitSaveWait);
    waitNote = '대기 줄 저장 중…';
    waitTell();
    waitSaveWait = window.setTimeout(() => {
      waitSaveWait = null;
      const mine = waiting();
      const text = JSON.stringify(mine);
      // base = 이 화면이 아는 대기 줄 ID (설명은 주간소재요청 쪽과 같다)
      askSheet({ action: 'utmWaitPut', rows: mine, base: knownRead(), by: '' })
        .then(() => {
          waitSent = text;
          knownWrite(mine.map((one) => one.id));
          waitNote = mine.length
            ? `대기 ${mine.length}건 저장됨 ${new Date().toLocaleTimeString('ko-KR', { hour: '2-digit', minute: '2-digit' })}`
            : '대기 줄 없음';
        })
        .catch((reason) => { waitNote = `시트에 저장 못 함 — ${reason.message} (이 브라우저에는 남아 있습니다)`; })
        .then(waitTell);
    }, 700);
  };

  /* 시트에서 받아 온다. 적재된 줄(영수증)은 이 브라우저 것을 그대로 두고, 대기 줄만 갈아 준다.
     처음 받을 때는 이 브라우저에만 있던 대기 줄을 버리지 않고 합쳐 올린다.
     시트가 한 번이라도 갖고 있던 ID 가 사라졌으면 남이 적재하거나 지운 것이라 되살리지 않는다. */
  let waitPulled = false;
  const pullWait = (mine) => askSheet({ action: 'utmWaitGet' })
    .then((body) => {
      const got = (body.rows || []).filter((one) => one && one.id);
      const sent = entries.filter((entry) => entry.sent);
      const first = !waitPulled;
      waitPulled = true;
      let push = false;
      if (first && !mine) {
        const known = knownRead();
        const onlyHere = entries.filter((one) => !one.sent && !known.includes(one.id)
          && !got.some((there) => there.id === one.id));
        entries = got.concat(onlyHere, sent);
        push = onlyHere.length > 0;
        if (push) waitNote = `이 브라우저에만 있던 대기 ${onlyHere.length}건을 시트에 올립니다`;
      } else {
        entries = got.concat(sent);
      }
      utmCache();
      knownWrite(got.map((one) => one.id));
      if (!push) waitSent = JSON.stringify(waiting());
      if (!push) waitNote = got.length ? `시트의 대기 ${got.length}건` : '대기 줄 없음';
      render();
      if (push) save();
      else waitTell();
    })
    .catch((reason) => {
      waitNote = `시트에서 못 읽었습니다 — ${reason.message} (이 브라우저 값만 보입니다)`;
      waitTell();
    });

  // 광고소재 파일명 화면에서 발번한 목록 (세로형은 뺀다)
  const issuedFilenames = () => {
    let saved = null;
    try { saved = JSON.parse(localStorage.getItem(FILENAME_KEY) || 'null'); } catch { saved = null; }
    return (saved?.issued || []).filter((entry) => entry && !entry.vertical && entry.filename);
  };
  const issuedOf = (filename) => issuedFilenames().find((entry) => entry.filename === filename) || null;

  const VERTICAL_MARK = '(세로)';

  // 한 줄에 하나씩. 쉼표로 붙여 넣어도 받아 준다.
  const namesOf = (text) => {
    const seen = [];
    String(text || '').split(/[\n,]/).forEach((line) => {
      const name = tr(line);
      if (!name || name.indexOf(VERTICAL_MARK) >= 0 || seen.indexOf(name) >= 0) return;
      seen.push(name);
    });
    return seen;
  };

  // ── 시트와 같은 규칙 ──────────────────────────────────────────
  const codeOf = (filename) => (/^[A-Za-z0-9]+-\d+/.exec(tr(filename)) || [tr(filename)])[0];
  const stampOf = (date) => tr(date).replace(/-/g, '');
  // 시트 `설정` 탭에서 읽어 온 대응표. 시트가 수식의 기준표라 이쪽이 우선이다.
  // 못 읽어도(오프라인 · 배포 전) 아래 기본 목록으로 그대로 굴러간다.
  let sheetConfig = { media: [], product: [], sales: [] };
  let configState = 'idle'; // idle | loading | done | error
  let syncState = null;     // { at, state: saving|saved|failed, message }

  // 기본 목록 → 시트에서 읽은 것 → 이 브라우저에만 있는 것 순으로 잇는다 (이름 중복은 앞의 것을 남긴다)
  const merge = (base, extra) => {
    const out = [...base];
    extra.forEach((row) => { if (row[0] && !out.some(([label]) => label === row[0])) out.push(row); });
    return out;
  };
  const allProducts = () => merge(merge(PRODUCTS, sheetConfig.product), state.customProducts.map((entry) => [entry.name, entry.code]));
  const allMedia = () => merge(merge(MEDIA, sheetConfig.media), state.customMedia.map((entry) => [entry.name, entry.source, entry.medium]));
  // 행사채널 → 매출채널(영문). 시트에서 읽은 것이 있으면 그것을 먼저 쓴다.
  const allSales = () => merge(SALES, sheetConfig.sales || []);

  // 시트에 이미 있는 이름은 브라우저 전용 목록에서 지운다 (칩이 중복으로 남지 않게)
  const dropSynced = () => {
    const inSheet = (list, name) => list.some(([label]) => label === name);
    const before = state.customProducts.length + state.customMedia.length;
    state.customProducts = state.customProducts.filter((entry) => !inSheet(sheetConfig.product, entry.name));
    state.customMedia = state.customMedia.filter((entry) => !inSheet(sheetConfig.media, entry.name));
    if (before !== state.customProducts.length + state.customMedia.length) save();
  };

  const loadConfig = () => {
    if (configState === 'loading' || configState === 'done') return;
    configState = 'loading';
    window.fetch(SHEET_ENDPOINT, {
      method: 'POST',
      headers: { 'Content-Type': 'text/plain;charset=utf-8' },
      body: JSON.stringify({ action: 'configList' }),
    })
      .then((response) => (response.ok ? response.json() : Promise.reject(new Error(`HTTP ${response.status}`))))
      .then((data) => {
        if (!data || !data.ok) throw new Error((data && data.error) || '설정을 읽지 못했습니다');
        sheetConfig = {
          media: (data.media || []).filter((row) => row[0] && row[1]),
          product: (data.product || []).filter((row) => row[0] && row[1]),
          sales: (data.sales || []).filter((row) => row[0] && row[1]),
        };
        configState = 'done';
        dropSynced();
        render();
      })
      .catch(() => { configState = 'error'; render(); });
  };

  const productCode = (name) => (allProducts().find(([label]) => label === name) || [, tr(name)])[1];
  const salesCode = (name) => (allSales().find(([label]) => label === name) || [, ''])[1];
  // 고르는 칸에는 '한글 · 영문' 을 같이 적는다. 어떤 영어값으로 들어가는지 고를 때 보이게.
  // (고른 값 자체는 한글 그대로다 — 시트 수식이 한글을 열쇠로 찾기 때문이다)
  const withCode = (label, code) => (code ? `${label} · ${code}` : label);
  const purposeCode = (name) => (PURPOSES.find(([label]) => label === name) || [, tr(name)])[1];
  const mediaRow = (name) => allMedia().find(([label]) => label === name) || [, '', ''];

  const head = (url) => (url ? url + (url.indexOf('?') >= 0 ? '&' : '?') : '?');
  const query = (pairs) => pairs.filter(([, value]) => value).map(([key, value]) => `${key}=${value}`).join('&');

  const build = (input) => {
    const [, source, medium] = mediaRow(input.media);
    const url = tr(input.url);
    const content = [stampOf(input.date), productCode(input.product), codeOf(input.filename), tr(input.owner)]
      .filter(Boolean).join('_');
    const campaign = purposeCode(input.purpose);
    const term = /sa/.test(medium) ? '{keyword}' : '';
    return {
      source,
      medium,
      campaign,
      content,
      term,
      linkGA: url && source
        ? head(url) + query([['utm_source', source], ['utm_medium', medium], ['utm_campaign', campaign], ['utm_content', content], ['utm_term', term]])
        : '',
      nt: source
        ? head(url) + query([['nt_source', [source, medium].filter(Boolean).join('_')], ['nt_medium', content]])
        : '',
      fm: source
        ? head(url) + query([['fm', source], ['sn', medium], ['ea', content]])
        : '',
      fmPreview: source
        ? head(livePreviewUrl(url)) + query([['fm', source], ['sn', medium], ['ea', content]])
        : '',
    };
  };

  const urlTypeLabel = () => (URL_TYPES.find(([value]) => value === state.urlType) || [])[1] || 'URL';
  const urlOf = (entry, row) => (state.urlType === 'url' ? tr(entry.url) : row[state.urlType]);
  const pills = (attr, items, current) => `<div class="setup-pills">${items
    .map(([value, label]) => `<button type="button" class="setup-pill${value === current ? ' is-on' : ''}" data-${attr}="${escapeHtml(value)}">${escapeHtml(label)}</button>`)
    .join('')}</div>`;

  // 최종행사명 = YYMMDD_상품명_… (발번 때 만든 것이 있으면 그것을 그대로 쓴다)
  const finalNameOf = (filename) => {
    const found = issuedOf(filename);
    if (found?.campaign) return found.campaign;
    const stamp = stampOf(state.date).slice(2);
    return [stamp, state.product].filter(Boolean).join('_');
  };

  // ── 화면 ──────────────────────────────────────────────────────
  // 미리보기에는 실제로 쓰는 링크 3종만 둔다. (utm_* 낱개 값은 엑셀에는 그대로 들어간다)
  const PREVIEW_ROWS = [
    ['LINK(GA)', 'linkGA', '랜딩링크를 채우면 만들어집니다'],
    ['NT(네이버)', 'nt', '네이버스토어 링크 뒤에 붙입니다'],
    ['FM(라이브)', 'fm', '쇼핑라이브 링크 뒤에 붙입니다'],
    ['FM(라이브예고)', 'fmPreview', LIVE_PREVIEW_BASE + ' + 랜딩링크'],
  ];

  const options = (list, picked, showCode) => list
    .map(([label, code]) => `<option value="${escapeHtml(label)}"${label === picked ? ' selected' : ''}>`
      + `${escapeHtml(showCode ? withCode(label, code) : label)}</option>`).join('');

  // 목록 맨 뒤에 "직접 추가…" 를 붙인 select 용 마크업
  const optionsWithCustom = (list, picked, showCode) =>
    `${options(list, picked, showCode)}<option value="${CUSTOM_OPTION}">+ 직접 추가…</option>`;

  // ── 상품 · 매체 직접 추가 ─────────────────────────────────────
  // 상품은 [이름, 코드], 매체는 [이름, utm_source, utm_medium] 이라 이름만으로는 부족하다.
  let modal = { open: false, kind: '', name: '', code: '', source: '', medium: '', error: '' };

  const openModal = (kind) => {
    modal = { open: true, kind, name: '', code: '', source: '', medium: '', error: '' };
    render();
    utmBuilder.querySelector('[data-new="name"]')?.focus();
  };
  const closeModal = () => {
    modal = { open: false, kind: '', name: '', code: '', source: '', medium: '', error: '' };
    render();
  };

  const registerCustom = () => {
    const name = tr(modal.name);
    if (!name) return (modal.error = modal.kind === 'product' ? '상품명(국문) 을 적어 주세요.' : '매체(국문) 을 적어 주세요.'), render();

    const codeError = (label) => `${label} 은 영문 · 숫자와 - _ 만 쓸 수 있습니다. (한글 · 띄어쓰기 불가)`;

    if (modal.kind === 'product') {
      const code = tr(modal.code);
      if (!code) return (modal.error = '상품명(영어) 를 적어 주세요.'), render();
      if (!CODE_RULE.test(code)) return (modal.error = codeError('상품명(영어)')), render();
      if (allProducts().some(([label]) => label === name)) return (modal.error = '이미 있는 상품명입니다.'), render();
      state.customProducts = [...state.customProducts, { name, code }];
      state.product = name;
    } else {
      const source = tr(modal.source);
      const medium = tr(modal.medium);
      if (!source) return (modal.error = 'source(매체영어) 를 적어 주세요.'), render();
      if (!CODE_RULE.test(source)) return (modal.error = codeError('source(매체영어)')), render();
      if (!medium) return (modal.error = 'medium(구좌) 를 적어 주세요.'), render();
      if (!CODE_RULE.test(medium)) return (modal.error = codeError('medium(구좌)')), render();
      if (allMedia().some(([label]) => label === name)) return (modal.error = '이미 있는 매체명입니다.'), render();
      state.customMedia = [...state.customMedia, { name, source, medium }];
      state.media = name;
    }

    const sent = modal.kind === 'product'
      ? { action: 'configAdd', kind: 'product', name, code: tr(modal.code) }
      : { action: 'configAdd', kind: 'media', name, source: tr(modal.source), medium: tr(modal.medium) };

    modal = { open: false, kind: '', name: '', code: '', source: '', medium: '', error: '' };
    save();
    render();

    // 시트 `설정` 탭에도 넣는다. 여기 없으면 적재된 줄의 UTM 수식이 값을 못 찾는다.
    // 실패해도 이 브라우저에서는 계속 쓸 수 있으므로 막지 않고 알리기만 한다.
    syncState = { at: sent.name, state: 'saving' };
    render();
    window.fetch(SHEET_ENDPOINT, {
      method: 'POST',
      headers: { 'Content-Type': 'text/plain;charset=utf-8' },
      body: JSON.stringify(sent),
    })
      .then((response) => (response.ok ? response.json() : Promise.reject(new Error(`HTTP ${response.status}`))))
      .then((data) => {
        if (!data || !data.ok) throw new Error((data && data.error) || '시트가 거절했습니다');
        syncState = { at: sent.name, state: 'saved' };
        configState = 'idle';
        loadConfig();
        render();
      })
      .catch((error) => { syncState = { at: sent.name, state: 'failed', message: error.message }; render(); });
  };

  const removeCustom = (kind, name) => {
    if (kind === 'product') {
      state.customProducts = state.customProducts.filter((entry) => entry.name !== name);
      if (state.product === name) state.product = '';
    } else {
      state.customMedia = state.customMedia.filter((entry) => entry.name !== name);
      if (state.media === name) state.media = '';
    }
    save();
    render();
  };

  // 입력하는 대로 어떤 값이 들어갈지 보여준다
  const modalPreview = () => (modal.kind === 'product'
    ? `utm_content 에 <code>${escapeHtml(tr(modal.code) || 'code')}</code> 로 들어갑니다`
    : `utm_source=<code>${escapeHtml(tr(modal.source) || 'source')}</code> · utm_medium=<code>${escapeHtml(tr(modal.medium) || '(없음)')}</code>`);

  const customModal = () => {
    if (!modal.open) return '';
    const isProduct = modal.kind === 'product';
    return `
      <div class="tool-modal">
        <div class="tool-modal-backdrop"></div>
        <div class="tool-modal-panel" role="dialog" aria-label="${isProduct ? '상품명 직접 추가' : '매체 직접 추가'}">
          <h3>${isProduct ? '상품명 직접 추가' : '매체 직접 추가'}</h3>
          ${isProduct
            ? `<label><span class="setup-req">상품명(국문)</span><input type="text" data-new="name" value="${escapeHtml(modal.name)}" placeholder="예: 더플렌더AIR"></label>
               <label><span class="setup-req">상품명(영어)</span><input type="text" data-new="code" value="${escapeHtml(modal.code)}" placeholder="예: flender-air"></label>`
            : `<label><span class="setup-req">매체(국문)</span><input type="text" data-new="name" value="${escapeHtml(modal.name)}" placeholder="예: 네이버-파워링크"></label>
               <label><span class="setup-req">source(매체영어)</span><input type="text" data-new="source" value="${escapeHtml(modal.source)}" placeholder="예: naver"></label>
               <label><span class="setup-req">medium(구좌)</span><input type="text" data-new="medium" value="${escapeHtml(modal.medium)}" placeholder="예: powerlink"></label>`}
          <p class="tool-modal-hint">영어 칸은 영문 · 숫자와 <code>-</code> <code>_</code> 만 됩니다. 한글 · 띄어쓰기는 넣을 수 없습니다.<br><span class="utm-modal-preview">${modalPreview()}</span> · 이 브라우저에만 저장됩니다.</p>
          ${modal.error ? `<p class="tool-modal-error">${escapeHtml(modal.error)}</p>` : ''}
          <div class="tool-modal-actions">
            <button type="button" class="tool-modal-cancel">취소</button>
            <button type="button" class="tool-modal-submit">등록</button>
          </div>
        </div>
      </div>`;
  };

  // 시트에 아직 못 올라간 항목만 칩으로 보여준다 (올라가면 드롭다운에 그냥 남는다)
  const customChips = () => {
    const rows = [
      ...state.customProducts.map((entry) => ['product', entry.name, entry.code]),
      ...state.customMedia.map((entry) => ['media', entry.name, [entry.source, entry.medium].filter(Boolean).join(' / ')]),
    ];
    const note = syncState
      ? (syncState.state === 'saving' ? `<span class="utm-sync">시트에 올리는 중…</span>`
        : syncState.state === 'saved' ? `<span class="utm-sync is-ok"><b>${escapeHtml(syncState.at)}</b> 시트 설정 탭에 올렸습니다 · 팀 전체가 씁니다</span>`
          : `<span class="utm-sync is-bad"><b>${escapeHtml(syncState.at)}</b> 시트에 못 올렸습니다 (${escapeHtml(syncState.message || '')}) · 이 브라우저에서만 쓰입니다</span>`)
      : '';
    if (!rows.length && !note) return '';
    return `<div class="utm-custom-list">
      ${rows.length ? `<span>이 브라우저에만 있음</span>
      ${rows.map(([kind, name, code]) => `<span class="utm-custom-chip${kind === 'media' ? ' is-media' : ''}">
        <b>${escapeHtml(name)}</b><small>${escapeHtml(code)}</small>
        <button type="button" class="utm-custom-remove" data-kind="${kind}" data-name="${escapeHtml(name)}" aria-label="${escapeHtml(name)} 삭제" title="삭제"><i data-lucide="x"></i></button>
      </span>`).join('')}` : ''}
      ${note}
    </div>`;
  };

  const picked = () => namesOf(state.filenames);
  const ready = () => Boolean(picked().length && build(state).source);
  const pending = () => waiting();

  const render = () => {
    const names = picked();
    const built = build({ ...state, filename: names[0] || '' });
    utmBuilder.innerHTML = `
      <div class="tool-head">
        <h2>UTM 빌더</h2>
        <p>파일명 적재 시트가 자동으로 붙이는 것과 <b>같은 규칙</b>으로 UTM 을 만듭니다.
          파일명은 <b>한 번에 여러 개</b> 넣을 수 있고, 만든 것은 엑셀로 받거나 시트에 적재합니다.</p>
      </div>

      <section class="tool-card">
        <div class="tool-grid">
          <label>파트<select data-field="part">${PARTS.map((value) => `<option${value === state.part ? ' selected' : ''}>${escapeHtml(value)}</option>`).join('')}</select></label>
          <label>매체<select data-field="media"><option value=""${state.media ? '' : ' selected'}>선택 안 함</option>${optionsWithCustom(allMedia(), state.media)}</select></label>
          <label>목적<select data-field="purpose"><option value=""${state.purpose ? '' : ' selected'}>선택 안 함</option>${options(PURPOSES, state.purpose)}</select></label>
          <label>행사일자<input type="date" data-field="date" value="${escapeHtml(state.date)}"></label>
          <label>상품명<select data-field="product"><option value=""${state.product ? '' : ' selected'}>선택 안 함</option>${optionsWithCustom(allProducts(), state.product, true)}</select></label>
          <label>행사채널<select data-field="channel"><option value=""${state.channel ? '' : ' selected'}>선택 안 함</option>${options(allSales(), state.channel, true)}</select></label>
          <label>행사명<input type="text" data-field="event" value="${escapeHtml(state.event)}" placeholder="예: 음쓰해방위크"></label>
          <label>담당자 <small class="utm-hint">*이니셜 등록</small><input type="text" data-field="owner" list="utm-owner-list" value="${escapeHtml(state.owner)}" placeholder="예: ohy" autocomplete="off">
            <datalist id="utm-owner-list">${OWNERS.map((value) => `<option value="${escapeHtml(value)}"></option>`).join('')}</datalist></label>
          <label class="tool-wide">랜딩링크<input type="text" data-field="url" value="${escapeHtml(state.url)}" placeholder="https://minix.life/… (비우면 ? 로 시작하는 파라미터만 나옵니다)"></label>
          <div class="setup-field tool-wide"><span>URL 유형<small class="setup-hint">목록과 복사에 쓸 값</small></span>${pills('urltype', URL_TYPES, state.urlType)}</div>
          <label class="tool-wide">파일명 <small class="utm-hint">한 줄에 하나씩 · ${names.length}건</small><textarea data-field="filenames" rows="3" placeholder="benefit-537&#10;urgency-449">${escapeHtml(state.filenames)}</textarea></label>
        </div>
        ${customChips()}
        <div class="tool-issue">
          <span>${names.length > 1
            ? `<b>${names.length}건</b>을 한 번에 만듭니다. 아래 미리보기는 <code>${escapeHtml(names[0])}</code> 기준이고 나머지는 파일명만 달라집니다.`
            : '광고소재 파일명 화면의 <b>파일명만 복사</b> 로 여러 개를 한 번에 붙여넣을 수 있습니다.'}</span>
          <button type="button" class="tool-add"${ready() ? '' : ' disabled'}><i data-lucide="plus"></i>목록에 추가${names.length > 1 ? ` (${names.length})` : ''}</button>
        </div>
      </section>

      <section class="tool-card">
        <h3>미리보기</h3>
        <div class="tool-table-wrap"><table class="tool-table">
          <tbody>${PREVIEW_ROWS.map(([label, key, hint]) => {
            const value = built[key];
            return `<tr${key === state.urlType ? ' class="is-picked"' : ''}>
              <td class="utm-key">${escapeHtml(label)}</td>
              <td class="tool-campaign">${value ? `<code>${escapeHtml(value)}</code>` : `<span class="tool-blank">${escapeHtml(hint || '-')}</span>`}</td>
              <td><div class="tool-row-actions">${value ? `<button type="button" class="tool-copy" data-copy="${escapeHtml(value)}"><i data-lucide="copy"></i>복사</button>` : ''}</div></td>
            </tr>`;
          }).join('')}</tbody>
        </table></div>
      </section>

      <section class="tool-card">
        <div class="tool-list-head">
          <h3>UTM 일괄다운로드 <small>${entries.length}건</small></h3>
          <span class="week-note">${escapeHtml(waitNote)}</span>
          <button type="button" class="week-pull" title="시트에서 대기 줄을 다시 불러옵니다"><i data-lucide="refresh-cw"></i>새로고침</button>
          <div class="tool-list-actions">
            <button type="button" class="utm-excel"${entries.length ? '' : ' disabled'}><i data-lucide="download"></i>엑셀 다운로드</button>
            <button type="button" class="tool-copy-all"${entries.length ? '' : ' disabled'}><i data-lucide="clipboard-list"></i>표로 복사</button>
            <button type="button" class="tool-clear"${entries.length ? '' : ' disabled'}>전체 비우기</button>
          </div>
        </div>
        ${entries.length ? `<div class="tool-table-wrap"><table class="tool-table">
          <thead><tr><th>파트</th><th>파일명</th><th>매체</th><th>목적</th><th>${escapeHtml(urlTypeLabel())}</th><th></th></tr></thead>
          <tbody>${entries.map((entry) => {
            const row = build(entry);
            const link = urlOf(entry, row);
            return `<tr data-id="${entry.id}">
              <td>${escapeHtml(entry.part || PARTS[0])}</td>
              <td><code>${escapeHtml(entry.filename)}</code></td>
              <td>${escapeHtml(entry.media) || '<span class="tool-blank">-</span>'}</td>
              <td>${escapeHtml(entry.purpose) || '<span class="tool-blank">-</span>'}</td>
              <td class="tool-campaign">${escapeHtml(link)}</td>
              <td><div class="tool-row-actions">
                ${entry.sent ? '<span class="tool-sent"><i data-lucide="check"></i>적재됨</span>' : ''}
                <button type="button" class="tool-copy" data-copy="${escapeHtml(link)}"><i data-lucide="copy"></i>복사</button>
                <button type="button" class="tool-remove" aria-label="삭제"><i data-lucide="x"></i></button>
              </div></td>
            </tr>`;
          }).join('')}</tbody>
        </table></div>` : '<p class="tool-empty">아직 만든 UTM 이 없습니다.</p>'}
      </section>

      <div class="tool-footer">
        <button type="button" class="tool-reset"><i data-lucide="eraser"></i>전체 지우기</button>
        <button type="button" class="tool-submit"${(ready() || pending().length) ? '' : ' disabled'}><i data-lucide="upload"></i>최종완료${pending().length ? ` (${pending().length})` : ''}</button>
        <button type="button" class="tool-open-sheet" title="구글시트 새 탭으로 열기"><i data-lucide="external-link"></i>적재확인</button>
        <small>입력한 파일명을 목록에 담고, 아직 안 올린 것을 파일명 시트에 적재합니다. UTM 은 시트가 같은 규칙으로 다시 만듭니다.</small>
      </div>
      ${customModal()}`;
    lucide.createIcons();
  };

  const copyText = (text, button) => {
    const done = () => {
      if (!button) return;
      button.classList.add('is-copied');
      window.setTimeout(() => button.classList.remove('is-copied'), 1200);
    };
    if (window.navigator.clipboard?.writeText) window.navigator.clipboard.writeText(text).then(done, () => window.prompt('복사하세요', text));
    else window.prompt('복사하세요', text);
    done();
  };

  // 발번 목록에서 고른 파일명이면 그때 만든 행사 정보를 그대로 가져온다
  const adoptIssued = (filename) => {
    const found = issuedOf(filename);
    if (!found) return false;
    const parts = String(found.campaign || '').split('_');
    const stamp = /^\d{6}$/.test(parts[0] || '') ? parts[0] : '';
    if (stamp) state.date = `20${stamp.slice(0, 2)}-${stamp.slice(2, 4)}-${stamp.slice(4, 6)}`;
    if (parts[1] && allProducts().some(([label]) => label === parts[1])) state.product = parts[1];
    if (found.media && allMedia().some(([label]) => label === found.media)) state.media = found.media;
    if (found.channel) state.channel = found.channel;
    if (found.event) state.event = found.event;
    return true;
  };

  const addEntries = () => {
    if (!ready()) return 0;
    const made = picked().map((filename) => {
      const found = issuedOf(filename);
      return {
        id: newId(),
        filename,
        part: state.part || PARTS[0],
        media: state.media,
        purpose: state.purpose,
        date: state.date,
        product: state.product,
        channel: state.channel,
        event: state.event,
        owner: state.owner,
        url: state.url,
        campaign: finalNameOf(filename),
        type: found?.type || '',
        urlType: state.urlType,
        createdAt: new Date().toISOString(),
        sent: false,
      };
    });
    entries = [...made, ...entries];
    state.filenames = '';
    save();
    render();
    return made.length;
  };

  // 내려받는 것은 미리보기에 뜬 것 = 고른 URL 유형 하나. 유형을 바꾸면 내용도 바뀐다.
  const excelColumns = () => [
    ['파트', (entry) => entry.part || PARTS[0]],
    ['파일명', (entry) => entry.filename],
    ['매체', (entry) => entry.media],
    ['목적', (entry) => entry.purpose],
    ['행사일자', (entry) => entry.date],
    ['상품명', (entry) => entry.product],
    ['제품코드', (entry) => productCode(entry.product) || ''],
    ['행사채널', (entry) => entry.channel || ''],
    ['매출채널', (entry) => salesCode(entry.channel) || ''],
    ['행사명', (entry) => entry.event || ''],
    ['담당자', (entry) => entry.owner || ''],
    ['랜딩링크', (entry) => entry.url],
    [urlTypeLabel(), (entry, row) => urlOf(entry, row)],
    ['만든시각', (entry) => (entry.createdAt ? new Date(entry.createdAt).toLocaleString('ko-KR') : '')],
  ];

  // 엑셀이 바로 여는 CSV 로 내려받는다. (BOM 을 붙여야 한글이 깨지지 않는다)
  const downloadExcel = () => {
    if (!entries.length) return;
    const cell = (value) => `"${String(value ?? '').replace(/"/g, '""')}"`;
    const columns = excelColumns();
    const lines = [columns.map(([label]) => cell(label)).join(',')];
    entries.forEach((entry) => {
      const row = build(entry);
      lines.push(columns.map(([, pick]) => cell(pick(entry, row))).join(','));
    });
    const now = new Date();
    const pad = (n) => String(n).padStart(2, '0');
    const name = `utm-${String(now.getFullYear()).slice(2)}${pad(now.getMonth() + 1)}${pad(now.getDate())}.csv`;
    const blob = new Blob([`﻿${lines.join('\r\n')}`], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement('a');
    link.href = URL.createObjectURL(blob);
    link.download = name;
    document.body.appendChild(link);
    link.click();
    link.remove();
    window.setTimeout(() => URL.revokeObjectURL(link.href), 1000);
  };

  // 시트로 보낸다. UTM 값은 보내지 않는다 — 시트가 같은 규칙으로 다시 만든다.
  const rowFor = (entry) => ({
    filename: entry.filename,
    media: entry.media,
    eventDate: entry.date || '',
    product: productCode(entry.product) || entry.product || '',
    channel: salesCode(entry.channel) || entry.channel || '',
    event: entry.event || '',
    owner: entry.owner || '',
    url: entry.url || '',
    purposeCode: purposeCode(entry.purpose),
    // 줄을 넣을 때 고른 URL 유형 (예전 줄은 지금 고른 유형으로 본다)
    urlType: (URL_TYPES.find(([value]) => value === (entry.urlType || state.urlType)) || [])[1] || '',
  });

  // 파트마다 탭이 달라 파트별로 나눠 보낸다. UTM 값은 시트가 다시 만든다.
  const sendToSheet = (button) => {
    const list = pending();
    if (!list.length) return;
    button.disabled = true;
    const groups = new Map();
    list.forEach((entry) => {
      const part = entry.part || PARTS[0];
      if (!groups.has(part)) groups.set(part, []);
      groups.get(part).push(entry);
    });
    const post = ([part, group]) => window.fetch(SHEET_ENDPOINT, {
      method: 'POST',
      headers: { 'Content-Type': 'text/plain;charset=utf-8' },
      body: JSON.stringify({ sheet: part, columns: SHEET_COLUMNS, rows: group.map(rowFor) }),
    }).then((response) => (response.ok
      ? response.json().catch(() => ({ ok: true }))
      : Promise.reject(new Error('HTTP ' + response.status))));

    Promise.all([...groups.entries()].map(post))
      .then(() => {
        const ids = new Set(list.map((entry) => entry.id));
        entries = entries.map((entry) => (ids.has(entry.id) ? { ...entry, sent: true } : entry));
        save();
        render();
      })
      .catch((error) => {
        button.disabled = false;
        window.alert(['시트 적재에 실패했습니다.', error.message, '',
          '잠시 뒤 다시 시도하고, 계속 실패하면 [엑셀 다운로드] 로 받아 붙여넣어 주세요.'].join('\n'));
      });
  };

  // 텍스트 칸은 input 에서만 반영한다. change 로 다시 그리면 blur 직후의 클릭이 삼켜진다.
  utmBuilder.addEventListener('click', (event) => {
    if (!event.target.closest('.week-pull')) return;
    waitNote = '시트에서 불러오는 중…';
    waitTell();
    pullWait(true);      // 누른 것은 '시트 그대로' 다 (합치지 않는다)
  });

  // 이 화면을 열 때 받아 온다 (페이지가 뜨자마자 받으면 다른 화면을 밀어 낸다).
  openViewOnce(utmBuilder, () => { waitNote = '시트에서 불러오는 중…'; waitTell(); pullWait(false); });

  utmBuilder.addEventListener('input', (event) => {
    const newField = event.target.closest('[data-new]');
    if (newField) {
      modal[newField.dataset.new] = newField.value;
      // 안내 문구의 미리보기만 갱신한다 (다시 그리면 입력 중 포커스를 잃는다)
      const preview = utmBuilder.querySelector('.utm-modal-preview');
      if (preview) preview.innerHTML = modalPreview();
      return;
    }
    const field = event.target.closest('[data-field]');
    if (!field || field.tagName === 'SELECT' || field.type === 'date') return;
    state[field.dataset.field] = field.value;
    save();
    // 처음 적은 파일명이 발번 목록에 있고 매체가 비어 있으면 그때 정보를 가져온다
    if (field.dataset.field === 'filenames' && !state.media && adoptIssued(picked()[0] || '')) {
      save();
      render();
      return;
    }
    // 미리보기와 버튼만 갱신해 입력 중 포커스를 잃지 않게 한다
    const names = picked();
    const built = build({ ...state, filename: names[0] || '' });
    utmBuilder.querySelectorAll('.tool-table .utm-key').forEach((keyCell) => {
      const row = PREVIEW_ROWS.find(([label]) => label === keyCell.textContent);
      if (!row) return;
      const value = built[row[1]];
      const target = keyCell.nextElementSibling;
      const action = target.nextElementSibling.querySelector('.tool-row-actions');
      target.innerHTML = value ? `<code>${escapeHtml(value)}</code>` : `<span class="tool-blank">${escapeHtml(row[2] || '-')}</span>`;
      action.innerHTML = value ? `<button type="button" class="tool-copy" data-copy="${escapeHtml(value)}"><i data-lucide="copy"></i>복사</button>` : '';
    });
    const add = utmBuilder.querySelector('.tool-add');
    if (add) add.disabled = !ready();
    const hint = utmBuilder.querySelector('.utm-hint');
    if (hint) hint.textContent = `한 줄에 하나씩 · ${names.length}건`;
    lucide.createIcons();
  });

  utmBuilder.addEventListener('change', (event) => {
    const field = event.target.closest('[data-field]');
    if (!field || (field.tagName !== 'SELECT' && field.type !== 'date')) return;
    // "직접 추가…" 를 고르면 값은 그대로 두고 입력창을 띄운다
    if (field.value === CUSTOM_OPTION) {
      field.value = state[field.dataset.field] || '';
      return openModal(field.dataset.field);
    }
    state[field.dataset.field] = field.value;
    save();
    render();
  });

  utmBuilder.addEventListener('click', (event) => {
    if (event.target.closest('.tool-modal-submit')) return registerCustom();
    if (event.target.closest('.tool-modal-cancel') || event.target.closest('.tool-modal-backdrop')) return closeModal();

    const removeChip = event.target.closest('.utm-custom-remove');
    if (removeChip) return removeCustom(removeChip.dataset.kind, removeChip.dataset.name);

    const copy = event.target.closest('.tool-copy');
    if (copy) return copyText(copy.dataset.copy, copy);

    const urlType = event.target.closest('[data-urltype]');
    if (urlType) {
      state.urlType = urlType.dataset.urltype;
      save();
      return render();
    }

    if (event.target.closest('.tool-add')) return addEntries();
    if (event.target.closest('.utm-excel')) return downloadExcel();

    if (event.target.closest('.tool-open-sheet')) {
      window.open(SHEET_URL, '_blank', 'noopener');
      return;
    }

    const submit = event.target.closest('.tool-submit');
    if (submit) {
      addEntries();
      const button = utmBuilder.querySelector('.tool-submit');
      if (pending().length) sendToSheet(button);
      return;
    }

    if (event.target.closest('.tool-copy-all')) {
      const header = excelColumns().map(([label]) => label).join('\t');
      const body = entries.map((entry) => {
        const row = build(entry);
        return excelColumns().map(([, pick]) => pick(entry, row)).join('\t');
      });
      return copyText([header, ...body].join('\n'), event.target.closest('.tool-copy-all'));
    }

    if (event.target.closest('.tool-reset')) {
      if (entries.length && !window.confirm(`입력값과 만든 UTM ${entries.length}건을 모두 지울까요?`)) return;
      // 직접 추가한 상품 · 매체는 남긴다 (파일명 화면이 사용자 정의 유형을 남기는 것과 같다)
      state = { ...defaults, customProducts: state.customProducts, customMedia: state.customMedia };
      entries = [];
      save();
      return render();
    }

    if (event.target.closest('.tool-clear')) {
      if (!window.confirm(`만든 UTM ${entries.length}건을 모두 지울까요?`)) return;
      entries = [];
      save();
      return render();
    }

    const remove = event.target.closest('.tool-remove');
    if (remove) {
      const id = remove.closest('tr').dataset.id;
      entries = entries.filter((entry) => entry.id !== id);
      save();
      render();
    }
  });

  utmBuilder.addEventListener('keydown', (event) => {
    if (!modal.open) return;
    if (event.key === 'Escape') return closeModal();
    if (event.key === 'Enter' && event.target.closest('[data-new]')) {
      event.preventDefault();
      registerCustom();
    }
  });

  // 화면을 처음 열 때 시트 대응표를 읽는다 (숨어 있는 동안은 부르지 않는다)
  new MutationObserver(() => { if (!utmBuilder.hidden) loadConfig(); })
    .observe(utmBuilder, { attributes: true, attributeFilter: ['hidden'] });
  if (!utmBuilder.hidden) loadConfig();

  render();
}

// ── 마케팅팀 · 퍼포먼스일정 ─────────────────────────────────────────
// 노션 "[전 SKU] 퍼포 스케줄표" 의 캘린더 보기를 그대로 옮겼다.
// 속성 · 옵션 · 색상은 공개 링크의 내부 API 로 읽은 스키마 그대로이고,
// 카드 편집은 광고소재 기획 보드와 같은 사이드 피크를 쓴다.
const brandSchedule = document.querySelector('#brand-schedule');
if (brandSchedule) {
  const STORAGE_KEY = 'minix-brand-schedule-v1';

  const SKU_OPTIONS = [
    ['더플렌더 mini', 'yellow'], ['더플렌더 MAX', 'orange'], ['더플렌더 PRO', 'blue'],
    ['에어드라이', 'purple'], ['더시프트', 'green'],
  ];
  const CHANNEL_OPTIONS = [
    ['오늘의집', 'blue'], ['CJ', 'purple'], ['네이버', 'green'], ['자사몰', 'gray'], ['오프라인', 'orange'],
    ['마켓컬리', 'pink'], ['카톡딜', 'yellow'], ['11번가', 'red'], ['29cm', 'default'], ['쿠팡', 'brown'],
    ['지마켓', 'green'], ['상시', 'blue'], ['토스', 'blue'], ['롯데홈쇼핑', 'orange'], ['현대 홈쇼핑', 'purple'],
    ['컬리', 'red'], ['공구', 'default'], ['하이마트', 'default'],
  ];
  const MEDIA_OPTIONS = [['브검', 'orange'], ['페이드', 'purple'], ['CRM', 'blue']];

  const SCHEMA = [
    { key: 'name', name: '이름', type: 'title', icon: 'type' },
    /* SKU 도 손으로 적어 넣을 수 있다 (custom) — 새 제품이 나오면 목록에 없으니까. */
    { key: 'sku', name: 'SKU', type: 'multi_select', icon: 'tag', options: SKU_OPTIONS, custom: true },
    { key: 'date', name: '날짜', type: 'date', icon: 'calendar' },
    /* 소재를 언제 받기로 했는지. **날짜와 따로 둔다** — 날짜는 달력에 카드를 놓는 자리라
       옮길 수 없고, 사람이 보고 싶어 하는 건 수급일자다. 그래서 카드에는 수급일자를 적는다. */
    { key: 'supply', name: '수급일자', type: 'date', icon: 'calendar-check' },
    /* 매체는 손으로 적어 넣을 수 있다 (custom) — 광고소재 기획 보드와 같은 방식이다. */
    { key: 'media', name: '매체', type: 'multi_select', icon: 'list', options: MEDIA_OPTIONS, custom: true },
    /* 판매채널도 손으로 적어 넣을 수 있다 (custom) — 새 채널과 행사를 잡을 때가 있다. */
    { key: 'channel', name: '판매채널', type: 'multi_select', icon: 'store', options: CHANNEL_OPTIONS, custom: true },
    { key: 'done', name: '세팅완료', type: 'checkbox', icon: 'square-check-big' },
  ];
  const propByKey = Object.fromEntries(SCHEMA.map((prop) => [prop.key, prop]));
  const colorOf = (prop, value) => (prop.options || []).find(([option]) => option === value)?.[1] || 'default';

  /* 손으로 적어 넣은 매체 · SKU · 판매채널 이름을 목록에 남겨 둔다.
     일정에 붙인 이름은 시트로 올라가 팀 모두의 목록에 뜬다 (아래 optionsOf 가 rows 를 훑는다).
     아직 어느 일정에도 안 붙인 이름은 이 브라우저가 들고 있다. */
  const CUSTOM_KEYS = {
    media: 'minix-brand-schedule-media-custom',
    sku: 'minix-brand-schedule-sku-custom',
    channel: 'minix-brand-schedule-channel-custom',
  };
  const customRead = (key) => {
    try {
      const kept = JSON.parse(localStorage.getItem(CUSTOM_KEYS[key]) || '[]');
      return Array.isArray(kept) ? kept.filter((one) => typeof one === 'string' && one.trim()) : [];
    } catch { return []; }
  };
  const customNames = { media: customRead('media'), sku: customRead('sku'), channel: customRead('channel') };
  const customWrite = (key) => {
    try { localStorage.setItem(CUSTOM_KEYS[key], JSON.stringify(customNames[key])); } catch { /* 거들기다 */ }
  };

  // 고를 수 있는 값 — 정해 둔 목록 + 어느 일정에든 붙어 있는 이름 + 적어 둔 이름 (빛깔은 default)
  const optionsOf = (prop) => {
    const known = prop.options || [];
    if (!prop.custom) return known;
    const more = [];
    const seen = (list, name) => list.some(([option]) => option === name);
    const add = (name) => {
      if (!name || seen(known, name) || seen(more, name)) return;
      more.push([name, 'default']);
    };
    rows.forEach((row) => (row[prop.key] || []).forEach(add));
    (customNames[prop.key] || []).forEach(add);
    return known.concat(more);
  };
  // 일정에 붙어 있는 이름인가 (아니면 이 브라우저에만 적어 둔 것이라 지울 수 있다)
  const inUse = (key, name) => rows.some((row) => (row[key] || []).includes(name));
  // 정해 둔 목록에 없는 이름인가 (손으로 적은 것)
  const isCustom = (prop, name) => !(prop.options || []).some(([option]) => option === name);

  const escapeHtml = (value) => String(value ?? '').replace(/[&<>"']/g, (ch) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch]));
  const newId = () => (window.crypto?.randomUUID ? window.crypto.randomUUID() : `c-${Date.now()}-${Math.random().toString(16).slice(2)}`);
  const listOf = (value) => (Array.isArray(value) ? value : String(value || '').split(',')).map((item) => String(item).trim()).filter(Boolean);

  const normalize = (row = {}) => ({
    id: row.id || newId(),
    name: row.name || '',
    sku: listOf(row.sku),
    channel: listOf(row.channel),
    media: listOf(row.media),
    done: Boolean(row.done),
    date: row.date?.start ? { start: row.date.start, end: row.date.end || '' } : null,
    supply: row.supply?.start ? { start: row.supply.start, end: row.supply.end || '' } : null,
  });

  /* 시트가 원본이다. localStorage 는 사본 — 화면을 바로 띄우고, 시트를 못 읽을 때 버틴다.
     (주간소재요청과 같은 방식이다) */
  let rows;
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) || 'null');
    rows = Array.isArray(saved) ? saved.map(normalize) : [];
  } catch {
    rows = [];
  }

  /* 시트가 한 번이라도 갖고 있던 ID. 이 목록에 있던 일정이 시트에서 사라졌으면
     **남이 지운 것**이라 되살리지 않는다. 목록에 없던 것만 아직 못 올린 일정으로 본다. */
  const KNOWN_KEY = 'minix-brand-schedule-known';
  const knownRead = () => {
    try {
      const kept = JSON.parse(localStorage.getItem(KNOWN_KEY) || '[]');
      return Array.isArray(kept) ? kept : [];
    } catch { return []; }
  };
  const knownWrite = (ids) => { try { localStorage.setItem(KNOWN_KEY, JSON.stringify(ids)); } catch { /* 거들기다 */ } };

  let schedNote = '';                // 화면 위에 적어 주는 상태 (불러오는 중 · 저장됨 · 실패)
  let schedSaveWait = null;
  const schedCache = () => { try { localStorage.setItem(STORAGE_KEY, JSON.stringify(rows)); } catch { /* 거들기다 */ } };
  const schedTell = () => { const box = brandSchedule.querySelector('.week-note'); if (box) box.textContent = schedNote; };

  // 저장은 한 박자 모아 한 번만 보낸다 (칸마다 두드릴 때마다 보내면 느리다)
  const save = () => {
    schedCache();
    if (schedSaveWait) window.clearTimeout(schedSaveWait);
    schedNote = '저장 중…';
    schedTell();
    schedSaveWait = window.setTimeout(() => {
      schedSaveWait = null;
      // base = 이 화면이 아는 일정 ID (설명은 주간소재요청 쪽과 같다)
      askSheet({ action: 'schedulePut', rows: rows, base: knownRead(), by: '' })
        .then(() => {
          knownWrite(rows.map((one) => one.id));   // 시트가 이제 이 일정들을 안다
          schedNote = `저장됨 ${new Date().toLocaleTimeString('ko-KR', { hour: '2-digit', minute: '2-digit' })}`;
        })
        .catch((reason) => { schedNote = `시트에 저장 못 함 — ${reason.message} (이 브라우저에는 남아 있습니다)`; })
        .then(schedTell);
    }, 700);
  };

  /* 시트에서 받아 온다.
     처음 받을 때는 이 브라우저에만 있던 일정을 **버리지 않고 합친다** — 시트에 담기 전에
     짜 둔 일정(다른 PC 에서 안 보이던 그것)을 잃지 않게, 그리고 시트로 올려 준다.
     사람이 새로고침을 누른 때는 시트를 그대로 따른다 — 남이 지운 일정이 되살아나면 안 된다. */
  let schedPulled = false;
  const pullSchedule = (mine) => askSheet({ action: 'scheduleGet' })
    .then((body) => {
      const got = (body.rows || []).map(normalize);
      const first = !schedPulled;
      schedPulled = true;
      let push = false;
      if (first && !mine) {
        const same = (a, b) => a.name === b.name && (a.date?.start || '') === (b.date?.start || '');
        const known = knownRead();
        const onlyHere = rows.filter((one) => !known.includes(one.id)
          && !got.some((there) => there.id === one.id || same(there, one)));
        rows = got.concat(onlyHere);
        push = onlyHere.length > 0;
        if (push) schedNote = `이 브라우저에만 있던 ${onlyHere.length}개를 시트에 올립니다`;
      } else {
        rows = got;
      }
      schedCache();
      knownWrite(got.map((one) => one.id));
      if (!push) schedNote = rows.length ? '' : '시트에 일정이 없습니다';
      renderView();
      if (openId) renderPeek();
      if (push) save();               // 올려 준다 (save 가 알림도 갈아 준다)
      else schedTell();
    })
    .catch((reason) => {
      schedNote = `시트에서 불러오지 못했습니다 — ${reason.message} (이 브라우저에 있던 것만 보여 줍니다)`;
      schedTell();
    });

  // ── 날짜 ──────────────────────────────────────────────────────
  const WEEKDAYS = ['일', '월', '화', '수', '목', '금', '토'];
  const pad = (n) => String(n).padStart(2, '0');
  const iso = (date) => `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
  const dayOf = (value) => new Date(`${value}T00:00:00`);
  const addDays = (date, count) => new Date(date.getFullYear(), date.getMonth(), date.getDate() + count);
  const formatDay = (value) => {
    if (!value) return '';
    const [year, month, day] = value.split('-');
    return `${year}년 ${Number(month)}월 ${Number(day)}일 (${WEEKDAYS[dayOf(value).getDay()]})`;
  };
  const formatDate = (date) => {
    if (!date?.start) return '';
    return date.end ? `${formatDay(date.start)} → ${formatDay(date.end)}` : formatDay(date.start);
  };
  const endOf = (row) => row.date?.end || row.date?.start || '';

  const today = iso(new Date());
  // 이번 달에 일정이 없으면 가장 가까운 달로 연다
  const firstMonth = () => {
    const now = today.slice(0, 7);
    const months = rows.filter((row) => row.date?.start).map((row) => row.date.start.slice(0, 7)).sort();
    if (!months.length || months.includes(now)) return now;
    return months.find((month) => month >= now) || months[months.length - 1];
  };
  let cursor = firstMonth();                // 보고 있는 달 (YYYY-MM)
  let openId = null;

  const FACETS = [
    { key: 'media', label: '매체', icon: 'list', options: MEDIA_OPTIONS },
    { key: 'sku', label: 'SKU', icon: 'tag', options: SKU_OPTIONS },
  ];
  const active = { media: [], sku: [] };
  const anyFilter = () => FACETS.some((facet) => active[facet.key].length > 0);
  // 같은 줄은 OR, 줄 사이는 AND (광고소재 기획과 같은 규칙)
  const visibleRows = () => (anyFilter()
    ? rows.filter((row) => FACETS.every((facet) => !active[facet.key].length
      || row[facet.key].some((value) => active[facet.key].includes(value))))
    : rows);

  const chip = (prop, value) => `<span class="chip chip-${colorOf(prop, value)}">${escapeHtml(value)}</span>`;

  const renderFilters = () => `<div class="board-filters">
    ${FACETS.map((facet) => `<div class="filter-row${active[facet.key].length ? ' is-active' : ''}">
      <span class="filter-label"><i data-lucide="${facet.icon}"></i>${escapeHtml(facet.label)}</span>
      <span class="filter-options">${optionsOf(propByKey[facet.key]).map(([name, color]) => `<button type="button" class="filter-chip chip chip-${color}${active[facet.key].includes(name) ? ' is-on' : ''}" data-facet="${facet.key}" data-value="${escapeHtml(name)}" aria-pressed="${active[facet.key].includes(name)}">${escapeHtml(name)}</button>`).join('')}</span>
    </div>`).join('')}
    ${anyFilter() ? `<div class="filter-summary"><button type="button" class="filter-clear">전체 보기</button><span class="filter-count">${visibleRows().length}개 표시</span></div>` : ''}
  </div>`;
  const barColor = (row) => (row.media.length ? colorOf(propByKey.media, row.media[0]) : 'gray');

  // ── 달력 ──────────────────────────────────────────────────────
  // 한 주 안에서 겹치지 않게 줄(lane)을 나눠 막대를 놓는다.
  const weekSegments = (weekStart, list) => {
    const weekEnd = addDays(weekStart, 6);
    const segments = list
      .filter((row) => row.date?.start)
      .map((row) => ({ row, from: dayOf(row.date.start), to: dayOf(endOf(row)) }))
      .filter((item) => item.to >= weekStart && item.from <= weekEnd)
      .map((item) => ({
        row: item.row,
        start: Math.max(0, Math.round((item.from - weekStart) / 86400000)),
        end: Math.min(6, Math.round((item.to - weekStart) / 86400000)),
        opens: item.from >= weekStart,
        closes: item.to <= weekEnd,
      }))
      .sort((a, b) => (a.start - b.start) || ((b.end - b.start) - (a.end - a.start)));

    const lanes = [];
    segments.forEach((segment) => {
      let lane = lanes.findIndex((taken) => taken <= segment.start);
      if (lane < 0) { lanes.push(0); lane = lanes.length - 1; }
      lanes[lane] = segment.end + 1;
      segment.lane = lane;
    });
    return { segments, lanes: Math.max(lanes.length, 1) };
  };

  const monthLabel = () => {
    const [year, month] = cursor.split('-');
    return `${year}년 ${Number(month)}월`;
  };

  // 일정이 있는 해 · 지금 보는 해를 넉넉히 감싸는 범위
  const yearOptions = () => {
    const years = rows.filter((row) => row.date?.start).map((row) => Number(row.date.start.slice(0, 4)));
    years.push(Number(today.slice(0, 4)), Number(cursor.slice(0, 4)));
    const list = [];
    for (let year = Math.min(...years) - 1; year <= Math.max(...years) + 1; year += 1) list.push(year);
    return list;
  };

  // 노션 캘린더 보기와 같은 모양으로 그린다. (실제 화면 대조)
  //   · 날짜 숫자는 칸 오른쪽 위, 1일에는 "9월 1일", 오늘은 빨간 원
  //   · 일정은 흰 카드 + 얇은 테두리, 안에 보이는 속성(SKU · 날짜 · 매체 · 세팅완료)을 그대로
  //   · 칸 배경은 아래 층(cal-cells), 숫자와 카드는 위 층(cal-content)
  const longDay = (value) => {
    const [year, month, day] = value.split('-');
    return `${year}년 ${Number(month)}월 ${Number(day)}일`;
  };
  /* 카드에는 **수급일자만** 적는다. 날짜는 카드가 놓인 자리가 곧 그 날이라 두 번 적는 셈이고,
     사람이 카드에서 알고 싶어 하는 건 소재를 언제 받는지다. 안 적어 둔 일정은 줄을 비운다. */
  const cardSupply = (row) => (row.supply?.start
    ? `수급 ${row.supply.end ? `${longDay(row.supply.start)} → ${longDay(row.supply.end)}` : longDay(row.supply.start)}`
    : '');

  const renderCalendar = () => {
    const list = visibleRows();
    const [year, month] = cursor.split('-').map(Number);
    const first = new Date(year, month - 1, 1);
    const gridStart = addDays(first, -first.getDay());
    const last = new Date(year, month, 0);
    const weekCount = Math.ceil((last.getDate() + first.getDay()) / 7);

    const weeks = [];
    for (let w = 0; w < weekCount; w += 1) {
      const weekStart = addDays(gridStart, w * 7);
      const { segments } = weekSegments(weekStart, list);
      const cells = [];
      const heads = [];
      for (let d = 0; d < 7; d += 1) {
        const date = addDays(weekStart, d);
        const value = iso(date);
        const outside = date.getMonth() !== month - 1;
        cells.push(`<div class="cal-cell" data-day="${value}"></div>`);
        // 1일에는 노션처럼 "9월 1일" 로 적는다
        const label = date.getDate() === 1 ? `${date.getMonth() + 1}월 1일` : String(date.getDate());
        heads.push(`<span class="cal-head-cell" data-day="${value}" style="grid-column:${d + 1};grid-row:1">
          <button type="button" class="cal-add" data-day="${value}" aria-label="일정 추가"><i data-lucide="plus"></i></button>
          <span class="cal-num${outside ? ' is-out' : ''}${value === today ? ' is-today' : ''}">${escapeHtml(label)}</span>
        </span>`);
      }
      weeks.push(`<div class="cal-week" data-start="${iso(weekStart)}">
        <div class="cal-cells">${cells.join('')}</div>
        <div class="cal-content">
          ${heads.join('')}
          ${segments.map((segment) => {
            const row = segment.row;
            return `<button type="button" class="cal-card${segment.opens ? ' is-start' : ''}${segment.closes ? ' is-end' : ''}${row.done ? ' is-done' : ''}"
              style="grid-column:${segment.start + 1}/span ${segment.end - segment.start + 1};grid-row:${segment.lane + 2}"
              data-id="${row.id}">
              <span class="cal-card-title">${escapeHtml(row.name) || '제목 없음'}</span>
              ${row.sku.length ? `<span class="cal-card-line">${row.sku.map((name) => chip(propByKey.sku, name)).join('')}</span>` : ''}
              ${cardSupply(row) ? `<span class="cal-card-line cal-card-date">${escapeHtml(cardSupply(row))}</span>` : ''}
              ${row.media.length ? `<span class="cal-card-line">${row.media.map((name) => chip(propByKey.media, name)).join('')}</span>` : ''}
              <span class="cal-card-line cal-card-check"><i class="cal-box"></i>세팅완료</span>
              ${segment.opens ? '<span class="cal-grab cal-grab-start" data-grab="start"></span>' : ''}
              ${segment.closes ? '<span class="cal-grab cal-grab-end" data-grab="end"></span>' : ''}
            </button>`;
          }).join('')}
        </div>
      </div>`);
    }

    return `
      <div class="cal-head">
        <div class="cal-pick">
          <select class="cal-year" data-jump="year" aria-label="년도">
            ${yearOptions().map((value) => `<option value="${value}"${String(value) === cursor.slice(0, 4) ? ' selected' : ''}>${value}년</option>`).join('')}
          </select>
          <select class="cal-month" data-jump="month" aria-label="월">
            ${Array.from({ length: 12 }, (unused, i) => i + 1).map((value) => `<option value="${value}"${value === Number(cursor.slice(5, 7)) ? ' selected' : ''}>${value}월</option>`).join('')}
          </select>
        </div>
      </div>
      ${renderFilters()}
      <div class="cal-grid">
        <div class="cal-weekdays">${WEEKDAYS.map((day) => `<span>${day}</span>`).join('')}</div>
        ${weeks.join('')}
      </div>`;
  };

  // ── 사이드 피크 (광고소재 기획과 같은 방식) ────────────────────
  const propertyControl = (row, prop) => {
    const value = row[prop.key];
    if (prop.type === 'title' || prop.type === 'text') {
      return `<input class="peek-input" data-edit="${prop.key}" value="${escapeHtml(value)}" placeholder="비어 있음">`;
    }
    if (prop.type === 'checkbox') {
      return `<button type="button" class="peek-check${value ? ' is-on' : ''}" data-check="${prop.key}">
        <i data-lucide="${value ? 'square-check-big' : 'square'}"></i>${value ? '완료' : '아직'}
      </button>`;
    }
    if (prop.type === 'date') {
      return `<span class="peek-date">
        <input type="date" data-edit="${prop.key}" data-part="start" value="${escapeHtml(value?.start || '')}">
        <span class="peek-arrow"${value?.end ? '' : ' hidden'}>→</span>
        <input type="date" data-edit="${prop.key}" data-part="end" value="${escapeHtml(value?.end || '')}"${value?.end ? '' : ' hidden'}>
        <button type="button" class="peek-range" data-edit="${prop.key}">${value?.end ? '종료일 제거' : '종료일 추가'}</button>
        ${value?.start ? `<span class="peek-date-text">${escapeHtml(formatDate(value))}</span>` : ''}
      </span>`;
    }
    const selected = prop.type === 'multi_select' ? value : (value ? [value] : []);
    return `<button type="button" class="peek-picker" data-picker="${prop.key}">
        ${selected.length ? selected.map((item) => chip(prop, item)).join('') : '<span class="peek-empty">비어 있음</span>'}
      </button>
      <div class="peek-options" data-options="${prop.key}" hidden>
        ${optionsOf(prop).map(([option]) => {
    const one = `<button type="button" class="peek-option${selected.includes(option) ? ' is-selected' : ''}" data-option="${escapeHtml(option)}">${chip(prop, option)}</button>`;
    // 어느 일정에도 안 붙은 채 적어만 둔 이름은 목록에서 뺄 수 있다
    if (!prop.custom || !isCustom(prop, option) || inUse(prop.key, option)) return one;
    return `<span class="peek-option-row">${one}<button type="button" class="peek-option-drop"
      data-drop-option="${escapeHtml(option)}" data-drop-key="${prop.key}"
      title="목록에서 빼기" aria-label="목록에서 빼기">✕</button></span>`;
  }).join('')}
        ${prop.custom ? `<label class="peek-option-add">
          <input type="text" data-add-option="${prop.key}" placeholder="목록에 없는 ${escapeHtml(prop.name)} 직접 적기"
            spellcheck="false" autocomplete="off">
          <button type="button" data-add-go="${prop.key}">추가</button>
        </label>` : ''}
      </div>`;
  };

  /* 손으로 적어 넣기. 이미 있는 이름이면 그것을 고른다 (같은 매체가 두 이름으로 갈리지 않게).
     고르개는 열어 둔다 — 대개 한 번에 두어 개를 적어 넣는다. */
  const addOption = (key) => {
    const box = peek.querySelector(`[data-add-option="${key}"]`);
    const row = rows.find((entry) => entry.id === openId);
    if (!box || !row) return;
    // 시트에는 쉼표로 이어 적으므로 이름 안의 쉼표는 빈칸으로 바꾼다 (안 그러면 둘로 갈린다)
    const name = String(box.value || '').replace(/,/g, ' ').trim().replace(/\s+/g, ' ');
    if (!name) return;
    const already = optionsOf(propByKey[key]).find(([option]) => option === name);
    const picked = already ? already[0] : name;
    if (!row[key].includes(picked)) row[key] = [...row[key], picked];
    // 목록에도 남긴다 — 이 일정에서 빼도 다른 일정에서 또 고를 수 있게
    if (customNames[key] && isCustom(propByKey[key], picked) && !customNames[key].includes(picked)) {
      customNames[key] = [...customNames[key], picked];
      customWrite(key);
    }
    box.value = '';
    commit();
    const list = peek.querySelector(`[data-options="${key}"]`);
    if (list) list.hidden = false;
    peek.querySelector(`[data-add-option="${key}"]`)?.focus();
  };

  const closePeek = () => { openId = null; peek.innerHTML = ''; peek.classList.remove('is-open'); };

  const renderPeek = () => {
    const row = rows.find((entry) => entry.id === openId);
    if (!row) return closePeek();
    peek.innerHTML = `
      <div class="peek-backdrop"></div>
      <aside class="peek-panel" role="dialog" aria-label="일정 상세">
        <header class="peek-head">
          <button type="button" class="peek-close" aria-label="닫기"><i data-lucide="x"></i></button>
          <button type="button" class="peek-delete"><i data-lucide="trash-2"></i>삭제</button>
        </header>
        <textarea class="peek-title" rows="1" data-edit="name" placeholder="제목 없음">${escapeHtml(row.name)}</textarea>
        <div class="peek-props">
          ${SCHEMA.filter((prop) => prop.key !== 'name').map((prop) => `
            <div class="peek-row">
              <span class="peek-label"><i data-lucide="${prop.icon}"></i>${escapeHtml(prop.name)}</span>
              <div class="peek-value">${propertyControl(row, prop)}</div>
            </div>`).join('')}
        </div>
        <footer class="peek-footer">
          <p class="peek-warning" hidden>제목을 입력해 주세요.</p>
          <button type="button" class="peek-done">완료</button>
        </footer>
      </aside>`;
    peek.classList.add('is-open');
    lucide.createIcons();
  };

  const openPeek = (id) => { openId = id; renderPeek(); peek.querySelector('.peek-title')?.focus(); };

  // ── 그리기 ────────────────────────────────────────────────────
  brandSchedule.innerHTML = '';
  const head = document.createElement('div');
  head.className = 'board-header';
  head.innerHTML = `<div>
      <div class="eyebrow">일정관리</div>
      <h2>퍼포먼스일정</h2>
    </div>
    <span class="week-note"></span>
    <button type="button" class="week-pull" title="시트에서 다시 불러옵니다"><i data-lucide="refresh-cw"></i>새로고침</button>`;
  head.addEventListener('click', (event) => {
    if (!event.target.closest('.week-pull')) return;
    schedNote = '시트에서 불러오는 중…';
    schedTell();
    pullSchedule(true);      // 누른 것은 '시트 그대로' 다 (합치지 않는다)
  });
  const view = document.createElement('div');
  view.className = 'cal-view';
  const peek = document.createElement('div');
  peek.className = 'peek';
  brandSchedule.appendChild(head);
  brandSchedule.appendChild(view);
  brandSchedule.appendChild(peek);

  const renderView = () => {
    view.innerHTML = renderCalendar();
    lucide.createIcons();
  };

  schedNote = '시트에서 불러오는 중…';
  // 이 화면을 열 때 받아 온다. 주소에 일정 번호가 붙어 바로 열리는 경우도
  // openViewOnce 가 그 자리에서 부르므로 링크를 따라 여는 것은 그대로 된다.
  openViewOnce(brandSchedule, () => { schedTell(); pullSchedule().then(() => openLinked()); });
  const commit = ({ redrawPeek = true } = {}) => {
    save();
    renderView();
    if (redrawPeek && openId) renderPeek();
  };

  const addRow = (start) => {
    const row = normalize({ date: { start: start || today } });
    rows.push(row);
    save();
    renderView();
    openPeek(row.id);
  };

  // ── 오른쪽 단추 메뉴 (콘텐츠 일정 달력과 같은 것을 쓴다) ──────
  view.addEventListener('contextmenu', (event) => {
    const card = event.target.closest('.cal-card');
    if (!card) return;
    const row = rows.find((one) => one.id === card.dataset.id);
    if (!row) return;
    cardMenu(event, [
      { key: 'twin', label: '복제', icon: 'copy' },
      { key: 'link', label: '링크 복사', icon: 'link' },
      { key: 'drop', label: '삭제', icon: 'trash-2', warn: true },
    ], (what) => {
      if (what === 'twin') {
        rows.push(normalize({ ...row, id: '' }));     // 같은 값 · 새 ID
        save();
        renderView();
        flashNote('복제했습니다');
        return;
      }
      if (what === 'link') {
        copyText(`${location.origin}${location.pathname}#performance-schedule/${row.id}`)
          .then(() => flashNote('링크를 복사했습니다'))
          .catch(() => flashNote('복사를 못 했습니다 — 주소창의 주소를 그대로 쓰세요'));
        return;
      }
      if (openId === row.id) closePeek();
      rows = rows.filter((one) => one.id !== row.id);
      save();
      renderView();
      flashNote('삭제했습니다');
    });
  });

  // 같은 탭에 링크를 붙여 넣으면 문서를 다시 읽지 않고 해시만 바뀐다 — 그때도 열어 준다
  window.addEventListener('hashchange', () => { if (schedPulled) openLinked(); });

  // 링크로 들어왔으면 (#performance-schedule/<ID>) 그 일정을 찾아 열어 준다
  const openLinked = () => {
    const mark = '#performance-schedule/';
    if (!location.hash.startsWith(mark)) return;
    const id = decodeURIComponent(location.hash.slice(mark.length));
    const row = rows.find((one) => one.id === id);
    if (!row) return;
    if (row.date?.start) cursor = row.date.start.slice(0, 7);
    renderView();
    openPeek(id);
  };

  view.addEventListener('click', (event) => {
    const move = event.target.closest('[data-move]');
    if (move) {
      const [year, month] = cursor.split('-').map(Number);
      const next = new Date(year, month - 1 + Number(move.dataset.move), 1);
      cursor = `${next.getFullYear()}-${pad(next.getMonth() + 1)}`;
      return renderView();
    }
    if (event.target.closest('.cal-today')) {
      cursor = today.slice(0, 7);
      return renderView();
    }
    const chipButton = event.target.closest('.filter-chip');
    if (chipButton) {
      const key = chipButton.dataset.facet;
      const value = chipButton.dataset.value;
      active[key] = active[key].includes(value) ? active[key].filter((item) => item !== value) : [...active[key], value];
      return renderView();
    }
    if (event.target.closest('.filter-clear')) {
      FACETS.forEach((facet) => { active[facet.key] = []; });
      return renderView();
    }

    const add = event.target.closest('.cal-add');
    if (add) return addRow(add.dataset.day);
    const card = event.target.closest('.cal-card');
    if (card) return dragged ? undefined : openPeek(card.dataset.id);
    const cell = event.target.closest('.cal-cell') || event.target.closest('.cal-head-cell');
    if (cell) return addRow(cell.dataset.day);
  });

  // 카드를 끌어 옮기거나 끝을 잡아 늘려 일정을 조절한다. (노션 캘린더와 같은 조작)
  let drag = null;
  let dragged = false;

  const dayFromPoint = (x, y) => {
    const weeks = [...view.querySelectorAll('.cal-week')];
    if (!weeks.length) return null;
    let week = weeks.find((element) => {
      const box = element.getBoundingClientRect();
      return y >= box.top && y <= box.bottom;
    });
    if (!week) week = y < weeks[0].getBoundingClientRect().top ? weeks[0] : weeks[weeks.length - 1];
    const box = week.getBoundingClientRect();
    const column = Math.max(0, Math.min(6, Math.floor(((x - box.left) / box.width) * 7)));
    return iso(addDays(dayOf(week.dataset.start), column));
  };

  view.addEventListener('change', (event) => {
    const jump = event.target.closest('[data-jump]');
    if (!jump) return;
    const year = jump.dataset.jump === 'year' ? jump.value : cursor.slice(0, 4);
    const month = jump.dataset.jump === 'month' ? jump.value : cursor.slice(5, 7);
    cursor = `${year}-${pad(Number(month))}`;
    renderView();
  });

  view.addEventListener('mousedown', (event) => {
    // 새 누름이 시작되면 앞선 드래그 표시를 지운다. (타이머로 지우면 click 보다 먼저 지워질 수 있다)
    dragged = false;
    if (event.button !== 0) return;
    const card = event.target.closest('.cal-card');
    if (!card) return;
    const row = rows.find((entry) => entry.id === card.dataset.id);
    if (!row?.date?.start) return;
    const handle = event.target.closest('.cal-grab');
    drag = {
      id: row.id,
      mode: handle ? handle.dataset.grab : 'move',
      from: dayFromPoint(event.clientX, event.clientY),
      start: row.date.start,
      end: endOf(row),
    };
    dragged = false;
    document.body.classList.add(handle ? 'is-resizing' : 'is-dragging-card');
    event.preventDefault();
  });

  window.addEventListener('mousemove', (event) => {
    if (!drag) return;
    const row = rows.find((entry) => entry.id === drag.id);
    if (!row) { drag = null; return; }
    const at = dayFromPoint(event.clientX, event.clientY);
    if (!at) return;
    const shift = Math.round((dayOf(at) - dayOf(drag.from)) / 86400000);
    let start = drag.start;
    let end = drag.end;
    if (drag.mode === 'move') {
      start = iso(addDays(dayOf(drag.start), shift));
      end = iso(addDays(dayOf(drag.end), shift));
    } else if (drag.mode === 'start') {
      start = at > drag.end ? drag.end : at;
    } else {
      end = at < drag.start ? drag.start : at;
    }
    if (row.date.start === start && endOf(row) === end) return;
    row.date = { start, end: end > start ? end : '' };
    dragged = true;
    renderView();
  });

  window.addEventListener('mouseup', () => {
    document.body.classList.remove('is-dragging-card', 'is-resizing');
    if (!drag) return;
    drag = null;
    if (!dragged) return;
    save();
    renderView();
    if (openId) renderPeek();
  });

  peek.addEventListener('click', (event) => {
    if (event.target.closest('.peek-backdrop') || event.target.closest('.peek-close')) return closePeek();
    const row = rows.find((entry) => entry.id === openId);
    if (!row) return;

    if (event.target.closest('.peek-delete')) {
      const index = rows.findIndex((entry) => entry.id === row.id);
      if (index >= 0) rows.splice(index, 1);
      closePeek();
      save();
      return renderView();
    }
    if (event.target.closest('.peek-done')) {
      if (!row.name.trim()) {
        peek.querySelector('.peek-warning').hidden = false;
        peek.querySelector('.peek-title').focus();
        return;
      }
      return closePeek();
    }
    const check = event.target.closest('[data-check]');
    if (check) {
      row[check.dataset.check] = !row[check.dataset.check];
      return commit();
    }
    const picker = event.target.closest('.peek-picker');
    if (picker) {
      const list = peek.querySelector(`[data-options="${picker.dataset.picker}"]`);
      peek.querySelectorAll('.peek-options').forEach((other) => { if (other !== list) other.hidden = true; });
      list.hidden = !list.hidden;
      return;
    }
    const option = event.target.closest('.peek-option');
    if (option) {
      const key = option.closest('.peek-options').dataset.options;
      const picked = option.dataset.option;
      row[key] = row[key].includes(picked) ? row[key].filter((item) => item !== picked) : [...row[key], picked];
      commit();
      peek.querySelector(`[data-options="${key}"]`).hidden = false;
      return;
    }
    const dropOption = event.target.closest('[data-drop-option]');
    if (dropOption) {
      const gone = dropOption.dataset.dropOption;
      const dropKey = dropOption.dataset.dropKey;
      customNames[dropKey] = (customNames[dropKey] || []).filter((one) => one !== gone);
      customWrite(dropKey);
      renderPeek();
      const list = peek.querySelector(`[data-options="${dropOption.dataset.dropKey}"]`);
      if (list) list.hidden = false;
      renderView();
      return;
    }
    const addGo = event.target.closest('[data-add-go]');
    if (addGo) { addOption(addGo.dataset.addGo); return; }
    const range = event.target.closest('.peek-range');
    if (range) {
      // 날짜 · 수급일자 둘 다 이 단추를 쓴다. 누른 칸이 어느 것인지 보고 그 칸만 고친다.
      const key = range.dataset.edit;
      const current = row[key] || { start: today, end: '' };
      row[key] = current.end ? { start: current.start, end: '' } : { start: current.start || today, end: current.start || today };
      return commit();
    }
    if (!event.target.closest('.peek-options')) peek.querySelectorAll('.peek-options').forEach((list) => { list.hidden = true; });
  });

  peek.addEventListener('input', (event) => {
    const field = event.target.closest('[data-edit]');
    if (!field || field.type === 'date') return;
    const row = rows.find((entry) => entry.id === openId);
    if (!row) return;
    row[field.dataset.edit] = field.value;
    commit({ redrawPeek: false });
  });

  peek.addEventListener('change', (event) => {
    const field = event.target.closest('[data-edit]');
    if (!field || field.type !== 'date') return;
    const row = rows.find((entry) => entry.id === openId);
    if (!row) return;
    const key = field.dataset.edit;          // 'date' 또는 'supply'
    const current = row[key] || { start: '', end: '' };
    const next = { ...current, [field.dataset.part]: field.value };
    row[key] = next.start ? { start: next.start, end: next.end && next.end >= next.start ? next.end : '' } : null;
    commit();
  });

  peek.addEventListener('keydown', (event) => {
    const box = event.target.closest('[data-add-option]');
    if (box && event.key === 'Enter') {
      event.preventDefault();
      addOption(box.dataset.addOption);
      return;
    }
    if (event.key === 'Escape') closePeek();
  });

  renderView();
}

// ── 매체별 성과 (메타 광고 API) ──────────────────────────────────────
// 액세스 토큰은 Apps Script 쪽 스크립트 속성에 있다. 이 화면은 SHEET_ENDPOINT 에 물어보기만 한다.
// 숫자 정의: CPC · CTR 은 링크 클릭 기준, 결과는 구매 + 장바구니 + 리드, CPA 는 트래픽 목적을 뺀다.
const mediaPerformance = document.querySelector('#media-performance');
if (mediaPerformance) {
  const STORAGE_KEY = 'minix-media-performance-v1';

  // 매체마다 다른 것 · 기간 목록은 소재별 결과 화면과 함께 쓴다 (위쪽 PERF_* 참고)
  const SOURCES = PERF_SOURCES;
  const OBJECTIVES = PERF_OBJECTIVES;
  const PRESETS = PERF_PRESETS;

  const escapeHtml = perfEscape;
  const ymd = perfYmd;
  const daysAgo = perfDaysAgo;
  const rangeOf = perfRange;

  // 고른 계정은 매체마다 따로 기억한다. 탭을 오가도 각자 보던 계정으로 돌아온다.
  // 어트리뷰션은 '칸을 더 보여 주기' 가 아니라 **기준 고르기** 다.
  // 구매 · 장바구니 · CPS · CPB · 구매매출 · ROAS 가 모두 고른 기준 하나에서 나온다.
  // 개수만 1일 클릭이고 매출은 계정 기본이면 ROAS 가 실제보다 후하게 잡힌다.
  /* 전매체 검색의 어트리뷰션. 어트리뷰션을 주는 매체는 메타 · 카카오뿐이다 (구글 · GFA · 브랜드검색은 없다).
     두 매체가 부르는 이름이 달라 (메타 1d_click · 카카오 1d) 보낼 때 바꿔 준다.
     '기본' 은 메타는 계정 설정, 카카오는 7일 클릭이다 (카카오는 계정 기본을 주지 않는다). */
  const CROSS_WINDOWS = [['', '기본'], ['1d', '1일 클릭'], ['7d', '7일 클릭']];
  const crossWindowOf = (key) => {
    if (!state.crossWindow) return undefined;
    if (key === 'meta') return `${state.crossWindow}_click`;
    if (key === 'kakao') return state.crossWindow;
    return undefined;
  };
  const defaults = {
    source: 'meta', accounts: {}, ranges: {}, preset: '7d', since: '', until: '', attribution: '',
    crossWindow: '',
  };
  let state = { ...defaults };
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) || 'null');
    if (saved && typeof saved === 'object') {
      state = {
        ...defaults, ...saved,
        accounts: { ...(saved.accounts || {}) },
        ranges: { ...(saved.ranges || {}) },
        // 옛 저장값(windows 배열)은 버린다. 여러 칸을 켜던 때의 값이라 기준 하나로 못 옮긴다.
        attribution: typeof saved.attribution === 'string' ? saved.attribution : '',
        crossWindow: CROSS_WINDOWS.some(([key]) => key === saved.crossWindow) ? saved.crossWindow : '',
      };
      delete state.windows;
      // 매체 탭이 없던 때의 저장값
      if (saved.account && !state.accounts.meta) state.accounts.meta = saved.account;
    }
  } catch { /* 저장값이 깨졌으면 기본값으로 시작한다 */ }
  if (!SOURCES[state.source] && state.source !== 'all') state.source = 'meta';
  const save = () => localStorage.setItem(STORAGE_KEY, JSON.stringify(state));

  // '전매체' 탭. 매체가 아니라 검색 화면이라 SOURCES 에 넣지 않는다.
  // (넣으면 소재별 결과에도 탭이 생기고 allReport 같은 없는 요청을 부르게 된다)
  const ALL = 'all';
  // 매체 하나를 그리는 코드가 읽는 칸을 다 채워 둔다 (빈 값이라도 있어야 터지지 않는다)
  const ALL_SOURCE = {
    name: '전매체', clicks: '클릭', fallback: [], properties: [], token: '',
    breakdowns: [], windows: [], skip: [], skipLabel: '',
    note: '광고그룹 이름으로 네 매체를 한 번에 찾습니다. 계정은 각 매체 탭에서 고른 것을 씁니다.',
  };
  const isAll = () => state.source === ALL;
  const source = () => SOURCES[state.source] || ALL_SOURCE;
  const account = () => state.accounts[state.source] || '';
  const setAccount = (id) => { state.accounts[state.source] = id; };

  // 기간도 매체마다 따로 기억한다. 매체별로 보고 싶은 기간이 다르고,
  // 카카오는 한 번에 31일까지만 되므로 한 탭의 기간이 다른 탭을 막으면 안 된다.
  // 처음 그 탭을 열면 예전에 쓰던 공용 값(또는 최근 7일)에서 시작한다.
  const rangeState = () => {
    if (!state.ranges[state.source]) {
      state.ranges[state.source] = {
        preset: state.preset || '7d', since: state.since || '', until: state.until || '',
        // '최근 N일' 은 메타 관리자와 같이 오늘을 넣지 않는다 (당일 수치는 계속 움직인다).
        // 전매체는 돌고 있는 행사를 모아 보는 화면이라 오늘까지 보는 게 쓸모 있어 켜 둔다.
        today: state.source === ALL,
      };
    }
    return state.ranges[state.source];
  };

  let accounts = [];
  let report = null;
  let status = 'idle';   // idle · loading · ready · error
  let error = '';
  let opened = [];       // 펼쳐 둔 캠페인 id
  // 상세 보기 — 한 번에 캠페인 하나만 연다. picked 는 고른 쪼개기(게재지면 · 연령대 …)
  // 상세는 캠페인으로도 광고그룹으로도 열 수 있다. adset 이 있으면 그 광고그룹으로 좁혀 묻는다.
  const noDetail = () => ({ campaign: '', adset: '', picked: [], data: {}, status: {}, error: {}, metric: 'linkClicks', table: false });
  let detail = noDetail();
  let listNote = '';    // 계정 목록을 못 받았을 때의 사유
  let query = '';        // 캠페인 · 광고그룹 이름 검색
  let picked = [];       // 고른 목적 · 유형 (여럿이면 OR)

  /* 브랜드검색 광고비 — 정액(CPT) 이라 매체가 광고비를 주지 않는다. 계약 금액이라 사람만 안다.
     여기서 적으면 시트 '브랜드검색비용' 탭에 담기고, 조회한 기간에 걸친 만큼 나뉘어
     표의 광고비로 들어간다. 담는 곳이 시트라 다른 사람 화면에도 똑같이 보인다. */
  let costRows = null;    // null = 아직 안 읽었다
  let costStatus = '';    // '' · loading · saving · error
  let costError = '';
  let costOpen = false;
  let costUrl = '';

  // 전매체 검색 — 광고그룹 이름으로 네 매체를 한 번에 훑는다.
  // 이름 규칙이 매체마다 같아서([cj-260901]_none_cj) 이름만으로 같은 행사를 모을 수 있다.
  let crossText = '';     // 입력 중인 검색어
  let crossFor = '';      // 실제로 찾은 검색어 (결과가 어느 말로 나온 것인지)
  /* 그 결과를 **어느 기간으로** 읽은 것인지. 위에서 날짜를 바꿔도 표는 그대로라서,
     지금 고른 기간과 다르면 [새로고침] 에 표시를 해 둔다 (옛 숫자를 새 기간으로 오해하지 않게). */
  let crossRange = { since: '', until: '' };
  let cross = {};         // 매체 → { status, error, rows, account, accountName }
  let crossOpen = [];     // 펼친 매체

  // 단계 나누기 — 날짜로 가른다.
  // 한 캠페인이 사전에도 당일에도 걸쳐 있어 광고그룹 단위로는 가를 수 없다. 그래서 단계마다
  // 그 기간만 매체에 따로 물어 온다 (매체가 그 날짜 범위만 합쳐서 준다). 하루가 한 단계에만
  // 들어가므로 네 단계가 조회 합계와 그대로 맞는다.
  // 상시는 늘 도는 광고(브랜드검색 · 파워링크 같은 것)를 담는 자리다.
  // 다른 단계와 겹쳐 적으면 광고비가 두 번 세지므로, 겹치지 않게 날짜를 잡아 쓴다.
  const PHASES = ['사전', '당일', '사후', '상시'];
  const isDay = (value) => /^\d{4}-\d{2}-\d{2}$/.test(value || '');
  const blankSpans = () => {
    const out = {};
    PHASES.forEach((name) => { out[name] = { since: '', until: '' }; });
    return out;
  };
  const cleanSpans = (kept) => {
    const out = blankSpans();
    PHASES.forEach((name) => {
      const one = (kept || {})[name] || {};
      out[name] = { since: isDay(one.since) ? one.since : '', until: isDay(one.until) ? one.until : '' };
    });
    return out;
  };

  /* 시트가 원본이다. 이 날짜로 광고비 · 결과가 갈리므로, 브라우저마다 따로 두면
     같은 행사인데 사람마다 숫자가 달라진다. **검색어(행사)를 열쇠로** 담는다 —
     날짜는 그 행사의 것이라 하나로 뭉치면 다른 행사를 보는 사람과 서로 덮어쓴다.
     localStorage 는 사본이다 (시트를 못 읽을 때 버틴다). */
  const PHASE_KEY = 'minix-cross-phase-book';
  let phaseBook = {};        // 검색어(소문자) → 단계별 { since, until }
  let phaseSpanFor = '';     // 지금 화면의 날짜가 어느 검색어 것인가
  let phaseTouched = false;  // 이 검색어에서 사람이 날짜를 건드렸는가
  let phaseSaveWait = null;
  let phaseNote = '';
  try {
    const kept = JSON.parse(window.localStorage.getItem(PHASE_KEY) || '{}') || {};
    Object.keys(kept).forEach((word) => { phaseBook[word] = cleanSpans(kept[word]); });
  } catch (ignore) { /* 거들기다 */ }
  const phaseCache = () => {
    try { window.localStorage.setItem(PHASE_KEY, JSON.stringify(phaseBook)); } catch (ignore) { /* 거들기다 */ }
  };
  const phaseWord = () => String(crossFor || crossText || '').trim();
  let phaseSpan = blankSpans();     // 지금 보고 있는 검색어의 날짜

  const phasePull = () => askSheet({ action: 'phaseGet' })
    .then((body) => {
      phaseBook = {};        // 시트가 원본이다 — 지워진 줄은 여기서도 없앤다
      (body.rows || []).forEach((row) => {
        phaseBook[String(row.word || '').trim().toLowerCase()] = cleanSpans(row.spans);
      });
      phaseCache();
    })
    .catch((reason) => { phaseNote = `단계 날짜를 시트에서 못 읽었습니다 — ${reason.message}`; });

  /* 지금 검색어의 날짜를 담긴 값으로 맞춘다. 없으면 빈 칸으로 시작한다 —
     앞서 본 행사의 날짜를 물려주면 엉뚱한 기간으로 숫자가 갈린다.
     fromSheet 는 늦게 도착한 시트 응답이다. 그 사이에 사람이 날짜를 적었으면 덮지 않는다. */
  const phaseAdopt = (fromSheet) => {
    const word = phaseWord();
    if (fromSheet && phaseSpanFor === word && phaseTouched) return;
    const kept = phaseBook[word.toLowerCase()];
    const before = JSON.stringify(phaseSpan);
    phaseSpan = kept ? cleanSpans(kept) : blankSpans();
    phaseSpanFor = word;
    if (!fromSheet) phaseTouched = false;
    if (JSON.stringify(phaseSpan) === before) return;
    phaseData = {};
    render();
    PHASES.forEach((name) => { if (spanReady(name)) phaseLoad(name); });
  };
  let phaseData = {};     // 단계 → { status, error, rows: [{ key, row }] }
  let phaseFor = '';      // 단계 값을 받아 둔 검색어 (검색어가 바뀌면 다시 받는다)

  const savePhases = () => {
    const word = phaseWord();
    if (!word) return;                    // 찾기 전에는 담을 자리가 없다
    phaseTouched = true;
    phaseSpanFor = word;
    phaseBook[word.toLowerCase()] = cleanSpans(phaseSpan);
    phaseCache();
    if (phaseSaveWait) window.clearTimeout(phaseSaveWait);
    phaseNote = '단계 날짜 저장 중…';
    phaseSaveWait = window.setTimeout(() => {
      phaseSaveWait = null;
      askSheet({ action: 'phasePut', word: word, spans: phaseSpan, by: '' })
        .then(() => { phaseNote = ''; })
        .catch((reason) => { phaseNote = `단계 날짜를 시트에 저장 못 함 — ${reason.message} (이 브라우저에는 남아 있습니다)`; })
        .then(() => render());
    }, 700);
  };
  const spanReady = (name) => Boolean(phaseSpan[name].since && phaseSpan[name].until
    && phaseSpan[name].since <= phaseSpan[name].until);
  const phaseRows = (name) => ((phaseData[name] || {}).rows) || [];
  const phaseBusy = () => PHASES.some((name) => (phaseData[name] || {}).status === 'loading');
  const phaseDone = () => PHASES.filter((name) => (phaseData[name] || {}).status === 'ready' && phaseRows(name).length);
  const spanText2 = (name) => `${phaseSpan[name].since.slice(5)} ~ ${phaseSpan[name].until.slice(5)}`.replace(/-/g, '/');

  // 날짜가 겹치면 같은 하루가 두 단계에 들어가 합계가 부푼다. 미리 알려 준다.
  const spanClash = () => {
    const ready = PHASES.filter(spanReady);
    const bad = [];
    ready.forEach((one, at) => ready.slice(at + 1).forEach((other) => {
      if (phaseSpan[one].since <= phaseSpan[other].until
        && phaseSpan[other].since <= phaseSpan[one].until) bad.push(`${one} · ${other}`);
    }));
    return bad;
  };

  // 매체 · 광고그룹을 한 줄짜리 목록으로 편다
  const crossFlat = () => Object.keys(SOURCES).reduce((into, key) => into.concat(
    (((cross[key] || {}).rows) || []).map((row) => ({ key: key, row: row })),
  ), []);
  /* 전매체 검색은 **늘 이름 전체**로 본다. '대괄호 안만' 체크는 뺐다 —
     협력광고 · 브랜드검색처럼 대괄호를 안 쓰는 이름이 안 걸려 결과가 비기만 했다. */
  const crossBracket = false;
  let crossProd = [];        // 전매체 검색: 체크해 둔 제품 (빈 목록이면 전 제품)
  let loadStart = 0;         // 매체 성과를 부르기 시작한 시각
  let loadTick = null;       // 흐른 시간을 고쳐 쓰는 타이머
  let loadWaitOff = false;   // 불러오는 중 알림을 사람이 닫았는지
  let crossWaitOff = false;  // 찾는 중 알림을 사람이 닫았는지
  let queryBracket = true;   // 탭 안 검색: 대괄호 안만 볼지
  // 꺼진 캠페인도 표에 보이기. 매체와 무관하게 기본은 꺼 둔다 (다른 매체와 같은 기준).
  // 네이버는 적재된 값을 읽으므로 상태가 비어 있는 날(적재에 상태가 안 담긴 옛 줄)에는
  // 게재 표가 비어 보인다. 그때는 이 칸을 켜면 광고비가 있는 줄이 다 나온다.
  let withPaused = false;
  let caret = null;      // 다시 그린 뒤 검색창에 커서를 돌려놓을 자리
  let loadedOnce = false;

  // 오늘까지 늘려도 뜻이 통하는 기간만 늘린다.
  // (어제 · 지난 달 · 직접 지정 을 늘리면 고른 기간과 달라져 버린다)
  const ROLLING = ['7d', '14d', '30d', 'month'];

  const withToday = (range, preset) => {
    if (!range || !rangeState().today || ROLLING.indexOf(preset) < 0) return range;
    const now = ymd(new Date());
    return range.until < now ? { since: range.since, until: now } : range;
  };

  const currentRange = () => withToday(rangeOf(rangeState().preset), rangeState().preset) || {
    since: rangeState().since || ymd(daysAgo(7)),
    until: rangeState().until || ymd(daysAgo(1)),
  };

  const ask = askSheet;

  // ── 숫자 ────────────────────────────────────────────────────────
  const currency = () => (report?.account?.currency) || 'KRW';
  const money = (value) => perfMoney(currency())(value);
  const count = perfCount;
  const percent = perfPercent;
  const ratio = perfRatio;
  const blank = (value, format) => (value === null ? '<span class="tool-blank">—</span>' : format(value));

  // CPA 에서 뺄 캠페인인가 (메타 = 트래픽 목적, 구글 = 동영상)
  const isTraffic = (row) => source().skip.indexOf(row.objective) >= 0;

  const totalsOf = (rows) => rows.reduce((sum, row) => ({
    spend: sum.spend + row.spend,
    impressions: sum.impressions + row.impressions,
    linkClicks: sum.linkClicks + row.linkClicks,
    clicks: sum.clicks + row.clicks,
    results: sum.results + row.results,
    revenue: sum.revenue + (Number(row.revenue) || 0),
    purchase: sum.purchase + row.purchase,
    addToCart: sum.addToCart + row.addToCart,
    lead: sum.lead + row.lead,
    // 커스텀 이벤트는 메타만 준다. 다른 매체 줄에는 아예 없으므로 0 으로 받는다.
    custom: sum.custom + (row.custom || 0),
  }), { spend: 0, impressions: 0, linkClicks: 0, clicks: 0, results: 0, revenue: 0,
    purchase: 0, addToCart: 0, lead: 0, custom: 0 });

  // ── 화면 ────────────────────────────────────────────────────────
  const accountOptions = () => {
    if (!accounts.length) return `<option value="">${account() ? escapeHtml(account()) : '계정을 불러오는 중…'}</option>`;
    return accounts.map((item) => `<option value="${escapeHtml(item.id)}"${item.id === account() ? ' selected' : ''}>`
      + `${escapeHtml(item.name)} (${escapeHtml(item.accountId)})${item.disabled ? ' · 중지됨' : ''}</option>`).join('');
  };

  const controls = () => {
    const range = currentRange();
    const custom = rangeState().preset === 'custom';
    return `<div class="perf-tabs">
      <button type="button" class="perf-tab perf-tab-all${isAll() ? ' is-on' : ''}"
        data-perf="source" data-source="${ALL}">전매체</button>
      ${Object.keys(SOURCES).map((key) => `<button type="button" class="perf-tab${state.source === key ? ' is-on' : ''}"
        data-perf="source" data-source="${key}">${SOURCES[key].name}</button>`).join('')}
    </div>
    <div class="tool-card perf-controls">
      <div class="perf-fields">
        ${isAll() ? '' : `<label class="perf-account">광고 계정
          <select data-perf="account"${accounts.length ? '' : ' disabled'}>${accountOptions()}</select>
        </label>`}
        <label>기간
          <select data-perf="preset">${PRESETS.map(([key, name]) => `<option value="${key}"${rangeState().preset === key ? ' selected' : ''}>${name}</option>`).join('')}</select>
        </label>
        ${custom ? `<label>시작<input type="date" data-perf="since" value="${escapeHtml(range.since)}" max="${escapeHtml(range.until)}"></label>
        <label>종료<input type="date" data-perf="until" value="${escapeHtml(range.until)}" min="${escapeHtml(range.since)}"></label>` : ''}
        ${ROLLING.indexOf(rangeState().preset) >= 0 ? `<label class="perf-check"
          title="'최근 N일' 은 기본으로 어제까지 봅니다. 당일 수치는 아직 집계 중이라 늘어납니다.">
          <input type="checkbox" data-perf="today"${rangeState().today ? ' checked' : ''}>오늘 포함</label>` : ''}
        ${isAll()
          ? `<button type="button" class="tool-add${crossStale() ? ' is-stale' : ''}" data-perf="cross-reload"${crossBusy() || !crossFor ? ' disabled' : ''}
              title="${crossFor ? `'${escapeHtml(crossFor)}' 를 지금 고른 기간으로 다시 읽습니다 (담아 둔 값을 버립니다)` : '먼저 [찾기] 로 한 번 찾아 주세요'}">
              <i data-lucide="refresh-cw"></i>${crossBusy() ? '불러오는 중…' : '새로고침'}</button>`
          : `<button type="button" class="tool-add" data-perf="reload"${status === 'loading' ? ' disabled' : ''}>
          <i data-lucide="refresh-cw"></i>${status === 'loading' ? '불러오는 중…' : '새로고침'}</button>`}
      </div>
      <p class="perf-note">
        <b>${escapeHtml(range.since)} ~ ${escapeHtml(range.until)}</b>
        ${report ? ` · ${escapeHtml(report.account.name)}${report.account.timezone ? ` · ${escapeHtml(report.account.timezone)}` : ''}` : ''}
        ${report?.fetchedAt ? ` · 갱신 ${new Date(report.fetchedAt).toLocaleString('ko-KR')}${report.cached ? ' (담아 둔 값)' : ''}` : ''}
        ${PERF_NET_SOURCES.indexOf(state.source) >= 0 ? `<em class="perf-net">${PERF_NET_TEXT}</em>` : ''}
        ${crossStale() ? `<em class="perf-stale">아래 표는 <b>${escapeHtml(crossRange.since)} ~ ${escapeHtml(crossRange.until)}</b> 로 읽은 값입니다 — [새로고침] 을 누르면 위 기간으로 다시 읽습니다.</em>` : ''}
      </p>
      ${listNote ? `<p class="perf-warn">계정 목록을 받지 못해 <b>기본 계정 ${source().fallback.length}개</b>로 채웠습니다. 성과 숫자는 그대로입니다.<small>${escapeHtml(listNote)}</small></p>` : ''}
      ${coverageNote()}
      ${report?.notice ? `<p class="perf-warn">${escapeHtml(report.notice)}</p>` : ''}
    </div>`;
  };

  // 네이버는 실시간 조회가 아니라 적재된 값을 읽는다. 아직 적재되지 않은 날이 기간에 섞여 있으면
  // 표가 빈칸으로 보인다. 값이 없는 것인지 광고를 안 돈 것인지 헷갈리지 않게 그대로 알려 준다.
  const coverageNote = () => {
    const missing = report?.coverage?.missing || [];
    if (!missing.length) return '';
    const loaded = report.coverage.loaded || 0;
    const shown = missing.slice(0, 5).join(' · ') + (missing.length > 5 ? ` 외 ${missing.length - 5}일` : '');
    return `<p class="perf-warn">${loaded
      ? `이 기간에서 <b>${missing.length}일이 아직 적재되지 않았습니다</b> (적재된 날 ${loaded}일).`
      : '<b>이 기간은 아직 적재되지 않았습니다.</b>'}
      표의 숫자에 그 날은 빠져 있습니다.<small>빠진 날: ${escapeHtml(shown)}
      · GFA 로그인이 되는 아무 PC 에서 <b>gfa_load.bat</b> 을 돌리면 채워집니다 (누구나 할 수 있습니다)</small></p>`;
  };

  const statCard = (label, value, note) => `<div class="perf-stat">
    <small>${label}</small><strong>${value}</strong><em>${note}</em></div>`;

  const stats = () => {
    const rows = report.campaigns;
    const all = totalsOf(rows);
    const paid = totalsOf(rows.filter((row) => !isTraffic(row)));
    const trafficSpend = all.spend - paid.spend;
    return `<div class="perf-stats">
      ${statCard('총광고비', money(all.spend), `캠페인 ${count(rows.length)}개`)}
      ${source().splitResults
    ? statCard('총구매', count(all.purchase), `장바구니 ${count(all.addToCart)} · 리드 ${count(all.lead)}`)
    : statCard('총결과', count(all.results), `구매 ${count(all.purchase)} · 장바구니 ${count(all.addToCart)} · 리드 ${count(all.lead)}${all.custom ? ` · 커스텀 ${count(all.custom)}` : ''} · 결과는 목표 전환만 셉니다`)}
      ${statCard('CPC', blank(ratio(all.spend, all.linkClicks), money), `${source().clicks} ${count(all.linkClicks)}회`)}
      ${statCard('CTR', blank(ratio(all.linkClicks, all.impressions), percent), `${source().clicks} ÷ 노출`)}
      ${statCard('CPM', blank(ratio(all.spend * 1000, all.impressions), money), `노출 ${count(all.impressions)}회`)}
      ${statCard('CVR', blank(ratio(all.purchase, all.linkClicks), percent),
    `구매 ${count(all.purchase)}건 ÷ ${source().clicks}`)}
      ${source().splitResults
    ? `${statCard('CPS', blank(ratio(all.spend, all.purchase), money), `구매 ${count(all.purchase)}건`)}
       ${statCard('CPB', blank(ratio(all.spend, all.addToCart), money), `장바구니 ${count(all.addToCart)}건`)}`
    : statCard('CPA', blank(ratio(paid.spend, paid.results), money), trafficSpend > 0
      ? `${source().skipLabel} ${money(trafficSpend)} 제외`
      : `${source().skipLabel} 제외`)}
      ${statCard('ROAS', blank(ratio(all.revenue, all.spend), perfRoas),
    `${source().splitResults ? '구매매출' : '구매전환값'} ${money(all.revenue)}`)}
    </div>`;
  };

  const budgetText = (row) => {
    if (!row.budget) return '<span class="tool-blank">—</span>';
    return `${money(row.budget)}<small>${row.budgetKind === 'daily' ? '일' : '총'}</small>`;
  };

  // 불러오는 중 알림은 **초를 세지 않는다.** 숫자가 계속 늘어나면 멈춘 것처럼 보이고,
  // 구글 지연 때문에 예상 시간이 자꾸 어긋나 오히려 헷갈린다. 도는 동그라미만 둔다.
  // source().wait 는 이제 화면에 안 적고, '오래 걸린다' 는 말을 언제 띄울지 재는 데만 쓴다.

  // 지금 고른 어트리뷰션의 이름 (표 머리글에 작게 적는다)
  const windowName = () => {
    const found = (source().windows || []).find(([key]) => key === state.attribution);
    return found ? found[1] : (source().windows || []).length ? '계정 기본' : '';
  };

  // 결과 자리는 매체에 따라 다르다.
  //   기본  결과 · CVR · CPA
  //   GFA   구매 · 장바구니 · CVR · CPS · CPB
  const resultCount = () => (source().splitResults ? 5 : 3);

  // CVR 은 **구매 기준**이다 — 클릭이 실제 구매로 이어진 비율. 네 매체가 같은 방법으로 센다.
  // 결과(구매+장바구니+리드)로 세면 장바구니가 많은 계정은 CVR 이 부풀어 견줄 수 없다.
  const cvrOf = (row) => ratio(row.purchase, row.linkClicks);

  // 지표 차례는 한 군데서 정한다. 전매체 · 단계 표(crossHead)와 **같은 차례**로 맞춰 두어야
  // 화면을 오갈 때 같은 자리에서 같은 숫자를 읽는다.
  //   광고비 · 전환값 · ROAS · CPA · 노출 · 클릭 · 결과 · CPM · CPC · CTR · CVR구매
  // 구매 · 장바구니를 갈라 보는 매체(메타 · 카카오 · GFA)는 그 자리에 두 칸씩 들어간다.
  //   CPA → CPS · CPB   ·   결과 → 구매 · 장바구니
  const revenueHead = () => `<th>${source().splitResults ? '구매매출' : '전환값'}${windowName() && source().splitResults
    ? `<small>${escapeHtml(windowName())}</small>` : ''}</th>`;

  const costHeads = () => (source().splitResults ? '<th>CPS</th><th>CPB</th>' : '<th>CPA</th>');
  const costCells = (row) => (source().splitResults
    ? `<td class="perf-num">${blank(ratio(row.spend, row.purchase), money)}</td>
       <td class="perf-num">${blank(ratio(row.spend, row.addToCart), money)}</td>`
    : `<td class="perf-num">${isTraffic(row) ? `<span class="tool-blank">${source().skipLabel}</span>`
      : blank(ratio(row.spend, row.results), money)}</td>`);

  const countHeads = () => (source().splitResults
    ? `<th>구매${windowName() ? `<small>${escapeHtml(windowName())}</small>` : ''}</th><th>장바구니</th>`
    : '<th>결과</th>');
  const countCells = (row) => (source().splitResults
    ? `<td class="perf-num">${count(row.purchase)}</td>
       <td class="perf-num">${count(row.addToCart)}</td>`
    : `<td class="perf-num">${count(row.results)}</td>`);

  const metricCells = (row) => `<td class="perf-num">${money(row.spend)}</td>
    <td class="perf-num">${row.revenue ? money(row.revenue) : '<span class="tool-blank">—</span>'}</td>
    <td class="perf-num">${blank(ratio(row.revenue, row.spend), perfRoas)}</td>
    ${costCells(row)}
    <td class="perf-num">${count(row.impressions)}</td>
    <td class="perf-num">${count(row.linkClicks)}</td>
    ${countCells(row)}
    <td class="perf-num">${blank(ratio(row.spend * 1000, row.impressions), money)}</td>
    <td class="perf-num">${blank(ratio(row.spend, row.linkClicks), money)}</td>
    <td class="perf-num">${blank(ratio(row.linkClicks, row.impressions), percent)}</td>
    <td class="perf-num">${blank(cvrOf(row), percent)}</td>
    <td class="perf-num" title="${escapeHtml(perfReachTip(row))}">${blank(perfFreqOf(row), perfFreq)}</td>`;

  // 표 머리글도 한 군데서 만든다 (매체별 성과 표 · 상세 표가 같은 칸을 쓴다)
  const metricHeads = () => `<th>광고비</th>${revenueHead()}<th>ROAS</th>${costHeads()}
    <th>노출</th><th>${source().clicks}</th>${countHeads()}
    <th>CPM</th><th>CPC</th><th>CTR</th><th>CVR<small>구매</small></th>
    <th title="한 사람이 평균 몇 번 봤나 (노출 ÷ 도달). 도달은 메타만 줍니다">빈도</th>`;

  // ── 상세 보기 ───────────────────────────────────────────────────

  // 지금 그리는 지표 하나. 축이 다른 둘을 한 그림에 겹치지 않으려고 하나만 고르게 한다.
  const metricName = () => (detail.metric === 'linkClicks'
    ? source().clicks
    : (PERF_METRICS.find(([key]) => key === detail.metric) || ['', ''])[1]);
  const metricOf = (row) => Number(row[detail.metric] || 0);
  // 광고비 · 구매전환값은 돈이고 나머지는 횟수다
  const metricText = (value) => (detail.metric === 'spend' || detail.metric === 'revenue'
    ? money(value) : count(value));

  // 연령대는 광고비 순이 아니라 나이 순으로 봐야 읽힌다
  const orderRows = (key, rows) => (key === 'age' || key === 'ageGender'
    ? rows.slice().sort((a, b) => String(a.name).localeCompare(String(b.name)))
    : rows);

  const detailChart = (key, rows) => {
    const title = `${PERF_BREAKDOWNS[key]}별 ${metricName()}`;
    if (key === 'ageGender') {
      // 색은 이름을 따라간다. 값이 바뀌어 차례가 뒤집혀도 여성 · 남성 색이 서로 바뀌지 않게 이름순으로 고정한다.
      const names = [];
      rows.forEach((row) => { const one = perfLabel(row.series); if (names.indexOf(one) < 0) names.push(one); });
      names.sort((a, b) => a.localeCompare(b));
      const groups = [];
      rows.forEach((row) => {
        let group = groups.find((one) => one.name === row.name);
        if (!group) { group = { name: perfLabel(row.name), values: {}, total: 0 }; groups.push(group); }
        const value = metricOf(row);
        group.values[perfLabel(row.series)] = (group.values[perfLabel(row.series)] || 0) + value;
        group.total += value;
      });
      return vizLegend(names) + vizStacks(groups.filter((group) => group.total > 0), names, metricText, title);
    }

    const parts = rows.map((row) => ({ name: perfLabel(row.name), value: metricOf(row) }))
      .filter((row) => row.value > 0);
    if (!parts.length) return '';
    if (key === 'gender') {
      const fixed = parts.slice().sort((a, b) => a.name.localeCompare(b.name));
      return vizLegend(fixed.map((part) => part.name)) + vizShare(fixed, metricText, title);
    }
    if (key === 'age') return vizColumns(parts, metricText, title);
    return vizBars(parts, metricText, title);
  };

  const detailTable = (key, rows) => `<div class="tool-table-wrap"><table class="tool-table perf-table perf-sub">
    <thead><tr><th>${PERF_BREAKDOWNS[key]}</th>${metricHeads()}</tr></thead>
    <tbody>${rows.map((row) => `<tr>
      <td class="perf-name"><span>${escapeHtml(perfLabel(row.name))}${row.series
        ? ` · ${escapeHtml(perfLabel(row.series))}` : ''}</span></td>${metricCells(row)}
    </tr>`).join('')}</tbody>
  </table></div>`;

  const detailCard = (key) => {
    if (detail.status[key] === 'loading') return `<p class="perf-detail-note">${PERF_BREAKDOWNS[key]} 불러오는 중…</p>`;
    if (detail.status[key] === 'error') {
      return `<p class="perf-detail-note is-error">${PERF_BREAKDOWNS[key]} — ${escapeHtml(detail.error[key] || '')}</p>`;
    }
    const rows = orderRows(key, detail.data[key] || []);
    if (!rows.length) return `<p class="perf-detail-note">${PERF_BREAKDOWNS[key]} — 나온 값이 없습니다.</p>`;
    return `<div class="viz-card">
      <h4>${PERF_BREAKDOWNS[key]}<small>${escapeHtml(metricName())}</small></h4>
      ${detail.table ? detailTable(key, rows) : detailChart(key, rows)}
    </div>`;
  };

  const detailPanel = (campaign) => {
    const keys = source().breakdowns || [];
    // 이름 · 예산 + 광고비 전환값 ROAS + 비용 자리 + 노출 클릭 + 결과 자리
    //   + CPM CPC CTR CVR 빈도 + 상세 칸
    const span = 2 + 6 + resultCount() + 3 + 1;
    return `<tr class="perf-detail-row"><td colspan="${span}">
      <div class="perf-detail">
        <div class="perf-detail-picks">
          ${keys.map((key) => `<label class="perf-check"><input type="checkbox" data-perf="breakdown"
            data-breakdown="${key}"${detail.picked.indexOf(key) >= 0 ? ' checked' : ''}>${PERF_BREAKDOWNS[key]}</label>`).join('')}
          <small>${escapeHtml(campaign.name)} 안을 쪼개서 봅니다.</small>
        </div>
        ${detail.picked.length ? `<div class="perf-detail-picks">
          <span class="perf-chips">${PERF_METRICS.map(([key, name]) => `<button type="button"
            class="perf-chip${detail.metric === key ? ' is-on' : ''}" data-perf="metric"
            data-metric="${key}">${key === 'linkClicks' ? source().clicks : name}</button>`).join('')}</span>
          <label class="perf-check"><input type="checkbox" data-perf="detail-table"${detail.table ? ' checked' : ''}>표로 보기</label>
        </div>` : ''}
        ${detail.picked.map((key) => detailCard(key)).join('')}
      </div>
    </td></tr>`;
  };

  const hit = (name) => perfNameHit(name, query.trim().toLowerCase(), queryBracket);

  // 목적 코드는 여럿인데 한글 이름이 같은 것들이 있다 (OUTCOME_TRAFFIC · LINK_CLICKS = 트래픽).
  // 칩이 두 개로 갈라지지 않게 코드가 아니라 이름으로 묶는다.
  const objectiveName = (key) => OBJECTIVES[key] || String(key || '');
  // 브랜드검색은 목적 자리에 'BRAND_SEARCH' 하나만 온다

  // 고를 수 있는 목적 · 유형.
  // 켜져 있는 캠페인만 보면, 지금 꺼졌지만 그 기간에 돈을 쓴 목적이 목록에서 빠져 버린다.
  // (그러면 매체별로 버튼이 하나뿐이거나 아예 안 뜨는 일이 생긴다) 그래서 기간 안에
  // 광고비가 있는 캠페인까지 함께 본다.
  const objectives = () => {
    const seen = [];
    (report ? report.campaigns : []).forEach((row) => {
      if (!row.active && !(row.spend > 0)) return;
      const name = objectiveName(row.objective);
      if (name && seen.indexOf(name) < 0) seen.push(name);
    });
    return seen.sort();
  };

  const filters = (rows, shown, all) => {
    const list = objectives();
    return `<div class="perf-filter">
      <div class="perf-search">
        <i data-lucide="search"></i>
        <input type="search" data-perf="search" value="${escapeHtml(query)}"
          placeholder="캠페인 · 광고그룹 이름으로 검색" autocomplete="off">
        ${query ? '<button type="button" class="perf-clear" data-perf="clear" aria-label="지우기">×</button>' : ''}
      </div>
      <label class="perf-check" title="[cj-260901]_none_cj 에서 대괄호 안의 cj-260901 만 봅니다">
        <input type="checkbox" data-perf="query-bracket"${queryBracket ? ' checked' : ''}>대괄호 안만</label>
      ${list.length > 1 ? `<div class="perf-chips">
        ${list.map((name) => `<button type="button" class="perf-chip${picked.indexOf(name) >= 0 ? ' is-on' : ''}"
          data-perf="objective" data-objective="${escapeHtml(name)}">${escapeHtml(name)}</button>`).join('')}
      </div>` : ''}
      <label class="perf-check"><input type="checkbox" data-perf="paused"${withPaused ? ' checked' : ''}>꺼진 것도 보기</label>
      ${(source().windows || []).length ? `<span class="perf-windows" title="구매 · 구매매출 · CPS · ROAS 를 모두 이 기준으로 셉니다">어트리뷰션
        ${[['', '계정 기본']].concat(source().windows).map(([key, name]) => `<button type="button"
          class="perf-window-pick${state.attribution === key ? ' is-on' : ''}"
          data-perf="window" data-window="${key}">${name}</button>`).join('')}
      </span>` : ''}
      ${shown !== all ? `<span class="perf-count">${count(shown)} / ${count(all)}</span>` : ''}
    </div>`;
  };

  const delivery = () => {
    const liveAdsets = report.adsets.filter((row) => row.active || withPaused);
    const listed = report.campaigns.filter((row) => row.active || (withPaused && row.spend > 0));
    const resting = report.campaigns.filter((row) => !row.active && row.spend > 0);
    const restingSpend = totalsOf(resting).spend;

    // 이름은 캠페인 · 광고그룹 어느 쪽이 걸려도 그 캠페인을 남긴다
    const groupsOf = (campaign) => liveAdsets.filter((adset) => adset.campaignId === campaign.id);
    const live = listed.filter((campaign) => {
      if (picked.length && picked.indexOf(objectiveName(campaign.objective)) < 0) return false;
      return hit(campaign.name) || groupsOf(campaign).some((adset) => hit(adset.name));
    });

    const rows = live.map((campaign) => {
      const all = groupsOf(campaign);
      // 캠페인 이름이 걸렸으면 광고그룹은 다 보여주고, 아니면 걸린 광고그룹만 보여준다
      const children = hit(campaign.name) ? all : all.filter((adset) => hit(adset.name));
      const isOpen = opened.indexOf(campaign.id) >= 0 || (Boolean(query) && !hit(campaign.name) && children.length > 0);
      const head = `<tr class="perf-row${isOpen ? ' is-open' : ''}" data-campaign="${escapeHtml(campaign.id)}">
        <td class="perf-name">
          <button type="button" class="perf-toggle"${children.length ? '' : ' disabled'}>
            <i data-lucide="${isOpen ? 'chevron-down' : 'chevron-right'}"></i></button>
          <span><b>${escapeHtml(campaign.name)}</b><small>${escapeHtml(objectiveName(campaign.objective) || '—')}
            · 광고그룹 ${count(all.length)}</small></span>
        </td>
        <td class="perf-num">${campaign.active ? budgetText(campaign) : '<span class="tool-blank">꺼짐</span>'}</td>
        ${metricCells(campaign)}
        <td class="perf-more">${(source().breakdowns || []).length
    ? `<button type="button" class="perf-detail-btn${detail.campaign === campaign.id && !detail.adset ? ' is-on' : ''}"
        data-perf="detail" data-campaign="${escapeHtml(campaign.id)}">상세</button>`
    : ''}</td>
      </tr>`;
      const panel = detail.campaign === campaign.id && !detail.adset ? detailPanel(campaign) : '';
      if (!isOpen || !children.length) return head + panel;

      // 캠페인 광고비에는 지금 꺼졌거나 지워진 광고그룹이 쓴 돈도 들어 있다.
      // 목록에 없는 만큼을 한 줄로 드러내야 합이 맞아 보인다.
      const shownSpend = children.reduce((sum, adset) => sum + adset.spend, 0);
      const rest = campaign.spend - shownSpend;
      const restRow = rest > 1 ? `<tr class="perf-child perf-rest">
        <td class="perf-name"><span class="perf-branch"></span>
          <span title="이 기간에는 돌았지만 지금 목록에 없는 광고그룹입니다">그 밖 (꺼진 · 지워진 광고그룹)</span></td>
        <td></td><td class="perf-num">${money(rest)}</td>
        ${new Array(8 + resultCount()).fill('<td></td>').join('')}<td></td>
      </tr>` : '';

      return head + panel + children.map((adset) => `<tr class="perf-child">
        <td class="perf-name"><span class="perf-branch"></span><span>${escapeHtml(adset.name)}</span></td>
        <td class="perf-num">${budgetText(adset)}</td>
        ${metricCells({ ...adset, objective: adset.objective || campaign.objective })}
        <td class="perf-more">${(source().breakdowns || []).length
    ? `<button type="button" class="perf-detail-btn${detail.adset === adset.id ? ' is-on' : ''}"
        data-perf="detail" data-campaign="${escapeHtml(campaign.id)}" data-adset="${escapeHtml(adset.id)}">상세</button>`
    : ''}</td>
      </tr>` + (detail.adset === adset.id ? detailPanel(adset) : '')).join('') + restRow;
    }).join('');

    return `<div class="tool-card">
      <div class="tool-list-head">
        <h3>게재 <small>지금 켜져 있는 캠페인 ${count(listed.filter((row) => row.active).length)}개 · 광고그룹 ${count(report.adsets.filter((row) => row.active).length)}개</small></h3>
        <div class="tool-list-actions">
          <button type="button" class="tool-copy-all" data-perf="copy"${live.length ? '' : ' disabled'}>
            <i data-lucide="copy"></i>표 복사</button>
          <button type="button" class="tool-copy-all" data-perf="excel"${live.length ? '' : ' disabled'}>
            <i data-lucide="sheet"></i>엑셀 받기</button>
        </div>
      </div>
      ${filters(listed, live.length, listed.length)}
      ${live.length ? `<div class="tool-table-wrap"><table class="tool-table perf-table">
        <thead><tr><th>캠페인 · 광고그룹</th><th>예산</th>${metricHeads()}<th></th></tr></thead>
        <tbody>${rows}</tbody>
      </table></div>` : `<p class="tool-empty">${query || picked.length ? '찾는 캠페인이 없습니다.' : '지금 켜져 있는 캠페인이 없습니다.'}</p>`}
      ${resting.length ? `<p class="perf-resting">이 기간에 돌았지만 지금 꺼져 있는 캠페인 ${count(resting.length)}개
        (${money(restingSpend)})도 위 요약에는 들어 있습니다.</p>` : ''}
    </div>`;
  };

  // ── 불러오는 중 알림 ─────────────────────────────────────────────
  // 매체마다 처음 열 때 9~35초가 걸린다. 그동안 빈 화면만 보이면 멈춘 줄 알고 다시 누르게 되고,
  // 그러면 조회가 겹쳐 더 느려진다. 그래서 얼마나 걸리는지 · 왜 걸리는지를 적어 둔다.
  // 흐르는 시간만 DOM 을 직접 고친다 (1초에 한 번 다시 그리면 검색창 글자가 튄다).
  const loadWait = () => `<div class="perf-wait-back" data-perf="wait-close"></div>
      <div class="perf-wait" role="status" aria-live="polite">
        <div class="perf-wait-head">
          <i data-lucide="loader-circle"></i>
          <span><b>${escapeHtml(source().name)} 성과를 불러오는 중</b>
            <small>잠시 기다려 주세요</small></span>
        </div>
        <p class="perf-wait-note">${escapeHtml(source().waitNote || '')}</p>
        <p class="perf-wait-note">한 번 받아 두면 <b>5분 동안</b>은 곧바로 열립니다.
          기간이나 계정을 바꾸면 그 기간만큼 다시 받습니다.</p>
        <p class="perf-wait-slow" data-perf-slow hidden></p>
        <button type="button" class="perf-wait-hide" data-perf="wait-close">닫고 기다리기</button>
      </div>`;

  const loadTickOff = () => {
    if (!loadTick) return;
    window.clearInterval(loadTick);
    loadTick = null;
  };

  const loadTickOn = () => {
    if (loadTick) return;
    loadTick = window.setInterval(() => {
      if (status !== 'loading') { loadTickOff(); return; }
      const spent = (Date.now() - loadStart) / 1000;
      const slow = document.querySelector('[data-perf-slow]');
      if (slow) {
        // 예상보다 두 배 넘게 끌면 왜 그런지 적어 준다. 안 적으면 멈춘 줄 안다.
        const text = askState.tries > 1
          ? `구글이 응답을 흘려 다시 물어보는 중입니다 (${askState.tries}/${SHEET_TRIES}번째). 조금 더 걸립니다.`
          : (spent > (source().wait || 10) * 2
            ? '생각보다 오래 걸리고 있습니다. 구글이 응답을 늦게 주는 때가 있어 최대 3번까지 다시 물어봅니다.'
            : '');
        slow.textContent = text;
        slow.hidden = !text;
      }
    }, 100);
  };

  // 한 번의 '불러오기' 는 계정 목록 → 성과, 두 단계다. 두 곳에서 다 부르되
  // 시간은 **처음 시작한 때**부터 잰다. 성과 단계에서 다시 0 으로 돌리면
  // 계정 목록을 받던 3초가 사라지고, 앞 단계에서는 0.0초에 멈춰 있게 된다.
  const beginLoad = () => {
    if (!loadTick) {
      loadStart = Date.now();
      loadWaitOff = false;
    }
    loadTickOn();
  };

  // ── 전매체 검색 ──────────────────────────────────────────────────
  // 매체마다 이미 있는 *Report 를 그대로 부른다 (서버가 5분 담아 두므로 다시 눌러도 가볍다).
  // 계정은 그 탭에서 고른 것을 쓰고, 한 번도 안 열어 본 매체는 목록의 첫 계정을 쓴다.
  // ── 찾는 중 알림 ────────────────────────────────────────────────
  // 카카오가 20~40초 걸린다 (매체가 보고서를 5초에 한 번만 준다). 그동안 화면이 멈춘 것처럼
  // 보이지 않게, 어느 매체가 끝났는지 하나씩 채워 보여 준다.
  // 1초에 한 번 화면을 다시 그리면 검색창의 글자와 커서가 튄다. 그래서 흐르는 시간만
  // DOM 을 직접 고친다.
  const crossBusy = () => Object.keys(cross).some((key) => cross[key].status === 'loading');
  const crossWait = () => {
    const keys = Object.keys(SOURCES);
    const done = keys.filter((key) => cross[key] && cross[key].status !== 'loading').length;
    return `<div class="perf-wait-back" data-cross="wait-close"></div>
      <div class="perf-wait" role="status" aria-live="polite">
        <div class="perf-wait-head">
          <i data-lucide="loader-circle"></i>
          <span><b>'${escapeHtml(crossFor)}' 찾는 중</b>
            <small>${done}/${keys.length} 매체</small></span>
        </div>
        <ul class="perf-wait-list">
          ${keys.map((key) => {
    const one = cross[key] || {};
    const rows = one.rows || [];
    const line = one.status === 'ready'
      ? (rows.length ? `광고그룹 ${count(rows.length)}개 · ${money(totalsOf(rows).spend)}` : '걸린 것 없음')
      : (one.status === 'error' ? '못 받았습니다' : '찾는 중…');
    const mark = one.status === 'ready' ? (rows.length ? 'check' : 'minus')
      : (one.status === 'error' ? 'x' : 'loader-circle');
    const tone = one.status === 'ready' ? ' is-done' : (one.status === 'error' ? ' is-bad' : '');
    return `<li class="perf-wait-one${tone}"><i data-lucide="${mark}"></i>
      <b>${escapeHtml(SOURCES[key].name)}</b><span>${line}</span></li>`;
  }).join('')}
        </ul>
        <p class="perf-wait-note">카카오모먼트가 가장 오래 걸립니다 — 매체가 보고서를 5초에 한 번만 주기 때문입니다.
          기간을 좁히면 빨라집니다.</p>
        <button type="button" class="perf-wait-hide" data-cross="wait-close">먼저 나온 것부터 보기</button>
      </div>`;
  };

  // 매체마다의 계정 목록. 한 번 받아 두고 다시 쓴다.
  const crossAccounts = {};
  // 검색에서 실제로 걸린 계정만 기억해 둔다 — 단계별로 볼 때 이 계정만 다시 물으면 된다.
  let crossHits = {};

  const askAccounts = (key) => {
    if (crossAccounts[key]) return Promise.resolve(crossAccounts[key]);
    return ask({ action: `${key}Accounts` }).then((body) => {
      crossAccounts[key] = (body.accounts || []).filter((one) => one && one.accountId);
      return crossAccounts[key];
    });
  };

  // 그 매체에서 볼 수 있는 계정을 다 훑어 그 기간의 광고그룹을 모으고, 검색어로 걸러 돌려준다.
  // 계정을 골라 두지 않아도 되게 전부 본다 (행사를 어느 계정에 올렸는지 몰라도 잡힌다).
  // 광고그룹 줄에는 캠페인 id 만 실려 온다 (네이버만 이름까지 온다). 같은 응답의 campaigns 로
  // 이름을 되짚는다 — 이름이 똑같은 광고그룹이 여러 매체 · 여러 캠페인에 걸쳐 있어서다.
  // only 를 주면 그 계정만 본다 (검색에서 걸린 계정. 빈 목록이면 아예 묻지 않는다).
  /* 이름이 검색어에 걸리나.
     다른 매체는 광고그룹을 '[행사]_타겟팅_매출채널' 로 짓기 때문에 '대괄호 안만' 이 쓸모 있다.
     **네이버 검색광고(브랜드검색)만 그 규칙을 안 쓴다** — 광고그룹은 브랜드 키워드고
     소재 이름은 문구에서 따 오므로 대괄호가 아예 없다. 그러면 perfBracket 이 빈 글자를 주고
     한 줄도 안 걸린다. 이 매체만 결과가 통째로 비던 까닭이 이것이다.
     그래서 여기서는 **이름 전체**로 보고, 소재 이름과 광고그룹 이름을 둘 다 본다. */
  /* 검색어는 **쉼표로 여러 개** 넣을 수 있다 ('kakao, 카카오').
     같은 행사인데 매체마다 한글 · 영문으로 다르게 적어 둔 것을 한 번에 보려는 것이다.
     하나라도 걸리면 그 줄을 가져온다 (모두 걸려야 하는 것이 아니다 — 서로 다른 표기라서).
     쉼표만 가른다. 공백으로도 가르면 행사명 안의 띄어쓰기까지 쪼개져 엉뚱한 줄이 걸린다. */
  const crossWords = (text) => String(text || '').split(',')
    .map((one) => one.trim().toLowerCase())
    .filter(Boolean);

  const crossHit = (key, row, words) => {
    if (!words.length) return true;          // 검색어가 비면 다 본다
    return words.some((one) => (key === 'naverSa'
      ? perfNameHit(row.name, one, false) || perfNameHit(row.campaignName || '', one, false)
      : perfNameHit(row.name, one, crossBracket)));
  };

  /* 제품 체크는 **받아 둔 줄을 다시 거를 뿐** 매체에 다시 묻지 않는다.
     웹앱은 팀이 실행 자리 하나를 나눠 쓰기 때문에, 체크 한 번에 네 매체를 다시 훑으면
     남이 기다린다. 그래서 거르지 않은 줄(raw)을 그대로 쥐고 있다가 여기서 걸러 낸다.
     단계별로 받아 둔 값도 같이 걸러야 화면 위아래 숫자가 어긋나지 않는다. */
  const crossRefilter = () => {
    const words = crossProdWords(crossProd);
    Object.keys(cross).forEach((key) => {
      const one = cross[key];
      if (one && one.raw) one.rows = one.raw.filter((row) => crossProdHit(key, row, words));
    });
    PHASES.forEach((name) => {
      const pack = phaseData[name];
      if (pack && pack.raw) pack.rows = pack.raw.filter((one) => crossProdHit(one.key, one.row, words));
    });
  };

  /* fresh 를 주면 스크립트가 담아 둔 값을 버리고 매체에 다시 묻는다.
     [새로고침] 이 이 길로 온다 — 안 그러면 5분 동안 같은 숫자만 돌아온다. */
  const crossAsk = (key, since, until, wanted, only, fresh) => {
    if (only && !only.length) return Promise.resolve({ rows: [], note: '', hits: [], accountName: '', tried: 0 });
    const words = crossWords(wanted);        // 줄마다 다시 가르지 않게 한 번만 갈라 둔다
    return askAccounts(key).then((list) => {
      const use = only && only.length ? list.filter((one) => only.indexOf(one.accountId) >= 0) : list;
      if (!use.length) throw new Error('볼 수 있는 광고 계정이 없습니다.');
      const trouble = [];
      return Promise.all(use.map((one) => ask({
        action: `${key}Report`, account: one.accountId, since: since, until: until,
        refresh: fresh || undefined,
        attribution: crossWindowOf(key),
        /* 브랜드검색만 **꺼진 광고그룹 · 소재까지** 달라고 한다. 행사가 끝나면 곧 꺼지는데,
           전매체는 지나간 행사를 찾는 자리라 꺼졌다고 빼면 찾을 수가 없다.
           어차피 아래 crossHit 이 검색어로 거르므로 빈 줄이 쏟아지지 않는다. */
        all: key === 'naverSa' ? true : undefined,
      })
        .then((body) => {
          const named = {};
          (body.campaigns || []).forEach((each) => { named[each.id] = each.name; });
          const got = (body.adsets || []).map((row) => ({
            ...row,
            campaignName: row.campaignName || named[row.campaignId] || '',
            accountId: one.accountId,
            accountName: (body.account || {}).name || one.name || one.accountId,
          }));
          const rows = got.filter((row) => crossHit(key, row, words));
          // 네이버 GFA 만 적재한 값을 읽는다. 빠진 날이 있으면 그만큼 광고비가 적게 나온다.
          rows.coverage = body.coverage || null;
          // 매체가 준 줄 수. 0줄일 때 '매체가 안 줬나 · 이름이 안 걸렸나' 를 가리려고 센다.
          rows.all = got.length;
          return rows;
        })
        .catch((reason) => {
          trouble.push(`${one.name || one.accountId} — ${reason.message}`);
          return [];
        }))).then((packs) => {
        const rows = packs.reduce((into, each) => into.concat(each), []);
        let coverage = null;
        let all = 0;
        packs.forEach((each) => {
          if (each.coverage && (each.coverage.missing || []).length) coverage = each.coverage;
          all += each.all || 0;
        });
        // 계정을 다 물어봤는데 다 실패했으면 그건 오류다 (한 곳만 실패한 것은 알려만 준다)
        if (!rows.length && trouble.length === use.length) throw new Error(trouble.join(' · '));
        const names = [];
        rows.forEach((row) => { if (names.indexOf(row.accountName) < 0) names.push(row.accountName); });
        const hits = [];
        rows.forEach((row) => { if (hits.indexOf(row.accountId) < 0) hits.push(row.accountId); });
        return { rows: rows, note: trouble.join(' · '), hits: hits, tried: use.length,
          all: all, coverage: coverage, accountName: names.join(' · ') };
      });
    });
  };

  /* 표에 보이는 숫자가 지금 고른 기간의 것인가. 다르면 [새로고침] 에 표시를 켠다. */
  const crossStale = () => {
    if (!crossFor || crossBusy()) return false;
    const now = currentRange();
    return crossRange.since !== now.since || crossRange.until !== now.until;
  };

  const crossProdText = () => CROSS_PRODUCTS
    .filter((one) => crossProd.indexOf(one.id) >= 0).map((one) => one.name).join(' · ');

  /* fresh 를 주면 [새로고침] 이다 — 적어 둔 말 그대로, **지금 고른 기간**으로 다시 읽는다.
     검색칸을 비워 두었어도 앞서 찾은 말로 다시 읽는다 (기간만 바꾸고 누르는 자리라서). */
  const crossSearch = (fresh) => {
    const wanted = crossText.trim() || (fresh ? String(crossFor || '').trim() : '');
    if (!wanted) return;
    const period = currentRange();
    crossRange = { since: period.since, until: period.until };
    // 단계 값은 단계 날짜에만 매여 있다. 조회 기간을 바꿔도 그대로 두고,
    // 찾는 말이 바뀔 때만 버린다. 새로고침은 단계까지 다시 읽는다.
    if (wanted !== phaseFor || fresh) { phaseData = {}; phaseFor = ''; }
    crossFor = wanted;
    /* 이 행사의 단계 날짜는 시트에 있다. 사본으로 먼저 맞춰 두고, 찾을 때마다 시트를
       다시 읽어 남이 고친 값을 따라간다 (그동안 내가 적은 것은 덮지 않는다). */
    phaseAdopt(false);
    phasePull().then(() => phaseAdopt(true));
    crossOpen = [];
    cross = {};
    crossWaitOff = false;
    Object.keys(SOURCES).forEach((key) => { cross[key] = { status: 'loading', rows: [] }; });
    render();

    crossHits = {};
    Promise.all(Object.keys(SOURCES).map((key) => crossAsk(key, period.since, period.until, wanted, null, fresh)
      .then((got) => {
        crossHits[key] = got.hits;
        cross[key] = {
          status: 'ready',
          accountName: got.accountName,
          tried: got.tried,
          note: got.note,
          coverage: got.coverage,
          raw: got.rows,          // 제품으로 거르기 전 (체크를 바꿔도 다시 안 묻는다)
          rows: got.rows.filter((row) => crossProdHit(key, row, crossProdWords(crossProd))),
        };
        render();
      })
      .catch((reason) => {
        cross[key] = { status: 'error', error: reason.message, rows: [] };
        render();
      })))
      // 네 매체를 다 훑은 다음에 단계를 받는다 — 어느 계정에 있는지 알고 나서 물어야
      // 안 걸린 계정을 헛되게 부르지 않는다.
      .then(() => phaseLoad());
  };

  // 단계마다 그 기간만 네 매체에 다시 묻는다.
  // only 를 주면 그 단계만 (날짜를 고쳤을 때). 안 주면 아직 안 받은 단계를 다 받는다.
  const phaseLoad = (only) => {
    const wanted = (crossFor || crossText).trim();
    const want = (only ? [only] : PHASES).filter((name) => spanReady(name)
      && (only || !phaseData[name]));
    if (!wanted || !want.length) return;
    phaseFor = wanted;
    want.forEach((name) => { phaseData[name] = { status: 'loading', rows: [] }; });
    render();

    want.forEach((name) => {
      const span = phaseSpan[name];
      const trouble = [];
      const gaps = [];
      Promise.all(Object.keys(SOURCES).map((key) => crossAsk(key, span.since, span.until, wanted, crossHits[key])
        .then((got) => {
          if (got.coverage && (got.coverage.missing || []).length) {
            gaps.push(`${SOURCES[key].name} ${gapText(got.coverage)}`);
          }
          return got.rows.map((row) => ({ key: key, row: row }));
        })
        .catch((reason) => {
          trouble.push(`${SOURCES[key].name} — ${reason.message}`);
          return [];
        })))
        .then((packs) => {
          const all = packs.reduce((into, one) => into.concat(one), []);
          const words = crossProdWords(crossProd);
          phaseData[name] = {
            status: 'ready',
            error: trouble.join(' · '),
            gap: gaps.join(' · '),
            raw: all,             // 제품으로 거르기 전
            rows: all.filter((one) => crossProdHit(one.key, one.row, words)),
          };
          render();
        });
    });
  };

  // 광고그룹에 설정해 둔 집행 기간을 '8/29 ~ 9/4' 로 줄여 적는다.
  // 끝 날짜가 없으면 (종료일을 안 잡은 광고그룹) 물결만 남긴다.
  const spanText = (row) => {
    const short = (day) => (day ? String(day).slice(5).replace('-', '/') : '');
    if (!row.begin && !row.end) return '';
    if (row.begin && row.end) {
      return row.begin === row.end ? short(row.begin) : `${short(row.begin)} ~ ${short(row.end)}`;
    }
    return row.begin ? `${short(row.begin)} ~` : `~ ${short(row.end)}`;
  };

  // 매체 줄 · 광고그룹 줄 · 합계 줄이 같은 숫자 칸을 쓴다. 한 군데서 만든다.
  // 비율은 더한 값에서 다시 계산한다 — 줄마다의 CTR 을 평균 내면 틀린 값이 된다.
  const CROSS_CELLS = 12;   // 광고비 … CVR (커스텀 칸을 더해 열둘)
  // 차례는 crossHead 와 짝이다: 광고비 · 전환값 · ROAS · CPA · 노출 · 클릭 · 결과 · 커스텀 · CPM · CPC · CTR · CVR(구매)
  const crossCells = (row, strong) => {
    const spend = strong ? `<b>${money(row.spend)}</b>` : money(row.spend);
    return `<td class="perf-num">${spend}</td>
      <td class="perf-num">${row.revenue ? money(row.revenue) : '<span class="tool-blank">—</span>'}</td>
      <td class="perf-num">${blank(ratio(row.revenue, row.spend), perfRoas)}</td>
      <td class="perf-num">${blank(ratio(row.spend, row.results), money)}</td>
      <td class="perf-num">${count(row.impressions)}</td>
      <td class="perf-num">${count(row.linkClicks)}</td>
      <td class="perf-num">${count(row.results)}</td>
      <td class="perf-num">${row.custom ? count(row.custom) : '<span class="tool-blank">—</span>'}</td>
      <td class="perf-num">${blank(ratio(row.spend * 1000, row.impressions), money)}</td>
      <td class="perf-num">${blank(ratio(row.spend, row.linkClicks), money)}</td>
      <td class="perf-num">${blank(ratio(row.linkClicks, row.impressions), percent)}</td>
      <td class="perf-num">${blank(ratio(row.purchase, row.linkClicks), percent)}</td>`;
  };

  const crossTotals = () => {
    const all = Object.keys(cross).reduce((list, key) => list.concat(cross[key].rows || []), []);
    return totalsOf(all);
  };

  const crossTable = () => {
    const head = ['구분', '매체', '광고그룹', '캠페인', '집행시작', '집행종료',
      '광고비', '노출', '클릭', 'CTR', 'CPC', 'CPM', '결과', '커스텀(메타)',
      'CVR(구매)', 'CPA', '구매전환값', 'ROAS'];
    const lines = [head.join('\t')];
    const cells = (row) => {
      const ctr = ratio(row.linkClicks, row.impressions);
      const cpc = ratio(row.spend, row.linkClicks);
      const cpm = ratio(row.spend * 1000, row.impressions);
      const cvr = ratio(row.purchase, row.linkClicks);
      const cpa = ratio(row.spend, row.results);
      const roas = ratio(row.revenue, row.spend);
      return [
        Math.round(row.spend), row.impressions, row.linkClicks,
        ctr === null ? '' : percent(ctr),
        cpc === null ? '' : Math.round(cpc),
        cpm === null ? '' : Math.round(cpm),
        row.results,
        row.custom || 0,
        cvr === null ? '' : percent(cvr),
        cpa === null ? '' : Math.round(cpa),
        Math.round(row.revenue || 0),
        roas === null ? '' : perfRoas(roas),
      ];
    };
    Object.keys(SOURCES).forEach((key) => {
      (((cross[key] || {}).rows) || []).forEach((row) => {
        lines.push(['조회 기간', SOURCES[key].name, row.name, row.campaignName || '',
          row.begin || '', row.end || ''].concat(cells(row)).join('\t'));
      });
    });

    // 단계별로 받아 둔 것이 있으면 그 합을 뒤에 붙인다 (기간이 다르니 위 줄과는 따로 둔다)
    const done = phaseDone();
    if (done.length) {
      lines.push('');
      lines.push(['구분', '기간', '광고그룹 수', '', '', ''].concat(head.slice(6)).join('\t'));
      done.forEach((name) => {
        const mine = phaseRows(name);
        lines.push([name, spanText2(name), mine.length, '', '', '']
          .concat(cells(totalsOf(mine.map((one) => one.row)))).join('\t'));
        // 그 단계 안의 캠페인별 합도 함께 적는다 (화면과 같은 묶음)
        byCampaign(mine).forEach((pack) => {
          lines.push([`  ${name} · ${SOURCES[pack.key].name}`, pack.name, pack.count,
            pack.row.begin || '', pack.row.end || '', ''].concat(cells(pack.row)).join('\t'));
        });
      });
      const total = totalsOf(done.reduce((into, name) => into.concat(phaseRows(name).map((one) => one.row)), []));
      lines.push(['총합', done.join(' + '), '', '', '', ''].concat(cells(total)).join('\t'));
    }
    return lines.join('\n');
  };

  // 캠페인명에서 제품을 발라낸다 (월별 예산도 같은 규칙을 쓴다 — perfProductOf)
  const NO_PRODUCT = PERF_NO_PRODUCT;
  const productOf = perfProductOf;

  /* 네이버 브랜드검색은 **제 묶음**으로 뽑는다.
     이름이 매체가 정해 준 꼴이라('[MO]브랜드검색_네이버_영상형(NEW)') 캠페인명 규칙
     (소스_제품_목적)을 안 따른다 — 제품을 발라낼 수가 없다.
     그렇다고 제품 미상에 섞으면 '규칙을 안 지켜서 못 바른 캠페인' 과 한 파일이 되어,
     그 파일을 보고도 무엇을 고쳐야 하는지 알 수 없다. 브랜드검색은 고칠 것이 없고
     그 자체로 한 덩어리다.
     소스로 가른다 — 브랜드검색 탭이 받아 오는 것은 BRAND_SEARCH 캠페인뿐이다. */
  const BRAND_SEARCH = '브랜드검색';
  const bucketOf = (one) => (one.key === 'naverSa'
    ? BRAND_SEARCH : (productOf(one.row.campaignName) || NO_PRODUCT));
  /* 제품으로 묶는다 (묶음 하나가 파일 하나).
     매체로는 가르지 않는다 — 받는 쪽(행사별 결과 → 매체결과)이 매체 · 캠페인으로 다시 묶어
     보여 주기 때문이다. 단계는 파일 **안에서** 갈라 담는다. 행사별 결과는 제품마다 파일
     하나를 두는 구조라, 단계까지 파일로 가르면 마지막에 올린 것만 남는다.
     단계마다 그 기간만 따로 받아 온 값이므로, 같은 광고그룹이 사전 · 당일에 다 나와도
     광고비는 각 기간의 값으로 갈라져 있다. */
  /* 같은 제품을 캠페인마다 다르게 적어 둔다 — '더 플렌더(mini)' 와 '더 플렌더(MINI)'.
     **대소문자만 다르면 한 제품으로 묶는다.** 갈라 두면 파일이 둘로 나와 받는 쪽에서
     같은 상품에 두 번 올려야 하고, 한 번 올릴 때마다 앞의 것이 덮인다.
     (월별 예산도 이미 대소문자를 무시해 SKU 를 붙인다 — 두 화면의 기준을 맞추는 것이기도 하다) */
  const productKey = (name) => String(name || '').trim().toLowerCase();

  const productFiles = () => {
    const order = [];
    const box = {};
    /* 보여 줄 이름은 **줄이 가장 많은 표기**를 쓴다 (계정에서 실제로 많이 쓰는 철자다).
       같은 수면 먼저 나온 것을 쓴다 — 볼 때마다 이름이 바뀌지 않게. */
    const room = (product) => {
      const key = productKey(product);
      if (!box[key]) {
        box[key] = { product: product, names: [], searched: [], byPhase: {} };
        order.push(key);
      }
      const pack = box[key];
      const seen = pack.names.filter((one) => one.name === product)[0];
      if (seen) seen.count += 1;
      else pack.names.push({ name: product, count: 1 });
      return pack;
    };

    crossFlat().forEach((one) => {
      room(bucketOf(one)).searched.push(one);
    });
    PHASES.forEach((phase) => phaseRows(phase).forEach((one) => {
      const pack = room(bucketOf(one));
      if (!pack.byPhase[phase]) pack.byPhase[phase] = [];
      pack.byPhase[phase].push(one);
    }));

    const spendOf = (pack) => {
      const rows = PHASES.reduce((into, phase) => into.concat(pack.byPhase[phase] || []), []);
      return totalsOf((rows.length ? rows : pack.searched).map((one) => one.row)).spend;
    };
    // 이름을 정한다 (가장 많이 쓰인 철자)
    order.forEach((key) => {
      const pack = box[key];
      pack.product = pack.names.slice().sort((a, b) => b.count - a.count)[0].name;
    });

    // 광고비가 큰 제품을 앞에 둔다. 제품을 못 바른 줄은 맨 뒤로 보낸다.
    const lost = (key) => box[key].product === NO_PRODUCT;
    order.sort((a, b) => {
      if (lost(a) !== lost(b)) return lost(a) ? 1 : -1;
      return spendOf(box[b]) - spendOf(box[a]);
    });

    return order.map((key) => {
      const pack = box[key];
      const phases = PHASES.filter((phase) => (pack.byPhase[phase] || []).length)
        .map((phase) => ({ name: phase, rows: pack.byPhase[phase] }));
      const rows = phases.length
        ? phases.reduce((into, one) => into.concat(one.rows), [])
        : pack.searched;
      return { product: pack.product, searched: pack.searched, phases: phases, rows: rows,
        // 대소문자만 다른 철자가 섞여 있었으면 무엇을 합쳤는지 알려 준다
        merged: pack.names.length > 1 ? pack.names.map((one) => one.name) : [],
        spend: totalsOf(rows.map((one) => one.row)).spend };
    });
  };

  /* 제품 하나의 파일 속. 세일즈용 파일과 **같은 모양**이라 행사별 결과가 그대로 읽는다.
     다른 점은 이 제품의 줄만 담긴다는 것뿐이다. */
  const productPayload = (file) => {
    const period = currentRange();
    return {
      kind: 'minix-cross-result',
      version: 1,
      word: crossFor,
      product: file.product,
      bracketOnly: crossBracket,
      // 메타 · 카카오의 구매를 어느 어트리뷰션으로 셌나 ('' = 기본)
      attribution: state.crossWindow || '',
      // 제품을 골라 놓고 받았으면 그 제품 캠페인만 들어 있다고 적어 둔다
      products: crossProdText(),
      range: { since: period.since, until: period.until },
      madeAt: new Date().toISOString(),
      note: `${file.product === BRAND_SEARCH
    ? '네이버 브랜드검색만' : `제품 '${file.product}' 만`} 담은 파일입니다. `
        + '카카오모먼트 · 메타 · 구글은 매체가 준 값 그대로, 네이버는 부가세를 뺀 공급가입니다.',
      // 조회 기간 전체는 담지 않는다. 받는 쪽(행사별 결과 → 매체결과)에서 '조회 기간'
      // 블록으로 한 번 더 나와 같은 광고비가 겹쳐 보였다. 이 파일은 단계(사전 · 당일 ·
      // 사후) 만 담는다 — 그래서 단계를 안 받은 제품은 아예 내려받지 않게 해 둔다 (mixCard).
      searched: [],
      accounts: Object.keys(SOURCES).map((key) => ({
        source: key, name: SOURCES[key].name,
        // 이 파일에 실제로 담긴 줄(단계 줄)만 센다
        found: file.rows.filter((one) => one.key === key).length,
        account: (cross[key] || {}).accountName || '',
        tried: (cross[key] || {}).tried || 0,
        gap: gapText((cross[key] || {}).coverage) || '',
      })),
      phases: file.phases.map((one) => ({
        name: one.name,
        since: phaseSpan[one.name].since,
        until: phaseSpan[one.name].until,
        rows: one.rows.map((each) => salesRow(each.key, each.row)),
      })),
    };
  };

  const safeName = (text) => String(text || '').replace(/[\\/:*?"<>|]/g, '').trim();
  const productName = (file) => `행사별결과_${safeName(crossFor || '검색')}`
    + `_${safeName(file.product) || '제품미상'}.json`;
  const productPick = (want) => productFiles()
    .filter((one) => productKey(one.product) === productKey(want))[0] || null;

  // 세일즈 워크스페이스(행사별 결과 → 매체결과)가 우리 화면과 똑같이 그릴 수 있게,
  // 화면이 쓰는 값을 그대로 담는다. 비율(CTR · CPC · ROAS …)은 담지 않는다 —
  // 받는 쪽에서 더한 값으로 다시 계산해야 합계가 맞는다.
  const salesRow = (key, row) => ({
    source: key,
    sourceName: SOURCES[key].name,
    adset: row.name,
    campaign: row.campaignName || '',
    // 번호도 담는다 — 받는 쪽(판매채널 추이)이 이걸로 게재지면 · 연령 · 성별 · 소재를
    // 그때그때 물어본다. 이름만으로는 매체에 되물을 수가 없다.
    id: String(row.id || ''),
    campaignId: String(row.campaignId || ''),
    account: String(row.accountId || ''),
    begin: row.begin || '',
    end: row.end || '',
    spend: Math.round(row.spend),
    imp: row.impressions,
    clk: row.linkClicks,
    /* **전매체 표에 보이는 그 값**을 그대로 담는다.
       conv 는 예전에 구매 수였는데, 그러면 파일을 받아 그린 표와 전매체 표의 '결과' 가
       달라진다 (알람 신청 캠페인은 구매가 0 이라 CPA 가 터무니없이 커졌다).
       구매는 없애지 않고 제 이름으로 따로 담는다 — CVR(구매) 을 다시 세려면 필요하다. */
    conv: row.results,        // = 전매체의 결과 (그 줄의 목표 전환 하나)
    results: row.results,     // 같은 값. 이름으로도 찾을 수 있게 둔다
    purchase: row.purchase,   // 구매 수
    /* 커스텀 이벤트(메타의 맞춤 이벤트)는 results 안에 이미 더해져 있다.
       받는 쪽이 '이 결과가 구매인가 알람 신청인가' 를 가릴 수 있게 낱개도 함께 담는다. */
    custom: row.custom || 0,
    rev: Math.round(row.revenue || 0),
    /* 1일 · 7일 클릭 값을 **둘 다** 담는다 (메타 · 카카오만 온다).
       행사별 결과의 단계별 매체성과에서 1일 · 7일을 골라 볼 때 쓴다. */
    win: crossWinOf(row.windows),
  });
  const crossWinOf = (windows) => {
    if (!windows || typeof windows !== 'object') return undefined;
    const out = {};
    Object.keys(windows).forEach((key) => {
      const one = windows[key] || {};
      out[key] = { conv: Number(one.results) || 0, purchase: Number(one.purchase) || 0,
        rev: Math.round(Number(one.revenue) || 0) };
    });
    return Object.keys(out).length ? out : undefined;
  };

  const salesPayload = () => {
    const period = currentRange();
    return {
      kind: 'minix-cross-result',
      version: 1,
      word: crossFor,
      bracketOnly: crossBracket,
      // 메타 · 카카오의 구매를 어느 어트리뷰션으로 셌나 ('' = 기본)
      attribution: state.crossWindow || '',
      // 제품을 골라 놓고 받았으면 그 제품 캠페인만 들어 있다고 적어 둔다
      products: crossProdText(),
      range: { since: period.since, until: period.until },
      madeAt: new Date().toISOString(),
      note: '카카오모먼트 · 메타 · 구글은 매체가 준 값 그대로, 네이버는 부가세를 뺀 공급가입니다.',
      // 조회 기간 전체 (매체 · 광고그룹 단위)
      searched: crossFlat().map((one) => salesRow(one.key, one.row)),
      accounts: Object.keys(SOURCES).map((key) => ({
        source: key, name: SOURCES[key].name,
        found: (((cross[key] || {}).rows) || []).length,
        account: (cross[key] || {}).accountName || '',
        tried: (cross[key] || {}).tried || 0,
        gap: gapText((cross[key] || {}).coverage) || '',
      })),
      // 단계마다 그 기간만 따로 받아 온 값 (매체 · 광고그룹 단위)
      phases: phaseDone().map((name) => ({
        name: name,
        since: phaseSpan[name].since,
        until: phaseSpan[name].until,
        rows: phaseRows(name).map((one) => salesRow(one.key, one.row)),
      })),
    };
  };

  const jsonDownload = (filename, payload) => {
    const body = JSON.stringify(payload, null, 1);
    const blob = new Blob([body], { type: 'application/json;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    link.remove();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  };

  /* ── 파일을 갈라 받는다 ─────────────────────────────────────────
     한 파일에 다 담아 주면 받는 쪽에서 다시 갈라야 한다. 자주 쓰는 갈래로 미리 나눈다:
       단계통합   사전 · 당일 · 사후 · 상시를 한 파일에 (지금까지의 세일즈용 파일과 같다)
       사전 · 당일 · 사후   그 단계만
       브랜드검색  네이버 브랜드검색 줄만 (정액이라 따로 떼어 보는 일이 많다)

     **여러 개를 받아 행사별 결과에 같이 넣어도 된다.** 받는 쪽이 같은 단계 · 같은
     기간의 같은 광고그룹을 한 번만 세도록 해 두었다 (단계통합 + 사전 을 같이 넣어도
     광고비가 두 배가 되지 않는다). */
  const FILE_KINDS = ['단계통합', '사전', '당일', '사후', BRAND_SEARCH];
  const isBrandRow = (one) => String(one && one.source) === 'naverSa';

  const crossPayload = (kind) => {
    const base = salesPayload();
    if (!kind || kind === '단계통합') return base;
    if (kind === BRAND_SEARCH) {
      const mine = (rows) => (rows || []).filter(isBrandRow);
      return { ...base, pick: kind,
        note: `${base.note} 네이버 브랜드검색 줄만 담았습니다.`,
        searched: mine(base.searched),
        phases: base.phases.map((one) => ({ ...one, rows: mine(one.rows) }))
          .filter((one) => one.rows.length) };
    }
    /* 한 단계만 담을 때는 조회 기간 줄(searched) 을 빼 둔다 — 그것까지 담으면
       받는 쪽에서 그 단계와 조회 기간이 겹쳐 같은 광고비가 두 번 보인다. */
    return { ...base, pick: kind,
      note: `${base.note} '${kind}' 단계만 담았습니다.`,
      searched: [],
      phases: base.phases.filter((one) => one.name === kind) };
  };

  // 그 갈래로 받을 것이 있나 (없는 단추는 눌러도 빈 파일만 나온다)
  const crossHas = (kind) => {
    if (!kind || kind === '단계통합') return !!crossFlat().length;
    if (kind === BRAND_SEARCH) {
      return crossFlat().some((one) => isBrandRow(salesRow(one.key, one.row)));
    }
    return phaseDone().indexOf(kind) >= 0;
  };

  const crossFileName = (kind) => {
    const period = currentRange();
    return `전매체_${safeName(crossFor || '검색')}_${safeName(kind || '단계통합')}`
      + `_${period.since}_${period.until}.json`;
  };

  const salesDownload = (kind) => jsonDownload(crossFileName(kind), crossPayload(kind));

  const mixCard = () => {
    const all = productFiles();
    if (!all.length) return '';
    // 단계(사전 · 당일 · 사후 · 상시)를 받아 둔 제품만 내놓는다. 파일에 조회 기간 줄을 담지 않으니
    // 단계가 없는 제품은 빈 파일이 된다 — 받을 것이 없는 단추는 아예 두지 않는다.
    const files = all.filter((one) => one.phases.length);
    return `<div class="perf-mix">
      <div class="perf-mix-head"><b>행사별 결과로 보내기 (제품별)</b>
        <small>제품마다 파일 하나입니다. 매체는 가르지 않고 <b>단계(사전 · 당일 · 사후 · 상시)</b>로만
          담습니다 — 받는 쪽이 매체 · 캠페인으로 다시 묶어 보여 줍니다.
          세일즈 워크스페이스 <b>행사별 결과 → 매체결과</b> 에서 그 <b>상품</b>을 고르고 이 파일을 올리세요.
          캠페인명이 규칙(<b>소스_제품_목적</b>)을 안 따르는 줄은
          <b>${escapeHtml(NO_PRODUCT)}</b> 로 묶입니다.
          네이버 <b>브랜드검색</b>은 캠페인명이 매체가 정해 준 꼴이라 제품을 못 바릅니다 —
          제품 미상에 섞지 않고 <b>${escapeHtml(BRAND_SEARCH)}</b> 파일로 따로 뽑습니다.</small></div>
      ${files.length ? `<div class="perf-mix-list">
        ${files.map((one) => `<button type="button" class="perf-mix-btn" data-cross="mix"
          data-product="${escapeHtml(one.product)}">
          <i data-lucide="download"></i>
          <span><b>${escapeHtml(one.product)}</b>
          <small>${one.phases.map((each) => `${escapeHtml(each.name)} ${count(each.rows.length)}줄`).join(' · ')}
            · ${money(one.spend)}${one.merged.length
    ? ` · ${escapeHtml(one.merged.join(' + '))} 합침` : ''}</small></span>
        </button>`).join('')}
      </div>` : ''}
      <p class="perf-mix-note">${files.length
    ? `파일에는 <b>단계 줄만</b> 담깁니다 — 조회 기간 전체는 넣지 않습니다. 같은 줄이 받는 쪽에서
        '조회 기간' 으로 한 번 더 나와 광고비가 겹쳐 보이기 때문입니다.
        ${all.length > files.length
    ? `<b>${count(all.length - files.length)}개 제품</b>은 단계를 안 받아 단추를 두지 않았습니다.`
    : ''}`
    : '아직 내려받을 제품이 없습니다 — 위에서 <b>단계 날짜</b>를 채우고 단계별로 받아 주세요.'}</p>
    </div>`;
  };

  // 적재가 빠진 날을 짧게 적는다 (네이버 GFA 전용 — 다른 매체는 실시간이라 이런 일이 없다)
  const gapText = (coverage) => {
    const missing = (coverage && coverage.missing) || [];
    if (!missing.length) return '';
    const shown = missing.slice(0, 4).join(' · ') + (missing.length > 4 ? ` 외 ${missing.length - 4}일` : '');
    return `${missing.length}일 안 들어옴 (${shown})`;
  };

  const crossGap = () => {
    const lines = Object.keys(SOURCES).map((key) => {
      const text = gapText((cross[key] || {}).coverage);
      return text ? `${SOURCES[key].name} — ${text}` : '';
    }).filter(Boolean);
    if (!lines.length) return '';
    return `<p class="perf-warn"><b>적재가 안 된 날이 있어 광고비가 그만큼 적게 나옵니다.</b>
      ${escapeHtml(lines.join(' · '))}<small>GFA 로그인이 되는 PC 에서 <b>gfa_load.bat</b> 을 돌리면 채워집니다.
      로그인이 풀렸으면 <b>gfa_login.bat</b> 으로 한 번 로그인해 주세요 ('로그인 상태 유지' 체크)</small></p>`;
  };

  // 지표 차례는 행사별 성과(미닉스 워크스페이스 · 행사별 결과) 와 같게 둔다 —
  // 돈 · 성과(광고비 · 전환값 · ROAS · CPA)가 앞, 규모 · 효율이 뒤다. 두 화면을 나란히 읽으려고.
  /* 커스텀은 **메타만** 준다 (그쪽에서 맞춤 이벤트로 최적화하는 캠페인들이다).
     다른 매체 줄은 늘 비어 보이는데, 그래도 결과 옆에 칸으로 둔다 —
     결과 안에 섞여 있으면 그 숫자가 구매인지 알람 신청인지 가릴 수가 없다. */
  const crossHead = (first) => `<thead><tr><th>${first}</th><th class="perf-span-head">집행일자</th>
    <th>광고비</th><th>전환값</th><th>ROAS</th><th>CPA</th><th>노출</th><th>클릭</th><th>결과</th>
    <th>커스텀<small>메타</small></th>
    <th>CPM</th><th>CPC</th><th>CTR</th><th>CVR<small>구매</small></th></tr></thead>`;

  // 단계마다의 합을 맨 위에 한 표로 모은다.
  // 단계마다 그 기간만 따로 받아 왔으니 하루가 한 단계에만 들어간다 — 그래서 세 줄을 더한
  // 값이 곧 총합이고, 단계 날짜가 조회 기간을 다 덮으면 조회 합계와도 맞는다.
  const phaseSum = () => {
    const done = phaseDone();
    if (!done.length) return '';
    const lines = done.map((name) => ({
      name: name, i: PHASES.indexOf(name), rows: phaseRows(name),
    }));
    const total = totalsOf(lines.reduce((into, one) => into.concat(one.rows.map((each) => each.row)), []));
    const searched = crossFlat();
    const whole = searched.length ? totalsOf(searched.map((one) => one.row)) : null;
    const gap = whole ? Math.round(whole.spend) - Math.round(total.spend) : 0;
    return `<div class="perf-phase-box perf-phase-sum">
      <div class="perf-phase-head"><b>단계별 합계</b>
        <small>${done.map((name) => `${name} ${spanText2(name)}`).join(' · ')}</small></div>
      <div class="tool-table-wrap"><table class="tool-table perf-table">
        ${crossHead('단계')}
        <tbody>${lines.map((one) => `<tr class="perf-row">
          <td class="perf-name"><span><em class="perf-phase is-${one.i}">${escapeHtml(one.name)}</em>
            <small>캠페인 ${count(byCampaign(one.rows).length)} · 광고그룹 ${count(one.rows.length)}</small></span></td>
          <td class="perf-span">${escapeHtml(spanText2(one.name))}</td>
          ${crossCells(totalsOf(one.rows.map((each) => each.row)), true)}
        </tr>`).join('')}
          <tr class="perf-row perf-cross-sum"><td class="perf-name"><span><b>총합</b>
            <small>${done.join(' + ')}</small></span></td><td></td>
            ${crossCells(total, true)}</tr>
        </tbody>
      </table></div>
      ${whole ? `<p class="perf-note${gap ? ' is-warn' : ''}">조회 기간 합계는 ${money(whole.spend)} 입니다${gap > 0
      ? ` — 단계에 안 들어간 광고비가 ${money(gap)} 있습니다 (단계 날짜가 조회 기간을 다 덮지 않습니다)`
      : gap < 0
        ? ` — 단계 합이 ${money(-gap)} 더 큽니다 (단계 날짜가 조회 기간을 넘어섭니다)`
        : ' — 단계 날짜가 조회 기간을 그대로 덮습니다'}.</p>` : ''}
      ${done.map((name) => ((phaseData[name] || {}).error
      ? `<p class="perf-note is-warn">${escapeHtml(name)} — ${escapeHtml(phaseData[name].error)}</p>` : '')).join('')}
      ${done.map((name) => ((phaseData[name] || {}).gap
      ? `<p class="perf-note is-warn">${escapeHtml(name)} 기간에 적재가 안 된 날이 있습니다 —
        ${escapeHtml(phaseData[name].gap)}. 그만큼 광고비가 적게 나옵니다.</p>` : '')).join('')}
    </div>`;
  };

  // 단계 안에서는 캠페인명으로 묶어 한 줄씩 보여 준다.
  // 광고비가 큰 캠페인이 위로 온다. 집행일자는 그 캠페인에 든 광고그룹들의 처음~끝이다.
  const byCampaign = (mine) => {
    const order = [];
    const box = {};
    mine.forEach((one) => {
      const name = one.row.campaignName || '(캠페인 이름 없음)';
      const at = `${one.key}|${name}`;
      if (!box[at]) {
        box[at] = { key: one.key, name: name, rows: [] };
        order.push(at);
      }
      box[at].rows.push(one.row);
    });
    return order.map((at) => {
      const pack = box[at];
      const row = totalsOf(pack.rows);
      const begins = pack.rows.map((one) => one.begin).filter(Boolean).sort();
      const ends = pack.rows.map((one) => one.end).filter(Boolean).sort();
      row.begin = begins[0] || '';
      row.end = ends[ends.length - 1] || '';
      return { key: pack.key, name: pack.name, count: pack.rows.length, row: row };
    }).sort((a, b) => b.row.spend - a.row.spend);
  };

  // 단계마다 한 덩어리. 그 기간의 광고그룹과 그 기간의 값만 들어 있다.
  // 합계는 더한 값에서 비율을 다시 계산한다 (줄마다의 CTR 을 평균 내면 틀린다).
  const phaseBlocks = () => {
    const done = phaseDone();
    const busy = PHASES.filter((name) => (phaseData[name] || {}).status === 'loading');
    const empty = PHASES.filter((name) => (phaseData[name] || {}).status === 'ready' && !phaseRows(name).length);
    if (!done.length && !busy.length && !empty.length) return '';

      const block = (name, i, mine) => {
      const packs = byCampaign(mine);
      const sum = totalsOf(mine.map((one) => one.row));
      return `<div class="perf-phase-box is-${i}">
      <div class="perf-phase-head"><b>${escapeHtml(name)}</b>
        <small>${escapeHtml(spanText2(name))} · 캠페인 ${count(packs.length)}
          (광고그룹 ${count(mine.length)}) · 광고비 ${money(sum.spend)}</small></div>
      <div class="tool-table-wrap"><table class="tool-table perf-table">
        ${crossHead('매체 · 캠페인')}
        <tbody>${packs.map((pack) => `<tr class="perf-child">
          <td class="perf-name"><span>${escapeHtml(SOURCES[pack.key].name)}
            <small>${escapeHtml(pack.name)} · 광고그룹 ${count(pack.count)}</small></span></td>
          <td class="perf-span">${spanText(pack.row) ? escapeHtml(spanText(pack.row)) : '<span class="tool-blank">-</span>'}</td>
          ${crossCells(pack.row)}
        </tr>`).join('')}
          <tr class="perf-row perf-cross-sum"><td class="perf-name"><span><b>${escapeHtml(name)} 합계</b>
            <small>캠페인 ${count(packs.length)} · 광고그룹 ${count(mine.length)}</small></span></td><td></td>
            ${crossCells(sum, true)}</tr>
        </tbody>
      </table></div>
    </div>`;
    };

    const waiting = busy.map((name) => `<div class="perf-phase-box is-${PHASES.indexOf(name)}">
      <div class="perf-phase-head"><b>${escapeHtml(name)}</b>
        <small>${escapeHtml(spanText2(name))} · 불러오는 중…</small></div></div>`).join('');
    const none = empty.map((name) => `<div class="perf-phase-box is-${PHASES.indexOf(name)}">
      <div class="perf-phase-head"><b>${escapeHtml(name)}</b>
        <small>${escapeHtml(spanText2(name))} · 이 기간에 나온 광고그룹이 없습니다</small></div></div>`).join('');

    return `<div class="perf-phases">${phaseSum()}${
      done.map((name) => block(name, PHASES.indexOf(name), phaseRows(name))).join('')}${waiting}${none}</div>${mixCard()}`;
  };

  const crossCard = () => {
    const searched = Object.keys(cross).length > 0;
    const busy = Object.keys(cross).some((key) => cross[key].status === 'loading');
    const sum = searched ? crossTotals() : null;
    const found = searched ? Object.keys(cross).reduce((n, key) => n + (cross[key].rows || []).length, 0) : 0;

    const lines = Object.keys(SOURCES).map((key) => {
      const one = cross[key];
      if (!one) return '';
      const rows = one.rows || [];
      const open = crossOpen.indexOf(key) >= 0;
      const totals = totalsOf(rows);
      const head = `<tr class="perf-row${open ? ' is-open' : ''}" data-cross-row="${key}">
        <td class="perf-name">
          <button type="button" class="perf-toggle"${rows.length ? '' : ' disabled'} data-cross="toggle" data-source="${key}">
            <i data-lucide="${open ? 'chevron-down' : 'chevron-right'}"></i></button>
          <span><b>${escapeHtml(SOURCES[key].name)}</b><small>${one.status === 'loading' ? '찾는 중…'
        : one.status === 'error' ? escapeHtml(one.error || '오류')
          : `광고그룹 ${count(rows.length)}${!rows.length && one.all
        ? ` (매체가 준 ${count(one.all)}개 중 이름이 걸린 것 없음)` : ''}${
        one.accountName ? ` · ${escapeHtml(one.accountName)}` : ''}${
        one.tried ? ` · 계정 ${count(one.tried)}곳 훑음` : ''}${
        one.note ? ` · 못 읽은 계정: ${escapeHtml(one.note)}` : ''}`}</small></span>
        </td>
        <td></td>
        ${one.status === 'ready' ? crossCells(totals) : '<td></td>'.repeat(CROSS_CELLS)}
      </tr>`;
      if (!open || !rows.length) return head;
      return head + rows.map((row) => `<tr class="perf-child">
        <td class="perf-name"><span class="perf-branch"></span>
          <span>${escapeHtml(row.name)}
          ${row.campaignName ? `<small>${escapeHtml(row.campaignName)}</small>` : ''}</span></td>
        <td class="perf-span"${row.begin || row.end ? ` title="${escapeHtml(`${row.begin || '?'} ~ ${row.end || '종료일 없음'}`)}"` : ''}>${spanText(row) ? escapeHtml(spanText(row)) : '<span class="tool-blank">-</span>'}</td>
        ${crossCells(row)}
      </tr>`).join('');
    }).join('');

    return `<div class="tool-card">
      <div class="tool-list-head">
        <h3>전매체 검색 <small>광고그룹 이름으로 네 매체를 한 번에</small></h3>
        <div class="tool-list-actions">
          <button type="button" class="tool-copy-all" data-perf="cross-excel"${found ? '' : ' disabled'}>
            <i data-lucide="sheet"></i>엑셀 받기</button>
          <span class="perf-files"><small>파일 받기</small>
            ${FILE_KINDS.map((kind) => `<button type="button" class="tool-copy-all"
              data-perf="cross-file" data-kind="${escapeHtml(kind)}"${crossHas(kind) ? '' : ' disabled'}
              title="${crossHas(kind) ? `${escapeHtml(kind)} 파일을 받습니다 — 행사별 결과에 그대로 붙일 수 있습니다`
    : `${escapeHtml(kind)} 로 받을 줄이 없습니다`}">
              <i data-lucide="download"></i>${escapeHtml(kind)}</button>`).join('')}</span>
        </div>
      </div>
      <div class="perf-filter perf-cross-prod">
        <span class="perf-phase-label">제품</span>
        ${CROSS_PRODUCTS.map((one) => `<label class="perf-check"
          title="캠페인 이름에 ${escapeHtml(one.words.join(' · '))} 가 든 것만 봅니다 (띄어쓰기와 '더' 는 안 봅니다)">
          <input type="checkbox" data-perf="cross-prod" data-prod="${escapeHtml(one.id)}"${crossProd.indexOf(one.id) >= 0 ? ' checked' : ''}>${escapeHtml(one.name)}</label>`).join('')}
        <span class="perf-phase-state">${crossProdText()
      ? `${escapeHtml(crossProdText())} 캠페인 안에서만 찾습니다`
      : '안 고르면 전 제품에서 찾습니다 · 골라 두면 그 캠페인 안에서만 검색어를 봅니다'}</span>
      </div>
      <div class="perf-filter">
        <div class="perf-search">
          <i data-lucide="search"></i>
          <input type="search" data-perf="cross-text" value="${escapeHtml(crossText)}"
            placeholder="광고그룹 이름 · 쉼표로 여러 개 (예: kakao, 카카오)" autocomplete="off">
        </div>

        <button type="button" class="tool-add" data-perf="cross-go"${busy ? ' disabled' : ''}>
          <i data-lucide="search"></i>${busy ? '찾는 중…' : '찾기'}</button>
        <span class="perf-windows" title="메타 · 카카오의 구매 · 구매매출 · CPS · ROAS 를 이 기준으로 셉니다.
기본 = 메타는 계정 설정, 카카오는 7일 클릭. 구글 · GFA · 브랜드검색은 어트리뷰션을 주지 않아 그대로입니다.">어트리뷰션
          ${CROSS_WINDOWS.map(([key, name]) => `<button type="button"
            class="perf-window-pick${state.crossWindow === key ? ' is-on' : ''}"
            data-perf="cross-window" data-window="${key}"${busy ? ' disabled' : ''}>${name}</button>`).join('')}
        </span>
      </div>
      ${found ? `<div class="perf-filter perf-phase-pick">
        <span class="perf-phase-label">단계 날짜 →</span>
        ${PHASES.map((name, i) => `<span class="perf-phase-span">
          <em class="perf-phase is-${i}">${escapeHtml(name)}</em>
          <input type="date" data-cross="span" data-phase="${escapeHtml(name)}" data-part="since"
            value="${escapeHtml(phaseSpan[name].since)}" title="${escapeHtml(name)} 시작일">
          <span class="perf-phase-tilde">~</span>
          <input type="date" data-cross="span" data-phase="${escapeHtml(name)}" data-part="until"
            value="${escapeHtml(phaseSpan[name].until)}" title="${escapeHtml(name)} 종료일">
        </span>`).join('')}
        <span class="perf-phase-state">${phaseNote ? escapeHtml(phaseNote) : (phaseBusy()
      ? '불러오는 중…'
      : phaseDone().length
        ? `${phaseDone().join(' · ')} 받았습니다`
        : '날짜를 적으면 그 기간만 따로 불러옵니다 · 시트에 함께 담깁니다')}</span>
        ${PHASES.some((name) => phaseSpan[name].since || phaseSpan[name].until) || phaseDone().length
      ? `<button type="button" class="tool-copy-all" data-cross="phase-clear"
          title="네 단계의 날짜와 받아 둔 값을 한 번에 지웁니다">
          <i data-lucide="eraser"></i>단계 날짜 지우기</button>` : ''}
      </div>
      ${spanClash().length ? `<p class="perf-note is-warn">단계 날짜가 겹칩니다 (${escapeHtml(spanClash().join(' / '))}) —
        같은 하루가 두 단계에 들어가서 합계가 그만큼 부풉니다.</p>` : ''}` : ''}
      ${searched ? crossGap() : ''}
      ${searched ? `<div class="tool-table-wrap"><table class="tool-table perf-table">
        ${crossHead('매체 · 광고그룹')}
        <tbody>${lines}
          <tr class="perf-row perf-cross-sum"><td class="perf-name"><span><b>합계</b><small>${escapeHtml(crossWords(crossFor).join(' 또는 ') || crossFor)}${crossProdText() ? ` · ${escapeHtml(crossProdText())}` : ''}
            · ${escapeHtml(currentRange().since)} ~ ${escapeHtml(currentRange().until)} · 광고그룹 ${count(found)}</small></span></td>
            <td></td>
            ${crossCells(sum, true)}</tr>
        </tbody>
      </table></div>
      ${phaseBlocks()}
      <p class="perf-note"><em class="perf-net">네이버 GFA ${PERF_NET_TEXT}
        (메타 · 구글 · 카카오모먼트는 매체가 준 값 그대로입니다)</em></p>
      ${found ? '' : `<p class="tool-empty">${busy ? '' : `'${escapeHtml(crossFor)}' 가 들어간 광고그룹을 찾지 못했습니다.${crossProdText()
      ? ` (${escapeHtml(crossProdText())} 캠페인 안에서만 봤습니다 — 체크를 풀면 넓게 봅니다)` : ''}`}</p>`}`
      : '<p class="tool-empty">검색어를 넣고 찾기를 누르면 메타 · 구글 · 카카오 · 네이버를 한 번에 훑습니다. 기간과 계정은 각 탭에서 고른 것을 씁니다.</p>'}
      ${busy && !crossWaitOff ? crossWait() : ''}
    </div>`;
  };

  // 고른 매체에 맞는 안내를 보여 준다. (메타 것을 카카오 오류에 띄우면 엉뚱한 이름을 넣게 된다)
  const guide = () => `<div class="tool-card perf-guide">
    <h3>${escapeHtml(source().token)}을 넣어 주세요</h3>
    <p>토큰은 브라우저가 아니라 시트에 붙은 Apps Script 안에 둡니다. 화면에는 내려오지 않습니다.</p>
    <ol>
      <li><a href="${SHEET_URL}" target="_blank" rel="noopener">적재 시트</a> → 확장 프로그램 → Apps Script</li>
      <li>왼쪽 <b>프로젝트 설정</b> → 스크립트 속성 → 속성 추가</li>
      <li>이름 ${source().properties.map((name) => `<code>${name}</code>`).join(' · ')} 을 넣고 저장</li>
      <li>배포 → <b>배포 관리</b> → 연필 → 버전 <b>새 버전</b> → 배포 (주소는 그대로입니다)</li>
    </ol>
  </div>`;

  // ── 브랜드검색 광고비 ───────────────────────────────────────────
  const costBlank = () => ({ target: '', since: '', until: '', cost: 0, note: '' });

  const costLoad = () => {
    costStatus = 'loading';
    costError = '';
    render();
    ask({ action: 'naverSaCostGet' })
      .then((body) => {
        costRows = (body.rows || []).map((one) => ({
          target: one.target || '',
          since: one.since || '',
          until: one.until || '',
          cost: Number(one.cost) || 0,
          raw: '',        // 수식으로 적었으면 적은 그대로 (시트에는 센 값만 담긴다)
          bad: false,     // 수식을 못 셌다
          note: one.note || '',
        }));
        costUrl = body.url || '';
        costStatus = '';
        render();
      })
      .catch((reason) => { costStatus = 'error'; costError = reason.message; render(); });
  };

  // 대상과 시작일이 빈 줄은 보내지 않는다 (적다 만 줄이다)
  const costSave = () => {
    const rows = (costRows || []).filter((one) => one.target.trim() && one.since);
    costStatus = 'saving';
    costError = '';
    render();
    ask({ action: 'naverSaCostPut', rows: rows })
      .then(() => {
        costRows = rows;
        costStatus = '';
        // 적은 금액이 표에 바로 보이게 성과를 다시 받는다 (숫자는 담아 둔 것을 쓰므로 빠르다)
        loadReport(false);
      })
      .catch((reason) => { costStatus = 'error'; costError = reason.message; render(); });
  };

  /* 광고비를 적는 칸. 브랜드검색에서만 보인다.
     대상 칸에는 지금 표에 있는 광고그룹 · 캠페인 이름을 목록으로 깔아 준다 —
     골라도 되고 직접 적어도 된다 (id 로 적어도 찾는다). */
  const costCard = () => {
    if (state.source !== 'naverSa' || !report) return '';
    const summary = report.cost || {};
    const sheet = report.costUrl || costUrl;
    const head = `<div class="tool-list-head">
      <h3>브랜드검색 광고비 <small>정액(CPT) 이라 매체가 주지 않습니다 · 부가세 포함으로 적습니다</small></h3>
      <div class="tool-list-actions">
        ${sheet ? `<a class="tool-copy" href="${escapeHtml(sheet)}" target="_blank" rel="noopener">시트에서 보기</a>` : ''}
        <button type="button" class="tool-copy" data-cost="open">${costOpen ? '접기' : '적기'}</button>
      </div>
    </div>
    <p class="perf-note">${summary.used
    ? `이 기간에 <b>${money(Math.round(summary.total || 0))}</b> 를 넣었습니다 · 적어 둔 ${count(summary.rows || 0)}줄 중 ${count(summary.used)}줄`
    : (summary.rows
      ? `적어 둔 ${count(summary.rows)}줄이 있지만 <b>이 기간과 겹치지 않습니다</b>.`
      : '아직 적어 둔 것이 없습니다. <b>적기</b> 를 눌러 대상 · 기간 · 금액을 넣어 주세요.')}</p>`;

    if (!costOpen) return `<div class="tool-card">${head}</div>`;
    if (costRows === null) {
      return `<div class="tool-card">${head}
        <p class="perf-note">${costStatus === 'error' ? escapeHtml(costError) : '적어 둔 줄을 읽는 중…'}</p></div>`;
    }

    const names = [];
    (report.campaigns || []).forEach((row) => {
      [row.name, row.campaignName].forEach((one) => {
        if (one && names.indexOf(one) < 0) names.push(one);
      });
    });
    const rows = costRows.length ? costRows : [costBlank()];
    const busy = costStatus === 'saving';

    return `<div class="tool-card">${head}
      <div class="tool-table-wrap"><table class="tool-table perf-cost">
        <thead><tr><th>대상 (광고그룹 · 캠페인)</th><th>시작일</th><th>종료일</th>
          <th>광고비 (VAT 포함)</th><th>메모</th><th></th></tr></thead>
        <tbody>${rows.map((one, at) => `<tr>
          <td><input list="perf-cost-names" data-cost="target" data-at="${at}"
            value="${escapeHtml(one.target)}" placeholder="광고그룹명 · 캠페인명"></td>
          <td><input type="date" data-cost="since" data-at="${at}" value="${escapeHtml(one.since)}"></td>
          <td><input type="date" data-cost="until" data-at="${at}" value="${escapeHtml(one.until)}"></td>
          <td><input type="text" inputmode="text" class="perf-cost-num${one.bad ? ' is-bad' : ''}"
            data-cost="cost" data-at="${at}" placeholder="3,300,000 · =3300*1000"
            value="${escapeHtml(one.raw || (one.cost ? one.cost.toLocaleString('ko-KR') : ''))}"
            title="${one.raw ? `= ${one.cost.toLocaleString('ko-KR')}원` : ''}"></td>
          <td><input data-cost="note" data-at="${at}" value="${escapeHtml(one.note)}" placeholder="9월 정액"></td>
          <td><button type="button" class="tool-copy" data-cost="drop" data-at="${at}">빼기</button></td>
        </tr>`).join('')}</tbody>
      </table></div>
      <datalist id="perf-cost-names">${names.map((one) => `<option value="${escapeHtml(one)}"></option>`).join('')}</datalist>
      <div class="tool-list-actions" style="margin-top:10px">
        <button type="button" class="tool-copy" data-cost="add">줄 추가</button>
        <button type="button" class="tool-add" data-cost="save"${busy ? ' disabled' : ''}>${busy ? '저장하는 중…' : '저장'}</button>
      </div>
      ${costStatus === 'error' ? `<p class="perf-warn">${escapeHtml(costError)}</p>` : ''}
      <p class="perf-note">금액은 <b>부가세 포함</b>으로 적습니다 (계약서에 적힌 그 금액).
        표에는 <b>공급가</b>가 들어갑니다 (÷1.1) — 다른 매체와 같은 기준으로 견주려는 것입니다.
        기간은 <b>그 금액을 산 기간</b>이고 조회 기간과 겹친 날수만큼만 들어갑니다 —
        9/1~9/30 에 330만원을 적어 두고 9/1~9/10 을 보면 100만원이 잡힙니다 (330만 ÷ 1.1 × 10/30).
        종료일을 비우면 아직 도는 중으로 봅니다.
        캠페인명을 적으면 그 아래 광고그룹에, 광고그룹 금액은 다시 소재에 <b>클릭 비중</b>으로 나눕니다.</p>
    </div>`;
  };

  const render = () => {
    const body = () => {
      if (isAll()) return crossCard();
      if (status === 'loading' && !report) {
        return `<div class="tool-card perf-loading">불러오는 중…</div>${loadWaitOff ? '' : loadWait()}`;
      }
      if (status === 'error') {
        // 자격 증명 때문에 막힌 것으로 보일 때만 안내를 함께 보여 준다
        const missing = source().properties.some((name) => error.indexOf(name) >= 0) || /토큰|스크립트 속성/.test(error);
        return `<div class="tool-card perf-error"><b>불러오지 못했습니다.</b><p>${escapeHtml(error)}</p></div>`
          + (missing ? guide() : '');
      }
      if (!report) return '<div class="tool-card perf-loading">광고 계정을 고르면 성과를 불러옵니다.</div>';
      return stats() + costCard() + delivery();
    };
    mediaPerformance.innerHTML = `<div class="tool-head">
        <h2>매체별 성과 <small>${source().name}</small></h2>
        <p>광고 계정을 고르면 ${escapeHtml(source().name)} API 로 성과를 불러옵니다.
          ${source().note}</p>
      </div>${controls()}${body()}`;
    lucide.createIcons();
    if (caret !== null) {
      const search = mediaPerformance.querySelector('[data-perf="search"]');
      if (search) {
        search.focus();
        search.setSelectionRange(caret, caret);
      }
      caret = null;
    }
  };

  // ── 불러오기 ────────────────────────────────────────────────────
  const loadReport = (refresh) => {
    if (!account()) return;
    const range = currentRange();
    const backwards = perfBackwards(range);
    if (backwards) { status = 'error'; error = backwards; render(); return; }
    status = 'loading';
    beginLoad();
    render();
    ask({
      action: `${state.source}Report`, account: account(),
      since: range.since, until: range.until, refresh: Boolean(refresh),
      attribution: state.attribution,
    })
      .then((body) => {
        report = body;
        status = 'ready';
        error = '';
        render();
      })
      .catch((reason) => {
        status = 'error';
        error = reason.message;
        render();
      });
  };

  // 상세 보기 한 칸을 받아 온다. 매체마다 쪼개는 이름이 달라도 답은 같은 모양이다.
  const loadBreakdown = (key) => {
    const range = currentRange();
    detail.status[key] = 'loading';
    render();
    ask({
      action: `${state.source}Breakdown`, account: account(),
      campaign: detail.campaign, adset: detail.adset,
      since: range.since, until: range.until, breakdown: key,
      attribution: state.attribution,
    })
      .then((body) => {
        detail.data[key] = body.rows || [];
        detail.status[key] = 'ready';
        render();
      })
      .catch((reason) => {
        detail.status[key] = 'error';
        detail.error[key] = reason.message;
        render();
      });
  };

  const useAccounts = () => {
    // 목록도 못 받고 아는 계정도 없으면 (아직 계정 번호를 적어 두지 않은 매체) 여기서 멈춘다.
    if (!accounts.length) {
      status = 'error';
      error = listNote || '볼 수 있는 광고 계정이 없습니다.';
      render();
      return;
    }
    if (!accounts.some((item) => item.id === account())) setAccount(accounts[0].id);
    save();
    loadReport(false);
  };

  const loadAccounts = () => {
    status = 'loading';
    beginLoad();
    render();
    ask({ action: `${state.source}Accounts` })
      .then((body) => {
        accounts = body.accounts || [];
        if (!accounts.length) throw new Error('토큰으로 볼 수 있는 광고 계정이 없습니다.');
        listNote = '';
        useAccounts();
      })
      .catch((reason) => {
        // 목록을 못 받아도 성과는 볼 수 있어야 한다. 아는 계정으로 채우고 그대로 이어 간다.
        accounts = source().fallback.map(([name, id]) => ({
          id, accountId: id.replace('act_', ''), name, currency: 'KRW', disabled: false,
        }));
        listNote = reason.message;
        useAccounts();
      });
  };

  // 검색은 input 에서 받는다 (change 를 기다리면 한 박자 늦다)
  // 한글 조합 중에는 그리지 않는다 — 다시 그리면 조합이 끊겨 낱자로 흩어진다.
  const takeSearch = (target) => {
    query = target.value;
    caret = target.selectionStart;
    render();
  };
  mediaPerformance.addEventListener('input', (event) => {
    if (event.target.dataset.perf !== 'search') return;
    if (event.isComposing) { query = event.target.value; return; }
    takeSearch(event.target);
  });
  mediaPerformance.addEventListener('compositionend', (event) => {
    if (event.target.dataset.perf !== 'search') return;
    takeSearch(event.target);
  });

  mediaPerformance.addEventListener('keydown', (event) => {
    if (event.key !== 'Enter') return;
    if (!event.target.closest('[data-perf="cross-text"]')) return;
    event.preventDefault();
    // change 는 포커스를 잃을 때 오므로 엔터로 찾을 때는 아직 값이 안 들어와 있다. 직접 읽는다.
    crossText = event.target.value;
    crossSearch();
  });

  mediaPerformance.addEventListener('change', (event) => {
    // 브랜드검색 광고비 칸. 여기서 다시 그리면 글자마다 커서를 잃는다 — 값만 담아 둔다.
    const cost = event.target.dataset.cost;
    if (cost && costRows) {
      const at = Number(event.target.dataset.at);
      if (!costRows[at]) costRows[at] = costBlank();
      if (cost === 'cost') {
        // '=10*2' 처럼 적어도 받는다. 못 세면 앞서 센 값을 그대로 두고 칸만 빨개진다.
        const typed = event.target.value;
        const found = numValue(typed);
        costRows[at].raw = numFormula(typed) ? typed : '';
        costRows[at].bad = found === null;
        if (found !== null) costRows[at].cost = found;
      } else {
        costRows[at][cost] = event.target.value;
      }
      return;
    }
    const span = event.target.closest('[data-cross="span"]');
    if (span) {
      const name = span.dataset.phase;
      phaseSpan[name][span.dataset.part] = event.target.value;
      savePhases();
      // 날짜를 다 적었으면 그 단계를 바로 받아 온다. 덜 적었으면 받아 둔 값을 치운다.
      if (spanReady(name)) phaseLoad(name);
      else { delete phaseData[name]; render(); }
      return;
    }
    const field = event.target.dataset.perf;
    if (!field) return;
    if (field === 'paused') { withPaused = event.target.checked; render(); return; }
    if (field === 'today') {
      rangeState().today = event.target.checked;
      save();
      if (isAll()) render();
      else loadReport(false);
      return;
    }
    if (field === 'query-bracket') { queryBracket = event.target.checked; render(); return; }
    if (field === 'cross-prod') {
      const id = event.target.dataset.prod;
      const at = crossProd.indexOf(id);
      if (at >= 0) crossProd.splice(at, 1); else crossProd.push(id);
      crossRefilter();        // 받아 둔 줄을 다시 거르기만 한다 (매체에 다시 안 묻는다)
      render();
      return;
    }
    if (field === 'detail-table') { detail.table = event.target.checked; render(); return; }
    if (field === 'breakdown') {
      const key = event.target.dataset.breakdown;
      const at = detail.picked.indexOf(key);
      if (at >= 0) detail.picked.splice(at, 1);
      else {
        detail.picked.push(key);
        if (!detail.data[key]) { loadBreakdown(key); return; }
      }
      render();
      return;
    }
    if (field === 'account') { setAccount(event.target.value); save(); loadReport(false); return; }
    if (field === 'preset') {
      rangeState().preset = event.target.value;
      if (rangeState().preset === 'custom') {
        const now = currentRange();
        rangeState().since = rangeState().since || now.since;
        rangeState().until = rangeState().until || now.until;
        save();
        render();
        return;
      }
      save();
      loadReport(false);
      return;
    }
    // 여기서 다시 그리면 글자마다 커서를 잃는다. 값만 담아 두고 찾을 때 읽는다.
    if (field === 'cross-text') { crossText = event.target.value; return; }
    if (field === 'since' || field === 'until') {
      rangeState()[field] = event.target.value;
      perfPullDate(rangeState(), field);   // 뒤집히면 다른 쪽을 끌어온다
      save();
      render();                            // 따라 옮긴 날짜를 칸에도 보여 준다
      if (rangeState().since && rangeState().until) loadReport(false);
    }
  });

  mediaPerformance.addEventListener('click', (event) => {
    const costBtn = event.target.closest('[data-cost]');
    if (costBtn && costBtn.tagName === 'BUTTON') {
      const what = costBtn.dataset.cost;
      if (what === 'open') {
        costOpen = !costOpen;
        if (costOpen && costRows === null && costStatus !== 'loading') costLoad();
        else render();
        return;
      }
      if (what === 'add') { costRows = (costRows || []).concat(costBlank()); render(); return; }
      if (what === 'drop') {
        const at = Number(costBtn.dataset.at);
        costRows = (costRows || []).filter((one, i) => i !== at);
        render();
        return;
      }
      if (what === 'save') { costSave(); return; }
      return;
    }
    const basis = event.target.closest('[data-perf="window"]');
    if (basis) {
      const key = basis.dataset.window || '';
      if (key === state.attribution) return;
      state.attribution = key;
      save();
      // 칸만 숨기는 게 아니다. 서버가 그 어트리뷰션 칸을 읽어 구매 · 매출을 다시 세므로
      // 반드시 다시 받아야 한다.
      detail = noDetail();
      loadReport(false);
      return;
    }
    const tab = event.target.closest('[data-perf="source"]');
    if (tab) {
      if (tab.dataset.source === state.source) return;
      state.source = tab.dataset.source;
      // 매체마다 주는 어트리뷰션이 달라 (구글 · GFA 는 아예 없다) 못 쓰는 것은 떨군다
      if (!(source().windows || []).some(([key]) => key === state.attribution)) state.attribution = '';
      save();
      accounts = [];
      report = null;
      opened = [];
      detail = noDetail();
      listNote = '';
      query = '';
      picked = [];
      // 전매체 탭은 계정을 고르지 않는다. 찾기를 누를 때 매체별로 알아서 부른다.
      if (isAll()) render();
      else loadAccounts();
      return;
    }
    const fileGo = event.target.closest('[data-perf="cross-file"]');
    if (fileGo) { salesDownload(fileGo.dataset.kind); return; }
    if (event.target.closest('[data-perf="cross-sales"]')) { salesDownload(); return; }
    if (event.target.closest('[data-perf="cross-excel"]')) {
      const period = currentRange();
      perfDownload(`전매체검색_${crossFor}_${period.since}_${period.until}.csv`, crossTable());
      return;
    }
    if (event.target.closest('[data-perf="cross-go"]')) { crossSearch(); return; }
    const crossBasis = event.target.closest('[data-perf="cross-window"]');
    if (crossBasis) {
      const key = crossBasis.dataset.window || '';
      if (key === state.crossWindow) return;
      state.crossWindow = key;
      save();
      // 이미 찾아 둔 것이 있으면 새 기준으로 다시 받는다 (단계별 값도 기준이 바뀌었으니 버린다)
      if (!crossFor) { render(); return; }
      if (!crossText.trim()) crossText = crossFor;
      phaseData = {};
      phaseFor = '';
      crossSearch(false);
      return;
    }
    if (event.target.closest('[data-perf="cross-reload"]')) { crossSearch(true); return; }
    if (event.target.closest('[data-cross="wait-close"]')) { crossWaitOff = true; render(); return; }
    if (event.target.closest('[data-perf="wait-close"]')) { loadWaitOff = true; render(); return; }
    const mixBtn = event.target.closest('[data-cross="mix"]');
    if (mixBtn) {
      const one = productPick(mixBtn.dataset.product);   // 대소문자를 가리지 않고 집는다
      // 단계가 없으면 담을 줄이 없다 (조회 기간은 파일에 넣지 않는다)
      if (one && one.phases.length) jsonDownload(productName(one), productPayload(one));
      return;
    }

    // 세 단계의 날짜와 받아 둔 값을 한 번에 지운다
    if (event.target.closest('[data-cross="phase-clear"]')) {
      PHASES.forEach((name) => { phaseSpan[name] = { since: '', until: '' }; });
      phaseData = {};
      phaseFor = '';
      savePhases();
      render();
      return;
    }

    const crossToggle = event.target.closest('[data-cross="toggle"]');
    if (crossToggle) {
      const key = crossToggle.dataset.source;
      crossOpen = crossOpen.indexOf(key) >= 0 ? crossOpen.filter((one) => one !== key) : crossOpen.concat(key);
      render();
      return;
    }
    const more = event.target.closest('[data-perf="detail"]');
    if (more) {
      // 한 번에 하나만 연다. 다른 줄을 열면 앞서 받아 둔 상세는 버린다.
      const keep = { metric: detail.metric, table: detail.table };
      const wanted = { campaign: more.dataset.campaign, adset: more.dataset.adset || '' };
      const same = detail.campaign === wanted.campaign && detail.adset === wanted.adset;
      detail = same ? { ...noDetail(), ...keep } : { ...noDetail(), ...keep, ...wanted };
      render();
      return;
    }
    const metricChip = event.target.closest('[data-perf="metric"]');
    if (metricChip) { detail.metric = metricChip.dataset.metric; render(); return; }
    if (event.target.closest('[data-perf="clear"]')) { query = ''; caret = 0; render(); return; }
    const chip = event.target.closest('[data-perf="objective"]');
    if (chip) {
      const key = chip.dataset.objective;
      picked = picked.indexOf(key) >= 0 ? picked.filter((entry) => entry !== key) : picked.concat(key);
      render();
      return;
    }
    if (event.target.closest('[data-perf="reload"]')) { loadReport(true); return; }
    if (event.target.closest('[data-perf="excel"]')) {
      const period = currentRange();
      perfDownload(`매체별성과_${source().name}_${period.since}_${period.until}.csv`, copyText());
      return;
    }
    if (event.target.closest('[data-perf="copy"]')) {
      const text = copyText();
      if (window.navigator.clipboard?.writeText) window.navigator.clipboard.writeText(text).catch(() => {});
      else window.prompt('복사하세요', text);
      const button = event.target.closest('[data-perf="copy"]');
      button.classList.add('is-copied');
      window.setTimeout(() => button.classList.remove('is-copied'), 1200);
      return;
    }
    const row = event.target.closest('[data-campaign]');
    if (!row) return;
    const id = row.dataset.campaign;
    opened = opened.indexOf(id) >= 0 ? opened.filter((entry) => entry !== id) : opened.concat(id);
    render();
  });

  // 엑셀 · 시트에 그대로 붙일 수 있게 탭으로 나눈다
  const copyText = () => {
    const split = Boolean(source().splitResults);
    const head = ['캠페인', '광고그룹', '목적', '예산', '광고비', '노출', source().clicks, 'CTR', 'CPC', 'CPM']
      .concat(split ? ['구매', '장바구니', 'CVR(구매)', 'CPS', 'CPB', '구매매출'] : ['결과', 'CVR(구매)', 'CPA', '구매전환값'])
      .concat(['ROAS', '빈도']);
    const line = (campaign, adset) => {
      const row = adset || campaign;
      const cpa = isTraffic(row) ? '' : ratio(row.spend, row.results);
      return [
        campaign.name, adset ? adset.name : '', OBJECTIVES[campaign.objective] || campaign.objective || '',
        row.budget || '', Math.round(row.spend), row.impressions, row.linkClicks,
        ratio(row.linkClicks, row.impressions) === null ? '' : percent(ratio(row.linkClicks, row.impressions)),
        ratio(row.spend, row.linkClicks) === null ? '' : Math.round(ratio(row.spend, row.linkClicks)),
        ratio(row.spend * 1000, row.impressions) === null ? '' : Math.round(ratio(row.spend * 1000, row.impressions)),
      ].concat(split
        ? [row.purchase, row.addToCart,
          cvrOf(row) === null ? '' : percent(cvrOf(row)),
          ratio(row.spend, row.purchase) === null ? '' : Math.round(ratio(row.spend, row.purchase)),
          ratio(row.spend, row.addToCart) === null ? '' : Math.round(ratio(row.spend, row.addToCart))]
        : [row.results, cvrOf(row) === null ? '' : percent(cvrOf(row)),
          cpa === null || cpa === '' ? '' : Math.round(cpa)])
        .concat([Math.round(row.revenue || 0),
          ratio(row.revenue, row.spend) === null ? '' : perfRoas(ratio(row.revenue, row.spend)),
          perfFreqOf(row) === null ? '' : perfFreq(perfFreqOf(row))])
        .join('\t');
    };
    const lines = [head.join('\t')];
    report.campaigns.filter((row) => row.active).forEach((campaign) => {
      lines.push(line(campaign, null));
      report.adsets.filter((adset) => adset.active && adset.campaignId === campaign.id)
        .forEach((adset) => lines.push(line(campaign, adset)));
    });
    return lines.join('\n');
  };

  // 화면을 처음 열 때 한 번만 부른다 (메뉴에 들어오지 않으면 메타를 부르지 않는다)
  const openOnce = () => {
    if (loadedOnce || mediaPerformance.hidden) return;
    loadedOnce = true;
    // 전매체 탭을 보던 사람은 계정을 부를 일이 없다 (찾기를 누를 때 매체별로 부른다)
    if (!isAll()) loadAccounts();
  };
  new MutationObserver(openOnce).observe(mediaPerformance, { attributes: true, attributeFilter: ['hidden'] });
  render();
  openOnce();
}

// ── 소재별 결과 ────────────────────────────────────────────────────
// 캠페인 · 광고그룹을 고르면 그 안의 소재를 미리보기와 함께 광고비 순으로 보여 준다.
const creativePerformance = document.querySelector('#creative-performance');
if (creativePerformance) {
  const STORAGE_KEY = 'minix-creative-performance-v1';

  /* prod — 체크해 둔 제품. 빈 목록이면 전 제품이다.
     매체별 성과 · 전매체 검색이 쓰는 CROSS_PRODUCTS 표를 그대로 쓴다 —
     세 화면이 같은 낱말로 걸러야 숫자를 견줄 수 있다. */
  const defaults = { source: 'meta', accounts: {}, campaign: '', adset: '', preset: '7d',
    since: '', until: '', prod: [] };
  let state = { ...defaults };
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) || 'null');
    if (saved && typeof saved === 'object') state = { ...defaults, ...saved, accounts: { ...(saved.accounts || {}) } };
  } catch { /* 저장값이 깨졌으면 기본값으로 시작한다 */ }
  // '전매체' 는 매체가 아니라 모아 보는 자리다. PERF_SOURCES 에 넣지 않는다
  // (넣으면 매체별 성과가 allReport 같은 없는 요청을 부르게 된다).
  const ALL = 'all';
  const ALL_SOURCE = {
    name: '전매체', clicks: '클릭', fallback: [], properties: [], token: '',
    breakdowns: [], windows: [], skip: [], skipLabel: '', splitResults: false,
    note: '네 매체의 소재를 한 자리에서 봅니다. 계정은 각 매체 탭에서 고른 것을 씁니다.',
    adWait: 40,
    adWaitNote: '메타 · 구글 · 카카오 · 네이버를 함께 물어봅니다. 받는 대로 붙여 그리므로 '
      + '먼저 온 매체부터 보입니다. 카카오가 가장 오래 걸립니다.',
  };
  const isAll = () => state.source === ALL;
  if (!PERF_SOURCES[state.source] && state.source !== ALL) state.source = 'meta';
  const save = () => localStorage.setItem(STORAGE_KEY, JSON.stringify(state));

  const source = () => PERF_SOURCES[state.source] || ALL_SOURCE;
  // 전매체에서는 줄마다 그 줄의 매체를 본다 (구매·장바구니를 가르는 매체가 섞여 있다)
  const srcOf = (row) => PERF_SOURCES[(row && row.media) || state.source] || source();
  /* 맞춤전환(맞춤 이벤트) 를 줄 수 있는 매체. 지금은 메타뿐이다 —
     구글애즈는 보고서가 전환 카테고리를 구매 · 장바구니 · 리드로만 갈라 주어
     Code.gs 에서 custom 을 0 으로 두고 있다 (adsMetrics_). 구글이 열리면 여기에 더한다.
     칸을 늘 보이게 두면 카카오 · 네이버 탭에서 '—' 만 늘어서니, 줄 수 있는 매체와
     여러 매체를 같이 보는 전매체에서만 보인다. */
  const CUSTOM_MEDIA = ['meta'];
  const showCustom = () => isAll() || CUSTOM_MEDIA.indexOf(state.source) >= 0;
  /* 맞춤전환은 **광고세트가 맞춤 이벤트로 최적화하는 소재**(slot 'custom' — Code.gs metaPick_)만 센다.
     메타는 목표와 상관없이 그 광고 뒤에 일어난 커스텀 이벤트를 다 붙여 준다 (구매 목표 광고를 보고
     들어와 알람 신청을 해도 잡힌다). 그대로 두면 커스텀 이벤트로 안 돌린 광고에도 맞춤전환이 떠서,
     '총결과에 이미 들어 있다' 는 안내도 틀렸다. */
  const customOf = (row) => (row && row.slot === 'custom' ? Number(row.custom || 0) : 0);
  const account = () => state.accounts[state.source] || '';
  const setAccount = (id) => { state.accounts[state.source] = id; };

  let accounts = [];
  let report = null;      // 캠페인 · 광고그룹 고르개를 채우는 데 쓴다
  let creatives = [];
  let currency = 'KRW';
  let status = 'idle';    // idle · loading · ready · error
  let error = '';
  let query = '';
  let kind = '';        // '' 전체 · image · video
  let picked = [];      // 고른 목적 (여럿이면 OR)
  let groupQuery = '';  // 광고그룹 이름으로 검색
  let groupBracket = false;  // 광고그룹 검색은 이름 전체로 본다 (협력광고는 대괄호를 안 쓴다)
  let deepFor = '';          // '모든 계정에서 찾기' 로 찾은 말 (비면 보통 불러오기)
  let mix = {};         // 전매체 — 매체 → { status, error, count, account }
  let onlyMedia = '';   // 전매체에서 한 매체만 보기
  // 불러오기 차례. 매체 탭을 바꾸면 앞 탭의 답이 늦게 도착하는데, 그것이 새 화면에 섞이면
  // 소재가 겹쳐 보인다 (메타 탭에서 전매체로 옮겼을 때 메타 15장이 두 번 들어갔다).
  // 그래서 시작할 때 번호를 올리고, 답이 오면 그 번호가 아직 최신인지 본다.
  let epoch = 0;
  const nextEpoch = () => { epoch += 1; return epoch; };

  // 정렬 차례. [값, 이름, 뽑는 함수, 큰 것이 먼저인가]
  const SORTS = [
    ['spend', '광고비 높은 순', (row) => row.spend, true],
    ['impressions', '노출 높은 순', (row) => row.impressions, true],
    ['roas', 'ROAS 높은 순', (row) => perfRatio(row.revenue, row.spend), true],
    // 광고비 0 인 줄은 CPS · CPC 를 '0원' 으로 셀 수 있다 (지난 기간 전환이 남은 소재).
    // 그대로 두면 돈을 한 푼도 안 쓴 소재가 '가장 싼 소재' 로 맨 앞에 선다.
    // 값이 없는 것으로 보아 뒤로 보낸다.
    ['cps', 'CPS 낮은 순', (row) => (row.spend > 0 ? perfRatio(row.spend, row.purchase) : null), false],
    ['cpc', 'CPC 낮은 순', (row) => (row.spend > 0 ? perfRatio(row.spend, row.linkClicks) : null), false],
    ['ctr', 'CTR 높은 순', (row) => perfRatio(row.linkClicks, row.impressions), true],
  ];
  let sortBy = 'spend';
  try { sortBy = window.localStorage.getItem('minix-creative-sort') || 'spend'; } catch (ignore) { sortBy = 'spend'; }
  if (!SORTS.some(([key]) => key === sortBy)) sortBy = 'spend';
  let caret = null;
  let caretAt = 'search';   // 커서를 돌려놓을 검색창 (소재 이름 · 광고그룹)
  let fetchedAt = '';

  /* 소재 하나의 상세 보기 (게재지면 · 연령 …). 매체별 성과의 상세와 같은 짜임새다 —
     쪼갤 것을 고르고, 볼 지표를 고르고, 그림 또는 표로 본다.
     **메타만 연다.** 다른 매체는 소재 단위로 쪼개 주지 않아 물어 봐야 빈 답이 온다. */
  /* 고른 쪼개기는 **브라우저에 기억해 둔다.** 그래야 화면을 열자마자 미리 받아 둘 수
     있다 (아래 warmAds). 안 기억하면 늘 빈 채로 시작해, 첫 체크 한 번은 꼬박 기다린다. */
  const adPicked = () => {
    try {
      const kept = JSON.parse(window.localStorage.getItem('minix-creative-breakdown') || '[]');
      if (!Array.isArray(kept)) return [];
      return kept.filter((one) => Object.prototype.hasOwnProperty.call(PERF_BREAKDOWNS, one));
    } catch (ignore) { return []; }
  };
  const noAdDetail = () => ({ id: '', picked: adPicked(), data: {}, status: {}, error: {},
    metric: 'linkClicks', table: false });
  let adDetail = noAdDetail();
  const canDetail = (row) => String(row.media || state.source) === 'meta';
  let notice = '';       // 매체가 알려 준 사정 (미리보기를 못 받은 이유 등)
  let loadStart = 0;     // 소재를 부르기 시작한 시각
  let loadTick = null;   // 흐른 시간을 고쳐 쓰는 타이머
  let loadWaitOff = false;
  let cached = false;
  let loadedOnce = false;

  const money = (value) => perfMoney(currency)(value);
  const blank = (value, format) => (value === null ? '<span class="tool-blank">—</span>' : format(value));
  const currentRange = () => perfRange(state.preset) || {
    since: state.since || perfYmd(perfDaysAgo(7)),
    until: state.until || perfYmd(perfDaysAgo(1)),
  };

  const campaignsOf = () => (report ? report.campaigns.filter((row) => row.spend > 0 || row.active) : []);
  const adsetsOf = () => {
    if (!report) return [];
    return report.adsets.filter((row) => (!state.campaign || row.campaignId === state.campaign)
      && (row.spend > 0 || row.active));
  };

  // 소재 유형 — 메타는 동영상 id 가 있으면 동영상, 구글은 광고 유형에 VIDEO 가 들어 있으면 동영상.
  const kindOf = (row) => {
    if (row.video) return 'video';
    if (/VIDEO/.test(String(row.objective || ''))) return 'video';
    return 'image';
  };
  const KINDS = [['image', '이미지'], ['video', '동영상']];

  // 소재에는 목적이 안 실려 오는 매체가 있다 (메타는 빈 값). 그 소재가 속한 캠페인의
  // 목적을 보고서에서 찾아 쓴다. 매체별 성과 화면과 같은 기준이 된다.
  const objectiveOf = (row) => {
    if (row.objective) return PERF_OBJECTIVES[row.objective] || row.objective;
    const owner = (report ? report.campaigns : []).find((one) => one.id === row.campaignId);
    const code = owner ? owner.objective : '';
    return code ? (PERF_OBJECTIVES[code] || code) : '';
  };

  // 고를 수 있는 목적 (불러온 소재에서 뽑는다). 종류가 하나뿐이면 버튼을 두지 않는다.
  const objectives = () => {
    const seen = [];
    creatives.forEach((row) => {
      const name = objectiveOf(row);
      if (name && seen.indexOf(name) < 0) seen.push(name);
    });
    return seen.sort();
  };

  const shown = () => {
    // 한 줄마다 다시 펴지 않게 찾을 말을 미리 만들어 둔다
    const words = crossProdWords(state.prod);
    /* 검색어는 **쉼표로 여러 개** — 하나라도 들어 있으면 보여 준다 (매체별 성과 전매체와 같은 규칙).
       같은 행사를 매체마다 한글 · 영문으로 다르게 적어 둔 것을 한 번에 보려는 것이다. */
    const split = (text) => String(text || '').split(',').map((one) => one.trim().toLowerCase()).filter(Boolean);
    const nameWords = split(query);
    const groupWords = split(groupQuery);
    const rows = creatives.filter((row) => {
      if (onlyMedia && row.media !== onlyMedia) return false;
      if (!crossProdHit(row.media || state.source, row, words)) return false;
      if (kind && kindOf(row) !== kind) return false;
      if (picked.length && picked.indexOf(objectiveOf(row)) < 0) return false;
      // 소재 이름에는 대괄호가 없다 (6108_20260827_flender-mini_price-66_image_ljm).
      // 그래서 대괄호 조건은 광고그룹 이름에만 쓴다.
      // 모든 계정에서 찾은 줄은 이미 그 말로 골라 온 것이다 (브랜드검색은 소재 이름으로도 걸려 다시 거르지 않는다)
      const deepNow = deepFor && groupQuery.trim() === deepFor;
      if (!deepNow && groupWords.length
        && !groupWords.some((one) => perfNameHit(row.adsetName, one, groupBracket))) return false;
      return !nameWords.length || nameWords.some((one) => String(row.name).toLowerCase().indexOf(one) >= 0);
    });

    const [, , pick, big] = SORTS.find(([key]) => key === sortBy) || SORTS[0];
    // 값이 없는 줄(클릭 0 의 CPC, 구매 0 의 CPS …)은 늘 뒤로 보낸다.
    // 0 으로 치면 '가장 싼 소재' 로 맨 앞에 서서 표를 못 믿게 된다.
    return rows.slice().sort((a, b) => {
      const one = pick(a);
      const two = pick(b);
      const noOne = one === null || !Number.isFinite(one);
      const noTwo = two === null || !Number.isFinite(two);
      if (noOne && noTwo) return b.spend - a.spend;   // 둘 다 없으면 광고비 순
      if (noOne) return 1;
      if (noTwo) return -1;
      if (one === two) return b.spend - a.spend;
      return big ? two - one : one - two;
    });
  };

  // ── 화면 ────────────────────────────────────────────────────────
  const options = (rows, chosen, allLabel) => `<option value="">${allLabel}</option>`
    + rows.map((row) => `<option value="${perfEscape(row.id)}"${row.id === chosen ? ' selected' : ''}>`
      + `${perfEscape(row.name)}${row.spend ? ` (${money(row.spend)})` : ''}</option>`).join('');

  const controls = () => {
    const range = currentRange();
    const custom = state.preset === 'custom';
    // 전매체를 맨 앞에 둔다 — 네 매체를 한눈에 보는 자리라 여기서 시작하는 일이 많다
    return `<div class="perf-tabs">
      <button type="button" class="perf-tab${isAll() ? ' is-on' : ''}"
        data-creative="source" data-source="${ALL}">전매체</button>
      ${Object.keys(PERF_SOURCES).map((key) => `<button type="button" class="perf-tab${state.source === key ? ' is-on' : ''}"
        data-creative="source" data-source="${key}">${PERF_SOURCES[key].name}</button>`).join('')}
    </div>
    <div class="tool-card perf-controls">
      <div class="perf-fields">
        ${isAll() ? '' : `<label class="perf-account">광고 계정
          <select data-creative="account"${accounts.length ? '' : ' disabled'}>
            ${accounts.length
    ? accounts.map((item) => `<option value="${perfEscape(item.id)}"${item.id === account() ? ' selected' : ''}>`
      + `${perfEscape(item.name)} (${perfEscape(item.accountId)})</option>`).join('')
    : '<option>계정을 불러오는 중…</option>'}
          </select>
        </label>`}
        <label>기간
          <select data-creative="preset">${PERF_PRESETS.map(([key, name]) => `<option value="${key}"${state.preset === key ? ' selected' : ''}>${name}</option>`).join('')}</select>
        </label>
        ${custom ? `<label>시작<input type="date" data-creative="since" value="${perfEscape(range.since)}" max="${perfEscape(range.until)}"></label>
        <label>종료<input type="date" data-creative="until" value="${perfEscape(range.until)}" min="${perfEscape(range.since)}"></label>` : ''}
        <button type="button" class="tool-add" data-creative="reload"${status === 'loading' ? ' disabled' : ''}>
          <i data-lucide="refresh-cw"></i>${status === 'loading' ? '불러오는 중…' : '새로고침'}</button>
      </div>
      ${isAll() ? '' : `<div class="perf-fields perf-scope">
        <label class="perf-account">캠페인
          <select data-creative="campaign"${report ? '' : ' disabled'}>${options(campaignsOf(), state.campaign, '전체 캠페인')}</select>
        </label>
        <label class="perf-account">광고그룹
          <select data-creative="adset"${report ? '' : ' disabled'}>${options(adsetsOf(), state.adset, '전체 광고그룹')}</select>
        </label>
      </div>`}
      <p class="perf-note">
        <b>${perfEscape(range.since)} ~ ${perfEscape(range.until)}</b>
        ${fetchedAt ? ` · 갱신 ${new Date(fetchedAt).toLocaleString('ko-KR')}${cached ? ' (담아 둔 값)' : ''}` : ''}
        ${isAll() ? ` · ${perfEscape(ALL_SOURCE.note)}` : ''}
        ${PERF_NET_SOURCES.indexOf(state.source) >= 0 || isAll() ? `<em class="perf-net">${PERF_NET_TEXT}</em>` : ''}
      </p>
      ${isAll() ? mixLine() : ''}
    </div>`;
  };

  // 전매체 — 매체마다 어떻게 됐는지 한 줄로 알려 준다 (하나가 실패해도 나머지는 보인다)
  const mixLine = () => {
    const keys = Object.keys(PERF_SOURCES);
    if (!keys.some((key) => mix[key])) return '';
    /* 매체는 하나씩 차례로 불러와 결과가 시간차를 두고 붙는다. 먼저 온 매체만 보고
       '안 나온다' 로 오해하기 쉬워, 아직 오는 매체가 있으면 기다려 달라고 크게 적는다. */
    const waiting = keys.filter((key) => (mix[key] || {}).status === 'loading');
    const done = keys.length - waiting.length;
    const wait = waiting.length ? `<p class="perf-warn perf-mix-wait">아직 불러오는 중입니다 —
      매체를 하나씩 차례로 가져와 결과가 시간차를 두고 붙습니다. <b>다 나올 때까지 기다려 주세요</b>
      (${done}/${keys.length} 완료 · 남은 매체: ${waiting.map((key) => PERF_SOURCES[key].name).join(', ')})</p>` : '';
    return wait + `<p class="perf-note perf-mix">${keys.map((key) => {
    const one = mix[key] || {};
    const name = PERF_SOURCES[key].name;
    if (one.status === 'loading') return `<span class="perf-mix-one is-wait">${name} 불러오는 중…</span>`;
    if (one.status === 'error') {
      return `<span class="perf-mix-one is-bad" title="${perfEscape(one.error || '')}">${name} 못 받음</span>`;
    }
    if (one.status === 'ready') {
      return `<span class="perf-mix-one">${name} ${perfCount(one.count)}개${
        one.account ? ` · ${perfEscape(one.account)}` : ''}</span>`;
    }
    return '';
  }).join('')}</p>`;
  };

  const metricRow = (label, value) => `<div><small>${label}</small><b>${value}</b></div>`;

  // ── 소재 하나의 상세 ────────────────────────────────────────
  // 한 번에 지표 하나만 그린다 (축이 다른 둘을 한 그림에 겹치지 않는다)
  const adMetricName = () => (adDetail.metric === 'linkClicks' ? source().clicks
    : (PERF_METRICS.find(([key]) => key === adDetail.metric) || ['', ''])[1]);
  const adMetricOf = (row) => Number(row[adDetail.metric] || 0);
  const adMetricText = (value) => (adDetail.metric === 'spend' || adDetail.metric === 'revenue'
    ? money(value) : perfCount(value));
  // 연령대는 광고비 순이 아니라 나이 순으로 봐야 읽힌다
  const adOrder = (key, rows) => (key === 'age' || key === 'ageGender'
    ? rows.slice().sort((a, b) => String(a.name).localeCompare(String(b.name)))
    : rows);

  const adChart = (key, rows) => {
    const title = `${PERF_BREAKDOWNS[key]}별 ${adMetricName()}`;
    if (key === 'ageGender') {
      const names = [];
      rows.forEach((row) => { const one = perfLabel(row.series); if (names.indexOf(one) < 0) names.push(one); });
      names.sort((a, b) => a.localeCompare(b));
      const groups = [];
      rows.forEach((row) => {
        let group = groups.find((one) => one.name === perfLabel(row.name));
        if (!group) { group = { name: perfLabel(row.name), values: {}, total: 0 }; groups.push(group); }
        const value = adMetricOf(row);
        group.values[perfLabel(row.series)] = (group.values[perfLabel(row.series)] || 0) + value;
        group.total += value;
      });
      return vizLegend(names)
        + vizStacks(groups.filter((group) => group.total > 0), names, adMetricText, title);
    }
    const parts = rows.map((row) => ({ name: perfLabel(row.name), value: adMetricOf(row) }))
      .filter((row) => row.value > 0);
    if (!parts.length) return '';
    if (key === 'gender') {
      const fixed = parts.slice().sort((a, b) => a.name.localeCompare(b.name));
      return vizLegend(fixed.map((part) => part.name)) + vizShare(fixed, adMetricText, title);
    }
    if (key === 'age') return vizColumns(parts, adMetricText, title);
    return vizBars(parts, adMetricText, title);
  };

  const adCell = (row, mk) => (mk === 'spend' || mk === 'revenue'
    ? money(row[mk] || 0) : perfCount(row[mk] || 0));

  const adTable = (key, rows) => `<div class="tool-table-wrap"><table class="tool-table perf-table perf-sub">
    <thead><tr><th>${PERF_BREAKDOWNS[key]}</th>${PERF_METRICS.map(([mk, name]) =>
    `<th class="perf-num">${mk === 'linkClicks' ? perfEscape(source().clicks) : name}</th>`).join('')}</tr></thead>
    <tbody>${rows.map((row) => `<tr>
      <td class="perf-name"><span>${perfEscape(perfLabel(row.name))}${row.series
    ? ` · ${perfEscape(perfLabel(row.series))}` : ''}</span></td>
      ${PERF_METRICS.map(([mk]) => `<td class="perf-num">${adCell(row, mk)}</td>`).join('')}
    </tr>`).join('')}</tbody>
  </table></div>`;

  const adBreakCard = (key) => {
    if (adDetail.status[key] === 'loading') return `<p class="perf-detail-note">${PERF_BREAKDOWNS[key]} 불러오는 중…</p>`;
    if (adDetail.status[key] === 'error') {
      return `<p class="perf-detail-note is-error">${PERF_BREAKDOWNS[key]} — ${perfEscape(adDetail.error[key] || '')}</p>`;
    }
    const rows = adOrder(key, adDetail.data[key] || []);
    if (!rows.length) return `<p class="perf-detail-note">${PERF_BREAKDOWNS[key]} — 나온 값이 없습니다.</p>`;
    return `<div class="viz-card">
      <h4>${PERF_BREAKDOWNS[key]}<small>${perfEscape(adMetricName())}</small></h4>
      ${adDetail.table ? adTable(key, rows) : adChart(key, rows)}
    </div>`;
  };

  /* 동영상 재생 유지. 25 · 50 · 75 · 100% 지점까지 본 수를 그대로 그린다 —
     평균 재생시간 하나로는 어디서 떨어져 나가는지 알 수 없다.
     이 값은 소재를 받을 때 함께 와서 따로 물어보지 않는다. */
  const PLAYS = [['p25', '25%'], ['p50', '50%'], ['p75', '75%'], ['p100', '100%']];
  const playsCard = (row) => {
    if (!row.plays && !row.watch) return '';
    const parts = row.plays
      ? PLAYS.map(([key, name]) => ({ name: name, value: Number(row.plays[key]) || 0 }))
        .filter((one) => one.value > 0)
      : [];
    return `<div class="viz-card">
      <h4>동영상 재생 유지<small>평균 ${row.watch ? perfEscape(secs(row.watch)) : '—'}</small></h4>
      ${parts.length ? vizColumns(parts, perfCount, '재생 지점별 도달 수')
    : '<p class="perf-detail-note">지점별 재생 수가 오지 않았습니다 (이미지 소재이거나 아직 집계 전입니다).</p>'}
    </div>`;
  };

  const adPanel = (row) => {
    const keys = srcOf(row).breakdowns || [];
    return `<div class="creative-detail">
      <div class="perf-detail-picks">
        ${keys.map((key) => `<label class="perf-check"><input type="checkbox" data-creative="ad-breakdown"
    data-breakdown="${key}"${adDetail.picked.indexOf(key) >= 0 ? ' checked' : ''}>${PERF_BREAKDOWNS[key]}</label>`).join('')}
        <small>${perfEscape(row.name)} 안을 쪼개서 봅니다.</small>
      </div>
      ${adDetail.picked.length ? `<div class="perf-detail-picks">
        <span class="perf-chips">${PERF_METRICS.map(([key, name]) => `<button type="button"
    class="perf-chip${adDetail.metric === key ? ' is-on' : ''}" data-creative="ad-metric"
    data-metric="${key}">${key === 'linkClicks' ? perfEscape(source().clicks) : name}</button>`).join('')}</span>
        <label class="perf-check"><input type="checkbox" data-creative="ad-table"${adDetail.table ? ' checked' : ''}>표로 보기</label>
      </div>` : ''}
      ${adDetail.picked.map((key) => adBreakCard(key)).join('')}
      ${playsCard(row)}
    </div>`;
  };

  // 동영상 평균 재생시간. 초로 온다 (이미지 소재는 아예 안 온다)
  const secs = (value) => `${(Number(value) || 0).toFixed(1)}초`;

  const card = (row) => {
    const ctr = perfRatio(row.linkClicks, row.impressions);
    const cpc = perfRatio(row.spend, row.linkClicks);
    const cpm = perfRatio(row.spend * 1000, row.impressions);
    const cpa = perfRatio(row.spend, row.results);
    const roas = perfRatio(row.revenue, row.spend);
    // CVR 은 매체별 성과와 같이 **구매 기준**이다 (구매 ÷ 클릭)
    const cvr = perfRatio(row.purchase, row.linkClicks);
    // GFA 는 구매 · 장바구니를 갈라 본다 (합치면 장바구니가 구매를 덮는다)
    const split = Boolean(srcOf(row).splitResults);
    return `<article class="creative-card">
      <div class="creative-shot">
        ${row.thumbnail
    ? `<a href="${perfEscape(row.thumbnail)}" target="_blank" rel="noopener" title="원본 크게 보기"><img
        src="${perfEscape(row.thumbnail)}" alt="${perfEscape(row.name)}" loading="lazy" referrerpolicy="no-referrer"></a>`
    : '<span class="creative-none"><i data-lucide="image-off"></i>미리보기 없음</span>'}
        ${row.active ? '<span class="creative-live">게재중</span>' : ''}
        <span class="creative-kind">${kindOf(row) === 'video' ? '동영상' : '이미지'}</span>
      </div>
      <div class="creative-body">
        <h4>${perfEscape(row.name)}</h4>
        <p>${isAll() ? `<b class="creative-media">${perfEscape(srcOf(row).name)}</b> · ` : ''}${
  perfEscape(row.campaignName || '')}${row.adsetName ? ` · ${perfEscape(row.adsetName)}` : ''}</p>
        ${row.copy ? `<div class="creative-copy">
          <p>${row.media === 'naver' || state.source === 'naver' ? '<b class="creative-copy-tag">광고문구</b>' : ''}${perfEscape(row.copy)}</p>
          <button type="button" class="creative-copy-btn" data-creative="copy-text"
            data-text="${perfEscape(row.copy)}" title="문구 복사"><i data-lucide="copy"></i></button>
        </div>` : ''}
        <div class="creative-metrics">
          ${metricRow('광고비', money(row.spend))}
          ${split ? `${metricRow('구매', perfCount(row.purchase))}${metricRow('장바구니', perfCount(row.addToCart))}`
    : metricRow('결과', perfCount(row.results))}
          ${showCustom()
    ? metricRow('맞춤전환', customOf(row) ? perfCount(customOf(row)) : '<span class="tool-blank">—</span>') : ''}
          ${metricRow('노출', perfCount(row.impressions))}
          ${metricRow('빈도', blank(perfFreqOf(row), perfFreq))}
          ${metricRow(source().clicks, perfCount(row.linkClicks))}
          ${metricRow('CTR', blank(ctr, perfPercent))}
          ${metricRow('CPC', blank(cpc, money))}
          ${metricRow('CPM', blank(cpm, money))}
          ${metricRow('CVR', blank(cvr, perfPercent))}
          ${split
    ? `${metricRow('CPS', blank(perfRatio(row.spend, row.purchase), money))}${metricRow('CPB', blank(perfRatio(row.spend, row.addToCart), money))}`
    : metricRow('CPA', blank(cpa, money))}
          ${metricRow(split ? '구매매출' : '전환값', row.revenue ? money(row.revenue) : '<span class="tool-blank">—</span>')}
          ${metricRow('ROAS', blank(roas, perfRoas))}
          ${row.watch ? metricRow('평균재생', secs(row.watch)) : ''}
        </div>
        ${canDetail(row) ? `<button type="button"
    class="creative-detail-btn${adDetail.id === row.id ? ' is-on' : ''}"
    data-creative="detail" data-id="${perfEscape(row.id)}">상세</button>` : ''}
      </div>
    </article>`;
  };

  // 고른 캠페인 · 광고그룹의 합계. 검색으로 걸러 두면 걸러진 것만 더한다.
  const summary = () => {
    const rows = shown();
    const total = rows.reduce((sum, row) => ({
      spend: sum.spend + row.spend,
      impressions: sum.impressions + row.impressions,
      linkClicks: sum.linkClicks + row.linkClicks,
      results: sum.results + row.results,
      revenue: sum.revenue + (Number(row.revenue) || 0),
      purchase: sum.purchase + row.purchase,
      addToCart: sum.addToCart + row.addToCart,
      lead: sum.lead + row.lead,
      // 커스텀 이벤트는 메타만 준다 · 맞춤 이벤트 목표 소재만 센다 (customOf)
      custom: sum.custom + customOf(row),
    }), { spend: 0, impressions: 0, linkClicks: 0, results: 0, revenue: 0,
      purchase: 0, addToCart: 0, lead: 0, custom: 0 });

    const where = isAll() || !report ? ''
      : (state.adset
        ? (report.adsets.find((row) => row.id === state.adset) || {}).name
        : (state.campaign ? (report.campaigns.find((row) => row.id === state.campaign) || {}).name : ''));
    const scope = where || (isAll() ? '전매체' : '전체 캠페인');
    const card = (label, value, note) => `<div class="perf-stat"><small>${label}</small><strong>${value}</strong><em>${note}</em></div>`;

    return `${notice ? `<p class="perf-warn">${perfEscape(notice)}</p>` : ''}
      <p class="creative-scope">${perfEscape(scope)}
        <small>소재 ${perfCount(rows.length)}개${rows.length !== creatives.length
    ? ` (${[onlyMedia ? (PERF_SOURCES[onlyMedia] || {}).name : '',
      kind ? (kind === 'video' ? '동영상' : '이미지') : '', picked.length ? picked.join(' · ') : '',
      query ? '소재 검색' : '', groupQuery ? '광고그룹 검색' : ''].filter(Boolean).join(' · ')}만)`
    : ''}</small></p>
      <div class="perf-stats">
        ${card('총광고비', money(total.spend), `소재 ${perfCount(rows.length)}개`)}
        ${card('총결과', perfCount(total.results), `구매 ${perfCount(total.purchase)} · 장바구니 ${perfCount(total.addToCart)} · 리드 ${perfCount(total.lead)} · 결과는 목표 전환만 셉니다`)}
        ${showCustom() ? card('맞춤전환', perfCount(total.custom),
    '메타 맞춤 이벤트 · 총결과에 이미 들어 있습니다 (구매와는 별개)') : ''}
        ${card('CPC', blank(perfRatio(total.spend, total.linkClicks), money), `${source().clicks} ${perfCount(total.linkClicks)}회`)}
        ${card('CTR', blank(perfRatio(total.linkClicks, total.impressions), perfPercent), `${source().clicks} ÷ 노출`)}
        ${card('CPM', blank(perfRatio(total.spend * 1000, total.impressions), money), `노출 ${perfCount(total.impressions)}회`)}
        ${card('CVR', blank(perfRatio(total.purchase, total.linkClicks), perfPercent),
    `구매 ${perfCount(total.purchase)}건 ÷ ${source().clicks}`)}
        ${source().splitResults
    ? `${card('CPS', blank(perfRatio(total.spend, total.purchase), money), `구매 ${perfCount(total.purchase)}건`)}
       ${card('CPB', blank(perfRatio(total.spend, total.addToCart), money), `장바구니 ${perfCount(total.addToCart)}건`)}`
    : card('CPA', blank(perfRatio(total.spend, total.results), money), '광고비 ÷ 결과')}
        ${card('ROAS', blank(perfRatio(total.revenue, total.spend), perfRoas),
    `${source().splitResults ? '구매매출' : '구매전환값'} ${money(total.revenue)}`)}
      </div>`;
  };

  const list = () => {
    const rows = shown();
    return `${summary()}<div class="tool-card">
      <div class="tool-list-head">
        <h3>소재 <small>${perfEscape((SORTS.find(([key]) => key === sortBy) || SORTS[0])[1])} · ${perfCount(creatives.length)}개</small></h3>
        <div class="tool-list-actions">
          <!-- 소재를 보다가 다시 받고 싶을 때 위 필터까지 올라가지 않아도 되게 여기에도 둔다 -->
          <button type="button" class="tool-copy-all" data-creative="reload"${status === 'loading' ? ' disabled' : ''}>
            <i data-lucide="refresh-cw"></i>${status === 'loading' ? '받는 중…' : '새로고침'}</button>
          <button type="button" class="tool-copy-all" data-creative="copy"${rows.length ? '' : ' disabled'}>
            <i data-lucide="copy"></i>표 복사</button>
          <button type="button" class="tool-copy-all" data-creative="excel"${rows.length ? '' : ' disabled'}>
            <i data-lucide="sheet"></i>엑셀 받기</button>
        </div>
      </div>
      <div class="perf-filter">
        <div class="perf-search">
          <i data-lucide="search"></i>
          <input type="search" data-creative="search" value="${perfEscape(query)}" placeholder="소재 이름으로 검색 (쉼표로 여러 개)" autocomplete="off">
          ${query ? '<button type="button" class="perf-clear" data-creative="clear" aria-label="지우기">×</button>' : ''}
        </div>
        <div class="perf-search">
          <i data-lucide="layers"></i>
          <input type="search" data-creative="group" value="${perfEscape(groupQuery)}" placeholder="광고그룹 이름으로 검색 (쉼표로 여러 개)" autocomplete="off">
          ${groupQuery ? '<button type="button" class="perf-clear" data-creative="group-clear" aria-label="지우기">×</button>' : ''}
        </div>
        <label class="perf-check" title="[cj-260901]_none_cj 에서 대괄호 안의 cj-260901 만 봅니다">
          <input type="checkbox" data-creative="group-bracket"${groupBracket ? ' checked' : ''}>대괄호 안만</label>
        ${isAll() ? `<button type="button" class="tool-copy-all" data-creative="deep"${status === 'loading' ? ' disabled' : ''}
          title="매체마다 볼 수 있는 계정을 다 훑어 광고그룹 이름에 이 말이 든 소재를 가져옵니다 (협력광고 계정 포함)">
          <i data-lucide="search-check"></i>모든 계정에서 찾기</button>` : ''}
        ${isAll() && deepFor ? `<span class="perf-note">'${perfEscape(deepFor)}' — 모든 계정에서 찾은 결과입니다</span>` : ''}
        ${CROSS_PRODUCTS.map((one) => `<label class="perf-check"
          title="캠페인 이름에 '${perfEscape(one.words.join(' · '))}' 가 든 소재만 봅니다">
          <input type="checkbox" data-creative="prod" data-prod="${perfEscape(one.id)}"${state.prod
    .indexOf(one.id) >= 0 ? ' checked' : ''}>${perfEscape(one.name)}</label>`).join('')}
        ${isAll() ? `<div class="perf-chips">
          ${Object.keys(PERF_SOURCES).map((key) => {
    const many = creatives.filter((row) => row.media === key).length;
    if (!many) return '';
    return `<button type="button" class="perf-chip${onlyMedia === key ? ' is-on' : ''}"
      data-creative="media" data-media="${key}">${PERF_SOURCES[key].name} ${perfCount(many)}</button>`;
  }).join('')}
        </div>` : ''}
        <div class="perf-chips">
          ${KINDS.map(([key, name]) => {
    const many = creatives.filter((row) => kindOf(row) === key).length;
    if (!many) return '';
    return `<button type="button" class="perf-chip${kind === key ? ' is-on' : ''}"
      data-creative="kind" data-kind="${key}">${name} ${perfCount(many)}</button>`;
  }).join('')}
        </div>
        ${objectives().length > 1 ? `<div class="perf-chips">
          ${objectives().map((name) => `<button type="button" class="perf-chip${picked.indexOf(name) >= 0 ? ' is-on' : ''}"
            data-creative="objective" data-objective="${perfEscape(name)}">${perfEscape(name)}</button>`).join('')}
        </div>` : ''}
        ${rows.length !== creatives.length ? `<span class="perf-count">${perfCount(rows.length)} / ${perfCount(creatives.length)}</span>` : ''}
        <label class="perf-sort">정렬
          <select data-creative="sort">${SORTS.map(([key, name]) => `<option value="${key}"${key === sortBy ? ' selected' : ''}>${name}</option>`).join('')}</select>
        </label>
      </div>
      ${rows.length
    ? `<div class="creative-grid">${rows.map((row) => card(row)
    + (adDetail.id === row.id ? adPanel(row) : '')).join('')}</div>`
    : `<p class="tool-empty">${query ? '찾는 소재가 없습니다.' : '이 기간에 집행된 소재가 없습니다.'}</p>`}
    </div>`;
  };

  // 매체별 성과와 같은 알림. 카카오는 여기가 40초로 가장 길다.
  const loadWait = () => `<div class="perf-wait-back" data-creative="wait-close"></div>
      <div class="perf-wait" role="status" aria-live="polite">
        <div class="perf-wait-head">
          <i data-lucide="loader-circle"></i>
          <span><b>${perfEscape(source().name)} 소재를 불러오는 중</b>
            <small>잠시 기다려 주세요</small></span>
        </div>
        <p class="perf-wait-note">${perfEscape(source().adWaitNote || '')}</p>
        <p class="perf-wait-note">한 번 받아 두면 <b>5분 동안</b>은 곧바로 열립니다.</p>
        <p class="perf-wait-slow" data-creative-slow hidden></p>
        <button type="button" class="perf-wait-hide" data-creative="wait-close">닫고 기다리기</button>
      </div>`;

  const loadTickOff = () => {
    if (!loadTick) return;
    window.clearInterval(loadTick);
    loadTick = null;
  };

  const loadTickOn = () => {
    if (loadTick) return;
    loadTick = window.setInterval(() => {
      if (status !== 'loading') { loadTickOff(); return; }
      const spent = (Date.now() - loadStart) / 1000;
      const slow = document.querySelector('[data-creative-slow]');
      if (slow) {
        const text = askState.tries > 1
          ? `구글이 응답을 흘려 다시 물어보는 중입니다 (${askState.tries}/${SHEET_TRIES}번째). 조금 더 걸립니다.`
          : (spent > (source().adWait || 10) * 2
            ? '생각보다 오래 걸리고 있습니다. 구글이 응답을 늦게 주는 때가 있어 최대 3번까지 다시 물어봅니다.'
            : '');
        slow.textContent = text;
        slow.hidden = !text;
      }
    }, 100);
  };

  // 여기는 계정 목록 → 성과 → 소재, 세 단계다. 시간은 처음 시작한 때부터 잰다.
  const beginLoad = () => {
    if (!loadTick) {
      loadStart = Date.now();
      loadWaitOff = false;
    }
    loadTickOn();
  };

  const render = () => {
    const body = () => {
      if (status === 'error') return `<div class="tool-card perf-error"><b>불러오지 못했습니다.</b><p>${perfEscape(error)}</p></div>`;
      if (status === 'loading' && !creatives.length) {
        return `<div class="tool-card perf-loading">불러오는 중…</div>${loadWaitOff ? '' : loadWait()}`;
      }
      if (!report && !isAll()) return '<div class="tool-card perf-loading">광고 계정을 고르면 소재를 불러옵니다.</div>';
      return list();
    };
    creativePerformance.innerHTML = `<div class="tool-head">
        <h2>소재별 결과 <small>${source().name}</small></h2>
        <p>캠페인 · 광고그룹을 고르면 그 안의 소재를 미리보기와 함께 광고비가 큰 차례로 보여 줍니다.</p>
      </div>${controls()}${body()}`;
    lucide.createIcons();
    if (caret !== null) {
      const search = creativePerformance.querySelector(`[data-creative="${caretAt}"]`);
      if (search) {
        search.focus();
        search.setSelectionRange(caret, caret);
      }
      caret = null;
    }
  };

  // ── 불러오기 ────────────────────────────────────────────────────
  const loadCreatives = (refresh, turn) => {
    if (!account()) return;
    const mine = turn || nextEpoch();
    const range = currentRange();
    const backwards = perfBackwards(range);
    if (backwards) { status = 'error'; error = backwards; render(); return; }
    status = 'loading';
    beginLoad();
    render();
    askSheet({
      action: `${state.source}Creatives`,
      account: account(),
      campaign: state.campaign,
      adset: state.adset,
      since: range.since,
      until: range.until,
      refresh: Boolean(refresh),
    })
      .then((body) => {
        if (mine !== epoch) return;              // 그새 탭 · 기간이 바뀌었다
        creatives = body.creatives || [];
        fetchedAt = body.fetchedAt || '';
        notice = body.notice || '';
        cached = Boolean(body.cached);
        status = 'ready';
        error = '';
        render();
        warmAds();   // 아무도 안 기다리는 틈에 상세를 미리 받아 둔다
      })
      .catch((reason) => {
        if (mine !== epoch) return;
        status = 'error';
        error = reason.message;
        render();
      });
  };

  // ── 전매체 ──────────────────────────────────────────────────────
  // 네 매체를 함께 물어 오는 대로 붙여 그린다. 하나가 실패해도 나머지는 보여 준다.
  // 계정은 각 매체 탭에서 고른 것을 쓰고, 안 골랐으면 그 매체의 첫 계정을 쓴다
  // (매체별 성과의 전매체 검색과 같은 규칙이다).
  const mixAccount = (key) => {
    const kept = state.accounts[key];
    if (kept) return Promise.resolve(kept);
    return askSheet({ action: `${key}Accounts` })
      .then((body) => (body.accounts || []).filter((one) => !one.disabled))
      .catch(() => (PERF_SOURCES[key].fallback || []).map(([name, id]) => ({ id, name })))
      .then((list) => {
        const first = list[0];
        if (!first) throw new Error('볼 수 있는 광고 계정이 없습니다.');
        state.accounts[key] = first.id;
        save();
        return first.id;
      });
  };

  const mixOne = (key, range, refresh, turn) => mixAccount(key)
    .then((id) => askSheet({
      action: `${key}Creatives`, account: id, since: range.since, until: range.until,
      refresh: Boolean(refresh),
    }).then((body) => ({ id: id, body: body })))
    .then(({ id, body }) => {
      if (turn !== epoch) return;                // 그새 다른 탭으로 옮겼다
      const rows = (body.creatives || []).map((row) => ({ ...row, media: key }));
      creatives = creatives.concat(rows);
      const named = (accounts.find((one) => one.id === id) || {}).name;
      mix[key] = { status: 'ready', error: '', count: rows.length, account: named || '' };
      if (body.notice) notice = notice ? `${notice} · ${body.notice}` : body.notice;
      status = 'ready';
      render();
    })
    .catch((reason) => {
      if (turn !== epoch) return;
      mix[key] = { status: 'error', error: reason.message, count: 0, account: '' };
      render();
    });

  const loadAll = (refresh) => {
    deepFor = '';
    const mine = nextEpoch();
    const range = currentRange();
    const backwards = perfBackwards(range);
    if (backwards) { status = 'error'; error = backwards; render(); return; }
    const keys = Object.keys(PERF_SOURCES);
    status = 'loading';
    error = '';
    notice = '';
    cached = false;
    creatives = [];
    report = null;
    mix = {};
    keys.forEach((key) => { mix[key] = { status: 'loading', error: '', count: 0, account: '' }; });
    beginLoad();
    render();
    // **한꺼번에 부르지 않는다.** Apps Script 는 같은 사람의 실행을 줄 세우기 때문에
    // 넷을 동시에 던지면 서로를 기다려 첫 결과가 110초 뒤에 나왔다 (직접 재 봤다).
    // 하나씩 차례로 부르면 빠른 매체(메타 6초)가 먼저 뜨고, 흘리는 일도 줄어든다.
    // 카카오(가장 느림)는 맨 뒤로 — 다른 매체가 먼저 뜬다
    keys.filter((key) => key !== 'kakao').concat(keys.indexOf('kakao') >= 0 ? ['kakao'] : [])
      .reduce((chain, key) => chain.then(() => mixOne(key, range, refresh, mine)), Promise.resolve())
      .then(() => {
        if (mine !== epoch) return;
        const bad = keys.filter((key) => mix[key].status === 'error');
        if (bad.length === keys.length) {
          status = 'error';
          error = `네 매체를 모두 불러오지 못했습니다 — ${mix[keys[0]].error}`;
        } else {
          status = 'ready';
        }
        fetchedAt = new Date().toISOString();
        render();
      });
  };

  /* ── 모든 계정에서 찾기 ────────────────────────────────────────
     전매체는 매체마다 **첫 계정 하나**에서, 광고비 큰 소재 120개만 받아 그 안에서 걸렀다.
     그래서 다른 계정(CJ · 컬리 같은 협력광고 계정)의 소재나 광고비가 작은 소재는 검색해도 안 나왔다.

     여기서는 매체별 성과의 전매체 검색처럼 **매체마다 볼 수 있는 계정을 다 훑어**
     광고그룹 이름에 검색어가 든 광고그룹을 찾고(매체별 성과와 같은 규칙), 그 광고그룹의 소재만 받는다
     (manyCreatives — 같은 계정끼리 묶어 한 번에). 광고그룹으로 좁혀 받으므로 120개 끝에 안 걸린다.
     카카오는 보고서가 광고비 큰 캠페인 다섯 개까지만 광고그룹을 펼쳐 그 밖은 못 찾을 수 있다. */
  const deepWords = () => String(groupQuery || '').split(',')
    .map((one) => one.trim().toLowerCase()).filter(Boolean);
  /* 빠른 길 — 매체 하나를 Apps Script 한 번에 끝낸다 (findCreatives). 계정마다 보고서를
     따로 부르면 그 왕복이 계정 수만큼 쌓여 메타만 수십 초였다. 시트가 옛 판이면 옛 길로 간다. */
  const deepFast = (key, range, words, refresh, turn) => askSheet({ action: 'findCreatives',
    source: key, words: words, since: range.since, until: range.until, refresh: Boolean(refresh) })
    .then((body) => {
      if (turn !== epoch) return;
      const rows = (body.rows || []).map((row) => ({ ...row, media: key }));
      creatives = creatives.concat(rows);
      mix[key] = { status: 'ready', error: '', count: rows.length,
        account: body.groups ? `광고그룹 ${body.groups}개` : '걸린 광고그룹 없음' };
      if ((body.notes || []).length) notice = [notice].concat(body.notes).filter(Boolean).join(' · ');
      status = 'ready';
      render();
    }, (reason) => {
      if (/모르는 요청/.test(reason.message)) return deepOne(key, range, words, refresh, turn);
      if (turn !== epoch) return undefined;
      mix[key] = { status: 'error', error: reason.message, count: 0, account: '' };
      render();
      return undefined;
    });
  const deepOne = (key, range, words, refresh, turn) => askSheet({ action: `${key}Accounts` })
    .then((body) => (body.accounts || []).filter((one) => one && (one.accountId || one.id)))
    .then((list) => Promise.all(list.map((acc) => askSheet({
      action: `${key}Report`, account: acc.accountId || acc.id, since: range.since, until: range.until,
      refresh: Boolean(refresh) || undefined, all: key === 'naverSa' ? true : undefined,
    }).then((body) => {
      // 브랜드검색은 캠페인 자리에 광고그룹이 온다 — 그쪽에서 찾는다
      const pool = key === 'naverSa' ? (body.campaigns || []) : (body.adsets || []);
      // 매체별 성과 전매체와 같은 규칙 — 광고그룹 이름만 본다 (캠페인 이름까지 보면 남의 광고그룹이 섞인다)
      const hit = pool.filter((row) => words.some((w) => perfNameHit(row.name, w, false)));
      return { acc: acc, ids: hit.map((row) => String(row.id)) };
    }).catch(() => ({ acc: acc, ids: [] })))))
    .then((packs) => {
      const jobs = [];
      packs.forEach((pack) => pack.ids.forEach((id) => jobs.push({ source: key,
        sourceName: PERF_SOURCES[key].name, account: pack.acc.accountId || pack.acc.id, adset: id })));
      if (!jobs.length) return { rows: [], groups: 0 };
      const chunks = [];
      for (let at = 0; at < jobs.length; at += 60) chunks.push(jobs.slice(at, at + 60));
      return chunks.reduce((chain, part) => chain.then((all) => askSheet({ action: 'manyCreatives',
        since: range.since, until: range.until, refresh: Boolean(refresh), jobs: part })
        .then((body) => all.concat(body.rows || []))), Promise.resolve([]))
        .then((rows) => ({ rows: rows, groups: jobs.length }));
    })
    .then((got) => {
      if (turn !== epoch) return;
      const rows = got.rows.map((row) => ({ ...row, media: key }));
      creatives = creatives.concat(rows);
      mix[key] = { status: 'ready', error: '', count: rows.length,
        account: got.groups ? `광고그룹 ${got.groups}개` : '걸린 광고그룹 없음' };
      status = 'ready';
      render();
    })
    .catch((reason) => {
      if (turn !== epoch) return;
      mix[key] = { status: 'error', error: reason.message, count: 0, account: '' };
      render();
    });

  const deepFind = (refresh) => {
    const words = deepWords();
    if (!words.length) { window.alert('광고그룹 이름 칸에 찾을 말을 적어 주세요 (쉼표로 여러 개).'); return; }
    const mine = nextEpoch();
    const range = currentRange();
    const backwards = perfBackwards(range);
    if (backwards) { status = 'error'; error = backwards; render(); return; }
    const keys = Object.keys(PERF_SOURCES);
    deepFor = groupQuery.trim();
    status = 'loading';
    error = '';
    notice = '';
    cached = false;
    creatives = [];
    report = null;
    mix = {};
    keys.forEach((key) => { mix[key] = { status: 'loading', error: '', count: 0, account: '' }; });
    beginLoad();
    render();
    // 매체는 하나씩 차례로 (Apps Script 가 같은 사람의 실행을 줄 세운다 — loadAll 과 같은 까닭).
    // 카카오는 보고서가 5초에 한 번이라 가장 느리다 — 맨 뒤로 보내 다른 매체가 먼저 뜨게 한다.
    const order = keys.filter((key) => key !== 'kakao').concat(keys.indexOf('kakao') >= 0 ? ['kakao'] : []);
    order.reduce((chain, key) => chain.then(() => deepFast(key, range, words, refresh, mine)), Promise.resolve())
      .then(() => {
        if (mine !== epoch) return;
        status = 'ready';
        fetchedAt = new Date().toISOString();
        render();
      });
  };

  // 캠페인 · 광고그룹 고르개를 채우려고 성과도 받는다 (매체별 성과와 같은 요청이라 캐시를 함께 쓴다)
  // **소재와 함께 부른다.** 소재는 성과를 기다릴 이유가 없다 — 성과는 고르개를 채우는 데만 쓴다.
  // 잇달아 부르면 두 번의 왕복(각 5~12초)이 그대로 더해져 화면이 그만큼 늦게 뜬다.
  const loadReport = (refresh) => {
    if (!account()) return;
    const mine = nextEpoch();
    const range = currentRange();
    const backwards = perfBackwards(range);
    if (backwards) { status = 'error'; error = backwards; render(); return; }
    status = 'loading';
    beginLoad();
    render();

    const asked = { campaign: state.campaign, adset: state.adset };
    loadCreatives(refresh, mine);   // 기다리지 않고 같이 출발한다 (같은 차례로 묶는다)

    askSheet({
      action: `${state.source}Report`,
      account: account(),
      since: range.since,
      until: range.until,
      refresh: Boolean(refresh),
    })
      .then((body) => {
        if (mine !== epoch) return;
        report = body;
        currency = (body.account && body.account.currency) || 'KRW';
        if (state.campaign && !report.campaigns.some((row) => row.id === state.campaign)) state.campaign = '';
        if (state.adset && !report.adsets.some((row) => row.id === state.adset)) state.adset = '';
        save();
        // 고른 캠페인 · 광고그룹이 이 계정에 없어 지워졌으면 소재를 다시 받아야 한다.
        // 그대로면 이미 받아 둔 소재가 맞으니 고르개만 다시 그린다.
        if (state.campaign !== asked.campaign || state.adset !== asked.adset) loadCreatives(refresh);
        else render();
      })
      .catch((reason) => {
        if (mine !== epoch) return;
        // 소재가 이미 왔으면 그것을 지우지 않는다. 고르개만 못 채운 것이다.
        if (status !== 'ready') {
          status = 'error';
          error = reason.message;
        }
        render();
      });
  };

  const loadAccounts = () => {
    status = 'loading';
    beginLoad();
    render();
    askSheet({ action: `${state.source}Accounts` })
      .then((body) => {
        accounts = body.accounts || [];
        if (!accounts.length) throw new Error('볼 수 있는 광고 계정이 없습니다.');
      })
      .catch(() => {
        // 목록을 못 받아도 아는 계정으로 이어 간다 (매체별 성과와 같은 방식)
        accounts = source().fallback.map(([name, id]) => ({ id, accountId: id.replace('act_', ''), name }));
      })
      .then(() => {
        // 목록도 못 받고 아는 계정도 없으면 (아직 계정 번호를 적어 두지 않은 매체) 여기서 멈춘다.
        if (!accounts.length) {
          status = 'error';
          error = '볼 수 있는 광고 계정이 없습니다.';
          render();
          return;
        }
        if (!accounts.some((item) => item.id === account())) setAccount(accounts[0].id);
        save();
        loadReport(false);
      });
  };

  // 한글 조합 중에는 그리지 않는다 (조합이 끊기면 '사이즈' 가 'ㅅㅏㅇㅣㅈㅡ' 가 된다)
  const takeCreativeSearch = (target, field, draw) => {
    if (field === 'search') query = target.value;
    else groupQuery = target.value;
    if (!draw) return;
    caretAt = field;
    caret = target.selectionStart;
    render();
  };
  creativePerformance.addEventListener('input', (event) => {
    const field = event.target.dataset.creative;
    if (field !== 'search' && field !== 'group') return;
    takeCreativeSearch(event.target, field, !event.isComposing);
  });
  // 전매체에서 광고그룹 칸에 적고 Enter — 모든 계정에서 찾는다
  creativePerformance.addEventListener('keydown', (event) => {
    if (event.key !== 'Enter' || event.isComposing) return;
    if (event.target.dataset.creative !== 'group' || !isAll()) return;
    groupQuery = event.target.value;
    deepFind(false);
  });
  creativePerformance.addEventListener('compositionend', (event) => {
    const field = event.target.dataset.creative;
    if (field !== 'search' && field !== 'group') return;
    takeCreativeSearch(event.target, field, true);
  });

  creativePerformance.addEventListener('change', (event) => {
    if (event.target.dataset.creative === 'sort') {
      sortBy = event.target.value;
      try { window.localStorage.setItem('minix-creative-sort', sortBy); } catch (ignore) { /* 거들기다 */ }
      render();
      return;
    }
    if (event.target.dataset.creative === 'group-bracket') {
      groupBracket = event.target.checked;
      render();
      return;
    }
    if (event.target.dataset.creative === 'ad-table') {
      adDetail.table = event.target.checked;
      render();
      return;
    }
    if (event.target.dataset.creative === 'ad-breakdown') {
      const key = event.target.dataset.breakdown;
      const at = adDetail.picked.indexOf(key);
      if (at >= 0) adDetail.picked.splice(at, 1);
      else adDetail.picked.push(key);
      try {
        window.localStorage.setItem('minix-creative-breakdown', JSON.stringify(adDetail.picked));
      } catch (ignore) { /* 거들기다 */ }
      if (at < 0 && !adDetail.data[key]) { loadAdBreakdown(adDetail.id, [key]); return; }
      render();
      warmAds();
      return;
    }
    if (event.target.dataset.creative === 'prod') {
      const id = event.target.dataset.prod;
      const at = state.prod.indexOf(id);
      if (at >= 0) state.prod.splice(at, 1); else state.prod.push(id);
      save();
      render();
      return;
    }
    const field = event.target.dataset.creative;
    if (!field) return;
    if (field === 'account') {
      setAccount(event.target.value);
      state.campaign = '';
      state.adset = '';
      save();
      loadReport(false);
      return;
    }
    if (field === 'campaign') {
      state.campaign = event.target.value;
      state.adset = '';   // 캠페인이 바뀌면 광고그룹은 다시 고른다
      save();
      loadCreatives(false);
      return;
    }
    if (field === 'adset') {
      state.adset = event.target.value;
      save();
      loadCreatives(false);
      return;
    }
    if (field === 'preset') {
      state.preset = event.target.value;
      save();
      if (state.preset === 'custom') { render(); return; }
      if (isAll()) loadAll(false);
      else loadReport(false);
      return;
    }
    if (field === 'since' || field === 'until') {
      state[field] = event.target.value;
      perfPullDate(state, field);   // 뒤집히면 다른 쪽을 끌어온다
      save();
      render();                     // 따라 옮긴 날짜를 칸에도 보여 준다
      if (!state.since || !state.until) return;
      if (isAll()) loadAll(false);
      else loadReport(false);
    }
  });

  creativePerformance.addEventListener('click', (event) => {
    if (event.target.closest('[data-creative="wait-close"]')) { loadWaitOff = true; render(); return; }
    const tab = event.target.closest('[data-creative="source"]');
    if (tab) {
      if (tab.dataset.source === state.source) return;
      state.source = tab.dataset.source;
      state.campaign = '';
      state.adset = '';
      query = '';
      kind = '';
      onlyMedia = '';
      accounts = [];
      report = null;
      creatives = [];
      mix = {};
      adDetail = noAdDetail();   // 매체가 바뀌면 열어 둔 상세는 남의 소재 번호다
      save();
      if (isAll()) loadAll(false);
      else loadAccounts();
      return;
    }

    const mediaChip = event.target.closest('[data-creative="media"]');
    if (mediaChip) {                                  // 전매체에서 한 매체만 보기
      onlyMedia = onlyMedia === mediaChip.dataset.media ? '' : mediaChip.dataset.media;
      render();
      return;
    }
    if (event.target.closest('[data-creative="clear"]')) { query = ''; caretAt = 'search'; caret = 0; render(); return; }
    if (event.target.closest('[data-creative="group-clear"]')) { groupQuery = ''; caretAt = 'group'; caret = 0; render(); return; }
    const more = event.target.closest('[data-creative="detail"]');
    if (more) {
      const id = more.dataset.id;
      if (adDetail.id === id) { adDetail = noAdDetail(); render(); return; }
      // 고른 쪼개기 · 지표는 소재를 옮겨도 그대로 둔다 (같은 눈으로 이어 보게)
      const keep = { picked: adDetail.picked.slice(), metric: adDetail.metric, table: adDetail.table };
      adDetail = noAdDetail();
      adDetail.id = id;
      adDetail.picked = keep.picked;
      adDetail.metric = keep.metric;
      adDetail.table = keep.table;
      render();
      loadAdBreakdown(id, adDetail.picked);
      return;
    }
    const pick = event.target.closest('[data-creative="ad-metric"]');
    if (pick) {
      adDetail.metric = pick.dataset.metric;
      render();
      return;
    }
    const chip = event.target.closest('[data-creative="kind"]');
    if (chip) {
      kind = kind === chip.dataset.kind ? '' : chip.dataset.kind;
      render();
      return;
    }
    const objectiveChip = event.target.closest('[data-creative="objective"]');
    if (objectiveChip) {
      const name = objectiveChip.dataset.objective;
      picked = picked.indexOf(name) >= 0 ? picked.filter((one) => one !== name) : [...picked, name];
      render();
      return;
    }
    if (event.target.closest('[data-creative="deep"]')) { deepFind(false); return; }
    if (event.target.closest('[data-creative="reload"]')) {
      if (isAll() && deepFor) { groupQuery = groupQuery || deepFor; deepFind(true); return; }
      if (isAll()) loadAll(true);
      else loadReport(true);
      return;
    }
    const copyOne = event.target.closest('[data-creative="copy-text"]');
    if (copyOne) {
      const text = copyOne.dataset.text || '';
      if (window.navigator.clipboard?.writeText) window.navigator.clipboard.writeText(text).catch(() => {});
      else window.prompt('복사하세요', text);
      copyOne.classList.add('is-copied');
      window.setTimeout(() => copyOne.classList.remove('is-copied'), 1200);
      return;
    }
    if (event.target.closest('[data-creative="excel"]')) {
      const period = currentRange();
      perfDownload(`소재별결과_${source().name}_${period.since}_${period.until}.csv`, copyText());
      return;
    }
    const copy = event.target.closest('[data-creative="copy"]');
    if (copy) {
      const text = copyText();
      if (window.navigator.clipboard?.writeText) window.navigator.clipboard.writeText(text).catch(() => {});
      else window.prompt('복사하세요', text);
      copy.classList.add('is-copied');
      window.setTimeout(() => copy.classList.remove('is-copied'), 1200);
    }
  });

  // 엑셀 · 시트에 그대로 붙일 수 있게 탭으로 나눈다
  /* 상세 한 칸을 받아 온다. 소재 번호를 adset 자리에 실어 보낸다 —
     메타는 /insights 를 광고에도 열어 두어, 광고그룹에 물을 때와 같은 길로 쪼개진다.
     (그래서 Code.gs 에 새 창구를 내지 않았다) */
  /* 한 번 받아 온 상세는 **브라우저에도** 담아 둔다. 소재를 옮겼다 돌아오면 그 자리에서
     다시 그린다 — 서버가 10분 담아 두어도 Apps Script 를 한 번 다녀오는 것만으로
     몇 초가 걸리기 때문이다. 기간 · 어트리뷰션이 바뀌면 열쇠가 달라져 새로 받는다. */
  const adKept = new Map();
  const adSlot = (id, key) => {
    const range = currentRange();
    return [id, key, range.since, range.until, state.attribution || ''].join('|');
  };

  /* 미리 받아 두기.
     재어 보니 [상세] 의 기다림은 메타가 아니라 **Apps Script 를 한 번 다녀오는 값**이
     절반을 넘는다 — 아무 일도 안 하는 doGet 이 1.5~4초다. 그러니 누른 뒤에 묻기
     시작하는 한 무엇을 해도 느리다.
     그래서 목록이 뜨면 지금 보이는 소재들의 상세를 **한 번에 미리** 받아 둔다.
     메타 쪽은 열두 개를 한꺼번에 보내도 하나 보낼 때와 시간이 거의 같아(2.2초 對 1.8초)
     받아 두는 값이 싸다. 그 뒤로는 누르는 즉시 그려진다 — 묻지 않으니까.
     실패해도 조용히 둔다. 거들기일 뿐이고, 못 받은 것은 누를 때 제 길로 다시 묻는다. */
  const AD_WARM = 12;
  let warming = '';

  const warmAds = () => {
    if (isAll() || state.source !== 'meta') return;
    if (!adDetail.picked.length) return;
    const ids = shown().filter(canDetail).slice(0, AD_WARM).map((row) => String(row.id));
    const need = ids.filter((id) => adDetail.picked.some((key) => !adKept.has(adSlot(id, key))));
    if (!need.length) return;
    const range = currentRange();
    const mark = [need.join(','), adDetail.picked.join(','), range.since, range.until].join('|');
    if (warming === mark) return;   // 같은 것을 두 번 받지 않는다
    warming = mark;
    askSheetOnce({
      action: 'metaBreakdown', account: account(), adset: need[0], ads: need.join(','),
      since: range.since, until: range.until,
      breakdown: adDetail.picked[0], breakdowns: adDetail.picked.join(','),
      attribution: state.attribution,
    })
      .then((body) => {
        const many = (body && body.ok && body.many) || {};
        Object.keys(many).forEach((id) => {
          Object.keys(many[id] || {}).forEach((key) => {
            adKept.set(adSlot(id, key), many[id][key]);
          });
        });
        // 그 사이 열어 둔 상세가 있으면 받아 둔 것으로 채워 그린다
        if (adDetail.id) loadAdBreakdown(adDetail.id, adDetail.picked);
      })
      .catch(() => { warming = ''; });
  };

  const loadAdBreakdown = (id, keys) => {
    const want = (Array.isArray(keys) ? keys : [keys]).filter(Boolean);
    const need = [];
    want.forEach((key) => {
      const kept = adKept.get(adSlot(id, key));
      if (kept) { adDetail.data[key] = kept; adDetail.status[key] = 'ready'; return; }
      adDetail.status[key] = 'loading';
      need.push(key);
    });
    render();
    if (!need.length) return;

    const range = currentRange();
    /* 고른 것을 **한 번에** 묻는다 — 하나씩 부르면 Apps Script 를 그 수만큼 다녀오고,
       그 왕복이 그대로 기다림이 된다 (서버는 메타 쪽도 한꺼번에 보낸다).
       breakdown(하나) 도 같이 보낸다: 아직 새 스크립트를 배포하지 않은 동안에도
       적어도 첫 하나는 와서 화면이 빈 채로 멈추지 않게. */
    ask({
      action: 'metaBreakdown', account: account(), adset: id,
      since: range.since, until: range.until,
      breakdown: need[0], breakdowns: need.join(','),
      attribution: state.attribution,
    })
      .then((body) => {
        if (adDetail.id !== id) return;   // 그 사이 다른 소재를 열었다
        const sets = body.sets || { [need[0]]: body.rows || [] };
        need.forEach((key) => {
          if (!sets[key]) return;   // 옛 스크립트라 하나만 왔다
          adDetail.data[key] = sets[key];
          adDetail.status[key] = 'ready';
          adKept.set(adSlot(id, key), sets[key]);
        });
        render();
        // 옛 스크립트가 하나만 줬으면 나머지를 하나씩 이어 부른다
        if (need.length > 1) {
          need.filter((key) => adDetail.status[key] === 'loading')
            .forEach((key) => loadAdBreakdown(id, [key]));
        }
        /* 사람이 기다리던 것은 받았다. 이제 옆 소재들을 미리 받아 둔다.
           **끝난 뒤에** 부른다 — Apps Script 는 같은 사람의 실행을 줄 세워서,
           같이 보내면 지금 보고 있는 것까지 뒤로 밀린다. */
        warmAds();
      })
      .catch((reason) => {
        if (adDetail.id !== id) return;
        need.forEach((key) => {
          adDetail.status[key] = 'error';
          adDetail.error[key] = reason.message;
        });
        render();
      });
  };

  const copyText = () => {
    // 맞춤전환은 구매 · 결과 바로 옆에 둔다. 화면 카드와 칸 차례가 같아야 대조가 된다.
    const mine = showCustom() ? ['맞춤전환'] : [];
    const head = (isAll() ? ['매체'] : []).concat(['소재', '유형', '캠페인', '광고그룹', '문구', '짧은문구',
      '광고비', '노출', source().clicks, 'CTR', 'CPC', 'CPM'])
      .concat(source().splitResults
        ? ['구매', '장바구니'].concat(mine).concat(['CVR(구매)', 'CPS', 'CPB', '구매매출'])
        : ['결과'].concat(mine).concat(['CVR(구매)', 'CPA', '구매전환값']))
      .concat(['ROAS', '평균재생(초)', '빈도']);
    const lines = [head.join('\t')];
    shown().forEach((row) => {
      const ctr = perfRatio(row.linkClicks, row.impressions);
      const cpc = perfRatio(row.spend, row.linkClicks);
      const cpm = perfRatio(row.spend * 1000, row.impressions);
      const cpa = perfRatio(row.spend, row.results);
      const cvr = perfRatio(row.purchase, row.linkClicks);
      lines.push((isAll() ? [srcOf(row).name] : []).concat([
        row.name, kindOf(row) === 'video' ? '동영상' : '이미지', row.campaignName || '', row.adsetName || '',
        row.copy || '', row.altCopy || '',
        Math.round(row.spend), row.impressions, row.linkClicks,
        ctr === null ? '' : perfPercent(ctr),
        cpc === null ? '' : Math.round(cpc),
        cpm === null ? '' : Math.round(cpm),
      ]).concat(source().splitResults
        ? [row.purchase, row.addToCart].concat(showCustom() ? [customOf(row)] : []).concat([
          cvr === null ? '' : perfPercent(cvr),
          perfRatio(row.spend, row.purchase) === null ? '' : Math.round(perfRatio(row.spend, row.purchase)),
          perfRatio(row.spend, row.addToCart) === null ? '' : Math.round(perfRatio(row.spend, row.addToCart))])
        : [row.results].concat(showCustom() ? [customOf(row)] : []).concat([
          cvr === null ? '' : perfPercent(cvr),
          cpa === null ? '' : Math.round(cpa)]))
        .concat([Math.round(row.revenue || 0),
          perfRatio(row.revenue, row.spend) === null ? '' : perfRoas(perfRatio(row.revenue, row.spend)),
          row.watch ? (Number(row.watch) || 0).toFixed(1) : '',
          perfFreqOf(row) === null ? '' : perfFreq(perfFreqOf(row))])
        .join('\t'));
    });
    return lines.join('\n');
  };

  // 메뉴에 들어올 때 한 번만 부른다
  const openOnce = () => {
    if (loadedOnce || creativePerformance.hidden) return;
    loadedOnce = true;
    if (isAll()) loadAll(false);
    else loadAccounts();
  };
  new MutationObserver(openOnce).observe(creativePerformance, { attributes: true, attributeFilter: ['hidden'] });
  render();
  openOnce();
}

// ── 페이지 결과 (Microsoft Clarity) ──────────────────────────────────
// 링크를 넣으면 그 페이지의 스크롤 깊이를 보여 주고, 히트맵은 Clarity 로 넘긴다.
//
// **히트맵 그림은 API 로 못 받는다.** Clarity 의 데이터 내보내기 API 는 숫자만 주고
// 클릭 좌표는 주지 않는다. 대시보드는 iframe 을 막아 두어 화면 안에 띄울 수도 없다.
// 그래서 그 페이지의 히트맵 화면으로 바로 가는 링크를 만들어 준다.
//
// API 에 두 가지 굵은 제약이 있다 (Code.gs 쪽에도 적어 두었다).
//   1. 프로젝트마다 하루 10번. 그래서 받은 목록을 6시간 담아 두고 링크 찾기는 그 안에서 한다.
//   2. 최대 3일치. 그래서 기간 고르개도 1 · 2 · 3일까지만 있다. 시작일 · 종료일 파라미터가
//      없어서 '지난 N일' 로만 물을 수 있다 — 지나간 기간(지난주 …)은 이 API 로 볼 수 없다.
const pagePerformance = document.querySelector('#page-performance');
if (pagePerformance) {
  const CLARITY_HOME = 'https://clarity.microsoft.com/projects/view';
  // 시트가 프로젝트 번호를 못 줄 때 쓰는 값 (주소에 그대로 드러나는 값이라 비밀이 아니다)
  const CLARITY_PROJECT = 'qx7hp66pv0';
  // 화면마다 자기 것을 따로 두는 함수다. 여기서도 하나 끌어다 쓴다.
  const escapeHtml = perfEscape;

  // 볼 수 있는 기간. Clarity 가 3일까지만 주므로 이게 전부다.
  const PAGE_DAYS = [[1, '지난 1일'], [2, '지난 2일'], [3, '지난 3일']];
  let days = Number(window.localStorage.getItem('minix-clarity-days') || 3);
  if (PAGE_DAYS.every(([value]) => value !== days)) days = 3;

  let list = null;         // { projectId, days, calls, total, pages, fetchedAt }
  let listState = 'idle';  // idle · loading · ready · error
  let listError = '';
  let query = '';          // 입력 중인 링크
  let found = null;        // 찾은 결과
  let findState = 'idle';
  let findError = '';
  let caretAt = null;
  // 미리보기를 띄운 페이지 주소. **누를 때만** 띄운다 —
  // 그 페이지에 Clarity 스크립트가 심겨 있어서, 띄우는 순간 우리 방문이 한 건 기록된다.
  // 화면을 열 때마다 자동으로 띄우면 우리가 보는 통계를 우리가 흐려 놓는 셈이 된다.
  let preview = '';
  // 상위 페이지 표를 펴 둘지. 한 번 접으면 그대로 기억한다.
  let showTop = window.localStorage.getItem('minix-clarity-top') !== 'off';

  const askPage = askSheet;

  const num = (value) => new Intl.NumberFormat('ko-KR').format(Math.round(Number(value) || 0));
  const pretty = (url) => {
    try { return decodeURIComponent(url); } catch (error) { return url; }
  };

  // 표에는 주소를 짧게 적는다. 줄마다 'https://minix.life' 를 되풀이하면 정작 봐야 할
  // 뒷부분이 밀려 잘린다. 우리 도메인일 때만 떼고, 다른 도메인은 그대로 보여 준다.
  // (전체 주소는 칸의 title 로 남겨 둔다)
  const MAIN_HOST = 'minix.life';
  const shortUrl = (url) => {
    const text = pretty(url);
    const found = text.match(/^https?:\/\/([^/]+)(.*)$/);
    if (!found) return text;
    const host = found[1].replace(/^www\./, '');
    const rest = found[2] || '/';
    return host === MAIN_HOST ? rest : `${host}${rest}`;
  };
  const heatmapLink = (url) => {
    const project = projectId();
    if (!project) return '';
    return `${CLARITY_HOME}/${encodeURIComponent(project)}/heatmaps?url=${encodeURIComponent(url)}`;
  };

  // 프로젝트 번호는 시트(스크립트 속성 CLARITY_PROJECT_ID)에서 온다.
  // 아직 못 받았을 때도 단추가 살아 있게 아는 값을 뒤에 둔다. (비밀값이 아니라 주소의 일부다)
  const projectId = () => (list && list.projectId) || CLARITY_PROJECT;

  // Clarity 대시보드. 이 API 로는 못 보는 것들(히트맵 클릭 점 · 세션 녹화 · 지나간 기간)을
  // 보려면 결국 Clarity 화면으로 가야 한다. 기간은 우리 화면에서 고른 것과 맞춰 보낸다.
  //   date=Last 3 days · Last 2 days · Last 1 days  ← Clarity 대시보드가 주소로 받는 값
  const dashLink = () => `${CLARITY_HOME}/${encodeURIComponent(projectId())}`
    + `/dashboard?date=${encodeURIComponent(`Last ${days} days`)}`;

  const loadList = (refresh) => {
    listState = 'loading';
    render();
    askPage({ action: 'clarityPages', days: days, refresh: Boolean(refresh) })
      .then((body) => { list = body; listState = 'ready'; listError = ''; render(); })
      .catch((reason) => { listState = 'error'; listError = reason.message; render(); });
  };

  const lookUp = (url) => {
    const wanted = String(url || '').trim();
    if (!wanted) return;
    query = wanted;
    findState = 'loading';
    found = null;
    preview = '';
    render();
    askPage({ action: 'clarityPage', url: wanted, days: days })
      .then((body) => { found = body; findState = 'ready'; findError = ''; render(); })
      .catch((reason) => { findState = 'error'; findError = reason.message; render(); });
  };

  // 스크롤 깊이를 페이지 모양으로 보여 준다. 숫자만 있으면 '30%' 가 어디까지인지 안 와닿는다.
  const depthBox = (value) => {
    if (value === null || value === undefined) {
      return '<div class="page-depth is-none"><span>스크롤 기록 없음</span></div>';
    }
    const depth = Math.max(0, Math.min(100, Number(value)));
    return `<div class="page-depth">
      <div class="page-depth-fill" style="height:${depth}%"></div>
      <div class="page-depth-line" style="top:${depth}%"><b>${depth.toFixed(1)}%</b></div>
    </div>`;
  };

  const pageCard = () => {
    if (findState === 'loading') return '<div class="tool-card page-loading">찾는 중…</div>';
    if (findState === 'error') return `<p class="perf-warn">${escapeHtml(findError)}</p>`;
    if (findState !== 'ready' || !found) return '';

    const hits = found.hits || [];
    // 넣은 말이 들어간 페이지 목록. 주소를 통째로 붙여넣어 딱 맞을 때는 카드로 보여 주니 표는 뺀다.
    const hitTable = found.matched === 'some'
      ? pageTable(`'${escapeHtml(query)}' 가 들어간 페이지 <small>${num(found.hitCount)}개${
        found.hitCount > hits.length ? ` · 세션 많은 ${num(hits.length)}개만` : ''}</small>`, hits)
      : '';

    if (!found.page) {
      if (hits.length) return hitTable;
      return `<div class="tool-card page-miss">
        <b>'${escapeHtml(query)}' 가 들어간 페이지가 없습니다.</b>
        <p>Clarity 가 최근 ${found.days}일 동안 본 페이지 <b>${num(found.total || 0)}개</b> 안에서 찾았습니다.
          그 안에 없는 까닭은 셋 중 하나입니다 — 그 기간에 방문이 없었거나, 방문이 너무 적어
          Clarity 목록에 안 들어갔거나, 그 페이지에 Clarity 스크립트가 안 심겨 있습니다.</p>
        <p>주소 전체 대신 <b>한 토막만</b> 넣어 보세요 (예: <code>28606</code> · <code>flender-max</code>).
          한글은 그대로 넣으셔도 됩니다.</p>
      </div>`;
    }

    const row = found.page;
    const link = heatmapLink(row.url);
    return `<div class="tool-card page-found">
      <div class="page-found-head">
        <b>${escapeHtml(pretty(row.url))}</b>
        <small>최근 ${found.days}일 · 세션 ${num(row.sessions)}${found.matched === 'path'
    ? ' · 파라미터가 붙은 주소까지 합쳤습니다' : ''}</small>
      </div>
      <div class="page-found-body">
        ${depthBox(row.scroll)}
        <div class="page-found-side">
          <div class="page-stat"><small>평균 스크롤 깊이</small>
            <strong>${row.scroll === null ? '—' : `${Number(row.scroll).toFixed(1)}%`}</strong>
            <em>${row.scroll === null
    ? 'Clarity 가 이 페이지의 스크롤을 아직 못 모았습니다'
    : '사람들이 평균 이 지점까지 내려갔습니다'}</em></div>
          <div class="page-stat"><small>세션</small><strong>${num(row.sessions)}</strong>
            <em>최근 ${found.days}일</em></div>
          ${link ? `<a class="page-heat" href="${escapeHtml(link)}" target="_blank" rel="noopener">
            <i data-lucide="flame"></i>이 페이지 히트맵 열기</a>`
    : '<p class="page-note">히트맵 링크를 만들려면 스크립트 속성 <code>CLARITY_PROJECT_ID</code> 가 필요합니다.</p>'}
          <button type="button" class="page-copy" data-page="copy" data-url="${escapeHtml(row.url)}">
            <i data-lucide="copy"></i>주소 복사</button>
        </div>
      </div>
      ${preview === row.url ? `<div class="page-frame">
        <div class="page-frame-head"><b>실제 페이지</b>
          <small>스크롤 · 클릭이 되는 진짜 페이지입니다. 열어 둔 동안 Clarity 에 방문 한 건이 기록됩니다.</small>
          <button type="button" class="page-copy" data-page="preview-off">닫기</button></div>
        <iframe src="${escapeHtml(row.url)}" title="페이지 미리보기" loading="lazy"
          referrerpolicy="no-referrer" sandbox="allow-scripts allow-same-origin allow-popups"></iframe>
      </div>` : `<button type="button" class="page-copy page-preview-btn" data-page="preview"
        data-url="${escapeHtml(row.url)}"><i data-lucide="monitor"></i>페이지 미리보기</button>`}
      <p class="page-note">히트맵의 <b>클릭 점</b>은 Clarity 안에서만 볼 수 있습니다 — API 는 숫자만 주고
        클릭 좌표는 주지 않습니다. 페이지 그림은 위 미리보기로 볼 수 있지만, 그 위에 깊이 선을 그리지는
        않았습니다. 다른 도메인의 화면이라 전체 길이를 읽을 수 없어, 선을 그으면 엉뚱한 자리에 찍힙니다.</p>
    </div>${hitTable}`;
  };

  const pageTable = (title, rows, actions) => `<div class="tool-card">
      <div class="tool-list-head"><h3>${title}</h3>${actions || ''}</div>
      <div class="tool-table-wrap"><table class="tool-table page-table">
        <thead><tr><th>페이지</th><th>세션</th><th>스크롤 깊이</th><th></th></tr></thead>
        <tbody>${rows.map((row) => `<tr>
          <td><button type="button" class="page-link" data-page="pick"
            data-url="${escapeHtml(row.url)}"
            title="${escapeHtml(pretty(row.url))}">${escapeHtml(shortUrl(row.url))}</button></td>
          <td class="perf-num">${num(row.sessions)}</td>
          <td class="perf-num">${row.scroll === null
    ? '<span class="tool-blank">—</span>' : `${Number(row.scroll).toFixed(1)}%`}</td>
          <td class="perf-more">${heatmapLink(row.url)
    ? `<a class="page-heat-mini" href="${escapeHtml(heatmapLink(row.url))}" target="_blank"
        rel="noopener" title="히트맵 열기"><i data-lucide="flame"></i></a>` : ''}</td>
        </tr>`).join('')}</tbody>
      </table></div>
    </div>`;

  const setup = () => `<div class="tool-card page-todo">
      <span class="page-badge">연결 전</span>
      <h3>Clarity 를 붙여 주세요</h3>
      <p class="page-note">${escapeHtml(listError)}</p>
      <ul>
        <li><a href="${SHEET_URL}" target="_blank" rel="noopener">적재 시트</a> → 확장 프로그램 → Apps Script</li>
        <li>프로젝트 설정(톱니) → 스크립트 속성 → <code>CLARITY_API_TOKEN</code> · <code>CLARITY_PROJECT_ID</code></li>
        <li>토큰은 Clarity → Settings → <b>Data export</b> → Generate new API token</li>
        <li>넣은 뒤 <b>배포 → 배포 관리 → 새 버전</b> 으로 다시 배포</li>
      </ul>
    </div>`;

  // 세션이 많은 페이지 목록. 눌러서 그 페이지의 스크롤 깊이로 넘어갈 수 있다.
  // 찾기 결과 아래에 둔다 — 찾으러 온 사람의 답을 이 표가 밀어내면 안 된다.
  const topPages = () => {
    const rows = (list && list.pages) || [];
    if (!rows.length) return '';
    const title = `상위 페이지 <small>세션 많은 ${num(rows.length)}개${list.total > rows.length
      ? ` · 전체 ${num(list.total)}개 중` : ''} · 지난 ${list.days}일</small>`;
    const fold = `<div class="tool-list-actions"><button type="button" class="tool-copy-all" data-page="fold">
      <i data-lucide="${showTop ? 'chevron-up' : 'chevron-down'}"></i>${showTop ? '접기' : '펼치기'}</button></div>`;
    if (!showTop) {
      return `<div class="tool-card"><div class="tool-list-head"><h3>${title}</h3>${fold}</div></div>`;
    }
    return pageTable(title, rows, fold);
  };

  const render = () => {
    const calls = list && list.calls ? list.calls : null;
    pagePerformance.innerHTML = `<div class="tool-head">
        <h2>페이지 결과 <small>Microsoft Clarity</small></h2>
        <p>페이지 링크를 넣으면 사람들이 어디까지 내려갔는지(스크롤 깊이) 보여 주고,
          히트맵은 Clarity 화면으로 바로 넘겨 줍니다.</p>
      </div>

      <div class="tool-card">
        <div class="perf-filter">
          <div class="perf-search page-search">
            <i data-lucide="link"></i>
            <input type="search" data-page="url" value="${escapeHtml(query)}"
              placeholder="페이지 주소 또는 주소에 들어간 단어" autocomplete="off">
          </div>
          <button type="button" class="tool-add" data-page="go"${findState === 'loading' ? ' disabled' : ''}>
            <i data-lucide="search"></i>${findState === 'loading' ? '찾는 중…' : '보기'}</button>
          <button type="button" class="tool-copy-all" data-page="refresh"${listState === 'loading' ? ' disabled' : ''}>
            <i data-lucide="refresh-cw"></i>다시 받기</button>
          <a class="tool-copy-all page-dash" href="${escapeHtml(dashLink())}" target="_blank" rel="noopener">
            <i data-lucide="external-link"></i>Clarity 에서 자세히 보기</a>
        </div>
        <div class="perf-filter page-days">
          <span class="perf-chips">${PAGE_DAYS.map(([value, name]) => `<button type="button"
            class="perf-chip${days === value ? ' is-on' : ''}" data-page="days"
            data-days="${value}"${listState === 'loading' ? ' disabled' : ''}>${escapeHtml(name)}</button>`).join('')}</span>
          <small>Clarity 가 <b>3일까지만</b> 줍니다. 시작일 · 종료일을 고르는 칸은 이 API 에 아예 없어
            '지난 N일' 로만 물을 수 있습니다 (지난주처럼 지나간 기간은 Clarity 화면에서 보셔야 합니다).</small>
        </div>
        <p class="perf-note">
          ${listState === 'loading' ? '<b>Clarity 에서 페이지 목록을 받는 중…</b>' : ''}
          ${list ? `<b>최근 ${list.days}일</b> · 페이지 ${num(list.total)}개${list.fetchedAt
    ? ` · 갱신 ${new Date(list.fetchedAt).toLocaleString('ko-KR')}` : ''}${list.cached ? ' (담아 둔 값)' : ''}` : ''}
          ${calls ? `<em class="perf-net">오늘 조회 ${calls.used}/${calls.limit}회</em>` : ''}
        </p>
        <p class="page-note">주소를 통째로 넣으면 그 페이지 하나를, <b>단어만</b> 넣으면 그 말이 들어간 페이지를 모두 찾습니다
          (utm 이 붙은 광고 링크도 그대로 넣으면 됩니다).<br>
          Clarity 는 하루 <b>10번</b>까지만, 한 번에 <b>3일치</b>까지만 줍니다.
          기간마다 따로 6시간 담아 두므로, <b>같은 기간에서는 몇 번을 찾아도 조회 횟수가 늘지 않습니다.</b>
          기간을 바꾸면 그 기간을 처음 볼 때 한 번 늘어납니다.</p>
      </div>

      ${listState === 'error' ? setup() : ''}
      ${pageCard()}
      ${topPages()}`;
    lucide.createIcons();
    if (caretAt !== null) {
      const box = pagePerformance.querySelector('[data-page="url"]');
      if (box) { box.focus(); box.setSelectionRange(caretAt, caretAt); }
      caretAt = null;
    }
  };

  pagePerformance.addEventListener('input', (event) => {
    if (event.target.matches('[data-page="url"]')) {
      query = event.target.value;
      caretAt = event.target.selectionStart;
    }
  });

  pagePerformance.addEventListener('keydown', (event) => {
    if (event.key === 'Enter' && event.target.matches('[data-page="url"]')) lookUp(query);
  });

  pagePerformance.addEventListener('click', (event) => {
    if (event.target.closest('[data-page="go"]')) { lookUp(query); return; }
    if (event.target.closest('[data-page="refresh"]')) { loadList(true); return; }
    if (event.target.closest('[data-page="fold"]')) {
      showTop = !showTop;
      try { window.localStorage.setItem('minix-clarity-top', showTop ? 'on' : 'off'); } catch (ignore) { /* 거들기다 */ }
      render();
      return;
    }
    const pickDays = event.target.closest('[data-page="days"]');
    if (pickDays) {
      const wanted = Number(pickDays.dataset.days);
      if (wanted === days) return;
      days = wanted;
      try { window.localStorage.setItem('minix-clarity-days', String(days)); } catch (ignore) { /* 거들기다 */ }
      loadList(false);
      if (query && findState === 'ready') lookUp(query);   // 찾아 둔 결과도 새 기간으로
      return;
    }
    const pick = event.target.closest('[data-page="pick"]');
    if (pick) { preview = ''; lookUp(pick.dataset.url); return; }
    const show = event.target.closest('[data-page="preview"]');
    if (show) { preview = show.dataset.url; render(); return; }
    if (event.target.closest('[data-page="preview-off"]')) { preview = ''; render(); return; }
    const copy = event.target.closest('[data-page="copy"]');
    if (copy) {
      navigator.clipboard.writeText(copy.dataset.url).then(() => {
        copy.classList.add('is-copied');
        window.setTimeout(() => copy.classList.remove('is-copied'), 1200);
      });
    }
  });

  loadList(false);
}

// ── 카페24 결과 ────────────────────────────────────────────────────
// 자사몰(카페24) 주문을 상품명 · 상품번호로 찾아 주문 건수 · 판매 수량을 본다.
// 카페24 를 바로 부르지 않는다 — 아침마다 적재 시트의 카페24주문 탭에 쌓아 둔 것을 읽는다
// (Code.gs 의 cafe24Lookup_). 그래서 숫자는 **마지막 적재 시각까지**다.
const cafe24Result = document.querySelector('#cafe24-result');
if (cafe24Result) {
  const escapeHtml = perfEscape;
  const num = perfCount;
  const won = perfMoney('KRW');
  const day = (offset) => {
    const at = new Date(Date.now() + 9 * 3600000 - offset * 86400000);   // 한국 날짜
    return at.toISOString().slice(0, 10);
  };
  const monthStart = () => `${day(0).slice(0, 8)}01`;
  const RANGES = [['7d', '최근 7일', () => [day(6), day(0)]], ['30d', '최근 30일', () => [day(29), day(0)]],
    ['month', '이번 달', () => [monthStart(), day(0)]]];

  let query = window.localStorage.getItem('minix-cafe24-q') || '';
  let since = day(6);
  let until = day(0);
  let state = 'idle';     // idle · loading · ready · error
  let error = '';
  let found = null;
  let caretAt = null;
  // UTM 표 거르기 — 화면 안에서만 거른다 (시트를 다시 읽지 않는다)
  let utmAd = '';          // '' 전체 · '(없음)' UTM 정보 없음 · 그 밖은 광고매체 이름
  let utmContent = '';     // 콘텐츠에 들어 있는 글자
  let utmOpen = false;     // 주문별 목록을 펼쳐 두었나 (다시 그려도 그대로 두려고)
  let caAd = '';           // 애널리틱스 30일 표 — 채널
  let caContent = '';      // 애널리틱스 30일 표 — 세부항목에 들어 있는 글자

  /* 같은 광고매체가 이름만 달리 들어오는 것을 하나로 합친다.
     카페24 는 utm_source 를 적힌 그대로 주고, 애널리틱스에 등록한 매체는 그 이름(페이스북)으로 준다.
     그래서 같은 페이스북 유입이 'facebook' · 'Facebook' · '페이스북' · 'fb' 로 갈라져 보였다.
     대소문자 · 띄어쓰기 · 앞뒤에 붙은 기호(facebook- 처럼 UTM 을 잘못 적은 것)는 늘 무시하고,
     다른 이름은 아래 표로 묶는다. */
  const AD_SAME = { fb: 'facebook', '페이스북': 'facebook', 'facebook.com': 'facebook', 'm.facebook.com': 'facebook' };
  const adKey = (name) => {
    const plain = String(name || '').trim().toLowerCase().replace(/\s+/g, '')
      .replace(/^[-_.·/|]+|[-_.·/|]+$/g, '');
    return AD_SAME[plain] || plain;
  };
  const mergeAds = (utm) => {
    if (!utm || !utm.groups) return utm;
    const fix = (row) => ({ ...row, ad: row.known ? adKey(row.ad) : row.ad });
    const merged = {};
    utm.groups.map(fix).forEach((row) => {
      const key = [row.known, row.ad, row.content, row.keyword].join('|');
      if (!merged[key]) { merged[key] = { ...row }; return; }
      merged[key].orders += row.orders;
      merged[key].qty += row.qty;
      merged[key].amount += row.amount;
    });
    const groups = Object.values(merged).sort((a, b) => b.orders - a.orders || b.amount - a.amount);
    return { ...utm, groups, orders: (utm.orders || []).map(fix) };
  };

  const look = () => {
    if (since > until) { state = 'error'; error = '시작일이 종료일보다 뒤입니다.'; render(); return; }
    state = 'loading';
    render();
    try { window.localStorage.setItem('minix-cafe24-q', query); } catch (ignore) { /* 거들기다 */ }
    askSheet({ action: 'cafe24Lookup', q: query, since, until })
      .then((body) => { found = { ...body, utm: mergeAds(body.utm) }; state = 'ready'; error = ''; render(); })
      .catch((reason) => { state = 'error'; error = reason.message; render(); });
  };

  const tile = (label, value, note) => `<div class="page-stat"><small>${label}</small>
    <strong>${value}</strong>${note ? `<em>${note}</em>` : ''}</div>`;

  const productTable = () => {
    const rows = (found && found.products) || [];
    if (!rows.length) return '';
    const more = found.productCount > rows.length ? ` · 판매 수량 많은 ${num(rows.length)}개만` : '';
    return `<div class="tool-card">
      <div class="tool-list-head"><h3>걸린 상품 <small>${num(found.productCount)}개${more}</small></h3></div>
      <div class="tool-table-wrap"><table class="tool-table cafe24-table">
        <thead><tr><th>상품번호</th><th>상품명</th><th class="perf-num">주문 건수</th><th class="perf-num">판매 수량</th>
          <th class="perf-num">매출</th><th class="perf-num">취소·반품</th></tr></thead>
        <tbody>${rows.map((row) => `<tr>
          <td><button type="button" class="page-link" data-cafe="pick" data-q="${escapeHtml(row.number)}"
            title="이 상품번호로 다시 찾기">${escapeHtml(row.number || '—')}</button></td>
          <td>${escapeHtml(row.name)}</td>
          <td class="perf-num"><b>${num(row.orders)}</b></td>
          <td class="perf-num">${num(row.qty)}</td>
          <td class="perf-num">${won(row.amount)}</td>
          <td class="perf-num">${row.cancelOrders ? `${num(row.cancelOrders)}건` : '<span class="tool-blank">—</span>'}</td>
        </tr>`).join('')}</tbody>
      </table></div>
    </div>`;
  };

  // UTM별 — 걸린 주문을 카페24UTM주문 탭과 주문번호로 이은 것 (Code.gs 의 cafe24LookupUtm_)
  // 광고매체 · 콘텐츠로 거른다. 광고매체는 똑같아야, 콘텐츠는 글자가 들어 있으면 걸린다.
  const utmPass = (row) => {
    if (utmAd === '(없음)' && row.known) return false;
    if (utmAd && utmAd !== '(없음)' && row.ad !== utmAd) return false;
    const want = utmContent.trim().toLowerCase();
    return !want || String(row.content || '').toLowerCase().includes(want);
  };

  // 유입 경로를 화살표로 잇는다 — 광고매체 → 콘텐츠 → 검색어 (매체 · 캠페인은 안 본다 · 빈 칸은 건너뛴다)
  const HOPS = [['ad', '광고매체'], ['content', '콘텐츠'], ['keyword', '검색어']];
  const utmPath = (row) => {
    if (!row.known) return '<span class="tool-blank">UTM 정보 없음</span>';
    const hops = HOPS.filter(([key]) => row[key]).map(([key, label]) =>
      `<span class="cafe24-hop cafe24-hop-${key}" title="${label}">${escapeHtml(row[key])}</span>`);
    return hops.length ? `<span class="cafe24-path">${hops.join('<i class="cafe24-arrow">→</i>')}</span>`
      : '<span class="tool-blank">UTM 값이 비어 있음</span>';
  };
  const NONE_ROW = (span) => `<tr><td colspan="${span}" class="tool-blank">걸린 주문이 없습니다.</td></tr>`;

  const utmBody = () => {
    const utm = found.utm;
    const picked = utm.groups.filter(utmPass);
    const sum = picked.reduce((all, row) => ({ orders: all.orders + row.orders, qty: all.qty + row.qty,
      amount: all.amount + row.amount }), { orders: 0, qty: 0, amount: 0 });
    const filtered = utmAd || utmContent.trim();
    const groups = picked.map((row) => `<tr>
        <td>${utmPath(row)}</td>
        <td class="perf-num"><b>${num(row.orders)}</b></td>
        <td class="perf-num">${num(row.qty)}</td>
        <td class="perf-num">${won(row.amount)}</td>
      </tr>`).join('');
    return `${filtered ? `<p class="perf-note cafe24-utm-sum">거른 결과 <b>주문 ${num(sum.orders)}건</b>
        · 판매 수량 ${num(sum.qty)}개 · 매출 ${won(sum.amount)}</p>` : ''}
      <div class="tool-table-wrap"><table class="tool-table cafe24-table">
        <thead><tr><th>유입 경로 <small>광고매체 → 콘텐츠 → 검색어</small></th>
          <th class="perf-num">주문 건수</th><th class="perf-num">판매 수량</th><th class="perf-num">매출</th></tr></thead>
        <tbody>${groups || NONE_ROW(4)}</tbody>
      </table></div>`;
  };

  // 주문별 목록 — 걸린 상품 바로 밑에 둔다. 아래 UTM 표의 광고매체 · 콘텐츠 거르기가 같이 걸린다.
  const ordersBody = () => {
    const utm = found.utm;
    const shown = utm.orders.filter(utmPass);
    const more = utm.orderCount > utm.orders.length ? ` · 최근 ${num(utm.orders.length)}건 중에서` : '';
    const filtered = utmAd || utmContent.trim() ? ' · 아래 UTM 거르기 적용 중' : '';
    const orders = shown.map((row) => `<tr>
        <td>${escapeHtml(row.day)}</td><td>${escapeHtml(row.id)}</td>
        <td>${escapeHtml(row.products)}</td>
        <td>${utmPath(row)}</td>
        <td class="perf-num">${num(row.qty)}</td>
        <td class="perf-num">${won(row.amount)}</td>
      </tr>`).join('');
    return `<details class="cafe24-orders"${utmOpen ? ' open' : ''}>
        <summary>주문별로 보기 <small>${num(shown.length)}건${more}${filtered}</small></summary>
        <div class="tool-table-wrap"><table class="tool-table cafe24-table">
          <thead><tr><th>주문일</th><th>주문번호</th><th>상품</th><th>유입 경로</th>
            <th class="perf-num">수량</th><th class="perf-num">매출</th></tr></thead>
          <tbody>${orders || NONE_ROW(6)}</tbody>
        </table></div>
      </details>`;
  };

  const ordersCard = () => {
    const utm = found && found.utm;
    if (!utm || !utm.orderCount || !utm.loaded) return '';
    return `<div class="tool-card" data-cafe="utm-orders">${ordersBody()}</div>`;
  };

  const utmTable = () => {
    const utm = found && found.utm;
    if (!utm || !utm.orderCount) return '';
    if (!utm.loaded) {
      return `<p class="perf-warn">UTM 주문이 아직 안 쌓였습니다 — 시트 메뉴 UTM → 카페24 → "지금 한 번 적재" 를 다시 눌러 주세요.</p>`;
    }
    const miss = utm.missing
      ? ` · UTM 탭에 없는 주문 ${num(utm.missing)}건 (적재 전이거나 애널리틱스가 못 잡은 주문)` : '';
    // 고를 광고매체 — 걸린 주문에 실제로 있는 것만, 주문 많은 차례로
    const ads = {};
    utm.groups.forEach((row) => { if (row.known && row.ad) ads[row.ad] = (ads[row.ad] || 0) + row.orders; });
    const adList = Object.keys(ads).sort((a, b) => ads[b] - ads[a]);
    if (utmAd && utmAd !== '(없음)' && !adList.includes(utmAd)) utmAd = '';   // 새로 찾았더니 없는 매체
    const contents = [...new Set(utm.groups.map((row) => row.content).filter(Boolean))];
    return `<div class="tool-card">
      <div class="tool-list-head"><h3>유입 광고 · UTM별 <small>정상 주문 ${num(utm.orderCount)}건${miss}</small></h3>
        <div class="tool-list-actions">
          <button type="button" class="tool-copy-all" data-cafe="utm-copy"
            title="지금 거른 그대로 베낍니다 — 엑셀 · 시트에 그대로 붙습니다">
            <i data-lucide="copy"></i>표 복사</button>
          <button type="button" class="tool-copy-all" data-cafe="utm-excel"
            title="지금 거른 그대로 내려받습니다 — 엑셀이 바로 엽니다">
            <i data-lucide="sheet"></i>엑셀 받기</button>
        </div>
      </div>
      <div class="perf-filter cafe24-utm-filter">
        <label class="cafe24-date">광고매체
          <select data-cafe="utm-ad">
            <option value="">전체</option>
            ${adList.map((name) => `<option value="${escapeHtml(name)}"${name === utmAd ? ' selected' : ''}>
              ${escapeHtml(name)} (${num(ads[name])})</option>`).join('')}
            <option value="(없음)"${utmAd === '(없음)' ? ' selected' : ''}>UTM 정보 없음</option>
          </select></label>
        <label class="cafe24-date">콘텐츠
          <input type="search" data-cafe="utm-content" list="cafe24-utm-contents" value="${escapeHtml(utmContent)}"
            placeholder="콘텐츠 일부 (예: 소재 이름)" autocomplete="off"></label>
        <datalist id="cafe24-utm-contents">${contents.map((one) => `<option value="${escapeHtml(one)}">`).join('')}</datalist>
        ${utmAd || utmContent ? '<button type="button" class="perf-chip" data-cafe="utm-clear">거르기 풀기</button>' : ''}
      </div>
      <div data-cafe="utm-body">${utmBody()}</div>
      <p class="perf-note">매출은 걸린 상품의 판매가 × 수량입니다 (주문에 다른 상품이 같이 있어도 그 몫은 빼고 셉니다).</p>
    </div>`;
  };

  /* 엑셀로 받기 — 화면에 보이는 그대로(거른 뒤) 내려 준다.
     화면처럼 화살표로 잇지 않고 칸을 나눈다 — 엑셀에서 걸러 쓰려면 그 편이 낫다. */
  const utmExcelText = () => {
    const rows = ((found && found.utm && found.utm.groups) || []).filter(utmPass);
    const sum = rows.reduce((all, row) => [all[0] + row.orders, all[1] + row.qty, all[2] + row.amount], [0, 0, 0]);
    return [['광고매체', '콘텐츠', '검색어', '주문 건수', '판매 수량', '매출'],
      ...rows.map((row) => [row.known ? (row.ad || '') : 'UTM 정보 없음',
        row.content || '', row.keyword || '', row.orders, row.qty, row.amount]),
      ['합계', '', '', ...sum]].map((line) => line.join('\t')).join('\n');
  };

  // 거르기는 표 부분만 다시 그린다 (콘텐츠 칸에 적는 중에 커서가 날아가지 않게)
  const utmRedraw = () => {
    if (!found || !found.utm) return;
    const body = cafe24Result.querySelector('[data-cafe="utm-body"]');
    if (body) body.innerHTML = utmBody();
    const orders = cafe24Result.querySelector('[data-cafe="utm-orders"]');
    if (orders) orders.innerHTML = ordersBody();
  };

  /* 애널리틱스 30일 기여 — PC 의 get_cafe24_utm.py 가 쌓은 카페24UTM30일 탭 (Code.gs 의 cafe24LookupCa_)
     애널리틱스 '광고 유입 상세 분석' 화면 · 엑셀과 같은 숫자다. 상품을 모르므로 기간 전체를 본다.
     채널 이름은 위 UTM 표와 같이 합친다 (facebook · facebook- · 페이스북). */
  const caMerged = () => {
    const ca = found && found.ca;
    if (!ca || !ca.groups) return [];
    const merged = {};
    ca.groups.forEach((row) => {
      const channel = adKey(row.channel);
      const key = [channel, row.content, row.term].join('|');
      if (!merged[key]) merged[key] = { channel, content: row.content, term: row.term, orders: 0, amount: 0, inflow: 0 };
      merged[key].orders += row.orders;
      merged[key].amount += row.amount;
      merged[key].inflow += row.inflow;
    });
    return Object.values(merged).sort((a, b) => b.orders - a.orders || b.amount - a.amount || b.inflow - a.inflow);
  };
  const caPass = (row) => {
    if (caAd && row.channel !== caAd) return false;
    const want = caContent.trim().toLowerCase();
    return !want || String(row.content || '').toLowerCase().includes(want);
  };
  const caPath = (row) => {
    const hops = [['ad', '채널', row.channel], ['content', '세부항목', row.content], ['keyword', '키워드', row.term]]
      .filter(([, , value]) => value)
      .map(([key, label, value]) => `<span class="cafe24-hop cafe24-hop-${key}" title="${label}">${escapeHtml(value)}</span>`);
    return hops.length ? `<span class="cafe24-path">${hops.join('<i class="cafe24-arrow">→</i>')}</span>`
      : '<span class="tool-blank">UTM 없음</span>';
  };
  const rate = (orders, inflow) => (inflow ? `${(Math.round((orders / inflow) * 1000) / 10).toLocaleString('ko-KR')}%` : '—');
  const CA_SHOW = 200;

  const caBody = () => {
    const picked = caMerged().filter(caPass);
    const sum = picked.reduce((all, row) => ({ orders: all.orders + row.orders, amount: all.amount + row.amount,
      inflow: all.inflow + row.inflow }), { orders: 0, amount: 0, inflow: 0 });
    const rows = picked.slice(0, CA_SHOW).map((row) => `<tr>
        <td>${caPath(row)}</td>
        <td class="perf-num"><b>${num(row.orders)}</b></td>
        <td class="perf-num">${won(row.amount)}</td>
        <td class="perf-num">${num(row.inflow)}</td>
        <td class="perf-num">${rate(row.orders, row.inflow)}</td>
      </tr>`).join('');
    const more = picked.length > CA_SHOW ? ` · 구매 많은 ${num(CA_SHOW)}줄만 표에` : '';
    return `<p class="perf-note cafe24-utm-sum">${caAd || caContent.trim() ? '거른 결과' : '기간 전체'}
        <b>구매 ${num(sum.orders)}건</b> · 매출 ${won(sum.amount)} · 유입 ${num(sum.inflow)}
        <small>(${num(picked.length)}줄${more})</small></p>
      <div class="tool-table-wrap"><table class="tool-table cafe24-table">
        <thead><tr><th>유입 경로 <small>채널 → 세부항목 → 키워드</small></th>
          <th class="perf-num">구매건수</th><th class="perf-num">매출액</th><th class="perf-num">유입수</th>
          <th class="perf-num">구매전환율</th></tr></thead>
        <tbody>${rows || '<tr><td colspan="5" class="tool-blank">걸린 줄이 없습니다.</td></tr>'}</tbody>
      </table></div>`;
  };

  // 표는 CA_SHOW 줄만 보여 주지만, 파일에는 거른 줄을 모두 담는다 (받는 까닭이 그것이다)
  const caExcelText = () => {
    const rows = caMerged().filter(caPass);
    const sum = rows.reduce((all, row) => [all[0] + row.orders, all[1] + row.amount, all[2] + row.inflow], [0, 0, 0]);
    return [['채널', '세부항목', '키워드', '구매건수', '매출액', '유입수', '구매전환율'],
      ...rows.map((row) => [row.channel || '', row.content || '', row.term || '',
        row.orders, row.amount, row.inflow, rate(row.orders, row.inflow)]),
      ['합계', '', '', ...sum, rate(sum[0], sum[2])]].map((line) => line.join('\t')).join('\n');
  };

  const caTable = () => {
    const ca = found && found.ca;
    if (!ca) return '';
    if (!ca.loaded) {
      return `<p class="perf-warn">애널리틱스 30일 기여 숫자가 아직 안 쌓였습니다 — PC 에서 <code>py get_cafe24_utm.py --push</code> 를 돌려 주세요.</p>`;
    }
    const all = caMerged();
    const chans = {};
    all.forEach((row) => { if (row.channel) chans[row.channel] = (chans[row.channel] || 0) + row.orders; });
    const chanList = Object.keys(chans).sort((a, b) => chans[b] - chans[a]);
    if (caAd && !chanList.includes(caAd)) caAd = '';
    const contents = [...new Set(all.map((row) => row.content).filter(Boolean))].slice(0, 500);
    const outside = ca.dataSince && (since < ca.dataSince || until > ca.dataUntil)
      ? ` · 쌓인 날짜는 ${escapeHtml(ca.dataSince)} ~ ${escapeHtml(ca.dataUntil)}` : '';
    return `<div class="tool-card">
      <div class="tool-list-head"><h3>애널리틱스 기준 · 기여기간 30일
        <small>상품과 상관없이 기간 전체${outside}</small></h3>
        <div class="tool-list-actions">
          <button type="button" class="tool-copy-all" data-cafe="ca-copy"
            title="지금 거른 줄을 모두 베낍니다 — 표는 ${num(CA_SHOW)}줄만 보여도 다 베낍니다">
            <i data-lucide="copy"></i>표 복사</button>
          <button type="button" class="tool-copy-all" data-cafe="ca-excel"
            title="지금 거른 줄을 모두 내려받습니다 — 표는 ${num(CA_SHOW)}줄만 보여도 파일에는 다 들어갑니다">
            <i data-lucide="sheet"></i>엑셀 받기</button>
        </div>
      </div>
      <div class="perf-filter cafe24-utm-filter">
        <label class="cafe24-date">채널
          <select data-cafe="ca-ad">
            <option value="">전체</option>
            ${chanList.map((name) => `<option value="${escapeHtml(name)}"${name === caAd ? ' selected' : ''}>
              ${escapeHtml(name)} (${num(chans[name])})</option>`).join('')}
          </select></label>
        <label class="cafe24-date">세부항목
          <input type="search" data-cafe="ca-content" list="cafe24-ca-contents" value="${escapeHtml(caContent)}"
            placeholder="세부항목 일부 (예: 소재 이름)" autocomplete="off"></label>
        <datalist id="cafe24-ca-contents">${contents.map((one) => `<option value="${escapeHtml(one)}">`).join('')}</datalist>
        ${caAd || caContent ? '<button type="button" class="perf-chip" data-cafe="ca-clear">거르기 풀기</button>' : ''}
      </div>
      <div data-cafe="ca-body">${caBody()}</div>
      <p class="perf-note">카페24 애널리틱스 '광고 유입 상세 분석'(기여기간 30일)과 같은 숫자입니다. 유입수는 날짜별 값을 더한 것이라
        화면의 '조회 기간 전체' 보다 조금 많을 수 있습니다.
        ${ca.lastRun ? `마지막 적재 <b>${escapeHtml(String(ca.lastRun).slice(0, 16).replace('T', ' '))}</b>` : ''}</p>
    </div>`;
  };

  // 날짜별 — 막대로 한눈에 보고, 옆에 숫자를 적는다
  const dayTable = () => {
    const rows = (found && found.days) || [];
    if (!rows.length || !found.total.orders) return '';
    const top = Math.max(...rows.map((row) => row.orders), 1);
    return `<div class="tool-card">
      <div class="tool-list-head"><h3>날짜별 <small>정상 주문만</small></h3></div>
      <div class="tool-table-wrap"><table class="tool-table cafe24-table">
        <thead><tr><th>날짜</th><th>주문 건수</th><th class="perf-num">판매 수량</th><th class="perf-num">매출</th></tr></thead>
        <tbody>${rows.slice().reverse().map((row) => `<tr>
          <td>${escapeHtml(row.day)}</td>
          <td><span class="cafe24-bar"><i style="width:${(row.orders / top) * 100}%"></i></span>
            <b class="cafe24-bar-num">${num(row.orders)}</b></td>
          <td class="perf-num">${num(row.qty)}</td>
          <td class="perf-num">${won(row.amount)}</td>
        </tr>`).join('')}</tbody>
      </table></div>
    </div>`;
  };

  const result = () => {
    if (state === 'loading') return '<div class="tool-card page-loading">세는 중…</div>';
    if (state === 'error') return `<p class="perf-warn">${escapeHtml(error)}</p>`;
    if (state !== 'ready' || !found) return '';
    if (found.notice) return `<p class="perf-warn">${escapeHtml(found.notice)}</p>`;
    const total = found.total;
    const outside = found.dataSince && (since < found.dataSince || until > found.dataUntil)
      ? `<p class="perf-warn">시트에는 <b>${escapeHtml(found.dataSince)} ~ ${escapeHtml(found.dataUntil)}</b> 주문만 쌓여 있습니다.
        그 밖의 날짜는 0 으로 셉니다 — 지난 기간은 시트 메뉴 UTM → 카페24 → "기간 정해 적재" 로 채워 주세요.</p>` : '';
    if (!found.productCount) {
      return `${outside}<div class="tool-card page-miss"><b>${query ? `'${escapeHtml(query)}' 가 들어간 ` : ''}주문이 없습니다.</b>
        <p>${escapeHtml(since)} ~ ${escapeHtml(until)} 사이에서 찾았습니다. 상품명 한 토막만 넣거나(예: <code>플렌더</code>),
          상품번호를 그대로 넣어 보세요.</p></div>`;
    }
    return `${outside}<div class="tool-card"><div class="page-found-side">
        ${tile('주문 건수', `${num(total.orders)}건`, '같은 주문은 한 번만 셉니다')}
        ${tile('판매 수량', `${num(total.qty)}개`, '')}
        ${tile('매출', won(total.amount), '판매가 × 수량 (할인 전)')}
        ${tile('취소 · 반품', `${num(total.cancelOrders)}건`, `${num(total.cancelQty)}개 · 위 숫자에는 빠져 있습니다`)}
      </div></div>
      ${productTable()}
      ${ordersCard()}
      ${utmTable()}
      ${caTable()}
      ${dayTable()}`;
  };

  const render = () => {
    const busy = state === 'loading';
    cafe24Result.innerHTML = `<div class="tool-head">
        <h2>카페24 결과 <small>자사몰 주문</small></h2>
        <p>상품명이나 상품번호를 넣으면 고른 기간의 주문 건수 · 판매 수량을 셉니다.
          비워 두면 기간 안의 모든 상품을 판매 수량 순으로 보여 줍니다.</p>
      </div>

      <div class="tool-card">
        <div class="perf-filter">
          <div class="perf-search page-search">
            <i data-lucide="package-search"></i>
            <input type="search" data-cafe="q" value="${escapeHtml(query)}"
              placeholder="상품명 또는 상품번호 (쉼표로 여러 개)" autocomplete="off">
          </div>
          <label class="cafe24-date">시작<input type="date" data-cafe="since" value="${since}"></label>
          <label class="cafe24-date">종료<input type="date" data-cafe="until" value="${until}"></label>
          <button type="button" class="tool-add" data-cafe="go"${busy ? ' disabled' : ''}>
            <i data-lucide="search"></i>${busy ? '세는 중…' : '보기'}</button>
          <a class="tool-copy-all" href="${escapeHtml((found && found.url) || SHEET_URL)}" target="_blank" rel="noopener">
            <i data-lucide="external-link"></i>시트에서 보기</a>
        </div>
        <div class="perf-filter page-days">
          <span class="perf-chips">${RANGES.map(([key, name, pick]) => {
    const [a, b] = pick();
    return `<button type="button" class="perf-chip${a === since && b === until ? ' is-on' : ''}"
              data-cafe="range" data-range="${key}"${busy ? ' disabled' : ''}>${name}</button>`;
  }).join('')}</span>
        </div>
        <p class="perf-note">
          ${found && found.lastRun ? `마지막 적재 <b>${escapeHtml(found.lastRun.slice(0, 16))}</b> · ` : ''}
          ${found && found.dataSince ? `시트에 쌓인 주문 ${escapeHtml(found.dataSince)} ~ ${escapeHtml(found.dataUntil)} · ` : ''}
          정상 주문(취소 · 반품 · 교환 제외) 기준 · 주문일 기준
        </p>
      </div>

      ${result()}`;
    lucide.createIcons();
    if (caretAt !== null) {
      const box = cafe24Result.querySelector('[data-cafe="q"]');
      if (box) { box.focus(); box.setSelectionRange(caretAt, caretAt); }
      caretAt = null;
    }
  };

  cafe24Result.addEventListener('input', (event) => {
    if (event.target.matches('[data-cafe="q"]')) {
      query = event.target.value;
      caretAt = event.target.selectionStart;
    }
    if (event.target.matches('[data-cafe="utm-content"]')) {
      utmContent = event.target.value;
      utmRedraw();
    }
    if (event.target.matches('[data-cafe="ca-content"]')) {
      caContent = event.target.value;
      const body = cafe24Result.querySelector('[data-cafe="ca-body"]');
      if (body) body.innerHTML = caBody();
    }
  });

  // 주문별 목록을 펼치고 접은 것을 기억한다
  cafe24Result.addEventListener('toggle', (event) => {
    if (event.target.matches('.cafe24-orders')) utmOpen = event.target.open;
  }, true);

  cafe24Result.addEventListener('change', (event) => {
    if (event.target.matches('[data-cafe="utm-ad"]')) { utmAd = event.target.value; render(); return; }
    if (event.target.matches('[data-cafe="ca-ad"]')) { caAd = event.target.value; render(); return; }
    if (event.target.matches('[data-cafe="since"]')) { since = event.target.value || since; look(); }
    if (event.target.matches('[data-cafe="until"]')) { until = event.target.value || until; look(); }
  });

  cafe24Result.addEventListener('keydown', (event) => {
    if (event.key === 'Enter' && event.target.matches('[data-cafe="q"]')) look();
  });

  cafe24Result.addEventListener('click', (event) => {
    if (event.target.closest('[data-cafe="go"]')) { look(); return; }
    // 베끼기는 엑셀 받기와 같은 글을 쓴다 (탭으로 나뉘어 있어 시트에 그대로 붙는다)
    const copyBtn = event.target.closest('[data-cafe="utm-copy"], [data-cafe="ca-copy"]');
    if (copyBtn) {
      const text = copyBtn.dataset.cafe === 'utm-copy' ? utmExcelText() : caExcelText();
      if (window.navigator.clipboard?.writeText) window.navigator.clipboard.writeText(text).catch(() => {});
      else window.prompt('복사하세요', text);
      copyBtn.classList.add('is-copied');
      window.setTimeout(() => copyBtn.classList.remove('is-copied'), 1200);
      return;
    }
    if (event.target.closest('[data-cafe="utm-excel"]')) {
      perfDownload(`카페24_유입광고_${since}_${until}.csv`, utmExcelText());
      return;
    }
    if (event.target.closest('[data-cafe="ca-excel"]')) {
      perfDownload(`카페24_애널리틱스30일_${since}_${until}.csv`, caExcelText());
      return;
    }
    if (event.target.closest('[data-cafe="utm-clear"]')) { utmAd = ''; utmContent = ''; render(); return; }
    if (event.target.closest('[data-cafe="ca-clear"]')) { caAd = ''; caContent = ''; render(); return; }
    const range = event.target.closest('[data-cafe="range"]');
    if (range) {
      const picked = RANGES.find(([key]) => key === range.dataset.range);
      if (picked) [since, until] = picked[2]();
      look();
      return;
    }
    const pick = event.target.closest('[data-cafe="pick"]');
    if (pick && pick.dataset.q) { query = pick.dataset.q; look(); }
  });

  // 메뉴를 처음 열 때 한 번만 부른다 (화면을 열지 않은 사람까지 시트를 읽게 하지 않는다)
  const firstLook = () => { if (state === 'idle' && !cafe24Result.hidden) look(); };
  new MutationObserver(firstLook).observe(cafe24Result, { attributes: true, attributeFilter: ['hidden'] });
  render();
  firstLook();
}

const eventResult = document.querySelector('#event-result');
if (eventResult) {
  /* 판매채널 추이 — 달 하나를 골라 그 달의 프로모션을 한 줄씩 본다.
     왼쪽 칸(프로모션명 · 라이브기간 · 광고기간)은 월별 예산에서 오고,
     오른쪽 지표는 전매체 검색에서 내려받은 파일을 붙이면 채워진다.
     SKU 가 달라도 프로모션명이 같으면 한 줄이다 — 이름 하나가 행사 하나라서다.

     **판매채널은 맨 앞 칸에 손으로 적는다.** 월별 예산에는 적는 칸이 없어 사람만 아는 값이라,
     적은 값은 시트('추이판매채널')에 달별로 담아 팀이 같이 본다.

     파일은 **주차마다 하나씩** 붙일 수 있다. 맨 위 줄은 붙인 파일을 다 합친 종합이고,
     줄을 펼치면 [주차별] 에서 파일 하나씩 갈라 보여 준다. */
  const escape = perfEscape;
  const won = perfMoney('KRW');
  const num = perfCount;

  let body = null;                 // 월별 예산에서 온 추이
  let month = '';                  // 보고 있는 달
  let status = 'idle';
  let error = '';
  let files = [];                  // 모든 프로모션에 걸쳐 쓰는 파일들 (이름 규칙으로 붙인다)
  /* 프로모션마다 따로 붙인 파일. 전매체 검색은 **행사 하나씩** 찾아 내려받으므로,
     그 파일은 통째로 그 프로모션의 것이다 — 이름 규칙으로 가릴 것이 없다.
     그래서 그 파일이 있으면 줄을 **그대로** 쓴다 (이게 더 정확하다). */
  const byChannel = {};            // 프로모션명 → [{ name, body }]
  /* '달|프로모션명' → 사람이 적어 둔 것.
     예전에는 판매채널 하나였는데 총판매수 · 총매출 · 사전알림까지 늘었다.
     { channel, sales, rev, alarm, ask, buy } — 숫자 칸은 **빈 글자로 비워 둔다**.
     0(안 팔렸다) 과 '아직 안 적었다' 는 다르고, 0 으로 두면 CPS 가 거짓말을 한다. */
  let manual = {};
  const BLANK_MANUAL = { channel: '', sales: '', rev: '', alarm: false, ask: '', buy: '', phases: {},
    sessions: '', formIn: '' };
  let fileNote = '';
  let open = '';                   // 펼친 프로모션

  /* 붙인 파일을 **브라우저에 담아 둔다.** 새로고침하면 사라지던 것을 [저장] 한 번으로 남긴다.
     시트에 두지 않는 까닭: 전매체 파일은 한 달치가 수백 KB라 시트 칸(5만 자)에 안 들어가고,
     한 사람이 자기 화면에서 붙였다 뺐다 하는 값이라 팀이 같이 볼 값도 아니다.
     (판매채널 이름은 팀이 함께 보는 값이라 지금도 시트에 담는다 — 그것과 다르다)
     담는 것은 **파일뿐**이다. 달 · 펼친 줄처럼 금방 다시 고르는 것은 담지 않는다. */
  const SAVE_KEY = 'minix-trend-files-v1';
  let savedAt = '';                // 마지막으로 담은 시각 (없으면 담은 적 없다)
  let savedMark = '';              // 그때 담은 파일의 표 — 지금과 다르면 '저장 안 됨' 으로 알린다

  // 파일이 바뀌었는지만 알면 되므로 이름과 개수로 가볍게 표를 만든다
  const fileMark = () => JSON.stringify([
    files.map((one) => one.name),
    Object.keys(byChannel).sort().map((key) => [key, (byChannel[key] || []).map((one) => one.name)]),
  ]);

  const restoreFiles = () => {
    let kept = null;
    try { kept = JSON.parse(localStorage.getItem(SAVE_KEY) || 'null'); } catch (error) { kept = null; }
    if (!kept || typeof kept !== 'object') return;
    files = Array.isArray(kept.files) ? kept.files : [];
    Object.keys(kept.byChannel || {}).forEach((key) => { byChannel[key] = kept.byChannel[key]; });
    savedAt = String(kept.at || '');
    savedMark = fileMark();
  };

  const saveFiles = () => {
    const mark = fileMark();
    const empty = !files.length && !Object.keys(byChannel).length;
    try {
      if (empty) localStorage.removeItem(SAVE_KEY);
      else localStorage.setItem(SAVE_KEY, JSON.stringify({ at: new Date().toISOString(), files, byChannel }));
    } catch (error) {
      // 브라우저 저장칸이 꽉 찼을 때가 대부분이다. 무엇을 하면 되는지 함께 적는다.
      fileNote = `<b>담지 못했습니다</b> — ${escape(error.message)} `
        + '(파일이 너무 많으면 안 쓰는 달의 파일을 빼고 다시 저장해 주세요)';
      render();
      return;
    }
    savedAt = empty ? '' : new Date().toISOString();
    savedMark = mark;
    fileNote = empty ? '담아 둔 파일을 비웠습니다.'
      : `파일 ${num(files.length + Object.keys(byChannel)
        .reduce((sum, key) => sum + (byChannel[key] || []).length, 0))}개를 담았습니다 — 새로고침해도 그대로 있습니다.`;
    render();
  };

  // 담을 것이 있는데 아직 안 담았을 때만 단추에 표를 낸다
  const anyFile = () => files.length + Object.keys(byChannel)
    .reduce((sum, key) => sum + (byChannel[key] || []).length, 0);
  const dirty = () => anyFile() > 0 && savedMark !== fileMark();

  const savedText = () => {
    if (!savedAt) return '';
    const when = new Date(savedAt);
    return isNaN(when.getTime()) ? '' : when.toLocaleString('ko-KR');
  };

  // 돈은 통째로 적는다 (줄여 쓰지 않는다). 0 은 '—' 로 둔다 — 0원과 '아직 없음'은 다르다.
  const money = (value) => (Number(value) ? won(value) : '—');

  const monthName = (ym) => `${Number(String(ym).slice(0, 4))}년 ${Number(String(ym).slice(5, 7))}월`;
  const dayText = (value) => String(value || '').slice(5).replace('-', '/');
  const span = (since, until) => {
    if (!since && !until) return '';
    if (since && until && since !== until) return `${dayText(since)}~${dayText(until)}`;
    return dayText(since || until);
  };

  const cellsOf = () => (body ? (body.cells || []).filter((one) => one.month === month) : []);

  // 큰 채널이 위로 (광고비 기준). 달을 바꿔도 기준이 같아 줄이 튀지 않는다.
  const channelRows = () => cellsOf().slice().sort((a, b) => (b.plan - a.plan)
    || String(a.channel).localeCompare(String(b.channel)));

  /* ── 전매체 파일을 판매채널에 붙인다 ────────────────────────────
     광고그룹 이름은 '[행사]_타겟팅_매출채널' 이라 **마지막 토막이 매출채널**이다.
     설정 탭의 행사채널 → 매출채널 표로 되짚어 판매채널과 맞춘다
     (카카오 → kakao · CJ → cj · KOL 라이브 → kolLive …).
     표에 없는 채널(찰스엔터 비밀특가 같은 제휴)은 이름 조각으로 한 번 더 찾는다. */
  const plain = (text) => String(text || '').toLowerCase().replace(/[^0-9a-z가-힣]/g, '');

  const tailOf = (adset) => {
    const parts = String(adset || '').split('_');
    return plain(parts[parts.length - 1] || '');
  };

  // 판매채널 → 그 채널로 볼 매출채널 조각들
  const marksOf = (channel) => {
    const out = [plain(channel)];
    // 제휴처럼 한글 이름이 영문 광고그룹으로 도는 것 (찰스엔터 비밀특가 → charlesenter-secret).
    // 서버가 실사용비를 받을 때 쓰는 그 표를 그대로 준다 — 규칙을 한 군데서만 고친다.
    ((body && body.channelAds) || []).forEach((one) => {
      if (plain(one.channel) === plain(channel) && out.indexOf(plain(one.match)) < 0) {
        out.push(plain(one.match));
      }
    });
    ((body && body.sales) || []).forEach((pair) => {
      const korean = plain(pair[0]);
      const english = plain(pair[1]);
      if (korean && english && plain(channel).indexOf(korean) === 0 && out.indexOf(english) < 0) {
        out.push(english);
      }
    });
    return out.filter(Boolean);
  };

  // 단계 차례. 파일에 적힌 이름 그대로다 (행사별 결과와 같은 말을 쓴다).
  const PHASE_ORDER = ['사전', '당일', '사후', '상시'];

  // 파일 한 개의 줄 — 단계(사전 · 당일 · 사후 · 상시) 줄을 쓰고, 없으면 조회 기간 줄을 쓴다
  const rowsIn = (one) => {
    const phases = (one.phases || []).reduce((all, each) => all.concat(each.rows || []), []);
    return phases.length ? phases : (one.searched || []);
  };

  /* 파일 한 개의 단계 묶음. 단계가 안 적힌 옛 파일은 통째로 한 덩이로 둔다 —
     이름을 '(단계 없음)' 으로 두어, 갈라 볼 수 없다는 것이 표에서 바로 보이게 한다. */
  const phasesIn = (one) => {
    const list = (one.phases || []).filter((each) => (each.rows || []).length);
    if (list.length) return list;
    const rows = one.searched || [];
    if (!rows.length) return [];
    const range = one.range || {};
    return [{ name: '(단계 없음)', since: range.since || '', until: range.until || '', rows: rows }];
  };

  // 파일 한 개가 덮는 기간 (단계가 있으면 단계를 통째로 감싼 것, 없으면 조회 기간)
  const rangeIn = (one) => {
    let since = '';
    let until = '';
    (one.phases || []).forEach((each) => {
      if (each.since && (!since || each.since < since)) since = each.since;
      if (each.until && (!until || each.until > until)) until = each.until;
    });
    const range = one.range || {};
    return { since: since || range.since || '', until: until || range.until || '' };
  };

  const dayCount = (since, until) => {
    if (!since || !until) return 0;
    const from = new Date(`${since}T00:00:00+09:00`).getTime();
    const to = new Date(`${until}T00:00:00+09:00`).getTime();
    if (!from || !to) return 0;
    return Math.round((to - from) / 86400000) + 1;
  };

  /* 파일이 덮는 기간으로 주차 이름을 짓는다. 1~7일이 1주, 8~14일이 2주다
     (달력 주가 아니라 **날짜로 나눈 주** — 팀이 '9월 2주차' 라고 부르는 그 방식).
     한 주가 넘는 파일은 주차로 부를 수 없으니 그렇다고 적는다. 기간은 늘 옆에 적는다. */
  const weekName = (range) => {
    if (!range.since) return '기간 없음';
    if (dayCount(range.since, range.until || range.since) > 8) return '한 주가 넘음';
    const at = Number(String(range.since).slice(5, 7));
    const day = Number(String(range.since).slice(8, 10)) || 1;
    return `${at}월 ${Math.ceil(day / 7)}주`;
  };

  // 공용 파일에서 이 프로모션 줄만 고른다 (프로모션 파일은 통째로 그 프로모션 것이다)
  // 공용 파일의 이 줄이 이 프로모션 것인가 (광고그룹 이름 끝토막 · 이름 조각으로 본다)
  const mineRow = (row, channel) => {
    const marks = marksOf(channel);
    const tail = tailOf(row.adset);
    if (tail && marks.indexOf(tail) >= 0) return true;
    // 제휴처럼 매출채널 표에 없는 것 — 이름 조각이 광고그룹에 들어 있는지 본다
    return marks.some((mark) => mark.length >= 3 && plain(row.adset).indexOf(mark) >= 0);
  };

  const pickRows = (one, channel) => rowsIn(one).filter((row) => mineRow(row, channel));

  /* 프로모션 하나에 붙은 파일들. **파일 하나가 한 구간(주차)** 이다.
     따로 붙인 파일이 있으면 그것만 쓴다 — 공용 파일보다 정확하다. */
  const packsOf = (channel) => {
    const own = byChannel[channel] || [];
    const mine = own.length ? own : files;
    return mine.map((one) => ({
      name: one.name,
      range: rangeIn(one.body),
      rows: paid(own.length ? rowsIn(one.body) : pickRows(one.body, channel)),
    })).sort((a, b) => String(a.range.since).localeCompare(String(b.range.since)));
  };

  /* 광고비가 0원인 줄은 **아예 뺀다.**
     그 기간에 안 돈 광고그룹이라, 두면 매체별 · 캠페인별 목록이 0원짜리로 덮인다.
     안 돈 줄에는 노출 · 클릭 · 전환도 없으므로 빼도 합계가 달라지지 않는다
     (드물게 앞선 기간의 전환이 늦게 붙는 일이 있는데, 그건 광고비 없이 잡힌 값이라
      어느 줄 몫인지 알 수 없어 ROAS 를 부풀리기만 한다). */
  const paid = (rows) => rows.filter((row) => (Number(row.spend) || 0) > 0);

  const rowsFor = (channel) => paid(packsOf(channel).reduce((all, one) => all.concat(one.rows), []));

  // 공용 파일 전체의 줄 (어느 프로모션에도 안 붙은 줄을 찾을 때 쓴다)
  const allRows = () => files.reduce((all, one) => all.concat(rowsIn(one.body)), []);

  /* 판매량 — 행사별 결과가 세는 그 값(구매 수)이다.
     conv(= 전매체의 '결과') 는 그 줄의 **목표 전환**이라 줄마다 뜻이 다르다 —
     알람 신청으로 최적화한 캠페인은 신청 수가, 구매 캠페인은 구매 수가 들어 있어
     한 표에서 더하면 무엇을 센 값인지 알 수 없다. 그래서 총합은 판매량으로 센다.
     purchase 를 안 담던 옛 파일은 conv 로 물러선다 (그때는 conv 가 구매 수였다). */
  const buyOf = (row) => Number(row.purchase !== undefined && row.purchase !== null
    ? row.purchase : row.conv) || 0;

  const sumOf = (rows) => rows.reduce((into, row) => ({
    spend: into.spend + (Number(row.spend) || 0),
    imp: into.imp + (Number(row.imp) || 0),
    clk: into.clk + (Number(row.clk) || 0),
    conv: into.conv + (Number(row.conv) || 0),
    buy: into.buy + buyOf(row),
    rev: into.rev + (Number(row.rev) || 0),
    media: into.media.indexOf(row.sourceName) < 0 ? into.media.concat(row.sourceName) : into.media,
  }), { spend: 0, imp: 0, clk: 0, conv: 0, buy: 0, rev: 0, media: [] });

  const ratio = (top, bottom) => (bottom > 0 ? top / bottom : null);
  const pctText = (value) => (value === null ? '—' : perfPercent(value));
  const moneyText = (value) => (value === null ? '—' : won(Math.round(value)));

  /* 지표 차례는 **한 군데서 정한다** — 이 화면의 표가 셋(프로모션 줄 · 주차별 · 상세)이라
     따로 적어 두면 곧 서로 어긋난다. 이름과 계산을 짝지어 두고 모두 이 목록을 쓴다.
     차례: 광고비 → 전환수 → 전환값 → ROAS → CPS → CVR → CPM → CPC → CTR */
  /* 판매량 · 판매전환값으로 센다 (행사별 결과와 같은 기준).
     ROAS = 판매전환값 ÷ 광고비 · CPS = 광고비 ÷ 판매량 · CVR = 판매량 ÷ 클릭.
     차례는 **받은 값 먼저, 셈한 값 나중**이다 —
       광고비 · 판매전환값 · 노출 · 클릭 · 판매량   (매체가 준 그대로)
       CPS · ROAS · CVR · CPC · CTR · CPM          (위 값으로 우리가 센 것) */
  const METRICS = [
    { name: '광고비', cell: (one) => money(one.spend) },
    { name: '판매전환값', cell: (one) => money(one.rev) },
    { name: '노출', cell: (one) => (one.imp ? num(one.imp) : '—') },
    { name: '클릭', cell: (one) => (one.clk ? num(one.clk) : '—') },
    { name: '판매량', cell: (one) => (one.buy ? num(one.buy) : '—') },
    /* 사전알림 프로모션은 **CPA** 로 센다.
       그런 캠페인은 신청을 받는 것이 목표라 구매가 거의 안 잡힌다 — CPS 를 그대로 두면
       '한 건에 수십만 원' 처럼 보인다. 결과(그 줄이 최적화한 전환 = 신청)로 나눈다. */
    { name: 'CPS', alarmName: 'CPA',
      cell: (one, alarm) => moneyText(ratio(one.spend, alarm ? one.conv : one.buy)) },
    { name: 'ROAS', cell: (one) => (one.spend ? perfRoas(ratio(one.rev, one.spend) || 0) : '—') },
    { name: 'CVR', cell: (one) => pctText(ratio(one.buy, one.clk)) },
    { name: 'CPC', cell: (one) => moneyText(ratio(one.spend, one.clk)) },
    { name: 'CTR', cell: (one) => pctText(ratio(one.clk, one.imp)) },
    { name: 'CPM', cell: (one) => moneyText(ratio(one.spend * 1000, one.imp)) },
  ];
  // alarm 을 주면 CPS 자리가 CPA 로 바뀐다 (머리글도 값도 함께)
  const metricHeads = (alarm) => METRICS.map((one) => `<th class="perf-num">${escape(alarm && one.alarmName
    ? one.alarmName : one.name)}</th>`).join('');
  const metricRow = (sum, alarm) => METRICS.map((one) => `<td class="perf-num">${one.cell(sum, alarm)}</td>`).join('');

  /* 집행매체는 요약 줄에서 뺐다 — 매체가 넷이면 이름만 한 줄을 채워 정작 숫자가 밀렸다.
     대신 줄을 펼치면 [매체별] 에서 매체마다 숫자와 함께 본다. */
  const HEAD = ['판매채널', '프로모션명', '라이브기간', '광고기간']
    .concat(METRICS.map((one) => one.name)).concat(['파일']);
  const HEAD_NUM_FROM = 4;         // 이 칸부터 숫자다 (오른쪽 맞춤)

  const metricCells = (got) => {
    if (!got) return `<td class="tr-none" colspan="${HEAD.length - HEAD_NUM_FROM}">파일을 붙이면 채워집니다</td>`;
    return metricRow(got);
  };

  /* ── 판매채널 하나를 펼쳐 본다 ──────────────────────────────────
     파일에는 광고그룹 줄까지만 들어 있다. 게재지면 · 연령 · 성별 · 소재는
     **누를 때** 매체에 직접 물어본다 (파일에 담아 온 번호로 부른다).
     그래서 파일이 작게 유지되고, 값도 늘 최신이다.
     대신 부를 때마다 몇 초 걸리므로 **탭을 누른 것만** 묻고 받아 둔 것은 다시 안 묻는다. */
  const TABS = [
    /* 앞의 셋은 **매체에 묻지 않는다** — 이미 붙여 둔 파일을 갈라 놓기만 하면 된다.
       그래서 누르는 즉시 그려진다. 뒤의 넷은 매체에 물어보느라 몇 초 걸린다. */
    { key: 'phase', name: '단계별' },
    { key: 'media', name: '매체별' },
    { key: 'week', name: '주차별' },
    { key: 'placement', name: '게재지면' },
    { key: 'age', name: '연령대' },
    { key: 'gender', name: '성별' },
    { key: 'creative', name: '소재별' },
  ];
  // 쪼개 보기를 주는 매체 (네이버 GFA · 검색광고는 그 길이 없다)
  const SPLITS = ['meta', 'google', 'kakao'];

  // 펼치면 먼저 보이는 탭. 행사별 결과와 같이 **단계별**로 연다.
  let tab = 'phase';
  const got = {};          // '프로모션|탭' → { status, rows, notes }

  const slotOf = (channel, key) => `${channel}|${key}`;

  /* 상세를 물어볼 기간. 붙인 파일이 여럿(주차별)이면 **통째로 감싼 기간**이다.
     파일이 없거나 기간이 안 적힌 옛 파일이면 월별 예산에 적힌 광고기간을 쓴다. */
  const rangeFor = (channel) => {
    let since = '';
    let until = '';
    packsOf(channel).forEach((one) => {
      if (one.range.since && (!since || one.range.since < since)) since = one.range.since;
      if (one.range.until && (!until || one.range.until > until)) until = one.range.until;
    });
    if (!since || !until) {
      const cell = cellsOf().filter((one) => one.channel === channel)[0] || {};
      since = since || cell.since || '';
      until = until || cell.until || '';
    }
    return { since: since, until: until };
  };

  // 그 채널이 어느 매체 · 계정 · 광고그룹에 걸려 있나 (번호가 있는 줄만)
  const spotsOf = (channel) => {
    const out = [];
    rowsFor(channel).forEach((row) => {
      if (!row.account || !row.id) return;
      const mark = `${row.source}|${row.account}|${row.id}`;
      if (!out.some((one) => one.mark === mark)) {
        out.push({ mark: mark, source: row.source, sourceName: row.sourceName,
          account: row.account, adset: row.id, name: row.adset });
      }
    });
    return out;
  };

  const askDetail = (channel, key, again) => {
    // 단계별 · 매체별 · 주차별은 붙인 파일로 그린다 — 물어볼 것이 없다
    if (key === 'phase' || key === 'media' || key === 'week') return;
    const slot = slotOf(channel, key);
    if (got[slot] && !again) return;
    const spots = spotsOf(channel);
    const range = rangeFor(channel);

    // 왜 못 묻는지 먼저 말해 준다. 예전에는 그냥 빈 표가 나와 까닭을 알 수 없었다.
    const stop = (why) => {
      got[slot] = { status: 'ready', rows: [], notes: [why], range: range };
      render();
    };
    if (!spots.length) {
      stop(packsOf(channel).length
        ? '붙인 파일에 광고그룹 번호가 없습니다 — 전매체에서 파일을 다시 내려받아 주세요.'
        : '이 프로모션에 붙은 파일이 없습니다 — 전매체 파일을 먼저 붙여 주세요.');
      return;
    }
    if (!range.since || !range.until) {
      stop('물어볼 기간을 알 수 없습니다 — 파일에 조회 기간이 없고, 월별 예산에도 광고기간이 비어 있습니다.');
      return;
    }

    got[slot] = { status: 'loading', rows: [], notes: [], range: range };
    render();

    const notes = [];
    const noSplit = [];
    const mine = spots.filter((one) => {
      if (key !== 'creative' && SPLITS.indexOf(one.source) < 0) {
        if (noSplit.indexOf(one.sourceName) < 0) noSplit.push(one.sourceName);
        return false;
      }
      return true;
    });
    if (noSplit.length) notes.push(`${noSplit.join(' · ')} 는 쪼개 보기를 주지 않습니다.`);
    if (!mine.length) {
      got[slot] = { status: 'ready', rows: [], notes: notes, range: range };
      render();
      return;
    }

    Promise.all(mine.map((one) => askSheet(key === 'creative'
      ? { action: `${one.source}Creatives`, account: one.account, adset: one.adset,
        since: range.since, until: range.until }
      : { action: `${one.source}Breakdown`, account: one.account, adset: one.adset,
        breakdown: key, since: range.since, until: range.until })
      .then((found) => ((key === 'creative' ? found.creatives : found.rows) || [])
        .map((row) => ({ ...row, sourceName: one.sourceName })))
      .catch((reason) => {
        notes.push(`${one.sourceName} · ${one.name} — ${reason.message}`);
        return [];
      }))).then((packs) => {
      const rows = packs.reduce((into, each) => into.concat(each), []);
      got[slot] = { status: 'ready', rows: rows, notes: notes, range: range };
      render();
    });
  };

  // 같은 이름끼리 더한다 (매체가 여럿이면 같은 '피드' 가 여러 줄로 온다)
  const mergeRows = (rows) => {
    const by = {};
    rows.forEach((row) => {
      const name = String(row.name || '(알 수 없음)') + (row.series ? ` · ${row.series}` : '');
      if (!by[name]) by[name] = { name: name, spend: 0, impressions: 0, clicks: 0, linkClicks: 0, purchase: 0, results: 0, revenue: 0 };
      const into = by[name];
      into.spend += Number(row.spend) || 0;
      into.impressions += Number(row.impressions) || 0;
      into.clicks += Number(row.clicks) || 0;
      into.linkClicks += Number(row.linkClicks) || 0;
      into.purchase += Number(row.purchase) || 0;
      into.results += Number(row.results) || 0;
      into.revenue += Number(row.revenue) || 0;
    });
    return Object.keys(by).map((name) => by[name]).sort((a, b) => b.spend - a.spend);
  };

  const splitTable = (rows) => {
    const merged = mergeRows(rows);
    if (!merged.length) return '<p class="perf-note">받아 온 줄이 없습니다.</p>';
    const chart = vizBars(merged.map((one) => ({ name: one.name, value: one.spend })),
      (value) => won(value), '광고비');
    return `${chart}
      <div class="tool-table-wrap"><table class="tool-table tr-split">
        <thead><tr><th>이름</th><th class="perf-num">광고비</th><th class="perf-num">노출</th>
          <th class="perf-num">클릭</th><th class="perf-num">전환수</th><th class="perf-num">전환값</th>
          <th class="perf-num">ROAS</th><th class="perf-num">CPS</th><th class="perf-num">CTR</th></tr></thead>
        <tbody>${merged.map((one) => `<tr>
          <td>${escape(one.name)}</td>
          <td class="perf-num">${money(one.spend)}</td>
          <td class="perf-num">${num(one.impressions)}</td>
          <td class="perf-num">${num(one.linkClicks || one.clicks)}</td>
          <td class="perf-num">${one.purchase ? num(one.purchase) : '—'}</td>
          <td class="perf-num">${money(one.revenue)}</td>
          <td class="perf-num">${one.spend ? perfRoas(ratio(one.revenue, one.spend) || 0) : '—'}</td>
          <td class="perf-num">${moneyText(ratio(one.spend, one.purchase))}</td>
          <td class="perf-num">${pctText(ratio(one.linkClicks || one.clicks, one.impressions))}</td>
        </tr>`).join('')}</tbody>
      </table></div>`;
  };

  const creativeCards = (rows) => {
    const shown = rows.slice().sort((a, b) => (Number(b.spend) || 0) - (Number(a.spend) || 0)).slice(0, 24);
    if (!shown.length) return '<p class="perf-note">받아 온 소재가 없습니다.</p>';
    return `<div class="tr-cuts">${shown.map((one) => `<figure class="tr-cut">
      ${one.thumbnail ? `<img src="${escape(one.thumbnail)}" alt="" loading="lazy">` : '<span class="tr-cut-none">미리보기 없음</span>'}
      <figcaption>
        <b>${escape(one.name || one.id)}</b>
        <small>${escape(one.sourceName || '')}</small>
        <em>${money(one.spend)} · 전환 ${one.purchase ? num(one.purchase) : 0} · ROAS ${one.spend ? perfRoas(ratio(one.revenue, one.spend) || 0) : '—'}</em>
      </figcaption>
    </figure>`).join('')}</div>`;
  };

  /* 주차별 — 붙인 파일 하나가 한 줄이다. 맨 위 줄(종합)은 이 줄들을 다 합친 값이다.
     매체에 묻지 않으므로 기다릴 것이 없고, 파일을 붙이는 대로 바로 늘어난다. */
  const weekTable = (channel) => {
    const alarm = isAlarm(channel);
    const packs = packsOf(channel);
    if (!packs.length) {
      return '<p class="perf-note">붙인 전매체 파일이 없습니다 — 주차마다 그 주만 조회해 '
        + '내려받은 파일을 붙이면 여기서 주차별로 갈라 보여 드립니다.</p>';
    }
    const lines = packs.map((one) => ({ ...one, sum: sumOf(one.rows) }));
    /* 합계는 **줄을 다 더해 다시 계산한다** — 주차별 ROAS · CPS 를 평균 내면 틀린다
       (광고비가 큰 주가 더 무겁다). 그래서 원래 줄을 통째로 모아 한 번에 센다. */
    const whole = sumOf(packs.reduce((all, one) => all.concat(one.rows), []));
    const wide = { since: '', until: '' };
    packs.forEach((one) => {
      if (one.range.since && (!wide.since || one.range.since < wide.since)) wide.since = one.range.since;
      if (one.range.until && (!wide.until || one.range.until > wide.until)) wide.until = one.range.until;
    });
    return `<div class="tool-table-wrap"><table class="tool-table tr-split">
        <thead><tr><th>주차</th><th>기간</th><th>파일</th>${metricHeads(alarm)}</tr></thead>
        <tbody>
          <tr class="tr-sum">
            <td><b>합계</b></td>
            <td>${escape(span(wide.since, wide.until)) || '<span class="tool-blank">—</span>'}</td>
            <td class="tr-week-file">${num(packs.length)}개 파일</td>
            ${metricRow(whole, alarm)}
          </tr>
          ${lines.map((one) => `<tr>
          <td><b>${escape(weekName(one.range))}</b></td>
          <td>${escape(span(one.range.since, one.range.until)) || '<span class="tool-blank">—</span>'}</td>
          <td class="tr-week-file">${escape(one.name)}</td>
          ${metricRow(one.sum, alarm)}
        </tr>`).join('')}</tbody>
      </table></div>
      ${packs.length === 1 ? '<p class="perf-note">파일이 하나라 합계와 같습니다 — 주차마다 따로 내려받아 붙이면 줄이 늘어납니다.</p>' : ''}`;
  };

  /* 단계별 — 사전 · 당일 · 사후 · 상시. 행사별 결과와 같은 갈래다.
     파일마다 단계가 따로 적혀 있으므로, 붙인 파일을 모두 훑어 단계 이름으로 모은다
     (주차별로 여러 개를 붙였으면 같은 단계끼리 합쳐진다). */
  const phasePacks = (channel) => {
    const own = byChannel[channel] || [];
    const mine = own.length ? own : files;
    const bucket = {};
    mine.forEach((file) => {
      phasesIn(file.body).forEach((each) => {
        const rows = paid(own.length ? (each.rows || []) : (each.rows || []).filter((row) => mineRow(row, channel)));
        if (!rows.length) return;
        const name = String(each.name || '(단계 없음)');
        if (!bucket[name]) bucket[name] = { name: name, since: '', until: '', rows: [] };
        const one = bucket[name];
        if (each.since && (!one.since || each.since < one.since)) one.since = each.since;
        if (each.until && (!one.until || each.until > one.until)) one.until = each.until;
        one.rows = one.rows.concat(rows);
      });
    });
    return Object.keys(bucket).sort((a, b) => {
      const one = PHASE_ORDER.indexOf(a);
      const two = PHASE_ORDER.indexOf(b);
      return (one < 0 ? 99 : one) - (two < 0 ? 99 : two);
    }).map((name) => bucket[name]);
  };

  const phaseTable = (channel) => {
    const alarm = isAlarm(channel);
    // 줄로 갈린 채널은 여기서 안 적는다 (typedBar 와 같은 까닭)
    const splitHere = !!typedOf(channel).split;
    const packs = phasePacks(channel);
    if (!packs.length) {
      return '<p class="perf-note">붙인 전매체 파일이 없습니다 — 전매체 검색에서 단계 날짜를 '
        + '적고 내려받은 파일을 붙이면 사전 · 당일 · 사후로 갈라 보여 드립니다.</p>';
    }
    const lines = packs.map((one) => {
      const typed = phaseTyped(channel, one.name);
      return { ...one, typed: typed, sum: withTyped(sumOf(one.rows), typed) };
    });
    /* 합계는 **줄을 다 더해 다시 계산한다** — 단계별 ROAS · CPS 를 평균 내면 틀린다
       (광고비가 큰 단계가 더 무겁다). 원래 줄을 통째로 모아 한 번에 센다.
       판매수 · 매출은 손으로 적은 단계가 섞일 수 있어 **단계별 값을 더한다** —
       그래야 합계가 화면에 보이는 줄들과 맞는다. */
    const whole = sumOf(packs.reduce((all, one) => all.concat(one.rows), []));
    whole.buy = lines.reduce((sum, one) => sum + (Number(one.sum.buy) || 0), 0);
    whole.rev = lines.reduce((sum, one) => sum + (Number(one.sum.rev) || 0), 0);
    const anyTyped = lines.some((one) => one.typed.sales !== '' || one.typed.rev !== '');
    return `<div class="tool-table-wrap"><table class="tool-table tr-split">
        <thead><tr><th>단계</th><th>기간</th>${metricHeads(alarm)}
          <th class="perf-num tr-typed-head">적은 판매수</th><th class="perf-num tr-typed-head">적은 매출</th></tr></thead>
        <tbody>
          <tr class="tr-sum"><td><b>합계</b></td><td>—</td>${metricRow(whole, alarm)}
            <td class="perf-num" colspan="2">${anyTyped ? '적은 값으로 셌습니다' : '<span class="tool-blank">—</span>'}</td></tr>
          ${lines.map((one) => `<tr>
          <td><b>${escape(one.name)}</b></td>
          <td>${escape(span(one.since, one.until)) || '<span class="tool-blank">—</span>'}</td>
          ${metricRow(one.sum, alarm)}
          <td class="perf-num"><input type="text" inputmode="numeric" class="tr-phase-in"
            data-tr="phase" data-key="sales" data-phase="${escape(one.name)}"
            data-channel="${escape(channel)}" value="${escape(numText(one.typed.sales))}" placeholder="—"${splitHere ? ' readonly' : ''}></td>
          <td class="perf-num"><input type="text" inputmode="numeric" class="tr-phase-in"
            data-tr="phase" data-key="rev" data-phase="${escape(one.name)}"
            data-channel="${escape(channel)}" value="${escape(numText(one.typed.rev))}" placeholder="—"${splitHere ? ' readonly' : ''}></td>
        </tr>`).join('')}</tbody>
      </table></div>
      ${packs.length === 1 && packs[0].name === '(단계 없음)'
    ? '<p class="perf-note">이 파일에는 단계 날짜가 없습니다 — 전매체 검색에서 사전 · 당일 · 사후 날짜를 적고 다시 내려받아 주세요.</p>' : ''}`;
  };

  /* 매체별 — 요약 줄에서 뺀 집행매체를 여기서 숫자와 함께 본다.
     이것도 파일만 있으면 되므로 매체에 묻지 않는다.
     매체 이름을 누르면 그 아래 **캠페인**까지 펼친다. 매체 합계만 보면
     '메타가 비싸다' 까지밖에 못 말하는데, 대개 비싼 것은 그 안의 캠페인 하나다. */
  let openMedia = '';   // '프로모션|매체' — 펼친 매체 하나

  const mediaTable = (channel) => {
    const alarm = isAlarm(channel);
    const rows = rowsFor(channel);
    if (!rows.length) return '<p class="perf-note">붙인 전매체 파일이 없습니다.</p>';
    const bucket = {};
    rows.forEach((row) => {
      const name = String(row.sourceName || '(매체 미상)');
      if (!bucket[name]) bucket[name] = [];
      bucket[name].push(row);
    });
    const lines = Object.keys(bucket).map((name) => ({ name: name, sum: sumOf(bucket[name]) }))
      .sort((a, b) => b.sum.spend - a.sum.spend);   // 광고비가 큰 매체가 위로
    const whole = sumOf(rows);

    /* 매체 하나 안의 캠페인들. 광고그룹이 여럿이면 캠페인 하나로 합친다 —
       여기서 보고 싶은 것은 "어느 캠페인이 비싼가" 이지 광고그룹 목록이 아니다.
       캠페인 이름이 안 담긴 옛 파일은 광고그룹 이름으로 물러선다. */
    const campsOf = (name) => {
      const inside = {};
      bucket[name].forEach((row) => {
        const key = String(row.campaign || row.adset || '(캠페인 미상)');
        if (!inside[key]) inside[key] = [];
        inside[key].push(row);
      });
      return Object.keys(inside).map((key) => ({ name: key, sum: sumOf(inside[key]) }))
        .sort((a, b) => b.sum.spend - a.sum.spend);
    };

    return `<div class="tool-table-wrap"><table class="tool-table tr-split">
        <thead><tr><th>매체 · 캠페인</th>${metricHeads(alarm)}</tr></thead>
        <tbody>
          <tr class="tr-sum"><td><b>합계</b></td>${metricRow(whole, alarm)}</tr>
          ${lines.map((one) => {
    const key = `${channel}|${one.name}`;
    const isOpen = openMedia === key;
    const camps = isOpen ? campsOf(one.name) : [];
    return `<tr class="tr-mrow${isOpen ? ' is-open' : ''}" data-tr="media" data-key="${escape(key)}">
          <td class="tr-mname"><i data-lucide="chevron-right"></i><b>${escape(one.name)}</b></td>
          ${metricRow(one.sum, alarm)}
        </tr>`
      + camps.map((each) => `<tr class="tr-camp">
          <td class="tr-cname">${escape(each.name)}</td>
          ${metricRow(each.sum, alarm)}
        </tr>`).join('');
  }).join('')}</tbody>
      </table></div>`;
  };

  /* 사람이 적는 칸. 매체가 주는 값이 아니라 **판매처에서 세는 값**이다.
     광고가 보고하는 전환은 어트리뷰션이 붙은 값이라 실제로 팔린 수와 다르다 —
     그 둘을 나란히 두고 보려고 여기에 적는다.
     적은 값은 시트(추이판매채널)에 달별로 담겨 팀이 같이 본다. */
  const numText = (value) => (value === '' || value === null || value === undefined ? '' : num(value));

  const typedBar = (channel) => {
    const one = typedOf(channel);
    /* 같은 판매채널로 적힌 줄이 여럿이면 **행사별 결과에서 줄마다** 적는다
       (더 플렌더MAX 와 mini 는 판매처에서 센 수가 다르다). 여기 값은 그 줄들을
       합친 것이라 읽기만 한다 — 여기서 적게 두면 줄 값이 그 한 칸에 눌려 사라진다. */
    const split = !!one.split;
    const box = (key, name, hint) => `<label class="tr-typed${split ? ' is-sum' : ''}"
      title="${escape(split ? `${name} — 행사별 결과에서 줄마다 적은 값을 합친 것입니다 (여기서는 못 고칩니다)` : hint)}">${escape(name)}
      <input type="text" inputmode="numeric" data-tr="typed" data-key="${key}"
        data-channel="${escape(channel)}" value="${escape(numText(one[key]))}" placeholder="—"${split ? ' readonly' : ''}></label>`;
    return `<div class="tr-typed-bar">
      ${box('sales', '총 판매수', '판매처에서 센 실제 판매 건수 (광고가 보고한 전환수와 다릅니다)')}
      ${box('rev', '총 매출', '판매처에서 센 실제 매출 (광고가 보고한 판매전환값과 다릅니다)')}
      <label class="tr-typed tr-alarm" title="${split ? '행사별 결과에서 줄마다 적고 있습니다 (여기서는 못 고칩니다)' : '사전알림을 받은 행사면 켜 주세요 — 아래 표의 CPS 가 CPA 로 바뀝니다'}">
        <input type="checkbox" data-tr="alarm" data-channel="${escape(channel)}"${one.alarm ? ' checked' : ''}${split ? ' disabled' : ''}>사전알림</label>
      ${one.alarm ? box('ask', '사전알림 신청수', '사전알림을 신청한 사람 수') : ''}
      ${one.alarm ? box('buy', '사전알림 유저 구매수', '사전알림을 신청한 사람 중 실제로 산 수') : ''}
      ${one.alarm ? `<span class="tr-typed-note">사전알림 행사라 아래 표는 <b>CPA</b>(광고비 ÷ 결과) 로 셉니다</span>` : ''}
      ${split ? `<span class="tr-typed-note">이 값은 <b>행사별 결과</b>에서 SKU 줄마다 적은 것을 합친 것입니다 — 고치려면 그 화면에서요.</span>` : ''}
    </div>`;
  };

  const detailCard = (channel) => {
    const slot = slotOf(channel, tab);
    const pack = got[slot];
    // 파일만으로 그리는 탭 — 매체에 묻지 않으니 기다릴 것이 없다
    const offline = { phase: phaseTable, media: mediaTable, week: weekTable }[tab];
    const inside = offline ? offline(channel)
      : !pack ? '<p class="perf-note">누르면 매체에 물어봅니다.</p>'
        : pack.status === 'loading' ? '<p class="perf-note">매체에서 받는 중… (몇 초 걸립니다)</p>'
          : (tab === 'creative' ? creativeCards(pack.rows) : splitTable(pack.rows));
    // 어느 기간을 물었는지 늘 보여 준다 — 값이 비면 대개 기간이 어긋난 것이다
    const asked = pack && pack.range && pack.range.since
      ? `<span class="tr-asked">${escape(pack.range.since)} ~ ${escape(pack.range.until)}</span>` : '';
    const notes = offline ? [] : ((pack && pack.notes) || []);
    return `<div class="tr-detail">
      ${typedBar(channel)}
      <div class="tr-tabs">${TABS.map((one) => `<button type="button" data-tr="tab" data-tab="${one.key}"
        class="${one.key === tab ? 'is-on' : ''}">${escape(one.name)}</button>`).join('')}
        ${asked}
        ${offline ? '' : `<button type="button" class="tr-redo" data-tr="redo" data-channel="${escape(channel)}"
          title="매체에 다시 묻기"><i data-lucide="rotate-ccw"></i></button>`}</div>
      ${notes.map((one) => `<p class="perf-note bg-note-bad">${escape(one)}</p>`).join('')}${inside}
    </div>`;
  };

  /* 사람이 적어 둔 판매채널. 그 달에 적은 것이 없으면 **지난달 값을 이어받아** 보여 준다
     (프로모션은 달이 바뀌어도 대개 같은 채널에서 돈다). 이어받은 값은 옅게 적고,
     한 번 고치거나 그대로 저장하면 그 달 값으로 굳는다. */
  /* 이 화면은 **판매채널 단위**다. 행사별 결과는 줄마다 적으므로
     (더 플렌더MAX · mini 가 다 카카오면 줄이 둘) 여기서 합쳐 본다.

     줄 번호가 붙은 줄이 하나라도 있으면 **그것들만** 센다 — 번호가 빈 줄은 줄로
     가르기 전의 총합이라, 같이 세면 두 배가 된다.
     '그렇다/아니다' 인 값(판매채널 이름 · 사전알림)은 하나라도 있으면 그것을 쓴다. */
  const trendPlus = (a, b) => (a === '' ? b : (b === '' ? a : Number(a) + Number(b)));

  const trendManual = (list) => {
    const split = {};
    (list || []).forEach((one) => {
      if (one && one.rowId) split[`${one.month}|${one.promo}`] = true;
    });
    const out = {};
    const tidy = (value) => (value === undefined || value === null ? '' : value);
    (list || []).forEach((one) => {
      const key = `${one.month}|${one.promo}`;
      if (split[key] && !one.rowId) return;   // 줄로 가르기 전의 총합은 버린다
      const fresh = {
        channel: String(one.channel || ''),
        sales: tidy(one.sales),
        rev: tidy(one.rev),
        alarm: !!one.alarm,
        ask: tidy(one.ask),
        buy: tidy(one.buy),
        phases: (one.phases && typeof one.phases === 'object') ? { ...one.phases } : {},
        /* 행사별 결과에서 적는 칸. 여기서는 안 보여 주지만 들고 있다 그대로
           돌려보낸다 — 안 그러면 이 화면에서 한 글자만 고쳐도 그 값이 지워진다. */
        sessions: tidy(one.sessions),
        formIn: tidy(one.formIn),
      };
      fresh.split = !!split[key];   // 행사별 결과에서 줄마다 적고 있는 채널이다
      const kept = out[key];
      if (!kept) { out[key] = fresh; return; }
      ['sales', 'rev', 'ask', 'buy', 'sessions', 'formIn'].forEach((name) => {
        kept[name] = trendPlus(kept[name], fresh[name]);
      });
      kept.alarm = kept.alarm || fresh.alarm;
      if (!kept.channel) kept.channel = fresh.channel;
      Object.keys(fresh.phases).forEach((name) => {
        const was = kept.phases[name] || { sales: '', rev: '' };
        const got = fresh.phases[name] || {};
        kept.phases[name] = { sales: trendPlus(tidy(was.sales), tidy(got.sales)),
          rev: trendPlus(tidy(was.rev), tidy(got.rev)) };
      });
    });
    return out;
  };

  const manualNow = (promo) => manual[`${month}|${promo}`] || null;

  /* 판매채널만 이어받는다. 총판매수 · 총매출 · 사전알림은 **그 달의 값**이라
     지난달 것을 끌어오면 안 된다 (9월 매출이 10월 칸에 뜨면 거짓말이 된다). */
  const manualOf = (promo) => {
    const now = manualNow(promo);
    if (now && now.channel !== undefined) return { value: now.channel, from: month };
    const before = ((body && body.months) || []).filter((ym) => ym < month).sort();
    for (let at = before.length - 1; at >= 0; at -= 1) {
      const found = manual[`${before[at]}|${promo}`];
      if (found && found.channel) return { value: found.channel, from: before[at] };
    }
    return { value: '', from: '' };
  };

  // 그 달에 적어 둔 것 (없으면 빈 것). 이어받지 않는 칸들은 이것만 본다.
  const typedOf = (promo) => ({ ...BLANK_MANUAL, ...(manualNow(promo) || {}),
    channel: manualOf(promo).value });

  /* 단계마다 손으로 적은 판매수 · 매출.
     매체가 보고하는 전환은 어트리뷰션이 붙은 값이라 실제로 팔린 수와 다르다.
     **적어 둔 값이 있으면 그것으로 센다** — 판매량 · 판매전환값은 물론
     거기서 나오는 CPS · ROAS · CVR 까지 같이 바뀐다.
     적은 것이 없으면 매체가 준 값 그대로다 (0 과 '아직 안 적었다' 는 다르다). */
  const phaseTyped = (promo, name) => {
    const one = (typedOf(promo).phases || {})[name] || {};
    return { sales: one.sales === undefined || one.sales === null ? '' : one.sales,
      rev: one.rev === undefined || one.rev === null ? '' : one.rev };
  };

  // 적어 둔 값을 합계 위에 덮는다 (적은 칸만)
  const withTyped = (sum, typed) => {
    const out = { ...sum };
    if (typed.sales !== '') out.buy = Number(typed.sales) || 0;
    if (typed.rev !== '') out.rev = Number(typed.rev) || 0;
    return out;
  };

  // 사전알림 프로모션인가 — 그러면 CPS 대신 CPA 로 센다 (아래 METRICS)
  const isAlarm = (promo) => !!typedOf(promo).alarm;

  const salesCell = (promo) => {
    const found = manualOf(promo);
    const old = !!found.from && found.from !== month;
    return `<td class="tr-sales" data-tr="skip">
      <input type="text" class="tr-sales-in${old ? ' is-old' : ''}" list="tr-sales-list"
        value="${escape(found.value)}" placeholder="적기"
        data-tr="sales" data-channel="${escape(promo)}"
        title="${old ? escape(`${monthName(found.from)} 에 적어 둔 값을 이어서 씁니다 — 이 달이 다르면 고쳐 적어 주세요`) : '판매채널을 적으면 시트에 담깁니다'}"></td>`;
  };

  const lineOf = (one) => {
    const own = byChannel[one.channel] || [];
    const mine = (own.length || files.length) ? rowsFor(one.channel) : null;
    const got = mine && mine.length ? sumOf(mine) : null;
    return `<tr class="tr-row${open === one.channel ? ' is-open' : ''}" data-tr="pick" data-channel="${escape(one.channel)}">
      ${salesCell(one.channel)}
      <td class="tr-name"><i data-lucide="chevron-right"></i>${escape(one.channel)}</td>
      <td>${one.live && one.live.length ? escape(one.live.join(' · ')) : '<span class="tool-blank">—</span>'}</td>
      <td>${span(one.since, one.until) ? escape(span(one.since, one.until)) : '<span class="tool-blank">—</span>'}</td>
      ${metricCells(got)}
      <td class="tr-own" data-tr="skip">
        <label class="tr-pick" title="이 프로모션만 담긴 전매체 파일 (주차마다 하나씩 붙일 수 있습니다)">
          <i data-lucide="${own.length ? 'file-check' : 'paperclip'}"></i>${own.length ? `${own.length}개` : '파일'}
          <input type="file" accept=".json,application/json" multiple data-tr="one" data-channel="${escape(one.channel)}" hidden>
        </label>
        ${own.length ? `<button type="button" class="tr-off" data-tr="offone" data-channel="${escape(one.channel)}" title="이 프로모션 파일 다 빼기"><i data-lucide="x"></i></button>` : ''}
      </td>
    </tr>${open === one.channel
      ? `<tr class="tr-more"><td colspan="${HEAD.length}">${detailCard(one.channel)}</td></tr>` : ''}`;
  };

  const render = () => {
    if (status === 'loading') {
      eventResult.innerHTML = '<div class="tool-head"><h2>판매채널 추이</h2></div>'
        + '<div class="tool-card"><p class="perf-note">시트에서 읽는 중…</p></div>';
      return;
    }
    const months = (body && body.months) || [];
    const rows = channelRows();
    const taken = [];
    rows.forEach((one) => {
      rowsFor(one.channel).forEach((row) => { if (taken.indexOf(row) < 0) taken.push(row); });
    });
    const stray = files.length ? allRows().filter((row) => taken.indexOf(row) < 0) : [];
    // 판매채널 고르개 — 설정 탭의 행사채널과, 이미 적어 둔 값을 함께 보여 준다
    const picks = [];
    ((body && body.sales) || []).forEach((pair) => {
      if (pair[0] && picks.indexOf(pair[0]) < 0) picks.push(pair[0]);
    });
    Object.keys(manual).forEach((key) => {
      const value = (manual[key] || {}).channel || '';
      if (value && picks.indexOf(value) < 0) picks.push(value);
    });

    eventResult.innerHTML = `
      <div class="tool-head"><h2>판매채널 추이</h2></div>
      <div class="tool-card">
        <div class="perf-filter">
          <label class="bg-cat">달
            <select data-tr="month">${months.map((ym) => `<option value="${ym}"${ym === month ? ' selected' : ''}>${escape(monthName(ym))}</option>`).join('')}</select>
          </label>
          <label class="tool-copy-all tr-file" title="주차마다 그 주만 조회해 내려받은 파일을 하나씩 붙이세요">
            <i data-lucide="upload"></i>${files.length ? '파일 더 붙이기' : '전매체 파일 붙이기'}
            <input type="file" accept=".json,application/json" multiple data-tr="file" hidden>
          </label>
          ${files.length ? '<button type="button" class="tool-copy-all" data-tr="drop"><i data-lucide="x"></i>파일 다 빼기</button>' : ''}
          <button type="button" class="tool-copy-all tr-save${dirty() ? ' is-stale' : ''}"
            data-tr="save" title="붙인 파일을 이 브라우저에 담아 둡니다 (새로고침해도 남습니다 · 팀에 공유되지는 않습니다)">
            <i data-lucide="save"></i>저장</button>
          <span class="tr-saved">${dirty()
            ? (savedAt ? '바뀐 것이 있습니다 — 저장하세요' : '저장하면 새로고침해도 남습니다')
            : (savedAt ? `담아 둠 · ${escape(savedText())}` : '')}</span>
          <button type="button" class="tool-copy-all" data-tr="reload"><i data-lucide="rotate-ccw"></i>다시 읽기</button>
        </div>
        ${files.length ? `<div class="tr-files">${files.map((one, at) => {
    const range = rangeIn(one.body);
    return `<span class="tr-chip"><b>${escape(weekName(range))}</b>
      <small>${escape(span(range.since, range.until))}</small>
      <em>${escape(one.name)}</em>
      <button type="button" data-tr="dropone" data-at="${at}" title="이 파일 빼기"><i data-lucide="x"></i></button></span>`;
  }).join('')}</div>` : ''}
        <datalist id="tr-sales-list">${picks.map((one) => `<option value="${escape(one)}"></option>`).join('')}</datalist>
        ${error ? `<p class="perf-note bg-note-bad">${escape(error)}</p>` : ''}
        ${fileNote ? `<p class="perf-note">${fileNote}</p>` : ''}
        ${!months.length ? '<p class="perf-note">아직 짜 둔 달이 없습니다. 월별 예산에서 먼저 짜 주세요.</p>'
    : `<div class="tool-table-wrap"><table class="tool-table tr-table">
        <thead><tr>${HEAD.map((name, at) => `<th${at >= HEAD_NUM_FROM ? ' class="perf-num"' : ''}>${escape(name)}</th>`).join('')}</tr></thead>
        <tbody>${rows.map(lineOf).join('')}</tbody>
      </table></div>`}
        ${stray.length ? `<p class="perf-note">파일에 있는데 어느 프로모션에도 안 붙은 광고그룹 ${num(stray.length)}개 — <b>${escape(stray.slice(0, 3).map((one) => one.adset).join(' · '))}</b>${stray.length > 3 ? ' 외' : ''}</p>` : ''}
      </div>`;
    lucide.createIcons();
  };

  // 붙인 파일이 전매체에서 내려받은 것인지 본다. 아니면 이유를 그대로 알려 준다.
  const readFile = (picked) => picked.text().then((text) => {
    let found = null;
    try { found = JSON.parse(text); } catch (reason) { found = null; }
    if (!found || found.kind !== 'minix-cross-result') {
      throw new Error('전매체 검색에서 내려받은 파일이 아닙니다 (kind 가 minix-cross-result 여야 합니다).');
    }
    return found;
  });

  const load = (fresh) => {
    status = 'loading';
    error = '';
    render();
    // 서버가 추이를 담아 두므로 보통은 곧바로 온다. [다시 읽기] 만 담아 둔 것을 버린다.
    askSheet({ action: 'budgetTrend', refresh: !!fresh })
      .then((found) => {
        body = found;
        manual = trendManual(found.manual || []);
        const months = found.months || [];
        if (!month || months.indexOf(month) < 0) month = months[months.length - 1] || '';
        status = 'ready';
        render();
      })
      .catch((reason) => { status = 'ready'; error = reason.message; render(); });
  };

  /* 한 줄을 통째로 보낸다. 칸 하나만 보내면 서버가 나머지를 읽어 와 다시 써야 하는데,
     그 사이에 남이 고치면 그 값을 덮는다. */
  const putTyped = (promo, one, hit) => {
    if (hit) hit.classList.add('is-saving');
    askSheet({ action: 'trendChannelPut', month: month, promo: promo,
      channel: one.channel, sales: one.sales, rev: one.rev,
      alarm: one.alarm, ask: one.ask, buy: one.buy, phases: one.phases || {},
      sessions: one.sessions === undefined ? '' : one.sessions,
      formIn: one.formIn === undefined ? '' : one.formIn })
      .then(() => {
        if (!hit) return;
        hit.classList.remove('is-saving');
        if (hit.isConnected) hit.classList.add('is-saved');
      })
      .catch((reason) => {
        if (hit) hit.classList.remove('is-saving');
        error = `적어 둔 값을 담지 못했습니다 (${promo}) — ${reason.message}`;
        render();
      });
  };

  eventResult.addEventListener('change', (event) => {
    const hit = event.target.closest('[data-tr]');
    if (!hit) return;
    if (hit.dataset.tr === 'month') { month = hit.value; open = ''; render(); return; }
    if (hit.dataset.tr === 'phase') {
      const promo = hit.dataset.channel;
      const one = { ...typedOf(promo) };
      const phases = { ...(one.phases || {}) };
      const name = hit.dataset.phase;
      const was = { sales: '', rev: '', ...(phases[name] || {}) };
      was[hit.dataset.key] = String(hit.value || '').replace(/[,\s\u20a9원]/g, '').trim();
      phases[name] = was;
      one.phases = phases;
      manual[`${month}|${promo}`] = one;
      render();   // 적은 값으로 판매량 · CPS · ROAS 가 그 자리에서 다시 셈해진다
      putTyped(promo, one, null);
      return;
    }
    if (hit.dataset.tr === 'typed' || hit.dataset.tr === 'alarm') {
      const promo = hit.dataset.channel;
      const one = { ...typedOf(promo) };
      if (hit.dataset.tr === 'alarm') one.alarm = hit.checked;
      else one[hit.dataset.key] = String(hit.value || '').replace(/[,\s\u20a9원]/g, '').trim();
      manual[`${month}|${promo}`] = one;
      /* 체크는 바로 다시 그린다 (신청수 칸이 나오고 CPS 가 CPA 로 바뀐다).
         글자 칸은 안 그린다 — change 는 빠져나올 때 와서, 그때 다시 그리면
         사람이 이어서 누른 곳이 사라져 그 누름이 삼켜진다. */
      if (hit.dataset.tr === 'alarm') render();
      putTyped(promo, one, hit);
      return;
    }
    if (hit.dataset.tr === 'sales') {
      /* 여기서 **다시 그리지 않는다.** 글자 칸의 change 는 빠져나올 때 오는데,
         그때 화면을 다시 그리면 사람이 이어서 누른 곳이 사라져 그 누름이 삼켜진다.
         그래서 담아 둔 값과 칸 모양만 손으로 맞춘다. */
      const promo = hit.dataset.channel;
      const one = { ...typedOf(promo), channel: hit.value.trim() };
      manual[`${month}|${promo}`] = one;
      hit.classList.remove('is-old');
      putTyped(promo, one, hit);
      return;
    }
    if (hit.dataset.tr === 'file' || hit.dataset.tr === 'one') {
      // 주차마다 하나씩 붙일 수 있다. 한 번에 여러 개를 골라도 된다.
      const channel = hit.dataset.tr === 'one' ? hit.dataset.channel : '';
      const picked = Array.from(hit.files || []);
      hit.value = '';                       // 같은 파일을 다시 골라도 change 가 오게
      if (!picked.length) return;
      const bad = [];
      Promise.all(picked.map((one) => readFile(one)
        .then((found) => ({ name: one.name, body: found }))
        .catch((reason) => { bad.push(`${one.name} — ${reason.message}`); return null; })))
        .then((packs) => {
          const good = packs.filter(Boolean);
          if (channel) {
            if (!byChannel[channel]) byChannel[channel] = [];
            good.forEach((one) => byChannel[channel].push(one));
            Object.keys(got).forEach((slot) => { if (slot.indexOf(`${channel}|`) === 0) delete got[slot]; });
          } else {
            good.forEach((one) => files.push(one));
            open = '';
          }
          const where = channel ? `<b>${escape(channel)}</b> 에 ` : '';
          fileNote = [
            good.length ? `${where}파일 ${good.length}개를 붙였습니다 — ${good
              .map((one) => `${escape(weekName(rangeIn(one.body)))} (${escape(one.name)})`).join(' · ')}` : '',
            bad.length ? `<b>못 붙인 파일</b> — ${bad.map((one) => escape(one)).join(' · ')}` : '',
          ].filter(Boolean).join('<br>');
          render();
        });
    }
  });

  eventResult.addEventListener('click', (event) => {
    const hit = event.target.closest('[data-tr]');
    if (!hit) return;
    const what = hit.dataset.tr;
    if (what === 'reload') { load(true); return; }
    if (what === 'save') { saveFiles(); return; }
    if (what === 'drop') { files = []; fileNote = ''; open = ''; render(); return; }
    if (what === 'dropone') {
      files.splice(Number(hit.dataset.at), 1);
      fileNote = '';
      open = '';
      render();
      return;
    }
    if (what === 'skip' || what === 'sales') return;   // 눌러도 줄이 펼쳐지지 않게
    if (what === 'offone') {
      const channel = hit.dataset.channel;
      delete byChannel[channel];       // 그 프로모션에 붙인 파일을 다 뺀다
      Object.keys(got).forEach((slot) => { if (slot.indexOf(`${channel}|`) === 0) delete got[slot]; });
      fileNote = '';
      render();
      return;
    }
    if (what === 'redo') {
      const channel = hit.dataset.channel;
      delete got[slotOf(channel, tab)];
      askDetail(channel, tab, true);
      return;
    }
    if (what === 'media') {
      openMedia = openMedia === hit.dataset.key ? '' : hit.dataset.key;
      render();
      return;
    }
    if (what === 'tab') {
      tab = hit.dataset.tab;
      openMedia = '';   // 탭을 옮기면 펼쳐 둔 매체는 닫는다
      render();
      if (open) askDetail(open, tab);
      return;
    }
    if (what === 'pick') {
      open = open === hit.dataset.channel ? '' : hit.dataset.channel;
      openMedia = '';   // 다른 프로모션을 펼치면 매체도 닫는다
      render();
      if (open) askDetail(open, tab);
    }
  });

  restoreFiles();
  openViewOnce(eventResult, load);
}

// ── 전매체 파일 읽기 (여러 화면이 같이 쓴다) ─────────────────────────
/* 전매체 검색에서 내려받은 파일을 읽어 **판매채널마다 얼마가 나갔나** 를 센다.
   행사별 결과와 월별 예산이 이 한 벌을 같이 쓴다 — 규칙이 두 벌이면 같은 파일을
   놓고 두 화면이 다른 금액을 말하게 된다.

   광고그룹 이름은 '[행사]_타겟팅_매출채널' 이라 **마지막 토막이 매출채널**이다.
   설정 탭의 행사채널 → 매출채널 표로 되짚어 판매채널과 맞추고, 표에 없는 채널
   (찰스엔터 비밀특가 같은 제휴)은 이름 조각으로 한 번 더 찾는다. */
const perfPlain = (text) => String(text || '').toLowerCase().replace(/[^0-9a-z가-힣]/g, '');
const perfTailOf = (adset) => {
  const parts = String(adset || '').split('_');
  return perfPlain(parts[parts.length - 1] || '');
};
// 그 판매채널로 볼 매출채널 조각들 (sales = 설정 탭 K:L · ads = 제휴 규칙표)
const perfMarksOf = (channel, sales, ads) => {
  const out = [perfPlain(channel)];
  (ads || []).forEach((one) => {
    if (perfPlain(one.channel) === perfPlain(channel) && out.indexOf(perfPlain(one.match)) < 0) {
      out.push(perfPlain(one.match));
    }
  });
  (sales || []).forEach((pair) => {
    const korean = perfPlain(pair[0]);
    const english = perfPlain(pair[1]);
    if (korean && english && perfPlain(channel).indexOf(korean) === 0 && out.indexOf(english) < 0) {
      out.push(english);
    }
  });
  return out.filter(Boolean);
};
const perfMineRow = (row, channel, sales, ads) => {
  const marks = perfMarksOf(channel, sales, ads);
  const tail = perfTailOf(row.adset);
  if (tail && marks.indexOf(tail) >= 0) return true;
  return marks.some((mark) => mark.length >= 3 && perfPlain(row.adset).indexOf(mark) >= 0);
};

// 단계 차례. 파일에 적힌 이름 그대로다.
const PERF_PHASE_ORDER = ['사전', '당일', '사후', '상시'];

const perfRowsIn = (one) => {
  const phases = ((one && one.phases) || []).reduce((all, each) => all.concat(each.rows || []), []);
  return phases.length ? phases : ((one && one.searched) || []);
};
/* 파일 한 개의 단계 묶음. 단계가 안 적힌 옛 파일은 통째로 한 덩이로 둔다 —
   이름을 '(단계 없음)' 으로 두어, 갈라 볼 수 없다는 것이 표에서 바로 보이게 한다. */
const perfPhasesIn = (one) => {
  const list = ((one && one.phases) || []).filter((each) => (each.rows || []).length);
  if (list.length) return list;
  const rows = (one && one.searched) || [];
  if (!rows.length) return [];
  const range = (one && one.range) || {};
  return [{ name: '(단계 없음)', since: range.since || '', until: range.until || '', rows: rows }];
};
const perfRangeIn = (one) => {
  let since = '';
  let until = '';
  ((one && one.phases) || []).forEach((each) => {
    if (each.since && (!since || each.since < since)) since = each.since;
    if (each.until && (!until || each.until > until)) until = each.until;
  });
  const range = (one && one.range) || {};
  return { since: since || range.since || '', until: until || range.until || '' };
};

/* 광고비가 0원인 줄은 **아예 뺀다.** 그 기간에 안 돈 광고그룹이라, 두면 매체별
   목록이 0원짜리로 덮인다. 안 돈 줄에는 노출 · 클릭 · 전환도 없어 합계도 안 바뀐다. */
const perfPaid = (rows) => rows.filter((row) => (Number(row.spend) || 0) > 0);

/* 네이버 브랜드검색인가. 정액(CPT) 이라 광고비가 계약 금액이고, 고정비의
   '브랜드검색' 에 이미 들어 있다 — 실사용비에 또 넣으면 같은 돈을 두 번 센다. */
const perfIsBrand = (row) => String((row && row.source) || '') === 'naverSa'
  || String((row && row.sourceName) || '').indexOf('브랜드검색') >= 0;

/* 붙인 파일들을 훑어 **판매채널마다 나간 돈**을 센다.
   같은 단계 · 같은 기간의 같은 광고그룹은 한 번만 센다 — 단계통합과 사전 파일을
   같이 넣어도 두 배가 되지 않아야 한다. 기간이 다르면(주차별) 더한다.
   브랜드검색은 따로 세어 함께 돌려준다 (부르는 쪽이 빼고 쓸 수 있게). */
const perfCrossSpend = (files, channels, sales, ads) => {
  const out = {};
  (channels || []).forEach((one) => { out[one] = { spend: 0, brand: 0, rows: 0 }; });
  const seen = {};
  (files || []).forEach((file) => {
    perfPhasesIn(file && file.body).forEach((each) => {
      perfPaid(each.rows || []).forEach((row) => {
        (channels || []).forEach((channel) => {
          if (!perfMineRow(row, channel, sales, ads)) return;
          const mark = [channel, each.name, each.since, each.until,
            row.source, row.account, row.id || row.adset].join('|');
          if (row.id || row.adset) {
            if (seen[mark]) return;   // 다른 파일에 있던 그 줄이다
            seen[mark] = true;
          }
          const money = Number(row.spend) || 0;
          out[channel].rows += 1;
          if (perfIsBrand(row)) out[channel].brand += money;
          else out[channel].spend += money;
        });
      });
    });
  });
  return out;
};
/* 파일 한 벌의 광고비 **전부**. 줄에 직접 붙일 때 쓴다.
   그 파일은 통째로 그 행사의 것이라 판매채널로 가릴 것이 없다 — 행사별 결과가
   줄에 붙은 파일을 쓰는 규칙과 같다. 같은 광고그룹이 두 파일에 겹쳐 있으면 한 번만 센다.
   브랜드검색은 따로 세어 함께 돌려준다 (부르는 쪽이 빼고 쓴다). */
const perfCrossTotal = (files) => {
  const out = { spend: 0, brand: 0, rows: 0 };
  const seen = {};
  (files || []).forEach((file) => {
    perfPhasesIn(file && file.body).forEach((each) => {
      perfPaid(each.rows || []).forEach((row) => {
        const mark = [each.name, each.since, each.until,
          row.source, row.account, row.id || row.adset].join('|');
        if (row.id || row.adset) {
          if (seen[mark]) return;
          seen[mark] = true;
        }
        const money = Number(row.spend) || 0;
        out.rows += 1;
        if (perfIsBrand(row)) out.brand += money;
        else out.spend += money;
      });
    });
  });
  return out;
};
// ── 전매체 파일 읽기 끝 ─────────────────────────────────────────────

// ── 행사별 결과 ────────────────────────────────────────────────────
/* 월별 예산에 짜 둔 **프로모션 줄을 그대로** 펼쳐 놓고, 줄마다 그 행사의 결과를 본다.
   월별 예산은 SKU 마다 표가 갈려 있어, 그 달에 무슨 행사를 도는지 한눈에 보려면
   표를 여럿 오가며 읽어야 한다. 여기서는 그 줄을 한 판에 모아 둔다.

   **왼쪽 칸(구분 · 판매채널 · 광고기간 · 목표수량 · 목표 CPS)은 월별 예산에서 온다.**
   고치는 곳은 거기 한 곳이다 — 두 곳에서 같은 값을 고칠 수 있게 두면 어느 쪽이
   맞는지 아무도 모르게 된다.

   **지표는 전매체 검색에서 내려받은 파일을 붙이면 채워진다** (판매채널 추이와 같은 길).
   줄 앞의 ▸ 를 누르면 그 행사의 결과가 아래로 펼쳐진다:
     ① 종합결과      붙인 파일을 다 더한 값 (적은 판매수 · 매출이 있으면 그것으로 센다)
     ② 사전알림       사전알림을 켠 행사만. 세션 → 신청폼 → 신청 → 구매로 이어지는 앞단
     ③ 단계별 종합결과  사전 · 당일 · 사후로 갈라 본다
     ④ 단계별 매체성과  그 단계를 어느 매체가 돌렸나 (매체를 누르면 캠페인까지)

   손으로 적는 값(판매수 · 매출 · 사전알림)은 **판매채널 추이와 같은 자리**에 담긴다
   (시트의 추이판매채널 탭 · 달 × 프로모션명). 그래서 한쪽에서 적으면 다른 쪽에도 보인다 —
   같은 행사의 같은 숫자를 두 군데에 따로 적게 두면 곧 서로 어긋난다. */
const eventReport = document.querySelector('#event-report');
if (eventReport) {
  const escape = perfEscape;
  const won = perfMoney('KRW');
  const num = perfCount;
  const dash = '<span class="tool-blank">—</span>';

  let month = '';
  let months = [];
  let plan = { skus: [], rows: [] };
  let saved = { at: '', by: '' };
  let status = 'idle';
  let error = '';
  let opening = true;        // 처음 열 때만 가장 늦게 짜 둔 달로 옮겨 간다

  /* 붙인 전매체 파일.

     **[저장] 하면 시트에 담겨 팀이 같이 본다** (적재 시트의 행사별파일 탭 · 달마다).
     예전에는 브라우저에만 담겨서, 붙인 사람 PC 가 아니면 아무것도 안 보였다 —
     적은 값(판매수 · 매출 · 사전알림)은 시트라 잘 보이는데 파일만 그랬다.

     브라우저에도 사본을 둔다. 화면을 열면 그 사본으로 **먼저 그리고**, 시트에서
     받아 오면 그것으로 바꾼다 — 시트를 기다리는 몇 초 동안 빈 화면을 보지 않게.
     사본 자리는 판매채널 추이와 같다 (그 화면은 아직 브라우저만 본다). */
  const SAVE_KEY = 'minix-trend-files-v1';
  let files = [];                  // 여러 행사에 걸쳐 쓰는 공용 파일
  const byChannel = {};            // 프로모션명 → [{ name, body }] (그 행사만 담긴 파일)
  let fileNote = '';
  let savedAt = '';

  let manual = {};                 // '달|프로모션명' → 사람이 적어 둔 것
  const BLANK_MANUAL = { channel: '', sales: '', rev: '', alarm: false, ask: '', buy: '',
    sessions: '', formIn: '', phases: {} };
  let salesMap = [];               // 설정 탭 행사채널 → 매출채널
  let channelAds = [];             // 제휴처럼 규칙으로 못 붙는 것 (서버가 쓰는 그 표)

  let open = '';                   // 펼친 줄 (프로모션 줄 id)
  let openMedia = '';              // '줄id|단계|매체' — 펼친 매체 하나
  let handOpen = '';               // '줄id|단계' — 매체를 손으로 적는 칸을 연 자리
  /* 위 카드를 제품으로 가를지 판매채널로 가를지. 보는 사람 것이라 시트에 안 담고,
     그 브라우저에만 기억해 둔다 (늘 같은 쪽으로 보는 사람이 많다). */
  const CUT_KEY = 'minix-event-cut';
  let cutBy = 'cat';
  try {
    if (window.localStorage.getItem(CUT_KEY) === 'channel') cutBy = 'channel';
  } catch (error) { cutBy = 'cat'; }
  let openAds = '';                // 발행 소재를 펼친 프로모션 (매체에 물어본다)
  const adsGot = {};               // 프로모션명 → { status, rows, notes, range }

  /* ── 브랜드검색 제외 ────────────────────────────────────────────
     브랜드검색은 정액(CPT) 상품이라 광고비가 **계약 금액**이다. 행사에 얹혀 있으면
     그 행사의 CPS 가 브검비만큼 통째로 커진다 — 그래서 빼고 볼 수 있게 한다.

     **광고비만 뺀다.** 전환 · 매출 · 노출 · 클릭은 그대로 둔다 (적어 주신 대로다).
     그러면 ROAS · CPS 가 그만큼 좋게 보이므로, 얼마를 뺐는지 박스 아래에 적어 둔다 —
     빼고 본 숫자를 안 뺀 숫자와 견주면 틀린 말을 하게 된다.

     **보는 사람 것이라 시트에 담지 않는다** (월별 예산의 브검비 얹어보기와 같은 규칙).
     팀이 함께 보는 값이 아니라 지금 내가 어떻게 볼지를 고른 것이다. */
  const WITH_BRAND_KEY = 'minix-event-with-brand';
  const isBrandRow = perfIsBrand;
  const brandSpend = (rows) => rows.filter(isBrandRow)
    .reduce((sum, row) => sum + (Number(row.spend) || 0), 0);

  /* **브랜드검색은 기본으로 뺀다.** 정액(CPT) 이라 광고비가 계약 금액이고, 월별 예산에서는
     고정비의 '브랜드검색' 항목으로 이미 잡혀 있다 — 행사 광고비에 또 넣으면 같은 돈을
     두 번 세게 되고, 브검이 붙은 행사만 CPS 가 통째로 나빠 보인다.

     예전에는 줄마다 '브랜드검색 제외' 를 켜고 껐는데, 그러면 한 표 안에서 어떤 줄은
     빼고 어떤 줄은 넣은 값이 되어 줄끼리 견줄 수가 없었다. 게다가 그 체크는 펼친 판
     안에서만 들어, 위의 카드 · 표는 늘 브검을 넣은 값이었다 — 같은 화면이 두 말을 했다.

     그래서 **화면 하나의 스위치**로 바꾼다. 끄면(기본) 모두 브검 미포함, 켜면 모두 포함이다.
     보는 사람 것이라 시트에 담지 않는다 — 지금 내가 어떻게 볼지를 고른 것이다. */
  let withBrand = false;
  const readWithBrand = () => {
    try { withBrand = window.localStorage.getItem(WITH_BRAND_KEY) === '1'; }
    catch (error) { withBrand = false; }
  };
  const setWithBrand = (on) => {
    withBrand = !!on;
    try { window.localStorage.setItem(WITH_BRAND_KEY, withBrand ? '1' : ''); }
    catch (error) { /* 거들기다 */ }
  };

  /* 단계별 매체성과의 어트리뷰션 — '' 는 파일을 받을 때 고른 기준 그대로, '1d' · '7d' 는
     파일에 함께 담긴 1일 · 7일 클릭 값으로 바꿔 본다 (메타 · 카카오만 — 다른 매체는 기준이 하나다).
     보는 사람 것이라 시트에 담지 않는다. */
  const ER_WINDOW_KEY = 'minix-event-window';
  let erWindow = '';
  try { erWindow = String(window.localStorage.getItem(ER_WINDOW_KEY) || ''); } catch (error) { erWindow = ''; }
  if (['1d', '7d'].indexOf(erWindow) < 0) erWindow = '';
  const setErWindow = (value) => {
    erWindow = ['1d', '7d'].indexOf(value) >= 0 ? value : '';
    try { window.localStorage.setItem(ER_WINDOW_KEY, erWindow); } catch (error) { /* 거들기다 */ }
  };
  // 그 줄을 고른 어트리뷰션 값으로 바꾼다. 값이 안 담긴 줄(옛 파일 · 구글 · 네이버)은 그대로다.
  const winRow = (row) => {
    const one = erWindow && row && row.win && row.win[erWindow];
    return one ? { ...row, conv: one.conv, purchase: one.purchase, rev: one.rev } : row;
  };

  const today = new Date();
  const thisMonth = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}`;

  /* ── 기다리지 않게 하는 세 가지 ──────────────────────────────────
     이 웹앱은 팀이 실행 줄 하나를 같이 쓴다. 한 번 다녀오는 데만 1.5~4초가 걸려서,
     **요청 수가 곧 기다리는 시간**이다. 처음에는 네 번 다녀왔다 —
       ① 이번 달 예산 ② 추이 → 더 늦은 달이 있으면 ③ 그 달 예산 ④ 추이 (또)
     그래서 셋을 고쳤다:
       · 지난번에 본 달을 적어 두고 **그 달로 먼저 연다** (②③④ 의 되풀이가 없어진다)
       · 예산은 달마다 브라우저에 담아 두고 **먼저 그린다** (시트 값이 오면 바뀐다)
       · 추이(적어 둔 값 · 매출채널 표)는 **달과 상관없는 값**이라 한 번만 받는다
     담는 자리는 월별 예산과 같다 — 거기서 짜 두면 이 화면이 그대로 받아 쓴다. */
  const LAST_KEY = 'minix-budget-last-month';
  const keptKey = (want) => `minix-budget:${want}`;
  const lastMonth = () => {
    try {
      const kept = String(window.localStorage.getItem(LAST_KEY) || '');
      return /^\d{4}-\d{2}$/.test(kept) ? kept : '';
    } catch { return ''; }
  };
  const keepLast = (want) => {
    try { window.localStorage.setItem(LAST_KEY, want); } catch { /* 거들기다 */ }
  };
  const readKept = (want) => {
    try {
      const raw = window.localStorage.getItem(keptKey(want));
      return raw ? JSON.parse(raw) : null;
    } catch (error) { return null; }   // 담아 두기는 거들기다. 안 되면 그냥 기다린다
  };
  const keepBudget = (want, budget) => {
    try { window.localStorage.setItem(keptKey(want), JSON.stringify(budget)); } catch (error) { /* 거들기다 */ }
  };

  month = lastMonth() || thisMonth;
  let fresh = false;        // 지금 보는 판이 시트에서 온 것인가 (아니면 담아 둔 옛 판)

  const monthName = (ym) => `${Number(String(ym).slice(0, 4))}년 ${Number(String(ym).slice(5, 7))}월`;
  const dayText = (value) => String(value || '').slice(5).replace('-', '/');
  const span = (since, until) => {
    if (!since && !until) return '';
    if (since && until && since !== until) return `${dayText(since)}~${dayText(until)}`;
    return dayText(since || until);
  };

  // ── 월별 예산에서 온 줄 ──────────────────────────────────────────
  /* 셈하는 규칙은 월별 예산과 **같아야 한다** — 다르면 같은 달을 놓고 두 화면이
     다른 금액을 말한다. 광고비는 목표수량 × 목표 CPS 이고, 그 줄에 금액을 직접
     적어 두었으면 그것이 이긴다 (정액 상품 · 협찬비처럼 수량으로 안 떨어지는 줄이 있다).
     브검비는 더하지 않는다 — 고정비의 브랜드검색에 이미 들어 있어 두 번 세게 된다. */
  const rowManual = (row) => (Number(row.cost) || 0) > 0;
  const rowCost = (row) => (rowManual(row)
    ? Number(row.cost) : (Number(row.goal) || 0) * (Number(row.cps) || 0));
  const rowUsed = (row) => Number(row.used) || 0;
  const rowBrand = (row) => Number(row.brand) || 0;

  const allPlanRows = () => (Array.isArray(plan.rows) ? plan.rows : []);

  /* 어느 SKU 부터 보여 줄지. 월별 예산에 넣어 둔 차례를 그대로 따르고,
     거기 없는 SKU 로 적힌 줄(SKU 를 뺐는데 줄이 남은 경우)도 뒤에 붙여 준다 —
     조용히 빠지면 '있는데 안 보이는' 줄이 생긴다. */
  const skuNames = () => {
    const out = (Array.isArray(plan.skus) ? plan.skus : [])
      .map((one) => String(one.name || '')).filter((one) => one !== '');
    allPlanRows().forEach((row) => {
      const name = String(row.sku || '');
      if (out.indexOf(name) < 0) out.push(name);
    });
    return out;
  };
  const rowsOf = (name) => allPlanRows().filter((row) => String(row.sku || '') === name);

  const planSum = (rows) => rows.reduce((sum, row) => ({
    rows: sum.rows + 1,
    goal: sum.goal + (Number(row.goal) || 0),
    cost: sum.cost + rowCost(row),
    brand: sum.brand + rowBrand(row),
    used: sum.used + rowUsed(row),
    done: sum.done + (rowUsed(row) > 0 ? 1 : 0),
  }), { rows: 0, goal: 0, cost: 0, brand: 0, used: 0, done: 0 });

  // 같은 판매채널로 적힌 줄이 여럿인가 (파일은 SKU 를 가리지 못한다 — 아래에서 알려 준다)
  const twinsOf = (channel) => allPlanRows()
    .filter((row) => String(row.channel || '').trim() === String(channel || '').trim());
  const kinNames = (kin) => kin.map((one) => one.sku || '(SKU 없음)').join(' · ');

  /* ── 붙인 파일은 **줄마다 따로** ───────────────────────────────
     예전에는 판매채널 이름으로 담았다. 그러면 같은 판매채널로 적힌 줄
     (더 플렌더MAX · 더 플렌더mini)이 한 자리를 같이 써서, 한 줄에서 지우면
     다른 줄에서도 없어졌다. 이제 줄마다 자리를 둔다 — 열쇠는 그 줄의 번호다.

     광고그룹 이름을 판매채널에 맞출 때는 여전히 **채널 이름**이 필요하다
     (공용 파일은 채널로 걸러 붙인다). 그래서 번호로 그 줄을 되짚어 채널을 꺼낸다.
     모르는 열쇠면 그 열쇠를 채널 이름으로 본다 — 예전에 채널로 담아 둔 파일과
     다른 화면에서 온 열쇠가 그대로 통한다. */
  const slotOf = (row) => String((row && row.id) || '');
  const rowOfSlot = (key) => allPlanRows()
    .filter((one) => String(one.id) === String(key))[0] || null;
  const chanOf = (key) => {
    const one = rowOfSlot(key);
    return one ? String(one.channel || '') : String(key || '');
  };

  // ── 전매체 파일을 프로모션에 붙인다 ──────────────────────────────
  /* 광고그룹 이름은 '[행사]_타겟팅_매출채널' 이라 **마지막 토막이 매출채널**이다.
     설정 탭의 행사채널 → 매출채널 표로 되짚어 판매채널과 맞춘다.
     표에 없는 채널(찰스엔터 비밀특가 같은 제휴)은 이름 조각으로 한 번 더 찾는다.
     (판매채널 추이와 같은 규칙이다 — 두 화면이 같은 줄을 같은 행사로 봐야 한다) */
  /* 파일을 읽어 판매채널에 붙이는 규칙은 **위에 한 벌만** 둔다 (perf* 들).
     월별 예산도 같은 것을 써서 실사용비를 채운다 — 두 벌이면 곧 서로 어긋난다. */
  const plain = perfPlain;
  const mineRow = (row, channel) => perfMineRow(row, channel, salesMap, channelAds);
  const PHASE_ORDER = PERF_PHASE_ORDER;
  const rowsIn = perfRowsIn;
  const phasesIn = perfPhasesIn;
  const rangeIn = perfRangeIn;
  const paid = perfPaid;

  const packsOf = (key) => {
    const own = byChannel[key] || [];
    const channel = chanOf(key);   // 공용 파일을 걸러 붙일 때 쓴다
    const mine = own.length ? own : files;
    return mine.map((one) => ({
      name: one.name,
      range: rangeIn(one.body),
      rows: paid(own.length ? rowsIn(one.body) : rowsIn(one.body).filter((row) => mineRow(row, channel))),
    })).sort((a, b) => String(a.range.since).localeCompare(String(b.range.since)));
  };

  /* ── 파일 여러 개를 하나로 합친다 ────────────────────────────────
     파일을 갈라 받을 수 있게 해 두었으니 (단계통합 · 사전 · 당일 · 사후 · 브랜드검색),
     그 여럿을 한꺼번에 붙이는 일이 생긴다. 그러면 같은 줄이 두 파일에 다 들어 있다 —
     단계통합의 사전 줄과 사전 파일의 그 줄은 **같은 줄**이다.

     그래서 '단계 이름 · 그 단계의 기간 · 매체 · 계정 · 광고그룹' 이 같으면 한 번만 센다.
     기간을 열쇠에 넣는 까닭: 주차마다 따로 받아 붙이면 같은 광고그룹이 여러 번 나오는데,
     그건 **다른 기간의 다른 광고비**라 더해야 맞다 (겹친 것이 아니다).

     번호가 없는 옛 파일은 광고그룹 이름으로 가린다 — 이름도 없으면 겹친 줄을 못 가려
     그대로 둔다 (조용히 지우는 것보다 낫다).

     합친 뒤에는 몇 줄을 겹쳐 세지 않았는지 화면에 적어 준다. 숫자가 갑자기 줄면
     사람은 어딘가 잘못된 줄 알기 때문이다. */
  const rowMark = (phase, row) => [phase.name, phase.since, phase.until,
    row.source, row.account, row.id || row.adset].join('|');

  let dupDrop = 0;         // 이번에 겹쳐서 안 센 줄 수 (화면에 적는다)

  /* ── 손으로 적어 넣은 매체 ──────────────────────────────────────
     전매체 파일에 안 잡히는 매체가 있다 — 제휴 · 인플루언서 · 오프라인처럼 API 가 없어
     사람이 적을 수밖에 없는 것들이다. 그 광고비를 못 적으면 행사 총광고비가 비고
     CPS · ROAS 가 실제보다 좋아 보인다.

     적은 값은 **파일 줄과 같은 모양**으로 만들어 그 단계에 섞는다. 그래야 줄의 표 ·
     단계별 종합결과 · 단계별 매체성과가 저절로 같이 센다 — 더하는 곳마다 따로 손볼 것이 없다.
     담기는 자리는 판매수 · 매출과 같은 자리(단계 JSON)다.

     판매량은 purchase 에도 넣는다 — 이 화면이 판매량을 buyOf(구매 수)로 세기 때문이다.
     안 넣으면 광고비만 늘고 판매량은 그대로라 CPS 가 터무니없이 커진다. */
  const handRows = (promo, name) => {
    const list = ((typedOf(promo).phases || {})[name] || {}).media || [];
    return (list || []).map((one, at) => ({
      source: '', sourceName: String(one.media || '(매체 미상)'), adset: '',
      campaign: String(one.campaign || '') || '(수기 입력)',
      spend: Number(one.spend) || 0, imp: Number(one.imp) || 0, clk: Number(one.clk) || 0,
      conv: Number(one.conv) || 0, results: Number(one.conv) || 0, purchase: Number(one.conv) || 0,
      rev: Number(one.rev) || 0,
      hand: true, handPhase: name, handAt: at,
    }));
  };
  // 손으로 적은 매체가 있는 단계 이름들 (파일에 없는 단계여도 세워야 한다)
  const handPhases = (promo) => Object.keys(typedOf(promo).phases || {})
    .filter((name) => (((typedOf(promo).phases || {})[name] || {}).media || []).length);

  /* 붙인 파일을 모두 훑어 단계별로 모은다. 파일이 하나든 다섯이든 같은 길이다. */
  const phasePacks = (key) => {
    const own = byChannel[key] || [];
    const channel = chanOf(key);   // 공용 파일을 걸러 붙일 때 쓴다
    const mine = own.length ? own : files;
    const bucket = {};
    const seen = {};
    let dropped = 0;
    mine.forEach((file) => {
      phasesIn(file.body).forEach((each) => {
        const rows = paid(own.length ? (each.rows || [])
          : (each.rows || []).filter((row) => mineRow(row, channel)));
        if (!rows.length) return;
        const name = String(each.name || '(단계 없음)');
        if (!bucket[name]) bucket[name] = { name: name, since: '', until: '', rows: [] };
        const one = bucket[name];
        if (each.since && (!one.since || each.since < one.since)) one.since = each.since;
        if (each.until && (!one.until || each.until > one.until)) one.until = each.until;
        rows.forEach((row) => {
          const mark = rowMark({ name: name, since: each.since, until: each.until }, row);
          if (row.id || row.adset) {
            if (seen[mark]) { dropped += 1; return; }   // 다른 파일에 있던 그 줄이다
            seen[mark] = true;
          }
          one.rows.push(row);
        });
      });
    });
    dupDrop = dropped;
    /* 손으로 적은 매체는 **겹침 검사 뒤에** 더한다 — 파일 줄이 아니라 겹칠 일이 없고,
       0원이어도 빼지 않는다 (적은 사람이 뜻이 있어 적었다).
       파일에 없는 단계로 적었으면 그 단계를 새로 세운다 — 안 그러면 적은 광고비가 사라진다. */
    handPhases(key).forEach((name) => {
      if (!bucket[name]) bucket[name] = { name: name, since: '', until: '', rows: [] };
      bucket[name].rows = bucket[name].rows.concat(handRows(key, name));
    });
    return Object.keys(bucket).sort((a, b) => {
      const one = PHASE_ORDER.indexOf(a);
      const two = PHASE_ORDER.indexOf(b);
      return (one < 0 ? 99 : one) - (two < 0 ? 99 : two);
    }).map((name) => bucket[name]);
  };

  // 합친 줄 전체 (매체별 · 집행 광고비 · 소재 묻기가 같이 쓴다)
  const rowsFor = (channel) => phasePacks(channel)
    .reduce((all, one) => all.concat(one.rows), []);

  // 붙인 파일이 몇 개이고 몇 줄을 겹쳐 세지 않았나 (펼친 판 맨 위에 적는다)
  const mergeNote = (channel) => {
    const own = byChannel[channel] || [];
    const many = own.length || files.length;
    if (many < 2) return '';
    rowsFor(channel);   // dupDrop 을 채운다
    return `<p class="perf-note er-merge">파일 <b>${num(many)}개</b>를 합쳤습니다.
      ${dupDrop ? `같은 단계 · 같은 기간의 같은 광고그룹 <b>${num(dupDrop)}줄</b>은 겹쳐 있어 한 번만 셌습니다.`
    : '겹치는 줄은 없었습니다.'}</p>`;
  };


  /* 판매량 — 행사별 결과가 세는 그 값(구매 수)이다.
     conv(= 전매체의 '결과') 는 그 줄의 **목표 전환**이라 줄마다 뜻이 다르다 —
     알람 신청으로 최적화한 캠페인은 신청 수가, 구매 캠페인은 구매 수가 들어 있어
     한 표에서 더하면 무엇을 센 값인지 알 수 없다. 그래서 총합은 판매량으로 센다. */
  const buyOf = (row) => Number(row.purchase !== undefined && row.purchase !== null
    ? row.purchase : row.conv) || 0;

  const sumOf = (rows) => rows.reduce((into, row) => ({
    spend: into.spend + (Number(row.spend) || 0),
    imp: into.imp + (Number(row.imp) || 0),
    clk: into.clk + (Number(row.clk) || 0),
    conv: into.conv + (Number(row.conv) || 0),
    buy: into.buy + buyOf(row),
    rev: into.rev + (Number(row.rev) || 0),
  }), { spend: 0, imp: 0, clk: 0, conv: 0, buy: 0, rev: 0 });

  const ratio = (top, bottom) => (bottom > 0 ? top / bottom : null);
  const money = (value) => (Number(value) ? won(Math.round(value)) : dash);
  const pctText = (value) => (value === null ? dash : perfPercent(value));
  const moneyText = (value) => (value === null ? dash : won(Math.round(value)));

  /* 사전알림 행사에서 **신청으로 나누는 단계.** 신청은 사전에만 받는다 —
     당일부터는 구매가 목표라 판매량으로 나눈다. */
  const ASK_PHASES = ['사전', '사전(알림)'];
  const asksOf = (name) => ASK_PHASES.indexOf(String(name || '')) >= 0;

  /* 지표 차례는 **한 군데서 정한다** — 이 화면의 표가 셋(줄 · 단계별 · 매체별)이라
     따로 적어 두면 곧 서로 어긋난다. 판매채널 추이와 같은 차례 · 같은 셈이다.
     받은 값 먼저, 셈한 값 나중 — 광고비 · 판매전환값 · 노출 · 클릭 · 판매량 →
     CPS · ROAS · CVR · CPC · CTR · CPM */
  const METRICS = [
    { name: '광고비', cell: (one) => money(one.spend) },
    { name: '판매전환값', cell: (one) => money(one.rev) },
    { name: '노출', cell: (one) => (one.imp ? num(one.imp) : dash) },
    { name: '클릭', cell: (one) => (one.clk ? num(one.clk) : dash) },
    { name: '판매량', cell: (one) => (one.buy ? num(one.buy) : dash) },
    /* 사전알림 행사는 **단계마다 나누는 밑이 다르다.**
       사전은 신청을 받는 기간이라 구매가 거의 안 잡힌다 — 판매량으로 나누면
       '한 건에 수십만 원' 처럼 보인다. 그래서 사전은 **결과(신청)**, 당일 · 사후는
       **판매량(구매)** 으로 나눈다.
       한 표에 두 가지가 섞이므로 무엇으로 나눈 값인지 옆에 작게 적는다 — 안 적으면
       사전이 네 배쯤 싸 보이고, 보는 사람은 그게 잘 돈 것으로 읽는다.
       단계를 모르는 자리(종합결과 · 줄의 표)는 예전처럼 결과로 나눈다. */
    { name: 'CPS', alarmName: 'CPA',
      cell: (one, alarm) => {
        if (!alarm) return moneyText(ratio(one.spend, one.buy));
        /* 합계 자리(종합결과 · 단계별 합계)의 CPA 는 **사전 단계 광고비 ÷ 사전 신청**이다.
           당일 · 사후 광고비는 신청을 받으려고 쓴 돈이 아니라서다 (preCpaOf). */
        if (one.cpaSpend !== undefined) {
          const pre = moneyText(ratio(one.cpaSpend, one.cpaBase));
          return pre === dash ? dash : `${pre}<small class="er-base">${one.cpaTag || '사전'}</small>`;
        }
        const ask = one.phase === undefined ? true : asksOf(one.phase);
        const base = one.base === undefined ? (ask ? one.conv : one.buy) : one.base;
        const text = moneyText(ratio(one.spend, base));
        if (text === dash) return dash;
        const tag = one.base === undefined ? (ask ? '신청' : '구매') : '신청+구매';
        return `${text}<small class="er-base">${tag}</small>`;
      } },
    /* 사전알림 행사도 **판매량으로 나눈 CPS** 를 옆에 둔다 — 위 칸은 단계마다 밑이 달라
       다른 행사의 CPS 와 견줄 수가 없다. 이 칸은 늘 광고비 ÷ 판매량이다. */
    { name: 'CPS(판매량)', alarmOnly: true,
      cell: (one) => moneyText(ratio(one.spend, one.buy)) },
    // 매출이 없으면(최종결과에 아직 안 적었으면) 0% 가 아니라 비워 둔다
    { name: 'ROAS', cell: (one) => (one.spend && one.rev ? perfRoas(ratio(one.rev, one.spend) || 0) : dash) },
    { name: 'CVR', cell: (one) => pctText(ratio(one.buy, one.clk)) },
    { name: 'CPC', cell: (one) => moneyText(ratio(one.spend, one.clk)) },
    { name: 'CTR', cell: (one) => pctText(ratio(one.clk, one.imp)) },
    { name: 'CPM', cell: (one) => moneyText(ratio(one.spend * 1000, one.imp)) },
  ];
  // 사전알림 행사에만 보이는 칸(CPS(판매량))은 그 밖의 행사에서는 뺀다
  const metricsOf = (alarm) => METRICS.filter((one) => !one.alarmOnly || alarm);
  /* both 를 주면 두 이름을 같이 적는다 (단계별 표는 한 칸에 CPA 와 CPS 가 섞인다) */
  const metricName = (one, alarm, both) => {
    if (!one.alarmName) return one.name;
    if (both) return `${one.alarmName} · ${one.name}`;
    return alarm ? one.alarmName : one.name;
  };
  const metricHeads = (alarm, both) => metricsOf(alarm).map((one) =>
    `<th class="perf-num">${escape(metricName(one, alarm, both))}</th>`).join('');
  const metricRow = (sum, alarm) => metricsOf(alarm).map((one) =>
    `<td class="perf-num">${one.cell(sum, alarm)}</td>`).join('');

  // ── 사람이 적는 값 (판매채널 추이와 같은 자리에 담긴다) ──────────────
  const numText = (value) => (value === '' || value === null || value === undefined ? '' : num(value));
  /* 적는 값(판매수 · 매출 · 사전알림)은 **그 줄**의 것이다.
     같은 판매채널로 적힌 줄이 여럿일 때(더 플렌더MAX · mini 가 다 카카오) 판매처에서
     센 수는 SKU 마다 다르다 — 한 칸에 적게 두면 두 줄이 같이 움직인다.

     줄로 가르기 전에 적어 둔 값과, 판매채널 추이 화면에서 적는 값은 **줄 번호가
     비어 있다** (그 판매채널 전체 값이다). 그 값은 그 채널의 **첫 줄**이 물려받는다 —
     여러 줄이 같이 물려받으면 지우려던 그 일이 그대로 되풀이된다.
     (파일을 줄로 옮길 때와 같은 규칙이다 — fitFiles 를 보라) */
  const typedKey = (promo) => `${month}|${chanOf(promo)}|${promo}`;
  const typedOld = (promo) => {
    const kin = twinsOf(chanOf(promo));
    if (!kin.length || slotOf(kin[0]) !== String(promo)) return null;   // 첫 줄만
    return manual[`${month}|${chanOf(promo)}|`] || null;
  };
  const typedOf = (promo) => ({ ...BLANK_MANUAL,
    ...(manual[typedKey(promo)] || typedOld(promo) || {}) });
  const isAlarm = (promo) => !!typedOf(promo).alarm;

  /* 단계마다 손으로 적은 판매수 · 매출. **적어 둔 값이 있으면 그것으로 센다** —
     판매량 · 판매전환값은 물론 거기서 나오는 CPS · ROAS · CVR 까지 같이 바뀐다.
     적은 것이 없으면 매체가 준 값 그대로다 (0 과 '아직 안 적었다' 는 다르다). */
  const phaseTyped = (promo, name) => {
    const one = (typedOf(promo).phases || {})[name] || {};
    return { sales: one.sales === undefined || one.sales === null ? '' : one.sales,
      rev: one.rev === undefined || one.rev === null ? '' : one.rev };
  };
  const withTyped = (sum, typed) => {
    const out = { ...sum };
    if (typed.sales !== '') out.buy = Number(typed.sales) || 0;
    if (typed.rev !== '') out.rev = Number(typed.rev) || 0;
    return out;
  };

  const preNum = (value) => (value === '' || value === null || value === undefined
    ? null : Number(value));

  /* 적어 둔 값 · 매출채널 표는 **달과 상관없이 통째로** 온다 (모든 달이 한 번에).
     그래서 달을 바꿀 때마다 다시 받을 이유가 없다 — 화면을 여는 길에 한 번만 받는다.
     브라우저에도 담아 둔다. 다음에 열 때 그 값으로 바로 그리고, 새 값이 오면 바뀐다. */
  const TREND_KEY = 'minix-event-trend-v1';
  let trendGot = false;     // 이 화면에서 시트의 추이를 받았나

  const useTrend = (trend) => {
    manual = {};
    (trend.manual || []).forEach((one) => {
      manual[`${one.month}|${one.promo}|${one.rowId || ''}`] = {
        channel: String(one.channel || ''),
        sales: one.sales === undefined || one.sales === null ? '' : one.sales,
        rev: one.rev === undefined || one.rev === null ? '' : one.rev,
        alarm: !!one.alarm,
        ask: one.ask === undefined || one.ask === null ? '' : one.ask,
        buy: one.buy === undefined || one.buy === null ? '' : one.buy,
        sessions: one.sessions === undefined || one.sessions === null ? '' : one.sessions,
        formIn: one.formIn === undefined || one.formIn === null ? '' : one.formIn,
        phases: (one.phases && typeof one.phases === 'object') ? one.phases : {},
      };
    });
    salesMap = trend.sales || [];
    channelAds = trend.channelAds || [];
  };

  const readTrend = () => {
    try {
      const raw = window.localStorage.getItem(TREND_KEY);
      const kept = raw ? JSON.parse(raw) : null;
      if (!kept || typeof kept !== 'object') return false;
      useTrend(kept);
      return true;
    } catch (error) { return false; }
  };

  const pullTrend = (again) => {
    if (trendGot && !again) return;   // 이미 갖고 있다 (달을 바꿔도 같은 값이다)
    askSheet({ action: 'budgetTrend' })
      .then((trend) => {
        trendGot = true;
        useTrend(trend);
        try {
          window.localStorage.setItem(TREND_KEY, JSON.stringify({
            manual: trend.manual || [], sales: trend.sales || [], channelAds: trend.channelAds || [],
          }));
        } catch (error) { /* 거들기다 */ }
        if (status === 'ready') render();
      })
      .catch((reason) => {
        // 적어 둔 값을 못 읽어도 예산 줄은 그대로 보여 준다 (거들기지 본체가 아니다)
        error = `적어 둔 값을 읽지 못했습니다 — ${reason.message}`;
        if (status === 'ready') render();
      });
  };

  // ── 그리기 ─────────────────────────────────────────────────────
  const monthPick = () => `<select data-er="month">${(months.length ? months : [month])
    .slice().reverse().map((one) => `<option value="${escape(one)}"
      ${one === month ? 'selected' : ''}>${escape(monthName(one))}</option>`).join('')}</select>`;

  // 월별 예산의 요약 조각과 같은 모양을 쓴다 (두 화면이 나란히 읽혀야 한다)
  const statBox = (label, value, hint, cls) => `<span class="bg-stat${cls ? ` ${cls}` : ''}">
    <small>${escape(label)}</small><b>${value}</b>${hint ? `<em>${hint}</em>` : ''}</span>`;

  /* ── 실 CPA — 한 대 파는 데 든 돈 ─────────────────────────────
     목표 CPS 는 짜 놓은 값이고, 이것은 **실제로 든 값**이다. 두 칸이 나란히 있어야
     싸게 팔았는지 비싸게 팔았는지가 한눈에 보인다.
       집행 광고비 ÷ 판매량   (판매량은 손으로 적은 값만이다 — wholeOf 와 같다)
     사전알림 줄만 나누는 밑이 다르다. 그런 행사는 신청을 받는 것이 목표라 구매가
     거의 안 잡힌다 — 판매량으로 나누면 「한 건에 수십만 원」 처럼 보인다.
     (단계별 · 매체별 표가 CPS 를 CPA 로 바꿔 세는 것과 같은 규칙이다) */
  /* 사전알림 CPA 의 재료 — **사전 단계**의 광고비와 결과(신청)만 모은다.
     광고비는 단계별 표와 같이 브검을 빼고 센다 (스위치를 켜면 넣는다).
     붙인 파일에 사전 단계가 없으면 null — 그때는 예전처럼 전체로 나눈다. */
  const preCpaOf = (promo) => {
    const pre = phasePacks(promo).filter((one) => asksOf(one.name));
    if (!pre.length) return null;
    const rows = pre.reduce((all, one) => all.concat(one.rows), []);
    return { spend: paidSpend(rows), base: askBase(promo) };
  };
  /* CPA 의 밑(신청 수) — 사전알림 칸에 **적어 둔 신청완료만** 쓴다.
     최종결과(종합결과 · 단계별 종합결과 · 목록 줄)는 손으로 적은 값으로만 센다 —
     매체가 센 결과는 어트리뷰션 붙은 값이라 실제 신청 수와 다르다
     (901건을 적었는데 파일의 결과 610건으로 나눠 13,494원이 나왔다).
     안 적었으면 0 — CPA 는 '—' 로 비어 보인다. 매체 숫자는 ④ 단계별 매체성과에서 본다. */
  const askBase = (promo) => preNum(typedOf(promo).ask) || 0;
  // 합계 자리에 사전 CPA 재료를 얹는다 (CPA 칸이 이걸 보고 사전으로 나눈다)
  const withPreCpa = (sum, promo, alarm) => {
    if (!alarm) return sum;
    const pre = preCpaOf(promo);
    return pre ? { ...sum, cpaSpend: pre.spend, cpaBase: pre.base, cpaTag: '사전' }
      : { ...sum, cpaSpend: sum.spend, cpaBase: askBase(promo), cpaTag: '신청' };
  };
  const cpaOf = (shown, spend, got, alarm, key) => {
    if (!alarm) {
      const base = Number(shown.buy) || 0;
      return spend && base ? won(Math.round(spend / base)) : dash;
    }
    /* 사전알림 줄 — CPA 는 사전 광고비 ÷ 사전 신청, 아래 CPS 는 **전체 광고비** ÷ 판매량 */
    const pre = preCpaOf(key);
    const cpaSpend = pre ? pre.spend : spend;
    const cpaBase = askBase(key);
    const text = cpaSpend && cpaBase ? won(Math.round(cpaSpend / cpaBase)) : dash;
    const sold = Number(shown.buy) || 0;
    return `${text}<small class="er-base">${pre ? '사전' : '신청'}</small><br><small class="er-cps"
      title="전체 광고비 ÷ 판매량">CPS ${spend && sold ? won(Math.round(spend / sold)) : dash}</small>`;
  };
  const roasWhy = () => '손으로 적은 매출 ÷ 브검제외 광고비(없으면 붙인 파일의 집행 광고비)';
  const cpaWhy = (key, alarm) => (alarm
    ? '사전알림 행사 — CPA 는 사전 단계 광고비 ÷ 사전 결과(신청), 아래 CPS 는 전체 광고비 ÷ 판매량'
    : `브검제외 광고비(없으면 붙인 파일의 집행 광고비) ÷ 판매량${soldTyped(key) ? ' — 수기로 적은 총 판매수로 셌습니다' : ''}`);

  const line = (row) => {
    const cost = rowCost(row);
    const used = rowUsed(row);
    const id = escape(row.id);
    const at = row.since || row.until
      ? `${escape(row.since || '')} ~ ${escape(row.until || '')}` : dash;
    const key = slotOf(row);            // 붙인 파일은 **이 줄**의 것이다
    const own = byChannel[key] || [];
    const mine = (own.length || files.length) ? rowsFor(key) : [];
    const got = mine.length ? sumOf(mine) : null;
    /* 판매량 · 총매출은 **종합결과와 같은 값**이어야 한다 — 같은 줄을 놓고 위아래가
       다른 수를 말하면 어느 쪽을 믿어야 할지 알 수가 없다.

       **파일이 없어도 적은 값만으로 센다.** 판매처에서 센 수를 적어 두었는데
       「파일을 붙이면 채워집니다」 로 비워 두면, 적은 사람이 보기에 적은 것이
       사라진 셈이다. 그 줄은 달성률 · 카테고리별에서는 이미 그 값으로 세고 있었다.

       셈에 쓰는 광고비는 **실사용비가 이기고, 없으면 붙인 파일**이다 (spentOf).
       SKU 판의 실광고비 · CPS 와 같은 규칙이라 위아래가 같은 수를 말한다.
       옆의 '브검포함 광고비' 칸은 그와 달리 **붙인 파일만** 적는 칸이라, 실사용비를
       적어 둔 줄은 두 값이 다를 수 있다 — 그래서 셈한 칸에 무엇으로 나눴는지 적어 둔다. */
    const said = soldTyped(key) || revTyped(key);   // 이 줄에 적어 둔 것이 있나
    const shown = (got || said) ? wholeOf(key) : null;
    const spend = spentOf([row]);
    const alarm = isAlarm(key);
    const kin = twinsOf(row.channel);
    /* 달성률은 **그 줄**의 것이다 — 판매수도 목표수량도 줄마다 적으므로.
       (예전에는 판매수가 판매채널 하나에 적히던 값이라 목표수량도 합쳐 견줬다) */
    const sold = soldOf([row]);
    const goal = Number(row.goal) || 0;
    return `<tr class="er-row${open === row.id ? ' is-open' : ''}" data-er="pick" data-row="${id}">
      <td class="er-name"><i data-lucide="chevron-right"></i>${escape(row.group || '') || dash}</td>
      <td>${escape(row.kind || '') || dash}</td>
      <td>${escape(row.channel || '') || dash}</td>
      <td class="er-event">${escape(row.event || '') || dash}</td>
      <td class="er-setting-cell" data-er="skip"><input type="text" class="er-setting-in" data-er="setting"
        data-row="${id}" value="${escape(settingDraft[row.id] !== undefined ? settingDraft[row.id] : (row.setting || ''))}" placeholder="—"
        title="세팅명을 손으로 적습니다 — 월별 예산의 그 줄에 담겨 다른 사람에게도 보입니다"></td>
      <td class="bg-live">${escape(row.live || '') || dash}</td>
      <td class="bg-span">${at}</td>
      <td class="perf-num">${row.goal ? num(row.goal) : dash}</td>
      <td class="perf-num">${row.cps ? won(row.cps) : dash}</td>
      <td class="perf-num bg-cost"><span${rowManual(row) ? ' class="is-manual" title="수기로 적은 금액입니다"' : ''}>${cost ? won(cost) : dash}</span></td>
      <td class="perf-num er-rate${goal && sold >= goal ? ' is-good' : ''}"
        title="${kin.length > 1 ? `판매채널 ${escape(row.channel || '')} 전체 — 실판매량 ${num(sold)} ÷ 목표수량 합 ${num(goal)}` : ''}">${goal ? perfPercent(sold / goal) : dash}</td>
      <td class="perf-num bg-used er-used-cell" data-er="skip">
        <input type="text" inputmode="numeric" class="er-used-in" data-er="used" data-row="${id}"
          value="${escape(used ? num(used) : '')}" placeholder="—"
          title="월별 예산의 실사용비와 같은 칸입니다 — 여기서 적어도 거기에 담깁니다 (브랜드검색은 빼고 적어 주세요)">
        <label class="er-used-file" title="이 줄의 전매체 파일을 붙이면 그 광고비로 채웁니다 (브랜드검색은 뺍니다)">
          <i data-lucide="paperclip"></i>
          <input type="file" accept=".json,application/json" multiple hidden
            data-er="usedFile" data-row="${id}"></label></td>
      ${shown ? `<td class="perf-num">${got ? money(got.spend) : dash}</td>
        <td class="perf-num"><span${revTyped(key)
    ? ` class="is-manual" title="수기로 적은 총 매출입니다${got ? ` (붙인 파일의 판매전환값은 ${money(got.rev)})` : ''}"` : ''}>${shown.rev || revTyped(key) ? money(shown.rev) : dash}</span></td>
        <td class="perf-num"><span${soldTyped(key)
    ? ` class="is-manual" title="수기로 적은 총 판매수입니다${got ? ` (붙인 파일이 센 구매 수는 ${num(got.buy)} — 판매량에는 쓰지 않습니다)` : ''}"`
    : ' title="판매량은 손으로 적은 값만 셉니다 — 총 판매수나 단계별 판매수를 적어 주세요"'}>${shown.buy || soldTyped(key) ? num(shown.buy) : dash}</span></td>
        <td class="perf-num" title="${escape(cpaWhy(key, alarm))}">${cpaOf(shown, spend, got, alarm, key)}</td>
        <td class="perf-num" title="${escape(roasWhy(key))}"><span${revTyped(key)
    ? ' class="is-manual"' : ''}>${spend && shown.rev ? perfRoas(ratio(shown.rev, spend) || 0) : dash}</span></td>`
    : `<td class="er-none" colspan="5">파일을 붙이거나 판매수 · 매출을 적으면 채워집니다</td>`}
      <td class="er-own" data-er="skip">
        <label class="er-pick" title="${escape(row.sku || '이 줄')} 의 전매체 파일 (이 줄에만 붙습니다 · 주차마다 하나씩)">
          <i data-lucide="${own.length ? 'file-check' : 'paperclip'}"></i>${own.length ? `${own.length}개` : '파일'}
          <input type="file" accept=".json,application/json" multiple data-er="one" data-channel="${escape(key)}" hidden>
        </label>
        ${own.length ? `<button type="button" class="er-off" data-er="offone" data-channel="${escape(key)}"
          title="이 줄에 붙인 파일을 지웁니다 (담아 둔 것까지)"><i data-lucide="x"></i></button>` : ''}
        ${minixWaiting(row) ? `<button type="button" class="er-mx is-wait" data-er="mxopen" data-row="${id}"
          title="미닉스 행사와 짝이 아직 없어 미닉스 워크스페이스로 보내지 못했습니다 — 눌러서 골라 주세요">미닉스 고르기</button>`
    : linkOf(row) ? `<button type="button" class="er-mx" data-er="mxopen" data-row="${id}"
          title="미닉스 행사: ${escape(linkOf(row).event || linkOf(row).id)} — 눌러서 바꿉니다">미닉스 ✓</button>` : ''}
      </td>
    </tr>${open === row.id
      ? `<tr class="er-more"><td colspan="${HEAD.length}">${detailCard(row, alarm)}</td></tr>` : ''}`;
  };

  /* 달성률은 **실판매량 ÷ 목표수량**이다 — 이 표가 묻는 것은 "얼마나 팔렸나" 라서다.
     판매량은 손으로 적은 값만 센다 (총판매수 · 없으면 단계별로 적은 값).
     목표를 넘기면 표를 낸다 — 좋은 쪽이라 붉게 쓰지 않는다. */
  /* 구분 · 파트가 맨 앞이다 — 표를 훑을 때 먼저 찾는 것이 '어느 갈래의 무슨 파트인가' 라서다.
     진행광고매체 칸은 뺐다. 줄을 펼치면 단계별 매체성과에서 매체마다 숫자와 함께 보이는데,
     여기서는 이름만 늘어놓아 정작 숫자 칸을 밀어내고 있었다.

     광고비 칸 둘은 **브랜드검색이 들었나 안 들었나**로 갈린다 — 이름을 그대로 그렇게 적는다.
       브검제외 광고비  월별 예산의 실사용비. 채울 때 브랜드검색을 뺀다 (정액이라
                       고정비의 '브랜드검색' 항목에 이미 잡혀 있다 — 또 넣으면 두 번 센다)
       브검포함 광고비  붙인 전매체 파일의 집행 광고비. 파일에 브랜드검색 줄이 있으면 들어 있다
     예전 이름(실사용비 · 집행 광고비)으로는 둘이 왜 다른지 표만 봐서는 알 수가 없었다. */
  const HEAD = ['구분', '파트', '판매채널', '행사명', '세팅명', '라이브일정', '광고기간', '목표수량', '목표 CPS',
    '광고비', '달성률', '브검제외 광고비', '브검포함 광고비', '총매출', '판매량', '실 CPA', 'ROAS', '파일'];
  // 이름만으로는 무엇을 무엇으로 나눈 값인지 알 수 없는 칸에 한 줄 적어 둔다
  const HEAD_NOTE = {
    '달성률': '판매량 ÷ 목표수량',
    '광고비': 'CPS×목표수량',
    '브검제외 광고비': '월별 예산의 실사용비',
    '브검포함 광고비': '붙인 파일',
    '총매출': '적은 총 매출 · 없으면 파일',
    '판매량': '손으로 적은 값만',
    '실 CPA': '브검제외 광고비 · 없으면 파일 ÷ 판매량',
    '세팅명': '손으로 적는 칸',
  };
  const HEAD_NUM_FROM = 7;         // 이 칸부터 숫자다 (오른쪽 맞춤)

  /* ── ① 종합결과 ────────────────────────────────────────────────
     붙인 파일을 다 더한 값이다. 그 위에 **사람이 적은 값이 이긴다** — 차례는 늘 이것이다.
       ① 적어 둔 **총 판매수 · 총 매출** (판매처에서 센 수다)
       ② 단계마다 적어 둔 판매수 · 매출
       ③ 붙인 파일이 센 구매 수 · 판매전환값 (매체가 준 값)
     한동안 ①이 빠져 있었다. 그래서 총 판매수를 적어도 판매량 칸은 파일 값 그대로였고,
     같은 화면 안에서 달성률 · 카테고리별은 적은 값으로, 판매량 칸은 파일 값으로 —
     한 화면이 두 말을 했다. 세는 자리를 여기 하나로 모은다. */
  /* **판매량은 손으로 적은 값만 센다.** 매체가 보고하는 구매 수는 어트리뷰션이 붙은
     값이라 판매처에서 센 수와 늘 다르고, 제휴처럼 매체가 아예 못 세는 행사도 있다.
     섞어 쓰면 어떤 줄은 판매처 수, 어떤 줄은 매체 수가 되어 CPS 를 줄끼리 견줄 수 없다.
       ① 그 줄에 적어 둔 **총 판매수** 가 있으면 그 값
       ② 없으면 **단계마다 적어 둔 판매수**의 합 (적은 단계만 더한다)
       ③ 둘 다 없으면 0 — 화면에는 '—' 로 비어 보인다 (아직 아무도 안 적었다는 뜻이다)
     매출은 그대로다 — 적은 값이 이기되 없으면 파일의 판매전환값을 쓴다. */
  const wholeOf = (promo) => {
    const packs = phasePacks(promo);
    const rows = rowsFor(promo);
    const whole = sumOf(rows);
    whole.buy = packs.reduce((sum, one) => {
      const typed = phaseTyped(promo, one.name);
      return sum + (typed.sales !== '' ? (Number(typed.sales) || 0) : 0);
    }, 0);
    /* 매출도 판매량과 같이 **손으로 적은 값만** 센다 (총 매출 · 없으면 단계별로 적은 매출).
       파일의 판매전환값은 매체가 센 값이라 ④ 단계별 매체성과에서만 본다. */
    whole.rev = packs.reduce((sum, one) => {
      const typed = phaseTyped(promo, one.name);
      return sum + (typed.rev !== '' ? (Number(typed.rev) || 0) : 0);
    }, 0);
    whole.conv = 0;   // 매체가 센 결과도 쓰지 않는다 (신청은 사전알림 칸에 적은 값)
    return withTyped(whole, { sales: typedOf(promo).sales, rev: typedOf(promo).rev });
  };

  /* 이 줄의 판매량 · 매출이 **손으로 적은 값인가** — 화면에 표를 내려고 묻는다.
     (적은 값이면 파일 값과 다를 수밖에 없다. 다른 까닭을 말해 주지 않으면
      보는 사람은 숫자가 틀렸다고 여긴다) */
  const soldTyped = (promo) => typedOf(promo).sales !== '';
  const revTyped = (promo) => typedOf(promo).rev !== '';

  const wholeBox = (promo, alarm) => {
    const one = wholeOf(promo);
    const brand = brandSpend(rowsFor(promo));
    /* **광고비에서만** 브검 몫을 뺀다. 전환 · 매출은 그대로다 — 브검으로 산 전환도
       행사가 거둔 전환이라서다. 그래서 셈한 칸(CPS · ROAS · CPC · CPM)이 그 광고비로
       다시 셈해진다. [브검 포함] 을 켜면 매체가 준 값 그대로 둔다. */
    const shown = withPreCpa(withBrand ? one : { ...one, spend: Math.max(one.spend - brand, 0) },
      promo, alarm);
    return `<div class="bg-stats er-hero">
      ${metricsOf(alarm).map((each) => statBox(metricName(each, alarm), each.cell(shown, alarm), '')).join('')}
    </div>
    ${brand ? `<p class="perf-note er-brand-note">${withBrand
      ? `브랜드검색 광고비 <b>${money(brand)}</b> 이 <b>들어 있는</b> 값입니다 — 고정비의 '브랜드검색' 과 겹칩니다.`
      : `브랜드검색 광고비 <b>${money(brand)}</b> 을 뺀 값입니다 — 전환 · 매출 · 노출 · 클릭은 그대로라 <b>ROAS 는 높게, CPS 는 낮게</b> 보입니다.`}</p>` : ''}`;
  };

  /* ── ② 사전알림 ────────────────────────────────────────────────
     사전알림을 켠 행사만 보여 준다. 세션 → 신청폼 → 신청 → 구매로 이어지는 앞단이다.
     매체가 주지 않는 값이라(GA4 · 신청폼) 네 칸을 손으로 적고, 비율 넷은 여기서 센다.
     비율은 **담지 않는다** — 적은 네 칸에서 바로 나오는 값이라, 함께 담아 두면
     한쪽만 고쳐졌을 때 어느 것이 맞는지 알 수 없게 된다. */
  const alarmBox = (promo) => {
    const one = typedOf(promo);
    const sessions = preNum(one.sessions);
    const formIn = preNum(one.formIn);
    const ask = preNum(one.ask);
    const buy = preNum(one.buy);
    const inBox = (key, label, hint) => `<span class="bg-stat er-stat-in" data-er="skip">
      <small>${escape(label)}</small>
      <b><input type="text" inputmode="numeric" class="er-in" data-er="typed" data-key="${key}"
        data-channel="${escape(promo)}" value="${escape(numText(one[key]))}" placeholder="—"></b>
      <em>${escape(hint)}</em></span>`;
    return `<div class="bg-stats er-alarm-box">
      ${inBox('sessions', '세션수', '사전알림 페이지에 들어온 세션')}
      ${inBox('formIn', '신청폼진입', '신청폼까지 간 수')}
      ${inBox('ask', '신청완료', '실제로 신청을 마친 수')}
      ${inBox('buy', '구매수', '신청한 사람 중 산 수')}
      ${statBox('사전알림 구매율', pctText(ratio(buy, ask)), '구매수 ÷ 신청완료')}
      ${statBox('진입률', pctText(ratio(formIn, sessions)), '신청폼진입 ÷ 세션수')}
      ${statBox('신청률', pctText(ratio(ask, formIn)), '신청완료 ÷ 신청폼진입')}
      ${statBox('세션진입신청률', pctText(ratio(ask, sessions)), '신청완료 ÷ 세션수')}
    </div>`;
  };

  /* ── ③ 단계별 종합결과 ──────────────────────────────────────── */
  const phaseTable = (promo, alarm) => {
    const packs = phasePacks(promo);
    if (!packs.length) {
      return '<p class="perf-note">붙인 전매체 파일이 없습니다 — 전매체 검색에서 단계 날짜를 '
        + '적고 내려받은 파일을 붙이면 사전 · 당일 · 사후로 갈라 보여 드립니다.</p>';
    }
    /* 이 표는 **위의 종합결과와 같은 기준**이어야 한다. 한 화면 안에서 같은 행사를 놓고
       위아래가 다른 CPS · CPA 를 말하면 어느 쪽도 못 믿는다. 앞서 어긋나 있었다:
         · 광고비 — 여기만 파일 그대로라 브랜드검색이 들어 있었다 ([브검 포함] 도 안 들었다)
         · 판매량 — 여기만 단계에 안 적었으면 파일의 구매 수로 물러섰다
       둘 다 맞춘다. 광고비는 브검을 빼고(스위치를 켜면 넣고), 판매량은 적은 값만 센다. */
    const lines = packs.map((one) => {
      const typed = phaseTyped(promo, one.name);
      const sum = sumOf(one.rows);
      sum.spend = paidSpend(one.rows);
      // 판매수 · 매출 · 신청은 **손으로 적은 값만** 센다 (매체 숫자는 ④ 단계별 매체성과에서)
      sum.buy = typed.sales !== '' ? (Number(typed.sales) || 0) : 0;
      sum.rev = typed.rev !== '' ? (Number(typed.rev) || 0) : 0;
      sum.conv = 0;
      sum.phase = one.name;          // CPS · CPA 가 이걸 보고 나눌 밑을 고른다
      return { ...one, typed: typed, sum: sum };
    });
    /* 합계는 **줄을 다 더해 다시 계산한다** — 단계별 ROAS · CPS 를 평균 내면 틀린다
       (광고비가 큰 단계가 더 무겁다). 판매수 · 매출만 단계별 값을 더한다 —
       손으로 적은 단계가 섞일 수 있어, 그래야 합계가 보이는 줄들과 맞는다. */
    const everyRow = packs.reduce((all, one) => all.concat(one.rows), []);
    const whole = sumOf(everyRow);
    whole.spend = paidSpend(everyRow);
    whole.buy = lines.reduce((sum, one) => sum + (Number(one.sum.buy) || 0), 0);
    whole.rev = lines.reduce((sum, one) => sum + (Number(one.sum.rev) || 0), 0);
    /* 사전알림 행사의 합계 CPA 는 **사전 단계 광고비 ÷ 사전 신청**이다 (종합결과와 같다).
       CPS(판매량) 는 그대로 전체 광고비 ÷ 판매량이다. */
    if (alarm) {
      const pre = lines.filter((one) => asksOf(one.name));
      whole.cpaSpend = whole.spend;
      whole.cpaBase = askBase(promo);
      whole.cpaTag = '신청';
      if (pre.length) {
        whole.cpaSpend = pre.reduce((sum, one) => sum + (Number(one.sum.spend) || 0), 0);
        whole.cpaTag = '사전';
        // 사전 단계가 하나뿐이면 그 줄도 적은 신청완료로 나눈다 (합계와 같은 값이 되게)
        if (pre.length === 1) {
          pre[0].sum.cpaSpend = whole.cpaSpend;
          pre[0].sum.cpaBase = whole.cpaBase;
        }
      }
    }
    const anyTyped = lines.some((one) => one.typed.sales !== '' || one.typed.rev !== '');
    return `<div class="tool-table-wrap"><table class="tool-table er-split">
        <thead><tr><th>단계</th><th>기간</th>${metricHeads(alarm, alarm)}
          <th class="perf-num er-typed-head">적은 판매수</th>
          <th class="perf-num er-typed-head">적은 매출</th></tr></thead>
        <tbody>
          <tr class="tr-sum"><td><b>합계</b></td><td>${dash}</td>${metricRow(whole, alarm)}
            <td class="perf-num" colspan="2">${anyTyped ? '적은 값으로 셌습니다' : dash}</td></tr>
          ${lines.map((one) => `<tr>
          <td><b>${escape(one.name)}</b></td>
          <td>${escape(span(one.since, one.until)) || dash}</td>
          ${metricRow(one.sum, alarm)}
          <td class="perf-num" data-er="skip"><input type="text" inputmode="numeric" class="er-phase-in"
            data-er="phase" data-key="sales" data-phase="${escape(one.name)}"
            data-channel="${escape(promo)}" value="${escape(numText(one.typed.sales))}" placeholder="—"></td>
          <td class="perf-num" data-er="skip"><input type="text" inputmode="numeric" class="er-phase-in"
            data-er="phase" data-key="rev" data-phase="${escape(one.name)}"
            data-channel="${escape(promo)}" value="${escape(numText(one.typed.rev))}" placeholder="—"></td>
        </tr>`).join('')}</tbody>
      </table></div>
      ${packs.length === 1 && packs[0].name === '(단계 없음)'
    ? '<p class="perf-note">이 파일에는 단계 날짜가 없습니다 — 전매체 검색에서 사전 · 당일 · 사후 날짜를 적고 다시 내려받아 주세요.</p>' : ''}`;
  };

  /* 매체를 손으로 적는 칸. 표 안에 한 줄로 끼워 넣는다 — 표 밖에 두면 어느 단계에
     적는 것인지 알 수 없다. 적는 칸은 **누를 때만** 세운다 (단계가 넷이면 안 쓰는
     칸 셋이 늘 자리를 먹는다). */
  const HAND_FIELDS = [['media', '매체', 'text'], ['campaign', '캠페인', 'text'],
    ['spend', '광고비', 'number'], ['imp', '노출', 'number'], ['clk', '클릭', 'number'],
    ['conv', '판매량', 'number'], ['rev', '판매전환값', 'number']];
  const handForm = (promo, name) => `<tr class="er-hand-row"><td colspan="${metricsOf(isAlarm(promo)).length + 1}" data-er="skip">
      <div class="er-hand">
        ${HAND_FIELDS.map(([key, label, kind]) => `<label>${escape(label)}
          <input type="${kind}"${kind === 'number' ? ' min="0" step="1"' : ''} data-hand="${key}"
            ${key === 'campaign' ? 'placeholder="비워도 됩니다"' : ''}></label>`).join('')}
        <button type="button" class="er-hand-put" data-er="handput"
          data-channel="${escape(promo)}" data-phase="${escape(name)}">넣기</button>
        <button type="button" class="er-hand-off" data-er="handoff">취소</button>
        <p class="er-hand-why">전매체 파일에 안 잡히는 매체(제휴 · 인플루언서 · 오프라인)를 적습니다.
          적은 값은 이 단계는 물론 줄의 표 · 단계별 종합결과에도 함께 셉니다.</p>
      </div></td></tr>`;

  /* ── ④ 단계별 매체성과 ──────────────────────────────────────────
     단계마다 어느 매체가 돌렸나. 매체 이름을 누르면 그 아래 **캠페인**까지 펼친다 —
     매체 합계만 보면 '메타가 비싸다' 까지밖에 못 말하는데, 대개 비싼 것은 그 안의
     캠페인 하나다. 여기 판매량은 **매체가 준 값 그대로**다 (손으로 적은 판매수는
     어느 매체 몫인지 알 수 없어 나누지 않는다 — 위 ③ 에서만 덮는다). */
  const mediaTable = (rowId, promo, alarm) => {
    // 1일 · 7일을 골랐으면 그 값으로 바꿔 센다 (winRow — 손으로 적은 매체는 그대로)
    const packs = phasePacks(promo).map((one) => ({ ...one, rows: one.rows.map(winRow) }));
    if (!packs.length) return '<p class="perf-note">붙인 전매체 파일이 없습니다.</p>';
    /* 1일 · 7일 값은 파일을 받을 때 함께 담긴다. 그 전에 받은 파일의 메타 · 카카오 줄에는
       없어서 파일 기준 그대로 남는다 — 그렇다고 알려 주지 않으면 바뀐 줄 알고 읽는다. */
    const stale = erWindow ? packs.reduce((all, one) => all.concat(one.rows), [])
      .filter((row) => !row.hand && !row.win && (row.source === 'meta' || row.source === 'kakao')).length : 0;
    /* 고른 기준과 파일 기본(광고세트 설정 — 대개 조회까지 든다) 판매량을 나란히 적는다.
       협업 광고(오늘의집 등)는 구매 대부분이 '조회' 로 잡혀, 1일 클릭이면 46 → 2 처럼 확 준다 —
       그걸 모르고 보면 메타와 숫자가 다르다고 읽는다 (11/18). */
    const rawRows = erWindow ? phasePacks(promo).reduce((all, one) => all.concat(one.rows), []) : [];
    const buyRaw = rawRows.reduce((sum, row) => sum + buyOf(row), 0);
    const buyWin = rawRows.reduce((sum, row) => sum + buyOf(winRow(row)), 0);
    const winNote = erWindow
      ? `<p class="perf-note">${erWindow === '1d' ? '1일' : '7일'} 클릭 기준으로 셌습니다 (메타 · 카카오).${buyRaw !== buyWin
        ? ` <b>파일 기본 기준(광고세트 설정 · 메타 관리자 화면과 같은 값)이면 판매량 ${num(buyRaw)}</b> — 지금 ${num(buyWin)}. 위 [${erWindow === '1d' ? '1일' : '7일'} 클릭] 을 끄면 기본 기준으로 봅니다.` : ''}${stale
        ? ` 다만 <b>${num(stale)}줄</b>은 1일 · 7일 값이 담기기 전에 받은 파일이라 파일 기준 그대로입니다 — 전매체에서 다시 받아 붙여 주세요.` : ''}</p>`
      : '';
    const block = (phase) => {
      /* 손으로 적은 매체는 **따로 세운다** — 같은 이름의 파일 매체와 합쳐지면
         어느 줄을 지우는 것인지 집을 수가 없다. 보이는 이름은 그대로 매체 이름이다. */
      const bucket = {};
      phase.rows.forEach((row) => {
        const name = String(row.sourceName || '(매체 미상)');
        const key = row.hand ? `${name} /수기 ${row.handAt}` : name;
        if (!bucket[key]) bucket[key] = { name: name, hand: !!row.hand, at: row.handAt, rows: [] };
        bucket[key].rows.push(row);
      });
      const campsOf = (key) => {
        const inside = {};
        bucket[key].rows.forEach((row) => {
          const name = String(row.campaign || row.adset || '(캠페인 미상)');
          if (!inside[name]) inside[name] = [];
          inside[name].push(row);
        });
        return Object.keys(inside).map((name) => ({ name: name, sum: sumOf(inside[name]) }))
          .sort((a, b) => b.sum.spend - a.sum.spend);
      };
      const lines = Object.keys(bucket).map((key) => ({ key: key, ...bucket[key], sum: sumOf(bucket[key].rows) }))
        .sort((a, b) => b.sum.spend - a.sum.spend);   // 광고비가 큰 매체가 위로
      const adding = handOpen === `${rowId}|${phase.name}`;
      return `<tr class="er-phase-head">
          <td><b>${escape(phase.name)}</b>${phase.since
        ? ` <small>${escape(span(phase.since, phase.until))}</small>` : ''}
            <button type="button" class="er-hand-add" data-er="handopen"
              data-channel="${escape(promo)}" data-phase="${escape(phase.name)}"
              title="전매체 파일에 안 잡히는 매체(제휴 · 인플루언서 · 오프라인)를 이 단계에 적습니다"
              >＋ 매체</button></td>
          ${metricRow(sumOf(phase.rows), alarm)}
        </tr>`
        + (adding ? handForm(promo, phase.name) : '')
        + lines.map((one) => {
          const key = `${rowId}|${phase.name}|${one.key}`;
          const isOpen = openMedia === key;
          return `<tr class="er-mrow${isOpen ? ' is-open' : ''}${one.hand ? ' is-hand' : ''}" data-er="media" data-key="${escape(key)}">
            <td class="er-mname"><i data-lucide="chevron-right"></i>${escape(one.name)}${one.hand
            ? '<span class="er-hand-tag">수기</span>'
              + `<button type="button" class="er-hand-del" data-er="handdel" data-channel="${escape(promo)}"
                  data-phase="${escape(phase.name)}" data-at="${one.at}" title="이 수기 매체 지우기">✕</button>` : ''}</td>
            ${metricRow(one.sum, alarm)}
          </tr>` + (isOpen ? campsOf(one.key).map((each) => `<tr class="er-camp">
            <td class="er-cname">${escape(each.name)}</td>
            ${metricRow(each.sum, alarm)}
          </tr>`).join('') : '');
        }).join('');
    };
    return `${winNote}<div class="tool-table-wrap"><table class="tool-table er-split">
        <thead><tr><th>단계 · 매체 · 캠페인</th>${metricHeads(alarm)}</tr></thead>
        <tbody>${packs.map(block).join('')}</tbody>
      </table></div>`;
  };

  /* 사람이 적는 칸. 매체가 주는 값이 아니라 **판매처에서 세는 값**이다.
     광고가 보고하는 전환은 어트리뷰션이 붙은 값이라 실제로 팔린 수와 다르다. */
  const typedBar = (promo) => {
    const one = typedOf(promo);
    const brand = brandSpend(rowsFor(promo));   // 브검이 섞인 행사에만 체크를 낸다
    const box = (key, name, hint) => `<label class="er-typed" title="${escape(hint)}" data-er="skip">${escape(name)}
      <input type="text" inputmode="numeric" data-er="typed" data-key="${key}"
        data-channel="${escape(promo)}" value="${escape(numText(one[key]))}" placeholder="—"></label>`;
    return `<div class="er-typed-bar">
      ${box('sales', '총 판매수', '판매처에서 센 실제 판매 건수 (광고가 보고한 전환수와 다릅니다)')}
      ${box('rev', '총 매출', '판매처에서 센 실제 매출 (광고가 보고한 판매전환값과 다릅니다)')}
      <label class="er-typed er-alarm" data-er="skip"
        title="사전알림을 받은 행사면 켜 주세요 — 아래 표의 CPS 가 CPA 로 바뀌고 사전알림 칸이 열립니다">
        <input type="checkbox" data-er="alarm" data-channel="${escape(promo)}"${one.alarm ? ' checked' : ''}>사전알림</label>
      ${brand ? `<span class="er-typed er-brand-tag"
        title="이 행사에 섞인 브랜드검색 광고비입니다. 넣고 빼는 것은 화면 맨 위 [브검 포함] 으로 고릅니다">
        브랜드검색 <small>${money(brand)}</small></span>` : ''}
      ${one.alarm ? '<span class="er-typed-note">사전알림 행사 — <b>CPA</b> 는 사전 광고비 ÷ 적은 신청완료, <b>CPS(판매량)</b> 는 전체 광고비 ÷ 적은 판매수</span>' : ''}
    </div>`;
  };

  /* ── 발행 소재 ──────────────────────────────────────────────────
     전매체 파일에는 **광고그룹 줄까지만** 들어 있다. 어떤 소재를 발행했는지는
     담겨 있지 않아, 파일에 실린 매체 · 계정 · 광고그룹 번호로 **그때 물어본다.**
     그래서 파일이 작게 유지되고 미리보기도 늘 최신이다.

     대신 매체를 다녀오느라 몇 초 걸린다 — 그래서 **누를 때만** 묻고,
     한 번 받아 둔 것은 다시 묻지 않는다 ([다시 묻기] 를 누르면 새로 받는다).

     묻는 것은 **매체 · 계정마다 한 번**이다.

     처음에는 광고그룹마다 따로 물었다 — 한 행사에 광고그룹이 열댓 개면 이 웹앱을
     열댓 번 다녀오는데, 아무 일도 안 하는 왕복 하나가 1.5~4초라 그것이 기다림의
     대부분이었다. 그래서 같은 매체 · 같은 계정끼리 묶었다 (manyCreatives).

     그런데 묶음까지 **한 요청에 다 실으면 도로 느려진다.** 시트 쪽은 한 요청 안에서
     차례로 도는데, 매체마다 제 값이 있다 — 네이버 GFA 는 성과 시트를 통째로 훑고
     (10초 안팎), 카카오는 보고서에 5.5초 간격이 걸려 있다. 묶어 보내면 그 값이
     **더해지고**, 나눠 보내면 브라우저가 한꺼번에 던져 **가장 느린 하나**로 끝난다.

     그래서 묶기는 하되 **묶음마다 따로** 던진다. 광고그룹 열둘이 메타 하나 ·
     네이버 하나면 요청은 둘이고, 기다림은 둘 중 느린 쪽이다. */
  const spotsOf = (promo) => {
    const out = [];
    rowsFor(promo).forEach((row) => {
      if (!row.account || !row.id) return;
      const mark = `${row.source}|${row.account}|${row.id}`;
      if (!out.some((one) => one.mark === mark)) {
        out.push({ mark: mark, source: row.source, sourceName: row.sourceName,
          account: row.account, adset: row.id, name: row.adset });
      }
    });
    return out;
  };

  /* 물어볼 기간. 붙인 파일이 덮는 기간을 통째로 감싼다.
     파일에 기간이 안 적혀 있으면 월별 예산의 광고기간을 쓴다. */
  const rangeFor = (promo, row) => {
    let since = '';
    let until = '';
    packsOf(promo).forEach((one) => {
      if (one.range.since && (!since || one.range.since < since)) since = one.range.since;
      if (one.range.until && (!until || one.range.until > until)) until = one.range.until;
    });
    return { since: since || String((row && row.since) || ''),
      until: until || String((row && row.until) || '') };
  };

  const askCreatives = (promo, row, again) => {
    if (adsGot[promo] && !again) return;
    const spots = spotsOf(promo);
    const range = rangeFor(promo, row);

    // 왜 못 묻는지 먼저 말해 준다 — 빈 칸만 나오면 까닭을 알 수 없다
    const stop = (why) => {
      adsGot[promo] = { status: 'ready', rows: [], notes: [why], range: range };
      render();
    };
    if (!spots.length) {
      stop(packsOf(promo).length
        ? '붙인 파일에 광고그룹 번호가 없습니다 — 전매체에서 파일을 다시 내려받아 주세요.'
        : '이 행사에 붙은 파일이 없습니다 — 전매체 파일을 먼저 붙여 주세요.');
      return;
    }
    if (!range.since || !range.until) {
      stop('물어볼 기간을 알 수 없습니다 — 파일에 조회 기간이 없고, 월별 예산에도 광고기간이 비어 있습니다.');
      return;
    }

    const kinds = [];
    spots.forEach((one) => {
      const mark = `${one.source}|${one.account}`;
      if (kinds.indexOf(mark) < 0) kinds.push(mark);
    });
    /* 묶음들을 한꺼번에 던지므로 기다림은 합이 아니라 **가장 느린 하나**다 */
    const start = Date.now();
    const eta = kinds.reduce((most, mark) => Math.max(most, adsGuess(mark.split('|')[0])), 0);
    adsGot[promo] = { status: 'loading', rows: [], notes: [], range: range,
      spots: spots.length, packs: kinds.length, left: kinds.length, start: start, eta: eta };
    render();
    adsClock();

    const done = (rows, notes) => {
      if (!adsGot[promo] || adsGot[promo].range !== range) return;   // 그 사이 다른 것을 눌렀다
      adsGot[promo] = { status: 'ready', rows: rows, notes: notes, range: range };
      render();
    };

    /* 매체 · 계정으로 묶는다. 묶음 하나가 요청 하나다 — 브라우저가 한꺼번에 던지므로
       기다림은 묶음들의 합이 아니라 **가장 느린 하나**다. */
    const packs = [];
    const where = {};
    spots.forEach((one) => {
      const mark = `${one.source}|${one.account}`;
      if (where[mark] === undefined) {
        where[mark] = packs.length;
        packs.push({ source: one.source, sourceName: one.sourceName,
          account: one.account, adsets: [] });
      }
      packs[where[mark]].adsets.push(one.adset);
    });

    /* 도착하는 대로 그린다. 매체마다 제 값이 달라 (메타 몇 초 · 네이버 GFA 는 성과
       시트를 통째로 훑어 열 몇 초) 다 기다리면 가장 느린 하나에 모두가 묶인다.
       먼저 온 것부터 보여 주고, 아직 몇 곳이 오는 중인지 위에 적어 둔다. */
    let old = false;   // 시트가 옛 판이라 이 길을 모른다
    let left = packs.length;
    const rows = [];
    const notes = [];
    const waits = {};   // 아직 안 온 묶음 → 얼마나 걸릴 것 같은가
    packs.forEach((pack, at) => { waits[at] = adsGuess(pack.source); });
    const paint = () => {
      if (!adsGot[promo] || adsGot[promo].range !== range) return;   // 그 사이 다른 것을 눌렀다
      const rest = Object.keys(waits).reduce((most, at) => Math.max(most, waits[at]), 0);
      adsGot[promo] = { status: left ? 'loading' : 'ready',
        rows: rows.slice(), notes: notes.slice(), range: range,
        spots: spots.length, packs: packs.length, left: left,
        start: start, eta: Math.max(rest, Math.round((Date.now() - start) / 1000)) };
      render();
      if (left) adsClock(); else adsTock();
    };

    packs.forEach((pack, at) => askSheet({ action: 'manyCreatives',
      since: range.since, until: range.until, refresh: !!again,
      jobs: pack.adsets.map((id) => ({ source: pack.source, sourceName: pack.sourceName,
        account: pack.account, adset: id })) })
      .then((body) => {
        (body.rows || []).forEach((one) => rows.push(one));
        (body.notes || []).forEach((one) => notes.push(one));
      })
      .catch((reason) => {
        if (/모르는 요청/.test(reason.message)) old = true;
        else notes.push(`${pack.sourceName || pack.source} — ${reason.message}`);
      })
      .then(() => {
        left -= 1;
        adsLearn(pack.source, (Date.now() - start) / 1000);   // 다음번 어림이 더 맞아진다
        delete waits[at];
        /* 시트가 아직 옛 판이면 이 길을 모른다. 다 돌아온 뒤 예전처럼 하나씩 묻는다 —
           느릴 뿐 답은 같다. 배포하고 나면 저절로 빠른 길로 간다. */
        if (!left && old) { askOneByOne(promo, spots, range, done); return; }
        paint();
      }));
  };

  /* 옛 길 — 광고그룹마다 하나씩 묻는다. 시트를 새 판으로 배포하기 전까지의 길이다. */
  const askOneByOne = (promo, spots, range, done) => {
    const notes = ['시트가 아직 옛 판이라 광고그룹마다 따로 물었습니다 —'
      + ' Apps Script 를 새 버전으로 다시 배포하면 한 번에 받아 훨씬 빠릅니다.'];
    Promise.all(spots.map((one) => askSheet({ action: `${one.source}Creatives`,
      account: one.account, adset: one.adset, since: range.since, until: range.until })
      .then((found) => (found.creatives || []).map((each) => ({ ...each, sourceName: one.sourceName })))
      .catch((reason) => {
        notes.push(`${one.sourceName} · ${one.name} — ${reason.message}`);
        return [];
      }))).then((packs) => {
      done(packs.reduce((into, each) => into.concat(each), []), notes);
    });
  };

  /* ── 소재 카드 ────────────────────────────────────────────────
     **영상 소재는 눌러서 영상을 본다.** 미리보기만 열면 표지 그림 한 장이라,
     무엇을 내보냈는지 알 수가 없다.
       유튜브  구글 · 유튜브 소재는 11자 글자 번호다 → watch?v=
       메타    숫자 번호다 → facebook.com/watch/?v=
     영상이 아니거나 번호가 없으면 미리보기 그림을 연다 (지금까지와 같다).
     네이버 GFA · 카카오는 영상 번호를 주지 않아 늘 그림이다. */
  const adVideo = (one) => {
    const id = String((one && one.video) || '').trim();
    if (!id) return '';
    if (/^\d{10,}$/.test(id)) return `https://www.facebook.com/watch/?v=${id}`;
    if (/^[\w-]{11}$/.test(id)) return `https://www.youtube.com/watch?v=${id}`;
    return '';
  };
  const adLink = (one) => adVideo(one) || String((one && one.thumbnail) || '');

  /* 줄 세우기. 보이는 칸으로만 세운다 — 카드에 없는 값으로 세우면
     왜 이 차례인지 알 수가 없다. */
  const AD_SORTS = [
    ['buy', '전환순', (one) => Number(one.purchase) || 0],
    ['imp', '노출순', (one) => Number(one.impressions) || 0],
    ['spend', '광고비순', (one) => Number(one.spend) || 0],
    ['clk', '클릭순', (one) => Number(one.linkClicks || one.clicks) || 0],
    ['roas', 'ROAS순', (one) => ((Number(one.spend) || 0) > 0
      ? (Number(one.revenue) || 0) / Number(one.spend) : 0)],
  ];
  let adsSort = 'spend';

  /* ── 얼마나 남았나 ──────────────────────────────────────────────
     매체마다 걸리는 시간이 아주 다르다 — 메타는 몇 초, 브랜드검색은 서른 초가 넘는다.
     그래서 「몇 초 걸립니다」 한마디로는 기다리는 사람이 아무것도 알 수 없다.
     **지난번에 실제로 걸린 시간**을 매체마다 이 브라우저에 담아 두고 그것으로 센다
     (처음 보는 매체는 아래 어림값으로 시작해, 한 번 다녀오면 제 값으로 바뀐다). */
  const ADS_SECS = { meta: 8, google: 9, kakao: 12, naver: 16, naverGfa: 20, naverSa: 35 };
  const ADS_MEMO = 'minix-event-ads-secs';
  const adsMemo = () => {
    try { return JSON.parse(localStorage.getItem(ADS_MEMO) || '{}') || {}; } catch (e) { return {}; }
  };
  const adsGuess = (source) => Number(adsMemo()[source]) || ADS_SECS[source] || 12;
  const adsLearn = (source, secs) => {
    if (!(secs > 0) || secs > 600) return;   // 창을 덮어 뒀거나 하는 값은 안 배운다
    const memo = adsMemo();
    const had = Number(memo[source]) || 0;
    memo[source] = Math.round(had ? (had + secs) / 2 : secs);   // 지난번과 반반 — 한 번 느렸다고 확 튀지 않게
    try { localStorage.setItem(ADS_MEMO, JSON.stringify(memo)); } catch (e) { /* 담을 자리가 없어도 그만이다 */ }
  };

  /* 기다리는 줄 한 칸. 남은 초 · 지난 초 · 어디가 남았는지 · 막대 하나. */
  const waitLine = (pack) => {
    const gone = Math.max(0, Math.round((Date.now() - (pack.start || Date.now())) / 1000));
    const eta = Number(pack.eta) || 0;
    const left = Math.max(0, eta - gone);
    const over = eta && gone > eta + 10;
    const bar = eta ? Math.min(97, Math.round((gone / eta) * 100)) : 0;
    const where = pack.packs > 1
      ? `매체 ${num(pack.packs)}곳 가운데 ${num(pack.left === undefined ? pack.packs : pack.left)}곳이 남았습니다`
      : `광고그룹 ${num(pack.spots || 1)}곳을 묻고 있습니다`;
    const say = over ? `생각보다 오래 걸립니다 — 조금만 더` : (left ? `약 ${num(left)}초 남았습니다` : '거의 다 됐습니다');
    return `<b>매체에서 받는 중… ${say}</b>
      <small>${num(gone)}초 지남 · ${where}</small>
      <span class="er-wait-bar"><i style="width:${over ? 97 : bar}%"></i></span>`;
  };

  /* 1초마다 그 한 칸만 고쳐 쓴다 — 화면을 통째로 다시 그리면 적던 칸의 커서가 튄다. */
  let adsTimer = 0;
  const adsTock = () => {
    const pack = adsGot[openAds];
    const box = document.querySelector('#er-ads-wait');
    if (!pack || pack.status !== 'loading' || !box) {
      if (adsTimer) clearInterval(adsTimer);
      adsTimer = 0;
      return;
    }
    box.innerHTML = waitLine(pack);
  };
  const adsClock = () => { if (!adsTimer && typeof setInterval === 'function') adsTimer = setInterval(adsTock, 1000); };

  /* 눌러야 오는 것이라 **눌러 달라고 눈에 띄게** 말한다.
     전에는 작은 회색 글씨 단추 하나뿐이라 그런 것이 있는 줄도 몰랐다. */
  const adsCall = (promo, row) => {
    const spots = spotsOf(promo);
    if (!spots.length) {
      return `<p class="perf-note">${packsOf(promo).length
        ? '붙인 파일에 광고그룹 번호가 없어 소재를 못 물어봅니다 — 전매체에서 파일을 다시 내려받아 주세요.'
        : '붙인 파일이 없어 소재를 못 물어봅니다 — 위 📎 로 전매체 파일을 먼저 붙여 주세요.'}</p>`;
    }
    const kinds = {};
    spots.forEach((one) => { kinds[one.source] = adsGuess(one.source); });
    const eta = Object.keys(kinds).reduce((most, key) => Math.max(most, kinds[key]), 0);
    return `<button type="button" class="er-ads-call" data-er="ads"
      data-channel="${escape(promo)}" data-row="${escape(row.id)}">
      <b>발행 소재 보기</b>
      <small>어떤 소재가 나갔는지 매체에 지금 물어봅니다 —
        광고그룹 ${num(spots.length)}곳 · 보통 ${num(eta)}초쯤 걸립니다</small></button>`;
  };

  const adsBlock = (promo) => {
    const pack = adsGot[promo];
    if (!pack) return '<p class="perf-note">매체에 물어보는 중입니다…</p>';
    /* 받는 중이어도 **온 것은 그린다.** 매체 하나가 느리다고 이미 받은 소재까지
       못 보고 있을 까닭이 없다. 위에 아직 몇 곳이 오는 중인지 적어 둔다. */
    const waiting = pack.status === 'loading'
      ? `<p class="perf-note er-wait" id="er-ads-wait">${waitLine(pack)}</p>`
      : '';
    if (pack.status === 'loading' && !pack.rows.length) return waiting;
    const pick = AD_SORTS.filter((one) => one[0] === adsSort)[0] || AD_SORTS[2];
    const shown = pack.rows.slice()
      .sort((a, b) => pick[2](b) - pick[2](a)).slice(0, 36);
    const notes = waiting
      + pack.notes.map((one) => `<p class="perf-note bg-note-bad">${escape(one)}</p>`).join('');
    if (!shown.length) {
      return `${notes}<p class="perf-note">받아 온 소재가 없습니다 (그 기간에 돈 소재가 없거나, 매체가 소재를 주지 않습니다).</p>`;
    }
    const bar = `<div class="er-sorts"><small>차례</small>
      ${AD_SORTS.map(([key, name]) => `<button type="button" data-er="adsort" data-sort="${key}"
        class="${key === adsSort ? 'is-on' : ''}">${escape(name)}</button>`).join('')}</div>`;
    return `${notes}${bar}<div class="tr-cuts">${shown.map((one) => {
    const link = adLink(one);
    const video = adVideo(one);
    const shot = one.thumbnail ? `<img src="${escape(one.thumbnail)}" alt="" loading="lazy">`
      : `<span class="tr-cut-none">${video ? '영상 — 눌러서 봅니다' : '미리보기 없음'}</span>`;
    return `<figure class="tr-cut${video ? ' is-video' : ''}">
      ${link ? `<a href="${escape(link)}" target="_blank" rel="noopener"
        title="${video ? '영상을 새 탭에서 엽니다' : '미리보기를 크게 봅니다'}">${shot}
        ${video ? '<span class="tr-cut-play"><i data-lucide="play"></i>영상</span>' : ''}</a>` : shot}
      <figcaption>
        <b>${escape(one.name || one.id)}</b>
        <small>${escape(one.sourceName || '')}</small>
        <em>${money(one.spend)} · 전환 ${one.purchase ? num(one.purchase) : 0}
          · ROAS ${one.spend ? perfRoas(ratio(one.revenue, one.spend) || 0) : dash}</em>
        <em class="tr-cut-more">노출 ${one.impressions ? num(one.impressions) : dash}
          · 클릭 ${(one.linkClicks || one.clicks) ? num(one.linkClicks || one.clicks) : dash}</em>
      </figcaption>
    </figure>`; }).join('')}</div>`;
  };

  /* 그 행사에 붙인 파일. **지우기가 여기 있다** — 파일 하나하나를 그 줄 안에서 뺀다.
     (주차마다 하나씩 붙이는 자리라, 한 주만 잘못 붙였을 때 그것만 뺄 수 있어야 한다) */
  const ownFiles = (promo) => {
    const own = byChannel[promo] || [];
    if (!own.length) return '';
    const mine = rowOfSlot(promo);
    return `<div class="er-files er-own-files"><small>${escape((mine && mine.sku) || '이 줄')} 에 붙인 파일</small>
      ${own.map((one, at) => {
    const range = rangeIn(one.body);
    return `<span class="tr-chip"><b>${escape(span(range.since, range.until)) || '기간 없음'}</b>
      <em>${escape(one.name)}</em>
      <button type="button" data-er="offfile" data-channel="${escape(promo)}" data-at="${at}"
        title="이 파일만 뺍니다 (담아 둔 것까지)"><i data-lucide="x"></i></button></span>`;
  }).join('')}</div>`;
  };

  const detailCard = (row, alarm) => {
    const promo = slotOf(row);              // 파일 · 숫자는 이 줄의 것
    const channel = String(row.channel || '');   // 적는 칸은 판매채널 것
    if (!channel) {
      return '<div class="er-detail"><p class="perf-note">판매채널이 비어 있어 파일을 붙일 수 없습니다 — '
        + '월별 예산에서 판매채널을 먼저 적어 주세요.</p></div>';
    }
    const twins = twinsOf(channel);
    return `<div class="er-detail" data-row="${escape(row.id)}">
      <div class="er-share" data-er="skip">
        <button type="button" class="tool-copy-all" data-er="pdf" data-row="${escape(row.id)}"
          title="이 행사 결과만 PDF 로 저장합니다 — 인쇄 창에서 대상을 'PDF로 저장' 으로 고르세요"><i data-lucide="file-down"></i>PDF 저장</button>
        <button type="button" class="tool-copy-all" data-er="link" data-row="${escape(row.id)}"
          title="이 행사 결과를 바로 여는 링크를 복사합니다 (미닉스 계정으로 로그인한 사람만 열 수 있습니다)"><i data-lucide="link"></i>공유 링크</button>
      </div>
      ${ownFiles(promo)}
      ${mergeNote(promo)}
      ${twins.length > 1 ? `<p class="perf-note">이 달에 <b>${escape(channel)}</b> 로 적힌 줄이
        ${num(twins.length)}개입니다 (${escape(kinNames(twins))}).
        <b>붙인 파일도 적는 칸도 아래 숫자도 이 줄(${escape(row.sku || 'SKU 없음')})의 것</b>입니다 —
        다른 줄과 같이 움직이지 않습니다. (위 SKU 판 · 카테고리별이 그 줄들을 합쳐 봅니다)</p>` : ''}
      ${typedBar(promo)}
      <h5 class="er-h">종합결과</h5>
      ${wholeBox(promo, alarm)}
      ${alarm ? `<h5 class="er-h">사전알림</h5>${alarmBox(promo)}` : ''}
      <h5 class="er-h">단계별 종합결과 <small>사전 · 당일 · 사후</small></h5>
      ${phaseTable(promo, alarm)}
      <h5 class="er-h">단계별 매체성과 <small>매체를 누르면 캠페인까지 펼칩니다 ·
        여기 광고비 · 판매량은 <b>매체가 준 값 그대로</b>입니다 (브랜드검색 포함 · 손으로 적은 판매수는 안 덮습니다)</small></h5>
      ${mediaTable(row.id, promo, alarm)}
      <h5 class="er-h">발행 소재
        <small>파일에 실린 번호로 매체에 그때 물어봅니다</small>
        ${openAds === promo ? `<button type="button" class="er-ads-go" data-er="ads"
          data-channel="${escape(promo)}" data-row="${escape(row.id)}">접기</button>` : ''}
        ${openAds === promo && adsGot[promo] && adsGot[promo].status === 'ready'
    ? `<button type="button" class="er-ads-go" data-er="adsRedo" data-channel="${escape(promo)}"
        data-row="${escape(row.id)}">다시 묻기</button>` : ''}</h5>
      ${openAds === promo ? adsBlock(promo) : adsCall(promo, row)}
      <textarea class="er-ads-note" data-er="adsNote" data-row="${escape(row.id)}" rows="3"${noteHeight
    ? ` style="height:${noteHeight}px"` : ''}
        placeholder="소재 메모 — 어떤 소재가 잘 됐는지 · 다음에 바꿀 점 같은 것을 적어 두세요 (칸을 벗어나면 담깁니다)"
        >${escape(noteDraft[row.id] !== undefined ? noteDraft[row.id] : (row.adsNote || ''))}</textarea>
    </div>`;
  };

  /* ── 카테고리별 (더 플렌더 · 생활가전) ────────────────────────────
     목록은 월별 예산과 **같아야 한다** — 거기서 짠 줄을 여기서 묶어 보는 것이라,
     갈래가 다르면 같은 달을 놓고 두 화면이 다른 말을 한다.
     여기 없는 SKU 로 적힌 줄은 '그 밖' 으로 묶어 **보여는 준다** — 조용히 빠지면
     합이 안 맞는데 까닭을 알 수가 없다. */
  const SKU_TREE = [
    ['더 플렌더', ['더 플렌더mini', '더 플렌더MAX', '더 플렌더PRO']],
    ['생활가전', ['더 에어드라이', '더 시프트']],
  ];
  const ETC_CAT = '그 밖';
  /* 카테고리별에서 **SKU 로 갈라 보는** 묶음.
     한 칸에 합쳐 두면 CPS · ROAS 가 뭉개져 어느 쪽이 좋은지 알 수가 없다.
     생활가전은 더 에어드라이와 더 시프트가 아예 다른 제품이고, 더 플렌더도
     mini · MAX · PRO 가 값도 사는 사람도 달라 한 수로 보면 뜻이 없다.
     합쳐 본 값이 필요하면 **판매채널별** 쪽에서 채널 단위로 본다.
     **갈라 보는 것은 이 화면뿐이다** — 월별 예산의 갈래(SKU_TREE)는 그대로 둔다. */
  const CAT_SPLIT = ['더 플렌더', '생활가전'];
  const nameKey = (name) => String(name || '').toLowerCase().replace(/[\s()_·\-.]/g, '');
  const catOf = (sku) => {
    const want = nameKey(sku);
    const found = SKU_TREE.filter(([, list]) => list.some((one) => nameKey(one) === want))[0];
    return found ? found[0] : ETC_CAT;
  };

  /* 실제로 나간 돈. **판매채널 단위로** 센다 — 같은 채널에 SKU 줄이 둘이면
     파일의 집행 광고비를 두 번 세게 된다.
       ① 월별 예산에 적어 둔 실사용비가 있으면 그 값
       ② 없으면 붙인 전매체 파일의 집행 광고비
     둘 다 없으면 0 이다 (아직 아무것도 모르는 줄이다). */
  /* 줄에 붙은 파일은 **줄마다** 센다. 그 줄에 붙은 것이 없고 공용 파일로만 잡히면
     그 채널에 한 번만 센다 — 그러지 않으면 같은 광고비를 줄 수만큼 더하게 된다. */
  /* 파일에서 세는 광고비. **브랜드검색은 뺀다** — 월별 예산의 실사용비(브검제외 광고비)와
     같은 기준이라야 한 표 안에서 줄끼리 견줄 수 있다. [브검 포함] 을 켜면 넣어 센다. */
  const paidSpend = (rows) => rows.reduce((sum, row) =>
    sum + ((withBrand || !isBrandRow(row)) ? (Number(row.spend) || 0) : 0), 0);
  const ownSpend = (rows) => rows.reduce((into, row) => into + paidSpend(rowsFor(slotOf(row))), 0);
  const hasOwn = (row) => !!(byChannel[slotOf(row)] || []).length;

  /* 그 줄에 섞인 브랜드검색 광고비.
     붙인 파일에 있으면 그 값이 정확하고, 파일이 없으면 월별 예산에 적어 둔 브랜드검색비를 쓴다.
     [브검 포함] 을 켰을 때 **적어 둔 실사용비(브검 제외)에 도로 더하는** 값이다 —
     그러지 않으면 실사용비를 적어 둔 줄은 스위치를 눌러도 꿈쩍하지 않는다. */
  const brandOne = (row) => brandSpend(rowsFor(slotOf(row))) || rowBrand(row);
  /* 쓴 돈과 같은 규칙으로 센다 — 그 줄에 붙은 파일이 있으면 줄마다, 공용 파일로만
     잡히면 그 채널에 한 번만 (안 그러면 같은 브검비를 줄 수만큼 더하게 된다). */
  const brandFor = (list) => {
    const own = list.filter(hasOwn);
    return (own.length ? own : list.slice(0, 1))
      .reduce((sum, row) => sum + brandOne(row), 0);
  };

  const spentOf = (rows) => {
    const byCh = {};
    let sum = 0;
    rows.forEach((row) => {
      const ch = String(row.channel || '').trim();
      if (!ch) {                                  // 채널을 안 적은 줄은 그 줄 값만
        sum += rowUsed(row) + (withBrand && rowUsed(row) ? brandOne(row) : 0);
        return;
      }
      if (!byCh[ch]) byCh[ch] = [];
      byCh[ch].push(row);
    });
    /* **줄마다** 센다 — 판매량(soldOf)과 한 글자도 다르지 않은 규칙이다.
         ① 그 줄에 적어 둔 실사용비가 있으면 그 값 (브검을 뺀 금액이라,
            [브검 포함] 을 켜면 그 줄의 브검비를 도로 더한다)
         ② 안 적었으면 붙인 파일의 집행 광고비
       앞서는 채널에 적어 둔 줄이 **하나라도** 있으면 그 합만 세고 끝냈다. 그래서
       같은 판매채널에 행사가 둘인데 한쪽만 적어 두면 나머지 줄의 광고비가 통째로
       0 으로 빠졌다 — 판매량은 줄마다 제대로 세므로 CPS 가 터무니없이 낮아 보였다. */
    Object.keys(byCh).forEach((ch) => {
      const rest = [];
      byCh[ch].forEach((row) => {
        const used = rowUsed(row);
        if (used) { sum += used + (withBrand ? brandOne(row) : 0); return; }
        rest.push(row);
      });
      if (!rest.length) return;
      /* 안 적은 줄은 붙인 파일로 센다. 그 줄에 붙은 것이 있으면 줄마다,
         공용 파일로만 잡히면 그 채널에 한 번만 (같은 광고비를 줄 수만큼 더하지 않게). */
      const own = rest.filter(hasOwn);
      sum += own.length ? ownSpend(own) : ownSpend(rest.slice(0, 1));
    });
    return sum;
  };

  /* 실제로 팔린 수. 이것도 판매채널 단위다.
       ① 적어 둔 **총 판매수** 가 있으면 그 값 (판매처에서 센 수다)
       ② 없으면 단계별로 적어 둔 판매수의 합 (파일의 구매 수는 쓰지 않는다) */
  /* 실판매량. **줄마다** 센다 — 적는 칸도 붙인 파일도 줄마다 따로라서다.
       ① 그 줄에 적어 둔 **총 판매수** 가 있으면 그 값 (판매처에서 센 수다)
       ② 안 적었으면 그 줄의 단계마다 적어 둔 판매수
     다만 그 줄에 붙은 파일이 없어 **공용 파일로만** 잡히면 같은 판매채널 줄들이
     모두 같은 파일을 보게 된다 — 그때는 그 채널에 한 번만 센다 (쓴 돈과 같은 규칙). */
  const soldOf = (rows) => {
    const byCh = {};
    let sum = 0;
    rows.forEach((row) => {
      const ch = String(row.channel || '').trim();
      if (!ch) return;
      if (!byCh[ch]) byCh[ch] = [];
      byCh[ch].push(row);
    });
    /* 줄마다 센다. 파일 값을 안 쓰므로 공용 파일이 겹칠 걱정이 없다 —
       예전에는 그래서 '공용 파일로만 잡히면 그 채널에 한 번만' 이라는 단서가 붙었는데,
       손으로 적은 값은 줄마다 따로라 그 단서를 그대로 두면 적어 둔 줄이 빠진다. */
    Object.keys(byCh).forEach((ch) => {
      byCh[ch].forEach((row) => {
        const typed = typedOf(slotOf(row));
        if (typed.sales !== '') { sum += Number(typed.sales) || 0; return; }
        sum += wholeOf(slotOf(row)).buy;     // 단계마다 적어 둔 값 (없으면 0)
      });
    });
    return sum;
  };

  /* 실매출금. 실판매수(soldOf)와 **한 글자도 다르지 않은 규칙**이다 —
     적어 둔 총 매출이 이기고, 안 적었으면 붙인 파일의 판매전환값이며,
     그 줄에 붙은 파일이 없어 공용 파일로만 잡히면 그 채널에 한 번만 센다.
     (두 값이 다른 규칙으로 세어지면 ROAS 가 조용히 어긋난다) */
  const revOf = (rows) => {
    const byCh = {};
    let sum = 0;
    rows.forEach((row) => {
      const ch = String(row.channel || '').trim();
      if (!ch) return;
      if (!byCh[ch]) byCh[ch] = [];
      byCh[ch].push(row);
    });
    Object.keys(byCh).forEach((ch) => {
      const rest = [];
      byCh[ch].forEach((row) => {
        const typed = typedOf(slotOf(row));
        if (typed.rev !== '') { sum += Number(typed.rev) || 0; return; }
        rest.push(row);
      });
      if (!rest.length) return;
      const own = rest.filter(hasOwn);
      (own.length ? own : rest.slice(0, 1))
        .forEach((row) => { sum += wholeOf(slotOf(row)).rev; });
    });
    return sum;
  };

  const catBlock = (name, rows, under) => {
    const goal = rows.reduce((into, row) => into + (Number(row.goal) || 0), 0);
    const plan = rows.reduce((into, row) => into + rowCost(row), 0);
    const spend = spentOf(rows);
    const sold = soldOf(rows);
    const rev = revOf(rows);
    const wantCps = goal > 0 ? plan / goal : null;
    const realCps = sold > 0 ? spend / sold : null;
    /* 목표보다 비싸면 그만큼을 곁에 적는다. 두 값이 다 있을 때만 — 한쪽이 비면
       '몇 % 높다' 가 거짓말이 된다. */
    const gap = (wantCps !== null && realCps !== null && wantCps > 0)
      ? `목표 대비 ${realCps >= wantCps ? '+' : ''}${(((realCps / wantCps) - 1) * 100).toFixed(0)}%`
      : '총 광고비 ÷ 실판매량';
    return `<div class="er-cat">
      <div class="er-cat-name">${escape(name)}<small>${under
        ? `${escape(under)} · ` : ''}${num(rows.length)}줄</small></div>
      <div class="bg-stats">
        ${statBox('총 광고비', money(spend), '실사용비 · 안 적었으면 붙인 파일의 집행 광고비')}
        ${statBox('총매출금', rev ? won(rev) : dash, '적은 총 매출 · 없으면 파일의 판매전환값')}
        ${statBox('목표수량', goal ? `${num(goal)}대` : dash, '월별 예산에 적은 목표의 합')}
        ${statBox('실판매량', sold ? `${num(sold)}대` : dash, '손으로 적은 총 판매수 · 없으면 단계별로 적은 값')}
        ${statBox('달성률', goal ? perfPercent(sold / goal) : dash, '실판매량 ÷ 목표수량',
    goal && sold >= goal ? 'is-good' : '')}
        ${statBox('목표 CPS', wantCps === null ? dash : won(Math.round(wantCps)), '계획 광고비 ÷ 목표수량')}
        ${statBox('실 CPS', realCps === null ? dash : won(Math.round(realCps)), gap)}
      </div>
    </div>`;
  };

  /* 제품으로 가른 칸. 정해 둔 차례대로 (그 밖은 맨 뒤 · 줄이 있을 때만).
     갈라 보는 묶음(CAT_SPLIT)은 그 자리에서 SKU 마다 한 칸씩 세운다 —
     줄이 하나도 없는 SKU 는 세우지 않는다 (빈 칸만 늘어난다). */
  const catBlocks = () => {
    const bucket = {};
    allPlanRows().forEach((row) => {
      const name = catOf(row.sku);
      if (!bucket[name]) bucket[name] = [];
      bucket[name].push(row);
    });
    const blocks = [];
    SKU_TREE.forEach(([cat, skus]) => {
      const mine = bucket[cat];
      if (!mine) return;
      if (CAT_SPLIT.indexOf(cat) < 0) { blocks.push({ name: cat, rows: mine }); return; }
      skus.forEach((sku) => {
        const rows = mine.filter((row) => nameKey(row.sku) === nameKey(sku));
        if (rows.length) blocks.push({ name: sku, rows: rows, under: cat });
      });
    });
    if (bucket[ETC_CAT]) blocks.push({ name: ETC_CAT, rows: bucket[ETC_CAT] });
    return blocks;
  };

  /* 판매채널 × 행사명으로 가른 칸. 제품이 아니라 **어디서 무슨 행사로 팔았나**로 본다.

     판매채널만으로 묶지 않는다. 한 달에 같은 카카오로 행사를 두세 번 돌리는데
     통째로 합치면 잘 돈 행사와 안 돈 행사가 한 수로 뭉개져, 정작 알고 싶은
     '이번 리필데이가 저번보다 나았나' 를 물을 자리가 없다.
     행사명을 안 적은 줄은 판매채널만으로 한 칸이 된다 (적으면 그때 갈린다).

     차례는 광고비가 큰 것부터다 (정해 둔 차례가 없고, 큰 데부터 보는 게 맞다).
     판매채널을 안 적은 줄도 한 칸으로 모아 맨 뒤에 둔다 — 조용히 빠지면 합이 안 맞는다. */
  const NO_CHANNEL = '(판매채널 없음)';
  const chanBlocks = () => {
    const bucket = {};
    allPlanRows().forEach((row) => {
      const ch = String(row.channel || '').trim() || NO_CHANNEL;
      const ev = String(row.event || '').trim();
      const key = `${ch} // ${ev}`;
      if (!bucket[key]) bucket[key] = { channel: ch, event: ev, rows: [] };
      bucket[key].rows.push(row);
    });
    return Object.keys(bucket)
      .map((key) => ({
        // 칸 이름은 행사명, 그 아래 작은 글씨에 판매채널 (이름에 채널을 두 번 적지 않는다)
        name: bucket[key].event || bucket[key].channel,
        under: bucket[key].event ? bucket[key].channel : '',
        channel: bucket[key].channel,
        rows: bucket[key].rows, spend: spentOf(bucket[key].rows),
      }))
      .sort((a, b) => {
        if (a.channel === NO_CHANNEL) return 1;   // 판매채널을 안 적은 칸은 맨 뒤
        if (b.channel === NO_CHANNEL) return -1;
        return b.spend - a.spend;
      });
  };

  /* 한 카드 안에서 **제품으로 볼지 판매채널로 볼지** 고른다.
     칸을 둘로 늘리지 않는다 — 같은 달을 두 번 그려 놓으면 화면만 길어지고,
     정작 보고 싶은 하나를 찾으려면 또 스크롤해야 한다. */
  const catCard = () => {
    const blocks = cutBy === 'channel' ? chanBlocks() : catBlocks();
    if (!blocks.length) return '';
    const tab = (key, name) => `<button type="button" class="er-cut${cutBy === key ? ' is-on' : ''}"
      data-er="cut" data-cut="${key}">${escape(name)}</button>`;
    return `<div class="tool-card er-cats">
      <div class="tool-list-head"><h3>${cutBy === 'channel' ? '판매채널 · 행사별' : '카테고리별'}
        <small>${cutBy === 'channel' ? `${num(blocks.length)}칸`
    : escape(blocks.map((one) => one.name).join(' · '))}</small></h3>
        <span class="er-cuts">${tab('cat', '카테고리별')}${tab('channel', '판매채널별')}</span></div>
      ${blocks.map((one) => catBlock(one.name, one.rows, one.under)).join('')}
    </div>`;
  };

  /* ── SKU 판 머리의 여섯 칸 ─────────────────────────────────────
     줄 수를 세던 자리였다 (총 갯수 · 완료갯수). 줄 수는 바로 옆에 「n줄」 로
     이미 적혀 있어 두 번 말하는 셈이었고, 정작 **얼마 쓰고 얼마 팔았나**는
     줄을 하나하나 눈으로 더해야 알 수 있었다. 그래서 그것으로 바꾼다.
     아래 표 · 카테고리별과 **같은 셈**을 쓴다 (spentOf · soldOf · revOf) —
     한 화면 안에서 위아래가 다른 수를 말하면 어느 쪽도 못 믿는다. */
  const skuCard = (name) => {
    const rows = rowsOf(name);
    const sum = planSum(rows);
    const spend = spentOf(rows);
    const sold = soldOf(rows);
    const rev = revOf(rows);
    return `<div class="tool-card bg-sku">
      <div class="bg-sku-head">
        <span class="bg-sku-name">${escape(name) || '(SKU 없음)'}</span>
        <small class="bg-sku-cat">${num(sum.rows)}줄</small>
      </div>
      <div class="bg-stats">
        ${statBox('예상광고비', sum.cost ? won(sum.cost) : dash, '목표 CPS × 목표수량')}
        ${statBox('실광고비', spend ? won(spend) : dash, '실사용비 · 안 적었으면 붙인 파일의 집행 광고비')}
        ${statBox('실판매수', sold ? `${num(sold)}대` : dash, '손으로 적은 총 판매수 · 없으면 단계별로 적은 값')}
        ${statBox('달성률', sum.goal ? perfPercent(sold / sum.goal) : dash,
    sum.goal ? `목표 ${num(sum.goal)}대` : '목표수량을 안 적었습니다',
    sum.goal && sold >= sum.goal ? 'is-good' : '')}
        ${statBox('실매출금', rev ? won(rev) : dash, '적은 총 매출 · 없으면 파일')}
        ${statBox('CPS', sold ? won(Math.round(spend / sold)) : dash, '실광고비 ÷ 실판매수')}
        ${statBox('ROAS', spend ? perfRoas(rev / spend) : dash, '실매출금 ÷ 실광고비')}
      </div>
      <div class="tool-table-wrap"><table class="tool-table bg-table er-table">
        <thead><tr>${HEAD.map((label, at) => `<th${at >= HEAD_NUM_FROM ? ' class="perf-num"' : ''}>${escape(label)}${HEAD_NOTE[label]
    ? `<small>${escape(HEAD_NOTE[label])}</small>` : ''}</th>`).join('')}</tr></thead>
        <tbody>${rows.length ? rows.map(line).join('')
    : `<tr><td colspan="${HEAD.length}" class="bg-none">적어 둔 프로모션이 없습니다.</td></tr>`}</tbody>
      </table></div>
    </div>`;
  };

  /* ── 실사용비 채우기 ────────────────────────────────────────────
     붙인 파일의 집행 광고비를 월별 예산의 **실사용비** 칸에 넣는다.

     **브랜드검색은 뺀다.** 정액(CPT) 이라 광고비가 계약 금액이고, 월별 예산에서는
     고정비의 '브랜드검색' 항목으로 이미 잡혀 있다 — 실사용비에 또 넣으면 같은 돈을
     두 번 세게 된다.

     **같은 판매채널 줄이 여럿이면 건드리지 않는다.** 어느 줄 몫인지 알 수 없어서다
     (서버의 자동 올리기도 같은 규칙이다). 그런 채널은 몇 개인지 적어 알려 준다.

     쓰기 전에 그 달을 **다시 읽는다.** 이 화면을 열어 둔 사이에 남이 월별 예산을
     고쳤을 수 있는데, 들고 있던 옛 판을 그대로 덮으면 그 고침이 사라진다. */
  const spendFor = (channel) => {
    const rows = rowsFor(channel);
    let spend = 0;
    let brand = 0;
    rows.forEach((row) => {
      const money = Number(row.spend) || 0;
      if (isBrandRow(row)) brand += money;
      else spend += money;
    });
    return { spend: Math.round(spend), brand: Math.round(brand), rows: rows.length };
  };

  let filling = false;

  // 채울 것이 있나 (파일이 붙어 있고, 그 채널 줄이 하나뿐인 것)
  /* 파일이 줄마다 따로 붙으므로 **줄마다** 채운다. 같은 판매채널 줄이 둘이어도
     줄에 파일이 붙어 있으면 가를 수 있다 (예전에는 통째로 건너뛰었다).
     다만 그 줄에 붙은 것이 없고 **공용 파일로만** 잡히는데 같은 채널 줄이 여럿이면
     그대로 둔다 — 그 광고비를 어느 줄 몫으로 넣을지 알 수 없어서다. */
  /* auto(파일을 붙이거나 뺄 때 저절로) 면 **파일로 채운 값은 늘 파일을 따라간다.**
     예전에는 빈 칸만 채워서, 한 번 채운 줄에 파일을 더 붙여도 실사용비가 그대로였다.
     그래서 어디서 온 값인지(usedFrom) 함께 적어 둔다 — 'file' 은 붙인 파일, 'hand' 는 손으로 적은 값.
       · 손으로 적은 값은 덮지 않는다 (사람이 고쳐 둔 것이 이긴다)
       · 표가 없는 옛 값은 **그 줄에 지금 파일을 붙였을 때만**(only) 파일 값으로 바꾼다
       · 파일을 다 빼면 파일로 채운 값도 비운다
     only 를 주면 그 줄(slot)만 본다 — 줄 하나에 붙였는데 다른 줄까지 건드리지 않게. */
  const fillPlan = (auto, only) => {
    const ready = [];
    const many = [];
    allPlanRows().forEach((row) => {
      const ch = String(row.channel || '').trim();
      if (!ch) return;
      const key = slotOf(row);
      if (only && only.indexOf(key) < 0) return;
      const was = rowUsed(row);
      const from = String(row.usedFrom || '');
      if (auto && was > 0 && from === 'hand') return;
      if (auto && was > 0 && from !== 'file' && !only) return;
      const got = spendFor(key);
      if (!got.rows) {                            // 이 줄에 잡히는 파일이 없다
        if (auto && was > 0 && from === 'file') {
          ready.push({ channel: ch, row: row, spend: 0, brand: 0, rows: 0, clear: true });
        }
        return;
      }
      if (!(byChannel[key] || []).length && twinsOf(ch).length > 1) {
        if (many.indexOf(ch) < 0) many.push(ch);
        return;
      }
      if (auto && from === 'file' && was === got.spend) return;   // 이미 같은 값이다
      ready.push({ channel: ch, row: row, ...got });
    });
    return { ready: ready, many: many };
  };

  /* auto 를 주면 **묻지 않고** 채운다 — 파일을 붙이거나 뺄 때 저절로 불린다.
     붙여 놓고 단추를 또 눌러야 채워지는 것을 아무도 안 눌러, 정작 숫자를 보는 자리는 늘 비어 있었다.
     손으로 적어 둔 값은 건드리지 않는다 (fillPlan). 그 값까지 다시 채우려면 맨 위
     [실사용비 채우기] 를 누르면 된다 (그건 적어 둔 값도 덮는다). */
  const fillUsed = (auto, only) => {
    const plan0 = fillPlan(auto, only);
    if (!plan0.ready.length) {
      if (auto) { render(); return; }      // 채울 것이 없으면 조용히 지나간다
      fileNote = plan0.many.length
        ? `채울 줄이 없습니다 — <b>${escape(plan0.many.join(' · '))}</b> 은 같은 판매채널 줄이 여럿인데 공용 파일로만 잡혀, 어느 줄 몫인지 알 수 없습니다 (줄에 파일을 붙이면 채웁니다).`
        : '붙인 파일에서 이 달 판매채널을 찾지 못했습니다.';
      render();
      return;
    }
    const total = plan0.ready.reduce((sum, one) => sum + one.spend, 0);
    const brand = plan0.ready.reduce((sum, one) => sum + one.brand, 0);
    const what = plan0.ready.map((one) => `${one.channel}${one.row.sku ? ` · ${one.row.sku}` : ''} ${won(one.spend)}`).join('\n');
    if (!auto && !window.confirm(`${plan0.ready.length}줄의 실사용비를 붙인 파일로 채웁니다.\n\n`
      + `${what}\n\n합계 ${won(total)}`
      + (brand ? `\n(브랜드검색 ${won(brand)} 은 뺐습니다 — 고정비에 이미 있습니다)` : '')
      + '\n\n월별 예산에 그대로 저장됩니다. 채울까요?')) return;

    filling = true;
    const kept = auto ? fileNote : '';      // 붙였다 · 뺐다는 안내는 남겨 둔다
    fileNote = '';
    error = '';
    render();

    const mine = month;
    askSheet({ action: 'budgetGet', month })
      .then((body) => {
        const found = (body.budget || {}).plan;
        const fresh = (found && typeof found === 'object') ? found : { skus: [], rows: [] };
        if (!Array.isArray(fresh.rows)) fresh.rows = [];
        // 다시 읽은 판에 붙인다 (들고 있던 옛 판을 덮지 않는다)
        const byId = {};
        plan0.ready.forEach((one) => { byId[String(one.row.id)] = one; });
        let done = 0;
        fresh.rows.forEach((row) => {
          const one = byId[String(row.id)];
          if (!one) return;
          // 그새 누가 손으로 적었으면 저절로 채우기는 물러선다
          if (auto && row.usedFrom === 'hand' && Number(row.used) > 0) return;
          row.used = one.spend || '';
          row.usedFrom = one.spend ? 'file' : '';
          done += 1;
        });
        if (!done && auto) return { done: 0, fresh: fresh, skip: true };
        if (!done) throw new Error(`${monthName(month)} 에서 채울 줄을 찾지 못했습니다 (그새 지워진 듯합니다).`);
        return askSheet({ action: 'budgetPut', month: month, plan: fresh, by: '' })
          .then(() => ({ done: done, fresh: fresh }));
      })
      .then((got) => {
        filling = false;
        if (mine !== month) return;
        plan = got.fresh;
        keepBudget(month, { plan: plan, updatedAt: new Date().toISOString(), updatedBy: saved.by });
        if (got.skip) { fileNote = kept; render(); return; }
        const cleared = plan0.ready.filter((one) => one.clear).length;
        const said = (auto
          ? `붙인 파일로 <b>브검제외 광고비</b> ${num(got.done - cleared)}줄을 맞췄습니다 (합계 ${won(total)}) — 월별 예산 실사용비에도 담았습니다.`
          : `실사용비를 <b>${num(got.done)}줄</b> 채웠습니다 (합계 ${won(total)}).`)
          + (cleared ? ` 파일을 다 뺀 ${num(cleared)}줄은 실사용비를 비웠습니다.` : '')
          + (brand ? ` 브랜드검색 ${won(brand)} 은 뺐습니다 — 고정비에 이미 있습니다.` : '')
          + (plan0.many.length ? ` <b>${escape(plan0.many.join(' · '))}</b> 은 같은 판매채널 줄이 여럿이라 건드리지 않았습니다 — 손으로 나눠 적어 주세요.` : '');
        fileNote = [kept, said].filter(Boolean).join('<br>');
        render();
      })
      .catch((reason) => {
        filling = false;
        error = `실사용비를 채우지 못했습니다 — ${reason.message}`;
        render();
      });
  };

  const savedText = () => {
    if (!savedAt) return '';
    const when = new Date(savedAt);
    return isNaN(when.getTime()) ? '' : when.toLocaleString('ko-KR');
  };

  /* 세팅명은 적는 중에 화면이 다시 그려지면(파일 · 추이 읽기가 늦게 도착할 때) 적던 글자가
     통째로 사라져 change 가 안 왔다 — 저장이 '가끔' 안 되던 까닭이다.
     그래서 적는 동안의 값을 줄마다 기억해 두고, 다시 그릴 때 그 값과 커서를 되살린다. */
  const settingDraft = {};
  const settingTimer = {};
  // 발행 소재 아래 메모 — 세팅명과 같은 까닭으로 적는 중인 값을 줄마다 기억해 둔다
  const noteDraft = {};
  /* 메모 칸 높이 — 끌어서 늘린 크기를 기억한다. 화면이 다시 그려질 때마다(파일 · 추이가
     늦게 도착할 때) 기본 높이로 돌아가던 것을 막는다. 보는 사람 것이라 이 브라우저에만 둔다. */
  const NOTE_HEIGHT_KEY = 'minix-event-note-height';
  let noteHeight = 0;
  try { noteHeight = Number(window.localStorage.getItem(NOTE_HEIGHT_KEY)) || 0; } catch { noteHeight = 0; }
  const keepNoteHeight = (box) => {
    const height = Math.round(box.offsetHeight);
    if (!height || height === noteHeight) return;
    noteHeight = height;
    try { window.localStorage.setItem(NOTE_HEIGHT_KEY, String(height)); } catch { /* 거들기다 */ }
  };
  // 크기 손잡이를 놓았을 때 그 높이를 적어 둔다
  eventReport.addEventListener('pointerup', (event) => {
    const box = event.target.closest && event.target.closest('.er-ads-note');
    if (box) keepNoteHeight(box);
  });
  const render = () => {
    const now = document.activeElement;
    const typing = now && now.classList
      && (now.classList.contains('er-setting-in') || now.classList.contains('er-ads-note')) ? now : null;
    const caret = typing ? { row: typing.dataset.row, at: typing.selectionStart,
      cls: typing.classList.contains('er-ads-note') ? 'er-ads-note' : 'er-setting-in' } : null;
    renderNow();
    if (caret) {
      const back = eventReport.querySelector(`.${caret.cls}[data-row="${CSS.escape(caret.row)}"]`);
      if (back) { back.focus(); try { back.setSelectionRange(caret.at, caret.at); } catch (ignore) { /* 거들기다 */ } }
    }
  };
  const renderNow = () => {
    if (status === 'loading') {
      eventReport.innerHTML = '<div class="tool-head"><h2>행사별 결과</h2></div>'
        + `<div class="tool-card page-loading">${escape(monthName(month))} 프로모션을 읽는 중…</div>`;
      lucide.createIcons();
      return;
    }
    const names = skuNames();
    const whole = planSum(allPlanRows());
    eventReport.innerHTML = `<div class="tool-head">
        <h2>행사별 결과</h2>
        <p><b>월별 예산</b>에 짜 둔 프로모션 줄을 그대로 모아 놓고, 줄 앞의 <b>▸</b> 를 누르면
          그 행사의 결과가 펼쳐집니다. 지표는 <b>전매체 검색</b>에서 내려받은 파일을 붙이면 채워집니다.</p>
      </div>
      <div class="tool-card">
        <div class="perf-filter">
          <label class="bg-cat">달 ${monthPick()}</label>
          <label class="tool-copy-all er-withbrand${withBrand ? ' is-on' : ''}"
            title="브랜드검색은 정액(CPT) 이라 광고비가 계약 금액이고, 월별 예산에서는 고정비의 '브랜드검색' 으로 이미 잡혀 있습니다. 그래서 기본은 빼고 셉니다 — 켜면 이 화면의 광고비 · CPS · ROAS 를 모두 브검을 넣어 다시 셉니다">
            <input type="checkbox" data-er="withbrand"${withBrand ? ' checked' : ''}>브검 포함</label>
          ${[['1d', '1일 클릭'], ['7d', '7일 클릭']].map(([key, label]) => `<label
            class="tool-copy-all er-withbrand${erWindow === key ? ' is-on' : ''}"
            title="단계별 매체성과의 결과 · 판매량 · 판매전환값을 ${label} 기준으로 봅니다 (메타 · 카카오). 끄면 파일을 받을 때 고른 기준 그대로입니다. 종합결과는 손으로 적은 값이라 바뀌지 않습니다">
            <input type="checkbox" data-er="window" data-win="${key}"${erWindow === key ? ' checked' : ''}>${label}</label>`).join('')}
          <label class="tool-copy-all er-file" title="주차마다 그 주만 조회해 내려받은 파일을 하나씩 붙이세요">
            <i data-lucide="upload"></i>${files.length ? '파일 더 붙이기' : '전매체 파일 붙이기'}
            <input type="file" accept=".json,application/json" multiple data-er="file" hidden>
          </label>
          <button type="button" class="tool-copy-all" data-er="save"${pushing ? ' disabled' : ''}
            title="붙인 파일을 시트에 담습니다 — 다른 사람 컴퓨터에서도 보입니다">
            <i data-lucide="save"></i>${pushing ? '담는 중…' : '저장 (팀 공유)'}</button>
          <span class="er-saved">${savedAt ? `담아 둠 · ${escape(savedText())}` : ''}</span>
          <button type="button" class="tool-copy-all" data-er="fill"${filling ? ' disabled' : ''}
            title="붙인 파일의 집행 광고비를 월별 예산의 실사용비에 넣습니다 (브랜드검색은 뺍니다)">
            <i data-lucide="wand-2"></i>${filling ? '채우는 중…' : '실사용비 채우기'}</button>
          <button type="button" class="tool-copy-all" data-er="reload"><i data-lucide="rotate-ccw"></i>다시 읽기</button>
          <button type="button" class="tool-copy-all" data-er="budget"><i data-lucide="wallet"></i>월별 예산에서 고치기</button>
        </div>
        ${files.length ? `<div class="er-files">${files.map((one, at) => {
    const range = rangeIn(one.body);
    return `<span class="tr-chip"><b>${escape(span(range.since, range.until)) || '기간 없음'}</b>
      <em>${escape(one.name)}</em>
      <button type="button" data-er="dropone" data-at="${at}" title="이 파일을 지웁니다 (담아 둔 것까지)"><i data-lucide="x"></i></button></span>`;
  }).join('')}</div>` : ''}
        <p class="perf-note${error ? ' bg-note-bad' : ''}">${error ? escape(error)
    : `${saved.at ? `월별 예산 마지막 저장 ${escape(new Date(saved.at).toLocaleString('ko-KR'))}${saved.by ? ` · ${escape(saved.by)}` : ''}`
      : '아직 저장한 적이 없는 달입니다.'} · 적은 값은 시트의 <b>추이판매채널</b> 탭에 담깁니다.\n        · 붙인 파일은 <b>저장</b> 을 눌러야 시트에 담겨 다른 사람에게도 보입니다.
${fresh ? '' : ' · <b>담아 둔 판</b>을 먼저 보여 드리고 있습니다 — 시트 값이 오면 바뀝니다'}`}</p>
        ${fileNote ? `<p class="perf-note">${fileNote}</p>` : ''}
        ${pushNote ? `<p class="perf-note er-push">${pushNote}</p>` : ''}
      </div>
      ${catCard()}
      <div class="tool-card">
        <div class="bg-stats">
          ${statBox('프로모션', `${num(whole.rows)}줄`, `${escape(monthName(month))} · SKU ${num(names.length)}개`)}
          ${statBox('목표수량', whole.goal ? `${num(whole.goal)}대` : '—', '줄에 적은 목표의 합')}
          ${statBox('광고비', whole.cost ? won(whole.cost) : '—', '브검비는 뺀 금액입니다')}
          ${statBox('실사용비', whole.used ? won(whole.used) : '—', `완료 ${num(whole.done)}줄`)}
          ${statBox('잔여', whole.cost || whole.used ? won(whole.cost - whole.used) : '—', '광고비 − 실사용비')}
        </div>
      </div>
      ${names.length ? names.map(skuCard).join('')
    : `<div class="tool-card bg-none">${escape(monthName(month))} 에 짜 둔 프로모션이 없습니다 —
        <b>월별 예산</b> 에서 먼저 짜 주세요.</div>`}`;
    if (minixPick) eventReport.insertAdjacentHTML('beforeend', minixPicker());
    pushToast();
    lucide.createIcons();
  };

  // ── 파일 담아 두기 (판매채널 추이와 같은 자리) ────────────────────────
  const restoreFiles = () => {
    let kept = null;
    try { kept = JSON.parse(localStorage.getItem(SAVE_KEY) || 'null'); } catch (reason) { kept = null; }
    if (!kept || typeof kept !== 'object') return;
    files = Array.isArray(kept.files) ? kept.files : [];
    Object.keys(byChannel).forEach((key) => { delete byChannel[key]; });
    Object.keys(kept.byChannel || {}).forEach((key) => { byChannel[key] = kept.byChannel[key]; });
    savedAt = String(kept.at || '');
  };

  // 올려 둔 파일 수 (공용 + 행사마다 따로 붙인 것)
  /* 예전 판은 파일을 **판매채널 이름**으로 담았다. 그 파일을 그 채널의 **첫 줄**로
     옮긴다. 여러 줄에 같이 붙이지 않는 까닭: 그러면 같은 광고비를 두 번 세게 된다.
     옮긴 것은 화면에 적어 준다 — 다른 줄에도 필요하면 사람이 다시 붙이면 된다.
     이 달에 없는 채널 이름은 그대로 둔다 (달을 바꾸면 그 줄이 있을 수 있다). */
  const fitFiles = () => {
    const moved = [];
    Object.keys(byChannel).forEach((key) => {
      if (rowOfSlot(key)) return;               // 이미 줄 번호다
      const kin = twinsOf(key);
      if (!kin.length) return;
      const to = slotOf(kin[0]);
      if (!to || byChannel[to]) return;         // 그 줄에 이미 붙어 있으면 건드리지 않는다
      byChannel[to] = byChannel[key];
      delete byChannel[key];
      moved.push(`${key} → ${kin[0].sku || '(SKU 없음)'}`);
    });
    if (moved.length) {
      fileNote = `판매채널에 붙어 있던 파일을 줄로 옮겼습니다 — <b>${escape(moved.join(' · '))}</b>. 이제 파일은 줄마다 따로 붙습니다 (다른 줄에도 필요하면 그 줄에 붙여 주세요).`;
    }
    return moved;
  };

  const fileCount = () => files.length + Object.keys(byChannel)
    .reduce((sum, key) => sum + (byChannel[key] || []).length, 0);

  // 브라우저 사본 (먼저 그리기용). 시트가 진짜 자리다.
  const keepFiles = () => {
    const empty = !files.length && !Object.keys(byChannel).length;
    try {
      if (empty) localStorage.removeItem(SAVE_KEY);
      else localStorage.setItem(SAVE_KEY, JSON.stringify({ at: new Date().toISOString(), files, byChannel }));
    } catch (reason) {
      return String(reason.message);   // 사본은 거들기다 — 못 담아도 시트에는 올라간다
    }
    savedAt = empty ? '' : new Date().toISOString();
    return '';
  };

  /* 시트에 올린다. 화면이 가진 목록 그대로 **그 달**을 맞춘다 —
     파일은 한 사람이 붙였다 뺐다 하는 값이라 마지막에 저장한 사람이 이긴다. */
  const sheetFiles = () => {
    const out = files.map((one) => ({ promo: '', name: one.name, body: one.body }));
    Object.keys(byChannel).forEach((promo) => {
      (byChannel[promo] || []).forEach((one) => {
        out.push({ promo: promo, name: one.name, body: one.body });
      });
    });
    return out;
  };

  let pushing = false;
  let filesTick = 0;   // 이 화면에서 파일을 고친 횟수 — 늦게 온 시트 목록이 덮지 않게 본다

  const saveFiles = (quiet) => {
    filesTick += 1;
    const trouble = keepFiles();
    const many = fileCount();
    pushing = true;
    if (!quiet) render();
    const mine = month;
    return askSheet({ action: 'eventFilesPut', month: month, files: sheetFiles(), by: '' })
      .then((body) => {
        pushing = false;
        if (mine !== month) return;
        fileNote = many
          ? `붙인 파일 <b>${num(many)}개</b>를 <b>${escape(monthName(month))}</b> 에 담았습니다 — 다른 사람 컴퓨터에서도 보입니다 (조각 ${num(body.chunks || 0)}).`
          : `${escape(monthName(month))} 의 파일을 시트에서도 비웠습니다.`;
        if (trouble) fileNote += ` (이 브라우저에는 못 담았습니다 — ${escape(trouble)})`;
        render();
      })
      .catch((reason) => {
        pushing = false;
        error = /모르는 요청/.test(reason.message)
          ? `시트에 담지 못했습니다 — Apps Script 를 새 버전으로 다시 배포해 주세요 (${reason.message})`
          : `시트에 담지 못했습니다 — ${reason.message}`;
        render();
      });
  };

  /* 시트에서 그 달 파일을 받아 온다. 브라우저 사본보다 **이것이 이긴다** —
     팀이 같이 보는 자리라 남이 올린 것이 기준이다. */
  const pullFiles = () => {
    const mine = month;
    const tick = filesTick;
    return askSheet({ action: 'eventFilesGet', month: month })
      .then((body) => {
        if (mine !== month) return;
        // 읽는 사이에 여기서 붙이거나 뺐다 — 그게 더 새 값이다 (곧 시트에도 올라간다)
        if (tick !== filesTick) return;
        files = body.files || [];
        Object.keys(byChannel).forEach((key) => { delete byChannel[key]; });
        Object.keys(body.byChannel || {}).forEach((key) => { byChannel[key] = body.byChannel[key]; });
        Object.keys(adsGot).forEach((key) => { delete adsGot[key]; });
        fitFiles();        // 시트에서 온 것도 옛 열쇠일 수 있다
        keepFiles();
        if (body.note) fileNote = escape(body.note);
        render();
      })
      .catch((reason) => {
        if (mine !== month) return;
        // 못 받아도 브라우저 사본으로 그린 것은 그대로 둔다
        fileNote = /모르는 요청/.test(reason.message)
          ? '시트에서 파일을 못 읽었습니다 — Apps Script 를 새 버전으로 다시 배포해 주세요. 지금은 이 브라우저에 담긴 것만 보입니다.'
          : `시트에서 파일을 못 읽었습니다 — ${escape(reason.message)} (이 브라우저에 담긴 것만 보입니다)`;
        render();
      });
  };

  /* ── 브검제외 광고비 적기 (= 월별 예산의 실사용비) ──────────────────
     두 화면이 **같은 칸**을 본다. 월별 예산의 실사용비와 여기 브검제외 광고비는
     한 값이라, 어느 쪽에서 적어도 다른 쪽에 그대로 보인다 (담기는 곳이 한 군데다).
     예전에는 여기서 읽기만 되어, 숫자를 고치려면 월별 예산으로 건너가 [수정하기] 를
     눌러야 했다 — 정작 숫자를 보는 자리는 여기인데.

     **쓰기 전에 그 달을 다시 읽는다.** 이 화면을 열어 둔 사이에 남이 월별 예산을
     고쳤을 수 있는데, 들고 있던 옛 판을 그대로 덮으면 그 고침이 사라진다. */
  /* 어디서 온 값인지 함께 적는다 — 손으로 적은 값은 파일을 붙여도 덮지 않는다 (fillPlan).
     지우면(0) 표도 지워 다음에 파일을 붙이면 다시 저절로 채워지게 한다. */
  const putUsed = (rowId, money, say, from) => putRowField(rowId,
    { used: money, usedFrom: money ? (from || 'hand') : '' }, null, say, '브검제외 광고비');

  /* 줄 하나의 칸 하나를 월별 예산 그 줄에 담는다 (쓰기 전에 그 달을 다시 읽는다 — 남이 고친 줄을 덮지 않게).
     값이 비면 칸을 지운다. key 에 { 칸: 값 } 을 주면 여러 칸을 한 번에 담는다 (value 는 안 쓴다). */
  const putRowField = (rowId, key, value, say, label) => {
    const mine = month;
    if (say) say.classList.add('is-saving');
    return askSheet({ action: 'budgetGet', month: month })
      .then((body) => {
        const found = (body.budget || {}).plan;
        const now = (found && typeof found === 'object') ? found : { skus: [], rows: [] };
        if (!Array.isArray(now.rows)) now.rows = [];
        const row = now.rows.find((one) => String(one.id) === String(rowId));
        if (!row) throw new Error('월별 예산에서 그 줄을 찾지 못했습니다 (그새 지워진 듯합니다).');
        const fields = (key && typeof key === 'object') ? key : { [key]: value };
        Object.keys(fields).forEach((name) => {
          const one = fields[name];
          row[name] = one === null || one === undefined ? '' : one;
        });
        return askSheet({ action: 'budgetPut', month: month, plan: now, by: '' }).then(() => now);
      })
      .then((now) => {
        if (say) { say.classList.remove('is-saving'); say.classList.add('is-saved'); }
        if (mine !== month) return;
        plan = now;
        keepBudget(month, { plan: plan, updatedAt: new Date().toISOString(), updatedBy: saved.by });
        render();
      })
      .catch((reason) => {
        if (say) say.classList.remove('is-saving');
        error = `${label}: 담지 못했습니다 — ${reason.message}`;
        render();
      });
  };

  /* 줄 하나를 **그 줄에 붙인 파일**로 채운다.
     맨 위 [실사용비 채우기] 는 붙여 둔 파일에서 판매채널로 줄을 찾는데, 같은 판매채널
     줄이 여럿이고 공용 파일로만 잡히면 어느 줄 몫인지 알 수 없어 건드리지 않는다.
     여기 붙이면 그 셈이 필요 없다 — 전매체 검색은 행사 하나씩 찾아 내려받으므로
     그 파일은 통째로 그 줄의 것이다. 브랜드검색은 여기서도 뺀다. */
  const fillOneUsed = (rowId, picked, say) => {
    const row = allPlanRows().find((one) => String(one.id) === String(rowId));
    if (!row) return;
    Promise.all(picked.map((one) => readFile(one).then((body) => ({ name: one.name, body: body }))))
      .then((files) => {
        const got = perfCrossTotal(files);
        if (!got.rows) throw new Error('파일에 광고비가 든 줄이 없습니다.');
        const what = `${row.channel || '(판매채널 없음)'}${row.event ? ` · ${row.event}` : ''}`;
        if (!window.confirm(`"${what}" 의 브검제외 광고비를 ${won(got.spend)} 로 채웁니다.

`
          + `파일 ${picked.length}개 · 광고그룹 ${got.rows}줄`
          + (got.brand ? `
(브랜드검색 ${won(got.brand)} 은 뺐습니다 — 고정비에 이미 있습니다)` : '')
          + `

지금 적혀 있는 값(${rowUsed(row) ? won(rowUsed(row)) : '없음'})은 덮어씁니다.`
          + ' 월별 예산의 실사용비에 그대로 담깁니다. 채울까요?')) return null;
        return putUsed(rowId, Math.round(got.spend), say, 'file');
      })
      .catch((reason) => {
        error = `브검제외 광고비를 채우지 못했습니다 — ${reason.message}`;
        render();
      });
  };

  /* ── 미닉스 워크스페이스로 밀어넣기 ──────────────────────────────
     여기 붙인 파일을 미닉스 쪽 '행사별 결과 → 매체결과' 에도 그대로 넣는다.
     예전에는 사람이 내려받아 두 화면에 각각 올렸고, 한쪽만 올리고 잊으면 두 화면이
     다른 숫자를 말했다.

     **짝은 미닉스 행사 캘린더로 짓는다.** 그 캘린더는 미닉스가 저장할 때마다 적재
     시트로 복사되는 거울이라, 거기 적힌 ID 가 곧 미닉스의 행사 번호다. 이름이 아니라
     번호로 보내야 미닉스에서 행사명을 고쳐도 짝이 안 끊긴다.

     못 찾은 줄은 **보내지 않고 이름을 적어 알려 준다.** 조용히 건너뛰면 보낸 사람은
     들어간 줄 알고, 조용히 아무 행사에나 넣으면 남의 행사 숫자가 어긋난다. */
  let calRows = [];        // 그 달 캘린더 (채널 · 행사명 · 행사제품 · ID)
  let calAt = '';          // 어느 달 것을 들고 있나
  let calFail = '';        // 캘린더를 못 읽은 까닭 (고르개에 적는다)
  let pushNote = '';
  /* 미닉스로 보낸 결과는 화면 맨 위 안내줄에만 적혀, 아래쪽 줄을 보고 있으면 안 보였다.
     그래서 바뀔 때마다 화면 아래에 따로 띄운다 (보내는 중에는 남겨 두고, 끝나면 12초 뒤 닫는다). */
  let toastShown = '';
  let toastTimer = 0;
  const pushToast = () => {
    if (pushNote === toastShown) return;
    toastShown = pushNote;
    let box = document.getElementById('er-toast');
    if (!pushNote) { if (box) box.remove(); return; }
    if (!box) {
      box = document.createElement('div');
      box.id = 'er-toast';
      box.className = 'er-toast';
      box.addEventListener('click', (event) => {
        if (event.target.closest('[data-toast-close]')) box.remove();
      });
      document.body.appendChild(box);
    }
    box.innerHTML = `<div>${pushNote}</div><button type="button" data-toast-close aria-label="닫기">✕</button>`;
    window.clearTimeout(toastTimer);
    if (!/중…$/.test(pushNote)) toastTimer = window.setTimeout(() => { if (box.isConnected) box.remove(); }, 12000);
  };
  /* 미닉스 행사 고르개 — 이름으로 짝이 안 지어진 줄을 사람이 골라 잇는다.
     미닉스 캘린더에는 행사가 **늦게** 등록되는 일이 많다. 그래서 월별 예산을 짤 때가 아니라
     파일을 보낼 때 짝을 짓고, 못 지으면 그 줄에 [미닉스 고르기] 를 띄워 둔다.
     골라 준 짝(미닉스 행사 ID)은 월별 예산의 그 줄에 담아 두어 다음부터는 묻지 않는다. */
  let minixPick = '';      // 고르개를 연 줄 번호
  let minixBusy = false;   // 캘린더를 읽는 중
  let minixSku = '';       // 고르개에서 SKU(행사제품)로 거른 것 — '' 이면 전체

  // 이름을 견주기 전에 띄어쓰기 · 괄호 · 가운뎃점 따위를 턴다.
  // '더 플렌더(MAX)' 와 '더 플렌더 MAX' 가 같은 제품인데 다르다고 나오면 짝이 안 맞는다.
  const CAL_DROP = ' ()[]_·.-';
  const calKey = (text) => String(text || '').toLowerCase().split('')
    .filter((one) => CAL_DROP.indexOf(one) < 0).join('');

  // 캘린더 '행사제품' 한 칸에 제품이 여럿(쉼표 · 슬래시 · 줄바꿈)일 수 있다 — 낱개로 쪼갠다.
  const calProducts = (one) => String(one.product || '').split(/[,\/·、\n]+/)
    .map((name) => name.trim()).filter(Boolean);

  const pullCalendar = (refresh) => {
    if (calAt === month) return Promise.resolve(calRows);
    // 다시 읽기는 Apps Script 의 5분 캐시를 건너뛴다 (방금 미닉스에 등록한 행사가 안 보이던 까닭)
    return askSheet(refresh ? { action: 'promoCalendar', month: month, refresh: true }
      : { action: 'promoCalendar', month: month })
      .then((body) => {
        const cols = body.columns || [];
        const at = (name) => cols.indexOf(name);
        const iCh = at('채널');
        const iName = at('행사명');
        const iProduct = at('행사제품');
        const iId = at('ID');
        const iBegin = at('시작일');
        const iEnd = at('종료일');
        calRows = (body.rows || []).map((line) => ({
          channel: String(line[iCh] || '').trim(),
          event: String(line[iName] || '').trim(),
          product: String(line[iProduct] || '').trim(),
          begin: iBegin >= 0 ? String(line[iBegin] || '').trim() : '',
          end: iEnd >= 0 ? String(line[iEnd] || '').trim() : '',
          id: String(line[iId] || '').trim(),
        })).filter((one) => one.id);
        calAt = month;
        calFail = '';
        return calRows;
      })
      .catch((reason) => { calRows = []; calAt = ''; calFail = reason.message; return []; });
  };

  /* 골라 준 짝을 월별 예산의 그 줄에 담는다 (putUsed 와 같은 길 — 쓰기 전에 그 달을 다시 읽는다).
     link 가 null 이면 짝을 푼다. 담는 일이 겹치면 서로 덮으므로 하나씩 줄 세운다. */
  let minixChain = Promise.resolve();
  const putMinix = (rowId, link) => {
    const mine = month;
    minixChain = minixChain.catch(() => null).then(() => askSheet({ action: 'budgetGet', month: month })
      .then((body) => {
        const found = (body.budget || {}).plan;
        const now = (found && typeof found === 'object') ? found : { skus: [], rows: [] };
        if (!Array.isArray(now.rows)) now.rows = [];
        const row = now.rows.find((one) => String(one.id) === String(rowId));
        if (!row) throw new Error('월별 예산에서 그 줄을 찾지 못했습니다 (그새 지워진 듯합니다).');
        if (link) row.minix = link;
        else row.minix = null;   // 지운 것도 남겨야 월별 예산 저장이 되살리지 않는다
        return askSheet({ action: 'budgetPut', month: month, plan: now, by: '' }).then(() => now);
      })
      .then((now) => {
        if (mine !== month) return;
        plan = now;
        keepBudget(month, { plan: plan, updatedAt: new Date().toISOString(), updatedBy: saved.by });
        render();
      }));
    return minixChain;
  };

  // 이미 골라 둔 짝. 행사명을 나중에 고쳐도 이 번호로 간다.
  const linkOf = (row) => (row && row.minix && row.minix.id ? row.minix : null);
  // 파일은 붙였는데 미닉스 짝이 없는 줄 — [미닉스 고르기] 를 띄운다
  /* 이 줄에 손으로 적은 매체 — { 단계: [{ media, campaign, spend, imp, clk, conv, rev }] }.
     미닉스 수기 매체 칸과 모양이 같아 그대로 보낸다 (파일에 안 잡히는 제휴 · 인플루언서 같은 것). */
  const handExtra = (row) => {
    const phases = typedOf(slotOf(row)).phases || {};
    const out = {};
    Object.keys(phases).forEach((name) => {
      const list = ((phases[name] || {}).media || []).filter((one) => one && one.media);
      if (list.length) out[name] = list;
    });
    return out;
  };
  const hasHand = (row) => Object.keys(handExtra(row)).length > 0;
  /* 이 줄에 손으로 적은 총판매수 · 총매출. 미닉스 매체결과도 이 값으로 CPS · ROAS 를 낸다 —
     매체가 주는 전환은 어트리뷰션이 붙은 값이라 실제로 팔린 수와 다르고, 두 화면이 따로
     적으면 같은 행사인데 숫자가 달라진다. 여기서 한 번만 적는다.
     빈 값도 그대로 보낸다 — 지운 것이 그쪽에도 가야 옛 값이 남지 않는다 (받는 쪽은
     **밀어넣은 값일 때만** 지우고, 미닉스에서 사람이 직접 적은 값은 그대로 둔다). */
  const handManual = (row) => {
    const one = typedOf(slotOf(row));
    return { sales: String(one.sales || ''), revenue: String(one.rev || '') };
  };
  /* 총판매수 · 총매출만 미닉스에 맞춘다. 두 칸을 이어서 고치면 한 번만 가게 잠깐 모은다.
     짝이 없는 줄은 보내지 않는다 — 나중에 [미닉스 고르기] 로 짝지을 때 함께 간다. */
  const manualTimer = {};
  const pushManual = (promo) => {
    const row = allPlanRows().find((one) => String(one.id) === String(promo));
    const link = linkOf(row);
    if (!row || !link) return;
    window.clearTimeout(manualTimer[promo]);
    manualTimer[promo] = window.setTimeout(() => {
      askSheet({ action: 'mediaPush', promoId: link.id, product: link.sent || link.product || row.sku || '',
        files: [], setting: String(row.setting || ''), manual: handManual(row), by: '' })
        .then(() => { pushNote = `총판매수 · 총매출을 미닉스에도 맞췄습니다 — ${escape(link.event || link.id)}`; render(); })
        .catch((reason) => { pushNote = `총판매수 · 총매출을 미닉스에 못 넣었습니다 — ${escape(reason.message)}`; render(); });
    }, 600);
  };
  /* 수기 매체를 몇 줄 보냈고 미닉스가 몇 줄 받았는지 적는다 — 어긋나면 어디서 끊겼는지 바로 보인다.
     보냈는데 0 이면 Apps Script 나 미닉스 서버가 옛 판이다 (둘 다 수기 매체를 모르면 0 이 온다). */
  const handSay = (row, got) => {
    const sent = Object.keys(handExtra(row)).reduce((n, k) => n + handExtra(row)[k].length, 0);
    if (!sent) return '';
    const took = got && got.hand;
    // 옛 Apps Script 는 hand 칸 자체를 안 돌려준다. 새 Apps Script 는 미닉스가 모르면 0 을 돌려준다.
    if (took === undefined) return ` (수기 매체 ${sent}줄을 보냈는데 Apps Script 가 옛 판이라 안 넘겼습니다 — 새 버전으로 배포해 주세요)`;
    if (!took) return ` (수기 매체 ${sent}줄을 보냈는데 미닉스 서버가 0줄 받았습니다 — 미닉스 쪽이 옛 판입니다)`;
    return ` (수기 매체 ${took}줄)`;
  };
  const minixWaiting = (row) => !linkOf(row)
    && ((byChannel[slotOf(row)] || []).length > 0 || hasHand(row));

  /* 월별 예산 줄 하나에 맞는 캘린더 줄을 고른다.
     행사명이 **같아야** 한다 (그게 행사를 가리는 이름이다). 판매채널까지 같으면 더 좋고,
     한 행사가 채널 여럿에 걸쳐 있으면 행사명만 같아도 받는다.
     보낼 **제품은 그 줄의 SKU** 다 (아래 pushToMinix). 캘린더의 행사제품은 SKU 가 비었을 때만 쓴다. */
  const calMatch = (row) => {
    const link = linkOf(row);
    if (link) return { id: link.id, product: link.product || '', event: link.event || '', channel: link.channel || '' };
    const ev = calKey(row.event);
    if (!ev) return null;
    const mine = calRows.filter((one) => calKey(one.event) === ev);
    if (!mine.length) return null;
    const ch = calKey(row.channel);
    const sku = calKey(row.sku);
    return mine.filter((one) => calKey(one.channel) === ch && calKey(one.product) === sku)[0]
      || mine.filter((one) => calKey(one.product) === sku)[0]
      || mine.filter((one) => calKey(one.channel) === ch)[0]
      /* 채널도 제품도 안 맞는데 후보가 여럿이면 **고르지 않는다.** 아무거나 집으면
         남의 행사에 광고비가 들어가고, 그건 안 보낸 것보다 나쁘다 — 이름을 적어 알린다. */
      || (mine.length === 1 ? mine[0] : null);
  };

  /* 붙인 파일을 미닉스로 보낸다. 줄마다 따로 보낸다 — 행사 · 제품이 줄마다 다르다. */
  const pushToMinix = (rowIds, files) => {
    // 파일이 없어도 손으로 적은 매체가 있으면 보낸다
    if (!files.length && !allPlanRows().some((row) => rowIds.indexOf(String(row.id)) >= 0 && hasHand(row))) return;
    pushNote = '미닉스 워크스페이스로 보내는 중…';
    render();
    pullCalendar().then((cal) => {
      // 짝을 골라 둔 줄은 캘린더가 없어도 번호로 보낼 수 있다
      const linked = allPlanRows().some((row) => (!rowIds.length || rowIds.indexOf(String(row.id)) >= 0) && linkOf(row));
      if (!cal.length && !linked) {
        pushNote = '미닉스 행사 캘린더를 읽지 못해 보내지 못했습니다 — 그 줄의 <b>미닉스 고르기</b> 로 다시 해 볼 수 있습니다.';
        render();
        return;
      }
      const jobs = [];
      const lost = [];
      allPlanRows().forEach((row) => {
        if (rowIds.length && rowIds.indexOf(String(row.id)) < 0) return;
        const found = calMatch(row);
        const what = `${row.event || '(행사명 없음)'}${row.channel ? ` · ${row.channel}` : ''}`;
        if (!found) { lost.push(what); return; }
        /* 제품은 **그 줄의 SKU** 다. 캘린더의 '행사제품' 을 먼저 쓰면, 한 행사에
           제품이 둘 걸려 있을 때(더 플렌더MAX · mini) 두 줄이 같은 제품으로 가서
           뒤에 보낸 것이 앞의 것을 덮는다 — 받는 쪽은 제품마다 카드를 따로 두므로
           SKU 로 보내야 제품이 하나씩 늘어난다. SKU 가 비었을 때만 캘린더 값을 쓴다. */
        jobs.push({ row: row, promoId: found.id, found: found,
          product: row.sku || found.product || '', what: what });
      });
      const lostSay = lost.length
        ? `미닉스 캘린더에서 같은 이름을 못 찾았습니다 — <b>${escape(lost.join(' · '))}</b>.
          그 줄의 <b>미닉스 고르기</b> 로 골라 주면 붙여 둔 파일을 그때 보냅니다 (아직 미닉스에 없으면 등록된 뒤에 골라 주세요).`
        : '';
      if (!jobs.length) {
        pushNote = lostSay || '미닉스로 보낼 줄이 없습니다.';
        render();
        return;
      }
      return Promise.all(jobs.map((job) => askSheet({ action: 'mediaPush',
        promoId: job.promoId, product: job.product, files: files,
        extra: handExtra(job.row), setting: String(job.row.setting || ''),
        manual: handManual(job.row), by: '' })
        .then((got) => ({ ok: true, what: job.what + handSay(job.row, got), job: job }))
        .catch((reason) => ({ ok: false, what: job.what, why: reason.message }))))
        .then((done) => {
          const good = done.filter((one) => one.ok);
          const bad = done.filter((one) => !one.ok);
          /* 이름으로 짝이 맞아 보낸 줄은 그 짝을 담아 둔다 — 다음부터는 이름이 바뀌어도 번호로 간다. */
          /* 보낸 파일 이름 · 제품도 함께 담는다 — 짝을 풀 때 미닉스에서 **그 파일만** 빼려고. */
          good.forEach((one) => {
            const f = one.job.found;
            const was = linkOf(one.job.row) || {};
            const sent = (was.files || []).concat(files.map((file) => file.name))
              .filter((name, at, all) => name && all.indexOf(name) === at);
            const link = { id: f.id, event: f.event || '', channel: f.channel || '',
              product: f.product || '', sent: one.job.product, files: sent };
            one.job.row.minix = link;
            putMinix(one.job.row.id, link).catch(() => null);
          });
          pushNote = [
            good.length ? `미닉스 워크스페이스에도 넣었습니다 — ${escape(good.map((one) => one.what).join(' · '))}` : '',
            bad.length ? `<b>미닉스에 못 넣은 줄</b> — ${escape(bad.map((one) => `${one.what}: ${one.why}`).join(' / '))}` : '',
            lostSay,
          ].filter(Boolean).join('<br>');
          render();
        });
    });
  };

  /* 미닉스 행사 고르개. 그 달 캘린더 행사를 늘어놓고, 이 줄과 이름 · 채널 · 제품이
     비슷한 것을 위로 올린다. 고르면 짝을 담고 붙여 둔 파일을 바로 보낸다. */
  const minixPicker = () => {
    const row = allPlanRows().find((one) => String(one.id) === String(minixPick));
    if (!row) return '';
    const link = linkOf(row);
    const ev = calKey(row.event);
    const ch = calKey(row.channel);
    const sku = calKey(row.sku);
    const score = (one) => {
      const e = calKey(one.event);
      let n = 0;
      if (ev && e === ev) n += 8;
      else if (ev && e && (e.indexOf(ev) >= 0 || ev.indexOf(e) >= 0)) n += 4;
      if (ch && calKey(one.channel) === ch) n += 2;
      if (sku && calProducts(one).some((name) => calKey(name) === sku)) n += 1;
      return n;
    };
    // SKU 칩 — 이 달 캘린더에 걸린 제품을 모은다 (이 줄의 SKU 가 맨 앞)
    const chips = [];
    calRows.forEach((one) => calProducts(one).forEach((name) => {
      const key = calKey(name);
      const have = chips.find((chip) => chip.key === key);
      if (have) have.n += 1; else chips.push({ key: key, name: name, n: 1 });
    }));
    chips.sort((a, b) => (b.key === sku) - (a.key === sku) || b.n - a.n || a.name.localeCompare(b.name, 'ko'));
    const noProduct = calRows.filter((one) => !calProducts(one).length).length;
    if (minixSku && minixSku !== '__none' && !chips.some((chip) => chip.key === minixSku)) minixSku = '';
    const shown = !minixSku ? calRows
      : minixSku === '__none' ? calRows.filter((one) => !calProducts(one).length)
        : calRows.filter((one) => calProducts(one).some((name) => calKey(name) === minixSku));
    const list = shown.slice().sort((a, b) => score(b) - score(a));
    const chipBar = (chips.length || noProduct) ? `<div class="mx-chips" role="group" aria-label="제품으로 거르기">
        <button type="button" data-er="mxsku" data-sku="" class="${!minixSku ? 'is-on' : ''}">전체 ${calRows.length}</button>
        ${chips.map((chip) => `<button type="button" data-er="mxsku" data-sku="${escape(chip.key)}"
          class="${minixSku === chip.key ? 'is-on' : ''}">${escape(chip.name)} ${chip.n}</button>`).join('')}
        ${noProduct ? `<button type="button" data-er="mxsku" data-sku="__none" class="${minixSku === '__none' ? 'is-on' : ''}">제품 비어 있음 ${noProduct}</button>` : ''}
      </div>` : '';
    const own = (byChannel[slotOf(row)] || []).length;
    const body = minixBusy ? '<p class="tool-modal-hint">미닉스 행사 캘린더를 읽는 중…</p>'
      : calFail ? `<p class="tool-modal-error">캘린더를 못 읽었습니다 — ${escape(calFail)}</p>`
        : !list.length ? `<p class="tool-modal-hint">${escape(monthName(month))} 캘린더에 행사가 없습니다.
          미닉스에 먼저 등록한 뒤 <b>다시 읽기</b> 를 눌러 주세요.</p>`
          : `<ul class="mx-list">${list.map((one) => `<li><button type="button" data-er="mxchoose" data-id="${escape(one.id)}"
              class="${link && link.id === one.id ? 'is-on' : ''}${score(one) >= 4 ? ' is-near' : ''}">
              <b>${escape(one.event || '(행사명 없음)')}</b>
              <small>${escape([one.begin ? `${one.begin}${one.end && one.end !== one.begin ? ` ~ ${one.end}` : ''}` : '시작일 미정',
    one.channel, one.product].filter(Boolean).join(' · '))}</small></button></li>`).join('')}</ul>`;
    return `<div class="tool-modal-backdrop" data-er="mxclose"></div>
      <div class="tool-modal-panel mx-panel" role="dialog" aria-label="미닉스 행사 고르기">
        <h3>미닉스 행사 고르기</h3>
        <p class="tool-modal-hint">이 줄 — <b>${escape(row.event || '(행사명 없음)')}</b>
          ${escape([row.channel, row.sku].filter(Boolean).join(' · '))}<br>
          ${own ? `고르면 붙여 둔 파일 ${own}개를 그 행사로 바로 보냅니다.` : '고르면 다음에 붙이는 파일부터 그 행사로 보냅니다.'}
          골라 둔 짝은 월별 예산의 이 줄에 담겨 다음부터는 묻지 않습니다.</p>
        ${link ? `<p class="tool-modal-hint">지금 짝 — <b>${escape(link.event || link.id)}</b></p>` : ''}
        ${minixBusy || calFail ? '' : chipBar}
        ${body}
        <div class="tool-modal-actions">
          ${link ? '<button type="button" data-er="mxresend" title="붙인 파일과 손으로 적은 매체를 이 행사로 다시 보냅니다">다시 보내기</button>' : ''}
          ${link ? '<button type="button" data-er="mxunlink">짝 풀기</button>' : ''}
          <button type="button" data-er="mxreload">다시 읽기</button>
          <button type="button" data-er="mxclose">나중에</button>
        </div>
      </div>`;
  };

  const openPicker = (rowId, again) => {
    if (String(rowId) !== minixPick) minixSku = '';    // 다른 줄을 열면 거름을 푼다
    minixPick = String(rowId);
    if (again) calAt = '';
    minixBusy = calAt !== month;
    render();
    if (!minixBusy) return;
    pullCalendar(again).then(() => { minixBusy = false; render(); });
  };

  /* 짝을 풀거나 다른 행사로 바꿀 때 — 그 행사에 밀어넣은 파일의 숫자를 미닉스에서 뺀다.
     어떤 파일을 보냈는지는 짝에 담아 둔 이름(files)을 쓰고, 그 전에 맺은 짝이라 이름이
     없으면 지금 이 줄에 붙어 있는 파일 이름으로 뺀다. 손으로 올린 파일은 미닉스가 건드리지 않는다. */
  const unpushMinix = (row, link) => {
    const names = (link.files && link.files.length) ? link.files
      : (byChannel[slotOf(row)] || []).map((file) => file.name);
    const product = link.sent || link.product || row.sku || '';
    if (!product) return Promise.resolve({ removed: 0, skipped: true });
    return askSheet({ action: 'mediaUnpush', promoId: link.id, product: product, files: names, by: '' });
  };

  const chooseMinix = (calId) => {
    const row = allPlanRows().find((one) => String(one.id) === String(minixPick));
    const hit = calRows.find((one) => one.id === calId);
    if (!row || !hit) return;
    const old = linkOf(row);
    const link = { id: hit.id, event: hit.event, channel: hit.channel, product: hit.product };
    // 다른 행사로 바꾸면 옛 행사에 넣은 숫자부터 뺀다 (안 빼면 두 행사에 같은 광고비가 잡힌다)
    const drop = old && old.id !== hit.id
      ? unpushMinix(row, old).catch((reason) => { throw new Error(`옛 미닉스 행사(${old.event || old.id})에서 숫자를 빼지 못해 바꾸지 않았습니다 — ${reason.message}`); })
      : Promise.resolve();
    row.minix = link;                 // 바로 보내려고 화면 쪽에도 먼저 단다 (담는 것은 뒤따른다)
    minixPick = '';
    pushNote = '미닉스 행사 짝을 담는 중…';
    render();
    drop.then(() => putMinix(row.id, link))
      .then(() => {
        const own = byChannel[slotOf(row)] || [];
        if (own.length || hasHand(row)) pushToMinix([String(row.id)], own);
        else { pushNote = `미닉스 짝을 담았습니다 — ${escape(hit.event)}. 이 줄에 파일을 붙이면 그 행사로 보냅니다.`; render(); }
      })
      .catch((reason) => {
        if (old) row.minix = old; else delete row.minix;
        pushNote = `미닉스 짝을 담지 못했습니다 — ${escape(reason.message)}`;
        render();
      });
  };

  // 붙인 파일이 전매체에서 내려받은 것인지 본다. 아니면 이유를 그대로 알려 준다.
  const readFile = (picked) => picked.text().then((text) => {
    let found = null;
    try { found = JSON.parse(text); } catch (reason) { found = null; }
    if (!found || found.kind !== 'minix-cross-result') {
      throw new Error('전매체 검색에서 내려받은 파일이 아닙니다 (kind 가 minix-cross-result 여야 합니다).');
    }
    return found;
  });

  // ── 읽기 ────────────────────────────────────────────────────────
  const load = (again) => {
    error = '';
    fresh = false;
    restoreFiles();     // 다른 화면에서 저장한 파일이 있으면 그때 따라온다
    if (!trendGot) readTrend();   // 담아 둔 적어 둔 값 (새 값이 오면 바뀐다)
    readWithBrand();              // 브검을 넣고 보던 사람인가
    /* 담아 둔 판이 있으면 **먼저 그린다.** 시트를 기다리는 몇 초 동안 빈 화면을
       보지 않아도 되고, 대개 그 값이 이미 맞다 (다르면 곧 바뀐다). */
    const kept = readKept(month);
    if (kept) {
      plan = (kept.plan && typeof kept.plan === 'object') ? kept.plan : { skus: [], rows: [] };
      saved = { at: kept.updatedAt || '', by: kept.updatedBy || '' };
      fitFiles();        // 예전에 채널로 담아 둔 파일을 줄로 옮긴다
      status = 'ready';
    } else {
      status = 'loading';
    }
    render();

    const mine = month;
    askSheet({ action: 'budgetGet', month })
      .then((body) => {
        if (mine !== month) return;      // 그새 다른 달로 옮겼다
        months = body.months || [];
        /* 처음 열 때는 **가장 늦게 짜 둔 달**을 편다 (월별 예산과 같은 규칙).
           그 뒤에는 옮기지 않는다 — 안 그러면 지난달을 골라도 도로 튕겨 나온다.
           지난번에 본 달로 먼저 열기 때문에 이 되풀이는 거의 일어나지 않는다. */
        const newest = months.length ? months.slice().sort()[months.length - 1] : '';
        if (newest) keepLast(newest);
        if (opening) {
          opening = false;
          if (newest && newest !== month) { month = newest; load(); return; }
        }
        const found = body.budget || {};
        plan = (found.plan && typeof found.plan === 'object') ? found.plan : { skus: [], rows: [] };
        saved = { at: found.updatedAt || '', by: found.updatedBy || '' };
        keepBudget(month, found);
        fitFiles();        // 예전에 채널로 담아 둔 파일을 줄로 옮긴다
        fresh = true;
        status = 'ready';
        render();
      })
      .catch((reason) => {
        if (mine !== month) return;
        status = 'ready';
        error = reason.message;
        render();
      });

    pullTrend(again);   // 달과 상관없는 값이라 한 번만 (다시 읽기는 새로 받는다)
    pullFiles();        // 그 달에 팀이 올려 둔 파일 (달마다 다르다)
  };

  /* 한 줄을 통째로 보낸다. 칸 하나만 보내면 서버가 나머지를 읽어 와 다시 써야 하는데,
     그 사이에 남이 고치면 그 값을 덮는다. */
  const putTyped = (promo, one, hit) => {
    if (hit) hit.classList.add('is-saving');
    askSheet({ action: 'trendChannelPut', month: month, promo: chanOf(promo), rowId: promo,
      channel: one.channel, sales: one.sales, rev: one.rev,
      alarm: one.alarm, ask: one.ask, buy: one.buy,
      sessions: one.sessions, formIn: one.formIn, phases: one.phases || {} })
      .then(() => {
        if (!hit) return;
        hit.classList.remove('is-saving');
        if (hit.isConnected) hit.classList.add('is-saved');
      })
      .catch((reason) => {
        if (hit) hit.classList.remove('is-saving');
        error = `적어 둔 값을 담지 못했습니다 (${chanOf(promo)}) — ${reason.message}`;
        render();
      });
  };

  // 세팅명 담기 — 같은 값이면 다시 보내지 않는다. 빈 값은 '' 로 담는다 (지운 것도 남아야 덮이지 않는다)
  const saveSetting = (hit, now) => {
    const rowId = hit.dataset.row;
    const text = String(hit.value || '').trim();
    settingDraft[rowId] = hit.value;
    window.clearTimeout(settingTimer[rowId]);
    const go = () => {
      const row = allPlanRows().find((one) => String(one.id) === String(rowId));
      if (row && String(row.setting || '') === text) { delete settingDraft[rowId]; return; }
      if (row) row.setting = text;              // 다시 그려도 적은 값이 보이게 먼저 단다
      putRowField(rowId, 'setting', text, hit, '세팅명')
        .then(() => { if (String(settingDraft[rowId] || '').trim() === text) delete settingDraft[rowId]; });
      /* 미닉스와 짝이 있으면 세팅명도 그쪽 매체결과 카드에 맞춘다 (지우면 그쪽에서도 빠진다) */
      const link = linkOf(row);
      if (!row || !link) return;
      askSheet({ action: 'mediaPush', promoId: link.id, product: link.sent || link.product || row.sku || '',
        files: [], setting: text, manual: handManual(row), by: '' })
        .then(() => { pushNote = `세팅명을 미닉스에도 맞췄습니다 — ${escape(link.event || link.id)} · ${escape(text || '(지움)')}`; render(); })
        .catch((reason) => { pushNote = `세팅명을 미닉스에 못 넣었습니다 — ${escape(reason.message)}`; render(); });
    };
    if (now) go(); else settingTimer[rowId] = window.setTimeout(go, 1000);
  };
  eventReport.addEventListener('input', (event) => {
    const hit = event.target.closest('[data-er="setting"]');
    if (hit) saveSetting(hit, false);
    const note = event.target.closest('[data-er="adsNote"]');
    if (note) noteDraft[note.dataset.row] = note.value;
  });

  /* 발행 소재 메모 담기 — 월별 예산의 그 줄(adsNote)에 담겨 팀이 같이 본다.
     칸을 벗어날 때(change) 한 번만 보낸다. 같은 값이면 다시 보내지 않는다. */
  const saveAdsNote = (hit) => {
    const rowId = hit.dataset.row;
    const text = String(hit.value || '').replace(/\s+$/, '');
    const row = allPlanRows().find((one) => String(one.id) === String(rowId));
    if (row && String(row.adsNote || '') === text) { delete noteDraft[rowId]; return; }
    if (row) row.adsNote = text;               // 다시 그려도 적은 값이 보이게 먼저 단다
    putRowField(rowId, 'adsNote', text, hit, '소재 메모')
      .then(() => { if (String(noteDraft[rowId] || '').replace(/\s+$/, '') === text) delete noteDraft[rowId]; });
  };

  eventReport.addEventListener('change', (event) => {
    const hit = event.target.closest('[data-er]');
    if (!hit) return;
    const what = hit.dataset.er;
    if (what === 'month') { month = hit.value; open = ''; openMedia = ''; load(); return; }
    if (what === 'used') {
      // 월별 예산의 실사용비와 같은 칸이다 — 여기서 적어도 거기에 담긴다
      const money = Number(String(hit.value).replace(/[,s₩원]/g, '')) || 0;
      hit.value = money ? num(money) : '';
      putUsed(hit.dataset.row, money, hit);
      return;
    }
    if (what === 'setting') { saveSetting(hit, true); return; }
    if (what === 'adsNote') { saveAdsNote(hit); return; }
    if (what === 'usedFile') {
      const picked = Array.from(hit.files || []);
      hit.value = '';                   // 같은 파일을 다시 골라도 change 가 오게
      if (picked.length) fillOneUsed(hit.dataset.row, picked, hit);
      return;
    }
    if (what === 'window') {
      // 1일 · 7일은 둘 중 하나만 켠다 (둘 다 끄면 파일 기준 그대로)
      setErWindow(hit.checked ? hit.dataset.win : '');
      render();
      return;
    }
    if (what === 'withbrand') {
      setWithBrand(hit.checked);
      render();   // 카드 · 표 · 펼친 판이 한꺼번에 그 기준으로 다시 셈해진다
      return;
    }
    if (what === 'phase') {
      const promo = hit.dataset.channel;
      const one = { ...typedOf(promo) };
      const phases = { ...(one.phases || {}) };
      const name = hit.dataset.phase;
      const was = { sales: '', rev: '', ...(phases[name] || {}) };
      was[hit.dataset.key] = String(hit.value || '').replace(/[,\s₩원]/g, '').trim();
      phases[name] = was;
      one.phases = phases;
      manual[typedKey(promo)] = one;
      render();   // 적은 값으로 판매량 · CPS · ROAS 가 그 자리에서 다시 셈해진다
      putTyped(promo, one, null);
      return;
    }
    if (what === 'typed' || what === 'alarm') {
      const promo = hit.dataset.channel;
      const one = { ...typedOf(promo) };
      if (what === 'alarm') one.alarm = hit.checked;
      else one[hit.dataset.key] = String(hit.value || '').replace(/[,\s₩원]/g, '').trim();
      manual[typedKey(promo)] = one;
      /* 체크는 바로 다시 그린다 (사전알림 칸이 나오고 CPS 가 CPA 로 바뀐다).
         글자 칸은 안 그린다 — change 는 빠져나올 때 와서, 그때 다시 그리면
         사람이 이어서 누른 곳이 사라져 그 누름이 삼켜진다. */
      if (what === 'alarm') render();
      putTyped(promo, one, hit);
      // 총판매수 · 총매출은 미닉스 매체결과도 같은 값을 쓴다 (짝이 있을 때만)
      if (what === 'typed' && (hit.dataset.key === 'sales' || hit.dataset.key === 'rev')) pushManual(promo);
      return;
    }
    if (what === 'file' || what === 'one') {
      const channel = what === 'one' ? hit.dataset.channel : '';
      const picked = Array.from(hit.files || []);
      hit.value = '';                       // 같은 파일을 다시 골라도 change 가 오게
      if (!picked.length) return;
      const bad = [];
      Promise.all(picked.map((one) => readFile(one)
        .then((body) => ({ name: one.name, body: body }))
        .catch((reason) => { bad.push(`${one.name} — ${reason.message}`); return null; })))
        .then((packs) => {
          const good = packs.filter(Boolean);
          if (channel) {
            if (!byChannel[channel]) byChannel[channel] = [];
            good.forEach((one) => byChannel[channel].push(one));
          } else {
            good.forEach((one) => files.push(one));
          }
          const where = channel ? `<b>${escape(channel)}</b> 에 ` : '';
          fileNote = [
            good.length ? `${where}파일 ${good.length}개를 붙였습니다 — ${good
              .map((one) => escape(one.name)).join(' · ')} — 시트에도 바로 담습니다` : '',
            bad.length ? `<b>못 붙인 파일</b> — ${bad.map((one) => escape(one)).join(' · ')}` : '',
          ].filter(Boolean).join('<br>');
          /* 붙이는 길에 **브검제외 광고비를 저절로 채운다** (브랜드검색은 뺀다).
             손으로 적어 둔 줄은 건드리지 않는다. 채울 것이 없으면 조용히 지나간다. */
          /* **줄에 붙인 파일만 미닉스로 보낸다.** 맨 위에 붙이는 파일은 그 달 전체에
             걸리는 것이라 어느 행사 것인지 알 수 없다 — 아무 행사에나 보내면 남의 행사
             숫자가 어긋나므로 보내지 않고, 대신 줄 클립을 쓰라고 적어 둔다. */
          /* 붙이면 **바로 시트에 담는다.** 예전에는 [저장] 을 눌러야 담겼는데, 그 사이에
             화면을 다시 읽으면(짝 풀기 · 달 바꾸기 · 새로고침) 시트의 옛 목록이 덮어써
             붙인 파일이 사라졌다 — 미닉스에는 이미 들어갔는데 여기서만 없어지는 꼴이 된다. */
          if (good.length) saveFiles(true);
          if (good.length && channel) pushToMinix([channel], good);
          else if (good.length) pushNote = '맨 위에 붙인 파일은 어느 행사 것인지 알 수 없어 미닉스로 보내지 않았습니다 — 줄의 📎 로 붙이면 그 행사로 같이 들어갑니다.';
          // 줄에 붙였으면 그 줄만, 맨 위(공용)에 붙였으면 빈 줄 · 파일로 채운 줄만 맞춘다
          if (good.length) { fillUsed(true, channel ? [channel] : null); return; }
          render();
        });
    }
  });


  /* 손으로 적은 매체를 담는다. 단계 JSON 한 칸에 같이 들어가므로 **그 줄을 통째로**
     보낸다 (putTyped 와 같은 규칙 — 칸 하나만 보내면 남이 고친 값을 덮는다). */
  const handPut = (promo, name, list, hit) => {
    const one = { ...typedOf(promo) };
    const phases = { ...(one.phases || {}) };
    const was = { sales: '', rev: '', ...(phases[name] || {}) };
    was.media = list;
    phases[name] = was;
    one.phases = phases;
    manual[typedKey(promo)] = one;
    render();                  // 적은 값으로 광고비 · CPS · ROAS 가 그 자리에서 다시 셈해진다
    putTyped(promo, one, hit);
    /* 미닉스와 짝이 있으면 손으로 적은 매체도 그쪽 수기 매체 칸에 맞춘다 (지운 것은 그쪽에서도 빠진다) */
    const row = allPlanRows().find((r) => String(r.id) === String(promo));
    const link = linkOf(row);
    if (!row || !link) return;
    askSheet({ action: 'mediaPush', promoId: link.id, product: link.sent || link.product || row.sku || '',
      files: [], extra: handExtra(row), setting: String(row.setting || ''),
      manual: handManual(row), by: '' })
      .then((got) => { pushNote = `손으로 적은 매체를 미닉스에도 맞췄습니다 — ${escape(link.event || link.id)}${escape(handSay(row, got) || ' (수기 매체 0줄)')}`; render(); })
      .catch((reason) => { pushNote = `손으로 적은 매체를 미닉스에 못 넣었습니다 — ${escape(reason.message)}`; render(); });
  };

  eventReport.addEventListener('click', (event) => {
    const hit = event.target.closest('[data-er]');
    if (!hit) return;
    const what = hit.dataset.er;
    if (what === 'reload') { opening = false; load(true); return; }
    if (what === 'mxopen') { event.stopPropagation(); openPicker(hit.dataset.row, false); return; }
    if (what === 'mxreload') { openPicker(minixPick, true); return; }
    if (what === 'mxclose') { minixPick = ''; minixSku = ''; render(); return; }
    if (what === 'mxsku') { minixSku = hit.dataset.sku || ''; render(); return; }
    if (what === 'mxchoose') { chooseMinix(hit.dataset.id); return; }
    if (what === 'mxresend') {
      const rowId = minixPick;
      const row = allPlanRows().find((one) => String(one.id) === String(rowId));
      minixPick = '';
      if (!row) return;
      const own = byChannel[slotOf(row)] || [];
      if (!own.length && !hasHand(row)) { pushNote = '이 줄에는 보낼 파일도 손으로 적은 매체도 없습니다.'; render(); return; }
      pushToMinix([String(row.id)], own);
      return;
    }
    if (what === 'mxunlink') {
      const rowId = minixPick;
      const row = allPlanRows().find((one) => String(one.id) === String(rowId));
      const link = linkOf(row);
      if (!row || !link) return;
      if (!window.confirm(`이 줄의 미닉스 짝(${link.event || link.id})을 풀고, 여기서 미닉스에 넣은 숫자도 함께 뺍니다.
미닉스에서 손으로 올린 파일은 그대로 둡니다. 풀까요?`)) return;
      minixPick = '';
      pushNote = '미닉스에서 숫자를 빼는 중…';
      render();
      /* 미닉스에서 먼저 뺀다. 못 빼면 짝을 남겨 둔다 — 짝까지 풀어 버리면 무엇을 빼야 하는지 잊는다. */
      unpushMinix(row, link)
        .then((got) => putMinix(rowId, null).then(() => {
          pushNote = got && got.skipped
            ? '미닉스 짝을 풀었습니다 (보낸 파일 기록이 없어 미닉스 숫자는 건드리지 않았습니다 — 미닉스에서 직접 지워 주세요).'
            : `미닉스 짝을 풀고 숫자를 뺐습니다 — ${escape(link.event || link.id)}${got && got.gone ? ' (그 제품 매체결과가 비어 칸째 지웠습니다)' : ` (${(got && got.removed) || 0}줄)`}`;
          render();
        }))
        .catch((reason) => { pushNote = `미닉스 숫자를 빼지 못해 짝을 그대로 두었습니다 — ${escape(reason.message)}`; render(); });
      return;
    }
    if (what === 'cut') {
      cutBy = hit.dataset.cut === 'channel' ? 'channel' : 'cat';
      try { window.localStorage.setItem(CUT_KEY, cutBy); } catch (error) { /* 거들기다 */ }
      render();
      return;
    }
    if (what === 'handopen') {
      event.stopPropagation();
      const slot = `${hit.dataset.channel}|${hit.dataset.phase}`;
      handOpen = handOpen === slot ? '' : slot;    // 다시 누르면 닫힌다
      render();
      return;
    }
    if (what === 'handoff') { event.stopPropagation(); handOpen = ''; render(); return; }
    if (what === 'handdel') {
      event.stopPropagation();
      const promo = hit.dataset.channel;
      const name = hit.dataset.phase;
      const list = (((typedOf(promo).phases || {})[name] || {}).media || []).slice();
      const at = Number(hit.dataset.at);
      if (!list[at]) return;
      if (!window.confirm(`"${list[at].media}" 를 지울까요?`)) return;
      list.splice(at, 1);
      handPut(promo, name, list, hit);
      return;
    }
    if (what === 'handput') {
      event.stopPropagation();
      const box = hit.closest('.er-hand');
      if (!box) return;
      const get = (key) => {
        const field = box.querySelector(`[data-hand="${key}"]`);
        return field ? String(field.value || '').trim() : '';
      };
      const media = get('media');
      // 이름이 없으면 표에서 '(매체 미상)' 한 줄이 되어 무엇인지 가릴 수가 없다
      if (!media) { window.alert('매체 이름을 적어 주세요.'); return; }
      const money = (key) => Number(String(get(key)).replace(/[,s₩원]/g, '')) || 0;
      const promo = hit.dataset.channel;
      const name = hit.dataset.phase;
      const one = { media: media, campaign: get('campaign'),
        spend: money('spend'), imp: money('imp'), clk: money('clk'),
        conv: money('conv'), rev: money('rev'), at: new Date().toISOString() };
      handOpen = '';
      handPut(promo, name, (((typedOf(promo).phases || {})[name] || {}).media || []).concat([one]), hit);
      return;
    }
    if (what === 'save') { saveFiles(); return; }
    if (what === 'fill') { fillUsed(); return; }
    /* 지우기는 **담아 둔 것까지** 지운다 (saveFiles 가 비면 담아 둔 자리를 비운다).
       화면에서만 빼면 새로고침할 때 도로 살아나, 지운 줄 알았던 파일로 숫자가
       다시 채워진다. 그것이 가장 나쁘다.

       지우는 자리는 **그 파일이 보이는 곳**이다 — 공용 파일은 위의 조각에서,
       행사에 붙인 파일은 그 줄 안에서 하나씩. 한 단추로 통째로 지우던 것은 뺐다:
       어느 줄의 파일이 없어지는지 모른 채 누르게 되기 때문이다. */
    if (what === 'dropone') {
      const gone = files.splice(Number(hit.dataset.at), 1)[0];
      saveFiles();
      fileNote = `<b>${escape((gone && gone.name) || '파일')}</b> 을 지웠습니다.`;
      fillUsed(true);           // 파일로 채운 실사용비도 남은 파일에 맞춘다
      return;
    }
    if (what === 'offfile') {
      const channel = hit.dataset.channel;
      const own = byChannel[channel] || [];
      const gone = own.splice(Number(hit.dataset.at), 1)[0];
      if (!own.length) delete byChannel[channel];
      delete adsGot[channel];
      saveFiles();
      fileNote = `<b>${escape(channel)}</b> 에서 <b>${escape((gone && gone.name) || '파일')}</b> 을 뺐습니다.`;
      fillUsed(true, [channel]);
      return;
    }
    if (what === 'offone') {
      const channel = hit.dataset.channel;
      const many = (byChannel[channel] || []).length;
      delete byChannel[channel];
      delete adsGot[channel];
      saveFiles();
      fileNote = `<b>${escape(channel)}</b> 에 붙인 파일 ${num(many)}개를 지웠습니다.`;
      fillUsed(true, [channel]);
      return;
    }
    if (what === 'budget') {
      // 고치는 곳으로 보낸다 (이 화면에는 예산을 고치는 칸이 없다)
      document.querySelector('[data-view="월별 예산"]')?.click();
      return;
    }
    if (what === 'adsort') {
      adsSort = hit.dataset.sort;
      render();   // 받아 둔 것을 다시 세우기만 한다 (매체에 다시 묻지 않는다)
      return;
    }
    if (what === 'ads' || what === 'adsRedo') {
      const promo = hit.dataset.channel;
      const line = allPlanRows().filter((one) => String(one.id) === hit.dataset.row)[0] || null;
      if (what === 'ads' && openAds === promo) { openAds = ''; render(); return; }
      openAds = promo;
      askCreatives(promo, line, what === 'adsRedo');
      render();
      return;
    }
    // 적는 칸 · 파일 단추를 눌러도 줄이 접히지 않게
    if (what === 'skip' || what === 'typed' || what === 'alarm' || what === 'phase'
      || what === 'adsort'
      || what === 'nobrand' || what === 'one' || what === 'file') return;
    if (what === 'media') {
      openMedia = openMedia === hit.dataset.key ? '' : hit.dataset.key;
      render();
      return;
    }
    if (what === 'pdf') { printRow(hit.dataset.row); return; }
    if (what === 'link') { copyRowLink(hit.dataset.row, hit); return; }
    if (what === 'pick') {
      open = open === hit.dataset.row ? '' : hit.dataset.row;
      openMedia = '';   // 다른 줄을 펼치면 매체 · 소재도 닫는다
      openAds = '';
      render();
    }
  });

  /* ── PDF 저장 · 공유 링크 ──────────────────────────────────────
     PDF 는 브라우저 인쇄로 만든다 — 펼친 그 줄의 카드만 남기고 나머지는 인쇄에서 감춘다
     (styles.css 의 er-printing). 파일 이름은 인쇄 창이 문서 제목을 쓰므로 잠깐 바꿔 둔다.
     링크는 #event-report-view/<달>/<줄 번호> — 열면 그 달 · 그 줄을 펼쳐 보여 준다.
     로그인(미닉스 계정)은 그대로 거친다 — 링크만으로 밖에서 숫자를 볼 수는 없다. */
  const LINK_MARK = '#event-report-view/';
  const rowLink = (rowId) => `${location.origin}${location.pathname}${LINK_MARK}`
    + `${encodeURIComponent(month)}/${encodeURIComponent(rowId)}`;
  const copyRowLink = (rowId, hit) => {
    const link = rowLink(rowId);
    const done = () => {
      const was = hit.innerHTML;
      hit.innerHTML = '<i data-lucide="check"></i>복사했습니다';
      lucide.createIcons();
      window.setTimeout(() => { if (hit.isConnected) { hit.innerHTML = was; lucide.createIcons(); } }, 1800);
    };
    if (window.navigator.clipboard?.writeText) {
      window.navigator.clipboard.writeText(link).then(done, () => window.prompt('링크를 복사하세요', link));
    } else window.prompt('링크를 복사하세요', link);
  };
  const printRow = (rowId) => {
    const card = eventReport.querySelector(`.er-detail[data-row="${CSS.escape(String(rowId))}"]`);
    if (!card) return;
    const row = allPlanRows().find((one) => String(one.id) === String(rowId)) || {};
    const head = [monthName(month), row.channel, row.sku, row.event].filter(Boolean).join(' · ');
    // 인쇄본 맨 위에 무슨 행사인지 적는다 (화면에서는 줄 머리에 있어 카드 안에는 없다)
    const title = document.createElement('h3');
    title.className = 'er-print-title';
    title.textContent = `행사별 결과 — ${head}`;
    card.prepend(title);
    const wasTitle = document.title;
    document.title = `행사별결과_${head.replace(/[\\/:*?"<>|]/g, '').replace(/\s*·\s*/g, '_')}`;
    card.classList.add('er-print-target');
    document.body.classList.add('er-printing');
    const undo = () => {
      document.body.classList.remove('er-printing');
      card.classList.remove('er-print-target');
      title.remove();
      document.title = wasTitle;
      window.removeEventListener('afterprint', undo);
    };
    window.addEventListener('afterprint', undo);
    window.print();
  };
  // 링크로 들어왔으면 그 달 · 그 줄을 연다. 맞으면 true.
  const readLink = () => {
    if (!location.hash.startsWith(LINK_MARK)) return false;
    const [want, rowId] = location.hash.slice(LINK_MARK.length).split('/').map((one) => decodeURIComponent(one || ''));
    if (!/^\d{4}-\d{2}$/.test(want)) return false;
    month = want;
    open = rowId || '';
    openMedia = '';
    openAds = '';
    opening = false;          // 링크의 달을 지킨다 (가장 늦게 짠 달로 옮겨 가지 않게)
    return true;
  };
  window.addEventListener('hashchange', () => {
    if (!eventReport.hidden && readLink()) load();
  });

  openViewOnce(eventReport, () => { readLink(); load(); });
}

// ── 월별 예산 (화면 안에서 짠다) ────────────────────────────────────
// 예전에는 사람이 짜 둔 '퍼포먼스 마스터 시트' 를 읽어 그림으로만 보여 줬다. 고칠 일은 늘
// 시트에서 해야 했고, 시트 모양이 조금만 바뀌어도 화면이 못 읽었다.
// 이제는 **여기서 짜고 적재 시트(월별예산 탭)에 담는다.**
//
// 흐름은 위에서 아래로 하나다 — 아래에서 적은 것이 위로 합쳐 올라간다.
//   ① 총 예산    **적는 칸이 없다** — ④ 에서 SKU 마다 적은 예산의 합이다.
//   ② 요약       구분마다 예정(노랑) · 사용(파랑) 을 나란히 그린다. 아래에서 올라온 값이다.
//   ③ 카테고리별  더 플렌더 · 생활가전. **적는 칸이 없다** — ④ 의 SKU 와 고정비를 묶은 합이다.
//   ④ 프로모션    여기만 손으로 적는다. SKU 마다 **예산**을 적고, 그 아래 판매채널 줄에
//                목표수량 × 목표 CPS = 광고비로 그 예산을 나눠 쓴다.
//                그래서 SKU 에는 숫자가 둘이다 — 배정한 **예산**과 줄로 짠 **계획**.
//                둘이 어긋나면 (계획이 예산을 넘거나 남으면) 그 자리에서 바로 보인다.
//
// 화면은 **보기**와 **고치기** 두 모습이다. 평소에는 값만 보이고(입력칸도 단추도 없다),
// [수정하기] 를 눌러야 적는 칸이 열린다. 다 적고 [저장하기] 를 누르면 다시 보기로 돌아간다.
// 짜는 사람은 한둘인데 보는 사람은 여럿이라, 기본을 보기로 두는 편이 안전하다.
//
// **실사용비는 모두 손으로 적는다.** 앞서는 매체를 하나씩 불러 채워 주는 길이 있었는데,
// 몇 분이 걸리는 데다 Apps Script 웹앱은 팀 전체가 실행 줄 하나를 같이 써서 그동안
// 다른 사람 화면까지 멈췄다 (빈 요청이 32초까지 밀렸다). 그래서 걷어 냈다.
// 고정비 쪽은 나중에 네이버 검색광고 API 로 따로 채울 예정이다 — 그 매체 하나만 부르므로
// 전부를 훑던 옛 방식과 다르다.
const budgetPlanView = document.querySelector('#budget-plan');
if (budgetPlanView) {
  const escape = perfEscape;
  const won = perfMoney('KRW');
  const num = perfCount;
  const digitsOf = (value) => String(value ?? '').replace(/[^0-9]/g, '');
  const commaNum = (n) => String(n).replace(/\B(?=(\d{3})+(?!\d))/g, ',');

  // 카테고리와 그 안의 상세 SKU. 여기 적힌 것만 이 달의 예산에 넣을 수 있다.
  // 이름은 캠페인명에 쓰는 제품 이름과 같게 둔다 (사람이 오갈 때 헷갈리지 않게).
  const SKU_TREE = [
    ['더 플렌더', ['더 플렌더mini', '더 플렌더MAX', '더 플렌더PRO']],
    ['생활가전', ['더 에어드라이', '더 시프트']],
  ];
  const CATEGORIES = SKU_TREE.map(([name]) => name);
  const ALL_SKUS = SKU_TREE.reduce((all, [, list]) => all.concat(list), []);
  const nameKey = (name) => String(name || '').toLowerCase().replace(/[\s()_·\-.]/g, '');
  /* 캠페인에서 발라낸 제품 이름이 갈 자리를 정한다.
       상세 SKU 와 같으면 그 줄로, 카테고리와 같으면 그 카테고리의 **공통** 줄로.
     둘 다 아니면 null — 못 붙였다고 알려 주고 사람이 손으로 옮긴다. */
  const spotOf = (product) => {
    const want = nameKey(product);
    if (!want) return null;
    const sku = ALL_SKUS.find((one) => nameKey(one) === want);
    if (sku) return { category: categoryOf(sku), sku: sku };
    const category = CATEGORIES.find((one) => nameKey(one) === want);
    return category ? { category: category, sku: '' } : null;
  };
  const categoryOf = (sku) => {
    const found = SKU_TREE.find(([, list]) => list.indexOf(sku) >= 0);
    return found ? found[0] : CATEGORIES[0];
  };

  /* 고정비 — 프로모션과 상관없이 달마다 나가는 돈이다 (검색광고 정액 · 솔루션 이용료 같은 것).
     프로모션 표와 달리 목표수량 · CPS 로 셀 것이 없어, 쓸 돈(사용예정)과 쓴 돈(실사용비)을
     그냥 적는다. 어느 제품 몫인지 가려 두려고 카테고리 · 상세 SKU 를 함께 고른다
     (솔루션툴처럼 제품을 안 가리는 것은 비워 두면 '공통' 이 된다). */
  const FIXED_ITEMS = ['브랜드검색', '쇼핑검색', '파워링크', '애드부스트', '솔루션툴', '소비재'];

  /* 항목은 **손으로 적어 넣을 수 있다.** 고정비로 나가는 것이 자꾸 늘어나는데
     (대행수수료 · 제작비 …) 그때마다 코드를 고쳐 배포할 수는 없다.
     고르개(datalist) 에는 세 가지가 합쳐 뜬다:
       ① 정해 둔 항목  ② 이 달에 이미 쓰고 있는 항목  ③ 지난번에 적어 둔 항목
     ②는 그 달의 판에 들어 있어 **시트에 실려 가고 팀 모두가 본다**.
     ③은 그 전까지의 사이를 메우는 자리라 이 브라우저에 담아 둔다.
     (매체를 손으로 적어 넣는 광고소재 기획 쪽과 같은 규칙이다) */
  const FIXED_ITEM_KEY = 'minix-budget-fixed-items';
  const fixedItemRead = () => {
    try {
      const kept = JSON.parse(localStorage.getItem(FIXED_ITEM_KEY) || '[]');
      return Array.isArray(kept) ? kept.filter((one) => typeof one === 'string' && one.trim()) : [];
    } catch { return []; }
  };
  let fixedItemKept = fixedItemRead();
  const fixedItemRemember = (name) => {
    const text = String(name || '').trim();
    if (!text || FIXED_ITEMS.indexOf(text) >= 0 || fixedItemKept.indexOf(text) >= 0) return;
    fixedItemKept = [...fixedItemKept, text];
    try { localStorage.setItem(FIXED_ITEM_KEY, JSON.stringify(fixedItemKept)); } catch { /* 거들기다 */ }
  };
  const fixedItemList = () => {
    const out = FIXED_ITEMS.slice();
    const add = (name) => {
      const text = String(name || '').trim();
      if (text && out.indexOf(text) < 0) out.push(text);
    };
    fixedRows().forEach((one) => add(one.item));
    fixedItemKept.forEach(add);
    return out;
  };

  // 판매채널 고르개. 늘 쓰는 곳은 박아 둔다.
  /* 제휴 쪽은 이름이 **정확히** 맞아야 실사용비가 자동으로 붙는다 (서버 규칙표가
     이 글자로 광고그룹을 찾는다). 그래서 손으로 치지 말고 고르개에서 고르도록 넣어 둔다. */
  const CHANNELS = [
    ['온라인', ['네이버', '오늘의집', '카카오', '컬리', 'CJ온스타일', 'G마켓', '11번가', '29CM', '쿠팡', '자사몰']],
    ['오프라인', ['e마트', '트레이더스', '전자랜드', '신세계백화점', '하이마트']],
    ['제휴 (실사용비 자동)', ['찰스엔터 비밀특가', '고기남자 어필리에잇', '아가리어터 비밀특가']],
  ];
  // 구분 · 파트 — 그 줄을 누가 어디로 돌리는지. 두 칸을 나란히 둔다.
  const GROUPS = ['세일즈', '마케팅팀', '퍼포프젝'];
  const GROUP_LIST = 'bg-groups';
  const PARTS = ['온라인', '오프라인', '마케팅팀', '퍼포프젝'];

  // 그 줄에서 돌리는 광고. 여러 개를 함께 켤 수 있다 (브랜드검색 + CRM 처럼).
  // 표 칸 안이라 여러 줄 고르개(select multiple)는 너무 높다 — 눌러 켜는 조각으로 둔다.
  const AD_KINDS = ['브랜드검색', '페이드', 'CRM'];
  const mediaOf = (row) => (Array.isArray(row.media) ? row.media : []);

  // 억 · 만으로 줄여 적는다. '345,000,000' 만 두면 볼 때마다 자리 수를 세게 되고,
  // 반대로 억으로만 쓰면 45만원이 '0.00억' 이 되어 없는 돈처럼 보인다.
  const eok = (value) => {
    const number = Number(value) || 0;
    if (!number) return '0';
    const size = Math.abs(number);
    if (size >= 100000000) {
      const unit = number / 100000000;
      return `${unit.toFixed(Math.abs(unit) >= 100 ? 0 : Math.abs(unit) >= 10 ? 1 : 2)}억`;
    }
    if (size >= 10000) return `${num(number / 10000)}만`;
    return num(number);
  };
  const pct = (part, whole) => (whole > 0 ? `${((part / whole) * 100).toFixed(1)}%` : '—');

  const today = new Date();
  const thisMonth = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}`;

  /* 화면을 열면 **가장 늦게 짜 둔 달**을 편다.
     예전에는 늘 이번 달이었다 — 10월을 짜 두고 새로고침하면 9월이 떠서,
     달을 바꿔 가며 짜다가도 한 번 새로고침하면 처음부터 다시 찾아 들어가야 했다.
     짠 달이 무엇인지는 시트를 읽어야 안다. 그래서 지난번에 본 목록의 마지막 달을
     이 브라우저에 적어 두고 그 달로 먼저 연다 (기다리지 않고 바로 그려진다).
     시트를 받아 본 뒤 더 늦은 달이 있으면 그때 옮겨 간다 (아래 load). */
  const LAST_KEY = 'minix-budget-last-month';
  const lastMonth = () => {
    try {
      const kept = String(window.localStorage.getItem(LAST_KEY) || '');
      return /^\d{4}-\d{2}$/.test(kept) ? kept : '';
    } catch { return ''; }
  };
  const keepLast = (want) => {
    try { window.localStorage.setItem(LAST_KEY, want); } catch { /* 거들기다 */ }
  };

  let month = lastMonth() || thisMonth;
  let opening = true;   // 화면을 처음 여는 길인가 (그때만 가장 늦은 달로 옮겨 간다)
  let months = [];
  let plan = { skus: [], rows: [] };
  let saved = { at: '', by: '' };
  let editing = false;           // 고치는 중인가 (평소에는 보기)
  let fresh = false;             // 시트에서 온 값인가 (아니면 담아 둔 옛 판)
  let fixedPulling = false;      // 고정비 사용액을 네이버에서 받는 중인가
  let pushing = false;           // 받은 값을 구글시트에 올리는 중인가
  let fixedNote = '';            // 받아 온 결과 한 줄
  let status = 'idle';
  let error = '';
  let note = '';                 // 저장 · 불러오기 알림 한 줄
  let sheetUrl = '';             // 앱이 담아 두는 적재 시트
  let tableUrl = '';             // 사람이 보는 월별 예산 문서 (탭 하나에 달을 쌓는다)
  let auto = null;               // 아침 자동 올리기 { on, hour, last }

  const uid = () => `b${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`;

  // ── 계산 ────────────────────────────────────────────────────────
  // 적는 곳은 ④ 뿐이라 나머지 숫자는 모두 여기서 만든다. 한 군데서 만들어야
  // 카드 · 표가 서로 다른 값을 말하지 않는다.
  const skuOf = (name) => plan.skus.find((one) => one.name === name);
  /* 브랜드검색비는 **고정비에 이미 들어 있다** (고정비 항목의 '브랜드검색').
     프로모션에도 적어 두는 것은 '이 프로모션에 브검이 얼마나 붙었나' 를 곁에서 보려는
     참고용이다. 그래서 어떤 합계에도 더하지 않는다 — 더하면 같은 돈을 두 번 세게 된다.
     체크를 켜면 프로모션 표에서만 얹어 보여 준다 (곁말로 견주려는 것이다).
     보는 사람 것이라 시트에 담지 않는다. */
  let withBrand = false;
  const rowBrand = (row) => Number(row.brand) || 0;
  // 프로모션 표에 적어 보일 금액. 체크를 켜야만 브검비가 얹힌다.
  const rowShown = (row) => rowCost(row) + (withBrand ? rowBrand(row) : 0);
  // 브검비 칸을 보여 줄까 — 고치는 중이면 늘, 보기일 때는 적어 둔 줄이 있을 때만.
  const hasBrand = (name) => editing || rowsOf(name).some((row) => (Number(row.brand) || 0) > 0);

  // 광고비는 목표수량 × 목표 CPS 로 센다. 그 줄에 금액을 직접 적어 두었으면 그 값이 이긴다
  // (정액 상품 · 협찬비처럼 수량으로 안 떨어지는 줄이 있다). 브검비는 어느 쪽이든 더한다.
  const rowManual = (row) => (Number(row.cost) || 0) > 0;
  const rowCost = (row) => {
    const base = rowManual(row) ? Number(row.cost) : (Number(row.goal) || 0) * (Number(row.cps) || 0);
    return base;   // 브검비는 안 더한다 (고정비에 이미 있다)
  };
  const rowsOf = (name) => plan.rows.filter((row) => row.sku === name);

  // 한 SKU 의 숫자 둘.
  //   budget  사람이 그 SKU 에 배정한 예산 (여기만 손으로 적는다)
  //   planned 아래 프로모션 줄로 짠 금액 (목표수량 × 목표 CPS 의 합)
  const skuBudget = (name) => Number((skuOf(name) || {}).budget) || 0;

  const skuSum = (name) => {
    const rows = rowsOf(name);
    const planned = rows.reduce((sum, row) => sum + rowCost(row), 0);   // 브검 없는 진짜 금액
    const brand = rows.reduce((sum, row) => sum + rowBrand(row), 0);
    const shown = rows.reduce((sum, row) => sum + rowShown(row), 0);    // 지금 보는 기준
    const goal = rows.reduce((sum, row) => sum + (Number(row.goal) || 0), 0);
    // 완료 = 실사용비를 적은 줄. 돈이 나갔으면 그 프로모션은 끝난 것으로 본다.
    const done = rows.filter((row) => rowUsed(row) > 0).length;
    const used = rows.reduce((sum, row) => sum + rowUsed(row), 0);
    return {
      rows: rows.length,
      done: done,
      used: used,
      budget: skuBudget(name),
      planned: planned,
      brand: brand,
      shown: shown,
      goal: goal,
      cps: goal > 0 ? shown / goal : 0,
    };
  };

  // 실사용비 — 줄마다 손으로 적는다.
  const rowUsed = (row) => Number(row.used) || 0;
  const skuUsed = (name) => rowsOf(name).reduce((sum, row) => sum + rowUsed(row), 0);

  // 맨 위 총 예산은 SKU 예산의 합이다 (더는 위에서 따로 적지 않는다).
  const budgetAll = () => plan.skus.reduce((sum, one) => sum + skuBudget(one.name), 0);
  const plannedAll = () => plan.skus.reduce((sum, one) => sum + skuSum(one.name).planned, 0);

  // SKU 가 어느 카테고리인지는 위 표에서 정한다 (담아 둔 값은 옛 데이터를 위해 남겨 둔다)
  const catOf = (sku) => categoryOf(sku.name) || sku.category || CATEGORIES[0];

  const categorySum = (name) => {
    const mine = plan.skus.filter((one) => catOf(one) === name);
    const budget = mine.reduce((sum, one) => sum + skuBudget(one.name), 0);
    const planned = mine.reduce((sum, one) => sum + skuSum(one.name).planned, 0);
    const goal = mine.reduce((sum, one) => sum + skuSum(one.name).goal, 0);
    // 그 카테고리에 붙은 고정비도 예정 · 사용에 함께 넣는다
    const fixed = fixedSum(name);
    const used = mine.reduce((sum, one) => sum + skuUsed(one.name), 0) + fixed.used;
    return { skus: mine, budget, planned: planned + fixed.plan, goal, used };
  };

  const fixedRows = () => (Array.isArray(plan.fixed) ? plan.fixed : []);
  const fixedSum = (category) => fixedRows().reduce((all, row) => (
    category !== undefined && String(row.category || '') !== category ? all : {
      plan: all.plan + (Number(row.plan) || 0),
      used: all.used + (Number(row.used) || 0),
    }), { plan: 0, used: 0 });

  // ── 그리기 ──────────────────────────────────────────────────────
  const statBox = (label, value, hint, klass) => `<span class="bg-stat${klass ? ` ${klass}` : ''}">
    <small>${escape(label)}</small><b>${value}</b>${hint ? `<em>${hint}</em>` : ''}</span>`;

  // ① 총 예산 — **적는 칸이 없다.** SKU 마다 적은 예산을 더한 값이다.
  const heroCard = () => {
    const sum = budgetAll();
    const fixed = fixedSum();
    const made = plannedAll() + fixed.plan;               // 예정 = 프로모션 계획 + 고정비 사용예정
    // 사용 = 프로모션 줄에 적은 실사용비 + 고정비 실사용비
    const used = plan.skus.reduce((all, one) => all + skuUsed(one.name), 0) + fixed.used;
    const known = used > 0;
    const left = sum - used;
    return `<div class="tool-card bg-hero">
      <div class="bg-hero-head">
        <h3>퍼포먼스 ${escape(month.slice(2, 4))}년 ${escape(String(Number(month.slice(5, 7))))}월 총 예산</h3>
        <small class="bg-hero-note">예산은 SKU ${num(plan.skus.length)}개의 합 ·
          예정 · 사용에는 고정비가 함께 들어갑니다</small>
      </div>
      <div class="bg-stats">
        ${statBox('총 예산', eok(sum), sum ? won(sum) : (editing ? 'SKU 마다 예산을 적어 주세요' : '아직 안 적었습니다'))}
        ${statBox('총 예정', eok(made), made ? won(made) : '아직 안 짰습니다',
    sum && made > sum ? 'is-over' : '')}
        ${statBox('총 사용', known ? eok(used) : '—', known ? won(used) : '사용액을 아직 안 받았습니다')}
        ${statBox('총 잔여', known ? eok(left) : '—', known ? won(left) : '', known && left < 0 ? 'is-over' : '')}
        ${statBox('사용(%)', known ? pct(used, sum) : '—', '사용 ÷ 예산')}
        ${statBox('잔여(%)', known ? pct(left, sum) : '—', '예산 − 사용')}
      </div>
      <p class="bg-line bg-hero-line${sum && made > sum ? ' is-over' : ''}">${!sum || !made ? ''
    : `프로모션 · 고정비로 짜 둔 금액은 <b>${eok(made)}</b> 입니다 — ${made > sum
      ? `SKU 예산 합보다 <b>${eok(made - sum)}</b> 많습니다.`
      : made === sum ? '예산과 딱 맞습니다.' : `아직 <b>${eok(sum - made)}</b> 안 짰습니다.`}`}</p>
    </div>`;
  };

  /* ② 요약 — 구분마다 짠 돈(예정)과 쓴 돈(사용)을 나란히 그린다.
     예정은 그 구분에 달린 프로모션 줄의 광고비 합이라 바로 나온다.
     사용은 매체가 **제품(SKU)** 기준으로만 주기 때문에 구분으로 곧장 갈리지 않는다.
     그래서 그 SKU 의 사용액을 **그 안의 계획 비중대로** 구분에 나눠 붙인다 —
     한 SKU 를 세일즈와 퍼포프젝이 나눠 돌렸으면 계획한 만큼 나눠 가진다.
     고정비는 실사용비를 직접 적으므로 나눌 것 없이 그대로 한 줄을 차지한다. */
  const NO_GROUP = '(구분 없음)';
  const FIXED_GROUP = '고정비';

  const groupSums = () => {
    const out = {};
    const put = (name, key, value) => {
      if (!out[name]) out[name] = { plan: 0, used: 0 };
      out[name][key] += value;
    };
    const nameOf = (row) => String(row.group || '').trim() || NO_GROUP;

    plan.rows.forEach((row) => put(nameOf(row), 'plan', rowCost(row)));
    plan.rows.forEach((row) => put(nameOf(row), 'used', rowUsed(row)));

    const fixed = fixedSum();
    if (fixed.plan || fixed.used) {
      out[FIXED_GROUP] = { plan: fixed.plan, used: fixed.used };
    }

    // 정해 둔 구분을 앞에, 직접 적은 것을 뒤에, 고정비를 맨 끝에 둔다
    const order = GROUPS.concat(Object.keys(out).filter((one) =>
      GROUPS.indexOf(one) < 0 && one !== FIXED_GROUP && one !== NO_GROUP))
      .concat([NO_GROUP, FIXED_GROUP]);
    return order.filter((one) => out[one]).map((one) => ({
      name: one, plan: out[one].plan, used: out[one].used,
    }));
  };

  /* 고리 하나. 활은 원 하나에 stroke-dasharray 로 그린다 —
     둘레를 활 길이만큼 잘라 두고 나머지를 비워 두면 그만큼만 그려진다.
     12시에서 시작하도록 -90도 돌린다. */
  const RING = 54;                                   // 반지름
  const RING_ROUND = 2 * Math.PI * RING;             // 둘레
  const donut = (one) => {
    const part = one.plan > 0 ? one.used / one.plan : 0;
    const over = part > 1;
    const size = Math.min(1, part) * RING_ROUND;      // 넘겨도 한 바퀴까지만 그린다
    const rate = one.plan > 0 ? pct(one.used, one.plan) : '—';
    return `<figure class="bg-donut${over ? ' is-over' : ''}">
      <div class="bg-ringbox">
        <svg viewBox="0 0 120 120" role="img"
          aria-label="${escape(one.name)} 예정 ${escape(won(one.plan))} 중 ${escape(won(one.used))} 사용">
          <circle class="bg-arc-none" cx="60" cy="60" r="${RING}"></circle>
          <g transform="rotate(-90 60 60)">
            ${one.plan > 0 ? `<circle class="bg-arc is-plan" cx="60" cy="60" r="${RING}"><title>예정 ${escape(won(one.plan))}</title></circle>` : ''}
            ${size > 0 ? `<circle class="bg-arc is-used" cx="60" cy="60" r="${RING}"
              stroke-dasharray="${size.toFixed(2)} ${(RING_ROUND - size).toFixed(2)}"><title>사용 ${escape(won(one.used))} (${rate})</title></circle>` : ''}
          </g>
        </svg>
        <figcaption><b>${escape(one.name)}</b><small>${rate}</small></figcaption>
      </div>
      <div class="bg-ringfoot">
        <span title="예정 ${escape(won(one.plan))}"><i>예정</i><b>${eok(one.plan)}</b></span>
        <span title="사용 ${escape(won(one.used))}"><i>사용</i><em>${one.used ? eok(one.used) : '—'}</em></span>
      </div>
    </figure>`;
  };

  const summaryCard = () => {
    const rows = groupSums();
    return `<div class="tool-card bg-summary">
      <div class="tool-list-head"><h3>요약
        <small><i class="bg-key is-plan"></i>예정 &nbsp;<i class="bg-key is-used"></i>사용
          · 고리 하나가 구분 하나입니다 — 가운데 숫자는 예정 대비 사용률</small></h3></div>
      ${rows.length ? `<div class="bg-rings">${rows.map(donut).join('')}</div>`
    : '<p class="perf-note">아직 짠 것이 없습니다. 아래 프로모션 · 고정비에 적으면 여기에 모입니다.</p>'}
      <p class="perf-note">예정은 프로모션 줄의 광고비, 사용은 그 줄에 적은 <b>실사용비</b>입니다.
        고정비도 적어 둔 사용예정 · 실사용비를 그대로 씁니다.</p>
    </div>`;
  };

  // ③ 카테고리별 — 적는 칸이 없다. ④ 의 SKU 를 묶은 합이다.
  const categoryCards = () => `<div class="bg-grid">${CATEGORIES.map((name) => {
    const one = categorySum(name);
    const left = one.used === null ? null : one.budget - one.used;
    return `<div class="tool-card bg-card">
      <div class="bg-card-head"><h3>${escape(name)}</h3>
        <small>${one.skus.length ? `SKU ${num(one.skus.length)}개` : 'SKU 없음'}</small></div>
      <div class="bg-stats">
        ${statBox('총 목표수량', one.goal ? `${num(one.goal)}대` : '—', '')}
        ${statBox('총 예산', eok(one.budget), one.budget ? won(one.budget) : '')}
        ${statBox('총 예정', eok(one.planned), '프로모션 + 고정비',
    one.budget && one.planned > one.budget ? 'is-over' : '')}
        ${statBox('총 사용', one.used === null ? '—' : eok(one.used),
    one.used === null ? '아직 안 받았습니다' : '실제 광고비')}
        ${statBox('사용(%)', one.used === null ? '—' : pct(one.used, one.budget), '사용 ÷ 예산')}
        ${statBox('잔여(%)', left === null ? '—' : pct(left, one.budget), '예산 − 사용',
    left !== null && left < 0 ? 'is-over' : '')}
      </div>
      ${one.skus.length ? `<ul class="bg-card-skus">${one.skus.map((sku) => {
    const sum = skuSum(sku.name);
    return `<li><b>${escape(sku.name)}</b><span>${eok(sum.budget)}</span>
      <span>${sum.goal ? `${num(sum.goal)}대` : '—'}</span></li>`;
  }).join('')}</ul>` : ''}
    </div>`;
  }).join('')}</div>`;

  // ④ 프로모션 — 여기만 손으로 적는다
  /* 판매채널은 **고르되 적어도 된다.** 늘 쓰는 곳은 목록으로 깔아 두지만, 새로 생긴 채널이나
     한 번 쓰고 마는 곳까지 목록에 넣어 둘 수는 없다. 그래서 고르개(select) 가 아니라
     목록이 붙은 적는 칸(datalist) 을 쓴다 — 눌러 고를 수도, 그냥 칠 수도 있다. */
  const CHANNEL_LIST = 'bg-channels';
  const channelNames = () => {
    const out = [];
    CHANNELS.forEach(([, list]) => list.forEach((one) => { if (out.indexOf(one) < 0) out.push(one); }));
    // 이 달에 이미 적어 둔 채널도 목록에 넣는다 (직접 적은 곳을 다음 줄에서 또 치지 않게)
    plan.rows.forEach((row) => {
      const one = String(row.channel || '').trim();
      if (one && out.indexOf(one) < 0) out.push(one);
    });
    return out;
  };
  const channelDatalist = () => `<datalist id="${CHANNEL_LIST}">${channelNames()
    .map((one) => `<option value="${escape(one)}"></option>`).join('')}</datalist>`;

  // 구분도 같다 — 정해 둔 세 가지에 더해, 이 달에 이미 적어 둔 것을 목록에 얹는다
  const groupNames = () => {
    const out = GROUPS.slice();
    plan.rows.forEach((row) => {
      const one = String(row.group || '').trim();
      if (one && out.indexOf(one) < 0) out.push(one);
    });
    return out;
  };
  const groupDatalist = () => `<datalist id="${GROUP_LIST}">${groupNames()
    .map((one) => `<option value="${escape(one)}"></option>`).join('')}</datalist>`;

  /* 행사명은 정해 둔 목록이 없다 — 달마다 새로 생긴다. 대신 한 행사가 판매채널
     여러 줄에 걸치므로 **이 달에 이미 적어 둔 이름**을 목록으로 깔아 준다.
     글자가 하나만 달라도 다른 행사가 되니, 두 번째 줄부터는 골라 쓰는 편이 안전하다. */
  const EVENT_LIST = 'bg-events';
  const eventNames = () => {
    const out = [];
    plan.rows.forEach((row) => {
      const one = String(row.event || '').trim();
      if (one && out.indexOf(one) < 0) out.push(one);
    });
    return out.sort((a, b) => a.localeCompare(b));
  };
  const eventDatalist = () => `<datalist id="${EVENT_LIST}">${eventNames()
    .map((one) => `<option value="${escape(one)}"></option>`).join('')}</datalist>`;

  const dash = '<span class="tool-blank">—</span>';

  /* 프로모션 줄의 차례. 담아 둔 배열 차례가 곧 보이는 차례다.
     [날짜순] 을 누르면 광고기간 시작일로 줄을 세우고, 그 뒤에 손으로 끌어 고칠 수 있다.
     늘 날짜순으로 강제하지 않는 까닭: 같은 날 여러 채널을 돌릴 때 어느 것을 위에 둘지는
     사람이 정하고 싶어 하고, 날짜를 아직 안 적은 줄도 자리를 지켜야 하기 때문이다. */
  const sortRows = (name) => {
    const at = [];
    plan.rows.forEach((row, i) => { if (row.sku === name) at.push(i); });
    const mine = at.map((i) => plan.rows[i]);
    // 날짜를 안 적은 줄은 뒤로 보낸다 (앞에 두면 짜다 만 줄이 표를 가린다)
    mine.sort((a, b) => {
      const one = a.since || '';
      const two = b.since || '';
      if (!one !== !two) return one ? -1 : 1;
      return one.localeCompare(two);
    });
    at.forEach((i, k) => { plan.rows[i] = mine[k]; });
  };

  /* 끌어 옮기기. 프로모션 줄과 고정비 줄이 같은 손잡이를 쓴다 — 둘 다 표의 한 줄이라
     같은 손놀림이어야 한다. 옮기는 곳은 **제 표 안**으로만 막는다:
       프로모션 줄은 같은 SKU 표 안에서만 · 고정비 줄은 고정비 표 안에서만.
     안 막으면 떨어뜨린 줄이 남의 표로 넘어가 버린다. */
  let dragId = '';
  const listOf = (id) => {
    if (plan.rows.some((one) => one.id === id)) return plan.rows;
    return fixedRows().some((one) => one.id === id) ? fixedRows() : null;
  };
  const moveRow = (fromId, toId, after) => {
    if (!fromId || !toId || fromId === toId) return false;
    const list = listOf(fromId);
    if (!list || listOf(toId) !== list) return false;
    const from = list.findIndex((one) => one.id === fromId);
    const onto = list.findIndex((one) => one.id === toId);
    if (from < 0 || onto < 0) return false;
    if (list === plan.rows && list[from].sku !== list[onto].sku) return false;
    const [one] = list.splice(from, 1);
    const to = list.findIndex((row) => row.id === toId);
    list.splice(after ? to + 1 : to, 0, one);
    return true;
  };

  /* ── 미닉스 행사 고르개 ───────────────────────────────────────────

     행사명을 글자로만 적으면 미닉스 행사와 **짝이 안 지어진다** — 띄어쓰기 하나,
     차수 표기 하나만 달라도 다른 행사가 되고, 미닉스에서 이름을 고치면 끊긴다.
     그래서 고른 행사의 **ID**(row.eventId) 를 함께 담는다. 보이는 글자는 그대로
     행사명이고, 짝은 번호로 잡는다.

     목록은 앱 스크립트가 미닉스에 물어 온다 (열쇠는 브라우저에 없다). 5분 담아 둔다. */
  let promos = { state: 'idle', list: [], message: '', open: '' };

  const loadPromos = async (rowId, refresh) => {
    if (!refresh && promos.state === 'done') {
      promos = { ...promos, open: rowId };
      return render();
    }
    promos = { ...promos, state: 'loading', message: '', open: rowId };
    render();
    try {
      const body = await askSheet({ action: 'minixPromos', refresh: !!refresh });
      const list = body.promos || [];
      promos = { state: 'done', list, open: promos.open,
        message: list.length ? '' : '미닉스에 행사가 없습니다.' };
    } catch (error) {
      promos = { state: 'error', list: [], open: promos.open,
        message: `미닉스 행사를 못 읽었습니다 — ${error.message}` };
    }
    return render();
  };

  // 적은 글자에 맞는 것만 좁혀 본다 (광고 세팅의 세팅명 고르개와 같은 몸가짐)
  const promoChoices = (row) => {
    const typed = String(row.event || '').trim().toLowerCase();
    if (!typed) return promos.list;
    const near = promos.list.filter((one) => String(one.name || '').toLowerCase().indexOf(typed) >= 0);
    return near.length ? near : promos.list;
  };

  // 고를 때 가늠할 거리 — 언제 하는 행사인지. 같은 이름이 해마다 돌아오기 때문이다.
  const promoWhen = (one) => {
    const since = String(one.startDate || '').slice(0, 10);
    const until = String(one.endDate || '').slice(0, 10);
    if (!since && !until) return one.channel || '';
    const span = `${since.slice(2).replace(/-/g, '/')}~${until.slice(5).replace(/-/g, '/')}`;
    return one.channel ? `${span} · ${one.channel}` : span;
  };

  const promoInner = (row) => {
    if (promos.state === 'loading') return '<p class="setup-combo-empty">미닉스 행사를 읽는 중…</p>';
    if (promos.state === 'error') return `<p class="setup-combo-empty is-warn">${escape(promos.message)}</p>`;
    const list = promoChoices(row);
    const narrowed = list.length < promos.list.length;
    return `<div class="setup-combo-head">
        <b>미닉스 행사 ${promos.list.length}개${narrowed ? ` · 맞는 것 ${list.length}개` : ''}</b>
        <button type="button" class="setup-combo-refresh" data-bg="promoAgain" data-row="${escape(row.id)}">다시 읽기</button>
      </div>
      ${row.eventId ? `<p class="bg-promo-tied">지금 짝 — <b>${escape(row.event || row.eventId)}</b>
        <button type="button" data-bg="promoUntie" data-row="${escape(row.id)}">짝 풀기</button></p>` : ''}
      ${list.length
    ? `<ul class="setup-combo-items">${list.map((one) => `<li><button type="button"
        data-bg="promoHit" data-row="${escape(row.id)}" data-promo="${escape(one.id)}"
        data-promoname="${escape(one.name || '')}"${String(one.id) === String(row.eventId || '') ? ' class="is-on"' : ''}><b>${escape(one.name || one.id)}</b><small>${escape(promoWhen(one))}</small></button></li>`).join('')}</ul>`
    : `<p class="setup-combo-empty">${escape(promos.message || '행사가 없습니다.')}</p>`}`;
  };

  /* 짝지어졌는지 한눈에. 이름만 적힌 줄과 ID 로 묶인 줄은 할 수 있는 일이 다르다
     (믹스는 ID 가 있어야 연다) — 그러니 보기에서도 갈라 보여야 한다. */
  /* 믹스를 열 짝. **행사별 결과에서 골라 둔 미닉스 짝(row.minix)** 을 먼저 쓴다 —
     세일즈마케팅에서 넣은 줄을 미닉스 행사에 골라 넣는 그 짝이다. 매체결과를 밀어넣는
     행사 · 제품과 같아야 믹스도 같은 칸(mixByProduct[제품])을 연다.
     없으면 월별 예산 행사명 칸에서 고른 짝(row.eventId)을 쓴다. */
  const mixTie = (row) => {
    const link = row && row.minix && row.minix.id ? row.minix : null;
    if (link) {
      return { id: String(link.id), name: String(link.event || row.event || ''),
        product: String(link.sent || link.product || row.sku || '').trim() };
    }
    const id = String((row && row.eventId) || '').trim();
    return id ? { id, name: String(row.event || ''), product: String(row.sku || '').trim() } : null;
  };

  const promoTieMark = (row) => {
    const tie = mixTie(row);
    return tie
      ? ` <i class="bg-tied" title="미닉스 행사와 짝지어져 있습니다 — ${escape(tie.name || tie.id)} (ID ${escape(tie.id)})">●</i>` : '';
  };

  /* ── 매체믹스 (미닉스와 **같은 자리**를 쓴다) ───────────────────────

     프로모션 줄에서 바로 믹스를 짠다. 담는 곳은 미닉스의
     ops.mixByProduct[제품].mixPlan **하나뿐**이다 — 여기에 또 담으면 두 벌이
     되어 곧 서로 어긋난다. 그래서 열 때 미닉스에서 읽고, 저장하면 미닉스에 쓴다.
     어느 화면에서 적어도 같은 값이 보인다.

     짝은 **행사 ID × SKU** 다. 같은 행사·같은 SKU 라면 판매채널이 달라도 한 믹스를
     엽는다 — 미닉스의 모양(행사×제품)이 그러하고, 줄마다 따로 두면 미닉스에 담을
     자리가 없다. 열쇠는 브라우저에 없다. 앱 스크립트가 들고 미닉스에 묻는다.

     셈법은 미닉스 MIX 의 computeMixRow 와 같다:
       클릭 = 총예산/CPC · 노출 = 클릭/CTR · 전환 = 클릭×CVR · 매출 = 전환×판매가
     사전(알림)은 전환이 아니라 모수 확보라 뒷단이 다르다. */
  const MIXP = [
    { k: 'pre', label: '사전' },
    { k: 'preAlarm', label: '사전(알림)' },
    { k: 'day', label: '당일' },
    { k: 'always', label: '상시' },
  ];
  const MIX_MEDIAS = ['브랜드검색', 'GFA', 'AD Voost', '쇼핑검색', '파워링크', '메타', '카카오모먼트',
    '구글', '버티컬', '매체 SA', '토스라이브', '빅배너', 'CRM-카카오', 'CRM-네이버톡톡'];

  const mixBlankRow = () => ({ media: '', landing: '', purpose: '', slot: '',
    totalBudget: 0, ctr: 0, cvr: 0, cpc: 0, cvr2: 0 });
  const mixBlankPlan = () => {
    const phases = {};
    MIXP.forEach((one) => { phases[one.k] = { startDate: '', endDate: '', salePrice: 0, rows: [] }; });
    return { kind: 'mix-plan', v: 2, phases };
  };
  /* 미닉스에서 온 것을 이 화면이 쓰는 모양으로 맞춘다. 칸이 빠져 있어도 셈이 깨지지 않게. */
  const mixNorm = (plan) => {
    const out = mixBlankPlan();
    if (!plan || typeof plan !== 'object') return out;
    const from = plan.phases && typeof plan.phases === 'object' ? plan.phases : plan;
    MIXP.forEach(({ k }) => {
      const one = from[k] || {};
      out.phases[k] = {
        startDate: one.startDate || '',
        endDate: one.endDate || '',
        salePrice: Number(one.salePrice || 0),
        rows: (one.rows || []).map((row) => ({ ...mixBlankRow(), ...row })),
      };
    });
    return out;
  };

  const mixDays = (phase) => {
    if (!phase.startDate || !phase.endDate) return null;
    const days = Math.round((new Date(phase.endDate) - new Date(phase.startDate)) / 86400000) + 1;
    return days > 0 ? days : null;
  };
  const mixBudget = (phase) => (phase.rows || [])
    .reduce((sum, row) => sum + (Number(row.totalBudget) || 0), 0);
  const mixGrand = (plan) => MIXP.reduce((sum, one) => sum + mixBudget(plan.phases[one.k]), 0);

  // 미닉스 MIX 의 computeMixRow 와 같다 — 두 화면이 같은 숫자를 말해야 한다
  const mixCalc = (row, salePrice, phaseKey) => {
    const budget = Number(row.totalBudget) || 0;
    const cpc = Number(row.cpc) || 0;
    const clicks = cpc > 0 ? budget / cpc : 0;
    const ctr = Number(row.ctr) || 0;
    const imp = ctr > 0 ? clicks / (ctr / 100) : 0;
    const conv = clicks * ((Number(row.cvr) || 0) / 100);
    const rev = conv * (Number(salePrice) || 0);
    const roas = budget > 0 ? rev / budget : 0;
    if (phaseKey === 'preAlarm') {
      const want = conv * ((Number(row.cvr2) || 0) / 100);
      return { clicks, imp, conv, rev, roas,
        cpa: conv > 0 ? budget / conv : 0, want, cps2: want > 0 ? budget / want : 0 };
    }
    return { clicks, imp, conv, rev, roas,
      cps: conv > 0 ? budget / conv : 0,
      cpm: imp > 0 ? (budget / imp) * 1000 : 0,
      aov: conv > 0 ? rev / conv : 0 };
  };

  // 표가 좁아 ₩ 는 안 붙이고 자릿수만 (미닉스와 같다)
  const mxN = (v) => Math.round(Number(v) || 0).toLocaleString();
  const mxW = (v) => (Number(v) || 0 ? Math.round(Number(v)).toLocaleString() : '—');
  const mxP = (v, digits) => (Number(v) || 0
    ? `${Number(v).toFixed(digits === undefined ? 2 : digits)}%` : '—');

  /* 지금 열려 있는 믹스.
     promoId · product 가 짝이고, plan 은 미닉스에서 읽어 온 믹스다.
     dirty 는 적고 아직 안 보낸 것이 있다는 뜻 — 닫을 때 묻는다. */
  let mixBox = { open: false, rowId: '', promoId: '', product: '', promo: '',
    state: 'idle', message: '', plan: null, dirty: false, saving: false };

  const mixRowOf = (rowId) => plan.rows.find((one) => one.id === rowId) || null;

  const mixOpen = async (rowId) => {
    const row = mixRowOf(rowId);
    if (!row) return;
    const tie = mixTie(row);
    const promoId = tie ? tie.id : '';
    const product = tie ? tie.product : String(row.sku || '').trim();
    if (!promoId) {
      /* 아직 미닉스 행사와 짝이 없다 — 행사별 결과의 [미닉스 고르기] 처럼 여기서 고른다.
         고른 짝은 같은 자리(row.minix)에 담아 행사별 결과에서도 그대로 보인다. */
      mixBox = { open: true, rowId, promoId: '', product, promo: String(row.event || ''),
        state: 'pick', plan: null, dirty: false, saving: false, message: '',
        find: '', chosen: null };
      render();
      return mixPickLoad(false);
    }
    mixBox = { open: true, rowId, promoId, product, promo: tie.name || String(row.event || ''),
      state: 'loading', message: '', plan: null, dirty: false, saving: false };
    render();
    try {
      /* 제품을 거르지 않고 그 행사의 믹스를 다 받는다 — 미닉스가 쓰는 제품 이름과
         여기 이름이 조금만 달라도(띄어쓰기 · 괄호) 빈 믹스가 열리고 엉뚱한 칸에 저장돼
         미닉스 화면에는 안 보인다. 그래서 미닉스 쪽 이름으로 맞춰 연다. */
      const body = await askSheet({ action: 'minixMixGet', promoId });
      if (!mixBox.open || mixBox.rowId !== rowId) return undefined;   // 기다리는 사이에 닫았다
      const key = mixProductKey(body, product);
      const raw = (body.mix || {})[key] || null;
      mixBox = { ...mixBox, state: 'done', promo: body.promo || mixBox.promo,
        product: key, tieProduct: product, base: JSON.stringify(raw),
        plan: mixNorm(raw) };
    } catch (error) {
      if (!mixBox.open || mixBox.rowId !== rowId) return undefined;
      mixBox = { ...mixBox, state: 'error', message: `믹스를 못 읽었습니다 — ${error.message}` };
    }
    return render();
  };

  // 미닉스가 그 행사에 쓰는 제품 이름 중 이 줄의 제품에 맞는 것 (같은 게 없으면 띄어쓰기 · 괄호를 무시하고)
  const mixProductKey = (body, product) => {
    const names = Object.keys((body && body.mix) || {})
      .concat(((body && body.products) || []).map((one) => String(one)));
    if (names.indexOf(product) >= 0) return product;
    const want = mixNameKey(product);
    const near = names.find((one) => mixNameKey(one) === want);
    return near || product;
  };

  // 미닉스 행사 목록 (행사명 고르개와 같은 목록을 같이 쓴다 — 5분 담아 둔다)
  const mixPickLoad = async (refresh) => {
    if (!refresh && promos.state === 'done') return render();
    promos = { ...promos, state: 'loading', message: '' };
    render();
    try {
      const body = await askSheet({ action: 'minixPromos', refresh: !!refresh });
      const list = body.promos || [];
      promos = { ...promos, state: 'done', list, message: list.length ? '' : '미닉스에 행사가 없습니다.' };
    } catch (error) {
      promos = { ...promos, state: 'error', list: [], message: `미닉스 행사를 못 읽었습니다 — ${error.message}` };
    }
    return render();
  };

  // 제품 이름은 곳마다 조금씩 다르다 ('더 플렌더MAX' · '더플렌더(MAX)') — 띄어쓰기 · 괄호를 지우고 견준다
  const mixNameKey = (text) => String(text || '').toLowerCase().replace(/[\s()_·\-.]/g, '');

  // 고른 행사 · 제품으로 짝을 담고 믹스를 연다
  const mixTieTo = (promo, product) => {
    const row = mixRowOf(mixBox.rowId);
    if (!row || !promo) return undefined;
    row.minix = { id: String(promo.id), event: String(promo.name || promo.id),
      channel: String(promo.channel || ''), product: String(product || row.sku || '') };
    save();
    return mixOpen(row.id);
  };

  const mixPickPromo = (promoId) => {
    const promo = promos.list.find((one) => String(one.id) === String(promoId));
    const row = mixRowOf(mixBox.rowId);
    if (!promo || !row) return undefined;
    const products = (promo.products || []).map((one) => String(one)).filter(Boolean);
    const want = mixNameKey(row.sku);
    const same = products.filter((one) => mixNameKey(one) === want);
    if (same.length === 1) return mixTieTo(promo, same[0]);
    if (!products.length) return mixTieTo(promo, row.sku);
    if (products.length === 1 && !want) return mixTieTo(promo, products[0]);
    // 어느 제품 믹스인지 모르겠다 — 사람이 고른다
    mixBox = { ...mixBox, chosen: promo };
    return render();
  };

  const mixPickInner = () => {
    const row = mixRowOf(mixBox.rowId) || {};
    if (mixBox.chosen) {
      const promo = mixBox.chosen;
      const products = (promo.products || []).map((one) => String(one)).filter(Boolean);
      const extra = row.sku && products.indexOf(String(row.sku)) < 0 ? [String(row.sku)] : [];
      return `<p class="bg-mix-note"><b>${escape(promo.name || promo.id)}</b> — 어느 제품의 믹스를 짤까요?
          <button type="button" class="setup-combo-refresh" data-mix="pickBack">행사 다시 고르기</button></p>
        <div class="bg-mix-pick-products">${products.concat(extra).map((one) => `<button type="button"
          class="bg-kind" data-mix="pickProduct" data-product="${escape(one)}">${escape(one)}</button>`).join('')}</div>`;
    }
    const head = `<p class="bg-mix-note">이 줄은 아직 미닉스 행사와 짝이 없습니다. 넣을 미닉스 행사를 고르세요 —
        고른 짝은 <b>행사별 결과</b>의 미닉스 짝과 같은 자리에 담깁니다.</p>
      <div class="bg-mix-pick-find"><input type="search" data-mix="pickFind" value="${escape(mixBox.find || '')}"
        placeholder="행사명으로 찾기"><button type="button" class="setup-combo-refresh" data-mix="pickAgain">다시 읽기</button></div>`;
    if (promos.state === 'loading' || promos.state === 'idle') return `${head}<p class="bg-mix-none">미닉스 행사를 읽는 중…</p>`;
    if (promos.state === 'error') return `${head}<p class="bg-mix-warn">${escape(promos.message)}</p>`;
    const typed = String(mixBox.find || '').trim().toLowerCase();
    const list = typed
      ? promos.list.filter((one) => String(one.name || '').toLowerCase().indexOf(typed) >= 0)
      : promos.list;
    return `${head}${list.length
      ? `<ul class="setup-combo-items bg-mix-pick-list">${list.map((one) => `<li><button type="button"
          data-mix="pickPromo" data-promo="${escape(one.id)}"><b>${escape(one.name || one.id)}</b><small>${escape(promoWhen(one))}${(one.products || []).length ? ` · ${escape(one.products.join(', '))}` : ''}</small></button></li>`).join('')}</ul>`
      : `<p class="bg-mix-none">${escape(promos.message || '맞는 행사가 없습니다.')}</p>`}`;
  };

  const mixClose = (force) => {
    /* 적어 둔 것을 말없이 버리지 않는다 — 믹스는 한참 걸려 짜는 것이다 */
    if (!force && mixBox.dirty
      && !window.confirm('아직 미닉스에 안 보낸 것이 있습니다. 그냥 닫을까요?')) return undefined;
    mixBox = { open: false, rowId: '', promoId: '', product: '', promo: '',
      state: 'idle', message: '', plan: null, dirty: false, saving: false };
    return render();
  };

  const mixSave = async () => {
    if (!mixBox.plan || mixBox.saving) return undefined;
    mixBox = { ...mixBox, saving: true, message: '' };
    render();
    try {
      /* 열어 둔 사이 미닉스에서 누가 고쳤으면 말없이 덮지 않는다 — 두 화면이 한 믹스를 쓴다 */
      const now = await askSheet({ action: 'minixMixGet', promoId: mixBox.promoId });
      const there = JSON.stringify((now.mix || {})[mixBox.product] || null);
      if (mixBox.base !== undefined && there !== mixBox.base
        && !window.confirm('열어 둔 사이 미닉스 워크스페이스에서 이 믹스가 바뀌었습니다.\n\n'
          + '[확인] 지금 내용으로 덮어씁니다\n[취소] 저장하지 않습니다 (닫고 다시 열면 바뀐 내용이 보입니다)')) {
        mixBox = { ...mixBox, saving: false, message: '저장하지 않았습니다 — 미닉스에서 바뀐 내용이 있습니다. 닫고 다시 열어 주세요.' };
        return render();
      }
      await askSheet({ action: 'minixMixPut', promoId: mixBox.promoId,
        product: mixBox.product, plan: mixBox.plan });
      mixBox = { ...mixBox, saving: false, dirty: false, base: JSON.stringify(mixBox.plan),
        message: `미닉스에 넣었습니다 — ${mixBox.promo || mixBox.promoId} · ${mixBox.product}` };
      /* 줄 표의 믹스 칸이 합계를 보여 주므로 그 값도 지금 것으로 맞춘다 */
      mixSums[`${mixBox.promoId}\u0000${mixBox.product}`] = mixGrand(mixBox.plan);
      if (mixBox.tieProduct) mixSums[`${mixBox.promoId}\u0000${mixBox.tieProduct}`] = mixGrand(mixBox.plan);
    } catch (error) {
      mixBox = { ...mixBox, saving: false, message: `못 보냈습니다 — ${error.message}` };
    }
    return render();
  };

  /* 줄 표의 믹스 칸에 적을 합계. 행사×SKU 마다 하나다.
     화면을 다시 그려도 남지만 새로고침하면 사라진다 — 미닉스가 원본이라 담아 두지 않는다. */
  let mixSums = {};
  const mixSumOf = (row) => {
    const tie = mixTie(row);
    if (!tie) return undefined;
    return mixSums[`${tie.id}\u0000${tie.product}`];
  };

  /* 적는 대로 셈한 칸만 고쳐 끼운다.
     표를 통째로 다시 그리면 적던 자리(커서)를 잃는다 — 믹스는 칸이 스무 개라
     한 번 튀면 어디를 적고 있었는지 찾기 어렵다. 그래서 input 은 그대로 두고
     data-calc 가 붙은 칸의 글자만 바꾼다. */
  const mixRefresh = () => {
    const box = document.querySelector('.bg-mix-body');
    if (!box || !mixBox.plan) return;
    const plans = mixBox.plan;
    const grand = mixGrand(plans);
    MIXP.forEach(({ k }) => {
      const phase = plans.phases[k];
      const total = mixBudget(phase);
      const days = mixDays(phase);
      (phase.rows || []).forEach((row, at) => {
        const got = mixCalc(row, phase.salePrice, k);
        const money = Number(row.totalBudget) || 0;
        const put = (name, text) => {
          const cell = box.querySelector(`[data-calc="${name}"][data-p="${k}"][data-at="${at}"]`);
          if (cell) cell.textContent = text;
        };
        put('share', mxP(total > 0 ? (money / total) * 100 : 0, 0));
        put('daily', days ? mxW(money / days) : '—');
        put('imp', mxN(got.imp));
        put('clicks', mxN(got.clicks));
        put('conv', mxN(got.conv));
        put('rev', mxW(got.rev));
        put('roas', mxP(got.roas * 100, 0));
        if (k === 'preAlarm') {
          put('cpa', mxW(got.cpa));
          put('want', mxN(got.want));
          put('cps2', mxW(got.cps2));
        } else {
          put('cps', mxW(got.cps));
          put('cpm', mxW(got.cpm));
          put('aov', mxW(got.aov));
        }
      });
      const foot = box.querySelector(`[data-total="${k}"]`);
      if (foot) foot.textContent = mxW(total);
      const footShare = box.querySelector(`[data-totalshare="${k}"]`);
      if (footShare) footShare.textContent = mxP(grand > 0 ? (total / grand) * 100 : 0, 0);
    });
    const all = box.querySelector('[data-grand]');
    if (all) all.textContent = mxW(grand);
  };

  /* 줄 표의 믹스 칸. 짝이 없으면 열 수 없다고 **까닭까지** 적어 둔다 —
     그냥 흐릿한 단추만 두면 왜 안 눌리는지 알 길이 없다. */
  const mixCell = (row) => {
    const tie = mixTie(row);
    if (!tie) {
      return `<button type="button" class="bg-mix-btn is-untied" data-bg="mix" data-row="${escape(row.id)}"
        title="미닉스 행사를 골라 넣고 믹스를 짭니다"><i data-lucide="pencil"></i>믹스짜기</button>`;
    }
    const sum = mixSumOf(row);
    return `<button type="button" class="bg-mix-btn" data-bg="mix" data-row="${escape(row.id)}"
      title="미닉스 매체믹스를 엽니다 — ${escape(tie.name || tie.id)} · ${escape(tie.product)}">
      <i data-lucide="pencil"></i>${sum ? won(sum) : '믹스짜기'}</button>`;
  };

  const mixPhaseTable = (key, label) => {
    const phase = mixBox.plan.phases[key];
    const rows = phase.rows || [];
    const alarm = key === 'preAlarm';
    const total = mixBudget(phase);
    const grand = mixGrand(mixBox.plan);
    const days = mixDays(phase);
    const heads = alarm
      ? ['노출', '클릭', 'CTR', '알림신청', '신청률', '매출액', 'CPC', 'CPA', '예상전환수', 'CVR', 'CPS', 'ROAS']
      : ['노출', '클릭', 'CTR', '전환수', 'CVR', '매출액', 'CPC', 'CPS', 'CPM', 'AOV', 'ROAS'];

    const money = (value, field, at) => `<input type="text" inputmode="numeric" class="bg-mix-num"
      data-mix="cell" data-p="${key}" data-at="${at}" data-f="${field}"
      value="${value ? commaNum(Math.round(value)) : ''}" placeholder="0">`;
    const pct = (value, field, at) => `<span class="bg-mix-pct"><input type="number" step="any" min="0"
      data-mix="cell" data-p="${key}" data-at="${at}" data-f="${field}"
      value="${escape(value || '')}"><b>%</b></span>`;
    const text = (value, field, at) => `<input type="text" data-mix="cell"
      data-p="${key}" data-at="${at}" data-f="${field}" value="${escape(value || '')}">`;
    const calc = (name, at, value) => `<td class="perf-num"
      data-calc="${name}" data-p="${key}" data-at="${at}">${value}</td>`;

    const body = rows.map((row, at) => {
      const got = mixCalc(row, phase.salePrice, key);
      const spent = Number(row.totalBudget) || 0;
      const cells = alarm
        ? [['imp', mxN(got.imp)], ['clicks', mxN(got.clicks)], ['ctr', pct(row.ctr, 'ctr', at)],
          ['conv', mxN(got.conv)], ['cvr', pct(row.cvr, 'cvr', at)], ['rev', mxW(got.rev)],
          ['cpc', money(row.cpc, 'cpc', at)], ['cpa', mxW(got.cpa)], ['want', mxN(got.want)],
          ['cvr2', pct(row.cvr2, 'cvr2', at)], ['cps2', mxW(got.cps2)], ['roas', mxP(got.roas * 100, 0)]]
        : [['imp', mxN(got.imp)], ['clicks', mxN(got.clicks)], ['ctr', pct(row.ctr, 'ctr', at)],
          ['conv', mxN(got.conv)], ['cvr', pct(row.cvr, 'cvr', at)], ['rev', mxW(got.rev)],
          ['cpc', money(row.cpc, 'cpc', at)], ['cps', mxW(got.cps)], ['cpm', mxW(got.cpm)],
          ['aov', mxW(got.aov)], ['roas', mxP(got.roas * 100, 0)]];
      return `<tr>
        <td class="bg-mix-media"><select data-mix="cell" data-p="${key}" data-at="${at}" data-f="media">
          <option value="">매체</option>
          ${MIX_MEDIAS.concat(MIX_MEDIAS.indexOf(row.media) < 0 && row.media ? [row.media] : [])
    .map((one) => `<option${one === row.media ? ' selected' : ''}>${escape(one)}</option>`).join('')}
        </select></td>
        <td>${text(row.landing, 'landing', at)}</td>
        <td>${text(row.purpose, 'purpose', at)}</td>
        ${calc('share', at, mxP(total > 0 ? (spent / total) * 100 : 0, 0))}
        <td class="perf-num">${money(row.totalBudget, 'totalBudget', at)}</td>
        ${calc('daily', at, days ? mxW(spent / days) : '—')}
        ${cells.map(([name, value]) => (/^<(input|span)/.test(value)
    ? `<td class="perf-num">${value}</td>`
    : calc(name, at, value))).join('')}
        <td class="bg-mix-kill"><button type="button" data-mix="drop" data-p="${key}" data-at="${at}"
          title="이 줄을 지웁니다"><i data-lucide="x"></i></button></td>
      </tr>`;
    }).join('');

    return `<div class="bg-mix-phase">
      <div class="bg-mix-phase-head">
        <b>${escape(label)}</b>
        <label>판매가<input type="text" inputmode="numeric" class="bg-mix-num" data-mix="price"
          data-p="${key}" value="${phase.salePrice ? commaNum(phase.salePrice) : ''}" placeholder="0"></label>
        <label>기간<input type="date" data-mix="phaseDate" data-p="${key}" data-f="startDate"
          value="${escape(phase.startDate || '')}"><i>~</i><input type="date" data-mix="phaseDate"
          data-p="${key}" data-f="endDate" value="${escape(phase.endDate || '')}"></label>
        <button type="button" class="tool-add" data-mix="add" data-p="${key}">
          <i data-lucide="plus"></i>매체 줄 추가</button>
      </div>
      ${rows.length ? `<div class="tool-table-wrap"><table class="tool-table bg-mix-table">
        <thead><tr>
          <th>매체</th><th>랜딩</th><th>목적</th>
          <th class="perf-num">비중</th><th class="perf-num">Total Budget</th><th class="perf-num">Daily Budget</th>
          ${heads.map((one) => `<th class="perf-num">${escape(one)}</th>`).join('')}<th></th>
        </tr></thead>
        <tbody>${body}
          <tr class="bg-mix-total"><td colspan="3"><b>광고 Total</b></td>
            <td class="perf-num" data-totalshare="${key}">${mxP(grand > 0 ? (total / grand) * 100 : 0, 0)}</td>
            <td class="perf-num"><b data-total="${key}">${mxW(total)}</b></td>
            <td class="perf-num">${days ? mxW(total / days) : '—'}</td>
            <td class="perf-num" colspan="${heads.length + 1}"></td></tr>
        </tbody></table></div>`
    : '<p class="bg-mix-none">아직 매체가 없습니다. [매체 줄 추가] 를 누르세요.</p>'}
    </div>`;
  };

  const mixPanel = () => {
    if (!mixBox.open) return '';
    const inner = mixBox.state === 'pick' ? mixPickInner()
      : mixBox.state === 'loading'
      ? '<p class="bg-mix-none">미닉스에서 믹스를 읽는 중…</p>'
      : mixBox.state === 'error'
        ? `<p class="bg-mix-warn">${escape(mixBox.message)}</p>`
        : `${MIXP.map(({ k, label }) => mixPhaseTable(k, label)).join('')}
          <p class="bg-mix-sum">네 단계 합계 <b data-grand>${mxW(mixGrand(mixBox.plan))}</b></p>`;
    return `<div class="tool-modal-backdrop" data-mix="close"></div>
      <div class="bg-mix-panel">
        <div class="bg-mix-head">
          <h3>믹스짜기<small>${escape(mixBox.promo || mixBox.promoId)} · ${escape(mixBox.product)}</small></h3>
          <button type="button" class="bg-mix-x" data-mix="close" title="닫기"><i data-lucide="x"></i></button>
        </div>
        <p class="bg-mix-note">미닉스 워크스페이스의 <b>행사별 결과 → 매체믹스</b> 와 같은 자리입니다.
          여기서 적으면 거기에도, 거기서 적으면 여기에도 보입니다.</p>
        <div class="bg-mix-body">${inner}</div>
        ${mixBox.state === 'done' ? `<div class="bg-mix-foot">
          ${mixBox.message ? `<span class="bg-mix-said">${escape(mixBox.message)}</span>` : ''}
          ${mixBox.dirty ? '<span class="bg-mix-dirty">아직 안 보낸 것이 있습니다</span>' : ''}
          <button type="button" class="tool-add" data-mix="save"${mixBox.saving ? ' disabled' : ''}>
            <i data-lucide="upload"></i>${mixBox.saving ? '보내는 중…' : '미닉스에 저장'}</button>
        </div>` : ''}
      </div>`;
  };

  const eventRow = (row) => {
    const cost = rowShown(row);
    const id = escape(row.id);
    const span = row.since || row.until
      ? `${escape(row.since || '')} ~ ${escape(row.until || '')}` : dash;
    // 보기일 때는 값만, 고치는 중일 때만 칸을 연다
    const paid = Number(row.used) || 0;
    if (!editing) {
      return `<tr>
        <td>${escape(row.group || '') || dash}</td>
        <td>${escape(row.kind || '') || dash}</td>
        <td class="perf-name"><span>${escape(row.channel || '') || dash}</span></td>
        <td class="bg-event">${escape(row.event || '') || dash}${promoTieMark(row)}</td>
        <td class="bg-live">${escape(row.live || '') || dash}</td>
        <td class="bg-span">${span}</td>
        <td class="perf-num">${row.goal ? num(row.goal) : dash}</td>
        <td class="perf-num">${row.cps ? won(row.cps) : dash}</td>
        <td class="bg-kinds">${mediaOf(row).length
    ? mediaOf(row).map((one) => `<span class="bg-kind is-on">${escape(one)}</span>`).join('')
    : dash}</td>
        ${hasBrand(row.sku) ? `<td class="perf-num bg-aside">${row.brand ? won(row.brand) : dash}</td>` : ''}
        <td class="perf-num bg-cost"><span${rowManual(row) ? ' class="is-manual" title="수기로 적은 금액입니다"' : ''}>${cost ? won(cost) : dash}</span></td>
        <td class="perf-num bg-mix-cell">${mixCell(row)}</td>
        <td class="perf-num bg-used">${paid ? won(paid) : dash}</td>
      </tr>`;
    }
    return `<tr data-line="${id}">
      <td class="bg-grip"><span draggable="true" data-bg="grip" data-row="${id}"
        title="끌어서 차례를 바꿉니다"><i data-lucide="grip-vertical"></i></span></td>
      <td><input list="${GROUP_LIST}" class="bg-group" data-bg="group" data-row="${id}"
        value="${escape(row.group || '')}" placeholder="고르거나 직접"></td>
      <td><select data-bg="kind" data-row="${id}">${PARTS.map((one) =>
    `<option${one === row.kind ? ' selected' : ''}>${escape(one)}</option>`).join('')}</select></td>
      <td><input list="${CHANNEL_LIST}" class="bg-channel" data-bg="channel" data-row="${id}"
        value="${escape(row.channel || '')}" placeholder="고르거나 직접"></td>
      <td class="bg-event-cell"><span class="setup-combo bg-promo-combo">
        <span class="setup-combo-row">
          <input list="${EVENT_LIST}" class="bg-event" data-bg="event" data-row="${id}"
            value="${escape(row.event || '')}" placeholder="고르거나 직접">
          <button type="button" class="setup-combo-toggle${promos.open === row.id ? ' is-open' : ''}"
            data-bg="promoPick" data-row="${id}" title="미닉스 행사 고르기"><i data-lucide="chevron-${promos.open === row.id ? 'up' : 'down'}"></i></button>
        </span>
        ${promos.open === row.id ? `<div class="setup-combo-list">${promoInner(row)}</div>` : ''}
      </span></td>
      <td class="bg-live"><input type="date" data-bg="live" data-row="${id}" value="${escape(row.live || '')}"></td>
      <td class="bg-span"><input type="date" data-bg="since" data-row="${id}" value="${escape(row.since || '')}"><i>~</i><input type="date" data-bg="until" data-row="${id}" value="${escape(row.until || '')}"></td>
      <td class="perf-num"><input type="text" class="bg-num" data-bg="goal" data-row="${id}" value="${escape(row.goal ? commaNum(row.goal) : '')}" placeholder="0"></td>
      <td class="perf-num"><input type="text" class="bg-num" data-bg="cps" data-row="${id}" value="${escape(row.cps ? commaNum(row.cps) : '')}" placeholder="0"></td>
      <td class="bg-kinds">${AD_KINDS.map((one) => `<button type="button"
        class="bg-kind${mediaOf(row).indexOf(one) >= 0 ? ' is-on' : ''}"
        data-bg="media" data-row="${id}" data-media="${escape(one)}">${escape(one)}</button>`).join('')}</td>
      ${hasBrand(row.sku) ? `<td class="perf-num"><input type="text" class="bg-num bg-aside" data-bg="brand" data-row="${id}" value="${escape(row.brand ? commaNum(row.brand) : '')}" placeholder="0"></td>` : ''}
      <td class="perf-num bg-cost"><input type="text" class="bg-num${rowManual(row) ? ' is-manual' : ''}"
        data-bg="cost" data-row="${id}" value="${escape(row.cost ? commaNum(row.cost) : '')}"
        placeholder="${escape(cost ? commaNum(cost) : '자동')}"
        title="비우면 목표수량 × 목표 CPS 로 셉니다"></td>
      <td class="perf-num bg-mix-cell">${mixCell(row)}</td>
      <td class="perf-num bg-used-cell"><input type="text" class="bg-num bg-used" data-bg="used" data-row="${id}"
        value="${escape(paid ? commaNum(paid) : '')}" placeholder="0"
        title="실제로 나간 돈"><label class="bg-used-file"
        title="이 줄의 전매체 파일을 붙이면 그 광고비로 실사용비를 채웁니다 (브랜드검색은 뺍니다)">
        <i data-lucide="paperclip"></i>
        <input type="file" accept=".json,application/json" multiple hidden
          data-bg="crossOne" data-row="${id}"${crossBusy ? ' disabled' : ''}></label></td>
      <td class="bg-kill"><button type="button" data-bg="drop" data-row="${id}" title="이 줄을 지웁니다"><i data-lucide="x"></i></button></td>
    </tr>`;
  };

  const skuPanel = (sku, at) => {
    const sum = skuSum(sku.name);
    const used = skuUsed(sku.name);
    const all = budgetAll();
    const share = all > 0 ? sum.budget / all : 0;
    const spare = sum.budget - sum.planned;   // 예산에서 아직 안 짠 돈
    const rows = rowsOf(sku.name);
    const name = escape(sku.name);
    const wide = (hasBrand(sku.name) ? 13 : 12) + (editing ? 2 : 0);   // 믹스짜기 칸이 하나 더 있다
    return `<div class="tool-card bg-sku" data-sku="${name}">
      <div class="bg-sku-head">
        <span class="bg-sku-name">${name}</span>
        <small class="bg-sku-cat">${escape(catOf(sku))}</small>
        ${editing && plan.skus.length > 1 ? `<span class="bg-sku-move">
          <button type="button" data-bg="skuUp" data-sku="${name}"${at === 0 ? ' disabled' : ''}
            title="위로 올립니다"><i data-lucide="chevron-up"></i></button>
          <button type="button" data-bg="skuDown" data-sku="${name}"${at === plan.skus.length - 1 ? ' disabled' : ''}
            title="아래로 내립니다"><i data-lucide="chevron-down"></i></button>
        </span>` : ''}
        ${editing ? `<label class="bg-sku-budget">예산
          <input type="text" inputmode="numeric" data-bg="skuBudget" data-sku="${name}"
            value="${escape(sum.budget ? commaNum(sum.budget) : '')}"
            placeholder="0 · =35000*1200"></label>` : ''}
        ${editing ? `<button type="button" class="bg-drop-sku" data-bg="dropSku" data-sku="${name}"
          title="이 SKU 를 이 달에서 뺍니다">SKU 빼기</button>` : ''}
      </div>
      <div class="bg-stats">
        ${statBox('총 갯수', `${num(sum.rows)}건`, '프로모션 줄 수')}
        ${statBox('완료갯수', `${num(sum.done)}건`,
    sum.rows ? `실사용비를 적은 줄 · ${pct(sum.done, sum.rows)}` : '아직 없습니다')}
        ${statBox('믹스예산', eok(sum.shown), sum.shown
    ? `프로모션 광고비 합 · 브검 ${withBrand ? '포함' : '미포함'}` : '프로모션 줄이 없습니다',
    sum.budget && sum.shown > sum.budget ? 'is-over' : '')}
        ${statBox('실사용예산', sum.used ? eok(sum.used) : '—',
    sum.used ? won(sum.used) : '아직 안 적었습니다')}
        ${statBox('차액', sum.shown || sum.used ? eok(sum.shown - sum.used) : '—',
    '믹스예산 − 실사용예산', sum.shown - sum.used < 0 ? 'is-over' : '')}
      </div>
      <span class="bg-weight"><i style="width:${Math.min(100, share * 100).toFixed(1)}%"></i></span>
      <p class="bg-line">예산 <b>${eok(sum.budget)}</b>${sum.budget
    ? ` · 예산 대비 잔여 <b>${eok(sum.budget - used)}</b> (${pct(used, sum.budget)} 사용)` : ' — 아직 안 적었습니다'}
    · 총 목표수량 <b>${sum.goal ? `${num(sum.goal)}대` : '—'}</b>
    · 평균 CPS <b>${sum.cps ? won(sum.cps) : '—'}</b></p>
      <div class="tool-table-wrap"><table class="tool-table bg-table">
        <thead><tr>
          ${editing ? '<th class="bg-grip"></th>' : ''}
          <th>구분</th><th>파트</th><th>판매채널</th><th>행사명</th><th>라이브일정</th><th>광고기간</th>
          <th class="perf-num">목표수량</th><th class="perf-num">목표 CPS</th><th>진행광고매체</th>
          ${hasBrand(sku.name) ? `<th class="perf-num">브검비<small>${withBrand ? '얹어 보는 중' : '합계 밖'}</small></th>` : ''}
          <th class="perf-num">광고비<small>${editing ? '비우면 CPS×목표수량' : 'CPS×목표수량'}</small></th>
          <th class="perf-num">믹스짜기<small>미닉스 매체믹스</small></th>
          <th class="perf-num">실사용비</th>${editing ? '<th></th>' : ''}
        </tr></thead>
        <tbody>${rows.length ? rows.map(eventRow).join('')
    : `<tr><td colspan="${wide}" class="bg-none">${editing
      ? '아직 프로모션이 없습니다. 아래에서 줄을 더해 주세요.' : '적어 둔 프로모션이 없습니다.'}</td></tr>`}</tbody>
      </table></div>
      ${editing ? `<div class="bg-row-tools">
        <button type="button" class="tool-add bg-add" data-bg="add" data-sku="${name}">
          <i data-lucide="plus"></i>프로모션 줄 추가</button>
        ${rows.length > 1 ? `<button type="button" class="tool-copy-all" data-bg="sortRows" data-sku="${name}">
          <i data-lucide="arrow-down-up"></i>광고기간 날짜순</button>
        <small>손잡이(⠿)를 끌면 차례를 손으로 바꿀 수 있습니다.</small>` : ''}
      </div>` : ''}
    </div>`;
  };

  // 카테고리로 가르지 않는다 — 넣어 둔 SKU 를 한 판에 다 편다 (더 플렌더와 더 시프트가
  // 나란히 보여야 어디에 얼마를 실었는지 한눈에 견줄 수 있다). 카테고리 합은 ③ 에서 본다.
  // 넣는 고르개만 카테고리로 묶어 둔다 (목록이 길어져도 찾기 쉽게).
  const events = () => {
    const left = SKU_TREE
      .map(([name, list]) => [name, list.filter((one) => !skuOf(one))])
      .filter(([, list]) => list.length);
    const many = left.reduce((sum, [, list]) => sum + list.length, 0);
    return `<div class="tool-card bg-pick">
      <div class="bg-pick-add">
        <label class="bg-check" title="켜면 이 표에만 브검비를 얹어 봅니다. 어떤 합계에도 안 들어갑니다.">
          <input type="checkbox" data-bg="withBrand"${withBrand ? ' checked' : ''}>브검비 얹어 보기</label>
        <small class="bg-both-note">브랜드검색비는 <b>고정비에 이미 들어 있어</b> 어떤 합계에도 안 더합니다.
          ${withBrand ? '지금은 참고로 <b>얹어</b> 보고 있습니다.' : '켜면 이 표에만 참고로 얹어 보입니다.'}</small>
        ${editing ? `<label class="bg-cat"><b>상세 SKU</b>
          <select data-bg="addSku"${many ? '' : ' disabled'}>
            <option value="" selected>${many ? '넣을 SKU 를 고르세요' : '고를 SKU 를 다 넣었습니다'}</option>
            ${left.map(([name, list]) => `<optgroup label="${escape(name)}">${list
    .map((one) => `<option>${escape(one)}</option>`).join('')}</optgroup>`).join('')}
          </select></label>
        <small>여기서 고른 SKU 만 이 달 예산에 들어갑니다. 카테고리와 상관없이 한 판에 폅니다.
          보이는 차례는 판 이름 옆의 <b>∧ ∨</b> 로 바꿉니다.</small>`
    : `<small>넣어 둔 SKU 를 카테고리 구분 없이 한 판에 폅니다. 값을 고치려면 위 <b>수정하기</b> 를 누르시면 됩니다.</small>`}
      </div>
    </div>
    ${editing ? channelDatalist() + groupDatalist() + eventDatalist() : ''}
    ${plan.skus.length ? plan.skus.map(skuPanel).join('')
    : `<div class="tool-card page-todo"><h3>SKU 를 먼저 넣으세요</h3>
      <ul><li>${editing ? '위 <b>상세 SKU</b> 에서 이 달에 돌릴 상품을 고르면 그 SKU 의 프로모션 표가 열립니다.'
    : '위 <b>수정하기</b> 를 누르고 <b>상세 SKU</b> 에서 상품을 고르면 표가 열립니다.'}</li></ul></div>`}`;
  };

  /* 고정비 표. 한 줄이 항목 하나다.
       사용예정 · 실사용비만 적고 잔여비 · 사용(%) · 잔여(%) 는 그 자리에서 센다. */
  const fixedLine = (row) => {
    const want = Number(row.plan) || 0;
    const paid = Number(row.used) || 0;
    const spare = want - paid;
    const id = escape(row.id);
    const pick = (key, list, value, empty) => `<select data-bg="${key}" data-row="${id}">
      <option value=""${value ? '' : ' selected'}>${escape(empty)}</option>
      ${list.map((one) => `<option${one === value ? ' selected' : ''}>${escape(one)}</option>`).join('')}
    </select>`;
    // 카테고리를 고르면 그 안의 SKU 만 고르게 한다 (안 골랐으면 전부)
    const skus = row.category
      ? (SKU_TREE.find(([name]) => name === row.category) || ['', []])[1]
      : SKU_TREE.reduce((all, [, list]) => all.concat(list), []);

    if (!editing) {
      return `<tr>
        <td>${escape(row.category || '') || '<span class="tool-blank">공통</span>'}</td>
        <td>${escape(row.sku || '') || '<span class="tool-blank">공통</span>'}</td>
        <td class="perf-name"><span>${escape(row.item || '') || dash}</span></td>
        <td class="perf-num">${want ? won(want) : dash}</td>
        <td class="perf-num">${paid ? won(paid) : dash}</td>
        <td class="perf-num${spare < 0 ? ' is-minus' : ''}">${want ? won(spare) : dash}</td>
        <td class="perf-num">${pct(paid, want)}</td>
        <td class="perf-num">${want ? pct(spare, want) : '—'}</td>
      </tr>`;
    }
    return `<tr data-line="${id}">
      <td class="bg-grip"><span draggable="true" data-bg="grip" data-row="${id}"
        title="끌어서 차례를 바꿉니다"><i data-lucide="grip-vertical"></i></span></td>
      <td>${pick('fixedCat', CATEGORIES, row.category, '공통')}</td>
      <td>${pick('fixedSku', skus, row.sku, '공통')}</td>
      <td><input type="text" class="bg-item" data-bg="fixedItem" data-row="${id}"
        list="bg-fixed-items" value="${escape(row.item || '')}" placeholder="고르거나 적기"></td>
      <td class="perf-num"><input type="text" class="bg-num" data-bg="fixedPlan" data-row="${id}"
        value="${escape(want ? commaNum(want) : '')}" placeholder="0"></td>
      <td class="perf-num"><input type="text" class="bg-num" data-bg="fixedUsed" data-row="${id}"
        value="${escape(paid ? commaNum(paid) : '')}" placeholder="0"></td>
      <td class="perf-num${spare < 0 ? ' is-minus' : ''}">${want ? won(spare) : dash}</td>
      <td class="perf-num">${pct(paid, want)}</td>
      <td class="perf-num">${want ? pct(spare, want) : '—'}</td>
      <td class="bg-kill"><button type="button" data-bg="fixedDrop" data-row="${id}"
        title="이 줄을 지웁니다"><i data-lucide="x"></i></button></td>
    </tr>`;
  };

  /* 실사용비를 언제 받았는지. 숫자만 있으면 '이게 오늘 것인가' 를 알 수 없다.
     특히 애드부스트는 GFA 라 실시간이 아니다 — PC 에서 스크래퍼를 돌려야 성과 시트에 쌓인다.
     그래서 **받은 시각** 과 **성과 시트에 마지막으로 쌓인 시각** 을 따로 적는다.
     둘이 많이 벌어져 있으면 스크래퍼를 안 돌린 것이다. */
  const clockText = (iso) => {
    const when = new Date(iso);
    return Number.isFinite(when.getTime()) ? when.toLocaleString('ko-KR') : '';
  };
  const fixedStamp = () => {
    const mark = plan.fixedAt;
    const got = mark && clockText(mark.at);
    if (!got) return '';
    const gfa = mark.gfa ? clockText(mark.gfa) : '';
    return ` · 네이버에서 받음 <b>${escape(got)}</b>${gfa
      ? ` · 애드부스트 성과 시트 최종 적재 <b>${escape(gfa)}</b>` : ''}`;
  };

  const fixedCard = () => {
    const rows = fixedRows();
    const sum = fixedSum();
    const spare = sum.plan - sum.used;
    const wide = editing ? 10 : 8;   // 고칠 때는 손잡이 · 지우기 두 칸이 더 붙는다
    return `<div class="tool-list-head bg-title"><h3>고정비
      <small>프로모션과 상관없이 달마다 나가는 돈입니다${fixedStamp()}</small></h3></div>
    <div class="tool-card">
      <div class="bg-stats">
        ${statBox('사용예정', eok(sum.plan), sum.plan ? won(sum.plan) : (editing ? '적어 주세요' : '아직 없습니다'))}
        ${statBox('실사용비', eok(sum.used), sum.used ? won(sum.used) : '')}
        ${statBox('잔여비', sum.plan ? eok(spare) : '—', '사용예정 − 실사용비', spare < 0 ? 'is-over' : '')}
        ${statBox('사용(%)', pct(sum.used, sum.plan), '')}
        ${statBox('잔여(%)', sum.plan ? pct(spare, sum.plan) : '—', '')}
      </div>
      ${editing ? `<datalist id="bg-fixed-items">${fixedItemList()
    .map((one) => `<option value="${escape(one)}">`).join('')}</datalist>` : ''}
      <div class="tool-table-wrap"><table class="tool-table bg-table bg-fixed">
        <thead><tr>
          ${editing ? '<th class="bg-grip"></th>' : ''}
          <th>카테고리</th><th>상세 SKU</th><th>항목</th>
          <th class="perf-num">사용예정</th><th class="perf-num">실사용비</th>
          <th class="perf-num">잔여비</th><th class="perf-num">사용(%)</th><th class="perf-num">잔여(%)</th>
          ${editing ? '<th></th>' : ''}
        </tr></thead>
        <tbody>${rows.length ? rows.map(fixedLine).join('')
    : `<tr><td colspan="${wide}" class="bg-none">${editing
      ? '아직 적어 둔 고정비가 없습니다. 아래에서 줄을 더해 주세요.' : '적어 둔 고정비가 없습니다.'}</td></tr>`}</tbody>
      </table></div>
      ${editing ? `<div class="bg-row-tools">
        <button type="button" class="tool-add bg-add" data-bg="fixedAdd">
          <i data-lucide="plus"></i>고정비 줄 추가</button>
        ${rows.length > 1 ? '<small>손잡이(⠿)를 끌면 차례를 손으로 바꿀 수 있습니다.</small>' : ''}
      </div>` : ''}
    </div>`;
  };

  /* 이 달의 파워링크 · 쇼핑검색 · 애드부스트 광고비를 받아 고정비에 채운다.
     앞의 둘은 네이버 검색광고 API 에서, 애드부스트는 GFA 라 API 가 없어
     스크래퍼가 쌓아 둔 네이버성과 시트에서 온다 (서버가 한 번에 묶어 준다).
     브랜드검색은 정액(CPT) 이라 광고비가 늘 0 으로 와서 넣지 않는다 — 계약서 보고 손으로 적는다.
     한 번 물으면 몇 초면 끝난다 (매체를 전부 훑던 옛 길과 다르다). */
  const fixedPull = (push) => {
    const last = new Date(Number(month.slice(0, 4)), Number(month.slice(5, 7)), 0).getDate();
    fixedPulling = true;
    fixedNote = '';
    render();
    askSheet({ action: 'budgetFixedSpend', since: `${month}-01`, until: `${month}-${String(last).padStart(2, '0')}` })
      .then((body) => {
        if (!Array.isArray(plan.fixed)) plan.fixed = [];
        const missed = [];
        const found = {};      // '항목|카테고리|상세SKU' → 광고비
        (body.rows || []).forEach((row) => {
          const spot = spotOf(row.product);
          if (!spot) { missed.push(row.campaign); return; }
          const key = `${row.item}|${spot.category}|${spot.sku}`;
          // salesAmt 는 부가세 별도다 — 그대로 쓴다 (공급가 기준).
          // 매체별 성과도 공급가라 두 화면 숫자가 그대로 맞는다.
          found[key] = (found[key] || 0) + Math.round(row.spend);
        });
        plan.fixedAt = { at: new Date().toISOString(), gfa: body.gfaLoadedAt || '' };
        const keys = Object.keys(found);
        let made = 0;
        keys.forEach((key) => {
          const [item, category, sku] = key.split('|');
          let line = plan.fixed.find((one) => one.item === item
            && (one.category || '') === category && (one.sku || '') === sku);
          if (!line) {
            line = { id: uid(), category: category, sku: sku, item: item, plan: 0, used: 0 };
            plan.fixed.push(line);
            made += 1;
          }
          line.used = found[key];
        });
        fixedNote = keys.length
          ? `네이버에서 ${num(keys.length)}칸을 채웠습니다${made ? ` (줄 ${num(made)}개는 새로 만들었습니다)` : ''}.
             광고비는 <b>부가세를 뺀 공급가</b>입니다. 더 플렌더는 캠페인이 mini · MAX · PRO 로
             안 나뉘어 <b>상세 SKU 공통</b> 줄에 얹었습니다.`
          : '이 달에 쓴 파워링크 · 쇼핑검색 · 애드부스트 고정비가 없습니다.';
        // 판매채널 — 규칙에 걸린 줄의 실사용비를 채운다
        const chFilled = [];
        const chMany = [];
        const chNone = [];
        (body.channels || []).forEach((one) => {
          const mine = plan.rows.filter((row) =>
            String(row.channel || '').trim() === String(one.channel || '').trim());
          if (!mine.length) { if (one.spend) chNone.push(one.channel); return; }
          if (mine.length > 1) { chMany.push(`${one.channel} (${num(mine.length)}줄)`); return; }
          mine[0].used = one.spend;
          chFilled.push(`${one.channel} ${eok(one.spend)}`);
        });
        if (chFilled.length) {
          fixedNote += ` 판매채널로 ${escape(chFilled.join(' · '))} 을(를) 채웠습니다.`;
        }
        if (chMany.length) {
          fixedNote += ` <b>${escape(chMany.join(' · '))}</b> 는 같은 판매채널 줄이 여럿이라
            어느 줄 몫인지 알 수 없어 그대로 두었습니다 — 손으로 나눠 적어 주세요.`;
        }
        if (chNone.length) {
          fixedNote += ` ${escape(chNone.join(' · '))} 는 광고비가 있는데 그 판매채널을 쓴
            프로모션 줄이 없습니다.`;
        }
        (body.channelNotes || []).forEach((one) => {
          fixedNote += ` 매체를 못 읽었습니다 — ${escape(one)}`;
        });
        if (body.gfaNote) {
          fixedNote += ` 애드부스트는 못 받았습니다 — ${escape(body.gfaNote)}`;
        }
        if (missed.length) {
          fixedNote += ` 제품을 못 가린 캠페인 ${num(missed.length)}개는 빼 두었습니다 —
            ${escape(missed.slice(0, 3).join(', '))}${missed.length > 3 ? ' 외' : ''}.`;
        }
        fixedPulling = false;
        if (push) { pushSheet(); return; }     // 받은 김에 시트까지 올린다
        render();
        save();
      })
      .catch((reason) => {
        fixedPulling = false;
        fixedNote = `네이버에서 못 받았습니다 — ${escape(reason.message)}`;
        render();
      });
  };

  const monthList = () => {
    const list = months.slice();
    if (list.indexOf(month) < 0) list.push(month);
    if (list.indexOf(thisMonth) < 0) list.push(thisMonth);
    list.sort();
    return list;
  };

  /* 고르개에는 **늦은 달이 위로** 온다. 짜는 것은 늘 이번 달 · 다음 달이라,
     오름차순이면 쓸 달을 보려고 목록을 끝까지 내려야 했다.
     monthList() 자체는 오름차순으로 둔다 — '가장 늦은 달의 다음 달'(monthNext)이
     그 차례를 쓴다. 뒤집는 것은 그리는 자리뿐이다. */
  const monthPick = () => `<select data-bg="month">${monthList().slice().reverse()
    .map((one) => `<option${one === month ? ' selected' : ''}>${escape(one)}</option>`).join('')}</select>`;

  // 'YYYY-MM' 에 달을 더한다 (12월 다음은 이듬해 1월)
  const monthStep = (want, by) => {
    const year = Number(String(want).slice(0, 4));
    const at = Number(String(want).slice(5, 7)) - 1 + by;
    const when = new Date(year, at, 1);
    return `${when.getFullYear()}-${String(when.getMonth() + 1).padStart(2, '0')}`;
  };

  // 새 달 칸의 기본값 — 가장 늦은 달의 다음 달 (대개 그걸 짜려고 누른다)
  const monthNext = () => {
    const list = monthList();
    return monthStep(list[list.length - 1] || thisMonth, 1);
  };

  const monthAdd = () => `<span class="bg-newmonth">
    <input type="month" data-bg="newMonth" value="${escape(monthNext())}" title="새로 짤 달">
    <button type="button" class="tool-copy-all" data-bg="addMonth">
      <i data-lucide="calendar-plus"></i>달 추가</button>
  </span>`;

  // 저장 알림 한 줄. 이 줄만 따로 갈아 끼운다 — 자동 저장 때마다 화면을 다시 그리면
  // 지금 치고 있던 칸에서 커서가 튄다.
  const autoLine = () => {
    if (!auto) return '';
    const last = auto.last;
    const when = last && last.at ? clockText(last.at) : '';
    /* 다 올렸어도 **못 읽은 매체**가 있었으면 그 까닭을 여기에 적는다.
       한 매체가 넘어져도 나머지는 올라가므로 결과는 '성공' 이다 — 그래서 메타가
       며칠째 안 들어와도 이 줄에는 아무 표가 없었다 (Code.gs budgetDailyGaps_). */
    const done = !last ? ''
      : last.ok === false ? `지난번 실패 — ${escape(last.note || '')}`
        : `마지막 ${escape(when)}${last.how ? ` · ${escape(last.how)}` : ''}`
          + ` · 탭 ${num(last.tabs || 0)}개 · ${num(last.rows || 0)}줄`
          + (last.gaps ? ` · <b>못 읽은 매체 ${num(last.gaps)}곳</b> — ${escape(last.note || '')}` : '');
    if (auto.on) {
      return ` · 아침 <b>${escape(String(auto.hour || 11))}시</b>에 저절로 올라갑니다`
        + ` (${done || '아직 안 돌았습니다'})`;
    }
    // 표시는 꺼져 있어도 돈 적이 있으면 알려 준다 (손으로 트리거만 걸어 둔 경우)
    return done ? ` · ${done}` : '';
  };

  const noteLine = () => `<p class="perf-note bg-note${error ? ' bg-note-bad' : ''}">${error ? escape(error)
    : `${saved.at ? `마지막 저장 ${escape(new Date(saved.at).toLocaleString('ko-KR'))}${saved.by ? ` · ${escape(saved.by)}` : ''}`
      : '아직 저장한 적이 없습니다.'}${note ? ` · ${escape(note)}` : ''}${autoLine()}${fresh ? ''
      : ' · <b>이 브라우저에 담아 둔 판</b>을 먼저 보여 드리고 있습니다 — 시트 값이 오면 바뀝니다'}${editing
      ? ' · 고치는 중입니다. 손을 떼면 저절로 담기고, <b>저장하기</b> 를 누르면 보기로 돌아갑니다.' : ''}`}</p>`;

  const paintNote = () => {
    const at = budgetPlanView.querySelector('.bg-note');
    if (!at) return;
    const box = document.createElement('div');
    box.innerHTML = noteLine();
    at.replaceWith(box.firstElementChild);
  };

  const render = () => {
    if (status === 'loading') {
      budgetPlanView.innerHTML = `<div class="tool-head"><h2>월별 예산</h2></div>
        <div class="tool-card page-loading">${escape(month)} 예산을 읽는 중…</div>`;
      lucide.createIcons();
      return;
    }
    budgetPlanView.innerHTML = `<div class="tool-head">
        <h2>월별 예산</h2>
        <p>이 화면에서 <b>직접 짭니다</b>. 아래 <b>프로모션</b>에 적으면 카테고리 · 총 예산이 저절로 합쳐 올라갑니다.
          적은 값은 적재 시트의 <b>월별예산</b> 탭에 담겨 팀이 같이 봅니다.</p>
      </div>
      <div class="tool-card">
        <div class="perf-filter">
          <label class="bg-cat">달 ${monthPick()}</label>
          ${editing
    ? `<button type="button" class="tool-add" data-bg="save"><i data-lucide="save"></i>저장하기</button>`
    : `<button type="button" class="tool-add" data-bg="edit"${fresh ? '' : ' disabled'}>
        <i data-lucide="pencil"></i>${fresh ? '수정하기' : '시트에서 받는 중…'}</button>`}
          <button type="button" class="tool-copy-all" data-bg="sheetPull"
            title="매체에서 실사용비를 받아 채우고, 그대로 구글시트(월별예산 탭)에 올립니다"
            ${fixedPulling || pushing || !fresh ? ' disabled' : ''}>
            <i data-lucide="table"></i>${fixedPulling ? '매체에서 받는 중…'
    : pushing ? '구글시트에 올리는 중…' : '구글시트 받기'}</button>
          <label class="tool-copy-all bg-cross" title="전매체 검색에서 내려받은 파일을 붙이면
 판매채널마다 실사용비를 채웁니다 (브랜드검색은 뺍니다)">
            <i data-lucide="wand-2"></i>${crossBusy ? '채우는 중…' : '파일로 실사용비 채우기'}
            <input type="file" accept=".json,application/json" multiple data-bg="cross" hidden
              ${crossBusy || !fresh ? 'disabled' : ''}></label>
          <button type="button" class="tool-copy-all" data-bg="sheetOpen"><i data-lucide="external-link"></i>시트 열기</button>
          <button type="button" class="tool-copy-all" data-bg="reload"><i data-lucide="rotate-ccw"></i>다시 읽기</button>
          ${editing ? `<button type="button" class="tool-copy-all bg-drop-month" data-bg="dropMonth"
            title="이 달에 짜 둔 것을 통째로 지웁니다"><i data-lucide="trash-2"></i>이 달 지우기</button>` : ''}
          ${monthAdd()}
        </div>
        ${noteLine()}
        ${fixedNote ? `<p class="perf-note bg-pull-note">${fixedNote}</p>` : ''}
        ${crossNote ? `<p class="perf-note bg-pull-note">${crossNote}</p>` : ''}
      </div>
      ${heroCard()}
      ${summaryCard()}
      <div class="tool-list-head bg-title"><h3>카테고리별</h3></div>
      ${categoryCards()}
      ${fixedCard()}
      <div class="tool-list-head bg-title"><h3>프로모션</h3></div>
      ${events()}
      ${mixPanel()}
`;
    lucide.createIcons();
  };

  // 글자를 칠 때마다 화면을 통째로 다시 그리면 칸에서 커서가 튄다.
  // 그래서 숫자를 적을 때는 **계산해서 보여 주는 자리만** 고쳐 쓰고,
  // 줄 · SKU 가 늘거나 줄 때만 다시 그린다.
  const swap = (at, html) => {
    if (!at) return;
    const box = document.createElement('div');
    box.innerHTML = html;
    at.replaceWith(box.firstElementChild);
  };

  const repaint = () => {
    plan.skus.forEach((sku, at) => {
      const sum = skuSum(sku.name);
      rowsOf(sku.name).forEach((row) => {
        const cost = rowShown(row);
        // 광고비 칸은 이제 적을 수 있는 칸이다. 수기로 안 적은 줄에는 셈한 값을
        // **적어 넣지 않고 흐린 글씨(placeholder)로** 보여 준다 — 값을 넣어 버리면
        // 사람이 적은 것과 셈한 것을 가릴 수 없다.
        const costAt = budgetPlanView.querySelector(`[data-bg="cost"][data-row="${row.id}"]`);
        if (costAt && !rowManual(row)) costAt.placeholder = cost ? commaNum(cost) : '자동';
      });
      // SKU 카드 위의 합계 · 막대 · 잔여 줄 (입력 칸이 없는 자리라 통째로 바꿔도 된다)
      const panel = budgetPlanView.querySelector(`.bg-sku[data-sku="${CSS.escape(sku.name)}"]`);
      if (!panel) return;
      const box = document.createElement('div');
      box.innerHTML = skuPanel(sku, at);
      swap(panel.querySelector('.bg-stats'), box.querySelector('.bg-stats').outerHTML);
      swap(panel.querySelector('.bg-weight'), box.querySelector('.bg-weight').outerHTML);
      swap(panel.querySelector('.bg-line'), box.querySelector('.bg-line').outerHTML);
    });
    // 총 예산 카드는 통째로 갈지 않는다 — 그 안에 지금 치고 있는 칸이 있어 커서가 튄다.
    const box = document.createElement('div');
    box.innerHTML = heroCard();
    swap(budgetPlanView.querySelector('.bg-hero .bg-stats'), box.querySelector('.bg-stats').outerHTML);
    swap(budgetPlanView.querySelector('.bg-hero-line'), box.querySelector('.bg-hero-line').outerHTML);
    swap(budgetPlanView.querySelector('.bg-grid'), categoryCards());
    lucide.createIcons();
  };

  // ── 담기 · 읽기 ─────────────────────────────────────────────────
  let saveTimer = 0;
  const save = (now) => {
    window.clearTimeout(saveTimer);
    const run = () => askSheet({ action: 'budgetPut', month, total: budgetAll(), plan, by: '' })
      .then((body) => {
        saved = { at: body.savedAt, by: saved.by };
        note = '저장했습니다';
        error = '';
        keepBudget(month, { plan, updatedAt: saved.at, updatedBy: saved.by });
        // [저장하기] 로 부른 것이면 보기로 돌아간다 (칸과 단추가 닫힌다)
        if (now) { editing = false; render(); } else paintNote();
      })
      .catch((reason) => { error = `저장하지 못했습니다 — ${reason.message}`; paintNote(); });
    // 글자를 칠 때마다 보내지 않는다. 손을 뗀 뒤 잠깐 기다렸다 한 번만 보낸다.
    // (단추를 안 눌러도 잃지 않게 해 두는 안전망이다)
    if (now) return run();
    saveTimer = window.setTimeout(run, 1500);
    return undefined;
  };

  const pushSheet = () => {
    window.clearTimeout(saveTimer);
    pushing = true;
    render();
    return askSheet({ action: 'budgetPut', month, total: budgetAll(), plan, by: '' })
      .then((body) => {
        saved = { at: body.savedAt, by: saved.by };
        keepBudget(month, { plan, updatedAt: saved.at, updatedBy: saved.by });
        /* 두 곳에 담긴다 —
             적재 시트의 월별예산 탭   앱이 읽는 자리 (한 달이 한 줄, 내용은 JSON 한 칸)
             월별 예산 문서            사람이 읽는 거울 (탭 하나에 달을 쌓는다, 한 줄이 한 항목)
           거울이 안 그려져도 저장은 된 것이라 그 까닭만 덧붙인다. */
        if (body.tableUrl) tableUrl = body.tableUrl;
        // 옛 배포에는 tableMonths 가 없다. 그때는 줄 수만 적는다.
        note = body.tableRows
          ? `구글시트에 올렸습니다 — ${body.tableMonths
    ? `달 ${num(body.tableMonths)}개 · ` : ''}${num(body.tableRows)}줄이 쌓였습니다`
          : '적재 시트에 담았습니다';
        if (body.tableMade && body.tableMade.length) {
          note += ` (탭 ${body.tableMade.join(' · ')} 는 새로 만들었습니다)`;
        }
        if (body.tableNote) note += ` · 사람이 읽는 표는 못 그렸습니다 — ${body.tableNote}`;
        error = '';
      })
      .catch((reason) => { error = `구글시트에 못 올렸습니다 — ${reason.message}`; })
      .then(() => { pushing = false; render(); });
  };

  // 마지막으로 받은 판을 이 브라우저에 담아 둔다 (남에게는 안 보인다. 그림을 먼저 그리려는 것뿐이다)
  const keptKey = (want) => `minix-budget:${want}`;
  const readKept = (want) => {
    try {
      const raw = window.localStorage.getItem(keptKey(want));
      return raw ? JSON.parse(raw) : null;
    } catch (error) {
      return null;   // 담아 두기는 거들기다. 안 되면 그냥 기다린다.
    }
  };
  const keepBudget = (want, budget) => {
    try { window.localStorage.setItem(keptKey(want), JSON.stringify(budget)); } catch (error) { /* 거들기다 */ }
  };

  const useBudget = (budget) => {
    plan = budget.plan && Array.isArray(budget.plan.skus) ? budget.plan : { skus: [], rows: [] };
    if (!Array.isArray(plan.rows)) plan.rows = [];
    saved = { at: budget.updatedAt || '', by: budget.updatedBy || '' };
  };

  /* 달마다 링크가 따로 있다 — #budget/2026-11.
     예전에는 주소가 #budget 하나라, 11월을 보며 링크를 보내도 받는 사람은 가장 늦게 짠 달(12월)이 떴다.
     지금 보는 달을 늘 주소에 적어 두고, 링크로 들어오면 그 달을 지킨다 (가장 늦은 달로 옮겨 가지 않게). */
  const BUDGET_LINK = '#budget/';
  const budgetLinkRead = () => {
    if (!location.hash.startsWith(BUDGET_LINK)) return false;
    const want = decodeURIComponent(location.hash.slice(BUDGET_LINK.length)).slice(0, 7);
    if (!/^\d{4}-\d{2}$/.test(want)) return false;
    month = want;
    opening = false;
    return true;
  };
  const budgetLinkWrite = () => {
    if (budgetPlanView.hidden || !/^\d{4}-\d{2}$/.test(month)) return;
    const want = BUDGET_LINK + month;
    if (location.hash !== want) history.replaceState(null, '', want);
  };

  const load = () => {
    error = '';
    note = '';
    fresh = false;
    // 담아 둔 판이 있으면 먼저 그린다. 기다리는 동안 빈 화면을 보지 않게.
    const kept = readKept(month);
    if (kept) {
      useBudget(kept);
      status = 'ready';
    } else {
      status = 'loading';
    }
    render();
    budgetLinkWrite();

    const mine = month;
    askSheet({ action: 'budgetGet', month })
      .then((body) => {
        if (mine !== month) return;      // 그새 다른 달로 옮겼다
        months = body.months || [];
        /* 짜 둔 달 중 가장 늦은 것이 **가장 최근에 짠 것**이다. 화면을 처음 열 때
           다른 달이 떠 있으면 그리로 옮겨 간다 (남이 다음 달을 짜 두었을 때도 따라간다).
           **처음 열 때만** 옮긴다 — 안 그러면 고르개에서 지난달을 골라도 곧바로
           도로 튕겨 나와 지난달을 볼 수가 없다. */
        const newest = months.length ? months.slice().sort()[months.length - 1] : '';
        if (newest) keepLast(newest);
        if (opening) {
          opening = false;
          if (newest && newest !== month) { month = newest; load(); return; }
        }
        sheetUrl = body.url || '';
        tableUrl = body.tableUrl || tableUrl;
        auto = body.auto || null;
        useBudget(body.budget);
        keepBudget(body.month, body.budget);
        // 아직 아무것도 안 짠 달은 읽을 것이 없다. 바로 고치기로 연다.
        editing = !plan.skus.length && !fixedRows().length;
        fresh = true;
        status = 'ready';
        render();
      })
      .catch((reason) => {
        if (mine !== month) return;
        status = 'ready';
        error = reason.message;
        render();
      });
  };

  /* ── 전매체 파일로 실사용비 채우기 ──────────────────────────────
     전매체 검색에서 내려받은 파일을 붙이면 **판매채널마다 나간 돈**을 세어
     그 줄의 실사용비에 넣는다. 행사별 결과의 [실사용비 채우기] 와 같은 것이다 —
     규칙도 코드도 한 벌(perf* 들)을 같이 쓴다.

     **브랜드검색은 뺀다.** 정액(CPT) 이라 광고비가 계약 금액이고, 아래 고정비의
     '브랜드검색' 항목으로 이미 잡혀 있다 — 여기에 또 넣으면 같은 돈을 두 번 센다.

     **같은 판매채널 줄이 여럿이면 건드리지 않는다.** 어느 줄 몫인지 알 수 없어서다
     (서버의 아침 자동 올리기도 같은 규칙이다). 그런 채널은 이름을 적어 알려 준다. */
  let crossBusy = false;
  let crossNote = '';

  const crossRead = (picked) => picked.text().then((text) => {
    let found = null;
    try { found = JSON.parse(text); } catch (reason) { found = null; }
    if (!found || found.kind !== 'minix-cross-result') {
      throw new Error(`${picked.name} 은 전매체 검색에서 내려받은 파일이 아닙니다.`);
    }
    return { name: picked.name, body: found };
  });

  const crossFill = (picked) => {
    crossBusy = true;
    crossNote = '';
    error = '';
    render();

    const mine = month;
    Promise.all(picked.map(crossRead))
      .then((files) => {
        // 매출채널 표 · 제휴 규칙은 서버가 준다 (행사별 결과가 쓰는 그 표다)
        return askSheet({ action: 'budgetTrend' })
          .then((trend) => ({ files: files, sales: trend.sales || [], ads: trend.channelAds || [] }));
      })
      .then((got) => {
        const byCh = {};
        plan.rows.forEach((row) => {
          const ch = String(row.channel || '').trim();
          if (!ch) return;
          if (!byCh[ch]) byCh[ch] = [];
          byCh[ch].push(row);
        });
        const names = Object.keys(byCh);
        if (!names.length) throw new Error(`${month} 에 판매채널을 적어 둔 프로모션 줄이 없습니다.`);

        const found = perfCrossSpend(got.files, names, got.sales, got.ads);
        const ready = [];
        const many = [];
        names.forEach((ch) => {
          const one = found[ch];
          if (!one || !one.rows) return;              // 파일에서 이 채널을 못 찾았다
          if (byCh[ch].length > 1) { many.push(ch); return; }
          ready.push({ channel: ch, row: byCh[ch][0], spend: Math.round(one.spend),
            brand: Math.round(one.brand) });
        });
        if (!ready.length) {
          throw new Error(many.length
            ? `채울 줄이 없습니다 — ${many.join(' · ')} 은 같은 판매채널 줄이 여럿이라 건드리지 않았습니다.`
            : '붙인 파일에서 이 달 판매채널을 하나도 찾지 못했습니다.');
        }

        const total = ready.reduce((sum, one) => sum + one.spend, 0);
        const brand = ready.reduce((sum, one) => sum + one.brand, 0);
        const what = ready.map((one) => `${one.channel} ${won(one.spend)}`).join('\n');
        if (!window.confirm(`${ready.length}개 판매채널의 실사용비를 붙인 파일로 채웁니다.\n\n`
          + `${what}\n\n합계 ${won(total)}`
          + (brand ? `\n(브랜드검색 ${won(brand)} 은 뺐습니다 — 고정비에 이미 있습니다)` : '')
          + '\n\n채울까요?')) return null;

        ready.forEach((one) => { one.row.used = one.spend; });
        return { done: ready.length, total: total, brand: brand, many: many };
      })
      .then((got) => {
        crossBusy = false;
        if (!got || mine !== month) { render(); return; }
        crossNote = `실사용비를 <b>${num(got.done)}줄</b> 채웠습니다 (합계 ${won(got.total)}).`
          + (got.brand ? ` 브랜드검색 ${won(got.brand)} 은 뺐습니다 — 고정비에 이미 있습니다.` : '')
          + (got.many.length ? ` <b>${escape(got.many.join(' · '))}</b> 은 같은 판매채널 줄이 여럿이라 건드리지 않았습니다 — 손으로 나눠 적어 주세요.` : '');
        render();
        save(true);   // 곧바로 시트에 담는다
      })
      .catch((reason) => {
        crossBusy = false;
        error = `실사용비를 채우지 못했습니다 — ${reason.message}`;
        render();
      });
  };

  /* ── 줄 하나에 파일 붙이기 ──────────────────────────────────────
     맨 위의 [파일로 실사용비 채우기] 는 판매채널 이름으로 줄을 찾는다. 그래서 같은
     판매채널 줄이 둘 이상이면(더 플렌더MAX · mini 가 다 카카오) 어느 줄 몫인지 알 수 없어
     건드리지 않는다 — 정작 가장 손이 가는 줄이 늘 비어 있었다.

     줄에 직접 붙이면 그 셈이 필요 없다. 전매체 검색은 행사 하나씩 찾아 내려받으므로
     그 파일은 통째로 그 줄의 것이다 (행사별 결과가 줄에 파일을 붙이는 규칙과 같다).
     브랜드검색은 여기서도 뺀다 — 고정비의 '브랜드검색' 에 이미 들어 있다. */
  const crossOne = (rowId, picked) => {
    const row = plan.rows.find((one) => String(one.id) === String(rowId));
    if (!row) return;
    crossBusy = true;
    crossNote = '';
    error = '';
    render();

    const mine = month;
    Promise.all(picked.map(crossRead))
      .then((files) => {
        const got = perfCrossTotal(files);
        if (!got.rows) throw new Error('파일에 광고비가 든 줄이 없습니다.');
        const what = `${row.channel || '(판매채널 없음)'}${row.sku ? ` · ${row.sku}` : ''}`;
        if (!window.confirm(`"${what}" 의 실사용비를 ${won(got.spend)} 로 채웁니다.

`
          + `파일 ${picked.length}개 · 광고그룹 ${got.rows}줄`
          + (got.brand ? `
(브랜드검색 ${won(got.brand)} 은 뺐습니다 — 고정비에 이미 있습니다)` : '')
          + `

지금 적혀 있는 값(${row.used ? won(row.used) : '없음'})은 덮어씁니다. 채울까요?`)) return null;
        row.used = Math.round(got.spend);
        return { what: what, spend: row.used, brand: Math.round(got.brand), rows: got.rows };
      })
      .then((got) => {
        crossBusy = false;
        if (!got || mine !== month) { render(); return; }
        crossNote = `<b>${escape(got.what)}</b> 의 실사용비를 ${won(got.spend)} 로 채웠습니다 `
          + `(광고그룹 ${num(got.rows)}줄).`
          + (got.brand ? ` 브랜드검색 ${won(got.brand)} 은 뺐습니다 — 고정비에 이미 있습니다.` : '');
        render();
        save(true);   // 곧바로 시트에 담는다
      })
      .catch((reason) => {
        crossBusy = false;
        error = `실사용비를 채우지 못했습니다 — ${reason.message}`;
        render();
      });
  };

  // 이 달을 통째로 지운다. 시트에서 줄이 없어지므로 달 고르개에서도 사라진다.
  // 되돌릴 수 없어 무엇이 사라지는지 세어 보여 주고 묻는다.
  const dropMonth = () => {
    const many = plan.rows.length;
    const kinds = plan.skus.length;
    const sum = budgetAll();
    const fixed = fixedRows().length;
    const what = kinds || many || fixed || sum
      ? `SKU ${num(kinds)}개 · 프로모션 ${num(many)}줄` + (fixed ? ` · 고정비 ${num(fixed)}줄` : '')
        + (sum ? ` · 총 예산 ${eok(sum)}` : '')
      : '아직 아무것도 안 짠 달입니다';
    if (!window.confirm(`${month} 을 통째로 지웁니다.\n\n${what}\n\n되돌릴 수 없습니다. 지울까요?`)) return;
    window.clearTimeout(saveTimer);   // 지운 뒤에 자동 저장이 되살아나면 안 된다
    note = '';
    error = '';
    askSheet({ action: 'budgetDrop', month, by: '' })
      .then(() => {
        note = `${month} 을 지웠습니다`;
        load();
      })
      .catch((reason) => {
        // 시트 쪽이 아직 옛 판이면 이 요청을 모른다. 무엇을 해야 하는지 적어 준다.
        error = /모르는 요청/.test(reason.message)
          ? `지우지 못했습니다 — Apps Script 를 새 버전으로 다시 배포해 주세요 (${reason.message})`
          : `지우지 못했습니다 — ${reason.message}`;
        render();
      });
  };

  // ── 손놀림 ──────────────────────────────────────────────────────
  /* ── 믹스 창 다루기 ──────────────────────────────────────────── */
  budgetPlanView.addEventListener('click', (event) => {
    const hit = event.target.closest('[data-mix]');
    if (!hit) return;
    const what = hit.dataset.mix;
    if (what === 'close') { mixClose(false); return; }
    if (what === 'save') { mixSave(); return; }
    if (what === 'pickPromo') { mixPickPromo(hit.dataset.promo); return; }
    if (what === 'pickProduct') { mixTieTo(mixBox.chosen, hit.dataset.product); return; }
    if (what === 'pickBack') { mixBox = { ...mixBox, chosen: null }; render(); return; }
    if (what === 'pickAgain') { mixPickLoad(true); return; }
    if (!mixBox.plan) return;
    if (what === 'add') {
      mixBox.plan.phases[hit.dataset.p].rows.push(mixBlankRow());
      mixBox.dirty = true;
      render();
      return;
    }
    if (what === 'drop') {
      mixBox.plan.phases[hit.dataset.p].rows.splice(Number(hit.dataset.at), 1);
      mixBox.dirty = true;
      render();
    }
  });

  /* 적는 대로 셈만 고쳐 끼운다 — 입력칸은 손대지 않아 커서가 안 튄다 */
  const mixType = (field) => {
    if (!mixBox.plan) return;
    const phase = mixBox.plan.phases[field.dataset.p];
    if (!phase) return;
    const what = field.dataset.mix;
    if (what === 'price') {
      const value = numValue(field.value);
      if (value === null) return;
      phase.salePrice = value;
    } else if (what === 'phaseDate') {
      phase[field.dataset.f] = field.value;
    } else {
      const row = (phase.rows || [])[Number(field.dataset.at)];
      if (!row) return;
      const key = field.dataset.f;
      if (key === 'totalBudget' || key === 'cpc') {
        const value = numValue(field.value);
        if (value === null) return;       // 못 센 수식은 그대로 두고 빨간 칸을 남긴다
        row[key] = value;
      } else if (key === 'ctr' || key === 'cvr' || key === 'cvr2') {
        row[key] = Number(field.value) || 0;
      } else {
        row[key] = field.value;
      }
    }
    mixBox.dirty = true;
    mixRefresh();
  };
  budgetPlanView.addEventListener('input', (event) => {
    const field = event.target.closest('[data-mix]');
    if (field && field.dataset.mix === 'pickFind') {
      mixBox.find = field.value;
      const box = document.querySelector('.bg-mix-body');
      if (box) {
        box.innerHTML = mixPickInner();
        const again = box.querySelector('[data-mix="pickFind"]');
        if (again) { again.focus(); again.setSelectionRange(again.value.length, again.value.length); }
      }
      return;
    }
    if (field && field.dataset.mix !== 'close') mixType(field);
  });
  budgetPlanView.addEventListener('change', (event) => {
    const field = event.target.closest('[data-mix]');
    if (field && field.dataset.mix !== 'close') mixType(field);
  });
  // 돈 칸은 **빠져나갈 때 한 번만** 콤마를 붙인다 (적는 중에 고치면 커서가 튄다)
  budgetPlanView.addEventListener('focusout', (event) => {
    const field = event.target.closest('.bg-mix-num');
    if (!field) return;
    const value = numValue(field.value);
    if (value !== null) field.value = value ? commaNum(value) : '';
  });

  budgetPlanView.addEventListener('click', (event) => {
    const hit = event.target.closest('[data-bg]');
    if (!hit || hit.tagName === 'SELECT' || hit.tagName === 'INPUT') return;
    const what = hit.dataset.bg;
    if (what === 'mix') { mixOpen(hit.dataset.row); return; }
    if (what === 'promoPick') {
      if (promos.open === hit.dataset.row) { promos = { ...promos, open: '' }; render(); return; }
      loadPromos(hit.dataset.row, false);
      return;
    }
    if (what === 'promoAgain') { loadPromos(hit.dataset.row, true); return; }
    if (what === 'promoHit' || what === 'promoUntie') {
      const row = plan.rows.find((one) => one.id === hit.dataset.row);
      if (!row) return;
      if (what === 'promoUntie') { row.eventId = ''; }
      else {
        row.eventId = hit.dataset.promo;
        row.event = hit.dataset.promoname || row.event;
      }
      promos = { ...promos, open: '' };
      render();
      save();
      return;
    }
    // 고르개 바깥을 눌렀으면 닫는다
    if (promos.open && !event.target.closest('.bg-promo-combo')) {
      promos = { ...promos, open: '' };
      render();
      return;
    }
    if (what === 'edit') { editing = true; render(); return; }
    if (what === 'save') { save(true); return; }
    if (what === 'addMonth') {
      const box = budgetPlanView.querySelector('[data-bg="newMonth"]');
      const want = String((box && box.value) || '').slice(0, 7);
      if (!/^\d{4}-\d{2}$/.test(want)) { error = '달을 골라 주세요 (2026-10 처럼).'; paintNote(); return; }
      if (want === month) { error = `${want} 를 이미 보고 있습니다.`; paintNote(); return; }
      month = want;
      load();               // 시트에 없는 달이면 빈 판이 오고 고치기로 열린다
      return;
    }
    if (what === 'reload') { load(); return; }
    if (what === 'dropMonth') { dropMonth(); return; }
    if (what === 'sheetPull') {
      // 옛 판으로 올리면 남이 적은 것을 덮는다 — 시트에서 온 값일 때만 보낸다
      if (!fixedPulling && !pushing && fresh) fixedPull(true);
      return;
    }
    // 사람이 보는 것은 월별 예산 문서다. 그쪽을 먼저 연다.
    if (what === 'sheetOpen') { window.open(tableUrl || sheetUrl || SHEET_URL, '_blank', 'noopener'); return; }
    if (what === 'fixedAdd') {
      if (!Array.isArray(plan.fixed)) plan.fixed = [];
      plan.fixed.push({ id: uid(), category: '', sku: '', item: '', plan: 0, used: 0 });
      render();
      save();
      return;
    }
    if (what === 'fixedDrop') {
      plan.fixed = fixedRows().filter((one) => one.id !== hit.dataset.row);
      render();
      save();
      return;
    }
    if (what === 'sortRows') {
      sortRows(hit.dataset.sku);
      render();
      save();
      return;
    }
    if (what === 'media') {
      const row = plan.rows.find((one) => one.id === hit.dataset.row);
      if (!row) return;
      const name = hit.dataset.media;
      const list = mediaOf(row);
      row.media = list.indexOf(name) >= 0 ? list.filter((one) => one !== name) : list.concat(name);
      hit.classList.toggle('is-on', row.media.indexOf(name) >= 0);
      save();
      return;
    }
    if (what === 'add') {
      plan.rows.push({
        id: uid(), sku: hit.dataset.sku, group: '', kind: '온라인', channel: '', event: '', eventId: '', live: '', media: [],
        since: '', until: '', goal: 0, cps: 0, brand: 0, cost: 0, used: 0,
      });
      render();
      save();
      return;
    }
    if (what === 'drop') {
      /* 지우기 전에 무엇을 지우는지 보여 주고 묻는다 — 한 번 눌러 줄이 바로 사라져
         어느 행사를 지웠는지도 모르게 되던 것 (12/7 카카오 행사 줄) */
      const gone = plan.rows.find((row) => row.id === hit.dataset.row);
      if (!gone) return;
      const span = gone.since || gone.until ? `${gone.since || '?'} ~ ${gone.until || '?'}` : '(비어 있음)';
      if (!window.confirm('이 프로모션 줄을 지울까요?\n\n'
        + `카테고리: ${categoryOf(gone.sku) || CATEGORIES[0]}${gone.sku ? ` (${gone.sku})` : ''}\n`
        + `행사명: ${gone.event || '(비어 있음)'}\n`
        + `광고기간: ${span}`)) return;
      plan.rows = plan.rows.filter((row) => row.id !== gone.id);
      render();
      save();
      return;
    }
    /* SKU 판의 차례. plan.skus 에 담긴 차례가 곧 보이는 차례이고, 그대로 시트에 담긴다.
       끌어 옮기기로 하지 않은 까닭: 판 하나가 표를 통째로 안고 있어 화면보다 길다 —
       끌고 가는 동안 스스로 스크롤을 해야 해서 오히려 손이 더 간다. */
    if (what === 'skuUp' || what === 'skuDown') {
      const name = hit.dataset.sku;
      const from = plan.skus.findIndex((one) => one.name === name);
      const to = from + (what === 'skuUp' ? -1 : 1);
      if (from < 0 || to < 0 || to >= plan.skus.length) return;
      const [one] = plan.skus.splice(from, 1);
      plan.skus.splice(to, 0, one);
      render();
      // 옮긴 판을 눈에 두고 온다 (판이 길어 그냥 그리면 어디로 갔는지 놓친다)
      const moved = budgetPlanView.querySelector(`.bg-sku[data-sku="${CSS.escape(name)}"]`);
      if (moved) moved.scrollIntoView({ block: 'nearest' });
      save();
      return;
    }
    if (what === 'dropSku') {
      const name = hit.dataset.sku;
      const many = rowsOf(name).length;
      if (many && !window.confirm(`${name} 의 프로모션 ${many}줄이 함께 지워집니다. 뺄까요?`)) return;
      plan.skus = plan.skus.filter((one) => one.name !== name);
      plan.rows = plan.rows.filter((row) => row.sku !== name);
      render();
      save();
    }
  });

  // 숫자 칸을 떠나면 수식을 센 값으로 바꿔 적는다 ('=100*5' → '500').
  // 치는 동안에는 그대로 두어야 칠 수 있어서, 떠날 때(change) 한 번만 손본다.
  const NUM_FIELDS = ['skuBudget', 'goal', 'cps', 'brand', 'cost', 'used', 'fixedPlan', 'fixedUsed'];

  budgetPlanView.addEventListener('change', (event) => {
    const cross = event.target.closest('[data-bg="cross"]');
    if (cross) {
      const picked = Array.from(cross.files || []);
      cross.value = '';                 // 같은 파일을 다시 골라도 change 가 오게
      if (picked.length) crossFill(picked);
      return;
    }
    const one = event.target.closest('[data-bg="crossOne"]');
    if (one) {
      const picked = Array.from(one.files || []);
      one.value = '';
      if (picked.length) crossOne(one.dataset.row, picked);
      return;
    }
    const hit = event.target.closest('[data-bg]');
    if (!hit) return;
    const what = hit.dataset.bg;
    if (NUM_FIELDS.indexOf(what) >= 0) {
      const value = numValue(hit.value);
      if (value === null) return;          // 못 센 수식은 그대로 두고 빨간 칸을 남긴다
      hit.value = value ? commaNum(value) : '';
      hit.title = what === 'cost' ? '비우면 목표수량 × 목표 CPS 로 셉니다' : '';
      return;
    }
    if (what === 'month') { month = hit.value; load(); return; }
    if (what === 'withBrand') { withBrand = hit.checked; render(); return; }
    if (what === 'addSku') {
      const name = hit.value;
      if (!name || skuOf(name)) return;
      plan.skus.push({ name, category: categoryOf(name), brand: false, budget: 0 });
      render();
      save();
      return;
    }
    if (what === 'fixedCat' || what === 'fixedSku' || what === 'fixedItem') {
      const one = fixedRows().find((line) => line.id === hit.dataset.row);
      if (!one) return;
      if (what === 'fixedCat') {
        one.category = hit.value;
        // 카테고리를 바꿨는데 고른 SKU 가 그 안에 없으면 비운다
        const list = one.category
          ? (SKU_TREE.find(([name]) => name === one.category) || ['', []])[1] : [];
        if (one.category && list.indexOf(one.sku) < 0) one.sku = '';
      } else if (what === 'fixedSku') {
        one.sku = hit.value;
        // SKU 를 골랐으면 카테고리는 그 SKU 것으로 맞춘다
        if (one.sku) one.category = categoryOf(one.sku);
      } else {
        one.item = String(hit.value || '').trim().replace(/\s+/g, ' ');
        fixedItemRemember(one.item);   // 다음 달에도 고를 수 있게 목록에 남긴다
      }
      render();
      save();
      return;
    }
    const row = plan.rows.find((one) => one.id === hit.dataset.row);
    if (!row) return;
    if (what === 'group' || what === 'kind' || what === 'channel' || what === 'event'
      || what === 'live' || what === 'since' || what === 'until') {
      row[what] = hit.value;
      /* 손으로 이름을 고치면 고른 행사와 더는 같지 않다. 짝을 쥔 채 두면
         화면은 다른 이름을 보여 주면서 믹스는 옛 행사 것을 연다 — 그게 더 나쁘다. */
      if (what === 'event' && row.eventId) {
        const tied = promos.list.find((one) => String(one.id) === String(row.eventId));
        if (!tied || String(tied.name || '') !== String(row.event || '')) {
          row.eventId = '';
          render();
        }
      }
      save();
    }
  });

  /* 끌어 옮기기. 손잡이(⠿)만 끌 수 있게 두었다 — 줄 전체를 끌게 하면 칸 안의 글자를
     드래그로 고를 수 없게 된다. 떨어뜨린 자리의 위 · 아래는 줄의 가운데를 기준으로 가른다. */
  budgetPlanView.addEventListener('dragstart', (event) => {
    const grip = event.target.closest('[data-bg="grip"]');
    if (!grip) { event.preventDefault(); return; }
    dragId = grip.dataset.row;
    event.dataTransfer.effectAllowed = 'move';
    // 파이어폭스는 실어 보낸 것이 없으면 끌기를 시작하지 않는다
    try { event.dataTransfer.setData('text/plain', dragId); } catch (ignore) { /* 안 되면 그냥 */ }
    grip.closest('tr').classList.add('is-dragging');
  });

  budgetPlanView.addEventListener('dragover', (event) => {
    if (!dragId) return;
    const line = event.target.closest('tr[data-line]');
    if (!line || line.dataset.line === dragId) return;
    event.preventDefault();
    const box = line.getBoundingClientRect();
    const below = event.clientY > box.top + box.height / 2;
    budgetPlanView.querySelectorAll('.is-over-top, .is-over-bottom')
      .forEach((one) => one.classList.remove('is-over-top', 'is-over-bottom'));
    line.classList.add(below ? 'is-over-bottom' : 'is-over-top');
  });

  const dragDone = () => {
    dragId = '';
    budgetPlanView.querySelectorAll('.is-dragging, .is-over-top, .is-over-bottom')
      .forEach((one) => one.classList.remove('is-dragging', 'is-over-top', 'is-over-bottom'));
  };

  budgetPlanView.addEventListener('drop', (event) => {
    const line = event.target.closest('tr[data-line]');
    if (!dragId || !line) { dragDone(); return; }
    event.preventDefault();
    const moved = moveRow(dragId, line.dataset.line, line.classList.contains('is-over-bottom'));
    dragDone();
    if (!moved) return;
    render();
    save();
  });

  budgetPlanView.addEventListener('dragend', dragDone);

  budgetPlanView.addEventListener('input', (event) => {
    const hit = event.target.closest('[data-bg]');
    if (!hit) return;
    const what = hit.dataset.bg;
    if (NUM_FIELDS.indexOf(what) < 0) return;
    // '=10*2' 처럼 적어도 받는다 (엑셀처럼). 수식일 때는 글자를 손대지 않는다 —
    // 콤마를 다시 붙이면 '=' 과 '*' 가 지워져 애초에 칠 수가 없다.
    const typed = hit.value;
    const formula = numFormula(typed);
    const value = numValue(typed);
    if (!formula) hit.value = value ? commaNum(value) : '';
    hit.classList.toggle('is-bad', value === null);
    if (value === null) return;      // 적다 만 수식이다. 앞서 센 값을 그대로 둔다
    hit.title = what === 'cost' ? '비우면 목표수량 × 목표 CPS 로 셉니다'
      : (formula ? `= ${commaNum(value)}` : '');
    if (what === 'cost') hit.classList.toggle('is-manual', value > 0);
    if (what === 'fixedPlan' || what === 'fixedUsed') {
      const one = fixedRows().find((line) => line.id === hit.dataset.row);
      if (!one) return;
      one[what === 'fixedPlan' ? 'plan' : 'used'] = value;
    } else if (what === 'skuBudget') {
      const sku = skuOf(hit.dataset.sku);
      if (!sku) return;
      sku.budget = value;
    } else {
      const row = plan.rows.find((one) => one.id === hit.dataset.row);
      if (!row) return;
      row[what] = value;
      // 실사용비를 손으로 고쳤다 — 행사별 결과에 파일을 붙여도 덮지 않게 표를 단다
      if (what === 'used') row.usedFrom = value ? 'hand' : '';
    }
    repaint();
    save();
  });

  // 메뉴에 들어올 때 한 번만 부른다 — 주소에 달이 있으면(#budget/2026-11) 그 달로 연다
  openViewOnce(budgetPlanView, () => { budgetLinkRead(); load(); });
  window.addEventListener('hashchange', () => {
    if (budgetPlanView.hidden) return;
    const was = month;
    if (budgetLinkRead() && month !== was) load();
  });
}

// ── 프로모션 (세일즈팀 미닉스 워크스페이스 · 행사 캘린더 시트 미러) ────────────
// 프로모션 등록 · 수정은 세일즈팀 도구(미닉스)에서 한다. 그쪽이 저장할 때마다 이 시트에
// 월별 탭으로 그대로 복사해 두므로, 여기서는 그 시트를 우리 디자인으로 다시 그리기만 한다.
const promotionView = document.querySelector('#promotion');
if (promotionView) {
  const escape = perfEscape;

  let plan = null;
  let status = 'idle';
  let error = '';
  let month = '';
  let filterStatus = '전체';
  let query = '';

  const STATUS_TONE = { '진행중': 'green', '예정': 'blue', '종료': 'gray' };

  const summary = () => {
    const statusAt = plan.columns.indexOf('진행상태');
    const counts = { '진행중': 0, '예정': 0, '종료': 0 };
    plan.rows.forEach((row) => { if (counts[row[statusAt]] !== undefined) counts[row[statusAt]] += 1; });
    return `<span class="promo-count">총 <b>${plan.rows.length}</b>건 · 진행중 <b>${counts['진행중']}</b>
      · 예정 <b>${counts['예정']}</b> · 종료 <b>${counts['종료']}</b></span>`;
  };

  const toolbar = () => `<div class="promo-toolbar">
    <select data-promo="month">${plan.months.map((one) =>
      `<option value="${escape(one)}"${one === month ? ' selected' : ''}>${escape(one)}</option>`).join('')}</select>
    <div class="segmented">${['전체', '진행중', '예정', '종료'].map((one) =>
      `<button type="button" class="${one === filterStatus ? 'selected' : ''}" data-promo="status" data-value="${escape(one)}">${escape(one)}</button>`).join('')}</div>
    <input type="text" data-promo="search" placeholder="채널 · 행사명으로 찾기" value="${escape(query)}">
    ${summary()}
  </div>`;

  // ID 열은 시트 안에서만 쓰는 내부 값이라 화면에는 뺀다. 나머지는 시트에 있는 그대로 보여준다.
  const table = () => {
    const visible = plan.columns.map((name, at) => (name === 'ID' ? -1 : at)).filter((at) => at >= 0);
    const statusAt = plan.columns.indexOf('진행상태');
    const needle = query.trim().toLowerCase();
    const rows = plan.rows.filter((row) => {
      if (filterStatus !== '전체' && row[statusAt] !== filterStatus) return false;
      if (!needle) return true;
      return row.join(' ').toLowerCase().indexOf(needle) >= 0;
    });

    if (!rows.length) {
      return '<div class="tool-card page-todo"><h3>표시할 프로모션이 없습니다</h3><p class="perf-note">달이나 필터를 바꿔 보세요.</p></div>';
    }

    return `<div class="table-wrap"><table>
      <thead><tr>${visible.map((at) => `<th>${escape(plan.columns[at])}</th>`).join('')}</tr></thead>
      <tbody>${rows.map((row) => `<tr>${visible.map((at) => {
        const value = row[at] || '';
        if (at === statusAt) {
          return `<td><span class="tag ${STATUS_TONE[value] || 'gray'}">${escape(value || '-')}</span></td>`;
        }
        return `<td>${escape(value || '-')}</td>`;
      }).join('')}</tr>`).join('')}</tbody>
    </table></div>`;
  };

  const render = () => {
    if (!plan) {
      promotionView.innerHTML = `<div class="tool-head"><h2>프로모션</h2></div>
        ${status === 'error' ? `<p class="perf-warn">${escape(error)}</p>
          <div class="tool-card page-todo"><h3>시트를 읽지 못했습니다</h3>
            <ul><li>Apps Script 를 <b>새 버전으로 다시 배포</b>했는지 확인해 주세요</li>
              <li>시트 접근 권한이 있어야 합니다 (뷰어 이상)</li></ul></div>`
      : '<div class="tool-card page-loading">시트를 읽는 중…</div>'}`;
      lucide.createIcons();
      return;
    }

    promotionView.innerHTML = `<div class="tool-head">
        <h2>프로모션</h2>
        <p>세일즈팀 미닉스 워크스페이스의 행사 캘린더 시트를 그대로 읽어 옵니다. 등록 · 수정은 그쪽 도구에서 하고,
          여기서는 <b>다시 받기</b>를 누르면 됩니다.</p>
      </div>
      <div class="tool-card">
        <div class="perf-filter">
          <a class="tool-add" href="${escape(plan.url)}" target="_blank" rel="noopener">
            <i data-lucide="external-link"></i>시트 열기</a>
          <button type="button" class="tool-copy-all" data-promo="refresh"${status === 'loading' ? ' disabled' : ''}>
            <i data-lucide="refresh-cw"></i>${status === 'loading' ? '받는 중…' : '다시 받기'}</button>
        </div>
        <p class="perf-note">${escape(plan.bookName || '')}${plan.fetchedAt
      ? ` · 갱신 ${new Date(plan.fetchedAt).toLocaleString('ko-KR')}` : ''}${plan.cached ? ' (담아 둔 값)' : ''}</p>
      </div>
      <div class="tool-card">${toolbar()}${table()}</div>`;
    lucide.createIcons();
  };

  const load = (refresh) => {
    status = 'loading';
    error = '';
    render();
    window.fetch(SHEET_ENDPOINT, {
      method: 'POST',
      body: JSON.stringify({ action: 'promoCalendar', month: month || undefined, refresh: Boolean(refresh) }),
    }).then((response) => response.json()).then((body) => {
      if (!body.ok) throw new Error(body.error || '시트를 읽지 못했습니다.');
      plan = body;
      month = body.month;
      status = 'ready';
      render();
    }).catch((reason) => {
      status = 'error';
      error = reason.message;
      render();
    });
  };

  promotionView.addEventListener('click', (event) => {
    if (event.target.closest('[data-promo="refresh"]')) { load(true); return; }
    const statusButton = event.target.closest('[data-promo="status"]');
    if (statusButton) { filterStatus = statusButton.dataset.value; render(); }
  });

  promotionView.addEventListener('change', (event) => {
    if (event.target.closest('[data-promo="month"]')) { month = event.target.value; load(false); }
  });

  promotionView.addEventListener('input', (event) => {
    if (event.target.closest('[data-promo="search"]')) { query = event.target.value; render(); }
  });

  let promoLoaded = false;
  const openPromoOnce = () => {
    if (promoLoaded || promotionView.hidden) return;
    promoLoaded = true;
    load(false);
  };
  new MutationObserver(openPromoOnce).observe(promotionView, { attributes: true, attributeFilter: ['hidden'] });
  openPromoOnce();
}

// ── KOL 라이브 (이 화면에서 직접 적는다) ────────────────────────────────
// 예전에는 '라이브 & 행사 결과' 시트를 읽어다 그렸다. 라이브마다 표 모양이 달라서
// 머리글 낱말로 더듬어 찾아야 했고, 시트를 조금만 손대면 읽는 쪽이 비어 버렸다.
// 이제는 여기서 적는다. 적은 값은 적재 시트의 KOL라이브 탭에 담겨 팀이 같이 본다.
//
//   한 줄이 한 달이다. 줄을 펼치면 그 달의 **단계별(사전 · 당일 · 사후)** 표가 열린다.
//   손으로 적는 칸은 단계마다 넷이다 — 매출 · 주문수 · 알림수 · 세션수.
//   광고비 · 클릭수는 밑의 **매체별 결과**에 올린 파일에서 단계별로 더해 저절로 들어온다
//   (매체가 이미 세어 둔 값을 사람이 또 적으면 반드시 어긋난다).
//   나머지(CPS · ROAS · CPA · 사전알림구매률 · 사전알림신청률)는 모두 셈한 값이다.
//   셈하는 자리를 여기 한 곳에만 두었다 — 담아 두면 고칠 때마다 두 곳이 어긋난다.
const kolLiveView = document.querySelector('#kol-live');
if (kolLiveView) {
  const escape = perfEscape;
  const won = perfMoney('KRW');
  const num = perfCount;
  const commaNum = (n) => String(n).replace(/\B(?=(\d{3})+(?!\d))/g, ',');

  // 단계 — 시트에 담기는 열쇠와 사람이 보는 이름
  const PHASES = [['pre', '사전'], ['day', '당일'], ['post', '사후']];
  /* 한 단계에 적는 칸. 여기 적은 차례가 곧 표의 차례다.
     '자동' 칸은 밑의 **매체별 결과**에 올린 파일에서 저절로 들어온다 — 광고비 · 클릭수가 그렇다.
     매체가 이미 세어 둔 값이라 사람이 또 적을 까닭이 없고, 두 군데 적으면 반드시 어긋난다.
     '수기' 칸은 매체에서 못 받아 오는 값이다 — 매출 · 주문수 · 알림수는 사람이 세고,
     세션수는 나중에 GA 에서 받아 채운다 (그때까지는 손으로 적는다). */
  const FIELDS = [
    ['spend', '광고비', 'won', '자동'],
    ['revenue', '매출', 'won', '수기'],
    ['orders', '주문수', 'num', '수기'],
    ['alerts', '알림수', 'num', '수기'],
    ['sessions', '세션수', 'num', '수기'],
    ['clicks', '클릭수', 'num', '자동'],
  ];
  /* 저절로 채우는 칸 — 담아 두는 이름(왼쪽)과 매체별 줄에서 읽어 오는 이름(오른쪽).
     매체별 줄은 clk 로 담고 단계별 표는 clicks 로 담는다. 이름이 다른 곳은 여기뿐이다. */
  const AUTO_FROM = { spend: 'spend', clicks: 'clk' };
  const isAuto = (name) => Object.prototype.hasOwnProperty.call(AUTO_FROM, name);

  /* ── 사전 리포트 ────────────────────────────────────────────────
     'KOL 라이브 결과' 시트의 (2)사전 블록을 그대로 옮긴 것이다.
     라이브는 사전알림으로 사람을 모아 당일에 파는 장사라, 사전에 **몇 명이 들어와
     몇 명이 신청하고 몇 명이 샀는지**가 그 라이브의 성패를 가른다.
     그 값은 매체가 주지 않는다 (GA4 · 신청폼에서 나온다) — 그래서 손으로 적는다.

     비율은 **담지 않는다.** 적은 다섯 칸에서 바로 나오는 값이라, 함께 담아 두면
     한쪽만 고쳐졌을 때 어느 것이 맞는지 알 수 없게 된다 (이 화면의 다른 칸과 같은 규칙). */
  const PRE_FIELDS = [
    ['sessions', '세션수', '사전알림 페이지에 들어온 세션 (GA4)'],
    ['users', '방문유저(고유)', '같은 사람을 한 번만 센 수'],
    ['formIn', '신청폼 진입', '신청폼까지 간 수'],
    ['signups', '신청자', '실제로 신청을 마친 수'],
    ['buyers', '사전신청 구매자', '신청한 사람 중 라이브에서 산 수'],
  ];

  /* 목록 표 셋 — 구매희망 SKU · 신청경로 · GA4 매체별 신청폼 진입.
     셋 다 '이름 + 수' 한 쌍이라 한 가지 표로 그린다. 비중(%)은 그 표의 합으로 센다. */
  const PRE_LISTS = [
    ['wish', '구매희망 SKU', '신청자', '신청폼에서 고른 것 (중복 선택이 있어 합이 신청자 수보다 클 수 있다)'],
    ['routes', '사전알림 신청경로', '신청수', '신청폼에서 적은 유입 경로'],
    ['ga', 'GA4 매체별 신청폼 진입', '이벤트수', 'GA4 가 센 매체별 신청폼 진입'],
  ];

  // 적어 둔 사전 리포트 (없으면 빈 것). 칸이 늘어도 옛 줄이 그대로 읽히게 늘 같은 모양으로 편다.
  const preOf = (row) => {
    const one = (row && row.pre) || {};
    const out = { wish: [], routes: [], ga: [] };
    PRE_FIELDS.forEach(([key]) => { out[key] = one[key] === undefined || one[key] === null ? '' : one[key]; });
    PRE_LISTS.forEach(([key]) => {
      out[key] = Array.isArray(one[key]) ? one[key].map((each) => ({
        name: String((each && each.name) || ''),
        count: (each && each.count !== undefined && each.count !== null) ? each.count : '',
      })) : [];
    });
    return out;
  };

  const preNum = (value) => (value === '' || value === null || value === undefined
    ? null : Number(value));

  let months = [];          // [{ month, phases, pre, updatedBy, updatedAt }] — 새 달이 위
  let status = 'loading';
  let error = '';
  let note = '';
  let opened = '';          // 펼쳐 둔 달
  let sheetUrl = '';

  const today = perfYmd(new Date());
  const thisMonth = today.slice(0, 7);

  /* 다 적은 칸은 닫아 둔다 — 줄마다 빈 칸이 늘어서 있으면 표가 어수선하고,
     적어 둔 값보다 칸 테두리가 먼저 눈에 든다. 적어 둔 값을 누르면 다시 열린다.
     한 번에 한 칸만 연다 (열어 둔 칸은 손을 떼는 순간 담기고 닫힌다). */
  let editAt = { month: '', field: '' };
  const isEditing = (row, field) => editAt.month === row.month && editAt.field === field;

  // '2026-09' → '26년 9월'. 시트에는 늘 YYYY-MM 으로 담는다.
  const monthLabel = (want) => `${String(want).slice(2, 4)}년 ${Number(String(want).slice(5, 7))}월`;
  // 라이브 일자. 달은 위에 적혀 있으니 월 · 일만 적는다.
  const dayLabel = (day) => (/^\d{4}-\d{2}-\d{2}/.test(String(day || ''))
    ? `${Number(String(day).slice(5, 7))}월 ${Number(String(day).slice(8, 10))}일` : '');
  const monthStep = (want, by) => {
    const when = new Date(Number(String(want).slice(0, 4)), Number(String(want).slice(5, 7)) - 1 + by, 1);
    return `${when.getFullYear()}-${String(when.getMonth() + 1).padStart(2, '0')}`;
  };

  const blankPhase = () => FIELDS.reduce((into, [name]) => { into[name] = 0; return into; }, {});
  const blankPhases = () => PHASES.reduce((into, [key]) => { into[key] = blankPhase(); return into; }, {});
  // 시트에서 온 값을 늘 같은 모양으로 편다 (칸이 늘어도 옛 줄이 그대로 열린다)
  const usePhases = (found) => PHASES.reduce((into, [key]) => {
    const one = (found && found[key]) || {};
    into[key] = FIELDS.reduce((phase, [name]) => {
      phase[name] = Number(one[name]) || 0;
      return phase;
    }, {});
    return into;
  }, {});

  const rowOf = (want) => months.find((one) => one.month === want);
  const sortMonths = () => months.sort((one, two) => two.month.localeCompare(one.month));

  // 한 달을 한 줄로 줄인 값 — 세 단계를 더한다. 목록 · 펼친 판 · 엑셀이 모두 이걸 쓴다.
  const sumOf = (row) => PHASES.reduce((into, [key]) => {
    FIELDS.forEach(([name]) => { into[name] += Number(row.phases[key][name]) || 0; });
    return into;
  }, blankPhase());

  const addUp = (list) => list.reduce((into, one) => {
    FIELDS.forEach(([name]) => { into[name] += one[name] || 0; });
    return into;
  }, blankPhase());

  /* 셈하는 값. 비율은 **더한 값에서 다시 센다** — 단계마다의 비율을 평균 내면
     광고비가 큰 단계와 작은 단계가 같은 무게가 된다. */
  const cps = (one) => perfRatio(one.spend, one.orders);        // 주문 하나에 든 광고비
  const roas = (one) => perfRatio(one.revenue, one.spend);
  const cpa = (one) => perfRatio(one.spend, one.alerts);        // 사전알림 하나를 받는 데 든 광고비
  /* CVR 은 CPA 와 짝이다 — 같은 전환(사전알림)을 클릭으로 나눈다.
     사전알림신청률(알림수 ÷ 세션수)과는 나누는 바닥이 다르다. */
  const cvr = (one) => perfRatio(one.alerts, one.clicks);
  const buyRate = (one) => perfRatio(one.orders, one.alerts);   // 사전알림구매률
  const askRate = (one) => perfRatio(one.alerts, one.sessions); // 사전알림신청률

  const blank = '<span class="tool-blank">—</span>';
  const money = (value) => (Number.isFinite(value) && value ? won(value) : blank);
  const count = (value) => (Number.isFinite(value) && value ? num(value) : blank);
  const rate = (value) => (Number.isFinite(value) && value ? perfRoas(value) : blank);

  // ── 그리기 ──────────────────────────────────────────────────────
  // 표의 줄은 div 안에서 살아남지 못한다 (브라우저가 <tr> 을 버린다). template 으로 옮긴다.
  const swap = (at, html) => {
    if (!at) return;
    const box = document.createElement('template');
    box.innerHTML = html;
    if (box.content.firstElementChild) at.replaceWith(box.content.firstElementChild);
  };

  const statBox = (label, value, hint) => `<span class="bg-stat">
    <small>${escape(label)}</small><b>${value}</b>${hint ? `<em>${escape(hint)}</em>` : ''}</span>`;

  // 펼친 판 맨 위 — 그 달의 총계
  const heroBox = (row) => {
    const one = sumOf(row);
    return `<div class="bg-stats kol-hero">
      ${statBox('총 광고비', money(one.spend))}
      ${statBox('총 매출', money(one.revenue))}
      ${statBox('총 주문수', count(one.orders))}
      ${statBox('총 CPS', money(cps(one)), '광고비 ÷ 주문수')}
      ${statBox('총 ROAS', rate(roas(one)), '매출 ÷ 광고비')}
    </div>`;
  };

  // 단계별 결과 — 파일에서 오는 칸 둘 + 손으로 적는 칸 넷 + 셈한 칸 셋
  const stepTable = (row) => {
    const at = escape(row.month);
    const auto = hasMedia(row);
    const left = auto ? autoLeft(row) : null;
    const inputCell = (key, name, value) => `<td class="perf-num"><input type="text" class="kol-in"
      inputmode="numeric" data-kol-in="1" data-month="${at}" data-phase="${key}" data-field="${name}"
      value="${value ? escape(commaNum(value)) : ''}" placeholder="0"></td>`;
    /* 파일에서 온 칸은 적지 못하게 둔다 — 적어 봐야 다음 파일에 덮여 사라진다.
       적는 칸과 눈으로 갈리게 테두리 없이 글자로만 보여 준다. */
    const autoCell = (key, name, kind, value) => `<td class="perf-num kol-auto"
      data-kol-out="${key}:${name}" title="매체별 결과에 올린 파일에서 옵니다">${kind === 'won'
    ? money(value) : count(value)}</td>`;
    const line = ([key, label]) => {
      const one = row.phases[key];
      return `<tr>
        <td class="perf-name"><span>${escape(label)}</span></td>
        ${FIELDS.map(([name, , kind]) => (auto && isAuto(name)
    ? autoCell(key, name, kind, one[name])
    : inputCell(key, name, one[name]))).join('')}
        <td class="perf-num" data-kol-out="${key}:cps">${money(cps(one))}</td>
        <td class="perf-num" data-kol-out="${key}:cpa">${money(cpa(one))}</td>
        <td class="perf-num" data-kol-out="${key}:cvr">${rate(cvr(one))}</td>
      </tr>`;
    };
    const one = sumOf(row);
    return `<div class="kol-block">
      <h5>단계별 결과 <small>사전 · 당일 · 사후</small></h5>
      <div class="tool-table-wrap"><table class="tool-table kol-sub">
        <thead><tr><th>단계</th>${FIELDS.map(([name, label, , mark]) => {
    // 파일을 아직 안 올렸으면 광고비 · 클릭수도 손으로 적는 칸이다 — 그때는 '수기' 로 적는다
    const tag = isAuto(name) && !auto ? '수기' : mark;
    return `<th class="perf-num">${escape(label)}${tag ? `<small>${escape(tag)}</small>` : ''}</th>`;
  }).join('')}
          <th class="perf-num">CPS</th><th class="perf-num">CPA<small>사전알림</small></th>
          <th class="perf-num">CVR<small>알림 ÷ 클릭</small></th></tr></thead>
        <tbody>${PHASES.map(line).join('')}
          <tr class="kol-part"><td class="perf-name"><span>합계</span></td>
            ${FIELDS.map(([name, , kind]) => `<td class="perf-num" data-kol-out="sum:${name}">${kind === 'won'
    ? money(one[name]) : count(one[name])}</td>`).join('')}
            <td class="perf-num" data-kol-out="sum:cps">${money(cps(one))}</td>
            <td class="perf-num" data-kol-out="sum:cpa">${money(cpa(one))}</td>
            <td class="perf-num" data-kol-out="sum:cvr">${rate(cvr(one))}</td></tr>
        </tbody>
      </table></div>
      <p class="perf-note">${auto
    ? '<b>광고비 · 클릭수</b>는 밑의 매체별 결과에 올린 파일에서 단계별로 더해 저절로 들어옵니다 (적지 않습니다). 손으로 적는 칸은 <b>매출 · 주문수 · 알림수 · 세션수</b> 입니다.'
    : '<b>광고비 · 클릭수</b>는 밑의 매체별 결과에 파일을 올리면 단계별로 저절로 채워집니다. 아직 올린 파일이 없어 손으로 적습니다.'}</p>
      ${left && (left.spend || left.clicks) ? `<p class="perf-note kol-left">올린 파일의
        <b>${escape(left.names.join(' · '))}</b> 는 단계가 사전 · 당일 · 사후 가 아니라 이 표에 담기지 않았습니다 —
        광고비 ${money(left.spend)} · 클릭수 ${count(left.clicks)}. 매체별 결과의 total 에는 들어 있습니다.</p>` : ''}
      <p class="perf-note">CPS = 광고비 ÷ 주문수 · CPA = 광고비 ÷ 알림수 · CVR = 알림수 ÷ 클릭수 ·
        사전알림구매률 = 주문수 ÷ 알림수 · 사전알림신청률 = 알림수 ÷ 세션수.
        세션수는 나중에 GA 에서 받아 채웁니다 — 그때까지는 손으로 적습니다.</p>
    </div>`;
  };


  /* ── 매체별 결과 ────────────────────────────────────────────────
     매체마다의 숫자는 적을 것이 너무 많다. 그래서
     매체별 성과 → 전매체 검색 → [행사별 결과로 보내기] 로 받은 .json 파일을 올린다
     (판매채널 추이가 읽는 그 파일이다 — kind 가 'minix-cross-result' 인 것).

     파일을 통째로 담아 두지 않는다. Phase × 매체로 **더한 값만** 담는다 —
     한 달치 파일은 광고그룹 수백 줄이라 시트 한 칸(5만 자)에 들어가지 않고,
     화면에서 보는 것은 매체마다의 합뿐이다.
     CPA · CVR · CPM · CPC · CTR 은 담지 않는다. 더한 값에서 그때그때 센다. */
  const MEDIA_PHASES = ['사전', '당일', '사후', '상시'];
  const MEDIA_FIELDS = [
    ['spend', '광고비', 'won'],
    ['imp', '노출', 'num'],
    ['clk', '클릭', 'num'],
    ['conv', '결과', 'num'],
  ];

  /* 담아 두는 칸 이름(왼쪽)과 **파일에서 읽는 칸 이름**(오른쪽)이 하나만 다르다.
     결과는 파일의 results 를 읽는다 — 전매체의 '결과' 와 같은 값이다
     (그 줄이 최적화하는 전환 하나. 구매 목표면 구매, 맞춤 이벤트 목표면 커스텀).
     파일의 conv 는 **구매 수**라서, 그걸로 세면 알람 신청 캠페인이 0 이 되어
     CPA 가 터무니없이 커진다. conv 칸 자체는 세일즈 워크스페이스가 구매로 읽으므로
     파일에서는 건드리지 않고, 여기서 읽는 자리만 바꾼다. */
  const MEDIA_FROM = { spend: 'spend', imp: 'imp', clk: 'clk', conv: 'results' };
  const MEDIA_MAX = 300;          // 담아 둘 줄의 끝 (매체가 늘어도 시트 한 칸을 넘지 않게)

  const mediaRows = (row) => (Array.isArray(row.media) ? row.media : []);
  const mediaBlank = () => ({ spend: 0, imp: 0, clk: 0, conv: 0 });

  /* ── 단계별 표의 광고비 · 클릭수는 여기서 만든다 ──────────────────
     사람이 적지 않는다. 매체별 결과에 올린 파일의 **단계별 합**을 그대로 얹는다 —
     같은 숫자를 두 군데 적으면 반드시 어긋나고, 어느 쪽이 맞는지 알 길이 없다.
     파일을 아직 안 올린 달은 예전처럼 손으로 적는다 (적어 둔 값을 잃지 않는다). */
  const hasMedia = (row) => mediaRows(row).length > 0;
  const autoBlank = () => Object.keys(AUTO_FROM).reduce((into, name) => { into[name] = 0; return into; }, {});
  const autoOf = (row, label) => mediaRows(row).reduce((into, one) => {
    if (one.phase !== label) return into;
    Object.keys(AUTO_FROM).forEach((name) => { into[name] += Number(one[AUTO_FROM[name]]) || 0; });
    return into;
  }, autoBlank());

  // 올린 값을 단계별 칸에 얹는다. 파일이 없으면 적어 둔 값을 그대로 둔다.
  const syncAuto = (row) => {
    if (!row || !hasMedia(row)) return row;
    PHASES.forEach(([key, label]) => {
      const one = autoOf(row, label);
      Object.keys(AUTO_FROM).forEach((name) => { row.phases[key][name] = one[name]; });
    });
    return row;
  };

  /* 파일에는 있는데 단계별 표에 얹을 자리가 없는 줄 — 대개 '상시' 다.
     말없이 빼면 단계별 광고비와 매체별 total 이 안 맞는데 까닭을 알 수 없다.
     그래서 표 밑에 얼마가 빠졌는지 그대로 적어 둔다. */
  const autoLeft = (row) => mediaRows(row).reduce((into, one) => {
    if (PHASES.some(([, label]) => label === one.phase)) return into;
    into.spend += Number(one.spend) || 0;
    into.clicks += Number(one.clk) || 0;
    if (into.names.indexOf(one.phase) < 0) into.names.push(one.phase);
    return into;
  }, { spend: 0, clicks: 0, names: [] });
  const mediaSum = (list) => list.reduce((into, one) => {
    MEDIA_FIELDS.forEach(([name]) => { into[name] += Number(one[name]) || 0; });
    return into;
  }, mediaBlank());

  // 이 표의 셈. 이미지의 *광고대시 칸과 같은 뜻이다.
  const mCpa = (one) => perfRatio(one.spend, one.conv);          // 광고비 ÷ 결과
  const mCvr = (one) => perfRatio(one.conv, one.clk);            // 결과 ÷ 클릭
  const mCpm = (one) => (one.imp > 0 ? (one.spend / one.imp) * 1000 : null);
  const mCpc = (one) => perfRatio(one.spend, one.clk);
  const mCtr = (one) => perfRatio(one.clk, one.imp);

  // 파일에서 Phase × 매체로 더한다. 여러 개를 한 번에 올리면 모두 합친다.
  /* 파일을 여러 개 읽어 **단계 × 매체** 한 칸씩 더한다.
     seed 를 주면 이미 그려 둔 줄 위에 얹는다 — 브랜드검색처럼 파일이 따로 나오는 매체를
     나중에 더할 수 있게 하는 자리다. 안 주면 이번 파일들만으로 새로 짠다. */
  const mediaBox = (packs, seed) => {
    const box = {};
    (seed || []).forEach((one) => {
      const key = `${one.phase}|${one.name}`;
      if (!box[key]) box[key] = Object.assign({ phase: one.phase, name: one.name }, mediaBlank());
      MEDIA_FIELDS.forEach(([field]) => { box[key][field] += Number(one[field]) || 0; });
      if (one.hand) box[key].hand = 1;   // 손으로 적은 줄은 파일을 더해도 그 표를 지킨다
    });
    packs.forEach((pack) => {
      ((pack.body && pack.body.phases) || []).forEach((phase) => {
        const when = String(phase.name || '').trim() || '기타';
        (phase.rows || []).forEach((line) => {
          const name = String(line.sourceName || line.source || '').trim() || '(매체 없음)';
          const key = `${when}|${name}`;
          if (!box[key]) box[key] = Object.assign({ phase: when, name: name }, mediaBlank());
          MEDIA_FIELDS.forEach(([field]) => {
            // results 가 없는 옛 파일이면 같은 이름 칸을 쓴다 (그때는 구매가 들어온다)
            const found = line[MEDIA_FROM[field]];
            box[key][field] += Number(found === undefined ? line[field] : found) || 0;
          });
        });
      });
    });
    return box;
  };

  // 단계는 사전 · 당일 · 사후 차례로, 그 안에서는 광고비가 큰 매체가 위로
  const mediaSort = (list) => {
    const at = (one) => {
      const found = MEDIA_PHASES.indexOf(one.phase);
      return found < 0 ? MEDIA_PHASES.length : found;
    };
    return list.slice().sort((one, two) => {
      if (at(one) !== at(two)) return at(one) - at(two);
      if (one.phase !== two.phase) return one.phase.localeCompare(two.phase);
      return two.spend - one.spend;
    }).slice(0, MEDIA_MAX);
  };

  const mediaPack = (packs, seed) => {
    const box = mediaBox(packs, seed);
    return mediaSort(Object.keys(box).map((key) => box[key]));
  };

  // 올린 파일이 그 파일이 맞는지 본다. 아니면 까닭을 그대로 알려 준다.
  const mediaRead = (picked) => picked.text().then((text) => {
    let found = null;
    try { found = JSON.parse(text); } catch (reason) { found = null; }
    if (!found || found.kind !== 'minix-cross-result') {
      throw new Error('전매체 검색에서 내려받은 파일이 아닙니다 (kind 가 minix-cross-result 여야 합니다).');
    }
    return { name: picked.name, body: found };
  });

  const mediaCard = (row) => {
    const list = mediaRows(row);
    const at = escape(row.month);
    const from = row.mediaFrom || null;
    const head = `<div class="kol-block kol-media">
      <h5>매체별 결과 <small>Phase × 매체 · 올린 파일로 그립니다</small></h5>
      <div class="kol-file">
        <button type="button" class="tool-copy-all" data-kol="mediaPick" data-month="${at}">
          <i data-lucide="upload"></i>${list.length ? '파일 다시 올리기' : '파일 올리기'}</button>
        <input type="file" accept=".json,application/json" multiple hidden
          data-kol="mediaFile" data-month="${at}">
        ${list.length ? `<button type="button" class="tool-copy-all" data-kol="mediaMore"
          data-month="${at}" title="이미 올린 값 위에 더합니다 (브랜드검색처럼 파일이 따로 나오는 매체)">
          <i data-lucide="file-plus"></i>파일 더하기</button>
        <button type="button" class="tool-copy-all" data-kol="mediaClear"
          data-month="${at}"><i data-lucide="trash-2"></i>지우기</button>` : ''}
        <button type="button" class="tool-copy-all" data-kol="mediaAdd" data-month="${at}"
          title="파일에 없는 매체를 손으로 적습니다 (협찬 · 오프라인처럼 전매체에 안 잡히는 것)">
          <i data-lucide="plus"></i>줄 추가</button>
        ${from ? `<small>${escape((from.files || []).join(' · '))}${from.at
    ? ` · ${escape(new Date(from.at).toLocaleString('ko-KR'))}` : ''}</small>` : ''}
      </div>`;

    if (!list.length) {
      return `${head}<p class="tool-empty">매체별 성과 → <b>전매체 검색</b> → 
        <b>행사별 결과로 보내기</b> 로 받은 .json 파일을 올리면
        Phase × 매체로 펼쳐 보여 드립니다. <b>여러 개를 한 번에 골라</b> 올리면 합칩니다
        (브랜드검색은 파일이 따로 나옵니다 — 같이 고르세요). 나중에 <b>파일 더하기</b> 로도 얹을 수 있고,
        <b>줄 추가</b> 로 파일에 없는 매체를 손으로 적을 수도 있습니다.</p></div>`;
    }

    // 셈한 칸 다섯. 파일에서 온 줄이든 손으로 적은 줄이든 같은 셈이다.
    const done = (one) => `<td class="perf-num">${money(mCpa(one))}</td>
        <td class="perf-num">${rate(mCvr(one))}</td>
        <td class="perf-num">${money(mCpm(one))}</td>
        <td class="perf-num">${money(mCpc(one))}</td>
        <td class="perf-num">${rate(mCtr(one))}</td>`;

    const cell = (one) => MEDIA_FIELDS.map(([name, , kind]) => `<td class="perf-num">${kind === 'won'
      ? money(one[name]) : count(one[name])}</td>`).join('') + done(one);

    /* 손으로 적는 줄 — 네 칸이 적는 칸이 된다.
       전매체 파일에 안 잡히는 것(협찬 · 오프라인 · 다른 계정)을 여기에 적어 두면
       단계 종합과 total 에 그대로 더해진다. */
    const handCell = (one, i) => MEDIA_FIELDS.map(([name]) => `<td class="perf-num"><input type="text"
      class="kol-in kol-in-s" inputmode="numeric" data-kol-mv="1" data-month="${at}"
      data-at="${i}" data-field="${name}"
      value="${one[name] ? escape(commaNum(one[name])) : ''}" placeholder="0"></td>`).join('') + done(one);

    /* Phase 는 그 묶음의 첫 줄에만 적는다. 줄마다 되풀이하면 정작 봐야 할
       매체 이름이 뒤로 밀린다 (시트에서도 병합해 둔 칸이다). */
    const body = [];
    let last = null;
    list.forEach((one, i) => {
      const fresh = one.phase !== last;
      if (fresh && last !== null) {
        const part = mediaSum(list.filter((each) => each.phase === last));
        body.push(`<tr class="kol-part"><td class="perf-name"><span></span></td>
          <td class="perf-name"><span>종합</span></td>${cell(part)}</tr>`);
      }
      body.push(one.hand
        ? `<tr class="${fresh ? 'kol-fresh ' : ''}kol-hand">
            <td class="perf-name"><span>${fresh ? escape(one.phase) : ''}</span></td>
            <td class="perf-name"><span class="kol-hand-in">
              <select data-kol-mp="1" data-month="${at}" data-at="${i}" title="단계를 고릅니다">${MEDIA_PHASES
    .map((name) => `<option value="${escape(name)}"${name === one.phase ? ' selected' : ''}>${escape(name)}</option>`).join('')}</select>
              <input type="text" data-kol-mn="1" data-month="${at}" data-at="${i}"
                value="${escape(one.name)}" placeholder="매체 이름" autocomplete="off" spellcheck="false">
              <button type="button" data-kol="mediaDrop" data-month="${at}" data-at="${i}"
                title="이 줄을 지웁니다"><i data-lucide="x"></i></button></span></td>${handCell(one, i)}</tr>`
        : `<tr class="${fresh ? 'kol-fresh' : ''}">
            <td class="perf-name"><span>${fresh ? escape(one.phase) : ''}</span></td>
            <td class="perf-name"><span>${escape(one.name)}</span></td>${cell(one)}</tr>`);
      last = one.phase;
      if (i === list.length - 1) {
        const part = mediaSum(list.filter((each) => each.phase === last));
        body.push(`<tr class="kol-part"><td class="perf-name"><span></span></td>
          <td class="perf-name"><span>종합</span></td>${cell(part)}</tr>`);
      }
    });

    return `${head}
      <div class="tool-table-wrap"><table class="tool-table kol-sub kol-media-table">
        <thead><tr><th>Phase</th><th>매체</th>
          ${MEDIA_FIELDS.map(([, label]) => `<th class="perf-num">${escape(label)}</th>`).join('')}
          <th class="perf-num">CPA</th><th class="perf-num">CVR</th>
          <th class="perf-num">CPM</th><th class="perf-num">CPC</th>
          <th class="perf-num">CTR</th></tr></thead>
        <tbody>${body.join('')}
          <tr class="budget-total"><td class="perf-name"><span><b>total</b></span></td>
            <td class="perf-name"><span></span></td>${cell(mediaSum(list))}</tr>
        </tbody>
      </table></div>
      <p class="perf-note">CPA = 광고비 ÷ 결과 · CVR = 결과 ÷ 클릭 · CPM = 광고비 ÷ 노출 × 1,000 ·
        CPC = 광고비 ÷ 클릭 · CTR = 클릭 ÷ 노출. 종합 · total 은 더한 값에서 다시 셉니다.</p>
    </div>`;
  };
  /* ── 사전 행동지표 ──────────────────────────────────────────────
     다섯 칸을 적으면 나머지는 셈한다:
       구매 CVR        = 사전신청 구매자 ÷ 신청자
       사전신청 CPA    = 사전 광고비 ÷ 신청자
       방문 > 신청클릭  = 신청폼 진입 ÷ 세션수
       방문 > 최종신청  = 신청자 ÷ 세션수
       신청폼 > 최종신청 = 신청자 ÷ 신청폼 진입                              */
  const preCard = (row) => {
    const one = preOf(row);
    const at = escape(row.month);
    const spend = Number((row.phases && row.phases.pre && row.phases.pre.spend) || 0);
    const box = ([key, name, hint]) => `<td class="perf-num"><input type="text" class="kol-in"
      inputmode="numeric" data-kol-pre="1" data-month="${at}" data-field="${key}"
      title="${escape(hint)}" value="${one[key] === '' ? '' : escape(commaNum(Number(one[key]) || 0))}" placeholder="0"></td>`;
    const sessions = preNum(one.sessions);
    const formIn = preNum(one.formIn);
    const signups = preNum(one.signups);
    const buyers = preNum(one.buyers);
    return `<div class="tool-list-head"><h3>사전 행동지표
      <small>사전알림 페이지에서 몇 명이 들어와 몇 명이 신청하고 몇 명이 샀나 — 매체가 주지 않는 값이라 손으로 적습니다</small></h3></div>
      <div class="tool-table-wrap"><table class="tool-table kol-table">
        <thead><tr>${PRE_FIELDS.map(([, name]) => `<th class="perf-num">${escape(name)}</th>`).join('')}
          <th class="perf-num">구매 CVR</th><th class="perf-num">사전신청 CPA</th>
          <th class="perf-num">방문 &gt; 신청클릭</th><th class="perf-num">방문 &gt; 최종신청</th>
          <th class="perf-num">신청폼 &gt; 최종신청</th></tr></thead>
        <tbody><tr>${PRE_FIELDS.map(box).join('')}
          <td class="perf-num">${rate(perfRatio(buyers, signups))}</td>
          <td class="perf-num">${money(perfRatio(spend, signups))}</td>
          <td class="perf-num">${rate(perfRatio(formIn, sessions))}</td>
          <td class="perf-num">${rate(perfRatio(signups, sessions))}</td>
          <td class="perf-num">${rate(perfRatio(signups, formIn))}</td>
        </tr></tbody></table></div>`;
  };

  /* ── 프로젝트 비교 ──────────────────────────────────────────────
     시트에서는 지난 라이브들의 숫자를 손으로 옮겨 적고 있었다. 여기서는 **적어 둔 달을
     그대로 줄로 세운다** — 옮겨 적을 것이 없고, 지난 달 값을 고치면 여기도 따라 바뀐다.
     사전 숫자를 하나도 안 적은 달은 뺀다 (빈 줄만 늘어서 읽기 나쁘다). */
  const compareCard = (row) => {
    const lines = months.map((each) => ({ each: each, pre: preOf(each) }))
      .filter(({ pre }) => PRE_FIELDS.some(([key]) => pre[key] !== ''));
    if (lines.length < 2) return '';
    return `<div class="tool-list-head"><h3>프로젝트 비교
      <small>적어 둔 라이브를 그대로 세웁니다 — 옮겨 적을 것이 없습니다</small></h3></div>
      <div class="tool-table-wrap"><table class="tool-table kol-table">
        <thead><tr><th>프로젝트</th><th class="perf-num">세션수</th><th class="perf-num">신청폼 진입</th>
          <th class="perf-num">신청수</th><th class="perf-num">진입률</th><th class="perf-num">신청률</th>
          <th class="perf-num">세션진입신청률</th><th class="perf-num">사전알림구매율</th></tr></thead>
        <tbody>${lines.map(({ each, pre }) => {
    const sessions = preNum(pre.sessions);
    const formIn = preNum(pre.formIn);
    const signups = preNum(pre.signups);
    return `<tr class="${each.month === row.month ? 'kol-this' : ''}">
          <td>${escape(each.promo || '')}${each.promo ? ' ' : ''}<small>(${escape(each.month)})</small></td>
          <td class="perf-num">${count(sessions)}</td>
          <td class="perf-num">${count(formIn)}</td>
          <td class="perf-num">${count(signups)}</td>
          <td class="perf-num">${rate(perfRatio(formIn, sessions))}</td>
          <td class="perf-num">${rate(perfRatio(signups, formIn))}</td>
          <td class="perf-num">${rate(perfRatio(signups, sessions))}</td>
          <td class="perf-num">${rate(perfRatio(preNum(pre.buyers), signups))}</td>
        </tr>`; }).join('')}</tbody></table></div>`;
  };

  /* ── 목록 표 (구매희망 SKU · 신청경로 · GA4 매체) ────────────────────
     셋 다 '이름 + 수' 한 쌍이라 한 가지 표로 그린다. 비중(%)은 **그 표의 합**으로 센다 —
     구매희망은 중복 선택이 있어 합이 신청자 수보다 클 수 있어서, 신청자로 나누면 100% 가 넘는다.
     빈 줄 하나를 늘 아래에 둔다 (적으면 그 자리에 들어가고 새 빈 줄이 생긴다). */
  const preListCard = (row, [key, title, unit, hint]) => {
    const at = escape(row.month);
    const list = preOf(row)[key];
    const whole = list.reduce((sum, one) => sum + (Number(one.count) || 0), 0);
    const line = (one, i) => `<tr><td><input type="text" class="kol-name" data-kol-list="${key}"
      data-month="${at}" data-at="${i}" data-part="name" value="${escape(one.name)}" placeholder="이름"></td>
      <td class="perf-num"><input type="text" class="kol-in" inputmode="numeric" data-kol-list="${key}"
        data-month="${at}" data-at="${i}" data-part="count" value="${one.count === '' ? '' : escape(commaNum(Number(one.count) || 0))}" placeholder="0"></td>
      <td class="perf-num">${rate(perfRatio(Number(one.count) || 0, whole))}</td></tr>`;
    return `<div class="tool-list-head"><h3>${escape(title)}<small>${escape(hint)}</small></h3></div>
      <div class="tool-table-wrap"><table class="tool-table kol-table kol-list">
        <thead><tr><th>${escape(title)}</th><th class="perf-num">${escape(unit)}</th>
          <th class="perf-num">비중(%)</th></tr></thead>
        <tbody>${list.map(line).join('')}
          ${line({ name: '', count: '' }, list.length)}
          ${whole ? `<tr class="tr-sum"><td><b>총합</b></td><td class="perf-num"><b>${count(whole)}</b></td><td class="perf-num">100.00%</td></tr>` : ''}
        </tbody></table></div>`;
  };

  const preBlock = (row) => `<div class="kol-pre">${preCard(row)}${compareCard(row)}
    <div class="kol-lists">${PRE_LISTS.map((one) => `<div class="kol-list-box">${preListCard(row, one)}</div>`).join('')}</div></div>`;

  const detailRow = (row) => `<tr class="perf-detail-row" data-kol-detail="${escape(row.month)}">
    <td colspan="10"><div class="kol-detail">${heroBox(row)}${stepTable(row)}${preBlock(row)}${mediaCard(row)}</div></td></tr>`;

  // 라이브 일자 — 달 밑에 작게. 눌러야 칸이 열린다.
  const dayCell = (row) => (isEditing(row, 'day')
    ? `<input type="date" class="kol-day-in" data-kol-day="1"
        data-month="${escape(row.month)}" value="${escape(row.day || '')}">`
    : `<small class="kol-pick" data-kol="dayEdit" data-month="${escape(row.month)}"
        title="눌러서 고칩니다">${row.day ? escape(dayLabel(row.day)) : '일자 넣기'}</small>`);

  // 프로모션명 — 적어 두었으면 글자로, 비어 있으면 적는 칸으로
  const promoCell = (row) => (row.promo && !isEditing(row, 'promo')
    ? `<span class="kol-promo-name kol-pick" data-kol="promoEdit"
        data-month="${escape(row.month)}" title="눌러서 고칩니다">${escape(row.promo)}</span>`
    : `<input type="text" class="kol-promo-in" data-kol-promo="1"
        data-month="${escape(row.month)}" value="${escape(row.promo || '')}"
        placeholder="프로모션명" autocomplete="off" spellcheck="false">`);

  const listRow = (row) => {
    const one = sumOf(row);
    const open = opened === row.month;
    return `<tr class="perf-row${open ? ' is-open' : ''}" data-kol-row="${escape(row.month)}">
      <td class="perf-name">
        <button type="button" class="perf-toggle" data-kol="toggle" data-month="${escape(row.month)}">
          <i data-lucide="${open ? 'chevron-down' : 'chevron-right'}"></i></button>
        <span><b>${escape(monthLabel(row.month))}</b>${dayCell(row)}</span>
      </td>
      <td class="kol-promo">${promoCell(row)}</td>
      <td class="perf-num">${money(one.spend)}</td>
      <td class="perf-num">${money(one.revenue)}</td>
      <td class="perf-num">${count(one.orders)}</td>
      <td class="perf-num">${money(cps(one))}</td>
      <td class="perf-num kol-roas"><span>${rate(roas(one))}</span></td>
      <td class="perf-num">${money(cpa(one))}</td>
      <td class="perf-num">${rate(buyRate(one))}</td>
      <td class="perf-num">${rate(askRate(one))}</td>
    </tr>`;
  };

  const paintRow = (want) => {
    const row = rowOf(want);
    if (!row) return;
    swap(kolLiveView.querySelector(`tr[data-kol-row="${want}"]`), listRow(row));
    lucide.createIcons();
  };

  // 막 연 칸에 커서를 둔다 (한 번 더 누르게 하지 않는다)
  const focusCell = (want, sel) => {
    const at = kolLiveView.querySelector(`tr[data-kol-row="${want}"] ${sel}`);
    if (!at) return;
    at.focus();
    if (at.select) at.select();
  };

  const totalRow = () => {
    const one = addUp(months.map(sumOf));
    return `<tr class="perf-row kol-total"><td class="perf-name"><span><b>합계</b>
      <small>달 ${num(months.length)}개</small></span></td>
      <td class="kol-promo"></td>
      <td class="perf-num"><b>${money(one.spend)}</b></td>
      <td class="perf-num"><b>${money(one.revenue)}</b></td>
      <td class="perf-num">${count(one.orders)}</td>
      <td class="perf-num">${money(cps(one))}</td>
      <td class="perf-num">${rate(roas(one))}</td>
      <td class="perf-num">${money(cpa(one))}</td>
      <td class="perf-num">${rate(buyRate(one))}</td>
      <td class="perf-num">${rate(askRate(one))}</td></tr>`;
  };

  const listCard = () => {
    if (!months.length) {
      return `<div class="tool-card page-todo"><h3>아직 적은 달이 없습니다</h3>
        <ul><li>위의 <b>달 추가</b> 로 달을 하나 만들고, 줄을 펼쳐 단계별로 적어 주세요</li></ul></div>`;
    }
    return `<div class="tool-card">
      <div class="tool-list-head">
        <h3>월별 결과 <small>달 ${num(months.length)}개 · 줄을 누르면 단계별로 펼쳐 적습니다</small></h3>
        <div class="tool-list-actions">
          <button type="button" class="tool-copy-all" data-kol="excel">
            <i data-lucide="sheet"></i>엑셀 받기</button>
        </div>
      </div>
      <div class="tool-table-wrap"><table class="tool-table perf-table kol-table">
        <thead><tr><th>달</th><th class="kol-promo">프로모션<small>수기</small></th><th class="perf-num">총 광고비</th><th class="perf-num">총 매출</th>
          <th class="perf-num">총 주문수</th><th class="perf-num">총 CPS</th><th class="perf-num">총 ROAS</th>
          <th class="perf-num">총 CPA<small>사전알림</small></th>
          <th class="perf-num">사전알림구매률</th><th class="perf-num">사전알림신청률</th></tr></thead>
        <tbody>${months.map((row) => `${listRow(row)}${opened === row.month ? detailRow(row) : ''}`).join('')}
          ${totalRow()}</tbody>
      </table></div>
      <p class="perf-note">합계의 CPS · ROAS · CPA · 비율은 더한 값에서 다시 셉니다 —
        달마다의 비율을 평균 내면 큰 달과 작은 달이 같은 무게가 됩니다.</p>
    </div>`;
  };

  const noteLine = () => {
    const row = rowOf(opened) || months[0];
    const when = row && row.updatedAt
      ? `마지막 저장 ${escape(new Date(row.updatedAt).toLocaleString('ko-KR'))}` : '아직 저장한 적이 없습니다.';
    return `<p class="perf-note kol-note${error ? ' bg-note-bad' : ''}">${error
      ? escape(error) : `${when}${note ? ` · ${escape(note)}` : ''} · 적으면 손을 뗀 뒤 저절로 담깁니다.`}</p>`;
  };

  const paintNote = () => swap(kolLiveView.querySelector('.kol-note'), noteLine());

  const render = () => {
    if (status === 'loading') {
      kolLiveView.innerHTML = `<div class="tool-head"><h2>KOL 라이브</h2></div>
        <div class="tool-card page-loading">적어 둔 달을 읽는 중…</div>`;
      lucide.createIcons();
      return;
    }
    // 새로 적을 날의 첫값 — 가장 늦은 달의 다음 달 1일 (대개 그 달을 짜려고 누른다)
    const next = months.length ? `${monthStep(months[0].month, 1)}-01` : today;
    kolLiveView.innerHTML = `<div class="tool-head">
        <h2>KOL 라이브</h2>
        <p>이 화면에서 <b>직접 적습니다</b>. 달을 펼쳐 <b>사전 · 당일 · 사후</b> 로
          <b>매출 · 주문수 · 알림수 · 세션수</b>만 적으면 됩니다 — <b>광고비 · 클릭수</b>는
          매체별 결과에 올린 파일에서 단계별로 저절로 들어오고, CPS · ROAS · CPA ·
          사전알림 구매률 · 신청률은 저절로 셉니다.
          적은 값은 적재 시트의 <b>KOL라이브</b> 탭에 담겨 팀이 같이 봅니다.</p>
      </div>
      <div class="tool-card">
        <div class="perf-filter">
          <button type="button" class="tool-add" data-kol="save"><i data-lucide="save"></i>저장하기</button>
          <button type="button" class="tool-copy-all" data-kol="reload"><i data-lucide="rotate-ccw"></i>다시 읽기</button>
          <button type="button" class="tool-copy-all" data-kol="sheetOpen"><i data-lucide="external-link"></i>시트 열기</button>
          ${opened ? `<button type="button" class="tool-copy-all bg-drop-month" data-kol="dropMonth"
            title="펼쳐 둔 달을 통째로 지웁니다"><i data-lucide="trash-2"></i>${escape(monthLabel(opened))} 지우기</button>` : ''}
          <span class="bg-newmonth">
            <input type="date" data-kol="newMonth" value="${escape(next)}"
              title="라이브 날짜 — 그 달의 줄을 만듭니다">
            <button type="button" class="tool-copy-all" data-kol="addMonth">
              <i data-lucide="calendar-plus"></i>달 추가</button>
          </span>
        </div>
        ${noteLine()}
      </div>
      ${listCard()}`;
    lucide.createIcons();
  };

  /* 글자를 칠 때마다 화면을 통째로 다시 그리면 적고 있던 칸에서 커서가 튄다.
     그래서 숫자를 적을 때는 **셈해서 보여 주는 자리만** 갈아 끼운다. */
  const repaint = (want) => {
    const row = rowOf(want);
    if (!row) return;
    const put = (key, html) => {
      const at = kolLiveView.querySelector(`[data-kol-out="${key}"]`);
      if (at) at.innerHTML = html;
    };
    PHASES.forEach(([key]) => {
      // 파일에서 온 칸은 적는 칸이 아니라 글자다 — 여기서 같이 갈아 끼운다
      FIELDS.forEach(([name, , kind]) => {
        if (!isAuto(name)) return;
        const value = row.phases[key][name];
        put(`${key}:${name}`, kind === 'won' ? money(value) : count(value));
      });
      put(`${key}:cps`, money(cps(row.phases[key])));
      put(`${key}:cpa`, money(cpa(row.phases[key])));
      put(`${key}:cvr`, rate(cvr(row.phases[key])));
    });
    const one = sumOf(row);
    FIELDS.forEach(([name, , kind]) => put(`sum:${name}`, kind === 'won' ? money(one[name]) : count(one[name])));
    put('sum:cps', money(cps(one)));
    put('sum:cpa', money(cpa(one)));
    put('sum:cvr', rate(cvr(one)));
    swap(kolLiveView.querySelector('.kol-hero'), heroBox(row));
    swap(kolLiveView.querySelector(`tr[data-kol-row="${want}"]`), listRow(row));
    swap(kolLiveView.querySelector('.kol-total'), totalRow());
    lucide.createIcons();
  };

  // ── 담기 · 읽기 ─────────────────────────────────────────────────
  // 손을 뗀 뒤 한 번만 보낸다. 단추를 안 눌러도 잃지 않게 해 두는 안전망이다.
  const dirty = new Set();
  let saveTimer = 0;
  const flush = () => {
    const list = Array.from(dirty);
    dirty.clear();
    if (!list.length) return Promise.resolve();
    return Promise.all(list.map((want) => {
      const row = rowOf(want);
      if (!row) return null;
      return askSheet({ action: 'kolPut', month: want, day: row.day || '', promo: row.promo || '',
        phases: row.phases, pre: row.pre || {}, media: mediaRows(row), mediaFrom: row.mediaFrom || null, by: '' })
        .then((body) => {
          row.updatedAt = body.savedAt || row.updatedAt;
          note = `${monthLabel(want)} 저장했습니다`;
          error = '';
        })
        .catch((reason) => {
          error = /모르는 요청/.test(reason.message)
            ? `저장하지 못했습니다 — Apps Script 를 새 버전으로 다시 배포해 주세요 (${reason.message})`
            : `저장하지 못했습니다 — ${reason.message}`;
        });
    })).then(paintNote);
  };
  const save = (want) => {
    dirty.add(want);
    window.clearTimeout(saveTimer);
    saveTimer = window.setTimeout(flush, 1500);
  };
  const saveNow = () => {
    window.clearTimeout(saveTimer);
    return flush();
  };

  const addMonth = (want, day) => {
    const already = rowOf(want);
    if (already) {
      // 이미 있는 달이다. 일자를 아직 안 적어 두었으면 이번에 고른 날을 넣어 준다
      // (적어 둔 날은 덮지 않는다 — 고치려던 것인지 알 수 없다).
      if (day && !already.day) { already.day = day; save(want); }
      opened = want;
      note = `${monthLabel(want)} 는 이미 있습니다`;
      render();
      return;
    }
    months.push({ month: want, day: day || '', promo: '', phases: blankPhases(),
      media: [], mediaFrom: null, updatedBy: '', updatedAt: '' });
    sortMonths();
    opened = want;                 // 새로 만든 달은 펼쳐 둔다 — 바로 적기 시작하게
    note = `${monthLabel(want)}${day ? ` (${dayLabel(day)})` : ''} 를 만들었습니다`;
    error = '';
    render();
    save(want);
  };

  const dropMonth = (want) => {
    const row = rowOf(want);
    if (!row) return;
    const one = sumOf(row);
    const what = one.spend || one.revenue || one.orders
      ? `광고비 ${won(one.spend)} · 매출 ${won(one.revenue)} · 주문수 ${num(one.orders)}`
      : '아직 아무것도 안 적은 달입니다';
    if (!window.confirm(`${monthLabel(want)} 을 통째로 지웁니다.\n\n${what}\n\n되돌릴 수 없습니다. 지울까요?`)) return;
    dirty.delete(want);            // 지운 뒤에 자동 저장이 되살아나면 안 된다
    window.clearTimeout(saveTimer);
    months = months.filter((line) => line.month !== want);
    if (opened === want) opened = '';
    render();
    askSheet({ action: 'kolDrop', month: want, by: '' })
      .then(() => { note = `${monthLabel(want)} 를 지웠습니다`; error = ''; paintNote(); })
      .catch((reason) => { error = `지우지 못했습니다 — ${reason.message}`; paintNote(); });
  };

  const excelText = () => {
    const head = ['달', '일자', '프로모션', '총 광고비', '총 매출', '총 주문수', '총 CPS', '총 ROAS',
      '총 CPA(사전알림)', '사전알림구매률', '사전알림신청률'];
    const lines = [head.join('\t')];
    months.forEach((row) => {
      const one = sumOf(row);
      const done = (value) => (Number.isFinite(value) ? Math.round(value) : '');
      const part = (value) => (Number.isFinite(value) ? perfRoas(value) : '');
      lines.push([monthLabel(row.month), row.day || '', row.promo || '', one.spend, one.revenue, one.orders,
        done(cps(one)), part(roas(one)), done(cpa(one)), part(buyRate(one)), part(askRate(one))].join('\t'));
    });
    return lines.join('\n');
  };

  const load = () => {
    error = '';
    if (!months.length) status = 'loading';
    render();
    askSheet({ action: 'kolGet' })
      .then((body) => {
        months = (body.months || []).map((row) => ({
          month: String(row.month || '').slice(0, 7),
          day: String(row.day || ''),
          promo: String(row.promo || ''),
          phases: usePhases(row.phases),
          pre: (row.pre && typeof row.pre === 'object') ? row.pre : {},
          media: Array.isArray(row.media) ? row.media : [],
          mediaFrom: row.mediaFrom || null,
          updatedBy: row.updatedBy || '',
          updatedAt: row.updatedAt || '',
        })).filter((row) => row.month).map(syncAuto);   // 담긴 값과 올린 파일이 어긋나 있으면 파일을 따른다
        sortMonths();
        sheetUrl = body.url || sheetUrl;
        status = 'ready';
        // 아직 한 달도 없으면 이 달 판을 하나 깔아 둔다 — 빈 화면에서 시작하지 않게
        if (!months.length) { addMonth(thisMonth); return; }
        if (opened && !rowOf(opened)) opened = '';
        render();
      })
      .catch((reason) => {
        status = 'ready';
        error = /모르는 요청/.test(reason.message)
          ? `읽지 못했습니다 — Apps Script 를 새 버전으로 다시 배포해 주세요 (${reason.message})`
          : `읽지 못했습니다 — ${reason.message}`;
        render();
      });
  };

  // ── 손놀림 ──────────────────────────────────────────────────────
  kolLiveView.addEventListener('click', (event) => {
    const hit = event.target.closest('[data-kol]');
    if (hit && hit.tagName !== 'INPUT') {
      const what = hit.dataset.kol;
      if (what === 'toggle') {
        opened = opened === hit.dataset.month ? '' : hit.dataset.month;
        render();
        return;
      }
      if (what === 'save') { saveNow(); return; }
      if (what === 'reload') { saveNow().then(load); return; }
      if (what === 'sheetOpen') { window.open(sheetUrl || SHEET_URL, '_blank', 'noopener'); return; }
      if (what === 'dropMonth') { dropMonth(opened); return; }
      if (what === 'promoEdit' || what === 'dayEdit') {
        editAt = { month: hit.dataset.month, field: what === 'promoEdit' ? 'promo' : 'day' };
        paintRow(editAt.month);
        focusCell(editAt.month, editAt.field === 'promo' ? '.kol-promo-in' : '.kol-day-in');
        return;
      }
      if (what === 'mediaPick' || what === 'mediaMore') {
        // 파일 고르개는 숨겨 두고 단추로 연다 (칸 모양이 브라우저마다 달라 보기 흉하다)
        const box = kolLiveView.querySelector(`[data-kol="mediaFile"][data-month="${hit.dataset.month}"]`);
        if (!box) return;
        // 고르개는 하나다. 다시 올리기인지 더하기인지만 적어 두고 연다.
        box.dataset.mode = what === 'mediaMore' ? 'more' : 'fresh';
        box.click();
        return;
      }
      if (what === 'mediaAdd') {
        const row = rowOf(hit.dataset.month);
        if (!row) return;
        if (!row.media) row.media = [];
        /* 빈 줄 하나를 넣는다. 단계는 마지막 줄의 것을 이어받는다 —
           대개 같은 단계에 여러 매체를 이어 적기 때문이다. */
        const tail = row.media.length ? row.media[row.media.length - 1].phase : '';
        row.media.push({ phase: tail || MEDIA_PHASES[0], name: '',
          spend: 0, imp: 0, clk: 0, conv: 0, hand: 1 });
        row.media = mediaSort(row.media);
        syncAuto(row);             // 단계별 광고비 · 클릭수는 이 목록에서 나온다
        note = `${monthLabel(row.month)} 매체별 결과에 빈 줄을 넣었습니다 — 매체 이름과 숫자를 적어 주세요`;
        error = '';
        render();
        // 막 만든 칸에 커서를 둔다 (이름이 비어 있는 줄이 그것이다)
        const empty = Array.from(kolLiveView.querySelectorAll('.kol-hand input[data-kol-mn]'))
          .filter((box) => !box.value)[0];
        if (empty) empty.focus();
        save(row.month);
        return;
      }
      if (what === 'mediaDrop') {
        const row = rowOf(hit.dataset.month);
        if (!row || !row.media) return;
        row.media.splice(Number(hit.dataset.at), 1);
        syncAuto(row);
        note = `${monthLabel(row.month)} 매체별 결과에서 한 줄을 뺐습니다`;
        error = '';
        render();
        save(row.month);
        return;
      }
      if (what === 'mediaClear') {
        const row = rowOf(hit.dataset.month);
        if (!row) return;
        row.media = [];
        row.mediaFrom = null;
        note = `${monthLabel(row.month)} 매체별 결과를 지웠습니다`;
        error = '';
        render();
        save(row.month);
        return;
      }
      if (what === 'excel') {
        perfDownload(`KOL라이브_결과_${perfYmd(new Date())}.csv`, excelText());
        return;
      }
      if (what === 'addMonth') {
        const box = kolLiveView.querySelector('[data-kol="newMonth"]');
        const day = String((box && box.value) || '').slice(0, 10);
        if (!/^\d{4}-\d{2}-\d{2}$/.test(day)) {
          error = '날짜를 골라 주세요 (2026-09-12 처럼).';
          paintNote();
          return;
        }
        error = '';
        addMonth(day.slice(0, 7), day);
        return;
      }
    }
    // 줄 아무 데나 눌러도 펼쳐진다. 다만 적는 칸(프로모션명)은 빼 둔다 —
    // 누르면 다시 그려져 치려던 칸이 갈리고 커서가 사라진다.
    if (event.target.closest('input, select, textarea')) return;
    const line = event.target.closest('[data-kol-row]');
    if (line) {
      opened = opened === line.dataset.kolRow ? '' : line.dataset.kolRow;
      render();
    }
  });

  // 치는 동안에는 셈한 자리만 따라 바뀐다. 수식('=35000*12')은 칸을 떠날 때 센다.
  const readCell = (hit) => {
    const row = rowOf(hit.dataset.month);
    if (!row) return null;
    const value = numValue(hit.value);
    hit.classList.toggle('is-bad', value === null);
    if (value === null) return null;        // 못 센 수식은 그대로 두고 빨간 칸을 남긴다
    row.phases[hit.dataset.phase][hit.dataset.field] = value;
    return row;
  };

  kolLiveView.addEventListener('input', (event) => {
    /* 손으로 적는 매체 줄. 적는 동안에는 담기만 하고 다시 그리지 않는다 —
       한 글자마다 표를 다시 그리면 커서가 칸 밖으로 튀어 적을 수가 없다.
       셈한 칸 · 종합은 손을 뗄 때(change) 다시 그린다. */
    const hand = event.target.closest('[data-kol-mn],[data-kol-mv]');
    if (hand) {
      const row = rowOf(hand.dataset.month);
      const one = row && (row.media || [])[Number(hand.dataset.at)];
      if (!one) return;
      if (hand.hasAttribute('data-kol-mn')) {
        one.name = hand.value;
        save(row.month);
        return;
      }
      const value = numValue(hand.value);
      hand.classList.toggle('is-bad', value === null);
      if (value === null) return;      // 못 센 수식은 그대로 두고 빨간 칸만 남긴다
      one[hand.dataset.field] = value;
      save(row.month);
      return;
    }
    const named = event.target.closest('[data-kol-promo]');
    if (named) {
      const row = rowOf(named.dataset.month);
      if (!row) return;
      row.promo = named.value;
      save(row.month);
      return;
    }
    const hit = event.target.closest('[data-kol-in]');
    if (!hit) return;
    const row = readCell(hit);
    if (!row) return;
    repaint(row.month);
    save(row.month);
  });

  kolLiveView.addEventListener('change', (event) => {
    const pre = event.target.closest('[data-kol-pre]');
    if (pre) {
      const row = rowOf(pre.dataset.month);
      if (!row) return;
      if (!row.pre) row.pre = {};
      const text = String(pre.value || '').replace(/[,\s\u20a9원]/g, '').trim();
      row.pre[pre.dataset.field] = text === '' ? '' : (Number(text) || 0);
      render();   // 적은 값으로 CVR · CPA · 비율이 그 자리에서 다시 셈해진다
      save(row.month);
      return;
    }
    const item = event.target.closest('[data-kol-list]');
    if (item) {
      const row = rowOf(item.dataset.month);
      if (!row) return;
      if (!row.pre) row.pre = {};
      const key = item.dataset.list;
      const list = Array.isArray(row.pre[key]) ? row.pre[key].slice() : [];
      const at = Number(item.dataset.at);
      while (list.length <= at) list.push({ name: '', count: '' });
      const text = String(item.value || '').replace(/[,\s\u20a9원]/g, '').trim();
      if (item.dataset.part === 'name') list[at].name = String(item.value || '').trim();
      else list[at].count = text === '' ? '' : (Number(text) || 0);
      /* 이름도 수도 없는 줄은 뺀다 — 맨 아래 빈 줄에 적었다 지우면 빈 줄이 쌓인다.
         맨 끝 줄만 보지 않고 다 훑는다 (가운데 줄을 지웠을 때도 정리되게). */
      row.pre[key] = list.filter((one) => String(one.name || '').trim() !== '' || one.count !== '');
      render();
      save(row.month);
      return;
    }
    const phase = event.target.closest('[data-kol-mp]');
    if (phase) {
      const row = rowOf(phase.dataset.month);
      const one = row && (row.media || [])[Number(phase.dataset.at)];
      if (!one) return;
      one.phase = phase.value;
      row.media = mediaSort(row.media);   // 단계가 바뀌었으니 자리를 다시 잡는다
      syncAuto(row);                       // 줄이 옮겨 갔으니 단계별 표도 따라간다
      render();
      save(row.month);
      return;
    }
    const typed = event.target.closest('[data-kol-mn],[data-kol-mv]');
    if (typed) {
      // 손을 뗐다. 셈한 칸 · 단계 종합 · total 을 다시 그린다 (값은 이미 담겨 있다)
      const row = rowOf(typed.dataset.month);
      if (!row) return;
      syncAuto(row);             // 단계별 광고비 · 클릭수도 이 줄을 더해 다시 낸다
      render();
      save(row.month);
      return;
    }
    const file = event.target.closest('[data-kol="mediaFile"]');
    if (file) {
      const row = rowOf(file.dataset.month);
      const picked = Array.from(file.files || []);
      file.value = '';                      // 같은 파일을 다시 골라도 change 가 오게
      if (!row || !picked.length) return;
      const more = file.dataset.mode === 'more';
      /* 같은 파일을 두 번 더하면 광고비가 두 배가 되는데 화면만 봐서는 알 수가 없다.
         그래서 **이름이 같은 파일은 건너뛰고** 무엇을 건너뛰었는지 알려 준다.
         [파일 다시 올리기] 는 갈아 끼우는 것이라 이 검사를 하지 않는다. */
      const already = more ? ((row.mediaFrom || {}).files || []) : [];
      const twice = picked.filter((one) => already.indexOf(one.name) >= 0).map((one) => one.name);
      const wanted = picked.filter((one) => already.indexOf(one.name) < 0);
      if (!wanted.length) {
        error = `이미 올린 파일입니다 — ${twice.join(' · ')}`;
        render();
        return;
      }
      const bad = [];
      Promise.all(wanted.map((one) => mediaRead(one)
        .catch((reason) => { bad.push(`${one.name} — ${reason.message}`); return null; })))
        .then((packs) => {
          const good = packs.filter(Boolean);
          if (good.length) {
            // 더하기면 그려 둔 줄 위에 얹고, 아니면 이번 파일들로 갈아 끼운다
            row.media = mediaPack(good, more ? mediaRows(row) : null);
            row.mediaFrom = { files: already.concat(good.map((one) => one.name)),
              at: new Date().toISOString() };
            syncAuto(row);              // 단계별 표의 광고비 · 클릭수를 올린 값으로 맞춘다
            note = more
              ? `${monthLabel(row.month)} 매체별 결과에 파일 ${good.length}개를 더했습니다`
              : `${monthLabel(row.month)} 매체별 결과를 파일 ${good.length}개에서 읽었습니다`;
            save(row.month);
          }
          const notes = [];
          if (bad.length) notes.push(`못 읽은 파일 ${bad.length}개 — ${bad.join(' · ')}`);
          if (twice.length) notes.push(`이미 올린 파일은 건너뛰었습니다 — ${twice.join(' · ')}`);
          error = notes.join(' / ');
          render();
        });
      return;
    }
    const named = event.target.closest('[data-kol-promo]');
    const dated = event.target.closest('[data-kol-day]');
    if (named || dated) {
      const box = named || dated;
      const row = rowOf(box.dataset.month);
      if (!row) return;
      if (named) row.promo = box.value.trim();
      else row.day = box.value.slice(0, 10);
      editAt = { month: '', field: '' };       // 담고 나면 칸을 닫는다
      paintRow(row.month);
      save(row.month);
      saveNow();
      return;
    }
    const hit = event.target.closest('[data-kol-in]');
    if (!hit) return;
    const row = readCell(hit);
    if (!row) return;
    const value = row.phases[hit.dataset.phase][hit.dataset.field];
    hit.value = value ? commaNum(value) : '';
    repaint(row.month);
    save(row.month);
  });

  // 메뉴에 들어올 때 한 번만 부른다
  let kolLoaded = false;
  const openKolOnce = () => {
    if (kolLoaded || kolLiveView.hidden) return;
    kolLoaded = true;
    load();
  };
  new MutationObserver(openKolOnce).observe(kolLiveView, { attributes: true, attributeFilter: ['hidden'] });
  openKolOnce();
}

// ── GFA 적재가 멈췄으면 알린다 (워크스페이스에 들어올 때 한 번) ──────────
// 네이버 GFA 만 공개 API 가 없어, 어느 PC 가 하루 세 번 스크래퍼를 돌려 줘야 숫자가 들어온다.
// 그 PC 의 크롬이 닫히거나 네이버 로그인이 풀리면 **조용히** 멈춘다 — 예약 작업은 꼬박꼬박
// 도는데 매번 실패만 한다. 로그를 열어 보기 전에는 알 수가 없어, 2026-10 에 일주일을
// 그렇게 흘렸다 (그 사이 10/09 오후치는 7일 창 밖으로 밀려 따로 메워야 했다).
//
// 그래서 들어올 때 한 번 묻고, 하루 넘게 안 들어왔으면 팝업으로 알린다.
// 고치는 사람이 따로 있어서, 무엇을 눌러야 하는지까지 팝업에 적어 둔다.
const GFA_STALE_HOURS = 24;
const GFA_HUSH_KEY = 'minix-gfa-hush-v1';      // '오늘은 그만 보기' — 날짜 한 줄만 담는다

/* 누구에게 띄울지. 적재 PC 를 돌리는 사람만 보면 된다 — 그 PC 가 없는 사람은
   팝업을 봐도 할 수 있는 일이 없어 잔소리가 된다.
   여기에 메일을 더하면 그 사람에게도 뜬다. **목록을 비우면 미닉스 계정 모두에게** 뜬다. */
const GFA_WATCHERS = ['o_hy@athomecorp.com', 'k_jb@athomecorp.com'];

const gfaWho = () => {
  try {
    const user = firebase.auth().currentUser;
    if (user && user.email) return String(user.email).toLowerCase();
  } catch { /* 로그인을 아직 못 읽었다 */ }
  const line = document.querySelector('#side-mail');     // 왼쪽 아래에 적히는 그 메일
  return String((line && line.textContent) || '').trim().toLowerCase();
};

// 누구인지 못 읽으면 띄우지 않는다 (틀 안에서 열면 그렇다 — 거기선 파이어베이스
// 로그인을 안 쓴다). '나만 본다' 가 뜻이라, 모를 때는 안 띄우는 쪽이 맞다.
const gfaMine = () => {
  if (!GFA_WATCHERS.length) return true;
  const who = gfaWho();
  return !!who && GFA_WATCHERS.indexOf(who) >= 0;
};

const gfaDay = () => {
  // sv-SE 로 뽑으면 YYYY-MM-DD 다 (보는 사람의 시간대로)
  try { return new Date().toLocaleDateString('sv-SE'); } catch { return String(new Date().getDate()); }
};
const gfaHushed = () => {
  try { return localStorage.getItem(GFA_HUSH_KEY) === gfaDay(); } catch { return false; }
};
const gfaHush = () => {
  try { localStorage.setItem(GFA_HUSH_KEY, gfaDay()); } catch { /* 거들기다 */ }
};

const gfaWhen = (iso) => {
  const when = new Date(iso);
  if (!iso || Number.isNaN(when.getTime())) return '기록 없음';
  return when.toLocaleString('ko-KR',
    { month: 'numeric', day: 'numeric', hour: '2-digit', minute: '2-digit' });
};

// 몇 시간째인지 사람 말로. 하루가 넘으면 날로 센다.
const gfaGap = (hours) => (hours >= 48 ? `${Math.floor(hours / 24)}일`
  : hours >= 24 ? '하루' : `${hours}시간`);

const gfaShow = (body) => {
  if (document.querySelector('.gfa-stale')) return;         // 이미 떠 있다
  const box = document.createElement('div');
  box.className = 'gfa-stale';
  box.innerHTML = `<div class="gfa-stale-card" role="alertdialog" aria-labelledby="gfa-stale-title">
      <div class="gfa-stale-mark"><i data-lucide="alert-triangle"></i></div>
      <h2 id="gfa-stale-title">네이버 GFA 성과가 <b class="gfa-stale-gap"></b>째 안 들어오고 있습니다</h2>
      <p class="gfa-stale-when">마지막 적재 <b class="gfa-stale-at"></b></p>
      <p class="gfa-stale-why">GFA 는 공개 API 가 없어 <b>적재 PC</b> 가 하루 세 번 받아 와야 합니다.
        그 PC 의 크롬이 닫혔거나 네이버 로그인이 풀린 것입니다 —
        <b>매체별 성과 · 소재별 결과의 네이버 숫자가 그만큼 비어 있습니다.</b></p>
      <ol class="gfa-stale-how">
        <li>적재 PC 에서 <b>gfa_login.bat</b> → 네이버 로그인
          (<b>'로그인 상태 유지' 체크</b>) → <b>그 크롬 창을 닫지 말고 최소화</b></li>
        <li><b>gfa_load.bat</b> 을 두 번 누르기 (30초~1분)</li>
        <li>이 화면을 새로고침</li>
      </ol>
      <p class="gfa-stale-note">며칠 넘게 멈춰 있었으면 2번만으로는 모자랍니다 (한 번에 최근 7일만 받습니다).
        자세한 순서는 적재 폴더의 <b>GFA적재-읽어주세요.txt</b> 에 있습니다.</p>
      <div class="gfa-stale-acts">
        <button type="button" class="gfa-stale-hush">오늘은 그만 보기</button>
        <button type="button" class="gfa-stale-close">닫기</button>
      </div>
    </div>`;

  // 숫자 · 날짜는 글자로 넣는다 (덧붙이는 자리에 꺾쇠가 섞여도 안전하게)
  box.querySelector('.gfa-stale-gap').textContent = gfaGap(body.hours);
  box.querySelector('.gfa-stale-at').textContent = gfaWhen(body.loadedAt);

  const shut = () => { box.remove(); document.documentElement.classList.remove('is-gfa-stale'); };
  box.querySelector('.gfa-stale-close').addEventListener('click', shut);
  box.querySelector('.gfa-stale-hush').addEventListener('click', () => { gfaHush(); shut(); });
  box.addEventListener('click', (event) => { if (event.target === box) shut(); });
  document.addEventListener('keydown', function escOnce(event) {
    if (event.key !== 'Escape') return;
    document.removeEventListener('keydown', escOnce);
    shut();
  });

  document.body.appendChild(box);
  document.documentElement.classList.add('is-gfa-stale');
  try { lucide.createIcons(); } catch { /* 아이콘은 거들기다 */ }
};

const gfaWatch = () => {
  if (gfaHushed() || !gfaMine()) return;
  askSheet({ action: 'naverFresh' })
    .then((body) => {
      if (!body || typeof body.hours !== 'number') return;   // 적재 기록이 아예 없으면 조용히 둔다
      if (body.hours < GFA_STALE_HOURS) return;
      gfaShow(body);
    })
    .catch(() => { /* 로그인 전이거나 시트가 느린 것이다. 알림 때문에 화면을 막지 않는다 */ });
};

/* 눈으로 한 번 보려고 둔 길. 주소에 ?gfa-demo=1 을 붙이면 그 자리에서 띄운다.
   (숫자를 적으면 그만큼 멈춘 것으로 친다 — ?gfa-demo=72 면 사흘)
   진짜로 멈출 때까지 기다리지 않고 글 · 모양 · 단추를 확인할 수 있어야 한다.
   시트에 묻지 않으므로 적재가 멀쩡해도 뜬다. */
const gfaDemo = () => {
  let found = '';
  try { found = new URLSearchParams(location.search).get('gfa-demo') || ''; } catch { found = ''; }
  if (!found) return;
  const hours = Number(found) > 1 ? Number(found) : 30;
  gfaShow({ hours: hours, loadedAt: new Date(Date.now() - hours * 3600000).toISOString() });
};

window.setTimeout(gfaDemo, 600);
// 로그인이 끝나고 화면이 자리를 잡은 뒤에 묻는다 (첫 화면 그리기와 겹치지 않게)
window.setTimeout(gfaWatch, 4000);
