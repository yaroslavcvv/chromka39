// Экран конструктора мебели.
let CFG = null, SEL = null, VIEW = 'front', LIBROW = null, HIST = [], FUT = [], FULL = false, AUTO = 0, REPLACE = false;
const KEEP = {};
const KINDS = [['kitchen', 'Кухня'], ['wardrobe', 'Шкаф'], ['hall', 'Прихожая'], ['bath', 'Ванная'], ['living', 'Гостиная'], ['facades', 'Только фасады']];
const r50 = v => Math.round(v / 50) * 50;
const clampW = (mod, w) => Math.max(mod.min, Math.min(mod.max, r50(w)));

function newSet(kind, empty) {
  const P = PRODUCTS[kind], rows = {};
  P.rows.forEach(r => rows[r.id] = []);
  const cfg = { kind, wall: P.wall, rows, model: 'bav', color: 'RAL 9016', cover: 'mat', body: 'white', top: P.top ? (kind === 'bath' ? 'acryl' : 'ldsp') : null, handle: 'bar', antresol: false };
  if (!empty) autoFill(cfg, 0);
  return cfg;
}

// «Собрать автоматически»: каждый раз новый вариант
function split(total, minW, maxW, target) {
  if (total < minW) return [];
  const n = Math.max(1, Math.ceil(total / target));
  const base = r50(total / n), out = [];
  for (let i = 0; i < n - 1; i++) out.push(Math.max(minW, Math.min(maxW, base)));
  const last = total - out.reduce((s, x) => s + x, 0);
  if (last >= minW) out.push(Math.min(maxW, last)); else if (out.length) out[out.length - 1] += last;
  return out;
}
function autoFill(cfg, v) {
  const L = cfg.wall, add = (row, m, w) => cfg.rows[row].push({ m, w: clampW(getMod(cfg.kind, row, m), w) });
  Object.keys(cfg.rows).forEach(k => cfg.rows[k] = []);
  if (cfg.kind === 'kitchen') {
    if (L >= 2700) add('tall', 'fridge', 600);
    if (L >= 3800 && v % 2 === 0) add('tall', 'ovenT', 600);
    let free = L - sumRow(cfg, 'tall');
    const seq = [];
    const sinkW = free >= 2600 ? 800 : 600;
    seq.push(['sink', sinkW]); free -= sinkW;
    if (free >= 1800) { seq.push(['dish', v % 3 === 1 ? 450 : 600]); free -= seq.at(-1)[1]; }
    const mid = []; let hobPut = false;
    if (free >= 600) { hobPut = true; free -= 600; }
    split(free, 300, 900, v % 2 ? 600 : 800).forEach((w, i) => mid.push([w >= 600 && (i + v) % 2 === 0 ? (w >= 600 ? 'd2' : 'd1') : 'dr3', w]));
    if (hobPut) mid.splice(Math.min(1, mid.length), 0, ['hob', 600]);
    const all = v % 2 ? mid.concat(seq.reverse()) : seq.concat(mid);
    all.forEach(([m, w]) => { if (m === 'd2' && w < 600) m = 'd1'; add('low', m, w); });
    cfg.rows.low.forEach(it => {
      const w = it.w, m = it.m === 'sink' && w >= 600 ? 'dryer' : it.m === 'hob' ? 'hood' : v % 3 === 2 && w >= 400 ? 'lift' : w >= 600 ? 'u2' : 'u1';
      add('up', m, w);
    });
    if (v % 4 === 3 && cfg.rows.up.length > 2) cfg.rows.up[0].m = 'glass';
  } else if (cfg.kind === 'wardrobe') {
    const ws = split(L, 400, 1000, v % 2 ? 800 : 950);
    const big = ['wdr', 'w2', 'wo', 'w2'], small = ['w1', 'wm', 'wsh'];
    ws.forEach((w, i) => { const m = w >= 700 ? big[(i + v) % big.length] : small[(i + v) % small.length]; add('main', m, w); });
    cfg.antresol = v % 2 === 1;
  } else if (cfg.kind === 'hall') {
    let free = L;
    if (L >= 1700) { const w = clampW(getMod('hall', 'main', 'h2'), L * .42); add('main', 'h2', w); free -= w; }
    if (free >= 1400) { add('main', 'hang', 800); free -= 800; }
    else if (free >= 600 && v % 2) { add('main', 'hang', Math.min(free, 1200)); free = 0; }
    if (free >= 600) { add('main', v % 2 ? 'bench' : 'shoe', Math.min(free, v % 2 ? 1200 : 1000)); free -= Math.min(free, v % 2 ? 1200 : 1000); }
    if (free >= 400) add('main', 'hm', Math.min(free, 800));
  } else if (cfg.kind === 'bath') {
    let free = L;
    if (L >= 1100) { add('tall', 'bt', 350); free -= 350; }
    const sw = Math.min(free, v % 2 ? 600 : 800); add('low', 'bs', sw); free -= sw;
    if (free >= 400) add('low', 'bd', Math.min(free, 800));
    add('up', 'bm', sw);
  } else if (cfg.kind === 'living') {
    let free = L;
    const tall = L >= 2600 ? (v % 2 ? 'vit' : 'sh') : null;
    if (tall) { add('tall', tall, 600); free -= 600; }
    const tv = Math.min(2400, free >= 1200 ? r50(free * (free > 2000 ? .8 : 1)) : 0);
    if (tv >= 1200) { add('low', 'tv', tv); free -= tv; }
    if (free >= 400) add('low', 'tvd', Math.min(free, 800));
    if (cfg.rows.low[0]) add('up', v % 2 ? 'lo' : 'lu', Math.min(1200, cfg.rows.low[0].w));
  }
}

// ---------- история ----------
function snap() { HIST.push(JSON.stringify(CFG)); if (HIST.length > 60) HIST.shift(); FUT = []; }
function undo() { if (!HIST.length) return; FUT.push(JSON.stringify(CFG)); CFG = JSON.parse(HIST.pop()); SEL = null; route(); }
function redo() { if (!FUT.length) return; HIST.push(JSON.stringify(CFG)); CFG = JSON.parse(FUT.pop()); SEL = null; route(); }

// ---------- действия ----------
function setKind(k) {
  if (CFG) KEEP[CFG.kind] = CFG;
  CFG = k === 'facades' ? { kind: 'facades' } : (KEEP[k] || newSet(k));
  SEL = null; HIST = []; FUT = []; REPLACE = false; LIBROW = null; route();
}
function autoBuild() { snap(); AUTO++; autoFill(CFG, AUTO); SEL = null; route(); toast('Вариант ' + (AUTO + 1) + '. Нажмите ещё раз — будет другой'); }
function clearAll() { snap(); Object.keys(CFG.rows).forEach(k => CFG.rows[k] = []); SEL = null; route(); }
function pickMod(row, i) { SEL = SEL && SEL.row === row && SEL.i === i ? null : { row, i }; REPLACE = false; if (SEL) LIBROW = row; route(); if (SEL) setTimeout(() => { const r = $('.bld-r'); if (WIDE() && r) r.scrollTo({ top: 0, behavior: 'smooth' }); else $('#modcard')?.scrollIntoView({ block: 'start', behavior: 'smooth' }); }, 30); }
function freeFor(row) {
  const o = offOf(CFG);
  if (row === 'up') return sumRow(CFG, 'low') - sumRow(CFG, 'up') + (o.L.low - o.L.up) + (o.R.low - o.R.up);
  return CFG.wall - usedW(CFG);
}
function addMod(row, id) {
  const mod = getMod(CFG.kind, row, id);
  if (REPLACE && SEL) {
    snap(); const it = CFG.rows[SEL.row][SEL.i]; it.m = id; it.w = clampW(mod, it.w);
    REPLACE = false; route(); toast('Заменено: ' + mod.n); return;
  }
  snap();
  let w = mod.dw; const free = freeFor(row);
  if (free < w && free >= mod.min) w = r50(free) > free ? r50(free) - 50 : r50(free);
  w = clampW(mod, w);
  const at = SEL && SEL.row === row ? SEL.i + 1 : CFG.rows[row].length;
  CFG.rows[row].splice(at, 0, { m: id, w });
  SEL = { row, i: at };
  route();
  if (free < mod.min) toast(row === 'up' ? 'Верх стал длиннее низа — проверьте' : 'Не хватает места на стене: увеличьте длину стены или уберите модуль');
  else if (w < mod.dw) toast(`Встал шириной ${w} мм — шире на стене места нет`);
}
function setW(v) {
  if (!SEL) return; const it = CFG.rows[SEL.row][SEL.i], mod = getMod(CFG.kind, SEL.row, it.m);
  const w = clampW(mod, +v || it.w); if (w === it.w) { route(); return; }
  snap(); it.w = w; route();
}
function moveMod(d) {
  if (!SEL) return; const a = CFG.rows[SEL.row], j = SEL.i + d; if (j < 0 || j >= a.length) return;
  snap(); [a[SEL.i], a[j]] = [a[j], a[SEL.i]]; SEL.i = j; route();
}
function dupMod() { if (!SEL) return; snap(); const a = CFG.rows[SEL.row]; a.splice(SEL.i + 1, 0, { ...a[SEL.i] }); SEL.i++; route(); }
function delMod() { if (!SEL) return; snap(); CFG.rows[SEL.row].splice(SEL.i, 1); SEL = null; route(); }
function setModColor(c) { if (!SEL) return; snap(); const it = CFG.rows[SEL.row][SEL.i]; if (c && c !== CFG.color) it.color = c; else delete it.color; route(); }
function setRowColor() { if (!SEL) return; snap(); const c = CFG.rows[SEL.row][SEL.i].color; CFG.rows[SEL.row].forEach(it => { if (c) it.color = c; else delete it.color; }); route(); toast(c ? 'Весь ряд в цвете ' + C(c).n : 'Ряд вернулся к общему цвету'); }
function setMat(k, v) { snap(); CFG[k] = v; route(); }
function setWall(v) { const n = Math.max(600, Math.min(9000, parseInt(String(v).replace(/\D/g, '')) || CFG.wall)); if (n === CFG.wall) return; snap(); CFG.wall = n; route(); }

// ---------- черновик ----------
// Телефон может перезагрузить вкладку, пока человек в другом приложении. Чтобы собранная кухня
// не пропала, после каждого изменения кладём её в браузер и достаём при следующем открытии.
const DRAFT_KEY = 'fasady.draft';
function loadDraft() {
  try { const c = JSON.parse(localStorage.getItem(DRAFT_KEY) || 'null'); return c && PRODUCTS[c.kind] && c.rows && typeof c.wall === 'number' ? c : null; } catch (e) { return null; }
}
function saveDraft() { try { if (CFG && CFG.kind && CFG.kind !== 'facades') localStorage.setItem(DRAFT_KEY, JSON.stringify(CFG)); } catch (e) { } }
document.addEventListener('visibilitychange', () => { if (document.hidden) saveDraft(); });

// ---------- экран ----------
const _oldBuild = vBuild;
vBuild = function (v) {
  if (D && D.cfg) { CFG = JSON.parse(JSON.stringify(D.cfg)); CFG.id = D.id; CFG.name = D.name; D = null; SEL = null; HIST = []; FUT = []; }
  else if (D && D.id && !D.cfg) CFG = { kind: 'facades' };
  if (!CFG) CFG = loadDraft() || newSet('kitchen');
  const chips = `<div class="chips kinds" style="margin-bottom:10px">${KINDS.map(([k, n]) => `<button class="chip ${CFG.kind === k ? 'on' : ''}" onclick="setKind('${k}')">${n}</button>`).join('')}</div>`;
  document.body.dataset.page = CFG.kind === 'facades' ? 'buildf' : 'build';
  if (CFG.kind === 'facades') { _oldBuild(v); v.insertAdjacentHTML('afterbegin', chips); return; }

  const P = PRODUCTS[CFG.kind];
  if (CFG.kind === 'kitchen' && CFG.shape) Object.assign(CFG, wallOff(CFG.shape, CFG.aw || 'A'));
  const RW = CFG.aw === 'I' ? P.rows.filter(r => r.id === 'low') : P.rows;
  if (!LIBROW || !CFG.rows[LIBROW] || !RW.find(r => r.id === LIBROW)) LIBROW = RW[0].id;
  if (SEL && !(CFG.rows[SEL.row] || [])[SEL.i]) SEL = null;
  const est = estimate(CFG), used = usedW(CFG), free = CFG.wall - used;
  bar(`<button class="iconbtn" title="Начать с нуля" onclick="if(confirm('Убрать все модули и начать с нуля?'))clearAll()"><svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M5 7h14M10 7V5h4v2M7 7l1 13h8l1-13"/></svg></button>`);

  const svg = VIEW === '3d' ? '<div id="v3d" class="v3d"><div class="empty" style="padding:60px 10px">Загружаем 3D…</div></div>' : VIEW === 'plan' ? renderPlan(CFG, { sel: SEL }) : renderFront(CFG, VIEW === 'draw' ? 'draw' : 'front', { sel: SEL, click: true });
  const upOver = !isMain(CFG) && freeFor('up') < 0;
  const ws = wallsOf(CFG), aw = CFG.aw || 'A';
  const shapeRow = CFG.kind === 'kitchen' ? `<div class="chips shapes">${Object.keys(SHAPES).map(k => `<button class="chip ${(CFG.shape || 'line') === k ? 'on' : ''}" onclick="setShape('${k}')">${shapeIcon(k)} ${SHAPE_N[k]}</button>`).join('')}</div>` : '';
  const wallTabs = ws.length > 1 ? `<div class="seg wide walls" style="margin-bottom:8px">${ws.map(w => `<button class="${w.id === aw ? 'on' : ''}" onclick="switchWall('${w.id}')">${WALL_N[w.id]}<small>${w.c.wall}</small></button>`).join('')}</div>` : '';
  const tools = `<div class="chips tools">
    <button class="chip" onclick="templatesSheet()">Готовые проекты</button>
    <button class="chip" onclick="quiz(0)">Подобрать за 30 сек</button>
    <button class="chip" onclick="saveVariant()">+ Запомнить вариант</button>
    ${(S.vars || []).length ? `<button class="chip" onclick="compareSheet()">Сравнить · ${S.vars.length + 1}</button>` : ''}
  </div>`;
  let card = '';
  if (SEL) {
    const it = CFG.rows[SEL.row][SEL.i], mod = getMod(CFG.kind, SEL.row, it.m), p = placed(CFG).find(x => x.row === SEL.row && x.i === SEL.i), mc = modCost(CFG, p);
    const opts = []; for (let w = mod.min; w <= mod.max; w += (mod.max - mod.min > 600 ? 100 : 50)) opts.push(w);
    if (!opts.includes(mod.max)) opts.push(mod.max);
    card = `<div class="card modcard" id="modcard">
      <div class="row"><div class="sp"><b style="font-size:17px">${mod.n}</b><div class="hint">${P.rows.find(r => r.id === SEL.row).n} · ${it.w} × ${p.h} × ${p.d} мм</div></div><button class="x" onclick="SEL=null;route()" aria-label="Закрыть">×</button></div>
      <label class="f">Ширина, мм</label>
      <div class="chips">${opts.map(w => `<button class="chip ${w === it.w ? 'on' : ''}" onclick="setW(${w})">${w}</button>`).join('')}</div>
      <div class="row" style="margin-top:8px"><input class="in" style="max-width:130px" inputmode="numeric" value="${it.w}" onchange="setW(this.value)"><span class="hint">от ${mod.min} до ${mod.max}</span></div>
      <div class="acts">
        <button class="btn sm" onclick="moveMod(-1)" ${SEL.i === 0 ? 'disabled' : ''}>← Левее</button>
        <button class="btn sm" onclick="moveMod(1)" ${SEL.i === CFG.rows[SEL.row].length - 1 ? 'disabled' : ''}>Правее →</button>
        <button class="btn sm" onclick="dupMod()">Копия</button>
        <button class="btn sm ${REPLACE ? 'dark' : ''}" onclick="REPLACE=!REPLACE;route()">Заменить</button>
        <button class="btn sm" style="color:var(--bad)" onclick="delMod()">Удалить</button>
      </div>
      ${mc.n ? `<label class="f">Цвет фасадов этого модуля</label>
      <div class="swatches sm">
        <button class="sw same ${!it.color ? 'on' : ''}" title="Как у всей кухни" style="background:${C(CFG.color).hex}" onclick="setModColor(null)"><span>как у всех</span></button>
        ${COLORS.map(c => `<button class="sw ${it.color === c.id ? 'on' : ''}" title="${c.n}" style="background:${c.hex}" onclick="setModColor('${c.id}')"></button>`).join('')}
      </div>
      <div class="hint" style="margin-top:6px">${it.color ? C(it.color).n + ' (' + it.color + ')' : 'Как у всей кухни: ' + C(CFG.color).n}${CFG.rows[SEL.row].length > 1 ? ` · <button class="btn link" style="padding:0" onclick="setRowColor()">применить ко всему ряду «${P.rows.find(r => r.id === SEL.row).n}»</button>` : ''}</div>` : ''}
      <div class="row" style="margin-top:10px;font-size:14px"><span class="muted sp">Модуль под ключ: корпус, ${mc.n ? mc.n + ' фас.' : 'без фасадов'}, фурнитура</span><b>≈ ${rub(mc.total)}</b></div>
      ${applChips(it, mod.k)}
      ${REPLACE ? '<div class="note">Выберите ниже, на что заменить. Ширина и место сохранятся.</div>' : ''}
    </div>`;
  }

  const keepY = $('.bld-r')?.scrollTop || 0;
  v.innerHTML = `<div class="bld"><div class="bld-l">${chips}${shapeRow}
  <div class="scheme ${FULL ? 'full' : ''}">
    <div class="vbar">
      <div class="seg">${[['front', 'Вид'], ['3d', '3D'], ['draw', 'Чертёж'], ['plan', 'Сверху']].map(([k, n]) => `<button class="${VIEW === k ? 'on' : ''}" onclick="VIEW='${k}';route()">${n}</button>`).join('')}</div>
      <div class="vact">
        <button class="iconbtn sm" onclick="undo()" ${HIST.length ? '' : 'disabled'} title="Шаг назад" aria-label="Шаг назад">↶</button>
        <button class="iconbtn sm" onclick="redo()" ${FUT.length ? '' : 'disabled'} title="Вернуть" aria-label="Вернуть">↷</button>
        ${VIEW === '3d' ? `<button class="btn sm" id="doorbtn" onclick="toggleDoors()">${V3.open ? 'Закрыть дверцы' : 'Открыть дверцы'}</button><button class="btn sm" onclick="shot3D()" title="Красивый кадр для клиента">Кадр</button>` : `<button class="btn sm" onclick="tryOnPhoto()" title="Примерить на фото своей комнаты">На фото</button>`}
        <button class="iconbtn sm" onclick="FULL=!FULL;route()" title="${FULL ? 'Свернуть' : 'На весь экран'}" aria-label="${FULL ? 'Свернуть' : 'На весь экран'}">${FULL ? '✕' : '⤢'}</button>
      </div>
    </div>
    ${wallTabs}
    <div class="svgwrap">${used || sumRow(CFG, 'up') ? svg : `<div class="empty" style="padding:50px 10px"><b>Пока пусто</b>Добавьте модули из библиотеки ниже или нажмите «Собрать автоматически»</div>`}</div>
    <div class="fit"><div class="fitbar"><i style="width:${Math.min(100, used / CFG.wall * 100)}%;background:${free < 0 ? 'var(--bad)' : 'var(--acc)'}"></i></div>
      <div class="row hint" style="margin-top:5px"><span>${ws.length > 1 ? WALL_N[aw] : CFG.aw === 'I' ? 'Остров' : 'Стена'} ${CFG.wall} мм</span><span class="sp"></span><span style="color:${free < 0 ? 'var(--bad)' : 'inherit'}">${free >= 0 ? 'свободно ' + free + ' мм' : 'не помещается ' + (-free) + ' мм'}</span></div>
      ${upOver ? '<div class="hint" style="color:var(--warn)">Верхний ряд длиннее нижнего</div>' : ''}
    </div>
    ${SEL || FULL ? '' : `<div class="hint" style="margin-top:6px">${VIEW === '3d' ? 'Крутите одним пальцем, приближайте двумя, двойное нажатие — вернуть вид. Нажмите на модуль, чтобы его изменить, или откройте дверцы кнопкой сверху.' : 'Нажмите на модуль, чтобы изменить его, или перетащите влево-вправо, чтобы поменять местами.'}</div>`}
  </div>

  <div class="row" style="margin-top:10px;gap:8px">
    <button class="btn sp" style="min-width:0" onclick="autoBuild()">Собрать заново</button>
    <label class="wall">${CFG.aw === 'I' ? 'Остров' : 'Стена'}, мм<input class="in" inputmode="numeric" value="${CFG.wall}" onchange="setWall(this.value)"></label>
  </div>
  ${tools}
  ${checksCard()}
  ${marksCard()}
  </div><div class="bld-r">
  ${card}

  <div class="sec"><h2>${REPLACE ? 'На что заменить' : 'Добавить модуль'}</h2></div>
  ${RW.length > 1 ? `<div class="seg wide">${RW.map(r => `<button class="${LIBROW === r.id ? 'on' : ''}" onclick="LIBROW='${r.id}';route()">${r.n}</button>`).join('')}</div>` : ''}
  <div class="lib">${MODS[CFG.kind][LIBROW].map(m => `<button onclick="addMod('${LIBROW}','${m.id}')"><div class="ic">${moduleIcon(CFG, LIBROW, m)}</div><span>${m.n}</span><small>${m.min === m.max ? m.min : m.min + '–' + m.max} мм</small></button>`).join('')}</div>

  <div class="sec"><h2>Фасады</h2><span class="hint">производство «Яна»</span></div>
  <div class="models">${MODELS.filter(m => m.type !== 'Радиусные').map(m => `<button class="model ${CFG.model === m.id ? 'on' : ''}" onclick="setMat('model','${m.id}')">${S.tex && S.tex['model.' + m.id] ? `<div class="mphoto" style="background-image:url(${S.tex['model.' + m.id]})"></div>` : facade(m.mill, C(CFG.color).hex, 48, 60)}${m.name}<small>${m.type}</small></button>`).join('')}</div>
  <div class="swatches" style="margin-top:12px">${COLORS.map(c => `<button class="sw ${CFG.color === c.id ? 'on' : ''}" title="${c.n}" style="background:${c.hex}" onclick="setMat('color','${c.id}')"></button>`).join('')}</div>
  <p class="hint" style="margin-top:8px">${C(CFG.color).n} — цвет всей ${PRODUCTS[CFG.kind].n === 'Кухня' ? 'кухни' : 'мебели'}. Чтобы перекрасить один шкаф или весь верх, нажмите на него на схеме и выберите цвет в его карточке.${usedColors(CFG).length > 1 ? ' Сейчас в проекте цвета: ' + colorsText(CFG) + '.' : ''}</p>
  <div class="chips" style="margin-top:10px">${COVERS.map(c => `<button class="chip ${CFG.cover === c.id ? 'on' : ''}" onclick="setMat('cover','${c.id}')">${c.n}</button>`).join('')}</div>

  <div class="sec"><h2>Корпус и детали</h2></div>
  <div class="card">
    <label class="f" style="margin-top:0">Цвет корпуса</label>
    <div class="swatches">${BODY.map(b => `<button class="sw ${CFG.body === b.id ? 'on' : ''}" title="${b.n}" style="${swatchStyle('body.' + b.id, b.hex)}" onclick="setMat('body','${b.id}')"></button>`).join('')}</div><div class="hint" style="margin-top:6px">${(BODY.find(b => b.id === CFG.body) || BODY[0]).n}</div>
    ${P.top ? `<label class="f">Столешница</label><div class="chips">${TOPS.map(t => `<button class="chip tchip ${CFG.top === t.id ? 'on' : ''}" onclick="setMat('top','${t.id}')"><i style="${swatchStyle('top.' + t.id, t.hex)}"></i>${t.n}</button>`).join('')}</div>` : ''}
    <label class="f">Ручки</label><div class="chips">${HANDLES.map(h => `<button class="chip ${CFG.handle === h.id ? 'on' : ''}" onclick="setMat('handle','${h.id}')">${h.n}</button>`).join('')}</div>
    ${P.antresol ? `<label class="row" style="margin-top:12px;cursor:pointer"><input type="checkbox" ${CFG.antresol ? 'checked' : ''} onchange="setMat('antresol',this.checked)"> Антресоли над секциями</label>` : ''}
  </div>
  ${roomCard()}
  <div class="spacer" style="height:76px"></div>
  <div class="total"><div class="sp"><b>≈ ${rub(est.total)}</b><small>${nFac(est.n)} · ${est.fa.toFixed(1)}\u00a0м² · без сборки</small></div><button class="btn" onclick="estimateSheet()">Смета</button><button class="btn main" onclick="doneSet()">Готово</button></div></div></div>`;
  if ($('.bld-r')) $('.bld-r').scrollTop = keepY;
  saveDraft();
  if (VIEW === '3d') mount3D($('#v3d'), CFG, SEL);
  else if (VIEW !== 'plan') enableDrag();
};

// ---------- смета и сохранение ----------
function estimateSheet() {
  const e = estimate(CFG);
  sheet(`<h3>Смета</h3><p class="hint">${e.note}. Точную цену подтвердит производитель после замера.</p>
  <div class="card" style="margin-top:10px">${e.lines.map(l => `<div class="eline"><div class="sp"><div>${l.n}</div><div class="hint">${l.note}</div></div><b>${rub(l.sum)}</b></div>`).join('')}
    <div class="eline total-line"><span class="sp">Итого</span><b>${rub(e.total)}</b></div>
    <div class="eline"><span class="sp hint">Сборка и установка, по желанию</span><span class="hint">≈ ${rub(e.assembly)}</span></div></div>
  ${payNote(e.total)}
  <details style="margin-top:10px"><summary class="hint" style="cursor:pointer">Фасады для цеха: ${e.n} шт</summary>
    <div class="card" style="margin-top:6px">${e.facades.map(f => `<div class="row" style="font-size:14px;padding:3px 0"><span>${f.h} × ${f.w} мм</span><span class="sp"></span>${usedColors(CFG).length > 1 ? `<span class="muted" style="margin-right:10px">${C(f.color).n}</span>` : ''}<span class="muted">${f.q} шт</span></div>`).join('')}</div></details>
  <button class="btn main block" style="margin-top:12px" onclick="measureSheet()">Записаться на замер</button>
  <div class="row" style="gap:8px;margin-top:8px"><button class="btn sp" onclick="printKP()">КП в PDF</button><button class="btn sp" onclick="PARTS_TAB='list';location.hash='parts'">Детали и раскрой</button></div>`);
}
function doneSet() {
  const e = estimate(CFG);
  if (!e.n && !usedW(CFG)) { toast('Сначала добавьте модули'); return; }
  sheet(`<h3>Проект готов</h3><p class="hint">≈ ${rub(e.total)} · ${PRODUCTS[CFG.kind].n.toLowerCase()}, ${nFac(e.n)}</p>
  <label class="f">Как назовём?</label><input class="in" id="pname" value="${esc(CFG.name || PRODUCTS[CFG.kind].n + ' ' + (usedW(CFG) / 1000).toFixed(1).replace('.', ',') + ' м')}" maxlength="40">
  <button class="opt" onclick="saveSet('send')"><div class="ic">${I.send.replace('currentColor', 'var(--acc)')}</div><div class="sp"><b>Отправить производителю</b><div class="s">Посчитают точно и ответят в чате</div></div>›</button>
  <button class="opt" onclick="measureSheet()"><div class="ic">📏</div><div class="sp"><b>Записаться на замер</b><div class="s">Выберите день и время — замерщик приедет</div></div>›</button>
  <button class="opt" onclick="saveSet('save')"><div class="ic">${I.proj}</div><div class="sp"><b>Сохранить себе</b><div class="s">Вернуться можно в «Проектах»</div></div>›</button>
  <button class="opt" onclick="saveSet('share')"><div class="ic">${I.chat}</div><div class="sp"><b>Показать в общем чате</b><div class="s">Спросить совета у мастеров</div></div>›</button>
  <button class="opt" onclick="saveSet('link')"><div class="ic">🔗</div><div class="sp"><b>Ссылка для клиента</b><div class="s">Откроет без регистрации, посмотрит в 3D и согласует</div></div>›</button>
  <button class="opt" onclick="printKP()"><div class="ic">${I.orders}</div><div class="sp"><b>Скачать КП в PDF</b><div class="s">Схема, смета и размеры фасадов</div></div>›</button>`);
}
function saveSet(mode) {
  const e = estimate(CFG), name = ($('#pname')?.value || '').trim() || PRODUCTS[CFG.kind].n;
  const cfg = JSON.parse(JSON.stringify(CFG)); delete cfg.id; delete cfg.name;
  let p = CFG.id && PR(CFG.id);
  if (p && p.stage >= 0) p = null; // отправленный проект не трогаем — делаем копию
  const data = { kind: 'set', name, cfg, model: CFG.model, color: CFG.color, cover: CFG.cover, items: e.facades };
  if (p) Object.assign(p, data);
  else { p = { id: 'p' + Date.now(), ...data, created: Date.now(), owner: S.role === 'pro' ? 'pro' : 'me', producer: null, stage: -1, client: 'Клиент с сайта' }; S.projects.unshift(p); }
  CFG.id = p.id; CFG.name = name; save();
  if (mode === 'send') pickMaker(p.id);
  else if (mode === 'link') { closeSheet(); shareLink(p); }
  else if (mode === 'share') {
    const c = S.chats.find(x => x.id === 'common');
    c.msgs.push({ me: true, project: p.id, text: 'Собрал(а) такой вариант. Что скажете?', at: Date.now() });
    save(); closeSheet(); location.hash = 'chat/common'; botReply('common');
  } else { closeSheet(); toast('Сохранено в «Проектах»'); location.hash = 'project/' + p.id; }
}
function printKP(cfg = CFG, title) {
  const e = estimate(cfg), P = PRODUCTS[cfg.kind];
  const w = window.open('', '_blank');
  if (!w) { toast('Разрешите всплывающие окна, чтобы скачать КП'); return; }
  w.document.write(`<!DOCTYPE html><html lang="ru"><head><meta charset="utf-8"><title>КП · ${esc(title || cfg.name || P.n)}</title>
  <style>body{font:14px/1.45 Arial,sans-serif;color:#2b241e;max-width:900px;margin:30px auto;padding:0 24px}h1{font-size:22px;margin:0}table{width:100%;border-collapse:collapse;margin-top:10px}td,th{padding:7px 6px;border-bottom:1px solid #e3dbcf;text-align:left;vertical-align:top}td.r,th.r{text-align:right}.muted{color:#7d7064;font-size:12px}.tot td{font-weight:700;font-size:16px;border-top:2px solid #2b241e}.head{display:flex;justify-content:space-between;align-items:flex-end;border-bottom:2px solid #2b241e;padding-bottom:10px;margin-bottom:16px}svg{width:100%;height:auto;border:1px solid #e3dbcf;border-radius:8px}.cols{display:grid;grid-template-columns:1fr 1fr;gap:20px}</style></head><body>
  <div class="head"><div><div class="muted">Коммерческое предложение</div><h1>${esc(title || cfg.name || P.n)}</h1></div><div style="text-align:right"><b>Яна — мебельные фасады</b><div class="muted">Калининград · +7 (911) 459-13-17<br>fasad-yana.ru</div></div></div>
  ${allWallsHTML(cfg, 'front')}
  <div class="cols"><div><h3>Смета</h3><table>${e.lines.map(l => `<tr><td>${l.n}<div class="muted">${l.note}</div></td><td class="r">${rub(l.sum)}</td></tr>`).join('')}<tr class="tot"><td>Итого</td><td class="r">${rub(e.total)}</td></tr><tr><td class="muted">Сборка и установка, по желанию</td><td class="r muted">≈ ${rub(e.assembly)}</td></tr></table></div>
  <div><h3>Фасады (${e.n} шт, ${e.fa.toFixed(2)} м²)</h3><table><tr><th>Высота × ширина, мм</th><th>Цвет</th><th class="r">Шт</th></tr>${e.facades.map(f => `<tr><td>${f.h} × ${f.w}</td><td>${f.color}</td><td class="r">${f.q}</td></tr>`).join('')}</table>
  <p class="muted">${M(cfg.model).name}, ${M(cfg.model).type.toLowerCase()} · ${C(cfg.color).n} (${cfg.color}) · ${CV(cfg.cover).n}</p></div></div>
  <p class="muted" style="margin-top:20px">${e.note}. Расчёт предварительный и действует 14 дней. Точная стоимость — после замера. Дата: ${new Date().toLocaleDateString('ru-RU')}.</p>
  <script>setTimeout(()=>print(),300)<\/script></body></html>`);
  w.document.close();
}

// превью проекта в карточках
const _setPreview = setPreview;
setPreview = function (p, maxH) { return p.cfg ? `<div style="width:100%">${renderFront(wallOf(p.cfg, 'A'), 'front', { mini: true })}</div>` : _setPreview(p, maxH); };

// маленькая картинка проекта для списков и чатов
function thumb(p, w, h) {
  if (!p.cfg) return facade(M(p.model).mill, C(p.color).hex, w, h);
  return `<div class="thm" style="width:${Math.round(w * 1.5)}px;height:${h}px">${renderFront(wallOf(p.cfg, 'A'), 'front', { mini: true })}</div>`;
}

// ---------- перетаскивание модулей на схеме ----------
function enableDrag() {
  const svg = $('.svgwrap svg'); if (!svg) return;
  const ps = placed(CFG);
  svg.querySelectorAll('g.m[data-row]').forEach(g => {
    g.addEventListener('pointerdown', e => {
      if (e.button) return;
      const row = g.dataset.row, i = +g.dataset.i, me = ps.find(p => p.row === row && p.i === i);
      const mates = ps.filter(p => p.row === row && p.i !== i);
      const groups = [...svg.querySelectorAll(`g.m[data-row="${row}"]`)];
      const k = svg.viewBox.baseVal.width / svg.getBoundingClientRect().width;
      const x0 = e.clientX, y0 = e.clientY;
      let drag = false, target = i;
      e.preventDefault();
      const move = ev => {
        const dx = (ev.clientX - x0) * k;
        if (!drag && Math.hypot(ev.clientX - x0, ev.clientY - y0) < 7) return;
        if (!drag) { drag = true; g.classList.add('dragging'); svg.classList.add('dragmode'); g.parentNode.appendChild(g); }
        g.setAttribute('transform', `translate(${dx},0)`);
        // куда встанет: считаем, сколько соседей левее центра перетаскиваемого
        const cx = me.x + me.w / 2 + dx;
        target = mates.filter(p => p.x + p.w / 2 < cx).length;
        // соседи расступаются
        groups.forEach(gg => {
          const j = +gg.dataset.i; if (j === i) return;
          const shift = i < j && j <= target ? -me.w : i > j && j >= target ? me.w : 0;
          gg.setAttribute('transform', `translate(${shift},0)`); gg.classList.toggle('shifting', !!shift);
        });
      };
      const up = () => {
        window.removeEventListener('pointermove', move); window.removeEventListener('pointerup', up); window.removeEventListener('pointercancel', up);
        svg.classList.remove('dragmode');
        if (!drag) { pickMod(row, i); return; }
        if (target === i) { route(); return; }
        snap();
        const a = CFG.rows[row], [it] = a.splice(i, 1); a.splice(target, 0, it);
        SEL = { row, i: target }; route();
        toast('Переставили: ' + getMod(CFG.kind, row, it.m).n);
      };
      window.addEventListener('pointermove', move); window.addEventListener('pointerup', up); window.addEventListener('pointercancel', up);
    });
  });
}

// все стены проекта для КП и страницы клиента: план сверху + каждая стена
function allWallsHTML(cfg, mode) {
  const ws = wallsOf(cfg);
  if (ws.length < 2) return renderFront(cfg, mode);
  return `<div class="wallcap">План сверху</div>${renderPlan(cfg)}` + ws.map(w => `<div class="wallcap">${WALL_N[w.id]} · ${w.c.wall} мм</div>${renderFront(w.c, mode)}`).join('');
}
