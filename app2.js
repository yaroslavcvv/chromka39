// ---------- чаты ----------
function chatMeta(c) {
  if (c.kind === 'group') return { title: c.title, color: c.color, sub: c.sub };
  if (S.role === 'pro') { const p = PR(c.project); return { title: p ? p.client : 'Клиент', color: '#6b6258', sub: p ? p.name : '' }; }
  const m = P(c.with); return { title: m ? m.name : 'Чат', color: m ? m.color : '#888', sub: c.project && PR(c.project) ? PR(c.project).name : '' };
}
function visibleChats() {
  // производитель видит чаты по своим заказам, заказчик — свои
  return S.chats.filter(c => c.kind === 'group' || (S.role === 'pro' ? c.with === 'yana' : true));
}
function chatListHTML(active) {
  const list = visibleChats().slice().sort((a, b) => (b.msgs.at(-1)?.at || 0) - (a.msgs.at(-1)?.at || 0));
  return `<div class="card list chatlist-in" style="padding:0 14px">${list.map(c => {
    const mt = chatMeta(c), last = c.msgs.at(-1) || {};
    const lastText = last.project && !last.text ? 'Проект' : (last.me ? 'Вы: ' : last.from && c.kind === 'group' ? last.from + ': ' : '') + (last.text || '');
    return `<a class="li ${c.id === active ? 'on' : ''}" href="#chat/${c.id}"><div class="ava" style="background:${mt.color}">${c.kind === 'group' ? '#' : initials(mt.title)}</div>
      <div class="sp" style="min-width:0"><div class="row"><span class="t sp" style="white-space:nowrap;overflow:hidden;text-overflow:ellipsis">${esc(mt.title)}</span><span class="s">${last.at ? when(last.at) : ''}</span></div>
      <div class="row"><span class="s sp" style="white-space:nowrap;overflow:hidden;text-overflow:ellipsis">${esc(lastText)}</span>${c.unread ? `<span class="tag" style="background:var(--acc);color:#fff;border-radius:10px">${c.unread}</span>` : ''}</div></div></a>`;
  }).join('')}</div>`;
}
function vChats(v) {
  bar('');
  if (WIDE()) {
    v.innerHTML = `<div class="chatwrap"><aside class="chatside"><div class="sec" style="margin-top:4px"><h2 style="font-size:22px">Чаты</h2></div>${chatListHTML()}</aside>
    <section class="chatmain"><div class="empty" style="margin:auto"><b>Выберите чат слева</b>В общем чате сидят мастера, дизайнеры и заказчики.<br>Можно спросить совета или показать свой проект.</div></section></div>`;
    return;
  }
  v.innerHTML = `<div class="sec"><h2 style="font-size:22px">Чаты</h2></div>
  ${chatListHTML()}
  <p class="hint" style="margin:12px 4px">В общем чате сидят мастера, дизайнеры и заказчики. Можно спросить совета или показать свой проект.</p>`;
}
function projectCard(pid) {
  const p = PR(pid); if (!p) return '';
  return `<a class="pcard" href="#${S.role === 'pro' && p.producer === 'yana' ? 'order' : 'project'}/${p.id}">${thumb(p, 30, 38)}<div style="min-width:0"><b style="font-size:14px">${esc(p.name)}</b><div class="hint">${pcs(p)} шт · ${C(p.color).n} · ≈ ${rub(price(p))}</div></div></a>`;
}
function vChat(id) {
  const v = $('#view'), c = S.chats.find(x => x.id === id);
  if (!c) { bar('Чат', 'chats'); v.innerHTML = '<div class="empty"><b>Чат не найден</b></div>'; return; }
  c.unread = 0; save(); tabs('chats');
  const mt = chatMeta(c);
  bar(`<span style="display:flex;flex-direction:column;line-height:1.2"><span>${esc(mt.title)}</span><span class="hint" style="font-weight:400">${esc(mt.sub || '')}</span></span>`, 'chats');
  $('#tabs').style.display = 'none';
  let lastDay = '';
  const meName = S.role === 'pro' ? 'Яна' : null;
  const wide = WIDE();
  v.innerHTML = (wide ? `<div class="chatwrap"><aside class="chatside"><div class="sec" style="margin-top:4px"><h2 style="font-size:22px">Чаты</h2></div>${chatListHTML(id)}</aside><section class="chatmain"><div class="chathead"><div class="ava" style="background:${mt.color};width:38px;height:38px;font-size:14px">${c.kind === 'group' ? '#' : initials(mt.title)}</div><div><b>${esc(mt.title)}</b><div class="hint">${esc(mt.sub || '')}</div></div></div>` : '') + `<div class="msgs" id="msgs">${c.msgs.map(m => {
    const day = new Date(m.at).toLocaleDateString('ru-RU', { day: 'numeric', month: 'long' });
    const dayHtml = day !== lastDay ? `<div class="day">${day}</div>` : ''; lastDay = day;
    if (m.sys) return dayHtml + `<div class="msg sys">${esc(m.text)}</div>`;
    // для производителя «свои» — это сообщения от Яны
    const mine = S.role === 'pro' ? (m.from === meName) : m.me;
    const who = !mine && (c.kind === 'group' || S.role === 'pro') ? `<div class="who">${esc(m.me ? (S.role === 'pro' ? chatMeta(c).title : 'Вы') : m.from)}</div>` : '';
    return dayHtml + `<div class="msg ${mine ? 'me' : ''}">${who}${m.project ? projectCard(m.project) : ''}${m.text ? esc(m.text).replace(/\n/g, '<br>') : ''}<div class="tm">${new Date(m.at).toLocaleTimeString('ru-RU', { hour: '2-digit', minute: '2-digit' })}</div></div>`;
  }).join('')}</div>
  <div class="composer">
    <button class="att" onclick="attachSheet('${c.id}')" aria-label="Прикрепить проект">${I.clip}</button>
    <textarea id="txt" rows="1" placeholder="Сообщение" oninput="this.style.height='auto';this.style.height=this.scrollHeight+'px'" onkeydown="if(event.key==='Enter'&&!event.shiftKey){event.preventDefault();sendMsg('${c.id}')}"></textarea>
    <button class="send" onclick="sendMsg('${c.id}')" aria-label="Отправить">${I.send}</button>
  </div>` + (wide ? '</section></div>' : '');
  if (wide) { bar(''); const m = $('#msgs'); m.scrollTop = m.scrollHeight; $('#txt')?.focus(); }
  else window.scrollTo(0, document.body.scrollHeight);
}
function sendMsg(cid, project) {
  const t = ($('#txt')?.value || '').trim();
  if (!t && !project) return;
  const c = S.chats.find(x => x.id === cid);
  c.msgs.push(S.role === 'pro' ? { from: 'Яна', text: t, project, at: Date.now() } : { me: true, text: t, project, at: Date.now() });
  save(); route();
  if (S.role !== 'pro') botReply(cid);
}
function attachSheet(cid) {
  const mine = S.projects.filter(p => S.role === 'pro' ? p.producer === 'yana' : p.owner === 'me');
  sheet(`<h3>Прикрепить проект</h3>${mine.map(p => `<button class="opt" onclick="closeSheet();sendMsg('${cid}','${p.id}')">${thumb(p, 30, 38)}<div class="sp"><b>${esc(p.name)}</b><div class="s">${pcs(p)} шт · ≈ ${rub(price(p))}</div></div></button>`).join('') || '<p class="hint">Проектов пока нет</p>'}
  <button class="opt" onclick="closeSheet();toast('Фото и файлы появятся в рабочей версии')"><div class="ic">${I.clip}</div><div class="sp"><b>Фото или чертёж</b><div class="s">JPG, PDF, таблица</div></div></button>`);
}
// имитация живых ответов — только для показа макета
const GROUP_REPLIES = [
  ['Мастерская «Дуб»', 'Хороший вариант. Я бы ручки взял потемнее под такой цвет'],
  ['Анна, дизайнер', 'Красиво получается! Если кухня светлая — патина смотрится очень тепло'],
  ['Игорь', 'Размеры норм, только проверьте, что под мойкой фасад не мешает сифону'],
  ['Цех «МДФ‑39»', 'Можем посчитать, если интересно — напишите нам в личку']
];
function botReply(cid) {
  const c = S.chats.find(x => x.id === cid);
  setTimeout(() => {
    if (c.kind === 'group') { const [from, text] = GROUP_REPLIES[Math.floor(Math.random() * GROUP_REPLIES.length)]; c.msgs.push({ from, text, at: Date.now() }); }
    else { const m = P(c.with); c.msgs.push({ from: m.name.split(' —')[0], text: 'Понял вас, сейчас уточню и отвечу.', at: Date.now() }); }
    if (location.hash === '#chat/' + cid) { save(); route(); } else { c.unread = (c.unread || 0) + 1; save(); tabs(); }
  }, 1800 + Math.random() * 1500);
}

// ---------- каталог: производители и мастера ----------
let MK = 'Все';
function vMarket(v) {
  bar('');
  const kinds = ['Все', 'Производство', 'Дизайнер', 'Сборщик'];
  const list = PRODUCERS.filter(p => MK === 'Все' || p.kind === MK);
  v.innerHTML = `<div class="sec"><h2 style="font-size:22px">Каталог</h2></div>
  <input class="in" placeholder="Город" value="Калининград" style="margin-bottom:10px">
  <div class="chips">${kinds.map(k => `<button class="chip ${MK === k ? 'on' : ''}" onclick="MK='${k}';route()">${k === 'Производство' ? 'Производители' : k === 'Дизайнер' ? 'Дизайнеры' : k === 'Сборщик' ? 'Сборщики' : k}</button>`).join('')}</div>
  <div style="margin-top:12px;display:grid;gap:10px">${list.map(p => `<a class="card row" href="#maker/${p.id}" style="align-items:flex-start">
    <div class="ava" style="background:${p.color}">${initials(p.name)}</div>
    <div class="sp"><b>${esc(p.name)}</b><div class="hint">${p.kind} · ${p.city}</div><div style="font-size:14px;margin-top:4px">${esc(p.about)}</div>
    <div class="row" style="margin-top:6px;font-size:13px"><span>★ ${p.rating}</span><span class="muted">${p.reviews} отзывов</span>${p.days ? `<span class="muted">· ${p.days}</span>` : ''}</div></div></a>`).join('')}</div>
  <div class="card" style="margin-top:14px;background:var(--soft);border:0"><b>Вы делаете мебель или фасады?</b><div class="hint" style="margin:4px 0 10px">Добавьте себя в каталог — клиенты будут присылать проекты прямо из конструктора.</div><button class="btn sm" onclick="S.role='pro';save();location.hash='me'">Добавить себя</button></div>`;
}
function vMaker(id) {
  const v = $('#view'), p = P(id);
  if (!p) { bar('Каталог', 'market'); v.innerHTML = '<div class="empty"><b>Не найдено</b>Возможно, ссылка устарела. Откройте каталог.</div>'; return; }
  bar(esc(p.name), 'market');
  const isMaker = p.kind === 'Производство';
  v.innerHTML = `<div class="card" style="text-align:center;padding:22px 14px">
    <div class="ava" style="background:${p.color};width:72px;height:72px;font-size:24px;margin:0 auto 10px">${initials(p.name)}</div>
    <b style="font-size:19px">${esc(p.name)}</b><div class="hint">${p.kind} · ${p.city}</div>
    <div class="row" style="justify-content:center;margin-top:8px;font-size:14px"><span>★ ${p.rating}</span><span class="muted">${p.reviews} отзывов</span></div>
    <p style="margin-top:12px;font-size:15px">${esc(p.about)}</p></div>
  ${isMaker ? `<div class="card" style="margin-top:10px"><dl class="kv"><dt>Срок</dt><dd>${p.days}</dd><dt>Цвета</dt><dd>Любой RAL</dd><dt>Замер</dt><dd>По договорённости</dd></dl></div>` : ''}
  <div style="display:grid;gap:8px;margin-top:12px">
    ${isMaker ? `<button class="btn main block" onclick="D=null;location.hash='build';toast('Соберите проект — потом выберите «${esc(p.name.split(' —')[0])}»')">Собрать проект и отправить</button>` : ''}
    <button class="btn block" onclick="openDm('${p.id}')">Написать</button>
    <a class="btn block" href="tel:${p.phone.replace(/[^\d+]/g, '')}">Позвонить</a>
  </div>
  <div class="sec"><h2>Отзывы</h2></div>
  <div class="card list" style="padding:0 14px">
    <div class="li" style="display:block"><div class="row"><b style="font-size:14px">Светлана</b><span class="sp"></span><span class="hint">★ 5</span></div><div style="font-size:14px">Сделали быстрее, чем обещали. Цвет один в один с образцом.</div></div>
    <div class="li" style="display:block"><div class="row"><b style="font-size:14px">Дмитрий</b><span class="sp"></span><span class="hint">★ 5</span></div><div style="font-size:14px">Отвечали в чате по каждому вопросу, фото с этапов присылали.</div></div>
  </div>`;
}
function openDm(mid) {
  let c = S.chats.find(x => x.kind === 'dm' && x.with === mid && !x.project);
  if (!c) { c = { id: 'c' + Date.now(), kind: 'dm', with: mid, unread: 0, msgs: [] }; S.chats.unshift(c); save(); }
  location.hash = 'chat/' + c.id;
}

// ---------- профиль ----------
function vMe(v) {
  bar('');
  const pro = S.role === 'pro';
  v.innerHTML = `<div class="sec"><h2 style="font-size:22px">Профиль</h2></div>
  <div class="card row"><div class="ava" style="background:${pro ? '#8a6a45' : '#2f5d50'}">${pro ? 'Я' : 'В'}</div><div class="sp"><b>${pro ? 'Яна — мебельные фасады' : 'Гость'}</b><div class="hint">${pro ? 'Производство · Калининград' : 'Войдите, чтобы проекты не потерялись'}</div></div></div>
  ${pro ? '' : `<button class="btn main block" style="margin-top:10px" onclick="toast('Вход по номеру телефона — в рабочей версии')">Войти по номеру телефона</button>`}
  <div class="sec"><h2>Кто вы</h2></div>
  <div class="chips"><button class="chip ${!pro ? 'on' : ''}" onclick="S.role='client';save();route()">Заказчик</button><button class="chip ${pro ? 'on' : ''}" onclick="S.role='pro';save();route()">Делаю мебель / фасады</button></div>
  <p class="hint" style="margin-top:6px">${pro ? 'Вам приходят проекты из конструктора, вы ведёте заказы по этапам.' : 'Вы собираете фасады и отправляете производителям.'}</p>
  <div class="card list" style="padding:0 14px;margin-top:14px">
    <a class="li" href="#plans"><div class="sp"><div class="t">Тарифы</div><div class="s">Сейчас всё бесплатно</div></div>›</a>
    ${pro ? `<a class="li" href="#maker/yana"><div class="sp"><div class="t">Моя страница в каталоге</div><div class="s">Как вас видят клиенты</div></div>›</a>
    <button class="li" style="width:100%;background:none;border-left:0;border-right:0;border-bottom:0;text-align:left" onclick="location.hash='price'"><div class="sp"><div class="t">Мой прайс и модели</div><div class="s">${priceInfo() ? 'Ваш прайс загружен' : 'Сейчас примерные цены — загрузите свой'} · фото и текстуры</div></div>›</button>` : ''}
    <a class="li" href="#chat/common"><div class="sp"><div class="t">Общий чат</div><div class="s">Вопросы, советы, примеры работ</div></div>›</a>
    <button class="li" style="width:100%;background:none;border-left:0;border-right:0;border-bottom:0;text-align:left" onclick="openDm('yana')"><div class="sp"><div class="t">Написать в поддержку</div><div class="s">Ответим в течение дня</div></div>›</button>
  </div>
  <button class="btn link block" style="margin-top:16px;color:var(--muted)" onclick="if(confirm('Сбросить все данные макета?'))resetAll()">Сбросить демо-данные</button>`;
}
function vPlans(v) {
  bar('Тарифы', 'me');
  v.innerHTML = `<p style="margin:4px 0 14px">Пока мы запускаемся, всё работает бесплатно. Платные тарифы появятся позже — и только для тех, кто зарабатывает на заказах.</p>
  ${PLANS.map(p => `<div class="plan ${p.id === 'free' ? 'cur' : ''}"><div class="row"><h4 class="sp">${p.n}</h4>${p.id === 'free' ? '<span class="tag ok">Сейчас у вас</span>' : '<span class="tag">Скоро</span>'}</div>
    <div class="pr">${p.pr}</div><div class="hint" style="margin-bottom:8px">${p.note}</div><ul>${p.f.map(x => `<li>${x}</li>`).join('')}</ul></div>`).join('')}
  <p class="hint" style="text-align:center">Заказчикам конструктор и чаты — бесплатно всегда.</p>`;
}

// ---------- кабинет производителя: заказы (CRM) ----------
let OF = 'Все';
function vOrders(v) {
  bar('');
  const all = S.projects.filter(p => p.producer === 'yana');
  const fresh = all.filter(p => p.stage === 0).length, work = all.filter(p => p.stage > 0 && p.stage < 6).length, done = all.filter(p => p.stage === 6).length;
  const filters = { 'Все': () => true, 'Новые': p => p.stage === 0, 'В работе': p => p.stage > 0 && p.stage < 6, 'Готовы': p => p.stage === 6 };
  const list = all.filter(filters[OF]);
  v.innerHTML = `<div class="sec"><h2 style="font-size:22px">Заказы</h2><button class="btn sm" onclick="importParts()">Загрузить из Базиса</button></div>
  <div style="display:grid;grid-template-columns:repeat(3,1fr);gap:8px">
    <div class="card" style="padding:12px"><div class="hint">Новые</div><b style="font-size:22px">${fresh}</b></div>
    <div class="card" style="padding:12px"><div class="hint">В работе</div><b style="font-size:22px">${work}</b></div>
    <div class="card" style="padding:12px"><div class="hint">Готовы</div><b style="font-size:22px">${done}</b></div></div>
  <div class="chips" style="margin-top:12px">${Object.keys(filters).map(k => `<button class="chip ${OF === k ? 'on' : ''}" onclick="OF='${k}';route()">${k}</button>`).join('')}</div>
  <div class="card list" style="padding:0 14px;margin-top:10px">${list.map(p => `<a class="li" href="#order/${p.id}">
    <div style="width:42px;display:flex;justify-content:center">${thumb(p, 34, 43)}</div>
    <div class="sp" style="min-width:0"><div class="t">${esc(p.client)}</div><div class="s">${p.order} · ${pcs(p)} шт · ${rub(price(p))}</div></div>${stageTag(p)}</a>`).join('') || '<div class="empty">Здесь пусто</div>'}</div>
  <p class="hint" style="margin:12px 4px">Заказы приходят, когда клиент собирает фасады в конструкторе и выбирает вас.</p>`;
}
function vOrder(id) {
  const v = $('#view'), p = PR(id);
  if (!p) { bar('Заказ', 'orders'); v.innerHTML = '<div class="empty"><b>Не найден</b></div>'; return; }
  bar(`${p.order} · ${esc(p.client)}`, 'orders');
  const chat = S.chats.find(c => c.kind === 'dm' && c.project === p.id);
  v.innerHTML = `
  <div class="card row"><div style="width:52px;display:flex;justify-content:center">${thumb(p, 44, 56)}</div>
    <div class="sp"><b>${esc(p.name)}</b><div class="hint">${M(p.model).name} · ${C(p.color).n} · ${CV(p.cover).n.toLowerCase()}</div><div style="margin-top:2px"><b>${rub(price(p))}</b> <span class="hint">· ${pcs(p)} шт · ${area(p).toFixed(2)} м²</span></div></div></div>
  <div class="card" style="margin-top:10px"><b style="font-size:14px">Размеры для цеха</b>
    ${p.items.map(i => `<div class="row" style="font-size:14px;padding:4px 0;border-bottom:1px solid var(--line)"><span>${i.h} × ${i.w} мм</span><span class="sp"></span><span>${i.q} шт</span></div>`).join('')}</div>
  <div class="sec"><h2>Этапы</h2><span class="hint">клиент видит их у себя</span></div>
  <div class="card"><div class="steps">${stagesOf(p).map((s, i) => `<div class="stp ${i < p.stage ? 'done' : i === p.stage ? 'cur' : 'todo'}" onclick="if(${i}!==PR('${p.id}').stage&&confirm('Поставить этап «${s.t}»?'))setStage('${p.id}',${i})" style="cursor:pointer"><div class="n">${i < p.stage ? '✓' : i + 1}</div><div><div class="t">${s.t}</div></div></div>`).join('')}</div>
    ${p.stage < 6 ? `<button class="btn main block" style="margin-top:10px" onclick="setStage('${p.id}',${p.stage + 1})">${p.stage === 0 ? 'Принять в работу' : 'Следующий этап: ' + stagesOf(p)[p.stage + 1].t}</button>` : '<p class="hint" style="margin-top:8px">Заказ готов, клиент получил уведомление.</p>'}</div>
  <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-top:12px">
    ${chat ? `<a class="btn" href="#chat/${chat.id}">Чат с клиентом</a>` : `<button class="btn" onclick="toast('Клиент отправил заявку без чата')">Чат с клиентом</button>`}
    <button class="btn" onclick="toast('КП в PDF — в рабочей версии')">КП клиенту</button></div>`;
}
function setStage(pid, i) {
  const p = PR(pid); p.stage = i;
  const chat = S.chats.find(c => c.kind === 'dm' && c.project === pid);
  if (chat) { chat.msgs.push({ sys: true, text: i === 6 ? `Заказ ${p.order} готов — можно забирать` : 'Этап: ' + stagesOf(p)[i].t, at: Date.now() }); }
  save(); toast(i === 6 ? 'Готово. Клиент получит уведомление' : 'Этап: ' + stagesOf(p)[i].t); route();
}

// заказ из конструктора мебели: цех видит чертёж с размерами
const _vOrderBase = vOrder;
vOrder = function (id) {
  _vOrderBase(id);
  const p = PR(id);
  if (p && (p.cfg || p.parts)) $('#view .card')?.insertAdjacentHTML('afterend', `<a class="btn block" style="margin-top:12px" href="#parts/${id}">Детали и раскрой${p.parts ? ' · из Базиса' : ''}</a>`);
  if (p && p.cfg) $('#view .card')?.insertAdjacentHTML('afterend', `<div class="scheme" style="margin-top:12px"><div class="row" style="margin-bottom:6px"><b class="sp">Чертёж</b><button class="btn sm" onclick="printKP(PR('${id}').cfg, PR('${id}').name)">PDF</button></div><div class="svgwrap">${renderFront(p.cfg, 'draw')}</div></div>`);
};
// route() вызывается в конце crm.js
