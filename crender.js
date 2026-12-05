// Отрисовка схемы и расчёт сметы.

const sumRow = (cfg, id) => (cfg.rows[id] || []).reduce((s, m) => s + m.w, 0);
const isMain = cfg => !!cfg.rows.main;
const runW = cfg => isMain(cfg) ? sumRow(cfg, 'main') : sumRow(cfg, 'low') + sumRow(cfg, 'tall');
// угол: место, которое занимает соседняя стена (Г- и П-образные кухни)
const CORNER = { low: 600, up: 340 };
const offOf = cfg => ({ L: cfg.offL || { low: 0, up: 0 }, R: cfg.offR || { low: 0, up: 0 } });
const usedW = cfg => runW(cfg) + offOf(cfg).L.low + offOf(cfg).R.low;
// формы кухни: из каких стен состоит
const SHAPES = { line: ['A'], L: ['B', 'A'], U: ['B', 'A', 'C'], island: ['A', 'I'] };
const SHAPE_N = { line: 'Прямая', L: 'Угловая', U: 'П-образная', island: 'С островом' };
const WALL_N = { A: 'Основная стена', B: 'Левая стена', C: 'Правая стена', I: 'Остров' };
function wallOff(shape, id) { return { offL: id === 'C' ? CORNER : null, offR: id === 'B' ? CORNER : null }; }
// все стены проекта; активная — сам cfg, остальные лежат в cfg.ext
function wallsOf(cfg) {
  const ids = cfg.kind === 'kitchen' && cfg.shape ? SHAPES[cfg.shape] : ['A'], aw = cfg.aw || 'A';
  return ids.map(id => {
    if (id === aw) return { id, c: cfg };
    const d = (cfg.ext || {})[id]; if (!d) return null;
    return { id, c: { ...cfg, rows: d.rows, wall: d.wall, marks: d.marks || [], aw: id, ...wallOff(cfg.shape, id) } };
  }).filter(Boolean);
}
const wallOf = (cfg, id) => (wallsOf(cfg).find(w => w.id === id) || { c: cfg }).c;
const bodyHex = cfg => (BODY.find(b => b.id === cfg.body) || BODY[0]).hex;
const topOf = cfg => TOPS.find(t => t.id === cfg.top) || TOPS[0];

// модули с координатами
function placed(cfg) {
  const P = PRODUCTS[cfg.kind], out = [], o = offOf(cfg);
  const start = { low: o.L.low, up: o.L.up, tall: o.L.low + sumRow(cfg, 'low'), main: 0 };
  P.rows.forEach(r => {
    let x = start[r.id];
    (cfg.rows[r.id] || []).forEach((it, i) => {
      const mod = getMod(cfg.kind, r.id, it.m);
      out.push({ row: r.id, rd: r, i, mod, x, w: it.w, y: mod.y ?? r.y, h: mod.h || r.h, d: r.d, color: it.color || null });
      x += it.w;
    });
  });
  return out;
}

// фасады модуля: x,y от левого нижнего угла модуля
function facadesOf(kind, w, h) {
  const G = 3, F = (x, y, ww, hh, t, hp) => ({ x: x + G / 2, y: y + G / 2, w: ww - G, h: hh - G, t, hp });
  const two = t => [F(0, 0, w / 2, h, t, 'r'), F(w / 2, 0, w / 2, h, t, 'l')];
  switch (kind) {
    case 'doors1': return [F(0, 0, w, h, 'door', 'l')];
    case 'doors2': case 'sink': case 'dryer': return two('door');
    case 'drawers3': case 'hob': return [F(0, 0, w, h * .4, 'drawer'), F(0, h * .4, w, h * .4, 'drawer'), F(0, h * .8, w, h * .2, 'drawer')];
    case 'drawers2': return [F(0, 0, w, h / 2, 'drawer'), F(0, h / 2, w, h / 2, 'drawer')];
    case 'oven': return [F(0, 0, w, h * .22, 'drawer'), F(0, h * .22, w, h * .78, 'oven')];
    case 'dish': return [F(0, 0, w, h, 'panel')];
    case 'corner': return [F(w - 450, 0, 450, h, 'door', 'l')];
    case 'cornerR': return [F(0, 0, 450, h, 'door', 'r')];
    case 'lift': return [F(0, 0, w, h, 'flap')];
    case 'glass': return w > 550 ? two('glass') : [F(0, 0, w, h, 'glass', 'l')];
    case 'mirror': return w > 650 ? two('mirror') : [F(0, 0, w, h, 'mirror', 'l')];
    case 'mirrorPanel': return [F(0, 0, w, h, 'mirror', 'none')];
    case 'hood': return [F(0, h * .45, w, h * .55, 'flap')];
    case 'fridge': return [F(0, 0, w, 950, 'door', 'l'), F(0, 950, w, 750, 'door', 'l'), F(0, 1700, w, h - 1700, 'flap')];
    case 'ovenTall': return [F(0, 0, w, 320, 'drawer'), F(0, 320, w, 320, 'drawer'), F(0, 640, w, 600, 'oven'), F(0, 1240, w, 400, 'oven'), F(0, 1640, w, h - 1640, 'flap')];
    case 'tallShelves': return [F(0, 0, w, 1350, 'door', 'l'), F(0, 1350, w, h - 1350, 'door', 'l')];
    case 'doorsDrawers': return [F(0, 0, w, 260, 'drawer'), F(0, 260, w, 260, 'drawer'), F(0, 520, w / 2, h - 520, 'door', 'r'), F(w / 2, 520, w / 2, h - 520, 'door', 'l')];
    case 'shoe': return [0, 1, 2].map(i => F(0, i * h / 3, w, h / 3, 'flap'));
    case 'flaps': return [F(0, 0, w / 2, h, 'flap'), F(w / 2, 0, w / 2, h, 'flap')];
    default: return []; // open, bottle, rod, hanger, bench
  }
}
function antresolOf(w) { return w >= 700 ? [{ x: 1.5, w: w / 2 - 3 }, { x: w / 2 + 1.5, w: w / 2 - 3 }] : [{ x: 1.5, w: w - 3 }]; }
const ANT_H = 450;

// ---------- SVG ----------
const NS = 'vector-effect="non-scaling-stroke"';
const R = (x, y, w, h, fill, st = '', rx = 0) => `<rect x="${x.toFixed(1)}" y="${y.toFixed(1)}" width="${Math.max(w, 0).toFixed(1)}" height="${Math.max(h, 0).toFixed(1)}" rx="${rx}" fill="${fill}" ${st} ${NS}/>`;
const L = (x1, y1, x2, y2, st) => `<line x1="${x1.toFixed(1)}" y1="${y1.toFixed(1)}" x2="${x2.toFixed(1)}" y2="${y2.toFixed(1)}" ${st} ${NS}/>`;

// одна дверь/ящик. c = контекст отрисовки, y — низ в мм от пола
function door(c, x, y, w, h, t, hp) {
  const draw = c.mode === 'draw';
  const st = draw ? 'stroke="#57504a" stroke-width="1"' : 'stroke="rgba(0,0,0,.30)" stroke-width="1"';
  const dk = draw ? 'stroke="#8b847c" stroke-width="1"' : 'stroke="rgba(0,0,0,.22)" stroke-width="1"';
  const lt = draw ? '' : 'stroke="rgba(255,255,255,.55)" stroke-width="1"';
  const top = c.Y(y + h);
  let s = '';
  if (t === 'oven') {
    s += R(x, top, w, h, draw ? '#fff' : '#2a2b2e', st, 2);
    s += R(x + w * .07, top + h * .2, w * .86, h * .62, draw ? 'none' : '#3c4046', st, 3);
    s += R(x + w * .2, top + h * .08, w * .6, 14, draw ? 'none' : '#9c9c9c', '', 6);
    return s;
  }
  s += R(x, top, w, h, draw ? '#fff' : c.col, st, 2);
  const ins = Math.min(70, w * .13, h * .13);
  const frame = (k, rx = 0) => R(x + k, top + k, w - 2 * k, h - 2 * k, 'none', dk, rx) + (lt ? R(x + k + 4, top + k + 4, w - 2 * k, h - 2 * k, 'none', lt, rx) : '');
  if (t === 'glass' || t === 'mirror') {
    const k = t === 'mirror' ? Math.min(25, w * .05) : ins;
    s += R(x + k, top + k, w - 2 * k, h - 2 * k, draw ? '#f4f8f9' : (t === 'mirror' ? 'url(#mirror)' : '#c6d6db'), dk, 0);
    if (t === 'glass' && c.mill === 'grid') for (let i = 1; i < 3; i++) s += L(x + k, top + k + (h - 2 * k) * i / 3, x + w - k, top + k + (h - 2 * k) * i / 3, `stroke="${draw ? '#999' : c.col}" stroke-width="3"`);
  } else if (w > 110 && h > 110) {
    const small = h < 230;
    switch (c.mill) {
      case 'inner': s += small ? frame(Math.min(30, h * .2)) : frame(ins) + frame(ins + 14); break;
      case 'rama': s += small ? frame(Math.min(35, h * .2)) : frame(ins) + frame(ins + 12); break;
      case 'rama2': s += small ? frame(Math.min(35, h * .2)) : frame(ins * .8) + frame(ins * 1.8, 8); break;
      case 'arch':
        s += frame(small ? Math.min(30, h * .2) : ins);
        if (!small && h > w * .9) { const k = ins * 1.8, b = top + h - k, a = top + k + w * .3; s += `<path d="M${x + k} ${b}V${a}Q${x + w / 2} ${top + k - w * .08} ${x + w - k} ${a}V${b}" fill="none" ${dk} ${NS}/>`; }
        break;
      case 'line': s += L(x + 32, top + 20, x + 32, top + h - 20, dk); break;
      case 'mold': s += small ? frame(Math.min(30, h * .2)) : frame(ins) + frame(ins + 18) + frame(ins + 26); break;
      case 'jal': s += frame(ins * .7); for (let yy = top + ins; yy < top + h - ins; yy += 26) s += L(x + ins, yy, x + w - ins, yy, dk); break;
      case 'rattan': s += R(x + ins, top + ins, w - 2 * ins, h - 2 * ins, draw ? 'none' : 'url(#rattan)', dk); break;
      case 'grid': s += frame(ins); break;
      case 'radius': s += frame(small ? Math.min(30, h * .2) : ins, 30); break;
    }
  }
  // ручки
  if (c.handle === 'bar' || c.handle === 'knob') {
    const metal = draw ? 'none' : '#8f8a84', mst = draw ? 'stroke="#57504a"' : '';
    const knob = (cx, cy) => `<circle cx="${cx}" cy="${cy}" r="14" fill="${metal}" ${mst} ${NS}/>`;
    if (t === 'drawer' || t === 'flap' || t === 'panel') {
      const len = Math.min(w * .35, 220), cy = c.row === 'up' ? top + h - 45 : top + Math.min(45, h * .25);
      s += c.handle === 'knob' ? knob(x + w / 2, cy) : R(x + w / 2 - len / 2, cy - 6, len, 12, metal, mst, 6);
    } else if (hp && hp !== 'none') {
      const len = Math.min(h * .3, 200), hx = hp === 'l' ? x + 38 : x + w - 38;
      let y1 = c.row === 'up' ? top + h - 50 - len : c.row === 'low' ? top + 50 : c.Y(Math.min(y + h - 60, Math.max(y + 60 + len, 1150)));
      s += c.handle === 'knob' ? knob(hx, y1 + len / 2) : R(hx - 6, y1, 12, len, metal, mst, 6);
    }
  }
  return s;
}

function shelves(c, x, top, w, h, step = 360) {
  const draw = c.mode === 'draw';
  let s = R(x + 18, top + 18, w - 36, h - 36, draw ? '#fff' : shade(c.body, -18), draw ? 'stroke="#8b847c"' : '');
  for (let yy = top + h - step; yy > top + 60; yy -= step) s += R(x + 18, yy, w - 36, 18, draw ? 'none' : c.body, draw ? 'stroke="#8b847c"' : '');
  return s;
}
function shade(hex, amt) {
  const n = parseInt(hex.slice(1), 16), cl = v => Math.max(0, Math.min(255, v));
  return '#' + [n >> 16, (n >> 8) & 255, n & 255].map(v => cl(v + amt).toString(16).padStart(2, '0')).join('');
}

// модуль целиком
function moduleSVG(c0, p) {
  const c = p.color ? { ...c0, col: C(p.color).hex } : c0;
  const draw = c.mode === 'draw', k = p.mod.k;
  c.row = p.row;
  const st = draw ? 'stroke="#57504a" stroke-width="1"' : 'stroke="rgba(0,0,0,.25)" stroke-width="1"';
  const bodyFill = draw ? '#fff' : (c.bodyTex || c.body);
  let s = '';
  const top = c.Y(p.y + p.h);
  if (k === 'void') return draw ? R(p.x, top, p.w, p.h, 'none', 'stroke="#c9c0b4" stroke-dasharray="14 10"') : '';
  if (k === 'hood') {
    s += R(p.x, c.Y(p.y + p.h), p.w, p.h * .55, bodyFill, st);
    const yb = p.y + p.h * .45, yt = p.y + p.h * .1;
    s += `<path d="M${p.x + p.w * .35} ${c.Y(yb)}L${p.x + p.w * .65} ${c.Y(yb)}L${p.x + p.w * .9} ${c.Y(yt)}L${p.x + p.w * .1} ${c.Y(yt)}Z" fill="${draw ? '#fff' : '#b8b8b6'}" ${st} ${NS}/>`;
    s += R(p.x + p.w * .1, c.Y(yt), p.w * .8, 40, draw ? '#fff' : '#a3a3a1', st);
  } else s += R(p.x, top, p.w, p.h, bodyFill, st);
  if (k === 'open') s += shelves(c, p.x, top, p.w, p.h);
  if (k === 'bottle') { s += shelves(c, p.x, top, p.w, p.h, 120); }
  if (k === 'rod' || k === 'hanger') {
    s += R(p.x + 18, top + 18, p.w - 36, p.h - 36, draw ? '#fff' : shade(c.body, -18), draw ? 'stroke="#8b847c"' : '');
    s += R(p.x + 18, c.Y(p.y + p.h * .86), p.w - 36, 18, draw ? 'none' : c.body, draw ? 'stroke="#8b847c"' : '');
    if (k === 'rod') s += L(p.x + 30, c.Y(p.y + p.h * .8), p.x + p.w - 30, c.Y(p.y + p.h * .8), `stroke="${draw ? '#57504a' : '#8f8a84'}" stroke-width="3"`);
    else for (let hx = p.x + 90; hx < p.x + p.w - 40; hx += 150) s += `<circle cx="${hx}" cy="${c.Y(p.y + p.h * .74)}" r="16" fill="${draw ? 'none' : '#8f8a84'}" ${draw ? 'stroke="#57504a"' : ''} ${NS}/>`;
    if (k === 'hanger') s += R(p.x + 18, c.Y(p.y + 480), p.w - 36, 30, draw ? 'none' : c.body, draw ? 'stroke="#8b847c"' : '');
  }
  if (k === 'bench') {
    s += shelves(c, p.x, top, p.w, p.h, 200);
    s += R(p.x - 4, top - 4, p.w + 8, 70, draw ? '#fff' : '#cbbca8', st, 20);
  }
  if (k === 'corner') s += R(p.x + 2, top + 2, p.w - 454, p.h - 4, draw ? '#fff' : shade(c.body, -8), st);
  if (k === 'cornerR') s += R(p.x + 452, top + 2, p.w - 454, p.h - 4, draw ? '#fff' : shade(c.body, -8), st);
  facadesOf(k, p.w, p.h).forEach(f => { s += door(c, p.x + f.x, p.y + f.y, f.w, f.h, f.t, f.hp); });
  if (c.antresol && p.row === 'main') {
    s += R(p.x, c.Y(p.y + p.h + ANT_H), p.w, ANT_H, bodyFill, st);
    antresolOf(p.w).forEach(a => { s += door(c, p.x + a.x, p.y + p.h + 1.5, a.w, ANT_H - 3, 'flap'); });
  }
  if (c.handle === 'gola' && p.row === 'low' && facadesOf(k, p.w, p.h).length) s += R(p.x, top, p.w, 22, draw ? 'none' : '#6f6b66', '');
  if (draw && LABELS[k]) s += `<text x="${p.x + p.w / 2}" y="${c.Y(p.y + p.h / 2)}" text-anchor="middle" font-size="${c.fs * .8}" fill="#6b625a">${LABELS[k]}</text>`;
  return s;
}

const DEFS = `<defs><pattern id="rattan" width="40" height="40" patternUnits="userSpaceOnUse"><path d="M0 20L20 0L40 20L20 40Z" fill="none" stroke="rgba(0,0,0,.28)" stroke-width="2"/></pattern><linearGradient id="mirror" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#eef4f6"/><stop offset=".5" stop-color="#c9d7dc"/><stop offset="1" stop-color="#e3ecef"/></linearGradient></defs>`;

function ctxOf(cfg, mode, H) {
  return { mode, Y: y => H - y, col: C(cfg.color).hex, mill: M(cfg.model).mill, body: bodyHex(cfg), handle: cfg.handle, antresol: cfg.antresol };
}

// вид спереди: mode 'front' (цвет) или 'draw' (чертёж)
function renderFront(cfg, mode = 'front', opt = {}) {
  const P = PRODUCTS[cfg.kind], H = P.H, ps = placed(cfg), o = offOf(cfg), isl = cfg.aw === 'I';
  const W = Math.max(cfg.wall, usedW(cfg), sumRow(cfg, 'up') + o.L.up, 600);
  const draw = mode === 'draw', c = ctxOf(cfg, mode, H);
  c.fs = Math.max(55, Math.min(115, W / 36));
  const pad = opt.mini ? 40 : 170, man = !opt.mini && !opt.cut ? 700 : 0;
  const tb = texPattern('txb', 'body.' + cfg.body, (TEX_RECIPE['body.' + cfg.body] || {}).size || 700), tt = P.top ? texPattern('txt', 'top.' + cfg.top, (TEX_RECIPE['top.' + cfg.top] || {}).size || 800) : '';
  const ak = typeof apronKey === 'function' ? apronKey(cfg) : null, ta = ak && !draw ? texPattern('txa', ak, (TEX_RECIPE[ak] || {}).size || 600) : '';
  if (tb && !draw) c.bodyTex = 'url(#txb)';
  if (tt && !draw) c.topTex = 'url(#txt)';
  let s = DEFS + `<defs>${tb}${tt}${ta}<linearGradient id="glow" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff3d6" stop-opacity=".85"/><stop offset="1" stop-color="#fff3d6" stop-opacity="0"/></linearGradient></defs>`;
  const wallFill = cfg.wallC || '#ebe4d8';
  // стена и пол
  if (!opt.cut) s += R(-pad, -pad, W + pad * 2 + man, H + pad * 2, draw ? '#fff' : '#f3eee6');
  if (!draw && !opt.cut && !isl) s += R(0, 0, cfg.wall, H, wallFill);
  if (!opt.cut) s += L(-pad, H, W + pad + man, H, `stroke="${draw ? '#57504a' : '#b9ad9c'}" stroke-width="2"`);
  if (usedW(cfg) > cfg.wall) s += R(cfg.wall, 0, usedW(cfg) - cfg.wall, H, 'rgba(180,72,60,.12)') + L(cfg.wall, 0, cfg.wall, H, 'stroke="#b4483c" stroke-dasharray="20 14" stroke-width="2"');
  // фартук и подсветка
  const lr = P.rows.find(r => r.id === 'low'), ur = P.rows.find(r => r.id === 'up');
  const lowA = o.L.low ? 0 : -15, lowB = o.L.low + sumRow(cfg, 'low') + (o.R.low && usedW(cfg) >= cfg.wall - 50 ? o.R.low : 0);
  if (P.top && ur && lr && !isl && !opt.cut && sumRow(cfg, 'low')) {
    const ay = lr.y + lr.h + P.topH;
    if (!draw && ak) s += R(lowA, c.Y(ur.y), lowB - lowA, ur.y - ay, 'url(#txa)', '');
    else if (!draw && cfg.apron === 'glass') s += R(lowA, c.Y(ur.y), lowB - lowA, ur.y - ay, shade(cfg.wallC || '#ebe4d8', -10), 'opacity=".9"');
  }
  // окна, двери, короба — на стене за мебелью
  if (!opt.cut && typeof marksSVG === 'function') s += marksSVG(cfg, c, 'back');
  // угол: занят соседней стеной
  const corner = (x, w) => {
    if (!w) return '';
    let t = R(x, c.Y(lr.y + lr.h + P.topH), w, lr.y + lr.h + P.topH, draw ? '#fff' : 'rgba(120,105,90,.10)', `stroke="${draw ? '#8b847c' : 'rgba(0,0,0,.18)'}" stroke-dasharray="16 12"`);
    t += `<text x="${x + w / 2}" y="${c.Y(lr.y + lr.h / 2)}" text-anchor="middle" font-size="${c.fs * .75}" fill="#8b7f72">угол</text>`;
    return t;
  };
  if (cfg.kind === 'kitchen') s += corner(0, o.L.low) + corner(cfg.wall - o.R.low, o.R.low);
  // цоколь
  if (P.plinth) ps.filter(p => p.y > 0 && p.row !== 'up' && p.mod.k !== 'void').forEach(p => { s += R(p.x, c.Y(p.y), p.w, p.y, draw ? '#fff' : shade(c.body, -25), draw ? 'stroke="#8b847c"' : ''); });
  // модули
  ps.filter(p => p.row !== 'up').concat(ps.filter(p => p.row === 'up')).forEach(p => {
    const sel = opt.sel && opt.sel.row === p.row && opt.sel.i === p.i;
    s += `<g class="m" ${opt.click ? `data-row="${p.row}" data-i="${p.i}"` : ''}>${p.mod.k === 'void' && !draw && opt.click ? R(p.x, c.Y(p.y + p.h), p.w, p.h, 'rgba(255,255,255,.01)', 'stroke="rgba(0,0,0,.12)" stroke-dasharray="14 10"') : ''}${moduleSVG(c, p)}`;
    if (sel) s += R(p.x - 6, c.Y(p.y + p.h + (c.antresol && p.row === 'main' ? ANT_H : 0)) - 6, p.w + 12, p.h + 12 + (c.antresol && p.row === 'main' ? ANT_H : 0), 'rgba(47,93,80,.10)', 'stroke="#2f5d50" stroke-width="3"', 6);
    s += '</g>';
  });
  // подсветка под верхними шкафами
  if (cfg.light && !draw && P.top && ur && !isl) ps.filter(p => p.row === 'up' && p.mod.k !== 'void' && p.mod.k !== 'hood').forEach(p => {
    s += R(p.x + 10, c.Y(p.y), p.w - 20, 420, 'url(#glow)', 'pointer-events="none"') + R(p.x + 20, c.Y(p.y) - 1, p.w - 40, 8, '#fff6df', 'pointer-events="none"', 4);
  });
  // столешница
  if (P.top && sumRow(cfg, 'low')) {
    const ty = lr.y + lr.h;
    s += R(lowA, c.Y(ty + P.topH), lowB - lowA + (o.R.low ? 0 : 15), P.topH, draw ? '#fff' : (c.topTex || topOf(cfg).hex), draw ? 'stroke="#57504a"' : 'stroke="rgba(0,0,0,.25)"');
    ps.filter(p => p.mod.k === 'hob').forEach(p => { s += R(p.x + p.w * .1, c.Y(ty + P.topH + 10), p.w * .8, 10, '#1d1d1f', ''); });
    ps.filter(p => p.mod.k === 'sink').forEach(p => { s += `<path d="M${p.x + p.w * .55} ${c.Y(ty + P.topH)}V${c.Y(ty + P.topH + 230)}H${p.x + p.w * .55 + 120}" fill="none" stroke="${draw ? '#57504a' : '#9a9a98'}" stroke-width="3" ${NS}/>`; });
  }
  // вода, газ — поверх мебели, чтобы было видно
  if (!opt.cut && !opt.mini && typeof marksSVG === 'function') s += marksSVG(cfg, c, 'front');
  // человек для масштаба
  if (man) {
    const mx = W + 330, f = draw ? 'none' : 'rgba(60,50,40,.13)', st = draw ? 'stroke="#8b847c"' : '';
    s += `<g opacity=".95"><circle cx="${mx}" cy="${c.Y(1640)}" r="105" fill="${f}" ${st} ${NS}/><path d="M${mx - 210} ${c.Y(1480)}Q${mx - 230} ${c.Y(1520)} ${mx - 160} ${c.Y(1520)}H${mx + 160}Q${mx + 230} ${c.Y(1520)} ${mx + 210} ${c.Y(1480)}L${mx + 180} ${c.Y(850)}H${mx + 100}L${mx + 95} ${c.Y(0)}H${mx + 10}L${mx} ${c.Y(780)}L${mx - 10} ${c.Y(0)}H${mx - 95}L${mx - 100} ${c.Y(850)}H${mx - 180}Z" fill="${f}" ${st} ${NS}/>`;
    s += `<text x="${mx}" y="${c.Y(1800)}" text-anchor="middle" font-size="${c.fs * .8}" fill="#9b8f82">1,75 м</text></g>`;
  }
  // размеры
  if (!opt.mini && !opt.cut) {
    const tx = (x, y, t) => `<text x="${x}" y="${y}" text-anchor="middle" font-size="${c.fs}" fill="#857767">${t}</text>`;
    ps.forEach(p => {
      if (p.mod.k === 'void' && !draw) return;
      if (p.row === 'up') s += tx(p.x + p.w / 2, c.Y(p.y + p.h) - 30, p.w);
      else s += tx(p.x + p.w / 2, H + c.fs + 25, p.w);
    });
    if (draw) {
      const yy = H + c.fs * 2 + 50;
      s += L(0, yy, cfg.wall, yy, 'stroke="#57504a"') + L(0, yy - 20, 0, yy + 20, 'stroke="#57504a"') + L(cfg.wall, yy - 20, cfg.wall, yy + 20, 'stroke="#57504a"');
      s += `<text x="${cfg.wall / 2}" y="${yy - 14}" text-anchor="middle" font-size="${c.fs}" fill="#57504a">${isl ? 'остров' : 'стена'} ${cfg.wall}</text>`;
    }
  }
  const extra = opt.mini || opt.cut ? 0 : (draw ? c.fs * 2 + 90 : c.fs + 50);
  const top0 = opt.mini ? Math.min(...ps.map(p => c.Y(p.y + p.h + (c.antresol && p.row === 'main' ? ANT_H : 0))), H) - pad : 0;
  const vb = opt.mini ? `${-pad} ${top0} ${W + pad * 2} ${H - top0 + pad}` : `${-pad} ${-pad / 2} ${W + pad * 2 + man} ${H + pad / 2 + extra}`;
  return `<svg viewBox="${vb}" xmlns="http://www.w3.org/2000/svg" font-family="Golos Text, sans-serif" ${opt.mini ? 'style="width:100%;max-height:150px"' : ''}>${s}</svg>`;
}

// вид сверху: все стены сразу. Одна стена — в своих координатах (стена сверху, комната снизу)
function planWall(cfg, id, opt, active) {
  const P = PRODUCTS[cfg.kind], ps = placed(cfg), body = bodyHex(cfg), fs = opt.fs;
  const pk = (row, i) => `onclick="pickWall('${id}','${row}',${i})" style="cursor:pointer"`;
  let s = id === 'I' ? '' : R(0, -60, cfg.wall, 60, '#cfc5b6');
  if (typeof marksPlan === 'function' && id !== 'I') s += marksPlan(cfg);
  ps.filter(p => p.row !== 'up' && p.mod.k !== 'void').forEach(p => {
    const sel = active && opt.sel && opt.sel.row === p.row && opt.sel.i === p.i;
    s += `<g ${pk(p.row, p.i)}>${R(p.x, 0, p.w, p.d, p.row === 'tall' ? shade(body, -20) : body, `stroke="${sel ? '#2f5d50' : 'rgba(0,0,0,.3)'}" stroke-width="${sel ? 3 : 1}"`)}</g>`;
  });
  const lowS = sumRow(cfg, 'low'), o = offOf(cfg);
  if (P.top && lowS) {
    const d = P.rows.find(r => r.id === 'low').d + 40, z0 = id === 'I' ? -300 : 0;
    s += R(o.L.low ? o.L.low : -15, z0, lowS + (o.L.low ? 0 : 15) + 15, d - z0, topOf(cfg).hex, 'stroke="rgba(0,0,0,.3)" pointer-events="none"', 0).replace('<rect', '<rect opacity=".92"');
    ps.filter(p => p.mod.k === 'hob').forEach(p => { [[.3, .3], [.7, .3], [.3, .7], [.7, .7]].forEach(([a, b]) => { s += `<circle cx="${p.x + p.w * a}" cy="${d * b}" r="${Math.min(p.w, d) * .14}" fill="none" stroke="#333" stroke-width="2" pointer-events="none" ${NS}/>`; }); });
    ps.filter(p => p.mod.k === 'sink').forEach(p => { s += R(p.x + p.w * .2, d * .2, p.w * .6, d * .55, '#cfd2d3', 'stroke="#888" pointer-events="none"', 30); });
  }
  ps.filter(p => p.row === 'up' && p.mod.k !== 'void').forEach(p => {
    const sel = active && opt.sel && opt.sel.row === p.row && opt.sel.i === p.i;
    s += `<g ${pk(p.row, p.i)}>${R(p.x, 0, p.w, p.d, 'rgba(255,255,255,.01)', `stroke="${sel ? '#2f5d50' : '#6d655c'}" stroke-dasharray="18 12" stroke-width="${sel ? 3 : 1.5}"`)}</g>`;
  });
  const D = Math.max(...P.rows.map(r => r.d)) + 80;
  ps.filter(p => p.row !== 'up' && p.mod.k !== 'void').forEach(p => { s += `<text x="${p.x + p.w / 2}" y="${D + fs + 20}" text-anchor="middle" font-size="${fs}" fill="#857767" pointer-events="none">${p.w}</text>`; });
  if (opt.multi) s += `<text x="${cfg.wall / 2}" y="${id === 'I' ? -360 : -100}" text-anchor="middle" font-size="${fs * .9}" fill="${active ? '#2f5d50' : '#9b8f82'}" font-weight="${active ? 600 : 400}" pointer-events="none">${WALL_N[id]} · ${cfg.wall}</text>`;
  return s;
}
function islandAt(cfg) {
  const A = wallOf(cfg, 'A'), I = wallOf(cfg, 'I');
  return { x: (Math.max(A.wall, usedW(A)) - Math.max(usedW(I), 600)) / 2, z: 1700, w: Math.max(usedW(I), 600) };
}
function renderPlan(cfg, opt = {}) {
  const ws = wallsOf(cfg), aw = cfg.aw || 'A', multi = ws.length > 1;
  const A = wallOf(cfg, 'A'), WA = Math.max(A.wall, usedW(A), 600);
  const WB = (ws.find(w => w.id === 'B') || {}).c?.wall || 0, WC = (ws.find(w => w.id === 'C') || {}).c?.wall || 0;
  const D0 = Math.max(...PRODUCTS[cfg.kind].rows.map(r => r.d)) + 80;
  const I = ws.find(w => w.id === 'I'), ia = I ? islandAt(cfg) : null;
  const depth = Math.max(D0, WB, WC, ia ? ia.z + 900 : 0);
  const fs = Math.max(55, Math.min(115, Math.max(WA, depth) / 36)), pad = 200 + (multi ? fs : 0);
  const o2 = { ...opt, fs, multi };
  let s = R(-pad, -pad, WA + pad * 2, depth + pad * 2 + fs, '#f3eee6');
  ws.forEach(({ id, c }) => {
    const tr = id === 'B' ? `matrix(0,-1,1,0,0,${WB})` : id === 'C' ? `matrix(0,1,-1,0,${WA},0)` : id === 'I' ? `translate(${ia.x},${ia.z})` : '';
    s += `<g ${tr ? `transform="${tr}"` : ''} ${multi && id !== aw ? 'opacity=".8"' : ''}>${planWall(c, id, o2, id === aw)}</g>`;
  });
  return `<svg viewBox="${-pad} ${-pad} ${WA + pad * 2} ${depth + pad + fs + 60}" xmlns="http://www.w3.org/2000/svg" font-family="Golos Text, sans-serif">${s}</svg>`;
}

// иконка модуля для библиотеки
function moduleIcon(cfg, row, mod) {
  const rd = PRODUCTS[cfg.kind].rows.find(r => r.id === row);
  const w = mod.dw, h = mod.h || rd.h;
  const c = ctxOf(cfg, 'front', h); c.row = row; c.antresol = false; c.fs = 60;
  const p = { row, rd, i: 0, mod, x: 0, w, y: 0, h, d: rd.d };
  return `<svg viewBox="-30 -30 ${w + 60} ${h + 60}" xmlns="http://www.w3.org/2000/svg">${DEFS}${moduleSVG(c, p)}</svg>`;
}

// ---------- смета ----------
function modCost(cfg, p) {
  const m = M(cfg.model), k = CV(cfg.cover).k, hd = HANDLES.find(x => x.id === cfg.handle) || HANDLES[0];
  let fs = facadesOf(p.mod.k, p.w, p.h);
  if (cfg.antresol && p.row === 'main') fs = fs.concat(antresolOf(p.w).map(a => ({ w: a.w, h: ANT_H - 3, t: 'flap' })));
  const r = { f: 0, fa: 0, n: 0, body: 0, hw: 0, hd: 0, list: [], total: 0 };
  if (p.mod.k === 'void') return r;
  fs.forEach(f => {
    if (f.t === 'oven') return;
    const a = Math.max(f.w * f.h / 1e6, pv('f.min'));
    r.fa += a; r.n++;
    r.f += a * pv('f.' + m.id) * pv('c.' + cfg.cover) * (f.t === 'glass' || f.t === 'mirror' ? pv('f.glass') : 1);
    r.list.push({ h: Math.round(f.h), w: Math.round(f.w), color: p.color || cfg.color });
    r.hw += f.t === 'drawer' ? pv('hw.drawer') : f.t === 'flap' ? pv('hw.lift') : f.t === 'door' || f.t === 'glass' || f.t === 'mirror' ? (f.h > 1300 ? 3 : 2) * pv('hw.hinge') : 0;
    if ((f.t !== 'mirror' || f.hp !== 'none') && !hd.pm) r.hd += pv('h.' + hd.id);
  });
  const hh = p.h + (cfg.antresol && p.row === 'main' ? ANT_H : 0);
  r.body = ((2 * hh * p.d + 2 * p.w * p.d) / 1e6) * pv('b.ldsp') + (p.w * hh / 1e6) * pv('b.back') + (p.mod.k === 'open' || p.mod.k === 'bottle' ? p.w * p.d / 1e6 * pv('b.ldsp') * 3 : 0);
  if (p.row === 'low' || p.row === 'tall' || p.row === 'main') r.hw += 4 * pv('hw.leg');
  if (p.mod.k === 'rod') r.hw += pv('hw.rod');
  if (p.mod.k === 'hanger') r.hw += pv('hw.hook');
  r.total = r.f + r.body + r.hw + r.hd;
  return r;
}
// какие цвета фасадов есть в проекте
const allPlaced = cfg => wallsOf(cfg).flatMap(w => placed(w.c).map(p => ({ ...p, wid: w.id })));
function usedColors(cfg) { const s = new Set(); allPlaced(cfg).forEach(p => { if (facadesOf(p.mod.k, p.w, p.h).length || (cfg.antresol && p.row === 'main')) s.add(p.color || cfg.color); }); return [...s]; }
function colorsText(cfg) { const u = usedColors(cfg); return (u.length ? u : [cfg.color]).map(id => C(id).n.toLowerCase()).join(' + '); }
function estimate(cfg) {
  const P = PRODUCTS[cfg.kind], m = M(cfg.model), hd = HANDLES.find(x => x.id === cfg.handle) || HANDLES[0];
  let f = 0, fa = 0, n = 0, body = 0, hw = 0, hds = 0, lowL = 0, runL = 0; const fl = {};
  wallsOf(cfg).forEach(({ c: w }) => {
    placed(w).forEach(p => {
      const c = modCost(cfg, p); f += c.f; fa += c.fa; n += c.n; body += c.body; hw += c.hw; hds += c.hd;
      c.list.forEach(x => { const key = x.h + 'x' + x.w + x.color; (fl[key] = fl[key] || { h: x.h, w: x.w, color: x.color, q: 0 }).q++; });
    });
    lowL += sumRow(w, 'low'); runL += runW(w);
  });
  if (hd.pm) hds += runL / 1000 * pv('h.' + hd.id);
  const lines = [
    { n: 'Фасады «Яна»', sum: f, note: `${n} шт · ${fa.toFixed(2)} м² · ${m.name}, ${colorsText(cfg)}, ${CV(cfg.cover).n.toLowerCase()}` },
    { n: 'Корпуса', sum: body, note: `ЛДСП 16 мм, ${(BODY.find(b => b.id === cfg.body) || BODY[0]).n.toLowerCase()}` },
    { n: 'Фурнитура', sum: hw, note: 'петли с доводчиком, направляющие, подъёмники, ножки' },
    { n: 'Ручки', sum: hds, note: hd.n }
  ];
  if (P.top && lowL) lines.push({ n: 'Столешница', sum: lowL / 1000 * pv('t.' + topOf(cfg).id), note: `${topOf(cfg).n}, ${(lowL / 1000).toFixed(2)} м` });
  if (P.plinth) lines.push({ n: 'Цоколь', sum: runL / 1000 * pv('x.plinth'), note: `${(runL / 1000).toFixed(2)} м` });
  if (typeof extraLines === 'function') lines.push(...extraLines(cfg));
  const total = lines.reduce((s, l) => s + l.sum, 0);
  return { lines, total, facades: Object.values(fl).sort((a, b) => a.color.localeCompare(b.color) || b.h - a.h || b.w - a.w), n, fa, assembly: total * pv('x.assembly') / 100, note: priceNote() };
}
