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
const START_CHIPS = 20;
const MEET_FEE = 2; // 见面钱简化：2筹（原版凡例为见礼五筹）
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
    online: true
  };
}
function publicState(room) {
  return {
    code: room.code,
    started: room.started,
    over: room.over,
    winner: room.winner,
    turn: room.turn,
    players: room.players.map((p, i) => ({
      seat: i, name: p.name, pos: p.pos, posName: CELL_BY_ID[p.pos].name,
      chips: p.chips, online: p.online, isHost: i === 0, isTurn: room.started && !room.over && room.turn === i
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

/* 见面钱：落格后，与同衙门分类（出身除外）的其他玩家比较阶梯高低，低位付高位2筹 */
function applyMeetFee(room, mover) {
  const myCell = CELL_BY_ID[mover.pos];
  if (myCell.group === '出身') return;
  room.players.forEach((other) => {
    if (other === mover) return;
    const oc = CELL_BY_ID[other.pos];
    if (oc.group !== myCell.group) return;
    if (oc.idx === myCell.idx) return;
    const low = oc.idx < myCell.idx ? other : mover;
    const high = oc.idx < myCell.idx ? mover : other;
    const pay = Math.min(MEET_FEE, low.chips);
    low.chips -= pay; high.chips += pay;
    if (pay > 0) log(room, `见面钱：${low.name}（${CELL_BY_ID[low.pos].name}）付 ${high.name}（${CELL_BY_ID[high.pos].name}）${pay}筹`);
  });
}

function doSpin(room, seat) {
  const player = room.players[seat];
  const face = FACES[Math.floor(Math.random() * FACES.length)];
  const from = CELL_BY_ID[player.pos];
  const target = MOVES[player.pos][face];
  room.lastRoll = { seat, name: player.name, face, fromName: from.name };
  if (target === 'WIN') {
    room.over = true; room.winner = player.name;
    log(room, `${player.name} 在太师转得「德」——荣归！全场胜出`);
    return { face, win: true };
  }
  player.pos = target;
  const to = CELL_BY_ID[target];
  const kind = face === '德' ? '超迁' : face === '才' ? '升迁' : face === '功' ? '留任' : '降黜';
  log(room, `${player.name} 在${from.name}转得「${face}」：${kind} → ${to.name}`);
  if (target !== from.id) applyMeetFee(room, player);
  // 轮到下一位
  room.turn = (room.turn + 1) % room.players.length;
  return { face, win: false };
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
      const room = { code: roomCode, players: [host], started: false, over: false, winner: null, turn: 0, log: [], lastRoll: null, createdAt: Date.now() };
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
      if (room.players.length < 2) return sendJson(res, 409, { error: '至少2人才能开局' });
      room.started = true; room.turn = 0;
      log(room, `开局！${room.players.length}人同场，从白丁起步`);
      return sendJson(res, 200, { state: publicState(room) });
    }
    if (req.method === 'POST' && action === 'spin') {
      if (!room.started) return sendJson(res, 409, { error: '尚未开局' });
      if (room.over) return sendJson(res, 409, { error: '本局已结束' });
      if (room.turn !== seat) return sendJson(res, 403, { error: `还没轮到你（当前是 ${room.players[room.turn].name}）` });
      const result = doSpin(room, seat);
      return sendJson(res, 200, { result, state: publicState(room) });
    }
    if (req.method === 'POST' && action === 'restart') {
      if (seat !== 0) return sendJson(res, 403, { error: '只有房主能重开' });
      room.players.forEach((p) => { p.pos = START_ID; p.chips = START_CHIPS; });
      room.started = true; room.over = false; room.winner = null; room.turn = 0; room.lastRoll = null;
      log(room, '房主重开一局');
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
