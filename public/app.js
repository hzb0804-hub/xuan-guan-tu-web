'use strict';
const { CELLS, MOVES, FACES, TRANSCRIPT, BANNERS } = window.BOARD;
const { NAME_JA, GLOSS_JA, GLOSS_ZH, GROUP_JA, FACE_JA, NOTE_ZH, SRC, toJaGlyph } = window.GLOSS || {};
const I18N = window.I18N || { STR: { zh: {}, ja: {} }, translateError: (m) => m, translateOnlineLog: (t) => t };
/* 界面语言：localStorage 持久化，默认中文。格名与面字的数据键恒为中文，
 * 日语只是呈现层（NAME_JA／FACE_JA 换字形），board.js 数据一字不动。 */
let lang = 'zh';
try { lang = localStorage.getItem('xg-lang') === 'ja' ? 'ja' : 'zh'; } catch { lang = 'zh'; }
function T(k) { const d = I18N.STR[lang] || {}; return d[k] !== undefined ? d[k] : (I18N.STR.zh[k] || k); }
function fmt(tpl, vars) { return String(tpl).replace(/\{(\w+)\}/g, (_, k) => (vars && vars[k] !== undefined ? vars[k] : '')); }
function dispName(x) { const n = typeof x === 'string' ? x : x.name; return lang === 'ja' ? ((NAME_JA && NAME_JA[n]) || n) : n; }
/* 古典引文在日语模式下按 JA_GLYPH 还原字体（简体转录→繁体原文），
 * 只换字形不改文；中文模式与 SRC 原始数据不动。 */
function jaGlyph(s) { return (typeof toJaGlyph === 'function') ? toJaGlyph(s) : s; }
function faceDisp(f) { return lang === 'ja' ? ((FACE_JA && FACE_JA[f]) || f) : f; }
const KIND_KEY = { '德': 'kindDe', '才': 'kindCai', '功': 'kindGong', '赃': 'kindZang' };
window.XG_T = (k) => T(k); // sound.js 的音效按钮标签借道取词
const BY_ID = {}; CELLS.forEach((c) => { BY_ID[c.id] = c; });
const COLORS = ['#a63a2e', '#2e5f5d', '#b98a2f', '#5d7a4e'];
/* 筹经济（与 server.js 同口径）：每人总本金50筹；对战电脑/联机开局
 * 每人10筹入彩池【本版拟补】，手筹40筹；见礼5筹【原版有据】；
 * 筹尽出局、胜者领池【本版拟补】。单人无对手，不设彩池与出局。 */
const START_CHIPS = 50, POOL_STAKE = 10, PLAY_CHIPS = START_CHIPS - POOL_STAKE, MEET_FEE = 5;
const $ = (s) => document.querySelector(s);

/* ---------- 格子图标（图画式简笔 SVG，按官职身份对应；纯呈现层） ---------- */
const ICON_PATHS = {
  robe: '<path d="M9 4 L4 7 L6 11 L6 20 L18 20 L18 11 L20 7 L15 4 Q12 7 9 4 Z"/><path d="M6 11 L18 11"/>',
  brush: '<path d="M17 3 L21 7 L12 16 L7 17 L8 12 Z"/><path d="M14 6 L18 10"/><path d="M7 17 L5 21 L9 20"/>',
  scroll: '<rect x="6" y="5" width="12" height="14" rx="1"/><path d="M6 5 Q3 5 3 8 Q3 11 6 11"/><path d="M18 19 Q21 19 21 16 Q21 13 18 13"/><path d="M9 9 L15 9 M9 13 L15 13"/>',
  book: '<path d="M5 4 Q8.5 2.5 12 4.5 Q15.5 2.5 19 4 L19 19 Q15.5 17.5 12 19 Q8.5 17.5 5 19 Z"/><path d="M12 4.5 L12 19"/>',
  flower: '<circle cx="12" cy="9" r="2.2"/><circle cx="7.5" cy="11" r="2"/><circle cx="16.5" cy="11" r="2"/><circle cx="9.5" cy="15" r="2"/><circle cx="14.5" cy="15" r="2"/><path d="M12 17 L12 21"/>',
  grain: '<path d="M12 21 L12 9"/><path d="M12 9 Q7 9 6.5 4.5 Q11 4.5 12 9 Z"/><path d="M12 9 Q17 9 17.5 4.5 Q13 4.5 12 9 Z"/><path d="M12 14 Q7.5 14 7 9.5 Q11.5 9.5 12 14 Z"/><path d="M12 14 Q16.5 14 17 9.5 Q12.5 9.5 12 14 Z"/>',
  hu: '<path d="M9 3 L15 3 L16 18 Q16 21 12 21 Q8 21 8 18 Z"/><path d="M9.5 7 L14.5 7"/>',
  flag: '<path d="M6 21 L6 3"/><path d="M6 4 L19 6.5 L6 10"/><path d="M10 5.2 L10 8.8"/>',
  hat: '<path d="M5 15 Q5 8 12 8 Q19 8 19 15 L19 16 L5 16 Z"/><path d="M5 12 L1.5 8 M19 12 L22.5 8"/><path d="M4 19 L20 19"/>',
  horse: '<path d="M4 15 Q4 9 10 8 L20 8"/><path d="M4 15 L20 15"/><path d="M7 15 L7 19 M17 15 L17 19"/><path d="M10 8 Q12 5 15 8"/>',
  seal: '<path d="M9 3 Q12 1.5 15 3 L15 7 L9 7 Z"/><rect x="6" y="7" width="12" height="11"/><path d="M9 21 L10.5 18 M15 21 L13.5 18 M12 21.5 L12 18"/>',
  jar: '<path d="M9 4 L15 4 L15 7 Q19 9 19 13 Q19 20 12 20 Q5 20 5 13 Q5 9 9 7 Z"/><path d="M8.5 4 L15.5 4"/>',
  path: '<path d="M5 21 Q9 14 6 9 Q4 5 8 3"/><path d="M19 21 Q15 15 18 10 Q20 6 16 3"/><path d="M9 21 L15 21"/>',
  abacus: '<rect x="3" y="5" width="18" height="14"/><path d="M3 10 L21 10"/><circle cx="8" cy="7.5" r="1.1"/><circle cx="12" cy="7.5" r="1.1"/><circle cx="16" cy="7.5" r="1.1"/><circle cx="8" cy="14.5" r="1.1"/><circle cx="12" cy="14.5" r="1.1"/><circle cx="16" cy="14.5" r="1.1"/>',
  bell: '<path d="M12 3 L12 5"/><path d="M8 5 Q5 10 5 14 L4 18 L20 18 L19 14 Q19 10 16 5 Z"/><path d="M4 18 L20 18"/><circle cx="12" cy="20.5" r="1.3"/>',
  sword: '<path d="M5 19 L15 9"/><path d="M15 9 L20 4 L19 10 L13 15"/><path d="M12 12 L15 15 M9 15 L12 18"/><path d="M4 16 L8 20"/>',
  ruler: '<path d="M4 4 L4 20 L20 20"/><path d="M4 12 L11 12 L11 20"/><path d="M8 16 L8 20 M15 16 L15 20"/>',
  tripod: '<path d="M6 8 L18 8 Q18 15 12 15 Q6 15 6 8 Z"/><path d="M4 8 L6 8 M18 8 L20 8"/><path d="M8 15 L7 20 M16 15 L17 20 M12 15.5 L12 20"/>',
  scale: '<path d="M12 4 L12 17"/><path d="M5 7 L19 7"/><path d="M5 7 L2.5 12 Q5 13.5 7.5 12 Z"/><path d="M19 7 L16.5 12 Q19 13.5 21.5 12 Z"/><path d="M8 20 L16 20 M12 17 L12 20"/>',
  xiezhi: '<path d="M12 4 L13.5 1.5"/><path d="M7 8 Q5 14 8 18 L16 18 Q19 14 17 8 Q15 5.5 12 5.5 Q9 5.5 7 8 Z"/><circle cx="9.8" cy="11" r=".9" fill="currentColor"/><circle cx="14.2" cy="11" r=".9" fill="currentColor"/><path d="M10 15 Q12 13.8 14 15"/><path d="M8 18 L8 20.5 M16 18 L16 20.5"/>',
  qilin: '<path d="M11 5 L9.5 2"/><path d="M6 10 Q4 16 7 19 L17 19 Q20 16 18 10"/><path d="M6 10 Q3 8 4.5 5.5 M18 10 Q21 8 19.5 5.5"/><circle cx="10" cy="12" r=".9" fill="currentColor"/><circle cx="14.5" cy="12" r=".9" fill="currentColor"/><path d="M9 16 Q12.5 14.8 15.5 16"/><path d="M8 19 L8 21 M16 19 L16 21"/>',
  bird: '<path d="M9 20 L10 13"/><path d="M10 13 Q6 10 8 6 Q9 3.5 12 4"/><path d="M12 4 Q16 3 18 6 L21 5 L18.5 8"/><path d="M10 13 Q14 12 15 8"/><path d="M9 20 L13 20 M10 13 L9.5 20"/>',
  belt: '<path d="M3 10 L21 10 L21 15 L3 15 Z"/><rect x="6" y="11" width="3.4" height="3"/><rect x="10.3" y="11" width="3.4" height="3"/><rect x="14.6" y="11" width="3.4" height="3"/>'
};
const ICON_BY_NAME = {
  '白丁': 'robe', '童生': 'brush', '案首': 'scroll', '监生': 'book', '秀才': 'flower', '廪生': 'grain',
  '贡生': 'book', '举人': 'flag', '解元': 'scroll', '进士': 'hu', '传胪': 'bell', '会元': 'scroll',
  '探花': 'flower', '榜眼': 'hat', '状元': 'hat', '驸马都尉': 'horse',
  '吏部尚书': 'seal', '户部尚书': 'abacus', '礼部尚书': 'bell', '兵部尚书': 'sword',
  '刑部尚书': 'tripod', '工部尚书': 'ruler', '吏部侍郎': 'seal', '大理寺卿': 'scale',
  '粮道': 'grain', '盐道': 'jar', '盐运判官': 'jar'
};
const ICON_BY_GROUP = {
  '出身': 'scroll', '县衙': 'seal', '儒学': 'book', '州府': 'seal', '盐运': 'jar', '道': 'path',
  '京县': 'seal', '顺天府': 'seal', '道司': 'path', '钦天监': 'bell', '京卿': 'belt',
  '臬司': 'xiezhi', '藩司': 'abacus', '督抚': 'flag', '翰林': 'scroll', '六部': 'hu',
  '国子监': 'book', '大理寺': 'scale', '都察院': 'xiezhi', '六科': 'scroll', '通政司': 'seal',
  '太常寺': 'bell', '光禄寺': 'jar', '太仆寺': 'horse', '鸿胪寺': 'flag',
  '内阁': 'belt', '三公': 'qilin'
};
/* 按官名前缀配图：六部各按部（吏印、户算盘、礼钟磬、兵剑、刑鼎、工规矩），
 * 翰林书卷、御史獬豸、五寺国子监各从其职掌——新格按此自动覆盖，不缺图标。 */
const ICON_BY_PREFIX = [
  ['吏部', 'seal'], ['户部', 'abacus'], ['礼部', 'bell'], ['兵部', 'sword'],
  ['刑部', 'tripod'], ['工部', 'ruler'], ['翰林', 'scroll'],
  ['监察御史', 'xiezhi'], ['左都御史', 'xiezhi'], ['左副都御史', 'xiezhi'], ['左佥都御史', 'xiezhi'],
  ['给事中', 'scroll'], ['通政使', 'seal'], ['大理寺', 'scale'], ['国子监', 'book'],
  ['太常寺', 'bell'], ['光禄寺', 'jar'], ['太仆寺', 'horse'], ['鸿胪寺', 'flag'],
  ['庶吉士', 'brush'], ['检讨', 'scroll'], ['编修', 'book'], ['修撰', 'brush'],
  ['侍读', 'book'], ['侍讲', 'book']
];
function iconSVG(cell) {
  let key = ICON_BY_NAME[cell.name];
  if (!key) {
    const hit = ICON_BY_PREFIX.find(([p]) => cell.name.startsWith(p));
    if (hit) key = hit[1];
  }
  if (!key) key = ICON_BY_GROUP[cell.group] || 'hu';
  return `<svg viewBox="0 0 24 24" aria-hidden="true">${ICON_PATHS[key] || ICON_PATHS.hu}</svg>`;
}

/* ---------- 盘面渲染：四方格局（同心方环） ----------
 * LAYOUT 只是排布坐标（百分比，盘面为正方形），不是判词数据（判词在 board.js）。
 * 三圈官衔呈方形环带四面围合：外圈（出身底边＋低阶外官）→ 第二圈（中阶
 * 京官外官）→ 内圈（高阶京官、督抚尚书）→ 正中三公并列。格名与次序照
 * 原图转录（board.js LADDER，共81格）。每圈按「底边左→右、右边下→上、
 * 顶边右→左、左边上→下」的螺旋顺序摆位，与 LADDER 的仕途次序衔接；
 * 每格坐标由 ringRects() 按该边格数均分算出。 */
function ringRects(inset, thick, counts, names, ring, out) {
  const S = 100 - inset * 2, seg = S - thick * 2;
  let i = 0;
  const put = (x, y, w, h) => { out[names[i]] = { x, y, w, h, ring }; i++; };
  for (let k = 0; k < counts.bottom; k++) put(inset + (S / counts.bottom) * k, inset + S - thick, S / counts.bottom, thick);
  for (let k = 0; k < counts.right; k++) put(inset + S - thick, inset + S - thick - (seg / counts.right) * (k + 1), thick, seg / counts.right);
  for (let k = 0; k < counts.top; k++) put(inset + S - (S / counts.top) * (k + 1), inset, S / counts.top, thick);
  for (let k = 0; k < counts.left; k++) put(inset, inset + thick + (seg / counts.left) * k, thick, seg / counts.left);
  return out;
}
function buildLayout() {
  const names = CELLS.map((c) => c.name);
  const out = {};
  // 三圈环带（带宽 13 / 12 / 11），中心区 36%–64% 见方留给三公与图题。
  // 外圈：底边出身16格，右5、顶10、左5为低阶外官，共36格
  ringRects(0, 13, { bottom: 16, right: 5, top: 10, left: 5 }, names.slice(0, 36), 'outer', out);
  // 第二圈：中阶京官外官24格（底8、右4、顶8、左4）
  ringRects(13, 12, { bottom: 8, right: 4, top: 8, left: 4 }, names.slice(36, 60), '2', out);
  // 内圈：高阶京官、督抚尚书18格（底7、右2、顶7、左2）
  ringRects(25, 11, { bottom: 7, right: 2, top: 7, left: 2 }, names.slice(60, 78), '3', out);
  // 正中三公并列：太傅左、太师中、太保右，居中心区（36%–64%）正中
  const cw = 8.4, cx = 50 - cw * 1.5;
  ['太傅', '太师', '太保'].forEach((n, k) => { out[n] = { x: cx + cw * k, y: 43.5, w: cw, h: 13, ring: 'center' }; });
  return out;
}
const LAYOUT = buildLayout();
/* 格间留白：每格在自身矩形内四边各让出 GAP/2，格与格、圈与圈之间便露出盘面底色作间隔 */
const CELL_GAP = 0.6;
const cellEls = {};
/* 格名按语义断行（纯呈现层）：衙门前缀一行、职名一行，绝不在职名中间断字。
 * 如 工部/员外郎、吏部/郎中、盐运/判官、建极殿/大学士、监察/御史、国子监/祭酒。
 * 短名（≤3字）保持一行；三公在中心格里逐字竖列（原图式）。 */
function displayNameHTML(cell, center) {
  const name = dispName(cell);
  if (center) return name.split('').map((ch) => `<span class="cn-line">${ch}</span>`).join('');
  let parts = null;
  const mBu = name.match(/^(吏部|户部|戶部|礼部|禮部|兵部|刑部|工部)(.+)$/);
  const mSi = name.match(/^(国子监|國子監|大理寺|太常寺|光禄寺|光祿寺|太仆寺|太僕寺|鸿胪寺|鴻臚寺)(.+)$/);
  if (name.length > 3 && (name.endsWith('大学士') || name.endsWith('大學士'))) parts = [name.slice(0, -3), name.slice(-3)];
  else if (mBu) parts = [mBu[1], mBu[2]];
  else if (mSi) parts = [mSi[1], mSi[2]];
  else if (name.length > 2 && name.endsWith('御史')) parts = [name.slice(0, -2), '御史'];
  else if (name.length > 2 && (name.endsWith('学士') || name.endsWith('學士'))) parts = [name.slice(0, -2), name.slice(-2)];
  else if (name === '盐运判官') parts = ['盐运', '判官'];
  else if (name.length === 4 && /^(京县|京縣|按察|驸马|駙馬)/.test(name)) parts = [name.slice(0, 2), name.slice(2)];
  else if (name.length > 3 && name.startsWith('按察')) parts = ['按察', name.slice(2)];
  else if (name.length > 3 && name.startsWith('布政')) parts = ['布政', name.slice(2)];
  if (!parts) return `<span class="cn-line">${name}</span>`;
  return parts.map((p) => `<span class="cn-line">${p}</span>`).join('');
}
function makeCell(cell, center) {
  const d = document.createElement('div');
  const r = LAYOUT[cell.name];
  d.className = 'cell' + (center ? ' center' : '') + (r ? ' ring-' + r.ring : '');
  d.dataset.group = cell.group;
  if (r) {
    const g = CELL_GAP / 2;
    d.style.left = (r.x + g) + '%'; d.style.top = (r.y + g) + '%';
    d.style.width = (r.w - CELL_GAP) + '%'; d.style.height = (r.h - CELL_GAP) + '%';
  }
  const b = BANNERS && BANNERS[cell.group];
  const tag = (!center && b) ? `<span class="gtag${b.t.length >= 4 ? ' long' : ''}">${b.t}</span>` : '';
  d.innerHTML = `<span class="markers"></span><span class="motif">${iconSVG(cell)}</span><div class="cname">${displayNameHTML(cell, center)}</div>${tag}`;
  d.addEventListener('click', () => showCell(cell));
  cellEls[cell.id] = d;
  return d;
}
/* 盘面构建：语言切换时按当前语言重建格名。分类标牌只保留每格底部
 * 小签（.gtag，见 makeCell）；格边大牌（.board-banner）已按用户要求
 * 移除，不再渲染。牌面与出处见 board.js 的 BANNERS 与研究笔记。 */
function buildBoard() {
  const board = $('#board');
  board.querySelectorAll('.cell').forEach((el) => el.remove());
  Object.keys(cellEls).forEach((k) => delete cellEls[k]);
  CELLS.forEach((c) => board.appendChild(makeCell(c, c.group === '三公')));
}
function showCell(cell) {
  const b = BANNERS && BANNERS[cell.group];
  const bannerTxt = b && b.s !== '类'
    ? fmt(T('popBanner'), { t: b.t, src: b.s === '原' ? T('bannerFromPhoto') : T('bannerFromTable') }) : '';
  $('#pop-name').textContent = dispName(cell);
  const noteEl = $('#pop-note');
  const glossEl = $('#pop-gloss');
  if (lang === 'ja') {
    $('#pop-group').textContent = fmt(T('popGroup'), { group: (GROUP_JA && GROUP_JA[cell.group]) || cell.group }) + bannerTxt;
    noteEl.classList.add('hidden'); noteEl.textContent = '';
    noteEl.classList.remove('pop-gloss'); noteEl.classList.add('hint');
    const g = GLOSS_JA && GLOSS_JA[cell.name];
    if (g) { glossEl.textContent = g; glossEl.classList.remove('hidden'); } else { glossEl.classList.add('hidden'); glossEl.textContent = ''; }
  } else {
    $('#pop-group').textContent = '分类：' + cell.group +
      (b && b.s !== '类' ? ` · 牌名「${b.t}」` + (b.s === '原' ? '（原图核读）' : '（同版系单位表旁证）') : '');
    /* 官名下方一行简短说明（GLOSS_ZH）。丙类格的核校结论已并入其
     * GLOSS_ZH 条目，不再另起 NOTE_ZH 注记行，以免同一结论重复两遍。 */
    const gz = GLOSS_ZH && GLOSS_ZH[cell.name];
    if (gz) {
      noteEl.textContent = gz;
      noteEl.classList.remove('hidden', 'hint'); noteEl.classList.add('pop-gloss');
    } else {
      noteEl.classList.add('hidden'); noteEl.textContent = '';
      noteEl.classList.remove('pop-gloss'); noteEl.classList.add('hint');
    }
    glossEl.classList.add('hidden'); glossEl.textContent = '';
  }
  const ul = $('#pop-moves'); ul.innerHTML = '';
  /* 文献原文行（SRC）：置于本语言说明／解说正下方（中文在 pop-note 后、
   * 日语在 pop-gloss 后，故按语言把元素移到对应位置）。丙类查无此名者
   * 标明「查无此名」并注明所引为对照原文；无 SRC 条目的格（白丁、案首）
   * 不显示此行。中文模式引文照录转录原样；日语模式引文经 JA_GLYPH
   * 还原为繁体字体（只换字形），出处标签用日语。 */
  const srcEl = $('#pop-src');
  const s = SRC && SRC[cell.name];
  if (s) {
    if (lang === 'ja') {
      glossEl.after(srcEl);
      const q = jaGlyph(s.q);
      srcEl.textContent = s.rel
        ? `原名は史書に見当たらない。対照：「${q}」（出典：『明史』${s.fromJa}）`
        : `原文：「${q}」（出典：『明史』${s.fromJa}）`;
    } else {
      noteEl.after(srcEl);
      srcEl.textContent = s.rel
        ? `查无此名。对照：「${s.q}」（『明史·${s.from}』）`
        : `原文：「${s.q}」（『明史·${s.from}』）`;
    }
    srcEl.classList.remove('hidden');
  } else {
    srcEl.classList.add('hidden'); srcEl.textContent = '';
  }
  FACES.forEach((f) => {
    const t = MOVES[cell.id][f];
    const li = document.createElement('li');
    const src = TRANSCRIPT && TRANSCRIPT[cell.id] ? TRANSCRIPT[cell.id][f] : '';
    const tag = src === '拟' ? T('tagNi') : src === '省' ? T('tagSheng') : '';
    li.textContent = `${faceDisp(f)} → ${t === 'WIN' ? T('winWord') : dispName(BY_ID[t])}${tag}`;
    ul.appendChild(li);
  });
  $('#cell-pop').classList.remove('hidden');
}
$('#pop-close').addEventListener('click', () => $('#cell-pop').classList.add('hidden'));

function renderMarkers(positions) {
  Object.values(cellEls).forEach((el) => { el.querySelector('.markers').innerHTML = ''; el.classList.remove('occupied'); });
  positions.forEach((pos, i) => {
    const el = cellEls[pos]; if (!el) return;
    el.classList.add('occupied');
    const dot = document.createElement('i');
    dot.style.background = COLORS[i % 4];
    el.querySelector('.markers').appendChild(dot);
  });
}
/* 两枚陀螺的归属标签：左枚归玩家一、右枚归玩家二；单人时右枚为对家待命。
 * topInfo 可选（本地对战电脑多人时传）：{left, right, leftTurn, rightTurn}，
 * 右枚代表当前行动的那个电脑。不传时（单人/联机）沿用按座位取前两名的旧口径。 */
function setTopLabels(list, topInfo) {
  const o0 = $('#top-owner-0'), o1 = $('#top-owner-1');
  if (topInfo) {
    if (o0) o0.textContent = topInfo.left;
    if (o1) o1.textContent = topInfo.right;
    return;
  }
  if (o0) o0.textContent = list[0] ? fmt(T('sideMe'), { name: list[0].name }) : T('ownerMe');
  if (o1) o1.textContent = list[1] ? fmt(T('sideFoe'), { name: list[1].name }) : T('ownerFoeIdle');
}
function renderPlayers(list, topInfo) {
  setTopLabels(list, topInfo);
  const wrap = $('#players'); wrap.innerHTML = '';
  list.forEach((p, i) => {
    const d = document.createElement('div');
    d.className = 'pcard' + (p.isTurn ? ' turn' : '');
    d.innerHTML = `<div class="pname"><span class="dot" style="background:${COLORS[i % 4]}"></span>${p.name}</div>` +
      `<div class="ppos">${p.out ? T('outText') : dispName(p.posName)}</div><div class="pchips">${p.chips}${T('chipsSuffix')}</div>`;
    wrap.appendChild(d);
  });
  if (topInfo) {
    const w0 = document.getElementById('top-wrap-0');
    const w1 = document.getElementById('top-wrap-1');
    if (w0) w0.classList.toggle('turn-now', !!topInfo.leftTurn);
    if (w1) w1.classList.toggle('turn-now', !!topInfo.rightTurn);
    return;
  }
  [0, 1].forEach((i) => {
    const w = document.getElementById('top-wrap-' + i);
    if (w) w.classList.toggle('turn-now', !!(list[i] && list[i].isTurn));
  });
}
function renderLog(lines) {
  const ul = $('#log'); ul.innerHTML = '';
  lines.slice().reverse().forEach((t) => {
    const li = document.createElement('li'); li.textContent = t; ul.appendChild(li);
  });
}
function flashCell(id) {
  const el = cellEls[id]; if (!el) return;
  el.classList.remove('flash'); void el.offsetWidth; el.classList.add('flash');
  el.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
}
function showWin(text) { const w = $('#win-banner'); w.textContent = text; w.classList.remove('hidden'); }
$('#win-banner').addEventListener('click', () => $('#win-banner').classList.add('hidden'));

/* ---------- 陀螺动画：两枚陀螺一人一枚，轮到谁转谁的 ----------
 * 3D（Tops3D）优先：动画只把逻辑给出的结果面转到正面，不另掷。
 * 3D 不可用时回退到对应那枚 CSS 陀螺。音效与动画同步起止。 */
let spinning = false;
const SPIN_MS = 1450;
function cssSpin(topEl, face, done) {
  if (!topEl) { done && done(); return; }
  const k = FACES.indexOf(face);
  topEl.style.setProperty('--final-rot', (1800 - k * 90) + 'deg');
  topEl.classList.remove('spinning'); void topEl.offsetWidth; topEl.classList.add('spinning');
  setTimeout(() => { topEl.classList.remove('spinning'); done && done(); }, SPIN_MS);
}
function spinTopEl(idx, face, done) {
  if (window.Tops3D && window.Tops3D.ready) { window.Tops3D.spin(idx, face, done); return; }
  cssSpin(idx % 2 === 1 ? $('#top-foe') : $('#top-active'), face, done);
}
function spinTopTo(face, done, idx) {
  spinning = true;
  if (window.GameSound) window.GameSound.spin(SPIN_MS, face);
  spinTopEl(idx || 0, face, () => { spinning = false; done && done(); });
}
/* 对方回合的旋转（联机轮询观察到）：只做动画与音效，不占本地 spinning 锁 */
function animateTop(idx, face) {
  if (window.GameSound) window.GameSound.spin(SPIN_MS, face);
  spinTopEl(idx, face, null);
}
$('#top-active').addEventListener('click', () => $('#btn-spin').click());
$('#top-foe').addEventListener('click', () => $('#btn-spin').click());

/* ---------- 本地模式（单人 / 对战电脑） ---------- */
let mode = 'solo';
let local = null;
/* 对战电脑总人数（含我），可选 2/3/4；电脑按甲乙丙命名（名字随界面语言） */
let cpuCount = 2;
/* 本地局代次：重开局时递增，令上一局排队的电脑自动回合与在转陀螺的回调失效 */
let localSeq = 0;
function startLocal() {
  localSeq++;
  const competitive = mode === 'cpu';
  const cpuNames = T('cpuNames');
  const players = [{ name: T('me'), pos: 'c0', chips: competitive ? PLAY_CHIPS : START_CHIPS, out: false, human: true }];
  if (competitive) {
    for (let i = 0; i < cpuCount - 1; i++) {
      players.push({ name: cpuNames[i], pos: 'c0', chips: PLAY_CHIPS, out: false, human: false });
    }
  }
  local = {
    players, turn: 0, over: false, winner: null, winReason: null,
    pool: competitive ? players.length * POOL_STAKE : 0,
    /* 日志存结构化条目，渲染时按当前语言成文，切换语言后旧记录一并换语 */
    log: [competitive
      ? { k: 'startCpu', pool: players.length * POOL_STAKE }
      : { k: 'startSolo' }]
  };
  renderLocal();
}
/* 本地日志条目 → 当前语言的一行文字（位置存格 id，成文时换当前语言格名） */
function fmtLocalEntry(e) {
  switch (e.k) {
    case 'startCpu': return fmt(T('logStartCpu'), { stake: POOL_STAKE, pool: e.pool });
    case 'startSolo': return T('logStartSolo');
    case 'meet': return fmt(T('logMeet'), { low: e.low, lowPos: dispName(BY_ID[e.lowPos]), high: e.high, highPos: dispName(BY_ID[e.highPos]), pay: e.pay });
    case 'poolWin': return fmt(T('logPoolWin'), e);
    case 'standings': return fmt(T('logStandings'), { list: e.list.map((p) => fmt(T('standingItem'), p)).join('；') });
    case 'elim': return fmt(T('logElim'), e);
    case 'win': return fmt(T('logWin'), e);
    case 'move': return fmt(T('logMove'), { name: e.name, from: dispName(BY_ID[e.from]), face: faceDisp(e.face), kind: T(KIND_KEY[e.face]), to: dispName(BY_ID[e.to]) });
    default: return '';
  }
}
function meetFeeLocal(mover) {
  const mc = BY_ID[mover.pos];
  if (mc.group === '出身') return;
  local.players.forEach((o) => {
    if (o === mover || o.out) return;
    const oc = BY_ID[o.pos];
    if (oc.group !== mc.group || oc.idx === mc.idx) return;
    const low = oc.idx < mc.idx ? o : mover, high = oc.idx < mc.idx ? mover : o;
    const pay = Math.min(MEET_FEE, low.chips);
    low.chips -= pay; high.chips += pay;
    if (pay > 0) local.log.push({ k: 'meet', low: low.name, lowPos: low.pos, high: high.name, highPos: high.pos, pay });
  });
}
function localStandings() {
  if (!local.over) return null;
  const winner = local.players.indexOf(local.winner);
  return local.players.map((p, i) => ({ ...p, seat: i })).sort((a, b) => {
    if (a.seat === winner) return -1;
    if (b.seat === winner) return 1;
    return b.chips - a.chips || BY_ID[b.pos].idx - BY_ID[a.pos].idx || a.seat - b.seat;
  }).map((p, i) => ({ ...p, rank: i + 1 }));
}
function finishLocal(winner, reason) {
  if (local.over) return;
  if (local.pool > 0) {
    winner.chips += local.pool;
    local.log.push({ k: 'poolWin', name: winner.name, pool: local.pool });
    local.pool = 0;
  }
  local.over = true;
  local.winner = winner;
  local.winReason = reason;
  if (mode === 'cpu') {
    local.log.push({ k: 'standings', list: localStandings().map((p) => ({ rank: p.rank, name: p.name, chips: p.chips })) });
  }
}
function markEliminationsLocal() {
  if (mode !== 'cpu') return;
  local.players.forEach((p) => {
    if (!p.out && p.chips <= 0) {
      p.chips = 0;
      p.out = true;
      local.log.push({ k: 'elim', name: p.name });
    }
  });
}
function nextActiveLocal(from) {
  for (let step = 1; step <= local.players.length; step++) {
    const i = (from + step) % local.players.length;
    if (!local.players[i].out) return i;
  }
  return from;
}
function standingsText(standings) {
  return standings ? '\n' + standings.map((p) => fmt(T('standingLine'), p)).join('\n') : '';
}
function renderLocal() {
  const mapped = local.players.map((p, i) => ({ name: p.name, posName: BY_ID[p.pos].name, chips: p.chips, out: p.out, isTurn: !local.over && local.turn === i }));
  if (mode === 'cpu') {
    /* 右枚陀螺归当前行动的电脑：轮到电脑时标签就是它；轮到我时预告下一位
     * 将行动的电脑；终局后记在胜者（若为电脑）或首位电脑名下。左枚恒归我。 */
    const turnP = local.players[local.turn];
    let foe = null;
    if (local.over) foe = (local.winner && !local.winner.human) ? local.winner : local.players.find((p) => !p.human);
    else if (!turnP.human) foe = turnP;
    else foe = local.players[nextActiveLocal(local.turn)];
    if (foe && foe.human) foe = local.players.find((p) => !p.human);
    renderPlayers(mapped, {
      left: fmt(T('sideMe'), { name: local.players[0].name }),
      right: foe ? fmt(T('sideFoe'), { name: foe.name }) : T('ownerFoe'),
      leftTurn: !local.over && turnP.human,
      rightTurn: !local.over && !turnP.human
    });
  } else {
    renderPlayers(mapped);
  }
  /* 棋子按座位取色（与玩家卡圆点同色）：出局者以 null 占位，避免其余棋子串色 */
  renderMarkers(local.players.map((p) => (p.out ? null : p.pos)));
  renderLog(local.log.map(fmtLocalEntry));
  let tip;
  if (local.over) {
    tip = fmt(T('tipOver'), { winner: local.winner.name, reason: T(local.winReason === '荣归' ? 'reasonWin' : 'reasonLast') });
  } else {
    const whose = local.players[0].out ? T('tipWatching')
      : local.players[local.turn].human ? T('tipYourTurn') : T('tipCpuTurn');
    tip = (mode === 'cpu' ? fmt(T('tipPool'), { pool: local.pool }) : '') + whose;
  }
  $('#spin-tip').textContent = tip;
  $('#btn-spin').disabled = local.over || !local.players[local.turn].human;
}
function spinLocal() {
  if (spinning || !local || local.over) return;
  const p = local.players[local.turn];
  /* 两枚陀螺一人一枚：我转左枚，任一电脑都转右枚（右枚即「对家」那枚，
   * 标签随回合换成当前行动电脑的名字，见 renderLocal 的 topInfo） */
  const spinIdx = p.human ? 0 : 1;
  const game = local;
  const face = FACES[Math.floor(Math.random() * FACES.length)];
  $('#btn-spin').disabled = true;
  spinTopTo(face, () => {
    if (game !== local) return; // 旋转期间已重开新局，旧局这一下作废
    const from = BY_ID[p.pos];
    const target = MOVES[p.pos][face];
    $('#last-roll').textContent = fmt(T('lastRoll'), { name: p.name, from: dispName(from), face: faceDisp(face) });
    if (target === 'WIN') {
      local.log.push({ k: 'win', name: p.name });
      if (mode === 'cpu') finishLocal(p, '荣归');
      else { local.over = true; local.winner = p; local.winReason = '荣归'; }
      renderLocal();
      showWin(fmt(T('winBannerWin'), { name: p.name }) +
        (mode === 'cpu' ? standingsText(localStandings()) : fmt(T('finalChips'), { chips: p.chips })));
      return;
    }
    p.pos = target;
    local.log.push({ k: 'move', name: p.name, from: from.id, face, to: target });
    if (target !== from.id) meetFeeLocal(p);
    flashCell(target);
    // 顺序与服务器一致：移动与见礼先结算，再判出局；只剩一人时独存领池。
    markEliminationsLocal();
    const active = local.players.filter((x) => !x.out);
    if (mode === 'cpu' && active.length === 1) {
      finishLocal(active[0], '独存');
      renderLocal();
      showWin(fmt(T('winBannerLast'), { name: active[0].name }) + standingsText(localStandings()));
      return;
    }
    local.turn = nextActiveLocal(local.turn);
    renderLocal();
    if (!local.over && !local.players[local.turn].human) {
      const seq = localSeq;
      setTimeout(() => { if (seq === localSeq && local && !local.over) spinLocal(); }, 1000);
    }
  }, spinIdx);
}

/* ---------- 联机模式 ---------- */
let creds = null; // {code, playerId, token, name, seat}
let onlineState = null;
let pollTimer = null;
try { creds = JSON.parse(localStorage.getItem('xg-online') || 'null'); } catch { creds = null; }

async function api(path, body) {
  const opt = body ? { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) } : {};
  const r = await fetch(path, opt);
  const data = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(data.error || ('HTTP ' + r.status));
  return data;
}
function onlineError(msg) { $('#online-error').textContent = lang === 'ja' ? I18N.translateError(msg || '') : (msg || ''); }
function saveCreds() { localStorage.setItem('xg-online', JSON.stringify(creds)); }
function startPoll() {
  stopPoll();
  pollTimer = setInterval(pollState, 1200);
  pollState();
}
function stopPoll() { if (pollTimer) clearInterval(pollTimer); pollTimer = null; }
async function pollState() {
  if (!creds) return;
  try {
    const data = await api(`/api/rooms/${creds.code}/state?playerId=${creds.playerId}&token=${creds.token}`);
    creds.seat = data.you; onlineState = data.state;
    renderOnline();
  } catch (e) { /* 轮询失败静默，等下一次 */ }
}
function renderOnline() {
  if (!onlineState) return;
  const s = onlineState;
  $('#online-forms').classList.add('hidden');
  $('#online-info').classList.remove('hidden');
  $('#room-code').textContent = s.code;
  $('#room-you').textContent = creds.name;
  $('#room-token').textContent = creds.token;
  $('#room-status').textContent = s.over
    ? fmt(T('statusOver'), { winner: s.winner, reason: T(s.winReason === '独存' ? 'reasonLast' : 'reasonWin') })
    : s.started ? fmt(T('statusPlaying'), { n: s.players.length, pool: s.pool }) : fmt(T('statusWaiting'), { n: s.players.length });
  $('#btn-start').classList.toggle('hidden', !(creds.seat === 0 && !s.started));
  $('#btn-restart').classList.toggle('hidden', !(creds.seat === 0 && s.over));
  renderPlayers(s.players.map((p) => ({ name: p.name, posName: p.posName, chips: p.chips, out: p.out, isTurn: p.isTurn })));
  renderMarkers(s.players.filter((p) => !p.out).map((p) => p.pos));
  renderLog(s.log.map((l) => (lang === 'ja' ? I18N.translateOnlineLog(l.text) : l.text)));
  if (s.lastRoll) $('#last-roll').textContent = fmt(T('lastRoll'), { name: s.lastRoll.name, from: dispName(s.lastRoll.fromName), face: faceDisp(s.lastRoll.face) });
  // 对方刚出字 → 转对方那枚陀螺（仅动画，不参与判定）；首次渲染只记不转
  if (s.lastRoll) {
    const rollKey = [s.code, s.lastRoll.name, s.lastRoll.face, s.log.length].join('|');
    if (renderOnline._rollKey && renderOnline._rollKey !== rollKey && s.lastRoll.name !== creds.name) {
      const idx = s.players.findIndex((p) => p.name === s.lastRoll.name);
      if (idx >= 0) animateTop(idx, s.lastRoll.face);
    }
    renderOnline._rollKey = rollKey;
  }
  const myTurn = s.started && !s.over && s.turn === creds.seat;
  $('#btn-spin').disabled = !myTurn || spinning;
  $('#spin-tip').textContent = !s.started ? T('tipWaitHost') : s.over ? T('tipGameOver') :
    myTurn ? T('tipYourTurn') : fmt(T('tipWaitSpin'), { name: s.players[s.turn].name });
  if (s.over && s.winner && !renderOnline._winShown) {
    renderOnline._winShown = true;
    const lines = s.standings ? '\n' + s.standings.map((p) => fmt(T('standingLine'), p)).join('\n') : '';
    showWin((s.winReason === '独存'
      ? fmt(T('winBannerLast'), { name: s.winner })
      : fmt(T('winBannerWinOnline'), { name: s.winner })) + lines);
  }
  if (!s.over) renderOnline._winShown = false;
}
async function enterRoom(data, name) {
  creds = { code: data.code, playerId: data.playerId, token: data.token, name, seat: data.seat };
  saveCreds(); onlineState = data.state;
  onlineError(''); renderOnline(); startPoll();
}
$('#btn-create').addEventListener('click', async () => {
  const name = $('#my-name').value.trim() || T('me');
  try { enterRoom(await api('/api/rooms', { name }), name); } catch (e) { onlineError(e.message); }
});
$('#btn-join').addEventListener('click', async () => {
  const name = $('#my-name').value.trim() || T('me');
  const code = $('#join-code').value.trim();
  try { enterRoom(await api(`/api/rooms/${code}/join`, { name }), name); } catch (e) { onlineError(e.message); }
});
$('#btn-rejoin').addEventListener('click', async () => {
  const name = $('#my-name').value.trim();
  const code = $('#join-code').value.trim();
  const token = $('#rejoin-token').value.trim();
  try { enterRoom(await api(`/api/rooms/${code}/rejoin`, { name, token }), name); } catch (e) { onlineError(e.message); }
});
$('#btn-start').addEventListener('click', async () => {
  try { const d = await api(`/api/rooms/${creds.code}/start`, { playerId: creds.playerId, token: creds.token }); onlineState = d.state; renderOnline(); }
  catch (e) { onlineError(e.message); }
});
$('#btn-restart').addEventListener('click', async () => {
  try { const d = await api(`/api/rooms/${creds.code}/restart`, { playerId: creds.playerId, token: creds.token }); onlineState = d.state; renderOnline(); }
  catch (e) { onlineError(e.message); }
});
$('#btn-leave').addEventListener('click', () => {
  creds = null; onlineState = null; stopPoll();
  localStorage.removeItem('xg-online');
  $('#online-forms').classList.remove('hidden');
  $('#online-info').classList.add('hidden');
});
async function spinOnline() {
  if (spinning || !creds || !onlineState) return;
  $('#btn-spin').disabled = true;
  try {
    const d = await api(`/api/rooms/${creds.code}/spin`, { playerId: creds.playerId, token: creds.token });
    spinTopTo(d.result.face, () => { onlineState = d.state; renderOnline(); }, creds.seat || 0);
  } catch (e) {
    onlineError(e.message); renderOnline();
  }
}

/* ---------- 模式切换 ---------- */
document.querySelectorAll('.mode-btn').forEach((b) => {
  b.addEventListener('click', () => {
    document.querySelectorAll('.mode-btn').forEach((x) => x.classList.remove('active'));
    b.classList.add('active');
    mode = b.dataset.mode;
    $('#online-panel').classList.toggle('hidden', mode !== 'online');
    $('#cpu-bar').classList.toggle('hidden', mode !== 'cpu');
    $('#last-roll').textContent = '';
    if (mode === 'online') {
      if (creds) { renderOnline(); startPoll(); }
      else { $('#btn-spin').disabled = true; $('#spin-tip').textContent = T('tipNeedRoom'); renderPlayers([]); renderLog([]); renderMarkers([]); }
    } else {
      stopPoll(); startLocal();
    }
  });
});
$('#btn-spin').addEventListener('click', () => { mode === 'online' ? spinOnline() : spinLocal(); });

/* 对战电脑人数选择：点选后按新人数重开本地局（选的正是当前人数则不重开） */
document.querySelectorAll('.count-btn').forEach((b) => {
  b.addEventListener('click', () => {
    const n = Number(b.dataset.count);
    document.querySelectorAll('.count-btn').forEach((x) => x.classList.toggle('active', x === b));
    if (n === cpuCount) return;
    cpuCount = n;
    if (mode === 'cpu') startLocal();
  });
});

/* ---------- 盘面缩放（纯呈现）：放大态盘面约1.95倍宽，置于可拖动的滚动容器里看局部 ---------- */
const boardWrapEl = document.querySelector('.board-wrap');
const boardScrollEl = $('#board-scroll');
$('#btn-zoom').addEventListener('click', () => {
  const on = boardWrapEl.classList.toggle('zoomed');
  $('#btn-zoom').textContent = on ? T('zoomOut') : T('zoomIn');
  if (on) requestAnimationFrame(() => {
    boardScrollEl.scrollLeft = (boardScrollEl.scrollWidth - boardScrollEl.clientWidth) / 2;
    boardScrollEl.scrollTop = (boardScrollEl.scrollHeight - boardScrollEl.clientHeight) / 2;
  });
});

/* ---------- 语言切换（中文／日本語） ---------- */
function applyLang() {
  document.documentElement.lang = lang === 'ja' ? 'ja' : 'zh-CN';
  document.title = T('docTitle');
  document.querySelectorAll('[data-i18n]').forEach((el) => {
    const v = T(el.getAttribute('data-i18n'));
    if (typeof v === 'string') el.textContent = v;
  });
  document.querySelectorAll('[data-i18n-ph]').forEach((el) => { el.placeholder = T(el.getAttribute('data-i18n-ph')); });
  const rz = $('#rules-zh'), rj = $('#rules-ja');
  if (rz) rz.classList.toggle('hidden', lang !== 'zh');
  if (rj) rj.classList.toggle('hidden', lang !== 'ja');
  /* 规则区凡例引文（牛津藏本第六条）：日语模式下同弹窗引文一样还原
   * 字体；转换幂等（输出字均不在对照表键内），反复切换不叠加。 */
  const rq = $('#rules-quote-ja');
  if (rq && lang === 'ja') rq.textContent = jaGlyph(rq.textContent);
  $('#board').setAttribute('aria-label', T('boardAria'));
  const ta = $('#top-active'), tf = $('#top-foe');
  if (ta) ta.setAttribute('aria-label', T('topAriaMe'));
  if (tf) tf.setAttribute('aria-label', T('topAriaFoe'));
  /* CSS 回退陀螺的面字与 3D 陀螺贴图字都随语言换字形（数据面仍是德才功赃） */
  document.querySelectorAll('.top3d .face').forEach((el, i) => { el.textContent = faceDisp(FACES[i % 4]); });
  if (window.Tops3D && window.Tops3D.setFaceLabels) {
    const map = {}; FACES.forEach((f) => { map[f] = faceDisp(f); });
    window.Tops3D.setFaceLabels(map);
  }
  const sb = $('#btn-sound');
  if (sb) sb.textContent = (window.GameSound && window.GameSound.isMuted()) ? T('soundOff') : T('soundOn');
  const zb = $('#btn-zoom');
  if (zb && !boardWrapEl.classList.contains('zoomed')) zb.textContent = T('zoomIn');
  else if (zb) zb.textContent = T('zoomOut');
  $('#lang-zh').classList.toggle('active', lang === 'zh');
  $('#lang-ja').classList.toggle('active', lang === 'ja');
  buildBoard();
  $('#cell-pop').classList.add('hidden');
  if (mode === 'online') { if (onlineState) renderOnline(); }
  else if (local) renderLocal();
}
function setLang(l) {
  if (l === lang) return;
  lang = l;
  try { localStorage.setItem('xg-lang', l); } catch { /* 忽略 */ }
  applyLang();
}
$('#lang-zh').addEventListener('click', () => setLang('zh'));
$('#lang-ja').addEventListener('click', () => setLang('ja'));

buildBoard();
applyLang();
startLocal();
if (creds) { /* 有旧座位时切到联机页签会自动恢复 */ }
