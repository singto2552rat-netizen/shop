/* =========================================================
   ร้านสะดวกซื้อ : หน้าเว็บสำหรับลูกค้าและพนักงาน
   ต้องโหลดหลัง config.js, data-demo.js และ api.js
   ========================================================= */
{
'use strict';

/* ================= ฟังก์ชันช่วยทั่วไป ================= */
const $ = id => document.getElementById(id);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const baht = n => '฿' + Number(n).toLocaleString('th-TH', {maximumFractionDigits:2});
const num = n => Number(n).toLocaleString('th-TH');
const hm = t => new Date(t).toLocaleTimeString('th-TH', {hour:'2-digit', minute:'2-digit'});
const dt = t => new Date(t).toLocaleString('th-TH', {day:'numeric', month:'short', hour:'2-digit', minute:'2-digit'});
const R = API.rules;
const BLOCKED = (window.KK_CONFIG || {}).BLOCKED_CATS || [];
const credit = u => Math.max(0, 100 - 10 * (u.late || 0) - 25 * (u.noshow || 0));
const mustPrepay = u => !!u && ((u.late || 0) + (u.noshow || 0)) > 0;
const active = o => o.status === 'preparing' || o.status === 'ready';
const over = o => Math.floor((Date.now() - o.readyAt) / 60000);
const toMin = t => { const [h, m] = String(t).split(':').map(Number); return h * 60 + (m || 0); };
const isOpen = () => { const s = S.settings, d = new Date(), m = d.getHours() * 60 + d.getMinutes(); return m >= toMin(s.open) && m < toMin(s.close); };
const mapUrl = () => 'https://www.google.com/maps/search/?api=1&query=' + encodeURIComponent(S.settings.addr);

// ใส่ป้ายหัวคอลัมน์ให้ตารางเมื่อแสดงบนมือถือ
new MutationObserver(() => {
  for (const c of document.querySelectorAll('.stack td:not([data-l])')) {
    let i = 0, p = c; while ((p = p.previousElementSibling)) i += p.colSpan;
    c.dataset.l = c.closest('table').rows[0].cells[i]?.textContent || '';
  }
}).observe(document.body, {childList:true, subtree:true});

/* ================= สถานะของหน้าเว็บ ================= */
const S = {
  settings:null, products:[], byId:new Map(), auth:null, role:null, me:null, cart:{}, pay:'now',
  myOrders:null, orders:null, custMap:new Map(), customers:null, staffList:null,
  cat:'ทั้งหมด', q:'', shown:0, list:[], onlyAvail:false,
  tab:'orders', ofil:'active', sq:'', sf:'all', sc:'', page:0, cq:''
};
const AKEY = 'kk3-auth', CKEY = 'kk3-cart';
function loadAuth() { try { return JSON.parse(sessionStorage.getItem(AKEY)) || JSON.parse(localStorage.getItem(AKEY)); } catch (e) { return null; } }
function setAuth(a) {
  S.auth = a; S.role = a ? a.role : null;
  if (!a) { S.me = null; S.myOrders = null; S.orders = null; S.customers = null; S.staffList = null; S.cart = {}; }
  try {
    if (a) { const s = JSON.stringify(a); sessionStorage.setItem(AKEY, s); localStorage.setItem(AKEY, s); }
    else { sessionStorage.removeItem(AKEY); localStorage.removeItem(AKEY); }
  } catch (e) {}
}
const cartKey = () => CKEY + ':' + (S.me?.id || 'x');
function loadCart() { try { S.cart = JSON.parse(localStorage.getItem(cartKey())) || {}; } catch (e) { S.cart = {}; } }
function saveCart() { try { localStorage.setItem(cartKey(), JSON.stringify(S.cart)); } catch (e) {} }

async function call(action, data) {
  try { return await API.call(action, data || {}, S.auth?.token); }
  catch (e) {
    if (e.code === 'auth' && S.auth) { setAuth(null); toast('กรุณาเข้าสู่ระบบอีกครั้ง', {type:'err'}); loadBoot().catch(() => {}).finally(() => go('login')); }
    throw e;
  }
}

/* ================= 13. Toast (มีปุ่มเลิกทำ) ================= */
function toast(msg, o = {}) {
  const box = $('toasts'), t = document.createElement('div');
  t.className = 'toast ' + (o.type || '');
  t.innerHTML = `<span>${msg}</span>${o.undo ? '<button type="button">เลิกทำ</button><i class="tbar"></i>' : ''}`;
  box.append(t);
  let closed = false;
  const close = () => { if (closed) return; closed = true; t.classList.add('out'); setTimeout(() => t.remove(), 260); };
  if (o.undo) t.querySelector('button').addEventListener('click', () => { o.undo(); close(); });
  setTimeout(close, o.undo ? 5000 : (o.ms || 3200));
  while (box.children.length > 3) box.firstElementChild.remove();
}

/* ================= 7. Loading button ================= */
async function busy(btn, fn) {
  if (!btn) return fn();
  if (btn.classList.contains('loading')) return;
  btn.classList.add('loading'); btn.disabled = true; btn.setAttribute('aria-busy', 'true');
  try { return await fn(); }
  finally { btn.classList.remove('loading'); btn.disabled = false; btn.removeAttribute('aria-busy'); }
}

/* ================= 11. Copy feedback ================= */
async function copyText(btn, text) {
  let ok = false;
  try { await navigator.clipboard.writeText(text); ok = true; }
  catch (e) {
    try { const ta = document.createElement('textarea'); ta.value = text; ta.style.cssText = 'position:fixed;opacity:0'; document.body.append(ta); ta.select(); ok = document.execCommand('copy'); ta.remove(); } catch (x) {}
  }
  if (!btn) return;
  const old = btn.dataset.label || btn.textContent; btn.dataset.label = old;
  btn.textContent = ok ? 'คัดลอกแล้ว ✓' : 'คัดลอกไม่ได้'; btn.classList.toggle('copied', ok);
  clearTimeout(btn._t); btn._t = setTimeout(() => { btn.textContent = old; btn.classList.remove('copied'); }, 1600);
}
document.addEventListener('click', e => { const b = e.target.closest('[data-copy]'); if (b) copyText(b, b.dataset.copy); });

/* ================= หน้าต่างลอย ================= */
let lastFocus = null;
const sheetOpen = () => !$('sheet').classList.contains('hide');
function sheet(html) { if (!sheetOpen()) lastFocus = document.activeElement; $('sheetC').innerHTML = html; $('sheet').classList.remove('hide'); $('sheetC').focus({preventScroll:true}); }
function closeSheet() { $('sheet').classList.add('hide'); $('sheetC').innerHTML = ''; try { lastFocus?.focus?.({preventScroll:true}); } catch (e) {} }
$('sheet').addEventListener('click', e => {
  if (e.target.id === 'sheet' || e.target.closest('[data-close]')) closeSheet();
  const g = e.target.closest('[data-go]'); if (g) { closeSheet(); go(g.dataset.go); }
});
addEventListener('keydown', e => { if (e.key === 'Escape' && sheetOpen()) closeSheet(); });
const sheetHead = t => `<div class="sx"><h2>${t}</h2><button class="x" data-close aria-label="ปิด">×</button></div>`;

/* ================= 12. Hold to confirm ================= */
const HOLD_MS = 900;
function holdStart(b) {
  if (b._h || b.disabled) return;
  b.classList.add('holding'); b._fired = false;
  b._h = setTimeout(() => {
    b._h = null; b._fired = true; b.classList.remove('holding'); b.classList.add('done');
    try { navigator.vibrate?.(30); } catch (e) {}
    b.dispatchEvent(new CustomEvent('hold', {bubbles:true}));
    setTimeout(() => b.classList.remove('done'), 700);
  }, HOLD_MS);
}
function holdEnd(b) { if (!b || !b._h) return; clearTimeout(b._h); b._h = null; b.classList.remove('holding'); }
document.addEventListener('pointerdown', e => { const b = e.target.closest('.hold'); if (b && e.button === 0) { e.preventDefault(); holdStart(b); } });
document.addEventListener('pointerup', () => document.querySelectorAll('.hold.holding').forEach(holdEnd));
document.addEventListener('pointercancel', () => document.querySelectorAll('.hold.holding').forEach(holdEnd));
document.addEventListener('pointerout', e => { const b = e.target.closest?.('.hold'); if (b && !b.contains(e.relatedTarget)) holdEnd(b); });
document.addEventListener('keydown', e => { const b = e.target.closest?.('.hold'); if (b && (e.key === ' ' || e.key === 'Enter')) { e.preventDefault(); if (!e.repeat) holdStart(b); } });
document.addEventListener('keyup', e => { const b = e.target.closest?.('.hold'); if (b && (e.key === ' ' || e.key === 'Enter')) holdEnd(b); });
document.addEventListener('contextmenu', e => { if (e.target.closest('.hold')) e.preventDefault(); });
document.addEventListener('click', e => {
  const b = e.target.closest('.hold'); if (!b) return;
  e.preventDefault();
  if (b._fired) { b._fired = false; return; }
  toast('กดค้างไว้จนแถบเต็มเพื่อยืนยัน');
});
const holdBtn = (label, attrs, sm) => `<button type="button" class="hold ${sm ? 'sm' : ''}" ${attrs}><span class="hf"></span><span class="hl">กดค้างเพื่อ${label}</span></button>`;

/* ================= 5. Inline validation + 6. Password meter ================= */
function setField(id, state, msg) {
  const el = $(id), fi = el.closest('.fi'), m = $(id + '-m');
  fi.classList.remove('ok', 'bad', 'checking'); if (state) fi.classList.add(state);
  if (m && msg !== undefined) m.textContent = msg;
  el.setAttribute('aria-invalid', state === 'bad' ? 'true' : 'false');
  if (m) el.setAttribute('aria-describedby', id + '-m');
}
const PWL = ['', 'อ่อนมาก', 'พอใช้', 'ดี', 'แข็งแรง'];
function meter(id) { const v = $(id).value, s = v ? R.pwScore(v) : 0; $(id + '-meter').dataset.s = s; return s; }
document.addEventListener('click', e => {
  const b = e.target.closest('[data-eye]'); if (!b) return;
  const i = $(b.dataset.eye), show = i.type === 'password';
  i.type = show ? 'text' : 'password'; b.textContent = show ? 'ซ่อน' : 'แสดง';
  b.setAttribute('aria-label', show ? 'ซ่อนรหัสผ่าน' : 'แสดงรหัสผ่าน');
});
// ช่องตัวเลขล้วน
for (const id of ['rTel', 'rId', 'setPP']) $(id).addEventListener('input', e => { const v = e.target.value.replace(/\D/g, ''); if (v !== e.target.value) e.target.value = v; });

/* ================= ไอคอนหมวดสินค้า ================= */
const IC = {
  drop:'<path d="M12 3s6 6.5 6 11a6 6 0 0 1-12 0c0-4.5 6-11 6-11Z"/>',
  music:'<path d="M9 18V5l11-2v13"/><circle cx="6" cy="18" r="3"/><circle cx="17" cy="16" r="3"/>',
  bowl:'<path d="M3 11h18a9 9 0 0 1-18 0Z"/><path d="M8 7c0-1 1-1 1-2m3 2c0-1 1-1 1-2m3 2c0-1 1-1 1-2"/>',
  cup:'<path d="M6 8h12l-1.5 12h-9L6 8Z"/><path d="M9 8l1-5h5"/>',
  book:'<path d="M4 5a2 2 0 0 1 2-2h13v16H6a2 2 0 0 0-2 2V5Z"/><path d="M4 19a2 2 0 0 1 2-2h13"/>',
  pen:'<path d="m4 20 4-1 11-11-3-3L5 16l-1 4Z"/><path d="m14 6 3 3"/>',
  star:'<path d="m12 3 2.6 5.6 6.1.7-4.5 4.2 1.2 6L12 16.6l-5.4 2.9 1.2-6-4.5-4.2 6.1-.7L12 3Z"/>',
  ball:'<circle cx="12" cy="12" r="8"/><path d="M4 12h16M12 4c3 3 3 13 0 16M12 4c-3 3-3 13 0 16"/>',
  home:'<path d="M4 11 12 4l8 7v9H4v-9Z"/><path d="M10 20v-5h4v5"/>',
  toy:'<path d="M12 3 4 7v10l8 4 8-4V7l-8-4Z"/><path d="m4 7 8 4 8-4M12 11v10"/>',
  gift:'<rect x="4" y="9" width="16" height="11" rx="1"/><path d="M3 9h18M12 9v11M12 9c-2-4-6-4-6-1s6 1 6 1Zm0 0c2-4 6-4 6-1s-6 1-6 1Z"/>',
  tool:'<path d="M14 6a4 4 0 0 0 5 5l-9 9-3-3 9-9a4 4 0 0 1-2-2Z"/>',
  paw:'<circle cx="7" cy="10" r="2"/><circle cx="17" cy="10" r="2"/><circle cx="10" cy="6" r="2"/><circle cx="14" cy="6" r="2"/><path d="M8 17c0-3 2-5 4-5s4 2 4 5-2 3-4 3-4 0-4-3Z"/>',
  shirt:'<path d="M8 3 3 6l2 4 2-1v12h10V9l2 1 2-4-5-3c0 2-2 3-4 3S8 5 8 3Z"/>',
  cut:'<circle cx="6" cy="6" r="3"/><circle cx="6" cy="18" r="3"/><path d="M8.5 7.5 20 18M8.5 16.5 20 6"/>',
  bag:'<path d="M5 7h14l-1.4 12.2a2 2 0 0 1-2 1.8H8.4a2 2 0 0 1-2-1.8L5 7Z"/><path d="M8 7V6a4 4 0 0 1 8 0v1"/>'
};
const CATICON = [['ซักผ้า','drop'],['ล้างจาน','drop'],['ดนตรี','music'],['ครัว','bowl'],['อาหารสำเร็จ','bowl'],['เครื่องดื่ม','cup'],['เหล้า','cup'],
  ['เครื่องเขียน','pen'],['กระดาษ','book'],['แต่ง','star'],['ประดิษฐ์','star'],['กีฬา','ball'],['ภายในบ้าน','home'],['ของเล่น','toy'],
  ['กิ๊ป','gift'],['ช่าง','tool'],['สัตว์','paw'],['ลูกเสือ','shirt'],['ถุงเท้า','shirt'],['มีคม','cut']];
const iconCache = new Map();
function icon(cat) {
  if (window.CAT_ART) return window.CAT_ART.svg(cat);   // ภาพประกอบประจำหมวด
  if (!iconCache.has(cat)) {
    const k = (CATICON.find(([w]) => cat.includes(w)) || [0, 'bag'])[1];
    iconCache.set(cat, `<svg viewBox="0 0 24 24" aria-hidden="true">${IC[k]}</svg>`);
  }
  return iconCache.get(cat);
}
const tint = cat => { let h = 0; for (const c of String(cat || '')) h = (h + c.charCodeAt(0)) % 2; return h; };

/* ================= รูปสินค้า ================= */
// รูปซ้อนอยู่บนไอคอน ถ้ารูปโหลดไม่ได้จะถูกเอาออก แล้วเห็นไอคอนแทน
const pimg = p => p.img ? `<img class="pi" src="${esc(p.img)}" alt="${esc(p.name)}" loading="lazy" decoding="async">` : '';
const thumb = (p, big) => `<span class="th t${tint(p.cat)} ${big ? 'lg' : ''}">${icon(p.cat || '')}${pimg(p)}</span>`;
document.addEventListener('error', e => {
  const im = e.target;
  if (!(im instanceof HTMLImageElement) || !im.classList.contains('pi')) return;
  const m = im.src.match(/lh3\.googleusercontent\.com\/d\/([\w-]+)/);
  if (m && !im.dataset.fb) { im.dataset.fb = '1'; im.src = `https://drive.google.com/thumbnail?id=${m[1]}&sz=w600`; return; }
  im.parentElement?.classList.remove('has-img'); im.remove();
}, true);
// ย่อรูปในเครื่องก่อนส่ง (ด้านยาวสุด 600 px, JPEG ไม่เกินราว 120 KB) ประหยัดเน็ตและพื้นที่
function resizeImage(file, max = 600) {
  return new Promise((res, rej) => {
    const url = URL.createObjectURL(file), im = new Image();
    im.onload = () => {
      const k = Math.min(1, max / Math.max(im.naturalWidth, im.naturalHeight));
      const w = Math.max(1, Math.round(im.naturalWidth * k)), h = Math.max(1, Math.round(im.naturalHeight * k));
      const c = document.createElement('canvas'); c.width = w; c.height = h;
      const x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, w, h); x.drawImage(im, 0, 0, w, h);
      URL.revokeObjectURL(url);
      let q = .82, d = c.toDataURL('image/jpeg', q);
      while (d.length > 160000 && q > .4) { q -= .12; d = c.toDataURL('image/jpeg', q); }
      res(d);
    };
    im.onerror = () => { URL.revokeObjectURL(url); rej(new Error('เปิดรูปไม่ได้')); };
    im.src = url;
  });
}
const imgState = {};
function imgField(pre, p) {
  const link = p.img && !String(p.img).startsWith('data:') ? p.img : '';
  return `<div class="fi full"><label for="${pre}Img">รูปสินค้า</label>
    <div class="imgf"><span id="${pre}Prev">${thumb(p, true)}</span>
      <div class="imgc"><div class="rowact">
        <label class="btn sm o filebtn">ถ่าย / เลือกรูป<input type="file" accept="image/*" id="${pre}File" aria-label="เลือกรูปสินค้า"></label>
        <button type="button" class="btn sm ghost" id="${pre}ImgDel">ลบรูป</button></div>
        <input id="${pre}Img" type="url" inputmode="url" autocapitalize="off" placeholder="หรือวางลิงก์รูป https://…" value="${esc(link)}">
        <p class="fm" id="${pre}Img-m"></p></div></div></div>`;
}
function bindImgField(pre, p) {
  imgState[pre] = {data:null, url:p.img || ''};
  const prev = img => { $(pre + 'Prev').innerHTML = thumb({cat:p.cat || $(pre + 'Cat')?.value || '', name:p.name || '', img}, true); };
  prev(p.img || ''); setField(pre + 'Img', '', '');
  const file = $(pre + 'File'), del = $(pre + 'ImgDel'), link = $(pre + 'Img');
  file.onchange = async () => {
    const f = file.files[0]; if (!f) return;
    setField(pre + 'Img', 'checking', 'กำลังย่อรูป…');
    try {
      const d = await resizeImage(f);
      imgState[pre] = {data:d, url:''}; link.value = ''; prev(d);
      setField(pre + 'Img', 'ok', `ย่อรูปแล้ว ${Math.round(d.length * .75 / 1024)} KB จะอัปโหลดเมื่อกดบันทึก`);
    } catch (e) { setField(pre + 'Img', 'bad', 'เปิดรูปนี้ไม่ได้ ลองถ่ายใหม่หรือเลือกรูปอื่น'); }
    file.value = '';
  };
  del.onclick = () => { imgState[pre] = {data:null, url:''}; link.value = ''; prev(''); setField(pre + 'Img', '', p.img ? 'จะลบรูปเมื่อกดบันทึก' : ''); };
  link.oninput = () => {
    const v = link.value.trim(); imgState[pre] = {data:null, url:v};
    if (v && !/^https:\/\//.test(v)) { setField(pre + 'Img', 'bad', 'ลิงก์ต้องขึ้นต้นด้วย https://'); return; }
    setField(pre + 'Img', v ? 'ok' : '', v ? 'ใช้รูปจากลิงก์นี้' : ''); prev(v);
  };
}

/* ================= เริ่มต้น / เปลี่ยนหน้า ================= */
async function loadBoot() {
  const b = await call('bootstrap');
  S.settings = b.settings;
  S.products = b.products; S.byId = new Map(b.products.map(p => [p.id, p]));
}
async function boot() {
  document.body.classList.toggle('is-demo', API.mode === 'demo');
  $('bootGrid').innerHTML = '<div class="sk sk-card"></div>'.repeat(8);
  S.auth = loadAuth(); S.role = S.auth?.role || null;
  try { await loadBoot(); }
  catch (e) {
    $('v-boot').querySelector('.boot').innerHTML = `<div class="empty"><h2>โหลดข้อมูลไม่สำเร็จ</h2><p>${esc(e.message)}</p><button class="btn g" id="retry">ลองใหม่</button></div>`;
    $('retry').addEventListener('click', () => location.reload());
    return;
  }
  if (S.auth) {
    try { const r = await call('me'); S.role = r.role; S.me = r.user || r.staff; if (S.role === 'customer') loadCart(); }
    catch (e) { if (e.code !== 'auth') { setAuth(null); } }
  }
  route();
}
function go(h) { if (location.hash === '#' + h) route(); else location.hash = h; }
let lastView = '';
function route() {
  if (!S.settings) return;
  const h = location.hash.slice(1);
  let v, tab;
  if (!S.auth || !S.me) v = 'auth';
  else if (S.role === 'staff') { v = 'staff'; tab = {'staff-stock':'stock', 'staff-customers':'customers', 'staff-settings':'settings'}[h] || 'orders'; }
  else v = ['orders', 'account'].includes(h) ? h : 'shop';
  const cust = ['shop', 'orders', 'account'].includes(v);
  for (const x of ['boot', 'auth', 'shop', 'orders', 'account', 'staff']) $('v-' + x).classList.toggle('hide', x !== v);
  $('ctop').classList.toggle('hide', !cust); $('bnav').classList.toggle('hide', !cust); $('foot').classList.toggle('hide', !cust);
  document.body.classList.toggle('has-bnav', cust);
  chrome(v);
  if (v === 'auth') renderAuth(h);
  if (v === 'shop') renderShop();
  if (v === 'orders') loadMyOrders();
  if (v === 'account') renderAccount();
  if (v === 'staff') staffTab(tab);
  const key = v + (tab || '');
  if (key !== lastView) { scrollTo(0, 0); lastView = key; }
}
addEventListener('hashchange', route);

function chrome(v) {
  const st = S.settings, open = isOpen();
  $('logoName').textContent = st.name; $('sideName').textContent = st.name;
  $('openChip').textContent = !st.acceptOrders ? 'ปิดรับออนไลน์ชั่วคราว' : open ? `เปิดอยู่ · ปิด ${st.close} น.` : `ปิดแล้ว · เปิด ${st.open} น.`;
  $('openChip').className = 'chip ' + (open && st.acceptOrders ? 'open' : 'closed');
  document.querySelectorAll('#cnav a, #bnav a').forEach(a => a.classList.toggle('on', a.dataset.v === v));
  const info = `<dt>เวลาเปิด</dt><dd>ทุกวัน ${esc(st.open)}–${esc(st.close)} น.</dd><dt>โทร</dt><dd>${esc(st.tel)}</dd>
    <dt>ที่ตั้ง</dt><dd><a href="${esc(mapUrl())}" target="_blank" rel="noopener">${esc(st.addr)}</a></dd>`;
  $('authInfo').innerHTML = info;
  $('footIn').innerHTML = `<b>${esc(st.name)}</b><dl class="info">${info}</dl>`;
  updateBadges(false);
}
document.addEventListener('click', e => { if (e.target.closest('[data-out]')) logout(); });
async function logout() {
  call('logout').catch(() => {});
  setAuth(null);
  try { await loadBoot(); } catch (e) {}
  go('login'); toast('ออกจากระบบแล้ว');
}

/* ================= เข้าสู่ระบบ / สมัครสมาชิก ================= */
function renderAuth(h) {
  const m = h === 'register' ? 'regF' : h === 'staff-login' ? 'staffF' : 'loginF';
  ['loginF', 'regF', 'staffF'].forEach(id => $(id).classList.toggle('hide', id !== m));
  $('segC').classList.toggle('on', m !== 'staffF'); $('segS').classList.toggle('on', m === 'staffF');
  $('segC').setAttribute('aria-selected', m !== 'staffF'); $('segS').setAttribute('aria-selected', m === 'staffF');
  $('authTitle').textContent = S.settings.name;
}
async function afterLogin(r) {
  setAuth({role:r.role, token:r.token}); S.me = r.user || r.staff;
  if (r.role === 'staff') { await loadBoot(); go('staff'); toast(`ยินดีต้อนรับ ${esc(S.me.name)}`, {type:'ok'}); }
  else { loadCart(); go('shop'); toast(`สวัสดี ${esc(S.me.username)}`, {type:'ok'}); }
}
$('loginF').addEventListener('submit', e => {
  e.preventDefault(); $('lErr').textContent = '';
  const login = $('lLogin').value.trim(), password = $('lPass').value;
  if (!login || !password) { $('lErr').textContent = 'กรุณากรอกชื่อผู้ใช้และรหัสผ่าน'; return; }
  busy($('lBtn'), async () => {
    try { const r = await call('login', {login, password}); $('loginF').reset(); await afterLogin(r); }
    catch (er) { $('lErr').textContent = er.message; }
  });
});
$('staffF').addEventListener('submit', e => {
  e.preventDefault(); $('sErr').textContent = '';
  const user = $('sUser').value.trim(), password = $('sPass').value;
  if (!user || !password) { $('sErr').textContent = 'กรุณากรอกชื่อผู้ใช้และรหัสผ่าน'; return; }
  busy($('sBtn'), async () => {
    try { const r = await call('staffLogin', {user, password}); $('staffF').reset(); await afterLogin(r); }
    catch (er) { $('sErr').textContent = er.message; }
  });
});

// การตรวจฟอร์มสมัครสมาชิกแบบทันที
const REG = {
  rName: v => v.trim().length >= 2 ? '' : 'กรุณากรอกชื่อ-นามสกุล',
  rUser: v => R.username(v),
  rTel: v => R.tel(v),
  rId: v => R.idcard(v),
  rP1: v => v.length >= 6 ? '' : 'รหัสผ่านต้องมีอย่างน้อย 6 ตัว',
  rP2: v => v && v === $('rP1').value ? '' : 'รหัสผ่านทั้งสองช่องไม่ตรงกัน'
};
const touched = new Set();
const unameCheck = {};
let unameTimer = 0;
function vReg(id, force) {
  const v = $(id).value;
  if (id === 'rP1') { const s = meter('rP1'); if (v && !REG.rP1(v)) { setField(id, 'ok', 'ความปลอดภัย: ' + PWL[s]); return true; } }
  if (!force && !touched.has(id)) return !REG[id](v);
  const er = REG[id](v);
  if (er) { setField(id, 'bad', er); return false; }
  if (id === 'rUser') {
    const k = v.trim().toLowerCase();
    if (unameCheck[k] === undefined) {
      setField(id, 'checking', 'กำลังตรวจสอบชื่อ…');
      clearTimeout(unameTimer);
      unameTimer = setTimeout(async () => {
        try { const r = await call('checkUsername', {username:v.trim()}); unameCheck[k] = r.error || ''; } catch (e) { unameCheck[k] = ''; }
        if ($('rUser').value.trim().toLowerCase() === k) vReg('rUser', true);
      }, 450);
      return true;
    }
    if (unameCheck[k]) { setField(id, 'bad', unameCheck[k]); return false; }
    setField(id, 'ok', `ใช้ชื่อ ${v.trim()} ได้`); return true;
  }
  setField(id, 'ok', {rName:'', rTel:'', rId:'เลขบัตรถูกต้อง', rP1:'', rP2:'รหัสผ่านตรงกัน'}[id]);
  return true;
}
for (const id of Object.keys(REG)) {
  $(id).addEventListener('input', () => { if (id === 'rUser') touched.add(id); vReg(id); if (id === 'rP1' && touched.has('rP2')) vReg('rP2'); });
  $(id).addEventListener('blur', () => { if ($(id).value) touched.add(id); vReg(id); });
}
$('regF').addEventListener('submit', e => {
  e.preventDefault(); $('rErr').textContent = '';
  let ok = true;
  for (const id of Object.keys(REG)) { touched.add(id); if (!vReg(id, true)) ok = false; }
  if (!ok) { $('rErr').textContent = 'กรุณาแก้ไขช่องที่เป็นสีแดง'; document.querySelector('#regF .fi.bad input')?.focus(); return; }
  if (!$('rOk').checked) { $('rErr').textContent = 'กรุณายอมรับนโยบายความเป็นส่วนตัวและเงื่อนไข'; return; }
  busy($('rBtn'), async () => {
    try {
      const r = await call('register', {name:$('rName').value.trim(), username:$('rUser').value.trim(), tel:$('rTel').value, idcard:$('rId').value, password:$('rP1').value});
      $('regF').reset(); touched.clear(); document.querySelectorAll('#regF .fi').forEach(f => f.classList.remove('ok', 'bad')); $('rP1-meter').dataset.s = 0;
      await afterLogin(r);
    } catch (er) { $('rErr').textContent = er.message; }
  });
});
$('privBtn').addEventListener('click', () => {
  const st = S.settings;
  sheet(`${sheetHead('นโยบายความเป็นส่วนตัว')}
  <p class="note">ร่างสำหรับโครงงาน ร้านควรตรวจทานก่อนใช้งานจริง</p>
  <p><b>ข้อมูลที่เก็บ:</b> ชื่อ-นามสกุล ชื่อผู้ใช้ เบอร์โทรศัพท์ เลขบัตรประชาชน (เก็บแบบเข้ารหัสทางเดียว แสดงเพียง 4 หลักท้าย) ประวัติการสั่งจอง และรูปสลิปการโอนเงิน (เก็บแบบส่วนตัว ดูได้เฉพาะพนักงานและเจ้าของคำสั่งจอง)</p>
  <p><b>วัตถุประสงค์:</b> ยืนยันตัวตน ป้องกันการสมัครซ้ำ ติดต่อเรื่องคำสั่งจอง และบันทึกประวัติการรับสินค้า</p>
  <p><b>การเปิดเผย:</b> ใช้ภายในร้านเท่านั้น ไม่ขายหรือส่งต่อให้ผู้อื่น</p>
  <p><b>สิทธิ์ของคุณ:</b> ขอดู แก้ไข หรือลบข้อมูลได้ โดยติดต่อร้าน โทร ${esc(st.tel)}</p>
  <h3>เงื่อนไขการรับสินค้า</h3>
  <ul><li>ร้านใช้เวลาจัดเตรียมประมาณ ${st.prep} นาที</li>
  <li>มาช้าเกิน ${st.late} นาที ของแช่เย็นจะถูกนำกลับเข้าตู้ก่อน และบันทึกว่ามารับช้า</li>
  <li>ไม่มารับภายใน ${st.noshow} นาที ร้านจะคืนสินค้าทั้งหมดเข้าที่ และลดเครดิต</li>
  <li>บัญชีที่มีประวัติมารับช้าหรือไม่มารับ ต้องโอนเงินก่อนทุกครั้ง</li></ul>
  <div class="acts"><button class="btn g" data-close>เข้าใจแล้ว</button></div>`);
});

/* ================= ลูกค้า: หน้าร้าน ================= */
const cats = () => [...new Set(S.products.map(p => p.cat))];
function filtered() {
  const q = S.q.trim().toLowerCase();
  return S.products.filter(p => (S.cat === 'ทั้งหมด' || p.cat === S.cat) && (!S.onlyAvail || R.orderable(p))
    && (!q || (p.name + ' ' + p.brand + ' ' + p.size + ' ' + p.cat).toLowerCase().includes(q)));
}
function renderShop() {
  const u = S.me, st = S.settings;
  $('hello').textContent = `สวัสดี ${u.username}`;
  $('heroPill').textContent = `จัดเตรียมประมาณ ${st.prep} นาที`;
  $('heroStats').innerHTML = [[`${st.open}–${st.close}`, 'เปิดทุกวัน (น.)'], [num(S.products.length), 'สินค้าออนไลน์'], [credit(u), 'เครดิตของคุณ']]
    .map(([b, s]) => `<div><b>${esc(b)}</b><span>${s}</span></div>`).join('');
  const notes = [];
  if (!st.acceptOrders) notes.push('ร้านปิดรับคำสั่งจองออนไลน์ชั่วคราว ดูสินค้าได้ตามปกติ');
  else if (!isOpen()) notes.push(`ร้านปิดแล้ว สั่งจองได้อีกครั้งเวลา ${esc(st.open)} น.`);
  if (mustPrepay(u)) notes.push('บัญชีนี้มีประวัติมารับช้าหรือไม่มารับ จึงต้องโอนเงินก่อนทุกครั้ง');
  $('shopNote').innerHTML = notes.join('<br>'); $('shopNote').classList.toggle('hide', !notes.length);
  renderCats(); renderGrid();
}
function renderCats() {
  const count = {}; S.products.forEach(p => { count[p.cat] = (count[p.cat] || 0) + 1; });
  $('cats').innerHTML = [['ทั้งหมด', S.products.length], ...cats().map(c => [c, count[c]])]
    .map(([c, n]) => `<button class="chip-b ${c === S.cat ? 'on' : ''}" data-c="${esc(c)}" aria-pressed="${c === S.cat}">${esc(c)}<small>${n}</small></button>`).join('');
}
const PAGE = 40;
function renderGrid() {
  S.list = filtered(); S.shown = Math.min(PAGE, S.list.length);
  $('resCount').textContent = `${num(S.list.length)} รายการ`;
  $('grid').innerHTML = S.list.slice(0, S.shown).map(card).join('') || '<div class="empty">ไม่พบสินค้าที่ค้นหา</div>';
  renderMore();
}
function renderMore() {
  const left = S.list.length - S.shown;
  $('more').innerHTML = left > 0 ? `<button class="btn o" id="moreBtn">แสดงเพิ่มอีก ${num(Math.min(PAGE, left))} รายการ</button>` : '';
}
function showMore() {
  if (S.shown >= S.list.length) return;
  const next = Math.min(S.list.length, S.shown + PAGE);
  $('grid').insertAdjacentHTML('beforeend', S.list.slice(S.shown, next).map(card).join(''));
  S.shown = next; renderMore();
}
$('more').addEventListener('click', e => { if (e.target.closest('#moreBtn')) showMore(); });
if ('IntersectionObserver' in window) {
  const moreIO = new IntersectionObserver(es => { if (es.some(x => x.isIntersecting) && !$('v-shop').classList.contains('hide')) showMore(); }, {rootMargin:'500px'});
  moreIO.observe($('more'));
}
function stepper(p, q, sm) {
  const max = p.stock == null ? 99 : Math.min(99, p.stock);
  return `<div class="stp ${sm ? 'sm' : ''}" role="group" aria-label="จำนวน ${esc(p.name)}">
    <button type="button" data-dec="${esc(p.id)}" aria-label="ลดจำนวน">−</button><output aria-live="polite">${q}</output>
    <button type="button" data-inc="${esc(p.id)}" aria-label="เพิ่มจำนวน" ${q >= max ? 'disabled' : ''}>+</button></div>`;
}
function priceHTML(p) {
  if (p.price == null) return '<span class="pr"><small>สอบถามราคา</small></span>';
  if (p.priceMax != null) return `<span class="pr">${baht(p.price)}<small> – ${num(p.priceMax)}</small></span>`;
  return `<span class="pr">${baht(p.price)}</span>`;
}
function card(p) {
  const q = S.cart[p.id] || 0, can = R.orderable(p);
  const stl = p.stock == null ? '<span class="st">มีสินค้า</span>' : p.stock <= 0 ? '<span class="st out">หมด</span>'
    : `<span class="st ${p.stock <= S.settings.low ? 'low' : ''}">เหลือ ${p.stock}</span>`;
  let ctl;
  if (!can) ctl = `<button class="btn ghost" disabled>${p.price == null || p.priceMax != null ? 'มีหลายแบบ ดูที่ร้าน' : 'สินค้าหมด'}</button>`;
  else if (q) ctl = stepper(p, q);
  else ctl = `<button class="btn y" data-add="${esc(p.id)}">เพิ่มลงตะกร้า</button>`;
  return `<article class="pc ${q ? 'in' : ''}" data-id="${esc(p.id)}">
    <div class="pimg t${tint(p.cat)} ${p.img ? 'has-img' : ''}">${icon(p.cat)}${pimg(p)}${p.cold ? '<span class="ptag">แช่เย็น</span>' : ''}</div>
    <div class="pb"><h3 class="pn">${esc(p.name)}</h3><p class="pm">${esc([p.brand, p.size].filter(Boolean).join(' · ') || p.cat)}</p>
    <div class="pf">${priceHTML(p)}${stl}</div>${ctl}</div></article>`;
}
function refreshCard(id, focus) {
  const el = $('grid').querySelector(`[data-id="${CSS.escape(id)}"]`); if (!el) return;
  el.outerHTML = card(S.byId.get(id));
  if (focus) $('grid').querySelector(`[data-id="${CSS.escape(id)}"] ${focus}`)?.focus({preventScroll:true});
}
/* 10. Badge bump */
let lastCount = 0;
function cartCount() { return Object.entries(S.cart).reduce((s, [id, q]) => s + (S.byId.has(id) ? q : 0), 0); }
function updateBadges(bump = true) {
  const n = cartCount();
  for (const id of ['cartCount', 'cartCount2']) {
    const b = $(id); b.textContent = n; b.dataset.n = n;
    if (bump && n > lastCount) { b.classList.remove('bump'); void b.offsetWidth; b.classList.add('bump'); }
  }
  lastCount = n;
}
function setQty(id, q, src) {
  const p = S.byId.get(id); if (!p) return;
  const prev = S.cart[id] || 0, max = p.stock == null ? 99 : Math.min(99, p.stock);
  q = Math.max(0, Math.min(max, q));
  if (q) S.cart[id] = q; else delete S.cart[id];
  saveCart(); updateBadges();
  refreshCard(id, src === 'grid' ? (q ? (q > prev ? '[data-inc]' : '[data-dec]') : '[data-add]') : null);
  if (sheetOpen() && $('cartSheet')) renderCartSheet();
  if (!q && prev) toast(`ลบ ${esc(p.name)} ออกจากตะกร้าแล้ว`, {undo:() => setQty(id, prev)});
}
$('cats').addEventListener('click', e => { const b = e.target.closest('[data-c]'); if (b) { S.cat = b.dataset.c; renderCats(); renderGrid(); } });
let qTimer = 0;
$('q').addEventListener('input', () => { clearTimeout(qTimer); qTimer = setTimeout(() => { S.q = $('q').value; renderGrid(); }, 180); });
$('onlyAvail').addEventListener('change', e => { S.onlyAvail = e.target.checked; renderGrid(); });
$('grid').addEventListener('click', e => {
  const b = e.target.closest('button'); if (!b) return;
  if (b.dataset.add) setQty(b.dataset.add, 1, 'grid');
  if (b.dataset.inc) setQty(b.dataset.inc, (S.cart[b.dataset.inc] || 0) + 1, 'grid');
  if (b.dataset.dec) setQty(b.dataset.dec, (S.cart[b.dataset.dec] || 0) - 1, 'grid');
});

/* ================= ตะกร้า + 14. Swipe actions ================= */
$('cartBtn').addEventListener('click', openCart);
$('bCart').addEventListener('click', openCart);
function cartLines() { return Object.entries(S.cart).map(([id, q]) => [S.byId.get(id), q]).filter(([p]) => p); }
function openCart() {
  for (const id of Object.keys(S.cart)) { const p = S.byId.get(id); if (!p || !R.orderable(p)) delete S.cart[id]; }
  saveCart(); updateBadges(false);
  if (mustPrepay(S.me)) S.pay = 'now';
  sheet('<div id="cartSheet"></div>'); renderCartSheet();
}
function renderCartSheet() {
  const box = $('cartSheet'); if (!box) return;
  const lines = cartLines(), st = S.settings, pre = mustPrepay(S.me), open = isOpen() && st.acceptOrders;
  if (!lines.length) {
    box.innerHTML = `${sheetHead('ตะกร้าสินค้า')}<div class="empty"><p>ยังไม่มีสินค้าในตะกร้า</p></div><div class="acts"><button class="btn g" data-close>เลือกสินค้า</button></div>`;
    return;
  }
  const total = lines.reduce((s, [p, q]) => s + p.price * q, 0);
  box.innerHTML = `${sheetHead('ตะกร้าสินค้า')}
    <p class="note">ปัดรายการไปทางซ้ายเพื่อลบ</p>
    ${lines.map(([p, q]) => `<div class="swipe" data-id="${esc(p.id)}"><div class="sw-in">
      <div class="cl">${thumb(p)}<div><div class="nm">${esc(p.name)}</div><div class="sub">${baht(p.price)} × ${q}${p.cold ? ' · แช่เย็น' : ''}</div><button type="button" class="rm" data-rm="${esc(p.id)}">ลบรายการ</button></div></div>
      <div class="rt"><b>${baht(p.price * q)}</b>${stepper(p, q, true)}</div></div></div>`).join('')}
    <div class="tot"><span>รวมทั้งหมด</span><b>${baht(total)}</b></div>
    <p>พร้อมรับประมาณ <b>${hm(Date.now() + st.prep * 60000)} น.</b> (จัดเตรียม ${st.prep} นาที)</p>
    <fieldset style="border:0;padding:0;margin:0"><legend style="font-weight:700">วิธีชำระเงิน</legend>
      <label class="opt"><input type="radio" name="pm" value="now" ${S.pay === 'now' || pre ? 'checked' : ''}><span><b>โอนพร้อมเพย์ตอนนี้</b><small>สแกน QR แล้วมารับสินค้าได้เลย</small></span></label>
      <label class="opt ${pre ? 'dis' : ''}"><input type="radio" name="pm" value="later" ${pre ? 'disabled' : ''} ${S.pay === 'later' && !pre ? 'checked' : ''}><span><b>จองไว้ก่อน ชำระทีหลัง</b><small>${pre ? 'ใช้ไม่ได้ เพราะบัญชีมีประวัติมารับช้าหรือไม่มารับ' : 'โอนภายหลัง หรือจ่ายที่ร้านตอนรับสินค้า'}</small></span></label>
    </fieldset>
    <div class="rules"><b>เงื่อนไขการรับสินค้า</b><ul>
      <li>มาช้าเกิน ${st.late} นาที ของแช่เย็นจะถูกนำกลับเข้าตู้ก่อน และบันทึกว่ามารับช้า</li>
      <li>ไม่มารับภายใน ${st.noshow} นาที ร้านจะคืนสินค้าเข้าที่ และลดเครดิต</li>
      <li>บัญชีที่มีประวัติ ต้องโอนเงินก่อนทุกครั้ง</li></ul></div>
    ${open ? '' : `<p class="ferr">${st.acceptOrders ? `ร้านปิดแล้ว สั่งจองได้เวลา ${esc(st.open)}–${esc(st.close)} น.` : 'ร้านปิดรับคำสั่งจองออนไลน์ชั่วคราว'}</p>`}
    <p class="ferr" id="placeErr" role="alert"></p>
    <div class="acts"><button class="btn ghost" data-close>เลือกต่อ</button><button class="btn g" id="placeBtn" ${open ? '' : 'disabled'}>ยืนยันการสั่งจอง</button></div>`;
  enableSwipe(box);
}
$('sheetC').addEventListener('change', e => { if (e.target.name === 'pm') S.pay = e.target.value; });
$('sheetC').addEventListener('click', e => {
  const b = e.target.closest('button'); if (!b || !$('cartSheet')) return;
  if (b.dataset.inc) setQty(b.dataset.inc, (S.cart[b.dataset.inc] || 0) + 1);
  if (b.dataset.dec) setQty(b.dataset.dec, (S.cart[b.dataset.dec] || 0) - 1);
  if (b.dataset.rm) setQty(b.dataset.rm, 0);
  if (b.id === 'placeBtn') placeOrder(b);
});
function enableSwipe(root) {
  root.querySelectorAll('.swipe').forEach(row => {
    const inner = row.querySelector('.sw-in');
    let x0 = null, y0 = 0, dx = 0, locked = false;
    row.addEventListener('pointerdown', e => {
      if (e.target.closest('button') || e.pointerType === 'mouse' && e.button !== 0) return;
      x0 = e.clientX; y0 = e.clientY; dx = 0; locked = false; inner.style.transition = 'none';
    });
    row.addEventListener('pointermove', e => {
      if (x0 === null) return;
      const mx = e.clientX - x0, my = e.clientY - y0;
      if (!locked) { if (Math.abs(my) > 10 && Math.abs(my) > Math.abs(mx)) { x0 = null; inner.style.transition = ''; return; } if (Math.abs(mx) > 8) { locked = true; row.classList.add('drag'); row.setPointerCapture(e.pointerId); } }
      if (locked) { dx = Math.min(0, mx); inner.style.transform = `translateX(${dx}px)`; }
    });
    const end = () => {
      if (x0 === null) return; x0 = null; inner.style.transition = '';
      if (dx > -Math.min(110, row.offsetWidth * .35)) setTimeout(() => row.classList.remove('drag'), 200);
      if (dx < -Math.min(110, row.offsetWidth * .35)) { inner.style.transform = 'translateX(-110%)'; setTimeout(() => setQty(row.dataset.id, 0), 180); }
      else inner.style.transform = '';
    };
    row.addEventListener('pointerup', end); row.addEventListener('pointercancel', end);
  });
}
function placeOrder(btn) {
  const items = cartLines().map(([p, q]) => ({id:p.id, qty:q}));
  const pay = mustPrepay(S.me) ? 'now' : S.pay;
  busy(btn, async () => {
    try {
      const r = await call('placeOrder', {items, pay});
      for (const [id, v] of Object.entries(r.stock || {})) { const p = S.byId.get(id); if (p) p.stock = v; }
      S.cart = {}; saveCart(); updateBadges(false); S.myOrders = null;
      if (!$('v-shop').classList.contains('hide')) renderGrid();
      if (pay === 'now') showPay(r.order, true);
      else sheet(`${sheetHead('จองสำเร็จ')}<p>เลขคำสั่งจองของคุณ</p><div class="big">${esc(r.order.id)}</div>
        <p class="c"><button class="copy" data-copy="${esc(r.order.id)}">คัดลอกเลขคำสั่งจอง</button></p>
        <p>พร้อมรับประมาณ <b>${hm(r.order.readyAt)} น.</b> ชำระที่ร้านตอนรับสินค้า หรือโอนภายหลังในหน้าคำสั่งจอง</p>
        <div class="acts"><button class="btn ghost" data-close>ปิด</button><button class="btn g" data-go="orders">ดูคำสั่งจอง</button></div>`);
    } catch (er) {
      const m = $('placeErr'); if (m) m.textContent = er.message;
      if (er.code === 'stock') { try { await loadBoot(); renderCartSheet(); renderGrid(); } catch (x) {} }
    }
  });
}
/* ================= ชำระเงิน: QR พร้อมเพย์ + แนบสลิป + ตรวจสลิป ================= */
const BANKS = {'002':'กรุงเทพ', '004':'กสิกรไทย', '006':'กรุงไทย', '011':'ทหารไทยธนชาต', '014':'ไทยพาณิชย์', '022':'ซีไอเอ็มบี ไทย', '024':'ยูโอบี',
  '025':'กรุงศรีอยุธยา', '030':'ออมสิน', '033':'อาคารสงเคราะห์', '034':'ธ.ก.ส.', '066':'อิสลามแห่งประเทศไทย', '067':'ทิสโก้', '069':'เกียรตินาคินภัทร',
  '071':'ไทยเครดิต', '073':'แลนด์ แอนด์ เฮ้าส์'};
const bankName = c => BANKS[c] ? 'ธ.' + BANKS[c] : (c ? 'รหัสธนาคาร ' + c : '');
let jsqrP = null;
function loadJsQR() {   // โหลดตัวอ่าน QR เมื่อจำเป็นเท่านั้น
  return jsqrP || (jsqrP = new Promise((res, rej) => {
    if (window.jsQR) return res(window.jsQR);
    const sc = document.createElement('script'); sc.src = 'js/vendor/jsQR.js';
    sc.onload = () => res(window.jsQR); sc.onerror = () => { jsqrP = null; rej(new Error('โหลดตัวอ่าน QR ไม่ได้')); };
    document.head.append(sc);
  }));
}
function loadImg(file) {
  return new Promise((res, rej) => {
    const url = URL.createObjectURL(file), im = new Image();
    im.onload = () => res({im, url}); im.onerror = () => { URL.revokeObjectURL(url); rej(new Error('เปิดรูปไม่ได้')); };
    im.src = url;
  });
}
// อ่าน QR บนสลิป: ลองทั้งภาพก่อน แล้วลองครึ่งล่างและมุมขวาล่างแบบขยาย (QR บนสลิปมักเล็กและอยู่ด้านล่าง)
async function scanSlip(im) {
  const jsQR = await loadJsQR(), W = im.naturalWidth, H = im.naturalHeight;
  const tries = [[0, 0, W, H, 1400], [0, H * .45, W, H * .55, 1400], [W * .45, H * .55, W * .55, H * .45, 1000], [W * .5, H * .65, W * .5, H * .35, 900]];
  for (const [sx, sy, sw, sh, target] of tries) {
    const k = Math.min(3, target / Math.max(sw, sh)), w = Math.round(sw * k), h = Math.round(sh * k);
    const c = document.createElement('canvas'); c.width = w; c.height = h;
    const x = c.getContext('2d', {willReadFrequently:true}); x.drawImage(im, sx, sy, sw, sh, 0, 0, w, h);
    const r = jsQR(x.getImageData(0, 0, w, h).data, w, h, {inversionAttempts:'attemptBoth'});
    if (r && r.data) return r.data;
  }
  return '';
}
function tlv(str) {
  const o = {}; let i = 0;
  while (i + 4 <= str.length) {
    const t = str.substr(i, 2), l = parseInt(str.substr(i + 2, 2), 10);
    if (isNaN(l) || i + 4 + l > str.length) return null;
    o[t] = str.substr(i + 4, l); i += 4 + l;
  }
  return i === str.length ? o : null;
}
// QR มุมสลิปของธนาคารไทยเก็บรหัสธนาคารผู้โอนและเลขอ้างอิงรายการ (ไม่มียอดเงิน) ใช้ตรวจสลิปซ้ำได้
function parseSlipQR(raw) {
  if (!raw || raw.startsWith('000201')) return null;
  const top = tlv(raw), inner = top && top['00'] && tlv(top['00']);
  return inner && inner['02'] ? {ref:inner['02'], bank:inner['01'] || ''} : null;
}
function slipToJpeg(im, max = 1100) {
  const k = Math.min(1, max / Math.max(im.naturalWidth, im.naturalHeight));
  const w = Math.round(im.naturalWidth * k), h = Math.round(im.naturalHeight * k);
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  const x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, w, h); x.drawImage(im, 0, 0, w, h);
  let q = .85, d = c.toDataURL('image/jpeg', q);
  while (d.length > 700000 && q > .45) { q -= .1; d = c.toDataURL('image/jpeg', q); }
  return d;
}
function showPay(o, fresh) {
  const pp = String(S.settings.pp || '').replace(/\D/g, '');
  sheet(`${sheetHead(fresh ? 'สั่งจองแล้ว ชำระเงิน' : 'ชำระเงิน')}
    <div class="sx"><span>เลขคำสั่งจอง <b>${esc(o.id)}</b></span><button class="copy" data-copy="${esc(o.id)}">คัดลอก</button></div>
    ${o.slipState === 'bad' ? `<p class="notice r">สลิปก่อนหน้าไม่ผ่าน: ${esc(o.slipMsg)} กรุณาแนบสลิปใหม่</p>` : ''}
    ${pp ? `<ol class="steps">
      <li><b>สแกนจ่าย</b> ด้วยแอปธนาคารใดก็ได้ ยอดเงินจะขึ้นให้อัตโนมัติ
        <div class="pphead">PromptPay พร้อมเพย์</div><div class="qrbox" id="qr"></div><div class="big">${baht(o.total)}</div>
        <p class="note c">ใช้มือถือเครื่องเดียว: แคปหน้าจอ QR แล้วเลือกรูปจากแอปธนาคาร</p></li>
      <li><b>แนบสลิป</b> ที่ได้หลังโอนสำเร็จ
        <label class="btn y wide filebtn" id="slipPick">เลือกรูปสลิป<input type="file" accept="image/*" id="slipFile" aria-label="เลือกรูปสลิป"></label>
        <div id="slipBox" class="slipbox hide"><img id="slipImg" alt="สลิปที่เลือก"><div id="slipChk" class="slipchk" role="status"></div></div></li></ol>
      <p class="ferr" id="payErr" role="alert"></p>
      <div class="acts"><button class="btn ghost" data-go="orders">แนบสลิปภายหลัง</button><button class="btn g" id="slipSend" disabled>ส่งสลิป</button></div>`
    : `<p class="notice">ร้านยังไม่ได้ตั้งค่าเลขพร้อมเพย์ กรุณาชำระที่ร้านตอนรับสินค้า</p><div class="big">${baht(o.total)}</div>
      <div class="acts"><button class="btn g" data-go="orders">ไปหน้าคำสั่งจอง</button></div>`}`);
  if (!pp) return;
  try { new QRCode($('qr'), {text:ppPayload(pp, o.total), width:220, height:220, correctLevel:QRCode.CorrectLevel.M}); }
  catch (e) { $('qr').textContent = 'สร้าง QR ไม่สำเร็จ'; }
  let slip = null;
  const chk = (cls, msg) => { $('slipChk').className = 'slipchk ' + cls; $('slipChk').textContent = msg; };
  $('slipFile').addEventListener('change', async e => {
    const f = e.target.files[0]; e.target.value = ''; if (!f) return;
    slip = null; $('payErr').textContent = ''; $('slipSend').disabled = true; $('slipBox').classList.remove('hide');
    chk('wait', 'กำลังตรวจสลิป…');
    try {
      const {im, url} = await loadImg(f);
      $('slipImg').src = url;
      let raw = ''; try { raw = await scanSlip(im); } catch (x) {}
      const data = slipToJpeg(im); URL.revokeObjectURL(url); $('slipImg').src = data;
      $('slipPick').firstChild.textContent = 'เปลี่ยนรูปสลิป';
      if (raw.startsWith('000201')) { chk('bad', 'รูปนี้เป็น QR สำหรับจ่ายเงิน ไม่ใช่สลิป กรุณาเลือกรูปสลิปที่ได้หลังโอนสำเร็จ'); return; }
      const info = parseSlipQR(raw);
      slip = {data, qr:info ? raw : '', ref:info ? info.ref : '', bank:info ? info.bank : ''};
      if (info) chk('ok', `พบ QR ของสลิป ${bankName(info.bank)} · เลขอ้างอิงลงท้าย ${info.ref.slice(-6)}`);
      else chk('warn', 'อ่าน QR บนสลิปไม่ได้ ถ้าเป็นสลิปจริงส่งได้เลย พนักงานจะตรวจเอง (รูปเต็มใบและชัดจะช่วยได้)');
      $('slipSend').disabled = false;
    } catch (er) { chk('bad', 'เปิดรูปนี้ไม่ได้ ลองเลือกรูปอื่น'); }
  });
  $('slipSend').addEventListener('click', e => busy(e.currentTarget, async () => {
    if (!slip) return;
    try {
      const r = await call('uploadSlip', {id:o.id, ...slip}), ok = r.order.paid;
      S.myOrders = null;
      sheet(`${sheetHead(ok ? 'ชำระเงินเรียบร้อย' : 'ส่งสลิปแล้ว')}
        <p>${ok ? 'ระบบตรวจสลิปผ่านแล้ว' : 'พนักงานจะตรวจยอดเงิน แล้วอัปเดตสถานะในหน้าคำสั่งจอง'}</p><div class="big">${esc(o.id)}</div>
        <p class="c">แสดงเลขนี้เมื่อมารับสินค้า · พร้อมรับประมาณ ${hm(o.readyAt)} น.</p>
        <div class="acts"><button class="btn g" data-go="orders">ดูคำสั่งจอง</button></div>`);
      if (!$('v-orders').classList.contains('hide')) loadMyOrders(true);
    } catch (er) { $('payErr').textContent = er.message; }
  }));
}
/* ดูสลิป (ลูกค้าดูของตัวเอง พนักงานดูและตรวจ) */
async function openSlip(id, staff) {
  const o = (staff ? S.orders : S.myOrders || []).find(x => x.id === id); if (!o) return;
  const canCheck = staff && active(o) && !o.paid && o.slipState === 'wait';
  sheet(`${sheetHead('สลิป ' + esc(id))}
    <div id="slipLoad" class="sk" style="height:380px"></div>
    <dl class="slipmeta"><dt>ยอดที่ต้องได้รับ</dt><dd><b class="pr">${baht(o.total)}</b></dd>
      ${o.slipBank ? `<dt>ธนาคารผู้โอน</dt><dd>${esc(bankName(o.slipBank))}</dd>` : ''}
      ${o.slipRef ? `<dt>เลขอ้างอิง</dt><dd>${esc(o.slipRef)}</dd>` : '<dt>เลขอ้างอิง</dt><dd>อ่านจากสลิปไม่ได้</dd>'}
      ${o.slipAt ? `<dt>ส่งสลิปเมื่อ</dt><dd>${dt(o.slipAt)}</dd>` : ''}${o.slipMsg ? `<dt>หมายเหตุ</dt><dd>${esc(o.slipMsg)}</dd>` : ''}</dl>
    ${canCheck ? `<p class="notice">เปิดแอปธนาคารของร้าน ตรวจว่ามีเงินเข้า ${baht(o.total)} ตรงกับเวลาและชื่อผู้โอนในสลิป</p>
      <div class="acts"><button class="btn g" id="slipOk">ยอดถูกต้อง ยืนยันรับเงิน</button></div>
      <p class="note" style="margin-top:14px">ถ้าไม่ผ่าน เลือกเหตุผลที่จะแจ้งลูกค้า</p>
      <div class="chips" id="slipWhy">${['ยอดเงินไม่ตรง', 'ไม่พบเงินเข้าบัญชีร้าน', 'ไม่ใช่บัญชีของร้าน', 'รูปสลิปไม่ชัด'].map((r, i) => `<button class="chip-b ${i ? '' : 'on'}" data-r="${r}">${r}</button>`).join('')}</div>
      <div class="acts"><button class="btn danger" id="slipNo">สลิปไม่ผ่าน แจ้งลูกค้า</button></div>`
    : '<div class="acts"><button class="btn ghost" data-close>ปิด</button></div>'}`);
  try { const r = await call('viewSlip', {id}); const b = $('slipLoad'); if (b) b.outerHTML = `<img class="slipfull" src="${esc(r.data)}" alt="สลิปของคำสั่งจอง ${esc(id)}">`; }
  catch (e) { const b = $('slipLoad'); if (b) b.outerHTML = `<p class="ferr">${esc(e.message)}</p>`; }
  if (!$('slipOk')) return;
  $('slipWhy').addEventListener('click', e => { const b = e.target.closest('[data-r]'); if (b) $('slipWhy').querySelectorAll('.chip-b').forEach(x => x.classList.toggle('on', x === b)); });
  $('slipOk').addEventListener('click', () => { closeSheet(); orderAct(id, 'paid'); });
  $('slipNo').addEventListener('click', e => busy(e.currentTarget, async () => {
    const reason = $('slipWhy').querySelector('.on')?.dataset.r || 'สลิปไม่ถูกต้อง';
    try { const r = await call('updateOrder', {id, act:'slipReject', reason}); Object.assign(o, r.order); closeSheet(); renderOrders(); toast(`แจ้งลูกค้าว่าสลิป ${esc(id)} ไม่ผ่านแล้ว`); }
    catch (er) { toast(esc(er.message), {type:'err'}); }
  }));
}
// QR พร้อมเพย์ตามมาตรฐาน EMVCo
const f2 = (id, v) => id + String(v.length).padStart(2, '0') + v;
function crc16(s) { let c = 0xFFFF; for (let i = 0; i < s.length; i++) { c ^= s.charCodeAt(i) << 8; for (let j = 0; j < 8; j++) { c = (c & 0x8000) ? ((c << 1) ^ 0x1021) : (c << 1); c &= 0xFFFF; } } return c.toString(16).toUpperCase().padStart(4, '0'); }
function ppPayload(target, amount) {
  const t = String(target).replace(/\D/g, '');
  // 15 หลัก = e-Wallet ID (เช่น เลขที่อ้างอิงใต้ QR ของ K PLUS), 13 หลัก = เลขประจำตัว, 10 หลัก = เบอร์มือถือ
  const acc = t.length === 15 ? f2('03', t) : t.length === 13 ? f2('02', t) : f2('01', ('0000000000000' + '66' + t.replace(/^0/, '')).slice(-13));
  const p = '000201' + f2('01', amount ? '12' : '11') + f2('29', f2('00', 'A000000677010111') + acc) + f2('53', '764') + (amount ? f2('54', Number(amount).toFixed(2)) : '') + f2('58', 'TH') + '6304';
  return p + crc16(p);
}

/* ================= ลูกค้า: คำสั่งจองของฉัน ================= */
const STL = {preparing:['กำลังจัดเตรียม', 'p-y'], ready:['พร้อมรับ', 'p-g'], done:['รับสินค้าแล้ว', 'p-n'], noshow:['ไม่มารับ', 'p-r'], cancel:['ยกเลิก', 'p-n']};
const statusPill = o => `<span class="pill ${STL[o.status][1]}">${STL[o.status][0]}</span>`;
const payPill = o => o.status === 'cancel' ? '' : o.paid ? '<span class="pill p-g">ชำระแล้ว</span>'
  : o.slipState === 'wait' || (o.notified && !o.hasSlip) ? '<span class="pill p-y">ส่งสลิปแล้ว รอตรวจ</span>'
  : o.slipState === 'bad' ? '<span class="pill p-r">สลิปไม่ผ่าน</span>' : '<span class="pill p-r">ยังไม่ชำระ</span>';
const itemsHTML = o => `<ul>${o.items.map(i => `<li>${esc(i.name)} × ${i.qty} = ${baht(i.price * i.qty)}${i.cold ? ' <span class="pill p-g">แช่เย็น</span>' : ''}</li>`).join('')}</ul>`;
const skRows = n => '<div class="sk sk-row"></div>'.repeat(n);
async function loadMyOrders(quiet) {
  if (!S.myOrders && !quiet) $('myOrd').innerHTML = skRows(3);
  try { const r = await call('myOrders'); S.myOrders = r.orders; renderMyOrders(); }
  catch (e) { if (!S.myOrders) $('myOrd').innerHTML = `<div class="empty">${esc(e.message)}</div>`; else if (!quiet) toast(esc(e.message), {type:'err'}); }
}
function renderMyOrders() {
  const st = S.settings, l = S.myOrders || [];
  $('myOrd').innerHTML = l.length ? l.map(o => {
    let when = '';
    if (active(o)) {
      const m = over(o);
      when = m < 0 ? `พร้อมรับในอีกประมาณ ${-m} นาที (${hm(o.readyAt)} น.)` : `พร้อมรับแล้ว กรุณามารับก่อน ${hm(o.readyAt + st.noshow * 60000)} น.`;
      if (m >= st.late) when += ` · <span class="lateT">เลยเวลามา ${m} นาที ของแช่เย็นถูกเก็บเข้าตู้แล้ว</span>`;
    }
    const cls = active(o) ? (over(o) >= st.late ? 'late' : o.paid ? '' : 'wait') : 'closed';
    return `<article class="ord ${cls}">
      <div class="oh"><h3>${esc(o.id)}</h3>${statusPill(o)}${payPill(o)}<button class="copy" data-copy="${esc(o.id)}">คัดลอก</button></div>
      <div class="note">${dt(o.time)} · ${o.pay === 'now' ? 'โอนพร้อมเพย์' : 'ชำระทีหลัง'}</div>
      ${when ? `<p>${when}</p>` : ''}${o.wasLate ? '<p class="lateT">บันทึกว่ามารับช้า</p>' : ''}
      ${active(o) && o.slipState === 'bad' ? `<p class="lateT">สลิปไม่ผ่าน: ${esc(o.slipMsg)} กรุณาแนบสลิปใหม่</p>` : ''}
      ${itemsHTML(o)}<b>รวม ${baht(o.total)}</b>
      <div class="acts">${active(o) && !o.paid && !o.notified ? `<button class="btn g" data-pay="${esc(o.id)}">${o.slipState === 'bad' ? 'แนบสลิปใหม่' : 'จ่ายด้วย QR / แนบสลิป'}</button>` : ''}
      ${o.hasSlip ? `<button class="btn ghost" data-slip="${esc(o.id)}">ดูสลิปที่ส่ง</button>` : ''}
      ${o.status === 'preparing' && !o.paid && !o.notified ? holdBtn('ยกเลิกคำสั่งจอง', `data-hold="cancelMy" data-id="${esc(o.id)}"`) : ''}</div></article>`;
  }).join('') : '<div class="empty"><p>ยังไม่มีคำสั่งจอง</p><a class="btn g" href="#shop">เลือกซื้อสินค้า</a></div>';
}
$('myOrd').addEventListener('click', e => {
  const b = e.target.closest('[data-pay]'); if (b) showPay(S.myOrders.find(o => o.id === b.dataset.pay));
  const v = e.target.closest('[data-slip]'); if (v) openSlip(v.dataset.slip, false);
});
$('myRefresh').addEventListener('click', e => busy(e.currentTarget, () => loadMyOrders(true)));

/* ================= ลูกค้า: บัญชี ================= */
function renderAccount() {
  const u = S.me, c = credit(u);
  const col = c >= 80 ? 'var(--g)' : c >= 50 ? 'var(--y)' : 'var(--r)';
  $('acct').innerHTML = `<div class="acc">
    <div class="card"><h2>ข้อมูลส่วนตัว</h2><dl>
      <dt>ชื่อผู้ใช้</dt><dd>${esc(u.username)}</dd><dt>ชื่อ</dt><dd>${esc(u.name)}</dd><dt>เบอร์โทร</dt><dd>${esc(u.tel)}</dd>
      <dt>บัตรประชาชน</dt><dd>•••••••••${esc(u.idLast4)}</dd><dt>สมัครเมื่อ</dt><dd>${dt(u.created)}</dd></dl>
      <form id="unF" novalidate><div class="fi"><label for="unNew">เปลี่ยนชื่อผู้ใช้</label><input id="unNew" maxlength="15" autocapitalize="off" value="${esc(u.username)}"><p class="fm" id="unNew-m"></p></div>
      <button class="btn o" id="unBtn">บันทึกชื่อผู้ใช้</button></form></div>
    <div class="card"><h2>เครดิตการรับสินค้า</h2><div class="cnum">${c}<small> / 100</small></div>
      <div class="cbar"><i style="width:${c}%;background:${col}"></i></div>
      <p>มารับช้า ${u.late} ครั้ง · ไม่มารับ ${u.noshow} ครั้ง</p>
      <p>${mustPrepay(u) ? `<span class="lateT">บัญชีนี้ต้องโอนเงินก่อนทุกครั้ง</span> หากต้องการล้างประวัติ ติดต่อร้าน โทร ${esc(S.settings.tel)}` : 'บัญชีปกติ เลือกจองไว้ก่อนแล้วชำระทีหลังได้'}</p>
      <div class="acts"><button class="btn ghost" data-out>ออกจากระบบ</button></div></div></div>`;
  $('unNew').addEventListener('input', () => { const er = R.username($('unNew').value); setField('unNew', er ? 'bad' : '', er); });
  $('unF').addEventListener('submit', e => {
    e.preventDefault();
    const n = $('unNew').value.trim(), er = R.username(n);
    if (er) { setField('unNew', 'bad', er); return; }
    if (n === u.username) return;
    busy($('unBtn'), async () => {
      try { const r = await call('changeUsername', {username:n}); S.me = r.user; renderAccount(); toast('เปลี่ยนชื่อผู้ใช้แล้ว', {type:'ok'}); }
      catch (x) { setField('unNew', 'bad', x.message); }
    });
  });
}

/* ================= พนักงาน ================= */
const TITLES = {orders:'คำสั่งจอง', stock:'สต๊อกสินค้า', customers:'ลูกค้า', settings:'ตั้งค่า'};
function staffTab(tab) {
  S.tab = tab;
  document.querySelectorAll('#snav a').forEach(a => a.classList.toggle('on', a.dataset.t === tab));
  for (const t of Object.keys(TITLES)) $('p-' + t).classList.toggle('hide', t !== tab);
  $('sTitle').textContent = TITLES[tab]; $('staffName').textContent = 'พนักงาน: ' + (S.me?.name || '');
  updateNav();
  if (tab === 'orders') loadOrders();
  if (tab === 'stock') renderStock();
  if (tab === 'customers') loadCustomers();
  if (tab === 'settings') { fillSettings(); loadStaffList(); }
}
function stamp() { $('sUpdated').textContent = 'อัปเดต ' + hm(Date.now()) + ' น.'; }
const lowList = () => S.products.filter(p => p.stock != null && p.stock <= S.settings.low);
function updateNav() {
  const act = (S.orders || []).filter(active).length;
  $('nbOrders').textContent = act || ''; $('nbStock').textContent = lowList().length || '';
}
$('sRefresh').addEventListener('click', e => {
  const b = e.currentTarget; b.classList.add('spin');
  busy(b, async () => {
    try {
      if (S.tab === 'orders') await loadOrders(true);
      else if (S.tab === 'customers') await loadCustomers(true);
      else { await loadBoot(); if (S.tab === 'stock') renderStock(); else { fillSettings(); await loadStaffList(); } }
      toast('อัปเดตข้อมูลแล้ว');
    } catch (er) { toast(esc(er.message), {type:'err'}); }
  }).finally(() => b.classList.remove('spin'));
});

/* ----- คำสั่งจอง ----- */
async function loadOrders(quiet) {
  if (!S.orders && !quiet) { $('kpi').innerHTML = '<div class="sk" style="height:96px"></div>'.repeat(4); $('ordL').innerHTML = skRows(3); }
  try {
    const r = await call('orders'); S.orders = r.orders; S.custMap = new Map((r.customers || []).map(u => [u.id, u]));
    renderOrders(); stamp();
  } catch (e) { if (!S.orders) $('ordL').innerHTML = `<div class="empty">${esc(e.message)}</div>`; if (quiet) throw e; }
}
const OF = [
  ['active', 'กำลังดำเนินการ', o => active(o)],
  ['late', 'มารับช้า', o => active(o) && over(o) >= S.settings.late],
  ['unpaid', 'ยังไม่ชำระ', o => active(o) && !o.paid],
  ['done', 'รับแล้ว', o => o.status === 'done'],
  ['noshow', 'ไม่มารับ', o => o.status === 'noshow'],
  ['cancel', 'ยกเลิก', o => o.status === 'cancel'],
  ['all', 'ทั้งหมด', () => true]
];
function renderOrders() {
  const O = S.orders || [], act = O.filter(active), st = S.settings;
  const today = new Date().toDateString();
  const late = act.filter(o => over(o) >= st.late).length, unpaid = act.filter(o => !o.paid).length, notified = act.filter(o => o.notified && !o.paid).length;
  const sales = O.filter(o => o.paid && o.status !== 'cancel' && new Date(o.time).toDateString() === today).reduce((s, o) => s + o.total, 0);
  $('kpi').innerHTML = [
    [act.length, 'รอจัดเตรียม / รอรับ', ''], [notified, 'แจ้งโอน รอตรวจยอด', notified ? 'hl' : ''],
    [late, 'มารับช้า', late ? 'rd' : ''], [unpaid, 'ยังไม่ชำระ', ''], [baht(sales), 'ยอดชำระวันนี้', '']
  ].map(([v, l, c]) => `<div class="kpi ${c}"><span>${l}</span><b>${v}</b></div>`).join('');
  $('of').innerHTML = OF.map(([k, l, fn]) => `<button class="chip-b ${k === S.ofil ? 'on' : ''}" data-f="${k}">${l}<small>${O.filter(fn).length}</small></button>`).join('');
  const l = O.filter(OF.find(x => x[0] === S.ofil)[2]).slice(0, 150);
  $('ordL').innerHTML = l.length ? l.map(orderCard).join('') : '<div class="empty">ไม่มีรายการในหมวดนี้</div>';
  updateNav();
}
function orderCard(o) {
  const st = S.settings, u = S.custMap.get(o.uid), m = over(o), A = active(o), cold = o.items.filter(i => i.cold), id = esc(o.id);
  let al = '';
  if (A && !o.paid && o.slipState === 'wait') al += `<div class="alert y"><span>ลูกค้าส่งสลิปแล้ว${o.slipBank ? ' (' + esc(bankName(o.slipBank)) + ')' : ''}${o.slipMsg ? ' · ' + esc(o.slipMsg) : ''} ตรวจยอด ${baht(o.total)} ในแอปธนาคาร</span><button class="btn sm y" data-slip="${id}">ตรวจสลิป</button></div>`;
  else if (A && o.notified && !o.paid) al += '<div class="alert y">ลูกค้าแจ้งว่าโอนแล้ว ตรวจยอดในแอปธนาคารก่อนกดยืนยัน</div>';
  if (A && !o.paid && o.slipState === 'bad') al += `<div class="alert r">สลิปไม่ผ่าน: ${esc(o.slipMsg)} รอลูกค้าแนบใหม่</div>`;
  if (A && m >= st.noshow) al += `<div class="alert r"><span>เกิน ${st.noshow} นาทีแล้ว ลูกค้ายังไม่มารับ</span>${holdBtn('คืนของและบันทึกไม่มารับ', `data-hold="noshow" data-id="${id}"`, true)}</div>`;
  else if (A && m >= st.late && cold.length && !o.coldBack) al += `<div class="alert y"><span>มาช้า ${m} นาที นำของแช่เย็นกลับเข้าตู้: ${cold.map(i => esc(i.name) + ' ×' + i.qty).join(', ')}</span><button class="btn sm y" data-act="cold" data-id="${id}">นำเข้าตู้แล้ว</button></div>`;
  if (A && o.coldBack) al += '<div class="alert g">ของแช่เย็นอยู่ในตู้แล้ว หยิบออกมาให้เมื่อลูกค้ามาถึง</div>';
  const when = A ? (m < 0 ? `พร้อมรับในอีก ${-m} นาที (${hm(o.readyAt)} น.)` : `พร้อมรับตั้งแต่ ${hm(o.readyAt)} น. · ผ่านมา ${m} นาที`) : '';
  const btn = [];
  if (A && !o.paid) btn.push(`<button class="btn o" data-act="paid" data-id="${id}">ยืนยันได้รับเงินโอน</button>`);
  if (o.status === 'preparing') btn.push(`<button class="btn ghost" data-act="ready" data-id="${id}">จัดเตรียมเสร็จ</button>`);
  if (A) btn.push(`<button class="btn g" data-act="done" data-id="${id}">${o.paid ? 'ลูกค้ารับสินค้าแล้ว' : 'รับเงินสดและส่งสินค้าแล้ว'}</button>`);
  if (A) btn.push(holdBtn('ยกเลิก', `data-hold="cancel" data-id="${id}"`));
  return `<article class="ord ${A ? (m >= st.late ? 'late' : o.paid ? '' : 'wait') : 'closed'}" data-oid="${id}">
    <div class="oh"><h3>${id}</h3>${statusPill(o)}${payPill(o)}<button class="copy" data-copy="${id}">คัดลอก</button></div>
    <div><b>${esc(o.username || '')}</b> · ${esc(o.name)} · <a href="tel:${esc(o.tel)}">${esc(o.tel)}</a> ${mustPrepay(u) ? '<span class="pill p-r">มีประวัติ</span>' : ''}</div>
    <div class="note">สั่งเมื่อ ${dt(o.time)} · ${o.pay === 'now' ? 'เลือกโอนพร้อมเพย์' : 'เลือกชำระทีหลัง'}${when ? ' · ' + when : ''}${o.hasSlip && o.slipState !== 'wait' ? ` · <button class="link" data-slip="${id}">ดูสลิป</button>` : ''}</div>
    ${o.wasLate ? '<p class="lateT">บันทึกว่ามารับช้า</p>' : ''}
    ${al}${itemsHTML(o)}<b>รวม ${baht(o.total)}</b>
    ${btn.length ? `<div class="acts">${btn.join('')}</div>` : ''}</article>`;
}
$('of').addEventListener('click', e => { const b = e.target.closest('[data-f]'); if (b) { S.ofil = b.dataset.f; renderOrders(); } });
/* 9. Optimistic UI: เปลี่ยนสถานะบนหน้าจอทันที แล้วค่อยบันทึก ถ้าไม่สำเร็จจะย้อนกลับ */
async function orderAct(id, act, btn) {
  const o = S.orders.find(x => x.id === id); if (!o) return;
  const before = JSON.parse(JSON.stringify(o));
  const optimistic = {paid:{paid:true, slipState:o.slipState === 'wait' ? 'ok' : o.slipState}, unpaid:{paid:false}, ready:{status:'ready'}, cold:{coldBack:true}}[act];
  if (optimistic) { Object.assign(o, optimistic); renderOrders(); }
  try {
    const r = await (optimistic ? call('updateOrder', {id, act}) : busy(btn, () => call('updateOrder', {id, act})));
    Object.assign(o, r.order); if (r.user) S.custMap.set(r.user.id, r.user);
    renderOrders();
    if (act === 'paid') toast(`ยืนยันรับเงิน ${esc(id)} แล้ว`, {undo:() => orderAct(id, 'unpaid')});
    if (act === 'done') toast(r.order.wasLate ? `${esc(id)} ส่งสินค้าแล้ว (บันทึกว่ามารับช้า)` : `${esc(id)} ส่งสินค้าแล้ว`, {type:'ok'});
    if (act === 'noshow') { toast(`คืนสินค้าของ ${esc(id)} และบันทึกประวัติแล้ว`); await loadBoot(); }
    if (act === 'cancel') { toast(`ยกเลิก ${esc(id)} แล้ว`); await loadBoot(); }
  } catch (e) {
    Object.assign(o, before); renderOrders();
    toast(`ทำรายการไม่สำเร็จ: ${esc(e.message)}`, {type:'err'});
  }
}
$('ordL').addEventListener('click', e => {
  const b = e.target.closest('[data-act]'); if (b) orderAct(b.dataset.id, b.dataset.act, b);
  const v = e.target.closest('[data-slip]'); if (v) openSlip(v.dataset.slip, true);
});

/* ----- สต๊อกสินค้า ----- */
const SPAGE = 50;
function stockList() {
  const q = S.sq.trim().toLowerCase(), f = S.sf, low = S.settings.low;
  return S.products.filter(p => (!S.sc || p.cat === S.sc)
    && (f === 'all' || (f === 'low' && p.stock != null && p.stock <= low) || (f === 'untracked' && p.stock == null)
      || (f === 'price' && (p.price == null || p.priceMax != null)) || (f === 'cold' && p.cold) || (f === 'offline' && !p.online))
    && (!q || (p.id + ' ' + p.name + ' ' + p.brand + ' ' + p.size).toLowerCase().includes(q)));
}
function stockRow(p) {
  const low = p.stock != null && p.stock <= S.settings.low, id = esc(p.id);
  const tags = [p.cold && '<span class="pill p-g">แช่เย็น</span>', !p.online && '<span class="pill p-n">ไม่ขายออนไลน์</span>',
    (p.price == null || p.priceMax != null) && '<span class="pill p-y">ต้องแก้ราคา</span>'].filter(Boolean).join(' ');
  return `<tr class="${p.stock === 0 ? 'out' : low ? 'low' : ''}" data-pid="${id}"><td>${id}</td>
    <td class="tdn"><div class="cl">${thumb(p)}<div>${esc(p.name)}<small>${esc([p.brand, p.size].filter(Boolean).join(' · '))}</small>${tags}</div></div></td><td>${esc(p.cat)}</td>
    <td class="num">${p.price == null ? '–' : p.priceMax != null ? esc(p.priceText || baht(p.price)) : baht(p.price)}</td>
    <td class="num"><div class="stk"><button type="button" data-sm="${id}" aria-label="ลดสต๊อก">−</button><input data-sv="${id}" type="number" min="0" value="${p.stock ?? ''}" placeholder="ไม่นับ" aria-label="คงเหลือ ${esc(p.name)}"><button type="button" data-sp="${id}" aria-label="เพิ่มสต๊อก">+</button></div></td>
    <td><div class="rowact"><button class="btn sm ghost" data-edit="${id}">แก้ไข</button>${holdBtn('ลบ', `data-hold="delProd" data-id="${id}"`, true)}</div></td></tr>`;
}
function renderStock() {
  const cs = cats();
  $('catList').innerHTML = cs.map(c => `<option value="${esc(c)}">`).join('');
  if ($('sc').options.length !== cs.length + 1) $('sc').innerHTML = '<option value="">ทุกหมวด</option>' + cs.map(c => `<option>${esc(c)}</option>`).join('');
  $('sc').value = S.sc;
  const l = stockList(), pages = Math.max(1, Math.ceil(l.length / SPAGE));
  S.page = Math.min(S.page, pages - 1);
  $('stockB').innerHTML = l.slice(S.page * SPAGE, (S.page + 1) * SPAGE).map(stockRow).join('') || '<tr><td colspan="6">ไม่พบสินค้า</td></tr>';
  $('pager').innerHTML = `<button class="btn sm ghost" data-pg="-1" ${S.page ? '' : 'disabled'}>ก่อนหน้า</button><span class="note">หน้า ${S.page + 1} / ${pages} · ${num(l.length)} รายการ</span><button class="btn sm ghost" data-pg="1" ${S.page < pages - 1 ? '' : 'disabled'}>ถัดไป</button>`;
  updateNav();
}
$('sq').addEventListener('input', e => { S.sq = e.target.value; S.page = 0; renderStock(); });
$('sf').addEventListener('change', e => { S.sf = e.target.value; S.page = 0; renderStock(); });
$('sc').addEventListener('change', e => { S.sc = e.target.value; S.page = 0; renderStock(); });
$('pager').addEventListener('click', e => { const b = e.target.closest('[data-pg]'); if (b) { S.page += +b.dataset.pg; renderStock(); $('p-stock').scrollIntoView({block:'start'}); } });
function patchRow(p) { const tr = $('stockB').querySelector(`[data-pid="${CSS.escape(p.id)}"]`); if (tr) { const f = document.activeElement?.dataset?.sv === p.id; tr.outerHTML = stockRow(p); if (f) $('stockB').querySelector(`[data-sv="${CSS.escape(p.id)}"]`)?.focus(); } updateNav(); }
/* 9. Optimistic UI + รวมการกดหลายครั้งเป็นการบันทึกครั้งเดียว */
const stockTimers = {};
function changeStock(id, v) {
  const p = S.byId.get(id); if (!p) return;
  if (!('_saved' in p)) p._saved = p.stock;
  p.stock = v; patchRow(p);
  clearTimeout(stockTimers[id]);
  stockTimers[id] = setTimeout(async () => {
    try { const r = await call('setStock', {id, stock:p.stock}); p.stock = r.product.stock; delete p._saved; patchRow(p); }
    catch (e) { p.stock = p._saved; delete p._saved; patchRow(p); toast(`บันทึกสต๊อก ${esc(p.name)} ไม่สำเร็จ: ${esc(e.message)}`, {type:'err'}); }
  }, 600);
}
$('stockB').addEventListener('click', e => {
  const b = e.target.closest('button'); if (!b) return;
  if (b.dataset.sm || b.dataset.sp) {
    const p = S.byId.get(b.dataset.sm || b.dataset.sp), cur = p.stock ?? 0;
    changeStock(p.id, Math.max(0, cur + (b.dataset.sp ? 1 : -1)));
    $('stockB').querySelector(`[data-${b.dataset.sp ? 'sp' : 'sm'}="${CSS.escape(p.id)}"]`)?.focus();
  }
  if (b.dataset.edit) editProduct(b.dataset.edit);
});
$('stockB').addEventListener('change', e => {
  const id = e.target.dataset.sv; if (!id) return;
  const v = e.target.value.trim(); changeStock(id, v === '' ? null : Math.max(0, parseInt(v) || 0));
});
function productForm(p, pre) {
  const blocked = c => BLOCKED.includes(c);
  return `<form id="${pre}F" class="fgrid" novalidate>
    <div class="fi full"><label for="${pre}Name">ชื่อสินค้า</label><input id="${pre}Name" value="${esc(p.name || '')}" required></div>
    <div class="fi"><label for="${pre}Cat">หมวดหมู่</label><input id="${pre}Cat" list="catList" value="${esc(p.cat || '')}" required></div>
    <div class="fi"><label for="${pre}Brand">ยี่ห้อ</label><input id="${pre}Brand" value="${esc(p.brand || '')}"></div>
    <div class="fi"><label for="${pre}Size">ขนาด</label><input id="${pre}Size" value="${esc(p.size || '')}"></div>
    <div class="fi"><label for="${pre}Price">ราคา (บาท)</label><input id="${pre}Price" type="number" min="0" step="0.25" value="${p.priceMax != null ? '' : p.price ?? ''}">
      ${p.priceMax != null || (p.price == null && p.priceText) ? `<p class="fm">ราคาเดิมในชีต: ${esc(p.priceText || '')} ใส่ราคาเดียว หรือแยกเป็นหลายรายการ</p>` : ''}</div>
    <div class="fi"><label for="${pre}Stock">คงเหลือ (เว้นว่าง = ไม่นับ)</label><input id="${pre}Stock" type="number" min="0" value="${p.stock ?? ''}"></div>
    ${imgField(pre, p)}
    <label class="tg"><input type="checkbox" role="switch" id="${pre}Cold" ${p.cold ? 'checked' : ''}><span class="tg-t" aria-hidden="true"></span><span>ของแช่เย็น</span></label>
    <label class="tg"><input type="checkbox" role="switch" id="${pre}Online" ${p.online ? 'checked' : ''} ${blocked(p.cat) ? 'disabled' : ''}><span class="tg-t" aria-hidden="true"></span><span>ขายออนไลน์</span></label>
    ${blocked(p.cat) ? '<p class="fm full">เครื่องดื่มแอลกอฮอล์ห้ามขายผ่านช่องทางออนไลน์ตามกฎหมาย จึงแสดงเฉพาะในหลังบ้าน</p>' : ''}
    <p class="ferr full" id="${pre}Err" role="alert"></p>
    <button class="btn g" id="${pre}Btn">บันทึก</button></form>`;
}
function readProduct(pre, id) {
  return {id, name:$(pre + 'Name').value.trim(), cat:$(pre + 'Cat').value.trim(), brand:$(pre + 'Brand').value.trim(), size:$(pre + 'Size').value.trim(),
    price:$(pre + 'Price').value.trim(), stock:$(pre + 'Stock').value.trim(), cold:$(pre + 'Cold').checked, online:$(pre + 'Online').checked};
}
/* บันทึกสินค้า แล้วอัปโหลดรูป (ถ้าเลือกรูปใหม่) */
async function saveProductFlow(pre, id) {
  const x = readProduct(pre, id), st = imgState[pre];
  if (!st.data) {
    if (st.url && !/^https:\/\//.test(st.url)) throw new Error('ลิงก์รูปต้องขึ้นต้นด้วย https://');
    x.img = st.url;
  }
  let p = (await call('saveProduct', {product:x})).product;
  if (st.data) {
    try { p = (await call('uploadImage', {id:p.id, data:st.data})).product; }
    catch (e) { toast(`บันทึกสินค้าแล้ว แต่อัปโหลดรูปไม่สำเร็จ: ${esc(e.message)}`, {type:'err', ms:6000}); }
  }
  return p;
}
function editProduct(id) {
  const p = S.byId.get(id);
  sheet(`${sheetHead('แก้ไขสินค้า ' + esc(p.id))}${productForm(p, 'e')}`);
  bindImgField('e', p);
  $('eCat').addEventListener('input', () => { const b = BLOCKED.includes($('eCat').value.trim()); $('eOnline').disabled = b; if (b) $('eOnline').checked = false; });
  $('eF').addEventListener('submit', ev => {
    ev.preventDefault();
    const x = readProduct('e', id);
    if (!x.name || !x.cat) { $('eErr').textContent = 'กรุณากรอกชื่อสินค้าและหมวดหมู่'; return; }
    busy($('eBtn'), async () => {
      try { const np = await saveProductFlow('e', id); Object.assign(p, np); closeSheet(); renderStock(); toast('บันทึกสินค้าแล้ว', {type:'ok'}); }
      catch (er) { $('eErr').textContent = er.message; }
    });
  });
}
$('aCat').addEventListener('input', () => { const b = BLOCKED.includes($('aCat').value.trim()); $('aOnline').disabled = b; if (b) $('aOnline').checked = false; });
$('addF').addEventListener('submit', e => {
  e.preventDefault(); $('aErr').textContent = '';
  const x = readProduct('a');
  if (!x.name || !x.cat || x.price === '') { $('aErr').textContent = 'กรุณากรอกชื่อ หมวดหมู่ และราคา'; return; }
  busy($('aBtn'), async () => {
    try {
      const np = await saveProductFlow('a');
      S.products.push(np); S.byId.set(np.id, np);
      $('addF').reset(); $('aOnline').checked = true; $('aOnline').disabled = false; bindImgField('a', {});
      S.sq = np.id; $('sq').value = np.id; S.page = 0; renderStock();
      toast(`เพิ่ม ${esc(np.name)} (${esc(np.id)}) แล้ว`, {type:'ok'});
    } catch (er) { $('aErr').textContent = er.message; }
  });
});

/* ----- ลูกค้า ----- */
async function loadCustomers(quiet) {
  if (!S.customers && !quiet) $('custB').innerHTML = '<tr><td colspan="8"><div class="sk" style="height:120px"></div></td></tr>';
  try { const r = await call('customers'); S.customers = r.customers; renderCustomers(); stamp(); }
  catch (e) { if (!S.customers) $('custB').innerHTML = `<tr><td colspan="8">${esc(e.message)}</td></tr>`; if (quiet) throw e; }
}
function renderCustomers() {
  const q = S.cq.trim().toLowerCase();
  const l = (S.customers || []).filter(u => !q || (u.username + ' ' + u.name + ' ' + u.tel).toLowerCase().includes(q));
  $('custB').innerHTML = l.map(u => `<tr><td><b>${esc(u.username)}</b></td><td>${esc(u.name)}</td><td><a href="tel:${esc(u.tel)}">${esc(u.tel)}</a></td><td>•••${esc(u.idLast4)}</td>
    <td class="num">${credit(u)}</td><td>ช้า ${u.late} · ไม่มา ${u.noshow}</td>
    <td>${mustPrepay(u) ? '<span class="pill p-r">ต้องโอนก่อน</span>' : '<span class="pill p-g">ปกติ</span>'}</td>
    <td>${mustPrepay(u) ? holdBtn('ล้างประวัติ', `data-hold="clrHist" data-id="${esc(u.id)}"`, true) : ''}</td></tr>`).join('') || '<tr><td colspan="8">ไม่พบลูกค้า</td></tr>';
}
$('cq').addEventListener('input', e => { S.cq = e.target.value; renderCustomers(); });

/* ----- ตั้งค่า ----- */
const SF = [['setName', 'name'], ['setTel', 'tel'], ['setOpen', 'open'], ['setClose', 'close'], ['setAddr', 'addr'], ['setPP', 'pp'], ['setPrep', 'prep'], ['setLate', 'late'], ['setNoshow', 'noshow'], ['setLow', 'low']];
function fillSettings() { const st = S.settings; SF.forEach(([i, k]) => { $(i).value = st[k] ?? ''; }); $('setAccept').checked = !!st.acceptOrders; }
const readSettings = () => { const o = {acceptOrders:$('setAccept').checked}; SF.forEach(([i, k]) => { o[k] = $(i).value.trim(); }); return o; };
$('setPP').addEventListener('input', () => {
  const v = $('setPP').value, ok = [10, 13, 15].includes(v.length);
  const kind = {10:'เบอร์มือถือ', 13:'เลขประจำตัว 13 หลัก', 15:'เลข e-Wallet'}[v.length];
  setField('setPP', !v ? '' : ok ? 'ok' : 'bad', !v ? '' : ok ? `${kind} · ลูกค้าจะเห็น QR พร้อมยอดเงินของเลขนี้` : 'ต้องเป็น 10, 13 หรือ 15 หลัก');
});
$('setF').addEventListener('submit', e => {
  e.preventDefault(); $('setErr').textContent = '';
  busy($('setBtn'), async () => {
    try { const r = await call('saveSettings', {settings:readSettings()}); S.settings = r.settings; fillSettings(); chrome('staff'); toast('บันทึกข้อมูลร้านแล้ว', {type:'ok'}); }
    catch (er) { $('setErr').textContent = er.message; }
  });
});
/* 2. Toggle: เปิด/ปิดรับคำสั่งจอง บันทึกทันที (ย้อนกลับถ้าไม่สำเร็จ) */
$('setAccept').addEventListener('change', async e => {
  const want = e.target.checked, st = {...S.settings, acceptOrders:want};
  try { const r = await call('saveSettings', {settings:st}); S.settings = r.settings; chrome('staff'); toast(want ? 'เปิดรับคำสั่งจองออนไลน์แล้ว' : 'ปิดรับคำสั่งจองออนไลน์ชั่วคราวแล้ว', {type:'ok'}); }
  catch (er) { e.target.checked = !want; toast(`เปลี่ยนไม่สำเร็จ: ${esc(er.message)}`, {type:'err'}); }
});
async function loadStaffList() {
  try { const r = await call('staffList'); S.staffList = r.staff; renderStaffList(); } catch (e) { $('staffL').innerHTML = `<p class="ferr">${esc(e.message)}</p>`; }
}
function renderStaffList() {
  $('staffL').innerHTML = (S.staffList || []).map(s => `<div class="srow"><span><b>${esc(s.name)}</b> · ${esc(s.user)}</span>
    ${s.user === S.me.user ? '<span class="pill p-g">บัญชีของคุณ</span>' : holdBtn('ลบ', `data-hold="rmStaff" data-id="${esc(s.user)}"`, true)}</div>`).join('');
}
for (const id of ['nPass', 'myPass']) $(id).addEventListener('input', () => {
  const s = meter(id), v = $(id).value;
  setField(id, !v ? '' : v.length < 8 ? 'bad' : 'ok', !v ? '' : v.length < 8 ? 'อย่างน้อย 8 ตัว' : 'ความปลอดภัย: ' + PWL[s]);
});
$('stfF').addEventListener('submit', e => {
  e.preventDefault(); $('stfErr').textContent = '';
  busy($('stfBtn'), async () => {
    try {
      const r = await call('addStaff', {user:$('nUser').value.trim(), name:$('nName').value.trim(), password:$('nPass').value});
      S.staffList = r.staff; renderStaffList(); $('stfF').reset(); setField('nPass', '', ''); $('nPass-meter').dataset.s = 0; toast('เพิ่มพนักงานแล้ว', {type:'ok'});
    } catch (er) { $('stfErr').textContent = er.message; }
  });
});
$('pwF').addEventListener('submit', e => {
  e.preventDefault(); $('pwErr').textContent = '';
  busy($('pwBtn'), async () => {
    try { await call('changePassword', {password:$('myPass').value}); $('pwF').reset(); setField('myPass', '', ''); $('myPass-meter').dataset.s = 0; toast('เปลี่ยนรหัสผ่านแล้ว', {type:'ok'}); }
    catch (er) { $('pwErr').textContent = er.message; }
  });
});

/* ================= การกดค้างยืนยัน ================= */
document.addEventListener('hold', async e => {
  const b = e.target.closest('.hold'), id = b.dataset.id;
  try {
    switch (b.dataset.hold) {
      case 'cancelMy': await call('cancelMyOrder', {id}); toast(`ยกเลิก ${esc(id)} แล้ว`); await loadMyOrders(true); loadBoot().catch(() => {}); break;
      case 'noshow': await orderAct(id, 'noshow', b); break;
      case 'cancel': await orderAct(id, 'cancel', b); break;
      case 'delProd': {
        const p = S.byId.get(id); await call('deleteProduct', {id});
        S.products = S.products.filter(x => x.id !== id); S.byId.delete(id); renderStock(); toast(`ลบ ${esc(p?.name || id)} แล้ว`); break;
      }
      case 'clrHist': { const r = await call('clearHistory', {uid:id}); const i = S.customers.findIndex(u => u.id === id); if (i >= 0) S.customers[i] = r.user; renderCustomers(); toast('ล้างประวัติลูกค้าแล้ว', {type:'ok'}); break; }
      case 'rmStaff': { const r = await call('removeStaff', {user:id}); S.staffList = r.staff; renderStaffList(); toast('ลบบัญชีพนักงานแล้ว'); break; }
      case 'resetDemo': await call('resetDemo'); setAuth(null); await loadBoot(); go('login'); toast('ล้างข้อมูลทดลองแล้ว'); break;
    }
  } catch (er) { toast(esc(er.message), {type:'err'}); }
});

/* ================= อัปเดตอัตโนมัติ ================= */
function autoRefresh() {
  if (document.visibilityState !== 'visible' || sheetOpen() || !S.auth || !S.me) return;
  if (S.role === 'staff' && S.tab === 'orders' && !$('v-staff').classList.contains('hide')) loadOrders(true).catch(() => {});
  else if (S.role === 'customer' && !$('v-orders').classList.contains('hide')) loadMyOrders(true);
  if (S.settings) chrome(lastView.startsWith('staff') ? 'staff' : lastView);
}
setInterval(autoRefresh, 30000);
// โหมดทดลอง: เปิดสองแท็บ (ลูกค้า/พนักงาน) ในเครื่องเดียวกัน ข้อมูลจะซิงก์กัน
addEventListener('storage', e => { if (e.key === API.dbKey) autoRefresh(); });

// ช่องรูปในฟอร์มเพิ่มสินค้า
$('aImgWrap').innerHTML = imgField('a', {});
bindImgField('a', {});

boot();
}
