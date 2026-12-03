{
const F = window.FORM;
const PER = 5;
const ASLI = [
  ['Apa yang menjadi alasan Ayah/Bunda memilih Madani Islamic School sebagai tempat pendidikan anak Ayah/Bunda ?'],
  ['Apakah keinginan sekolah di Madani Islamic School muncul dari anak atau orang tua atau pilihan bersama anak dan orang tua ?'],
  ['Apakah anak Ayah/Bunda ke sekolah sendiri atau diantar ? Jika diantar siapakah yang mengantar ke sekolah ?'],
  ['Siapakah yang mendampingi anak belajar dirumah ?'],
  ['Sudah tahukah Ayah/Bunda aturan di Madani Islamic School ?'],
  ['Siapkah Ayah dan Bunda untuk ikut dan tertib dengan aturan yang sudah kami sampaikan ?'],
  ['Siapkan Ayah/Bunda membiarkan anak menjalani konsekuensi ketika mereka melanggar aturan dan kesepakatan yang sudah ditetapkan atau disepakati bersama ?'],
  ['Bersediakan Ayah dan Bunda berkomunikasi dengan sekolah jika ada hal – hal yang kurang berkenan dan perlu di komunikasikan dengan orang tua tentang anak ?'],
  ['Bersediakah Ayah/Bunda ikut dan mendukung keputusan sekolah untuk kemajuan anak – anak kita ?'],
  ['Pililah kelas yang Ayah/Bunda ambil :', 'satu', ['Semi Full Day', 'Fullday', 'Kelas Internasional', 'Tahfizh', 'Inklusi (dari hasil assessment)']],
  ['Kewajiban dibayar setiap bulannya sebelum tanggal 10'],
  ['Jika sebelum ujian kewajiban tidak dibayar, maka anak tidak ikut ujian'],
  ['Mengkomunikasikan dengan wali kelas jika anak tidak hadir (sakit, izin dan berhalangan)'],
  ['Penjemputan anak paling lama jam 17.00'],
  ['Role penyelesaian masalah anak di kelas :', 'banyak', ['Wali kelas', 'Koordinator Tingkat', 'Waka Kesiswaan', 'Kepala Sekolah']]
].map((q, i) => ({ id: 'q' + (i + 1), teks: q[0], tipe: q[1] || 'teks', opsi: q[2] || [] }));
const clone = o => JSON.parse(JSON.stringify(o));
let Q = clone(ASLI), editQ = null, canEditQ = true, remote = false;
const $ = s => document.querySelector(s), esc = s => W.esc(s);

const qField = (q, n) => q.tipe === 'teks' ? { t: 'area', id: q.id, l: `${n}. ${q.teks}` } : { t: q.tipe === 'satu' ? 'radio' : 'check', id: q.id, l: `${n}. ${q.teks}`, o: q.opsi, d: q.tipe === 'banyak' ? 'Boleh pilih lebih dari satu.' : '' };
const answer = (q, src) => { const v = src[q.id]; return Array.isArray(v) ? v.join(', ') : String(v || '').trim(); };
F.steps = (src = W.st) => {
  const list = src && src.__qa ? src.__qa.map(x => ({ id: x.id, teks: x.q, tipe: x.tipe, opsi: x.opsi || [] })) : Q;
  const S = [{ title: 'Identitas', short: 'Identitas', desc: 'Data anak yang akan didaftarkan.', fields: [
    { t: 'text', id: 'nama', l: 'Nama', req: 1 }, { t: 'text', id: 'asal', l: 'Asal TK', w: 'half' }, { t: 'text', id: 'usia', l: 'Usia', w: 'half', ph: 'mis. 6 tahun 4 bulan' }
  ] }];
  for (let i = 0; i < list.length; i += PER) {
    const part = list.slice(i, i + PER), a = i + 1, b = i + part.length;
    const rg = a === b ? `${a}` : `${a}–${b}`;
    S.push({ title: `Pertanyaan ${rg}`, short: `No. ${rg}`, desc: i === 0 ? 'Daftar pertanyaan wawancara orang tua.' : '', fields: part.map((q, k) => qField(q, i + k + 1)), qa: s => part.map((q, k) => [i + k + 1, q.teks, answer(q, s)]) });
  }
  S.push({ title: 'Periksa & Simpan', short: 'Simpan', kind: 'sum', desc: 'Periksa kembali jawaban. Pilih "Ubah" untuk memperbaiki.' });
  return S;
};

/* ---------- storage ---------- */
F.send = async (r, st) => {
  const { __sig, ...data } = st;
  await r.db.collection('jawaban').add({ nama: String(st.nama || '').trim(), asal: st.asal || '', usia: st.usia || '', waktu: new Date().toISOString(), data, qa: Q.map(q => ({ id: q.id, q: q.teks, tipe: q.tipe, opsi: q.opsi, j: answer(q, st) })) });
};
F.sentMsg = st => `Hasil wawancara ${String(st.nama).trim()} sudah tersimpan.`;
F.entrySrc = en => ({ ...(en.data || {}), __qa: en.qa || [] });
F.remove = async (r, en) => r.db.doc('jawaban/' + en._id).delete();
F.csvRows = E => {
  const max = Math.max(0, ...E.map(e => (e.qa || []).length)), head = ['Disimpan', 'Nama', 'Asal TK', 'Usia'];
  for (let i = 1; i <= max; i++) head.push('Pertanyaan ' + i, 'Jawaban ' + i);
  return [head, ...E.map(e => { const r = [W.waktuIndo(e.waktu), e.nama, e.asal, e.usia]; (e.qa || []).forEach(x => r.push(x.q, x.j)); return r; })];
};

/* ---------- question editor ---------- */
F.customRender = () => {
  const track = $('#track'), nav = $('#nav');
  if (W.mode !== 'edit') { track.hidden = nav.hidden = false; return false; }
  track.hidden = nav.hidden = true;
  $('#main').innerHTML = `<div class="col stepbody"><div class="head"><p class="num">Mode edit</p><h2>Edit pertanyaan wawancara</h2><p>Ubah teks, jenis jawaban, dan urutan; tambah atau hapus pertanyaan. ${remote ? 'Setelah disimpan, perubahan berlaku untuk semua yang membuka link ini.' : 'Perubahan disimpan di perangkat ini.'}</p></div>
  <div class="eds">${editQ.map((q, i) => `<section class="eq" data-i="${i}">
    <div class="eqh"><b>${i + 1}</b><span class="sp"></span>
      <button type="button" class="btn ghost sm" data-mv="-1" data-i="${i}" aria-label="Naikkan pertanyaan ${i + 1}"${i ? '' : ' disabled'}>↑</button>
      <button type="button" class="btn ghost sm" data-mv="1" data-i="${i}" aria-label="Turunkan pertanyaan ${i + 1}"${i < editQ.length - 1 ? '' : ' disabled'}>↓</button>
      <button type="button" class="btn ghost sm del" data-del="${i}">Hapus</button></div>
    <label class="l" for="eq_${i}">Pertanyaan</label>
    <textarea class="inp" id="eq_${i}" rows="2" data-e="teks" data-i="${i}" placeholder="Tulis pertanyaan">${esc(q.teks)}</textarea>
    <label class="l" for="et_${i}">Jenis jawaban</label>
    <select class="inp" id="et_${i}" data-e="tipe" data-i="${i}">
      <option value="teks"${q.tipe === 'teks' ? ' selected' : ''}>Isian teks</option>
      <option value="satu"${q.tipe === 'satu' ? ' selected' : ''}>Pilihan – pilih satu</option>
      <option value="banyak"${q.tipe === 'banyak' ? ' selected' : ''}>Pilihan – boleh lebih dari satu</option></select>
    ${q.tipe === 'teks' ? '' : `<label class="l" for="eo_${i}">Pilihan jawaban <span class="d" style="display:inline">(satu per baris)</span></label><textarea class="inp" id="eo_${i}" rows="${Math.max(3, q.opsi.length + 1)}" data-e="opsi" data-i="${i}">${esc(q.opsi.join('\n'))}</textarea>`}
  </section>`).join('')}
  <button type="button" class="addq" id="addQ">+ Tambah pertanyaan</button></div>
  <div class="edbar"><button type="button" class="btn" id="eSave">Simpan perubahan</button><button type="button" class="btn ghost" id="eCancel">Batal</button><button type="button" class="btn ghost" id="eReset">Kembalikan ke pertanyaan asli</button><span class="status" id="emsg"></span></div></div>`;
  wireEditor();
  return true;
};
const openEditor = add => {
  if (W.mode !== 'edit') { editQ = clone(Q); W.mode = 'edit'; }
  if (add) editQ.push({ id: 'q' + W.uid(), teks: '', tipe: 'teks', opsi: [] });
  W.render();
  if (add) { const all = document.querySelectorAll('[data-e="teks"]'); const l = all[all.length - 1]; l.scrollIntoView({ block: 'center' }); l.focus({ preventScroll: true }); }
  else window.scrollTo(0, 0);
};
const wireEditor = () => {
  const m = $('#main');
  m.oninput = e => { if (W.mode !== 'edit') return; const t = e.target, q = editQ[+t.dataset.i]; if (!q) return; if (t.dataset.e === 'teks') q.teks = t.value; if (t.dataset.e === 'opsi') q.opsi = t.value.split('\n').map(s => s.trim()).filter(Boolean); };
  m.onchange = e => { if (W.mode !== 'edit') return; const t = e.target; if (t.dataset.e === 'tipe') { const q = editQ[+t.dataset.i]; q.tipe = t.value; if (q.tipe !== 'teks' && !q.opsi.length) q.opsi = ['Pilihan 1', 'Pilihan 2']; W.render(); } };
  m.onclick = e => {
    if (W.mode !== 'edit') return;
    const mv = e.target.closest('[data-mv]'), del = e.target.closest('[data-del]');
    if (mv) { const i = +mv.dataset.i, j = i + +mv.dataset.mv; [editQ[i], editQ[j]] = [editQ[j], editQ[i]]; W.render(); }
    if (del) { if (del.dataset.sure !== '1') { del.dataset.sure = '1'; del.textContent = 'Yakin hapus?'; return; } editQ.splice(+del.dataset.del, 1); W.render(); }
    if (e.target.closest('#addQ')) openEditor(true);
  };
  $('#eCancel').onclick = () => { W.mode = 'form'; editQ = null; W.render(); };
  $('#eReset').onclick = e => { const b = e.currentTarget; if (b.dataset.sure !== '1') { b.dataset.sure = '1'; b.textContent = 'Yakin? Klik sekali lagi'; return; } editQ = clone(ASLI); W.render(); };
  $('#eSave').onclick = async () => {
    const bersih = editQ.map(q => ({ ...q, teks: q.teks.trim() })).filter(q => q.teks);
    const r = await W.role, b = $('#eSave'); b.disabled = true; b.textContent = 'Menyimpan…';
    try {
      if (r.db && r.canEdit) await r.db.doc('pengaturan/pertanyaan').set({ daftar: bersih, diubah: new Date().toISOString() });
      else try { localStorage.setItem('waw:pertanyaan', JSON.stringify(bersih)); } catch {}
      Q = bersih; W.mode = 'form'; editQ = null; W.cur = 1; W.render(); window.scrollTo(0, 0);
    } catch (err) { $('#emsg').textContent = 'Gagal menyimpan: ' + (err.code || err.message); $('#emsg').className = 'status err'; b.disabled = false; b.textContent = 'Simpan perubahan'; }
  };
};
$('#btnEdit').onclick = () => openEditor(false);
$('#btnAdd').onclick = () => openEditor(true);

F.init = () => { if (!remote) try { const l = JSON.parse(localStorage.getItem('waw:pertanyaan') || 'null'); if (Array.isArray(l) && l.length) Q = l; } catch {} };
F.onRole = r => {
  if (!r.db) return;
  canEditQ = !!r.canEdit;
  $('#btnEdit').hidden = $('#btnAdd').hidden = !canEditQ;
  remote = true;
  r.db.doc('pengaturan/pertanyaan').onSnapshot(s => {
    const d = s.exists && s.data();
    Q = d && Array.isArray(d.daftar) && d.daftar.length ? d.daftar : clone(ASLI);
    if (W.mode === 'form') W.render();
  }, () => {});
  if (r.canEdit) W.watchEntries(r, cb => r.db.collection('jawaban').onSnapshot(snap => cb(snap.docs.map(d => ({ _id: d.id, ...d.data() })).sort((a, b) => String(b.waktu).localeCompare(String(a.waktu)))), () => {}));
};
}
