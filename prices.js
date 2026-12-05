// Прайс производителя. Все цены конструктора берутся отсюда.
// Пока производитель не загрузил свой прайс, стоят примерные цены (колонка «по умолчанию»).

function priceRows() {
  const rows = [];
  const add = (sec, code, n, unit, v, note = '') => rows.push({ sec, code, n, unit, v, note });
  MODELS.forEach(m => add('Фасады', 'f.' + m.id, `${m.name} (${m.type.toLowerCase()})`, '₽/м²', m.price, 'цена в базовой эмали'));
  add('Фасады', 'f.glass', 'Наценка за стекло или зеркало', '×', 1.25, 'во сколько раз дороже обычного');
  add('Фасады', 'f.min', 'Минимальная площадь фасада', 'м²', 0.1, 'мелкие фасады считаются как этот минимум');
  COVERS.forEach(c => add('Покрытие', 'c.' + c.id, c.n, '×', c.k, 'коэффициент к цене фасада'));
  add('Корпус', 'b.ldsp', 'ЛДСП 16 мм с кромкой', '₽/м²', 1700);
  add('Корпус', 'b.back', 'Задняя стенка ХДФ', '₽/м²', 450);
  add('Фурнитура', 'hw.drawer', 'Ящик: направляющие с доводчиком', '₽/шт', 2600);
  add('Фурнитура', 'hw.lift', 'Подъёмный механизм', '₽/шт', 5200);
  add('Фурнитура', 'hw.hinge', 'Петля с доводчиком', '₽/шт', 450);
  add('Фурнитура', 'hw.leg', 'Ножка регулируемая', '₽/шт', 90);
  add('Фурнитура', 'hw.rod', 'Штанга для одежды', '₽/шт', 700);
  add('Фурнитура', 'hw.hook', 'Крючки для вешалки, комплект', '₽/шт', 1200);
  HANDLES.forEach(h => h.pm ? add('Ручки', 'h.' + h.id, h.n, '₽/м', h.pm, 'профиль по длине мебели') : add('Ручки', 'h.' + h.id, h.n, '₽/шт', h.p));
  TOPS.forEach(t => add('Столешница', 't.' + t.id, t.n, '₽/м', t.pm));
  add('Прочее', 'x.plinth', 'Цоколь', '₽/м', 900);
  add('Прочее', 'x.assembly', 'Сборка и установка', '%', 10, 'процент от суммы');
  return rows;
}
const PRICE_DEF = Object.fromEntries(priceRows().map(r => [r.code, r.v]));
const PRICE_OWNER = 'yana'; // чей прайс сейчас стоит в конструкторе
const priceInfo = () => (S.prices && S.prices[PRICE_OWNER]) || null;
function pv(code) {
  const p = priceInfo();
  const v = p && p.vals[code];
  return v != null && isFinite(v) ? +v : PRICE_DEF[code] ?? 0;
}
function priceNote() {
  const p = priceInfo();
  return p ? `Цены из прайса «${P(PRICE_OWNER).name.split(' —')[0]}» от ${new Date(p.at).toLocaleDateString('ru-RU')}` : 'Цены примерные: производитель ещё не загрузил свой прайс';
}

// ---------- Excel ----------
let _xlsx = null;
const loadXLSX = () => _xlsx || (_xlsx = import('https://cdn.sheetjs.com/xlsx-0.20.3/package/xlsx.mjs').catch(e => { _xlsx = null; throw e; }));

async function downloadTemplate() {
  let X;
  try { X = await loadXLSX(); } catch (e) { toast('Нужен интернет, чтобы сделать файл Excel'); return; }
  const head = ['Раздел', 'Код (не менять)', 'Позиция', 'Ед.', 'Ваша цена', 'Пояснение'];
  const data = [head, ...priceRows().map(r => [r.sec, r.code, r.n, r.unit, pv(r.code), r.note])];
  const ws = X.utils.aoa_to_sheet(data);
  ws['!cols'] = [{ wch: 13 }, { wch: 15 }, { wch: 38 }, { wch: 7 }, { wch: 12 }, { wch: 40 }];
  const help = X.utils.aoa_to_sheet([
    ['Как заполнить прайс'], [''],
    ['1. На листе «Прайс» впишите свои цены в колонку «Ваша цена».'],
    ['2. Колонку «Код» не меняйте: по ней конструктор понимает, какая это позиция.'],
    ['3. Строки, которые вам не нужны, можно оставить как есть.'],
    ['4. Коэффициенты (×) — во сколько раз дороже базы. 1,3 значит на 30% дороже.'],
    ['5. Сохраните файл и загрузите его на странице «Мой прайс». Цены в конструкторе сразу обновятся.']
  ]);
  help['!cols'] = [{ wch: 90 }];
  const wb = X.utils.book_new();
  X.utils.book_append_sheet(wb, ws, 'Прайс');
  X.utils.book_append_sheet(wb, help, 'Как заполнить');
  X.writeFile(wb, 'Прайс для конструктора.xlsx');
}

function uploadPrice() {
  const inp = document.createElement('input'); inp.type = 'file'; inp.accept = '.xlsx,.xls,.csv';
  inp.onchange = async () => {
    const f = inp.files[0]; if (!f) return;
    let X;
    try { X = await loadXLSX(); } catch (e) { toast('Нужен интернет, чтобы прочитать файл'); return; }
    try {
      const wb = X.read(await f.arrayBuffer());
      const ws = wb.Sheets['Прайс'] || wb.Sheets[wb.SheetNames[0]];
      applyPriceTable(X.utils.sheet_to_json(ws, { header: 1, raw: true, defval: '' }), f.name);
    } catch (e) { toast('Не получилось прочитать файл. Возьмите наш шаблон.'); }
  };
  inp.click();
}

// разбираем таблицу: ищем колонки «Код» и «Цена» по заголовку
function applyPriceTable(rows, fname) {
  const hi = rows.findIndex(r => r.some(c => /код/i.test(c)) && r.some(c => /цен/i.test(c)));
  if (hi < 0) { toast('В файле нет колонок «Код» и «Цена»'); return; }
  const ci = rows[hi].findIndex(c => /код/i.test(c)), pi = rows[hi].findIndex(c => /цен/i.test(c));
  const vals = {}, bad = [], unknown = [];
  rows.slice(hi + 1).forEach((r, i) => {
    const code = String(r[ci] || '').trim(); if (!code) return;
    if (!(code in PRICE_DEF)) { unknown.push(code); return; }
    const v = typeof r[pi] === 'number' ? r[pi] : parseFloat(String(r[pi]).replace(/\s/g, '').replace(',', '.'));
    if (!isFinite(v) || v < 0) { bad.push(`строка ${hi + i + 2}`); return; }
    vals[code] = v;
  });
  const n = Object.keys(vals).length;
  if (!n) { toast('Не нашли ни одной цены в файле'); return; }
  S.prices = S.prices || {};
  S.prices[PRICE_OWNER] = { vals: { ...(priceInfo()?.vals || {}), ...vals }, at: Date.now(), file: fname };
  save(); route();
  sheet(`<h3>Прайс загружен</h3><p class="hint">${esc(fname)}</p>
    <div class="card" style="margin-top:10px">
      <div class="eline"><span class="sp">Обновлено позиций</span><b>${n}</b></div>
      ${bad.length ? `<div class="eline"><span class="sp">Не поняли цену</span><b style="color:var(--bad)">${bad.length}</b></div><div class="hint">${bad.slice(0, 6).join(', ')}${bad.length > 6 ? '…' : ''}</div>` : ''}
      ${unknown.length ? `<div class="eline"><span class="sp">Незнакомые коды, пропустили</span><b>${unknown.length}</b></div><div class="hint">${unknown.slice(0, 6).map(esc).join(', ')}</div>` : ''}
    </div>
    <p class="hint" style="margin-top:10px">Клиенты уже видят новые цены в конструкторе.</p>
    <button class="btn main block" style="margin-top:12px" onclick="closeSheet()">Понятно</button>`);
}
function setPrice(code, val) {
  const v = parseFloat(String(val).replace(/\s/g, '').replace(',', '.'));
  if (!isFinite(v) || v < 0) { toast('Нужна цифра'); route(); return; }
  S.prices = S.prices || {};
  const p = S.prices[PRICE_OWNER] = S.prices[PRICE_OWNER] || { vals: {}, at: Date.now(), file: 'вручную' };
  p.vals[code] = v; p.at = Date.now(); save();
}

// ---------- страница «Мой прайс и модели» ----------
let PRICE_TAB = 'price';
function vPrice(v) {
  bar('Мой прайс и модели', 'me');
  const p = priceInfo(), rows = priceRows();
  const secs = [...new Set(rows.map(r => r.sec))];
  const tabsHtml = `<div class="seg wide" style="margin:6px 0 14px"><button class="${PRICE_TAB === 'price' ? 'on' : ''}" onclick="PRICE_TAB='price';route()">Цены</button><button class="${PRICE_TAB === 'tex' ? 'on' : ''}" onclick="PRICE_TAB='tex';route()">Фото и текстуры</button></div>`;
  if (PRICE_TAB === 'tex') { v.innerHTML = tabsHtml + texPage(); return; }
  v.innerHTML = tabsHtml + `
  <div class="card">
    <div class="row"><div class="sp"><b>${p ? 'Ваш прайс загружен' : 'Сейчас стоят примерные цены'}</b>
      <div class="hint">${p ? `${esc(p.file)} · ${new Date(p.at).toLocaleString('ru-RU', { day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit' })}` : 'Клиенты видят в смете пометку «цены примерные»'}</div></div>
      <span class="tag ${p ? 'ok' : 'warn'}">${p ? 'Ваши цены' : 'Примерные'}</span></div>
    <div class="steps-mini">
      <div><b>1</b> Скачайте шаблон. В нём уже стоят текущие цены</div>
      <div><b>2</b> Впишите свои цены в Excel или Numbers</div>
      <div><b>3</b> Загрузите файл обратно. Смета у клиентов обновится сразу</div>
    </div>
    <div class="row" style="flex-wrap:wrap;gap:8px;margin-top:12px">
      <button class="btn" onclick="downloadTemplate()">Скачать шаблон Excel</button>
      <button class="btn main" onclick="uploadPrice()">Загрузить прайс</button>
      ${p ? `<button class="btn link" style="color:var(--muted)" onclick="if(confirm('Вернуть примерные цены?')){delete S.prices['${PRICE_OWNER}'];save();route()}">Сбросить</button>` : ''}
    </div>
  </div>
  <p class="hint" style="margin:14px 2px 4px">Можно поправить цену и прямо здесь: нажмите на число.</p>
  ${secs.map(s => `<div class="sec"><h2>${s}</h2></div><div class="card list ptable" style="padding:0 14px">${rows.filter(r => r.sec === s).map(r => {
    const changed = p && p.vals[r.code] != null && +p.vals[r.code] !== +r.v;
    return `<div class="li"><div class="sp" style="min-width:0"><div class="t">${esc(r.n)}</div>${r.note ? `<div class="s">${esc(r.note)}</div>` : ''}</div>
      <input class="in pin ${changed ? 'chg' : ''}" inputmode="decimal" value="${String(pv(r.code)).replace('.', ',')}" onchange="setPrice('${r.code}',this.value);this.classList.add('chg')"><span class="unit">${r.unit}</span></div>`;
  }).join('')}</div>`).join('')}`;
}
function texPage() {
  const block = (title, hint, items) => `<div class="sec"><h2>${title}</h2></div><p class="hint" style="margin:-4px 2px 8px">${hint}</p><div class="texgrid">${items.join('')}</div>`;
  const cell = (key, name, hex, fallback) => {
    const up = S.tex && S.tex[key];
    const pic = up ? `<div class="tx" style="background:url(${up}) center/cover"></div>` : fallback || `<div class="tx" style="${swatchStyle(key, hex)}"></div>`;
    return `<div class="txcell">${pic}<b>${esc(name)}</b><span class="hint">${up ? 'ваше фото' : TEX_RECIPE[key] ? 'наша текстура' : 'просто цвет'}</span>
      <div class="row" style="gap:6px;margin-top:6px"><button class="btn sm" onclick="pickPhoto('${key}',route)">${up ? 'Заменить' : 'Загрузить'}</button>${up ? `<button class="btn sm" onclick="delete S.tex['${key}'];texReset('${key}');V3.key='';save();route()">×</button>` : ''}</div></div>`;
  };
  return block('Модели фасадов', 'Фото вашего фасада анфас. Клиент увидит его в карточке модели, так понятнее, чем рисунок.',
      MODELS.map(m => cell('model.' + m.id, m.name, '#eee', `<div class="tx svgtx">${facade(m.mill, '#efeee9', 60, 76)}</div>`)))
    + block('Декоры корпуса', 'Квадратное фото плиты ЛДСП, лучше от завода (Egger, Kronospan, Lamarty). Его натянем на корпуса в 3D и на схеме.',
      BODY.map(b => cell('body.' + b.id, b.n, b.hex)))
    + block('Столешницы', 'Фото кусочка столешницы сверху.', TOPS.map(t => cell('top.' + t.id, t.n, t.hex)))
    + block('Комната', 'Пол и стена в 3D. Можно оставить наши.', [cell('room.floor', 'Пол', '#c9ab82'), cell('room.wall', 'Стена', '#ebe4d8')]);
}
