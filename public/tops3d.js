/* 两枚真 3D 陀螺（Three.js）— 一人一枚
 * - 模型照实物：黄木方柱、上下双锥尖、四面黑字书法体德才功赃。
 * - 每面贴图为 canvas 绘制：木纹底、回纹边框、描金棱线，字居中；赃面纹样偏暗。
 * - 出字由游戏逻辑决定，本模块只把指定面转到正面停住，绝不另掷。
 * - 加载失败 / WebGL 不可用时静默退出，页面回退到 CSS 平面陀螺。
 */
(function () {
  'use strict';
  if (typeof THREE === 'undefined') return; // CDN 没加载到 → 用 CSS 陀螺

  var FACES = ['德', '才', '功', '赃'];
  // 面在方柱上的朝向角（以 +z 正面为 0°）：德 +z、才 +x、功 -z、赃 -x
  var FACE_ANGLE = { '德': 0, '才': Math.PI / 2, '功': Math.PI, '赃': -Math.PI / 2 };
  var SPIN_MS = 1450;

  function woodCanvas(w, h, dark) {
    var c = document.createElement('canvas'); c.width = w; c.height = h;
    var g = c.getContext('2d');
    var grad = g.createLinearGradient(0, 0, w, 0);
    if (dark) { grad.addColorStop(0, '#a87f3c'); grad.addColorStop(.5, '#bd9147'); grad.addColorStop(1, '#9a7434'); }
    else { grad.addColorStop(0, '#d9b264'); grad.addColorStop(.5, '#ecca7f'); grad.addColorStop(1, '#c79f4b'); }
    g.fillStyle = grad; g.fillRect(0, 0, w, h);
    // 木纹：竖向波纹线
    g.strokeStyle = 'rgba(122,84,32,.28)'; g.lineWidth = 1.4;
    for (var i = 0; i < 30; i++) {
      var x = (i / 30) * w + (Math.random() * 6 - 3);
      g.beginPath(); g.moveTo(x, 0);
      for (var y = 0; y <= h; y += 16) g.lineTo(x + Math.sin(y * .05 + i) * 2.4, y);
      g.stroke();
    }
    // 斑驳
    for (var j = 0; j < 260; j++) {
      g.fillStyle = 'rgba(110,76,30,' + (Math.random() * .05) + ')';
      g.fillRect(Math.random() * w, Math.random() * h, 2, 2);
    }
    return c;
  }

  // 回纹（雷纹）沿矩形内框走一圈
  function drawMeander(g, x, y, w, h, step, color) {
    g.strokeStyle = color; g.lineWidth = 3;
    function run(x0, y0, dx, dy, len) {
      var n = Math.floor(len / step);
      for (var i = 0; i < n; i++) {
        var bx = x0 + dx * i * step, by = y0 + dy * i * step;
        g.beginPath();
        // 单个回纹钩：外—内—回折（用折线近似）
        var s = step * .78, px = -dy, py = dx; // 垂直方向（指向框内）
        g.moveTo(bx, by);
        g.lineTo(bx + dx * s, by + dy * s);
        g.lineTo(bx + dx * s + px * s * .55, by + dy * s + py * s * .55);
        g.lineTo(bx + dx * s * .35 + px * s * .55, by + dy * s * .35 + py * s * .55);
        g.stroke();
      }
    }
    run(x, y, 1, 0, w); run(x + w, y, 0, 1, h); run(x + w, y + h, -1, 0, w); run(x, y + h, 0, -1, h);
  }

  function faceTexture(ch, dark) {
    var c = woodCanvas(256, 320, dark);
    var g = c.getContext('2d');
    // 描金双线框
    g.strokeStyle = '#8a6420'; g.lineWidth = 5; g.strokeRect(10, 10, 236, 300);
    g.strokeStyle = '#e9cd85'; g.lineWidth = 2; g.strokeRect(17, 17, 222, 286);
    // 回纹带
    drawMeander(g, 30, 30, 196, 260, 24, dark ? 'rgba(90,60,20,.55)' : 'rgba(122,84,32,.5)');
    // 中央留白衬底（让字一眼可认）
    var rg = g.createRadialGradient(128, 160, 20, 128, 160, 105);
    rg.addColorStop(0, 'rgba(246,232,190,.85)'); rg.addColorStop(1, 'rgba(246,232,190,0)');
    g.fillStyle = rg; g.fillRect(28, 28, 200, 264);
    // 字
    g.fillStyle = dark ? '#191007' : '#241a08';
    g.font = '150px "Kaiti SC","STKaiti","KaiTi",serif';
    g.textAlign = 'center'; g.textBaseline = 'middle';
    g.shadowColor = 'rgba(255,244,205,.55)'; g.shadowBlur = 3; g.shadowOffsetY = 2;
    g.fillText(ch, 128, 166);
    var tex = new THREE.CanvasTexture(c);
    tex.anisotropy = 4;
    if (THREE.sRGBEncoding !== undefined) tex.encoding = THREE.sRGBEncoding;
    return tex;
  }

  function plainWoodTexture(dark) {
    var tex = new THREE.CanvasTexture(woodCanvas(128, 128, dark));
    if (THREE.sRGBEncoding !== undefined) tex.encoding = THREE.sRGBEncoding;
    return tex;
  }

  function buildTop() {
    var group = new THREE.Group();
    var mats = [
      new THREE.MeshStandardMaterial({ map: faceTexture('才', false), roughness: .62, metalness: .05 }), // +x
      new THREE.MeshStandardMaterial({ map: faceTexture('赃', true), roughness: .7, metalness: .05 }),  // -x
      new THREE.MeshStandardMaterial({ map: plainWoodTexture(false), roughness: .7 }),                    // +y
      new THREE.MeshStandardMaterial({ map: plainWoodTexture(true), roughness: .7 }),                     // -y
      new THREE.MeshStandardMaterial({ map: faceTexture('德', false), roughness: .62, metalness: .05 }), // +z
      new THREE.MeshStandardMaterial({ map: faceTexture('功', false), roughness: .62, metalness: .05 })  // -z
    ];
    var body = new THREE.Mesh(new THREE.BoxGeometry(1.12, 1.5, 1.12), mats);
    group.add(body);
    group.userData.body = body; // 面字贴图随界面语言换字形时重建材质要用
    // 描金棱线
    var edges = new THREE.LineSegments(
      new THREE.EdgesGeometry(body.geometry),
      new THREE.LineBasicMaterial({ color: 0xc9a227 })
    );
    group.add(edges);
    // 上下双锥尖（四棱锥，与方柱对齐）+ 描金棱
    var coneMat = new THREE.MeshStandardMaterial({ map: plainWoodTexture(false), roughness: .58, metalness: .08 });
    var coneGeo = new THREE.ConeGeometry(.79, .78, 4);
    var up = new THREE.Mesh(coneGeo, coneMat);
    up.rotation.y = Math.PI / 4; up.position.y = .75 + .39;
    var down = new THREE.Mesh(coneGeo, coneMat);
    down.rotation.y = Math.PI / 4; down.rotation.x = Math.PI; down.position.y = -.75 - .39;
    group.add(up); group.add(down);
    [up, down].forEach(function (cone) {
      var ce = new THREE.LineSegments(
        new THREE.EdgesGeometry(coneGeo),
        new THREE.LineBasicMaterial({ color: 0xa8821f })
      );
      ce.rotation.copy(cone.rotation); ce.position.copy(cone.position);
      group.add(ce);
    });
    // 锥根描金箍
    var bandMat = new THREE.MeshStandardMaterial({ color: 0xc9a227, roughness: .35, metalness: .55 });
    [.78, -.78].forEach(function (y) {
      var band = new THREE.Mesh(new THREE.CylinderGeometry(.8, .8, .07, 4), bandMat);
      band.rotation.y = Math.PI / 4; band.position.y = y;
      group.add(band);
    });
    // 顶柄
    var handle = new THREE.Mesh(
      new THREE.CylinderGeometry(.07, .09, .34, 10),
      new THREE.MeshStandardMaterial({ color: 0x8a5a33, roughness: .5 })
    );
    handle.position.y = 1.32 + .17;
    group.add(handle);
    group.rotation.x = -.1;
    return group;
  }

  var tops = [];
  function makeScene(hostId) {
    var host = document.getElementById(hostId);
    if (!host) return null;
    var renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(132, 176);
    if (THREE.sRGBEncoding !== undefined) renderer.outputEncoding = THREE.sRGBEncoding;
    host.appendChild(renderer.domElement);
    var scene = new THREE.Scene();
    scene.add(new THREE.HemisphereLight(0xfff3d6, 0x6b4e26, .95));
    var key = new THREE.DirectionalLight(0xffe9bb, .85);
    key.position.set(2.5, 4, 3.5); scene.add(key);
    var rim = new THREE.DirectionalLight(0xbfd6ce, .3);
    rim.position.set(-3, 1.5, -2); scene.add(rim);
    var cam = new THREE.PerspectiveCamera(38, 132 / 176, .1, 50);
    cam.position.set(0, .55, 5.6); cam.lookAt(0, .1, 0);
    var pivot = new THREE.Group();
    var top = buildTop();
    pivot.add(top); scene.add(pivot);
    var st = { host: host, renderer: renderer, scene: scene, cam: cam, pivot: pivot, top: top,
               rotY: -.35, dragX: 0, dragY: 0, spin: null };
    top.rotation.y = st.rotY;
    // 拖动视角（不影响出字判定；旋转中不响应拖动）
    var dragging = false, lx = 0, ly = 0;
    renderer.domElement.addEventListener('pointerdown', function (e) {
      dragging = true; lx = e.clientX; ly = e.clientY;
    });
    window.addEventListener('pointermove', function (e) {
      if (!dragging || st.spin) return;
      st.dragX += (e.clientX - lx) * .012;
      st.dragY = Math.max(-.5, Math.min(.45, st.dragY + (e.clientY - ly) * .006));
      lx = e.clientX; ly = e.clientY;
    });
    window.addEventListener('pointerup', function () { dragging = false; });
    return st;
  }

  try {
    var a = makeScene('top-host-0');
    var b = makeScene('top-host-1');
    if (!a || !b) return;
    tops = [a, b];
  } catch (e) {
    return; // WebGL 不可用 → CSS 回退
  }
  document.body.classList.add('has3d');

  var last = performance.now();
  (function loop(now) {
    requestAnimationFrame(loop);
    var t = now || performance.now();
    tops.forEach(function (st, i) {
      if (st.spin) {
        var p = Math.min(1, (t - st.spin.t0) / SPIN_MS);
        var e = 1 - Math.pow(1 - p, 3); // easeOutCubic：快起慢停
        st.top.rotation.y = st.spin.from + (st.spin.to - st.spin.from) * e;
        st.top.rotation.x = -.1 - Math.sin(p * Math.PI) * .16; // 转时微倾，带动感
        st.top.position.y = Math.sin(p * Math.PI) * .1;
        if (p >= 1) {
          var cb = st.spin.cb; st.spin = null;
          st.top.rotation.x = -.1; st.top.position.y = 0;
          if (st.host) st.host.classList.add('landed');
          setTimeout(function () { st.host && st.host.classList.remove('landed'); }, 650);
          cb && cb();
        }
      } else {
        // 待命时极轻的呼吸摆动，陈设感
        st.top.rotation.y += ((st.rotY + st.dragX) - st.top.rotation.y) * .08;
        st.top.rotation.x = -.1 + st.dragY + Math.sin(t * .0006 + i * 2) * .012;
      }
      st.renderer.render(st.scene, st.cam);
    });
    last = t;
  })(performance.now());

  window.Tops3D = {
    ready: true,
    spin: function (idx, face, cb) {
      var st = tops[idx % 2];
      if (!st || st.spin) { cb && cb(); return; }
      var base = -FACE_ANGLE[face];
      var cur = st.top.rotation.y;
      var turns = 3; // 至少整转三圈再落到目标面
      var to = base + Math.PI * 2 * (Math.floor((cur - base) / (Math.PI * 2)) + 1 + turns);
      st.spin = { from: cur, to: to, t0: performance.now(), cb: cb };
      st.rotY = to; st.dragX = 0;
    },
    /* 界面语言切换：四面字换成对应字形（数据面仍是德才功赃）。
     * labels 为 {德:字形, 才:字形, 功:字形, 赃:字形}，缺省用原字。 */
    setFaceLabels: function (labels) {
      tops.forEach(function (st) {
        if (!st || !st.top || !st.top.userData.body) return;
        st.top.userData.body.material = [
          new THREE.MeshStandardMaterial({ map: faceTexture(labels['才'] || '才', false), roughness: .62, metalness: .05 }),
          new THREE.MeshStandardMaterial({ map: faceTexture(labels['赃'] || '赃', true), roughness: .7, metalness: .05 }),
          new THREE.MeshStandardMaterial({ map: plainWoodTexture(false), roughness: .7 }),
          new THREE.MeshStandardMaterial({ map: plainWoodTexture(true), roughness: .7 }),
          new THREE.MeshStandardMaterial({ map: faceTexture(labels['德'] || '德', false), roughness: .62, metalness: .05 }),
          new THREE.MeshStandardMaterial({ map: faceTexture(labels['功'] || '功', false), roughness: .62, metalness: .05 })
        ];
      });
    }
  };
})();
