// ---------- состояние ----------
let S = JSON.parse(localStorage.getItem('fasady') || 'null');
if (!S || S.v !== 2) S = seedState();
const save = () => localStorage.setItem('fasady', JSON.stringify(S));
function resetAll() { localStorage.removeItem('fasady'); localStorage.removeItem('fasady.draft'); S = seedState(); save(); location.hash = ''; route(); }

// ---------- мелочи ----------
const $ = s => document.querySelector(s);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const rub = n => Math.round(n / 10) * 10 === 0 ? '0\u00a0₽' : (Math.round(n / 10) * 10).toLocaleString('ru-RU') + '\u00a0₽';
// 1 фасад, 2 фасада, 5 фасадов
const plural = (n, one, few, many) => { const a = Math.abs(n) % 100, b = a % 10; return n + ' ' + (a > 10 && a < 20 ? many : b === 1 ? one : b > 1 && b < 5 ? few : many); };
const nFac = n => plural(n, 'фасад', 'фасада', 'фасадов');
const M = id => MODELS.find(m => m.id === id) || MODELS[0];
const C = id => COLORS.find(c => c.id === id) || COLORS[0];
const CV = id => COVERS.find(c => c.id === id) || COVERS[0];
const P = id => PRODUCERS.find(p => p.id === id);
const PR = id => S.projects.find(p => p.id === id);
const area = p => p.items.reduce((s, i) => s + Math.max(i.h * i.w / 1e6, 0.1) * i.q, 0);
const pcs = p => p.items.reduce((s, i) => s + +i.q, 0);
const price = p => p.kind === 'parts' && p.parts ? p.parts.reduce((a, x) => a + x.L * x.W * x.q / 1e6 * (/ХДФ/.test(x.mat) ? pv('b.back') : pv('b.ldsp')), 0) : p.kind === 'set' && p.cfg ? estimate(p.cfg).total : area(p) * M(p.model).price * CV(p.cover).k;
const initials = n => n.replace(/[«»"]/g, '').split(/\s+/).filter(w => /[A-Za-zА-Яа-яЁё0-9]/.test(w)).slice(0, 2).map(w => w[0]).join('').toUpperCase();
function when(ts) {
  const d = new Date(ts), now = new Date();
  const hm = d.toLocaleTimeString('ru-RU', { hour: '2-digit', minute: '2-digit' });
  if (d.toDateString() === now.toDateString()) return hm;
  const y = new Date(now); y.setDate(y.getDate() - 1);
  if (d.toDateString() === y.toDateString()) return 'вчера';
  return d.toLocaleDateString('ru-RU', { day: 'numeric', month: 'short' });
}
function toast(t) { const e = document.createElement('div'); e.className = 'toast'; e.textContent = t; document.body.appendChild(e); setTimeout(() => e.remove(), 2300); }
function sheet(html) {
  // окно уже открыто (шаги квиза, переходы внутри окна) — меняем только содержимое, без повторной анимации
  const cur = $('#sheet .mask > .sh');
  if (cur) { cur.innerHTML = `<div class="grab"></div>${html}`; cur.scrollTop = 0; return; }
  $('#sheet').innerHTML = `<div class="mask" onclick="if(event.target===this)closeSheet()"><div class="sh"><div class="grab"></div>${html}</div></div>`;
}
function closeSheet() { $('#sheet').innerHTML = ''; }

// ---------- рисунок фасада ----------
let _uid = 0;
function facade(mill, hex, w = 60, h = 76) {
  const id = 'f' + (++_uid);
  const dark = parseInt(hex.slice(1, 3), 16) < 90;
  const s = dark ? 'rgba(0,0,0,.45)' : 'rgba(0,0,0,.16)', l = dark ? 'rgba(255,255,255,.12)' : 'rgba(255,255,255,.7)';
  const fr = (x, y, ww, hh, r = 0) => `<rect x="${x}" y="${y}" width="${ww}" height="${hh}" rx="${r}" fill="none" stroke="${s}" stroke-width="2"/><rect x="${x + 1.5}" y="${y + 1.5}" width="${ww}" height="${hh}" rx="${r}" fill="none" stroke="${l}"/>`;
  let g = '';
  switch (mill) {
    case 'rama': g = fr(10, 10, 100, 130) + fr(20, 20, 80, 110); break;
    case 'rama2': g = fr(9, 9, 102, 132) + fr(25, 25, 70, 100, 4); break;
    case 'inner': g = fr(15, 15, 90, 120) + fr(20, 20, 80, 110); break;
    case 'arch': g = fr(13, 13, 94, 124) + `<path d="M22 132V58Q60 20 98 58V132" fill="none" stroke="${s}" stroke-width="2"/><path d="M24 132V60Q60 24 96 60V132" fill="none" stroke="${l}"/>`; break;
    case 'line': g = `<line x1="13" y1="14" x2="13" y2="136" stroke="${s}" stroke-width="3"/><line x1="14.5" y1="14" x2="14.5" y2="136" stroke="${l}"/>`; break;
    case 'mold': g = fr(13, 13, 94, 124, 1) + fr(23, 23, 74, 104, 1) + fr(26, 26, 68, 98, 1); break;
    case 'grid': g = `<rect x="12" y="12" width="96" height="126" fill="#bcd0d6" opacity=".55"/>` + fr(12, 12, 96, 126) + `<path d="M60 12V138M12 54H108M12 96H108" stroke="${hex}" stroke-width="6"/><path d="M60 12V138M12 54H108M12 96H108" stroke="${s}" stroke-width="1"/>`; break;
    case 'jal': g = fr(12, 12, 96, 126); for (let y = 20; y < 134; y += 7) g += `<line x1="18" y1="${y}" x2="102" y2="${y}" stroke="${s}" stroke-width="2"/>`; break;
    case 'rattan': g = `<defs><pattern id="${id}p" width="7" height="7" patternUnits="userSpaceOnUse"><path d="M0 3.5L3.5 0L7 3.5L3.5 7Z" fill="none" stroke="${s}"/></pattern></defs><rect x="18" y="18" width="84" height="114" fill="url(#${id}p)"/>` + fr(14, 14, 92, 122); break;
    case 'radius': g = `<path d="M8 8Q60 26 112 8V142Q60 124 8 142Z" fill="rgba(0,0,0,.05)"/>` + fr(18, 22, 84, 106, 6); break;
  }
  return `<svg viewBox="0 0 120 150" width="${w}" height="${h}" preserveAspectRatio="none"><rect x="1" y="1" width="118" height="148" rx="2" fill="${hex}" stroke="rgba(0,0,0,.12)"/>${g}</svg>`;
}
// набор фасадов в масштабе — как они встанут
function setPreview(p, maxH = 150) {
  const flat = []; p.items.forEach(i => { for (let k = 0; k < Math.min(i.q, 8); k++) flat.push(i); });
  const shown = flat.slice(0, 14);
  const maxMm = Math.max(...p.items.map(i => i.h), 400);
  const k = maxH / maxMm;
  return shown.map(i => facade(M(p.model).mill, C(p.color).hex, Math.max(i.w * k, 14), Math.max(i.h * k, 14))).join('') +
    (flat.length > shown.length || p.items.some(i => i.q > 8) ? `<span class="hint" style="align-self:center">и ещё…</span>` : '');
}

// ---------- иконки ----------
const I = {
  build: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7"><rect x="4" y="3" width="7" height="18" rx="1"/><rect x="13" y="3" width="7" height="8" rx="1"/><rect x="13" y="13" width="7" height="8" rx="1"/></svg>',
  proj: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7"><path d="M4 7h16v12H4z"/><path d="M8 7V5h8v2"/></svg>',
  chat: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7"><path d="M4 5h16v11H9l-5 4z"/></svg>',
  cat: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7"><circle cx="11" cy="11" r="6.5"/><path d="M16 16l4 4"/></svg>',
  me: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7"><circle cx="12" cy="8" r="4"/><path d="M4 21c1-4 4-6 8-6s7 2 8 6"/></svg>',
  orders: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7"><rect x="5" y="3" width="14" height="18" rx="2"/><path d="M9 8h6M9 12h6M9 16h3"/></svg>',
  back: '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2"><path d="M15 5l-7 7 7 7"/></svg>',
  send: '<svg viewBox="0 0 24 24" width="20" height="20" fill="currentColor"><path d="M3 20l18-8L3 4v6l12 2-12 2z"/></svg>',
  clip: '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.7"><path d="M20 11l-8 8a5 5 0 0 1-7-7l8-8a3.5 3.5 0 0 1 5 5l-8 8a2 2 0 0 1-3-3l7-7"/></svg>'
};

// ---------- навигация ----------
function unreadTotal() { return visibleChats().reduce((s, c) => s + (c.unread || 0), 0); }
function tabs(cur) {
  cur = cur || window._tab; window._tab = cur;
  const list = S.role === 'pro'
    ? [['orders', 'Заказы', I.orders], ['build', 'Конструктор', I.build], ['chats', 'Чаты', I.chat], ['market', 'Каталог', I.cat], ['me', 'Профиль', I.me]]
    : [['build', 'Конструктор', I.build], ['projects', 'Проекты', I.proj], ['chats', 'Чаты', I.chat], ['market', 'Каталог', I.cat], ['me', 'Профиль', I.me]];
  const u = unreadTotal();
  $('#tabs').innerHTML = `<a class="side-logo" href="#">${BRAND.name}<span>${BRAND.dot}</span></a>` + list.map(([k, t, ic]) => `<a href="#${k}" class="${cur === k ? 'on' : ''}">${ic}${t}${k === 'chats' && u ? `<span class="cnt">${u}</span>` : ''}</a>`).join('');
}
function bar(title, back) {
  $('#bar').innerHTML = back
    ? `<button class="back" onclick="${back === true ? 'history.back()' : `location.hash='${back}'`}">${I.back}</button><h1>${title}</h1>`
    : `<div class="logo">${BRAND.name}<span>${BRAND.dot}</span></div>${title || ''}`;
}
// экраны и вкладки, которые добавляют файлы ниже (crm.js)
const VIEWS = {}, VIEW_TAB = {};
function route() {
  const [r, id] = decodeURIComponent(location.hash.slice(1)).split('/');
  closeSheet();
  $('#tabs').style.display = '';
  const views = { build: vBuild, projects: vProjects, project: () => vProject(id), chats: vChats, chat: () => vChat(id), market: vMarket, maker: () => vMaker(id), me: vMe, plans: vPlans, orders: vOrders, order: () => vOrder(id), price: vPrice, s: () => vShared(id), parts: () => vParts(id) };
  const def = !S.welcomed ? vWelcome : S.role === 'pro' ? vOrders : vBuild;
  const fn = VIEWS[r] ? v => VIEWS[r](v, id) : views[r] || def;
  const vt = typeof VIEW_TAB[r] === 'function' ? VIEW_TAB[r]() : VIEW_TAB[r];
  const tabKey = vt || { project: 'projects', chat: 'chats', maker: 'market', plans: 'me', price: 'me', order: 'orders', parts: S.role === 'pro' ? 'orders' : 'build' }[r] || r || (S.role === 'pro' ? 'orders' : 'build');
  tabs(tabKey);
  document.body.dataset.page = r || (S.role === 'pro' ? 'orders' : S.welcomed ? 'build' : 'welcome');
  const same = window._lastHash === location.hash, y = window.scrollY;
  window._lastHash = location.hash;
  fn($("#view"));
  if (r !== "chat") window.scrollTo(0, same ? y : 0);
}
window.addEventListener('hashchange', route);
const WIDE = () => matchMedia('(min-width: 1000px)').matches;
matchMedia('(min-width: 1000px)').addEventListener('change', () => route());

// ---------- приветствие (первый вход) ----------
function vWelcome(v) {
  bar('');
  $('#tabs').style.display = 'none';
  v.innerHTML = `
  <div class="hello">
    <h2>Соберите фасады для своей кухни — и сразу узнайте цену</h2>
    <p>Выберите модель и цвет, впишите размеры. Готовый проект можно отправить производителю и обсудить в чате.</p>
  </div>
  <div class="stage" style="margin-top:4px"><div class="set">${setPreview({ model: 'cls', color: 'RAL 1013', items: [{ h: 716, w: 596, q: 3 }, { h: 716, w: 396, q: 1 }] }, 130)}</div></div>
  <div class="how">
    <div class="card"><span class="num">1</span><div><b>Соберите</b><div class="hint">Модель, цвет, размеры. Цена считается сама.</div></div></div>
    <div class="card"><span class="num">2</span><div><b>Отправьте</b><div class="hint">Выберите производителя в своём городе — он ответит в чате.</div></div></div>
    <div class="card"><span class="num">3</span><div><b>Следите</b><div class="hint">Видно, на каком этапе ваши фасады: от фрезеровки до упаковки.</div></div></div>
  </div>
  <button class="btn main block" onclick="S.welcomed=true;S.role='client';save();location.hash='build';route()">Собрать фасады</button>
  <button class="btn block" style="margin-top:10px" onclick="S.welcomed=true;S.role='pro';save();location.hash='orders';route()">Я делаю мебель или фасады</button>
  <p class="hint" style="text-align:center;margin-top:14px">Бесплатно. Регистрация не нужна, пока вы просто считаете.</p>`;
}

// ---------- конструктор ----------
let D = null; // текущий черновик
function newDraft() { return { id: null, name: '', model: 'bav', color: 'RAL 9016', cover: 'mat', items: [{ h: 716, w: 596, q: 4 }], type: 'Фрезерованные' }; }
function vBuild(v) {
  if (!D) D = newDraft();
  bar(`<button class="iconbtn" title="Начать заново" onclick="if(confirm('Очистить и начать заново?')){D=null;route()}"><svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M4 12a8 8 0 1 0 3-6.2M4 4v4h4"/></svg></button>`);
  const ms = MODELS.filter(m => m.type === D.type);
  v.innerHTML = `
  <div class="stage"><div class="set">${setPreview(D)}</div>
    <div class="hint">${M(D.model).name} · ${C(D.color).n} · ${CV(D.cover).n.toLowerCase()}</div></div>

  <div class="sec"><span class="step">1</span><h2>Модель</h2></div>
  <div class="chips">${TYPES.map(t => `<button class="chip ${D.type === t ? 'on' : ''}" onclick="D.type='${t}';D.model=MODELS.find(m=>m.type==='${t}').id;route()">${t}</button>`).join('')}</div>
  <div class="models" style="margin-top:10px">${ms.map(m => `<button class="model ${D.model === m.id ? 'on' : ''}" onclick="D.model='${m.id}';route()">${facade(m.mill, C(D.color).hex, 56, 70)}${m.name}<small>от ${(m.price / 1000).toFixed(1).replace('.0', '')} тыс/м²</small></button>`).join('')}</div>

  <div class="sec"><span class="step">2</span><h2>Цвет</h2><span class="hint">${C(D.color).id}</span></div>
  <div class="swatches">${COLORS.map(c => `<button class="sw ${D.color === c.id ? 'on' : ''}" title="${c.n}" style="background:${c.hex}" onclick="D.color='${c.id}';route()"></button>`).join('')}</div>
  <div class="chips" style="margin-top:12px">${COVERS.map(c => `<button class="chip ${D.cover === c.id ? 'on' : ''}" onclick="D.cover='${c.id}';route()">${c.n}</button>`).join('')}</div>
  <p class="hint" style="margin-top:8px">На экране цвет немного другой. Точный оттенок лучше смотреть на образце у производителя.</p>

  <div class="sec"><span class="step">3</span><h2>Размеры</h2><button class="btn link" onclick="presetSheet()">Типовые наборы</button></div>
  <div class="card">
    <div class="size-head"><span>Высота, мм</span><span>Ширина, мм</span><span>Штук</span><span></span></div>
    ${D.items.map((it, i) => `<div class="size">
      <input class="in" inputmode="numeric" value="${it.h}" onchange="setSize(${i},'h',this.value)">
      <input class="in" inputmode="numeric" value="${it.w}" onchange="setSize(${i},'w',this.value)">
      <input class="in" inputmode="numeric" value="${it.q}" onchange="setSize(${i},'q',this.value)">
      <button class="x" onclick="D.items.splice(${i},1);if(!D.items.length)D.items.push({h:716,w:396,q:1});route()" aria-label="Удалить">×</button></div>`).join('')}
    <button class="btn sm block" style="margin-top:4px" onclick="D.items.push({h:716,w:396,q:1});route()">+ Добавить размер</button>
  </div>
  <p class="hint" style="margin-top:8px">Не знаете размеры? Отправьте как есть — производитель уточнит в чате или приедет на замер.</p>
  <div style="height:70px"></div>
  <div class="total"><div class="sp"><b>≈ ${rub(price(D))}</b><small>${pcs(D)} шт · ${area(D).toFixed(2)} м²</small></div><button class="btn main" onclick="doneSheet()">Готово</button></div>`;
}
function setSize(i, k, val) {
  let n = parseInt(String(val).replace(/\D/g, '')) || 0;
  if (k === 'q') n = Math.max(1, Math.min(n, 99)); else n = Math.max(50, Math.min(n, 2800));
  D.items[i][k] = n; route();
}
function presetSheet() {
  sheet(`<h3>Типовые наборы</h3><p class="hint">Подставим примерные размеры, потом поправите под себя.</p>
  ${PRESETS.map((p, i) => `<button class="opt" onclick="D.items=PRESETS[${i}].items.map(([h,w,q])=>({h,w,q}));closeSheet();route()"><div class="sp"><b>${p.n}</b><div class="s">${nFac(p.items.reduce((s, x) => s + x[2], 0))}</div></div>›</button>`).join('')}`);
}
function doneSheet() {
  sheet(`<h3>Проект готов</h3><p class="hint">≈ ${rub(price(D))} за ${pcs(D)} шт. Точную цену назовёт производитель.</p>
  <label class="f">Как назовём?</label><input class="in" id="pname" value="${esc(D.name || 'Кухня')}" maxlength="40">
  <button class="opt" onclick="saveDraft(true)"><div class="ic">${I.send.replace('currentColor', 'var(--acc)')}</div><div class="sp"><b>Отправить производителю</b><div class="s">Выберете кому — ответят в чате</div></div>›</button>
  <button class="opt" onclick="saveDraft(false)"><div class="ic">${I.proj}</div><div class="sp"><b>Сохранить себе</b><div class="s">Вернуться к нему можно в «Проектах»</div></div>›</button>
  <button class="opt" onclick="shareDraft()"><div class="ic">${I.chat}</div><div class="sp"><b>Показать в общем чате</b><div class="s">Спросить совета у мастеров</div></div>›</button>`);
}
function storeDraft() {
  const name = ($('#pname')?.value || '').trim() || 'Без названия';
  if (D.id) { Object.assign(PR(D.id), { name, model: D.model, color: D.color, cover: D.cover, items: D.items }); return PR(D.id); }
  const p = { id: 'p' + Date.now(), name, model: D.model, color: D.color, cover: D.cover, items: JSON.parse(JSON.stringify(D.items)), created: Date.now(), owner: S.role === 'pro' ? 'pro' : 'me', producer: null, stage: -1, client: 'Клиент с сайта' };
  S.projects.unshift(p); return p;
}
function saveDraft(send) {
  const p = storeDraft(); D = null; save();
  if (send) pickMaker(p.id); else { closeSheet(); toast('Сохранено в «Проектах»'); location.hash = 'project/' + p.id; }
}
function shareDraft() {
  const p = storeDraft(); D = null; save();
  const c = S.chats.find(x => x.id === 'common');
  c.msgs.push({ me: true, project: p.id, text: 'Собрал(а) вот такой вариант. Как вам?', at: Date.now() });
  save(); closeSheet(); location.hash = 'chat/common';
  botReply('common');
}
function pickMaker(pid) {
  const makers = PRODUCERS.filter(m => m.kind === 'Производство');
  sheet(`<h3>Кому отправить?</h3><p class="hint">Производители фасадов рядом с вами</p>
  ${makers.map(m => `<button class="opt" onclick="sendTo('${pid}','${m.id}')"><div class="ava" style="background:${m.color};width:38px;height:38px;font-size:14px">${initials(m.name)}</div><div class="sp"><b>${esc(m.name)}</b><div class="s">${m.city} · ★ ${m.rating} · ${m.days}</div></div>›</button>`).join('')}`);
}
function sendTo(pid, mid) {
  const p = PR(pid), m = P(mid);
  p.producer = mid; p.stage = 0; p.order = 'Ф-' + (++S.seq);
  let c = S.chats.find(x => x.kind === 'dm' && x.with === mid && x.project === pid);
  if (!c) { c = { id: 'c' + Date.now(), kind: 'dm', with: mid, project: pid, unread: 0, msgs: [] }; S.chats.unshift(c); }
  c.msgs.push({ me: true, project: pid, text: 'Здравствуйте! Посчитайте, пожалуйста, вот такой проект', at: Date.now() });
  c.msgs.push({ sys: true, text: `Заявка ${p.order} отправлена в «${m.name}»`, at: Date.now() });
  save(); closeSheet(); toast('Отправлено. Ответ придёт сюда');
  location.hash = 'chat/' + c.id;
  setTimeout(() => {
    c.msgs.push({ from: m.name.split(' —')[0], text: 'Добрый день! Получили, посмотрим размеры и сегодня напишем точную цену и срок.', at: Date.now() });
    save(); if (location.hash.includes(c.id)) route(); else { c.unread++; save(); tabs(); }
  }, 2500);
}

// ---------- мои проекты ----------
function stageTag(p) {
  if (p.stage < 0) return '<span class="tag">Черновик</span>';
  if (p.stage === 0) return '<span class="tag warn">Ждёт ответа</span>';
  if (p.stage >= stagesOf(p).length - 1) return '<span class="tag ok">Готово</span>';
  return `<span class="tag acc">${stagesOf(p)[p.stage].t}</span>`;
}
function vProjects(v) {
  bar('');
  const mine = S.projects.filter(p => p.owner === 'me');
  v.innerHTML = `<div class="sec"><h2 style="font-size:22px">Мои проекты</h2><button class="btn sm" onclick="D=null;location.hash='build'">+ Новый</button></div>
  ${mine.length ? `<div class="card list" style="padding:0 14px">${mine.map(p => `<a class="li" href="#project/${p.id}">
     <div style="width:46px;display:flex;justify-content:center">${thumb(p, 38, 48)}</div>
     <div class="sp"><div class="t">${esc(p.name)}</div><div class="s">${pcs(p)} шт · ≈ ${rub(price(p))}</div></div>${stageTag(p)}</a>`).join('')}</div>`
    : `<div class="empty"><b>Пока пусто</b>Соберите первый проект в конструкторе — он появится здесь.<br><br><a class="btn main" href="#build">Открыть конструктор</a></div>`}`;
}
function vProject(id) {
  const v = $('#view'), p = PR(id);
  if (!p) { bar('Проект', 'projects'); v.innerHTML = '<div class="empty"><b>Проект не найден</b></div>'; return; }
  const pro = S.role === 'pro';
  bar(esc(p.name), pro ? 'orders' : 'projects');
  const m = P(p.producer), chat = S.chats.find(c => c.kind === 'dm' && c.project === p.id);
  v.innerHTML = `
  <div class="stage"><div class="set">${setPreview(p)}</div></div>
  <div class="card" style="margin-top:12px">
    <dl class="kv"><dt>Модель</dt><dd>${M(p.model).name}, ${M(p.model).type.toLowerCase()}</dd>
    <dt>Цвет</dt><dd>${C(p.color).n} (${p.color})</dd><dt>Покрытие</dt><dd>${CV(p.cover).n}</dd>
    <dt>Фасадов</dt><dd>${pcs(p)} шт · ${area(p).toFixed(2)} м²</dd>
    <dt>Цена</dt><dd><b>≈ ${rub(price(p))}</b></dd></dl>
    <details style="margin-top:10px"><summary class="hint" style="cursor:pointer">Размеры</summary>
      ${p.items.map(i => `<div class="row" style="font-size:14px;padding:4px 0"><span>${i.h} × ${i.w} мм</span><span class="sp"></span><span class="muted">${i.q} шт</span></div>`).join('')}</details>
  </div>
  ${p.stage >= 0 ? `
  <div class="sec"><h2>Заказ ${p.order}</h2><span class="hint">${m ? esc(m.name) : ''}</span></div>
  <div class="card"><div class="bar2" style="margin-bottom:12px"><i style="width:${(p.stage + 1) / stagesOf(p).length * 100}%"></i></div>
    <div class="steps">${stagesOf(p).map((s, i) => `<div class="stp ${i < p.stage ? 'done' : i === p.stage ? 'cur' : 'todo'}"><div class="n">${i < p.stage ? '✓' : i + 1}</div><div><div class="t">${s.t}</div>${i === p.stage ? `<div class="d">${s.d}</div>` : ''}</div></div>`).join('')}</div></div>
  ${chat ? `<a class="btn main block" style="margin-top:12px" href="#chat/${chat.id}">Написать производителю</a>` : ''}`
  : `
  <button class="btn main block" style="margin-top:14px" onclick="pickMaker('${p.id}')">Отправить производителю</button>
  <button class="btn block" style="margin-top:8px" onclick="D=JSON.parse(JSON.stringify(PR('${p.id}')));D.type=M(D.model).type;location.hash='build'">Изменить</button>
  <button class="btn link block" style="margin-top:6px;color:var(--bad)" onclick="if(confirm('Удалить проект?')){S.projects=S.projects.filter(x=>x.id!=='${p.id}');save();location.hash='projects'}">Удалить</button>`}`;
}
