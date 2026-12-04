{
/* Wawancara Walimurid 2: lembar "Wawancara Orang Tua Calon Siswa Baru" (versi lengkap). Pertanyaan tetap, tidak bisa diedit dari halaman. */
const F = window.FORM;
const T = (id, l, w, o = {}) => ({ t: 'text', id, l, w, ...o });
const A = (id, l, o = {}) => ({ t: 'area', id, l, ...o });
const R = (id, l, o, x = {}) => ({ t: 'radio', id, l, o, ...x });
const K = (id, l, o, x = {}) => ({ t: 'check', id, l, o, ...x });
const SUB = l => ({ t: 'sub', l });
/* daftar pertanyaan terbuka: nomor berlanjut lewat parameter "mulai" */
const QS = (pre, list, mulai = 1) => list.map((q, i) => A(pre + (mulai + i), (mulai + i) + '. ' + q));
const CAT = (id, l) => A(id, l, { ph: 'Catatan pewawancara. Isi tanda - bila tidak ada.' });

const B = [
  'Apa yang menjadi alasan Ayah/Bunda memilih Madani Islamic School sebagai tempat pendidikan anak?',
  'Dari mana Ayah/Bunda mendapatkan informasi tentang Madani Islamic School?',
  'Apakah keinginan bersekolah di Madani muncul dari anak, orang tua, atau merupakan pilihan bersama?',
  'Apa yang paling menarik bagi Ayah/Bunda dari program pendidikan Madani Islamic School?',
  'Apa yang menjadi pertimbangan utama Ayah/Bunda dalam memilih sekolah?',
  'Apakah Ayah dan Bunda memiliki kesamaan pandangan dalam memilih pendidikan anak?'
];
const C = [
  'Seperti apa sosok anak yang Ayah/Bunda harapkan di masa depan?',
  'Apa tiga karakter utama yang ingin Ayah/Bunda tumbuhkan dalam diri anak?',
  'Apa harapan Ayah/Bunda terhadap perkembangan keimanan, ibadah, adab, dan akhlak anak?',
  'Apa harapan Ayah/Bunda terhadap kemampuan membaca dan menghafal Al-Qur’an anak?',
  'Apa harapan Ayah/Bunda terhadap kemampuan akademik anak?',
  'Apa harapan Ayah/Bunda terhadap perkembangan bakat dan potensi anak?',
  'Apa harapan Ayah/Bunda terhadap kemandirian dan tanggung jawab anak?',
  'Apa harapan Ayah/Bunda terhadap kemampuan anak dalam bersosialisasi dan mengelola emosi?',
  'Perubahan apa yang paling Ayah/Bunda harapkan setelah satu tahun anak bersekolah di Madani?',
  'Ketika anak menyelesaikan pendidikan selama enam tahun di SDIT Madani, kemampuan dan karakter apa yang diharapkan sudah dimiliki anak?',
  'Apabila potensi dan minat anak berbeda dengan harapan Ayah/Bunda, bagaimana Ayah/Bunda akan menyikapinya?',
  'Kontribusi apa yang siap Ayah/Bunda berikan untuk mewujudkan harapan tersebut?'
];
const PRIORITAS = ['Keimanan dan ketakwaan', 'Adab dan akhlak', 'Kemandirian', 'Kedisiplinan dan tanggung jawab', 'Kemampuan membaca Al-Qur’an', 'Hafalan Al-Qur’an', 'Prestasi akademik', 'Kemampuan bahasa Inggris', 'Pengembangan bakat dan potensi', 'Kemampuan bersosialisasi', 'Kematangan emosi', 'Kepercayaan diri', 'Kreativitas dan inovasi', 'Kecintaan terhadap belajar', 'Lainnya'];
const D = [
  'Bagaimana Ayah/Bunda menggambarkan karakter anak?',
  'Apa kelebihan anak yang paling terlihat?',
  'Apa aktivitas yang paling disukai anak?',
  'Apa kesulitan yang saat ini dihadapi anak?',
  'Bagaimana kemampuan anak dalam mengikuti instruksi?',
  'Bagaimana anak beradaptasi dengan lingkungan dan orang baru?',
  'Bagaimana reaksi anak ketika keinginannya tidak terpenuhi?',
  'Bagaimana kemampuan anak dalam mengelola emosi?',
  'Apakah anak sudah mampu makan, berpakaian, merapikan barang, dan menggunakan toilet secara mandiri?',
  'Bagaimana kemampuan membaca, menulis, dan berhitung anak saat ini?',
  'Bagaimana kemampuan anak dalam membaca Iqra’ atau Al-Qur’an?',
  'Apakah anak pernah menjalani pemeriksaan tumbuh kembang, asesmen psikologi, atau terapi?',
  'Apakah terdapat kondisi kesehatan, alergi, hambatan belajar, atau kebutuhan khusus yang perlu diketahui sekolah?',
  'Adakah pengalaman atau kondisi tertentu yang perlu diketahui sekolah agar dapat mendampingi anak dengan tepat?'
];
const E = [
  'Dengan siapa anak tinggal sehari-hari?',
  'Siapa yang paling banyak mendampingi anak di rumah?',
  'Siapa yang mendampingi anak belajar di rumah?',
  'Bagaimana pembagian peran Ayah dan Bunda dalam mendidik anak?',
  'Bagaimana kebiasaan ibadah anak di rumah?',
  'Apakah keluarga memiliki aturan dan rutinitas harian?',
  'Bagaimana pengaturan waktu tidur, bermain, dan belajar anak?',
  'Berapa lama anak menggunakan gadget setiap hari?',
  'Bagaimana aturan penggunaan gadget di rumah?',
  'Bagaimana Ayah/Bunda memberikan apresiasi kepada anak?',
  'Bagaimana Ayah/Bunda menyikapi anak ketika melakukan kesalahan?',
  'Apakah Ayah dan Bunda memiliki kesepakatan dalam memberikan aturan dan konsekuensi kepada anak?',
  'Siapa yang akan mengantar dan menjemput anak ke sekolah?',
  'Apa tantangan terbesar Ayah/Bunda dalam mendidik anak saat ini?'
];
const V = [
  'Apakah Ayah/Bunda sudah memahami visi dan misi Madani Islamic School?',
  'Apa makna pendidikan Qurani bagi Ayah/Bunda?',
  'Bagaimana pandangan Ayah/Bunda terhadap pendidikan yang mengembangkan anak sesuai fitrah, keunikan, dan potensinya?',
  'Apakah Ayah/Bunda memahami bahwa setiap anak memiliki kemampuan, kebutuhan, dan kecepatan perkembangan yang berbeda?',
  'Apakah Ayah/Bunda bersedia mendukung pembiasaan adab, akhlak, ibadah, dan Al-Qur’an di rumah?',
  'Bagaimana pandangan Ayah/Bunda terhadap lingkungan pendidikan inklusif?',
  'Apakah Ayah/Bunda bersedia mengikuti proses asesmen dan mempertimbangkan rekomendasi pendampingan dari sekolah?',
  'Apakah Ayah/Bunda bersedia bekerja sama apabila perkembangan anak membutuhkan pendampingan tambahan?',
  'Apakah Ayah/Bunda bersedia memberikan kesempatan kepada anak untuk berproses tanpa membandingkannya dengan anak lain?'
];
const G = [
  'Apa yang Ayah/Bunda harapkan dari Madani Islamic School?',
  'Seperti apa sosok guru yang Ayah/Bunda harapkan dalam mendampingi anak?',
  'Bagaimana bentuk komunikasi sekolah yang Ayah/Bunda harapkan?',
  'Apa bentuk dukungan sekolah yang paling dibutuhkan oleh keluarga?',
  'Bagaimana Ayah/Bunda ingin mendapatkan informasi perkembangan anak?',
  'Adakah kekhawatiran Ayah/Bunda ketika anak mulai bersekolah?',
  'Apakah ada harapan khusus yang ingin disampaikan kepada sekolah?'
];
const KELAS = ['Semi Full Day', 'Full Day', 'Kelas Internasional', 'Kelas Tahfizh', 'Kelas Inklusi (berdasarkan hasil asesmen dan kebutuhan anak)'];
const H = [
  'Apa alasan Ayah/Bunda memilih program kelas tersebut?',
  'Apakah pilihan tersebut mempertimbangkan minat, kemampuan, dan kesiapan anak?',
  'Apakah Ayah/Bunda sudah memahami tujuan dan konsekuensi dari program kelas yang dipilih?',
  'Apakah Ayah/Bunda bersedia mempertimbangkan alternatif kelas berdasarkan hasil asesmen dan diskusi bersama sekolah?'
];
const KOMITMEN = [
  'Mendukung visi, misi, dan budaya sekolah', 'Mematuhi tata tertib sekolah', 'Mendampingi pembiasaan ibadah dan Al-Qur’an di rumah', 'Mendukung program pembelajaran anak',
  'Memberikan kesempatan anak belajar mandiri', 'Mendukung konsekuensi edukatif yang wajar dan aman', 'Mengikuti kegiatan parenting', 'Menghadiri pertemuan perkembangan anak',
  'Menerapkan aturan penggunaan gadget', 'Berkomunikasi secara santun dengan sekolah', 'Mengikuti alur penyelesaian masalah', 'Mendiskusikan rekomendasi hasil asesmen',
  'Memberikan informasi yang benar mengenai kondisi anak', 'Menginformasikan ketidakhadiran anak', 'Mematuhi jadwal antar-jemput', 'Memenuhi kewajiban administrasi tepat waktu'
];
const ASPEK = ['Motivasi memilih sekolah', 'Harapan utama orang tua', 'Pemahaman visi pendidikan', 'Pola pengasuhan keluarga', 'Kesiapan mendampingi anak', 'Kebutuhan khusus anak', 'Kesiapan bekerja sama', 'Pilihan program kelas', 'Potensi kebutuhan pendampingan orang tua'];
const TINDAK = ['Melanjutkan proses asesmen', 'Memerlukan sosialisasi program tambahan', 'Memerlukan konsultasi parenting', 'Memerlukan konsultasi psikologi/tumbuh kembang', 'Memerlukan diskusi pilihan kelas', 'Memerlukan pertemuan lanjutan bersama kedua orang tua', 'Tidak ada tindak lanjut'];

const STEPS = [
  { title: 'Identitas Calon Siswa', short: 'Identitas', desc: 'Semua kolom wajib diisi. Bila tidak ada atau tidak berlaku, isi tanda "-".', fields: [
    T('ta', 'Tahun pelajaran', 'half', { ph: 'mis. 2026/2027' }),
    T('nama', 'Nama lengkap anak'), T('panggil', 'Nama panggilan', 'half'), T('ttl', 'Tempat, tanggal lahir', 'half', { ph: 'mis. Payakumbuh, 12 Mei 2020' }),
    T('usia', 'Usia', 'half', { ph: 'mis. 6 tahun 4 bulan' }), T('asal', 'Asal TK/PAUD', 'half'),
    T('ayah', 'Nama ayah', 'half'), T('kerja_ayah', 'Pekerjaan ayah', 'half'), T('ibu', 'Nama ibu', 'half'), T('kerja_ibu', 'Pekerjaan ibu', 'half'),
    A('alamat', 'Alamat tempat tinggal'), T('wa', 'Nomor WhatsApp', 'half', { type: 'tel', ph: '08xx xxxx xxxx' }),
    T('pewawancara', 'Nama pewawancara', 'half'), T('tgl_waw', 'Tanggal wawancara', 'half', { type: 'date' })
  ] },
  { title: 'Motivasi Memilih Sekolah', short: 'Motivasi', desc: 'Tujuan: mengetahui motivasi, kebutuhan, dan kesesuaian visi pendidikan keluarga dengan sekolah.', fields: [...QS('b', B), CAT('b_cat', 'Catatan pewawancara')] },
  { title: 'Harapan Orang Tua terhadap Anak (1)', short: 'Harapan 1', desc: 'Tujuan: menggali visi pendidikan keluarga serta harapan jangka pendek dan jangka panjang terhadap anak.', fields: QS('c', C.slice(0, 6), 1) },
  { title: 'Harapan Orang Tua terhadap Anak (2)', short: 'Harapan 2', fields: QS('c', C.slice(6), 7) },
  { title: 'Pemetaan Prioritas Harapan Orang Tua', short: 'Prioritas', desc: 'Pilih tepat lima aspek yang menjadi prioritas utama.', fields: [
    K('prioritas', 'Aspek prioritas utama', PRIORITAS, { pick: 5, gate: 1, other: 'Lainnya', otherL: 'Sebutkan aspek lainnya' }),
    A('tiga', 'Tiga harapan terbesar orang tua', { ph: 'Tulis tiga harapan, satu per baris' })
  ] },
  { title: 'Mengenal Profil dan Tumbuh Kembang Anak (1)', short: 'Profil 1', desc: 'Tujuan: memahami kondisi, keunikan, kebutuhan, dan kesiapan anak memasuki sekolah dasar.', fields: QS('d', D.slice(0, 7), 1) },
  { title: 'Mengenal Profil dan Tumbuh Kembang Anak (2)', short: 'Profil 2', fields: [...QS('d', D.slice(7), 8), CAT('d_cat', 'Catatan kebutuhan pendampingan anak')] },
  { title: 'Pola Pengasuhan dan Lingkungan Keluarga (1)', short: 'Pengasuhan 1', desc: 'Tujuan: mengetahui kesiapan lingkungan keluarga dalam mendukung pendidikan anak.', fields: QS('e', E.slice(0, 7), 1) },
  { title: 'Pola Pengasuhan dan Lingkungan Keluarga (2)', short: 'Pengasuhan 2', fields: [...QS('e', E.slice(7), 8), CAT('e_cat', 'Catatan pewawancara')] },
  { title: 'Keselarasan Visi Pendidikan Orang Tua dan Sekolah', short: 'Visi', desc: 'Tujuan: menyamakan persepsi mengenai pendidikan Qurani, inklusi, fitrah, dan pengembangan potensi anak.', fields: QS('f', V) },
  { title: 'Harapan Orang Tua terhadap Sekolah', short: 'Harapan sekolah', fields: [...QS('g', G), CAT('g_cat', 'Catatan harapan terhadap sekolah')] },
  { title: 'Pilihan Program Kelas', short: 'Program kelas', fields: [
    R('kelas', 'Pilihan awal orang tua', KELAS),
    SUB('Pertanyaan pendalaman'), ...QS('h', H),
    T('kelas_rekom', 'Rekomendasi setelah asesmen', '', { opt: 1, d: 'Diisi setelah asesmen. Boleh dikosongkan.' }),
    T('kelas_final', 'Kesepakatan akhir', '', { opt: 1, d: 'Diisi setelah asesmen. Boleh dikosongkan.' })
  ] },
  { title: 'Kesiapan Komitmen Orang Tua', short: 'Komitmen', desc: 'Pilih Siap atau Perlu diskusi untuk setiap pernyataan.', fields: KOMITMEN.map((s, i) => R('k' + (i + 1), (i + 1) + '. ' + s, ['Siap', 'Perlu diskusi'])) },
  { title: 'Kesimpulan Hasil Wawancara', short: 'Kesimpulan', desc: 'Diisi oleh tim pewawancara.', fields: [
    ...ASPEK.map((a, i) => A('j' + (i + 1), a, { ph: 'Catatan hasil wawancara' })),
    K('tindak', 'Rekomendasi tindak lanjut', TINDAK, { none: 'Tidak ada tindak lanjut' }),
    A('catatan_khusus', 'Catatan khusus dan rencana tindak lanjut', { ph: 'Isi tanda - bila tidak ada.' })
  ] },
  { title: 'Periksa & Simpan', short: 'Simpan', kind: 'sum', desc: 'Periksa kembali jawaban. Pilih "Ubah" untuk memperbaiki.' }
];
F.steps = () => STEPS;
F.init = st => { if (!st.tgl_waw) { const d = new Date(); st.tgl_waw = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; } };

/* ---------- penyimpanan: koleksi "jawaban2" ---------- */
F.send = async (r, st) => {
  const { __sig, ...data } = st;
  await r.db.collection('jawaban2').add({ nama: String(st.nama || '').trim(), usia: st.usia || '', waktu: new Date().toISOString(), data });
};
F.sentMsg = st => `Hasil wawancara ${String(st.nama).trim()} sudah tersimpan.`;
F.entrySrc = en => ({ ...(en.data || {}) });
F.remove = async (r, en) => r.db.doc('jawaban2/' + en._id).delete();
F.csvRows = E => {
  const cols = [], seen = new Set();
  E.forEach(en => STEPS.forEach(s => W.rowsOf(s, F.entrySrc(en)).forEach(([l]) => { const k = s.short + ' – ' + l; if (!seen.has(k)) { seen.add(k); cols.push(k); } })));
  return [['Disimpan', ...cols], ...E.map(en => { const src = F.entrySrc(en), m = {}; STEPS.forEach(s => W.rowsOf(s, src).forEach(([l, v]) => { m[s.short + ' – ' + l] = v; })); return [W.waktuIndo(en.waktu), ...cols.map(c => m[c] || '')]; })];
};
F.onRole = r => {
  if (!r.db || !r.canEdit) return;
  W.watchEntries(r, cb => r.db.collection('jawaban2').onSnapshot(snap => cb(snap.docs.map(d => ({ _id: d.id, ...d.data() })).sort((a, b) => String(b.waktu).localeCompare(String(a.waktu)))), () => {}));
};
}
