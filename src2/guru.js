{
const { $, esc } = W;
const F = window.FORM;
const FORMS = {
  tksd: { label: 'TK/SD', short: 'Formulir TK-SD', title: ['DATA PRIBADI SISWA', 'TK / SD'] },
  smp: { label: 'SMP/SMA', short: 'Formulir SMP-SMA', title: ['DATA PRIBADI SISWA', 'SMP / SMA'] }
};
let E = [], filt = 'semua', stat = 'semua', q = '', openKey = null, loaded = false;
const LVL = ['TK', 'SD', 'SMP', 'SMA'];
const key = en => en.owner + '/' + en.id;
const fm = en => FORMS[en.form] ? en.form : 'tksd';
const jenjang = en => en.jenjang || (en.data && en.data.jenjang) || FORMS[fm(en)].label;
const ortu = en => (en.data && String(en.data.ttd_nama || '').trim()) || '–';
const useCfg = en => { const c = FORMS[fm(en)]; F.short = c.short; F.pdfTitle = c.title; F.variant = fm(en); };
const shell = inner => { $('#main').innerHTML = `<div class="gwrap">${inner}</div>`; };
const note = t => shell(`<div class="gnote"><h2>Halaman guru</h2><p>${esc(t)}</p></div>`);

const lvl = en => { const j = String(jenjang(en)).toUpperCase(); return LVL.includes(j) ? j : ''; };
const byLvl = e => filt === 'semua' || lvl(e) === filt;
const byStat = e => stat === 'semua' || (stat === 'belum' ? !e.diperiksa : !!e.diperiksa);
const byQ = e => !q || (String(e.nama || '') + ' ' + ortu(e)).toLowerCase().includes(q);
const shown = () => E.filter(e => byLvl(e) && byStat(e) && byQ(e));

const render = () => {
  const tile = (k, l) => { const L = E.filter(e => k === 'semua' || lvl(e) === k), w = L.filter(e => !e.diperiksa).length;
    return `<button type="button" class="gtile${filt === k ? ' on' : ''}" data-f="${k}" aria-pressed="${filt === k}"><b>${L.length}</b><span>${l}</span><small>${w ? w + ' belum diperiksa' : L.length ? 'Semua sudah diperiksa' : '&nbsp;'}</small></button>`; };
  const seg = (k, l) => { const n = E.filter(e => byLvl(e) && (k === 'semua' || (k === 'belum' ? !e.diperiksa : !!e.diperiksa))).length;
    return `<button type="button" class="gseg${stat === k ? ' on' : ''}" data-s="${k}" aria-pressed="${stat === k}">${l} <span>${n}</span></button>`; };
  shell(`<div class="gtop"><div><h2>Hasil isian orang tua</h2><p class="gsub">Setiap formulir yang disimpan orang tua muncul di sini secara otomatis.</p></div>
      <button type="button" class="btn ghost" id="gcsv"${E.length ? '' : ' disabled'}>Unduh CSV (Excel)</button></div>
    <p class="glab" id="glj">Jenjang</p>
    <div class="gstats" role="group" aria-labelledby="glj">${tile('semua', 'Semua jenjang')}${LVL.map(j => tile(j, j)).join('')}</div>
    <div class="gbar"><div class="gsegs" role="group" aria-label="Status pemeriksaan">${seg('semua', 'Semua status')}${seg('belum', 'Belum diperiksa')}${seg('sudah', 'Sudah diperiksa')}</div>
    <input class="inp gq" id="gq" type="search" placeholder="Cari nama siswa atau orang tua" value="${esc(q)}" aria-label="Cari nama siswa atau orang tua"></div>
    <div id="glist"></div>
    <div class="status" id="status" role="status" aria-live="polite"></div>`);
  list();
  $('#gq').oninput = e => { q = e.target.value.trim().toLowerCase(); list(); };
  $('#gcsv').onclick = () => { const L = shown(); W.save('Hasil formulir orang tua' + (filt !== 'semua' ? ' - ' + filt : '') + (stat !== 'semua' ? ' - ' + stat + ' diperiksa' : '') + '.csv', W.csv(F.csvRows(L.length ? L : E))); };
};
const list = () => {
  const L = shown();
  if (!E.length) { $('#glist').innerHTML = '<div class="gempty"><b>Belum ada formulir yang disimpan.</b><span>Isian dari link TK/SD dan SMP/SMA akan muncul di sini setelah orang tua menekan "Simpan".</span></div>'; return; }
  if (!L.length) { $('#glist').innerHTML = `<div class="gempty"><b>Tidak ada formulir${filt !== 'semua' ? ' jenjang ' + filt : ''}${stat !== 'semua' ? ' yang ' + (stat === 'belum' ? 'belum' : 'sudah') + ' diperiksa' : ''}${q ? ' yang cocok dengan pencarian' : ''}.</b><span>Pilih "Semua jenjang" atau "Semua status", atau ubah pencarian.</span></div>`; return; }
  $('#glist').innerHTML = `<div class="scroll"><table class="gt stack"><thead><tr><th>Nama siswa</th><th>Jenjang</th><th>Orang tua/wali</th><th>Disimpan</th><th>Status</th><th></th></tr></thead><tbody>${L.map(e => `<tr>
    <td data-l="Nama siswa"><b>${esc(e.nama || '(tanpa nama)')}</b></td>
    <td data-l="Jenjang">${esc(jenjang(e))}</td>
    <td data-l="Orang tua/wali">${esc(ortu(e))}</td>
    <td data-l="Disimpan" class="nw">${esc(W.waktuIndo(e.waktu))}</td>
    <td data-l="Status"><span class="pill ${e.diperiksa ? 'ok' : 'wait'}">${e.diperiksa ? 'Sudah diperiksa' : 'Belum diperiksa'}</span></td>
    <td class="a"><button type="button" class="btn sm" data-open="${esc(key(e))}">Buka</button></td></tr>`).join('')}</tbody></table></div>`;
};
const detail = k => {
  const en = E.find(e => key(e) === k); if (!en) { W.closeModal(); openKey = null; return; }
  openKey = k; useCfg(en);
  const src = F.entrySrc(en);
  const ov = W.modal(`<div class="dtop"><div><h2>${esc(en.nama || '(tanpa nama)')}</h2><p class="subt">Formulir ${esc(FORMS[fm(en)].label)} · jenjang ${esc(jenjang(en))} · disimpan ${esc(W.waktuIndo(en.waktu))}</p></div><button type="button" class="btn ghost sm" data-close aria-label="Tutup">Tutup</button></div>
    <div class="row dact"><button type="button" class="btn${en.diperiksa ? ' ghost' : ''}" id="dcek">${en.diperiksa ? 'Batalkan tanda diperiksa' : 'Tandai sudah diperiksa'}</button><button type="button" class="btn ghost" id="dpdf">Unduh PDF</button><button type="button" class="btn ghost del" id="ddel">Hapus</button></div>
    <div class="status" id="dmsg"></div>
    ${W.summaryHtml(src, false)}`);
  ov.querySelector('.modal').scrollTop = 0;
  $('#dcek').onclick = async e => {
    const b = e.currentTarget; b.disabled = true;
    try { const r = await W.role; await r.db.doc('kiriman/' + en.owner).update({ entri: { [en.id]: { diperiksa: !en.diperiksa } } }); }
    catch (err) { $('#dmsg').textContent = 'Gagal menyimpan status: ' + (err.code || err.message); $('#dmsg').className = 'status err'; b.disabled = false; }
  };
  $('#dpdf').onclick = async () => { useCfg(en); const s = $('#status'); await W.pdf(src, en.waktu); $('#dmsg').textContent = s ? s.textContent : ''; $('#dmsg').className = s ? s.className : 'status'; };
  $('#ddel').onclick = async e => {
    const b = e.currentTarget;
    if (b.dataset.sure !== '1') { b.dataset.sure = '1'; b.textContent = 'Yakin hapus? Klik lagi'; return; }
    b.disabled = true;
    try { await F.remove(await W.role, en); W.closeModal(); openKey = null; } catch (err) { $('#dmsg').textContent = 'Gagal menghapus: ' + (err.code || err.message); $('#dmsg').className = 'status err'; b.disabled = false; }
  };
};
document.addEventListener('click', e => {
  if (W.route !== 'guru') return;
  const t = e.target.closest('[data-f]'); if (t && t.classList.contains('gtile')) { filt = t.dataset.f; render(); return; }
  const sg = e.target.closest('[data-s]'); if (sg && sg.classList.contains('gseg')) { stat = sg.dataset.s; render(); return; }
  const o = e.target.closest('[data-open]'); if (o) detail(o.dataset.open);
  if (e.target.closest('[data-close]') || e.target.id === 'ov') openKey = null;
});

W.guru = async () => {
  $('#track').hidden = $('#nav').hidden = true;
  shell('<div class="gnote"><p>Memuat data…</p></div>');
  const r = await W.role;
  if (!r.db) return note(F.guruNote || 'Halaman ini hanya bisa dibuka dari akun Claude pemilik formulir, atau guru yang diberi akses Editor. Buka link ini di browser saat sudah login.');
  if (!r.canEdit) return note(F.guruDenied || 'Halaman ini khusus guru. Minta pemilik formulir memberi akun Anda akses Editor melalui menu Share.');
  const tm = setTimeout(() => { if (!loaded) note('Data belum termuat. Periksa koneksi internet, lalu muat ulang halaman.'); }, 10000);
  r.db.collection('kiriman').onSnapshot(snap => {
    loaded = true; clearTimeout(tm); E = F.flatKiriman(snap);
    if ($('#glist') && document.activeElement && document.activeElement.id === 'gq') list(); else render();
    if (openKey && $('#ov')) detail(openKey);
  }, err => note('Gagal memuat data (' + (err.code || err.message) + ').'));
};
}
