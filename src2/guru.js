{
const { $, esc } = W;
const F = window.FORM;
const FORMS = {
  tksd: { label: 'TK/SD', short: 'Formulir TK-SD', title: ['DATA PRIBADI SISWA', 'TK / SD'] },
  smp: { label: 'SMP/SMA', short: 'Formulir SMP-SMA', title: ['DATA PRIBADI SISWA', 'SMP / SMA'] }
};
let ED = [], editing = false, W1 = [], W2 = [], E = [], filt = 'semua', stat = 'semua', q = '', openKey = null, loaded = false, dari = '', sampai = '';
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
/* ---------- ekspor Excel (.xlsx) tanpa pustaka luar: zip tanpa kompresi + SpreadsheetML ---------- */
const XCRC = (() => { const t = new Uint32Array(256); for (let n = 0; n < 256; n++) { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xEDB88320 ^ (c >>> 1) : c >>> 1; t[n] = c >>> 0; } return t; })();
const xCrc = b => { let c = 0xFFFFFFFF; for (let i = 0; i < b.length; i++) c = XCRC[(c ^ b[i]) & 255] ^ (c >>> 8); return (c ^ 0xFFFFFFFF) >>> 0; };
const xCol = i => { let s = '', n = i; do { s = String.fromCharCode(65 + (n % 26)) + s; n = Math.floor(n / 26) - 1; } while (n >= 0); return s; };
const xEsc = v => String(v ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const xLe = (n, bytes) => { const a = []; for (let i = 0; i < bytes; i++) a.push((n >>> (8 * i)) & 255); return a; };
const xZip = files => {
  const enc = new TextEncoder(), parts = [], cd = [];
  let off = 0;
  files.forEach(([name, text]) => {
    const nb = enc.encode(name), db = enc.encode(text), crc = xCrc(db);
    const lh = Uint8Array.from([...xLe(0x04034b50, 4), ...xLe(20, 2), ...xLe(0x0800, 2), ...xLe(0, 2), ...xLe(0, 2), ...xLe(0x21, 2), ...xLe(crc, 4), ...xLe(db.length, 4), ...xLe(db.length, 4), ...xLe(nb.length, 2), ...xLe(0, 2)]);
    const ch = Uint8Array.from([...xLe(0x02014b50, 4), ...xLe(20, 2), ...xLe(20, 2), ...xLe(0x0800, 2), ...xLe(0, 2), ...xLe(0, 2), ...xLe(0x21, 2), ...xLe(crc, 4), ...xLe(db.length, 4), ...xLe(db.length, 4), ...xLe(nb.length, 2), ...xLe(0, 2), ...xLe(0, 2), ...xLe(0, 2), ...xLe(0, 2), ...xLe(0, 4), ...xLe(off, 4)]);
    parts.push(lh, nb, db); cd.push(ch, nb);
    off += lh.length + nb.length + db.length;
  });
  const cdSize = cd.reduce((s, p) => s + p.length, 0);
  const end = Uint8Array.from([...xLe(0x06054b50, 4), ...xLe(0, 2), ...xLe(0, 2), ...xLe(files.length, 2), ...xLe(files.length, 2), ...xLe(cdSize, 4), ...xLe(off, 4), ...xLe(0, 2)]);
  return new Blob([...parts, ...cd, end], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
};
const xlsxBlob = rows => {
  const XH = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>';
  const maxCol = rows.reduce((m, r) => Math.max(m, r.length), 1);
  const sheetRows = rows.map((r, i) => `<row r="${i + 1}">` + r.map((v, j) => `<c r="${xCol(j)}${i + 1}" t="inlineStr"${i === 0 ? ' s="1"' : ''}><is><t xml:space="preserve">${xEsc(v)}</t></is></c>`).join('') + '</row>').join('');
  const sheet = `${XH}<worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><dimension ref="A1:${xCol(maxCol - 1)}${Math.max(rows.length, 1)}"/><sheetViews><sheetView workbookViewId="0"><pane ySplit="1" topLeftCell="A2" activePane="bottomLeft" state="frozen"/></sheetView></sheetViews><cols><col min="1" max="${maxCol}" width="22" customWidth="1"/></cols><sheetData>${sheetRows}</sheetData></worksheet>`;
  const styles = `${XH}<styleSheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><fonts count="2"><font><sz val="11"/><name val="Calibri"/></font><font><b/><sz val="11"/><name val="Calibri"/></font></fonts><fills count="2"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill></fills><borders count="1"><border><left/><right/><top/><bottom/><diagonal/></border></borders><cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs><cellXfs count="2"><xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0"/><xf numFmtId="0" fontId="1" fillId="0" borderId="0" xfId="0" applyFont="1"/></cellXfs></styleSheet>`;
  const wb = `${XH}<workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"><sheets><sheet name="Hasil" sheetId="1" r:id="rId1"/></sheets></workbook>`;
  const wbRels = `${XH}<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet1.xml"/><Relationship Id="rId2" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/></Relationships>`;
  const rels = `${XH}<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/></Relationships>`;
  const ct = `${XH}<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/><Override PartName="/xl/worksheets/sheet1.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/><Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/></Types>`;
  return xZip([['[Content_Types].xml', ct], ['_rels/.rels', rels], ['xl/workbook.xml', wb], ['xl/_rels/workbook.xml.rels', wbRels], ['xl/worksheets/sheet1.xml', sheet], ['xl/styles.xml', styles]]);
};
const csvAll = L => {
  const base = F.csvRows(L), m = grp(), o = (!q && filt === 'semua' && stat === 'semua' && !dari && !sampai) ? orphans() : [];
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

/* ---------- ubah data per baris (guru) ---------- */
const arr = v => Array.isArray(v) ? v : [];
const SKIP = new Set(['sub', 'note', 'stmt', 'copy', 'sig']);
const dash = '<span style="color:var(--mute)">–</span>';
const dispVal = (f, src) => {
  const rs = W.rowsOf({ fields: [f] }, src);
  if (f.t === 'file') return rs[0] && rs[0][2] && rs[0][2].id ? W.fileHtml(rs[0][2]) : dash;
  if (f.t === 'table') return rs.length ? rs.map(r => esc(r[0] + ': ' + r[1])).join('<br>') : dash;
  return rs.length ? esc(rs[0][1]) : dash;
};
const chipH = (type, o, on) => `<label class="chip ${type === 'checkbox' ? 'c' : 'r'}${on ? ' on' : ''}"><input type="${type}" name="ev" value="${esc(o)}" data-ev="c"${on ? ' checked' : ''}><span class="mk"></span><span>${esc(o)}</span></label>`;
const tRows = (n, rows) => !n ? '' : '<div class="sdr sdh"><span></span><span>Nama</span><span>Umur</span><span>Pendidikan/Pekerjaan</span></div>' + Array.from({ length: n }, (_, r) => { const x = rows[r] || {}; return `<div class="sdr"><span class="no">${r + 1}.</span><input class="inp s1" data-ev="r" data-r="${r}" data-c="nama" placeholder="Nama" value="${esc(x.nama || '')}"><input class="inp s2" data-ev="r" data-r="${r}" data-c="umur" placeholder="Umur" inputmode="numeric" value="${esc(x.umur || '')}"><input class="inp s3" data-ev="r" data-r="${r}" data-c="pend" placeholder="Pendidikan/Pekerjaan" value="${esc(x.pend || '')}"></div>`; }).join('');
const editorHtml = (f, src) => {
  const cur = src[f.id];
  if (f.t === 'area') return `<textarea class="inp" rows="4" data-ev="v">${esc(cur || '')}</textarea>`;
  if (f.t === 'radio' || f.t === 'check') {
    const multi = f.t === 'check', a = multi ? arr(cur) : [cur];
    return `<div class="chips">${f.o.map(o => chipH(multi ? 'checkbox' : 'radio', o, a.includes(o))).join('')}</div>${f.other ? `<input class="inp other" data-ev="lain" placeholder="${esc(f.otherL || 'Sebutkan')}" value="${esc(src[f.id + '_lain'] || '')}"${a.includes(f.other) ? '' : ' hidden'}>` : ''}`;
  }
  if (f.t === 'table') { const n = Math.min(12, +src[f.id + '_n'] || 0); return `<div class="cnt"><input class="inp" type="number" min="0" max="12" inputmode="numeric" data-ev="n" value="${n}"><span>orang, yaitu:</span></div><div class="sd" data-ev="rows">${tRows(n, arr(src[f.id]))}</div>`; }
  return `<input class="inp" data-ev="v" type="${f.type || 'text'}"${f.mode ? ` inputmode="${f.mode}"` : ''}${f.list ? ` list="dl_${f.list}"` : ''} value="${esc(cur || '')}">`;
};
const readEd = (box, f) => {
  const p = {}, $q = x => box.querySelector(x);
  if (f.t === 'table') {
    const n = Math.max(0, Math.min(12, parseInt($q('[data-ev="n"]').value) || 0)), rows = [];
    for (let r = 0; r < n; r++) { const o = {}; box.querySelectorAll(`[data-ev="r"][data-r="${r}"]`).forEach(i => { o[i.dataset.c] = i.value.trim(); }); rows.push(o); }
    p[f.id + '_n'] = n; p[f.id] = rows; return p;
  }
  if (f.t === 'radio' || f.t === 'check') {
    const on = [...box.querySelectorAll('[data-ev="c"]:checked')].map(i => i.value);
    p[f.id] = f.t === 'check' ? on : (on[0] || '');
    if (f.other) p[f.id + '_lain'] = on.includes(f.other) ? $q('[data-ev="lain"]').value.trim() : '';
    return p;
  }
  const v = $q('[data-ev="v"]').value; p[f.id] = f.t === 'area' || !f.type || f.type === 'text' ? v.trim() : v; return p;
};
const isEmpty = (f, p) => f.t === 'table' ? false : f.t === 'check' ? !p[f.id].length : !String(p[f.id] || '').trim();
const item = (label, valHtml, d) => { const i = d ? ED.push(d) - 1 : -1; return `<dt>${esc(label)}</dt><dd data-di="${i}"><span class="vv">${valHtml}</span>${d ? '<button type="button" class="ebtn" data-ed="' + i + '" aria-label="Ubah isian ini" title="Ubah">✎</button>' : ''}</dd>`; };
const secE = (title, items) => `<section class="sec"><h3><span>${esc(title)}</span></h3>${items.length ? `<dl>${items.join('')}</dl>` : '<div class="none">Belum diisi.</div>'}</section>`;
const fieldItems = (fields, src, mk) => { const out = []; for (const f of fields || []) { if (f.when && !f.when(src)) continue; if (f.t === 'sig') { out.push(`<dt>Tanda tangan</dt><dd>${src.__sig ? `<img src="${esc(src.__sig)}" alt="Tanda tangan">` : '<span style="color:var(--err)">Belum ditandatangani</span>'}</dd>`); continue; } if (SKIP.has(f.t) || !f.id) continue; out.push(item(f.l, dispVal(f, src), f.t === 'file' ? null : mk(f))); } return out; };
const top = (p, keys) => { const o = {}; keys.forEach(k => { if (p[k] !== undefined) o[k] = String(p[k]).trim(); }); return o; };
const upd = async (path, body) => (await W.role).db.doc(path).update(body);
const saveS = async (en, p) => { const t = top(p, ['nama', 'jenjang']); await upd('kiriman/' + en.owner, { entri: { [en.id]: { ...t, data: p } } }); en.data = { ...(en.data || {}), ...p }; Object.assign(en, t); };
const saveW2 = async (e, p) => { const t = top(p, ['nama', 'usia']); await upd('jawaban2/' + e._id, { ...t, data: p }); e.data = { ...(e.data || {}), ...p }; Object.assign(e, t); };
const saveW1id = async (e, p) => { const t = top(p, ['nama', 'asal', 'usia']); await upd('jawaban/' + e._id, { ...t, data: t }); Object.assign(e, t); e.data = { ...(e.data || {}), ...t }; };
const saveW1q = async (e, i, v) => {
  const j = Array.isArray(v) ? v.join(', ') : String(v || '').trim(), qa = (e.qa || []).map((x, k) => k === i ? { ...x, j } : x), id = qa[i].id, dv = qa[i].tipe === 'banyak' ? arr(v) : j;
  await upd('jawaban/' + e._id, { qa, data: { [id]: dv } }); e.qa = qa; e.data = { ...(e.data || {}), [id]: dv };
};
const sSecs = en => { const live = () => en.data || (en.data = {}), src = F.entrySrc(en); return '<div class="sum">' + F.steps(src).filter(s => s.kind !== 'sum').map(s => secE(s.title, fieldItems(s.fields, src, f => ({ f, src: live, save: p => saveS(en, p) })))).join('') + '</div>'; };
const w2Edit = e => { const src = e.data || {}; return '<div class="sum">' + W2S().map(s => secE(s.title, fieldItems(s.fields, src, f => ({ f, src: () => e.data || {}, save: p => saveW2(e, p) })))).join('') + '</div>'; };
const w1Edit = e => {
  const ids = [['nama', 'Nama'], ['asal', 'Asal TK'], ['usia', 'Usia']].map(([id, l]) => item(l, String(e[id] || '').trim() ? esc(e[id]) : dash, { f: { t: 'text', id, l }, src: () => e, save: p => saveW1id(e, p) }));
  const qs = (e.qa || []).map((x, i) => item((i + 1) + '. ' + x.q, String(x.j || '').trim() ? esc(x.j) : dash, { f: { t: x.tipe === 'satu' ? 'radio' : x.tipe === 'banyak' ? 'check' : 'area', id: 'a', l: x.q, o: x.opsi || [] }, src: () => ({ a: x.tipe === 'banyak' ? String(x.j || '').split(', ').filter(Boolean) : x.j }), save: p => saveW1q(e, i, p.a) }));
  return `<div class="sum">${secE('Identitas', ids)}${secE('Pertanyaan wawancara', qs)}</div>`;
};
const partE = (title, list, mk, none) => `<h2 class="gpart">${esc(title)}</h2>` + (list.length ? list.map(e => `${list.length > 1 ? `<p class="subt">Disimpan ${esc(W.waktuIndo(e.waktu))}</p>` : ''}${mk(e)}`).join('') : `<div class="gempty"><b>${none}</b></div>`);
const closeEd = () => { editing = false; if (openKey) detail(openKey, true); };
const openEd = i => {
  if (editing) closeEd();
  const d = ED[i], dd = document.querySelector(`#ov dd[data-di="${i}"]`); if (!d || !dd) return;
  editing = true;
  dd.innerHTML = `<div class="ged" data-i="${i}">${editorHtml(d.f, d.src())}<div class="row"><button type="button" class="btn sm" data-edsave="${i}">Simpan</button><button type="button" class="btn ghost sm" data-edcancel>Batal</button></div><div class="status" role="alert"></div></div>`;
  const f = dd.querySelector('.inp:not([hidden])') || dd.querySelector('input'); if (f) f.focus({ preventScroll: true });
};
document.addEventListener('click', async e => {
  if (W.route !== 'guru') return;
  const o = e.target.closest('[data-ed]'); if (o) { openEd(+o.dataset.ed); return; }
  if (e.target.closest('[data-edcancel]')) { closeEd(); return; }
  const sv = e.target.closest('[data-edsave]'); if (!sv) return;
  const box = sv.closest('.ged'), d = ED[+sv.dataset.edsave], msg = box.querySelector('.status'), p = readEd(box, d.f);
  msg.textContent = ''; msg.className = 'status';
  if (d.f.req && isEmpty(d.f, p)) { msg.textContent = 'Kolom ini wajib diisi.'; msg.className = 'status err'; return; }
  sv.disabled = true; sv.textContent = 'Menyimpan…';
  try { await d.save(p); editing = false; render(); if (openKey) detail(openKey, true); }
  catch (err) { msg.textContent = 'Gagal menyimpan: ' + ((err && (err.code || err.message)) || err); msg.className = 'status err'; sv.disabled = false; sv.textContent = 'Simpan'; }
});
const edInput = e => {
  const t = e.target, box = t.closest && t.closest('.ged'); if (!box || !t.matches || !t.matches('[data-ev]')) return;
  const d = ED[+box.dataset.i], f = d.f;
  if (t.dataset.ev === 'n') { const old = [...box.querySelectorAll('[data-ev="r"]')], rows = []; old.forEach(i => { (rows[+i.dataset.r] = rows[+i.dataset.r] || {})[i.dataset.c] = i.value; }); box.querySelector('[data-ev="rows"]').innerHTML = tRows(Math.max(0, Math.min(12, parseInt(t.value) || 0)), rows); return; }
  if (t.dataset.ev !== 'c' || e.type !== 'change') return;
  const ins = [...box.querySelectorAll('[data-ev="c"]')];
  if (t.type === 'checkbox' && t.checked) {
    if (f.none) ins.forEach(i => { if (i !== t && ((t.value === f.none) || i.value === f.none)) i.checked = false; });
    if (f.pick && ins.filter(i => i.checked).length > f.pick) t.checked = false;
  }
  ins.forEach(i => i.closest('.chip').classList.toggle('on', i.checked));
  const lain = box.querySelector('[data-ev="lain"]'); if (lain) { const show = ins.some(i => i.checked && i.value === f.other); lain.hidden = !show; if (show && t.value === f.other) lain.focus(); }
};
document.addEventListener('input', edInput); document.addEventListener('change', edInput);

const lvl = en => { const j = String(jenjang(en)).toUpperCase(); return LVL.includes(j) ? j : ''; };
const byLvl = e => filt === 'semua' || lvl(e) === filt;
const byStat = e => stat === 'semua' || (stat === 'belum' ? !e.diperiksa : !!e.diperiksa);
const byQ = e => !q || (String(e.nama || '') + ' ' + ortu(e)).toLowerCase().includes(q);
/* rentang tanggal simpan (tanggal kalender lokal, format yyyy-mm-dd; kosong = tanpa batas) */
const ymd = iso => { const d = new Date(iso); if (isNaN(d)) return ''; const p = n => String(n).padStart(2, '0'); return d.getFullYear() + '-' + p(d.getMonth() + 1) + '-' + p(d.getDate()); };
const byTgl = e => !dari && !sampai ? true : (() => { const t = ymd(e.waktu); return !!t && (!dari || t >= dari) && (!sampai || t <= sampai); })();
const tglLabel = () => (dari || sampai) ? ' - ' + (dari || 'awal') + ' s.d. ' + (sampai || 'akhir') : '';
const shown = () => E.filter(e => byTgl(e) && byLvl(e) && byStat(e) && byQ(e));

const render = () => {
  const tile = (k, l) => { const L = E.filter(e => byTgl(e) && (k === 'semua' || lvl(e) === k)), w = L.filter(e => !e.diperiksa).length;
    return `<button type="button" class="gtile${filt === k ? ' on' : ''}" data-f="${k}" aria-pressed="${filt === k}"><b>${L.length}</b><span>${l}</span><small>${w ? w + ' belum diperiksa' : L.length ? 'Semua sudah diperiksa' : '&nbsp;'}</small></button>`; };
  const seg = (k, l) => { const n = E.filter(e => byTgl(e) && byLvl(e) && (k === 'semua' || (k === 'belum' ? !e.diperiksa : !!e.diperiksa))).length;
    return `<button type="button" class="gseg${stat === k ? ' on' : ''}" data-s="${k}" aria-pressed="${stat === k}">${l} <span>${n}</span></button>`; };
  shell(`<div class="gtop"><div><h2>Hasil isian orang tua</h2><p class="gsub">Formulir siswa, Wawancara Walimurid Baru, dan Wawancara Walimurid 2 digabung per anak (dicocokkan lewat nama). Klik "Buka" untuk melihat semuanya.</p></div>
      <button type="button" class="btn ghost" id="gcsv"${E.length ? '' : ' disabled'}>Unduh Excel gabungan (.xlsx)</button><button type="button" class="btn ghost" id="gpdf"${E.length ? '' : ' disabled'}>Unduh PDF gabungan</button></div>
    <div class="gtgl"><label>Dari tanggal <input class="inp" id="gdari" type="date" value="${esc(dari)}"></label><label>Sampai tanggal <input class="inp" id="gsampai" type="date" value="${esc(sampai)}"></label><button type="button" class="btn ghost sm" id="grst"${dari || sampai ? '' : ' disabled'}>Semua tanggal</button><span class="subt">Menampilkan ${shown().length} dari ${E.length} formulir</span></div>
    <p class="glab" id="glj">Jenjang</p>
    <div class="gstats" role="group" aria-labelledby="glj">${tile('semua', 'Semua jenjang')}${LVL.map(j => tile(j, j)).join('')}</div>
    <div class="gbar"><div class="gsegs" role="group" aria-label="Status pemeriksaan">${seg('semua', 'Semua status')}${seg('belum', 'Belum diperiksa')}${seg('sudah', 'Sudah diperiksa')}</div>
    <input class="inp gq" id="gq" type="search" placeholder="Cari nama siswa atau orang tua" value="${esc(q)}" aria-label="Cari nama siswa atau orang tua"></div>
    <div id="glist"></div>
    <div class="status" id="status" role="status" aria-live="polite"></div>`);
  list();
  $('#gq').oninput = e => { q = e.target.value.trim().toLowerCase(); list(); };
  $('#gdari').onchange = e => { dari = e.target.value; if (sampai && dari > sampai) sampai = dari; render(); };
  $('#gsampai').onchange = e => { sampai = e.target.value; if (dari && sampai < dari) dari = sampai; render(); };
  $('#grst').onclick = () => { dari = ''; sampai = ''; render(); };
  $('#gcsv').onclick = () => { const L = shown(); W.save('Hasil lengkap siswa dan wawancara' + tglLabel() + (filt !== 'semua' ? ' - ' + filt : '') + (stat !== 'semua' ? ' - ' + stat + ' diperiksa' : '') + '.xlsx', xlsxBlob(csvAll(L.length ? L : E))); };
  $('#gpdf').onclick = () => pdfGabungan(shown().length ? shown() : E);
};
/* PDF gabungan: setiap anak mulai di halaman baru, isinya sama seperti "Unduh PDF lengkap" per anak */
const pdfGabungan = async L => {
  if (!window.jspdf) { W.msg('Pustaka PDF masih dimuat, coba lagi sebentar.', 'err'); return; }
  try {
    const doc = W.pdfDoc();
    L.forEach((en, i) => { useCfg(en); W.pdfAdd(doc, F.entrySrc(en), en.waktu, extraPdf(wOf(en)), i > 0); });
    await W.save('Formulir gabungan' + tglLabel() + (filt !== 'semua' ? ' - ' + filt : '') + (stat !== 'semua' ? ' - ' + stat + ' diperiksa' : '') + '.pdf', doc.output('blob'));
  } catch (e) { W.msg('Gagal membuat PDF gabungan: ' + ((e && e.message) || e), 'err'); }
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
  const O = (dari || sampai) ? [] : orphans();
  if (O.length) $('#glist').innerHTML += `<div class="gnote orph"><b>${O.length} anak punya hasil wawancara tetapi belum ada formulir siswa dengan nama yang sama:</b><div>${O.map(x => `<button type="button" class="btn ghost sm" data-open="o/${esc(x.k)}">${esc(x.nama)}</button>`).join(' ')}</div><small>Biasanya karena penulisan nama berbeda. Cek ejaan nama pada formulir siswa atau wawancara.</small></div>`;
};
const detailO = (k, keep) => {
  const x = orphans().find(o => 'o/' + o.k === k); if (!x) { W.closeModal(); openKey = null; editing = false; return; }
  openKey = k; ED = []; const top0 = keep && $('#ov .modal') ? $('#ov .modal').scrollTop : 0;
  const ov = W.modal(`<div class="dtop"><div><h2>${esc(x.nama)}</h2><p class="subt">Formulir siswa belum ditemukan untuk nama ini · hanya hasil wawancara</p></div><button type="button" class="btn ghost sm" data-close aria-label="Tutup">Tutup</button></div>
    ${partE('Wawancara Walimurid Baru', x.w1, w1Edit, 'Belum ada hasil Wawancara Walimurid Baru.')}${partE('Wawancara Walimurid 2', x.w2, w2Edit, 'Belum ada hasil Wawancara Walimurid 2.')}`);
  ov.querySelector('.modal').scrollTop = top0;
};
const detail = (k, keep) => {
  if (k.startsWith('o/')) return detailO(k, keep);
  const en = E.find(e => key(e) === k); if (!en) { W.closeModal(); openKey = null; editing = false; return; }
  openKey = k; useCfg(en); ED = []; const top0 = keep && $('#ov .modal') ? $('#ov .modal').scrollTop : 0;
  const src = F.entrySrc(en);
  const ov = W.modal(`<div class="dtop"><div><h2>${esc(en.nama || '(tanpa nama)')}</h2><p class="subt">Formulir ${esc(FORMS[fm(en)].label)} · jenjang ${esc(jenjang(en))} · disimpan ${esc(W.waktuIndo(en.waktu))}</p></div><button type="button" class="btn ghost sm" data-close aria-label="Tutup">Tutup</button></div>
    <div class="row dact"><button type="button" class="btn${en.diperiksa ? ' ghost' : ''}" id="dcek">${en.diperiksa ? 'Batalkan tanda diperiksa' : 'Tandai sudah diperiksa'}</button><button type="button" class="btn ghost" id="dpdf">Unduh PDF lengkap</button><button type="button" class="btn ghost del" id="ddel">Hapus formulir siswa</button></div>
    <div class="status" id="dmsg"></div>
    <p class="subt">Klik "Ubah" di samping isian mana pun untuk memperbaikinya, lalu "Simpan".</p>
    <h2 class="gpart">Identitas siswa</h2>${sSecs(en)}
    ${partE('Wawancara Walimurid Baru', wOf(en).w1, w1Edit, 'Belum ada hasil Wawancara Walimurid Baru untuk nama ini.')}${partE('Wawancara Walimurid 2', wOf(en).w2, w2Edit, 'Belum ada hasil Wawancara Walimurid 2 untuk nama ini.')}`);
  ov.querySelector('.modal').scrollTop = top0;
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
  if (e.target.closest('[data-close]') || e.target.id === 'ov') { openKey = null; editing = false; }
});

W.guru = async () => {
  $('#track').hidden = $('#nav').hidden = true;
  shell('<div class="gnote"><p>Memuat data…</p></div>');
  const r = await W.role;
  if (!r.db) return note(F.guruNote || 'Halaman ini hanya bisa dibuka dari akun Claude pemilik formulir, atau guru yang diberi akses Editor. Buka link ini di browser saat sudah login.');
  if (!r.canEdit) return note(F.guruDenied || 'Halaman ini khusus guru. Minta pemilik formulir memberi akun Anda akses Editor melalui menu Share.');
  /* jika data belum datang, halaman tetap menunggu (terisi sendiri begitu data tiba) dan menawarkan muat ulang */
  const tm = setTimeout(() => {
    if (loaded) return;
    shell('<div class="gnote"><h2>Halaman guru</h2><p>Data belum termuat. Periksa koneksi internet. Halaman ini akan terisi sendiri begitu data tersedia, atau tekan tombol di bawah.</p><button type="button" class="btn" id="gretry">Muat ulang halaman</button></div>');
    $('#gretry').onclick = () => location.reload();
  }, 15000);
  const redraw = () => {
    if ($('#glist') && document.activeElement && document.activeElement.id === 'gq') list(); else render();
    if (openKey && $('#ov') && !editing) detail(openKey, true);
  };
  const sub = (name, set) => r.db.collection(name).onSnapshot(snap => { set(snap.docs.map(d => ({ _id: d.id, ...d.data() })).sort((a, b) => String(b.waktu).localeCompare(String(a.waktu)))); if (loaded) redraw(); }, () => {});
  sub('jawaban', l => { W1 = l; }); sub('jawaban2', l => { W2 = l; });
  r.db.collection('kiriman').onSnapshot(snap => { loaded = true; clearTimeout(tm); E = F.flatKiriman(snap); redraw(); }, err => note('Gagal memuat data (' + (err.code || err.message) + ').'));
};
}
