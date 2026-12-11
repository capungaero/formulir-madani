{
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const BULAN = ['Januari','Februari','Maret','April','Mei','Juni','Juli','Agustus','September','Oktober','November','Desember'];
const tglIndo = d => `${d.getDate()} ${BULAN[d.getMonth()]} ${d.getFullYear()}`;
const tglISO = v => { const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(v || ''); return m ? `${+m[3]} ${BULAN[+m[2] - 1]} ${m[1]}` : (v || ''); };
const waktuIndo = iso => { const d = new Date(iso); return isNaN(d) ? String(iso || '') : tglIndo(d) + ', ' + String(d.getHours()).padStart(2, '0') + '.' + String(d.getMinutes()).padStart(2, '0'); };
const use = n => (window.claude && window.claude.use) ? window.claude.use(n).catch(() => null) : Promise.resolve(null);
const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
const F = window.FORM;
const W = window.W = { $, $$, esc, uid, tglIndo, waktuIndo, st: {}, cur: 0, viewing: null, mode: 'form' };

/* ---------- values ---------- */
const arr = v => Array.isArray(v) ? v : [];
const valOf = (f, src) => {
  const v = src[f.id];
  if (f.t === 'text' || f.t === 'area') return String(v || '').trim() && (f.type === 'date' ? tglISO(v) : String(v).trim());
  if (f.t === 'radio') { if (!v) return ''; const lain = String(src[f.id + '_lain'] || '').trim(); return v === f.other && lain ? `${v.replace(/\s*:\s*$/, '')}: ${lain}` : v; }
  if (f.t === 'check') { const lain = String(src[f.id + '_lain'] || '').trim(); return arr(v).map(o => o === f.other && lain ? `${o}: ${lain}` : o).join(', '); }
  if (f.t === 'file') return v && v.id ? 'Terunggah: ' + (v.name || 'berkas') : '';
  return '';
};
const rowsOf = (step, src) => {
  const out = [];
  for (const f of step.fields || []) {
    if (f.when && !f.when(src)) continue;
    if (f.t === 'table') {
      const n = +src[f.id + '_n'] || 0; if (n) out.push([f.l + ' – jumlah', n + ' orang']);
      arr(src[f.id]).slice(0, n).forEach((r, i) => { const t = [r && r.nama, r && r.umur && (r.umur + (/^\d+$/.test(r.umur) ? ' th' : '')), r && r.pend].filter(Boolean).join(', '); if (t) out.push([`${f.l} ${i + 1}`, t]); });
    } else if (f.id && f.t !== 'sig') { const v = valOf(f, src); if (v) out.push(f.t === 'file' ? [f.l, v, src[f.id]] : [f.l, v]); }
  }
  return out;
};
W.rowsOf = rowsOf;
const steps = src => F.steps(src);
/* Semua kolom wajib diisi, kecuali: judul/catatan, kolom yang disembunyikan (when), atau yang boleh kosong pada kondisi tertentu (optIf). */
const isReq = (f, src = W.st) => F.reqOnly ? !!f.req : !(f.t === 'sub' || f.t === 'note' || f.t === 'stmt' || f.t === 'copy' || f.opt || (f.when && !f.when(src)) || (f.optIf && f.optIf(src)));
const filled = (f, src) => {
  if (f.t === 'sig') return !!src.__sig;
  if (f.t === 'file') return !!(src[f.id] && src[f.id].id);
  if (f.t === 'table') {
    const c = src[f.id + '_n']; if (c === undefined || c === null || c === '') return false;
    const n = Math.min(12, +c || 0), rows = arr(src[f.id]);
    for (let r = 0; r < n; r++) { const x = rows[r] || {}; if (!String(x.nama || '').trim() || !String(x.umur || '').trim() || !String(x.pend || '').trim()) return false; }
    return true;
  }
  const v = src[f.id], lain = f.other ? String(src[f.id + '_lain'] || '').trim() : 'x';
  if (f.t === 'check') return (f.pick ? arr(v).length === f.pick : arr(v).length > 0) && (!arr(v).includes(f.other) || !!lain);
  if (f.t === 'radio') return !!String(v || '').trim() && (v !== f.other || !!lain);
  return !!String(v || '').trim();
};
const missing = (step, src = W.st) => (step.fields || []).filter(f => isReq(f, src) && !filled(f, src));

/* ---------- field html ---------- */
const fieldHtml = f => {
  if (f.when && !f.when(W.st)) return '';
  const st = W.st, w = f.w ? ' ' + f.w : '', R = isReq(f) ? '<span class="req" aria-label="wajib">*</span>' : '', D = f.d ? `<span class="d">${esc(f.d)}</span>` : '';
  const ro = W.viewing ? ' disabled' : '';
  switch (f.t) {
    case 'sub': return `<h3 class="sub">${esc(f.l)}</h3>`;
    case 'note': return `<div class="note">${esc(f.d)}</div>`;
    case 'stmt': return `<div class="fd"><div class="stmt">${esc(f.d)}</div></div>`;
    case 'copy': return `<div class="fd"><button type="button" class="lnk" data-copy="${f.to}"${ro}>Salin alamat dari data tempat tinggal siswa</button></div>`;
    case 'text': return `<div class="fd${w}" data-fd="${f.id}"><label class="l" for="i_${f.id}">${esc(f.l)}${R}</label>${D}<input class="inp" id="i_${f.id}" data-k="${f.id}" type="${f.type || 'text'}"${f.mode ? ` inputmode="${f.mode}"` : ''}${f.list ? ` list="dl_${f.list}"` : ''}${f.city ? ` data-city="${f.city}" role="combobox" aria-autocomplete="list" aria-expanded="false" aria-controls="sg_${f.id}"` : ''} placeholder="${esc(f.ph || '')}" value="${esc(st[f.id] || '')}" autocomplete="${f.city ? 'kota-x' : 'off'}"${ro}>${f.city ? `<div class="sug" id="sg_${f.id}" role="listbox" aria-label="Pilihan kota/kabupaten" hidden></div>` : ''}</div>`;
    case 'area': return `<div class="fd${w}" data-fd="${f.id}"><label class="l" for="i_${f.id}">${esc(f.l)}${R}</label>${D}<textarea class="inp" id="i_${f.id}" data-k="${f.id}" rows="3" placeholder="${esc(f.ph || 'Tulis jawaban di sini')}"${ro}>${esc(st[f.id] || '')}</textarea></div>`;
    case 'radio': case 'check': {
      const multi = f.t === 'check', cur = multi ? arr(st[f.id]) : st[f.id];
      const chips = f.o.map(o => { const on = multi ? cur.includes(o) : cur === o; return `<label class="chip ${multi ? 'c' : 'r'}${on ? ' on' : ''}"><input type="${multi ? 'checkbox' : 'radio'}" name="${f.id}" data-k="${f.id}" value="${esc(o)}"${on ? ' checked' : ''}${ro}><span class="mk"></span><span>${esc(o)}</span></label>`; }).join('');
      const showO = f.other && (multi ? cur.includes(f.other) : cur === f.other);
      return `<div class="fd${w}" data-fd="${f.id}" role="${multi ? 'group' : 'radiogroup'}" aria-labelledby="lb_${f.id}"><span class="l" id="lb_${f.id}">${esc(f.l)}${R}</span>${D}${f.pick ? `<span class="d">Terpilih ${arr(st[f.id]).length} dari ${f.pick}</span>` : ''}${W.pickMsg === f.id ? `<div class="emsg">Maksimal ${f.pick} pilihan. Lepas salah satu dulu.</div>` : ''}<div class="chips">${chips}</div>${f.other ? `<input class="inp other" data-k="${f.id}_lain" placeholder="${esc(f.otherL || 'Sebutkan')}" value="${esc(st[f.id + '_lain'] || '')}" aria-label="${esc(f.l + ': ' + (f.otherL || 'sebutkan'))}"${showO ? '' : ' hidden'}${ro}>` : ''}</div>`;
    }
    case 'table': {
      const n = +st[f.id + '_n'] || 0;
      return `<div class="fd" data-fd="${f.id}"><label class="l" for="c_${f.id}">${esc(f.l)}${R}</label>${D}<div class="cnt"><input class="inp" id="c_${f.id}" type="number" min="0" max="12" inputmode="numeric" data-cnt="${f.id}" value="${n || ''}" placeholder="0"${ro}><span>orang, yaitu:</span></div><div class="sd" id="sd_${f.id}">${tableRows(f)}</div></div>`;
    }
    case 'file': {
      const v = st[f.id], u = (W.up || {})[f.id] || {}, pv = (W.prev || {})[f.id], has = !!(v && v.id);
      return `<div class="fd" data-fd="${f.id}"><span class="l" id="lb_${f.id}">${esc(f.l)}${R}</span>${D}<div class="upl">
        ${has ? `<div class="upv">${pv ? `<img src="${pv}" alt="">` : '<span class="okm" aria-hidden="true">✓</span>'}<div><b>${esc(v.name || 'Berkas')}</b><small>Sudah terunggah${v.size ? ' · ' + kb(v.size) : ''}</small></div></div>` : ''}
        ${u.busy ? '<div class="status" role="status">Mengunggah dan mengecilkan file… mohon tunggu.</div>' : ''}${u.err ? `<div class="status err" role="alert">${esc(u.err)}</div>` : ''}
        ${W.viewing ? '' : `<div class="row"><label class="btn ghost upb"><input type="file" data-file="${f.id}" accept="${esc(f.accept)}" aria-labelledby="lb_${f.id}"${u.busy ? ' disabled' : ''}>${u.busy ? 'Mengunggah…' : has ? 'Ganti file' : f.kind === 'foto' ? 'Pilih foto / ambil foto' : 'Pilih file / ambil foto'}</label>${has && !u.busy ? `<button type="button" class="lnk" data-fclear="${f.id}">Hapus</button>` : ''}</div>`}
      </div></div>`;
    }
    case 'sig': return `<div class="fd" data-fd="__sig"><span class="l">Tanda tangan orangtua/wali${R}</span><span class="d">Gunakan jari (HP) atau mouse untuk menandatangani di dalam kotak.</span><div class="sigbox" id="sigbox"><span class="base"></span><canvas aria-label="Kotak tanda tangan digital"></canvas><span class="hint">Tanda tangan di sini</span><button type="button" class="clr">Hapus</button></div></div>`;
  }
  return '';
};
const tableRows = f => {
  const n = Math.min(12, +W.st[f.id + '_n'] || 0), rows = arr(W.st[f.id]), ro = W.viewing ? ' disabled' : '';
  if (!n) return '';
  let h = '<div class="sdr sdh"><span></span><span>Nama</span><span>Umur</span><span>Pendidikan/Pekerjaan</span></div>';
  for (let r = 0; r < n; r++) { const x = rows[r] || {}; h += `<div class="sdr"><span class="no">${r + 1}.</span><input class="inp s1" data-k="${f.id}.${r}.nama" placeholder="Nama" value="${esc(x.nama || '')}" aria-label="${esc(f.l)} ${r + 1}: nama"${ro}><input class="inp s2" data-k="${f.id}.${r}.umur" placeholder="Umur" inputmode="numeric" value="${esc(x.umur || '')}" aria-label="${esc(f.l)} ${r + 1}: umur"${ro}><input class="inp s3" data-k="${f.id}.${r}.pend" placeholder="Pendidikan / pekerjaan" value="${esc(x.pend || '')}" aria-label="${esc(f.l)} ${r + 1}: pendidikan atau pekerjaan"${ro}></div>`; }
  return h;
};

/* ---------- berkas: tampilan ---------- */
const kb = n => n >= 1048576 ? (n / 1048576).toFixed(1) + ' MB' : Math.max(1, Math.round(n / 1024)) + ' KB';
W.fileHtml = v => {
  const u = '/api/berkas/' + encodeURIComponent(v.id) + '.' + encodeURIComponent(v.ext), img = v.ext !== 'pdf';
  return `<a class="fl" href="${u}" target="_blank" rel="noopener">${img ? `<img src="${u}" alt="${esc(v.name || 'Berkas')}" loading="lazy">` : ''}<span>${img ? 'Buka ukuran penuh' : 'Buka PDF'}${v.name ? ' · ' + esc(v.name) : ''}${v.size ? ' · ' + kb(v.size) : ''}</span></a>`;
};

/* ---------- summary ---------- */
W.summaryHtml = (src, withEdit) => {
  const S = steps(src);
  return '<div class="sum">' + S.filter(s => s.kind !== 'sum').map(s => {
    const i = S.indexOf(s), rows = rowsOf(s, src), sig = (s.fields || []).some(f => f.t === 'sig');
    return `<section class="sec"><h3><span>${esc(s.title)}</span>${withEdit ? `<button type="button" class="lnk" data-go="${i}">Ubah</button>` : ''}</h3>${rows.length ? `<dl>${rows.map(([l, v, fo]) => `<dt>${esc(l)}</dt><dd>${fo && fo.id && !withEdit ? W.fileHtml(fo) : esc(v)}</dd>`).join('')}${sig ? `<dt>Tanda tangan</dt><dd>${src.__sig ? `<img src="${esc(src.__sig)}" alt="Tanda tangan">` : '<span style="color:var(--err)">Belum ditandatangani</span>'}</dd>` : ''}</dl>` : '<div class="none">Belum diisi.</div>'}</section>`;
  }).join('') + '</div>';
};

/* ---------- render ---------- */
W.render = () => {
  if (F.customRender && F.customRender()) return;
  const S = steps(W.st);
  W.cur = Math.max(0, Math.min(W.cur, S.length - 1));
  const s = S[W.cur], last = W.cur === S.length - 1;
  $('#bar').style.width = (S.length > 1 ? W.cur / (S.length - 1) * 100 : 100) + '%';
  $('#steps').innerHTML = S.map((x, i) => `<button type="button" data-go="${i}" class="${i < W.cur ? 'done' : ''}${x._bad ? ' bad' : ''}"${i === W.cur ? ' aria-current="step"' : ''}><b>${i + 1}</b>${esc(x.short || x.title)}</button>`).join('');
  const cur = $('#steps [aria-current]'); if (cur) cur.scrollIntoView({ block: 'nearest', inline: 'center' });
  let body;
  if (s.kind === 'sum') body = `${W.summaryHtml(W.st, !W.viewing)}${actionsHtml()}`;
  else body = `<div class="grid">${(s.fields || []).map(fieldHtml).join('')}</div>`;
  $('#main').innerHTML = `<div class="col stepbody"><div class="head"><p class="num">Langkah ${W.cur + 1} dari ${S.length}</p><h2>${esc(s.title)}</h2>${s.desc ? `<p>${esc(s.desc)}</p>` : ''}</div>${body}</div>`;
  $('#prev').disabled = W.cur === 0;
  $('#next').hidden = last;
  $('#next').textContent = S[W.cur + 1] && S[W.cur + 1].kind === 'sum' ? 'Periksa ›' : 'Lanjut ›';
  $('#where').textContent = s.short || s.title;
  if ($('#sigbox')) initSig();
  if (s.kind === 'sum') wireActions();
  F.afterRender && F.afterRender(s);
};
W.go = i => { W.cur = i; W.render(); window.scrollTo(0, 0); saveDraft(); };

/* ---------- events ---------- */
let tm;
const saveDraft = () => { if (W.viewing || W.done || W.sending || W.mode !== 'form') return; clearTimeout(tm); tm = setTimeout(() => { try { localStorage.setItem('draft:' + F.key, JSON.stringify({ st: W.st, cur: W.cur })); } catch {} }, 300); };
const clearBad = k => { const fd = $(`[data-fd="${CSS.escape(k)}"]`); if (fd && fd.classList.contains('bad')) { fd.classList.remove('bad'); const m = fd.querySelector('.emsg'); if (m) m.remove(); } };
document.addEventListener('input', e => {
  const t = e.target;
  if (W.viewing || W.mode !== 'form') return;
  if (t.dataset.cnt) { const id = t.dataset.cnt; W.st[id + '_n'] = Math.max(0, Math.min(12, parseInt(t.value) || 0)); const f = steps(W.st)[W.cur].fields.find(x => x.id === id); $('#sd_' + id).innerHTML = tableRows(f); saveDraft(); return; }
  const k = t.dataset.k; if (!k || t.type === 'radio' || t.type === 'checkbox') return;
  if (k.includes('.')) { const [id, r, c] = k.split('.'); const a = arr(W.st[id]).slice(); a[r] = { ...(a[r] || {}), [c]: t.value }; W.st[id] = a; }
  else W.st[k] = t.value;
  clearBad(k); saveDraft();
});
document.addEventListener('change', e => {
  const t = e.target, k = t.dataset.k;
  if (!k || (t.type !== 'radio' && t.type !== 'checkbox') || W.viewing) return;
  const f = steps(W.st)[W.cur].fields.find(x => x.id === k);
  if (t.type === 'radio') W.st[k] = t.value;
  else {
    const s = new Set(arr(W.st[k])); t.checked ? s.add(t.value) : s.delete(t.value);
    if (f && f.none && t.checked) { if (t.value === f.none) { s.clear(); s.add(f.none); } else s.delete(f.none); }
    W.pickMsg = null;
    if (f && f.pick && s.size > f.pick) { s.delete(t.value); W.pickMsg = f.id; }
    W.st[k] = [...s];
  }
  const fd = t.closest('.fd');
  fd.querySelectorAll('.chip').forEach(c => { const i = c.querySelector('input'); if (t.type === 'checkbox') i.checked = arr(W.st[k]).includes(i.value); c.classList.toggle('on', i.checked); });
  const o = fd.querySelector('.other');
  if (o && f) { const show = t.type === 'radio' ? W.st[k] === f.other : arr(W.st[k]).includes(f.other); o.hidden = !show; if (show && t.value === f.other) o.focus(); }
  clearBad(k); saveDraft();
  if (f && f.gate) W.render();
});
document.addEventListener('click', e => {
  const g = e.target.closest('[data-go]');
  if (g && !e.target.closest('.modal')) {
    const t = +g.dataset.go;
    if (!W.viewing && W.mode === 'form' && t > W.cur) {
      const S = steps(W.st); let bad = -1;
      for (let i = 0; i < Math.min(t, S.length); i++) if (missing(S[i]).length) { bad = i; break; }
      if (bad >= 0) { if (bad !== W.cur) W.go(bad); setTimeout(() => markBad(missing(steps(W.st)[bad])), 30); return; }
    }
    W.go(t); return;
  }
  const c = e.target.closest('[data-copy]');
  if (c && !W.viewing) { const p = c.dataset.copy; ['rt', 'rw', 'kel', 'kec', 'kota', 'prov', 'pos'].forEach(x => { if (W.st['s_' + x]) W.st[p + x] = W.st['s_' + x]; }); W.render(); saveDraft(); }
});
/* ---------- unggah berkas: gambar dikecilkan otomatis di browser, PDF dikirim apa adanya ---------- */
W.up = {}; W.prev = {};
const resetFiles = () => { Object.values(W.prev).forEach(u => u && URL.revokeObjectURL(u)); W.up = {}; W.prev = {}; };
W.resetFiles = resetFiles;
const toJpeg = (cv, q) => new Promise(r => cv.toBlob(r, 'image/jpeg', q));
const shrink = async (file, edge, limit) => {
  let bmp; try { bmp = await createImageBitmap(file, { imageOrientation: 'from-image' }); } catch { bmp = await createImageBitmap(file); }
  let out = null;
  for (const [e, q] of [[edge, .82], [edge, .7], [edge * .8, .65], [edge * .65, .6]]) {
    const sc = Math.min(1, e / Math.max(bmp.width, bmp.height)), w = Math.max(1, Math.round(bmp.width * sc)), h = Math.max(1, Math.round(bmp.height * sc));
    const cv = document.createElement('canvas'); cv.width = w; cv.height = h;
    const cx = cv.getContext('2d'); cx.fillStyle = '#fff'; cx.fillRect(0, 0, w, h); cx.drawImage(bmp, 0, 0, w, h);
    out = await toJpeg(cv, q); if (!out) throw new Error('encode');
    if (out.size <= limit) break;
  }
  if (bmp.close) bmp.close();
  return out;
};
const UP_ERR = { rate_limited: 'Terlalu banyak unggahan. Coba lagi beberapa menit lagi.', storage_full: 'Penyimpanan sekolah penuh. Silakan hubungi pihak sekolah.', too_large: 'File terlalu besar. Pilih foto atau scan dengan ukuran lebih kecil.', http_413: 'File terlalu besar. Pilih foto atau scan dengan ukuran lebih kecil.', bad_file: 'Isi file tidak dikenali. Pilih foto JPG/PNG atau PDF.', bad_type: 'Format file tidak didukung. Pilih foto JPG/PNG atau PDF.' };
document.addEventListener('change', async e => {
  const t = e.target; if (!t.matches || !t.matches('input[data-file]') || W.viewing) return;
  const id = t.dataset.file, file = t.files && t.files[0]; t.value = '';
  const f = steps(W.st).flatMap(x => x.fields || []).find(x => x.id === id);
  if (!f || !file || (W.up[id] && W.up[id].busy)) return;
  W.up[id] = { busy: 1 }; W.render();
  try {
    let blob = file;
    if (file.type === 'application/pdf' && f.kind !== 'foto') { if (file.size > 8 * 1024 * 1024) throw { msg: 'File PDF terlalu besar (maksimal 8 MB). Foto saja halamannya, atau scan dengan ukuran lebih kecil.' }; }
    else if (file.type.startsWith('image/')) {
      try { blob = await shrink(file, f.kind === 'foto' ? 1000 : 2000, f.kind === 'foto' ? 350 * 1024 : 1000 * 1024); }
      catch { throw { msg: 'Foto tidak bisa dibaca. Coba foto ulang, atau pilih file berformat JPG atau PNG.' }; }
    } else throw { msg: f.kind === 'foto' ? 'Pas foto harus berupa gambar (JPG atau PNG).' : 'Format file tidak didukung. Pilih foto (JPG/PNG) atau PDF.' };
    const j = await window.VPS.upload(f.kind, blob);
    W.st[id] = { id: j.id, ext: j.ext, name: file.name, size: j.size };
    if (W.prev[id]) URL.revokeObjectURL(W.prev[id]);
    W.prev[id] = blob.type.startsWith('image/') ? URL.createObjectURL(blob) : '';
    delete W.up[id]; saveDraft();
  } catch (err) { W.up[id] = { err: (err && err.msg) || UP_ERR[err && err.code] || 'Gagal mengunggah. Periksa koneksi internet lalu coba lagi.' }; }
  W.render();
});
document.addEventListener('click', e => {
  const c = e.target.closest('[data-fclear]'); if (!c || W.viewing) return;
  const id = c.dataset.fclear; delete W.st[id]; delete W.up[id];
  if (W.prev[id]) { URL.revokeObjectURL(W.prev[id]); delete W.prev[id]; }
  W.render(); saveDraft();
});
$('#prev').onclick = () => W.go(W.cur - 1);
/* mulai dari awal: kosongkan semua isian dan draft di browser ini (dua kali klik untuk memastikan) */
$('#restart').onclick = e => {
  const b = e.currentTarget;
  if (b.dataset.sure !== '1') { b.dataset.sure = '1'; b.textContent = 'Yakin?'; setTimeout(() => { b.dataset.sure = ''; b.textContent = 'Mulai dari awal'; }, 4000); return; }
  b.dataset.sure = ''; b.textContent = 'Mulai dari awal';
  W.st = {}; F.init && F.init(W.st); W.resetFiles && W.resetFiles();
  clearTimeout(tm); try { localStorage.removeItem('draft:' + F.key); } catch {}
  W.go(0);
};
$('#next').onclick = () => {
  const s = steps(W.st)[W.cur], miss = missing(s);
  if (miss.length && !W.viewing) { markBad(miss); return; }
  W.go(W.cur + 1);
};
const markBad = miss => {
  miss.forEach(f => { const fd = $(`[data-fd="${CSS.escape(f.t === 'sig' ? '__sig' : f.id)}"]`); if (fd && !fd.classList.contains('bad')) { fd.classList.add('bad'); fd.insertAdjacentHTML('beforeend', '<div class="emsg">Wajib diisi.</div>'); } });
  const first = $('.fd.bad'); if (first) { first.scrollIntoView({ block: 'center', behavior: 'smooth' }); const i = first.querySelector('input:not([type=radio]):not([type=checkbox]),textarea'); if (i) i.focus({ preventScroll: true }); }
};
/* check every step; jump to the first incomplete one */
W.checkAll = () => {
  const S = steps(W.st);
  for (let i = 0; i < S.length; i++) { const m = missing(S[i]); if (m.length) { W.go(i); setTimeout(() => markBad(m), 30); return false; } }
  return true;
};

/* ---------- signature pad ---------- */
let pad;
const initSig = () => {
  const box = $('#sigbox'), cv = box.querySelector('canvas'), ctx = cv.getContext('2d');
  let drawing = false, last = null;
  const fit = () => {
    const r = cv.getBoundingClientRect(); if (!r.width) return;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    cv.width = Math.round(r.width * dpr); cv.height = Math.round(r.height * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0); ctx.lineCap = ctx.lineJoin = 'round'; ctx.strokeStyle = ctx.fillStyle = '#10226b'; ctx.lineWidth = 2.4;
    if (W.st.__sig) { const im = new Image(); im.onload = () => ctx.drawImage(im, 0, 0, r.width, r.height); im.src = W.st.__sig; }
    box.classList.toggle('done', !!W.st.__sig);
  };
  const pt = e => { const r = cv.getBoundingClientRect(); return { x: e.clientX - r.left, y: e.clientY - r.top }; };
  cv.addEventListener('pointerdown', e => { if (W.viewing) return; e.preventDefault(); cv.setPointerCapture(e.pointerId); drawing = true; last = pt(e); ctx.beginPath(); ctx.arc(last.x, last.y, 1.2, 0, 7); ctx.fill(); box.classList.add('done'); });
  cv.addEventListener('pointermove', e => { if (!drawing) return; const p = pt(e); ctx.beginPath(); ctx.moveTo(last.x, last.y); ctx.lineTo(p.x, p.y); ctx.stroke(); last = p; });
  const end = () => { if (!drawing) return; drawing = false; W.st.__sig = cv.toDataURL('image/png'); clearBad('__sig'); saveDraft(); };
  ['pointerup', 'pointercancel'].forEach(t => cv.addEventListener(t, end));
  box.querySelector('.clr').onclick = () => { if (W.viewing) return; W.st.__sig = ''; ctx.clearRect(0, 0, cv.width, cv.height); box.classList.remove('done'); saveDraft(); };
  if (pad) pad.disconnect();
  pad = new ResizeObserver(fit); pad.observe(cv);
};

/* ---------- status, modal, busy ---------- */
W.msg = (t, k = '') => { const el = $('#status'); if (el) { el.textContent = t; el.className = 'status ' + k; } };
W.modal = html => { W.closeModal(); const ov = document.createElement('div'); ov.className = 'ov'; ov.id = 'ov'; ov.innerHTML = `<div class="modal" role="dialog" aria-modal="true">${html}</div>`; ov.addEventListener('click', e => { if (e.target === ov || e.target.closest('[data-close]')) W.closeModal(); }); document.body.appendChild(ov); return ov; };
W.closeModal = () => { const o = $('#ov'); if (o) o.remove(); };

/* ---------- capabilities ---------- */
const CAPS = F.caps || ['db', 'user', 'downloads'], cap = n => CAPS.includes(n) ? use(n) : Promise.resolve(null);
W.dbP = cap('db'); W.userP = cap('user'); W.dlP = cap('downloads');
W.role = (async () => {
  const [db, user] = await Promise.all([W.dbP, W.userP]);
  let canEdit = false, canWrite = null, id = null;
  if (user) { try { canEdit = !!(await user.canEdit()); } catch {} try { canWrite = await user.can('data.write'); } catch {} try { id = await user.id(); } catch {} }
  return { db, canEdit, canWrite, id };
})();
W.save = async (filename, data, quiet) => {
  const dl = await W.dlP;
  if (!dl) {
    try {
      const blob = data instanceof Blob ? data : new Blob([data], { type: 'text/plain' }), u = URL.createObjectURL(blob), a = document.createElement('a');
      a.href = u; a.download = filename; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(u), 60000);
      if (!quiet) W.msg('File "' + filename + '" sedang diunduh. Cek folder Download / Unduhan di HP Anda.', 'ok'); return true;
    } catch { W.msg('Unduhan tidak tersedia di tampilan ini. Buka link di browser Chrome lalu coba lagi.', 'err'); return false; }
  }
  try { await dl.save({ filename, data }); if (!quiet) W.msg('File "' + filename + '" sudah diunduh.', 'ok'); return true; }
  catch (e) { W.msg(e && e.code === 'declined' ? 'Unduhan dibatalkan.' : 'Gagal mengunduh: ' + ((e && (e.message || e.code)) || e), e && e.code === 'declined' ? '' : 'err'); return false; }
};
W.csv = rows => '﻿' + rows.map(r => r.map(v => { const s = String(v ?? ''); return /[",;\n]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s; }).join(';')).join('\r\n');

/* ---------- PDF (clean document, built from the answers) ---------- */
const pdfTitle = src => src && src.jenjang && F.pdfTitle.length > 1 ? [F.pdfTitle[0], 'Jenjang ' + src.jenjang] : F.pdfTitle;
const pdfSafe = s => String(s ?? '').replace(/≥/g, '>=').replace(/≤/g, '<=').replace(/[^\x09\x0a\x20-\x7e\xa0-\xff–—‘’“”•…]/g, '');
W.pdfDoc = () => { const { jsPDF } = window.jspdf; return new jsPDF({ unit: 'mm', format: 'a4', compress: true }); };
/* menambahkan satu formulir ke dokumen; newPage: mulai di halaman baru (dipakai PDF gabungan) */
W.pdfAdd = (doc, src, when, extra, newPage) => {
  if (newPage) doc.addPage();
  const M = 16, WD = 210 - 2 * M; let y = 12;
  const need = h => { if (y + h > 289) { doc.addPage(); y = 13; } };
  const T = (txt, x, opt) => doc.text(pdfSafe(txt), x, y, opt);
  if (F.kop) { const h = WD * (window.KOP_R || 166 / 961); doc.addImage(window.KOP, 'JPEG', M, y, WD, h); y += h + 7; } else y += 6;
  doc.setFont('helvetica', 'bold'); doc.setFontSize(13);
  pdfTitle(src).forEach(t => { T(t, 105, { align: 'center' }); y += 6; });
  doc.setFont('helvetica', 'normal'); doc.setFontSize(8.5); doc.setTextColor(110);
  if (when) { T('Dikirim: ' + waktuIndo(when), 105, { align: 'center' }); y += 4; }
  doc.setTextColor(0); y += 4;
  const S = steps(src).filter(s => s.kind !== 'sum');
  const section = (title, qa, rows) => {
    need(26);
    doc.setFillColor(240, 232, 248); doc.rect(M, y - 4.6, WD, 7, 'F');
    doc.setFont('helvetica', 'bold'); doc.setFontSize(10.5); T(title.toUpperCase(), M + 2.5); y += 6.5;
    if (qa) {
      qa.forEach(([n, q, a]) => {
        doc.setFont('helvetica', 'bold'); doc.setFontSize(10);
        const ql = doc.splitTextToSize(pdfSafe(q), WD - 8);
        doc.setFont('helvetica', 'normal');
        const al = doc.splitTextToSize(pdfSafe(a || '-'), WD - 8);
        need(ql.length * 4.5 + al.length * 4.5 + 3);
        doc.setFont('helvetica', 'bold'); doc.text(n + '.', M + 1, y); doc.text(ql, M + 8, y); y += ql.length * 4.5;
        doc.setFont('helvetica', 'normal'); doc.setTextColor(16, 34, 107); doc.text(al, M + 8, y); doc.setTextColor(0); y += al.length * 4.5 + 2.2;
      });
      y += 2; return;
    }
    doc.setFontSize(9.5);
    if (!rows.length) { doc.setFont('helvetica', 'italic'); doc.setTextColor(120); T('(tidak diisi)', M + 2.5); doc.setTextColor(0); y += 7; return; }
    for (const [l, v] of rows) {
      doc.setFont('helvetica', 'normal');
      const ll = doc.splitTextToSize(pdfSafe(l), 58), vl = doc.splitTextToSize(pdfSafe(v), WD - 66);
      const h = Math.max(ll.length, vl.length) * 4.4 + 1.6; need(h);
      doc.setTextColor(95); doc.text(ll, M + 2.5, y); doc.setTextColor(0); doc.setFont('helvetica', 'bold'); doc.text(vl, M + 64, y);
      doc.setDrawColor(225); doc.line(M, y + h - 3.6, M + WD, y + h - 3.6);
      y += h;
    }
    y += 4;
  };
  for (const s of S) {
    if ((s.fields || []).some(f => f.t === 'sig')) continue;
    const rw = s.qa ? null : rowsOf(s, src);
    if (rw && !rw.length && (s.fields || []).some(f => f.t === 'file')) continue; /* langkah berkas tanpa unggahan: tidak perlu dicetak */
    section(s.title, s.qa ? s.qa(src) : null, rw);
  }
  if (F.sign) {
    doc.setFont('helvetica', 'normal'); doc.setFontSize(9.5);
    const p = doc.splitTextToSize(pdfSafe(F.sign), WD);
    need(p.length * 4.5 + 44); /* tinggi blok pengesahan sebenarnya, supaya ikut di halaman yang sama bila masih muat */
    doc.setFont('helvetica', 'bold'); doc.setFontSize(10.5); T('PENGESAHAN', M); y += 6;
    doc.setFont('helvetica', 'normal'); doc.setFontSize(9.5);
    doc.text(p, M, y); y += p.length * 4.5 + 3;
    const cx = 150;
    T('Payakumbuh, ' + (tglISO(src.ttd_tgl) || '.................'), cx, { align: 'center' }); y += 4.5;
    T('Mengetahui dan Menyetujui', cx, { align: 'center' }); y += 4.5;
    T('Orangtua/wali siswa', cx, { align: 'center' }); y += 1;
    if (src.__sig) { try { doc.addImage(src.__sig, 'PNG', cx - 23, y, 46, 20); } catch {} }
    y += 22;
    doc.setFont('helvetica', 'bold'); T('( ' + (String(src.ttd_nama || '').trim() || '................................') + ' )', cx, { align: 'center' });
  }
  /* bagian tambahan (mis. hasil wawancara) pada halaman guru: tiap bagian mulai di halaman baru */
  for (const p of extra || []) {
    y += 8; need(40); /* lanjut di halaman yang sama bila masih ada ruang, tanpa halaman kosong */
    doc.setFont('helvetica', 'bold'); doc.setFontSize(12); T(p.title, 105, { align: 'center' }); y += 6;
    doc.setFont('helvetica', 'normal'); doc.setFontSize(8.5); doc.setTextColor(110);
    if (p.when) { T('Dikirim: ' + waktuIndo(p.when), 105, { align: 'center' }); y += 4; }
    doc.setTextColor(0); y += 4;
    p.sections.forEach(x => section(x.title, x.qa || null, x.qa ? null : x.rows));
  }
};
W.pdfBlob = (src, when, extra) => { const doc = W.pdfDoc(); W.pdfAdd(doc, src, when, extra, false); return doc.output('blob'); };
W.fileBase = src => (F.short + ' - ' + (String(src[F.nameKey] || '').trim() || 'tanpa nama')).replace(/[\\/:*?"<>|]+/g, ' ').slice(0, 80);
/* pustaka PDF dan gambar kop dimuat hanya saat PDF akan dibuat (versi VPS), supaya halaman terbuka lebih cepat */
W.pdfReady = async () => {
  if (!window.jspdf) await new Promise((res, rej) => { const s = document.createElement('script'); s.src = '/vendor/jspdf.umd.min.js'; s.onload = res; s.onerror = () => rej(new Error('pustaka PDF gagal dimuat')); document.head.appendChild(s); });
  if (typeof window.KOP === 'string' && window.KOP.startsWith('/')) {
    const b = await (await fetch(window.KOP)).blob();
    window.KOP = await new Promise((res, rej) => { const r = new FileReader(); r.onload = () => res(r.result); r.onerror = rej; r.readAsDataURL(b); });
  }
};
W.pdf = async (src, when, extra) => {
  try { await W.pdfReady(); } catch (e) { W.msg('Pustaka PDF belum bisa dimuat. Periksa koneksi internet lalu coba lagi.', 'err'); return; }
  try { await W.save(W.fileBase(src) + '.pdf', W.pdfBlob(src, when, extra)); } catch (e) { W.msg('Gagal membuat PDF: ' + ((e && e.message) || e), 'err'); }
};

/* ---------- WhatsApp text ---------- */
const waText = () => {
  const L = [`*${pdfTitle(W.st).join(' ')}*`, ''];
  steps(W.st).filter(s => s.kind !== 'sum').forEach(s => {
    const rows = s.qa ? s.qa(W.st).map(([n, q, a]) => [n + '. ' + q, a || '-']) : rowsOf(s, W.st);
    if (!rows.length) return;
    L.push(`*${s.title}*`); rows.forEach(([l, v]) => L.push(`${l}: ${v}`)); L.push('');
  });
  if (F.sign) L.push(W.st.__sig ? '(Sudah ditandatangani secara digital – file PDF terlampir/menyusul)' : '(Belum ditandatangani)');
  return L.join('\n');
};

/* ---------- final-step actions ---------- */
const acts = () => F.actions || ['send', 'pdf', 'wa', 'reset'];
const actionsHtml = () => {
  if (W.viewing) return '';
  const A = acts();
  if (F.twoStep) return twoStepHtml(F.doneTitle, F.doneNote);
  return `<section class="act"><h3>${esc(F.doneTitle)}</h3><p id="sendNote">${esc(F.doneNote)}</p>
  <div class="row">${A.includes('send') ? `<button type="button" class="btn" id="btnSend"${F.sendAlways ? '' : ' hidden'}${W.done ? ' disabled' : ''}>${W.done ? 'Tersimpan ✓' : esc(F.sendLabel)}</button>` : ''}${A.includes('pdf') ? `<button type="button" class="btn${F.twoStep ? '' : ' ghost'}" id="btnPdf">${esc(F.pdfLabel || 'Unduh PDF')}</button>` : ''}${A.includes('wa') && F.wa ? `<a class="btn wa" id="btnWa" href="https://wa.me/${F.wa}" target="_blank" rel="noopener">${esc(F.waLabel || 'Kirim via WhatsApp')}</a>` : ''}${A.includes('reset') ? '<button type="button" class="btn ghost" id="btnReset">Kosongkan formulir</button>' : ''}</div>
  <div class="status" id="status" role="status" aria-live="polite"></div></section>`;
};
const twoStepHtml = (title, note) => `<section class="act"><h3>${esc(title)}</h3><p id="sendNote">${esc(note)}</p>
  <ol class="two">
    <li><b aria-hidden="true">1</b><div><p>Unduh formulir sebagai PDF. File ini berisi semua isian beserta tanda tangan.</p><button type="button" class="btn" id="btnPdf">${esc(F.pdfLabel || 'Unduh PDF')}</button></div></li>
    <li><b aria-hidden="true">2</b><div><p>Kirim ke WhatsApp sekolah${F.waShow ? ' (' + esc(F.waShow) + ')' : ''}. Setelah WhatsApp terbuka, tekan kirim, lalu lampirkan file PDF tadi dengan tombol 📎.</p><a class="btn wa" id="btnWa" href="https://wa.me/${F.wa}" target="_blank" rel="noopener">${esc(F.waLabel || 'Kirim via WhatsApp')}</a></div></li>
  </ol>
  <div class="status" id="status" role="status" aria-live="polite"></div></section>`;
/* cadangan: bila link ini tidak bisa menyimpan, ganti kotak Simpan dengan PDF + WhatsApp */
const wirePdfWa = () => {
  const pdf = $('#btnPdf'); if (pdf) pdf.onclick = () => { if (W.checkAll()) W.pdf(W.st); };
  const wa = $('#btnWa'); if (wa) { wa.href = 'https://wa.me/' + F.wa + '?text=' + encodeURIComponent(waText()); wa.onclick = e => { if (!W.checkAll()) e.preventDefault(); }; }
};
W.toWa = note => {
  const box = $('.act'); if (!box || !F.fallbackWa || !F.wa) return false;
  box.outerHTML = twoStepHtml(F.fbTitle || 'Kirim formulir ke sekolah', note || F.fbNote || ''); wirePdfWa(); return true;
};
const wireActions = () => {
  if (W.viewing) return;
  if (!F.sendAlways) W.role.then(r => { const b = $('#btnSend'); if (b && r.db && r.id && r.canWrite !== false) { b.hidden = false; $('#sendNote').textContent = F.doneNoteDb; } });
  if (F.fallbackWa && !W.done) W.role.then(r => { if ((!r.db || !r.id || r.canWrite === false) && $('#btnSend')) W.toWa(); });
  const pdf = $('#btnPdf'); if (pdf) pdf.onclick = () => { if (W.checkAll()) W.pdf(W.st); };
  const wa = $('#btnWa');
  if (wa) { wa.href = 'https://wa.me/' + F.wa + '?text=' + encodeURIComponent(waText()); wa.onclick = e => { if (!W.checkAll()) e.preventDefault(); }; }
  const rs = $('#btnReset');
  if (rs) rs.onclick = e => {
    const b = e.currentTarget;
    if (b.dataset.sure !== '1') { b.dataset.sure = '1'; b.textContent = 'Yakin? Klik sekali lagi'; setTimeout(() => { b.dataset.sure = ''; b.textContent = 'Kosongkan formulir'; }, 4000); return; }
    W.st = {}; F.init && F.init(W.st); try { localStorage.removeItem('draft:' + F.key); } catch {} W.go(0);
  };
  const sb = $('#btnSend');
  if (sb) sb.onclick = async () => {
    if (!W.checkAll()) return;
    const r = await W.role, b = $('#btnSend');
    if (!r.db || !r.id) { if (!W.toWa()) W.msg(F.noDbMsg || 'Penyimpanan tidak tersedia di tampilan ini.', 'err'); return; }
    b.disabled = true; b.textContent = 'Menyimpan…';
    let sent;
    W.sending = true; clearTimeout(tm);
    try { await F.send(r, W.st); sent = F.sentMsg(W.st); }
    catch (e) { W.sending = false; if (W.toWa()) return; W.msg((F.failMsg || 'Belum bisa disimpan') + ' (' + ((e && (e.code || e.message)) || e) + ').', 'err'); b.textContent = F.sendLabel; b.disabled = false; return; }
    /* setelah tersimpan: kosongkan semua isian dan kembali ke langkah 1 supaya bisa mengisi lagi */
    clearTimeout(tm); W.st = {}; F.init && F.init(W.st); W.done = false; W.sending = false; W.resetFiles();
    W.go(0); clearTimeout(tm);
    try { localStorage.removeItem('draft:' + F.key); } catch {}
    const ov = W.modal(`<h2>Tersimpan ✓</h2><p class="subt">${esc(sent)}</p><div class="row" style="margin-top:12px"><button class="btn" type="button" data-close id="btnBaru">Isi formulir baru</button></div>`);
    const nb = ov.querySelector('#btnBaru'); if (nb) nb.focus();
  };
};

/* ---------- admin list ---------- */
W.entries = [];
W.showList = () => {
  const E = W.entries;
  const ov = W.modal(`<h2>${esc(F.listTitle)}</h2><p class="subt">${E.length} formulir. Pilih "Lihat" untuk membaca isinya atau mengunduh PDF-nya.</p>
    ${E.length ? `<div class="scroll"><table><thead><tr><th>Nama</th><th>Dikirim</th><th></th></tr></thead><tbody>${E.map((e, i) => `<tr><td>${esc(e.nama || '(tanpa nama)')}</td><td>${esc(waktuIndo(e.waktu))}</td><td class="a"><button class="btn ghost" data-lihat="${i}">Lihat</button><button class="btn ghost" data-pdf="${i}">PDF</button><button class="btn ghost" data-hapus="${i}">Hapus</button></td></tr>`).join('')}</tbody></table></div>` : '<div class="empty">Belum ada formulir yang masuk.</div>'}
    <div class="status" id="mstatus"></div>
    <div class="foot"><button class="btn ghost" id="csvAll"${E.length ? '' : ' disabled'}>Unduh semua (CSV untuk Excel)</button><button class="btn" data-close>Tutup</button></div>`);
  ov.addEventListener('click', async e => {
    const l = e.target.closest('[data-lihat]'), p = e.target.closest('[data-pdf]'), h = e.target.closest('[data-hapus]');
    if (l) showEntry(E[+l.dataset.lihat]);
    if (p) { const en = E[+p.dataset.pdf]; W.pdf(F.entrySrc(en), en.waktu); }
    if (h) { if (h.dataset.sure !== '1') { h.dataset.sure = '1'; h.textContent = 'Yakin?'; return; } try { await F.remove(await W.role, E[+h.dataset.hapus]); } catch (err) { $('#mstatus').textContent = 'Gagal menghapus: ' + (err.message || err.code); } }
  });
  const c = $('#csvAll'); if (c) c.onclick = () => W.save(F.short + ' - semua data.csv', W.csv(F.csvRows(E)));
};
const showEntry = en => {
  const src = F.entrySrc(en);
  const ov = W.modal(`<h2>${esc(en.nama || '(tanpa nama)')}</h2><p class="subt">Dikirim ${esc(waktuIndo(en.waktu))}</p>${W.summaryHtml(src, false)}
    <div class="foot"><button class="btn ghost" id="back">‹ Kembali ke daftar</button><button class="btn" id="epdf">Unduh PDF</button></div>`);
  $('#back').onclick = W.showList; $('#epdf').onclick = () => W.pdf(src, en.waktu);
  ov.querySelector('.modal').scrollTop = 0;
};
W.watchEntries = (r, sub) => {
  $('#btnData').hidden = false;
  sub(list => { W.entries = list; $('#btnData').textContent = `${F.dataLabel} (${list.length})`; const m = $('#ov .modal'); if (m && $('#csvAll')) W.showList(); });
};
$('#btnData').onclick = () => W.showList();

/* ---------- boot ---------- */
W.boot = () => {
  let d = null; try { d = JSON.parse(localStorage.getItem('draft:' + F.key) || 'null'); } catch {}
  const hot = window.claude && window.claude.hot;
  const start = h => {
    const src = (h && h.st) ? h : d;
    W.st = (src && src.st) || {}; W.cur = (src && src.cur) || 0;
    F.init && F.init(W.st);
    W.render();
    W.role.then(r => F.onRole && F.onRole(r));
  };
  if (hot && hot.snapshot) hot.snapshot(() => ({ st: W.st, cur: W.cur }));
  hot && hot.ready ? hot.ready(start) : start(hot && hot.data);
};
}
