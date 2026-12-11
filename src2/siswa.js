{
const F = window.FORM;
F.reqOnly = true; /* formulir siswa: hanya kolom ber-req (identitas dan tanda tangan) yang wajib */
const T = (id, l, w, o = {}) => ({ t: 'text', id, l, w, ...o });
const R = (id, l, o, x = {}) => ({ t: 'radio', id, l, o, ...x });
const K = (id, l, o, x = {}) => ({ t: 'check', id, l, o, ...x });
const SUB = l => ({ t: 'sub', l });
const noDiag = st => (Array.isArray(st.psiko) ? st.psiko : []).includes('Tidak ada');

const alamat = p => [
  T(p + 'rt', 'RT', 'third keep', { mode: 'numeric' }), T(p + 'rw', 'RW', 'third keep', { mode: 'numeric' }), T(p + 'pos', 'Kodepos', 'third', { mode: 'numeric' }),
  T(p + 'kel', 'Kelurahan', 'half'), T(p + 'kec', 'Kecamatan', 'half'),
  T(p + 'kota', 'Kota/Kabupaten', 'half', { city: p + 'prov', ph: 'Ketik nama kota, mis. Payakumbuh' }), T(p + 'prov', 'Provinsi', 'half', { list: 'prov' })
];
const PEND = ['SD', 'SMP', 'SMA', 'S1', 'S2', 'S3'];
const GAJI = ['< Rp. 500.000', 'Rp. 500.000 - 1 Jt', '1 Jt - 3 Jt', '3 Jt - 5 Jt', '5 - 10 Jt', 'Lebih dari 10 Jt'];
const ortu = (p, N, wali) => {
  const dead = st => st[p + 'kondisi'] === 'Telah Meninggal Dunia';
  const opt = fs => fs.map(f => ({ ...f, optIf: dead }));
  const L = [
  SUB('Data Pribadi ' + N),
  T(p + 'nama', 'Nama Lengkap ' + N, 'half'), T(p + 'panggil', 'Nama Panggilan', 'half'),
  T(p + 'tmp', 'Tempat Lahir', 'half'), T(p + 'tgl', 'Tanggal Lahir', 'half', { type: 'date' }),
  T(p + 'agama', 'Agama', 'half', { list: 'agama' }), T(p + 'wn', 'Kewarganegaraan', 'half', { list: 'wn' }),
  ...opt([{ t: 'area', id: p + 'alamat', l: 'Alamat', ph: 'Nama jalan, nomor rumah, nama perumahan/jorong' }]),
  { t: 'copy', to: p },
  ...opt(alamat(p)),
  ...opt([T(p + 'hp', 'No. HP ' + N, 'half', { type: 'tel', ph: '08xx xxxx xxxx' }), T(p + 'email', 'Email', 'half', { type: 'email', ph: 'nama@contoh.com, atau - bila tidak ada' })]),
  ...(wali ? [] : [R(p + 'kondisi', 'Kondisi', ['Masih Hidup', 'Telah Meninggal Dunia'], { gate: 1 })]),
  SUB('Pendidikan dan Pekerjaan ' + N),
  ...opt([R(p + 'pend', 'Pendidikan ' + N, PEND),
  R(p + 'kerja', 'Pekerjaan ' + N, p === 'a_' ? ['Pegawai Swasta', 'Pedagang/Wiraswasta', 'ASN', 'TNI/Polri', 'Buruh', 'Lain-lain'] : ['Pegawai Swasta', 'Pedagang/Wiraswasta', 'ASN', 'TNI/Polri', 'Buruh', 'Ibu Rumah Tangga', 'Lain-lain'], { other: 'Lain-lain', otherL: 'Sebutkan pekerjaannya' }),
  R(p + 'gaji', 'Pendapatan ' + N, GAJI)])
  ];
  return wali ? L.map(f => ({ ...f, when: st => st.w_ada === 'Ada wali' })) : L;
};

const build = SMP => [
  { title: 'Identitas Siswa', short: 'Identitas', desc: 'Data pribadi calon siswa. Kolom bertanda * wajib diisi.', fields: [
    R('jenjang', 'Mendaftar ke jenjang', SMP ? ['SMP', 'SMA'] : ['TK', 'SD'], { req: 1 }),
    T('nama', 'Nama Lengkap', '', { req: 1 }), T('panggil', 'Nama Panggilan', 'half'),
    R('jk', 'Jenis Kelamin', ['Laki - Laki', 'Perempuan'], { req: 1, w: 'half' }),
    T('tmp', 'Tempat Lahir', 'half'), T('tgl', 'Tanggal Lahir', 'half', { type: 'date' }),
    T('agama', 'Agama', 'half', { list: 'agama' }), T('wn', 'Kewarganegaraan', 'half', { list: 'wn' }),
    T('anakke', 'Anak ke', 'third keep', { type: 'number', mode: 'numeric' }), T('dari', 'Dari (bersaudara)', 'third keep', { type: 'number', mode: 'numeric' }), T('angkat', 'Jumlah Saudara Angkat', 'third', { type: 'number', mode: 'numeric', ph: '0' }),
    R('stkel', 'Status Keluarga', ['Lengkap', 'Yatim', 'Piatu', 'Yatim Piatu']),
    R('bahasa', 'Bahasa Sehari-hari di Rumah', ['Indonesia', 'Daerah', 'Campuran', 'Lainnya'], { other: 'Lainnya', otherL: 'Sebutkan bahasanya' })
  ] },
  { title: 'Keterangan Tempat Tinggal', short: 'Tempat tinggal', fields: [
    ...alamat('s_'), T('telp', 'No. Telp. Rumah', 'half', { type: 'tel', ph: 'isi - bila tidak ada' }),
    R('tinggal', 'Tinggal dengan', ['Ayah dan Ibu Kandung', 'Ayah dan Ibu Tiri', 'Ayah Kandung', 'Ayah Tiri dan Ibu Kandung', 'Ibu Kandung', 'Saudara', 'Kost', 'Wali', 'di Asrama', 'Lain-lain'], { other: 'Lain-lain' }),
    R('jarak', 'Jarak dari rumah ke sekolah', ['0-1 Km', '1-3 Km', '3-5 Km', '5-10 Km', '>10 Km']),
    K('berangkat', 'Berangkat ke sekolah', ['Jalan kaki', 'Motor', 'Mobil pribadi', 'Antar jemput', 'Angkot', 'Sepeda', 'Tidak menentu', 'Lainnya'], { other: 'Lainnya', d: 'Boleh pilih lebih dari satu.' }),
    R('tidur', 'Ruang Tidur siswa', ['Sendiri', 'Bersama Adik/Kakak', 'Bersama orangtua']),
    R('lingk', 'Lingkungan tempat tinggal', ['Perumahan', 'Dekat Pabrik/Industri', 'Dekat pusat keramaian', 'Perkampungan warga'])
  ] },
  { title: 'Data Keterangan Kesehatan', short: 'Kesehatan', fields: [
    R('goldar', 'Golongan Darah', ['A', 'B', 'AB', 'O', 'Belum tahu']),
    T('hamil', 'Riwayat Kehamilan (aman/keluhan)', '', { ph: 'mis. aman, atau sebutkan keluhannya' }),
    R('lahir', 'Riwayat Kelahiran', ['Spontan', 'SC', 'Induksi', 'Vakum']),
    T('bb', 'Berat Badan Lahir / Panjang Badan Lahir', '', { ph: 'mis. 3,2 kg / 49 cm' }),
    R('nangis', 'Menangis saat lahir', ['Ya', 'Tidak'], { w: 'half' }), R('kuning', 'Riwayat Kuning/BBLR', ['Ya', 'Tidak'], { w: 'half' }),
    R('susu', 'Langsung Menyusui', ['Ya', 'Tidak'], { w: 'half' }), R('asi', 'ASI 2 tahun', ['< 1 tahun', '≥ 2 tahun'], { w: 'half' }),
    K('kronis', 'Penyakit Kronis yang diderita', ['Typus', 'Liver', 'Jantung', 'Sinusitis', 'Epilepsi', 'Lain-lain', 'Tidak ada'], { other: 'Lain-lain', none: 'Tidak ada', d: 'Pilih "Tidak ada" bila tidak ada.' }),
    K('fisik', 'Memiliki kelainan Fisik', ['Cacat', 'THT', 'Lain-lain', 'Tidak ada'], { other: 'Lain-lain', none: 'Tidak ada', d: 'Pilih "Tidak ada" bila tidak ada.' }),
    K('psiko', 'Memiliki Diagnosa Psikologis', ['ASD', 'ADHD', 'Down Syndrome', 'RM', 'Lain-lain', 'Tidak ada'], { other: 'Lain-lain', none: 'Tidak ada', d: 'Pilih "Tidak ada" bila tidak ada.' }),
    K('oleh', 'Didiagnosa Oleh', ['DSA', 'Psikiater', 'Psikolog'], { optIf: noDiag, d: 'Boleh kosong bila tidak ada diagnosa.' }),
    T('diag_thn', 'Didiagnosa tahun', 'half', { mode: 'numeric', ph: 'mis. 2023', optIf: noDiag }),
    K('pernah', 'Pernah menjalani terapi', ['Okupasi', 'Wicara', 'Sensory', 'Behaviour', 'Tumbuh Kembang', 'Tidak ada'], { none: 'Tidak ada' }),
    K('sedang', 'Sedang menjalani terapi', ['Okupasi', 'Wicara', 'Sensory', 'Behaviour', 'Tumbuh Kembang', 'Tidak ada'], { none: 'Tidak ada' }),
    R('kambuh', 'Memiliki Penyakit yang Sering Kambuh', ['Tidak', 'Ya'], { other: 'Ya', otherL: 'Sebutkan penyakitnya' })
  ] },
  { title: 'Data Pribadi Ayah', short: 'Ayah', fields: ortu('a_', 'Ayah') },
  { title: 'Data Pribadi Ibu', short: 'Ibu', fields: ortu('i_', 'Ibu') },
  { title: 'Data Pribadi Wali', short: 'Wali', desc: 'Diisi bila siswa diasuh atau tinggal bersama wali. Pilih "Tidak ada wali" bila tidak ada.', fields: [R('w_ada', 'Apakah siswa memiliki wali?', ['Ada wali', 'Tidak ada wali'], { gate: 1 }), ...ortu('w_', 'Wali', true)] },
  { title: 'Data Keterangan Saudara Lainnya', short: 'Saudara', desc: 'Isi jumlahnya (isi 0 bila tidak ada), lalu tulis nama, umur, dan pendidikan/pekerjaan masing-masing.', fields: [
    { t: 'table', id: 'sk', l: 'Saudara Kandung' }, { t: 'table', id: 'st', l: 'Saudara Tiri' }
  ] },
  ...(SMP ? [{ title: 'Data Kegemaran/Hobi Siswa/Program Khusus', short: 'Kegemaran', desc: 'Boleh pilih lebih dari satu di setiap bagian.', fields: [
    K('h_agama', 'Kegemaran dalam bidang keagamaan', ['Tahfidz', 'Pidato', 'Tilawah', 'ISQ', 'Lainnya', 'Tidak ada'], { other: 'Lainnya', none: 'Tidak ada' }),
    K('h_seni', 'Kegemaran dalam bidang kesenian', ['Seni Tari', 'Seni Musik', 'Seni Drama', 'Seni Lukis', 'Tidak ada'], { none: 'Tidak ada' }),
    K('h_olah', 'Kegemaran dalam bidang olahraga', ['Atletik', 'Sepak Bola', 'Bela diri', 'Renang', 'Basket', 'Panahan', 'Berkuda', 'Lain-lain', 'Tidak ada'], { other: 'Lain-lain', none: 'Tidak ada' }),
    K('h_akad', 'Kegemaran dalam bidang Akademik', ['Bahasa', 'Matematika', 'IPA', 'IPS', 'Dll', 'Tidak ada'], { other: 'Dll', none: 'Tidak ada' }),
    T('organisasi', 'Organisasi yang pernah diikuti', '', { ph: 'isi - bila belum pernah' }),
    K('hobi', 'Hobi', ['Olahraga', 'Membaca', 'Travelling', 'Kesenian', 'Menulis', 'Fotografi', 'Tidak ada'], { none: 'Tidak ada' }),
    K('prog', 'Program Khusus', ['Bahasa', 'IT', 'Lifeskill', 'Dll', 'Tidak ada'], { other: 'Dll', none: 'Tidak ada' })
  ] }] : []),
  ...(window.VPS ? [{ title: 'Berkas Pendukung', short: 'Berkas', desc: 'Unggah foto atau hasil scan berkas berikut. Ukuran file bebas: gambar otomatis dikecilkan agar tetap terbaca dan cepat terkirim.', fields: [
    { t: 'file', id: 'f_kk', kind: 'kk', accept: 'image/*,application/pdf', l: 'Kartu Keluarga (KK)', d: 'Pastikan seluruh halaman terlihat dan tulisannya jelas.' },
    { t: 'file', id: 'f_akte', kind: 'akte', accept: 'image/*,application/pdf', l: 'Akte Kelahiran siswa', d: 'Pastikan seluruh halaman terlihat dan tulisannya jelas.' },
    { t: 'file', id: 'f_foto', kind: 'foto', accept: 'image/*', l: 'Pas foto siswa', d: 'Foto wajah terbaru, latar polos. Boleh langsung difoto dari HP.' }
  ] }] : []),
  { title: 'Pengesahan', short: 'Tanda tangan', fields: [
    { t: 'stmt', d: F.sign },
    T('ttd_tgl', 'Payakumbuh, tanggal', 'half', { type: 'date', req: 1 }),
    { t: 'sig', req: 1 },
    T('ttd_nama', 'Nama Orangtua/Wali yang menandatangani', '', { req: 1 })
  ] },
  { title: 'Periksa & Simpan', short: 'Simpan', kind: 'sum', desc: 'Periksa kembali isian Anda. Pilih "Ubah" untuk memperbaiki bagian mana pun, lalu tekan "Simpan".' }
];
const STEPS = { tksd: build(false), smp: build(true) };
const stepsOf = src => STEPS[(src && src.__form) || F.variant] || STEPS.tksd;
F.steps = stepsOf;
F.init = st => { if (!st.ttd_tgl) { const d = new Date(); st.ttd_tgl = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; } };

/* ---------- storage: one document per sender, entries keyed by id ---------- */
F.send = async (r, st) => {
  const ref = r.db.doc('kiriman/' + r.id), id = W.uid();
  const { __sig, ...data } = st;
  const item = { nama: String(st.nama || '').trim(), form: F.variant, jenjang: st.jenjang || '', waktu: new Date().toISOString(), data, sig: __sig || '', diperiksa: false };
  const snap = await ref.get();
  if (snap.exists) await ref.update({ entri: { [id]: item } }); else await ref.set({ entri: { [id]: item } });
};
F.sentMsg = st => `Tersimpan. Formulir atas nama ${String(st.nama).trim()} sudah diterima sekolah. Terima kasih.`;
/* tanda tangan belum dimuat (daftar guru hanya menandai hasSig): __sig undefined sampai F.loadSig selesai */
F.entrySrc = en => ({ ...(en.data || {}), __sig: (en.sig === undefined && en.hasSig) ? undefined : (en.sig || ''), __form: en.form || 'tksd' });
F.remove = async (r, en) => {
  const ref = r.db.doc('kiriman/' + en.owner), snap = await ref.get(), d = { ...(snap.data() || {}) }, m = { ...(d.entri || {}) };
  const dt = en.data || {};
  for (const k of ['f_kk', 'f_akte', 'f_foto']) { const x = dt[k]; if (x && x.id && x.ext) { try { await window.VPS.call('DELETE', '/api/berkas/' + x.id + '.' + x.ext, {}); } catch {} } }
  delete m[en.id]; await ref.set({ ...d, entri: m });
};
F.csvRows = E => {
  const cols = []; const seen = new Set();
  E.forEach(en => stepsOf(F.entrySrc(en)).forEach(s => W.rowsOf(s, F.entrySrc(en)).forEach(([l]) => { const k = s.short + ' – ' + l; if (!seen.has(k)) { seen.add(k); cols.push([s, l, k]); } })));
  return [['Waktu simpan', 'Formulir', 'Status', ...cols.map(c => c[2])], ...E.map(en => { const src = F.entrySrc(en); const m = {}; stepsOf(src).forEach(s => W.rowsOf(s, src).forEach(([l, v]) => m[s.short + ' – ' + l] = v)); return [W.waktuIndo(en.waktu), en.form === 'smp' ? 'SMP/SMA' : 'TK/SD', en.diperiksa ? 'Sudah diperiksa' : 'Belum diperiksa', ...cols.map(c => m[c[2]] || '')]; })];
};
const sigOf = new Map(); /* cache tanda tangan per formulir (owner/id) */
F.flatKiriman = snap => {
  const out = [];
  snap.docs.forEach(d => { const en = (d.data() || {}).entri || {}; for (const id in en) { const k = d.id + '/' + id; out.push({ owner: d.id, id, ...en[id], ...(sigOf.has(k) ? { sig: sigOf.get(k) } : {}) }); } });
  return out.sort((a, b) => String(b.waktu).localeCompare(String(a.waktu)));
};
/* ambil tanda tangan satu formulir bila daftar hanya membawa hasSig (versi VPS); versi lain tidak perlu */
F.loadSig = async en => {
  if (!en || !en.hasSig || en.sig !== undefined) return;
  const k = en.owner + '/' + en.id;
  if (!sigOf.has(k)) {
    const j = await window.VPS.call('GET', '/api/sig?p=' + encodeURIComponent('kiriman/' + en.owner) + '&e=' + encodeURIComponent(en.id));
    sigOf.set(k, (j && j.sig) || '');
  }
  en.sig = sigOf.get(k);
};
}
