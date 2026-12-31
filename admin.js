const $ = id => document.getElementById(id);
const STATUSES = ['รอตรวจสอบ', 'อนุมัติ', 'สำรอง', 'ไม่อนุมัติ', 'ยกเลิก'];
const HEAD = ['ลำดับ', 'ชื่อ-นามสกุล', 'เลขบัตรประชาชน', 'ตำแหน่ง/อาชีพ', 'เบอร์โทร', 'บทบาท', 'ลายมือชื่อ'];
const TITLE = 'บัญชีรายชื่อผู้เข้าร่วมโครงการศึกษาดูงานและเพิ่มทักษะการจัดการพลังงานทดแทนจากขยะพลาสติก เทศบาลตำบลนากลาง';
let adminToken = sessionStorage.getItem('adminToken'), list = [];

function el(tag, attrs = {}, ...kids) {
  const node = document.createElement(tag);
  Object.entries(attrs).forEach(([k, v]) => node.setAttribute(k, v));
  node.append(...kids);
  return node;
}
function say(text) { $('msg').textContent = text; $('msg').hidden = !text; }
async function api(action, payload = {}) {
  const res = await fetch(window.APP_CONFIG.API_URL, { method: 'POST', headers: { 'Content-Type': 'text/plain' },
    body: JSON.stringify({ action, adminToken, ...payload }) });
  const result = await res.json();
  if (!result.ok) {
    if (result.error === 'กรุณาเข้าสู่ระบบใหม่') logout();
    throw new Error(result.error);
  }
  return result.data;
}
const run = task => task().catch(err => say(err.message));
function view(loggedIn) { $('app').hidden = !loggedIn; $('login').hidden = loggedIn; }
function logout() {
  adminToken = null; list = [];
  sessionStorage.removeItem('adminToken');
  $('rows').replaceChildren(); $('summary').replaceChildren(); $('report').replaceChildren();
  view(false);
}
async function load() {
  say('กำลังโหลด');
  list = await api('list');
  view(true); render(); say('');
}

// ค่าว่างในตัวกรอง = ทุกสถานะ (ใช้กับตาราง รายงาน และไฟล์ส่งออก)
const byStatus = () => list.filter(r => !$('filter').value || r.status === $('filter').value);
const fullName = r => r.prefix + r.name;
const reportRows = () => byStatus().map((r, i) => [i + 1, fullName(r), r.idCard, r.job, r.phone, r.role, '']);

function render() {
  const q = $('search').value.trim();
  $('rows').replaceChildren(...byStatus().filter(r => (fullName(r) + ' ' + r.idCard + ' ' + r.phone).includes(q)).map(r => {
    const select = el('select', { class: 'form-select', 'aria-label': 'สถานะ' }, ...STATUSES.map(s => el('option', {}, s)));
    select.value = r.status;
    select.onchange = () => run(async () => {
      select.disabled = true;
      try { await api('setStatus', { id: r.id, status: select.value }); await load(); }
      finally { select.value = list.find(x => x.id === r.id)?.status || r.status; select.disabled = false; }
    });
    const extra = [['อายุ', r.age], ['หน่วยงาน', r.org], ['เดินทาง', r.travel], ['อาหาร', r.food], ['แพ้อาหาร', r.allergy],
      ['โรคประจำตัว', r.disease], ['แพ้ยา', r.drugAllergy], ['ฉุกเฉิน', [r.emName, r.emRel, r.emPhone].join(' ').trim()],
      ['ผู้ปกครอง', [r.guardianName, r.guardianPhone].join(' ').trim()], ['ความรู้', r.knowledge], ['ปัญหา', r.problem],
      ['ความคาดหวัง', r.expect], ['เช็กอิน', r.checkinAt && new Date(r.checkinAt).toLocaleString('th-TH')]];
    return el('tr', {}, el('td', {}, fullName(r)), el('td', {}, r.idCard, el('br'), r.phone), el('td', {}, r.role),
      el('td', {}, el('details', {}, el('summary', {}, 'ดู'), ...extra.filter(x => x[1]).map(x => el('div', {}, x.join(': '))))),
      el('td', {}, select));
  }));
  // สรุปเฉพาะผู้ที่นับที่นั่ง
  const active = list.filter(r => ['รอตรวจสอบ', 'อนุมัติ'].includes(r.status));
  const count = (rows, key) => Object.entries(rows.reduce((o, r) => (o[r[key] || 'ไม่ระบุ'] = (o[r[key] || 'ไม่ระบุ'] || 0) + 1, o), {}));
  $('summary').replaceChildren(...[['สถานะ', count(list, 'status')], ['อาหาร', count(active, 'food')],
    ['การเดินทาง', count(active, 'travel')], ['บทบาท', count(active, 'role')]].map(([title, items]) =>
    el('div', { class: 'col-md-3' }, el('div', { class: 'box' }, el('strong', {}, title), ...items.map(([k, v]) => el('div', {}, `${k}: ${v}`))))));
}

/* ---------- รายงานและส่งออก ---------- */
function buildReport() {
  const row = (cells, tag) => el('tr', {}, ...cells.map(c => el(tag, {}, String(c))));
  const title = el('th', { colspan: HEAD.length }, `${TITLE} (${$('filter').value || 'ทุกสถานะ'})`);
  $('report').replaceChildren(el('table', {}, el('thead', {}, el('tr', {}, title), row(HEAD, 'th')),
    el('tbody', {}, ...reportRows().map(r => row(r, 'td')))));
}
window.addEventListener('beforeprint', buildReport);
$('print').onclick = () => run(async () => { buildReport(); await document.fonts.ready; window.print(); });
function download(data, type, name) {
  const link = el('a', { href: URL.createObjectURL(new Blob([data], { type })), download: name });
  document.body.append(link); link.click(); link.remove();
}
$('csv').onclick = () => {
  const cell = (v, i) => {
    let s = String(v);
    if (i === 2 || i === 4) s = '\t' + s; // ให้ Excel เก็บเลข 0 เป็นข้อความ
    else if (/^[=+\-@\t\r]/.test(s)) s = "'" + s;
    return '"' + s.replaceAll('"', '""') + '"';
  };
  const text = [HEAD, ...reportRows()].map((r, n) => r.map((v, i) => cell(v, n ? i : -1)).join(',')).join('\r\n');
  download('\ufeff' + text, 'text/csv;charset=utf-8', 'registrations.csv');
};
$('xlsx').onclick = () => run(async () => {
  const book = new ExcelJS.Workbook();
  const sheet = book.addWorksheet('รายชื่อ', { pageSetup: { paperSize: 9, orientation: 'landscape', fitToPage: true, fitToWidth: 1, fitToHeight: 0, printTitlesRow: '2:2' } });
  sheet.addRow([`${TITLE} (${$('filter').value || 'ทุกสถานะ'})`]);
  sheet.mergeCells('A1:G1');
  sheet.addRow(HEAD);
  reportRows().forEach(r => sheet.addRow(r));
  [8, 30, 20, 22, 16, 24, 22].forEach((w, i) => { sheet.getColumn(i + 1).width = w; });
  sheet.eachRow((row, n) => {
    row.height = n === 1 ? 36 : 26;
    row.eachCell({ includeEmpty: true }, c => {
      c.font = { name: 'TH Sarabun New', size: 16, bold: n <= 2 };
      c.alignment = { vertical: 'middle', wrapText: true };
      if (n > 1) c.border = { top: { style: 'thin' }, left: { style: 'thin' }, bottom: { style: 'thin' }, right: { style: 'thin' } };
    });
  });
  download(await book.xlsx.writeBuffer(), 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet', 'registrations.xlsx');
});

/* ---------- เช็กอิน ---------- */
let checking = false, lastToken = '';
function checkin(token) {
  if (checking || !token) return;
  checking = true;
  run(async () => {
    const r = await api('checkin', { token });
    say((r.already ? 'เคยเช็กอินแล้ว: ' : 'เช็กอินสำเร็จ: ') + r.name);
    await load();
    say((r.already ? 'เคยเช็กอินแล้ว: ' : 'เช็กอินสำเร็จ: ') + r.name);
  }).finally(() => { checking = false; });
}
$('checkin').onclick = () => checkin($('token').value.trim());
if (window.Html5QrcodeScanner) {
  new Html5QrcodeScanner('reader', { fps: 10, qrbox: 220 }).render(text => {
    if (!adminToken || text === lastToken) return;
    lastToken = text;
    checkin(text);
    setTimeout(() => { lastToken = ''; }, 5000);
  });
}

STATUSES.forEach(s => $('filter').append(el('option', {}, s)));
$('filter').prepend(el('option', { value: '' }, 'ทุกสถานะ'));
$('filter').value = '';
$('search').oninput = render;
$('filter').onchange = render;
$('reload').onclick = () => run(load);
$('logout').onclick = logout;
$('login').onsubmit = e => {
  e.preventDefault();
  run(async () => {
    ({ adminToken } = await api('login', { password: $('password').value }));
    $('password').value = '';
    sessionStorage.setItem('adminToken', adminToken);
    await load();
  });
};
if (adminToken) run(load);
