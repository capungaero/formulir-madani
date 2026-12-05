{
const { $, esc } = W;
const F = window.FORM;
const FORMS = {
  tksd: { label: 'TK/SD', short: 'Formulir TK-SD', title: ['DATA PRIBADI SISWA', 'TK / SD'] },
  smp: { label: 'SMP/SMA', short: 'Formulir SMP-SMA', title: ['DATA PRIBADI SISWA', 'SMP / SMA'] }
};
let W1 = [], W2 = [], E = [], filt = 'semua', stat = 'semua', q = '', openKey = null, loaded = false;
const LVL = ['TK', 'SD', 'SMP', 'SMA'];
const key = en => en.owner + '/' + en.id;
const fm = en => FORMS[en.form] ? en.form : 'tksd';
const jenjang = en => en.jenjang || (en.data && en.data.jenjang) || FORMS[fm(en)].label;
const ortu = en => (en.data && String(en.data.ttd_nama || '').trim()) || '–';
const useCfg = en => { const c = FORMS[fm(en)]; F.short = c.short; F.pdfTitle = c.title; F.variant = fm(en); };
const shell = inner => { $('#main').innerHTML = `<div class="gwrap">${inner}</div>`; };
const note = t => shell(`<div class="gnote"><h2>Halaman guru</h2><p>${esc(t)}</p></div>`);

/* ---------- penggabungan: formulir siswa + wawancara 1 + wawancara 2, dicocokkan lewat nama anak ---------- */
const nkey = n => String(n || '').toLowerCase().replace(/[^a-z0-9\s]/g, ' ').split(/\s+/).filter(Boolean).sort().join(' ');
const W2S = () => (window.WAW2 && window.WAW2.steps ? window.WAW2.steps() : []).filter(s => s.kind !== 'sum');
const grp = () => {
  const m = {}, g = (k, a) => (m[k] = m[k] || { w1: [], w2: [] })[a];
  W1.forEach(e => nkey(e.nama) && g(nkey(e.nama), 'w1').push(e));
  W2.forEach(e => nkey(e.nama) && g(nkey(e.nama), 'w2').push(e));
  return m;
};
const wOf = en => grp()[nkey(en.nama)] || { w1: [], w2: [] };
const orphans = () => { const have = new Set(E.map(e => nkey(e.nama))), m = grp(); return Object.keys(m).filter(k => !have.has(k)).map(k => ({ k, nama: (m[k].w1[0] || m[k].w2[0]).nama, ...m[k] })); };
const w1Sections = e => [{ title: 'Identitas', rows: [['Nama', e.nama], ['Asal TK', e.asal], ['Usia', e.usia]].filter(r => String(r[1] || '').trim()) }, { title: 'Pertanyaan wawancara', qa: (e.qa || []).map((x, i) => [i + 1, x.q, x.j]) }];
const w2Sections = e => { const src = e.data || {}; return W2S().map(s => ({ title: s.title, rows: W.rowsOf(s, src) })); };
const secHtml = x => `<section class="sec"><h3><span>${esc(x.title)}</span></h3>${x.qa ? (x.qa.length ? `<dl>${x.qa.map(([n, q, a]) => `<dt>${n}. ${esc(q)}</dt><dd>${esc(a || '-')}</dd>`).join('')}</dl>` : '<div class="none">Belum diisi.</div>') : x.rows.length ? `<dl>${x.rows.map(([l, v]) => `<dt>${esc(l)}</dt><dd>${esc(v)}</dd>`).join('')}</dl>` : '<div class="none">Belum diisi.</div>'}</section>`;
const partHtml = (title, list, mk, none) => `<h2 class="gpart">${esc(title)}</h2>` + (list.length ? list.map(e => `${list.length > 1 ? `<p class="subt">Disimpan ${esc(W.waktuIndo(e.waktu))}</p>` : ''}<div class="sum">${mk(e).map(secHtml).join('')}</div>`).join('') : `<div class="gempty"><b>${none}</b></div>`);
const extraPdf = g => [...g.w1.map(e => ({ title: 'WAWANCARA WALIMURID BARU', when: e.waktu, sections: w1Sections(e) })), ...g.w2.map(e => ({ title: 'WAWANCARA WALIMURID 2', when: e.waktu, sections: w2Sections(e) }))];
const wpill = (n, a) => `<span class="pill ${a.length ? 'ok' : 'none'}" title="Wawancara ${n}${a.length ? ' sudah diisi' : ' belum ada'}">W${n}${a.length ? ' ✓' : ' –'}</span>`;
const row1 = e => { const r = {}; if (e) { [['Asal TK', e.asal], ['Usia', e.usia]].forEach(([l, v]) => r['Wawancara 1 – ' + l] = v || ''); (e.qa || []).forEach(x => r['Wawancara 1 – ' + x.q] = x.j); } return r; };
const row2 = e => { const r = {}; if (e) { const src = e.data || {}; W2S().forEach(s => W.rowsOf(s, src).forEach(([l, v]) => r['Wawancara 2 – ' + s.short + ' – ' + l] = v)); } return r; };
const csvAll = L => {
  const base = F.csvRows(L), m = grp(), o = (!q && filt === 'semua' && stat === 'semua') ? orphans() : [];
  const w1c = [], w2c = [], s1 = new Set(), s2 = new Set();
  const gl = L.map(en => m[nkey(en.nama)] || { w1: [], w2: [] });
  const rows1 = gl.map(g => row1(g.w1[0])), rows2 = gl.map(g => row2(g.w2[0]));
  const orow1 = o.map(x => row1(x.w1[0])), orow2 = o.map(x => row2(x.w2[0]));
  [...rows1, ...orow1].forEach(r => Object.keys(r).forEach(k => { if (!s1.has(k)) { s1.add(k); w1c.push(k); } }));
  [...rows2, ...orow2].forEach(r => Object.keys(r).forEach(k => { if (!s2.has(k)) { s2.add(k); w2c.push(k); } }));
  const head = [...base[0], ...w1c, ...w2c], ni = base[0].findIndex(h => /Nama Lengkap$/.test(h));
  const out = [head, ...base.slice(1).map((r, i) => [...r, ...w1c.map(k => rows1[i][k] || ''), ...w2c.map(k => rows2[i][k] || '')])];
  o.forEach((x, i) => {
    const r = head.map(() => ''); r[0] = W.waktuIndo((x.w1[0] || x.w2[0]).waktu); r[2] = 'Hanya wawancara'; if (ni >= 0) r[ni] = x.nama;
    w1c.forEach((k, j) => { r[base[0].length + j] = orow1[i][k] || ''; }); w2c.forEach((k, j) => { r[base[0].length + w1c.length + j] = orow2[i][k] || ''; });
    out.push(r);
  });
  return out;
};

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
  shell(`<div class="gtop"><div><h2>Hasil isian orang tua</h2><p class="gsub">Formulir siswa, Wawancara Walimurid Baru, dan Wawancara Walimurid 2 digabung per anak (dicocokkan lewat nama). Klik "Buka" untuk melihat semuanya.</p></div>
      <button type="button" class="btn ghost" id="gcsv"${E.length ? '' : ' disabled'}>Unduh CSV gabungan (Excel)</button></div>
    <p class="glab" id="glj">Jenjang</p>
    <div class="gstats" role="group" aria-labelledby="glj">${tile('semua', 'Semua jenjang')}${LVL.map(j => tile(j, j)).join('')}</div>
    <div class="gbar"><div class="gsegs" role="group" aria-label="Status pemeriksaan">${seg('semua', 'Semua status')}${seg('belum', 'Belum diperiksa')}${seg('sudah', 'Sudah diperiksa')}</div>
    <input class="inp gq" id="gq" type="search" placeholder="Cari nama siswa atau orang tua" value="${esc(q)}" aria-label="Cari nama siswa atau orang tua"></div>
    <div id="glist"></div>
    <div class="status" id="status" role="status" aria-live="polite"></div>`);
  list();
  $('#gq').oninput = e => { q = e.target.value.trim().toLowerCase(); list(); };
  $('#gcsv').onclick = () => { const L = shown(); W.save('Hasil lengkap siswa dan wawancara' + (filt !== 'semua' ? ' - ' + filt : '') + (stat !== 'semua' ? ' - ' + stat + ' diperiksa' : '') + '.csv', W.csv(csvAll(L.length ? L : E))); };
};
const list = () => {
  const L = shown();
  if (!E.length) { $('#glist').innerHTML = '<div class="gempty"><b>Belum ada formulir yang disimpan.</b><span>Isian dari link TK/SD dan SMP/SMA akan muncul di sini setelah orang tua menekan "Simpan".</span></div>'; return; }
  if (!L.length) { $('#glist').innerHTML = `<div class="gempty"><b>Tidak ada formulir${filt !== 'semua' ? ' jenjang ' + filt : ''}${stat !== 'semua' ? ' yang ' + (stat === 'belum' ? 'belum' : 'sudah') + ' diperiksa' : ''}${q ? ' yang cocok dengan pencarian' : ''}.</b><span>Pilih "Semua jenjang" atau "Semua status", atau ubah pencarian.</span></div>`; return; }
  $('#glist').innerHTML = `<div class="scroll"><table class="gt stack"><thead><tr><th>Nama siswa</th><th>Jenjang</th><th>Orang tua/wali</th><th>Disimpan</th><th>Status</th><th>Wawancara</th><th></th></tr></thead><tbody>${L.map(e => `<tr>
    <td data-l="Nama siswa"><b>${esc(e.nama || '(tanpa nama)')}</b></td>
    <td data-l="Jenjang">${esc(jenjang(e))}</td>
    <td data-l="Orang tua/wali">${esc(ortu(e))}</td>
    <td data-l="Disimpan" class="nw">${esc(W.waktuIndo(e.waktu))}</td>
    <td data-l="Status"><span class="pill ${e.diperiksa ? 'ok' : 'wait'}">${e.diperiksa ? 'Sudah diperiksa' : 'Belum diperiksa'}</span></td>
    <td data-l="Wawancara">${(g => wpill(1, g.w1) + ' ' + wpill(2, g.w2))(wOf(e))}</td>
    <td class="a"><button type="button" class="btn sm" data-open="${esc(key(e))}">Buka</button></td></tr>`).join('')}</tbody></table></div>`;
  const O = orphans();
  if (O.length) $('#glist').innerHTML += `<div class="gnote orph"><b>${O.length} anak punya hasil wawancara tetapi belum ada formulir siswa dengan nama yang sama:</b><div>${O.map(x => `<button type="button" class="btn ghost sm" data-open="o/${esc(x.k)}">${esc(x.nama)}</button>`).join(' ')}</div><small>Biasanya karena penulisan nama berbeda. Cek ejaan nama pada formulir siswa atau wawancara.</small></div>`;
};
const detailO = k => {
  const x = orphans().find(o => 'o/' + o.k === k); if (!x) { W.closeModal(); openKey = null; return; }
  openKey = k;
  const ov = W.modal(`<div class="dtop"><div><h2>${esc(x.nama)}</h2><p class="subt">Formulir siswa belum ditemukan untuk nama ini · hanya hasil wawancara</p></div><button type="button" class="btn ghost sm" data-close aria-label="Tutup">Tutup</button></div>
    ${partHtml('Wawancara Walimurid Baru', x.w1, w1Sections, 'Belum ada hasil Wawancara Walimurid Baru.')}${partHtml('Wawancara Walimurid 2', x.w2, w2Sections, 'Belum ada hasil Wawancara Walimurid 2.')}`);
  ov.querySelector('.modal').scrollTop = 0;
};
const detail = k => {
  if (k.startsWith('o/')) return detailO(k);
  const en = E.find(e => key(e) === k); if (!en) { W.closeModal(); openKey = null; return; }
  openKey = k; useCfg(en);
  const src = F.entrySrc(en);
  const ov = W.modal(`<div class="dtop"><div><h2>${esc(en.nama || '(tanpa nama)')}</h2><p class="subt">Formulir ${esc(FORMS[fm(en)].label)} · jenjang ${esc(jenjang(en))} · disimpan ${esc(W.waktuIndo(en.waktu))}</p></div><button type="button" class="btn ghost sm" data-close aria-label="Tutup">Tutup</button></div>
    <div class="row dact"><button type="button" class="btn${en.diperiksa ? ' ghost' : ''}" id="dcek">${en.diperiksa ? 'Batalkan tanda diperiksa' : 'Tandai sudah diperiksa'}</button><button type="button" class="btn ghost" id="dpdf">Unduh PDF lengkap</button><button type="button" class="btn ghost del" id="ddel">Hapus formulir siswa</button></div>
    <div class="status" id="dmsg"></div>
    <h2 class="gpart">Identitas siswa</h2>${W.summaryHtml(src, false)}
    ${partHtml('Wawancara Walimurid Baru', wOf(en).w1, w1Sections, 'Belum ada hasil Wawancara Walimurid Baru untuk nama ini.')}${partHtml('Wawancara Walimurid 2', wOf(en).w2, w2Sections, 'Belum ada hasil Wawancara Walimurid 2 untuk nama ini.')}`);
  ov.querySelector('.modal').scrollTop = 0;
  $('#dcek').onclick = async e => {
    const b = e.currentTarget; b.disabled = true;
    try { const r = await W.role; await r.db.doc('kiriman/' + en.owner).update({ entri: { [en.id]: { diperiksa: !en.diperiksa } } }); }
    catch (err) { $('#dmsg').textContent = 'Gagal menyimpan status: ' + (err.code || err.message); $('#dmsg').className = 'status err'; b.disabled = false; }
  };
  $('#dpdf').onclick = async () => { useCfg(en); const s = $('#status'); await W.pdf(src, en.waktu, extraPdf(wOf(en))); $('#dmsg').textContent = s ? s.textContent : ''; $('#dmsg').className = s ? s.className : 'status'; };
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
  const redraw = () => {
    if ($('#glist') && document.activeElement && document.activeElement.id === 'gq') list(); else render();
    if (openKey && $('#ov')) detail(openKey);
  };
  const sub = (name, set) => r.db.collection(name).onSnapshot(snap => { set(snap.docs.map(d => ({ _id: d.id, ...d.data() })).sort((a, b) => String(b.waktu).localeCompare(String(a.waktu)))); if (loaded) redraw(); }, () => {});
  sub('jawaban', l => { W1 = l; }); sub('jawaban2', l => { W2 = l; });
  r.db.collection('kiriman').onSnapshot(snap => { loaded = true; clearTimeout(tm); E = F.flatKiriman(snap); redraw(); }, err => note('Gagal memuat data (' + (err.code || err.message) + ').'));
};
}
