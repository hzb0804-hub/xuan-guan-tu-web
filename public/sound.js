/* 陀螺音效 — Web Audio 程序化合成，无外部音频文件
 * 木质旋转：低通噪声呼呼声 + 随减速变稀疏的嗒嗒声；停下：一记木头落定轻响。
 * 结果轻提示：德/才清脆、赃低沉、功平和，音量克制。
 * 浏览器策略拦下时静默失败，绝不弹窗报错。
 */
(function () {
  'use strict';
  var ctx = null, master = null, noiseBuf = null;
  var muted = false;
  try { muted = localStorage.getItem('xg-muted') === '1'; } catch (e) { /* 忽略 */ }
  /* 按钮标签随界面语言：app.js 提供 window.XG_T，未加载时回退中文 */
  function soundLabel(k) {
    if (window.XG_T) { var v = window.XG_T(k); if (v && v !== k) return v; }
    return k === 'soundOff' ? '音效：关' : '音效：开';
  }

  function ensureCtx() {
    if (ctx) { if (ctx.state === 'suspended') ctx.resume().catch(function () {}); return ctx; }
    var AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    try {
      ctx = new AC();
      master = ctx.createGain(); master.gain.value = muted ? 0 : .9;
      master.connect(ctx.destination);
      // 预生成噪声缓冲（2 秒白噪声，循环用）
      noiseBuf = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate);
      var d = noiseBuf.getChannelData(0);
      for (var i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    } catch (e) { ctx = null; }
    return ctx;
  }

  function noiseSrc() {
    var s = ctx.createBufferSource(); s.buffer = noiseBuf; s.loop = true;
    return s;
  }

  // 单记嗒嗒：短促带通噪声
  function tick(when, vol, freq) {
    var src = noiseSrc();
    var bp = ctx.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = freq; bp.Q.value = 6;
    var g = ctx.createGain();
    g.gain.setValueAtTime(0, when);
    g.gain.linearRampToValueAtTime(vol, when + .006);
    g.gain.exponentialRampToValueAtTime(.0008, when + .05);
    src.connect(bp); bp.connect(g); g.connect(master);
    src.start(when); src.stop(when + .08);
  }

  // 落定轻响：木头敲击（低频正弦衰减 + 低通噪声）
  function knock(when, vol) {
    var o = ctx.createOscillator(); o.type = 'triangle';
    o.frequency.setValueAtTime(210, when);
    o.frequency.exponentialRampToValueAtTime(74, when + .13);
    var g = ctx.createGain();
    g.gain.setValueAtTime(vol, when);
    g.gain.exponentialRampToValueAtTime(.0008, when + .2);
    o.connect(g); g.connect(master); o.start(when); o.stop(when + .22);
    var src = noiseSrc();
    var lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 700;
    var g2 = ctx.createGain();
    g2.gain.setValueAtTime(vol * .7, when);
    g2.gain.exponentialRampToValueAtTime(.0008, when + .07);
    src.connect(lp); lp.connect(g2); g2.connect(master);
    src.start(when); src.stop(when + .1);
  }

  // 结果轻提示音
  function resultTone(face, when) {
    function tone(freq, t0, dur, vol, type) {
      var o = ctx.createOscillator(); o.type = type || 'sine'; o.frequency.value = freq;
      var g = ctx.createGain();
      g.gain.setValueAtTime(0, t0);
      g.gain.linearRampToValueAtTime(vol, t0 + .012);
      g.gain.exponentialRampToValueAtTime(.0008, t0 + dur);
      o.connect(g); g.connect(master); o.start(t0); o.stop(t0 + dur + .05);
    }
    if (face === '德') { tone(1046, when, .28, .045); tone(1568, when + .07, .34, .035); }
    else if (face === '才') { tone(880, when, .26, .04); }
    else if (face === '赃') { tone(164, when, .4, .055, 'triangle'); tone(110, when + .05, .45, .04, 'triangle'); }
    // 功：不加提示，保持平和
  }

  function spin(durationMs, face) {
    if (muted) return;
    if (!ensureCtx() || !ctx) return;
    try {
      var t0 = ctx.currentTime + .01;
      var dur = durationMs / 1000;
      // 呼呼声：循环噪声经低通，增益随转速起落
      var src = noiseSrc();
      var lp = ctx.createBiquadFilter(); lp.type = 'lowpass';
      lp.frequency.setValueAtTime(420, t0);
      lp.frequency.linearRampToValueAtTime(900, t0 + dur * .25);
      lp.frequency.exponentialRampToValueAtTime(240, t0 + dur);
      var g = ctx.createGain();
      g.gain.setValueAtTime(0, t0);
      g.gain.linearRampToValueAtTime(.055, t0 + .12);
      g.gain.setValueAtTime(.055, t0 + dur * .55);
      g.gain.exponentialRampToValueAtTime(.0008, t0 + dur);
      src.connect(lp); lp.connect(g); g.connect(master);
      src.start(t0); src.stop(t0 + dur + .05);
      // 嗒嗒声：间隔由密到疏（55ms → 300ms），音量渐弱
      var t = 0, interval = .055;
      while (t < dur - .06) {
        var p = t / dur;
        tick(t0 + t, .11 * (1 - p * .65), 1500 + Math.random() * 500);
        interval = .055 + (.3 - .055) * Math.pow(p, 1.6);
        t += interval;
      }
      // 落定 + 结果
      knock(t0 + dur, .16);
      resultTone(face, t0 + dur + .03);
    } catch (e) { /* 静默失败 */ }
  }

  function setMuted(m) {
    muted = m;
    try { localStorage.setItem('xg-muted', m ? '1' : '0'); } catch (e) { /* 忽略 */ }
    if (master && ctx) master.gain.setTargetAtTime(m ? 0 : .9, ctx.currentTime, .02);
    var btn = document.getElementById('btn-sound');
    if (btn) btn.textContent = m ? soundLabel('soundOff') : soundLabel('soundOn');
  }

  window.GameSound = {
    spin: spin,
    toggle: function () { ensureCtx(); setMuted(!muted); return muted; },
    isMuted: function () { return muted; }
  };

  var btn = document.getElementById('btn-sound');
  if (btn) {
    btn.textContent = muted ? soundLabel('soundOff') : soundLabel('soundOn');
    btn.addEventListener('click', function () { window.GameSound.toggle(); });
  }
})();
