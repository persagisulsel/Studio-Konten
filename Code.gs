/**
 * Konten Medsos Persagi Sulsel — backend Google Apps Script.
 * Pasang di Google Sheet (Extensions > Apps Script), jalankan setupAwal() sekali, lalu Deploy > Web app.
 */

// ====== UBAH SEBELUM setupAwal() ======
const ADMIN_USERNAME = 'admin';
const ADMIN_NAMA = 'Super Admin';
const ADMIN_PASSWORD_AWAL = 'GantiSandiIni123';   // segera ganti lewat menu Akun > Ganti sandi
const NAMA_FOLDER_DRIVE = 'Konten Medsos Persagi Sulsel';
// ======================================

const SHEETS = {
  users: ['username', 'nama', 'role', 'salt', 'hash', 'aktif', 'dibuat'],
  caption: ['jenis', 'caption', 'hashtag'],
  riwayat: ['id', 'waktu', 'username', 'nama', 'jenis', 'judul', 'format', 'fileId', 'fileUrl', 'caption', 'thumb', 'data']
};
const DEFAULT_CAPTIONS = [
  ['pelantikan', 'Selamat dan sukses atas pelantikan {nama} sebagai {jabatan} periode {periode}. Semoga amanah ini dijalankan dengan penuh dedikasi untuk kemajuan profesi gizi dan kesehatan masyarakat di Sulawesi Selatan.', '#PERSAGI #PersagiSulsel #AhliGizi #SelamatDanSukses #SulawesiSelatan'],
  ['haribesar', 'Segenap Pengurus dan Keluarga Besar DPD PERSAGI Sulawesi Selatan mengucapkan selamat memperingati {judul}. {pesan}', '#PERSAGI #PersagiSulsel #AhliGizi #SulawesiSelatan'],
  ['dokumentasi', 'Dokumentasi kegiatan {judul}.\n\nTanggal: {tanggal}\nLokasi: {lokasi}\n\nTerima kasih kepada seluruh pihak yang telah berpartisipasi.', '#PERSAGI #PersagiSulsel #AhliGizi #KegiatanPersagi'],
  ['edukasi', 'Tahukah kamu? {judul}\n\nSimak informasi selengkapnya pada gambar, lalu bagikan kepada keluarga dan sahabat.', '#EdukasiGizi #GiziSeimbang #PERSAGI #PersagiSulsel #SehatBergizi']
];
const TOKEN_HARI = 14;

/* ---------- Setup ---------- */
function setupAwal() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  Object.keys(SHEETS).forEach(n => {
    let sh = ss.getSheetByName(n) || ss.insertSheet(n);
    if (sh.getLastRow() === 0) { sh.appendRow(SHEETS[n]); sh.setFrozenRows(1); }
  });
  const props = PropertiesService.getScriptProperties();
  if (!props.getProperty('SECRET')) props.setProperty('SECRET', Utilities.getUuid() + Utilities.getUuid());
  const us = ss.getSheetByName('users');
  if (us.getLastRow() < 2) buatUser_(ADMIN_USERNAME, ADMIN_NAMA, 'admin', ADMIN_PASSWORD_AWAL);
  const cs = ss.getSheetByName('caption');
  if (cs.getLastRow() < 2) DEFAULT_CAPTIONS.forEach(r => cs.appendRow(r));
  folderDrive_();
  const s1 = ss.getSheetByName('Sheet1') || ss.getSheetByName('Sheet 1') || ss.getSheetByName('Lembar1');
  if (s1 && s1.getLastRow() === 0 && ss.getSheets().length > 1) ss.deleteSheet(s1);
  Logger.log('Selesai. Admin: ' + ADMIN_USERNAME + ' / ' + ADMIN_PASSWORD_AWAL);
}

/* ---------- Entry ---------- */
function doGet() { return json_({ ok: true, pesan: 'API Konten Medsos Persagi Sulsel aktif.' }); }
function doPost(e) {
  try {
    const b = JSON.parse(e.postData.contents || '{}');
    const act = b.action;
    if (act === 'login') return json_(login_(b));
    const u = verifikasi_(b.token);
    if (!u) return json_({ ok: false, kode: 'auth', pesan: 'Sesi berakhir. Silakan masuk lagi.' });
    switch (act) {
      case 'me': return json_({ ok: true, user: pub_(u) });
      case 'config': return json_({ ok: true, captions: ambilCaption_() });
      case 'gantiSandi': return json_(gantiSandi_(u, b));
      case 'simpan': return json_(simpan_(u, b));
      case 'riwayat': return json_(riwayat_(u));
      case 'hapusRiwayat': return json_(hapusRiwayat_(u, b));
      case 'users': adminSaja_(u); return json_({ ok: true, users: semuaUser_().map(pub_) });
      case 'simpanUser': adminSaja_(u); return json_(simpanUser_(u, b));
      case 'simpanCaption': adminSaja_(u); return json_(simpanCaption_(b));
    }
    return json_({ ok: false, pesan: 'Aksi tidak dikenal.' });
  } catch (err) {
    return json_({ ok: false, pesan: String(err.message || err) });
  }
}
function json_(o) { return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON); }
function adminSaja_(u) { if (u.role !== 'admin') throw new Error('Khusus super admin.'); }
function sh_(n) { return SpreadsheetApp.getActiveSpreadsheet().getSheetByName(n); }

/* ---------- Pengguna & sandi ---------- */
function hash_(salt, pass) {
  let d = salt + '|' + pass;
  for (let i = 0; i < 600; i++) d = Utilities.base64Encode(Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, d + salt));
  return d;
}
function semuaUser_() {
  const v = sh_('users').getDataRange().getValues(); const h = v.shift();
  return v.map((r, i) => { const o = {}; h.forEach((k, j) => o[k] = r[j]); o.aktif = o.aktif === true || String(o.aktif).toUpperCase() === 'TRUE'; o._row = i + 2; return o; });
}
function cariUser_(un) { un = String(un || '').toLowerCase(); return semuaUser_().filter(u => String(u.username).toLowerCase() === un)[0] || null; }
function pub_(u) { return { username: u.username, nama: u.nama, role: u.role, aktif: u.aktif }; }
function buatUser_(username, nama, role, pass) {
  const salt = Utilities.getUuid();
  sh_('users').appendRow([String(username).toLowerCase(), nama, role, salt, hash_(salt, pass), true, new Date().toISOString()]);
}
function login_(b) {
  Utilities.sleep(400);
  const u = cariUser_(b.username);
  if (!u || !u.aktif || hash_(u.salt, String(b.password || '')) !== u.hash) return { ok: false, pesan: 'Nama pengguna atau kata sandi salah.' };
  return { ok: true, token: buatToken_(u.username), user: pub_(u) };
}
function gantiSandi_(u, b) {
  if (String(b.baru || '').length < 6) throw new Error('Kata sandi baru minimal 6 karakter.');
  if (hash_(u.salt, String(b.lama || '')) !== u.hash) throw new Error('Kata sandi lama salah.');
  const salt = Utilities.getUuid(); const sh = sh_('users');
  sh.getRange(u._row, 4, 1, 2).setValues([[salt, hash_(salt, b.baru)]]);
  return { ok: true };
}
function simpanUser_(admin, b) {
  const lock = LockService.getScriptLock(); lock.waitLock(20000);
  try {
    const un = String(b.username || '').toLowerCase().trim();
    if (!/^[a-z0-9._-]{3,30}$/.test(un)) throw new Error('Nama pengguna 3–30 karakter (huruf, angka, titik, strip).');
    const role = b.role === 'admin' ? 'admin' : 'tim';
    const ada = cariUser_(un);
    if (b.baru) {
      if (ada) throw new Error('Nama pengguna sudah dipakai.');
      if (String(b.password || '').length < 6) throw new Error('Kata sandi minimal 6 karakter.');
      buatUser_(un, String(b.nama || un).trim(), role, b.password); return { ok: true };
    }
    if (!ada) throw new Error('Akun tidak ditemukan.');
    const aktif = b.aktif !== false;
    const admins = semuaUser_().filter(x => x.role === 'admin' && x.aktif && x.username !== un).length;
    if ((role !== 'admin' || !aktif) && ada.role === 'admin' && ada.aktif && admins === 0) throw new Error('Harus tersisa minimal satu super admin aktif.');
    const sh = sh_('users');
    sh.getRange(ada._row, 2, 1, 2).setValues([[String(b.nama || ada.nama), role]]);
    sh.getRange(ada._row, 6).setValue(aktif);
    if (b.password) {
      if (String(b.password).length < 6) throw new Error('Kata sandi minimal 6 karakter.');
      const salt = Utilities.getUuid(); sh.getRange(ada._row, 4, 1, 2).setValues([[salt, hash_(salt, b.password)]]);
    }
    return { ok: true };
  } finally { lock.releaseLock(); }
}

/* ---------- Token (HMAC) ---------- */
function secret_() { return PropertiesService.getScriptProperties().getProperty('SECRET'); }
function sign_(s) { return Utilities.base64EncodeWebSafe(Utilities.computeHmacSha256Signature(s, secret_())); }
function buatToken_(un) {
  const p = Utilities.base64EncodeWebSafe(un + '|' + (Date.now() + TOKEN_HARI * 864e5));
  return p + '.' + sign_(p);
}
function verifikasi_(t) {
  if (!t || t.indexOf('.') < 0) return null;
  const [p, s] = t.split('.');
  if (sign_(p) !== s) return null;
  const [un, exp] = Utilities.newBlob(Utilities.base64DecodeWebSafe(p)).getDataAsString().split('|');
  if (Date.now() > Number(exp)) return null;
  const u = cariUser_(un); return u && u.aktif ? u : null;
}

/* ---------- Caption ---------- */
function ambilCaption_() {
  const v = sh_('caption').getDataRange().getValues(); v.shift(); const o = {};
  v.forEach(r => { if (r[0]) o[r[0]] = { caption: r[1], hashtag: r[2] }; }); return o;
}
function simpanCaption_(b) {
  const tags = String(b.hashtag || '').trim().split(/\s+/).filter(Boolean);
  if (tags.length > 5) throw new Error('Hashtag maksimal 5.');
  const sh = sh_('caption'); const v = sh.getDataRange().getValues();
  for (let i = 1; i < v.length; i++) if (v[i][0] === b.jenis) { sh.getRange(i + 1, 2, 1, 2).setValues([[b.caption, tags.join(' ')]]); return { ok: true }; }
  sh.appendRow([b.jenis, b.caption, tags.join(' ')]); return { ok: true };
}

/* ---------- Riwayat & Drive ---------- */
function folderDrive_() {
  const p = PropertiesService.getScriptProperties(); let id = p.getProperty('FOLDER_ID');
  if (id) { try { return DriveApp.getFolderById(id); } catch (e) { } }
  const it = DriveApp.getFoldersByName(NAMA_FOLDER_DRIVE);
  const f = it.hasNext() ? it.next() : DriveApp.createFolder(NAMA_FOLDER_DRIVE);
  p.setProperty('FOLDER_ID', f.getId()); return f;
}
function simpan_(u, b) {
  if (!b.gambar) throw new Error('Gambar kosong.');
  const jenis = String(b.jenis || '').replace(/[^a-z]/g, '');
  const nama = String(b.namaFile || 'konten.jpg').replace(/[^a-zA-Z0-9._-]/g, '_').slice(0, 90);
  const blob = Utilities.newBlob(Utilities.base64Decode(b.gambar), 'image/jpeg', nama);
  const file = folderDrive_().createFile(blob);
  try { file.setSharing(DriveApp.Access.ANYONE_WITH_LINK, DriveApp.Permission.VIEW); } catch (e) { /* kebijakan domain */ }
  const id = Utilities.getUuid().slice(0, 8);
  const thumb = String(b.thumb || '').length < 45000 ? String(b.thumb || '') : '';
  const lock = LockService.getScriptLock(); lock.waitLock(20000);
  try {
    sh_('riwayat').appendRow([id, new Date().toISOString(), u.username, u.nama, jenis, String(b.judul || '').slice(0, 200), b.format === '916' ? '916' : '45', file.getId(), file.getUrl(), String(b.caption || '').slice(0, 5000), thumb, String(b.data || '').slice(0, 20000)]);
  } finally { lock.releaseLock(); }
  return { ok: true, id: id, url: file.getUrl() };
}
function riwayat_(u) {
  const v = sh_('riwayat').getDataRange().getValues(); const h = v.shift();
  let rows = v.map(r => { const o = {}; h.forEach((k, j) => o[k] = r[j]); return o; });
  if (u.role !== 'admin') rows = rows.filter(r => r.username === u.username);
  rows.sort((a, b) => String(b.waktu).localeCompare(String(a.waktu)));
  return { ok: true, rows: rows.slice(0, 200) };
}
function hapusRiwayat_(u, b) {
  const sh = sh_('riwayat'); const v = sh.getDataRange().getValues();
  for (let i = 1; i < v.length; i++) if (String(v[i][0]) === String(b.id)) {
    if (u.role !== 'admin' && v[i][2] !== u.username) throw new Error('Tidak diizinkan.');
    sh.deleteRow(i + 1); return { ok: true };
  }
  return { ok: true };
}
