{
const F = window.FORM, $ = W.$;
const R = {
  'tk-sd': { variant: 'tksd', key: 'v3-tksd', short: 'Formulir TK-SD', pdfTitle: ['DATA PRIBADI SISWA', 'TK / SD'], h1: 'Data Pribadi Siswa <span class="nw">TK / SD</span>', title: 'Formulir TK-SD' },
  'smp-sma': { variant: 'smp', key: 'v2-smp', short: 'Formulir SMP-SMA', pdfTitle: ['DATA PRIBADI SISWA', 'SMP / SMA'], h1: 'Data Pribadi Siswa <span class="nw">SMP / SMA</span>', title: 'Formulir SMP-SMA' },
  'guru': { h1: 'Hasil Formulir Orang Tua', title: 'Hasil Formulir Guru' }
};
const h = location.hash.replace('#', '') || (location.pathname.split('/').filter(Boolean).pop() || '').replace(/\.html$/, '');
const r = R[h] ? h : 'tk-sd', c = R[r];
W.route = r;
$('#bandH1').innerHTML = c.h1;
$('#bandWho').textContent = r === 'guru' ? 'Halaman guru: memeriksa isian TK/SD dan SMP/SMA' : 'Yayasan Garis Pena';
document.title = c.title;
if (r === 'guru') W.guru();
else { Object.assign(F, c); W.boot(); }
window.addEventListener('hashchange', () => { const n = location.hash.replace('#', ''); if ((R[n] ? n : 'tk-sd') !== r) location.reload(); });
}
