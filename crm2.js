// Деньги цеха, свои этапы, быстрая цена, QR-бирки, кнопка «Создать» и быстрый старт.
// Подключается после crm.js и запускает приложение.

// ---------- деньги: оплаты и расходы ----------
const EXP_CATS = ['Материалы', 'Фурнитура', 'Работа', 'Доставка', 'Аренда', 'Реклама', 'Прочее'];
const CAT_COL = { 'Материалы': '#f97316', 'Фурнитура': '#8b5cf6', 'Работа': '#0ea5e9', 'Доставка': '#14b8a6', 'Аренда': '#64748b', 'Реклама': '#ec4899', 'Прочее': '#9aa0ae' };
const expOf = p => (p.exps || []).reduce((a, x) => a + (+x.sum || 0), 0);
const signed = n => (n < 0 ? '− ' : '') + rubx(Math.abs(n));
// дата из поля: тот же день — время не трогаем, сегодня — сейчас, другой день — полдень
function atOf(ymd, keep) {
  if (!ymd) return keep || Date.now();
  if (keep && ymdOf(keep) === ymd) return keep;
  if (ymd === ymdOf(Date.now())) return Date.now();
  return new Date(ymd + 'T12:00').getTime();
}
// одна строка операции: в карточке заказа и на странице «Деньги»
function opLine(o, inOrder) {
  const pay = o.k === 'pay', t = pay ? o.n || 'Оплата' : o.cat || 'Расход';
  const sub = [dmyOf(o.at), inOrder ? '' : o.p ? `${o.p.order} · ${o.p.client || ''}` : 'Общие расходы цеха', !pay && o.n ? o.n : ''].filter(Boolean).join(' · ');
  const js = pay ? `paySheet('${o.p.id}',${o.i})` : `expSheet(${o.p ? `'${o.p.id}'` : 'null'},${o.i})`;
  return `<button class="op" onclick="${js}"><span class="opi ${pay ? 'pay' : 'exp'}">${pay ? I.down : I.up}</span><span class="sp"><span class="t ell">${esc(t)}</span><span class="s ell">${esc(sub)}</span></span><b class="${pay ? 'okc' : ''}">${pay ? '+' : '−'} ${rubx(o.sum)}</b></button>`;
}
function moneyCard(p) {
  if (!can('money')) return `<div class="sec"><h2>Деньги</h2></div><div class="card lockc"><div class="fi c" style="--c:#22c55e">${I.money}</div><div class="sp"><b>Оплаты, расходы и прибыль</b><div class="hint">Сколько заплатил клиент, сколько ушло на материалы и сколько вы заработали — на тарифе «Мастер».</div></div><button class="btn sm" onclick="upsell('money')">Открыть</button></div>`;
  const sum = orderSum(p), paid = paidOf(p), debt = Math.max(0, sum - paid), out = expOf(p), prof = sum - out;
  const ops = [...(p.pays || []).map((x, i) => ({ ...x, k: 'pay', i, p })), ...(p.exps || []).map((x, i) => ({ ...x, k: 'exp', i, p }))].sort((a, b) => b.at - a.at);
  return `<div class="sec"><h2>Деньги</h2>${sum ? '' : `<button class="btn link" onclick="editOrderSheet('${p.id}')">Указать сумму</button>`}</div>
  <div class="card mcard">
    <div class="m3"><div><span>Сумма</span><b>${sum ? rubx(sum) : '—'}</b></div><div><span>Оплачено</span><b class="okc">${rubx(paid)}</b></div><div><span>Остаток</span><b class="${debt ? 'badc' : ''}">${rubx(debt)}</b></div></div>
    <div class="pbar"><i style="width:${sum ? Math.min(100, paid / sum * 100) : 0}%"></i></div>
    <div class="m3 m3b"><div><span>Расходы</span><b>${rubx(out)}</b></div><div><span>Прибыль</span><b class="${prof < 0 ? 'badc' : ''}">${sum && out ? signed(prof) : '—'}</b></div><div><span>Маржа</span><b>${sum && out ? Math.round(prof / sum * 100) + '%' : '—'}</b></div></div>
    ${ops.length ? `<div class="ops">${ops.map(o => opLine(o, true)).join('')}</div>` : '<p class="hint" style="margin:12px 0 0">Записывайте предоплату и расходы на материалы — прибыль по заказу посчитается сама.</p>'}
    <div class="row" style="gap:8px;margin-top:12px"><button class="btn sm sp" onclick="paySheet('${p.id}')">+ Оплата</button><button class="btn sm sp" onclick="expSheet('${p.id}')">+ Расход</button></div>
  </div>`;
}
function paySheet(pid, idx) {
  if (!can('money')) { upsell('money'); return; }
  const p = PR(pid), x = idx != null ? p.pays[idx] : null, debt = debtOf(p), first = !(p.pays || []).length;
  const n0 = x ? x.n || 'Оплата' : first ? 'Предоплата' : 'Доплата';
  const names = [...new Set(['Предоплата', 'Доплата', 'Окончательный расчёт', n0])];
  sheet(`<h3>${x ? 'Оплата' : 'Новая оплата'} · ${p.order}</h3><p class="hint">${esc(p.client || '')} · сумма заказа ${orderSum(p) ? rubx(orderSum(p)) : 'не указана'}${debt && !x ? ' · осталось ' + rubx(debt) : ''}</p>
  <label class="f">Сколько получили, ₽</label><input class="in big" id="pay-sum" inputmode="numeric" value="${x ? x.sum : debt ? (first ? Math.round(debt / 200) * 100 : Math.round(debt)) : ''}" placeholder="0">
  <label class="f">За что</label><div class="chips wrap" id="pay-n">${names.map(t => `<button class="chip ${t === n0 ? 'on' : ''}" onclick="pickOne(this)">${esc(t)}</button>`).join('')}</div>
  <label class="f">Когда</label><input class="in" type="date" id="pay-at" value="${ymdOf(x ? x.at : Date.now())}">
  <button class="btn main block" style="margin-top:16px" onclick="paySave('${pid}'${x ? ',' + idx : ''})">${x ? 'Сохранить' : 'Записать оплату'}</button>
  ${x ? `<button class="btn link block" style="margin-top:6px;color:var(--bad)" onclick="payDel('${pid}',${idx})">Удалить оплату</button>` : ''}`);
}
function paySave(pid, idx) {
  const p = PR(pid), sum = Math.round(toNum($('#pay-sum').value));
  if (!(sum > 0)) { toast('Впишите сумму'); return; }
  const n = $('#pay-n .chip.on')?.textContent || 'Оплата';
  p.pays = p.pays || [];
  if (idx != null) { const x = p.pays[idx]; Object.assign(x, { sum, n, at: atOf($('#pay-at').value, x.at) }); logTo(p, `Оплата изменена: ${n}, ${rubx(sum)}`); }
  else { p.pays.push({ at: atOf($('#pay-at').value), sum, n }); logTo(p, `${n}: ${rubx(sum)}`); }
  save(); closeSheet(); route(); toast(idx != null ? 'Сохранено' : 'Оплата записана');
}
function payDel(pid, idx) {
  const p = PR(pid), x = p.pays[idx];
  if (!confirm(`Удалить оплату ${rubx(x.sum)}?`)) return;
  p.pays.splice(idx, 1); logTo(p, `Удалена оплата ${rubx(x.sum)}`);
  save(); closeSheet(); route(); toast('Оплата удалена');
}
// «Записать оплату» из кнопки «Создать» и со страницы «Деньги»: сначала выбираем заказ
function payPick() {
  if (!can('money')) { upsell('money'); return; }
  const list = activeOrders().sort((a, b) => debtOf(b) - debtOf(a));
  sheet(`<h3>Записать оплату</h3><p class="hint">От какого клиента?</p>
  ${list.map(p => `<button class="opt" onclick="paySheet('${p.id}')"><div class="sp" style="min-width:0"><b class="ell">${esc(p.client || 'Клиент')}</b><div class="hint ell">${p.order} · ${esc(p.name)}</div></div><span class="hint nw">${debtOf(p) ? 'ост. ' + short(debtOf(p)) : orderSum(p) ? 'оплачен' : 'без суммы'}</span></button>`).join('') || '<div class="empty">Нет заказов в работе</div>'}`);
}
function expSheet(pid, idx) {
  if (!can('money')) { upsell('money'); return; }
  const p = pid ? PR(pid) : null, list = p ? p.exps || [] : S.exps || [], x = idx != null ? list[idx] : null;
  const cat = x ? x.cat : p ? 'Материалы' : 'Аренда', orders = activeOrders();
  if (p && !orders.includes(p)) orders.unshift(p);
  const arg = p ? `'${p.id}'` : 'null';
  sheet(`<h3>${x ? 'Расход' : 'Новый расход'}</h3><p class="hint">${p ? `${p.order} · ${esc(p.client || '')}` : 'Общие расходы цеха: аренда, реклама, инструмент'}</p>
  <label class="f">Сколько потратили, ₽</label><input class="in big" id="ex-sum" inputmode="numeric" value="${x ? x.sum : ''}" placeholder="0">
  <label class="f">На что</label><div class="chips wrap" id="ex-cat">${EXP_CATS.map(c => `<button class="chip ${c === cat ? 'on' : ''}" onclick="pickOne(this)">${c}</button>`).join('')}</div>
  <label class="f">Комментарий</label><input class="in" id="ex-n" value="${esc(x ? x.n || '' : '')}" placeholder="Например: ЛДСП Egger, 4 листа">
  <div class="two"><div><label class="f">Заказ</label><select class="in" id="ex-o"><option value="">Общие расходы цеха</option>${orders.map(o => `<option value="${o.id}" ${p && o.id === p.id ? 'selected' : ''}>${o.order} · ${esc(o.client || '')}</option>`).join('')}</select></div>
    <div><label class="f">Когда</label><input class="in" type="date" id="ex-at" value="${ymdOf(x ? x.at : Date.now())}"></div></div>
  <button class="btn main block" style="margin-top:16px" onclick="expSave(${arg}${x ? ',' + idx : ''})">${x ? 'Сохранить' : 'Записать расход'}</button>
  ${x ? `<button class="btn link block" style="margin-top:6px;color:var(--bad)" onclick="expDel(${arg},${idx})">Удалить расход</button>` : ''}`);
}
function expSave(pid, idx) {
  const sum = Math.round(toNum($('#ex-sum').value));
  if (!(sum > 0)) { toast('Впишите сумму'); return; }
  const cat = $('#ex-cat .chip.on')?.textContent || 'Прочее', n = $('#ex-n').value.trim(), to = $('#ex-o').value;
  const src = pid ? (PR(pid).exps = PR(pid).exps || []) : (S.exps = S.exps || []);
  const old = idx != null ? src.splice(idx, 1)[0] : null;
  const e = { at: atOf($('#ex-at').value, old && old.at), sum, cat, n }, dst = to ? PR(to) : null;
  if (dst) { (dst.exps = dst.exps || []).push(e); logTo(dst, `${old ? 'Расход изменён' : 'Расход'}: ${cat}, ${rubx(sum)}`); }
  else (S.exps = S.exps || []).push(e);
  save(); closeSheet(); route(); toast(old ? 'Сохранено' : 'Расход записан');
}
function expDel(pid, idx) {
  const list = pid ? PR(pid).exps : S.exps, x = list[idx];
  if (!confirm(`Удалить расход ${rubx(x.sum)}?`)) return;
  list.splice(idx, 1); save(); closeSheet(); route(); toast('Расход удалён');
}

// ---------- страница «Деньги» ----------
let MP = 'm', MOPS = 12, MDEB = 5;
const PERIODS = [['m', 'Этот месяц'], ['pm', 'Прошлый месяц'], ['q', '3 месяца'], ['y', 'Этот год'], ['all', 'Всё время']];
function periodOf(k) {
  const d = new Date(), y = d.getFullYear(), m = d.getMonth();
  if (k === 'm') return [new Date(y, m, 1).getTime(), Infinity];
  if (k === 'pm') return [new Date(y, m - 1, 1).getTime(), new Date(y, m, 1).getTime()];
  if (k === 'q') return [new Date(y, m - 2, 1).getTime(), Infinity];
  if (k === 'y') return [new Date(y, 0, 1).getTime(), Infinity];
  return [0, Infinity];
}
const periodName = k => (PERIODS.find(x => x[0] === k) || PERIODS[0])[1];
function periodText(k) {
  const [f, t] = periodOf(k), d = x => new Date(x).toLocaleDateString('ru-RU', { day: 'numeric', month: 'long', year: 'numeric' });
  return k === 'all' ? 'За всё время' : `${d(f)} — ${d(t === Infinity ? Date.now() : t - 1)}`;
}
function allOps() {
  const ops = [];
  myOrders().forEach(p => {
    (p.pays || []).forEach((x, i) => ops.push({ ...x, k: 'pay', i, p }));
    (p.exps || []).forEach((x, i) => ops.push({ ...x, k: 'exp', i, p }));
  });
  (S.exps || []).forEach((x, i) => ops.push({ ...x, k: 'exp', i, p: null }));
  return ops.sort((a, b) => b.at - a.at);
}
function moneyStats(k) {
  const [from, to] = periodOf(k), inP = t => t >= from && t < to;
  const ops = allOps().filter(o => inP(o.at)), pays = ops.filter(o => o.k === 'pay'), exps = ops.filter(o => o.k === 'exp');
  const cats = {}; exps.forEach(o => { const c = o.cat || 'Прочее'; cats[c] = (cats[c] || 0) + o.sum; });
  const orders = myOrders().filter(p => !isDone(p) || inP(p.doneAt || p.created) || ops.some(o => o.p === p));
  return { from, to, ops, pays, exps, sIn: pays.reduce((a, o) => a + o.sum, 0), sOut: exps.reduce((a, o) => a + o.sum, 0), cats, orders };
}
// обращение по имени, только если первое слово похоже на имя («Семья Гусевых», «ООО …» — без имени)
const hiName = c => { const w = String(c || '').trim().split(/\s+/)[0]; return !w || w.length < 2 || /^(семья|ооо|ип|ао|зао|оао|клиент|компания|фирма)$/i.test(w) ? '' : ', ' + w; };
const remindText = p => `Здравствуйте${hiName(p.client)}! Это ${company().name}. По заказу ${p.order} осталось оплатить ${rubx(debtOf(p))}. Спасибо!`;
function vMoney(v) {
  const top = pageTop('Деньги', 'Приходы, расходы и прибыль', can('money') ? '<button class="btn sm main" onclick="expSheet(null)">+ Расход</button>' : '');
  if (!can('money')) { v.innerHTML = top + lockedMoney(); return; }
  const st = moneyStats(MP), prof = st.sIn - st.sOut;
  const debts = activeOrders().filter(p => orderSum(p) && debtOf(p) > 0).sort((a, b) => debtOf(b) - debtOf(a)), debtSum = debts.reduce((a, p) => a + debtOf(p), 0);
  const cats = Object.entries(st.cats).sort((a, b) => b[1] - a[1]), catMax = cats.length ? cats[0][1] : 1;
  const rows = st.orders.map(p => { const s = orderSum(p), e = expOf(p); return { p, s, e, pr: s - e }; }).filter(r => r.s || r.e).sort((a, b) => (!!b.e - !!a.e) || b.pr - a.pr);
  v.innerHTML = top + `
  <div class="chips">${PERIODS.map(([k, n]) => `<button class="chip ${MP === k ? 'on' : ''}" onclick="MP='${k}';MOPS=12;route()">${n}</button>`).join('')}</div>
  <div class="mk">
    <div class="mkc"><span class="kl"><i style="background:var(--ok)"></i>Пришло</span><b>${rubx(st.sIn)}</b><small>${plural(st.pays.length, 'оплата', 'оплаты', 'оплат')}</small></div>
    <div class="mkc"><span class="kl"><i style="background:#f97316"></i>Ушло</span><b>${rubx(st.sOut)}</b><small>${plural(st.exps.length, 'расход', 'расхода', 'расходов')}</small></div>
    <div class="mkc hl"><span class="kl"><i style="background:var(--acc)"></i>Прибыль</span><b class="${prof < 0 ? 'badc' : ''}">${signed(prof)}</b><small>${st.sIn ? 'маржа ' + Math.round(prof / st.sIn * 100) + '%' : 'приход − расход'}</small></div>
  </div>
  <div class="money2"><div>
    <div class="sec"><h2>Должны клиенты</h2><span class="hint">${debtSum ? rubx(debtSum) : ''}</span></div>
    ${debts.length ? `<div class="card list debt">${debts.slice(0, MDEB).map(p => `<div class="li"><a class="sp" href="#order/${p.id}"><div class="t ell">${esc(p.client || 'Клиент')}</div><div class="s ell">${p.order} · оплачено ${Math.round(paidOf(p) / orderSum(p) * 100)}%</div></a><b class="amt">${rubx(debtOf(p))}</b>${p.phone ? `<a class="iconbtn wa" href="${waOf(p.phone, remindText(p))}" target="_blank" rel="noopener" title="Напомнить в WhatsApp" aria-label="Напомнить в WhatsApp">${I.wa}</a>` : ''}</div>`).join('')}${debts.length > MDEB ? `<button class="btn link block" onclick="MDEB=99;route()">Показать всех · ${debts.length}</button>` : ''}</div>` : '<div class="card hint">Все клиенты рассчитались.</div>'}
    <div class="sec"><h2>Операции</h2><span class="hint">${periodName(MP).toLowerCase()}</span></div>
    ${st.ops.length ? `<div class="card ops opsl">${st.ops.slice(0, MOPS).map(o => opLine(o)).join('')}${st.ops.length > MOPS ? `<button class="btn link block" onclick="MOPS+=30;route()">Показать ещё ${st.ops.length - MOPS}</button>` : ''}</div>` : '<div class="card hint">За этот период операций нет.</div>'}
    <div class="row" style="gap:8px;margin-top:10px"><button class="btn sp" onclick="payPick()">+ Оплата</button><button class="btn sp" onclick="expSheet(null)">+ Расход</button></div>
  </div><div>
    <div class="sec"><h2>Расходы по статьям</h2></div>
    <div class="card catl">${cats.length ? cats.map(([c, s]) => `<div class="ci"><div class="row"><span class="sp"><i style="background:${CAT_COL[c] || '#9aa0ae'}"></i>${esc(c)}</span><b>${rubx(s)}</b></div><div class="cb"><i style="width:${Math.max(3, s / catMax * 100)}%;background:${CAT_COL[c] || '#9aa0ae'}"></i></div></div>`).join('') : '<span class="hint">Расходов за период нет</span>'}</div>
    <div class="sec"><h2>Прибыль по заказам</h2></div>
    ${rows.length ? `<div class="card ptab mtab"><table><tr><th>Заказ</th><th>Сумма</th><th>Расход</th><th>Прибыль</th></tr>${rows.map(r => `<tr onclick="location.hash='order/${r.p.id}'"><td><b>${esc(r.p.client || 'Клиент')}</b><div class="hint">${r.p.order}${isDone(r.p) ? ' · сдан' : ''}</div></td><td>${short(r.s)}</td><td>${short(r.e)}</td>${r.e ? `<td class="${r.pr < 0 ? 'badc' : 'okc'}"><b>${r.pr < 0 ? '−' + short(-r.pr) : short(r.pr)}</b><div class="hint">${r.s ? Math.round(r.pr / r.s * 100) + '%' : ''}</div></td>` : '<td class="hint">нет расходов</td>'}</tr>`).join('')}</table></div>` : '<div class="card hint">Нет заказов за период</div>'}
    <div class="card exportc"><div class="sp"><b>Отчёт: ${periodName(MP).toLowerCase()}</b><div class="hint">Для себя, бухгалтера или партнёра</div></div><div class="row" style="gap:8px"><button class="btn sm" onclick="moneyPDF()">${I.dl} PDF</button><button class="btn sm" onclick="moneyXLSX()">${I.dl} Excel</button></div></div>
  </div></div>`;
}
function lockedMoney() {
  return `<div class="card lockbig"><div class="fi c" style="--c:#22c55e">${I.money}</div><h3>Деньги цеха</h3><p class="hint">Оплаты клиентов, расходы на материалы и работу, прибыль по каждому заказу и отчёты в PDF и Excel.</p>
  <ul class="featl">${['Кто сколько должен — и напоминание в WhatsApp', 'Расходы по статьям: материалы, фурнитура, аренда', 'Прибыль и маржа по каждому заказу', 'Отчёт за месяц в PDF и Excel'].map(t => `<li><span class="sp">${t}</span><b>✓</b></li>`).join('')}</ul>
  <button class="btn main block" onclick="upsell('money')">Подключить «Мастер»</button></div>`;
}
function moneyPDF() {
  const st = moneyStats(MP), co = company(), prof = st.sIn - st.sOut;
  const w = window.open('', '_blank');
  if (!w) { toast('Разрешите всплывающие окна, чтобы скачать PDF'); return; }
  const rows = st.orders.map(p => [p, orderSum(p), paidOf(p), expOf(p)]).filter(r => r[1] || r[3]);
  const cats = Object.entries(st.cats).sort((a, b) => b[1] - a[1]);
  w.document.write(`<!DOCTYPE html><html lang="ru"><head><meta charset="utf-8"><title>Деньги · ${esc(periodName(MP))}</title>
  <style>body{font:13px/1.45 Arial,sans-serif;color:#141826;max-width:900px;margin:28px auto;padding:0 24px}h1{font-size:21px;margin:16px 0 2px}h2{font-size:15px;margin:24px 0 6px}table{width:100%;border-collapse:collapse}td,th{padding:6px;border-bottom:1px solid #e6e8ef;text-align:left;vertical-align:top}th{color:#5f6577;font-weight:600;font-size:12px}.r{text-align:right;white-space:nowrap}.muted{color:#5f6577}.k{display:flex;gap:12px;margin-top:14px}.k div{flex:1;border:1px solid #e6e8ef;border-radius:10px;padding:10px 12px}.k b{display:block;font-size:18px;margin-top:2px}.neg{color:#c8333a}</style></head><body>
  <div style="display:flex;justify-content:space-between;gap:16px"><div><b style="font-size:15px">${esc(co.name)}</b><div class="muted">${esc([co.city, co.phone].filter(Boolean).join(' · '))}</div></div><div class="muted" style="text-align:right">Сформирован ${new Date().toLocaleDateString('ru-RU')}</div></div>
  <h1>Деньги: ${esc(periodName(MP).toLowerCase())}</h1><div class="muted">${periodText(MP)}</div>
  <div class="k"><div>Пришло<b>${rubx(st.sIn)}</b></div><div>Ушло<b>${rubx(st.sOut)}</b></div><div>Прибыль<b class="${prof < 0 ? 'neg' : ''}">${signed(prof)}</b></div></div>
  <h2>Прибыль по заказам</h2><table><tr><th>Заказ</th><th class="r">Сумма</th><th class="r">Оплачено</th><th class="r">Расходы</th><th class="r">Прибыль</th></tr>
  ${rows.map(([p, s, pd, e]) => `<tr><td>${p.order} · ${esc(p.client || '')}<div class="muted">${esc(p.name)}</div></td><td class="r">${rubx(s)}</td><td class="r">${rubx(pd)}</td><td class="r">${rubx(e)}</td><td class="r ${s - e < 0 ? 'neg' : ''}">${signed(s - e)}</td></tr>`).join('') || '<tr><td colspan="5" class="muted">Нет заказов</td></tr>'}</table>
  <h2>Расходы по статьям</h2><table>${cats.map(([c, s]) => `<tr><td>${esc(c)}</td><td class="r">${rubx(s)}</td></tr>`).join('') || '<tr><td class="muted">Расходов нет</td></tr>'}</table>
  <h2>Операции</h2><table><tr><th>Дата</th><th>Что</th><th>Заказ</th><th class="r">Сумма</th></tr>
  ${st.ops.map(o => `<tr><td>${new Date(o.at).toLocaleDateString('ru-RU')}</td><td>${esc(o.k === 'pay' ? o.n || 'Оплата' : (o.cat || 'Расход') + (o.n ? ' · ' + o.n : ''))}</td><td>${o.p ? o.p.order + ' · ' + esc(o.p.client || '') : 'Общие'}</td><td class="r ${o.k === 'exp' ? 'neg' : ''}">${o.k === 'pay' ? '+' : '−'} ${rubx(o.sum)}</td></tr>`).join('') || '<tr><td colspan="4" class="muted">Операций нет</td></tr>'}</table>
  ${can('brand') ? '' : '<p class="muted" style="margin-top:28px;text-align:center">Сделано в сервисе «Кромка»</p>'}
  <script>setTimeout(()=>print(),300)<\/script></body></html>`);
  w.document.close();
}
async function moneyXLSX() {
  const st = moneyStats(MP), name = `Деньги — ${periodName(MP)}`;
  const tot = [['Период', periodText(MP)], ['Пришло, ₽', st.sIn], ['Ушло, ₽', st.sOut], ['Прибыль, ₽', st.sIn - st.sOut], [], ['Расходы по статьям', 'Сумма, ₽'], ...Object.entries(st.cats).sort((a, b) => b[1] - a[1])];
  const ops = [['Дата', 'Тип', 'Статья', 'Комментарий', 'Заказ', 'Клиент', 'Сумма, ₽'], ...st.ops.map(o => [new Date(o.at).toLocaleDateString('ru-RU'), o.k === 'pay' ? 'Приход' : 'Расход', o.k === 'pay' ? o.n || 'Оплата' : o.cat || 'Прочее', o.k === 'pay' ? '' : o.n || '', o.p ? o.p.order : 'Общие', o.p ? o.p.client || '' : '', o.k === 'pay' ? o.sum : -o.sum])];
  const ord = [['Заказ', 'Клиент', 'Что', 'Сумма, ₽', 'Оплачено, ₽', 'Расходы, ₽', 'Прибыль, ₽', 'Маржа, %'], ...st.orders.map(p => { const s = orderSum(p), e = expOf(p); return [p.order, p.client || '', p.name, s, paidOf(p), e, s - e, s ? Math.round((s - e) / s * 100) : '']; })];
  let X; try { X = await loadXLSX(); } catch (e) {
    const q = v => { const s = String(v ?? ''); return /[;"\n]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s; };
    const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob(['﻿' + ops.map(r => r.map(q).join(';')).join('\r\n')], { type: 'text/csv;charset=utf-8' })); a.download = name + '.csv'; a.click();
    toast('Нет интернета для Excel — скачали CSV'); return;
  }
  const wb = X.utils.book_new(), add = (rows, n, w) => { const ws = X.utils.aoa_to_sheet(rows); ws['!cols'] = w.map(x => ({ wch: x })); X.utils.book_append_sheet(wb, ws, n); };
  add(tot, 'Итого', [24, 34]); add(ops, 'Операции', [11, 9, 20, 28, 9, 22, 12]); add(ord, 'По заказам', [9, 22, 22, 12, 12, 12, 12, 9]);
  X.writeFile(wb, name + '.xlsx'); toast('Отчёт скачан');
}

// ---------- свои этапы заказа ----------
function vStages(v) {
  const st = SET_STAGES, last = st.length - 1, locked = !can('stages');
  const cnt = i => i === last ? myOrders().filter(isDone).length : activeOrders().filter(p => colOf(p) === i).length;
  v.innerHTML = pageTop('Этапы заказа', 'Как заказ идёт от заявки до сдачи. Назовите этапы по-своему.', '', 'more', 'sub') + `
  ${locked ? `<div class="card lockc"><div class="fi c" style="--c:#8b5cf6">${I.steps}</div><div class="sp"><b>Свои этапы — на тарифе «Мастер»</b><div class="hint">Сейчас работают 8 стандартных этапов. Добавьте свои: «Согласование цвета», «Покраска», «Сборка в цеху».</div></div><button class="btn sm" onclick="upsell('stages')">Открыть</button></div>` : ''}
  <div class="card stl">${st.map((s, i) => `<div class="sti" style="--c:${s.c || stColor(i)}"><span class="stn">${i + 1}</span><button class="stx sp" onclick="${locked ? "upsell('stages')" : `stageEdit(${i})`}"><b>${esc(s.t)}</b><span class="s">${esc(s.d || '')}${cnt(i) ? ` · ${plural(cnt(i), 'заказ', 'заказа', 'заказов')}` : ''}</span></button>
    ${i > 0 && i < last ? `<span class="stb"><button class="iconbtn" ${locked || i === 1 ? 'disabled' : ''} onclick="stageMove(${i},-1)" aria-label="Выше">${I.up}</button><button class="iconbtn" ${locked || i === last - 1 ? 'disabled' : ''} onclick="stageMove(${i},1)" aria-label="Ниже">${I.down}</button></span>` : `<span class="lk">${i ? 'последний' : 'первый'}</span>`}</div>`).join('')}</div>
  <button class="btn block" style="margin-top:12px" onclick="${locked ? "upsell('stages')" : 'stageEdit(-1)'}">+ Добавить этап</button>
  ${S.stages && !locked ? '<button class="btn link block" style="margin-top:6px;color:var(--muted)" onclick="stageReset()">Вернуть стандартные этапы</button>' : ''}
  <p class="hint" style="margin:12px 4px">Первый этап — новая заявка, последний — заказ сдан и уходит в архив. Клиент видит этап своего заказа у себя в проекте.</p>`;
}
function stageEdit(i) {
  if (!can('stages')) { upsell('stages'); return; }
  const isNew = i < 0, last = SET_STAGES.length - 1;
  const s = isNew ? { t: '', d: '', c: STAGE_EXTRA[SET_STAGES.length % STAGE_EXTRA.length] } : SET_STAGES[i];
  const cols = [...new Set([...STAGE_COL, ...STAGE_EXTRA])];
  sheet(`<h3>${isNew ? 'Новый этап' : 'Этап ' + (i + 1)}</h3>
  <label class="f">Название</label><input class="in" id="se-t" value="${esc(s.t)}" placeholder="Например: Покраска фасадов" maxlength="40">
  <label class="f">Что происходит</label><input class="in" id="se-d" value="${esc(s.d || '')}" placeholder="Коротко — это увидит клиент" maxlength="80">
  <label class="f">Цвет</label><div class="swatches sm" id="se-c">${cols.map(c => `<button class="sw ${c === s.c ? 'on' : ''}" style="background:${c}" data-c="${c}" onclick="pickSw(this)" aria-label="Цвет ${c}"></button>`).join('')}</div>
  ${isNew ? `<label class="f">Куда поставить</label><select class="in" id="se-pos">${SET_STAGES.slice(0, -1).map((x, k) => `<option value="${k + 1}" ${k === last - 1 ? 'selected' : ''}>После «${esc(x.t)}»</option>`).join('')}</select>` : ''}
  <button class="btn main block" style="margin-top:16px" onclick="stageSave(${i})">${isNew ? 'Добавить этап' : 'Сохранить'}</button>
  ${!isNew && i > 0 && i < last ? `<button class="btn link block" style="margin-top:6px;color:var(--bad)" onclick="stageDel(${i})">Удалить этап</button>` : ''}`);
}
function pickSw(b) { b.parentNode.querySelectorAll('.sw').forEach(x => x.classList.toggle('on', x === b)); }
function stageSave(i) {
  const t = $('#se-t').value.trim(), d = $('#se-d').value.trim(), c = $('#se-c .sw.on')?.dataset.c || STAGE_EXTRA[0];
  if (!t) { toast('Впишите название этапа'); return; }
  const list = SET_STAGES.map(s => ({ ...s }));
  if (i < 0) list.splice(+$('#se-pos').value || list.length - 1, 0, { id: 'st' + Date.now().toString(36), t, d, role: '', c });
  else Object.assign(list[i], { t, d, c });
  stagesSave(list); closeSheet(); route(); toast(i < 0 ? 'Этап добавлен' : 'Сохранено');
}
function stageMove(i, d) {
  const j = i + d, last = SET_STAGES.length - 1;
  if (!can('stages') || i <= 0 || i >= last || j <= 0 || j >= last) return;
  const list = SET_STAGES.map(s => ({ ...s }));
  [list[i], list[j]] = [list[j], list[i]];
  stagesSave(list); route();
}
function stageDel(i) {
  const s = SET_STAGES[i], n = activeOrders().filter(p => colOf(p) === i).length;
  if (!confirm(`Удалить этап «${s.t}»?${n ? `\nЗаказы на этом этапе (${n}) перейдут на «${SET_STAGES[i - 1].t}».` : ''}`)) return;
  stagesSave(SET_STAGES.filter((x, k) => k !== i).map(x => ({ ...x }))); closeSheet(); route(); toast('Этап удалён');
}
function stageReset() {
  if (!confirm('Вернуть 8 стандартных этапов? Ваши этапы удалятся, заказы встанут на ближайшие стандартные этапы.')) return;
  stagesSave(STAGES_DEF.map(s => ({ ...s }))); S.stages = null; save(); route(); toast('Вернули стандартные этапы');
}

// ---------- быстрая цена по ставке мастера ----------
let QP = null;
const QP_MODES = [['kitchen', 'Кухня', 'за погонный метр', 'м'], ['wardrobe', 'Шкаф', 'за погонный метр', 'м'], ['facade', 'Фасады', 'за м²', 'м²']];
const fmtQty = n => String(Math.round(n * 100) / 100).replace('.', ',');
function qpInit() {
  const r = S.rates || (S.rates = { kitchen: 45000, wardrobe: 32000, facade: 11000, mount: 10 });
  return QP || (QP = { mode: 'kitchen', len: '3', extra: '', mount: String(r.mount ?? 10), deliv: '', disc: '', fac: [{ h: '716', w: '396', q: '6' }] });
}
function qpCalc() {
  const q = qpInit(), rate = toNum(S.rates[q.mode]);
  // считаем так же, как КП: те же строки и округления — цены совпадут до рубля
  const qty = Math.round((q.mode === 'facade'
    ? q.fac.reduce((a, f) => { const ar = toNum(f.h) * toNum(f.w) / 1e6; return a + (ar > 0 ? Math.max(0.1, ar) * Math.max(0, Math.round(toNum(f.q))) : 0); }, 0)
    : Math.max(0, toNum(q.len))) * 100) / 100;
  const base = Math.round(qty * rate), extra = toNum(q.extra), mount = r10((base + extra) * toNum(q.mount) / 100), deliv = toNum(q.deliv);
  const sub = base + extra + mount + deliv, disc = Math.min(100, Math.max(0, toNum(q.disc)));
  return { qty, rate, base, extra, mount, deliv, sub, disc, total: Math.round(sub * (1 - disc / 100)) };
}
function vQuick(v) {
  const q = qpInit(), md = QP_MODES.find(m => m[0] === q.mode), inp = (val, js, ph, mode = 'numeric', cls = '') => `<input class="in ${cls}" inputmode="${mode}" value="${esc(val)}" placeholder="${ph}" oninput="${js};qpShow()">`;
  v.innerHTML = pageTop('Быстрая цена', 'Примерная цена по вашей ставке — пока клиент на телефоне', '', 'more', 'mob') + `
  <div class="seg wide" style="margin-bottom:12px">${QP_MODES.map(([k, n]) => `<button class="${q.mode === k ? 'on' : ''}" onclick="QP.mode='${k}';route()">${n}</button>`).join('')}</div>
  <div class="qgrid"><div class="card qform">
    ${q.mode === 'facade' ? `<label class="f" style="margin-top:0">Высота × ширина, мм — и сколько штук</label>
      ${q.fac.map((f, i) => `<div class="size">${inp(f.h, `QP.fac[${i}].h=this.value`, '716')}<span>×</span>${inp(f.w, `QP.fac[${i}].w=this.value`, '396')}${inp(f.q, `QP.fac[${i}].q=this.value`, 'шт', 'numeric', 'q')}${q.fac.length > 1 ? `<button class="iconbtn" onclick="QP.fac.splice(${i},1);route()" aria-label="Убрать размер">×</button>` : ''}</div>`).join('')}
      <button class="btn sm link" onclick="QP.fac.push({h:'',w:'',q:'1'});route()">+ Ещё размер</button>`
    : `<label class="f" style="margin-top:0">Длина ${q.mode === 'kitchen' ? 'кухни' : 'шкафа'}, м</label>${inp(q.len, 'QP.len=this.value', '3', 'decimal', 'big')}`}
    <label class="f">Ваша ставка, ₽ ${md[2]}</label>${inp(S.rates[q.mode] || '', `S.rates.${q.mode}=Math.round(toNum(this.value));save()`, '0')}
    <div class="two"><div><label class="f">Допы, ₽</label>${inp(q.extra, 'QP.extra=this.value', 'столешница, техника')}</div>
      <div><label class="f">Монтаж, %</label>${inp(q.mount, 'QP.mount=this.value;S.rates.mount=toNum(this.value);save()', '0')}</div></div>
    <div class="two"><div><label class="f">Доставка, ₽</label>${inp(q.deliv, 'QP.deliv=this.value', '0')}</div>
      <div><label class="f">Скидка, %</label>${inp(q.disc, 'QP.disc=this.value', '0')}</div></div>
  </div><div id="qp-res"></div></div>
  <p class="hint" style="margin:12px 4px">Ставку задаёте вы — она запомнится. Точную цену посчитаете в конструкторе или по ведомости Базиса.</p>`;
  qpShow();
}
function qpShow() {
  const el = $('#qp-res'); if (!el) return;
  const q = QP, c = qpCalc(), md = QP_MODES.find(m => m[0] === q.mode), off = c.total ? '' : 'disabled';
  const line = (t, s) => s ? `<div class="ql"><span class="sp">${t}</span><b>${rubx(s)}</b></div>` : '';
  el.innerHTML = `<div class="card qres"><span class="hint">Примерная цена</span><div class="qtot">${rubx(c.total)}</div>
    <div class="qls">${line(`${md[1]}: ${fmtQty(c.qty)} ${md[3]} × ${rubx(c.rate)}`, c.base)}${line('Допы', c.extra)}${line(`Монтаж ${fmtQty(toNum(q.mount))}%`, c.mount)}${line('Доставка', c.deliv)}${c.disc ? `<div class="ql"><span class="sp">Скидка ${fmtQty(c.disc)}%</span><b>− ${rubx(c.sub - c.total)}</b></div>` : ''}</div>
    <button class="btn main block" onclick="qpKP()" ${off}>Сделать КП</button>
    <div class="row" style="gap:8px;margin-top:8px"><button class="btn sp" onclick="qpSend()" ${off}>Отправить</button><button class="btn sp" onclick="qpOrder()" ${off}>Завести заказ</button></div></div>`;
}
function qpText() {
  const q = QP, c = qpCalc(), md = QP_MODES.find(m => m[0] === q.mode), co = company();
  return `${md[1]}, ${fmtQty(c.qty)} ${md[3]} — примерно ${rubx(c.total)}${toNum(q.mount) ? ' с монтажом' : ''}${c.deliv ? (toNum(q.mount) ? ' и доставкой' : ' с доставкой') : ''}. Точную цену скажем после замера. ${co.name}${co.phone ? ', ' + co.phone : ''}`;
}
function qpSend() {
  sheet(`<h3>Отправить цену клиенту</h3><p class="hint">Текст можно поправить перед отправкой.</p><textarea class="in" id="qp-t" rows="4">${esc(qpText())}</textarea>
  <div class="row" style="gap:8px;margin-top:10px"><a class="btn main sp" href="#" target="_blank" rel="noopener" onclick="this.href=waOf('',$('#qp-t').value)">WhatsApp</a><button class="btn sp" onclick="navigator.clipboard.writeText($('#qp-t').value).then(()=>toast('Текст скопирован'),()=>toast('Выделите и скопируйте текст'))">Скопировать</button></div>`);
}
function qpKP() {
  if (!gate('kp')) return;
  const q = QP, c = qpCalc(), md = QP_MODES.find(m => m[0] === q.mode);
  const L = [{ n: q.mode === 'facade' ? 'Фасады' : md[1] + ': корпуса и фасады', q: c.qty, u: md[3], p: c.rate }];
  if (c.extra) L.push({ n: 'Дополнительно: столешница, техника', q: 1, u: 'компл.', p: c.extra });
  if (c.mount) L.push({ n: 'Монтаж', q: 1, u: 'усл.', p: c.mount });
  if (c.deliv) L.push({ n: 'Доставка', q: 1, u: 'усл.', p: c.deliv });
  const k = newKP({ client: '', title: q.mode === 'facade' ? 'Фасады' : `${md[1]} ${fmtQty(c.qty)} м`, lines: L, disc: c.disc });
  toast('КП создано — впишите клиента'); location.hash = 'kp/' + k.id;
}
function qpOrder() {
  const c = qpCalc();
  NO = { what: { kitchen: 'Кухня', wardrobe: 'Шкаф' }[QP.mode] || 'Другое', team: [], sum: String(c.total) };
  newOrderSheet();
}

// ---------- QR-бирки на детали ----------
let _qr = null;
const loadQR = () => _qr || (_qr = new Promise((ok, no) => {
  if (window.qrcode) return ok(window.qrcode);
  const s = document.createElement('script');
  s.src = 'https://cdn.jsdelivr.net/npm/qrcode-generator@1.4.4/qrcode.min.js';
  s.onload = () => { if (!window.qrcode) { _qr = null; return no(new Error('qr')); } qrcode.stringToBytes = qrcode.stringToBytesFuncs['UTF-8']; ok(window.qrcode); };
  s.onerror = () => { _qr = null; s.remove(); no(new Error('qr')); };
  document.head.appendChild(s);
}));
// QR в SVG: тёмные клетки одной строки склеиваем в полоски — файл получается маленьким
function qrSVG(Q, text) {
  const qr = Q(0, 'M'); qr.addData(text, 'Byte'); qr.make();
  const n = qr.getModuleCount(), z = 2; let d = '';
  for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) {
    if (!qr.isDark(r, c)) continue;
    let e = c; while (e + 1 < n && qr.isDark(r, e + 1)) e++;
    d += `M${c + z} ${r + z}h${e - c + 1}v1h-${e - c + 1}z`; c = e;
  }
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${n + 2 * z} ${n + 2 * z}" shape-rendering="crispEdges"><rect width="100%" height="100%" fill="#fff"/><path d="${d}" fill="#000"/></svg>`;
}
const chunk = (a, n) => Array.from({ length: Math.ceil(a.length / n) }, (_, i) => a.slice(i * n, i * n + n));
function labelsSheet(pid) {
  const src = partsSource(pid || null);
  if (!src || !src.parts.length) { toast('Деталей пока нет'); return; }
  const n = src.parts.reduce((a, p) => a + p.q, 0), L = tier().lim.qr, used = ((S.usage || {}).qr || []).filter(inMonth).length, arg = pid ? `'${pid}'` : 'null';
  sheet(`<h3>QR-бирки на детали</h3><p class="hint">${plural(n, 'бирка', 'бирки', 'бирок')} — по одной на каждую деталь: заказ, модуль, размер, материал и кромка. Наведите камеру телефона на QR — увидите, что это за деталь.${L === Infinity ? '' : ` На «Старте» ${L} печати в месяц, осталось ${Math.max(0, L - used)}.`}</p>
  <button class="opt" onclick="printLabels(${arg},'a4')"><div class="fi c" style="--c:#0ea5e9">${I.qr}</div><div class="sp"><b>Лист А4 · 24 бирки</b><div class="hint">Самоклейка 70 × 37 мм, любой принтер · ${plural(Math.ceil(n / 24), 'лист', 'листа', 'листов')}</div></div>${I.chev}</button>
  <button class="opt" onclick="printLabels(${arg},'th')"><div class="fi c" style="--c:#f97316">${I.tag}</div><div class="sp"><b>Термопринтер 58 × 40 мм</b><div class="hint">Одна бирка — одна этикетка</div></div>${I.chev}</button>`);
}
async function printLabels(pid, fmt) {
  if (!gate('qr')) return;
  const src = partsSource(pid || null); if (!src) return;
  const w = window.open('', '_blank');
  if (!w) { toast('Разрешите всплывающие окна, чтобы печатать бирки'); return; }
  w.document.write('<p style="font:16px Arial,sans-serif;padding:24px">Готовим бирки…</p>'); w.document.close();
  let Q; try { Q = await loadQR(); } catch (e) { w.close(); toast('Нужен интернет, чтобы сделать QR-коды'); return; }
  (S.usage = S.usage || {}).qr = (S.usage.qr || []).concat(Date.now()); save(); closeSheet();
  const p = pid ? PR(pid) : null, ord = p ? p.order : 'Проект', all = [];
  src.parts.forEach(x => { for (let k = 0; k < x.q; k++) all.push(x); });
  const N = all.length, edge = e => { const t = edgeText(e || []); return t === '—' ? 'без кромки' : 'кромка ' + t; }, a4 = fmt === 'a4';
  const lab = (x, i) => `<div class="lb"><div class="qr">${qrSVG(Q, `${ord} · ${i + 1}/${N}\n${x.mod}: ${x.n}\n${x.L}×${x.W} мм\n${x.mat}\n${edge(x.e)}`)}</div><div class="tx"><div class="h"><b>${esc(ord)}</b><span>${i + 1}/${N}</span></div><div class="n">${esc(x.n)}</div><div class="m">${esc(x.mod)}</div><div class="sz">${x.L}×${x.W}</div><div class="m">${esc(x.mat)}</div><div class="m">${esc(edge(x.e))}</div></div></div>`;
  const css = a4 ? '@page{size:A4;margin:0}.pg{width:210mm;height:296mm;display:grid;grid-template-columns:repeat(3,70mm);grid-auto-rows:37mm;break-after:page;overflow:hidden}.lb{width:70mm;height:37mm;padding:2.5mm 3mm}.qr{width:27mm;height:27mm}'
    : '@page{size:58mm 40mm;margin:0}.lb{width:58mm;height:40mm;padding:2mm 2.5mm;break-after:page}.qr{width:24mm;height:24mm}';
  w.document.open();
  w.document.write(`<!DOCTYPE html><html lang="ru"><head><meta charset="utf-8"><title>Бирки · ${esc(ord)}</title><style>${css}
  *{box-sizing:border-box}body{margin:0;font-family:Arial,sans-serif;color:#000}.lb{display:flex;gap:2mm;align-items:center;overflow:hidden}.qr{flex:none}.qr svg{width:100%;height:100%;display:block}.tx{flex:1;min-width:0;font-size:7.5pt;line-height:1.2}.h{display:flex;justify-content:space-between;font-size:7pt}.n{font-weight:700;font-size:9pt;margin-top:.5mm}.n,.m{white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.m{color:#333}.sz{font-weight:700;font-size:12pt;margin:.3mm 0}
  @media screen{body{background:#e8eaf0;padding:12px}.pg,${a4 ? '.pg' : '.lb'}{background:#fff;margin:0 auto 12px;box-shadow:0 1px 4px rgba(0,0,0,.15)}${a4 ? '.pg .lb{outline:1px dashed #d6dae3}' : ''}}</style></head><body>
  ${a4 ? chunk(all, 24).map((pg, j) => `<div class="pg">${pg.map((x, k) => lab(x, j * 24 + k)).join('')}</div>`).join('') : all.map(lab).join('')}
  <script>setTimeout(()=>print(),400)<\/script></body></html>`);
  w.document.close();
}

// ---------- кнопка «Создать» ----------
function plusSheet() {
  const it = (c, ic, t, s, js) => `<button class="opt" onclick="${js}"><div class="fi c" style="--c:${c}">${ic}</div><div class="sp"><b>${t}</b><div class="hint">${s}</div></div>${I.chev}</button>`;
  sheet(`<h3>Создать</h3>
  ${it('#3b82f6', I.orders, 'Новый заказ', 'Клиент, телефон, что делаем', 'newOrderSheet()')}
  ${it('#8b5cf6', I.kp, 'Коммерческое предложение', 'Позиции, скидка, ссылка клиенту', 'kpNew()')}
  ${it('#ec4899', I.calc, 'Быстрая цена', 'Сколько стоит — пока клиент на телефоне', "location.hash='quick'")}
  ${it('#22c55e', I.down, 'Записать оплату', 'Предоплата или доплата по заказу', 'payPick()')}
  ${it('#f97316', I.up, 'Записать расход', 'Материалы, фурнитура, аренда', 'expSheet(null)')}
  ${it('#f59e0b', I.build, 'Проект в конструкторе', 'Схема, 3D и смета для клиента', "CFG=null;location.hash==='#build'?route():location.hash='build'")}
  ${it('#64748b', I.basis, 'Загрузить из Базиса', 'Ведомость деталей → заказ и раскрой', 'closeSheet();importParts()')}`);
}

// ---------- быстрый старт для нового мебельщика ----------
const OB = [['company', 'Впишите название и телефон', 'Они будут в шапке КП и в ссылке для клиента', 'companySheet()'],
  ['order', 'Заведите первый заказ', 'Клиент, телефон, что делаем', 'newOrderSheet()'],
  ['kp', 'Отправьте клиенту КП', 'Ссылкой в WhatsApp — клиент примет в один клик', "location.hash='kps'"],
  ['team', 'Добавьте замерщика или монтажника', 'Будет видно, кто ведёт заказ', "location.hash='team'"],
  ['link', 'Дайте клиентам ссылку на конструктор', 'Клиенты сами соберут кухню и пришлют вам', 'clientLinkSheet()']];
function obSet(k) { const o = S.ob = S.ob || {}; if (!o[k]) { o[k] = 1; save(); } }
function obCard() {
  const o = S.ob || {}, done = OB.filter(x => o[x[0]]).length, next = (OB.find(x => !o[x[0]]) || [])[0];
  if (o.hide || done === OB.length) return '';
  return `<div class="card ob"><div class="row"><b class="sp">Быстрый старт · ${done} из ${OB.length}</b><button class="btn link sm" onclick="(S.ob=S.ob||{}).hide=1;save();route()">Скрыть</button></div>
  <div class="obbar"><i style="width:${Math.max(4, done / OB.length * 100)}%"></i></div>
  <div class="obl">${OB.map(([k, t, s, js]) => `<button class="obi ${o[k] ? 'done' : k === next ? 'next' : ''}" onclick="${js}"><span class="ck">${o[k] ? I.check : ''}</span><span class="sp"><span class="t">${t}</span>${k === next ? `<span class="s">${s}</span>` : ''}</span>${o[k] ? '' : I.chev}</button>`).join('')}</div>
  <button class="btn link sm" onclick="howSheet()">Как устроена работа →</button></div>`;
}
function howSheet() {
  const st = [['#3b82f6', I.orders, 'Заявка', 'Клиент звонит, пишет или собирает кухню по вашей ссылке — появляется заказ.'],
    ['#06b6d4', I.ruler, 'Замер', 'Назначьте замерщика и время — он увидит адрес и телефон клиента.'],
    ['#8b5cf6', I.kp, 'КП и договор', 'Отправьте КП ссылкой. Клиент нажмёт «Принять» — заказ перейдёт к договору.'],
    ['#22c55e', I.money, 'Деньги', 'Записывайте предоплату и расходы — прибыль по заказу посчитается сама.'],
    ['#f97316', I.qr, 'Цех и монтаж', 'Детали из Базиса, раскрой и QR-бирки. Двигайте заказ по этапам до «Готово».']];
  sheet(`<h3>Как устроена работа</h3>${st.map(([c, ic, t, d], i) => `<div class="hw"><div class="fi c" style="--c:${c}">${ic}</div><div class="sp"><b>${i + 1}. ${t}</b><div class="hint">${d}</div></div></div>`).join('')}
  <button class="btn main block" style="margin-top:14px" onclick="closeSheet()">Понятно</button>`);
}

// ---------- запуск ----------
applyStages(); ensureCRM(); ensureCRM2(); applyTheme(); route();
