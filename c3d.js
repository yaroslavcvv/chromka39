// 3D-вид конструктора. three.js грузится только когда открыли вкладку «3D».
const V3 = { T: null, OC: null, loading: null, r: null, scene: null, cam: null, ctl: null, group: null, key: '', tex: {}, kind: '', pick: [] };

function load3D() {
  if (!V3.loading) V3.loading = Promise.all([import('three'), import('three/addons/controls/OrbitControls.js'), import('three/addons/environments/RoomEnvironment.js')])
    .then(([T, oc, re]) => { V3.T = T; V3.OC = oc.OrbitControls; V3.RE = re.RoomEnvironment; });
  return V3.loading;
}

async function mount3D(el, cfg, sel) {
  if (!el) return;
  try { await load3D(); } catch (e) {
    V3.loading = null;
    el.innerHTML = '<div class="empty" style="padding:40px 10px"><b>3D не загрузился</b>Нужен интернет. Попробуйте ещё раз чуть позже.</div>';
    return;
  }
  if (!el.isConnected) return;
  const T = V3.T;
  if (!V3.r) init3D();
  el.innerHTML = '';
  el.appendChild(V3.r.domElement);
  fit3DSize(el);
  const { id: _i, name: _n, ...rest } = cfg;
  const key = JSON.stringify([rest, sel]);
  if (key !== V3.key) {
    V3.key = key; build3D(cfg, sel);
    const ak = cfg.kind + cfg.antresol + wallsOf(cfg).map(w => w.id + w.c.wall).join();
    if (V3.kind !== ak) { V3.kind = ak; aim3D(cfg); }
  }
  if (!V3.ro) { V3.ro = new ResizeObserver(() => V3.r.domElement.isConnected && fit3DSize(V3.r.domElement.parentNode)); }
  V3.ro.disconnect(); V3.ro.observe(el);
  loop3D();
}

function init3D() {
  const T = V3.T;
  const r = V3.r = new T.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true });
  r.setPixelRatio(Math.min(devicePixelRatio, 2));
  r.outputColorSpace = T.SRGBColorSpace;
  r.toneMapping = T.ACESFilmicToneMapping; r.toneMappingExposure = 0.9;
  r.shadowMap.enabled = true; r.shadowMap.type = T.PCFSoftShadowMap;
  const s = V3.scene = new T.Scene();
  s.background = new T.Color('#efe9df');
  s.environment = new T.PMREMGenerator(r).fromScene(new V3.RE(), 0.04).texture;
  s.environmentIntensity = 0.45;
  V3.cam = new T.PerspectiveCamera(38, 1, 0.05, 60);
  s.add(new T.HemisphereLight('#fffaf2', '#a8987e', 0.55));
  const sun = new T.DirectionalLight('#fff4e6', 1.7);
  sun.position.set(-3, 3.5, 3); sun.castShadow = true;
  sun.shadow.mapSize.set(1024, 1024); sun.shadow.bias = -0.0004; sun.shadow.normalBias = 0.02;
  Object.assign(sun.shadow.camera, { left: -6, right: 6, top: 6, bottom: -2, near: .5, far: 15 });
  V3.sun = sun; s.add(sun); s.add(sun.target);
  const fill = new T.DirectionalLight('#e8eef5', 0.6); fill.position.set(4, 2, 5); s.add(fill);
  const ctl = V3.ctl = new V3.OC(V3.cam, r.domElement);
  ctl.enableDamping = true; ctl.dampingFactor = 0.08;
  ctl.minPolarAngle = 0.35; ctl.maxPolarAngle = 1.62;
  ctl.minAzimuthAngle = -1.05; ctl.maxAzimuthAngle = 1.05;
  ctl.screenSpacePanning = true;
  V3.group = new T.Group(); s.add(V3.group);
  // нажатие на модуль — как в схеме
  r.domElement.addEventListener('dblclick', () => CFG && aim3D(CFG));
  let down = null;
  r.domElement.addEventListener('pointerdown', e => { down = [e.clientX, e.clientY]; });
  r.domElement.addEventListener('pointerup', e => {
    if (!down || Math.hypot(e.clientX - down[0], e.clientY - down[1]) > 6) return;
    const b = r.domElement.getBoundingClientRect();
    const ray = new T.Raycaster();
    ray.setFromCamera(new T.Vector2((e.clientX - b.left) / b.width * 2 - 1, -(e.clientY - b.top) / b.height * 2 + 1), V3.cam);
    const hit = ray.intersectObjects(V3.pick, false)[0];
    if (hit) { const u = hit.object.userData; pickWall(u.w || 'A', u.row, u.i); }
  });
}

function fit3DSize(el) {
  if (!el) return;
  const w = el.clientWidth || 340, h = el.clientHeight || Math.round(w * .82);
  V3.r.setSize(w, h, false);
  V3.r.domElement.style.width = '100%'; V3.r.domElement.style.height = '100%';
  V3.cam.aspect = w / h; V3.cam.updateProjectionMatrix();
  if (V3.asp && Math.abs(V3.asp - w / h) > .15 && CFG && CFG.rows) aim3D(CFG);
  V3.asp = w / h;
}

function loop3D() {
  if (V3.running) return;
  V3.running = true;
  const tick = () => {
    if (!V3.r.domElement.isConnected) { V3.running = false; return; }
    applyDoors(); V3.ctl.update(); V3.r.render(V3.scene, V3.cam);
    requestAnimationFrame(tick);
  };
  tick();
}

function aim3D(cfg) {
  const P = PRODUCTS[cfg.kind], ws = wallsOf(cfg), A = wallOf(cfg, 'A');
  const W = Math.max(A.wall, usedW(A)) / 1000;
  const Dp = Math.max(0, ...ws.filter(w => w.id === 'B' || w.id === 'C').map(w => w.c.wall), ws.some(w => w.id === 'I') ? 2400 : 0) / 1000;
  const topY = Math.max(.9, ...allPlaced(cfg).map(p => (p.y + p.h + (cfg.antresol && p.row === 'main' ? ANT_H : 0)) / 1000)); const Hh = Math.max(topY, 2.2);
  const cx = W / 2, cy = Hh * .46, tz = Math.max(.3, Dp * .4);
  const fov = V3.cam.fov * Math.PI / 180, asp = Math.max(V3.cam.aspect, .3);
  const dist = Math.max((W * 1.08) / (2 * Math.tan(fov / 2) * asp), (Hh * 1.12) / (2 * Math.tan(fov / 2)), 2.2) + .4 + Dp * .35;
  V3.ctl.target.set(cx, cy, tz);
  V3.cam.position.set(cx + dist * .26, cy + dist * .2, tz + dist * .96);
  V3.ctl.minDistance = 0.8; V3.ctl.maxDistance = dist * 2.2;
  V3.sun.position.set(cx - 3, 3.5, 3 + Dp); V3.sun.target.position.set(cx, 0.8, Dp / 2);
  V3.ctl.update();
}

// текстура фасада: та же отрисовка, что в схеме, только в картинку
function facadeTex(c, f, row) {
  const T = V3.T;
  const k = [f.t, Math.round(f.w), Math.round(f.h), row, c.col, c.mill].join('|');
  if (V3.tex[k]) return V3.tex[k];
  const cv = document.createElement('canvas');
  const sc = Math.min(1024 / Math.max(f.w, f.h), 0.9);
  cv.width = Math.max(16, Math.round(f.w * sc)); cv.height = Math.max(16, Math.round(f.h * sc));
  const g = cv.getContext('2d'); g.fillStyle = c.col; g.fillRect(0, 0, cv.width, cv.height);
  const tex = new T.CanvasTexture(cv); tex.colorSpace = T.SRGBColorSpace; tex.anisotropy = 4;
  const cc = { ...c, handle: 'none', mode: 'front', row, Y: y => f.h - y };
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${cv.width}" height="${cv.height}" viewBox="0 0 ${f.w} ${f.h}">${DEFS}${door(cc, 0, 0, f.w, f.h, f.t, f.hp).replace(/vector-effect="non-scaling-stroke"/g, '').replace(/stroke-width="([\d.]+)"/g, (m, v) => `stroke-width="${v * 4}"`).replace(/rgba\(0,0,0,\.22\)/g, 'rgba(0,0,0,.30)')}</svg>`;
  const img = new Image();
  img.onload = () => { g.drawImage(img, 0, 0, cv.width, cv.height); tex.needsUpdate = true; };
  img.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg);
  return V3.tex[k] = tex;
}

// текстура материала для 3D (одна на материал, повторяется по размеру в мм)
function tex3D(key) {
  const T = V3.T, cv = texCanvas(key, 512);
  if (!cv) return null;
  V3.ttx = V3.ttx || {};
  if (V3.ttx[key] && V3.ttx[key].image === cv) return V3.ttx[key];
  const t = new T.CanvasTexture(cv); t.colorSpace = T.SRGBColorSpace; t.wrapS = t.wrapT = T.RepeatWrapping; t.anisotropy = 8;
  t.userData.mm = cv._size;
  if (!cv._ready) (cv._wait = cv._wait || []).push(() => { t.needsUpdate = true; });
  return V3.ttx[key] = t;
}
// развёртка коробки в миллиметрах: текстура не растягивается на больших деталях
function uvMM(geo, w, h, d, mm) {
  const uv = geo.attributes.uv, dims = [[d, h], [d, h], [w, d], [w, d], [w, h], [w, h]];
  for (let f = 0; f < 6; f++) for (let i = 0; i < 4; i++) { const j = f * 4 + i; uv.setXY(j, uv.getX(j) * dims[f][0] / mm, uv.getY(j) * dims[f][1] / mm); }
  uv.needsUpdate = true;
}

function build3D(cfg, sel) {
  const T = V3.T, G = V3.group, mm = 1 / 1000;
  G.traverse(o => { if (o.isMesh) { o.geometry?.dispose(); [].concat(o.material || []).forEach(m => m.dispose()); } });
  G.clear(); V3.pick = []; V3.doors = [];
  if (Object.keys(V3.tex).length > 300) { Object.values(V3.tex).forEach(t => t.dispose()); V3.tex = {}; }
  const P = PRODUCTS[cfg.kind], H = P.H, c = ctxOf(cfg, 'front', H);
  const ws = wallsOf(cfg), get = id => (ws.find(x => x.id === id) || {}).c;
  const A = get('A') || cfg, WA = Math.max(A.wall, usedW(A), sumRow(A, 'up'));
  const WB = get('B')?.wall || 0, WC = get('C')?.wall || 0, ia = get('I') ? islandAt(cfg) : null;
  const depth = Math.max(WB, WC, ia ? ia.z + 900 : 0);
  let TG = G;
  const mat = (color, o = {}) => new T.MeshStandardMaterial({ color, roughness: .62, metalness: 0, ...o });
  const box = (x, y, z, w, h, d, m, shadow = true) => {
    const geo = new T.BoxGeometry(Math.max(w, 1) * mm, Math.max(h, 1) * mm, Math.max(d, 1) * mm);
    const tm = [].concat(m).find(x => x.map && x.map.userData.mm);
    if (tm) uvMM(geo, w, h, d, tm.map.userData.mm);
    const b = new T.Mesh(geo, m);
    b.position.set((x + w / 2) * mm, (y + h / 2) * mm, (z + d / 2) * mm);
    b.castShadow = shadow; b.receiveShadow = true; TG.add(b); return b;
  };
  // комната: пол, стены
  const ft = tex3D(typeof floorKey === 'function' ? floorKey(cfg) : 'room.floor'), wt = tex3D('room.wall');
  const Dm = Math.max(6, depth * mm + 2.5), x0 = WB ? 0 : -3, x1 = WC ? WA * mm : WA * mm + 3;
  const fm = mat(ft ? '#ffffff' : '#d9c6a8', { roughness: .8, map: ft ? ft.clone() : null });
  if (ft) { fm.map.repeat.set((x1 - x0 + 1) / (ft.userData.mm * mm), Dm / (ft.userData.mm * mm)); fm.map.needsUpdate = true; }
  const floor = new T.Mesh(new T.PlaneGeometry(x1 - x0 + 1, Dm), fm);
  floor.rotation.x = -Math.PI / 2; floor.position.set((x0 + x1) / 2, 0, Dm / 2 - .4); floor.receiveShadow = true; G.add(floor);
  const wallMat = len => { const m = mat(cfg.wallC || '#ffffff', { roughness: .95, map: wt ? wt.clone() : null }); if (!wt) m.color.set(cfg.wallC || '#ebe4d8'); else { m.map.repeat.set(len / (wt.userData.mm * mm), H / wt.userData.mm); m.map.needsUpdate = true; } return m; };
  const wall = new T.Mesh(new T.PlaneGeometry(x1 - x0, H * mm), wallMat(x1 - x0));
  wall.position.set((x0 + x1) / 2, H * mm / 2, 0); wall.receiveShadow = true; G.add(wall);
  [[WB, 0, Math.PI / 2], [WC, WA * mm, -Math.PI / 2]].forEach(([len, x, ry]) => {
    if (!len) return; const L = len * mm + .6;
    const sw = new T.Mesh(new T.PlaneGeometry(L, H * mm), wallMat(L));
    sw.rotation.y = ry; sw.position.set(x, H * mm / 2, L / 2); sw.receiveShadow = true; G.add(sw);
  });

  const bt = tex3D('body.' + cfg.body);
  const body = bt ? mat('#ffffff', { map: bt, roughness: .7 }) : mat(c.body), inner = mat(shade(c.body, -14)), metal = mat('#9a958f', { metalness: .7, roughness: .3 });
  const edge0 = mat(c.col, { roughness: CV(cfg.cover).k >= 1.3 ? .25 : .6 });
  const FT = 18, T16 = 16;
  const glossy = cfg.cover === 'gloss' || cfg.cover === 'met';
  const hm = mat('#a9a5a0', { metalness: .35, roughness: .35 });
  const handle3D = (row, x, y, w, h, t, hp, z) => {
    if (c.handle !== 'bar' && c.handle !== 'knob' || t === 'oven') return;
    const knob = (cx, cy) => { const k = new T.Mesh(new T.CylinderGeometry(.013, .013, .025, 20), hm); k.rotation.x = Math.PI / 2; k.position.set(cx * mm, cy * mm, (z + 12) * mm); k.castShadow = true; TG.add(k); };
    if (t === 'drawer' || t === 'flap' || t === 'panel') {
      const len = Math.min(w * .35, 220), cy = row === 'up' ? y + 45 : y + h - Math.min(45, h * .25);
      if (c.handle === 'knob') knob(x + w / 2, cy); else box(x + w / 2 - len / 2, cy - 6, z, len, 12, 24, hm);
    } else if (hp && hp !== 'none') {
      const len = Math.min(h * .3, 200), hx = hp === 'l' ? x + 38 : x + w - 38;
      const yb = row === 'up' ? y + 50 : row === 'low' ? y + h - 50 - len : Math.min(y + h - 60, Math.max(y + 60 + len, 1150)) - len;
      if (c.handle === 'knob') knob(hx, yb + len / 2); else box(hx - 6, yb, z, 12, len, 24, hm);
    }
  };
  // дверца на петлях: всё, что внутри группы, поворачивается вокруг петли
  const hinge = (g, px, py, pz, a) => {
    g.position.set(px * mm, py * mm, pz * mm); g.children.forEach(ch => ch.position.sub(g.position));
    V3.doors.push({ g, ...a, z0: g.position.z });
  };
  const SHELF_K = ['doors1', 'doors2', 'glass', 'mirror', 'lift', 'tallShelves', 'corner', 'cornerR', 'flaps', 'shoe', 'dryer'];

  const buildWall = (wc, id, sel) => {
    const ps = placed(wc), o = offOf(wc), lr = P.rows.find(r => r.id === 'low'), ur = P.rows.find(r => r.id === 'up');
    if (usedW(wc) > wc.wall && id !== 'I') box(wc.wall, 0, 0, 8, H, 8, mat('#b4483c'), false);
    if (typeof marks3D === 'function' && id !== 'I') marks3D(wc, box, mat, H);
    // фартук и подсветка
    if (P.top && ur && lr && id !== 'I' && sumRow(wc, 'low')) {
      const ay = lr.y + lr.h + P.topH, xa = o.L.low ? 0 : -15, xb = o.L.low + sumRow(wc, 'low') + (o.R.low && usedW(wc) >= wc.wall - 50 ? o.R.low : 0);
      const ak = typeof apronKey === 'function' ? apronKey(cfg) : null, at = ak ? tex3D(ak) : null;
      if (at || cfg.apron === 'glass') {
        const am = at ? mat('#ffffff', { map: at, roughness: ak.includes('tile') ? .35 : .5 }) : mat(shade(cfg.wallC || '#ebe4d8', -10), { roughness: .08, metalness: .1 });
        box(xa, ay, 0, xb - xa, ur.y - ay, 6, am, false);
      }
      if (cfg.light) {
        if (!V3.glowTex) { const cv = document.createElement('canvas'); cv.width = 4; cv.height = 128; const g = cv.getContext('2d'), gr = g.createLinearGradient(0, 0, 0, 128); gr.addColorStop(0, 'rgba(255,236,200,.85)'); gr.addColorStop(1, 'rgba(255,236,200,0)'); g.fillStyle = gr; g.fillRect(0, 0, 4, 128); V3.glowTex = new T.CanvasTexture(cv); V3.glowTex.colorSpace = T.SRGBColorSpace; }
        const gm = new T.MeshBasicMaterial({ map: V3.glowTex, transparent: true, blending: T.AdditiveBlending, depthWrite: false });
        const strip = mat('#fff4dc', { emissive: '#fff1d0', emissiveIntensity: 2.2 });
        ps.filter(p => p.row === 'up' && p.mod.k !== 'void' && p.mod.k !== 'hood').forEach(p => {
          const gl = new T.Mesh(new T.PlaneGeometry((p.w - 20) * mm, (p.y - ay) * mm), gm);
          gl.position.set((p.x + p.w / 2) * mm, (ay + (p.y - ay) / 2) * mm, 8 * mm); TG.add(gl);
          const gt = new T.Mesh(new T.PlaneGeometry((p.w - 20) * mm, .42), gm.clone()); gt.material.opacity = .55;
          gt.rotation.x = -Math.PI / 2; gt.rotation.z = Math.PI; gt.position.set((p.x + p.w / 2) * mm, (ay + 1.5) * mm, .21); TG.add(gt);
          box(p.x + 20, p.y - 10, p.d - 70, p.w - 40, 10, 24, strip, false);
        });
      }
    }
    ps.forEach(p => {
      const k = p.mod.k; if (k === 'void') return;
      const cm = p.color ? { ...c, col: C(p.color).hex } : c;
      const edge = p.color ? mat(cm.col, { roughness: CV(cfg.cover).k >= 1.3 ? .25 : .6 }) : edge0;
      const isSel = sel && sel.row === p.row && sel.i === p.i;
      const mark = o => { o.userData = { row: p.row, i: p.i, w: id }; V3.pick.push(o); return o; };
      const d = p.d, z0 = 0, back = id === 'I' ? body : inner;
      if (P.plinth && p.y > 0 && p.row !== 'up') box(p.x, 0, id === 'I' ? 50 : 0, p.w, p.y, d - (id === 'I' ? 100 : 50), mat(shade(c.body, -25)));
      if (k === 'hood') {
        mark(box(p.x, p.y + p.h * .45, z0, p.w, p.h * .55, d, body));
        const cone = new T.Mesh(new T.CylinderGeometry(p.w * .16 * mm, p.w * .42 * mm, p.h * .35 * mm, 4, 1), mat('#b8b8b6', { metalness: .6, roughness: .35 }));
        cone.rotation.y = Math.PI / 4; cone.scale.z = .7;
        cone.position.set((p.x + p.w / 2) * mm, (p.y + p.h * .28) * mm, d * .55 * mm); cone.castShadow = true; TG.add(mark(cone));
      } else {
        // корпус из плит: боковины, дно, крыша, задняя стенка — внутри видно, когда дверцы открыты
        const t = 18;
        mark(box(p.x, p.y, z0, p.w, p.h, 6, ['open', 'bottle', 'rod', 'hanger', 'bench'].includes(k) ? inner : back));
        mark(box(p.x, p.y, z0, t, p.h, d, body)); mark(box(p.x + p.w - t, p.y, z0, t, p.h, d, body));
        mark(box(p.x + t, p.y, z0, p.w - 2 * t, t, d, body)); mark(box(p.x + t, p.y + p.h - t, z0, p.w - 2 * t, t, d, body));
        const step = k === 'bottle' ? 120 : k === 'bench' ? 200 : 360;
        if (k === 'open' || k === 'bottle' || k === 'bench') for (let yy = p.y + p.h - step; yy > p.y + 60; yy -= step) box(p.x + t, yy, z0, p.w - 2 * t, t, d - 10, body);
        if (SHELF_K.includes(k)) { const n = Math.max(1, Math.round(p.h / 400) - 1); for (let j = 1; j <= n; j++) box(p.x + t, p.y + p.h * j / (n + 1), z0 + 6, p.w - 2 * t, t, d - 30, body); }
        if (k === 'rod' || k === 'hanger') {
          box(p.x + t, p.y + p.h * .86, z0, p.w - 2 * t, t, d, body);
          if (k === 'rod') { const r = new T.Mesh(new T.CylinderGeometry(.012, .012, (p.w - 40) * mm, 12), metal); r.rotation.z = Math.PI / 2; r.position.set((p.x + p.w / 2) * mm, (p.y + p.h * .8) * mm, d / 2 * mm); r.castShadow = true; TG.add(r); }
          else { for (let hx = p.x + 90; hx < p.x + p.w - 40; hx += 150) box(hx - 10, p.y + p.h * .74, z0, 20, 20, 90, metal); box(p.x + t, p.y + 480, z0, p.w - 2 * t, 30, d, body); }
        }
        if (k === 'bench') box(p.x - 4, p.y + p.h - 4, z0, p.w + 8, 70, d + 10, mat('#cbbca8', { roughness: .9 }));
      }
      // фасады: каждый в своей группе, чтобы открывался
      const facade = (f, fy0, row) => {
        let front;
        if (f.t === 'glass') front = mat('#c6d6db', { transparent: true, opacity: .45, roughness: .05, metalness: .1 });
        else if (f.t === 'mirror') front = mat('#eef4f6', { roughness: .06, metalness: .55 });
        else front = new T.MeshStandardMaterial({ map: facadeTex(cm, f, row), roughness: f.t === 'oven' ? .3 : glossy ? .22 : .6, metalness: cfg.cover === 'met' ? .35 : 0 });
        if (isSel) front.emissive = new T.Color('#2f5d50'), front.emissiveIntensity = .25;
        const g = new T.Group(); TG.add(g); const keep = TG; TG = g;
        const ex = p.x + f.x, ey = fy0 + f.y, ft = f.t === 'mirror' && k === 'mirrorPanel' ? 6 : FT, zf = k === 'mirrorPanel' ? 0 : d;
        if (f.t === 'glass') {
          const fr = Math.min(70, f.w * .13, f.h * .13);
          [[0, 0, f.w, fr], [0, f.h - fr, f.w, fr], [0, 0, fr, f.h], [f.w - fr, 0, fr, f.h]].forEach(([a, b, w, h]) => mark(box(ex + a, ey + b, d, w, h, FT, edge)));
          mark(box(ex + fr, ey + fr, d + 6, f.w - 2 * fr, f.h - 2 * fr, 4, front, false));
          if (c.handle === 'bar' || c.handle === 'knob') box(f.hp === 'l' ? ex + 30 : ex + f.w - 42, ey + (row === 'up' ? 50 : f.h - 250), d + FT, 12, 200, 22, metal);
        } else {
          mark(box(ex, ey, zf, f.w, f.h, ft, [edge, edge, edge, edge, front, edge]));
          handle3D(row, ex, ey, f.w, f.h, f.t, f.hp, zf + ft);
          if (f.t === 'drawer') box(ex + 30, ey + 25, 40, f.w - 60, Math.max(60, f.h - 70), d - 40, inner); // коробка ящика
        }
        TG = keep;
        if (k === 'mirrorPanel' || k === 'hood' || f.t === 'oven' || f.t === 'panel') return;
        if (f.t === 'drawer') hinge(g, 0, 0, 0, { dz: (d - 80) * .8 * mm });
        else if (f.t === 'flap') row === 'up' || row === 'ant' ? hinge(g, ex, ey + f.h, zf, { axis: 'x', ang: -1.25 }) : hinge(g, ex, ey, zf, { axis: 'x', ang: 1.2 });
        else if (f.hp && f.hp !== 'none') hinge(g, f.hp === 'l' ? ex + f.w : ex, ey, zf, { axis: 'y', ang: f.hp === 'l' ? 1.75 : -1.75 });
      };
      facadesOf(k, p.w, p.h).forEach(f => facade(f, p.y, p.row));
      if (c.antresol && p.row === 'main') {
        mark(box(p.x, p.y + p.h, z0, p.w, ANT_H, d, body));
        antresolOf(p.w).forEach(a => facade({ t: 'flap', x: a.x, y: 1.5, w: a.w, h: ANT_H - 3 }, p.y + p.h, 'ant'));
      }
      if (c.handle === 'gola' && p.row === 'low' && facadesOf(k, p.w, p.h).length) box(p.x, p.y + p.h - 22, d, p.w, 22, FT + 2, mat('#6f6b66'));
    });
    // столешница, мойка, варочная
    if (P.top && sumRow(wc, 'low')) {
      const ty = lr.y + lr.h, tp = topOf(cfg), tpt = tex3D('top.' + tp.id);
      const tm = mat(tpt ? '#ffffff' : tp.hex, { map: tpt, roughness: tp.id === 'quartz' || tp.id === 'acryl' ? .3 : .7 });
      const xa = o.L.low ? o.L.low : -15, xb = o.L.low + sumRow(wc, 'low') + (o.R.low ? 0 : 15), za = id === 'I' ? -300 : 0;
      box(xa, ty, za, xb - xa, P.topH, lr.d + FT + 20 - za, tm);
      ps.filter(p => p.mod.k === 'hob').forEach(p => {
        box(p.x + p.w * .08, ty + P.topH, 60, p.w * .84, 6, 500, mat('#111214', { roughness: .15, metalness: .2 }), false);
        [[.3, .3], [.7, .3], [.3, .7], [.7, .7]].forEach(([a, b]) => { const r = new T.Mesh(new T.CylinderGeometry(.075, .075, .002, 32), mat('#3a3a3d', { roughness: .5 })); r.position.set((p.x + p.w * (.08 + .84 * a)) * mm, (ty + P.topH + 7) * mm, (60 + 500 * b) * mm); TG.add(r); });
      });
      ps.filter(p => p.mod.k === 'sink').forEach(p => {
        const sw = Math.min(p.w - 140, 560);
        box(p.x + (p.w - sw) / 2, ty + P.topH - 2, 90, sw, 4, 420, mat('#9ea2a6', { metalness: .8, roughness: .25 }), false);
        box(p.x + (p.w - sw) / 2 + 20, ty + P.topH - 1, 110, sw - 40, 4, 380, mat('#5e6266', { metalness: .6, roughness: .35 }), false);
        const fx = (p.x + p.w / 2) * mm, fz = .06;
        const st = new T.Mesh(new T.CylinderGeometry(.014, .018, .3, 16), metal); st.position.set(fx, (ty + P.topH) * mm + .15, fz); st.castShadow = true; TG.add(st);
        const sp = new T.Mesh(new T.CylinderGeometry(.011, .011, .2, 16), metal); sp.rotation.x = Math.PI / 2; sp.position.set(fx, (ty + P.topH) * mm + .29, fz + .1); sp.castShadow = true; TG.add(sp);
      });
    }
  };
  ws.forEach(({ id, c: wc }) => {
    const g = new T.Group(); G.add(g); TG = g;
    if (id === 'B') { g.rotation.y = Math.PI / 2; g.position.set(0, 0, WB * mm); }
    if (id === 'C') { g.rotation.y = -Math.PI / 2; g.position.set(WA * mm, 0, 0); }
    if (id === 'I') g.position.set(ia.x * mm, 0, ia.z * mm);
    buildWall(wc, id, id === (cfg.aw || 'A') ? sel : null);
  });
  TG = G;
  applyDoors(true);
}
// открыть / закрыть все дверцы и ящики
function applyDoors(now) {
  const t = V3.open ? 1 : 0;
  if (V3.ok == null) V3.ok = 0;
  if (now) V3.ok = t; else if (Math.abs(V3.ok - t) < .002) return; else V3.ok += (t - V3.ok) * .14;
  (V3.doors || []).forEach(a => {
    if (a.axis === 'y') a.g.rotation.y = a.ang * V3.ok;
    else if (a.axis === 'x') a.g.rotation.x = a.ang * V3.ok;
    else a.g.position.z = a.z0 + a.dz * V3.ok;
  });
}
