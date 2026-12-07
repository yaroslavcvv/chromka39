// Кабинет мебельщика — главное в приложении: заказы по этапам, КП, Базис, команда и тарифы.
// Клиентская часть (конструктор, проекты, ссылка клиенту) остаётся как была.
// Файл подключается последним: переопределяет экраны производителя и запускает route().

// ---------- мелочи ----------
const DAYMS = 864e5;
const ymdOf = ts => { const d = new Date(ts); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };
const hmOf = ts => new Date(ts).toLocaleTimeString('ru-RU', { hour: '2-digit', minute: '2-digit' });
const dmyOf = ts => new Date(ts).toLocaleDateString('ru-RU', { day: 'numeric', month: 'short' });
const sodOf = ts => { const d = new Date(ts); d.setHours(0, 0, 0, 0); return d.getTime(); };
const daysTo = ts => Math.round((sodOf(ts) - sodOf(Date.now())) / DAYMS);
const inMonth = ts => { const a = new Date(ts), b = new Date(); return a.getMonth() === b.getMonth() && a.getFullYear() === b.getFullYear(); };
const toNum = v => { const n = parseFloat(String(v ?? '').replace(/\s/g, '').replace(',', '.')); return isFinite(n) ? n : 0; };
const telOf = t => 'tel:' + String(t || '').replace(/[^\d+]/g, '');
function waOf(t, text) {
  let d = String(t || '').replace(/\D/g, '');
  if (d.length === 11 && d[0] === '8') d = '7' + d.slice(1);
  if (d.length === 10) d = '7' + d;
  return `https://wa.me/${d}?text=${encodeURIComponent(text || '')}`;
}
function dayWord(ts) { const d = daysTo(ts); return d === 0 ? 'сегодня' : d === 1 ? 'завтра' : d === -1 ? 'вчера' : dmyOf(ts); }
// 466 тыс ₽, 1,47 млн ₽ — чтобы большие суммы влезали в карточки
const rubx = n => (Math.round(n) || 0).toLocaleString('ru-RU') + '\u00a0₽'; // точные суммы для КП
const r10 = n => Math.round(n / 10) * 10;
const decComma = t => String(t).replace(/(\d)\.(\d)/g, '$1,$2');
const short = n => n >= 1e6 ? (n / 1e6).toFixed(2).replace('.', ',').replace(/,?0+$/, '') + ' млн ₽' : n >= 1e4 ? Math.round(n / 1000) + ' тыс ₽' : rub(n);

// иконки нового дизайна: тонкая линия 1.8, скруглённые концы
const ic = d => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">${d}</svg>`;
Object.assign(I, {
  kp: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7"><path d="M6 3h9l4 4v14H6z"/><path d="M14 3v5h5"/><path d="M10 18v-6.5h2.6a1.9 1.9 0 0 1 0 3.8H9M9 16.3h4"/></svg>',
  team: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7"><circle cx="9" cy="8" r="3.3"/><path d="M3 20c.6-3.4 3-5.3 6-5.3s5.4 1.9 6 5.3"/><circle cx="17" cy="9" r="2.6"/><path d="M16.6 14.3c2.3.3 3.9 1.9 4.4 4.7"/></svg>',
  more: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7"><rect x="4" y="4" width="6.5" height="6.5" rx="1.5"/><rect x="13.5" y="4" width="6.5" height="6.5" rx="1.5"/><rect x="4" y="13.5" width="6.5" height="6.5" rx="1.5"/><rect x="13.5" y="13.5" width="6.5" height="6.5" rx="1.5"/></svg>',
  basis: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7"><rect x="3" y="4" width="18" height="16" rx="1.5"/><path d="M3 10.5h10M13 4v16M13 14.5h8"/></svg>',
  plus: ic('<path d="M12 5v14M5 12h14"/>'),
  money: ic('<circle cx="12" cy="12" r="8.8"/><path d="M10.2 16.8V7.4h3a2.5 2.5 0 0 1 0 5H8.6M8.6 14.6h4.6"/>'),
  calc: ic('<rect x="5" y="3" width="14" height="18" rx="2.6"/><path d="M8.5 7.2h7M8.6 11h.01M12 11h.01M15.4 11h.01M8.6 14.4h.01M12 14.4h.01M15.4 14.4h.01M8.6 17.8h.01M12 17.8h.01M15.4 17.8h.01"/>'),
  steps: ic('<circle cx="5" cy="12" r="2.2"/><circle cx="12" cy="12" r="2.2"/><circle cx="19" cy="12" r="2.2"/><path d="M7.2 12h2.6M14.2 12h2.6"/>'),
  qr: ic('<rect x="4" y="4" width="6" height="6" rx="1.2"/><rect x="14" y="4" width="6" height="6" rx="1.2"/><rect x="4" y="14" width="6" height="6" rx="1.2"/><path d="M14 14h2.5v2.5H14zM17.5 17.5H20V20h-2.5zM14 20h.01M20 14h.01"/>'),
  phone: ic('<path d="M6.8 3.8h2.6l1.4 3.9-2 1.3a11 11 0 0 0 6.2 6.2l1.3-2 3.9 1.4v2.6a2 2 0 0 1-2.2 2A16.5 16.5 0 0 1 4.8 6a2 2 0 0 1 2-2.2z"/>'),
  wa: ic('<path d="M4.6 19.4l1.1-3.5a8 8 0 1 1 3 2.6z"/><path d="M9.4 8.6c.3 2.7 2.3 4.8 5 5.2l1-1.3-1.7-.8-.8.6a4 4 0 0 1-2.1-2.1l.6-.8-.8-1.7z"/>'),
  link: ic('<path d="M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1"/><path d="M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1"/>'),
  palette: ic('<path d="M12 3a9 9 0 0 0 0 18c1.4 0 2-.9 2-1.8 0-1.3-1-1.6-1-2.7 0-1 .8-1.5 1.8-1.5H17a4 4 0 0 0 4-4C21 6.6 17 3 12 3z"/><path d="M7.5 11h.01M10.5 7h.01M15 7.5h.01"/>'),
  search: ic('<circle cx="11" cy="11" r="6.5"/><path d="M20 20l-4.2-4.2"/>'),
  chev: ic('<path d="M9.5 6l6 6-6 6"/>'),
  tag: ic('<path d="M3.5 12.2V4.5a1 1 0 0 1 1-1h7.7l8.3 8.3a1.5 1.5 0 0 1 0 2.1l-6.2 6.2a1.5 1.5 0 0 1-2.1 0z"/><path d="M8 8h.01"/>'),
  eye: ic('<path d="M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12z"/><circle cx="12" cy="12" r="3"/>'),
  check: ic('<path d="M5 12.5l4.5 4.5L19 7.5"/>'),
  lock: ic('<rect x="5" y="10.5" width="14" height="10" rx="2.2"/><path d="M8 10.5V8a4 4 0 0 1 8 0v2.5"/>'),
  up: ic('<path d="M12 19V5M6.5 10.5L12 5l5.5 5.5"/>'),
  down: ic('<path d="M12 5v14M6.5 13.5L12 19l5.5-5.5"/>'),
  edit: ic('<path d="M4 20h4L19 9a2.8 2.8 0 0 0-4-4L4 16z"/><path d="M13.5 6.5l4 4"/>'),
  clock: ic('<circle cx="12" cy="12" r="8.5"/><path d="M12 7.5V12l3 2"/>'),
  ruler: ic('<path d="M3.5 16.5L16.5 3.5l4 4-13 13z"/><path d="M7 13l2 2M10 10l2 2M13 7l2 2"/>'),
  alert: ic('<path d="M12 4l9 16H3z"/><path d="M12 10v4M12 17h.01"/>'),
  user: ic('<circle cx="12" cy="8" r="4"/><path d="M4.5 20c.8-3.8 3.7-6 7.5-6s6.7 2.2 7.5 6"/>'),
  dl: ic('<path d="M12 4v11M7 10l5 5 5-5M5 20h14"/>')
});

// ---------- тарифы ----------
// [что, значение по тарифу, «скоро» — функция ещё в работе]
const TIERS = [
  { id: 'free', n: 'Старт', m: 0, y: 0, note: 'Попробовать и вести первые заказы',
    lim: { orders: 10, kp: 5, basis: 3, team: 2, qr: 3 },
    f: [['Заказы в работе', 'до 10'], ['КП в месяц', '5'], ['Базис и QR-бирки', 'по 3 в месяц'], ['Команда', 'вы + 1 человек'], ['Конструктор и быстрая цена', true], ['Деньги: расходы, прибыль, отчёты', false], ['Свои этапы заказа', false], ['Логотип и реквизиты в КП', false], ['Роли и права в команде', false], ['Уведомления клиентам в Telegram', false], ['Конструктор на ваш сайт', false]] },
  { id: 'master', n: 'Мастер', m: 490, y: 4900, hit: true, note: 'Для мебельщика и небольшой мастерской',
    lim: { orders: Infinity, kp: Infinity, basis: Infinity, team: 5, qr: Infinity },
    f: [['Заказы в работе', 'без ограничений'], ['КП в месяц', 'без ограничений'], ['Базис и QR-бирки', 'без ограничений'], ['Команда', 'до 5 человек'], ['Конструктор и быстрая цена', true], ['Деньги: расходы, прибыль, отчёты', true], ['Свои этапы заказа', true], ['Логотип и реквизиты в КП', true], ['Роли и права в команде', false], ['Уведомления клиентам в Telegram', false], ['Конструктор на ваш сайт', false]] },
  { id: 'shop', n: 'Цех', m: 1490, y: 14900, note: 'Для производства с командой',
    lim: { orders: Infinity, kp: Infinity, basis: Infinity, team: 25, qr: Infinity },
    f: [['Заказы в работе', 'без ограничений'], ['КП в месяц', 'без ограничений'], ['Базис и QR-бирки', 'без ограничений'], ['Команда', 'до 25 человек'], ['Конструктор и быстрая цена', true], ['Деньги: расходы, прибыль, отчёты', true], ['Свои этапы заказа', true], ['Логотип и реквизиты в КП', true], ['Роли и права в команде', true, 1], ['Уведомления клиентам в Telegram', true, 1], ['Конструктор на ваш сайт', true, 1]] }
];
function planId() {
  const p = S.plan || 'free';
  return p !== 'free' && S.planUntil && Date.now() > S.planUntil ? 'free' : p;
}
const tier = () => TIERS.find(t => t.id === planId()) || TIERS[0];
const FEAT = { money: 'master', brand: 'master', stages: 'master', roles: 'shop' };
const tierIdx = id => TIERS.findIndex(t => t.id === id);
const can = f => tierIdx(planId()) >= tierIdx(FEAT[f]);
const trialLeft = () => S.plan !== 'free' && S.planUntil ? Math.max(0, Math.ceil((S.planUntil - Date.now()) / DAYMS)) : 0;

// проверка лимита: true — можно, иначе показываем, на каком тарифе можно
function gate(kind) {
  const L = tier().lim[kind];
  const used = { orders: () => activeOrders().length, kp: () => (S.kps || []).filter(k => inMonth(k.created)).length, basis: () => ((S.usage || {}).basis || []).filter(inMonth).length, qr: () => ((S.usage || {}).qr || []).filter(inMonth).length, team: () => (S.team || []).length }[kind]();
  if (used < L) return true;
  upsell(kind); return false;
}
function upsell(kind) {
  const t0 = TIERS[0].lim;
  const what = {
    orders: `На тарифе «Старт» можно вести до ${t0.orders} заказов одновременно. Сдайте заказ или перейдите на «Мастер» — там без ограничений.`,
    kp: `На тарифе «Старт» — ${t0.kp} КП в месяц. На «Мастере» КП без ограничений и с вашим логотипом.`,
    basis: `На тарифе «Старт» — ${t0.basis} загрузки из Базиса в месяц. На «Мастере» без ограничений.`,
    qr: `На тарифе «Старт» — ${t0.qr} печати QR-бирок в месяц. На «Мастере» без ограничений.`,
    team: planId() === 'free' ? 'На тарифе «Старт» в команде вы и ещё 1 человек. На «Мастере» — до 5, в «Цехе» — до 25.' : `На тарифе «${tier().n}» в команде до ${tier().lim.team} человек. В «Цехе» — до 25.`,
    money: 'Деньги цеха — оплаты, расходы, прибыль по заказам и отчёты в PDF и Excel — на тарифе «Мастер».',
    stages: 'Свои этапы заказа — на тарифе «Мастер». На «Старте» работают 8 стандартных этапов.',
    brand: 'Логотип и реквизиты в КП есть на тарифе «Мастер».'
  }[kind];
  const next = kind === 'team' && planId() !== 'free' ? 'shop' : 'master', T = TIERS[tierIdx(next)];
  sheet(`<h3>Нужен тариф побольше</h3><p class="hint">${what}</p>
  ${!S.trialUsed ? `<button class="btn main block" style="margin-top:14px" onclick="startTrial('${next}')">Попробовать «${T.n}» 14 дней бесплатно</button>`
    : `<button class="btn main block" style="margin-top:14px" onclick="payDemo('${next}')">Подключить «${T.n}» · ${rub(T.m)} в месяц</button>`}
  <a class="btn block" style="margin-top:8px" href="#plans">Сравнить тарифы</a>`);
}

// ---------- цвет приложения ----------
// [код, название, главный цвет, при нажатии, мягкий фон, тёмный текст]
const THEMES = [['indigo', 'Индиго', '#4f46e5', '#4338ca', '#eef0ff', '#3730a3'], ['blue', 'Синий', '#2563eb', '#1d4ed8', '#e8f0fe', '#1e40af'], ['green', 'Изумруд', '#059669', '#047857', '#e1f5ee', '#065f46'], ['orange', 'Терракота', '#dc4c0c', '#c2410c', '#fdeee6', '#9a3412'], ['graphite', 'Графит', '#252b3b', '#141826', '#eceef3', '#252b3b']];
function applyTheme() {
  const t = THEMES.find(x => x[0] === S.theme) || THEMES[0], st = document.documentElement.style;
  [['--acc', t[2]], ['--acc-2', t[3]], ['--acc-soft', t[4]], ['--acc-ink', t[5]]].forEach(([k, v]) => st.setProperty(k, v));
}
function setTheme(id) { S.theme = id; save(); applyTheme(); route(); toast('Цвет: ' + (THEMES.find(x => x[0] === id) || THEMES[0])[1]); }

// ---------- этапы заказа: свои или стандартные ----------
// роль этапа нужна, чтобы КП, замер и «Ближайшее» работали и после переименования этапов
const STAGE_ROLES = ['new', 'measure', 'kp', 'contract', 'buy', 'make', 'install', 'done'];
const STAGE_COL = ['#3b82f6', '#06b6d4', '#8b5cf6', '#f59e0b', '#f97316', '#ec4899', '#14b8a6', '#22c55e'];
const STAGE_EXTRA = ['#64748b', '#a855f7', '#0ea5e9', '#84cc16', '#e11d48', '#eab308', '#6366f1', '#10b981'];
const STAGES_DEF = SET_STAGES.map((s, i) => ({ id: 'st' + i, t: s.t, d: s.d, role: STAGE_ROLES[i] || '', c: STAGE_COL[i] || STAGE_EXTRA[0] }));
function applyStages() { const src = S.stages && S.stages.length >= 2 ? S.stages : STAGES_DEF; SET_STAGES.splice(0, SET_STAGES.length, ...src.map(s => ({ ...s }))); }
const stIdx = role => SET_STAGES.findIndex(s => s.role === role);
const stColor = i => (SET_STAGES[i] || {}).c || STAGE_COL[0];
// новый список этапов: заказы остаются на своём этапе, а если его удалили — встают на предыдущий
function stagesSave(list) {
  const old = SET_STAGES.map(s => s.id);
  S.projects.forEach(p => {
    if (p.stage < 0 || stagesOf(p) !== SET_STAGES) return;
    let i = Math.min(p.stage, old.length - 1), ni = -1;
    while (i >= 0 && (ni = list.findIndex(s => s.id === old[i])) < 0) i--;
    p.stage = Math.max(0, ni);
  });
  S.stages = list.map(s => ({ ...s })); applyStages(); save();
}

function startTrial(id) {
  S.plan = id; S.planUntil = Date.now() + 14 * DAYMS; S.trialUsed = true; S.paidPlan = false; save();
  closeSheet(); toast(`Включили «${TIERS[tierIdx(id)].n}» на 14 дней`); route();
}
function payDemo(id) {
  const T = TIERS[tierIdx(id)];
  sheet(`<h3>Тариф «${T.n}»</h3><p class="hint">Оплата картой появится в рабочей версии. Чтобы посмотреть, как всё работает, включим тариф в демо.</p>
  <button class="btn main block" style="margin-top:14px" onclick="setPlan('${id}')">Включить в демо</button>`);
}
function setPlan(id) {
  S.plan = id; S.planUntil = null; S.paidPlan = id !== 'free'; save();
  closeSheet(); toast(id === 'free' ? 'Вы на тарифе «Старт»' : `Тариф «${TIERS[tierIdx(id)].n}» включён`); route();
}
function trialNote() {
  if (S.plan === 'free' || S.paidPlan || !S.planUntil) return '';
  const left = trialLeft(), T = TIERS[tierIdx(S.plan)] || TIERS[1];
  return left > 0 ? `<a class="note trial" href="#plans">Пробный период «${T.n}»: ${plural(left, 'день', 'дня', 'дней')}. Потом — бесплатный «Старт» или платный тариф ›</a>`
    : `<a class="note trial" href="#plans">Пробный период закончился, вы на бесплатном «Старте». Тарифы ›</a>`;
}

// ---------- компания и команда ----------
function company() { return S.company || (S.company = { name: 'Яна — мебельные фасады', city: 'Калининград', phone: '+7 911 459-13-17', site: 'fasad-yana.ru', req: '', logo: '' }); }
const ROLES = [['owner', 'Владелец'], ['manager', 'Менеджер'], ['measure', 'Замерщик'], ['design', 'Дизайнер'], ['shop', 'Цех'], ['install', 'Монтажник']];
const roleName = r => (ROLES.find(x => x[0] === r) || ['', 'Сотрудник'])[1];
const TM = id => (S.team || []).find(m => m.id === id);
const TEAM_COLORS = ['#6366f1', '#0ea5e9', '#f59e0b', '#10b981', '#ec4899', '#8b5cf6', '#14b8a6', '#f97316'];
const avaOf = (m, size = 26) => `<span class="ava" title="${esc(m.name)}" style="background:${m.color};width:${size}px;height:${size}px;font-size:${Math.round(size * .4)}px">${initials(m.name)}</span>`;
function avasOf(ids, size = 24) { const ms = (ids || []).map(TM).filter(Boolean); return ms.length ? `<span class="avs">${ms.map(m => avaOf(m, size)).join('')}</span>` : ''; }

// ---------- заказы ----------
const myOrders = () => S.projects.filter(p => p.producer === 'yana' && p.stage >= 0);
const lastStage = p => stagesOf(p).length - 1;
const isDone = p => p.stage >= lastStage(p);
const activeOrders = () => myOrders().filter(p => !isDone(p));
const orderSum = p => p.sum != null && p.sum !== '' ? +p.sum : Math.round(price(p));
const paidOf = p => (p.pays || []).reduce((a, x) => a + (+x.sum || 0), 0);
const debtOf = p => Math.max(0, orderSum(p) - paidOf(p));
const byDue = (a, b) => (a.due || 9e15) - (b.due || 9e15);
// заказ только на фасады идёт по этапам цеха фасадов — кладём его в похожую колонку воронки
const FAC_ROLE = ['new', 'buy', 'make', 'make', 'make', 'install', 'done'];
function colOf(p) {
  const n = SET_STAGES.length;
  if (stagesOf(p) !== STAGES) return Math.max(0, Math.min(p.stage, n - 1));
  const i = stIdx(FAC_ROLE[p.stage] || 'new');
  return i >= 0 ? i : Math.min(n - 1, Math.round(p.stage / (STAGES.length - 1) * (n - 1)));
}
function logTo(p, t) { (p.log = p.log || []).push({ at: Date.now(), t }); }
function srcOf(p) { return p.src || (p.kind === 'parts' ? 'basis' : p.owner === 'pro' ? 'manual' : 'site'); }
function srcTag(p) { return { site: '<span class="tag acc">с сайта</span>', basis: '<span class="tag">Базис</span>', kp: '<span class="tag">из КП</span>' }[srcOf(p)] || ''; }
function dueHtml(p) {
  if (!p.due || isDone(p)) return '';
  const d = daysTo(p.due);
  if (d < 0) return `<span class="due bad">просрочен ${-d} дн.</span>`;
  if (d <= 2) return `<span class="due warn">сдать ${dayWord(p.due)}</span>`;
  return `<span class="due">до ${dmyOf(p.due)}</span>`;
}
const stagePill = (i, t) => `<span class="stg" style="--c:${stColor(i)}"><i></i>${esc(t || (SET_STAGES[i] || {}).t || '')}</span>`;
function stageTagPro(p) { return isDone(p) ? '<span class="tag ok">Сдан</span>' : stagePill(colOf(p)); }
function newOrder(o) {
  const p = { id: 'p' + Date.now(), kind: 'order', model: 'flat', color: 'RAL 9016', cover: 'mat', items: [], created: Date.now(), owner: 'pro', producer: 'yana', stage: 0, pays: [], exps: [], team: [], log: [], ...o };
  p.order = 'Ф-' + (++S.seq); logTo(p, 'Заказ создан');
  S.projects.unshift(p); save(); return p;
}
const KIND_OF = { 'Кухня': 'kitchen', 'Шкаф': 'wardrobe', 'Гардеробная': 'wardrobe', 'Прихожая': 'hall', 'Ванная': 'bath' };

// ---------- демо-данные кабинета (один раз) ----------
function ensureCRM() {
  if (S.crm) return;
  const t = Date.now(), at = (d, h = 12) => { const x = new Date(t + d * DAYMS); x.setHours(h, 0, 0, 0); return x.getTime(); };
  // заказы мебели из прошлой версии: этапов стало 8 вместо 7
  S.projects.forEach(p => {
    if (p.kind === 'set' && p.stage >= 0) p.stage = [0, 1, 3, 5, 5, 6, 7][p.stage] ?? p.stage;
    if (p.producer === 'yana' && p.stage > 0 && !(p.team || []).length) p.team = ['u1']; // начатые заказы ведёт владелец
  });
  company();
  if (S.welcomed) S.role = 'pro'; // сайт теперь в первую очередь для мебельщика
  S.plan = 'master'; S.planUntil = t + 14 * DAYMS; S.trialUsed = true; S.paidPlan = false;
  S.team = [
    { id: 'u1', name: 'Яна', role: 'owner', phone: '+7 911 459-13-17', color: '#6366f1', me: true },
    { id: 'u2', name: 'Сергей', role: 'measure', phone: '+7 900 100-20-31', color: '#0ea5e9' },
    { id: 'u3', name: 'Ольга', role: 'design', phone: '+7 900 100-20-32', color: '#ec4899' },
    { id: 'u4', name: 'Андрей', role: 'install', phone: '+7 900 100-20-33', color: '#10b981' }
  ];
  S.kps = []; S.kpSeq = 0; S.usage = { basis: [] };
  let n = 0;
  const mk = o => { const p = { id: 'o' + (++n) + t.toString(36).slice(-4), kind: 'order', model: 'flat', color: 'RAL 9016', cover: 'mat', items: [], owner: 'pro', producer: 'yana', pays: [], team: [], log: [], ...o }; p.order = 'Ф-' + (++S.seq); p.log.unshift({ at: p.created, t: 'Заказ создан' }); S.projects.push(p); return p; };
  const tpl = i => { try { return presetCfg(TEMPLATES[i]); } catch (e) { return null; } };
  const fromCfg = c => c ? { kind: 'set', cfg: c, model: c.model, color: c.color, cover: c.cover, items: estimate(c).facades } : {};
  const o1 = mk({ ...fromCfg(tpl(1)), name: 'Кухня угловая 3,2 м', client: 'Марина Белова', phone: '+7 900 512-44-10', addr: 'ул. Горького, 112', stage: 0, created: t - 3 * 3600e3, src: 'site' });
  S.chats.unshift({ id: 'c-' + o1.id, kind: 'dm', with: 'yana', project: o1.id, unread: 1, other: true, msgs: [{ me: true, project: o1.id, text: 'Здравствуйте! Собрала кухню у вас на сайте. Посчитайте, пожалуйста, хотим к весне', at: t - 3 * 3600e3 }] });
  const o2 = mk({ ...fromCfg(tpl(0)), name: 'Кухня прямая 3 м', client: 'Анна Ракитина', phone: '+7 900 233-71-08', addr: 'Ленинский пр., 30', stage: 2, created: t - 6 * DAYMS, due: at(34), team: ['u3'], src: 'site' });
  mk({ name: 'Шкаф-купе в прихожую', what: 'Шкаф', client: 'Игорь Седов', phone: '+7 900 318-02-55', addr: 'ул. Пролетарская, 7, кв. 41', stage: 1, sum: 86000, created: t - 2 * DAYMS, due: at(35), team: ['u2'], meas: { ts: at(1, 12), who: 'u2' } });
  const o4 = mk({ name: 'Гардеробная 2,6 м', what: 'Гардеробная', client: 'Дмитрий Ковалёв', phone: '+7 900 640-17-93', addr: 'ул. Сельма, 9', stage: 3, sum: 158000, created: t - 9 * DAYMS, due: at(28), team: ['u3', 'u1'], pays: [{ at: t - DAYMS, sum: 50000, n: 'Предоплата' }] });
  const c3 = tpl(3);
  mk({ name: 'Кухня с островом', what: 'Кухня', client: 'Семья Гусевых', phone: '+7 900 871-12-40', addr: 'ул. Тенистая, 3', parts: c3 ? partsOf(c3) : undefined, src: 'basis', stage: 5, sum: 389000, created: t - 21 * DAYMS, due: at(9), team: ['u1', 'u4'], pays: [{ at: t - 18 * DAYMS, sum: 200000, n: 'Предоплата' }] });
  mk({ name: 'Комод в детскую', what: 'Другое', client: 'Светлана Миронова', phone: '+7 900 871-56-23', stage: 4, sum: 41000, created: t - 16 * DAYMS, due: at(-2), team: ['u1'], pays: [{ at: t - 15 * DAYMS, sum: 20000, n: 'Предоплата' }] });
  mk({ name: 'Тумба под раковину', what: 'Ванная', client: 'Ксения Лебедева', phone: '+7 900 455-90-31', addr: 'ул. Багратиона, 52', stage: 6, sum: 32000, created: t - 25 * DAYMS, due: at(1), team: ['u4'], pays: [{ at: t - 24 * DAYMS, sum: 16000, n: 'Предоплата' }] });
  mk({ name: 'Кухня 2,4 м', what: 'Кухня', client: 'Павел Орлов', phone: '+7 900 702-38-64', stage: 7, sum: 176000, created: t - 40 * DAYMS, due: at(-6), doneAt: at(-6), team: ['u1', 'u4'], pays: [{ at: t - 39 * DAYMS, sum: 90000, n: 'Предоплата' }, { at: t - 6 * DAYMS, sum: 86000, n: 'Окончательный расчёт' }] });
  // КП
  const kp = o => { const k = { id: 'k' + (S.kpSeq + 1) + t.toString(36).slice(-4), no: ++S.kpSeq, status: 'draft', disc: 0, days: 30, pre: 50, warr: 12, note: '', ...o }; k.valid = k.valid || k.created + 14 * DAYMS; S.kps.unshift(k); return k; };
  const L = (n, q, u, p) => ({ n, q, u, p });
  kp({ client: 'Роман Ефимов', phone: '+7 900 377-81-02', title: 'Шкаф распашной в спальню', status: 'declined', created: t - 12 * DAYMS, lines: [L('Шкаф распашной 2,0 м, ЛДСП Egger', 1, 'компл.', 68000), L('Доставка и сборка', 1, 'усл.', 6000)] });
  const k2 = kp({ client: o4.client, phone: o4.phone, title: o4.name, order: o4.id, status: 'accepted', created: t - 8 * DAYMS, lines: [L('Корпус гардеробной, ЛДСП Egger 16 мм', 1, 'компл.', 92000), L('Фасады МДФ, эмаль', 6, 'шт', 7500), L('Фурнитура: штанги, ящики с доводчиком', 1, 'компл.', 14000), L('Доставка и монтаж', 1, 'усл.', 7000)] });
  o4.kp = k2.id; o4.log.push({ at: k2.created, t: 'Создано ' + kpNo(k2) }, { at: k2.created + DAYMS, t: kpNo(k2) + ' принято' });
  const k3 = kp({ client: o2.client, phone: o2.phone, title: o2.name, order: o2.id, status: 'sent', created: t - 2 * DAYMS, lines: kpLinesOf(o2), cfg: o2.cfg ? JSON.parse(JSON.stringify(o2.cfg)) : null });
  o2.kp = k3.id; o2.log.push({ at: k3.created, t: 'Создано ' + kpNo(k3) });
  kp({ client: 'Виктория Соболева', phone: '+7 900 610-45-77', title: 'Кухня прямая 3,4 м', status: 'draft', created: t - 3600e3, lines: [L('Кухня: корпуса и фасады', 1, 'компл.', 168000), L('Столешница, кварц', 3.4, 'м', 29000), L('Сборка и установка', 1, 'усл.', 16000)] });
  S.crm = 1; save();
}

// новый дизайн: цвета команды, ставки быстрой цены и демо-расходы (один раз)
function ensureCRM2() {
  if ((S.crm || 0) >= 2) return;
  const map = { '#8a6a45': '#6366f1', '#4f6d7a': '#0ea5e9', '#7a5a7a': '#ec4899', '#5a7a4f': '#10b981', '#9a5a3c': '#f97316', '#3f6f8f': '#14b8a6', '#6b6258': '#8b5cf6', '#7a6a2f': '#f59e0b' };
  (S.team || []).forEach(m => { if (map[m.color]) m.color = map[m.color]; });
  S.rates = S.rates || { kitchen: 45000, wardrobe: 32000, facade: 11000, mount: 10 };
  S.exps = S.exps || [];
  const t = Date.now(), ago = d => t - d * DAYMS, O = name => myOrders().find(p => p.client === name);
  const add = (p, d, sum, cat, n = '') => p && (p.exps = p.exps || []).push({ at: ago(d), sum, cat, n });
  if (O('Семья Гусевых') && !S.exps.length && !myOrders().some(p => (p.exps || []).length)) {
    const g = O('Семья Гусевых'), k = O('Дмитрий Ковалёв'), m = O('Светлана Миронова'), l = O('Ксения Лебедева'), o = O('Павел Орлов');
    add(g, 17, 86000, 'Материалы', 'ЛДСП Egger, ХДФ, кромка'); add(g, 16, 42000, 'Фурнитура', 'Blum'); add(g, 11, 64000, 'Материалы', 'Фасады МДФ, эмаль');
    add(k, 1, 31000, 'Материалы'); add(m, 14, 9800, 'Материалы'); add(l, 22, 7400, 'Материалы'); add(l, 3, 3000, 'Работа');
    add(o, 38, 48000, 'Материалы'); add(o, 37, 17500, 'Фурнитура'); add(o, 6, 12000, 'Работа');
    const d = new Date(), m1 = Math.min(t, new Date(d.getFullYear(), d.getMonth(), 1, 10).getTime()), m0 = new Date(d.getFullYear(), d.getMonth() - 1, 1, 10).getTime();
    S.exps.push({ at: m1, sum: 35000, cat: 'Аренда', n: 'Аренда цеха' }, { at: m0, sum: 35000, cat: 'Аренда', n: 'Аренда цеха' }, { at: ago(5), sum: 6000, cat: 'Реклама', n: 'Авито' }, { at: ago(12), sum: 4800, cat: 'Прочее', n: 'Пильные диски и свёрла' });
  }
  S.crm = 2; save();
}

// ---------- навигация ----------
// телефон: Заказы · КП · «Создать» · Деньги · Ещё; компьютер: всё слева, «Создать» — главная кнопка
const _tabsBase = tabs;
tabs = function (cur) {
  if (S.role !== 'pro') return _tabsBase(cur);
  cur = cur || window._tab; window._tab = cur;
  const u = unreadTotal(), T = tier(), left = trialLeft();
  const list = [['orders', 'Заказы', I.orders], ['kps', 'КП', I.kp], ['+', 'Создать', I.plus], ['money', 'Деньги', I.money], ['team', 'Команда', I.team, 'wide'], ['build', 'Конструктор', I.build, 'wide'], ['chats', 'Чаты', I.chat, 'wide'], ['quick', 'Быстрая цена', I.calc, 'wide'], ['more', 'Ещё', I.more]];
  const sub = !S.paidPlan && left && S.plan === planId() && planId() !== 'free' ? 'пробный, ещё ' + plural(left, 'день', 'дня', 'дней') : T.m ? rub(T.m) + ' в месяц' : 'бесплатно';
  $('#tabs').innerHTML = `<a class="side-logo" href="#">${BRAND.name}<span>${BRAND.dot}</span></a>` + list.map(([k, t, ic, cls]) => k === '+'
    ? `<a class="fab" role="button" tabindex="0" href="javascript:void 0" onclick="plusSheet()">${ic}<span>${t}</span></a>`
    : `<a href="#${k}" class="${cur === k ? 'on' : ''} ${cls || ''}">${ic}<span>${t}</span>${u && (k === 'chats' || (k === 'more' && !WIDE())) ? `<span class="cnt">${u}</span>` : ''}</a>`).join('')
    + `<a class="side-plan" href="#plans"><b>Тариф «${T.n}»</b><span>${sub}</span></a>`;
};
const chatBtn = () => { const u = unreadTotal(); return `<a class="iconbtn chatb" href="#chats" aria-label="Чаты">${I.chat}${u ? `<span class="dot">${u}</span>` : ''}</a>`; };
const toRole = (pro, cl) => () => S.role === 'pro' ? pro : cl;
// на телефоне эти разделы живут в «Ещё», на компьютере — в боковом меню
const mobMore = k => () => S.role === 'pro' && !WIDE() ? 'more' : k;
Object.assign(VIEWS, { kps: v => vKPs(v), kp: (v, id) => vKP(v, id), kv: (v, id) => vKV(v, id), team: v => vTeam(v), more: v => vMore(v), money: v => vMoney(v), stages: v => vStages(v), quick: v => vQuick(v) });
Object.assign(VIEW_TAB, { kp: 'kps', me: toRole('more', 'me'), plans: toRole('more', 'me'), price: toRole('more', 'me'), market: toRole('more', 'market'), maker: toRole('more', 'market'), team: mobMore('team'), build: mobMore('build'), chats: mobMore('chats'), chat: mobMore('chats'), quick: mobMore('quick'), stages: 'more' });
visibleChats = function () { return S.chats.filter(c => c.kind === 'group' || (S.role === 'pro' ? c.with === 'yana' : !c.other)); };
const _vMeBase = vMe;
vMe = function (v) { if (S.role === 'pro') return vMore(v); _vMeBase(v); };
resetAll = function () { localStorage.removeItem('fasady'); localStorage.removeItem('fasady.draft'); S = seedState(); applyStages(); ensureCRM(); ensureCRM2(); applyTheme(); save(); location.hash = ''; route(); };
// шапка страницы: на компьютере — крупный заголовок, на телефоне у подстраниц — стрелка «назад»
function pageTop(title, sub, act, back, mode) {
  if (back && (mode === 'sub' || !WIDE())) { bar(title, back); return `<div class="phead sub">${sub ? `<p class="hint sp">${sub}</p>` : '<span class="sp"></span>'}${act || ''}</div>`; }
  bar(chatBtn());
  return `<div class="phead"><div class="sp"><h1>${title}</h1>${sub ? `<p class="hint">${sub}</p>` : ''}</div>${act || ''}</div>`;
}

// ---------- первый экран: сначала мебельщик ----------
vWelcome = function (v) {
  bar('');
  $('#tabs').style.display = 'none'; document.body.dataset.page = 'welcome';
  const F = [['#3b82f6', I.orders, 'Заказы по этапам', 'От заявки до монтажа. Видно, кто ведёт и когда сдавать.'],
    ['#8b5cf6', I.kp, 'КП за минуту', 'Ссылкой или PDF — клиент примет в один клик.'],
    ['#22c55e', I.money, 'Деньги', 'Оплаты, расходы и прибыль по каждому заказу.'],
    ['#f97316', I.qr, 'Базис и QR-бирки', 'Детали из Базиса, раскрой и бирки для цеха.'],
    ['#06b6d4', I.team, 'Команда', 'Замерщик, цех и монтажники видят свои заказы.'],
    ['#ec4899', I.calc, 'Быстрая цена', 'Назовите цену, пока клиент на телефоне.']];
  v.innerHTML = `
  <div class="hero">
    <span class="pill">Для мебельщиков и мастерских</span>
    <h2>Заказы, КП, деньги и команда — в одном телефоне</h2>
    <p>Ведите заказы по этапам, отправляйте КП, считайте прибыль и печатайте бирки для цеха. А клиенты сами соберут кухню в конструкторе и пришлют вам с ценой.</p>
    <button class="btn main big" onclick="S.welcomed=true;S.role='pro';save();location.hash='orders';route()">Начать бесплатно</button>
    <p class="hint">14 дней — все функции «Мастера», потом бесплатный «Старт» или платный тариф. Карта не нужна.</p>
  </div>
  <div class="feats">${F.map(([c, ic, t, d]) => `<div class="feat"><div class="fi c" style="--c:${c}">${ic}</div><div><b>${t}</b><div class="hint">${d}</div></div></div>`).join('')}</div>
  <button class="btn block" style="margin-top:12px" onclick="S.welcomed=true;S.role='client';save();location.hash='build';route()">Я заказчик — собрать кухню</button>`;
};

// ---------- заказы: воронка ----------
let OV = 'kanban', OM = 'all', OQ = '';
vOrders = function (v) {
  const all = myOrders(), act = all.filter(p => !isDone(p)), done = all.filter(isDone);
  const mine = p => OM === 'all' || (OM === 'none' ? !(p.team || []).length : (p.team || []).includes(OM));
  const sumAct = act.reduce((a, p) => a + orderSum(p), 0), paidAct = act.reduce((a, p) => a + paidOf(p), 0), money = can('money');
  const lock = '<b class="muted">—</b><small>на «Мастере»</small>';
  v.innerHTML = pageTop('Заказы', `${plural(act.length, 'заказ', 'заказа', 'заказов')} в работе${sumAct ? ' · ' + short(sumAct) : ''}`, '<button class="btn sm main" onclick="newOrderSheet()">+ Заказ</button>') + `
  ${trialNote()}${obCard()}
  <label class="search">${I.search}<input id="oq" type="search" placeholder="Поиск: клиент, телефон, номер заказа" value="${esc(OQ)}" oninput="OQ=this.value;orderSearch()" autocomplete="off"></label>
  <div id="ores"></div>
  <div id="oboard">
  <div class="kpi3">
    <div class="kpi"><span class="kl"><i style="background:#3b82f6"></i>В работе</span><b>${act.length}</b><small>${short(sumAct)}</small></div>
    <a class="kpi" href="#money"><span class="kl"><i style="background:var(--ok)"></i>Получено</span>${money ? `<b>${short(paidAct)}</b><small>от клиентов</small>` : lock}</a>
    <a class="kpi" href="#money"><span class="kl"><i style="background:#f97316"></i>К оплате</span>${money ? `<b>${short(sumAct - paidAct)}</b><small>остаток</small>` : lock}</a>
  </div>
  ${todayCard(act)}
  <div class="vtabs"><div class="seg">${[['kanban', 'Этапы'], ['list', 'Список'], ['archive', 'Архив · ' + done.length]].map(([k, n]) => `<button class="${OV === k ? 'on' : ''}" onclick="OV='${k}';route()">${n}</button>`).join('')}</div><a class="btn sm link" href="#stages" title="Настроить этапы">${I.steps}<span class="wtxt">Настроить этапы</span></a></div>
  <div class="chips" style="margin-top:10px">${[['all', 'Все'], ...(S.team || []).map(m => [m.id, m.name]), ['none', 'Без ответственного']].map(([k, n]) => `<button class="chip ${OM === k ? 'on' : ''}" onclick="OM='${k}';route()">${esc(n)}</button>`).join('')}</div>
  ${OV === 'kanban' ? kanbanHTML(act.filter(mine), done.filter(mine)) : OV === 'list' ? listHTML(act.filter(mine).sort(byDue)) : listHTML(done.filter(mine).sort((a, b) => (b.doneAt || b.created) - (a.doneAt || a.created)), true)}
  <div class="card basis"><div class="fi c" style="--c:#64748b">${I.basis}</div><div class="sp"><b>Проект в Базисе?</b><div class="hint">Загрузите ведомость деталей — заведём заказ, посчитаем листы и кромку, построим раскрой.</div><button class="btn sm" onclick="importParts()">Загрузить из Базиса</button></div></div>
  </div>`;
  if (OQ) orderSearch();
};
// поиск обновляет только список под строкой — курсор остаётся в поле
function orderSearch() {
  const box = $('#ores'), board = $('#oboard'); if (!box) return;
  const q = OQ.trim().toLowerCase(), dq = q.replace(/\D/g, '');
  if (!q) { box.innerHTML = ''; board.style.display = ''; return; }
  const found = myOrders().filter(p => [p.client, p.name, p.order, p.addr].some(x => String(x || '').toLowerCase().includes(q)) || (dq.length >= 3 && String(p.phone || '').replace(/\D/g, '').includes(dq)));
  board.style.display = 'none';
  box.innerHTML = found.length ? `<div class="hint" style="margin:12px 4px 0">Нашли: ${found.length}</div>${listHTML(found.sort(byDue))}` : '<div class="empty"><b>Ничего не нашли</b>Проверьте имя, номер заказа или телефон.</div>';
}
function kanbanHTML(list, done) {
  const st = SET_STAGES, last = st.length - 1;
  return `<div class="kb">${st.map((s, i) => {
    const items = i === last ? done.slice().sort((a, b) => (b.doneAt || b.created) - (a.doneAt || a.created)).slice(0, 3) : list.filter(p => colOf(p) === i).sort(byDue);
    const sum = items.reduce((a, p) => a + orderSum(p), 0);
    return `<div class="kbcol" style="--c:${stColor(i)}"><div class="kbh"><span class="sdot"></span><b>${esc(s.t)}</b><span class="kbn">${i === last ? done.length : items.length}</span></div>
      ${items.length && i < last ? `<div class="kbs">${short(sum)}</div>` : ''}
      ${items.map(cardHTML).join('') || '<div class="kbe">Пока пусто</div>'}
      ${i === last && done.length > 3 ? `<button class="btn link sm" onclick="OV='archive';route()">Весь архив · ${done.length}</button>` : ''}</div>`;
  }).join('')}</div>`;
}
function cardHTML(p) {
  const money = can('money'), sum = orderSum(p), debt = debtOf(p);
  const pay = !money || !sum || isDone(p) ? '' : !debt ? '<span class="tag ok">оплачен</span>' : paidOf(p) ? `<span class="hint">ост. ${rub(debt)}</span>` : '<span class="tag warn">без предоплаты</span>';
  return `<a class="kbc" href="#order/${p.id}">
    <div class="row"><b class="sp ell">${esc(p.client || 'Клиент')}</b>${srcTag(p)}</div>
    <div class="kbm ell">${p.order} · ${esc(p.name)}</div>
    <div class="row kbf"><b>${sum ? rub(sum) : '<span class="hint">без суммы</span>'}</b><span class="sp"></span>${dueHtml(p)}</div>
    <div class="row kbf">${avasOf(p.team) || '<span class="hint">не назначен</span>'}<span class="sp"></span>${pay}</div>
  </a>`;
}
function listHTML(list, archive) {
  if (!list.length) return `<div class="empty">${archive ? 'Сданных заказов пока нет' : 'Здесь пусто'}</div>`;
  return `<div class="card list olist">${list.map(p => `<a class="li" href="#order/${p.id}"><div class="sp" style="min-width:0">
    <div class="row"><span class="t sp ell">${esc(p.client || 'Клиент')}</span><b class="nw">${orderSum(p) ? rub(orderSum(p)) : ''}</b></div>
    <div class="row"><span class="s sp ell">${p.order} · ${esc(p.name)}</span>${archive ? `<span class="hint">${dmyOf(p.doneAt || p.created)}</span>` : dueHtml(p)}</div>
    <div class="row" style="margin-top:6px">${stageTagPro(p)}<span class="sp"></span>${avasOf(p.team, 22)}</div></div></a>`).join('')}</div>`;
}
function todayCard(act) {
  const items = [], mi = stIdx('measure');
  act.forEach(p => {
    if (p.meas && colOf(p) <= mi && daysTo(p.meas.ts) >= 0 && daysTo(p.meas.ts) <= 2) items.push([p.meas.ts, `Замер · ${esc(p.client)}`, `${dayWord(p.meas.ts)}, ${hmOf(p.meas.ts)}${TM(p.meas.who) ? ' · ' + esc(TM(p.meas.who).name) : ''}`, p.id, 'meas', I.ruler]);
    if (p.due && daysTo(p.due) <= 2) items.push([p.due, `${daysTo(p.due) < 0 ? 'Просрочен' : 'Сдать'} · ${esc(p.client)}`, `${esc(p.name)} · ${daysTo(p.due) < 0 ? 'срок был ' + dmyOf(p.due) : dayWord(p.due)}`, p.id, daysTo(p.due) < 0 ? 'bad' : 'warn', daysTo(p.due) < 0 ? I.alert : I.clock]);
  });
  const nobody = act.filter(p => !(p.team || []).length).length;
  if (!items.length && !nobody) return '';
  items.sort((a, b) => a[0] - b[0]);
  return `<div class="card today"><div class="row"><b class="sp">Ближайшее</b><span class="hint">${Math.min(4, items.length) + (nobody ? 1 : 0)}</span></div>
    ${items.slice(0, 4).map(([, t, s, id, cls, icn]) => `<a class="tdi ${cls}" href="#order/${id}"><span class="ti">${icn}</span><span class="sp"><span class="t">${t}</span><span class="s">${s}</span></span>${I.chev}</a>`).join('')}
    ${nobody ? `<button class="tdi none" onclick="OM='none';OV='list';route()"><span class="ti">${I.user}</span><span class="sp"><span class="t">${plural(nobody, 'заказ', 'заказа', 'заказов')} без ответственного</span><span class="s">Назначьте, кто ведёт</span></span>${I.chev}</button>` : ''}</div>`;
}

// ---------- новый заказ ----------
let NO = null;
function newOrderSheet() {
  if (!gate('orders')) return;
  NO = NO || { what: 'Кухня', team: [] };
  const chip = (on, txt, js) => `<button class="chip ${on ? 'on' : ''}" onclick="${js}">${txt}</button>`;
  sheet(`<h3>Новый заказ</h3>
  <label class="f">Клиент</label><input class="in" placeholder="Имя" value="${esc(NO.client || '')}" oninput="NO.client=this.value">
  <label class="f">Телефон</label><input class="in" inputmode="tel" placeholder="+7" value="${esc(NO.phone || '')}" oninput="NO.phone=this.value">
  <label class="f">Что делаем</label><div class="chips wrap">${['Кухня', 'Шкаф', 'Гардеробная', 'Прихожая', 'Ванная', 'Другое'].map(w => chip(NO.what === w, w, `NO.what='${w}';pickOne(this)`)).join('')}</div>
  <label class="f">Адрес</label><input class="in" placeholder="Улица, дом, квартира" value="${esc(NO.addr || '')}" oninput="NO.addr=this.value">
  <div class="two"><div><label class="f">Сумма, ₽</label><input class="in" inputmode="numeric" placeholder="можно позже" value="${esc(NO.sum || '')}" oninput="NO.sum=this.value"></div>
    <div><label class="f">Сдать до</label><input class="in" type="date" value="${esc(NO.due || '')}" oninput="NO.due=this.value"></div></div>
  <label class="f">Кто ведёт</label><div class="chips wrap">${(S.team || []).map(m => chip(NO.team.includes(m.id), esc(m.name), `NO.team=NO.team.includes('${m.id}')?NO.team.filter(x=>x!=='${m.id}'):NO.team.concat('${m.id}');this.classList.toggle('on')`)).join('')}</div>
  <button class="btn main block" style="margin-top:16px" onclick="createOrder()">Создать заказ</button>
  <div class="row" style="gap:8px;margin-top:8px"><button class="btn sp" onclick="NO=null;closeSheet();CFG=null;location.hash='build';toast('Соберите проект и нажмите «Готово» → «Создать заказ»')">В конструкторе</button><button class="btn sp" onclick="closeSheet();importParts()">Из Базиса</button></div>`);
}
function pickOne(b) { b.parentNode.querySelectorAll('.chip').forEach(c => c.classList.toggle('on', c === b)); }
function createOrder() {
  const n = NO || {};
  if (!(n.client || '').trim() && !(n.phone || '').trim()) { toast('Впишите имя или телефон клиента'); return; }
  const p = newOrder({ name: n.what === 'Другое' ? 'Заказ' : n.what, what: n.what, client: (n.client || '').trim() || 'Клиент', phone: (n.phone || '').trim(), addr: (n.addr || '').trim(), sum: n.sum ? Math.round(toNum(n.sum)) : null, due: n.due ? new Date(n.due + 'T12:00').getTime() : null, team: n.team || [], src: 'manual' });
  NO = null; obSet('order'); closeSheet(); toast(`Заказ ${p.order} создан`); location.hash = 'order/' + p.id;
}

// ---------- карточка заказа ----------
vOrder = function (id) {
  const v = $('#view'), p = PR(id);
  if (!p) { bar('Заказ', 'orders'); v.innerHTML = '<div class="empty"><b>Заказ не найден</b></div>'; return; }
  bar(`${p.order} · ${esc(p.client || 'Клиент')}`, 'orders');
  const st = stagesOf(p), last = st.length - 1, cur = Math.min(p.stage, last), ci = colOf(p);
  const chat = S.chats.find(c => c.kind === 'dm' && c.project === p.id);
  const k = p.kp && KPx(p.kp);
  const team = (p.team || []).map(TM).filter(Boolean);
  const nParts = p.parts ? p.parts.reduce((a, x) => a + x.q, 0) : 0;
  const qa = (href, icn, t, attrs = '') => `<a class="qai" href="${href}" ${attrs}><span>${icn}</span>${t}</a>`;
  const doc = (c, icn, t, s, js) => `<button class="doc" onclick="${js}"><div class="fi c" style="--c:${c}">${icn}</div><div class="sp"><b>${t}</b><div class="hint">${s}</div></div>${I.chev}</button>`;
  const head = `<div class="card ohead">
    <div class="row" style="flex-wrap:wrap;gap:6px">${isDone(p) ? '<span class="tag ok">Сдан</span>' : stagePill(ci)}${srcTag(p)}${dueHtml(p)}</div>
    <div class="row" style="align-items:flex-start;margin-top:8px"><div class="sp" style="min-width:0"><h2 class="otitle">${esc(p.name)}</h2>
      <div class="hint">${esc(p.client || 'Клиент')}${p.phone ? ' · <span class="nw">' + esc(p.phone) + '</span>' : ''}${p.addr ? '<br>' + esc(p.addr) : ''}</div></div>
      <button class="iconbtn" onclick="editOrderSheet('${p.id}')" aria-label="Изменить заказ" title="Изменить">${I.edit}</button></div>
    <div class="qa">${p.phone ? qa(telOf(p.phone), I.phone, 'Позвонить') + qa(waOf(p.phone, `Здравствуйте! Это ${company().name}, по заказу ${p.order}.`), I.wa, 'WhatsApp', 'target="_blank" rel="noopener"') : ''}${chat ? qa('#chat/' + chat.id, I.chat, 'Чат') : ''}${k ? qa('#kp/' + k.id, I.kp, 'КП') : qa('javascript:void 0', I.kp, 'Сделать КП', `onclick="kpFromOrder('${p.id}')"`)}</div>
  </div>`;
  const stage = `<div class="card stagecard" style="--c:${stColor(ci)}">
    <div class="row"><span class="hint sp">Этап ${cur + 1} из ${st.length}</span>${chat ? '<span class="hint">клиент видит этап</span>' : ''}</div>
    <div class="stt">${esc(st[cur].t)}</div><div class="hint">${esc(st[cur].d || '')}</div>
    <div class="segbar">${st.map((s, i) => `<i class="${i <= cur ? 'on' : ''}"></i>`).join('')}</div>
    ${p.stage < last ? `<button class="btn main block" onclick="setStage('${p.id}',${p.stage + 1})">${p.stage === 0 ? 'Принять в работу' : 'Дальше: ' + esc(st[p.stage + 1].t)}</button>` : `<p class="hint" style="margin:10px 0 0">Заказ сдан${p.doneAt ? ' ' + dmyOf(p.doneAt) : ''}.</p>`}
    <details class="allst"><summary>Все этапы</summary><div class="steps">${st.map((s, i) => `<div class="stp ${i < p.stage ? 'done' : i === p.stage ? 'cur' : 'todo'}" onclick="stageAsk('${p.id}',${i})"><div class="n">${i < p.stage ? '✓' : i + 1}</div><div><div class="t">${esc(s.t)}</div></div></div>`).join('')}</div>
      ${st === SET_STAGES ? '<a class="btn link sm" href="#stages">Настроить этапы</a>' : ''}</details>
  </div>`;
  const teamCard = `<div class="sec"><h2>Кто ведёт</h2><button class="btn link" onclick="assignSheet('${p.id}')">${team.length ? 'Изменить' : 'Назначить'}</button></div>
  <div class="card">${team.map(m => `<div class="tmr">${avaOf(m, 36)}<div class="sp"><b>${esc(m.name)}</b><div class="hint">${roleName(m.role)}</div></div>${m.phone ? `<a class="iconbtn" href="${telOf(m.phone)}" aria-label="Позвонить: ${esc(m.name)}">${I.phone}</a>` : ''}</div>`).join('') || `<button class="btn block" onclick="assignSheet('${p.id}')">Назначить ответственного</button>`}</div>`;
  const docs = `<div class="sec"><h2>Документы</h2></div>
  <div class="docs">
    ${doc('#8b5cf6', I.kp, k ? kpNo(k) : 'Сделать КП', k ? KP_ST[k.status][0] + ' · ' + rubx(kpTotal(k)) : 'Из сметы заказа — ссылкой или PDF', k ? `location.hash='kp/${k.id}'` : `kpFromOrder('${p.id}')`)}
    ${doc('#f59e0b', I.build, p.cfg ? 'Проект в конструкторе' : 'Собрать проект', p.cfg ? 'Схема, 3D, смета' : 'Схема, 3D и смета для клиента', `openCfg('${p.id}')`)}
    ${p.cfg || p.parts ? doc('#f97316', I.basis, 'Детали и раскрой', `${p.parts ? 'из Базиса · ' + plural(nParts, 'деталь', 'детали', 'деталей') : 'по проекту'} · листы и кромка`, `PARTS_TAB='list';location.hash='parts/${p.id}'`) : ''}
    ${p.cfg || p.parts ? doc('#0ea5e9', I.qr, 'QR-бирки на детали', 'Печать на А4 или на термопринтере', `labelsSheet('${p.id}')`) : ''}
    ${doc('#64748b', I.basis, p.parts ? 'Заменить ведомость Базиса' : 'Загрузить из Базиса', 'Excel или CSV с деталями', `importParts('${p.id}')`)}
  </div>`;
  v.innerHTML = `<div class="ord2"><div class="ocol">${head}${stage}${moneyCard(p)}${teamCard}${ci <= stIdx('measure') || p.meas ? measCard(p) : ''}</div>
  <div class="ocol">${docs}
  ${p.cfg ? `<div class="scheme" style="margin-top:12px"><div class="row" style="margin-bottom:6px"><b class="sp">Чертёж</b><button class="btn sm" onclick="printKP(PR('${p.id}').cfg, PR('${p.id}').name)">PDF</button></div><div class="svgwrap">${renderFront(p.cfg, 'draw')}</div></div>` : ''}
  ${!p.cfg && p.items && p.items.length ? `<div class="card" style="margin-top:12px"><b style="font-size:14px">Фасады: ${M(p.model).name}, ${C(p.color).n.toLowerCase()}, ${CV(p.cover).n.toLowerCase()}</b>
    ${p.items.map(i => `<div class="row" style="font-size:14px;padding:4px 0;border-bottom:1px solid var(--line)"><span>${i.h} × ${i.w} мм</span><span class="sp"></span><span>${i.q} шт</span></div>`).join('')}</div>` : ''}
  <div class="sec"><h2>Заметки</h2></div>
  <textarea class="in" rows="3" placeholder="Что важно не забыть: цвет кромки, этаж без лифта…" onchange="PR('${p.id}').notes=this.value;save();toast('Сохранено')">${esc(p.notes || '')}</textarea>
  ${(p.log || []).length ? `<details class="hist"><summary class="hint">История · ${p.log.length}</summary>${p.log.slice().reverse().map(l => `<div class="row"><span class="hint" style="flex:none">${dmyOf(l.at)}, ${hmOf(l.at)}</span><span class="sp">${esc(l.t)}</span></div>`).join('')}</details>` : ''}
  <button class="btn link block" style="margin-top:14px;color:var(--bad)" onclick="if(confirm('Удалить заказ ${p.order}?')){S.projects=S.projects.filter(x=>x.id!=='${p.id}');save();location.hash='orders'}">Удалить заказ</button></div></div>`;
};
function stageAsk(pid, i) {
  const p = PR(pid); if (!p || i === p.stage) return;
  if (confirm(`Поставить этап «${stagesOf(p)[i].t}»?`)) setStage(pid, i);
}
setStage = function (pid, i) {
  const p = PR(pid), st = stagesOf(p), last = st.length - 1;
  p.stage = i;
  if (i === last) p.doneAt = Date.now(); else delete p.doneAt;
  logTo(p, 'Этап: ' + st[i].t);
  const chat = S.chats.find(c => c.kind === 'dm' && c.project === pid);
  if (chat) chat.msgs.push({ sys: true, text: i === last ? `Заказ ${p.order} готов` : 'Этап: ' + st[i].t, at: Date.now() });
  save(); toast(i === last ? 'Заказ сдан и ушёл в архив' : 'Этап: ' + st[i].t); route();
};
function editOrderSheet(pid) {
  const p = PR(pid);
  sheet(`<h3>Заказ ${p.order}</h3>
  <label class="f">Что делаем</label><input class="in" id="eo-name" value="${esc(p.name)}">
  <label class="f">Клиент</label><input class="in" id="eo-client" value="${esc(p.client || '')}">
  <label class="f">Телефон</label><input class="in" id="eo-phone" inputmode="tel" value="${esc(p.phone || '')}" placeholder="+7">
  <label class="f">Адрес</label><input class="in" id="eo-addr" value="${esc(p.addr || '')}" placeholder="Улица, дом, квартира">
  <div class="two"><div><label class="f">Сумма, ₽</label><input class="in" id="eo-sum" inputmode="numeric" value="${p.sum != null ? p.sum : ''}" placeholder="${Math.round(price(p)) || 'по смете'}"></div>
    <div><label class="f">Сдать до</label><input class="in" id="eo-due" type="date" value="${p.due ? ymdOf(p.due) : ''}"></div></div>
  <button class="btn main block" style="margin-top:16px" onclick="saveOrderEdit('${pid}')">Сохранить</button>`);
}
function saveOrderEdit(pid) {
  const p = PR(pid), val = id => $('#' + id).value.trim();
  p.name = val('eo-name') || p.name; p.client = val('eo-client') || p.client; p.phone = val('eo-phone'); p.addr = val('eo-addr');
  p.sum = val('eo-sum') ? Math.round(toNum(val('eo-sum'))) : null;
  p.due = val('eo-due') ? new Date(val('eo-due') + 'T12:00').getTime() : null;
  logTo(p, 'Данные заказа изменены'); save(); closeSheet(); route(); toast('Сохранено');
}
function assignSheet(pid) {
  const p = PR(pid);
  sheet(`<h3>Кто ведёт ${p.order}</h3><p class="hint">${esc(p.client || '')} · ${esc(p.name)}</p>
  <div id="as-list">${(S.team || []).map(m => `<button class="opt ${(p.team || []).includes(m.id) ? 'on' : ''}" data-id="${m.id}" onclick="this.classList.toggle('on')">${avaOf(m, 36)}<div class="sp"><b>${esc(m.name)}</b><div class="s">${roleName(m.role)}</div></div><span class="ck"></span></button>`).join('')}</div>
  <button class="btn main block" style="margin-top:14px" onclick="assignSave('${pid}')">Сохранить</button>
  <a class="btn link block" style="margin-top:6px" href="#team">Добавить человека в команду</a>`);
}
function assignSave(pid) {
  const p = PR(pid);
  p.team = [...document.querySelectorAll('#as-list .opt.on')].map(b => b.dataset.id);
  logTo(p, 'Ведут: ' + (p.team.map(id => TM(id)?.name).filter(Boolean).join(', ') || 'никто'));
  save(); closeSheet(); route(); toast('Сохранено');
}
function measCard(p) {
  const m = p.meas, who = m && TM(m.who);
  return `<div class="sec"><h2>Замер</h2></div><div class="card"><div class="row"><div class="sp">${m ? `<b>${dayWord(m.ts)}, ${hmOf(m.ts)}</b><div class="hint">${who ? esc(who.name) + ' · ' : ''}${esc(p.addr || 'адрес не указан')}</div>`
    : p.measure ? `<b>Клиент записался</b><div class="hint">${esc(p.measure.when)}</div>` : '<span class="hint">Время замера не назначено</span>'}</div>
    <button class="btn sm" onclick="measSheet('${p.id}')">${m ? 'Перенести' : 'Назначить'}</button></div></div>`;
}
function measSheet(pid) {
  const p = PR(pid), tomorrow = new Date(Date.now() + DAYMS); tomorrow.setHours(12, 0, 0, 0);
  const m = p.meas || { ts: tomorrow.getTime(), who: ((S.team || []).find(x => x.role === 'measure') || {}).id };
  sheet(`<h3>Замер · ${esc(p.client || '')}</h3>
  <label class="f">Когда</label><input class="in" type="datetime-local" id="ms-ts" value="${ymdOf(m.ts)}T${hmOf(m.ts)}">
  <label class="f">Кто едет</label><div class="chips wrap" id="ms-who">${(S.team || []).map(x => `<button class="chip ${m.who === x.id ? 'on' : ''}" data-id="${x.id}" onclick="pickOne(this)">${esc(x.name)}</button>`).join('')}</div>
  <label class="f">Адрес</label><input class="in" id="ms-adr" value="${esc(p.addr || '')}" placeholder="Улица, дом, квартира">
  <button class="btn main block" style="margin-top:16px" onclick="measSave('${pid}')">Сохранить</button>`);
}
function measSave(pid) {
  const p = PR(pid), ts = new Date($('#ms-ts').value).getTime();
  if (!ts) { toast('Укажите дату и время'); return; }
  const who = $('#ms-who .chip.on')?.dataset.id || null;
  p.meas = { ts, who }; p.addr = $('#ms-adr').value.trim() || p.addr;
  if (who && !(p.team || []).includes(who)) p.team = (p.team || []).concat(who);
  logTo(p, `Замер: ${dayWord(ts)}, ${hmOf(ts)}${TM(who) ? ' · ' + TM(who).name : ''}`);
  const chat = S.chats.find(c => c.kind === 'dm' && c.project === pid);
  if (chat) chat.msgs.push({ sys: true, text: `Замер назначен: ${new Date(ts).toLocaleDateString('ru-RU', { weekday: 'long', day: 'numeric', month: 'long' })}, ${hmOf(ts)}`, at: Date.now() });
  save(); closeSheet(); route(); toast('Замер назначен');
}
function openCfg(pid) {
  const p = PR(pid);
  if (CFG && CFG.kind && CFG.kind !== 'facades') saveDraft();
  CFG = p.cfg ? JSON.parse(JSON.stringify(p.cfg)) : newSet(KIND_OF[p.what] || 'kitchen');
  CFG.id = pid; CFG.name = p.name; SEL = null;
  location.hash = 'build';
  toast(p.cfg ? 'Открыли проект заказа ' + p.order : 'Соберите проект и нажмите «Готово» → «Сохранить в заказ»');
}

// конструктор у мебельщика: проект сразу превращается в заказ или КП
const _doneSetBase = doneSet;
doneSet = function () {
  if (S.role !== 'pro') return _doneSetBase();
  const e = estimate(CFG);
  if (!e.n && !usedW(CFG)) { toast('Сначала добавьте модули'); return; }
  const o = CFG.id && PR(CFG.id) && PR(CFG.id).producer === 'yana' && PR(CFG.id).stage >= 0 ? PR(CFG.id) : null;
  sheet(`<h3>Проект готов</h3><p class="hint">≈ ${rub(e.total)} · ${PRODUCTS[CFG.kind].n.toLowerCase()}, ${nFac(e.n)}</p>
  ${o ? `<button class="opt" onclick="cfgToOrder('${o.id}')"><div class="ic">${I.orders}</div><div class="sp"><b>Сохранить в заказ ${o.order}</b><div class="s">${esc(o.client || '')} · проект и смета обновятся</div></div>›</button>` : ''}
  <button class="opt" onclick="cfgOrderSheet()"><div class="ic">${I.orders}</div><div class="sp"><b>${o ? 'Новый заказ из проекта' : 'Создать заказ'}</b><div class="s">Клиент, телефон и срок — заказ появится в воронке</div></div>›</button>
  <button class="opt" onclick="cfgKP()"><div class="ic">${I.kp}</div><div class="sp"><b>Сделать КП</b><div class="s">Смета станет КП: отправите ссылкой или PDF</div></div>›</button>
  <button class="opt" onclick="saveSet('link')"><div class="ic">🔗</div><div class="sp"><b>Ссылка для клиента</b><div class="s">Посмотрит в 3D и согласует без регистрации</div></div>›</button>
  <button class="opt" onclick="printKP()"><div class="ic">${I.proj}</div><div class="sp"><b>Скачать PDF</b><div class="s">Схема, смета и размеры фасадов</div></div>›</button>`);
};
const cfgCopy = () => { const c = JSON.parse(JSON.stringify(CFG)); delete c.id; delete c.name; return c; };
const cfgName = () => CFG.name || PRODUCTS[CFG.kind].n + ' ' + (usedW(CFG) / 1000).toFixed(1).replace('.', ',') + ' м';
function cfgToOrder(pid) {
  const p = PR(pid), e = estimate(CFG);
  Object.assign(p, { kind: 'set', cfg: cfgCopy(), model: CFG.model, color: CFG.color, cover: CFG.cover, items: e.facades });
  logTo(p, 'Проект обновлён в конструкторе'); save(); closeSheet(); location.hash = 'order/' + pid; toast('Проект сохранён в заказ ' + p.order);
}
function cfgOrderSheet() {
  sheet(`<h3>Новый заказ</h3><p class="hint">${esc(cfgName())} · ≈ ${rub(estimate(CFG).total)}</p>
  <label class="f">Клиент</label><input class="in" id="co-client" placeholder="Имя">
  <label class="f">Телефон</label><input class="in" id="co-phone" inputmode="tel" placeholder="+7">
  <label class="f">Сдать до</label><input class="in" id="co-due" type="date">
  <button class="btn main block" style="margin-top:16px" onclick="cfgOrderSave()">Создать заказ</button>`);
}
function cfgOrderSave() {
  if (!gate('orders')) return;
  const e = estimate(CFG), due = $('#co-due').value;
  const p = newOrder({ kind: 'set', name: cfgName(), cfg: cfgCopy(), model: CFG.model, color: CFG.color, cover: CFG.cover, items: e.facades, client: $('#co-client').value.trim() || 'Клиент', phone: $('#co-phone').value.trim(), due: due ? new Date(due + 'T12:00').getTime() : null, src: 'manual' });
  CFG.id = p.id; CFG.name = p.name; save();
  closeSheet(); toast(`Заказ ${p.order} создан`); location.hash = 'order/' + p.id;
}
function cfgKP() {
  if (!gate('kp')) return;
  const o = CFG.id && PR(CFG.id) && PR(CFG.id).producer === 'yana' ? PR(CFG.id) : null;
  const k = newKP({ client: o ? o.client || '' : '', phone: o ? o.phone || '' : '', title: cfgName(), order: o ? o.id : null, lines: kpLinesOf({ cfg: CFG }), cfg: cfgCopy() });
  if (o) { o.kp = k.id; logTo(o, 'Создано ' + kpNo(k)); save(); }
  closeSheet(); location.hash = 'kp/' + k.id;
}

// ---------- Базис: ведомость деталей в новый или в открытый заказ ----------
async function readTable(f) {
  if (/\.(csv|txt)$/i.test(f.name)) {
    let txt = await f.text();
    if (/�/.test(txt)) txt = new TextDecoder('windows-1251').decode(await f.arrayBuffer());
    const first = txt.split('\n')[0], sep = (first.match(/;/g) || []).length >= (first.match(/\t/g) || []).length ? ';' : '\t';
    return txt.split(/\r?\n/).map(l => l.split(sep).map(c => c.replace(/^"|"$/g, '').trim()));
  }
  const X = await loadXLSX(), wb = X.read(await f.arrayBuffer());
  return X.utils.sheet_to_json(wb.Sheets[wb.SheetNames[0]], { header: 1, raw: true, defval: '' });
}
const _importPartsBase = importParts;
importParts = function (pid) {
  if (S.role !== 'pro') return _importPartsBase();
  if (!gate('basis')) return;
  const inp = document.createElement('input'); inp.type = 'file'; inp.accept = '.xlsx,.xls,.csv,.txt';
  inp.onchange = async () => {
    const f = inp.files[0]; if (!f) return;
    let rows; try { rows = await readTable(f); } catch (e) { toast('Не получилось прочитать файл'); return; }
    const parts = parsePartRows(rows);
    if (!parts.length) { toast('Не нашли колонки «Длина», «Ширина» и «Количество»'); return; }
    (S.usage = S.usage || {}).basis = (S.usage.basis || []).concat(Date.now());
    const n = plural(parts.reduce((a, x) => a + x.q, 0), 'деталь', 'детали', 'деталей'), p0 = typeof pid === 'string' && PR(pid);
    if (p0) { p0.parts = parts; logTo(p0, `Ведомость из Базиса: ${f.name}, ${n}`); save(); route(); toast(`В заказ добавлено: ${n}`); return; }
    const p = newOrder({ name: f.name.replace(/\.[^.]+$/, ''), client: 'Из Базиса', parts, src: 'basis' });
    PARTS_TAB = 'cut'; location.hash = 'parts/' + p.id;
    toast(`Заказ ${p.order}: ${n}. Клиента впишите в заказе`);
  };
  inp.click();
};

// ---------- КП ----------
const KP_ST = { draft: ['Черновик', ''], sent: ['Отправлено', 'acc'], accepted: ['Принято', 'ok'], declined: ['Отказ', 'bad'] };
const kpNo = k => 'КП-' + String(k.no).padStart(4, '0');
const KPx = id => (S.kps || []).find(k => k.id === id);
const kpSub = k => k.lines.reduce((a, l) => a + toNum(l.q) * toNum(l.p), 0);
const kpTotal = k => Math.round(kpSub(k) * (1 - toNum(k.disc) / 100));
function kpLinesOf(p) {
  if (p.cfg) {
    const e = estimate(p.cfg);
    return e.lines.filter(l => l.sum > 0).map(l => ({ n: decComma(l.n + (l.note ? ': ' + l.note : '')), q: 1, u: 'компл.', p: r10(l.sum) }))
      .concat(e.assembly ? [{ n: 'Сборка и установка', q: 1, u: 'усл.', p: r10(e.assembly) }] : []);
  }
  if (p.parts && (p.sum == null || p.sum === '')) return [{ n: 'Материалы по ведомости Базиса: ЛДСП и ХДФ', q: 1, u: 'компл.', p: r10(price({ kind: 'parts', parts: p.parts })) }, { n: 'Изготовление, сборка и монтаж', q: 1, u: 'усл.', p: 0 }];
  if (!p.kind && p.items && p.items.length) return [{ n: decComma(`Фасады ${M(p.model).name}, ${C(p.color).n.toLowerCase()}, ${CV(p.cover).n.toLowerCase()}: ${pcs(p)} шт, ${area(p).toFixed(2)} м²`), q: 1, u: 'компл.', p: r10(price(p)) }];
  return [{ n: p.name || 'Изделие по проекту', q: 1, u: 'компл.', p: orderSum(p) }];
}
function newKP(o) {
  S.kps = S.kps || [];
  const k = { id: 'k' + Date.now(), no: (S.kpSeq = (S.kpSeq || 0) + 1), created: Date.now(), status: 'draft', disc: 0, days: pv('x.days'), pre: 50, warr: 12, note: '', lines: [{ n: '', q: 1, u: 'шт', p: 0 }], ...o };
  k.valid = k.valid || k.created + 14 * DAYMS;
  S.kps.unshift(k); save(); return k;
}
function kpFromOrder(pid) {
  if (!gate('kp')) return;
  const p = PR(pid);
  const k = newKP({ client: p.client || '', phone: p.phone || '', title: p.name, order: p.id, lines: kpLinesOf(p), cfg: p.cfg ? JSON.parse(JSON.stringify(p.cfg)) : null });
  p.kp = k.id; logTo(p, 'Создано ' + kpNo(k)); save(); location.hash = 'kp/' + k.id;
}
function kpNew() { if (!gate('kp')) return; const k = newKP({ client: '', title: '' }); location.hash = 'kp/' + k.id; }

let KF = 'all';
function vKPs(v) {
  const all = S.kps || [], list = all.filter(k => KF === 'all' || k.status === KF);
  const lim = tier().lim.kp, used = all.filter(k => inMonth(k.created)).length;
  const sent = all.filter(k => k.status !== 'draft'), acc = all.filter(k => k.status === 'accepted');
  v.innerHTML = pageTop('КП', 'Коммерческие предложения клиентам', '<button class="btn sm main" onclick="kpNew()">+ КП</button>') + `
  ${lim !== Infinity ? `<a class="note trial" href="#plans">В этом месяце ${used} из ${lim} КП на тарифе «Старт». Без ограничений — на «Мастере» ›</a>` : ''}
  <div class="kpi3">
    <div class="kpi"><span class="kl"><i style="background:#3b82f6"></i>Отправлено</span><b>${sent.length}</b><small>${short(sent.reduce((a, k) => a + kpTotal(k), 0))}</small></div>
    <div class="kpi"><span class="kl"><i style="background:#22c55e"></i>Принято</span><b>${acc.length}</b><small>${short(acc.reduce((a, k) => a + kpTotal(k), 0))}</small></div>
    <div class="kpi"><span class="kl"><i style="background:#8b5cf6"></i>Конверсия</span><b>${sent.length ? Math.round(acc.length / sent.length * 100) : 0}%</b><small>приняли</small></div>
  </div>
  <div class="chips" style="margin-top:14px">${[['all', 'Все'], ['draft', 'Черновики'], ['sent', 'Отправлены'], ['accepted', 'Приняты'], ['declined', 'Отказ']].map(([k, n]) => `<button class="chip ${KF === k ? 'on' : ''}" onclick="KF='${k}';route()">${n}</button>`).join('')}</div>
  ${list.length ? `<div class="card list" style="padding:0 14px;margin-top:10px">${list.map(k => `<a class="li" href="#kp/${k.id}" style="display:block">
    <div class="row"><span class="t sp ell">${esc(k.client || 'Клиент не указан')}</span><b style="font-size:14px">${rubx(kpTotal(k))}</b></div>
    <div class="row"><span class="s sp ell">${kpNo(k)} · ${esc(k.title || 'Без названия')} · ${dmyOf(k.created)}</span><span class="tag ${KP_ST[k.status][1]}">${KP_ST[k.status][0]}</span></div></a>`).join('')}</div>`
    : '<div class="empty"><b>Здесь пусто</b>Сделайте КП из заказа, из конструктора или с нуля.</div>'}
  <p class="hint" style="margin:12px 4px">КП делается из заказа, из сметы в конструкторе или с нуля. Клиент получает ссылку и принимает предложение в один клик — вам приходит сообщение в WhatsApp.</p>`;
}
function vKP(v, id) {
  const k = KPx(id);
  if (!k) { bar('КП', 'kps'); v.innerHTML = '<div class="empty"><b>КП не найдено</b></div>'; return; }
  const o = k.order && PR(k.order), sub = kpSub(k), tot = kpTotal(k);
  bar(`${kpNo(k)}${k.client ? ' · ' + esc(k.client) : ''}`, o ? 'order/' + o.id : 'kps');
  v.innerHTML = `
  <div class="seg wide" style="margin:4px 0 12px">${Object.entries(KP_ST).map(([s, [n]]) => `<button class="${k.status === s ? 'on' : ''}" onclick="kpStatus('${k.id}','${s}')">${n}</button>`).join('')}</div>
  <div class="card">
    <label class="f" style="margin-top:0">Клиент</label><input class="in" value="${esc(k.client || '')}" placeholder="Имя клиента" onchange="kpF('${k.id}','client',this.value)">
    <div class="two"><div><label class="f">Телефон</label><input class="in" inputmode="tel" value="${esc(k.phone || '')}" placeholder="+7" onchange="kpF('${k.id}','phone',this.value)"></div>
      <div><label class="f">Что предлагаем</label><input class="in" value="${esc(k.title || '')}" placeholder="Кухня 3 м" onchange="kpF('${k.id}','title',this.value)"></div></div>
    ${o ? `<a class="pcard" style="margin-top:12px" href="#order/${o.id}"><div class="fi">${I.orders}</div><div class="sp"><b style="font-size:14px">Заказ ${o.order}</b><div class="hint">${esc(o.client || '')} · ${SET_STAGES[colOf(o)].t.toLowerCase()}</div></div>›</a>` : ''}
  </div>
  ${k.cfg ? `<div class="scheme" style="margin-top:10px"><div class="svgwrap">${renderFront(wallOf(k.cfg, 'A'), 'front', { mini: true })}</div></div>` : ''}
  <div class="sec"><h2>Позиции</h2><span class="hint">${k.lines.length}</span></div>
  ${k.lines.map((l, i) => `<div class="card kpl">
    <div class="row" style="gap:6px;align-items:flex-start"><textarea class="in sp kpname" rows="${Math.min(4, Math.max(1, Math.ceil((l.n || '').length / 30)))}" placeholder="Например: корпус кухни, ЛДСП Egger" onchange="kpL('${k.id}',${i},'n',this.value)">${esc(l.n)}</textarea><button class="x" aria-label="Удалить позицию" onclick="kpDel('${k.id}',${i})">×</button></div>
    <div class="kpn">
      <label><span>Кол-во</span><input class="in" inputmode="decimal" value="${String(l.q).replace('.', ',')}" onchange="kpL('${k.id}',${i},'q',this.value)"></label>
      <label><span>Ед.</span><input class="in" value="${esc(l.u)}" onchange="kpL('${k.id}',${i},'u',this.value)"></label>
      <label><span>Цена, ₽</span><input class="in" inputmode="numeric" value="${l.p}" onchange="kpL('${k.id}',${i},'p',this.value)"></label>
    </div>
    <div class="kpsum"><span class="hint">Сумма</span><b>${rubx(toNum(l.q) * toNum(l.p))}</b></div></div>`).join('')}
  <button class="btn block" style="margin-top:8px" onclick="kpAdd('${k.id}')">+ Добавить позицию</button>
  <div class="card" style="margin-top:12px">
    <div class="row"><span class="sp">Сумма позиций</span><b>${rubx(sub)}</b></div>
    <div class="row" style="margin-top:8px"><span class="sp">Скидка, %</span><input class="in" style="width:96px;text-align:right" inputmode="decimal" value="${k.disc || 0}" onchange="kpF('${k.id}','disc',Math.min(100,Math.max(0,toNum(this.value))))"></div>
    <div class="row" style="margin-top:12px"><b class="sp" style="font-size:17px">Итого</b><b style="font-size:22px">${rubx(tot)}</b></div>
  </div>
  <div class="sec"><h2>Условия</h2></div>
  <div class="card kpc">
    <label><span>Срок, раб. дней</span><input class="in" inputmode="numeric" value="${k.days}" onchange="kpF('${k.id}','days',Math.round(toNum(this.value)))"></label>
    <label><span>Предоплата, %</span><input class="in" inputmode="numeric" value="${k.pre}" onchange="kpF('${k.id}','pre',Math.round(toNum(this.value)))"></label>
    <label><span>Гарантия, мес.</span><input class="in" inputmode="numeric" value="${k.warr}" onchange="kpF('${k.id}','warr',Math.round(toNum(this.value)))"></label>
    <label><span>Действует до</span><input class="in" type="date" value="${ymdOf(k.valid)}" onchange="this.value&&kpF('${k.id}','valid',new Date(this.value+'T12:00').getTime())"></label>
  </div>
  <label class="f">Комментарий для клиента</label><textarea class="in" rows="3" placeholder="Например: цена с доставкой по городу" onchange="kpF('${k.id}','note',this.value)">${esc(k.note || '')}</textarea>
  <button class="btn main block" style="margin-top:16px" onclick="kpSend('${k.id}')">Отправить клиенту</button>
  <div class="row" style="gap:8px;margin-top:8px">
    <button class="btn sp" onclick="kpPrint('${k.id}')">Скачать PDF</button>
    ${o ? '' : `<button class="btn sp" onclick="kpToOrder('${k.id}')">Сделать заказ</button>`}
  </div>
  <button class="btn link block" style="margin-top:10px;color:var(--bad)" onclick="if(confirm('Удалить ${kpNo(k)}?'))kpRemove('${k.id}')">Удалить КП</button>`;
}
function kpF(id, f, val) { const k = KPx(id); if (!k) return; k[f] = val; save(); route(); }
function kpL(id, i, f, val) { const k = KPx(id); k.lines[i][f] = f === 'q' || f === 'p' ? Math.max(0, toNum(val)) : val; save(); route(); }
function kpAdd(id) { KPx(id).lines.push({ n: '', q: 1, u: 'шт', p: 0 }); save(); route(); setTimeout(() => { const ins = document.querySelectorAll('.kpl'); ins[ins.length - 1]?.querySelector('input')?.focus(); }, 50); }
function kpDel(id, i) { const k = KPx(id); k.lines.splice(i, 1); if (!k.lines.length) k.lines.push({ n: '', q: 1, u: 'шт', p: 0 }); save(); route(); }
function kpRemove(id) {
  const k = KPx(id); S.kps = S.kps.filter(x => x.id !== id);
  const o = k.order && PR(k.order); if (o && o.kp === id) delete o.kp;
  save(); location.hash = 'kps';
}
function kpStatus(id, s) {
  const k = KPx(id); if (k.status === s) return;
  k.status = s;
  const o = k.order && PR(k.order), ci = stIdx('contract');
  if (o) logTo(o, `${kpNo(k)}: ${KP_ST[s][0].toLowerCase()}`);
  if (s === 'accepted' && o && ci >= 0 && o.stage < ci && stagesOf(o) === SET_STAGES) { o.stage = ci; logTo(o, 'Этап: ' + SET_STAGES[ci].t); toast(`КП принято. Заказ ${o.order} → «${SET_STAGES[ci].t}»`); }
  save(); route();
  if (s === 'accepted' && !o) sheet(`<h3>КП принято 🎉</h3><p class="hint">Сделаем из него заказ? Клиент, сумма и позиции перенесутся.</p><button class="btn main block" style="margin-top:14px" onclick="kpToOrder('${id}')">Сделать заказ</button>`);
}
function kpToOrder(id) {
  if (!gate('orders')) return;
  const k = KPx(id), ki = Math.max(0, stIdx('kp')), ci = stIdx('contract');
  const p = newOrder({ name: k.title || 'Заказ', client: k.client || 'Клиент', phone: k.phone || '', sum: kpTotal(k), src: 'kp', kp: k.id, stage: k.status === 'accepted' && ci >= 0 ? ci : ki, ...(k.cfg ? { kind: 'set', cfg: JSON.parse(JSON.stringify(k.cfg)), model: k.cfg.model, color: k.cfg.color, cover: k.cfg.cover, items: estimate(k.cfg).facades } : {}) });
  k.order = p.id; save(); closeSheet(); toast(`Заказ ${p.order} создан из ${kpNo(k)}`); location.hash = 'order/' + p.id;
}
function kpLink(k) {
  const co = company();
  const pack = { co: { n: co.name, c: co.city, t: co.phone, s: co.site }, no: k.no, ti: k.title, cl: k.client, l: k.lines.filter(l => l.n || l.p).map(l => [l.n, l.q, l.u, l.p]), d: k.disc, dy: k.days, pr: k.pre, w: k.warr, v: k.valid, nt: k.note, at: k.created, f: can('brand') ? 0 : 1 };
  return location.origin + location.pathname + '#kv/' + b64e(JSON.stringify(pack));
}
function kpSend(id) {
  const k = KPx(id);
  if (!kpTotal(k)) { toast('Впишите цены в позиции'); return; }
  obSet('kp');
  if (k.status === 'draft') { k.status = 'sent'; const o = k.order && PR(k.order); if (o) logTo(o, kpNo(k) + ' отправлено'); save(); route(); }
  const url = kpLink(k), text = `Здравствуйте${k.client ? ', ' + k.client : ''}! Отправляю коммерческое предложение${k.title ? ' «' + k.title + '»' : ''}: ${url}`;
  sheet(`<h3>Отправить ${kpNo(k)}</h3>
  <p class="hint">Клиент откроет ссылку с телефона без регистрации: позиции, итог и условия. Нажмёт «Принять» — вам придёт сообщение в WhatsApp.</p>
  ${k.phone ? `<a class="btn main block" style="margin-top:14px" href="${waOf(k.phone, text)}" target="_blank" rel="noopener">Отправить в WhatsApp</a>` : '<p class="note">Впишите телефон клиента — сможем отправить сразу в WhatsApp.</p>'}
  <input class="in" style="margin-top:10px" readonly value="${esc(url)}" onclick="this.select()">
  <div class="row" style="gap:8px;margin-top:8px">
    <button class="btn sp" onclick="navigator.clipboard.writeText(this.dataset.u).then(()=>toast('Ссылка скопирована'),()=>toast('Выделите и скопируйте ссылку'))" data-u="${esc(url)}">Скопировать</button>
    <a class="btn sp" href="${esc(url)}" target="_blank" rel="noopener">Как увидит клиент</a>
  </div>`);
}
function vKV(v, data) {
  let k; try { k = JSON.parse(b64d(data)); } catch (e) { bar('КП', true); v.innerHTML = '<div class="empty"><b>Ссылка повреждена</b>Попросите прислать её ещё раз.</div>'; return; }
  $('#tabs').style.display = 'none';
  const no = 'КП-' + String(k.no).padStart(4, '0'), lines = (k.l || []).map(([n, q, u, p]) => ({ n, q, u, p }));
  const sub = lines.reduce((a, l) => a + toNum(l.q) * toNum(l.p), 0), tot = Math.round(sub * (1 - toNum(k.d) / 100));
  const msg = `Здравствуйте! Принимаю ${no}${k.ti ? ' «' + k.ti + '»' : ''} на ${rubx(tot).replace(/ /g, ' ')}. Что дальше?`;
  $('#bar').innerHTML = `<h1>${no}</h1>`;
  v.innerHTML = `
  <div class="card row"><div class="ava" style="background:var(--brown)">${initials(k.co.n || 'КП')}</div><div class="sp"><b>${esc(k.co.n)}</b><div class="hint">${esc([k.co.c, k.co.t].filter(Boolean).join(' · '))}</div></div></div>
  <div class="sec"><h2 style="font-size:21px">${esc(k.ti || 'Коммерческое предложение')}</h2></div>
  <p class="hint" style="margin:-4px 2px 10px">${no} от ${dmyOf(k.at)}${k.cl ? ' · ' + esc(k.cl) : ''}</p>
  <div class="card">${lines.map(l => `<div class="eline"><div class="sp"><div>${esc(l.n)}</div>${toNum(l.q) !== 1 ? `<div class="hint">${String(l.q).replace('.', ',')} ${esc(l.u)} × ${rubx(toNum(l.p))}</div>` : ''}</div><b>${rubx(toNum(l.q) * toNum(l.p))}</b></div>`).join('')}
    ${toNum(k.d) ? `<div class="eline"><span class="sp">Скидка ${k.d}%</span><b>− ${rubx(sub - tot)}</b></div>` : ''}
    <div class="eline total-line"><span class="sp">Итого</span><b>${rubx(tot)}</b></div></div>
  <div class="card kvc" style="margin-top:10px"><div><span class="hint">Срок</span><b>${k.dy} раб. дней</b></div><div><span class="hint">Предоплата</span><b>${k.pr}%</b></div><div><span class="hint">Гарантия</span><b>${k.w} мес.</b></div><div><span class="hint">Действует до</span><b>${dmyOf(k.v)}</b></div></div>
  ${k.nt ? `<p style="margin:12px 2px">${esc(k.nt)}</p>` : ''}
  ${k.co.t ? `<a class="btn main block" style="margin-top:16px" href="${waOf(k.co.t, msg)}" target="_blank" rel="noopener">Принять предложение</a>
    <div class="row" style="gap:8px;margin-top:8px"><a class="btn sp" href="${waOf(k.co.t, `Здравствуйте! Вопрос по ${no}: `)}" target="_blank" rel="noopener">Задать вопрос</a><a class="btn sp" href="${telOf(k.co.t)}">Позвонить</a></div>
    <p class="hint" style="text-align:center;margin-top:8px">Откроется WhatsApp с готовым сообщением</p>` : ''}
  ${k.f ? '<p class="hint" style="text-align:center;margin-top:18px">Сделано в сервисе «Кромка»</p>' : ''}`;
}
function kpPrint(id) {
  const k = KPx(id), co = company(), brand = can('brand'), sub = kpSub(k), tot = kpTotal(k);
  const w = window.open('', '_blank');
  if (!w) { toast('Разрешите всплывающие окна, чтобы скачать PDF'); return; }
  w.document.write(`<!DOCTYPE html><html lang="ru"><head><meta charset="utf-8"><title>${kpNo(k)} · ${esc(k.title || 'КП')}</title>
  <style>body{font:14px/1.45 Arial,sans-serif;color:#2b241e;max-width:900px;margin:30px auto;padding:0 24px}h1{font-size:22px;margin:16px 0 4px}table{width:100%;border-collapse:collapse;margin-top:12px}td,th{padding:7px 6px;border-bottom:1px solid #e3dbcf;text-align:left;vertical-align:top}td.r,th.r{text-align:right;white-space:nowrap}.muted{color:#7d7064;font-size:12px}.tot td{font-weight:700;font-size:16px;border-top:2px solid #2b241e}.head{display:flex;justify-content:space-between;align-items:center;gap:16px;border-bottom:2px solid #2b241e;padding-bottom:12px}.logo{width:60px;height:60px;object-fit:contain}.cond{display:grid;grid-template-columns:repeat(4,1fr);gap:10px;margin-top:18px}.cond div{background:#f6f2ec;border-radius:8px;padding:8px 10px}svg{width:100%;height:auto;border:1px solid #e3dbcf;border-radius:8px;margin-top:12px}</style></head><body>
  <div class="head"><div style="display:flex;gap:12px;align-items:center">${brand && co.logo ? `<img class="logo" src="${co.logo}">` : ''}<div><b style="font-size:16px">${esc(co.name)}</b><div class="muted">${esc([co.city, co.phone, co.site].filter(Boolean).join(' · '))}</div>${brand && co.req ? `<div class="muted">${esc(co.req)}</div>` : ''}</div></div>
    <div style="text-align:right"><div class="muted">Коммерческое предложение</div><b style="font-size:18px">${kpNo(k)}</b><div class="muted">от ${new Date(k.created).toLocaleDateString('ru-RU')}</div></div></div>
  <h1>${esc(k.title || 'Коммерческое предложение')}</h1>${k.client ? `<div class="muted" style="font-size:14px">Для: ${esc(k.client)}${k.phone ? ', ' + esc(k.phone) : ''}</div>` : ''}
  ${k.cfg ? allWallsHTML(k.cfg, 'front') : ''}
  <table><tr><th>Позиция</th><th class="r">Кол-во</th><th class="r">Цена</th><th class="r">Сумма</th></tr>
  ${k.lines.map(l => `<tr><td>${esc(l.n)}</td><td class="r">${String(l.q).replace('.', ',')} ${esc(l.u)}</td><td class="r">${rubx(toNum(l.p))}</td><td class="r">${rubx(toNum(l.q) * toNum(l.p))}</td></tr>`).join('')}
  ${toNum(k.disc) ? `<tr><td colspan="3">Скидка ${k.disc}%</td><td class="r">− ${rubx(sub - tot)}</td></tr>` : ''}<tr class="tot"><td colspan="3">Итого</td><td class="r">${rubx(tot)}</td></tr></table>
  <div class="cond"><div><div class="muted">Срок изготовления</div><b>${k.days} раб. дней</b></div><div><div class="muted">Предоплата</div><b>${k.pre}%</b></div><div><div class="muted">Гарантия</div><b>${k.warr} мес.</b></div><div><div class="muted">Действует до</div><b>${new Date(k.valid).toLocaleDateString('ru-RU')}</b></div></div>
  ${k.note ? `<p style="margin-top:16px">${esc(k.note)}</p>` : ''}
  ${brand ? '' : '<p class="muted" style="margin-top:28px;text-align:center">Сделано в сервисе «Кромка»</p>'}
  <script>setTimeout(()=>print(),300)<\/script></body></html>`);
  w.document.close();
}

// ---------- команда ----------
function vTeam(v) {
  const t = tier(), act = activeOrders(), nobody = act.filter(p => !(p.team || []).length);
  v.innerHTML = pageTop('Команда', 'Кто ведёт заказы и что у кого дальше', '<button class="btn sm main" onclick="inviteSheet()">+ Добавить</button>', 'more', 'mob') + `
  <a class="note trial" href="#plans">${(S.team || []).length} из ${t.lim.team} человек на тарифе «${t.n}»${planId() === 'shop' ? '' : '. Нужно больше? ›'}</a>
  <div style="display:grid;gap:10px;margin-top:10px">${(S.team || []).map(m => {
    const mine = act.filter(p => (p.team || []).includes(m.id)), nx = nextTask(m, mine);
    return `<button class="card member" onclick="memberSheet('${m.id}')">${avaOf(m, 44)}<div class="sp" style="min-width:0;text-align:left">
      <div class="row"><b class="sp ell">${esc(m.name)}${m.me ? ' <span class="hint">· вы</span>' : ''}</b><span class="tag">${roleName(m.role)}</span></div>
      <div class="hint">${plural(mine.length, 'заказ', 'заказа', 'заказов')} в работе${m.invited ? ' · приглашён' : ''}</div>${nx ? `<div class="nx">${nx}</div>` : ''}</div></button>`;
  }).join('')}</div>
  ${nobody.length ? `<div class="sec"><h2>Без ответственного</h2><span class="hint">${nobody.length}</span></div>
  <div class="card list" style="padding:0 14px">${nobody.map(p => `<div class="li"><div class="sp" style="min-width:0"><div class="t ell">${esc(p.client || 'Клиент')}</div><div class="s ell">${p.order} · ${esc(p.name)}</div></div><button class="btn sm" onclick="assignSheet('${p.id}')">Назначить</button></div>`).join('')}</div>` : ''}
  <div class="sec"><h2>Кто что видит</h2>${can('roles') ? '<span class="tag">скоро</span>' : '<span class="tag">тариф «Цех»</span>'}</div>
  <div class="card list" style="padding:0 14px">${[['Владелец и менеджер', 'Все заказы, КП, деньги и команда'], ['Замерщик', 'Свои замеры: адрес, время, телефон клиента'], ['Дизайнер', 'Проекты, конструктор и КП'], ['Цех', 'Детали, раскрой и сроки, без цен'], ['Монтажник', 'Свои монтажи и адреса']].map(([a, b]) => `<div class="li"><div class="sp"><div class="t">${a}</div><div class="s">${b}</div></div></div>`).join('')}</div>
  <p class="hint" style="margin:10px 4px">Сотрудники будут входить по номеру телефона и видеть свои заказы. Вход появится в рабочей версии, сейчас это демо.</p>`;
}
function nextTask(m, mine) {
  const ms = mine.filter(p => p.meas && p.meas.who === m.id && daysTo(p.meas.ts) >= 0).sort((a, b) => a.meas.ts - b.meas.ts)[0];
  if (ms) return `Замер: ${esc(ms.client)}, ${dayWord(ms.meas.ts)} в ${hmOf(ms.meas.ts)}`;
  const d = mine.filter(p => p.due).sort(byDue)[0];
  if (!d) return '';
  return daysTo(d.due) < 0 ? `<span style="color:var(--bad)">Просрочен: ${esc(d.client)}, срок был ${dmyOf(d.due)}</span>` : `Ближайшая сдача: ${esc(d.client)}, ${dayWord(d.due)}`;
}
function memberSheet(id) {
  const m = TM(id); if (!m) return;
  const mine = activeOrders().filter(p => (p.team || []).includes(id));
  sheet(`<div class="row" style="gap:12px">${avaOf(m, 48)}<div class="sp"><h3 style="margin:0">${esc(m.name)}</h3><div class="hint">${roleName(m.role)}${m.phone ? ' · ' + esc(m.phone) : ''}</div></div></div>
  ${m.phone ? `<div class="row" style="gap:8px;margin-top:12px"><a class="btn sp" href="${telOf(m.phone)}">Позвонить</a><a class="btn sp" href="${waOf(m.phone, '')}" target="_blank" rel="noopener">WhatsApp</a></div>` : ''}
  ${m.role !== 'owner' ? `<label class="f">Роль</label><div class="chips wrap">${ROLES.filter(r => r[0] !== 'owner').map(([r, n]) => `<button class="chip ${m.role === r ? 'on' : ''}" onclick="TM('${id}').role='${r}';save();route();memberSheet('${id}')">${n}</button>`).join('')}</div>` : ''}
  <label class="f">Заказы в работе · ${mine.length}</label>
  ${mine.length ? `<div class="card list" style="padding:0 14px">${mine.map(p => `<a class="li" href="#order/${p.id}"><div class="sp" style="min-width:0"><div class="t ell">${esc(p.client || 'Клиент')}</div><div class="s ell">${p.order} · ${esc(p.name)}</div></div>${stageTagPro(p)}</a>`).join('')}</div>` : '<p class="hint">Пока нет заказов</p>'}
  ${m.me ? '' : `<button class="btn link block" style="margin-top:14px;color:var(--bad)" onclick="if(confirm('Убрать сотрудника из команды?'))memberRemove('${id}')">Убрать из команды</button>`}`);
}
function memberRemove(id) {
  S.team = S.team.filter(m => m.id !== id);
  S.projects.forEach(p => { if (p.team) p.team = p.team.filter(x => x !== id); });
  save(); closeSheet(); route(); toast('Убрали из команды');
}
function inviteSheet() {
  if (!gate('team')) return;
  sheet(`<h3>Добавить в команду</h3>
  <label class="f">Имя</label><input class="in" id="iv-name" placeholder="Например, Максим">
  <label class="f">Телефон</label><input class="in" id="iv-phone" inputmode="tel" placeholder="+7">
  <label class="f">Роль</label><div class="chips wrap" id="iv-role">${ROLES.filter(r => r[0] !== 'owner').map(([r, n], i) => `<button class="chip ${i === 0 ? 'on' : ''}" data-r="${r}" onclick="pickOne(this)">${n}</button>`).join('')}</div>
  <button class="btn main block" style="margin-top:16px" onclick="inviteSave()">Добавить</button>
  <p class="hint" style="margin-top:8px">В рабочей версии сотруднику придёт приглашение и он войдёт по номеру телефона.</p>`);
}
function inviteSave() {
  const name = $('#iv-name').value.trim();
  if (!name) { toast('Впишите имя'); return; }
  S.team.push({ id: 'u' + Date.now(), name, phone: $('#iv-phone').value.trim(), role: $('#iv-role .chip.on')?.dataset.r || 'manager', color: TEAM_COLORS[S.team.length % TEAM_COLORS.length], invited: true });
  obSet('team'); save(); closeSheet(); route(); toast(name + ' в команде');
}

// ---------- «Ещё»: компания, тарифы, прайс, ссылка для клиентов ----------
function vMore(v) {
  const co = company(), t = tier(), u = unreadTotal(), left = trialLeft(), th = S.theme || 'indigo';
  const tile = (href, c, icn, tt, s, badge) => `<a class="tile" href="${href}"><i style="--c:${c}">${icn}</i><b>${tt}</b><span>${s}</span>${badge ? `<em>${badge}</em>` : ''}</a>`;
  const btile = (js, c, icn, tt, s) => `<button class="tile" onclick="${js}"><i style="--c:${c}">${icn}</i><b>${tt}</b><span>${s}</span></button>`;
  const li = (href, icn, tt, s, js) => `<${js ? 'button' : 'a'} class="li" ${js ? `onclick="${js}"` : `href="${href}"`}><span class="lic">${icn}</span><div class="sp"><div class="t">${tt}</div><div class="s">${s}</div></div>${I.chev}</${js ? 'button' : 'a'}>`;
  v.innerHTML = pageTop('Ещё', 'Все разделы и настройки') + `
  <button class="card cocard" onclick="companySheet()">${co.logo && can('brand') ? `<img src="${co.logo}" class="colo" alt="">` : `<div class="ava" style="background:var(--acc);width:48px;height:48px;font-size:18px">${initials(co.name)}</div>`}
    <div class="sp" style="min-width:0"><b class="ell">${esc(co.name)}</b><div class="hint">${esc(co.city || '')}${co.city && co.phone ? ' · ' : ''}<span class="nw">${esc(co.phone || '')}</span></div></div><span class="btn sm">Изменить</span></button>
  <a class="plancard" href="#plans"><div class="sp"><span>Ваш тариф</span><b>«${t.n}»</b><small>${!S.paidPlan && left && S.plan === planId() && planId() !== 'free' ? 'Пробный период: ещё ' + plural(left, 'день', 'дня', 'дней') : t.m ? rub(t.m) + ' в месяц' : 'Бесплатно'}</small></div><span class="pbtn">Тарифы ${I.chev}</span></a>
  <div class="tiles">
    ${tile('#team', '#06b6d4', I.team, 'Команда', plural((S.team || []).length, 'человек', 'человека', 'человек'))}
    ${tile('#build', '#f59e0b', I.build, 'Конструктор', 'Схема, 3D и смета')}
    ${tile('#chats', '#3b82f6', I.chat, 'Чаты', 'Клиенты и мастера', u)}
    ${tile('#quick', '#ec4899', I.calc, 'Быстрая цена', 'По вашей ставке')}
    ${tile('#stages', '#8b5cf6', I.steps, 'Этапы заказа', plural(SET_STAGES.length, 'этап', 'этапа', 'этапов'))}
    ${tile('#price', '#f97316', I.tag, 'Мой прайс', priceInfo() ? 'Ваш прайс загружен' : 'Примерные цены')}
    ${btile('importParts()', '#64748b', I.basis, 'Из Базиса', 'Ведомость деталей')}
    ${btile('clientLinkSheet()', '#0ea5e9', I.link, 'Ссылка клиентам', 'Конструктор для них')}
  </div>
  <div class="sec"><h2>Цвет приложения</h2></div>
  <div class="card themes">${THEMES.map(([id, n, c]) => `<button class="thm-sw ${th === id ? 'on' : ''}" onclick="setTheme('${id}')"><i style="--c:${c}">${th === id ? I.check : ''}</i>${n}</button>`).join('')}</div>
  <div class="card list" style="margin-top:12px">
    ${li('#market', I.cat, 'Каталог мастеров', 'Производители, дизайнеры и сборщики')}
    ${li('#maker/yana', I.user, 'Моя страница в каталоге', 'Как вас видят клиенты')}
    ${li('', I.eye, 'Посмотреть как клиент', 'Конструктор, проекты и чаты заказчика', "S.role='client';save();location.hash='build';route()")}
  </div>
  <button class="btn link block" style="margin-top:16px;color:var(--muted)" onclick="if(confirm('Сбросить все данные демо?'))resetAll()">Сбросить демо-данные</button>`;
}
function clientLinkSheet() {
  obSet('link');
  const url = location.origin + location.pathname + '#build';
  sheet(`<h3>Конструктор для ваших клиентов</h3>
  <p class="hint">Отправьте ссылку клиенту или поставьте на сайт и в соцсети. Клиент соберёт кухню, увидит цену по вашему прайсу и пришлёт проект вам.</p>
  <input class="in" style="margin-top:12px" readonly value="${esc(url)}" onclick="this.select()">
  <div class="row" style="gap:8px;margin-top:10px">
    <button class="btn main sp" data-u="${esc(url)}" onclick="navigator.clipboard.writeText(this.dataset.u).then(()=>toast('Ссылка скопирована'),()=>toast('Выделите и скопируйте ссылку'))">Скопировать</button>
    <a class="btn sp" href="${waOf('', 'Соберите кухню и сразу узнайте цену: ' + url)}" target="_blank" rel="noopener">WhatsApp</a>
  </div>`);
}
function companySheet() {
  const co = company(), brand = can('brand');
  sheet(`<h3>Компания</h3><p class="hint">Эти данные стоят в шапке КП и в ссылке для клиента.</p>
  <label class="f">Название</label><input class="in" id="cs-name" value="${esc(co.name)}">
  <div class="two"><div><label class="f">Город</label><input class="in" id="cs-city" value="${esc(co.city || '')}"></div><div><label class="f">Телефон</label><input class="in" id="cs-phone" inputmode="tel" value="${esc(co.phone || '')}"></div></div>
  <label class="f">Сайт</label><input class="in" id="cs-site" value="${esc(co.site || '')}" placeholder="example.ru">
  <label class="f">Реквизиты для КП${brand ? '' : ' · тариф «Мастер»'}</label><input class="in" id="cs-req" value="${esc(co.req || '')}" placeholder="ИП Иванов И. И., ИНН 390000000000" ${brand ? '' : 'disabled'}>
  <label class="f">Логотип${brand ? '' : ' · тариф «Мастер»'}</label>
  <div class="row">${co.logo ? `<img src="${co.logo}" class="colo" alt="">` : ''}<button class="btn sm" onclick="${brand ? 'pickLogo()' : "upsell('brand')"}">${co.logo ? 'Заменить' : 'Загрузить'}</button>${co.logo ? `<button class="btn sm link" style="color:var(--bad)" onclick="company().logo='';save();companySheet()">Убрать</button>` : ''}</div>
  <button class="btn main block" style="margin-top:16px" onclick="companySave()">Сохранить</button>`);
}
function companySave() {
  const co = company(), val = id => $('#' + id).value.trim();
  co.name = val('cs-name') || co.name; co.city = val('cs-city'); co.phone = val('cs-phone'); co.site = val('cs-site');
  if (can('brand')) co.req = val('cs-req');
  obSet('company'); save(); closeSheet(); route(); toast('Сохранено');
}
function pickLogo() {
  const inp = document.createElement('input'); inp.type = 'file'; inp.accept = 'image/*';
  inp.onchange = () => {
    const f = inp.files[0]; if (!f) return;
    const img = new Image(), url = URL.createObjectURL(f);
    img.onload = () => {
      const k = Math.min(1, 200 / Math.max(img.width, img.height)), c = document.createElement('canvas');
      c.width = Math.round(img.width * k); c.height = Math.round(img.height * k);
      c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
      company().logo = c.toDataURL('image/png'); URL.revokeObjectURL(url); save(); companySheet();
    };
    img.onerror = () => toast('Не получилось открыть картинку');
    img.src = url;
  };
  inp.click();
}

// ---------- тарифы ----------
let PLY = false;
vPlans = function (v) {
  bar('Тарифы', S.role === 'pro' ? 'more' : 'me');
  const cur = planId(), left = trialLeft();
  const btn = t => t.id === cur ? `<button class="btn block" disabled>${!S.paidPlan && left && t.id !== 'free' ? 'Пробный период: ' + plural(left, 'день', 'дня', 'дней') : 'Ваш тариф'}</button>`
    : t.id === 'free' ? `<button class="btn block" onclick="setPlan('free')">Перейти на «Старт»</button>`
    : !S.trialUsed ? `<button class="btn main block" onclick="startTrial('${t.id}')">Попробовать 14 дней бесплатно</button>`
    : `<button class="btn ${t.hit ? 'main' : ''} block" onclick="payDemo('${t.id}')">Подключить</button>`;
  v.innerHTML = `<p style="margin:4px 0 12px">Начните бесплатно. Платите, когда заказов станет больше: без лимитов, деньги и прибыль, свои этапы и логотип в КП.</p>
  <div class="seg" style="margin-bottom:12px"><button class="${!PLY ? 'on' : ''}" onclick="PLY=false;route()">Помесячно</button><button class="${PLY ? 'on' : ''}" onclick="PLY=true;route()">За год · 2 месяца в подарок</button></div>
  <div class="plans3">${TIERS.map(t => `<div class="plan ${t.id === cur ? 'cur' : ''} ${t.hit ? 'hit' : ''}">
    <div class="row"><h4 class="sp">${t.n}</h4>${t.id === cur ? '<span class="tag ok">Сейчас у вас</span>' : t.hit ? '<span class="tag acc">Популярный</span>' : ''}</div>
    <div class="pr">${t.m ? (PLY ? rub(t.y) + '<small> / год</small>' : rub(t.m) + '<small> / мес</small>') : '0 ₽'}</div>
    <div class="hint">${PLY && t.m ? `≈ ${rub(Math.round(t.y / 12))} в месяц · ` : ''}${t.note}</div>
    <ul class="featl">${t.f.map(([n, val, soon]) => `<li class="${val === false ? 'no' : ''}"><span class="sp">${n}${soon ? ' <span class="tag">скоро</span>' : ''}</span><b>${val === true ? '✓' : val === false ? '—' : val}</b></li>`).join('')}</ul>
    ${btn(t)}</div>`).join('')}</div>
  <p class="hint" style="text-align:center;margin-top:12px">Цены предварительные. Заказчикам конструктор и чаты бесплатны всегда.</p>`;
};
