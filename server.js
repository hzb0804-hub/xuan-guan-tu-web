/* 选官图联网版 — 零依赖 Node 服务器
 * 原生 http 提供静态页面 + 联机 API（短轮询同步），一个进程搞定。
 * 房间状态存在内存中：进程重启/休眠唤醒后房间会消失，这是免费档的固有限制。
 * 端口：process.env.PORT（托管平台注入）或默认 3000。
 */
'use strict';
const http = require('http');
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const { CELLS, MOVES, FACES, START_ID } = require('./public/board.js');

const CELL_BY_ID = {};
CELLS.forEach((c) => { CELL_BY_ID[c.id] = c; });
/* 筹经济（服务器与 public/app.js 本地模式必须同口径）：
 * - 见礼五筹【原版有据】：牛津藏清刊本《陞官圖》凡例第六条：「凡京外各官
 *   属晋见上司，应送见礼五筹。」柳向春《记牛津大学所藏的一张“升官图”》
 *   （中国作家网，2025-06-16）仅转述了这一条钱规则，未刊布其余凡例原文。
 * - 每人本金50筹、开局入池10筹、荣归/独存者赢池、筹尽出局【本版拟补】：
 *   这是为使筹能决定去留而设的成局规则，不冒充牛津凡例原文。
 */
const START_CHIPS = 50; // 每人总本金
const POOL_STAKE = 10; // 【本版拟补】开局每人入彩池
const PLAY_CHIPS = START_CHIPS - POOL_STAKE; // 扣除入池后实际可输付的筹
const MEET_FEE = 5; // 【原版有据】晋见上司送见礼五筹
const PUBLIC_DIR = path.join(__dirname, 'public');
const MIME = { '.html': 'text/html; charset=utf-8', '.css': 'text/css; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.json': 'application/json; charset=utf-8', '.svg': 'image/svg+xml', '.png': 'image/png', '.ico': 'image/x-icon' };

const rooms = new Map(); // code -> room

function newCode() {
  let code;
  do { code = String(Math.floor(100000 + Math.random() * 900000)); } while (rooms.has(code));
  return code;
}
function newPlayer(name) {
  return {
    id: crypto.randomBytes(6).toString('hex'),
    token: String(Math.floor(1000 + Math.random() * 9000)), // 回座口令（4位）
    name: String(name || '无名').slice(0, 12),
    pos: START_ID,
    chips: START_CHIPS,
    out: false,
    online: true
  };
}
function computeStandings(room) {
  if (!room.over) return null;
  return room.players.map((p, i) => ({
    seat: i, name: p.name, chips: p.chips, out: p.out,
    pos: p.pos, posName: CELL_BY_ID[p.pos].name
  })).sort((a, b) => {
    if (a.seat === room.winnerSeat) return -1;
    if (b.seat === room.winnerSeat) return 1;
    return b.chips - a.chips ||
      CELL_BY_ID[b.pos].idx - CELL_BY_ID[a.pos].idx || a.seat - b.seat;
  }).map((p, i) => ({ ...p, rank: i + 1 }));
}
function publicState(room) {
  return {
    code: room.code,
    started: room.started,
    over: room.over,
    winner: room.winner,
    winnerSeat: room.winnerSeat,
    winReason: room.winReason,
    pool: room.pool || 0,
    standings: computeStandings(room),
    turn: room.turn,
    players: room.players.map((p, i) => ({
      seat: i, name: p.name, pos: p.pos, posName: CELL_BY_ID[p.pos].name,
      chips: p.chips, out: p.out, online: p.online, isHost: i === 0,
      isTurn: room.started && !room.over && room.turn === i
    })),
    log: room.log.slice(-60),
    lastRoll: room.lastRoll
  };
}
function findPlayer(room, playerId, token) {
  const p = room.players.find((x) => x.id === playerId);
  if (!p || p.token !== String(token)) return null;
  return p;
}
function log(room, text) { room.log.push({ t: Date.now(), text }); }

/* 见礼（旧称见面钱）：落格后，与同衙门分类（出身除外）的其他在局玩家
 * 比较阶梯高低，低位付高位5筹；对方只剩不足5筹时付到见底为止。 */
function applyMeetFee(room, mover) {
  const myCell = CELL_BY_ID[mover.pos];
  if (myCell.group === '出身') return;
  room.players.forEach((other) => {
    if (other === mover || other.out) return;
    const oc = CELL_BY_ID[other.pos];
    if (oc.group !== myCell.group) return;
    if (oc.idx === myCell.idx) return;
    const low = oc.idx < myCell.idx ? other : mover;
    const high = oc.idx < myCell.idx ? mover : other;
    const pay = Math.min(MEET_FEE, low.chips);
    low.chips -= pay; high.chips += pay;
    if (pay > 0) log(room, `见礼：${low.name}（${CELL_BY_ID[low.pos].name}）付 ${high.name}（${CELL_BY_ID[high.pos].name}）${pay}筹`);
  });
}
function finishGame(room, winner, reason) {
  if (room.over) return;
  if (room.pool > 0) {
    winner.chips += room.pool;
    log(room, `${winner.name} 赢得彩池${room.pool}筹（彩池为本版拟补）`);
    room.pool = 0;
  }
  room.over = true;
  room.winner = winner.name;
  room.winnerSeat = room.players.indexOf(winner);
  room.winReason = reason;
  const standings = computeStandings(room);
  log(room, '终局结算：' + standings.map((p) => `第${p.rank}名 ${p.name} ${p.chips}筹`).join('；'));
}
function markEliminations(room) {
  room.players.forEach((p) => {
    if (!p.out && p.chips <= 0) {
      p.chips = 0;
      p.out = true;
      log(room, `${p.name} 筹尽出局，棋子撤下（出局为本版拟补）`);
    }
  });
}
function nextActiveSeat(room, fromSeat) {
  for (let step = 1; step <= room.players.length; step++) {
    const seat = (fromSeat + step) % room.players.length;
    if (!room.players[seat].out) return seat;
  }
  return fromSeat;
}
function resetGame(room) {
  room.players.forEach((p) => {
    p.pos = START_ID;
    p.chips = PLAY_CHIPS;
    p.out = false;
  });
  // 账目口径：每人总本金50筹，其中10筹入池，故手筹40筹；全场守恒为
  // 玩家手筹之和 + 彩池 = 人数 × 50。终局赢家领池后，彩池归零而总额不变。
  room.pool = room.players.length * POOL_STAKE;
  room.started = true;
  room.over = false;
  room.winner = null;
  room.winnerSeat = null;
  room.winReason = null;
  room.turn = 0;
  room.lastRoll = null;
}

function doSpin(room, seat) {
  const player = room.players[seat];
  const face = FACES[Math.floor(Math.random() * FACES.length)];
  const from = CELL_BY_ID[player.pos];
  const target = MOVES[player.pos][face];
  room.lastRoll = { seat, name: player.name, face, fromName: from.name };
  if (target === 'WIN') {
    log(room, `${player.name} 在太师转得「德」——荣归！`);
    finishGame(room, player, '荣归');
    return { face, win: true, reason: room.winReason };
  }
  player.pos = target;
  const to = CELL_BY_ID[target];
  const kind = face === '德' ? '超迁' : face === '才' ? '升迁' : face === '功' ? '留任' : '降黜';
  log(room, `${player.name} 在${from.name}转得「${face}」：${kind} → ${to.name}`);
  if (target !== from.id) applyMeetFee(room, player);
  // 顺序：先完成移动与见礼支付，再统一判筹尽出局；若只剩一位在局者，
  // 该人以「独存」终局并领走彩池。否则回合跳过所有已出局者。
  markEliminations(room);
  const active = room.players.filter((p) => !p.out);
  if (active.length === 1) {
    finishGame(room, active[0], '独存');
    return { face, win: false, gameOver: true, reason: room.winReason };
  }
  room.turn = nextActiveSeat(room, seat);
  return { face, win: false, gameOver: false };
}

/* ---------- HTTP ---------- */
function sendJson(res, status, obj) {
  const body = JSON.stringify(obj);
  res.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8' });
  res.end(body);
}
function readBody(req) {
  return new Promise((resolve) => {
    let data = '';
    req.on('data', (ch) => { data += ch; if (data.length > 1e5) req.destroy(); });
    req.on('end', () => { try { resolve(JSON.parse(data || '{}')); } catch { resolve({}); } });
  });
}

const server = http.createServer(async (req, res) => {
  const url = new URL(req.url, 'http://localhost');
  const parts = url.pathname.split('/').filter(Boolean);

  if (parts[0] === 'api' && parts[1] === 'rooms') {
    const body = req.method === 'POST' ? await readBody(req) : {};
    const code = parts[2];

    // 建房 POST /api/rooms
    if (req.method === 'POST' && !code) {
      const roomCode = newCode();
      const host = newPlayer(body.name);
      const room = { code: roomCode, players: [host], started: false, over: false, winner: null, winnerSeat: null, winReason: null, pool: 0, turn: 0, log: [], lastRoll: null, createdAt: Date.now() };
      rooms.set(roomCode, room);
      log(room, `${host.name} 建房，房号 ${roomCode}`);
      return sendJson(res, 200, { code: roomCode, playerId: host.id, token: host.token, seat: 0, state: publicState(room) });
    }

    const room = rooms.get(code);
    if (!room) return sendJson(res, 404, { error: '房间不存在（房号错误，或服务器重启后房间已消失）' });
    const action = parts[3];

    // 加入 POST /api/rooms/:code/join
    if (req.method === 'POST' && action === 'join') {
      if (room.started) return sendJson(res, 409, { error: '已开局，不能中途加入' });
      if (room.players.length >= 4) return sendJson(res, 409, { error: '房间已满（最多4人）' });
      const p = newPlayer(body.name);
      room.players.push(p);
      log(room, `${p.name} 入座（第${room.players.length}位）`);
      return sendJson(res, 200, { code, playerId: p.id, token: p.token, seat: room.players.length - 1, state: publicState(room) });
    }

    // 回座 POST /api/rooms/:code/rejoin {name, token}
    if (req.method === 'POST' && action === 'rejoin') {
      const p = room.players.find((x) => x.name === String(body.name || '').slice(0, 12) && x.token === String(body.token));
      if (!p) return sendJson(res, 403, { error: '回座失败：名字或回座口令不对' });
      p.online = true;
      log(room, `${p.name} 回到座位`);
      return sendJson(res, 200, { code, playerId: p.id, token: p.token, seat: room.players.indexOf(p), state: publicState(room) });
    }

    // 以下动作需 playerId + token 鉴权
    const player = findPlayer(room, body.playerId || url.searchParams.get('playerId'), body.token || url.searchParams.get('token'));
    if (!player) return sendJson(res, 403, { error: '身份验证失败（playerId/回座口令不符）' });
    const seat = room.players.indexOf(player);

    if (req.method === 'GET' && action === 'state') {
      return sendJson(res, 200, { state: publicState(room), you: seat });
    }
    if (req.method === 'POST' && action === 'start') {
      if (seat !== 0) return sendJson(res, 403, { error: '只有房主能开始游戏' });
      if (room.started) return sendJson(res, 409, { error: '已经开局' });
      if (room.players.length < 2) return sendJson(res, 409, { error: '至少2人才能开局' });
      resetGame(room);
      log(room, `开局！${room.players.length}人同场，从白丁起步；每人10筹入彩池，彩池共${room.pool}筹（彩池为本版拟补）`);
      return sendJson(res, 200, { state: publicState(room) });
    }
    if (req.method === 'POST' && action === 'spin') {
      if (!room.started) return sendJson(res, 409, { error: '尚未开局' });
      if (room.over) return sendJson(res, 409, { error: '本局已结束' });
      if (player.out) return sendJson(res, 403, { error: '你已筹尽出局，不能再转陀螺' });
      if (room.turn !== seat) return sendJson(res, 403, { error: `还没轮到你（当前是 ${room.players[room.turn].name}）` });
      const result = doSpin(room, seat);
      return sendJson(res, 200, { result, state: publicState(room) });
    }
    if (req.method === 'POST' && action === 'restart') {
      if (seat !== 0) return sendJson(res, 403, { error: '只有房主能重开' });
      resetGame(room);
      log(room, `房主重开一局；每人10筹入彩池，彩池共${room.pool}筹（彩池为本版拟补）`);
      return sendJson(res, 200, { state: publicState(room) });
    }
    return sendJson(res, 404, { error: '未知接口' });
  }

  // 静态文件
  let file = url.pathname === '/' ? '/index.html' : url.pathname;
  const full = path.join(PUBLIC_DIR, path.normalize(file));
  if (!full.startsWith(PUBLIC_DIR) || !fs.existsSync(full) || fs.statSync(full).isDirectory()) {
    res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
    return res.end('404 Not Found');
  }
  res.writeHead(200, { 'Content-Type': MIME[path.extname(full)] || 'application/octet-stream' });
  fs.createReadStream(full).pipe(res);
});

const PORT = process.env.PORT || 3000;
server.listen(PORT, () => console.log(`选官图联网版已启动: http://localhost:${PORT}`));
