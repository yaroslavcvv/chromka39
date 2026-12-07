// Комната и удобства конструктора: форма кухни (угловая, П, остров), окна и трубы,
// подсказки мастера, фартук и подсветка, готовые проекты, подбор, варианты, техника, замер.

// ---------- стены ----------
function switchWall(id, quiet) {
  const aw = CFG.aw || 'A'; if (id === aw || !CFG.ext || !CFG.ext[id]) return;
  CFG.ext[aw] = { wall: CFG.wall, rows: CFG.rows, marks: CFG.marks || [] };
  const d = CFG.ext[id]; CFG.rows = d.rows; CFG.wall = d.wall; CFG.marks = d.marks || []; delete CFG.ext[id];
  CFG.aw = id; Object.assign(CFG, wallOff(CFG.shape, id)); SEL = null; LIBROW = 'low';
  if (!quiet) route();
}
function pickWall(id, row, i) { if (CFG && id !== (CFG.aw || 'A')) switchWall(id, true); pickMod(row, i); }
const emptyRows = () => ({ low: [], up: [], tall: [] });

function setShape(sh) {
  if (CFG.kind !== 'kitchen' || (CFG.shape || 'line') === sh) return;
  snap();
  if ((CFG.aw || 'A') !== 'A') switchWall('A', true);
  CFG.shape = sh; CFG.ext = CFG.ext || {};
  SHAPES[sh].filter(id => id !== 'A').forEach(id => {
    if (CFG.ext[id]) return;
    const sub = { ...CFG, rows: emptyRows(), wall: id === 'I' ? 1800 : 2400, marks: [], aw: id, ...wallOff(sh, id) };
    autoFillSide(sub, id, 0);
    CFG.ext[id] = { wall: sub.wall, rows: sub.rows, marks: [] };
  });
  autoFill(CFG, AUTO);
  SEL = null; route();
  toast(sh === 'line' ? 'Прямая кухня' : SHAPE_N[sh] + ' кухня. Стены переключаются над схемой');
}

// заполнение боковых стен и острова
function autoFillSide(cfg, id, v) {
  const add = (row, m, w) => cfg.rows[row].push({ m, w: clampW(getMod('kitchen', row, m), w) });
  Object.keys(cfg.rows).forEach(k => cfg.rows[k] = []);
  const o = offOf(cfg);
  let free = cfg.wall - o.L.low - o.R.low;
  if (id === 'C' && free >= 1200) { add('tall', v % 2 ? 'tsh' : 'fridge', 600); free -= 600; }
  if (id === 'I') {
    split(free, 400, 900, 600).forEach((w, i) => add('low', i % 2 === v % 2 ? 'dr3' : (w >= 600 ? 'd2' : 'd1'), w));
    return;
  }
  // в угловой кухне мойка с посудомойкой — на боковой стене у угла
  const sinkHere = id === 'B' && (cfg.shape === 'L' || cfg.shape === 'U') && free >= 600;
  const sinkW = free >= 1200 ? 800 : 600, dishHere = sinkHere && free >= 2000;
  if (sinkHere) free -= sinkW + (dishHere ? 600 : 0);
  split(free, 300, 900, v % 2 ? 600 : 800).forEach((w, i) => add('low', (i + v) % 3 === 0 ? 'dr3' : w >= 600 ? 'd2' : 'd1', w));
  if (sinkHere) { if (dishHere) add('low', 'dish', 600); add('low', 'sink', sinkW); }
  cfg.rows.low.forEach(it => add('up', it.m === 'sink' ? 'dryer' : v % 3 === 2 && it.w >= 400 ? 'lift' : it.w >= 600 ? 'u2' : 'u1', it.w));
  // верх подходит к углу ближе, чем низ: добираем ширину крайнего шкафа
  const ups = cfg.rows.up, dd = o.L.low - o.L.up || o.R.low - o.R.up;
  if (ups.length && dd) { const it = id === 'C' ? ups[0] : ups[ups.length - 1]; if (id === 'C' || usedW(cfg) >= cfg.wall - 50) it.w = clampW(getMod('kitchen', 'up', it.m), it.w + dd); }
  if (id === 'C') cfg.rows.up = ups; // уже по порядку
  applyMarks(cfg);
}

// угловые тумбы на основной стене
function fixCorners(cfg) {
  if (cfg.kind !== 'kitchen' || (cfg.aw || 'A') !== 'A') return;
  const sh = cfg.shape || 'line', low = cfg.rows.low;
  const needL = sh === 'L' || sh === 'U', needR = sh === 'U';
  if (needL && (!low[0] || low[0].m !== 'corner')) low.unshift({ m: 'corner', w: 1050 });
  if (needR && (!low.at(-1) || low.at(-1).m !== 'cornerR')) low.push({ m: 'cornerR', w: 1050 });
  if (needR) cfg.rows.tall = [];
  // если не влезло — ужимаем самую широкую обычную тумбу
  let over = usedW(cfg) - cfg.wall, guard = 20;
  while (over > 0 && guard--) {
    const cand = low.filter(it => !['corner', 'cornerR', 'sink', 'hob'].includes(it.m)).sort((a, b) => b.w - a.w)[0];
    if (!cand) break;
    const mod = getMod('kitchen', 'low', cand.m), nw = Math.max(mod.min, r50(cand.w - over));
    if (nw === cand.w) { low.splice(low.indexOf(cand), 1); } else cand.w = nw;
    over = usedW(cfg) - cfg.wall;
  }
  // верх над угловой
  const up = cfg.rows.up;
  if (needL && up.length && low[0]) up[0].w = Math.min(up[0].w, getMod('kitchen', 'up', up[0].m).max);
}

// autoFill знает про форму кухни, окна и трубы
const _autoFill = autoFill;
autoFill = function (cfg, v) {
  if (cfg.kind === 'kitchen' && cfg.aw && cfg.aw !== 'A') return autoFillSide(cfg, cfg.aw, v);
  const sh = cfg.kind === 'kitchen' ? cfg.shape || 'line' : 'line';
  // дверь у правого края — мебель заканчиваем до неё
  const fullW = cfg.wall, door = (cfg.marks || []).find(m => m.t === 'door' && m.x + m.w > cfg.wall - 300 && m.x > 900);
  if (door) cfg.wall = Math.floor((door.x - 50) / 50) * 50;
  if (sh === 'L' || sh === 'U') {
    // собираем на укороченной стене, потом ставим угловые
    const cw = (sh === 'U' ? 2 : 1) * 1050, real = cfg.wall;
    cfg.wall = Math.max(900, real - cw);
    _autoFill(cfg, v);
    if (sh === 'U') { cfg.rows.tall = []; }
    cfg.wall = real;
    // мойка и посудомойка уехали на левую стену
    const bSink = cfg.ext && cfg.ext.B && cfg.ext.B.rows.low.some(it => it.m === 'sink');
    if (bSink) cfg.rows.low.forEach(it => { if (it.m === 'sink' || it.m === 'dish') { it.m = it.w >= 600 ? 'dr3' : 'd1'; } });
    cfg.rows.up.forEach(it => { if (it.m === 'dryer') it.m = it.w >= 600 ? 'u2' : 'u1'; });
    // плита должна остаться на основной стене
    if (!cfg.rows.low.some(it => it.m === 'hob') && real - cw >= 600) {
      const big = cfg.rows.low.filter(it => it.w >= 600).sort((a, b) => b.w - a.w)[0];
      if (big) { big.m = 'hob'; big.w = Math.min(900, big.w); }
      else if (cfg.rows.low.length >= 2) { const a = cfg.rows.low.splice(0, 2); cfg.rows.low.unshift({ m: 'hob', w: clampW(getMod('kitchen', 'low', 'hob'), a[0].w + a[1].w) }); }
      else if (cfg.rows.low.length) { cfg.rows.low[0] = { m: 'hob', w: 600 }; }
    }
    cfg.rows.low.unshift({ m: 'corner', w: 1050 });
    cfg.rows.up.unshift({ m: v % 2 ? 'u2' : 'lift', w: 1000 });
    if (sh === 'U') { cfg.rows.low.push({ m: 'cornerR', w: 1050 }); cfg.rows.up.push({ m: 'u2', w: 1000 }); }
    if (sh === 'L' && !cfg.rows.tall.length && real >= 2900) { cfg.rows.tall.push({ m: 'fridge', w: 600 }); const u = cfg.rows.up; if (u.length > 2) u.pop(); }
    fixCorners(cfg);
    cfg.rows.up = mirrorUps(cfg, v);
  } else _autoFill(cfg, v);
  cfg.wall = fullW;
  applyMarks(cfg);
};

// ---------- окна, двери, трубы ----------
const MARK_T = {
  window: { n: 'Окно', w: 1200, ic: '🪟' },
  door: { n: 'Дверь', w: 800, ic: '🚪' },
  water: { n: 'Вода и слив', w: 100, ic: '💧' },
  gas: { n: 'Газ', w: 100, ic: '🔥' },
  duct: { n: 'Короб, колонна', w: 300, ic: '▮' }
};
const markRange = m => [m.x, m.x + m.w];
const over = (a0, a1, b0, b1) => a0 < b1 && b0 < a1;

// верх повторяет низ: над мойкой сушка, над плитой вытяжка, над углом — широкий
function mirrorUps(cfg, v = 0) {
  const up = cfg.rows.low.map((it, i) => {
    const m = it.m === 'corner' || it.m === 'cornerR' ? 'u2' : it.m === 'hob' ? 'hood' : it.m === 'sink' ? 'dryer' : (v + i) % 3 === 2 && it.w >= 400 ? 'lift' : it.w >= 600 ? 'u2' : 'u1';
    return { m, w: clampW(getMod('kitchen', 'up', m), it.m.startsWith('corner') ? 1000 : it.w) };
  });
  return up;
}
// после автосборки: мойку к воде, плиту к газу и не под окно, над окном — без шкафов
function applyMarks(cfg) {
  const mk = cfg.marks || []; if (cfg.kind !== 'kitchen') return;
  const sig0 = cfg.rows.low.map(it => it.m + it.w).join();
  const low = cfg.rows.low, water = mk.find(m => m.t === 'water'), gas = mk.find(m => m.t === 'gas'), win = mk.filter(m => m.t === 'window');
  const centerOf = (arr, idx) => { let x = offOf(cfg).L.low; for (let i = 0; i < idx; i++) x += arr[i].w; return x + arr[idx].w / 2; };
  const moveBest = (id, score) => {
    const i = low.findIndex(it => it.m === id); if (i < 0) return;
    const [it] = low.splice(i, 1); let best = 0, bs = Infinity;
    for (let j = 0; j <= low.length; j++) {
      if (low[j - 1] && low[j - 1].m === 'cornerR') continue;
      if (j === 0 && low[0] && low[0].m === 'corner') continue;
      if (j === low.length && low.at(-1) && low.at(-1).m === 'cornerR') continue;
      low.splice(j, 0, it); const sc = score(centerOf(low, j)); low.splice(j, 1);
      if (sc < bs) { bs = sc; best = j; }
    }
    low.splice(best, 0, it);
  };
  if (water) moveBest('sink', x => Math.abs(x - (water.x + water.w / 2)));
  const si = low.findIndex(it => it.m === 'sink');
  if (water && si >= 0) { const di = low.findIndex(it => it.m === 'dish'); if (di >= 0 && Math.abs(di - si) > 1) { const [d] = low.splice(di, 1); const s2 = low.findIndex(it => it.m === 'sink'); low.splice(s2 + 1, 0, d); } }
  const tallX = cfg.rows.tall.length ? offOf(cfg).L.low + sumRow(cfg, 'low') : null, o0 = offOf(cfg).L.low;
  const hobW = (low.find(it => it.m === 'hob') || { w: 600 }).w / 2;
  moveBest('hob', x => (gas ? Math.abs(x - (gas.x + gas.w / 2)) : 0) + (win.some(w => over(x - hobW - 100, x + hobW + 100, w.x, w.x + w.w)) ? 5000 : 0)
    + (low.some(it => it.m === 'sink') && Math.abs(x - centerOf(low, low.findIndex(it => it.m === 'sink'))) < 1000 ? 3000 : 0)
    + (tallX != null && tallX - x < 600 ? 2500 : 0) + (x - o0 < 600 && !o0 && !(cfg.shape === 'L' || cfg.shape === 'U') ? 2000 : 0));
  // плита всё равно под окном (на этой стене ей нет места) — в угловой и П-образной кухне
  // меняем её местами с тумбой на боковой стене, где окна нет и мойка не вплотную
  let moved = null;
  const hiNow = low.findIndex(it => it.m === 'hob');
  if (hiNow >= 0 && underWin(cfg, low, hiNow) && (cfg.shape === 'L' || cfg.shape === 'U')) {
    for (const w of wallsOf(cfg)) {
      if (w.id === (cfg.aw || 'A') || w.id === 'I') continue;
      const c = w.c, el = c.rows.low;
      if (el.some(it => it.m === 'hob')) continue;
      const plan = hobSpot(c);
      if (!plan) continue;
      el.splice(plan.from, plan.n, ...plan.items);
      low[hiNow] = { m: 'dr3', w: low[hiNow].w };
      moved = c; break;
    }
  }
  // варочной нет нигде (короткая основная стена в П-образной) — ищем ей место на другой стене
  // (только когда собраны все стены: пока боковая стена строится отдельно, основной ещё нет в списке)
  if ((cfg.shape === 'L' || cfg.shape === 'U') && (cfg.aw || 'A') === 'A' && wallsOf(cfg).length === SHAPES[cfg.shape].length
    && !wallsOf(cfg).some(w => w.c.rows.low.some(it => it.m === 'hob'))) {
    for (const w of wallsOf(cfg)) {
      if (w.id === 'I') continue;
      const plan = hobSpot(w.c); if (!plan) continue;
      w.c.rows.low.splice(plan.from, plan.n, ...plan.items);
      if (w.id !== (cfg.aw || 'A')) moved = w.c;
      break;
    }
  }
  upsFor(cfg, low.map(it => it.m + it.w).join() !== sig0 || cfg.shape === 'L' || cfg.shape === 'U');
  if (moved) upsFor(moved, true);
}
// где на стене c поставить варочную: ищем подряд идущие простые тумбы (ящики, двери) шириной от 600 мм,
// не под окном и подальше от мойки; плиту ставим с дальнего от мойки края, остаток добиваем тумбами
const PLAIN_LOW = ['dr3', 'dr2', 'd1', 'd2', 'bottle', 'openL'];
function hobSpot(c) {
  const el = c.rows.low, x0 = offOf(c).L.low, freeLeft = !x0;
  const ws = (c.marks || []).filter(m => m.t === 'window');
  const xs = []; let x = x0; el.forEach(it => { xs.push(x); x += it.w; });
  const si = el.findIndex(it => it.m === 'sink'), sink = si >= 0 ? { x: xs[si], w: el[si].w } : null;
  const fillOf = r => r <= 0 ? [] : r < 300 ? [{ m: 'bottle', w: r }] : r <= 900 ? [{ m: 'dr3', w: r }] : split(r, 300, 900, 600).map(w => ({ m: 'dr3', w }));
  let best = null;
  for (let a = 0; a < el.length; a++) {
    if (!PLAIN_LOW.includes(el[a].m)) continue;
    for (let b = a; b < el.length && PLAIN_LOW.includes(el[b].m); b++) {
      const start = xs[a], total = xs[b] + el[b].w - start; if (total < 600) continue;
      const r = total - 600;
      // варианты: плита у левого края отрезка, у правого или посередине (тумбы по бокам от 150 мм)
      const lefts = r < 150 ? [0] : [0, r];
      for (let l = 150; l <= r - 150; l += 50) lefts.push(l);
      for (const l of lefts) {
        const hw = r > 0 && r < 150 ? total : 600, lf = hw === total ? 0 : l, rf = total - hw - lf;
        if (hw > 900 || (rf > 0 && rf < 150) || (lf > 0 && lf < 150)) continue;
        const hx0 = start + lf, hx1 = hx0 + hw;
        if (ws.some(w => over(hx0, hx1, w.x - 150, w.x + w.w + 150))) continue;
        const gap = sink ? Math.max(hx0 - (sink.x + sink.w), sink.x - hx1) : 9999;
        // те же правила, что в советах мастера: от мойки не меньше 400, у свободного края хотя бы 150
        const sc = (gap < 400 ? 3000 : 0) + (freeLeft && hx0 - x0 < 150 ? 1500 : 0) - Math.min(gap, 1200) + (b - a) * 10;
        if (!best || sc < best.sc) best = { sc, from: a, n: b - a + 1, items: fillOf(lf).concat({ m: 'hob', w: hw }, fillOf(rf)) };
      }
    }
  }
  return best;
}
// центр модуля номер idx в ряду arr на стене c (с учётом угла слева)
function cOf(c, arr, idx) { let x = offOf(c).L.low; for (let i = 0; i < idx; i++) x += arr[i].w; return x + arr[idx].w / 2; }
function underWin(c, arr, idx) { const x = cOf(c, arr, idx), h = arr[idx].w / 2; return (c.marks || []).some(w => w.t === 'window' && over(x - h, x + h, w.x, w.x + w.w)); }
// верхний ряд стены: повторяет низ, над окном пусто, над варочной — вытяжка
function upsFor(c, remirror) {
  const low = c.rows.low, win = (c.marks || []).filter(m => m.t === 'window');
  if (remirror) c.rows.up = mirrorUps(c, AUTO);
  if (win.length) {
    const ur = PRODUCTS.kitchen.rows.find(r => r.id === 'up');
    const out = []; let x = offOf(c).L.up;
    c.rows.up.forEach(it => {
      const blocked = win.some(w => (w.y || 900) + (w.h || 1300) > ur.y && over(x, x + it.w, w.x - 50, w.x + w.w + 50));
      if (blocked) { const last = out.at(-1); if (last && last.m === 'gapU') last.w += it.w; else out.push({ m: 'gapU', w: it.w }); }
      else out.push(it);
      x += it.w;
    });
    c.rows.up = out;
  }
  const hi = low.findIndex(it => it.m === 'hob');
  if (hi >= 0) {
    const hx = cOf(c, low, hi); let x = offOf(c).L.up;
    c.rows.up.forEach(it => { if (it.m === 'hood' && !(hx > x && hx < x + it.w)) it.m = it.w >= 600 ? 'u2' : 'u1'; x += it.w; });
    x = offOf(c).L.up;
    c.rows.up.forEach(it => { if (hx > x && hx < x + it.w && it.m !== 'gapU' && it.w >= 600 && it.w <= 900) it.m = 'hood'; x += it.w; });
  }
}

function marksSVG(cfg, c, layer) {
  const mk = cfg.marks || [], draw = c.mode === 'draw'; let s = '';
  mk.forEach((m, i) => {
    if (layer === 'back') {
      if (m.t === 'window') {
        const y = m.y || 900, h = m.h || 1300, top = c.Y(y + h);
        s += R(m.x, top, m.w, h, draw ? '#fff' : '#f8f6f1', `stroke="${draw ? '#57504a' : '#cfc6b8'}" stroke-width="2"`);
        s += R(m.x + 40, top + 40, m.w - 80, h - 80, draw ? '#f4f8f9' : '#cfe1ea', `stroke="${draw ? '#57504a' : '#b9c9d0'}"`);
        s += L(m.x + m.w / 2, top + 40, m.x + m.w / 2, top + h - 40, `stroke="${draw ? '#57504a' : '#f8f6f1'}" stroke-width="3"`);
        s += R(m.x - 40, c.Y(y), m.w + 80, 30, draw ? '#fff' : '#efebe4', `stroke="${draw ? '#57504a' : '#d6cdbf'}"`);
      }
      if (m.t === 'door') {
        const h = m.h || 2050;
        s += R(m.x, c.Y(h), m.w, h, draw ? '#fff' : '#c9b08d', `stroke="${draw ? '#57504a' : 'rgba(0,0,0,.25)'}" stroke-width="2"`);
        s += R(m.x + 60, c.Y(h) + 60, m.w - 120, h - 120, 'none', `stroke="${draw ? '#8b847c' : 'rgba(0,0,0,.15)'}"`);
        s += `<circle cx="${m.x + m.w - 70}" cy="${c.Y(1000)}" r="16" fill="${draw ? 'none' : '#8f8a84'}" ${draw ? 'stroke="#57504a"' : ''} ${NS}/>`;
      }
      if (m.t === 'duct') s += R(m.x, 0, m.w, PRODUCTS[cfg.kind].H, draw ? '#fff' : shade(cfg.wallC || '#ebe4d8', -14), `stroke="${draw ? '#57504a' : 'rgba(0,0,0,.15)'}"`);
    } else if (m.t === 'water' || m.t === 'gas') {
      const col = m.t === 'water' ? '#3f7fc4' : '#d79a1e', cx = m.x + m.w / 2, cy = c.Y(m.y || 450);
      s += `<g pointer-events="none"><circle cx="${cx}" cy="${cy}" r="${c.fs * .75}" fill="${col}" opacity=".9" ${NS}/><text x="${cx}" y="${cy + c.fs * .28}" text-anchor="middle" font-size="${c.fs * .7}" fill="#fff" font-weight="600">${m.t === 'water' ? 'вода' : 'газ'}</text></g>`;
    }
  });
  return s;
}
function marksPlan(cfg) {
  let s = '';
  (cfg.marks || []).forEach(m => {
    if (m.t === 'window') s += R(m.x, -60, m.w, 60, '#cfe1ea', 'stroke="#8fb0bf" stroke-width="2"');
    if (m.t === 'door') s += `<path d="M${m.x} -30V${-30 - m.w}A${m.w} ${m.w} 0 0 1 ${m.x + m.w} -30" fill="none" stroke="#a48a66" stroke-width="2" ${NS}/>` + R(m.x, -60, m.w, 60, '#f3eee6');
    if (m.t === 'duct') s += R(m.x, 0, m.w, m.d || 250, '#d8cfc2', 'stroke="#a99d8e"');
    if (m.t === 'water' || m.t === 'gas') s += `<circle cx="${m.x + m.w / 2}" cy="40" r="45" fill="${m.t === 'water' ? '#3f7fc4' : '#d79a1e'}" pointer-events="none"/>`;
  });
  return s;
}
function marks3D(cfg, box, mat, H) {
  (cfg.marks || []).forEach(m => {
    if (m.t === 'window') {
      const y = m.y || 900, h = m.h || 1300, fr = mat('#f5f3ee', { roughness: .5 });
      box(m.x, y, 0, m.w, 50, 40, fr); box(m.x, y + h - 50, 0, m.w, 50, 40, fr); box(m.x, y, 0, 50, h, 40, fr); box(m.x + m.w - 50, y, 0, 50, h, 40, fr); box(m.x + m.w / 2 - 20, y, 0, 40, h, 40, fr);
      box(m.x + 50, y + 50, 2, m.w - 100, h - 100, 6, mat('#dcebf2', { emissive: '#dcebf2', emissiveIntensity: .75, roughness: .1 }), false);
      box(m.x - 40, y - 20, 0, m.w + 80, 25, 140, fr);
    }
    if (m.t === 'door') { const h = m.h || 2050; box(m.x, 0, 0, m.w, h, 40, mat('#c9b08d', { roughness: .6 })); box(m.x + m.w - 90, 980, 40, 60, 14, 30, mat('#9a958f', { metalness: .7, roughness: .3 })); }
    if (m.t === 'duct') box(m.x, 0, 0, m.w, H, m.d || 250, mat(cfg.wallC || '#e7e0d4', { roughness: .95 }));
    if (m.t === 'water' || m.t === 'gas') box(m.x + m.w / 2 - 15, (m.y || 450) - 150, 0, 30, 300, 40, mat(m.t === 'water' ? '#d7d9db' : '#e2b545', { metalness: .4, roughness: .4 }));
  });
}
function addMark(t) {
  snap(); CFG.marks = CFG.marks || [];
  const T = MARK_T[t], free = CFG.wall;
  let x = t === 'door' ? CFG.wall - T.w - 100 : t === 'window' ? Math.round((free - T.w) / 2 / 50) * 50 : Math.round(free / 3 / 50) * 50;
  if (t === 'gas') x = Math.round(free * .62 / 50) * 50;
  CFG.marks.push({ t, x: Math.max(0, x), w: T.w });
  MARKS_OPEN = true; route();
}
function setMark(i, k, v) { const m = CFG.marks[i]; const n = Math.max(0, Math.min(k === 'x' ? CFG.wall : 4000, parseInt(String(v).replace(/\D/g, '')) || 0)); if (m[k] === n) return; snap(); m[k] = n; route(); }
function nudgeMark(i, d) { snap(); const m = CFG.marks[i]; m.x = Math.max(0, Math.min(CFG.wall - m.w, m.x + d)); route(); }
function delMark(i) { snap(); CFG.marks.splice(i, 1); route(); }
function marksFit() { snap(); applyMarks(CFG); route(); toast('Мойка — к воде, плита — к газу, над окном без шкафов'); }
let MARKS_OPEN = false;
function marksCard() {
  if (CFG.kind === 'facades' || CFG.aw === 'I') return '';
  const mk = CFG.marks || [];
  return `<details class="card marks" ${MARKS_OPEN || mk.length ? 'open' : ''} ontoggle="MARKS_OPEN=this.open">
    <summary><b>Окна, двери, трубы</b><span class="hint"> · ${mk.length ? mk.length + ' на стене' : 'отметьте, чтобы мебель встала правильно'}</span></summary>
    ${mk.map((m, i) => `<div class="mrow"><span class="mic">${MARK_T[m.t].ic}</span><b class="sp">${MARK_T[m.t].n}</b>
      <label>от края<input class="in" inputmode="numeric" value="${m.x}" onchange="setMark(${i},'x',this.value)"></label>
      ${m.t !== 'water' && m.t !== 'gas' ? `<label>ширина<input class="in" inputmode="numeric" value="${m.w}" onchange="setMark(${i},'w',this.value)"></label>` : ''}
      <button class="iconbtn sm" onclick="nudgeMark(${i},-100)" title="Левее на 10 см">‹</button><button class="iconbtn sm" onclick="nudgeMark(${i},100)" title="Правее на 10 см">›</button>
      <button class="iconbtn sm" onclick="delMark(${i})" title="Убрать">×</button></div>`).join('')}
    <div class="chips" style="margin-top:8px">${Object.entries(MARK_T).map(([k, t]) => `<button class="chip" onclick="addMark('${k}')">+ ${t.n}</button>`).join('')}</div>
    ${mk.length && CFG.kind === 'kitchen' ? `<button class="btn sm" style="margin-top:8px" onclick="marksFit()">Расставить мебель с учётом окон и труб</button>` : ''}
    <p class="hint" style="margin-top:6px">Расстояние — в мм от левого края стены.</p>
  </details>`;
}

// ---------- подсказки мастера ----------
function checks(cfg) {
  const out = [], good = [];
  if (cfg.kind === 'facades') return { out, good };
  wallsOf(cfg).forEach(({ id, c }) => {
    const ps = placed(c), low = ps.filter(p => p.row === 'low' && p.mod.k !== 'void'), tall = ps.filter(p => p.row === 'tall'), up = ps.filter(p => p.row === 'up' && p.mod.k !== 'void');
    const wn = wallsOf(cfg).length > 1 ? WALL_N[id] + ': ' : '', mk = c.marks || [];
    if (cfg.kind === 'kitchen' && id === 'A') {
      const all = allPlaced(cfg).map(p => p.mod.k);
      if (!all.includes('sink')) out.push('в кухне нет мойки — добавьте модуль «Под мойку»');
      if (!all.includes('hob') && !all.includes('oven')) out.push('нет места под варочную панель — добавьте «Под варочную»');
    }
    if (usedW(c) > c.wall) out.push(wn + `мебель длиннее стены на ${usedW(c) - c.wall} мм`);
    if (cfg.kind !== 'kitchen') {
      mk.filter(m => m.t === 'door' || m.t === 'window').forEach(m => { if (ps.some(p => (p.row === 'main' || p.row === 'tall') && over(p.x, p.x + p.w, m.x, m.x + m.w))) out.push(wn + `шкаф перекрывает ${m.t === 'door' ? 'дверь' : 'окно'}`); });
      return;
    }
    const sink = low.find(p => p.mod.k === 'sink'), hob = low.find(p => p.mod.k === 'hob'), dish = low.find(p => p.mod.k === 'dish');
    if (dish && sink && Math.abs(dish.i - sink.i) > 1) out.push(wn + 'посудомойку лучше поставить рядом с мойкой — короче шланги, не будет протечек');
    else if (dish && sink) good.push('посудомойка рядом с мойкой');
    if (sink && hob) {
      const gap = Math.max(hob.x - (sink.x + sink.w), sink.x - (hob.x + hob.w));
      if (gap < 400) out.push(wn + `между мойкой и плитой ${Math.max(0, gap)} мм столешницы — резать негде, нужно хотя бы 400–600`);
      else good.push('есть рабочее место между мойкой и плитой');
    }
    if (hob) {
      const nearTall = tall.some(t => Math.abs(t.x - (hob.x + hob.w)) < 5 || Math.abs(t.x + t.w - hob.x) < 5);
      if (nearTall) out.push(wn + 'плита вплотную к пеналу или холодильнику — нагреет корпус, отступите 300 мм');
      const o = offOf(c);
      if (hob.x - o.L.low < 150 && !o.L.low && !(id === 'A' && (cfg.shape === 'L' || cfg.shape === 'U'))) out.push(wn + 'плита у самого края — брызги на стену, лучше хотя бы одна тумба сбоку');
      if (mk.some(m => m.t === 'window' && over(hob.x, hob.x + hob.w, m.x, m.x + m.w))) out.push(wn + 'плита под окном — сквозняк задувает огонь, шторы рядом опасны');
      const gas = mk.find(m => m.t === 'gas'); if (gas && Math.abs(gas.x + gas.w / 2 - (hob.x + hob.w / 2)) > 1200) out.push(wn + 'плита далеко от газовой трубы — шланг больше 1,5 м ставить нельзя');
      if (!up.some(p => p.mod.k === 'hood' && over(p.x, p.x + p.w, hob.x, hob.x + hob.w))) out.push(wn + 'над плитой нет вытяжки — добавьте «Под вытяжку» в верхний ряд');
    }
    if (sink) {
      const water = mk.find(m => m.t === 'water');
      if (water && Math.abs(water.x + water.w / 2 - (sink.x + sink.w / 2)) > 1000) out.push(wn + 'мойка далеко от слива — понадобится помпа или перенос труб');
      else if (water) good.push('мойка у воды');
      if (mk.some(m => m.t === 'window' && over(sink.x, sink.x + sink.w, m.x, m.x + m.w))) good.push('мойка у окна — светло и приятно');
    }
    mk.filter(m => m.t === 'window').forEach(m => { if (up.some(p => over(p.x, p.x + p.w, m.x + 30, m.x + m.w - 30) && (m.y || 900) + (m.h || 1300) > p.y)) out.push(wn + 'верхний шкаф заходит на окно'); if (tall.some(p => over(p.x, p.x + p.w, m.x, m.x + m.w))) out.push(wn + 'пенал перекрывает окно'); });
    mk.filter(m => m.t === 'door').forEach(m => { if (ps.some(p => p.mod.k !== 'void' && p.row !== 'up' && over(p.x, p.x + p.w, m.x, m.x + m.w))) out.push(wn + 'мебель перекрывает дверь'); });
    mk.filter(m => m.t === 'duct').forEach(m => { if (ps.some(p => p.mod.k !== 'void' && over(p.x, p.x + p.w, m.x, m.x + m.w))) out.push(wn + 'на месте короба стоит модуль — уменьшите его или сдвиньте'); });
    const fr = tall.find(p => p.mod.k === 'fridge'); if (fr && hob && Math.abs(fr.x - (hob.x + hob.w)) < 5) out.push(wn + 'холодильник рядом с плитой — будет больше работать и шуметь');
    if (id === 'A' && (cfg.shape === 'L') && low[0] && low[0].mod.k !== 'corner') out.push('в левом углу нужна угловая тумба, иначе дверца упрётся в соседнюю стену');
    if (id === 'A' && cfg.shape === 'U' && low.length && low.at(-1).mod.k !== 'cornerR') out.push('в правом углу нужна угловая правая тумба');
    if (up.length && sumRow(c, 'up') - sumRow(c, 'low') > 300 && id !== 'I') out.push(wn + 'верхний ряд заметно длиннее нижнего');
  });
  return { out, good };
}
function checksCard() {
  if (CFG.kind === 'facades') return '';
  const { out, good } = checks(CFG);
  if (!out.length) return `<div class="card tips ok"><b>Советы мастера</b><div class="hint">Всё в порядке${good.length ? ': ' + good.slice(0, 3).join(', ') : ''}.</div></div>`;
  return `<div class="card tips"><b>Советы мастера · ${out.length}</b>${out.map(t => `<div class="tip">${t[0].toUpperCase() + t.slice(1)}</div>`).join('')}</div>`;
}

// ---------- фартук, стены, пол, подсветка ----------
const APRONS = [
  { id: 'none', n: 'Как стена', hex: null },
  { id: 'tile', n: 'Плитка кабанчик', key: 'apron.tile', hex: '#f4f2ed' },
  { id: 'tileG', n: 'Зелёная плитка', key: 'apron.tileG', hex: '#7f9a86' },
  { id: 'stone', n: 'Как столешница', hex: null },
  { id: 'glass', n: 'Стекло', hex: null },
  { id: 'wood', n: 'Под дерево', key: 'body.oak', hex: '#c9a374' }
];
const WALLS = [{ id: '', n: 'Тёплый белый', hex: '#ebe4d8' }, { id: '#f4f3ef', n: 'Белый', hex: '#f4f3ef' }, { id: '#d9d4cb', n: 'Светло-серый', hex: '#d9d4cb' }, { id: '#c8cdb9', n: 'Шалфей', hex: '#c8cdb9' }, { id: '#d8c2a8', n: 'Бежевый', hex: '#d8c2a8' }, { id: '#9aa6ad', n: 'Серо-голубой', hex: '#9aa6ad' }, { id: '#5c5f5e', n: 'Графит', hex: '#5c5f5e' }];
const FLOORS = [{ id: 'oak', n: 'Светлый паркет', key: 'room.floor' }, { id: 'dark', n: 'Тёмный паркет', key: 'room.floor.dark' }, { id: 'tile', n: 'Серая плитка', key: 'room.floor.tile' }, { id: 'conc', n: 'Бетон', key: 'room.floor.conc' }];
Object.assign(TEX_RECIPE, {
  'apron.tile': { kind: 'tiles', base: '#f4f2ed', grout: '#d9d4cc', tw: 150, th: 75, size: 600, glaze: true },
  'apron.tileG': { kind: 'tiles', base: '#7f9a86', grout: '#e3ded6', tw: 150, th: 75, size: 600, glaze: true },
  'room.floor.dark': { kind: 'parquet', base: '#6e4f36', dark: '#3b2717', size: 1000 },
  'room.floor.tile': { kind: 'tiles', base: '#b9b6b0', grout: '#8f8b85', tw: 600, th: 600, size: 1200, square: true },
  'room.floor.conc': { kind: 'stone', base: '#a8a49e', speck: ['#97938d', '#b5b1ab', '#8b8781'], clouds: true, size: 1500 }
});
function drawTiles(g, S0, r, o) {
  g.fillStyle = o.grout; g.fillRect(0, 0, S0, S0);
  const cols = Math.round(o.size / o.tw), rows = Math.round(o.size / o.th), tw = S0 / cols, th = S0 / rows, gap = Math.max(1.5, S0 / o.size * 3);
  for (let j = 0; j < rows; j++) for (let i = -1; i <= cols; i++) {
    const x = i * tw + (o.square ? 0 : (j % 2) * tw / 2), y = j * th;
    g.fillStyle = shade(o.base, Math.round((r() - .5) * (o.square ? 14 : 10))); g.fillRect(x + gap / 2, y + gap / 2, tw - gap, th - gap);
    if (o.glaze) { const gr = g.createLinearGradient(x, y, x, y + th); gr.addColorStop(0, 'rgba(255,255,255,.35)'); gr.addColorStop(.5, 'rgba(255,255,255,0)'); gr.addColorStop(1, 'rgba(0,0,0,.06)'); g.fillStyle = gr; g.fillRect(x + gap / 2, y + gap / 2, tw - gap, th - gap); }
  }
}
// подключаем новый вид текстуры к общему рисовальщику
const _texCanvas = texCanvas;
texCanvas = function (key, px = 512) {
  const o = TEX_RECIPE[key];
  if (!o || o.kind !== 'tiles' || (S.tex && S.tex[key])) return _texCanvas(key, px);
  const ck = key + '@' + px; if (_tx[ck]) return _tx[ck];
  const cv = document.createElement('canvas'); cv.width = cv.height = px;
  drawTiles(cv.getContext('2d'), px, rnd([...key].reduce((s, ch) => s * 31 + ch.charCodeAt(0), 7)), o);
  cv._ready = true; cv._size = o.size; return _tx[ck] = cv;
};
function apronKey(cfg) {
  const a = APRONS.find(x => x.id === cfg.apron); if (!a || a.id === 'none' || a.id === 'glass') return null;
  return a.id === 'stone' ? 'top.' + cfg.top : a.key;
}
const floorKey = cfg => (FLOORS.find(f => f.id === cfg.floor) || FLOORS[0]).key;
function roomCard() {
  const P = PRODUCTS[CFG.kind]; if (CFG.kind === 'facades') return '';
  const kitchen = !!(P.top && P.rows.find(r => r.id === 'up'));
  return `<div class="sec"><h2>Комната</h2><span class="hint">для красивой картинки</span></div>
  <div class="card">
    ${kitchen ? `<label class="f" style="margin-top:0">Фартук</label>
    <div class="chips">${APRONS.map(a => { const k = a.id === 'stone' ? 'top.' + CFG.top : a.key; return `<button class="chip tchip ${(CFG.apron || 'none') === a.id ? 'on' : ''}" onclick="setMat('apron','${a.id}')"><i style="${k ? swatchStyle(k, a.hex || '#ddd') : a.id === 'glass' ? 'background:linear-gradient(135deg,#e9eef0,#c9d6db)' : 'background:' + (CFG.wallC || '#ebe4d8')}"></i>${a.n}</button>`; }).join('')}</div>
    <label class="row" style="margin-top:12px;cursor:pointer"><input type="checkbox" ${CFG.light ? 'checked' : ''} onchange="setMat('light',this.checked)"> Подсветка под верхними шкафами</label>` : ''}
    <label class="f" ${kitchen ? '' : 'style="margin-top:0"'}>Стены</label>
    <div class="swatches">${WALLS.map(w => `<button class="sw ${(CFG.wallC || '') === w.id ? 'on' : ''}" title="${w.n}" style="background:${w.hex}" onclick="setMat('wallC','${w.id}')"></button>`).join('')}</div>
    <label class="f">Пол</label>
    <div class="chips">${FLOORS.map(f => `<button class="chip tchip ${(CFG.floor || 'oak') === f.id ? 'on' : ''}" onclick="setMat('floor','${f.id}')"><i style="${swatchStyle(f.key, '#ccc')}"></i>${f.n}</button>`).join('')}</div>
  </div>`;
}

// ---------- техника и мойки ----------
const APPL = {
  sink: [['steel', 'Мойка из стали + смеситель', 'a.sink.steel', 11000], ['granite', 'Мойка из искусственного камня + смеситель', 'a.sink.granite', 19000]],
  hob: [['ind', 'Индукционная панель, 60 см', 'a.hob.ind', 36000], ['gas', 'Газовая панель, 60 см', 'a.hob.gas', 19000], ['el', 'Электрическая стеклокерамика', 'a.hob.el', 24000]],
  oven: [['oven', 'Духовой шкаф электрический', 'a.oven', 39000]],
  dish: [['dish', 'Посудомоечная машина встраиваемая', 'a.dish', 41000]],
  fridge: [['fridge', 'Холодильник встраиваемый', 'a.fridge', 79000]],
  ovenTall: [['oven2', 'Духовой шкаф + микроволновка', 'a.oven2', 62000]],
  hood: [['hood', 'Вытяжка встраиваемая', 'a.hood', 16000]]
};
const _priceRows = priceRows;
priceRows = function () { const rows = _priceRows(); Object.values(APPL).flat().forEach(([, n, code, v]) => rows.push({ sec: 'Техника', code, n, unit: '₽/шт', v, note: 'если клиент берёт у вас' })); return rows; };
Object.values(APPL).flat().forEach(([, , code, v]) => { PRICE_DEF[code] = v; });
const applOf = k => APPL[k] || null;
function setAppl(v) { if (!SEL) return; snap(); const it = CFG.rows[SEL.row][SEL.i]; if (v) it.app = v; else delete it.app; route(); }
function applChips(it, k) {
  const list = applOf(k); if (!list) return '';
  return `<label class="f">Техника и мойка</label><div class="chips">
    <button class="chip ${!it.app ? 'on' : ''}" onclick="setAppl(null)">Своя у клиента</button>
    ${list.map(([id, n, code]) => `<button class="chip ${it.app === id ? 'on' : ''}" onclick="setAppl('${id}')">${n} · ${rub(pv(code))}</button>`).join('')}</div>`;
}
function extraLines(cfg) {
  let sum = 0; const names = [];
  allPlaced(cfg).forEach(p => {
    const it = (p.wid === (cfg.aw || 'A') ? cfg.rows : (cfg.ext[p.wid] || {}).rows || {})[p.row]?.[p.i]; if (!it || !it.app) return;
    const a = (applOf(p.mod.k) || []).find(x => x[0] === it.app); if (!a) return;
    sum += pv(a[2]); names.push(a[1].split(',')[0].split(' +')[0].toLowerCase());
  });
  return sum ? [{ n: 'Техника и мойка', sum, note: names.join(', ') }] : [];
}

// ---------- готовые проекты ----------
function presetCfg(t) {
  const c = newSet(t.kind, true);
  Object.assign(c, t.set);
  if (t.shape) {
    c.shape = t.shape; c.ext = {};
    SHAPES[t.shape].filter(id => id !== 'A').forEach(id => {
      const sub = { ...c, rows: emptyRows(), wall: t.walls[id], marks: [], aw: id, ...wallOff(t.shape, id) };
      autoFillSide(sub, id, t.v || 0); c.ext[id] = { wall: sub.wall, rows: sub.rows, marks: [] };
    });
  }
  autoFill(c, t.v || 0);
  return c;
}
const TEMPLATES = [
  { n: 'Сканди, прямая 3 м', kind: 'kitchen', set: { wall: 3000, model: 'lak', color: 'RAL 9016', body: 'ash', top: 'ldsp', handle: 'knob', apron: 'tile', light: true, floor: 'oak' }, v: 1 },
  { n: 'Классика угловая', kind: 'kitchen', shape: 'L', walls: { B: 2200 }, set: { wall: 3200, model: 'cls', color: 'RAL 1013', body: 'white', top: 'quartz', handle: 'bar', apron: 'tile', wallC: '#d8c2a8' }, v: 0 },
  { n: 'Тёмная П-образная', kind: 'kitchen', shape: 'U', walls: { B: 2000, C: 2000 }, set: { wall: 3000, model: 'flat', color: 'RAL 7016', body: 'graph', top: 'quartz', handle: 'gola', apron: 'stone', light: true, floor: 'conc' }, v: 2 },
  { n: 'С островом', kind: 'kitchen', shape: 'island', walls: { I: 1800 }, set: { wall: 3600, model: 'bav', color: 'RAL 6003', body: 'oak', top: 'acryl', handle: 'bar', apron: 'tileG', light: true }, v: 1 },
  { n: 'Шкаф 2,4 м с антресолями', kind: 'wardrobe', set: { wall: 2400, model: 'flat', color: 'RAL 9016', body: 'white', handle: 'push', antresol: true }, v: 1 },
  { n: 'Прихожая с банкеткой', kind: 'hall', set: { wall: 2200, model: 'bav', color: 'RAL 1013', body: 'oak', handle: 'bar' }, v: 1 }
];
function templatesSheet() {
  const list = TEMPLATES.map((t, i) => { const c = presetCfg(t); return { t, c, i, e: estimate(c) }; });
  TPL_CACHE = list;
  sheet(`<h3>Готовые проекты</h3><p class="hint">Откройте и поменяйте под себя: размеры, цвета, модули.</p>
  <div class="tpls">${list.map(x => `<button class="tpl" onclick="useTemplate(${x.i})"><div class="tp">${renderFront(wallOf(x.c, 'A'), 'front', { mini: true })}</div><b>${x.t.n}</b><span class="hint">≈ ${rub(x.e.total)}</span></button>`).join('')}</div>`);
}
let TPL_CACHE = [];
function useTemplate(i) {
  const x = TPL_CACHE[i]; if (!x) return;
  if (CFG && CFG.kind !== 'facades') KEEP[CFG.kind] = CFG;
  snap(); CFG = JSON.parse(JSON.stringify(x.c)); SEL = null; LIBROW = null;
  closeSheet(); route(); toast('Открыли «' + x.t.n + '». Меняйте как угодно');
}

// ---------- подбор за 30 секунд ----------
let QZ = null;
const QZ_STYLE = [
  { id: 'light', n: 'Светлая классика', d: 'фрезеровка, ваниль, кварц', set: { model: 'cls', color: 'RAL 1013', body: 'white', top: 'quartz', handle: 'bar', apron: 'tile', wallC: '#d8c2a8' } },
  { id: 'scandi', n: 'Сканди', d: 'гладкие белые, светлое дерево', set: { model: 'flat', color: 'RAL 9016', body: 'ash', top: 'ldsp', handle: 'knob', apron: 'tile', floor: 'oak' } },
  { id: 'dark', n: 'Модерн тёмный', d: 'графит, без ручек, подсветка', set: { model: 'flat', color: 'RAL 7016', body: 'graph', top: 'quartz', handle: 'gola', apron: 'stone', light: true, floor: 'conc' } },
  { id: 'green', n: 'Природный', d: 'зелёный, дуб, плитка', set: { model: 'bav', color: 'RAL 6003', body: 'oak', top: 'acryl', handle: 'bar', apron: 'tileG' } }
];
const QZ_BUDGET = [['low', 'до 150 000 ₽', 150000], ['mid', '150–300 000 ₽', 300000], ['high', 'больше 300 000 ₽', 1e9]];
function quiz(step) {
  if (step === 0 || !QZ) QZ = { kind: 'kitchen', shape: 'line', wall: 3000, side: 2000, style: 'scandi', budget: 'mid' };
  const s = QZ.step = step || 0;
  const head = (t, n) => `<div class="qz-h"><span class="hint">Шаг ${n} из 4</span><div class="qz-bar"><i style="width:${n * 25}%"></i></div></div><h3>${t}</h3>`;
  const nav = (back, next, last) => `<div class="row" style="gap:8px;margin-top:14px">${back ? `<button class="btn" onclick="quiz(${s - 1})">Назад</button>` : ''}<button class="btn main sp" onclick="${last ? 'quizDone()' : `quiz(${s + 1})`}">${last ? 'Подобрать' : 'Дальше'}</button></div>`;
  let h = '';
  if (s === 0) h = head('Что собираем?', 1) + `<div class="qz-opts">${KINDS.filter(k => k[0] !== 'facades').map(([k, n]) => `<button class="opt ${QZ.kind === k ? 'on' : ''}" onclick="QZ.kind='${k}';quiz(1)"><div class="sp"><b>${n}</b></div>›</button>`).join('')}</div>`;
  if (s === 1) h = head(QZ.kind === 'kitchen' ? 'Какая форма и размеры?' : 'Какая длина стены?', 2) + (QZ.kind === 'kitchen' ? `<div class="chips qz-shapes">${Object.entries(SHAPE_N).map(([k, n]) => `<button class="chip ${QZ.shape === k ? 'on' : ''}" onclick="QZ.shape='${k}';quiz(1)">${shapeIcon(k)} ${n}</button>`).join('')}</div>` : '') +
    `<label class="f">${QZ.kind === 'kitchen' ? 'Основная стена' : 'Стена'}, мм</label><input class="in" inputmode="numeric" value="${QZ.wall}" onchange="QZ.wall=Math.max(900,Math.min(9000,+this.value.replace(/\\D/g,'')||3000))">` +
    (QZ.kind === 'kitchen' && QZ.shape !== 'line' ? `<label class="f">${QZ.shape === 'island' ? 'Длина острова' : 'Боковая стена'}, мм</label><input class="in" inputmode="numeric" value="${QZ.side}" onchange="QZ.side=Math.max(900,Math.min(6000,+this.value.replace(/\\D/g,'')||2000))">` : '') + nav(true);
  if (s === 2) h = head('Какой стиль нравится?', 3) + `<div class="qz-opts">${QZ_STYLE.map(st => `<button class="opt ${QZ.style === st.id ? 'on' : ''}" onclick="QZ.style='${st.id}';quiz(3)"><span class="qz-sw" style="background:${C(st.set.color).hex}"></span><div class="sp"><b>${st.n}</b><div class="s">${st.d}</div></div>›</button>`).join('')}</div>` + nav(true, false);
  if (s === 3) h = head('Какой бюджет?', 4) + `<div class="qz-opts">${QZ_BUDGET.map(([k, n]) => `<button class="opt ${QZ.budget === k ? 'on' : ''}" onclick="QZ.budget='${k}';quiz(3)"><div class="sp"><b>${n}</b></div>${QZ.budget === k ? '✓' : ''}</button>`).join('')}</div>` + nav(true, false, true);
  sheet(h);
}
function quizDone() {
  const st = QZ_STYLE.find(x => x.id === QZ.style), lim = QZ_BUDGET.find(b => b[0] === QZ.budget)[2];
  const t = { kind: QZ.kind, set: { wall: QZ.wall, ...(QZ.kind === 'kitchen' ? st.set : { model: st.set.model, color: st.set.color, body: st.set.body, handle: st.set.handle === 'gola' ? 'push' : st.set.handle }) }, v: 0 };
  if (QZ.kind === 'kitchen' && QZ.shape !== 'line') { t.shape = QZ.shape; t.walls = { B: QZ.side, C: QZ.side, I: QZ.side }; }
  let c = presetCfg(t), e = estimate(c);
  // не влезли в бюджет — упрощаем материалы
  const cheaper = [['top', 'ldsp'], ['cover', 'mat'], ['model', 'flat'], ['handle', 'bar'], ['light', false]];
  for (const [k, v] of cheaper) { if (e.total <= lim) break; if (k === 'top' && !PRODUCTS[c.kind].top) continue; c[k] = v; e = estimate(c); }
  if (CFG && CFG.kind !== 'facades') KEEP[CFG.kind] = CFG;
  CFG = c; SEL = null; HIST = []; FUT = []; LIBROW = null; closeSheet(); location.hash = 'build'; route();
  toast(e.total <= lim ? `Подобрали: ≈ ${rub(e.total)}. Меняйте что угодно` : `Получилось ≈ ${rub(e.total)} — чуть выше бюджета. Можно убрать пару модулей`);
}
function shapeIcon(k) {
  const p = { line: 'M3 4h18v5H3z', L: 'M3 4h18v5H8v11H3z', U: 'M3 4h18v16h-5V9H8v11H3z', island: 'M3 4h18v5H3zM7 14h10v5H7z' }[k];
  return `<svg viewBox="0 0 24 24" width="18" height="18" style="vertical-align:-4px"><path d="${p}" fill="currentColor" opacity=".75"/></svg>`;
}

// ---------- варианты и сравнение ----------
function varList() { S.vars = S.vars || []; return S.vars; }
function saveVariant() {
  const l = varList(); if (l.length >= 4) l.shift();
  const c = JSON.parse(JSON.stringify(CFG)); delete c.id;
  l.push({ id: 'v' + Date.now(), at: Date.now(), cfg: c, n: 'Вариант ' + (l.length + 1) });
  save(); route(); toast('Запомнили вариант. Поменяйте что-нибудь и сравните');
}
function compareSheet() {
  const l = varList();
  if (!l.length) { toast('Сначала нажмите «Запомнить вариант»'); return; }
  const cur = { id: 'cur', n: 'Сейчас', cfg: CFG };
  const all = [cur, ...l.slice().reverse()];
  const rowsOf = c => [[PRODUCTS[c.kind].n + (c.shape && c.shape !== 'line' ? ', ' + SHAPE_N[c.shape].toLowerCase() : ''), ''], ['Фасады', M(c.model).name + ', ' + colorsText(c)], ['Покрытие', CV(c.cover).n], ['Корпус', (BODY.find(b => b.id === c.body) || BODY[0]).n], ...(c.top ? [['Столешница', topOf(c).n]] : []), ['Ручки', (HANDLES.find(h => h.id === c.handle) || HANDLES[0]).n]];
  sheet(`<h3>Сравнить варианты</h3><p class="hint">Листайте вбок. Нажмите «Взять этот», чтобы вернуться к варианту.</p>
  <div class="cmp">${all.map(v => { const e = estimate(v.cfg); return `<div class="cmpc ${v.id === 'cur' ? 'cur' : ''}"><div class="row"><b class="sp">${v.n}</b>${v.id !== 'cur' ? `<button class="x" onclick="delVariant('${v.id}')" title="Удалить">×</button>` : ''}</div>
    <div class="tp">${renderFront(wallOf(v.cfg, 'A'), 'front', { mini: true })}</div>
    <div class="cmpp">≈ ${rub(e.total)}</div>
    ${rowsOf(v.cfg).map(([a, b]) => `<div class="cmpr"><span class="muted">${a}</span>${b ? `<span>${b}</span>` : ''}</div>`).join('')}
    ${v.id !== 'cur' ? `<button class="btn sm block" style="margin-top:8px" onclick="useVariant('${v.id}')">Взять этот</button>` : '<div class="hint" style="margin-top:10px;text-align:center">открыт сейчас</div>'}</div>`; }).join('')}</div>`);
}
function useVariant(id) { const v = varList().find(x => x.id === id); if (!v) return; snap(); const keep = { id: CFG.id, name: CFG.name }; CFG = JSON.parse(JSON.stringify(v.cfg)); Object.assign(CFG, keep); SEL = null; closeSheet(); route(); toast('Вернули ' + v.n.toLowerCase()); }
function delVariant(id) { S.vars = varList().filter(x => x.id !== id); save(); S.vars.length ? compareSheet() : closeSheet(); route(); }

// ---------- красивый кадр из 3D ----------
function shot3D() {
  if (!V3.r) { toast('Откройте 3D'); return; }
  const r = V3.r, el = r.domElement, w0 = el.width, h0 = el.height, pr = r.getPixelRatio();
  const W = 2000, H = Math.round(W * h0 / w0);
  V3.sun.shadow.mapSize.set(2048, 2048); V3.sun.shadow.map?.dispose(); V3.sun.shadow.map = null;
  r.setPixelRatio(1); r.setSize(W, H, false); V3.cam.aspect = W / H; V3.cam.updateProjectionMatrix();
  r.toneMappingExposure = 1.0; r.render(V3.scene, V3.cam);
  const url = el.toDataURL('image/jpeg', .92);
  r.toneMappingExposure = .9; V3.sun.shadow.mapSize.set(1024, 1024); V3.sun.shadow.map?.dispose(); V3.sun.shadow.map = null;
  r.setPixelRatio(pr); fit3DSize(el.parentNode);
  const name = (CFG.name || PRODUCTS[CFG.kind].n) + '.jpg';
  sheet(`<h3>Кадр проекта</h3><img src="${url}" alt="" style="width:100%;border-radius:12px;margin-top:8px;display:block">
  <div class="row" style="gap:8px;margin-top:10px"><a class="btn main sp" href="${url}" download="${esc(name)}">Скачать</a><button class="btn sp" onclick="closeSheet()">Закрыть</button></div>
  <p class="hint" style="margin-top:8px">Сохраните и отправьте клиенту или выложите в соцсети. Покрутите 3D перед кадром, чтобы выбрать ракурс.</p>`);
}
function toggleDoors() { V3.open = !V3.open; const b = $('#doorbtn'); if (b) b.textContent = V3.open ? 'Закрыть дверцы' : 'Открыть дверцы'; }

// ---------- запись на замер ----------
function measureSheet() {
  const days = []; const d = new Date(); d.setHours(0, 0, 0, 0);
  while (days.length < 8) { d.setDate(d.getDate() + 1); if (d.getDay() !== 0) days.push(new Date(d)); }
  MS = MS || { day: 0, slot: 1 };
  const slots = ['10:00–12:00', '12:00–14:00', '14:00–16:00', '16:00–18:00'];
  sheet(`<h3>Записаться на замер</h3><p class="hint">Замерщик приедет, проверит стены и трубы, уточнит цену. Бесплатно при заказе.</p>
  <label class="f">День</label><div class="chips">${days.map((x, i) => `<button class="chip ${MS.day === i ? 'on' : ''}" onclick="MS.day=${i};measureSheet()">${x.toLocaleDateString('ru-RU', { weekday: 'short', day: 'numeric', month: 'short' })}</button>`).join('')}</div>
  <label class="f">Время</label><div class="chips">${slots.map((t, i) => `<button class="chip ${MS.slot === i ? 'on' : ''}" onclick="MS.slot=${i};measureSheet()">${t}</button>`).join('')}</div>
  <label class="f">Адрес</label><input class="in" id="ms-addr" value="${esc(MS.addr || '')}" placeholder="Улица, дом, квартира" oninput="MS.addr=this.value">
  <label class="f">Телефон</label><input class="in" id="ms-tel" inputmode="tel" value="${esc(MS.tel || '')}" placeholder="+7" oninput="MS.tel=this.value">
  <button class="btn main block" style="margin-top:14px" onclick="measureSend()">Записаться</button>`);
  MS.days = days; MS.slots = slots;
}
let MS = null;
function measureSend() {
  if (!(MS.tel || '').replace(/\D/g, '').match(/\d{10,}/)) { toast('Укажите телефон, чтобы замерщик мог позвонить'); return; }
  const when = MS.days[MS.day].toLocaleDateString('ru-RU', { weekday: 'long', day: 'numeric', month: 'long' }) + ', ' + MS.slots[MS.slot];
  // проект сохраняем, чтобы замерщик видел, что считать
  const e = estimate(CFG), name = CFG.name || PRODUCTS[CFG.kind].n + ' ' + (usedW(CFG) / 1000).toFixed(1).replace('.', ',') + ' м';
  let p = CFG.id && PR(CFG.id);
  if (!p) { const cfg = JSON.parse(JSON.stringify(CFG)); delete cfg.id; delete cfg.name; p = { id: 'p' + Date.now(), kind: 'set', name, cfg, model: CFG.model, color: CFG.color, cover: CFG.cover, items: e.facades, created: Date.now(), owner: S.role === 'pro' ? 'pro' : 'me', producer: null, stage: -1, client: 'Клиент с сайта' }; S.projects.unshift(p); CFG.id = p.id; CFG.name = name; }
  let c = S.chats.find(x => x.kind === 'dm' && x.with === 'yana' && x.project === p.id);
  if (!c) { c = { id: 'c' + Date.now(), kind: 'dm', with: 'yana', project: p.id, unread: 0, msgs: [] }; S.chats.unshift(c); }
  c.msgs.push({ me: true, project: p.id, text: `Хочу замер: ${when}.\nАдрес: ${MS.addr || 'уточню по телефону'}\nТелефон: ${MS.tel}\nПроект ≈ ${rub(e.total)}`, at: Date.now() });
  c.msgs.push({ sys: true, text: 'Заявка на замер отправлена', at: Date.now() });
  p.measure = { when, at: Date.now() };
  save(); closeSheet(); toast('Записали на ' + when + '. Производитель подтвердит в чате');
}

// ---------- рассрочка и сроки в смете ----------
function payNote(total) {
  const m = 12, per = Math.ceil(total / m / 100) * 100;
  return `<div class="paycard"><div class="row"><div class="sp"><b>Частями: от ${rub(per)} в месяц</b><div class="hint">${m} платежей · условия — по договору с производителем</div></div></div>
  <div class="row hint" style="margin-top:6px"><span>Изготовление: ${pv('x.days')} рабочих дней</span><span class="sp"></span><span>Замер — бесплатно</span></div></div>`;
}
PRICE_DEF['x.days'] = 30;
const _priceRows2 = priceRows;
priceRows = function () { const r = _priceRows2(); r.push({ sec: 'Прочее', code: 'x.days', n: 'Срок изготовления', unit: 'дней', v: 30, note: 'рабочих дней, показываем клиенту' }); return r; };

// ---------- этапы заказа мебели ----------
const SET_STAGES = [
  { t: 'Новая заявка', d: 'Проверяем проект и считаем точную цену' },
  { t: 'Замер', d: 'Замерщик приедет и проверит стены и трубы' },
  { t: 'Проект и КП', d: 'Готовим проект и коммерческое предложение' },
  { t: 'Договор и предоплата', d: 'Фиксируем цену и сроки' },
  { t: 'Закупка', d: 'Заказываем плиту, фурнитуру и фасады' },
  { t: 'Производство', d: 'Режем корпуса, делаем фасады' },
  { t: 'Доставка и монтаж', d: 'Привезём и соберём' },
  { t: 'Готово', d: 'Мебель стоит на месте. Пользуйтесь!' }
];
// мебель (из конструктора, заказ мебельщика, Базис) — 8 этапов; только фасады — этапы цеха фасадов
const stagesOf = p => p && (p.kind === 'set' || p.kind === 'order' || p.kind === 'parts') ? SET_STAGES : STAGES;
