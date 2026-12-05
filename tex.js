// Текстуры материалов: дерево, камень, пол, стена.
// Пока производитель не загрузил фото своего декора, рисуем похожую текстуру сами.
// Загруженное фото (S.tex[ключ]) всегда главнее нарисованного.

// декоры корпуса и столешниц: какая текстура у какого материала
BODY.push({ id: 'ash', n: 'Ясень светлый', hex: '#dcc8a8' }, { id: 'concrete', n: 'Бетон', hex: '#a19d97' });
const TEX_RECIPE = {
  'body.oak':      { kind: 'wood',  base: '#c9a374', dark: '#8d6a43', size: 700 },
  'body.nut':      { kind: 'wood',  base: '#7b5a3f', dark: '#3f2a1b', size: 700 },
  'body.ash':      { kind: 'wood',  base: '#ddcaa9', dark: '#a98b61', size: 700, fine: true },
  'body.concrete': { kind: 'stone', base: '#a19d97', speck: ['#8e8a84', '#b3afa9', '#7d7974'], clouds: true, size: 900 },
  'top.ldsp':      { kind: 'wood',  base: '#d3bb93', dark: '#9c7c52', size: 900, along: true },
  'top.hpl':       { kind: 'stone', base: '#5f5b57', speck: ['#4b4845', '#76716c', '#3e3b39'], size: 600 },
  'top.acryl':     { kind: 'stone', base: '#f1efea', speck: ['#d9d5ce', '#c9c4bb', '#e6e2db'], size: 500 },
  'top.quartz':    { kind: 'marble', base: '#e4e0d9', vein: '#a9a39a', size: 1200 },
  'room.floor':    { kind: 'parquet', base: '#c9ab82', dark: '#94734b', size: 1000 },
  'room.wall':     { kind: 'plaster', base: '#ebe4d8', size: 1500 }
};

const _tx = {};
// случайные числа с зерном: текстура каждый раз одна и та же
function rnd(seed) { let s = seed >>> 0 || 1; return () => (s = (s * 1664525 + 1013904223) >>> 0) / 4294967296; }
function hexA(hex, a) { const n = parseInt(hex.slice(1), 16); return `rgba(${n >> 16},${(n >> 8) & 255},${n & 255},${a})`; }

function drawWood(g, S0, r, o) {
  g.fillStyle = o.base; g.fillRect(0, 0, S0, S0);
  // широкие полосы тона
  for (let i = 0; i < 14; i++) { const x = r() * S0, w = 20 + r() * 90; g.fillStyle = hexA(r() > .5 ? o.dark : '#ffffff', .04 + r() * .06); g.fillRect(x, 0, w, S0); g.fillRect(x - S0, 0, w, S0); }
  // волокна: синусы с целым числом периодов — текстура повторяется без шва
  const lines = o.fine ? 260 : 170;
  for (let i = 0; i < lines; i++) {
    const x0 = r() * S0, amp = 2 + r() * (o.fine ? 5 : 12), k = 1 + Math.floor(r() * 3), ph = r() * 6.28, k2 = 3 + Math.floor(r() * 5), amp2 = r() * 2.5;
    g.strokeStyle = hexA(o.dark, .05 + r() * (o.fine ? .16 : .26)); g.lineWidth = .4 + r() * (o.fine ? 1.2 : 2.4);
    for (const off of [0, -S0, S0]) {
      g.beginPath();
      for (let y = 0; y <= S0; y += 4) { const x = x0 + off + amp * Math.sin(y / S0 * 6.283 * k + ph) + amp2 * Math.sin(y / S0 * 6.283 * k2); y ? g.lineTo(x, y) : g.moveTo(x, y); }
      g.stroke();
    }
  }
  // пара сучков
  if (!o.fine) for (let i = 0; i < 2; i++) {
    const cx = r() * S0, cy = r() * S0;
    for (let j = 8; j > 0; j--) { g.strokeStyle = hexA(o.dark, .1 + j * .03); g.lineWidth = 1.2; g.beginPath(); g.ellipse(cx, cy, j * 2.2, j * 6, 0, 0, 6.283); g.stroke(); }
  }
}
function drawStone(g, S0, r, o) {
  g.fillStyle = o.base; g.fillRect(0, 0, S0, S0);
  if (o.clouds) for (let i = 0; i < 40; i++) { const x = r() * S0, y = r() * S0, rad = 40 + r() * 120, gr = g.createRadialGradient(x, y, 0, x, y, rad); gr.addColorStop(0, hexA(r() > .5 ? '#ffffff' : '#000000', .06)); gr.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = gr; g.fillRect(x - rad, y - rad, rad * 2, rad * 2); }
  for (let i = 0; i < 5200; i++) { g.fillStyle = o.speck[i % o.speck.length]; const s = r() * r() * 3.2 + .4; g.globalAlpha = .35 + r() * .5; g.fillRect(r() * S0, r() * S0, s, s); }
  g.globalAlpha = 1;
}
function drawMarble(g, S0, r, o) {
  drawStone(g, S0, r, { base: o.base, speck: ['#d6d1c9', '#efece6'], clouds: true });
  for (let i = 0; i < 7; i++) {
    let x = r() * S0, y = -20; g.strokeStyle = hexA(o.vein, .25 + r() * .35); g.lineWidth = .6 + r() * 1.8;
    g.beginPath(); g.moveTo(x, y);
    while (y < S0 + 20) { const nx = x + (r() - .45) * 60, ny = y + 20 + r() * 50; g.quadraticCurveTo(x + (r() - .5) * 40, (y + ny) / 2, nx, ny); x = nx; y = ny; }
    g.stroke();
  }
}
function drawParquet(g, S0, r, o) {
  const pw = S0 / 4, ph = S0 / 2;
  for (let c = 0; c < 4; c++) for (let k = -1; k < 2; k++) {
    const y = k * ph + (c % 2 ? ph / 2 : 0);
    const cv = document.createElement('canvas'); cv.width = 128; cv.height = 256;
    const tone = shade(o.base, Math.round((r() - .5) * 26));
    drawWood(cv.getContext('2d'), 256, r, { base: tone, dark: o.dark });
    g.drawImage(cv, c * pw, y, pw, ph);
    g.strokeStyle = 'rgba(60,40,20,.35)'; g.lineWidth = 1.5; g.strokeRect(c * pw, y, pw, ph);
  }
}
function drawPlaster(g, S0, r, o) {
  g.fillStyle = o.base; g.fillRect(0, 0, S0, S0);
  for (let i = 0; i < 9000; i++) { g.fillStyle = r() > .5 ? 'rgba(255,255,255,.18)' : 'rgba(90,70,40,.06)'; const s = r() * 2.4; g.fillRect(r() * S0, r() * S0, s, s); }
}

// канвас текстуры по ключу или null, если у материала текстуры нет
function texCanvas(key, px = 512) {
  const ck = key + '@' + px;
  if (_tx[ck]) return _tx[ck];
  const up = S.tex && S.tex[key], o = TEX_RECIPE[key];
  if (!up && !o) return null;
  const cv = document.createElement('canvas'); cv.width = cv.height = px;
  const g = cv.getContext('2d');
  if (up) {
    const img = new Image();
    img.onload = () => { g.drawImage(img, 0, 0, px, px); cv._ready = true; (cv._wait || []).forEach(f => f()); };
    img.src = up;
  } else {
    const r = rnd([...key].reduce((s, ch) => s * 31 + ch.charCodeAt(0), 7));
    ({ wood: drawWood, stone: drawStone, marble: drawMarble, parquet: drawParquet, plaster: drawPlaster })[o.kind](g, px, r, o);
    cv._ready = true;
  }
  cv._size = (o && o.size) || 700; // сколько миллиметров в одной плитке текстуры
  return _tx[ck] = cv;
}
function texURL(key, px = 256) {
  const ck = key + '#url' + px;
  if (_tx[ck]) return _tx[ck];
  if (S.tex && S.tex[key] && px >= 256) return S.tex[key];
  const cv = texCanvas(key, px);
  return cv ? (_tx[ck] = cv.toDataURL('image/jpeg', .82)) : null;
}
function texReset(key) { Object.keys(_tx).forEach(k => k.startsWith(key) && delete _tx[k]); }

// узор для схемы (SVG): тот же материал, что в 3D
function texPattern(id, key, mm) {
  const u = texURL(key);
  return u ? `<pattern id="${id}" patternUnits="userSpaceOnUse" width="${mm}" height="${mm}"><image href="${u}" width="${mm}" height="${mm}" preserveAspectRatio="none"/></pattern>` : '';
}
// кружок-образец для выбора материала
function swatchStyle(key, hex) { const u = texURL(key, 128); return u ? `background:${hex} url(${u}) center/cover` : `background:${hex}`; }

// загрузка своего фото: уменьшаем и храним у себя
function pickPhoto(key, after) {
  const inp = document.createElement('input'); inp.type = 'file'; inp.accept = 'image/*';
  inp.onchange = () => {
    const f = inp.files[0]; if (!f) return;
    const img = new Image(), url = URL.createObjectURL(f);
    img.onload = () => {
      const px = 512, cv = document.createElement('canvas'); cv.width = cv.height = px;
      const g = cv.getContext('2d'), s = Math.min(img.width, img.height);
      g.drawImage(img, (img.width - s) / 2, (img.height - s) / 2, s, s, 0, 0, px, px);
      S.tex = S.tex || {}; S.tex[key] = cv.toDataURL('image/jpeg', .8);
      texReset(key); if (typeof V3 !== 'undefined') V3.key = '';
      try { save(); toast('Фото загружено'); } catch (e) { delete S.tex[key]; toast('Не хватает места в браузере, фото не сохранилось'); }
      URL.revokeObjectURL(url); after && after();
    };
    img.src = url;
  };
  inp.click();
}
