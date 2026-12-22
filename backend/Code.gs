/**
 * 이은정 과학 연구소 대시보드 - 공용 백엔드
 * 이 코드를 구글 시트의 확장 프로그램 > Apps Script 에 붙여넣고
 * "배포 > 새 배포 > 웹 앱"으로 배포하세요.
 * (실행 계정: 나 / 액세스 권한: 전체)
 */

const SHEET_NAME = 'Links';
const PW_PROP = 'ADMIN_PW';

// 처음 실행될 때 시트가 비어있으면 아래 기본 자료로 자동 채워집니다.
const SEED = [
  {id:'b-cho6-q1', grade:'초6', type:'quiz', title:'지구의 운동', unit:'4단원', url:'https://eunjungcheer-collab.github.io/6-4/'},
  {id:'b-jung1-v1', grade:'중1', type:'video', title:'중1 과학 전체 강의', unit:'', url:'https://youtube.com/playlist?list=PLwAliv9fb_U5gpPKSc7s4hugcM4qrhp2s&si=qGxBhfQYCc0kV_eO'},
  {id:'b-jung2-v1', grade:'중2', type:'video', title:'중2 과학 전체 강의', unit:'', url:'https://youtube.com/playlist?list=PLwAliv9fb_U7W4fqFFSfBADt3aMi9ti0-&si=IlQqBiLzH7Y5vnYk'},
  {id:'b-jung2-q1', grade:'중2', type:'quiz', title:'물질의 특성', unit:'1단원', url:'https://eunjungcheer-collab.github.io/2-1'},
  {id:'b-jung2-q2', grade:'중2', type:'quiz', title:'지권의 변화', unit:'2단원', url:'https://eunjungcheer-collab.github.io/2-2'},
  {id:'b-jung2-q4', grade:'중2', type:'quiz', title:'물질의 구성', unit:'4단원', url:'https://eunjungcheer-collab.github.io/2-4'},
  {id:'b-jung2-q5', grade:'중2', type:'quiz', title:'식물의 구성', unit:'5단원', url:'https://eunjungcheer-collab.github.io/2-5'},
  {id:'b-jung2-q6a', grade:'중2', type:'quiz', title:'소화', unit:'6단원', url:'https://eunjungcheer-collab.github.io/2-6-1'},
  {id:'b-jung2-q6b', grade:'중2', type:'quiz', title:'순환', unit:'6단원', url:'https://eunjungcheer-collab.github.io/2-6-2/'},
  {id:'b-jung2-q6c', grade:'중2', type:'quiz', title:'호흡', unit:'6단원', url:'https://eunjungcheer-collab.github.io/2-6-3'},
  {id:'b-jung2-q6d', grade:'중2', type:'quiz', title:'배설', unit:'6단원', url:'https://eunjungcheer-collab.github.io/2-6-4'},
  {id:'b-jung2-q7', grade:'중2', type:'quiz', title:'전기와 자기', unit:'7단원', url:'https://eunjungcheer-collab.github.io/2-7'},
  {id:'b-jung2-q8', grade:'중2', type:'quiz', title:'별과 우주', unit:'8단원', url:'https://eunjungcheer-collab.github.io/2-8'},
  {id:'b-jung3-v1', grade:'중3', type:'video', title:'중3 과학 전체 강의 (2015개정)', unit:'', url:'https://youtube.com/playlist?list=PLwAliv9fb_U4XHvUDsPB8NefoLyFWrDD9&si=5wO92vmbUrLajKT7'},
  {id:'b-common-v1', grade:'공통과학1', type:'video', title:'공통과학1 전체 강의', unit:'', url:'https://youtube.com/playlist?list=PLwAliv9fb_U4ofROEkSm_e_VXYC66ZQhk&si=RJFvXA2Nyo3UR1H3'},
  {id:'b-common-v2', grade:'공통과학2', type:'video', title:'공통과학2 전체 강의', unit:'', url:'https://youtube.com/playlist?list=PLwAliv9fb_U5_iXfHj1i2h4l84OVFPVqI&si=-b9n4slz8bWC2a6p'},
  {id:'b-interview-q1', grade:'구술면접', type:'quiz', title:'과학교과 구술면접 연습', unit:'면접', url:'https://eunjungcheer-collab.github.io/interviewgms/'}
];

function getSheet_() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  let sh = ss.getSheetByName(SHEET_NAME);
  if (!sh) sh = ss.insertSheet(SHEET_NAME);
  return sh;
}

function ensureSeeded_() {
  // LockService prevents two near-simultaneous requests from both seeding
  // and creating duplicate rows.
  const lock = LockService.getScriptLock();
  lock.waitLock(10000);
  try {
    const sh = getSheet_();
    if (sh.getLastRow() < 1) {
      sh.appendRow(['id', 'grade', 'type', 'title', 'unit', 'url', 'deleted', 'order', 'sso']);
    }
    if (sh.getLastRow() === 1) {
      // group-local sequential order per (grade+type), matching SEED order
      const counters = {};
      SEED.forEach(function (item) {
        const key = item.grade + '|' + item.type;
        const n = (counters[key] || 0) + 1;
        counters[key] = n;
        sh.appendRow([item.id, item.grade, item.type, item.title, item.unit || '', item.url, 'FALSE', n * 10]);
      });
    }
  } finally {
    lock.releaseLock();
  }
}

function readAll_() {
  ensureSeeded_();
  const sh = getSheet_();
  const values = sh.getDataRange().getValues();
  const rows = values.slice(1);
  return rows
    .filter(function (r) { return String(r[6]).toUpperCase() !== 'TRUE'; })
    .map(function (r) {
      return { id: r[0], grade: r[1], type: r[2], title: r[3], unit: unitText_(r[4]), url: r[5], order: (r[7] === '' || r[7] === undefined) ? 0 : Number(r[7]), ssoOff: String(r[8] || '').toUpperCase() === 'OFF' };
    });
}

function findRowIndexById_(sh, id) {
  const values = sh.getDataRange().getValues();
  for (let i = 1; i < values.length; i++) {
    if (values[i][0] === id) return i + 1; // 1-based row number
  }
  return -1;
}

function jsonOut_(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(ContentService.MimeType.JSON);
}

function getPassword_() {
  return PropertiesService.getScriptProperties().getProperty(PW_PROP) || '0000';
}

/**
 * 중복된 id 행을 정리하는 일회성 함수입니다.
 * Apps Script 편집기 상단에서 함수 목록을 'dedupeLinks'로 선택하고
 * ▶ 실행 버튼을 한 번만 눌러주세요. (같은 id가 여러 줄이면 첫 번째 줄만 남기고 나머지는 삭제됩니다)
 */
function dedupeLinks() {
  const sh = getSheet_();
  const values = sh.getDataRange().getValues();
  if (values.length < 2) return;
  const header = values[0];
  const seen = {};
  const keepRows = [header];
  for (let i = 1; i < values.length; i++) {
    const row = values[i];
    const id = row[0];
    if (!id) continue;
    if (seen[id]) continue;
    seen[id] = true;
    keepRows.push(row);
  }
  sh.clearContents();
  sh.getRange(1, 1, keepRows.length, header.length).setValues(keepRows);
  Logger.log('정리 완료: ' + (keepRows.length - 1) + '개 자료 남음');
}

/**
 * order 컬럼(H열)을 추가하고, 기존 자료들에게 현재 보이는 순서대로
 * 그룹(학년+종류)별 순번을 매겨주는 일회성 함수입니다.
 * 이미 운영 중인 시트에 order 컬럼이 없을 때 딱 한 번 실행하면 됩니다.
 * Apps Script 편집기 상단 함수 목록에서 'migrateAddOrderColumn'을 선택하고
 * ▶ 실행 버튼을 한 번만 눌러주세요. 실행 후에는 반드시 새 버전으로 재배포하세요.
 */
function migrateAddOrderColumn() {
  const sh = getSheet_();
  const values = sh.getDataRange().getValues();
  if (values.length < 1) return;
  const header = values[0];

  // 헤더에 order 컬럼이 없으면 추가
  let orderCol = header.indexOf('order');
  if (orderCol === -1) {
    orderCol = header.length; // 0-based index of new column
    sh.getRange(1, orderCol + 1).setValue('order');
  }

  const counters = {};
  for (let i = 1; i < values.length; i++) {
    const row = values[i];
    if (!row[0]) continue; // skip blank rows
    const grade = row[1];
    const type = row[2];
    const existing = row[orderCol];
    const key = grade + '|' + type;
    const n = (counters[key] || 0) + 1;
    counters[key] = n;
    if (existing === '' || existing === undefined || existing === null) {
      sh.getRange(i + 1, orderCol + 1).setValue(n * 10);
    }
  }
  Logger.log('order 컬럼 마이그레이션 완료');
}

function doGet(e) {
  ensureSeeded_();
  const action = (e.parameter && e.parameter.action) || 'list';
  if (action === 'list') {
    return jsonOut_({ ok: true, items: readAll_() });
  }
  return jsonOut_({ ok: false, error: 'unknown action' });
}

function doPost(e) {
  ensureSeeded_();
  let body = {};
  try {
    body = JSON.parse(e.postData.contents);
  } catch (err) {
    return jsonOut_({ ok: false, error: 'bad json' });
  }
  const action = body.action;
  const sh = getSheet_();

  // 학생 진행 기록(마지막으로 본 영상·퀴즈, 개인 D-DAY)을 서버에 저장해 다른 컴퓨터에서도 이어서 볼 수 있게 함
  if (action === 'getProgress') return jsonOut_(progressGet_(body));
  if (action === 'setProgress') return jsonOut_(progressSet_(body));
  if (action === 'listProgress') {
    if (body.password !== getPassword_()) return jsonOut_({ ok: false, error: 'wrong password' });
    return jsonOut_(progressList_());
  }

  if (action === 'checkPassword') {
    return jsonOut_({ ok: body.password === getPassword_() });
  }

  if (action === 'setPassword') {
    if (body.oldPassword !== getPassword_()) return jsonOut_({ ok: false, error: 'wrong password' });
    if (!body.newPassword || String(body.newPassword).length < 2) {
      return jsonOut_({ ok: false, error: 'invalid new password' });
    }
    PropertiesService.getScriptProperties().setProperty(PW_PROP, String(body.newPassword));
    return jsonOut_({ ok: true });
  }

  if (action === 'add') {
    if (body.password !== getPassword_()) return jsonOut_({ ok: false, error: 'wrong password' });
    const id = 'c-' + Date.now() + '-' + Math.random().toString(36).slice(2, 7);
    // new items sort after existing ones in their (grade+type) group
    const existing = readAll_().filter(function (l) { return l.grade === body.grade && l.type === body.type; });
    const maxOrder = existing.reduce(function (m, l) { return Math.max(m, l.order || 0); }, 0);
    const order = maxOrder + 10;
    sh.appendRow([id, body.grade, body.type, body.title, '', body.url, 'FALSE', order]);
    setUnitText_(sh, sh.getLastRow(), body.unit || '');
    return jsonOut_({
      ok: true,
      item: { id: id, grade: body.grade, type: body.type, title: body.title, unit: body.unit || '', url: body.url, order: order, ssoOff: false }
    });
  }

  if (action === 'update') {
    if (body.password !== getPassword_()) return jsonOut_({ ok: false, error: 'wrong password' });
    const rowIdx = findRowIndexById_(sh, body.id);
    if (rowIdx === -1) return jsonOut_({ ok: false, error: 'not found' });
    sh.getRange(rowIdx, 4).setValue(body.title); // title = column D
    if (body.unit !== undefined) {
      setUnitText_(sh, rowIdx, body.unit); // unit = column E
    }
    sh.getRange(rowIdx, 6).setValue(body.url);   // url   = column F
    return jsonOut_({ ok: true });
  }

  if (action === 'delete') {
    if (body.password !== getPassword_()) return jsonOut_({ ok: false, error: 'wrong password' });
    const rowIdx = findRowIndexById_(sh, body.id);
    if (rowIdx === -1) return jsonOut_({ ok: false, error: 'not found' });
    sh.getRange(rowIdx, 7).setValue('TRUE'); // deleted = column G (soft delete)
    return jsonOut_({ ok: true });
  }

  if (action === 'setSso') {
    // body: {password, id, off:true|false}  - off=true 이면 통합 로그인에서 제외(개별 로그인)
    if (body.password !== getPassword_()) return jsonOut_({ ok: false, error: 'wrong password' });
    const rowIdx = findRowIndexById_(sh, body.id);
    if (rowIdx === -1) return jsonOut_({ ok: false, error: 'not found' });
    if (!sh.getRange(1, 9).getValue()) sh.getRange(1, 9).setValue('sso'); // I열 머리글
    sh.getRange(rowIdx, 9).setValue(body.off ? 'OFF' : '');                // sso = column I
    return jsonOut_({ ok: true });
  }

  if (action === 'reorder') {
    // body: {password, id, direction: 'up'|'down'}
    if (body.password !== getPassword_()) return jsonOut_({ ok: false, error: 'wrong password' });
    const all = readAll_();
    const target = all.find(function (l) { return l.id === body.id; });
    if (!target) return jsonOut_({ ok: false, error: 'not found' });

    const group = all
      .filter(function (l) { return l.grade === target.grade && l.type === target.type; })
      .sort(function (a, b) { return (a.order || 0) - (b.order || 0); });

    const idx = group.findIndex(function (l) { return l.id === target.id; });
    const swapIdx = body.direction === 'up' ? idx - 1 : idx + 1;
    if (swapIdx < 0 || swapIdx >= group.length) {
      return jsonOut_({ ok: false, error: 'edge' });
    }
    const neighbor = group[swapIdx];

    const rowA = findRowIndexById_(sh, target.id);
    const rowB = findRowIndexById_(sh, neighbor.id);
    if (rowA === -1 || rowB === -1) return jsonOut_({ ok: false, error: 'not found' });

    sh.getRange(rowA, 8).setValue(neighbor.order || 0);
    sh.getRange(rowB, 8).setValue(target.order || 0);

    return jsonOut_({ ok: true });
  }

  return jsonOut_({ ok: false, error: 'unknown action' });
}


// '1-2' 같은 단원 값을 구글 시트가 날짜로 바꿔 저장하는 것을 막기 위해 E열을 '텍스트'로 저장
function setUnitText_(sh, row, val) {
  const c = sh.getRange(row, 5);
  c.setNumberFormat('@');
  c.setValue(String(val || ''));
}
// 이미 날짜로 바뀐 값은 '월-일'(예: 1-2)로 되돌려서 반환
function unitText_(v) {
  if (v instanceof Date) {
    return Utilities.formatDate(v, SpreadsheetApp.getActive().getSpreadsheetTimeZone(), 'M-d');
  }
  return v === undefined || v === null ? '' : v;
}


// ---------- 학생 진행 기록 (시트 'Progress': 이름 | 인증값(해시) | 데이터(JSON) | 수정시각) ----------
// 인증값은 학생 로그인 해시(이름:비밀번호의 SHA-256). 같은 이름이라도 해시가 다르면 읽기·쓰기 모두 거부.
function progressSheet_() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  let sh = ss.getSheetByName('Progress');
  if (!sh) {
    sh = ss.insertSheet('Progress');
    sh.getRange(1, 1, 1, 4).setValues([['name', 'hash', 'data', 'updated']]);
  }
  return sh;
}
function progressFind_(sh, name) {
  const vals = sh.getDataRange().getValues();
  for (let i = 1; i < vals.length; i++) {
    if (String(vals[i][0]).trim() === name) return { row: i + 1, hash: String(vals[i][1]), data: String(vals[i][2] || '') };
  }
  return null;
}
function progressGet_(b) {
  const name = String(b.name || '').trim(), h = String(b.h || '');
  if (!name || !h) return { ok: false, error: 'bad request' };
  const f = progressFind_(progressSheet_(), name);
  if (!f) return { ok: true, data: '' };
  if (f.hash !== h) return { ok: false, error: 'auth' };
  return { ok: true, data: f.data };
}
function progressSet_(b) {
  const name = String(b.name || '').trim(), h = String(b.h || '');
  const data = String(b.data || '');
  if (!name || !h || data.length > 40000) return { ok: false, error: 'bad request' };
  const lock = LockService.getScriptLock();
  lock.waitLock(10000);
  try {
    const sh = progressSheet_();
    const f = progressFind_(sh, name);
    const now = new Date();
    if (!f) {
      sh.appendRow([name, h, data, now]);
    } else if (f.hash !== h) {
      return { ok: false, error: 'auth' };
    } else {
      sh.getRange(f.row, 3, 1, 2).setValues([[data, now]]);
    }
    return { ok: true };
  } finally {
    lock.releaseLock();
  }
}

// 선생님용: 학생별 마지막 학습 기록 목록 (관리자 비밀번호 필요, 해시는 내보내지 않음)
function progressList_() {
  const vals = progressSheet_().getDataRange().getValues();
  const list = [];
  for (let i = 1; i < vals.length; i++) {
    if (!vals[i][0]) continue;
    let d = {};
    try { d = JSON.parse(String(vals[i][2] || '{}')); } catch (e) {}
    let done = 0;
    Object.keys(d.yt || {}).forEach(function (u) { done += Object.keys((d.yt[u] && d.yt[u].done) || {}).length; });
    const up = vals[i][3];
    list.push({ name: String(vals[i][0]), updated: up instanceof Date ? up.getTime() : 0, last: d.last || null, done: done });
  }
  return { ok: true, list: list };
}
