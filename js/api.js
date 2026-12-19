/* =========================================================
   ชั้นข้อมูล (API)
   - โหมดจริง: ส่งคำสั่งไปที่ Google Apps Script (ข้อมูลอยู่ใน Google Sheets)
   - โหมดทดลอง: จำลองเซิร์ฟเวอร์ในเบราว์เซอร์ (localStorage) ด้วยกติกาเดียวกัน
   หน้าเว็บเรียกใช้ผ่าน API.call('ชื่อคำสั่ง', ข้อมูล, token) เหมือนกันทั้งสองโหมด
   ========================================================= */
window.API = (() => {
'use strict';
const C = window.KK_CONFIG || {};
const REMOTE = /^https:\/\//.test(C.API_URL || '');
const BLOCKED = C.BLOCKED_CATS || [];

class ApiError extends Error { constructor(msg, code) { super(msg); this.code = code || 'err'; } }
const E = (msg, code) => new ApiError(msg, code);

/* ---------- กติกาที่ใช้ร่วมกัน (หน้าเว็บใช้ตรวจแบบทันที เซิร์ฟเวอร์ใช้ตรวจซ้ำ) ---------- */
const rules = {
  username(n) {
    n = String(n || '').trim();
    if (!/^[a-z0-9_\u0E00-\u0E7F]{3,15}$/i.test(n)) return 'ยาว 3–15 ตัว ใช้ไทย อังกฤษ ตัวเลข หรือ _ เท่านั้น ห้ามเว้นวรรค';
    if (/^0\d{9}$/.test(n)) return 'ห้ามใช้เบอร์โทรเป็นชื่อผู้ใช้';
    return '';
  },
  tel(t) { return /^0[689]\d{8}$/.test(t) ? '' : 'เบอร์มือถือ 10 หลัก ขึ้นต้นด้วย 06, 08 หรือ 09'; },
  idcard(s) {
    if (!/^\d{13}$/.test(s)) return 'ต้องเป็นตัวเลข 13 หลัก';
    let sum = 0; for (let i = 0; i < 12; i++) sum += +s[i] * (13 - i);
    return (11 - sum % 11) % 10 === +s[12] ? '' : 'เลขบัตรไม่ถูกต้อง ตรวจสอบอีกครั้ง';
  },
  pwScore(p) {
    p = String(p || ''); if (!p) return 0;
    let s = 0;
    if (p.length >= 6) s++;
    if (p.length >= 10) s++;
    if (/\d/.test(p) && /[a-zA-Z\u0E00-\u0E7F]/.test(p)) s++;
    if (/[A-Z]/.test(p) && /[a-z]/.test(p) || /[^A-Za-z0-9\u0E00-\u0E7F]/.test(p)) s++;
    if (/^(\d)\1+$|^(0123|1234|2345|3456|4567|5678|6789)/.test(p)) s = Math.min(s, 1);
    return Math.max(1, Math.min(4, s));
  },
  orderable: p => !!p && p.online && p.price != null && p.priceMax == null && (p.stock == null || p.stock > 0)
};

/* ---------- โหมดจริง: Google Apps Script ---------- */
async function remote(action, data, token) {
  let r;
  try {
    r = await fetch(C.API_URL, {method:'POST', headers:{'Content-Type':'text/plain;charset=utf-8'}, body:JSON.stringify({action, data, token})});
  } catch (e) { throw E('เชื่อมต่ออินเทอร์เน็ตไม่ได้ ลองใหม่อีกครั้ง', 'net'); }
  if (!r.ok) throw E('เซิร์ฟเวอร์ไม่ตอบสนอง (' + r.status + ')', 'net');
  let j; try { j = await r.json(); } catch (e) { throw E('ข้อมูลจากเซิร์ฟเวอร์ไม่ถูกต้อง ตรวจการตั้งค่า Apps Script', 'net'); }
  if (!j.ok) throw E(j.error || 'เกิดข้อผิดพลาด', j.code);
  return j.data;
}

/* ---------- โหมดทดลอง: เซิร์ฟเวอร์จำลองในเบราว์เซอร์ ---------- */
const DBKEY = 'kk3-db';
// รหัสผ่านเก็บเป็นค่า SHA-256 เท่านั้น (ไม่มีรหัสผ่านจริงอยู่ในโค้ด)
const STAFF_HASH = '868f9dd65a87e968ff41c5b9757147f44b45e30c1eb877d6d1de71a9f3588353';
const DEMO_HASH = 'ff5d9904f160b8aeaf814f218c1041a1686b0984d84b457c9545f571b47feb5d';
const DEFAULT_SETTINGS = {name:'ร้านสะดวกซื้อ', open:'08:00', close:'20:00',
  addr:'C8RH+9VM ตำบลเมืองคง อำเภอคง นครราชสีมา 30260', tel:'0641088235',
  pp:'004999166733302', prep:5, late:15, noshow:60, low:5, acceptOrders:true};   // pp = เลข e-Wallet ใต้ QR รับเงิน K PLUS ของร้าน

function seed() {
  const F = window.DEMO_FIELDS || [], cats = window.DEMO_CATS || [];
  const products = (window.DEMO_PRODUCTS || []).map(r => {
    const o = {}; F.forEach((f, i) => { o[f] = r[i]; });
    o.cat = cats[o.cat] || 'อื่นๆ'; o.cold = !!o.cold; o.online = !!o.online && !BLOCKED.includes(o.cat);
    return o;
  });
  return {v:1, settings:{...DEFAULT_SETTINGS}, products, orders:[], slips:{}, sessions:{}, seq:1,
    customers:[{id:'U0', username:'demo', name:'ลูกค้าตัวอย่าง', tel:'0800000000', idHash:'sample', idLast4:'0000', pass:DEMO_HASH, late:0, noshow:0, created:Date.now()}],
    staff:['singto','top','naja'].map(u => ({user:u, name:u, pass:STAFF_HASH}))};
}
let db = null;
function load() {
  try { db = JSON.parse(localStorage.getItem(DBKEY)); } catch (e) { db = null; }
  if (!db || db.v !== 1) { db = seed(); save(); }
  if (!db.slips) db.slips = {};
  if (!db.m1) { db.m1 = 1; if (!db.settings.pp) db.settings.pp = DEFAULT_SETTINGS.pp; save(); }   // ข้อมูลทดลองชุดเก่าที่ยังไม่มีเลขพร้อมเพย์
  if (db.settings.name === 'ร้าน' + 'ครูเขียด') { db.settings.name = DEFAULT_SETTINGS.name; save(); }   // ข้อมูลทดลองชุดเก่า
}
function save() { try { localStorage.setItem(DBKEY, JSON.stringify(db)); return true; } catch (e) { return false; } }

async function sha(s) {
  try {
    const b = await crypto.subtle.digest('SHA-256', new TextEncoder().encode('kk|' + s));
    return [...new Uint8Array(b)].map(x => x.toString(16).padStart(2, '0')).join('');
  } catch (e) { let h = 0; for (const c of String(s)) h = (h * 31 + c.charCodeAt(0)) | 0; return 'x' + h; }
}
function token() {
  try { return [...crypto.getRandomValues(new Uint8Array(16))].map(b => b.toString(16).padStart(2, '0')).join(''); }
  catch (e) { return Math.random().toString(36).slice(2) + Date.now().toString(36); }
}
const toMin = t => { const [h, m] = String(t).split(':').map(Number); return h * 60 + (m || 0); };
const isOpen = st => { const d = new Date(), m = d.getHours() * 60 + d.getMinutes(); return m >= toMin(st.open) && m < toMin(st.close); };
const active = o => o.status === 'preparing' || o.status === 'ready';
const mustPrepay = u => !!u && (u.late + u.noshow) > 0;
const user = id => db.customers.find(u => u.id === id);
const prod = id => db.products.find(p => p.id === id);
const order = id => db.orders.find(o => o.id === id);
const key = s => String(s || '').trim().toLowerCase();
const pubUser = u => ({id:u.id, username:u.username, name:u.name, tel:u.tel, idLast4:u.idLast4, late:u.late, noshow:u.noshow, created:u.created});
function sess(tk, role) {
  const s = tk && db.sessions[tk];
  if (!s) throw E('กรุณาเข้าสู่ระบบอีกครั้ง', 'auth');
  if (role && s.role !== role) throw E('ไม่มีสิทธิ์ใช้งานส่วนนี้', 'auth');
  if (s.role === 'customer' && !user(s.id)) throw E('ไม่พบบัญชีนี้', 'auth');
  if (s.role === 'staff' && !db.staff.some(x => x.user === s.id)) throw E('ไม่พบบัญชีนี้', 'auth');
  return s;
}
function restock(o) { o.items.forEach(i => { const p = prod(i.id); if (p && p.stock != null) p.stock += i.qty; }); }
const unameTaken = (n, except) => db.customers.some(u => u.id !== except && key(u.username) === key(n));

const H = {
  bootstrap(d, tk) {
    const s = tk && db.sessions[tk];
    const staff = s && s.role === 'staff';
    return {mode:'demo', settings:db.settings, products: staff ? db.products : db.products.filter(p => p.online), now:Date.now()};
  },
  checkUsername(d) { const er = rules.username(d.username); return {error: er || (unameTaken(d.username) ? 'ชื่อนี้มีคนใช้แล้ว ลองชื่ออื่น' : '')}; },
  async register(d) {
    const name = String(d.name || '').trim(), username = String(d.username || '').trim(), tel = String(d.tel || ''), idc = String(d.idcard || '');
    if (name.length < 2) throw E('กรุณากรอกชื่อ-นามสกุล');
    let er = rules.username(username) || rules.tel(tel) || rules.idcard(idc); if (er) throw E(er);
    if (String(d.password || '').length < 6) throw E('รหัสผ่านต้องมีอย่างน้อย 6 ตัว');
    if (unameTaken(username)) throw E('ชื่อผู้ใช้นี้มีคนใช้แล้ว');
    if (db.customers.some(u => u.tel === tel)) throw E('เบอร์นี้สมัครสมาชิกแล้ว');
    const idHash = await sha('id|' + idc);
    if (db.customers.some(u => u.idHash === idHash)) throw E('เลขบัตรประชาชนนี้สมัครสมาชิกแล้ว');
    let uid; do { uid = 'U' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6); } while (user(uid));
    const u = {id:uid, username, name, tel, idHash, idLast4:idc.slice(-4), pass:await sha(d.password), late:0, noshow:0, created:Date.now()};
    db.customers.push(u);
    const t = token(); db.sessions[t] = {role:'customer', id:u.id};
    return {token:t, role:'customer', user:pubUser(u)};
  },
  async login(d) {
    const v = String(d.login || '').trim(), tel = v.replace(/[\s-]/g, '');
    const u = db.customers.find(x => key(x.username) === key(v)) || (/^0\d{9}$/.test(tel) ? db.customers.find(x => x.tel === tel) : null);
    if (!u || u.pass !== await sha(d.password)) throw E('ชื่อผู้ใช้ เบอร์โทร หรือรหัสผ่านไม่ถูกต้อง');
    const t = token(); db.sessions[t] = {role:'customer', id:u.id};
    return {token:t, role:'customer', user:pubUser(u)};
  },
  async staffLogin(d) {
    const s = db.staff.find(x => x.user === key(d.user));
    if (!s || s.pass !== await sha(d.password)) throw E('ชื่อผู้ใช้หรือรหัสผ่านไม่ถูกต้อง');
    const t = token(); db.sessions[t] = {role:'staff', id:s.user};
    return {token:t, role:'staff', staff:{user:s.user, name:s.name}};
  },
  logout(d, tk) { if (tk) delete db.sessions[tk]; return {}; },
  me(d, tk) {
    const s = sess(tk);
    if (s.role === 'customer') return {role:'customer', user:pubUser(user(s.id))};
    const st = db.staff.find(x => x.user === s.id); return {role:'staff', staff:{user:st.user, name:st.name}};
  },
  changeUsername(d, tk) {
    const u = user(sess(tk, 'customer').id), n = String(d.username || '').trim();
    const er = rules.username(n); if (er) throw E(er);
    if (unameTaken(n, u.id)) throw E('ชื่อผู้ใช้นี้มีคนใช้แล้ว');
    u.username = n; return {user:pubUser(u)};
  },
  myOrders(d, tk) { const s = sess(tk, 'customer'); return {orders:db.orders.filter(o => o.uid === s.id)}; },
  placeOrder(d, tk) {
    const u = user(sess(tk, 'customer').id), st = db.settings;
    if (!st.acceptOrders) throw E('ร้านปิดรับคำสั่งจองออนไลน์ชั่วคราว');
    if (!isOpen(st)) throw E(`ร้านปิดแล้ว รับคำสั่งจองเวลา ${st.open}–${st.close} น.`);
    const pay = d.pay === 'later' ? 'later' : 'now';
    if (pay === 'later' && mustPrepay(u)) throw E('บัญชีนี้ต้องโอนเงินก่อนทุกครั้ง');
    const want = {};
    for (const it of d.items || []) want[it.id] = (want[it.id] || 0) + Math.floor(Number(it.qty) || 0);
    const lines = [];
    for (const [id, q] of Object.entries(want)) {
      const p = prod(id);
      if (!p || !p.online) throw E('มีสินค้าที่ไม่เปิดขายออนไลน์แล้ว กรุณาลบออกจากตะกร้า', 'stock');
      if (p.price == null || p.priceMax != null) throw E(`${p.name} ยังไม่มีราคาเดียว กรุณาสอบถามที่ร้าน`, 'stock');
      if (!(q >= 1 && q <= 99)) throw E('จำนวนสินค้าไม่ถูกต้อง');
      if (p.stock != null && p.stock < q) throw E(`${p.name} เหลือเพียง ${p.stock} ชิ้น`, 'stock');
      lines.push([p, q]);
    }
    if (!lines.length) throw E('ตะกร้าว่าง');
    const stock = {};
    lines.forEach(([p, q]) => { if (p.stock != null) { p.stock -= q; stock[p.id] = p.stock; } });
    const t = Date.now();
    const o = {id:'K' + String(db.seq++).padStart(4, '0'), uid:u.id, username:u.username, name:u.name, tel:u.tel,
      items:lines.map(([p, q]) => ({id:p.id, name:p.name, price:p.price, qty:q, cold:!!p.cold})),
      total:lines.reduce((s, [p, q]) => s + p.price * q, 0), pay, paid:false, notified:false, status:'preparing',
      time:t, readyAt:t + st.prep * 60000, coldBack:false, wasLate:false, doneAt:null,
      hasSlip:false, slipRef:'', slipBank:'', slipState:'', slipMsg:'', slipAt:null};
    db.orders.unshift(o);
    return {order:o, stock};
  },
  notifyPaid(d, tk) {
    const s = sess(tk, 'customer'), o = order(d.id);
    if (!o || o.uid !== s.id) throw E('ไม่พบคำสั่งจอง');
    if (!active(o) || o.paid) throw E('คำสั่งจองนี้ไม่ต้องแจ้งโอนแล้ว');
    o.notified = true; return {order:o};
  },
  cancelMyOrder(d, tk) {
    const s = sess(tk, 'customer'), o = order(d.id);
    if (!o || o.uid !== s.id) throw E('ไม่พบคำสั่งจอง');
    if (o.status !== 'preparing' || o.paid || o.notified) throw E('ยกเลิกเองไม่ได้แล้ว กรุณาติดต่อร้าน');
    restock(o); o.status = 'cancel'; return {order:o};
  },
  /* แนบสลิป: เก็บรูป ตรวจสลิปซ้ำจากเลขอ้างอิงใน QR แล้วรอพนักงานตรวจยอด */
  uploadSlip(d, tk) {
    const s = sess(tk, 'customer'), o = order(d.id);
    if (!o || o.uid !== s.id) throw E('ไม่พบคำสั่งจอง');
    if (!active(o) || o.paid) throw E('คำสั่งจองนี้ชำระแล้วหรือปิดไปแล้ว');
    const data = String(d.data || '');
    if (!/^data:image\/(jpeg|png|webp);base64,/.test(data)) throw E('ไฟล์สลิปไม่ถูกต้อง');
    if (data.length > 1200000) throw E('รูปสลิปใหญ่เกินไป');
    const ref = String(d.ref || '').trim().slice(0, 40);
    if (ref) {
      const dup = db.orders.find(x => x.id !== o.id && x.slipRef === ref && x.slipState !== 'bad');
      if (dup) throw E(`สลิปนี้ถูกใช้กับคำสั่งจอง ${dup.id} แล้ว กรุณาแนบสลิปของรายการนี้`, 'dup');
    }
    db.slips[o.id] = data;
    Object.assign(o, {hasSlip:true, slipRef:ref, slipBank:String(d.bank || '').slice(0, 3), slipState:'wait', slipMsg:'', slipAt:Date.now(), notified:true});
    return {order:o};
  },
  viewSlip(d, tk) {
    const s = sess(tk), o = order(d.id);
    if (!o || (s.role === 'customer' && o.uid !== s.id)) throw E('ไม่พบคำสั่งจอง');
    if (!db.slips[o.id]) throw E('ไม่พบรูปสลิป');
    return {data:db.slips[o.id]};
  },
  /* ----- พนักงาน ----- */
  orders(d, tk) { sess(tk, 'staff'); return {orders:db.orders, customers:db.customers.map(pubUser)}; },
  updateOrder(d, tk) {
    sess(tk, 'staff');
    const o = order(d.id); if (!o) throw E('ไม่พบคำสั่งจอง');
    const u = user(o.uid), st = db.settings, now = Date.now(), A = active(o);
    if (!A) throw E('คำสั่งจองนี้ปิดไปแล้ว');
    switch (d.act) {
      case 'paid': o.paid = true; if (o.slipState === 'wait') o.slipState = 'ok'; break;
      case 'unpaid': o.paid = false; if (o.slipState === 'ok') o.slipState = 'wait'; break;
      case 'slipReject':
        if (!o.hasSlip) throw E('คำสั่งจองนี้ยังไม่มีสลิป');
        o.slipState = 'bad'; o.slipMsg = String(d.reason || 'สลิปไม่ถูกต้อง').slice(0, 100); o.notified = false; o.paid = false; break;
      case 'ready': if (o.status !== 'preparing') throw E('จัดเตรียมเสร็จไปแล้ว'); o.status = 'ready'; break;
      case 'cold': o.coldBack = true; break;
      case 'done':
        o.paid = true; o.status = 'done'; o.doneAt = now;
        if (now - o.readyAt >= st.late * 60000 && u) { u.late++; o.wasLate = true; }
        break;
      case 'noshow':
        if (now - o.readyAt < st.noshow * 60000) throw E(`ยังไม่ครบ ${st.noshow} นาทีหลังพร้อมรับ`);
        restock(o); o.status = 'noshow'; if (u) u.noshow++; break;
      case 'cancel': restock(o); o.status = 'cancel'; break;
      default: throw E('คำสั่งไม่ถูกต้อง');
    }
    return {order:o, user:u ? pubUser(u) : null};
  },
  setStock(d, tk) {
    sess(tk, 'staff');
    const p = prod(d.id); if (!p) throw E('ไม่พบสินค้า');
    const v = d.stock === null || d.stock === '' ? null : Math.floor(Number(d.stock));
    if (v !== null && !(v >= 0)) throw E('จำนวนไม่ถูกต้อง');
    p.stock = v; return {product:p};
  },
  saveProduct(d, tk) {
    sess(tk, 'staff');
    const x = d.product || {}, name = String(x.name || '').trim(), cat = String(x.cat || '').trim();
    if (!name || !cat) throw E('กรุณากรอกชื่อสินค้าและหมวดหมู่');
    const price = x.price === '' || x.price == null ? null : Number(x.price);
    if (price !== null && !(price >= 0)) throw E('ราคาไม่ถูกต้อง');
    const stock = x.stock === '' || x.stock == null ? null : Math.floor(Number(x.stock));
    if (stock !== null && !(stock >= 0)) throw E('จำนวนไม่ถูกต้อง');
    let p = x.id ? prod(x.id) : null;
    if (x.id && !p) throw E('ไม่พบสินค้า');
    if (!p) {
      const n = db.products.reduce((m, q) => Math.max(m, parseInt(String(q.id).slice(1)) || 0), 0) + 1;
      p = {id:'P' + String(n).padStart(4, '0'), priceMax:null, priceText:''}; db.products.push(p);
    }
    Object.assign(p, {name, cat, brand:String(x.brand || '').trim(), size:String(x.size || '').trim(), price, cold:!!x.cold,
      online:!!x.online && !BLOCKED.includes(cat)});
    if ('stock' in x) p.stock = stock;
    if (price !== null) { p.priceMax = null; p.priceText = ''; }
    if ('img' in x) {
      const v = String(x.img || '').trim();
      if (v && !/^https:\/\//.test(v)) throw E('ลิงก์รูปต้องขึ้นต้นด้วย https://');
      p.img = v;
    }
    return {product:p};
  },
  // โหมดทดลองเก็บรูปไว้ในเบราว์เซอร์ (พื้นที่จำกัด) โหมดจริงเก็บใน Google Drive
  uploadImage(d, tk) {
    sess(tk, 'staff');
    const p = prod(d.id); if (!p) throw E('ไม่พบสินค้า');
    const data = String(d.data || '');
    if (!/^data:image\/(jpeg|png|webp);base64,/.test(data)) throw E('ไฟล์รูปไม่ถูกต้อง');
    if (data.length > 400000) throw E('รูปใหญ่เกินไป');
    p.img = data;
    return {product:p};
  },
  deleteProduct(d, tk) { sess(tk, 'staff'); db.products = db.products.filter(p => p.id !== d.id); return {}; },
  customers(d, tk) { sess(tk, 'staff'); return {customers:db.customers.map(pubUser)}; },
  clearHistory(d, tk) { sess(tk, 'staff'); const u = user(d.uid); if (!u) throw E('ไม่พบลูกค้า'); u.late = 0; u.noshow = 0; return {user:pubUser(u)}; },
  saveSettings(d, tk) {
    sess(tk, 'staff');
    const x = d.settings || {}, st = db.settings;
    if (!/^\d\d:\d\d$/.test(x.open) || !/^\d\d:\d\d$/.test(x.close) || toMin(x.open) >= toMin(x.close)) throw E('เวลาเปิด-ปิดไม่ถูกต้อง');
    const pp = String(x.pp || '').replace(/\D/g, '');
    if (pp && ![10, 13, 15].includes(pp.length)) throw E('เลขพร้อมเพย์ต้องเป็น 10, 13 หรือ 15 หลัก');
    const n = (v, min) => Math.max(min, Math.floor(Number(v)) || 0);
    Object.assign(st, {name:String(x.name || st.name).trim(), tel:String(x.tel || '').trim(), addr:String(x.addr || '').trim(),
      open:x.open, close:x.close, pp, prep:n(x.prep, 0), late:n(x.late, 0), noshow:n(x.noshow, 1), low:n(x.low, 0), acceptOrders:!!x.acceptOrders});
    return {settings:st};
  },
  staffList(d, tk) { sess(tk, 'staff'); return {staff:db.staff.map(s => ({user:s.user, name:s.name}))}; },
  async addStaff(d, tk) {
    sess(tk, 'staff');
    const u = key(d.user);
    if (!/^[a-z0-9_.]{3,20}$/.test(u)) throw E('ชื่อผู้ใช้ใช้ a-z, 0-9, _ หรือ . ได้ 3–20 ตัว');
    if (db.staff.some(s => s.user === u)) throw E('ชื่อผู้ใช้นี้มีอยู่แล้ว');
    if (String(d.password || '').length < 8) throw E('รหัสผ่านพนักงานต้องมีอย่างน้อย 8 ตัว');
    db.staff.push({user:u, name:String(d.name || u).trim(), pass:await sha(d.password)});
    return {staff:db.staff.map(s => ({user:s.user, name:s.name}))};
  },
  removeStaff(d, tk) {
    const s = sess(tk, 'staff');
    if (d.user === s.id) throw E('ลบบัญชีของตัวเองไม่ได้');
    db.staff = db.staff.filter(x => x.user !== d.user);
    return {staff:db.staff.map(x => ({user:x.user, name:x.name}))};
  },
  async changePassword(d, tk) {
    const s = sess(tk, 'staff');
    if (String(d.password || '').length < 8) throw E('รหัสผ่านต้องมีอย่างน้อย 8 ตัว');
    db.staff.find(x => x.user === s.id).pass = await sha(d.password); return {};
  },
  resetDemo(d, tk) { sess(tk, 'staff'); db = seed(); return {}; }
};

async function local(action, data, tk) {
  await new Promise(r => setTimeout(r, C.DEMO_DELAY ?? 300));
  load();
  const fn = H[action]; if (!fn) throw E('ไม่รู้จักคำสั่ง ' + action);
  const res = await fn(data || {}, tk);
  if (!save()) throw E('พื้นที่เก็บข้อมูลของโหมดทดลองเต็ม (มักเกิดจากรูปเยอะ) เชื่อม Google Sheets เพื่อเก็บรูปใน Google Drive ได้ไม่จำกัด');
  return JSON.parse(JSON.stringify(res));
}

return {
  mode: REMOTE ? 'sheets' : 'demo',
  rules,
  ApiError,
  call: (action, data, tk) => REMOTE ? remote(action, data, tk) : local(action, data, tk),
  dbKey: DBKEY
};
})();
