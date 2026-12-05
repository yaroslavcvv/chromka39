// Ссылка для клиента и примерка на фото комнаты.

// ---------- ссылка: проект целиком лежит в самой ссылке ----------
const b64e = s => btoa(unescape(encodeURIComponent(s))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
const b64d = s => decodeURIComponent(escape(atob(s.replace(/-/g, '+').replace(/_/g, '/'))));
function shareLink(p) {
  const pack = { n: p.name, c: p.cfg, by: S.role === 'pro' ? 'yana' : null, pid: p.id };
  const url = location.origin + location.pathname + '#s/' + b64e(JSON.stringify(pack));
  sheet(`<h3>Ссылка для клиента</h3>
  <p class="hint">Клиент откроет её с телефона без регистрации: схема, 3D, смета и кнопка «Согласовать». Ответ придёт вам в чат.</p>
  <input class="in" style="margin-top:12px" readonly value="${esc(url)}" onclick="this.select()">
  <div class="row" style="gap:8px;margin-top:10px">
    <button class="btn main sp" onclick="navigator.clipboard.writeText('${url}').then(()=>toast('Ссылка скопирована'),()=>toast('Выделите и скопируйте ссылку'))">Скопировать</button>
    <a class="btn" href="${url}" target="_blank">Открыть</a>
  </div>
  <p class="hint" style="margin-top:10px">Отправьте её в WhatsApp или Telegram, как обычную ссылку.</p>`);
}
let SH_VIEW = 'front';
function vShared(data) {
  const v = $('#view');
  let pk; try { pk = JSON.parse(b64d(data)); } catch (e) { bar('Проект', true); v.innerHTML = '<div class="empty"><b>Ссылка повреждена</b>Попросите прислать её ещё раз.</div>'; return; }
  const cfg = pk.c, e = estimate(cfg), done = (S.approved || []).includes(data.slice(-24));
  bar(esc(pk.n || 'Проект'), true);
  document.body.dataset.page = 'shared';
  v.innerHTML = `<p class="hint" style="margin:2px 2px 10px">Проект от «Яна — мебельные фасады». Посмотрите, всё ли так, и нажмите «Согласовать».</p>
  <div class="scheme">
    <div class="seg" style="margin-bottom:8px">${[['front', 'Вид'], ['3d', '3D'], ['draw', 'Размеры']].map(([k, n]) => `<button class="${SH_VIEW === k ? 'on' : ''}" onclick="SH_VIEW='${k}';route()">${n}</button>`).join('')}</div>
    <div class="svgwrap">${SH_VIEW === '3d' ? '<div id="v3d" class="v3d"><div class="empty" style="padding:60px 10px">Загружаем 3D…</div></div>' : allWallsHTML(cfg, SH_VIEW === 'draw' ? 'draw' : 'front')}</div>
  </div>
  <div class="sec"><h2>Смета</h2></div>
  <div class="card">${e.lines.map(l => `<div class="eline"><div class="sp"><div>${l.n}</div><div class="hint">${l.note}</div></div><b>${rub(l.sum)}</b></div>`).join('')}
    <div class="eline total-line"><span class="sp">Итого</span><b>${rub(e.total)}</b></div></div>
  <p class="hint" style="margin:8px 2px">${e.note}. Точная цена после замера.</p>
  ${done ? `<div class="card" style="margin-top:12px;background:var(--acc-soft);border-color:var(--acc)"><b>Вы согласовали проект</b><div class="hint">Производитель уже знает и свяжется с вами.</div></div>`
    : `<button class="btn main block" style="margin-top:12px" onclick="approveShared('${data}')">Согласовать проект</button>`}
  <div class="row" style="gap:8px;margin-top:8px">
    <button class="btn sp" onclick="askShared('${data}')">Задать вопрос</button>
    <button class="btn sp" onclick="D={cfg:JSON.parse(b64d('${data}')).c,name:JSON.parse(b64d('${data}')).n};CFG=null;location.hash='build'">Изменить под себя</button>
  </div>`;
  if (SH_VIEW === '3d') mount3D($('#v3d'), cfg, null);
}
// в макете «сервер» — это общий S: пишем производителю в чат
function sharedChat(pk) {
  let c = S.chats.find(x => x.kind === 'dm' && x.with === 'yana' && x.project === pk.pid);
  if (!c) { c = { id: 'c' + Date.now(), kind: 'dm', with: 'yana', project: pk.pid, unread: 0, msgs: [] }; S.chats.unshift(c); }
  return c;
}
function approveShared(data) {
  const pk = JSON.parse(b64d(data)), c = sharedChat(pk);
  c.msgs.push({ me: true, project: pk.pid, text: `Согласовываю проект «${pk.n}» 👍`, at: Date.now() });
  c.msgs.push({ sys: true, text: 'Клиент согласовал проект по ссылке', at: Date.now() });
  S.approved = (S.approved || []).concat(data.slice(-24));
  save(); route(); toast('Готово! Производитель получил ваше согласие');
}
function askShared(data) {
  const pk = JSON.parse(b64d(data)), c = sharedChat(pk);
  save(); location.hash = 'chat/' + c.id;
}

// ---------- примерка на фото комнаты ----------
let TRY = null;
function tryOnPhoto() {
  if (!usedW(CFG)) { toast('Сначала соберите мебель'); return; }
  const inp = document.createElement('input'); inp.type = 'file'; inp.accept = 'image/*';
  inp.onchange = () => {
    const f = inp.files[0]; if (!f) return;
    TRY = { photo: URL.createObjectURL(f), x: 50, y: 62, s: 60, o: 100 };
    drawTry();
  };
  inp.click();
}
function drawTry() {
  const svg = renderFront(wallOf(CFG, 'A'), 'front', { cut: true }).replace('<svg ', '<svg class="tryfurn" ');
  $('#sheet').innerHTML = `<div class="tryon">
    <div class="trybar"><b class="sp">Примерка на фото</b><button class="btn sm" onclick="tryOnPhoto()">Другое фото</button><button class="btn sm main" onclick="TRY=null;closeSheet()">Готово</button></div>
    <div class="trystage" id="trystage"><img src="${TRY.photo}" alt=""><div class="trybox" id="trybox" style="left:${TRY.x}%;top:${TRY.y}%;width:${TRY.s}%;opacity:${TRY.o / 100}">${svg}</div></div>
    <div class="trytools">
      <label>Размер<input type="range" min="15" max="140" value="${TRY.s}" oninput="TRY.s=+this.value;$('#trybox').style.width=this.value+'%'"></label>
      <label>Прозрачность<input type="range" min="40" max="100" value="${TRY.o}" oninput="TRY.o=+this.value;$('#trybox').style.opacity=this.value/100"></label>
      <p class="hint">Перетащите мебель пальцем или мышкой на место. Фото никуда не отправляется, оно остаётся на вашем устройстве.</p>
    </div></div>`;
  const box = $('#trybox'), st = $('#trystage');
  let d = null;
  box.onpointerdown = e => { d = { x: e.clientX, y: e.clientY, x0: TRY.x, y0: TRY.y }; box.setPointerCapture(e.pointerId); };
  box.onpointermove = e => {
    if (!d) return; const r = st.getBoundingClientRect();
    TRY.x = d.x0 + (e.clientX - d.x) / r.width * 100; TRY.y = d.y0 + (e.clientY - d.y) / r.height * 100;
    box.style.left = TRY.x + '%'; box.style.top = TRY.y + '%';
  };
  box.onpointerup = () => { d = null; };
}
