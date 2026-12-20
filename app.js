'use strict';
/* Konten Medsos Persagi Sulsel — PWA. Database: Google Sheet (Apps Script). */

const API_URL = (window.APP_CONFIG && window.APP_CONFIG.API_URL) || '';
const API_READY = /^https:\/\/script\.google\.com\//.test(API_URL);
const NAVY = '#0A1F6B', GOLD_D = '#8A6A00', GOLD = '#F0C018', INK = '#1F2D63', MUT = '#4A5680';

/* ---------- Data bingkai (koordinat pada kanvas 1080 px) ---------- */
const GEO = {
  f1: { rect: [90, 360, 900, 520] },
  f2: { rect: [200, 340, 760, 590] },
  f3: { rect: [170, 345, 800, 560] },
  f4: { circle: [560, 715, 440] },
  f5: { rect: [80, 348, 920, 650] },
  s6: { rect: [90, 380, 900, 1190] },
  d4: { circle: [560, 715, 440] },
  d6: { rect: [90, 380, 900, 1190] }
};
const BADGE = { f1: [300, 178], f2: [262, 160], f3: [282, 165], f4: [300, 108], f5: [312, 150], s6: [330, 190], d4: [300, 108], d6: [330, 190] };
const SIZES = { '45': [1080, 1350], '916': [1080, 1920] };

/* ---------- Definisi template ---------- */
const TEMPLATES = {
  pelantikan: {
    label: 'Ucapan Pelantikan', desc: 'Foto, nama, jabatan, periode', frames: ['f4'], photos: 1,
    fields: [
      { id: 'sapaan', label: 'Kalimat pembuka', def: 'Selamat & Sukses' },
      { id: 'sub', label: 'Kalimat kedua', def: 'atas Pelantikan' },
      { id: 'nama', label: 'Nama lengkap & gelar', ph: 'Contoh: Dr. Nama, S.Gz, M.Gizi', req: true },
      { id: 'jabatan', label: 'Jabatan', ph: 'Contoh: Ketua DPC PERSAGI Kota Makassar', req: true },
      { id: 'periode', label: 'Periode', ph: 'Contoh: 2026 – 2031' }
    ]
  },
  dukacita: {
    label: 'Ucapan Duka Cita', desc: 'Foto, nama, keterangan wafat (bingkai tenang)', frames: ['d4'], photos: 1,
    fields: [
      { id: 'sapaan', label: 'Kalimat pembuka', def: 'Turut Berduka Cita' },
      { id: 'sub', label: 'Kalimat kedua', def: 'atas berpulangnya' },
      { id: 'nama', label: 'Nama lengkap & gelar', ph: 'Contoh: Dr. Nama, S.Gz, M.Gizi', req: true },
      { id: 'jabatan', label: 'Keterangan / jabatan', ph: 'Contoh: Anggota DPD PERSAGI Sulsel' },
      { id: 'periode', label: 'Doa / waktu wafat', def: "Inna lillahi wa inna ilaihi raji'un" }
    ]
  },
  haribesar: {
    label: 'Hari Besar', desc: 'Ucapan selamat hari raya / hari besar', frames: ['f3', 'f2', 'f1', 'f5'], photos: 0,
    fields: [
      { id: 'sapaan', label: 'Kalimat pembuka', def: 'Selamat Memperingati' },
      { id: 'judul', label: 'Nama hari besar', ph: 'Contoh: Hari Gizi Nasional', req: true },
      { id: 'pesan', label: 'Pesan singkat', type: 'textarea', ph: 'Pesan 2–3 kalimat dari pengurus' }
    ]
  },
  dokumentasi: {
    label: 'Dokumentasi Kegiatan', desc: '1–4 foto, judul, tanggal, lokasi', frames: ['f5', 'f1', 'f2', 'f3'], photos: 4, flexPhotos: true,
    fields: [
      { id: 'judul', label: 'Judul kegiatan', ph: 'Contoh: Rapat Kerja DPD PERSAGI Sulsel', req: true },
      { id: 'tanggal', label: 'Tanggal', type: 'date' },
      { id: 'lokasi', label: 'Lokasi', ph: 'Contoh: Aula Poltekkes Kemenkes Makassar' }
    ]
  },
  edukasi: {
    label: 'Edukasi Gizi', desc: 'Judul, isi singkat, sumber', frames: ['f5', 'f1', 'f2', 'f3'], photos: 0,
    fields: [
      { id: 'sapaan', label: 'Label atas', def: 'Tahukah kamu?' },
      { id: 'judul', label: 'Judul / pertanyaan', ph: 'Contoh: Kenapa sarapan penting?', req: true },
      { id: 'isi', label: 'Isi edukasi', type: 'textarea', ph: 'Tulis 3–5 kalimat dengan bahasa sederhana', req: true },
      { id: 'sumber', label: 'Sumber / rujukan', ph: 'Contoh: Kemenkes RI, 2024' }
    ]
  }
};
const DEFAULT_CAPTIONS = {
  pelantikan: { caption: 'Selamat dan sukses atas pelantikan {nama} sebagai {jabatan} periode {periode}. Semoga amanah ini dijalankan dengan penuh dedikasi untuk kemajuan profesi gizi dan kesehatan masyarakat di Sulawesi Selatan.', hashtag: '#PERSAGI #PersagiSulsel #AhliGizi #SelamatDanSukses #SulawesiSelatan' },
  dukacita: { caption: "Inna lillahi wa inna ilaihi raji'un. Segenap Pengurus dan Keluarga Besar DPD PERSAGI Sulawesi Selatan turut berduka cita atas berpulangnya {nama} ({jabatan}). Semoga almarhum/almarhumah diampuni segala dosanya, diterima amal ibadahnya, dan ditempatkan di tempat terbaik di sisi-Nya. Semoga keluarga yang ditinggalkan diberi ketabahan dan kekuatan.", hashtag: '#PERSAGI #PersagiSulsel #TurutBerdukaCita #InnalillahiWainnaIlaihiRajiun' },
  haribesar: { caption: 'Segenap Pengurus dan Keluarga Besar DPD PERSAGI Sulawesi Selatan mengucapkan selamat memperingati {judul}. {pesan}', hashtag: '#PERSAGI #PersagiSulsel #AhliGizi #SulawesiSelatan' },
  dokumentasi: { caption: 'Dokumentasi kegiatan {judul}.\n\nTanggal: {tanggal}\nLokasi: {lokasi}\n\nTerima kasih kepada seluruh pihak yang telah berpartisipasi.', hashtag: '#PERSAGI #PersagiSulsel #AhliGizi #KegiatanPersagi' },
  edukasi: { caption: 'Tahukah kamu? {judul}\n\nSimak informasi selengkapnya pada gambar, lalu bagikan kepada keluarga dan sahabat.', hashtag: '#EdukasiGizi #GiziSeimbang #PERSAGI #PersagiSulsel #SehatBergizi' }
};

/* ---------- Util umum ---------- */
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
let toastT;
function toast(m) { const t = $('#toast'); t.textContent = m; t.hidden = false; clearTimeout(toastT); toastT = setTimeout(() => t.hidden = true, 3200); }
function setMsg(id, text, kind) { const e = $(id); e.textContent = text || ''; e.className = 'msg' + (kind ? ' ' + kind : ''); }
function slug(s) { return String(s || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 40) || 'konten'; }
function fmtTgl(v) {
  if (!v) return '';
  const d = new Date(v + 'T00:00:00'); if (isNaN(d)) return v;
  return new Intl.DateTimeFormat('id-ID', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }).format(d);
}
function fmtWaktu(iso) {
  const d = new Date(iso); if (isNaN(d)) return iso || '';
  return new Intl.DateTimeFormat('id-ID', { day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' }).format(d);
}

/* ---------- API ---------- */
const S = { token: localStorage.getItem('pm_token') || '', user: null, lokal: false, cfg: { captions: DEFAULT_CAPTIONS } };
async function api(action, data) {
  if (!API_READY) throw new Error('Aplikasi belum terhubung ke Google Sheet (isi config.js).');
  let res;
  try {
    res = await fetch(API_URL, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify(Object.assign({ action, token: S.token }, data || {})) });
  } catch (e) { throw new Error('Tidak bisa terhubung. Periksa koneksi internet.'); }
  let j; try { j = await res.json(); } catch (e) { throw new Error('Balasan server tidak dikenali. Pastikan deploy Apps Script benar.'); }
  if (!j.ok) { if (j.kode === 'auth') { doLogout(true); } throw new Error(j.pesan || 'Terjadi kesalahan.'); }
  return j;
}

/* ---------- Navigasi ---------- */
const VIEWS = ['login', 'home', 'editor', 'riwayat', 'admin'];
let navStack = [];
function show(v, title, push = true) {
  VIEWS.forEach(x => $('#view-' + x).hidden = x !== v);
  $('#topbar').hidden = v === 'login';
  document.body.classList.toggle('is-login', v === 'login'); document.body.classList.remove('side-open');
  setNav(v, v === 'editor' && typeof E !== 'undefined' && E ? E.key : '');
  $('#topTitle').textContent = title || 'Konten Medsos';
  if (push) navStack.push({ v, title });
  $('#btnBack').hidden = v === 'home' || v === 'login';
  window.scrollTo(0, 0);
}
function goBack() {
  navStack.pop(); const p = navStack.pop() || { v: 'home', title: 'Konten Medsos' };
  show(p.v, p.title);
  if (p.v === 'riwayat') loadRiwayat();
}
$('#btnBack').onclick = goBack;
function setNav(v, key) {
  $$('#side .nav-i').forEach(b => { const n = b.dataset.nav; b.classList.toggle('on', n === 'tpl:' + key && v === 'editor' || n === v && v !== 'editor'); });
}
$('#btnSide').onclick = () => document.body.classList.toggle('side-open');
$('#scrim').onclick = () => document.body.classList.remove('side-open');
$$('#side [data-nav=home]').forEach(b => b.onclick = () => { navStack = []; show('home', 'Konten Medsos'); });

/* ---------- Login ---------- */
$('#loginForm').addEventListener('submit', async e => {
  e.preventDefault(); const b = $('#lgBtn'); b.disabled = true; setMsg('#lgMsg', 'Memeriksa…');
  try {
    const r = await api('login', { username: $('#lgUser').value.trim(), password: $('#lgPass').value });
    S.token = r.token; localStorage.setItem('pm_token', S.token); S.user = r.user; S.lokal = false;
    $('#lgPass').value = ''; setMsg('#lgMsg', ''); await enterApp();
  } catch (err) { setMsg('#lgMsg', err.message, 'err'); }
  b.disabled = false;
});
$('#btnLokal').onclick = () => { S.lokal = true; S.user = { username: 'lokal', nama: 'Mode lokal', role: 'admin' }; enterApp(); };
function doLogout(silent) {
  S.token = ''; S.user = null; localStorage.removeItem('pm_token'); navStack = [];
  show('login', '', false);
  if (!silent) toast('Anda sudah keluar.');
}
$('#menuOut').onclick = () => doLogout();
$('#menuPass').onclick = async () => {
  if (S.lokal) return toast('Tidak tersedia di mode lokal.');
  const lama = prompt('Kata sandi lama:'); if (lama == null) return;
  const baru = prompt('Kata sandi baru (minimal 6 karakter):'); if (baru == null) return;
  try { await api('gantiSandi', { lama, baru }); toast('Kata sandi diubah.'); } catch (e) { toast(e.message); }
};
async function enterApp() {
  $('#menuName').textContent = S.user.nama; $('#menuRole').textContent = S.user.role === 'admin' ? 'Super admin' : 'Tim medsos';
  $('#menuAv').textContent = (S.user.nama || '?').trim().charAt(0).toUpperCase();
  $('#homeHi').textContent = 'Halo, ' + (S.user.nama || '').split(' ')[0] + '!';
  $('#goAdmin').hidden = S.user.role !== 'admin' || S.lokal;
  navStack = []; show('home', 'Konten Medsos');
  if (!S.lokal) { try { const r = await api('config'); if (r.captions) S.cfg.captions = Object.assign({}, DEFAULT_CAPTIONS, r.captions); } catch (e) { /* pakai bawaan */ } }
}
async function boot() {
  buildHome(); preloadFrames();
  if (!API_READY) { $('#btnLokal').hidden = false; setMsg('#lgMsg', 'Aplikasi belum terhubung ke Google Sheet. Isi URL di config.js, atau coba mode lokal.', 'err'); show('login', '', false); return; }
  if (S.token) {
    try { const r = await api('me'); S.user = r.user; await enterApp(); return; } catch (e) { /* ke login */ }
  }
  show('login', '', false);
}

/* ---------- Home ---------- */
const TPL_IC = { pelantikan: '\u{1F3C5}', dukacita: '\u{1F54A}\uFE0F', haribesar: '\u{1F389}', dokumentasi: '\u{1F4F8}', edukasi: '\u{1F957}' };
function buildHome() {
  $('#tplGrid').innerHTML = Object.entries(TEMPLATES).map(([k, t]) => `<button class="tpl" data-k="${k}"><em class="tic">${TPL_IC[k] || '\u{1F5BC}\uFE0F'}</em><b>${esc(t.label)}</b><span>${esc(t.desc)}</span></button>`).join('');
  $$('#tplGrid .tpl').forEach(b => b.onclick = () => openEditor(b.dataset.k));
  $('#sideTpl').innerHTML = Object.entries(TEMPLATES).map(([k, t]) => `<button class="nav-i" data-nav="tpl:${k}"><span class="ic">${TPL_IC[k] || '\u{1F5BC}\uFE0F'}</span><span>${esc(t.label.replace(/^Ucapan /, ''))}</span></button>`).join('');
  $$('#sideTpl .nav-i').forEach(b => b.onclick = () => { navStack = [{ v: 'home', title: 'Konten Medsos' }]; openEditor(b.dataset.nav.slice(4)); });
}
$('#goRiwayat').onclick = () => { navStack = [{ v: 'home', title: 'Konten Medsos' }]; show('riwayat', 'Riwayat'); loadRiwayat(); };
$('#goAdmin').onclick = () => { navStack = [{ v: 'home', title: 'Konten Medsos' }]; show('admin', 'Kelola'); loadAdmin(); };

/* ---------- Bingkai ---------- */
const FR = {};
function preloadFrames() {
  ['f1', 'f2', 'f3', 'f4', 'f5', 's6', 'd4', 'd6'].forEach(k => { const im = new Image(); im.onload = () => { FR[k] = im; if (E) draw(); }; im.src = 'frames/' + k + '.jpg'; });
}

/* ---------- Editor ---------- */
let E = null; // {key, fmt, frame, vals, slots[], active, nSlots}
const cv = $('#cv'), cx = cv.getContext('2d');
function newSlot() { return { img: null, nama: '', zoom: 1, ox: 0, oy: 0 }; }
function openEditor(key, preset) {
  const t = TEMPLATES[key];
  E = { key, fmt: '45', frame: t.frames[0], vals: {}, slots: Array.from({ length: Math.max(t.photos, 0) }, newSlot), active: 0, nSlots: t.flexPhotos ? 3 : t.photos, capEdited: false, badge: true };
  t.fields.forEach(f => E.vals[f.id] = f.def || '');
  if (preset) { Object.assign(E.vals, preset.vals || {}); if (preset.fmt) E.fmt = preset.fmt; if (preset.frame && t.frames.includes(preset.frame)) E.frame = preset.frame; if (preset.nSlots) E.nSlots = preset.nSlots; if (preset.badge === false) E.badge = false; }
  show('editor', t.label);
  buildEditorForm(); syncCaption(true); draw(); setMsg('#edMsg', preset ? 'Data kegiatan dimuat. Pilih ulang foto.' : '');
}
function buildEditorForm() {
  const t = TEMPLATES[E.key];
  $$('#segFormat button').forEach(b => b.classList.toggle('on', b.dataset.f === E.fmt));
  $('#fields').innerHTML = t.fields.map(f => {
    const v = esc(E.vals[f.id]);
    const input = f.type === 'textarea' ? `<textarea data-f="${f.id}" rows="4" placeholder="${esc(f.ph || '')}">${v}</textarea>`
      : `<input data-f="${f.id}" type="${f.type === 'date' ? 'date' : 'text'}" value="${v}" placeholder="${esc(f.ph || '')}">`;
    return `<label>${esc(f.label)}${f.req ? ' *' : ''}${input}</label>`;
  }).join('');
  $$('#fields [data-f]').forEach(i => i.oninput = () => { E.vals[i.dataset.f] = i.value; syncCaption(); draw(); });
  buildFrameList(); buildSlots();
  $('#chkBadge').checked = E.badge !== false;
}
function buildFrameList() {
  const t = TEMPLATES[E.key];
  const many = t.frames.length > 1 && E.fmt === '45';
  $('#frameBox').hidden = !many;
  $('#frameList').innerHTML = t.frames.map(k => `<button data-k="${k}" class="${k === E.frame ? 'on' : ''}" aria-label="Bingkai ${k.slice(1)}"><img src="frames/${k}.jpg" alt=""></button>`).join('');
  $$('#frameList button').forEach(b => b.onclick = () => { E.frame = b.dataset.k; buildFrameList(); draw(); });
}
function buildSlots() {
  const t = TEMPLATES[E.key];
  $('#photoBox').hidden = !t.photos;
  if (!t.photos) return;
  $('#photoLbl').textContent = t.photos > 1 ? 'Foto kegiatan' : 'Foto';
  $('#photoCountRow').hidden = !t.flexPhotos;
  $('#photoCount').value = E.nSlots;
  const n = t.flexPhotos ? E.nSlots : t.photos;
  if (E.active >= n) E.active = 0;
  $('#slots').innerHTML = Array.from({ length: n }, (_, i) => {
    const s = E.slots[i];
    return `<div class="slot ${i === E.active ? 'on' : ''}" data-i="${i}">
      <b>${n > 1 ? 'Foto ' + (i + 1) : 'Foto'}</b><span class="nm">${s.img ? esc(s.nama || 'terpasang') : 'belum dipilih'}</span>
      ${s.img ? '<button class="btn sm" data-a="sel">Atur</button>' : ''}
      <button class="btn sm" data-a="pick">${s.img ? 'Ganti' : 'Pilih'}</button></div>`;
  }).join('');
  $$('#slots .slot').forEach(r => {
    const i = +r.dataset.i;
    r.querySelector('[data-a=pick]').onclick = () => { E.active = i; pickFile(i); };
    const sel = r.querySelector('[data-a=sel]'); if (sel) sel.onclick = () => { E.active = i; buildSlots(); };
  });
  const s = E.slots[E.active];
  $('#adjust').hidden = !(s && s.img);
  if (s && s.img) { $('#adZoom').value = s.zoom; $('#adX').value = s.ox; $('#adY').value = s.oy; }
}
$('#chkBadge').onchange = e => { E.badge = e.target.checked; draw(); };
$('#photoCount').onchange = e => { E.nSlots = +e.target.value; buildSlots(); draw(); };
['adZoom', 'adX', 'adY'].forEach(id => $('#' + id).oninput = () => {
  const s = E.slots[E.active]; if (!s) return;
  s.zoom = +$('#adZoom').value; s.ox = +$('#adX').value; s.oy = +$('#adY').value; draw();
});
let pickIdx = 0;
function pickFile(i) { pickIdx = i; const f = $('#fileIn'); f.value = ''; f.click(); }
$('#fileIn').onchange = async e => {
  const file = e.target.files[0]; if (!file) return;
  try {
    let bmp;
    try { bmp = await createImageBitmap(file, { imageOrientation: 'from-image' }); }
    catch (_) { bmp = await new Promise((ok, no) => { const im = new Image(); im.onload = () => ok(im); im.onerror = no; im.src = URL.createObjectURL(file); }); }
    // perkecil bila terlalu besar (hemat memori)
    const mx = 2400, sc = Math.min(1, mx / Math.max(bmp.width, bmp.height));
    if (sc < 1) { const c = document.createElement('canvas'); c.width = Math.round(bmp.width * sc); c.height = Math.round(bmp.height * sc); c.getContext('2d').drawImage(bmp, 0, 0, c.width, c.height); bmp = c; }
    E.slots[pickIdx] = { img: bmp, nama: file.name, zoom: 1, ox: 0, oy: 0 };
    buildSlots(); draw();
  } catch (err) { toast('Foto tidak bisa dibuka.'); }
};
$$('#segFormat button').forEach(b => b.onclick = () => { E.fmt = b.dataset.f; $$('#segFormat button').forEach(x => x.classList.toggle('on', x === b)); buildFrameList(); draw(); });

/* drag foto dengan mouse di pratinjau (di ponsel gunakan penggeser) */
let drag = null, lastSlots = [];
cv.addEventListener('pointerdown', e => {
  if (e.pointerType !== 'mouse' || !E) return;
  const r = cv.getBoundingClientRect(), px = (e.clientX - r.left) * cv.width / r.width, py = (e.clientY - r.top) * cv.height / r.height;
  const hit = lastSlots.find(s => px >= s.x && px <= s.x + s.w && py >= s.y && py <= s.y + s.h);
  if (!hit || !E.slots[hit.i].img) return;
  E.active = hit.i; buildSlots(); drag = { hit, px, py, ox: E.slots[hit.i].ox, oy: E.slots[hit.i].oy }; cv.setPointerCapture(e.pointerId);
});
cv.addEventListener('pointermove', e => {
  if (!drag) return;
  const r = cv.getBoundingClientRect(), px = (e.clientX - r.left) * cv.width / r.width, py = (e.clientY - r.top) * cv.height / r.height;
  const s = E.slots[drag.hit.i], g = coverGeom(s, drag.hit.w, drag.hit.h);
  const ovx = (g.dw - drag.hit.w) / 2, ovy = (g.dh - drag.hit.h) / 2;
  if (ovx > 0) s.ox = Math.max(-1, Math.min(1, drag.ox - (px - drag.px) / ovx));
  if (ovy > 0) s.oy = Math.max(-1, Math.min(1, drag.oy - (py - drag.py) / ovy));
  $('#adX').value = s.ox; $('#adY').value = s.oy; draw();
});
cv.addEventListener('pointerup', () => drag = null);

/* ---------- Caption ---------- */
function buildCaption() {
  const c = (S.cfg.captions || DEFAULT_CAPTIONS)[E.key] || DEFAULT_CAPTIONS[E.key];
  const v = Object.assign({}, E.vals); if (v.tanggal) v.tanggal = fmtTgl(v.tanggal);
  let txt = (c.caption || '').replace(/\{(\w+)\}/g, (_, k) => (v[k] || '').toString().trim());
  txt = txt.replace(/[ \t]+\n/g, '\n').replace(/ {2,}/g, ' ').replace(/\n{3,}/g, '\n\n').replace(/(Tanggal|Lokasi): *(\n|$)/g, '').trim();
  const tags = (c.hashtag || '').split(/\s+/).filter(Boolean).slice(0, 5).join(' ');
  return txt + (tags ? '\n\n' + tags : '');
}
function syncCaption(force) { if (force || !E.capEdited) $('#caption').value = buildCaption(); }
$('#caption').oninput = () => E.capEdited = true;
$('#btnResetCap').onclick = () => { E.capEdited = false; syncCaption(true); };
$('#btnCopy').onclick = async () => { try { await navigator.clipboard.writeText($('#caption').value); toast('Caption disalin.'); } catch (e) { $('#caption').select(); document.execCommand('copy'); toast('Caption disalin.'); } };

/* ---------- Menggambar ---------- */
function coverGeom(s, w, h) {
  const iw = s.img.width, ih = s.img.height, sc = Math.max(w / iw, h / ih) * s.zoom;
  return { dw: iw * sc, dh: ih * sc };
}
function rr(c, x, y, w, h, r) { c.beginPath(); c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r); c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath(); }
function drawPhoto(c, s, x, y, w, h, o) {
  c.save();
  if (o.circle) { c.beginPath(); c.arc(x + w / 2, y + h / 2, w / 2, 0, Math.PI * 2); c.closePath(); } else rr(c, x, y, w, h, o.r || 0);
  c.clip();
  if (s.img) {
    const g = coverGeom(s, w, h);
    c.drawImage(s.img, x + (w - g.dw) / 2 + s.ox * (g.dw - w) / 2, y + (h - g.dh) / 2 + s.oy * (g.dh - h) / 2, g.dw, g.dh);
  } else {
    c.fillStyle = '#DCE7FA'; c.fillRect(x, y, w, h);
    c.fillStyle = '#5A6690'; c.font = '600 30px Inter, Arial, sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle';
    c.fillText('Pilih foto', x + w / 2, y + h / 2);
  }
  c.restore();
}
function wrap(c, text, maxW) {
  const out = [];
  String(text || '').split('\n').forEach(par => {
    const words = par.split(/\s+/).filter(Boolean); if (!words.length) { out.push(''); return; }
    let line = '';
    words.forEach(w => {
      const t = line ? line + ' ' + w : w;
      if (c.measureText(t).width <= maxW) { line = t; return; }
      if (line) out.push(line);
      if (c.measureText(w).width > maxW) { // pecah kata panjang
        let part = ''; for (const ch of w) { if (c.measureText(part + ch).width > maxW) { out.push(part); part = ch; } else part += ch; } line = part;
      } else line = w;
    });
    out.push(line);
  });
  return out;
}
function fit(c, text, o) {
  const lh = o.lh || 1.25;
  for (let s = o.max; s >= o.min; s -= 2) {
    c.font = o.font(s); const lines = wrap(c, text, o.w);
    if (lines.length <= (o.lines || 99) && lines.length * s * lh <= o.h) return { s, lines, lh: s * lh, h: lines.length * s * lh, font: o.font(s) };
  }
  c.font = o.font(o.min); let lines = wrap(c, text, o.w); const maxL = Math.min(o.lines || 99, Math.max(1, Math.floor(o.h / (o.min * lh))));
  if (lines.length > maxL) { lines = lines.slice(0, maxL); lines[maxL - 1] = lines[maxL - 1].replace(/\s*\S*$/, '') + '…'; }
  return { s: o.min, lines, lh: o.min * lh, h: lines.length * o.min * lh, font: o.font(o.min) };
}
function put(c, f, x, y, align, color) { // gambar hasil fit mulai dari y (atas)
  c.font = f.font; c.fillStyle = color; c.textAlign = align; c.textBaseline = 'middle';
  f.lines.forEach((l, i) => c.fillText(l, x, y + i * f.lh + f.lh / 2));
}
function spaced(c, text, x, y, sp, align, color, font) {
  c.font = font; c.fillStyle = color; c.textBaseline = 'middle'; c.textAlign = 'left';
  const chars = [...text.toUpperCase()]; const ws = chars.map(ch => c.measureText(ch).width + sp); const tot = ws.reduce((a, b) => a + b, 0) - sp;
  let px = align === 'center' ? x - tot / 2 : x;
  chars.forEach((ch, i) => { c.fillText(ch, px, y); px += ws[i]; });
  return tot;
}
const SERIF = s => `700 ${s}px "Playfair Display", Georgia, serif`;
const SANS = (s, w = 500) => `${w} ${s}px Inter, Arial, sans-serif`;
function gridRects(n, x, y, w, h, g) {
  if (n === 1) return [[x, y, w, h]];
  if (n === 2) { if (h >= w * 0.9) { const hh = (h - g) / 2; return [[x, y, w, hh], [x, y + hh + g, w, hh]]; } const ww = (w - g) / 2; return [[x, y, ww, h], [x + ww + g, y, ww, h]]; }
  if (n === 3) { const th = h * 0.56, bw = (w - g) / 2, bh = h - th - g; return [[x, y, w, th], [x, y + th + g, bw, bh], [x + bw + g, y + th + g, bw, bh]]; }
  const ww = (w - g) / 2, hh = (h - g) / 2; return [[x, y, ww, hh], [x + ww + g, y, ww, hh], [x, y + hh + g, ww, hh], [x + ww + g, y + hh + g, ww, hh]];
}
function chordW(cy, R, y, pad) { const d = Math.abs(y - cy); return d >= R ? 0 : 2 * Math.sqrt(R * R - d * d) - pad; }

function render(c, st, preview) {
  const [W, H] = SIZES[st.fmt];
  const duka = st.key === 'dukacita';
  const fk = st.fmt === '916' ? (duka ? 'd6' : 's6') : st.frame;
  c.clearRect(0, 0, W, H);
  if (FR[fk]) c.drawImage(FR[fk], 0, 0, W, H); else { c.fillStyle = '#fff'; c.fillRect(0, 0, W, H); }
  if (st.badge !== false) drawBadge(c, fk);
  if (duka) { c.save(); c.fillStyle = '#111111'; c.beginPath(); c.moveTo(W - 250, 0); c.lineTo(W - 130, 0); c.lineTo(W, 130); c.lineTo(W, 250); c.closePath(); c.fill(); c.restore(); }
  const slots = []; const v = st.vals; const t = st.key;
  const g = GEO[fk];
  if (t === 'pelantikan' || t === 'dukacita') {
    const AC = duka ? '#4A5680' : GOLD_D, RING = duka ? '#8E9AB8' : GOLD;
    const sl = st.slots[0];
    if (st.fmt === '45') {
      const [ccx, ccy, R] = g.circle;
      spaced(c, v.sapaan || '', ccx, ccy - 352, 7, 'center', AC, SANS(30, 700));
      c.font = SERIF(44); c.fillStyle = NAVY; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(v.sub || '', ccx, ccy - 306);
      const pr = 222, py = ccy - 40;
      drawPhoto(c, sl, ccx - pr, py - pr, pr * 2, pr * 2, { circle: true }); slots.push({ i: 0, x: ccx - pr, y: py - pr, w: pr * 2, h: pr * 2 });
      c.lineWidth = 10; c.strokeStyle = RING; c.beginPath(); c.arc(ccx, py, pr + 6, 0, 7); c.stroke();
      c.lineWidth = 3; c.strokeStyle = NAVY; c.beginPath(); c.arc(ccx, py, pr + 14, 0, 7); c.stroke();
      let y = py + pr + 34;
      let f = fit(c, v.nama || '', { font: SERIF, w: Math.min(chordW(ccy, R, y + 45, 50), 740), h: 120, max: 58, min: 30, lines: 2, lh: 1.15 });
      put(c, f, ccx, y, 'center', NAVY); y += f.h + 6;
      f = fit(c, v.jabatan || '', { font: s => SANS(s, 700), w: Math.min(chordW(ccy, R, y + 40, 60), 700), h: 84, max: 36, min: 20, lines: 2, lh: 1.2 });
      put(c, f, ccx, y, 'center', AC); y += f.h + 6;
      if (v.periode) { f = fit(c, (duka ? '' : 'Periode ') + v.periode, { font: s => SANS(s, 500), w: Math.min(chordW(ccy, R, y + 34, 70), 560), h: 44, max: 30, min: 20, lines: 1 }); put(c, f, ccx, y, 'center', MUT); }
    } else {
      const [rx, ry, rw, rh] = g.rect, mx = rx + rw / 2;
      spaced(c, v.sapaan || '', mx, ry + 50, 9, 'center', AC, SANS(34, 700));
      c.font = SERIF(58); c.fillStyle = NAVY; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(v.sub || '', mx, ry + 118);
      const pr = 345, py = ry + 205 + pr;
      drawPhoto(c, sl, mx - pr, py - pr, pr * 2, pr * 2, { circle: true }); slots.push({ i: 0, x: mx - pr, y: py - pr, w: pr * 2, h: pr * 2 });
      c.lineWidth = 11; c.strokeStyle = RING; c.beginPath(); c.arc(mx, py, pr + 6, 0, 7); c.stroke();
      c.lineWidth = 4; c.strokeStyle = NAVY; c.beginPath(); c.arc(mx, py, pr + 16, 0, 7); c.stroke();
      let y = py + pr + 50;
      let f = fit(c, v.nama || '', { font: SERIF, w: rw, h: 150, max: 66, min: 34, lines: 2, lh: 1.15 }); put(c, f, mx, y, 'center', NAVY); y += f.h + 10;
      f = fit(c, v.jabatan || '', { font: s => SANS(s, 700), w: rw, h: 100, max: 40, min: 24, lines: 2, lh: 1.2 }); put(c, f, mx, y, 'center', AC); y += f.h + 8;
      if (v.periode) { f = fit(c, (duka ? '' : 'Periode ') + v.periode, { font: s => SANS(s, 500), w: rw, h: 50, max: 32, min: 22, lines: 1 }); put(c, f, mx, y, 'center', MUT); }
    }
  } else if (t === 'haribesar') {
    const [rx, ry, rw, rh] = g.rect, mx = rx + rw / 2, big = st.fmt === '916';
        const sap = (v.sapaan || '').trim();
    const sapH = sap ? (big ? 54 : 42) : 0;
    const msg = (v.pesan || '').trim();
    const tf = fit(c, v.judul || '', { font: SERIF, w: rw, h: rh * (msg ? 0.42 : 0.7), max: big ? 150 : (msg ? 112 : 132), min: 44, lines: 4, lh: 1.08 });
    const divH = 6, gap1 = sap ? 16 : 0, gap2 = 26, gap3 = msg ? 30 : 0;
    const fixed = sapH + gap1 + tf.h + gap2 + divH + gap3;
    const mf = msg ? fit(c, msg, { font: s => SANS(s, 500), w: rw, h: rh - fixed, max: big ? 44 : 38, min: 22, lines: 10, lh: 1.45 }) : { h: 0, lines: [], lh: 0 };
    let y = ry + Math.max(0, (rh - (fixed + mf.h)) / 2);
    if (sap) { spaced(c, sap, mx, y + sapH / 2, big ? 9 : 7, 'center', GOLD_D, SANS(big ? 32 : 28, 700)); y += sapH + gap1; }
    put(c, tf, mx, y, 'center', NAVY); y += tf.h + gap2;
    c.fillStyle = GOLD; c.fillRect(mx - 60, y, 120, divH); y += divH + gap3;
    if (msg) put(c, mf, mx, y, 'center', INK);
  } else if (t === 'edukasi') {
    const [rx, ry, rw, rh] = g.rect, big = st.fmt === '916';
    let y = ry;
    const sap = (v.sapaan || '').trim();
    if (sap) { spaced(c, sap, rx, y + 20, 7, 'left', GOLD_D, SANS(big ? 32 : 28, 700)); y += 56; }
    const src = (v.sumber || '').trim();
    const srcH = src ? 44 : 0;
    const tf = fit(c, v.judul || '', { font: SERIF, w: rw, h: rh * 0.34, max: big ? 104 : 76, min: 38, lines: 4, lh: 1.1 });
    put(c, tf, rx, y, 'left', NAVY); y += tf.h + 18;
    c.fillStyle = GOLD; c.fillRect(rx, y, 120, 6); y += 30;
    const bf = fit(c, v.isi || '', { font: s => SANS(s, 500), w: rw, h: ry + rh - y - srcH, max: big ? 54 : 36, min: 20, lines: 20, lh: 1.5 });
    put(c, bf, rx, y, 'left', INK);
    if (src) { c.font = `italic 500 ${big ? 26 : 22}px Inter, Arial, sans-serif`; c.fillStyle = MUT; c.textAlign = 'left'; c.textBaseline = 'middle'; c.fillText(fitOne(c, 'Sumber: ' + src, rw), rx, Math.min(y + bf.h + 34, ry + rh - 14)); }
  } else if (t === 'dokumentasi') {
    const [rx, ry, rw, rh] = g.rect, big = st.fmt === '916', mx = rx + rw / 2;
    const n = st.nSlots;
    const tf = fit(c, v.judul || '', { font: SERIF, w: rw, h: big ? 190 : (rh > 600 ? 150 : 110), max: big ? 66 : 54, min: 30, lines: 2, lh: 1.12 });
    put(c, tf, mx, ry, 'center', NAVY);
    const info = [fmtTgl(v.tanggal), (v.lokasi || '').trim()].filter(Boolean).join('   •   ');
    const infoF = info ? fit(c, info, { font: s => SANS(s, 600), w: rw, h: 80, max: big ? 32 : 28, min: 18, lines: 2, lh: 1.3 }) : { h: 0, lines: [], lh: 0 };
    const top = ry + tf.h + 16, bot = ry + rh - (infoF.h ? infoF.h + 16 : 0);
    const rects = gridRects(n, rx, top, rw, bot - top, 14);
    rects.forEach((r, i) => { drawPhoto(c, st.slots[i] || newSlot(), r[0], r[1], r[2], r[3], { r: 16 }); slots.push({ i, x: r[0], y: r[1], w: r[2], h: r[3] }); });
    if (infoF.h) put(c, infoF, mx, bot + 16, 'center', NAVY);
  }
  return slots;
}
function drawBadge(c, fk) {
  const [bx, by] = BADGE[fk]; const l1 = 'DPD PERSAGI', l2 = 'SULAWESI SELATAN';
  const m = (t, font, sp) => { c.font = font; return [...t].reduce((a, ch) => a + c.measureText(ch).width + sp, -sp); };
  const f1 = SANS(30, 800), f2 = SANS(21, 700), w1 = m(l1, f1, 4), w2 = m(l2, f2, 3.5);
  const w = Math.max(w1, w2) + 48, h = 86;
  c.save(); c.shadowColor = 'rgba(10,31,107,.35)'; c.shadowBlur = 12; c.shadowOffsetY = 3;
  rr(c, bx, by - h / 2, w, h, 16); c.fillStyle = NAVY; c.fill(); c.restore();
  const AC2 = fk[0] === 'd' ? '#C9D1E6' : GOLD;
  c.lineWidth = 2.5; c.strokeStyle = AC2; rr(c, bx + 1, by - h / 2 + 1, w - 2, h - 2, 15); c.stroke();
  const line = (t, font, sp, y, col) => { c.font = font; c.fillStyle = col; c.textBaseline = 'middle'; c.textAlign = 'left'; const tw = m(t, font, sp); let x = bx + (w - tw) / 2; [...t].forEach(ch => { c.fillText(ch, x, y); x += c.measureText(ch).width + sp; }); };
  line(l1, f1, 4, by - 16, '#FFFFFF'); line(l2, f2, 3.5, by + 20, AC2);
}
function fitOne(c, text, w) { if (c.measureText(text).width <= w) return text; let t = text; while (t.length > 3 && c.measureText(t + '…').width > w) t = t.slice(0, -1); return t + '…'; }

let raf = 0;
function draw() {
  if (!E) return;
  cancelAnimationFrame(raf);
  raf = requestAnimationFrame(() => {
    const [W, H] = SIZES[E.fmt]; if (cv.width !== W || cv.height !== H) { cv.width = W; cv.height = H; }
    lastSlots = render(cx, E, true);
    $('#pvHint').textContent = TEMPLATES[E.key].photos ? 'Atur posisi foto dengan penggeser di bawah (di komputer bisa digeser langsung).' : '';
  });
}
async function ensureFonts() {
  try { await Promise.all([document.fonts.load('700 40px "Playfair Display"'), document.fonts.load('500 30px Inter'), document.fonts.load('700 30px Inter'), document.fonts.load('italic 500 22px Inter')]); } catch (e) { /* fallback */ }
}

/* ---------- Ekspor / simpan ---------- */
function validate() {
  const t = TEMPLATES[E.key], miss = [];
  t.fields.forEach(f => { if (f.req && !String(E.vals[f.id] || '').trim()) miss.push(f.label); });
  if (E.key === 'pelantikan' && !E.slots[0].img) miss.push('Foto');
  if (E.key === 'dokumentasi') for (let i = 0; i < E.nSlots; i++) if (!E.slots[i] || !E.slots[i].img) miss.push('Foto ' + (i + 1));
  return miss;
}
async function renderFinal() {
  await ensureFonts();
  const [W, H] = SIZES[E.fmt]; const c = document.createElement('canvas'); c.width = W; c.height = H;
  render(c.getContext('2d'), E, false); return c;
}
const toBlob = (c, type, q) => new Promise(r => c.toBlob(r, type, q));
function fname(ext) { return `persagi-${E.key}-${slug(E.vals.judul || E.vals.nama)}-${E.fmt === '45' ? '4x5' : '9x16'}.${ext}`; }
function guard() { const m = validate(); if (m.length) { setMsg('#edMsg', 'Lengkapi dulu: ' + m.join(', ') + '.', 'err'); return false; } setMsg('#edMsg', ''); return true; }
$('#btnDl').onclick = async () => {
  if (!guard()) return; const c = await renderFinal(); const b = await toBlob(c, 'image/png');
  const a = document.createElement('a'); a.href = URL.createObjectURL(b); a.download = fname('png'); document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 4000);
};
$('#btnShare').onclick = async () => {
  if (!guard()) return; const c = await renderFinal(); const b = await toBlob(c, 'image/png');
  const file = new File([b], fname('png'), { type: 'image/png' });
  if (navigator.canShare && navigator.canShare({ files: [file] })) { try { await navigator.share({ files: [file], text: $('#caption').value }); } catch (e) { /* dibatalkan */ } }
  else toast('Perangkat ini tidak mendukung Bagikan. Gunakan Unduh PNG.');
};
$('#btnSave').onclick = async () => {
  if (!guard()) return;
  if (S.lokal) return setMsg('#edMsg', 'Mode lokal tidak menyimpan ke Drive. Gunakan Unduh PNG.', 'err');
  const btn = $('#btnSave'); btn.disabled = true; setMsg('#edMsg', 'Menyimpan ke Drive…');
  try {
    const c = await renderFinal();
    const full = (await toBlob(c, 'image/jpeg', 0.92));
    const b64 = await new Promise(r => { const fr = new FileReader(); fr.onload = () => r(String(fr.result).split(',')[1]); fr.readAsDataURL(full); });
    const th = document.createElement('canvas'); th.width = 240; th.height = Math.round(240 * c.height / c.width); th.getContext('2d').drawImage(c, 0, 0, th.width, th.height);
    const thumb = th.toDataURL('image/jpeg', 0.6).split(',')[1];
    const data = { vals: E.vals, fmt: E.fmt, frame: E.frame, nSlots: E.nSlots, badge: E.badge };
    const r = await api('simpan', { jenis: E.key, judul: E.vals.judul || E.vals.nama || '', format: E.fmt, caption: $('#caption').value, namaFile: fname('jpg'), gambar: b64, thumb, data: JSON.stringify(data) });
    setMsg('#edMsg', 'Tersimpan ke Drive dan riwayat. ' + (r.url ? '' : ''), 'ok'); toast('Tersimpan.');
  } catch (e) { setMsg('#edMsg', e.message, 'err'); }
  btn.disabled = false;
};

/* ---------- Riwayat ---------- */
let RW = [];
async function loadRiwayat() {
  const list = $('#rwList'); list.innerHTML = ''; setMsg('#rwMsg', 'Memuat…');
  $('#rwFilter').hidden = true;
  if (S.lokal) { setMsg('#rwMsg', 'Riwayat tidak tersedia di mode lokal.'); return; }
  try { const r = await api('riwayat'); RW = r.rows || []; setMsg('#rwMsg', RW.length ? '' : 'Belum ada riwayat.'); renderRiwayat(); } catch (e) { setMsg('#rwMsg', e.message, 'err'); }
}
function renderRiwayat() {
  const admin = S.user.role === 'admin';
  const users = [...new Set(RW.map(r => r.username))];
  if (admin && users.length > 1) { const sel = $('#rwUser'), cur = sel.value; sel.innerHTML = '<option value="">Semua pengguna</option>' + users.map(u => `<option ${u === cur ? 'selected' : ''}>${esc(u)}</option>`).join(''); $('#rwFilter').hidden = false; sel.onchange = renderRiwayat; }
  const f = admin ? $('#rwUser').value : '';
  const rows = RW.filter(r => !f || r.username === f);
  $('#rwList').innerHTML = rows.map(r => `<div class="rw" data-id="${esc(r.id)}">
    <div class="th">${r.thumb ? `<img alt="" src="data:image/jpeg;base64,${r.thumb}">` : 'tanpa pratinjau'}</div>
    <div class="bd"><b>${esc(TEMPLATES[r.jenis] ? TEMPLATES[r.jenis].label : r.jenis)}</b>
      <span>${esc(r.judul)}</span>
      <span class="muted small">${esc(fmtWaktu(r.waktu))} · ${r.format === '45' ? 'Feed 4:5' : 'Story 9:16'}${admin ? ' · ' + esc(r.nama || r.username) : ''}</span>
      <div class="row-btns">
        ${r.fileUrl ? `<a class="btn sm" href="${esc(r.fileUrl)}" target="_blank" rel="noopener">Buka</a>` : ''}
        <button class="btn sm" data-a="cap">Salin caption</button>
        <button class="btn sm" data-a="dup">Duplikat</button>
        <button class="btn sm danger" data-a="del">Hapus</button>
      </div></div></div>`).join('');
  $$('#rwList .rw').forEach(card => {
    const r = RW.find(x => x.id === card.dataset.id);
    card.querySelector('[data-a=cap]').onclick = async () => { try { await navigator.clipboard.writeText(r.caption || ''); toast('Caption disalin.'); } catch (e) { toast('Gagal menyalin.'); } };
    card.querySelector('[data-a=dup]').onclick = () => { let d = {}; try { d = JSON.parse(r.data || '{}'); } catch (e) { } if (!TEMPLATES[r.jenis]) return; openEditor(r.jenis, d); };
    card.querySelector('[data-a=del]').onclick = async () => { if (!confirm('Hapus dari riwayat? (File di Drive tidak ikut terhapus)')) return; try { await api('hapusRiwayat', { id: r.id }); RW = RW.filter(x => x.id !== r.id); renderRiwayat(); toast('Dihapus.'); } catch (e) { toast(e.message); } };
  });
}

/* ---------- Admin ---------- */
$$('#segAdmin button').forEach(b => b.onclick = () => { $$('#segAdmin button').forEach(x => x.classList.toggle('on', x === b)); $('#admAkun').hidden = b.dataset.t !== 'akun'; $('#admCaption').hidden = b.dataset.t !== 'caption'; });
async function loadAdmin() { await Promise.all([loadUsers(), loadCaptions()]); }
async function loadUsers() {
  try {
    const r = await api('users');
    $('#userList').innerHTML = r.users.map(u => `<div class="usr" data-u="${esc(u.username)}"><div><b>${esc(u.nama)}</b> <span class="muted">@${esc(u.username)}</span><span class="tag">${u.role === 'admin' ? 'Super admin' : 'Tim medsos'}</span>${u.aktif ? '' : '<span class="tag off">Nonaktif</span>'}</div>
      <div class="row-btns"><button class="btn sm" data-a="pw">Reset sandi</button><button class="btn sm" data-a="role">Jadikan ${u.role === 'admin' ? 'tim' : 'admin'}</button><button class="btn sm ${u.aktif ? 'danger' : ''}" data-a="act">${u.aktif ? 'Nonaktifkan' : 'Aktifkan'}</button></div></div>`).join('');
    $$('#userList .usr').forEach(card => {
      const u = r.users.find(x => x.username === card.dataset.u);
      const save = async (patch, ok) => { try { await api('simpanUser', Object.assign({ username: u.username, nama: u.nama, role: u.role, aktif: u.aktif }, patch)); toast(ok); loadUsers(); } catch (e) { toast(e.message); } };
      card.querySelector('[data-a=pw]').onclick = () => { const p = prompt('Kata sandi baru untuk @' + u.username + ' (min. 6 karakter):'); if (p) save({ password: p }, 'Kata sandi direset.'); };
      card.querySelector('[data-a=role]').onclick = () => save({ role: u.role === 'admin' ? 'tim' : 'admin' }, 'Peran diubah.');
      card.querySelector('[data-a=act]').onclick = () => save({ aktif: !u.aktif }, u.aktif ? 'Akun dinonaktifkan.' : 'Akun diaktifkan.');
    });
  } catch (e) { $('#userList').textContent = e.message; }
}
$('#formUser').addEventListener('submit', async e => {
  e.preventDefault();
  try { await api('simpanUser', { baru: true, username: $('#nuUser').value.trim().toLowerCase(), nama: $('#nuNama').value.trim(), role: $('#nuRole').value, password: $('#nuPass').value, aktif: true }); toast('Akun ditambahkan.'); e.target.reset(); loadUsers(); } catch (err) { toast(err.message); }
});
async function loadCaptions() {
  let caps = S.cfg.captions; try { const r = await api('config'); if (r.captions) caps = Object.assign({}, DEFAULT_CAPTIONS, r.captions); } catch (e) { }
  $('#capList').innerHTML = Object.entries(TEMPLATES).map(([k, t]) => `<div class="cap" data-k="${k}"><b>${esc(t.label)}</b>
    <textarea rows="5" data-c="caption">${esc((caps[k] || DEFAULT_CAPTIONS[k]).caption)}</textarea>
    <label>Hashtag (maks. 5)<input data-c="hashtag" value="${esc((caps[k] || DEFAULT_CAPTIONS[k]).hashtag)}"></label>
    <div><button class="btn sm primary" data-a="save">Simpan</button></div></div>`).join('');
  $$('#capList .cap').forEach(card => card.querySelector('[data-a=save]').onclick = async () => {
    const hashtag = card.querySelector('[data-c=hashtag]').value.trim();
    if (hashtag.split(/\s+/).filter(Boolean).length > 5) return toast('Hashtag maksimal 5.');
    try { await api('simpanCaption', { jenis: card.dataset.k, caption: card.querySelector('[data-c=caption]').value, hashtag }); S.cfg.captions[card.dataset.k] = { caption: card.querySelector('[data-c=caption]').value, hashtag }; toast('Caption disimpan.'); } catch (e) { toast(e.message); }
  });
}

/* ---------- PWA ---------- */
let deferred; window.addEventListener('beforeinstallprompt', e => { e.preventDefault(); deferred = e; $('#btnInstall').hidden = false; });
$('#btnInstall').onclick = async () => { if (!deferred) return; deferred.prompt(); await deferred.userChoice; deferred = null; $('#btnInstall').hidden = true; };
if ('serviceWorker' in navigator) window.addEventListener('load', () => navigator.serviceWorker.register('sw.js').catch(() => { }));

ensureFonts().then(boot);
// untuk pengujian
window.__app = { render, S, TEMPLATES, openEditor, SIZES };
