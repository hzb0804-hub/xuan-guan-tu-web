/* 选官图 界面语言包（中文／日本語）— 纯呈现层
 * STR：静态与动态界面字符串模板（{x} 占位）。
 * translateOnlineLog：联机日志由 server.js 以中文模板生成，房间内共用一份；
 *   日语模式下在客户端按模板逐条译出（格名经 gloss.js 的 NAME_JA 换字形，
 *   面字经 FACE_JA），套不上模板的行原样保留。
 * translateError：server 错误消息为有限集合，逐条对照译出，动态一条走正则。
 */
(function () {
  'use strict';
  var G = (typeof window !== 'undefined' && window.GLOSS) ||
          (typeof module !== 'undefined' ? require('./gloss.js') : {});
  var NAME_JA = G.NAME_JA || {}, FACE_JA = G.FACE_JA || {};
  function jaName(zh) { return NAME_JA[zh] || zh; }
  function jaFace(f) { return FACE_JA[f] || f; }

  var STR = {
    zh: {
      docTitle: '选官图 · 陞官圖 — 古典游戏复原',
      titleMain: '选官图', boardCore: '陞官圖', credit: '古典游戏复原 · 鷺白秋',
      sub: '陞官圖 · 彩选格 — 从白丁到太师',
      modeSolo: '一人独行', modeCpu: '对战电脑', modeOnline: '联机对局',
      cpuCountLabel: '总人数',
      phName: '你的名字', phCode: '6位房号', phToken: '回座口令（掉线重回用）',
      btnCreate: '创建房间', btnJoin: '加入房间', btnRejoin: '凭口令回座',
      onlineHint: '掉线重回：在房号栏填原房号、名字栏填原名、再填入座时领到的4位回座口令。',
      roomCodeLabel: '房号', roomYouLabel: '你是', roomTokenLabel: '回座口令',
      btnStart: '开始游戏（房主）', btnRestart: '重开一局（房主）', btnLeave: '离开房间',
      ownerMe: '我方', ownerFoe: '对家', ownerFoeIdle: '对家 · 待命',
      spin: '转陀螺', soundOn: '音效：开', soundOff: '音效：关',
      spinTipDefault: '轮到你时，点陀螺或按钮',
      topAriaMe: '四面陀螺（我方）', topAriaFoe: '四面陀螺（对家）',
      zoomIn: '放大盘面', zoomOut: '还原',
      boardAria: '选官图盘面（四方格局）',
      boardNote: '盘面照原图四方格局：出身列于外圈底边，四圈官衔四面围合，三公居正中。格上朱红小签照原图分类大牌。点任意格子可看它的四栏判词。',
      logTitle: '仕途记录', rulesTitle: '游戏规则',
      me: '我', cpuNames: ['电脑·甲', '电脑·乙', '电脑·丙'],
      chipsSuffix: ' 筹', outText: '已出局 · 棋子撤下',
      sideMe: '我方 · {name}', sideFoe: '对家 · {name}',
      popGroup: '分类：{group}',
      bannerFromPhoto: '（原图核读）', bannerFromTable: '（同版系单位表旁证）',
      popBanner: ' · 牌名「{t}」{src}',
      winWord: '荣归（胜出）', tagNi: '（拟补）', tagSheng: '（原图省称）',
      lastRoll: '{name}：{from} 转得「{face}」',
      kindDe: '超迁', kindCai: '升迁', kindGong: '留任', kindZang: '降黜',
      logStartCpu: '开局，从白丁起步；每人{stake}筹入彩池，彩池共{pool}筹（彩池为本版拟补）',
      logStartSolo: '开局，从白丁起步（单人无对手，不设彩池与出局）',
      logMeet: '见礼：{low}（{lowPos}）付 {high}（{highPos}）{pay}筹',
      logPoolWin: '{name} 赢得彩池{pool}筹（彩池为本版拟补）',
      logStandings: '终局结算：{list}',
      standingItem: '第{rank}名 {name} {chips}筹',
      logElim: '{name} 筹尽出局，棋子撤下（出局为本版拟补）',
      logWin: '{name} 在太师转得「德」——荣归！',
      logMove: '{name} 在{from}转得「{face}」：{kind} → {to}',
      tipOver: '本局已结束：{winner}{reason}',
      reasonWin: '荣归', reasonLast: '独存获胜',
      tipWatching: '你已出局 · 观战中', tipYourTurn: '轮到你了', tipCpuTurn: '电脑思考中…',
      tipPool: '彩池 {pool} 筹 · ',
      statusOver: '本局结束：{winner}{reason}',
      statusPlaying: '对局中 · 共{n}人 · 彩池 {pool} 筹',
      statusWaiting: '等待入座 · 已{n}人（2人可开局）',
      tipWaitHost: '等房主开始游戏', tipGameOver: '本局已结束',
      tipWaitSpin: '等 {name} 转陀螺', tipNeedRoom: '先建房或加入房间',
      winBannerWin: '{name} 荣归！\n太师掷德，位极人臣，衣锦还乡。',
      winBannerWinOnline: '{name} 荣归！\n太师掷德，全场胜出。',
      winBannerLast: '{name} 独存获胜！\n其余玩家筹尽出局。',
      finalChips: '\n最终筹数：{chips}筹',
      standingLine: '第{rank}名 {name}：{chips}筹'
    },
    ja: {
      docTitle: '選官図 · 陞官図 ― 古典ゲーム復元',
      titleMain: '選官図', boardCore: '陞官図', credit: '古典ゲーム復元 · 鷺白秋',
      sub: '陞官図・彩選格 ― 白丁から太師まで',
      modeSolo: '一人で遊ぶ', modeCpu: 'コンピュータ対戦', modeOnline: 'オンライン対戦',
      cpuCountLabel: '総人数',
      phName: 'あなたの名前', phCode: '6桁の部屋番号', phToken: '再入室コード（切断時の復帰用）',
      btnCreate: '部屋を作る', btnJoin: '部屋に入る', btnRejoin: 'コードで復帰',
      onlineHint: '切断時の復帰：部屋番号欄に元の番号、名前欄に元の名前を入れ、入室時にもらった4桁の再入室コードを入力してください。',
      roomCodeLabel: '部屋番号', roomYouLabel: 'あなたは', roomTokenLabel: '再入室コード',
      btnStart: 'ゲーム開始（ホスト）', btnRestart: 'もう一局（ホスト）', btnLeave: '部屋を出る',
      ownerMe: '自分', ownerFoe: '相手', ownerFoeIdle: '相手 · 待機中',
      spin: '独楽を回す', soundOn: '効果音：オン', soundOff: '効果音：オフ',
      spinTipDefault: 'あなたの番です。独楽かボタンを押してください',
      topAriaMe: '四面独楽（自分）', topAriaFoe: '四面独楽（相手）',
      zoomIn: '盤面を拡大', zoomOut: '元に戻す',
      boardAria: '選官図の盤面（四方格局）',
      boardNote: '盤面は原図の四方格局による。出身は外周の底辺に並び、官職の環が四方を囲み、三公が中央に座る。マスの朱紅の小札は原図の分類大牌に倣ったもの。任意のマスを押すと四欄の判詞が見られる。',
      logTitle: '仕途の記録', rulesTitle: 'ルール',
      me: '私', cpuNames: ['コンピュータ・甲', 'コンピュータ・乙', 'コンピュータ・丙'],
      chipsSuffix: ' 籌', outText: '脱落 · 駒は撤去',
      sideMe: '自分 · {name}', sideFoe: '相手 · {name}',
      popGroup: '分類：{group}',
      bannerFromPhoto: '（原図で確認）', bannerFromTable: '（同版系の単位表による傍証）',
      popBanner: ' · 牌名「{t}」{src}',
      winWord: '栄帰（勝利）', tagNi: '（擬補）', tagSheng: '（原図の省称）',
      lastRoll: '{name}：{from} で「{face}」',
      kindDe: '超遷（特進）', kindCai: '昇進', kindGong: '留任', kindZang: '降格',
      logStartCpu: '開局、白丁からスタート。各{stake}籌をプールに入れ、プールは計{pool}籌（プールは本復元版の擬補ルール）',
      logStartSolo: '開局、白丁からスタート（一人プレイでは対戦相手がいないため、プールも脱落もなし）',
      logMeet: '見礼：{low}（{lowPos}）が {high}（{highPos}）に {pay}籌を払う',
      logPoolWin: '{name} がプール {pool}籌を獲得（プールは本復元版の擬補ルール）',
      logStandings: '最終結果：{list}',
      standingItem: '第{rank}位 {name} {chips}籌',
      logElim: '{name} は籌が尽きて脱落、駒は撤去（脱落は本復元版の擬補ルール）',
      logWin: '{name} が太師で「徳」を出した――栄帰！',
      logMove: '{name} は {from} で「{face}」を出した：{kind} → {to}',
      tipOver: '対局終了：{winner} が{reason}',
      reasonWin: '栄帰', reasonLast: '最後まで残って勝利',
      tipWatching: 'あなたは脱落 · 観戦中', tipYourTurn: 'あなたの番です', tipCpuTurn: 'コンピュータの番です…',
      tipPool: 'プール {pool} 籌 · ',
      statusOver: '対局終了：{winner} が{reason}',
      statusPlaying: '対戦中 · {n}人 · プール {pool} 籌',
      statusWaiting: '参加待ち · 現在{n}人（2人から開始可）',
      tipWaitHost: 'ホストの開始を待っています', tipGameOver: 'この対局は終了しました',
      tipWaitSpin: '{name} が独楽を回すのを待っています', tipNeedRoom: 'まず部屋を作るか、部屋に入ってください',
      winBannerWin: '{name} が栄帰！\n太師で「徳」を出し、官位の頂点から故郷へ錦を飾る。',
      winBannerWinOnline: '{name} が栄帰！\n太師で「徳」を出して勝利。',
      winBannerLast: '{name} が最後まで残って勝利！\n他のプレイヤーは籌が尽きて脱落しました。',
      finalChips: '\n最終の籌：{chips}籌',
      standingLine: '第{rank}位 {name}：{chips}籌'
    }
  };

  var ERR_JA = {
    '房间不存在（房号错误，或服务器重启后房间已消失）': '部屋が存在しません（番号が違うか、サーバ再起動で部屋が消えています）',
    '已开局，不能中途加入': 'すでに対戦中です。途中参加はできません',
    '房间已满（最多4人）': '部屋は満員です（最大4人）',
    '回座失败：名字或回座口令不对': '復帰に失敗しました：名前か再入室コードが違います',
    '身份验证失败（playerId/回座口令不符）': '認証に失敗しました',
    '只有房主能开始游戏': 'ゲームを開始できるのはホストだけです',
    '已经开局': 'すでに始まっています',
    '至少2人才能开局': '2人以上でないと始められません',
    '尚未开局': 'まだ始まっていません',
    '本局已结束': 'この対局は終了しました',
    '你已筹尽出局，不能再转陀螺': 'あなたは脱落しているため、独楽を回せません',
    '只有房主能重开': 'もう一局始められるのはホストだけです',
    '未知接口': '不明なリクエストです'
  };
  function translateError(msg) {
    if (!msg) return msg;
    if (ERR_JA[msg]) return ERR_JA[msg];
    var m = /^还没轮到你（当前是 (.+)）$/.exec(msg);
    if (m) return 'まだあなたの番ではありません（現在は ' + m[1] + ' の番です）';
    return msg;
  }

  var KIND_JA = { '超迁': '超遷（特進）', '升迁': '昇進', '留任': '留任', '降黜': '降格' };
  function translateOnlineLog(text) {
    var m;
    if ((m = /^(.+) 建房，房号 (\d+)$/.exec(text)))
      return m[1] + ' が部屋を作った（部屋番号 ' + m[2] + '）';
    if ((m = /^(.+) 入座（第(\d+)位）$/.exec(text)))
      return m[1] + ' が入室（' + m[2] + '人目）';
    if ((m = /^(.+) 回到座位$/.exec(text)))
      return m[1] + ' が席に戻った';
    if ((m = /^开局！(\d+)人同场，从白丁起步；每人10筹入彩池，彩池共(\d+)筹（彩池为本版拟补）$/.exec(text)))
      return '開局！' + m[1] + '人で対戦、白丁からスタート。各10籌をプールに入れ、プールは計' + m[2] + '籌（プールは本復元版の擬補ルール）';
    if ((m = /^房主重开一局；每人10筹入彩池，彩池共(\d+)筹（彩池为本版拟补）$/.exec(text)))
      return 'ホストがもう一局を開始。各10籌をプールに入れ、プールは計' + m[1] + '籌（プールは本復元版の擬補ルール）';
    if ((m = /^见礼：(.+)（(.+)）付 (.+)（(.+)）(\d+)筹$/.exec(text)))
      return '見礼：' + m[1] + '（' + jaName(m[2]) + '）が ' + m[3] + '（' + jaName(m[4]) + '）に ' + m[5] + '籌を払う';
    if ((m = /^(.+) 赢得彩池(\d+)筹（彩池为本版拟补）$/.exec(text)))
      return m[1] + ' がプール ' + m[2] + '籌を獲得（プールは本復元版の擬補ルール）';
    if ((m = /^终局结算：(.+)$/.exec(text))) {
      var items = m[1].split('；').map(function (it) {
        var im = /^第(\d+)名 (.+) (\d+)筹$/.exec(it);
        return im ? ('第' + im[1] + '位 ' + im[2] + ' ' + im[3] + '籌') : it;
      });
      return '最終結果：' + items.join('；');
    }
    if ((m = /^(.+) 筹尽出局，棋子撤下（出局为本版拟补）$/.exec(text)))
      return m[1] + ' は籌が尽きて脱落、駒は撤去（脱落は本復元版の擬補ルール）';
    if ((m = /^(.+) 在太师转得「德」——荣归！$/.exec(text)))
      return m[1] + ' が太師で「徳」を出した――栄帰！';
    if ((m = /^(.+) 在(.+)转得「(.)」：(超迁|升迁|留任|降黜) → (.+)$/.exec(text)))
      return m[1] + ' は ' + jaName(m[2]) + ' で「' + jaFace(m[3]) + '」を出した：' + (KIND_JA[m[4]] || m[4]) + ' → ' + jaName(m[5]);
    return text;
  }

  var api = { STR: STR, translateError: translateError, translateOnlineLog: translateOnlineLog };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  if (typeof window !== 'undefined') window.I18N = api;
})();
