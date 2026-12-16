'use strict';
/* Pengingat Obat & Jurnal Mood — semua data disimpan lokal di perangkat (localStorage). */
const LS = 'obatmood.v1';
const $ = (s, el = document) => el.querySelector(s);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const pad = n => String(n).padStart(2, '0');
const ymd = d => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const hm = d => `${pad(d.getHours())}:${pad(d.getMinutes())}`;
const uid = () => Math.random().toString(36).slice(2, 9) + Date.now().toString(36).slice(-4);
const HARI = ['Minggu', 'Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu'];
const BULAN = ['Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni', 'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'];
const parseYmd = s => { const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d); };
const fmtTgl = s => { const d = parseYmd(s); return `${HARI[d.getDay()]}, ${d.getDate()} ${BULAN[d.getMonth()]} ${d.getFullYear()}`; };
const fmtTglPendek = s => { const d = parseYmd(s); return `${d.getDate()} ${BULAN[d.getMonth()]}`; };

const MOODS = [
  { v: 1, e: '😞', l: 'Sangat turun', d: 'Depresi berat / sangat murung' },
  { v: 2, e: '😔', l: 'Turun', d: 'Murung, lesu' },
  { v: 3, e: '😕', l: 'Agak turun', d: 'Sedikit di bawah biasanya' },
  { v: 4, e: '🙂', l: 'Stabil', d: 'Normal / stabil' },
  { v: 5, e: '😄', l: 'Agak naik', d: 'Sedikit di atas biasanya' },
  { v: 6, e: '🤩', l: 'Naik', d: 'Sangat bersemangat, pikiran melompat (hipomanik)' },
  { v: 7, e: '⚡', l: 'Sangat naik', d: 'Manik: tidur sedikit, impulsif, sulit berhenti' },
];

/* ---------- state ---------- */
const defaults = () => ({
  meds: [], logs: {}, journal: {},
  settings: { notif: true, sound: true, snooze: 10, maxRepeat: 6, journalTime: '21:00', journalRemind: true, motivasi: true },
});
let S = load();
function load() {
  try { const o = JSON.parse(localStorage.getItem(LS)); if (o) { const d = defaults(); return { ...d, ...o, settings: { ...d.settings, ...(o.settings || {}) } }; } } catch (e) { }
  return defaults();
}
function save() { try { localStorage.setItem(LS, JSON.stringify(S)); } catch (e) { toast('Gagal menyimpan: penyimpanan penuh/terblokir'); } scheduleNative(); }

/* ---------- jadwal ---------- */
const doseKey = (date, medId, time) => `${date}|${medId}|${time}`;
function dosesFor(date) {
  const out = [];
  for (const m of S.meds) {
    if (!m.active) continue;
    if (m.start && date < m.start) continue;
    if (m.days && m.days.length && !m.days.includes(parseYmd(date).getDay())) continue;
    for (const t of m.times) out.push({ key: doseKey(date, m.id, t), date, time: t, med: m, log: S.logs[doseKey(date, m.id, t)] });
  }
  return out.sort((a, b) => a.time.localeCompare(b.time) || a.med.name.localeCompare(b.med.name));
}
const dueMs = d => { const [h, mi] = d.time.split(':').map(Number); const x = parseYmd(d.date); x.setHours(h, mi, 0, 0); return x.getTime(); };
function setLog(key, status) {
  if (status) S.logs[key] = { status, at: new Date().toISOString() }; else delete S.logs[key];
  save();
}

/* ---------- UI utils ---------- */
let tab = 'today', toastT;
function toast(msg) { const t = $('#toast'); t.textContent = msg; t.hidden = false; clearTimeout(toastT); toastT = setTimeout(() => t.hidden = true, 2600); }
function go(t) {
  tab = t;
  document.querySelectorAll('#tabs button').forEach(b => b.classList.toggle('on', b.dataset.tab === t));
  render(); window.scrollTo(0, 0);
}
function render() { ({ today: vToday, meds: vMeds, journal: vJournal, report: vReport, settings: vSettings })[tab](); updateBanner(); }
const view = () => $('#view');

/* ---------- Pesan semangat ---------- */
let pesanShift = 0;
function streakHari() {
  const now = new Date(); let n = 0;
  for (let i = 0; i < 365; i++) {
    const d = new Date(now); d.setDate(now.getDate() - i);
    const list = dosesFor(ymd(d));
    if (!list.length) continue;
    const all = list.every(x => x.log && x.log.status === 'taken');
    if (all) n++; else if (i === 0) continue; else break;
  }
  return n;
}
function moodTerakhir() {
  const now = new Date();
  for (let i = 0; i < 2; i++) { const d = new Date(now); d.setDate(now.getDate() - i); const e = S.journal[ymd(d)]; if (e) return e.mood; }
  return null;
}
function pesanHariIni() {
  const mood = moodTerakhir(), st = streakHari();
  let pool = mood != null && mood <= 2 ? PESAN.rendah : mood != null && mood >= 6 ? PESAN.tinggi : [...PESAN.umum, ...(mood === 4 ? PESAN.stabil : [])];
  if (st >= 2 && !(mood != null && (mood <= 2 || mood >= 6))) pool = [...pool, `🔥 ${st} hari berturut-turut kamu minum obat sesuai jadwal. Itu bukan keberuntungan, itu komitmenmu pada dirimu sendiri.`];
  const seed = ymd(new Date()).split('-').reduce((a, b) => a * 31 + +b, 7);
  const text = pool[(seed + pesanShift) % pool.length];
  return { text, streak: st, care: mood != null && mood <= 2 };
}
const pesanToast = () => PESAN.setelahMinum[Math.floor(Math.random() * PESAN.setelahMinum.length)];

/* ---------- Hari Ini ---------- */
function vToday() {
  const now = new Date(), today = ymd(now), list = dosesFor(today);
  const done = list.filter(d => d.log && d.log.status === 'taken').length;
  const pct = list.length ? Math.round(done / list.length * 100) : 0;
  const hasJ = !!S.journal[today];
  let h = `<h2>${fmtTgl(today)}</h2>`;
  if (S.settings.motivasi) {
    const ps = pesanHariIni();
    h += `<div class="card bubble"><div class="bh">💌 Pesan untukmu${ps.streak >= 2 ? ` <span class="chip ok">🔥 ${ps.streak} hari beruntun</span>` : ''}</div><p>${esc(ps.text)}</p>${ps.care ? `<div class="warnbox" role="note">${esc(PESAN.darurat)}</div>` : ''}<button class="sec sm" data-pesan>Pesan lain</button></div>`;
  }
  if (!S.meds.length) {
    h += `<div class="card empty"><p style="font-size:40px;margin:0">💊</p><p>Belum ada obat. Tambahkan obat, dosis, dan jam minumnya dulu.</p><button data-go="meds">+ Tambah obat</button></div>`;
  } else {
    h += `<div class="card"><div class="row sp"><b>Obat hari ini</b><span class="mut">${done} dari ${list.length} dosis</span></div><div class="bar" style="margin-top:8px"><i style="width:${pct}%"></i></div></div>`;
    if (!list.length) h += `<div class="card empty">Tidak ada jadwal obat hari ini.</div>`;
  }
  for (const d of list) {
    const st = d.log && d.log.status, late = !st && dueMs(d) <= Date.now();
    const cls = st === 'taken' ? 'done' : st === 'skipped' ? 'skip' : late ? 'late' : '';
    const chip = st === 'taken' ? `<span class="chip ok">✓ Diminum ${hm(new Date(d.log.at))}</span>` : st === 'skipped' ? `<span class="chip">Dilewati</span>` : late ? `<span class="chip warn">Waktunya / terlambat</span>` : `<span class="chip">Belum waktunya</span>`;
    h += `<div class="card dose ${cls}"><div class="t">${d.time}</div><div class="grow"><b>${esc(d.med.name)}</b> — ${esc(d.med.dose)}<div class="mut small">${esc(d.med.notes || '')}</div><div style="margin-top:4px">${chip}</div></div>
      <div class="row" style="flex-direction:column;align-items:stretch">${st ? `<button class="ghost sm" data-undo="${esc(d.key)}">Batalkan</button>` :
        `<button class="sm" data-take="${esc(d.key)}">Sudah minum</button><button class="ghost sm" data-skip="${esc(d.key)}">Lewati</button>`}</div></div>`;
  }
  h += `<div class="card ${hasJ ? '' : 'dose late'}"><div class="row sp"><div class="grow"><b>📓 Jurnal hari ini</b><div class="mut">${hasJ ? 'Sudah diisi — mood: ' + MOODS[S.journal[today].mood - 1].e + ' ' + MOODS[S.journal[today].mood - 1].l : 'Belum diisi. Luangkan 1 menit untuk mencatat mood & kejadian hari ini.'}</div></div><button class="${hasJ ? 'sec' : ''}" data-go="journal">${hasJ ? 'Lihat / ubah' : 'Isi sekarang'}</button></div></div>`;
  view().innerHTML = h;
}

/* ---------- Obat ---------- */
let editingMed = null;
function vMeds() {
  if (editingMed) return medForm();
  let h = `<div class="row sp"><h2 style="margin:0">Daftar Obat</h2><button data-newmed>+ Tambah</button></div><div style="height:12px"></div>`;
  if (!S.meds.length) h += `<div class="card empty">Belum ada obat.</div>`;
  for (const m of S.meds) {
    h += `<div class="card"><div class="row sp"><div class="grow"><b>${esc(m.name)}</b> ${m.active ? '' : '<span class="chip">Nonaktif</span>'}<div>${esc(m.dose)}</div>
      <div class="mut">⏰ ${m.times.join(' · ')}${m.days && m.days.length ? ' · ' + m.days.map(d => HARI[d]).join(', ') : ' · setiap hari'}</div>${m.notes ? `<div class="mut small">${esc(m.notes)}</div>` : ''}</div>
      <div class="row"><button class="sec sm" data-editmed="${m.id}">Ubah</button></div></div></div>`;
  }
  view().innerHTML = h;
}
function medForm() {
  const m = editingMed;
  const dayBox = HARI.map((n, i) => `<label class="chk" style="margin:0"><input type="checkbox" name="day" value="${i}" ${m.days.includes(i) ? 'checked' : ''}> ${n}</label>`).join('');
  view().innerHTML = `<h2>${m.isNew ? 'Tambah Obat' : 'Ubah Obat'}</h2><form id="medForm" class="card">
    <label for="mn">Nama obat</label><div class="sugwrap"><input id="mn" required maxlength="60" autocomplete="off" role="combobox" aria-expanded="false" aria-controls="sug" aria-autocomplete="list" value="${esc(m.name)}" placeholder="Ketik nama generik atau merek, mis. Seroquel"><ul id="sug" class="sug" role="listbox" hidden></ul></div>
    <div class="mut small" id="sugHint">Saran dari daftar obat di Indonesia. Obat yang tidak ada di daftar tetap bisa diketik sendiri.</div>
    <label for="md">Dosis</label><input id="md" required maxlength="60" value="${esc(m.dose)}" placeholder="mis. 1 tablet 300 mg (sesuai resep dokter)">
    <div class="times" id="strengths" aria-label="Pilihan kekuatan sediaan"></div>
    <label>Jam minum</label><div class="times" id="times">${m.times.map(timeInp).join('')}</div>
    <button type="button" class="ghost sm" id="addTime" style="margin-top:8px">+ Tambah jam</button>
    <label>Hari minum</label><div class="row">${dayBox}</div><div class="mut small">Kosongkan semua = setiap hari</div>
    <label for="mo">Catatan (opsional)</label><input id="mo" maxlength="120" value="${esc(m.notes)}" placeholder="mis. sesudah makan, jangan bersama kopi">
    <div class="chk" style="margin-top:12px"><input type="checkbox" id="ma" ${m.active ? 'checked' : ''}><label for="ma">Aktif (pengingat menyala)</label></div>
    <div class="row" style="margin-top:16px"><button type="submit">Simpan</button><button type="button" class="ghost" id="cancelMed">Batal</button>${m.isNew ? '' : '<button type="button" class="bad" id="delMed" style="margin-left:auto">Hapus</button>'}</div></form>
    <p class="mut small">Ikuti selalu dosis dan jadwal dari dokter Anda. Aplikasi ini hanya pengingat, bukan pengganti saran medis.</p>`;
  initSuggest();
  $('#addTime').onclick = () => { $('#times').insertAdjacentHTML('beforeend', timeInp('12:00')); };
  $('#times').onclick = e => { const b = e.target.closest('[data-rmtime]'); if (b && document.querySelectorAll('#times .tm').length > 1) b.parentElement.remove(); };
  $('#cancelMed').onclick = () => { editingMed = null; render(); };
  const del = $('#delMed'); if (del) del.onclick = () => { if (confirm(`Hapus "${m.name}"? Riwayat minum obat ini tetap tersimpan di laporan lama.`)) { S.meds = S.meds.filter(x => x.id !== m.id); save(); editingMed = null; toast('Obat dihapus'); render(); } };
  $('#medForm').onsubmit = e => {
    e.preventDefault();
    const times = [...new Set([...document.querySelectorAll('#times input')].map(i => i.value).filter(Boolean))].sort();
    if (!times.length) return toast('Isi minimal satu jam');
    const days = [...document.querySelectorAll('input[name=day]:checked')].map(i => +i.value);
    const o = { id: m.id, name: $('#mn').value.trim(), dose: $('#md').value.trim(), times, days: days.length === 7 ? [] : days, notes: $('#mo').value.trim(), active: $('#ma').checked, start: m.start || ymd(new Date()) };
    const i = S.meds.findIndex(x => x.id === m.id);
    if (i >= 0) S.meds[i] = o; else S.meds.push(o);
    save(); editingMed = null; toast('Tersimpan ✓'); render(); tick(); askNotifOnce();
  };
}
/* ---------- Saran nama obat ---------- */
const norm = x => String(x).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
function suggestObat(q) {
  q = norm(q).trim(); if (q.length < 2) return [];
  const out = [];
  for (const o of OBAT_ID) {
    const names = [{ n: o.g, brand: false }, ...o.b.map(n => ({ n, brand: true }))];
    let best = null;
    for (const x of names) { const i = norm(x.n).indexOf(q); if (i >= 0) { const sc = (i === 0 ? 0 : 1) + (x.brand ? 0 : .5); if (!best || sc < best.sc) best = { ...x, sc }; } }
    if (!best && norm(o.c).includes(q)) best = { n: o.g, brand: false, sc: 3 };
    if (best) out.push({ o, label: best.n, brand: best.brand, sc: best.sc });
  }
  return out.sort((a, b) => a.sc - b.sc).slice(0, 8);
}
function initSuggest() {
  const inp = $('#mn'), ul = $('#sug'); let items = [], idx = -1;
  const close = () => { ul.hidden = true; inp.setAttribute('aria-expanded', 'false'); idx = -1; };
  const hl = () => ul.querySelectorAll('li').forEach((li, i) => li.classList.toggle('on', i === idx));
  const pick = it => {
    inp.value = it.brand ? `${it.label} (${it.o.g})` : it.label; close();
    const box = $('#strengths');
    box.innerHTML = it.o.s.length ? `<span class="mut small" style="width:100%">Kekuatan ${it.o.f} yang umum — ketuk lalu lengkapi jumlahnya sesuai resep:</span>` + it.o.s.map(x => `<button type="button" class="sec sm" data-str="${esc(it.o.f + ' ' + x)}">${esc(x)}</button>`).join('') : '';
    box.onclick = e => { const b = e.target.closest('[data-str]'); if (!b) return; const d = $('#md'); d.value = b.dataset.str; d.focus(); d.setSelectionRange(0, 0); };
    $('#md').focus();
  };
  inp.oninput = () => {
    items = suggestObat(inp.value);
    ul.innerHTML = items.map((it, i) => `<li role="option" data-i="${i}"><b>${esc(it.label)}</b>${it.brand ? ` <span class="mut">(generik: ${esc(it.o.g)})</span>` : ''}<div class="mut small">${esc(it.o.c)}</div></li>`).join('');
    ul.hidden = !items.length; inp.setAttribute('aria-expanded', String(!!items.length)); idx = -1;
  };
  ul.onmousedown = e => { e.preventDefault(); const li = e.target.closest('li'); if (li) pick(items[+li.dataset.i]); };
  inp.onkeydown = e => {
    if (ul.hidden) return;
    if (e.key === 'ArrowDown') { idx = (idx + 1) % items.length; hl(); e.preventDefault(); }
    else if (e.key === 'ArrowUp') { idx = (idx - 1 + items.length) % items.length; hl(); e.preventDefault(); }
    else if (e.key === 'Enter' && idx >= 0) { pick(items[idx]); e.preventDefault(); }
    else if (e.key === 'Escape') { close(); e.stopPropagation(); }
  };
  inp.onblur = close;
}
const timeInp = t => `<span class="tm"><input type="time" required value="${t}" aria-label="Jam minum"><button type="button" class="ghost sm" data-rmtime aria-label="Hapus jam">✕</button></span>`;

/* ---------- Jurnal ---------- */
let jDate = ymd(new Date());
function vJournal() {
  const e = S.journal[jDate] || {};
  const mood = e.mood || 0;
  const rng = (id, label, lo, hi, val = 3) => `<div><label for="${id}">${label}: <output id="${id}o">${val}</output></label><input type="range" id="${id}" min="1" max="5" value="${val}"><div class="range-l"><span>${lo}</span><span>${hi}</span></div></div>`;
  view().innerHTML = `<h2>Jurnal Harian</h2>
  <div class="card"><label for="jd" style="margin-top:0">Tanggal</label><input type="date" id="jd" value="${jDate}" max="${ymd(new Date())}">
    <label>Bagaimana mood Anda hari ini?</label>
    <div class="moods" role="radiogroup" aria-label="Mood">${MOODS.map(m => `<button type="button" role="radio" aria-checked="${mood === m.v}" class="${mood === m.v ? 'on' : ''}" data-mood="${m.v}" title="${esc(m.d)}">${m.e}<small>${m.l}</small></button>`).join('')}</div>
    <div class="mut small" id="moodDesc" style="margin-top:6px">${mood ? esc(MOODS[mood - 1].d) : 'Pilih satu. 4 = stabil; makin kecil = makin murung; makin besar = makin naik/manik.'}</div>
    <div class="grid2" style="margin-top:6px">
      <div><label for="jsl">Jam tidur semalam</label><input type="number" id="jsl" min="0" max="24" step="0.5" inputmode="decimal" value="${e.sleep ?? ''}" placeholder="mis. 6.5"></div>
      ${rng('jen', 'Energi', 'Lemas', 'Berlebihan', e.energy || 3)}
      ${rng('jfo', 'Fokus', 'Sulit fokus', 'Sangat fokus', e.focus || 3)}
      ${rng('jir', 'Mudah tersinggung', 'Tenang', 'Sangat', e.irritability || 1)}
      ${rng('jan', 'Cemas', 'Tidak', 'Sangat', e.anxiety || 1)}
    </div>
    <label for="jev">Peristiwa penting hari ini</label><textarea id="jev" placeholder="Apa yang terjadi? Pemicu stres, keputusan bisnis, pertengkaran, kabar baik…">${esc(e.events || '')}</textarea>
    <label for="jef">Efek samping / hal yang dirasakan fisik</label><textarea id="jef" style="min-height:64px" placeholder="mis. mual, tangan gemetar, ngantuk, mulut kering">${esc(e.sideEffects || '')}</textarea>
    <label for="jnt">Catatan untuk dokter</label><textarea id="jnt" style="min-height:64px" placeholder="Hal yang ingin ditanyakan atau dilaporkan">${esc(e.notes || '')}</textarea>
    <div class="row" style="margin-top:14px"><button id="saveJ">Simpan jurnal</button>${e.mood ? '<button class="bad" id="delJ" style="margin-left:auto">Hapus</button>' : ''}</div>
  </div>`;
  let cur = mood;
  $('#jd').onchange = ev => { if (ev.target.value) { jDate = ev.target.value; vJournal(); } };
  view().querySelectorAll('[data-mood]').forEach(b => b.onclick = () => { cur = +b.dataset.mood; view().querySelectorAll('[data-mood]').forEach(x => { const on = x === b; x.classList.toggle('on', on); x.setAttribute('aria-checked', on); }); $('#moodDesc').textContent = MOODS[cur - 1].d; });
  ['jen', 'jfo', 'jir', 'jan'].forEach(id => $('#' + id).oninput = ev => $('#' + id + 'o').textContent = ev.target.value);
  $('#saveJ').onclick = () => {
    if (!cur) return toast('Pilih mood dulu');
    const sl = $('#jsl').value;
    S.journal[jDate] = { mood: cur, sleep: sl === '' ? null : +sl, energy: +$('#jen').value, focus: +$('#jfo').value, irritability: +$('#jir').value, anxiety: +$('#jan').value, events: $('#jev').value.trim(), sideEffects: $('#jef').value.trim(), notes: $('#jnt').value.trim(), updated: new Date().toISOString() };
    save(); toast('Jurnal tersimpan ✓'); vJournal(); updateBanner();
  };
  const dj = $('#delJ'); if (dj) dj.onclick = () => { if (confirm('Hapus jurnal tanggal ini?')) { delete S.journal[jDate]; save(); vJournal(); } };
}

/* ---------- Laporan ---------- */
let rangeDays = 14;
function reportData(days) {
  const end = new Date(), start = new Date(); start.setDate(end.getDate() - days + 1);
  const dates = []; for (let d = new Date(start); d <= end; d.setDate(d.getDate() + 1)) dates.push(ymd(d));
  const now = Date.now(), perMed = {};
  let taken = 0, skipped = 0, missed = 0, total = 0;
  const byId = Object.fromEntries(S.meds.map(m => [m.id, m]));
  for (const date of dates) for (const d of dosesFor(date)) {
    if (dueMs(d) > now) continue;
    const st = d.log && d.log.status; total++;
    const p = perMed[d.med.id] ||= { med: d.med, taken: 0, skipped: 0, missed: 0 };
    if (st === 'taken') { taken++; p.taken++; } else if (st === 'skipped') { skipped++; p.skipped++; } else { missed++; p.missed++; }
  }
  void byId;
  return { dates, taken, skipped, missed, total, perMed: Object.values(perMed) };
}
function moodChart(dates) {
  const W = 640, H = 200, L = 34, R = 10, T = 12, B = 28, n = dates.length;
  const x = i => L + (n === 1 ? (W - L - R) / 2 : i * (W - L - R) / (n - 1)), y = v => T + (7 - v) * (H - T - B) / 6;
  let g = '';
  for (let v = 1; v <= 7; v++) g += `<line x1="${L}" x2="${W - R}" y1="${y(v)}" y2="${y(v)}" stroke="${v === 4 ? '#2f6f6a' : '#e4e0d6'}" stroke-dasharray="${v === 4 ? '4 3' : ''}"/><text x="${L - 6}" y="${y(v) + 4}" text-anchor="end" font-size="11" fill="#6b7a77">${v}</text>`;
  const step = Math.max(1, Math.ceil(n / 5));
  dates.forEach((d, i) => { if (i % step === 0 || i === n - 1) g += `<text x="${x(i)}" y="${H - 8}" text-anchor="middle" font-size="11" fill="#6b7a77">${fmtTglPendek(d)}</text>`; });
  const pts = dates.map((d, i) => S.journal[d] ? [x(i), y(S.journal[d].mood), S.journal[d].mood, d] : null).filter(Boolean);
  const line = pts.length > 1 ? `<polyline fill="none" stroke="#2f6f6a" stroke-width="2.5" points="${pts.map(p => p[0] + ',' + p[1]).join(' ')}"/>` : '';
  const dots = pts.map(p => `<circle cx="${p[0]}" cy="${p[1]}" r="5" fill="${p[2] <= 2 ? '#3a6ea5' : p[2] >= 6 ? '#c4631f' : '#2f6f6a'}"><title>${fmtTglPendek(p[3])}: mood ${p[2]}</title></circle>`).join('');
  return `<svg viewBox="0 0 ${W} ${H}" width="100%" role="img" aria-label="Grafik mood harian, skala 1 sampai 7">${g}${line}${dots}</svg>
  <div class="mut small">Skala 1 (sangat turun/depresi) – 4 (stabil, garis putus-putus) – 7 (sangat naik/manik). Biru = rendah, oranye = tinggi.</div>`;
}
function vReport() {
  const r = reportData(rangeDays), rate = r.total ? Math.round(r.taken / r.total * 100) : null;
  const jd = r.dates.filter(d => S.journal[d]);
  const avg = (k) => { const v = jd.map(d => S.journal[d][k]).filter(x => x != null); return v.length ? (v.reduce((a, b) => a + b, 0) / v.length).toFixed(1) : '–'; };
  let h = `<div class="row sp noprint"><h2 style="margin:0">Laporan untuk Dokter</h2></div>
  <div class="card noprint"><label for="rg" style="margin-top:0">Periode</label><select id="rg">${[7, 14, 30, 60, 90].map(n => `<option value="${n}" ${n === rangeDays ? 'selected' : ''}>${n} hari terakhir</option>`).join('')}</select>
  <div class="row" style="margin-top:12px">${Native.isNative ? '' : '<button id="print">🖨️ Cetak / Simpan PDF</button>'}<button class="sec" id="copy">📋 Salin teks</button><button class="sec" id="csv">⬇️ CSV</button></div></div>
  <div class="printonly"><h2>Laporan Obat &amp; Mood</h2><p>Periode: ${fmtTgl(r.dates[0])} – ${fmtTgl(r.dates[r.dates.length - 1])} · Dicetak ${fmtTgl(ymd(new Date()))}</p></div>
  <div class="card"><h3>Kepatuhan minum obat</h3><div class="row sp"><b style="font-size:28px">${rate == null ? '–' : rate + '%'}</b><span class="mut">${r.taken} diminum · ${r.skipped} dilewati · ${r.missed} terlewat dari ${r.total} dosis</span></div>
  <div class="bar" style="margin:8px 0 12px"><i style="width:${rate || 0}%"></i></div>
  ${r.perMed.length ? `<table><tr><th>Obat</th><th>Diminum</th><th>Dilewati</th><th>Terlewat</th></tr>${r.perMed.map(p => `<tr><td>${esc(p.med.name)}<div class="mut small">${esc(p.med.dose)} · ${p.med.times.join(', ')}</div></td><td>${p.taken}</td><td>${p.skipped}</td><td>${p.missed}</td></tr>`).join('')}</table>` : '<div class="mut">Belum ada data.</div>'}</div>
  <div class="card"><h3>Grafik mood</h3>${jd.length ? moodChart(r.dates) : '<div class="mut">Belum ada jurnal pada periode ini.</div>'}
  <div class="row" style="margin-top:8px"><span class="chip">Rata-rata mood ${avg('mood')}</span><span class="chip">Tidur ${avg('sleep')} jam</span><span class="chip">Energi ${avg('energy')}</span><span class="chip">Fokus ${avg('focus')}</span><span class="chip">Iritabel ${avg('irritability')}</span><span class="chip">Cemas ${avg('anxiety')}</span></div>
  <div class="mut small" style="margin-top:6px">Jurnal terisi ${jd.length} dari ${r.dates.length} hari.</div></div>
  <div class="card"><h3>Catatan harian</h3>${jd.length ? `<table><tr><th>Tgl</th><th>Mood</th><th>Tidur</th><th>Catatan</th></tr>${[...jd].reverse().map(d => { const e = S.journal[d]; return `<tr><td>${fmtTglPendek(d)}</td><td>${MOODS[e.mood - 1].e} ${e.mood}</td><td>${e.sleep ?? '–'}</td><td>${e.events ? '<b>Peristiwa:</b> ' + esc(e.events) + '<br>' : ''}${e.sideEffects ? '<b>Efek samping:</b> ' + esc(e.sideEffects) + '<br>' : ''}${e.notes ? '<b>Untuk dokter:</b> ' + esc(e.notes) : ''}<div class="mut small">En ${e.energy} · Fokus ${e.focus} · Iritabel ${e.irritability} · Cemas ${e.anxiety}</div></td></tr>`; }).join('')}</table>` : '<div class="mut">Belum ada.</div>'}</div>`;
  view().innerHTML = h;
  $('#rg').onchange = e => { rangeDays = +e.target.value; vReport(); };
  if ($('#print')) $('#print').onclick = () => window.print();
  $('#copy').onclick = () => navigator.clipboard.writeText(reportText(r)).then(() => toast('Teks laporan disalin'), () => toast('Gagal menyalin'));
  $('#csv').onclick = () => download(`jurnal-mood-${ymd(new Date())}.csv`, reportCsv(r), 'text/csv');
}
function reportText(r) {
  const rate = r.total ? Math.round(r.taken / r.total * 100) : '-';
  let t = `LAPORAN OBAT & MOOD\nPeriode: ${r.dates[0]} s/d ${r.dates[r.dates.length - 1]}\n\nKEPATUHAN: ${rate}% (${r.taken} diminum, ${r.skipped} dilewati, ${r.missed} terlewat dari ${r.total} dosis)\n`;
  for (const p of r.perMed) t += `- ${p.med.name} ${p.med.dose}: diminum ${p.taken}, dilewati ${p.skipped}, terlewat ${p.missed}\n`;
  t += '\nJURNAL (mood 1=sangat turun, 4=stabil, 7=sangat naik)\n';
  for (const d of r.dates) { const e = S.journal[d]; if (!e) continue; t += `${d} | mood ${e.mood} | tidur ${e.sleep ?? '-'} jam | energi ${e.energy} fokus ${e.focus} iritabel ${e.irritability} cemas ${e.anxiety}\n`; if (e.events) t += `  Peristiwa: ${e.events}\n`; if (e.sideEffects) t += `  Efek samping: ${e.sideEffects}\n`; if (e.notes) t += `  Untuk dokter: ${e.notes}\n`; }
  return t;
}
const csvq = v => `"${String(v ?? '').replace(/"/g, '""')}"`;
function reportCsv(r) {
  const rows = [['tanggal', 'mood', 'jam_tidur', 'energi', 'fokus', 'iritabel', 'cemas', 'peristiwa', 'efek_samping', 'catatan_dokter']];
  for (const d of r.dates) { const e = S.journal[d]; if (e) rows.push([d, e.mood, e.sleep, e.energy, e.focus, e.irritability, e.anxiety, e.events, e.sideEffects, e.notes]); }
  rows.push([]); rows.push(['tanggal', 'jam', 'obat', 'dosis', 'status']);
  for (const date of r.dates) for (const d of dosesFor(date)) { if (dueMs(d) > Date.now()) continue; rows.push([date, d.time, d.med.name, d.med.dose, d.log ? d.log.status : 'terlewat']); }
  return '﻿' + rows.map(x => x.map(csvq).join(',')).join('\n');
}
function download(name, text, type) {
  if (Native.isNative) { Native.saveFile(name, text, type).catch(() => toast('Gagal membagikan file')); return; }
  const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([text], { type })); a.download = name; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 3000);
}

/* ---------- Setelan ---------- */
function vSettings() {
  const s = S.settings, perm = 'Notification' in window ? Notification.permission : 'unsupported';
  if (Native.isNative) Native.refreshPerm().then(() => { if (tab === 'settings' && !$('#nstat')) vSettings(); });
  view().innerHTML = `<h2>Setelan</h2>
  <div class="card"><h3>🔔 Pengingat</h3>
    ${Native.isNative ? nativeBlock() : ''}
    <div class="mut small" style="margin-bottom:8px" ${Native.isNative ? 'hidden' : ''}>Status notifikasi browser: <b>${perm === 'granted' ? 'aktif ✓' : perm === 'denied' ? 'diblokir (ubah di setelan browser/situs)' : perm === 'unsupported' ? 'tidak didukung' : 'belum diizinkan'}</b></div>
    ${perm === 'default' && !Native.isNative ? '<button id="perm" style="margin-bottom:10px">Izinkan notifikasi</button>' : ''}
    <div class="chk"><input type="checkbox" id="sn" ${s.notif ? 'checked' : ''}><label for="sn">Notifikasi sistem</label></div>
    <div class="chk" style="margin-top:8px"><input type="checkbox" id="ss" ${s.sound ? 'checked' : ''}><label for="ss">Suara &amp; getar alarm</label></div>
    <div class="grid2"><div><label for="sz">Ingatkan lagi setiap</label><select id="sz">${[5, 10, 15, 30].map(n => `<option value="${n}" ${s.snooze === n ? 'selected' : ''}>${n} menit</option>`).join('')}</select></div>
    <div><label for="sm">Maksimal diulang</label><select id="sm">${[3, 6, 12, 30].map(n => `<option value="${n}" ${s.maxRepeat === n ? 'selected' : ''}>${n}×</option>`).join('')}</select></div></div>
    <div class="chk" style="margin-top:14px"><input type="checkbox" id="sv" ${s.motivasi ? 'checked' : ''}><label for="sv">Tampilkan pesan semangat 💌</label></div>
    <div class="chk" style="margin-top:8px"><input type="checkbox" id="sj" ${s.journalRemind ? 'checked' : ''}><label for="sj">Ingatkan isi jurnal</label></div>
    <label for="sjt">Jam pengingat jurnal</label><input type="time" id="sjt" value="${s.journalTime}">
    <div style="margin-top:12px"><button class="sec" id="test">Tes alarm</button></div></div>
  <div class="card"><h3>📅 Alarm andal lewat Kalender HP</h3>
    <p class="mut" style="margin-top:0">Pengingat web hanya berbunyi saat browser/aplikasi ini masih berjalan. Agar alarm tetap berbunyi walau aplikasi tertutup, ekspor jadwal ke Google/Apple Calendar — kalender akan membunyikan alarm setiap hari.</p>
    <button class="sec" id="ics">⬇️ Ekspor jadwal (.ics)</button>
    <p class="mut small" style="margin-bottom:0">Impor file .ics ke kalender. Jika jadwal berubah, hapus event lama lalu impor ulang.</p></div>
  ${Native.isNative ? '' : `<div class="card"><h3>📱 Pasang di HP</h3><p class="mut" style="margin:0">Android/Chrome: menu ⋮ → <i>Pasang aplikasi</i>. iPhone/Safari: Bagikan → <i>Tambah ke Layar Utama</i> (notifikasi di iPhone butuh iOS 16.4+ dan harus dipasang dulu).</p></div>`}
  <div class="card"><h3>💾 Cadangan data</h3><p class="mut" style="margin-top:0">Data hanya tersimpan di perangkat ini (privat, tidak dikirim ke server). Buat cadangan berkala, terutama sebelum ganti HP/hapus data browser.</p>
    <div class="row"><button class="sec" id="exp">⬇️ Cadangkan (.json)</button><button class="sec" id="imp">⬆️ Pulihkan</button><input type="file" id="impf" accept="application/json,.json" hidden></div></div>
  <div class="card"><h3>ℹ️ Tentang aplikasi</h3><p style="margin:0"><b>Medicine &amp; Mood Tracker</b> — versi 1.0<br>Dibuat oleh <b>Adi Pangersa Putra</b>.</p></div>
  <p class="mut small">Aplikasi ini hanya alat bantu pencatatan dan pengingat, bukan alat diagnosis. Jangan mengubah dosis tanpa dokter. Bila mengalami krisis atau pikiran menyakiti diri, segera hubungi dokter/IGD terdekat atau layanan darurat 119 (ext. 8) / orang terdekat.</p>`;
  const set = (id, fn) => { const el = $(id); if (el) el.onchange = () => { fn(el); save(); }; };
  set('#sn', e => S.settings.notif = e.checked); set('#ss', e => S.settings.sound = e.checked);
  set('#sz', e => S.settings.snooze = +e.value); set('#sm', e => S.settings.maxRepeat = +e.value);
  set('#sv', e => S.settings.motivasi = e.checked); set('#sj', e => S.settings.journalRemind = e.checked); set('#sjt', e => S.settings.journalTime = e.value || '21:00');
  const np = $('#nperm'); if (np) np.onclick = () => Native.requestPerm().then(() => { vSettings(); scheduleNative(); });
  const nx = $('#nexact'); if (nx) nx.onclick = () => Native.openExactSettings().then(() => vSettings());
  const p = $('#perm'); if (p) p.onclick = () => Notification.requestPermission().then(() => vSettings());
  $('#test').onclick = () => { ensureAudio(); fireAlarm([{ key: 'test', time: hm(new Date()), med: { name: 'Contoh Obat', dose: '1 tablet' }, test: true }]); };
  $('#ics').onclick = () => download('jadwal-obat.ics', buildIcs(), 'text/calendar');
  $('#exp').onclick = () => download(`cadangan-obat-mood-${ymd(new Date())}.json`, JSON.stringify(S, null, 1), 'application/json');
  $('#imp').onclick = () => $('#impf').click();
  $('#impf').onchange = e => {
    const f = e.target.files[0]; if (!f) return;
    f.text().then(t => { const o = JSON.parse(t); if (!o || !Array.isArray(o.meds) || typeof o.journal !== 'object') throw 0; if (!confirm('Ganti SEMUA data saat ini dengan cadangan ini?')) return; const d = defaults(); S = { ...d, ...o, settings: { ...d.settings, ...(o.settings || {}) } }; save(); toast('Data dipulihkan ✓'); render(); }).catch(() => toast('File cadangan tidak valid'));
  };
}
function buildIcs() {
  const stamp = new Date().toISOString().replace(/[-:]/g, '').replace(/\.\d+/, '');
  const today = ymd(new Date()).replace(/-/g, '');
  const ev = [];
  const mk = (title, desc, time, days) => {
    const t = time.replace(':', '') + '00';
    const byday = days && days.length ? `;BYDAY=${days.map(d => ['SU', 'MO', 'TU', 'WE', 'TH', 'FR', 'SA'][d]).join(',')}` : '';
    ev.push(['BEGIN:VEVENT', `UID:${uid()}@obat-mood`, `DTSTAMP:${stamp}`, `DTSTART:${today}T${t}`, 'DURATION:PT10M', `RRULE:FREQ=DAILY${byday}`.replace('FREQ=DAILY;BYDAY', 'FREQ=WEEKLY;BYDAY'), `SUMMARY:${title}`, `DESCRIPTION:${desc}`, 'BEGIN:VALARM', 'ACTION:DISPLAY', `DESCRIPTION:${title}`, 'TRIGGER:PT0S', 'END:VALARM', 'END:VEVENT'].join('\r\n'));
  };
  const ic = s => String(s).replace(/[\;,]/g, m => '\\' + m).replace(/\n/g, '\\n');
  for (const m of S.meds) if (m.active) for (const t of m.times) mk(ic(`💊 Minum ${m.name} (${m.dose})`), ic(m.notes || 'Waktunya minum obat'), t, m.days);
  if (S.settings.journalRemind) mk('📓 Isi jurnal mood', 'Catat mood dan kejadian hari ini', S.settings.journalTime);
  return ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Obat Mood//ID', 'CALSCALE:GREGORIAN', ...ev, 'END:VCALENDAR'].join('\r\n');
}

/* ---------- Jadwal alarm native (Android) ---------- */
function nativeBlock() {
  const p = Native.perm, ok = p.display === 'granted', ex = p.exact === 'granted' || p.exact === 'unknown';
  return `<div id="nstat" class="warnbox" style="margin-bottom:10px;background:${ok && ex ? '#b8f2cf' : '#ffe14d'}">
    <div>Notifikasi: <b>${ok ? 'aktif ✓' : 'belum diizinkan'}</b></div>
    <div>Alarm tepat waktu: <b>${ex ? 'aktif ✓' : 'belum diizinkan (alarm bisa telat beberapa menit)'}</b></div>
    <div class="row" style="margin-top:8px">${ok ? '' : '<button class="sm" id="nperm">Izinkan notifikasi</button>'}${ex ? '' : '<button class="sm sec" id="nexact">Izinkan alarm tepat waktu</button>'}</div>
    <div class="small" style="margin-top:8px">Agar alarm tidak terlewat: di Setelan HP → Aplikasi → Medicine &amp; Mood Tracker → Baterai, pilih <b>Tidak dibatasi</b>. Buka aplikasi minimal seminggu sekali agar jadwal alarm diperbarui.</div></div>`;
}
let schedT;
function scheduleNative() {
  if (!Native.isNative) return;
  clearTimeout(schedT);
  schedT = setTimeout(() => Native.replaceAll(buildNativeSchedule()), 400);
}
const nid = str => { let h = 7; for (let i = 0; i < str.length; i++) h = (h * 31 + str.charCodeAt(i)) | 0; return Math.abs(h) % 2147483000 + 1; };
function buildNativeSchedule() {
  const out = [], now = Date.now(), st = S.settings, DAYS = 14;
  for (let o = 0; o < DAYS; o++) {
    const day = new Date(); day.setDate(day.getDate() + o); const date = ymd(day);
    const groups = {};
    for (const d of dosesFor(date)) if (!d.log) (groups[d.time] ||= []).push(d);
    for (const [time, ds] of Object.entries(groups)) {
      const base = dueMs(ds[0]), reps = o <= 1 ? st.maxRepeat : 1;
      const body = ds.map(d => `${d.med.name} — ${d.med.dose}`).join('\n');
      for (let r = 0; r < reps; r++) {
        const at = base + r * st.snooze * 60e3;
        if (at <= now + 2000) continue;
        out.push({ id: nid(`${date}|${time}|${r}`), at: new Date(at), title: r ? '⏰ Belum minum obat?' : '💊 Waktunya minum obat', body, keys: ds.map(d => d.key) });
      }
    }
    if (st.journalRemind && !S.journal[date]) {
      const [h, m] = st.journalTime.split(':').map(Number), x = new Date(day); x.setHours(h, m, 0, 0);
      if (x.getTime() > now + 2000) out.push({ id: nid(`${date}|journal`), at: x, title: '📓 Waktunya isi jurnal', body: 'Catat mood dan kejadian hari ini.', keys: [] });
    }
  }
  return out;
}

/* ---------- Mesin pengingat ---------- */
const nextAt = {}, counts = {};
let actx;
function ensureAudio() { try { actx = actx || new (window.AudioContext || window.webkitAudioContext)(); if (actx.state === 'suspended') actx.resume(); } catch (e) { } }
function beep() {
  if (!S.settings.sound) return;
  try { ensureAudio(); [0, .35, .7].forEach(o => { const os = actx.createOscillator(), g = actx.createGain(); os.frequency.value = 880; g.gain.setValueAtTime(.0001, actx.currentTime + o); g.gain.exponentialRampToValueAtTime(.35, actx.currentTime + o + .02); g.gain.exponentialRampToValueAtTime(.0001, actx.currentTime + o + .3); os.connect(g).connect(actx.destination); os.start(actx.currentTime + o); os.stop(actx.currentTime + o + .32); }); } catch (e) { }
  try { navigator.vibrate && navigator.vibrate([300, 150, 300, 150, 300]); } catch (e) { }
}
function fireAlarm(items, title) {
  title = title || (items[0].journal ? 'Waktunya isi jurnal' : 'Waktunya minum obat');
  beep();
  const box = $('#alarm');
  const isJ = items[0].journal;
  box.innerHTML = `<div class="box"><h2 id="alarmTitle">${isJ ? '📓' : '💊'} ${title}</h2>` +
    (isJ ? `<p>Catat mood dan kejadian hari ini supaya laporan ke dokter lengkap.</p><div class="row"><button data-alarm-journal>Isi jurnal</button><button class="ghost" data-alarm-close>Nanti</button></div>` :
      items.map(d => `<div class="card dose" style="margin-bottom:8px"><div class="t">${d.time}</div><div class="grow"><b>${esc(d.med.name)}</b><div>${esc(d.med.dose)}</div></div></div>`).join('') +
      `<div class="row"><button data-alarm-take="${esc(items.map(d => d.key).join(','))}">✓ Sudah minum</button><button class="ghost" data-alarm-close>Ingatkan lagi ${S.settings.snooze} mnt</button></div>`) + `</div>`;
  box.hidden = false; const b = box.querySelector('button'); if (b) b.focus();
  if (!items[0].test) systemNotify(title, isJ ? 'Catat mood & kejadian hari ini' : items.map(d => `${d.med.name} — ${d.med.dose}`).join('\n'), items.map(d => d.key), isJ);
}
function systemNotify(title, body, keys, isJ) {
  if (Native.isNative) return;
  if (!S.settings.notif || !('Notification' in window) || Notification.permission !== 'granted') return;
  const opts = { body, tag: isJ ? 'jurnal' : 'obat', renotify: true, icon: 'icons/icon.svg', badge: 'icons/icon.svg', requireInteraction: true, vibrate: [300, 150, 300], data: { keys }, actions: isJ ? [] : [{ action: 'taken', title: 'Sudah minum' }, { action: 'snooze', title: 'Tunda' }] };
  const fallback = () => { try { const n = new Notification(title, opts); n.onclick = () => { window.focus(); n.close(); }; } catch (e) { } };
  if ('serviceWorker' in navigator) navigator.serviceWorker.getRegistration().then(r => r ? r.showNotification(title, opts) : fallback()).catch(fallback); else fallback();
}
function markTaken(keys) { keys.forEach(k => { if (k && k !== 'test') { setLog(k, 'taken'); delete nextAt[k]; } }); closeAlarm(); toast(S.settings.motivasi ? pesanToast() : 'Dicatat: sudah minum ✓'); if (tab === 'today') render(); }
function closeAlarm() { $('#alarm').hidden = true; $('#alarm').innerHTML = ''; }

function tick() {
  const now = new Date(), today = ymd(now), t = now.getTime();
  const due = dosesFor(today).filter(d => !d.log && dueMs(d) <= t && t - dueMs(d) < 6 * 3600e3 && (counts[d.key] || 0) < S.settings.maxRepeat && (nextAt[d.key] || 0) <= t);
  if (due.length && $('#alarm').hidden) {
    due.forEach(d => { counts[d.key] = (counts[d.key] || 0) + 1; nextAt[d.key] = t + S.settings.snooze * 60e3; });
    fireAlarm(due); if (tab === 'today') render();
  } else if (!due.length && S.settings.journalRemind && !S.journal[today] && hm(now) >= S.settings.journalTime && $('#alarm').hidden && (nextAt.journal || 0) <= t && (counts.journal || 0) < 3 && hm(now) < '23:59') {
    counts.journal = (counts.journal || 0) + 1; nextAt.journal = t + 30 * 60e3;
    fireAlarm([{ journal: true }]);
  }
  if (now.getSeconds() < 15 && tab === 'today') render();
  if (ymdLast !== today) { ymdLast = today; if (tab === 'journal') jDate = today; if (tab !== 'journal') render(); }
}
let ymdLast = ymd(new Date());
function tickClock() {
  const n = new Date();
  let tz = ''; try { tz = new Intl.DateTimeFormat('id-ID', { timeZoneName: 'short' }).formatToParts(n).find(p => p.type === 'timeZoneName').value; } catch (e) { }
  $('#clock').innerHTML = `<span class="cd">${HARI[n.getDay()]}, ${n.getDate()} ${BULAN[n.getMonth()]} ${n.getFullYear()}</span><span class="ct">${hm(n)}<small>:${pad(n.getSeconds())}</small> <em>${esc(tz)}</em></span>`;
}

function updateBanner() {
  const b = $('#banner'); let msg = '', btn = '';
  if (Native.isNative) { if (S.meds.length && Native.perm.display !== 'granted') { msg = 'Izinkan notifikasi agar alarm obat bisa berbunyi walau aplikasi ditutup.'; btn = '<button class="sm" id="bnPerm">Izinkan</button>'; } }
  else if (S.meds.length && 'Notification' in window && Notification.permission === 'default' && S.settings.notif) { msg = 'Izinkan notifikasi agar pengingat muncul walau layar terkunci/tab lain.'; btn = '<button class="sm" id="bnPerm">Izinkan</button>'; }
  b.hidden = !msg; b.innerHTML = msg ? `<span>${msg}</span>${btn}` : '';
  const p = $('#bnPerm'); if (p) p.onclick = () => (Native.isNative ? Native.requestPerm().then(() => { updateBanner(); scheduleNative(); }) : Notification.requestPermission().then(updateBanner));
}
let asked = false;
function askNotifOnce() { if (Native.isNative) { if (!asked && Native.perm.display !== 'granted') { asked = true; Native.requestPerm().then(() => { updateBanner(); scheduleNative(); }); } return; }
  if (!asked && 'Notification' in window && Notification.permission === 'default') { asked = true; Notification.requestPermission().then(updateBanner); } }

/* ---------- events ---------- */
document.addEventListener('click', e => {
  const t = e.target.closest('button'); if (!t) return;
  ensureAudio();
  const d = t.dataset;
  if (d.tab) { editingMed = null; if (d.tab === 'journal') jDate = ymd(new Date()); go(d.tab); }
  else if (d.go) { if (d.go === 'journal') jDate = ymd(new Date()); go(d.go); }
  else if (d.take) { setLog(d.take, 'taken'); delete nextAt[d.take]; toast(S.settings.motivasi ? pesanToast() : 'Dicatat: sudah minum ✓'); render(); }
  else if ('pesan' in d) { pesanShift++; render(); }
  else if (d.skip) { if (confirm('Lewati dosis ini? Catat alasannya di jurnal untuk dokter.')) { setLog(d.skip, 'skipped'); render(); } }
  else if (d.undo) { setLog(d.undo, null); render(); }
  else if ('newmed' in d) { editingMed = { id: uid(), name: '', dose: '', times: ['08:00'], days: [], notes: '', active: true, isNew: true }; render(); }
  else if (d.editmed) { editingMed = { ...S.meds.find(m => m.id === d.editmed), isNew: false }; render(); }
  else if (d.alarmTake !== undefined) markTaken(d.alarmTake.split(','));
  else if ('alarmClose' in d) closeAlarm();
  else if ('alarmJournal' in d) { closeAlarm(); jDate = ymd(new Date()); go('journal'); }
});
document.addEventListener('keydown', e => { if (e.key === 'Escape' && !$('#alarm').hidden) closeAlarm(); });
document.addEventListener('visibilitychange', () => { if (!document.hidden) { tick(); if (Native.isNative) Native.refreshPerm().then(() => { updateBanner(); scheduleNative(); }); } });

if ('serviceWorker' in navigator && !Native.isNative) {
  navigator.serviceWorker.register('sw.js').catch(() => { });
  navigator.serviceWorker.addEventListener('message', e => { if (e.data && e.data.type === 'take') markTaken(e.data.keys); });
}
const q = new URLSearchParams(location.search);
if (q.get('take')) { q.get('take').split(',').forEach(k => setLog(k, 'taken')); history.replaceState(null, '', location.pathname); }
if (Native.isNative) Native.init(keys => markTaken(keys)).then(() => { updateBanner(); scheduleNative(); });
go('today'); tick(); tickClock(); setInterval(tick, 15000); setInterval(tickClock, 1000);
