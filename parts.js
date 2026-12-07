// Детали корпуса, раскрой по листам, обмен файлами с Базисом и цехом распила.
// Конструкция простая и типовая: ЛДСП 16 мм, задняя стенка ХДФ 3 мм в паз/накладная.
// Перед запуском в работу мебельщик проверяет размеры под свою фурнитуру.

const T16 = 16;
const SHEET = { w: 2800, h: 2070, trim: 10, kerf: 4 };
const EDGE_THIN = '0,4', EDGE_THICK = '2';

function partsOf(cfg) {
  const decor = (BODY.find(b => b.id === cfg.body) || BODY[0]);
  const ldsp = `ЛДСП 16 ${decor.n}`, hdf = 'ХДФ 3 мм';
  const grain = !!(TEX_RECIPE['body.' + decor.id] && TEX_RECIPE['body.' + decor.id].kind === 'wood');
  const out = [];
  const add = (mod, n, L, W, q, o = {}) => { if (L > 0 && W > 0 && q > 0) out.push({ mod, n, L: Math.round(L), W: Math.round(W), q, mat: o.mat || ldsp, e: o.e || ['', '', '', ''], grain: o.mat ? false : grain, note: o.note || '' }); };
  const front = [EDGE_THIN, '', '', ''], frontThick = [EDGE_THICK, '', '', ''];
  let mi = 0;
  allPlaced(cfg).forEach(p => {
    if (p.mod.k === 'void') return;
    const k = p.mod.k, mname = `${++mi}. ${p.mod.n} ${p.w}`;
    const h = k === 'hood' ? Math.round(p.h * .55) : p.h, d = p.d, w = p.w, inW = w - 2 * T16;
    const fs = facadesOf(k, w, p.h), drawers = fs.filter(f => f.t === 'drawer').length;
    if (k === 'bench' || k === 'hanger' || k === 'mirrorPanel') {
      if (k === 'bench') { add(mname, 'Боковина', h, d, 2, { e: front }); add(mname, 'Сиденье', w, d, 1, { e: [EDGE_THICK, EDGE_THICK, EDGE_THICK, EDGE_THICK] }); add(mname, 'Полка', inW, d - 20, 1, { e: front }); }
      if (k === 'hanger') { add(mname, 'Панель вешалки', h - 500, w, 1, { e: [EDGE_THICK, EDGE_THICK, EDGE_THICK, EDGE_THICK] }); add(mname, 'Полка верхняя', w, 300, 1, { e: [EDGE_THICK, '', EDGE_THICK, EDGE_THICK] }); add(mname, 'Полка для обуви', w, d - 20, 1, { e: frontThick }); }
      if (k === 'mirrorPanel') add(mname, 'Основа под зеркало', h, w, 1, { e: [EDGE_THICK, EDGE_THICK, EDGE_THICK, EDGE_THICK] });
      return;
    }
    const visible = k === 'open' || k === 'bottle' || k === 'rod';
    add(mname, 'Боковина', h, d, 2, { e: visible ? frontThick : front });
    add(mname, 'Дно', inW, d, 1, { e: front });
    if (p.row === 'low') add(mname, 'Царга', inW, 100, 2, { e: front, note: 'под столешницу' });
    else add(mname, 'Крыша', inW, d, 1, { e: front });
    add(mname, 'Задняя стенка', h - 4, w - 4, 1, { mat: hdf });
    // полки
    let sh = 0;
    if (k === 'open') sh = Math.max(1, Math.floor(h / 360) - 1);
    else if (k === 'bottle') sh = Math.max(2, Math.floor(h / 120) - 1);
    else if (['doors1', 'doors2', 'glass', 'mirror', 'lift', 'dryer'].includes(k)) sh = k === 'dryer' ? 0 : Math.max(1, Math.round(h / 380) - 1);
    else if (k === 'sink' || k === 'dish' || k === 'oven' || k === 'hob') sh = 0;
    else if (k === 'tallShelves') sh = 4;
    else if (k === 'fridge') sh = 1;
    else if (k === 'ovenTall') sh = 3;
    else if (k === 'rod') sh = 1;
    else if (k === 'doorsDrawers') sh = 3;
    else if (k === 'shoe') sh = 2;
    else if (k === 'flaps') sh = 1;
    else if (k === 'corner' || k === 'cornerR') sh = 1;
    if (sh) add(mname, k === 'fridge' || k === 'ovenTall' ? 'Полка-перегородка' : 'Полка', inW - 2, d - 20, sh, { e: front });
    if (k === 'flaps' && w > 1200) add(mname, 'Стойка средняя', h - 2 * T16, d - 20, 1, { e: front });
    // ящики: коробка под стандартные направляющие
    if (drawers) {
      fs.filter(f => f.t === 'drawer').forEach(f => {
        const bh = Math.max(80, Math.round(f.h - 60)), bd = Math.min(500, Math.floor((d - 40) / 50) * 50);
        add(mname, 'Ящик: боковина', bd, bh, 2, { e: [EDGE_THIN, '', '', ''] });
        add(mname, 'Ящик: перед и зад', inW - 26 - 2 * T16, bh, 2, { e: [EDGE_THIN, '', '', ''] });
        add(mname, 'Ящик: дно', bd - 4, inW - 26 - 2, 1, { mat: hdf });
      });
    }
    if (cfg.antresol && p.row === 'main') {
      add(mname, 'Антресоль: боковина', ANT_H, d, 2, { e: front });
      add(mname, 'Антресоль: дно и крыша', inW, d, 2, { e: front });
      add(mname, 'Антресоль: задняя стенка', ANT_H - 4, w - 4, 1, { mat: hdf });
    }
  });
  return out;
}
// фасады отдельно: их делает цех фасадов
function facadeList(cfg) { return estimate(cfg).facades.map(f => ({ ...f, mat: `МДФ ${M(cfg.model).name}, ${f.color || cfg.color} ${C(f.color || cfg.color).n.toLowerCase()}` })); }

// ---------- раскрой: MaxRects, лучший короткий край ----------
function nest(parts, sheet = SHEET) {
  const W = sheet.w - 2 * sheet.trim, H = sheet.h - 2 * sheet.trim, K = sheet.kerf;
  const items = [];
  parts.forEach((p, idx) => { for (let i = 0; i < p.q; i++) items.push({ ...p, idx }); });
  items.sort((a, b) => Math.max(b.L, b.W) - Math.max(a.L, a.W) || b.L * b.W - a.L * a.W);
  const sheets = [], bad = [];
  const newSheet = () => { const s = { free: [{ x: 0, y: 0, w: W, h: H }], placed: [] }; sheets.push(s); return s; };
  const fit = (s, w, h) => {
    let best = null;
    s.free.forEach(f => {
      if (w <= f.w && h <= f.h) { const sc = Math.min(f.w - w, f.h - h); if (!best || sc < best.sc) best = { x: f.x, y: f.y, sc }; }
    });
    return best;
  };
  const place = (s, r) => {
    const nf = [];
    s.free.forEach(f => {
      if (r.x >= f.x + f.w || r.x + r.w <= f.x || r.y >= f.y + f.h || r.y + r.h <= f.y) { nf.push(f); return; }
      if (r.x > f.x) nf.push({ x: f.x, y: f.y, w: r.x - f.x, h: f.h });
      if (r.x + r.w < f.x + f.w) nf.push({ x: r.x + r.w, y: f.y, w: f.x + f.w - r.x - r.w, h: f.h });
      if (r.y > f.y) nf.push({ x: f.x, y: f.y, w: f.w, h: r.y - f.y });
      if (r.y + r.h < f.y + f.h) nf.push({ x: f.x, y: r.y + r.h, w: f.w, h: f.y + f.h - r.y - r.h });
    });
    s.free = nf.filter((a, i) => !nf.some((b, j) => j !== i && a.x >= b.x && a.y >= b.y && a.x + a.w <= b.x + b.w && a.y + a.h <= b.y + b.h && (j < i || a.x !== b.x || a.y !== b.y || a.w !== b.w || a.h !== b.h)));
  };
  items.forEach(it => {
    // длина детали идёт вдоль длины листа (по волокну)
    const opts = [[it.L, it.W, false]]; if (!it.grain) opts.push([it.W, it.L, true]);
    if (!opts.some(([w, h]) => w <= W && h <= H)) { bad.push(it); return; }
    for (const s of sheets.concat([null])) {
      const ss = s || newSheet();
      let best = null;
      opts.forEach(([w, h, rot]) => { const f = fit(ss, w + K, h + K) || (w <= W && h <= H && fit(ss, w, h)); if (f && (!best || f.sc < best.sc)) best = { ...f, w, h, rot }; });
      if (best) { ss.placed.push({ ...it, x: best.x, y: best.y, w: best.w, h: best.h, rot: best.rot }); place(ss, { x: best.x, y: best.y, w: best.w + K, h: best.h + K }); return; }
    }
  });
  sheets.forEach(s => { s.used = s.placed.reduce((a, p) => a + p.w * p.h, 0) / (W * H); });
  return { sheets, bad, W, H };
}
function nestByMaterial(parts) {
  const mats = [...new Set(parts.map(p => p.mat))];
  return mats.map(m => ({ mat: m, ...nest(parts.filter(p => p.mat === m)) }));
}
function edgeMeters(parts) {
  const r = {}; parts.forEach(p => p.e.forEach((e, i) => { if (e) r[e] = (r[e] || 0) + (i < 2 ? p.L : p.W) * p.q / 1000; }));
  return r;
}

// ---------- картинка листа ----------
const PCOL = ['#e8d9c0', '#d9e4dc', '#e4dbe8', '#f0e1cf', '#dbe2ec', '#ece6d3', '#dfe9e2', '#efdcdc'];
function sheetSVG(s, W, H, opt = {}) {
  const t = SHEET.trim;
  let g = `<rect x="0" y="0" width="${SHEET.w}" height="${SHEET.h}" fill="#f6f1e8" stroke="#a89a86" stroke-width="6"/>`;
  g += `<rect x="${t}" y="${t}" width="${W}" height="${H}" fill="#fdfaf5" stroke="#d8cdbd" stroke-width="3" stroke-dasharray="20 14"/>`;
  s.placed.forEach(p => {
    const x = p.x + t, y = p.y + t, fs = Math.max(26, Math.min(70, Math.min(p.w, p.h) / 4));
    g += `<rect x="${x}" y="${y}" width="${p.w}" height="${p.h}" fill="${PCOL[p.idx % PCOL.length]}" stroke="#6f6355" stroke-width="3"/>`;
    if (Math.min(p.w, p.h) > 90) {
      g += `<text x="${x + p.w / 2}" y="${y + p.h / 2 - fs * .15}" font-size="${fs}" text-anchor="middle" fill="#3d342b">${esc(p.n.replace(/^Ящик: /, 'Ящ. '))}</text>`;
      g += `<text x="${x + p.w / 2}" y="${y + p.h / 2 + fs}" font-size="${fs * .85}" text-anchor="middle" fill="#6f6355">${p.L}×${p.W}${p.rot ? ' ↻' : ''}</text>`;
    }
  });
  return `<svg viewBox="-10 -10 ${SHEET.w + 20} ${SHEET.h + 20}" xmlns="http://www.w3.org/2000/svg" font-family="Golos Text, sans-serif" ${opt.attr || ''}>${g}</svg>`;
}

// ---------- страница «Детали и раскрой» ----------
let PARTS_TAB = 'list';
function partsSource(id) {
  if (id) { const p = PR(id); if (!p) return null; return { title: p.name, cfg: p.cfg || null, parts: p.parts || (p.cfg ? partsOf(p.cfg) : []), pid: id, imported: !!p.parts }; }
  if (!CFG || !CFG.rows) return null;
  return { title: CFG.name || PRODUCTS[CFG.kind].n, cfg: CFG, parts: partsOf(CFG) };
}
function vParts(id) {
  const v = $('#view'), src = partsSource(id);
  bar('Детали и раскрой', id ? (S.role === 'pro' ? 'order/' + id : 'project/' + id) : 'build');
  if (!src || !src.parts.length) { v.innerHTML = '<div class="empty"><b>Деталей пока нет</b>Соберите мебель в конструкторе или загрузите ведомость из Базиса.</div>'; return; }
  const parts = src.parts, nests = nestByMaterial(parts), em = edgeMeters(parts);
  const totalQ = parts.reduce((a, p) => a + p.q, 0), area = parts.reduce((a, p) => a + p.L * p.W * p.q, 0) / 1e6;
  const fl = src.cfg ? facadeList(src.cfg) : [];
  const tabsHtml = `<div class="seg wide" style="margin:2px 0 14px">${[['list', 'Детали'], ['cut', 'Раскрой'], ['files', 'Базис и файлы']].map(([k, n]) => `<button class="${PARTS_TAB === k ? 'on' : ''}" onclick="PARTS_TAB='${k}';route()">${n}</button>`).join('')}</div>`;
  const summary = `<div class="kpis">
    <div><b>${totalQ}</b><span>деталей</span></div>
    ${nests.map(n => `<div><b>${n.sheets.length}</b><span>${n.mat.startsWith('ХДФ') ? 'лист ХДФ' : 'лист ЛДСП'}${n.sheets.length ? ' · ' + Math.round(n.sheets.reduce((a, s) => a + s.used, 0) / n.sheets.length * 100) + '%' : ''}</span></div>`).join('')}
    <div><b>${Object.entries(em).map(([k, m]) => Math.ceil(m * 1.1)).join(' / ') || 0} м</b><span>кромка ${Object.keys(em).join(' / ') || ''} мм</span></div>
  </div>`;
  let body = '';
  if (PARTS_TAB === 'list') {
    const mods = [...new Set(parts.map(p => p.mod))];
    body = `${S.role === 'pro' ? `<button class="btn sm soft" style="margin:0 0 12px" onclick="labelsSheet(${id ? `'${id}'` : 'null'})">${I.qr} QR-бирки на детали</button>` : ''}
    ${src.imported ? '<div class="note" style="margin-bottom:10px">Детали загружены из файла. Проверьте, что размеры прочитались правильно.</div>' : '<p class="hint" style="margin:0 2px 10px">Типовая сборка: ЛДСП 16 мм, задняя стенка ХДФ, ящики под стандартные направляющие. Размеры под свою фурнитуру проверьте перед распилом.</p>'}
    ${mods.map(m => `<div class="sec" style="margin-top:12px"><h2 style="font-size:15px">${esc(m)}</h2></div><div class="card ptab"><table><tr><th>Деталь</th><th>Длина × ширина</th><th>Шт</th><th>Кромка</th></tr>${parts.filter(p => p.mod === m).map(p => `<tr><td>${esc(p.n)}<div class="hint">${esc(p.mat)}${p.note ? ' · ' + esc(p.note) : ''}</div></td><td>${p.L} × ${p.W}</td><td>${p.q}</td><td class="hint">${edgeText(p.e)}</td></tr>`).join('')}</table></div>`).join('')}
    ${fl.length ? `<div class="sec"><h2>Фасады — в цех «Яна»</h2></div><div class="card ptab"><table><tr><th>Высота × ширина</th><th>Шт</th><th>Материал</th></tr>${fl.map(f => `<tr><td>${f.h} × ${f.w}</td><td>${f.q}</td><td class="hint">${esc(f.mat)}</td></tr>`).join('')}</table></div>` : ''}`;
  } else if (PARTS_TAB === 'cut') {
    body = `<p class="hint" style="margin:0 2px 10px">Лист ${SHEET.w} × ${SHEET.h} мм, отступ от края ${SHEET.trim} мм, пропил ${SHEET.kerf} мм. Детали с рисунком дерева не поворачиваем, чтобы волокно шло вдоль. ↻ — деталь повёрнута.</p>
    ${nests.map(n => `<div class="sec"><h2>${esc(n.mat)}</h2><span class="hint">${n.sheets.length} л.</span></div>
      ${n.bad.length ? `<div class="note">Не помещаются на лист: ${n.bad.map(b => esc(b.n) + ' ' + b.L + '×' + b.W).join(', ')}</div>` : ''}
      ${n.sheets.map((s, i) => `<div class="card sheetcard"><div class="row hint" style="margin-bottom:6px"><b style="color:var(--text)">Лист ${i + 1}</b><span class="sp"></span>${s.placed.length} дет. · занято ${Math.round(s.used * 100)}%</div>${sheetSVG(s, n.W, n.H)}</div>`).join('')}`).join('')}
    <button class="btn block" style="margin-top:12px" onclick="printCut(${id ? `'${id}'` : ''})">Распечатать карты раскроя</button>`;
  } else {
    body = `<div class="card">
      <b>Отправить в Базис или в цех распила</b>
      <p class="hint" style="margin:4px 0 10px">Список деталей с размерами, кромкой и материалом. Такой файл принимают сервисы распила, его можно загрузить в Базис-Раскрой, Cutting или Астра Раскрой через импорт таблицы.</p>
      <div class="row" style="flex-wrap:wrap;gap:8px"><button class="btn main" onclick="exportParts(${id ? `'${id}'` : ''},'xlsx')">Скачать Excel</button><button class="btn" onclick="exportParts(${id ? `'${id}'` : ''},'csv')">Скачать CSV</button></div>
    </div>
    ${S.role === 'pro' ? `<div class="card" style="margin-top:12px">
      <b>Бирки с QR для цеха</b>
      <p class="hint" style="margin:4px 0 10px">На каждую деталь — бирка: заказ, модуль, размер, материал и кромка. Наклейте — и в цеху не перепутают детали.</p>
      <button class="btn" onclick="labelsSheet(${id ? `'${id}'` : 'null'})">${I.qr} Напечатать бирки</button>
    </div>` : ''}
    <div class="card" style="margin-top:12px">
      <b>Загрузить ведомость из Базиса</b>
      <p class="hint" style="margin:4px 0 10px">В Базис-Мебельщике выгрузите ведомость деталей в Excel или CSV и загрузите сюда. Мы найдём колонки с названием, длиной, шириной, количеством, материалом и кромкой, построим раскрой и заведём заказ.</p>
      <button class="btn" onclick="importParts()">Выбрать файл</button>
    </div>
    <p class="hint" style="margin:12px 2px">Свой формат Базиса (.b3d) закрытый, его читает только сам Базис. Поэтому обмениваемся таблицами: это работает с любой версией.</p>`;
  }
  v.innerHTML = `<div class="ptitle"><b>${esc(src.title)}</b></div>${summary}${tabsHtml}${body}`;
}
function edgeText(e) {
  const n = ['Д1', 'Д2', 'Ш1', 'Ш2'], s = e.map((x, i) => x ? `${n[i]} ${x}` : '').filter(Boolean);
  return s.length ? s.join(', ') : '—';
}

// ---------- файлы ----------
const PART_HEAD = ['№', 'Модуль', 'Деталь', 'Материал', 'Длина, мм', 'Ширина, мм', 'Кол-во', 'Кромка Д1', 'Кромка Д2', 'Кромка Ш1', 'Кромка Ш2', 'Текстура вдоль длины', 'Примечание'];
const partRow = (p, i) => [i + 1, p.mod, p.n, p.mat, p.L, p.W, p.q, ...p.e, p.grain ? 'да' : 'нет', p.note];
async function exportParts(id, fmt) {
  const src = partsSource(id); if (!src) return;
  const name = `Детали — ${src.title}`.replace(/[\\/:*?"<>|]/g, '');
  if (fmt === 'csv') {
    const q = v => { const s = String(v ?? ''); return /[;"\n]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s; };
    const txt = '﻿' + [PART_HEAD, ...src.parts.map(partRow)].map(r => r.map(q).join(';')).join('\r\n');
    const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([txt], { type: 'text/csv;charset=utf-8' })); a.download = name + '.csv'; a.click();
    return;
  }
  let X; try { X = await loadXLSX(); } catch (e) { toast('Нужен интернет для Excel. Скачайте CSV'); return; }
  const wb = X.utils.book_new();
  const ws = X.utils.aoa_to_sheet([PART_HEAD, ...src.parts.map(partRow)]);
  ws['!cols'] = [4, 24, 22, 22, 10, 10, 7, 9, 9, 9, 9, 10, 18].map(w => ({ wch: w }));
  X.utils.book_append_sheet(wb, ws, 'Детали');
  const nests = nestByMaterial(src.parts), em = edgeMeters(src.parts);
  X.utils.book_append_sheet(wb, X.utils.aoa_to_sheet([['Материал', 'Листов', 'Заполнение, %'], ...nests.map(n => [n.mat, n.sheets.length, Math.round(n.sheets.reduce((a, s) => a + s.used, 0) / Math.max(1, n.sheets.length) * 100)]), [], ['Кромка, мм', 'Метров (+10%)'], ...Object.entries(em).map(([k, m]) => [k, Math.ceil(m * 1.1)])]), 'Итого');
  if (src.cfg) X.utils.book_append_sheet(wb, X.utils.aoa_to_sheet([['Высота, мм', 'Ширина, мм', 'Кол-во', 'Материал'], ...facadeList(src.cfg).map(f => [f.h, f.w, f.q, f.mat])]), 'Фасады');
  X.writeFile(wb, name + '.xlsx');
}

function importParts() {
  const inp = document.createElement('input'); inp.type = 'file'; inp.accept = '.xlsx,.xls,.csv,.txt';
  inp.onchange = async () => {
    const f = inp.files[0]; if (!f) return;
    let rows;
    try {
      if (/\.(csv|txt)$/i.test(f.name)) {
        let txt = await f.text(); if (/�/.test(txt)) txt = new TextDecoder('windows-1251').decode(await f.arrayBuffer());
        const sep = (txt.split('\n')[0].match(/;/g) || []).length >= (txt.split('\n')[0].match(/\t/g) || []).length ? ';' : '\t';
        rows = txt.split(/\r?\n/).map(l => l.split(sep).map(c => c.replace(/^"|"$/g, '').trim()));
      } else {
        const X = await loadXLSX(), wb = X.read(await f.arrayBuffer());
        rows = X.utils.sheet_to_json(wb.Sheets[wb.SheetNames[0]], { header: 1, raw: true, defval: '' });
      }
    } catch (e) { toast('Не получилось прочитать файл'); return; }
    const parts = parsePartRows(rows);
    if (!parts.length) { toast('Не нашли колонки «Длина», «Ширина» и «Количество»'); return; }
    const p = { id: 'p' + Date.now(), kind: 'parts', name: f.name.replace(/\.[^.]+$/, ''), parts, items: [], model: 'flat', color: 'RAL 9016', cover: 'mat', created: Date.now(), owner: S.role === 'pro' ? 'other' : 'me', producer: S.role === 'pro' ? 'yana' : null, stage: S.role === 'pro' ? 0 : -1, order: S.role === 'pro' ? 'Ф-' + (++S.seq) : undefined, client: 'Из Базиса' };
    S.projects.unshift(p); save();
    PARTS_TAB = 'cut'; location.hash = 'parts/' + p.id;
    toast(`Загружено деталей: ${parts.reduce((a, x) => a + x.q, 0)}`);
  };
  inp.click();
}
function parsePartRows(rows) {
  const find = (r, re) => r.findIndex(c => re.test(String(c).toLowerCase()));
  const hi = rows.findIndex(r => find(r, /длин/) >= 0 && find(r, /шир/) >= 0);
  if (hi < 0) return [];
  const h = rows[hi];
  const ci = { n: find(h, /наимен|назв|детал/), L: find(h, /длин/), W: find(h, /шир/), q: find(h, /кол/), m: find(h, /матер/), mod: find(h, /модул|изделие|узел/), note: find(h, /прим/) };
  const edgeCols = h.map((c, i) => /кром/.test(String(c).toLowerCase()) ? i : -1).filter(i => i >= 0);
  const num = v => typeof v === 'number' ? v : parseFloat(String(v).replace(/\s/g, '').replace(',', '.'));
  const out = [];
  rows.slice(hi + 1).forEach(r => {
    const L = num(r[ci.L]), W = num(r[ci.W]); if (!(L > 0 && W > 0)) return;
    const e = ['', '', '', '']; edgeCols.slice(0, 4).forEach((c, i) => { const v = String(r[c] || '').trim(); if (v && v !== '0' && v !== '-' && v !== 'нет') e[i] = v; });
    out.push({ mod: String(ci.mod >= 0 && r[ci.mod] || 'Из файла'), n: String(ci.n >= 0 && r[ci.n] || 'Деталь'), L: Math.round(L), W: Math.round(W), q: Math.max(1, Math.round(num(ci.q >= 0 ? r[ci.q] : 1) || 1)), mat: String(ci.m >= 0 && r[ci.m] || 'ЛДСП 16'), e, grain: false, note: String(ci.note >= 0 && r[ci.note] || '') });
  });
  return out;
}
function printCut(id) {
  const src = partsSource(id); if (!src) return;
  const nests = nestByMaterial(src.parts), w = window.open('', '_blank');
  if (!w) { toast('Разрешите всплывающие окна'); return; }
  w.document.write(`<!DOCTYPE html><html lang="ru"><head><meta charset="utf-8"><title>Раскрой · ${esc(src.title)}</title><style>body{font:13px Arial,sans-serif;margin:20px;color:#2b241e}h1{font-size:18px}.pg{page-break-after:always;margin-bottom:24px}svg{width:100%;height:auto}.m{color:#7d7064}</style></head><body>
  ${nests.map(n => n.sheets.map((s, i) => `<div class="pg"><h1>${esc(src.title)} — ${esc(n.mat)}, лист ${i + 1} из ${n.sheets.length}</h1><p class="m">${SHEET.w}×${SHEET.h} мм · пропил ${SHEET.kerf} · отступ ${SHEET.trim} · ${plural(s.placed.length, 'деталь', 'детали', 'деталей')} · занято ${Math.round(s.used * 100)}%</p>${sheetSVG(s, n.W, n.H)}</div>`).join('')).join('')}
  <script>setTimeout(()=>print(),400)<\/script></body></html>`);
  w.document.close();
}
