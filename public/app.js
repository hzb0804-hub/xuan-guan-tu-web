'use strict';
const { CELLS, MOVES, FACES } = window.BOARD;
const BY_ID = {}; CELLS.forEach((c) => { BY_ID[c.id] = c; });
const COLORS = ['#a63a2e', '#2e5f5d', '#b98a2f', '#5d7a4e'];
const START_CHIPS = 20, MEET_FEE = 2;
const $ = (s) => document.querySelector(s);

/* ---------- 盘面渲染 ---------- */
const cellEls = {};
function makeCell(cell, center) {
  const d = document.createElement('div');
  d.className = 'cell' + (center ? ' center' : '');
  d.innerHTML = `<span class="markers"></span><span class="motif">${cell.motif}</span><div class="cname">${cell.name}</div>`;
  d.addEventListener('click', () => showCell(cell));
  cellEls[cell.id] = d;
  return d;
}
(function renderBoard() {
  const centerNames = ['太傅', '太师', '太保'];
  const centerRow = $('#center-row');
  centerNames.forEach((n) => centerRow.appendChild(makeCell(CELLS.find((c) => c.name === n), true)));
  const origin = $('#origin-row');
  CELLS.slice(0, 16).forEach((c) => origin.appendChild(makeCell(c, false)));
  const board = $('#board');
  CELLS.slice(16, CELLS.length - 3).forEach((c) => board.appendChild(makeCell(c, false)));
})();
function showCell(cell) {
  $('#pop-name').textContent = cell.name;
  $('#pop-group').textContent = '分类：' + cell.group;
  const ul = $('#pop-moves'); ul.innerHTML = '';
  FACES.forEach((f) => {
    const t = MOVES[cell.id][f];
    const li = document.createElement('li');
    li.textContent = `${f} → ${t === 'WIN' ? '荣归（胜出）' : BY_ID[t].name}`;
    ul.appendChild(li);
  });
  $('#cell-pop').classList.remove('hidden');
}
$('#pop-close').addEventListener('click', () => $('#cell-pop').classList.add('hidden'));

function renderMarkers(positions) {
  Object.values(cellEls).forEach((el) => { el.querySelector('.markers').innerHTML = ''; });
  positions.forEach((pos, i) => {
    const el = cellEls[pos]; if (!el) return;
    const dot = document.createElement('i');
    dot.style.background = COLORS[i % 4];
    el.querySelector('.markers').appendChild(dot);
  });
}
function renderPlayers(list) {
  const wrap = $('#players'); wrap.innerHTML = '';
  list.forEach((p, i) => {
    const d = document.createElement('div');
    d.className = 'pcard' + (p.isTurn ? ' turn' : '');
    d.innerHTML = `<div class="pname"><span class="dot" style="background:${COLORS[i % 4]}"></span>${p.name}</div>` +
      `<div class="ppos">${p.posName}</div><div class="pchips">${p.chips} 筹</div>`;
    wrap.appendChild(d);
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

/* ---------- 陀螺动画 ---------- */
let spinning = false;
function spinTopTo(face, done) {
  const top = $('#top-active');
  const k = FACES.indexOf(face);
  top.style.setProperty('--final-rot', (1800 - k * 90) + 'deg');
  top.classList.remove('spinning'); void top.offsetWidth; top.classList.add('spinning');
  spinning = true;
  setTimeout(() => { spinning = false; top.classList.remove('spinning'); done && done(); }, 1300);
}
$('#top-active').addEventListener('click', () => $('#btn-spin').click());

/* ---------- 本地模式（单人 / 对战电脑） ---------- */
let mode = 'solo';
let local = null;
function startLocal() {
  const players = [{ name: '我', pos: 'c0', chips: START_CHIPS, human: true }];
  if (mode === 'cpu') players.push({ name: '电脑', pos: 'c0', chips: START_CHIPS, human: false });
  local = { players, turn: 0, over: false, log: ['开局，从白丁起步'] };
  renderLocal();
}
function meetFeeLocal(mover) {
  const mc = BY_ID[mover.pos];
  if (mc.group === '出身') return;
  local.players.forEach((o) => {
    if (o === mover) return;
    const oc = BY_ID[o.pos];
    if (oc.group !== mc.group || oc.idx === mc.idx) return;
    const low = oc.idx < mc.idx ? o : mover, high = oc.idx < mc.idx ? mover : o;
    const pay = Math.min(MEET_FEE, low.chips);
    low.chips -= pay; high.chips += pay;
    if (pay > 0) local.log.push(`见面钱：${low.name}（${BY_ID[low.pos].name}）付 ${high.name}（${BY_ID[high.pos].name}）${pay}筹`);
  });
}
function renderLocal() {
  renderPlayers(local.players.map((p, i) => ({ name: p.name, posName: BY_ID[p.pos].name, chips: p.chips, isTurn: !local.over && local.turn === i })));
  renderMarkers(local.players.map((p) => p.pos));
  renderLog(local.log);
  $('#spin-tip').textContent = local.over ? '本局已结束，切换模式或刷新重开' :
    (local.players[local.turn].human ? '轮到你了' : '电脑思考中…');
  $('#btn-spin').disabled = local.over || !local.players[local.turn].human;
}
function spinLocal() {
  if (spinning || !local || local.over) return;
  const p = local.players[local.turn];
  const face = FACES[Math.floor(Math.random() * FACES.length)];
  $('#btn-spin').disabled = true;
  spinTopTo(face, () => {
    const from = BY_ID[p.pos];
    const target = MOVES[p.pos][face];
    $('#last-roll').textContent = `${p.name}：${from.name} 转得「${face}」`;
    if (target === 'WIN') {
      local.over = true;
      local.log.push(`${p.name} 在太师转得「德」——荣归！全场胜出`);
      renderLocal(); showWin(`${p.name} 荣归！\n太师掷德，位极人臣，衣锦还乡。`);
      return;
    }
    p.pos = target;
    const kind = face === '德' ? '超迁' : face === '才' ? '升迁' : face === '功' ? '留任' : '降黜';
    local.log.push(`${p.name} 在${from.name}转得「${face}」：${kind} → ${BY_ID[target].name}`);
    if (target !== from.id) meetFeeLocal(p);
    flashCell(target);
    local.turn = (local.turn + 1) % local.players.length;
    renderLocal();
    if (!local.over && !local.players[local.turn].human) setTimeout(spinLocal, 1000);
  });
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
function onlineError(msg) { $('#online-error').textContent = msg || ''; }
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
  $('#room-status').textContent = s.over ? `本局结束：${s.winner} 荣归` :
    s.started ? `对局中 · 共${s.players.length}人` : `等待入座 · 已${s.players.length}人（2人可开局）`;
  $('#btn-start').classList.toggle('hidden', !(creds.seat === 0 && !s.started));
  $('#btn-restart').classList.toggle('hidden', !(creds.seat === 0 && s.over));
  renderPlayers(s.players.map((p) => ({ name: p.name, posName: p.posName, chips: p.chips, isTurn: p.isTurn })));
  renderMarkers(s.players.map((p) => p.pos));
  renderLog(s.log.map((l) => l.text));
  if (s.lastRoll) $('#last-roll').textContent = `${s.lastRoll.name}：${s.lastRoll.fromName} 转得「${s.lastRoll.face}」`;
  const myTurn = s.started && !s.over && s.turn === creds.seat;
  $('#btn-spin').disabled = !myTurn || spinning;
  $('#spin-tip').textContent = !s.started ? '等房主开始游戏' : s.over ? '本局已结束' :
    myTurn ? '轮到你了' : `等 ${s.players[s.turn].name} 转陀螺`;
  if (s.over && s.winner && !renderOnline._winShown) {
    renderOnline._winShown = true;
    showWin(`${s.winner} 荣归！\n太师掷德，全场胜出。`);
  }
  if (!s.over) renderOnline._winShown = false;
}
async function enterRoom(data, name) {
  creds = { code: data.code, playerId: data.playerId, token: data.token, name, seat: data.seat };
  saveCreds(); onlineState = data.state;
  onlineError(''); renderOnline(); startPoll();
}
$('#btn-create').addEventListener('click', async () => {
  const name = $('#my-name').value.trim() || '我';
  try { enterRoom(await api('/api/rooms', { name }), name); } catch (e) { onlineError(e.message); }
});
$('#btn-join').addEventListener('click', async () => {
  const name = $('#my-name').value.trim() || '我';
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
    spinTopTo(d.result.face, () => { onlineState = d.state; renderOnline(); });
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
    $('#last-roll').textContent = '';
    if (mode === 'online') {
      if (creds) { renderOnline(); startPoll(); }
      else { $('#btn-spin').disabled = true; $('#spin-tip').textContent = '先建房或加入房间'; renderPlayers([]); renderLog([]); renderMarkers([]); }
    } else {
      stopPoll(); startLocal();
    }
  });
});
$('#btn-spin').addEventListener('click', () => { mode === 'online' ? spinOnline() : spinLocal(); });

startLocal();
if (creds) { /* 有旧座位时切到联机页签会自动恢复 */ }
