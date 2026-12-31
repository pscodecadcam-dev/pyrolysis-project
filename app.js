const $ = id => document.getElementById(id);
// สร้าง element ด้วย textContent เสมอ เพื่อกัน XSS
function el(tag, attrs = {}, ...kids) {
  const node = document.createElement(tag);
  Object.entries(attrs).forEach(([k, v]) => node.setAttribute(k, v));
  node.append(...kids);
  return node;
}
async function api(action, payload = {}) {
  const url = window.APP_CONFIG.API_URL;
  if (!url) throw new Error('ยังไม่ได้ตั้งค่า API_URL ใน js/config.js');
  let result;
  try {
    const res = await fetch(url, { method: 'POST', headers: { 'Content-Type': 'text/plain' }, body: JSON.stringify({ action, ...payload }) });
    result = await res.json();
  } catch { throw new Error('เชื่อมต่อระบบไม่ได้ กรุณาตรวจอินเทอร์เน็ตแล้วตรวจสอบสถานะก่อนส่งซ้ำ'); }
  if (!result.ok) throw new Error(result.error);
  return result.data;
}
const safeUrl = u => /^https:\/\//i.test(u || '') ? u : '';
const modal = new bootstrap.Modal($('modal'));
function showModal(title, ...content) {
  $('modalTitle').textContent = title;
  $('modalBody').replaceChildren(...content);
  modal.show();
}
function qr(box, text, size) { new QRCode(box, { text, width: size, height: size }); }

/* ---------- โหมดมืด-สว่าง ---------- */
const root = document.documentElement;
function showTheme() {
  const dark = root.dataset.bsTheme === 'dark';
  $('theme').firstElementChild.className = 'bi ' + (dark ? 'bi-sun' : 'bi-moon-stars');
  $('theme').setAttribute('aria-label', dark ? 'เปลี่ยนเป็นโหมดสว่าง' : 'เปลี่ยนเป็นโหมดมืด');
}
$('theme').onclick = () => {
  root.dataset.bsTheme = root.dataset.bsTheme === 'dark' ? 'light' : 'dark';
  try { localStorage.setItem('theme', root.dataset.bsTheme); } catch {}
  showTheme();
};
showTheme();

/* ---------- สร้างฟอร์ม ---------- */
// [ชื่อ, ป้าย, ชนิด, ตัวเลือก]  ชื่อที่มี * ในป้ายคือบังคับ
const SECTIONS = {
  'ข้อมูลผู้สมัคร': [
    ['prefix', 'คำนำหน้า', 'radio', ['เด็กชาย', 'เด็กหญิง', 'นาย', 'นางสาว', 'นาง']],
    ['name', 'ชื่อ-นามสกุลภาษาไทย *'], ['idCard', 'เลขประจำตัวประชาชน *', 'num', 13],
    ['gender', 'เพศ', 'radio', ['ชาย', 'หญิง']], ['age', 'อายุ *', 'num', 3],
    ['job', 'ตำแหน่ง/อาชีพ *'], ['org', 'หน่วยงาน/องค์กร/ชุมชน/สถานศึกษา'], ['phone', 'เบอร์มือถือ *', 'num', 10]],
  'ข้อมูลผู้ปกครอง (อายุต่ำกว่า 20 ปี)': [
    ['guardianName', 'ชื่อผู้ปกครอง *'], ['guardianRel', 'ความสัมพันธ์ *'], ['guardianPhone', 'เบอร์ผู้ปกครอง *', 'num', 10],
    ['guardianConsent', 'ข้าพเจ้าเป็นผู้ปกครอง อ่านประกาศแล้ว และยินยอมให้ผู้เยาว์เข้าร่วมและให้ใช้ข้อมูล รวมถึงข้อมูลสุขภาพ/ศาสนาที่กรอก *', 'check']],
  'การเดินทางและสุขภาพ': [
    ['travel', 'การเดินทาง', 'radio', ['ไป-กลับพร้อมรถโครงการ', 'เดินทางเอง']],
    ['food', 'อาหาร', 'radio', ['ทั่วไป', 'อิสลาม', 'มังสวิรัติ']],
    ['allergy', 'อาหารที่แพ้'], ['disease', 'โรคประจำตัว'], ['drugAllergy', 'ยาที่แพ้'],
    ['consentSensitive', 'ข้าพเจ้ายินยอมโดยชัดแจ้งให้เก็บและใช้ข้อมูลสุขภาพและศาสนา (รวมการเลือกอาหารอิสลาม) เพื่อจัดอาหารและดูแลความปลอดภัย', 'check'],
    ['emName', 'ชื่อผู้ติดต่อฉุกเฉิน'], ['emRel', 'ความสัมพันธ์กับผู้ติดต่อ'], ['emPhone', 'เบอร์ผู้ติดต่อฉุกเฉิน', 'num', 10]],
  'ข้อมูลเพื่อการเรียนรู้': [
    ['role', 'บทบาท *', 'select', ['ผู้บริหาร', 'เจ้าหน้าที่ อปท.', 'ผู้นำชุมชน', 'อสม./อถล.', 'ผู้ประกอบการร้านรับซื้อของเก่า', 'ข้าราชการนอกสังกัด อปท.', 'นักเรียน/นักศึกษา', 'ประชาชนทั่วไป']],
    ['knowledge', 'ความเข้าใจการแปรรูปขยะพลาสติกเป็นพลังงาน', 'select', ['ไม่มีพื้นฐานเลย', 'มีความรู้พื้นฐานแต่ยังไม่เคยปฏิบัติ', 'มีประสบการณ์และดำเนินการอยู่']],
    ['problem', 'ปัญหา/ความต้องการในพื้นที่', 'select', ['ปริมาณขยะพลาสติกมีมาก', 'ขาดเครื่องจักรแปรรูป', 'ต้องการตลาดรับซื้อ']],
    ['expect', 'ความคาดหวังจากโครงการ', 'area']]
};
const choice = (type, name, value, label) => el('label', { class: 'form-check' },
  el('input', { class: 'form-check-input', type, name, value }), label);
function field([name, label, type = 'text', opt]) {
  if (type === 'check') return choice('checkbox', name, 'ยินยอม', label);
  if (type === 'radio') return el('div', { class: 'mb-3' }, el('div', {}, label), ...opt.map(o => choice('radio', name, o, o)));
  let input;
  if (type === 'select') input = el('select', { class: 'form-select' }, el('option', { value: '' }, 'เลือก'), ...opt.map(o => el('option', {}, o)));
  else if (type === 'area') input = el('textarea', { class: 'form-control', rows: 3, maxlength: 1000 });
  else input = el('input', { class: 'form-control', maxlength: type === 'num' ? opt : 200, ...(type === 'num' ? { inputmode: 'numeric', 'data-num': '' } : {}) });
  input.id = input.name = name;
  const group = el('div', { class: 'input-group' }, input);
  if (type !== 'select') addMic(group, input);
  return el('div', { class: 'mb-3' }, el('label', { for: name, class: 'form-label' }, label), group);
}

/* ---------- พูดแทนพิมพ์ ---------- */
const Speech = window.SpeechRecognition || window.webkitSpeechRecognition;
const WORDS = ['ศูนย์', 'หนึ่ง', 'สอง', 'สาม', 'สี่', 'ห้า', 'หก', 'เจ็ด', 'แปด', 'เก้า'];
function toDigits(text) {
  WORDS.forEach((w, i) => { text = text.replaceAll(w, i); });
  return text.replace(/[๐-๙]/g, c => '๐๑๒๓๔๕๖๗๘๙'.indexOf(c)).replace(/\D/g, '');
}
function addMic(group, input) {
  if (!Speech) return;
  $('micNote').hidden = false;
  const button = el('button', { type: 'button', class: 'btn btn-outline-secondary mic', 'aria-label': 'พูดเพื่อกรอก' }, el('i', { class: 'bi bi-mic' }));
  button.onclick = () => {
    const rec = new Speech();
    rec.lang = 'th-TH';
    rec.onresult = e => {
      const text = e.results[0][0].transcript.trim();
      input.value = ('num' in input.dataset ? toDigits(text) : text).slice(0, input.maxLength);
      input.dispatchEvent(new Event('input', { bubbles: true }));
    };
    rec.onend = () => button.classList.remove('active');
    rec.onerror = () => alert('ใช้ไมโครโฟนไม่ได้ กรุณาพิมพ์แทน');
    button.classList.add('active');
    rec.start();
  };
  group.append(button);
}
Object.entries(SECTIONS).forEach(([title, list], i) =>
  $('fields').append(el('fieldset', { id: 'sec' + i }, el('legend', {}, title), ...list.map(field))));
$('consent').append(choice('radio', 'consentPdpa', 'ยินยอม', 'ยินยอมให้เก็บและใช้ข้อมูลเพื่อลงทะเบียนและประชาสัมพันธ์'),
  choice('radio', 'consentPdpa', 'ไม่ยินยอม', 'ไม่ยินยอม'));

const form = $('form'), guardian = $('sec1');
function toggleGuardian() {
  const data = new FormData(form), age = Number(data.get('age'));
  const minor = (age > 0 && age < 20) || /^เด็ก/.test(data.get('prefix') || '');
  guardian.hidden = guardian.disabled = !minor;
}
form.addEventListener('input', e => {
  if ('num' in e.target.dataset) e.target.value = toDigits(e.target.value);
  toggleGuardian();
});
toggleGuardian();

/* ---------- ตรวจและส่ง ---------- */
function validThaiId(id) {
  if (!/^\d{13}$/.test(id)) return false;
  const sum = [...id.slice(0, 12)].reduce((s, d, i) => s + d * (13 - i), 0);
  return (11 - sum % 11) % 10 === Number(id[12]);
}
const validPhone = p => /^0[689]\d{8}$/.test(p);
function check(d) {
  if (d.consentPdpa !== 'ยินยอม') return 'ต้องเลือกยินยอมจึงจะส่งได้ ระบบยังไม่ได้บันทึกข้อมูลของท่าน';
  if (!/^[ก-๙][ก-๙ .]+\s[ก-๙ .]+$/.test(d.name)) return 'กรุณากรอกชื่อและนามสกุลเป็นภาษาไทย';
  if (!validThaiId(d.idCard)) return 'เลขประจำตัวประชาชนไม่ถูกต้อง';
  if (!(Number(d.age) >= 1 && Number(d.age) <= 120)) return 'กรุณากรอกอายุ';
  if (!d.job) return 'กรุณากรอกตำแหน่ง/อาชีพ';
  if (!validPhone(d.phone)) return 'เบอร์มือถือไม่ถูกต้อง';
  if (!d.role) return 'กรุณาเลือกบทบาท';
  if (d.emPhone && !/^0\d{8,9}$/.test(d.emPhone)) return 'เบอร์ผู้ติดต่อฉุกเฉินไม่ถูกต้อง';
  if ((d.food === 'อิสลาม' || d.allergy || d.disease || d.drugAllergy) && !d.consentSensitive) return 'กรุณายินยอมเรื่องข้อมูลสุขภาพ/ศาสนา หรือเว้นข้อมูลดังกล่าว';
  if (!guardian.disabled && !(d.guardianName && d.guardianRel && validPhone(d.guardianPhone) && d.guardianConsent)) return 'กรุณากรอกข้อมูลและความยินยอมของผู้ปกครองให้ครบ';
  return '';
}
function statusCard(name, status, token) {
  const box = el('div', { class: 'qr my-2' });
  qr(box, token, 200);
  return el('div', { class: 'mb-4' }, el('p', { class: 'mb-1' }, name),
    el('p', { class: 'fw-semibold' }, 'สถานะ: ' + status), box, el('small', {}, 'บันทึกภาพ QR นี้ไว้สำหรับเช็กอิน'));
}
// ปิดปุ่มระหว่างทำงาน กันกดซ้ำ
async function busy(button, task, onError) {
  button.disabled = true;
  try { await task(); } catch (err) { onError(err.message); } finally { button.disabled = false; }
}
const formError = text => { $('msg').textContent = text; $('msg').hidden = !text; };
form.onsubmit = e => {
  e.preventDefault();
  const data = Object.fromEntries([...new FormData(form)].map(([k, v]) => [k, v.trim()]));
  const problem = check(data);
  formError(problem);
  if (problem) return;
  busy($('send'), async () => {
    const r = await api('register', { data });
    showModal('ลงทะเบียนแล้ว', statusCard(data.name, r.status, r.token));
    form.reset();
    toggleGuardian();
    load().catch(() => {});
  }, formError);
};
$('lookup').onsubmit = e => {
  e.preventDefault();
  busy(e.submitter, async () => {
    const list = await api('lookup', { query: toDigits($('query').value) });
    showModal('ผลการตรวจสอบ', ...(list.length ? list.map(r => statusCard(r.name, r.status, r.token)) : ['ไม่พบข้อมูลการลงทะเบียน']));
  }, alert);
};
$('invite').onclick = () => busy($('invite'), async () => {
  const file = await api('invite');
  const bytes = Uint8Array.from(atob(file.base64), c => c.charCodeAt(0));
  const link = el('a', { href: URL.createObjectURL(new Blob([bytes], { type: 'application/pdf' })), download: file.name });
  document.body.append(link);
  link.click();
  link.remove();
}, alert);
document.querySelectorAll('#menu a').forEach(a => a.addEventListener('click', () =>
  bootstrap.Collapse.getInstance($('menu'))?.hide()));

/* ---------- ข้อมูลจากระบบ ---------- */
let timer;
async function load() {
  const { config: c, remaining, schedule, faq } = await api('public');
  const capacity = Number(c.capacity) || 100;
  $('seats').textContent = c.reg_open !== 'TRUE' ? 'ปิดรับลงทะเบียนแล้ว'
    : remaining ? `เหลือที่ว่าง ${remaining} จาก ${capacity} ที่นั่ง` : 'ที่นั่งเต็มแล้ว ลงทะเบียนเป็นรายชื่อสำรองได้';
  $('send').disabled = c.reg_open !== 'TRUE';
  $('cost').textContent = c.cost || '[รอระบุ]';
  $('organizer').textContent = c.organizer || 'เทศบาลตำบลนากลาง';
  $('phone').textContent = c.contact_phone || '[รอระบุ]';
  if (c.hero_image_id) document.querySelector('.hero').style.backgroundImage =
    `linear-gradient(#0f4c45d9,#0f4c45b3),url("https://drive.google.com/thumbnail?id=${encodeURIComponent(c.hero_image_id)}&sz=w1600")`;
  if (c.hero_image_id) Object.assign(document.querySelector('.hero').style, { backgroundSize: 'cover', backgroundPosition: 'center' });
  const date = new Date(c.event_date + 'T00:00:00+07:00');
  clearInterval(timer);
  if (!isNaN(date)) {
    $('date').textContent = date.toLocaleDateString('th-TH', { dateStyle: 'long', timeZone: 'Asia/Bangkok' });
    const tick = () => {
      const s = Math.max(0, Math.floor((date - Date.now()) / 1000));
      $('countdown').textContent = s ? `อีก ${Math.floor(s / 86400)} วัน ${Math.floor(s / 3600) % 24} ชั่วโมง ${Math.floor(s / 60) % 60} นาที` : '';
    };
    tick();
    timer = setInterval(tick, 30000);
  }
  $('timeline').replaceChildren(...schedule.map(r => el('li', {}, el('strong', {}, `${r.time} ${r.title}`), el('div', {}, r.detail))));
  $('faq').replaceChildren(...faq.map((r, i) => el('div', { class: 'accordion-item' },
    el('h3', { class: 'accordion-header' }, el('button', { class: 'accordion-button collapsed', type: 'button', 'data-bs-toggle': 'collapse', 'data-bs-target': '#faq' + i }, r.question)),
    el('div', { id: 'faq' + i, class: 'accordion-collapse collapse', 'data-bs-parent': '#faq' }, el('div', { class: 'accordion-body' }, r.answer || '[รอระบุ]')))));
  $('lineQr').replaceChildren();
  if (safeUrl(c.line_url)) {
    $('line').href = c.line_url;
    $('line').textContent = 'ติดต่อทาง LINE';
    qr($('lineQr'), c.line_url, 140);
  }
  $('links').replaceChildren(...[1, 2].map(n => {
    const url = safeUrl(c[`link${n}_url`]);
    return el('a', { class: 'btn btn-outline-light' + (url ? '' : ' disabled'), target: '_blank', rel: 'noopener', ...(url ? { href: url } : {}) }, c[`link${n}_label`] || 'ลิงก์ ' + n);
  }));
}
load().catch(err => { $('seats').textContent = err.message; });
