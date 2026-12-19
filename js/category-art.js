/* =========================================================
   ภาพประกอบประจำหมวดสินค้า (วาดขึ้นใหม่สำหรับร้านสะดวกซื้อ)
   ใช้แทนรูปสินค้าที่ยังไม่มีรูปถ่าย พนักงานอัปโหลดรูปจริงทับได้ทุกเมื่อ
   ========================================================= */
window.CAT_ART = (() => {
const G = '#1f9d4c', GD = '#1c5631', GL = '#7cc35a', Y = '#fbc531', YD = '#e0a800', P = '#e8559a', B = '#3b82c4', BD = '#2a64a0',
      R = '#e2412f', RD = '#b5172a', W = '#fff', WOOD = '#c98a3a', WD = '#8a5a24', GR = '#aeb4ba', LN = '#d9cfb8';
const art = {
  laundry: `<rect x="62" y="34" width="34" height="50" rx="4" fill="${B}"/><rect x="62" y="34" width="34" height="12" rx="3" fill="${BD}"/>
    <rect x="67" y="52" width="24" height="18" rx="3" fill="${W}"/><circle cx="79" cy="61" r="5" fill="${Y}"/>
    <path d="M28 40c0-6 4-10 10-10h4v-6h12v6h2c6 0 10 4 10 10v40a6 6 0 0 1-6 6H34a6 6 0 0 1-6-6Z" fill="${P}"/>
    <rect x="41" y="17" width="18" height="9" rx="2" fill="${G}"/><rect x="34" y="50" width="26" height="20" rx="4" fill="${W}"/>
    <path d="M40 60h14" stroke="${P}" stroke-width="3" stroke-linecap="round"/><path d="M34 40v6" stroke="${W}" stroke-width="3" stroke-linecap="round" opacity=".5"/>`,
  music: `<g transform="rotate(-35 60 52)"><rect x="54" y="8" width="12" height="84" rx="6" fill="${WOOD}"/><rect x="52" y="6" width="16" height="13" rx="5" fill="${WD}"/>
    <circle cx="60" cy="34" r="2.6" fill="#5b3a14"/><circle cx="60" cy="44" r="2.6" fill="#5b3a14"/><circle cx="60" cy="54" r="2.6" fill="#5b3a14"/><circle cx="60" cy="64" r="2.6" fill="#5b3a14"/>
    <path d="M52 82h16l3 10H49Z" fill="${WD}"/></g>
    <path d="M90 18v22m0-22 10 4" stroke="${G}" stroke-width="3" stroke-linecap="round"/><ellipse cx="86" cy="41" rx="5" ry="4" fill="${G}"/>
    <path d="M26 28v16" stroke="${YD}" stroke-width="3" stroke-linecap="round"/><ellipse cx="22.5" cy="45" rx="4.5" ry="3.5" fill="${YD}"/>`,
  kitchen: `<path d="M46 24c-4-4 4-7 0-13M60 22c-4-4 4-7 0-13M74 24c-4-4 4-7 0-13" stroke="#9fb3a3" stroke-width="2.5" stroke-linecap="round"/>
    <path d="M26 48h68v26a12 12 0 0 1-12 12H38a12 12 0 0 1-12-12Z" fill="${G}"/>
    <rect x="16" y="52" width="12" height="7" rx="3.5" fill="${GD}"/><rect x="92" y="52" width="12" height="7" rx="3.5" fill="${GD}"/>
    <path d="M24 47c0-8 16-12 36-12s36 4 36 12Z" fill="${Y}"/><rect x="53" y="28" width="14" height="8" rx="3" fill="${GD}"/>
    <path d="M34 58v16" stroke="${W}" stroke-width="3" stroke-linecap="round" opacity=".4"/>`,
  readyfood: `<path d="M66 40h32l-4 44H70Z" fill="${W}" stroke="${LN}" stroke-width="2"/><rect x="63" y="33" width="38" height="9" rx="3" fill="${R}"/>
    <path d="M70 58h25" stroke="${Y}" stroke-width="7"/>
    <rect x="20" y="46" width="46" height="40" rx="4" fill="${R}"/><ellipse cx="43" cy="46" rx="23" ry="6" fill="#c8ccd0"/><ellipse cx="43" cy="46" rx="17" ry="3.5" fill="${GR}"/>
    <rect x="20" y="58" width="46" height="17" fill="${Y}"/><path d="M30 66.5c6-6 14-6 20 0-6 6-14 6-20 0Zm20 0 7-5v10Z" fill="${G}"/><circle cx="35" cy="65.5" r="1.4" fill="${W}"/>`,
  drinks: `<path d="M38 15h12v10c6 4 8 8 8 14v42a6 6 0 0 1-6 6H36a6 6 0 0 1-6-6V39c0-6 2-10 8-14Z" fill="${GL}"/>
    <rect x="37" y="9" width="14" height="8" rx="2" fill="${GD}"/><rect x="30" y="48" width="28" height="18" fill="${W}"/>
    <path d="M36 57h16" stroke="${G}" stroke-width="3" stroke-linecap="round"/>
    <path d="M86 20 79 62" stroke="${P}" stroke-width="4" stroke-linecap="round"/>
    <path d="M66 40h30l-4 47H70Z" fill="#cfe9f7"/><path d="M67.5 54h27l-3 33H70.5Z" fill="${Y}"/>
    <circle cx="75" cy="66" r="2.2" fill="${W}"/><circle cx="85" cy="76" r="2.6" fill="${W}"/><circle cx="80" cy="60" r="1.6" fill="${W}"/>`,
  dish: `<circle cx="78" cy="40" r="8" fill="#e3f3fc" stroke="#9cc9e8" stroke-width="2"/><circle cx="94" cy="27" r="5" fill="#e3f3fc" stroke="#9cc9e8" stroke-width="2"/><circle cx="92" cy="50" r="4" fill="#e3f3fc" stroke="#9cc9e8" stroke-width="2"/>
    <path d="M34 30h20l6 10v42a6 6 0 0 1-6 6H34a6 6 0 0 1-6-6V40Z" fill="${G}"/><rect x="38" y="17" width="12" height="14" rx="2" fill="${Y}"/>
    <path d="M50 21h9" stroke="${Y}" stroke-width="4" stroke-linecap="round"/><rect x="32" y="50" width="24" height="16" rx="3" fill="${W}"/><circle cx="44" cy="58" r="4" fill="${GL}"/>
    <rect x="62" y="64" width="38" height="22" rx="5" fill="${Y}"/><rect x="62" y="64" width="38" height="8" rx="4" fill="${G}"/>
    <circle cx="72" cy="79" r="2" fill="${YD}"/><circle cx="83" cy="81" r="1.6" fill="${YD}"/><circle cx="92" cy="77" r="2" fill="${YD}"/>`,
  paper: `<rect x="22" y="68" width="76" height="16" rx="3" fill="${B}"/><rect x="26" y="72" width="68" height="8" fill="${W}"/>
    <rect x="28" y="49" width="66" height="18" rx="3" fill="${G}" transform="rotate(-4 61 58)"/><path d="M30 54h62" stroke="${GD}" stroke-width="2" transform="rotate(-4 61 58)"/>
    <g transform="rotate(4 59 36)"><rect x="24" y="24" width="70" height="24" rx="3" fill="${Y}"/><rect x="34" y="30" width="28" height="9" rx="2" fill="${W}"/><rect x="24" y="24" width="7" height="24" fill="${YD}"/></g>`,
  decor: `<path d="M50 62 40 92l10-6 6 10 6-30Z" fill="${G}"/><path d="M70 62l10 30-10-6-6 10-6-30Z" fill="${GD}"/>
    <g fill="${P}"><circle cx="80" cy="44" r="11"/><circle cx="74.1" cy="58.1" r="11"/><circle cx="60" cy="64" r="11"/><circle cx="45.9" cy="58.1" r="11"/>
    <circle cx="40" cy="44" r="11"/><circle cx="45.9" cy="29.9" r="11"/><circle cx="60" cy="24" r="11"/><circle cx="74.1" cy="29.9" r="11"/></g>
    <circle cx="60" cy="44" r="14" fill="${Y}"/><circle cx="56" cy="40" r="5" fill="${W}" opacity=".6"/>`,
  sport: `<g transform="rotate(-30 52 50)"><ellipse cx="52" cy="30" rx="18" ry="22" fill="#eaf6ec" stroke="${G}" stroke-width="5"/>
    <path d="M40 22h24M37 32h30M40 42h24M46 12v38M52 9v43M58 12v38" stroke="#9fd3a9" stroke-width="1.5"/>
    <rect x="49" y="52" width="6" height="18" fill="${GD}"/><rect x="47.5" y="68" width="9" height="24" rx="3" fill="${Y}"/></g>
    <path d="M84 78 96 50l12 10-18 22Z" fill="${W}" stroke="${LN}" stroke-width="2"/><path d="M89 74l9-20M94 77l9-16" stroke="${LN}" stroke-width="1.5"/>
    <circle cx="85" cy="81" r="7" fill="${R}"/>`,
  craft: `<g fill="#e9c58b" stroke="${WOOD}" stroke-width="1.5"><rect x="62" y="28" width="10" height="54" rx="5" transform="rotate(14 67 55)"/>
    <rect x="74" y="28" width="10" height="54" rx="5" transform="rotate(26 79 55)"/><rect x="86" y="30" width="10" height="54" rx="5" transform="rotate(38 91 57)"/></g>
    <path d="M40 17h4l2 13h-8Z" fill="${R}"/><path d="M35 30h14l3 14H32Z" fill="${R}"/>
    <path d="M28 44h28v38a5 5 0 0 1-5 5H33a5 5 0 0 1-5-5Z" fill="${W}" stroke="${LN}" stroke-width="2"/>
    <rect x="31" y="56" width="22" height="16" rx="3" fill="${G}"/><path d="M36 64h12" stroke="${W}" stroke-width="3" stroke-linecap="round"/>`,
  home: `<path d="M30 40c0-22 60-22 60 0" stroke="${GD}" stroke-width="3"/>
    <path d="M30 40h60l-6 44a6 6 0 0 1-6 5H42a6 6 0 0 1-6-5Z" fill="${B}"/><ellipse cx="60" cy="40" rx="30" ry="7" fill="${BD}"/>
    <path d="M44 36h22v30l-11-6-11 6Z" fill="${Y}"/><path d="M44 44h22" stroke="${W}" stroke-width="3"/>
    <path d="M38 52v22" stroke="${W}" stroke-width="3" stroke-linecap="round" opacity=".4"/>`,
  toys: `<rect x="22" y="58" width="30" height="30" rx="4" fill="${R}"/><path d="M30 81l7-17 7 17M32.5 75h9" stroke="${W}" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>
    <rect x="52" y="58" width="30" height="30" rx="4" fill="${B}"/><path d="M61 64v18h6.5a4.5 4.5 0 0 0 0-9H61h5.5a4.5 4.5 0 0 0 0-9Z" stroke="${W}" stroke-width="3" stroke-linejoin="round"/>
    <g transform="rotate(-8 52 42)"><rect x="37" y="27" width="30" height="30" rx="4" fill="${Y}"/><circle cx="52" cy="42" r="7" stroke="${W}" stroke-width="3"/></g>
    <circle cx="96" cy="78" r="12" fill="${G}"/><path d="M84 78h24M96 66c-5 6-5 18 0 24" stroke="${W}" stroke-width="2.5"/>`,
  hair: `<circle cx="42" cy="56" r="20" stroke="${P}" stroke-width="13"/><circle cx="42" cy="56" r="20" stroke="#f9b7d2" stroke-width="3" stroke-dasharray="4 6"/>
    <g transform="rotate(-20 86 40)"><rect x="70" y="30" width="32" height="9" rx="4.5" fill="${Y}"/><rect x="72" y="42" width="32" height="9" rx="4.5" fill="${G}"/></g>
    <path d="M86 74l-12-8v16Zm0 0 12-8v16Z" fill="${R}"/><circle cx="86" cy="74" r="3.5" fill="${RD}"/>`,
  beer: `<path d="M40 13h8v14c5 3 7 7 7 12v44a5 5 0 0 1-5 5H38a5 5 0 0 1-5-5V39c0-5 2-9 7-12Z" fill="#9a5b22"/>
    <rect x="39" y="8" width="10" height="7" rx="2" fill="${Y}"/><rect x="33" y="50" width="22" height="16" fill="${Y}"/>
    <path d="M92 50h6a6 6 0 0 1 6 6v12a6 6 0 0 1-6 6h-6" stroke="${LN}" stroke-width="5"/>
    <rect x="62" y="40" width="30" height="47" rx="5" fill="${Y}" stroke="${LN}" stroke-width="2"/>
    <path d="M60 41c0-8 8-10 12-6 3-6 12-6 15 0 5-3 10 1 9 6Z" fill="${W}"/><path d="M70 52v26M80 52v26" stroke="${YD}" stroke-width="2"/>`,
  tools: `<g transform="rotate(35 60 52)"><rect x="56" y="30" width="8" height="60" rx="3" fill="${WOOD}"/><rect x="40" y="18" width="40" height="16" rx="3" fill="#6b7480"/><path d="M80 18h7l-7 16Z" fill="#6b7480"/></g>
    <g transform="rotate(-35 60 52)"><path d="M58 6h4l1 6h-6Z" fill="${GR}"/><rect x="57" y="10" width="6" height="42" fill="${GR}"/>
    <rect x="53" y="52" width="14" height="36" rx="5" fill="${Y}"/><path d="M57.5 58v24M62.5 58v24" stroke="${YD}" stroke-width="2"/></g>`,
  pet: `<path d="M70 32c0-12 20-12 20 0" stroke="${LN}" stroke-width="3"/><path d="M62 32h36l4 54H58Z" fill="${W}" stroke="${LN}" stroke-width="2"/>
    <path d="M66 44h28" stroke="#ece6d6" stroke-width="2"/>
    <circle cx="36" cy="60" r="4.5" fill="${WOOD}"/><circle cx="46" cy="57" r="4.5" fill="${WOOD}"/><circle cx="55" cy="60" r="4.5" fill="${WOOD}"/>
    <path d="M18 62h54l-6 20a5 5 0 0 1-5 4H29a5 5 0 0 1-5-4Z" fill="${R}"/><ellipse cx="45" cy="62" rx="27" ry="5" fill="${RD}"/>
    <g fill="${W}"><circle cx="45" cy="76" r="3.4"/><circle cx="40" cy="71.5" r="1.7"/><circle cx="43.5" cy="69.5" r="1.7"/><circle cx="47" cy="69.5" r="1.7"/><circle cx="50.5" cy="71.5" r="1.7"/></g>`,
  scout: `<path d="M16 30h88L60 88Z" fill="${Y}"/><path d="M16 30h88l-8 9H24Z" fill="${YD}"/>
    <rect x="52" y="40" width="16" height="13" rx="4" fill="${WD}"/><path d="M52 46.5h16" stroke="${WOOD}" stroke-width="2"/>
    <circle cx="60" cy="68" r="9" fill="${G}"/><path d="M60 61.5l2.1 4.3 4.7.6-3.4 3.3.8 4.7-4.2-2.2-4.2 2.2.8-4.7-3.4-3.3 4.7-.6Z" fill="${W}"/>`,
  socks: `<path d="M28 14h20v40l14 12a9 9 0 0 1-12 14L30 64a8 8 0 0 1-2-6Z" fill="${G}"/><rect x="28" y="14" width="20" height="8" rx="2" fill="${GD}"/><path d="M28 30h20" stroke="${Y}" stroke-width="3"/>
    <path d="M62 20h20v40l14 12a9 9 0 0 1-12 14L64 70a8 8 0 0 1-2-6Z" fill="${Y}"/><rect x="62" y="20" width="20" height="8" rx="2" fill="${YD}"/><path d="M62 36h20" stroke="${G}" stroke-width="3"/>`,
  stationery: `<rect x="18" y="68" width="84" height="16" rx="2" fill="${Y}"/><path d="M26 68v6M34 68v4M42 68v6M50 68v4M58 68v6M66 68v4M74 68v6M82 68v4M90 68v6" stroke="#8a6400" stroke-width="1.5"/>
    <g transform="rotate(-24 60 40)"><rect x="24" y="34" width="9" height="12" rx="2" fill="${P}"/><rect x="31" y="34" width="5" height="12" fill="${GR}"/>
    <rect x="35" y="34" width="50" height="12" fill="${G}"/><path d="M35 40h50" stroke="${GD}" stroke-width="1.5"/><path d="M85 34l14 6-14 6Z" fill="#e9c58b"/><path d="M95 38.3l4 1.7-4 1.7Z" fill="#333"/></g>
    <rect x="74" y="48" width="24" height="13" rx="3" fill="${W}" stroke="${LN}" stroke-width="2"/><rect x="74" y="48" width="10" height="13" rx="3" fill="${B}"/>`,
  sanitary: `<path d="M24 34c0-6 4-9 10-9h52c6 0 10 3 10 9v44c0 6-4 9-10 9H34c-6 0-10-3-10-9Z" fill="#f7c6da"/>
    <path d="M24 41h72" stroke="${P}" stroke-width="2" stroke-dasharray="3 3"/>
    <g fill="${W}"><circle cx="60" cy="54" r="7"/><circle cx="71" cy="61" r="7"/><circle cx="67" cy="74" r="7"/><circle cx="53" cy="74" r="7"/><circle cx="49" cy="61" r="7"/></g>
    <circle cx="60" cy="65" r="5.5" fill="${Y}"/>`,
  sharp: `<g transform="rotate(-30 48 58)"><rect x="16" y="50" width="52" height="16" rx="4" fill="${Y}"/><path d="M68 52h20l-7 12H68Z" fill="#c8ccd0"/>
    <rect x="28" y="54" width="12" height="4" rx="2" fill="${YD}"/><path d="M76 52l-4 12" stroke="${GR}" stroke-width="1.2"/></g>
    <path d="M78 64 96 28M90 64 72 28" stroke="${GR}" stroke-width="5" stroke-linecap="round"/>
    <circle cx="74" cy="74" r="8" stroke="${R}" stroke-width="5"/><circle cx="94" cy="74" r="8" stroke="${R}" stroke-width="5"/>`,
  other: `<path d="M46 38v-6a14 14 0 0 1 28 0v6" stroke="${GD}" stroke-width="5" stroke-linecap="round"/>
    <path d="M30 38h60l-4 48H34Z" fill="${G}"/><path d="M30 38h60l-.9 10H30.9Z" fill="${GD}" opacity=".35"/>
    <circle cx="60" cy="65" r="11" fill="${Y}"/><path d="M54.5 65l4 4 7.5-8.5" stroke="${GD}" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>`
};
// คำในชื่อหมวด → ภาพ (ตรวจจากบนลงล่าง)
const map = [['ล้างจาน', 'dish'], ['ห้องน้ำ', 'dish'], ['ห้องนํ้า', 'dish'], ['ซักผ้า', 'laundry'], ['ดนตรี', 'music'], ['อาหารสัตว์', 'pet'], ['ถุงพลาสติก', 'pet'],
  ['อาหารสำเร็จ', 'readyfood'], ['ครัว', 'kitchen'], ['เครื่องดื่ม', 'drinks'], ['เหล้า', 'beer'], ['เบียร์', 'beer'], ['เครื่องเขียน', 'stationery'],
  ['กระดาษ', 'paper'], ['สมุด', 'paper'], ['แต่ง', 'decor'], ['ประดิษฐ์', 'craft'], ['กีฬา', 'sport'], ['ภายในบ้าน', 'home'], ['ของเล่น', 'toys'],
  ['กิ๊ป', 'hair'], ['ช่าง', 'tools'], ['ลูกเสือ', 'scout'], ['ถุงเท้า', 'socks'], ['อนามัย', 'sanitary'], ['มีคม', 'sharp']];
const cache = {};
return {
  keys: Object.keys(art),
  keyFor: cat => (map.find(([w]) => String(cat || '').includes(w)) || [0, 'other'])[1],
  svg(cat) {
    const k = this.keyFor(cat);
    return cache[k] || (cache[k] = `<svg class="art" viewBox="0 0 120 100" aria-hidden="true"><ellipse cx="60" cy="91" rx="40" ry="5" fill="${GD}" opacity=".12"/>${art[k]}</svg>`);
  }
};
})();
